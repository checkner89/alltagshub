"""Authenticated household tools. Mutations run on a disposable revision-checked copy."""
from collections import defaultdict
from datetime import date, datetime, timedelta
from decimal import Decimal
from math import ceil
import re
from uuid import uuid4

from . import kitty
from .shopping_stats import shopping_stats
from .kitchen_catalog import PRICE_HISTORY_LIMIT, change_catalog, validate_list
from .maintenance import change_maintenance
from .meals import meal_week, week_start, cooking_servings, batch_sources, change_meals, SLOTS
from .basket import basket
from .pantry import (amount, auto_restock_group, change_pantry, ingredient_key,
                     stock_group, movement, grouped_stock, ARCHIVE_UNITS)
from .private_records import integer, text, day
from .recipes import change_recipes
from .shopping import change_shopping
from .shopping_budget import change_budget
from .weekly_suggestions import _requirements
from .kitchen_foods import food_resolver
from .work_planning import attachment


def find(rows, key):
    for item in rows:
        if item['id'] == key:
            return item
    raise ValueError('Unknown item')


def bounded(rows, maximum):
    if not isinstance(rows, list) or not 1 <= len(rows) <= maximum:
        raise ValueError('Check number of items')
    return rows


def expire(data, today):
    """Only revisit opted-in groups with a passed label. Never discard stock."""
    groups = {}
    for row in data.get('pantry', []):
        if row.get('expiry') and row['expiry'] < today.isoformat() and row['quantity']:
            groups[stock_group(row)] = row
    changed = False
    for row in groups.values():
        changed |= auto_restock_group(data, row, today)
    return changed


def stock_change(data, p, today, shopping):
    rows = data.get('pantry', [])
    if p['op'] == 'count':
        selected = [x for x in rows if (x.get('storage',''), x.get('location','')) ==
                    (p['storage'], p['location'])]
        counts = p['counts']
        if not selected or not isinstance(counts,dict) or set(counts) != {x['id'] for x in selected}:
            raise ValueError('Incomplete count')
        for row in selected:
            old = row['quantity']
            row['quantity'] = amount(counts[row['id']])
            movement(data, row, old, today, 'count')
    elif p['op'] == 'move':
        row = find(rows, p['id'])
        old, qty = row['quantity'], amount(p['quantity'])
        storage, location = p['storage'], text(p['location'], 100)
        if storage not in ('ambient','fridge','freezer') or not 0 < qty <= old or (
                storage == row.get('storage') and location == row.get('location','')):
            raise ValueError('Invalid transfer')
        if len(rows) >= 500 and qty < old:
            raise ValueError('Lot limit')
        source = row.get('location') or row.get('storage','')
        target = row if qty == old else {**row, 'id':uuid4().hex, 'quantity':qty,
            'minimum':0, 'target':0, 'warning':0, 'auto_restock':False}
        if qty < old:
            row['quantity'] = round(old - qty, 3)
            rows.append(target)
        frozen = row.get('frozen_on') or today.isoformat()
        target.update(storage=storage, location=location, frozen_on=frozen if storage=='freezer' else '')
        movement(data, target, qty, today, 'move', origin=source, destination=location or storage)
        selected = [row]
    else:
        raise ValueError('Invalid stock operation')
    if shopping:
        for row in {stock_group(x):x for x in selected}.values():
            auto_restock_group(data,row,today)


def receipt_lines(rows):
    result = []
    for r in bounded(rows, 80):
        qty = amount(r['quantity'])
        if qty <= 0 or r['unit'] not in ARCHIVE_UNITS:
            raise ValueError('Check quantity')
        result.append(dict(name=text(r['name'],120,True), quantity=qty, unit=r['unit'],
                           cents=integer(r['cents'],1,1000000000)))
        # The article number printed by some shops. It stays the same when the name is read differently.
        if r.get('code'):
            if not isinstance(r['code'],str) or not re.fullmatch('[0-9]{4,14}',r['code']):
                raise ValueError('Check article number')
            result[-1]['code']=r['code']
        if r.get('product_id') and r.get('receipt_name'):
            result[-1].update(product_id=text(r['product_id'],100,True),receipt_name=text(r['receipt_name'],120,True))
    return result


def article_codes(data):
    """The latest name and product for every article number of a shop."""
    names={x['id']:x.get('name','') for x in data.get('shopping_stores',[])}
    known={}
    for spend in sorted(data.get('shopping_spend',[]),key=lambda x:x['date']):
        shop=names.get(spend.get('store','')) or spend.get('note','')
        for line in spend.get('lines',[]):
            if line.get('code') and shop: known[(shop,line['code'])]=(line['name'],line.get('product_id',''))
    return [[*key,*value] for key,value in list(known.items())[-2000:]]


def checkout(data, p, today, actor, prefs, user=''):
    lines = receipt_lines(p['lines']); plain = p.get('total_only') is True
    if plain and (len(lines)!=1 or p.get('stock') is True or p['lines'][0].get('product_id')):
        raise ValueError('Total only')
    for line in lines:
        line.pop('receipt_name',None)
        line.pop('product_id',None)
    store = find(data.get('shopping_stores',[]), p['store']) if p.get('store') else {}
    total = sum(x['cents'] for x in lines) + integer(p.get('adjustment',0),-1000000000,1000000000)
    if p.get('confirmed') is not True or total != integer(p['cents'],1,1000000000):
        raise ValueError('Confirm total')
    change_budget(data, dict(action='shopping_spend_add',date=day(p['date']),cents=total,
                  note=store.get('name') or text(p.get('note',''),120)),today,actor)
    spend = data['shopping_spend'][-1]
    for original,row in zip(p['lines'],lines):
        if not original.get('product_id'):continue
        product=find(data.get('shopping_products',[]),original['product_id'])
        row.update(product_id=product['id'],receipt_name=row['name'],name=product['name'])
        history=product.setdefault('price_history',[])
        history.append(dict(date=p['date'],price_cents=row['cents'],quantity=str(row['quantity'])+' '+row['unit'],list_name=store.get('name') or text(p.get('note',''),80)))
        product['price_history']=sorted(history,key=lambda h:h['date'])[-PRICE_HISTORY_LIMIT:]
    # Only the total was taken over: there is no item, so no price of an item either.
    if not plain: spend.update(lines=lines, store=store.get('id',''), adjustment=p.get('adjustment',0))
    owners=['']*len(lines); shared=p.get('kitty'); known={x['id']:x['name'] for x in data.get('people',[])}
    if shared is not None:
        if not prefs.get('kitty_enabled') or not isinstance(shared,dict):
            raise PermissionError()
        owners=shared.get('lines',owners)
        if not isinstance(owners,list) or len(owners)!=len(lines) or any(x and x not in known for x in owners):
            raise ValueError('Person nicht gefunden.')
        kitty.add(data,dict(title=spend['note'] or shared.get('title') or '?',category='food',date=p['date'],spend=spend['id'],
            **kitty.from_receipt(lines,owners,total,shared.get('payer'),shared.get('people'))),
            datetime.combine(today,datetime.min.time()),user,known.get(shared.get('actor')) or actor,known)
    if p.get('stock') is True:
        if not prefs['pantry_enabled']:
            raise PermissionError()
        for row,owner in zip(lines,owners):
            change_pantry(data,dict(action='pantry_add',name=row['name'],quantity=row['quantity'],owner=owner,
                unit=row['unit'],storage=p['storage'],location=p['location'],
                frozen_on=today.isoformat() if p['storage']=='freezer' else ''),False,today)
    return spend['id']


def measure(value):
    match = re.fullmatch(r'(\d{1,7}(?:[.,]\d{1,3})?)\s*(kg|g|l|ml|stück|stk\.?|piece|pack|packung|pcs?)?', (value or '1').strip().casefold())
    if not match:
        return None
    unit, factor = ARCHIVE_UNITS.get(match[2], ('pack' if match[2]=='packung' else 'piece',1))
    qty = Decimal(match[1].replace(',','.')) * factor
    return (unit,qty) if qty else None


def prices(data, list_id):
    """Compare exact names and compatible units. Round purchases up to whole packs."""
    validate_list(data,list_id)
    cart = [x for x in data.get('shopping',[]) if x.get('list_id','')==list_id and not x['done']]
    stores = data.get('shopping_stores',[])
    result = []
    for store in [None,*stores]:
        known = {}
        for prod in data.get('shopping_products',[]):
            if store and prod.get('list_id','')!=store.get('list_id',''):
                continue
            size = measure(prod.get('quantity'))
            if prod.get('price_cents') and size:
                key = ingredient_key(prod['name']),size[0]
                known.setdefault(key,[]).append((size[1],prod['price_cents']))
        latest = {}
        for spend in data.get('shopping_spend',[]):
            if store and spend.get('store')!=store['id']:
                continue
            for line in spend.get('lines',[]):
                unit, factor = ARCHIVE_UNITS[line['unit']]
                key = ingredient_key(line['name']),unit
                if key not in latest or latest[key]<=spend['date']:
                    latest[key] = spend['date']
                    known[key] = [(Decimal(str(line['quantity']))*factor,line['cents'])]
        items = []
        for x in cart:
            need = measure(x.get('quantity'))
            offers = known.get((ingredient_key(x['name']),need[0]),[]) if need else []
            def cost(size,price):
                if (ingredient_key(x['name']),need[0]) in latest:
                    return round(need[1]*price/size)
                return ceil(need[1]/size)*price
            items.append(dict(name=x['name'],quantity=x.get('quantity',''),
                              cents=min((cost(*offer) for offer in offers),default=None)))
        result.append(dict(store=store and store['name'],items=items,
                           total=sum(x['cents'] or 0 for x in items),
                           unknown=sum(x['cents'] is None for x in items)))
    return result


def portions(data,start,today):
    recipes = {x['id']:x for x in data.get('recipes',[])}
    uses = defaultdict(list)
    resolve = food_resolver(data)
    for row in sorted(meal_week(data,start),key=lambda x:x['date']):
        if row.get('leftover_source_id') or row['date']<today.isoformat():
            continue
        required,_ = _requirements(recipes.get(row['recipe_id'],{}),cooking_servings(row),
                                 row.get('base_servings',0),resolve)
        for key,qty in required.items():
            uses[key].append(dict(date=row['date'],title=row['title'],quantity=float(qty)))
    options = {}
    totals = grouped_stock(data,today)
    for prod in data.get('shopping_products',[]):
        size = measure(prod.get('quantity'))
        if not size or not prod.get('quantity'):
            continue
        key = ingredient_key(resolve(prod['name'])),size[0]
        if len(uses[key])<2:
            continue
        need = sum(Decimal(str(x['quantity'])) for x in uses[key])
        to_buy = max(0,need-totals.get(key,0))
        packs = ceil(to_buy/size[1])
        surplus = float(packs*size[1]-to_buy)
        if key not in options or options[key]['surplus']>surplus:
            options[key] = dict(name=prod['name'],size=prod['quantity'],unit=size[0],
                                packs=packs,surplus=surplus,uses=uses[key])
    return list(options.values())


def menu(data,p,today,user):
    start = week_start(p['week'],today)
    recipes = data.get('recipes',[])
    votes = data.get('menu_votes',{}).get(start.isoformat(),{})
    return dict(week=start.isoformat(),rows=meal_week(data,start),
        recipes=[dict(id=r['id'],title=r['title'],votes=sum(v==r['id'] for v in votes.values()),
                      mine=votes.get(user)==r['id']) for r in recipes],
        leftovers=[r for r in batch_sources(data,start) if r['remaining']>0],
        templates=[dict(id=x['id'],name=x['name']) for x in data.get('meal_templates',[])])


def device_change(data,p,today,actor,prefs):
    device = find(data.get('inventory',[]),p['id'])
    record = data.setdefault('device_records',{}).setdefault(device['id'],{})
    op = p['op']
    if op=='purchase':
        record['purchase'] = integer(p['cents'],0,10**11)
    elif op=='upload':
        files = record.setdefault('files',[])
        if len(files)>=10 or sum(len(r.get('files',[])) for r in data['device_records'].values())>=40:
            raise ValueError('File limit')
        files.append(attachment(p['file']))
    elif op=='remove_file':
        files = record['files']
        files.remove(find(files,p['file_id']))
    elif op in ('part','service'):
        task = find(data.get('maintenance',[]),p['maintenance'])
        if task.get('archived') or task.get('completed'):
            raise ValueError('Closed task')
        part = text(p.get('part',''),120)
        if part and not any(x['name']==part for x in device.get('parts',[])):
            raise ValueError('Unknown part')
        entry = dict(maintenance=task['id'],task=task['name'],part=part,date=today.isoformat())
        if op=='part':
            if not part or not prefs['shopping_enabled']:
                raise ValueError('Choose part')
            validate_list(data,p['list_id'])
            change_shopping(data,dict(action='shopping_add',name=part,quantity=str(integer(p['quantity'],1,10000)),
                            note=device['name']+' · '+task['name'],list_id=p['list_id']),)
            entry['shopping_id']=data['shopping'][-1]['id']
        else:
            entry.update(date=day(p['date']),provider=text(p['provider'],120),cents=integer(p['cents'],0,10**11))
            change_maintenance(data,dict(action='maintenance_complete',id=task['id'],version=task['version'],
                completed_on=entry['date'],completion_note=entry['provider']+' · '+part+' · '+str(entry['cents']//100)+'.'+str(entry['cents']%100).zfill(2)+' '+(prefs.get('currency') or 'EUR')),today,actor)
        events = record.setdefault('events',[])
        if len(events)>=1000:
            raise ValueError('Event limit')
        events.append(entry)
    else:
        raise ValueError('Unknown device operation')


def shared(data,p,today,user,actor,prefs):
    area,op = p['area'],p['op']
    if area not in ('shopping','pantry','meals','recipes','maintenance') or not prefs[area+'_enabled']:
        raise PermissionError()
    read = op in ('view','file','recipe','shortlist','stats')
    if not read and integer(p['revision'],0,10**16)!=data['revision']:
        raise ValueError('Refresh')
    result = dict(today=today.isoformat(),revision=data['revision'])
    if area=='shopping':
        if op=='view':
            result['aliases']=[(s.get('store') or s.get('note',''),line['receipt_name'],line['product_id']) for s in data.get('shopping_spend',[]) for line in s.get('lines',[]) if line.get('receipt_name')][-2000:]
            result['codes']=article_codes(data)
            result.update(prices=prices(data,p.get('list_id','')),basket=basket(data,p.get('list_id',''),measure),stores=data.get('shopping_stores',[]),
                          lists=data.get('shopping_lists',[]),products=data.get('shopping_products',[]),
                          spend=data.get('shopping_spend',[])[-20:])
        elif op=='stats':
            result.update(shopping_stats(data,today,p.get('months',3)))
        elif op=='checkout':
            result['spend_id']=checkout(data,p,today,actor,prefs,user.id if hasattr(user,'id') else str(user or ''))
        elif op=='scan':
            validate_list(data,p['list_id'])
            for item in bounded(p['items'],80):
                product=find(data.get('shopping_products',[]),item['id'])
                qty=integer(item['count'],1,100)
                if p.get('stock') is True:
                    if not prefs['pantry_enabled']:
                        raise PermissionError()
                    size=measure(product.get('quantity'))
                    if not size:
                        raise ValueError('Unknown package size')
                    change_pantry(data,dict(action='pantry_add',name=product['name'],unit=size[0],
                        quantity=str(size[1]*qty),location=p['location'],storage=p['storage'],
                        category=product['category'],frozen_on=today.isoformat() if p['storage']=='freezer' else ''),False,today)
                else:
                    value=product.get('quantity','')
                    size=measure(value)
                    if qty>1:
                        value=f'{size[1]*qty} {size[0]}' if size else f'{qty} × {value}'
                    change_shopping(data,dict(action='shopping_add',name=product['name'],category=product['category'],
                                    quantity=value,list_id=p['list_id']))
        else:
            raise ValueError('Unknown action')
    elif area=='pantry':
        if op=='view':
            result.update(rows=data.get('pantry',[]),history=data.get('pantry_history',[])[::-1],
                          monthly=data.get('pantry_monthly',{}))
        else:
            stock_change(data,p,today,prefs['shopping_enabled'])
    elif area=='recipes':
        rows=data.get('recipes',[])
        if op=='view':
            result['recipes']=[{'id':r['id'],'title':r['title']} for r in rows]
        elif op=='recipe':
            result['recipe']={k:v for k,v in find(rows,p['id']).items() if k not in ('images','mela_id')}
        elif op=='import':
            for draft in bounded(p['drafts'],10):
                url=text(draft['link'],2000,True)
                if not url.startswith(('https://','http://')) or any(x.get('link')==url for x in rows):
                    raise ValueError('Duplicate or invalid URL')
                change_recipes(data,{**draft,'action':'recipe_add','images':[]})
                rows=data['recipes']
        else:
            raise ValueError('Unknown action')
    elif area=='meals':
        start=week_start(p['week'],today)
        if op=='view':
            result.update(menu(data,p,today,user))
            result['packs']=portions(data,start,today) if all(prefs[k+'_enabled'] for k in ('shopping','pantry','recipes')) else []
            if not prefs['recipes_enabled']:
                result.update(recipes=[],leftovers=[])
        elif op=='shortlist' and all(prefs[k+'_enabled'] for k in ('shopping','pantry','recipes')):
            result['options']=shortlist(data,p,today,user)
        elif op in ('template_save','template_apply'):
            change_catalog(data,{**p,'action':op},today)
        elif op in ('vote','schedule','leftover') and prefs['recipes_enabled']:
            recipe=find(data.get('recipes',[]),p['id'])
            if op=='vote':
                weeks=data.setdefault('menu_votes',{})
                votes=weeks.setdefault(start.isoformat(),{})
                if votes.get(user)==recipe['id']:
                    del votes[user]
                else:
                    votes[user]=recipe['id']
                for key in list(weeks):
                    if key<(today-timedelta(days=14)).isoformat():
                        del weeks[key]
            else:
                if not start<=date.fromisoformat(day(p['date']))<start+timedelta(days=7):
                    raise ValueError('Outside selected week')
                if any(x['date']==p['date'] and x['slot']==p['slot'] for x in data.get('meals',[])):
                    raise ValueError('Slot occupied')
                change_meals(data,dict(action='meal_add',recipe_id=recipe['id'],servings=p['servings'],
                    slot=p['slot'],date=p['date'],leftover_source_id=p['source'] if op=='leftover' else ''),today)
        else:
            raise ValueError('Unknown action')
    elif area=='maintenance':
        if op=='view':
            result.update(devices=[],tasks=[dict(id=x['id'],name=x['name']) for x in data.get('maintenance',[])
                          if not x.get('completed') and not x.get('archived')],
                          lists=data.get('shopping_lists',[]) if prefs['shopping_enabled'] else [])
            for item in data.get('inventory',[]):
                info=data.get('device_records',{}).get(item['id'],{})
                events=info.get('events',[])
                result['devices'].append(dict(id=item['id'],name=item['name'],parts=item.get('parts',[]),
                    files=[dict(id=f['id'],name=f['name']) for f in info.get('files',[])],
                    purchase=info.get('purchase',0),events=events,
                    total=info.get('purchase',0)+sum(x.get('cents',0) for x in events)))
        elif op=='file':
            result['file']=find(data['device_records'][p['id']]['files'],p['file_id'])
        else:
            device_change(data,p,today,actor,prefs)
    return result


def shortlist(data,p,today,user):
    """For an empty slot, reuse meals first. Price remaining ingredients by whole packs."""
    from .meals import clean_servings
    from .recipe_library import recipe_minutes
    start=week_start(p['week'],today)
    when=date.fromisoformat(day(p['date']))
    slot=p['slot']
    if (slot not in SLOTS or when<today or not start<=when<start+timedelta(days=7)
            or any(r['date']==p['date'] and r['slot']==slot for r in data.get('meals',[]))):
        raise ValueError('Choose an empty slot')
    minutes=integer(p['minutes'],1,1440)
    budget=integer(p['budget'],0,10**9)
    servings=clean_servings(p['servings'])
    resolve=food_resolver(data)
    recipes={x['id']:x for x in data.get('recipes',[])}
    votes=defaultdict(int)
    for rid in data.get('menu_votes',{}).get(start.isoformat(),{}).values():
        votes[rid]+=1
    options=[]
    for row in batch_sources(data,start):
        if (row['remaining']>=servings and (row['date'],SLOTS.index(row['slot']))<(p['date'],SLOTS.index(slot))
                and (when-date.fromisoformat(row['date'])).days<=7):
            options.append(dict(id=row['recipe_id'],source=row['id'],title=row['title'],date=row['date'],
                                cost=0,votes=votes[row['recipe_id']]))
    stock=defaultdict(Decimal)
    for row in data.get('pantry',[]):
        if row.get('owner') or row.get('expiry') and row['expiry']<p['date']:
            continue
        unit,factor=ARCHIVE_UNITS[row['unit']]
        stock[ingredient_key(resolve(row['name'])),unit]+=Decimal(str(row['quantity']))*factor
    def decimal(qty):
        return Decimal(qty.numerator)/qty.denominator
    for row in meal_week(data,start):
        if row['date']>=today.isoformat() and not row.get('leftover_source_id'):
            req,_=_requirements(recipes.get(row['recipe_id'],{}),cooking_servings(row),row.get('base_servings',0),resolve)
            for key,qty in req.items():
                stock[key]=max(0,stock[key]-decimal(qty))
    products=defaultdict(list)
    for item in data.get('shopping_products',[]):
        size=measure(item.get('quantity'))
        if size and item.get('price_cents'):
            products[ingredient_key(resolve(item['name'])),size[0]].append((size[1],item['price_cents']))
    for rid,recipe in recipes.items():
        duration=recipe_minutes(recipe)
        if duration is None or duration>minutes:
            continue
        req,unknown=_requirements(recipe,servings,resolve=resolve)
        if unknown:
            continue
        cost=0
        for key,qty in req.items():
            missing=decimal(qty)-stock[key]
            if missing<=0:
                continue
            if not products[key]:
                cost=None
                break
            cost+=min(ceil(missing/size)*price for size,price in products[key])
        if cost is not None and cost<=budget:
            options.append(dict(id=rid,title=recipe['title'],minutes=duration,cost=cost,votes=votes[rid]))
    return sorted(options,key=lambda x:('source' not in x,-x['votes'],x['cost'],x.get('minutes',0),x['title']))[:20]
