"""Persistent local shopping list, independent from external HA to-do lists."""
from uuid import uuid4
from datetime import date, timedelta
from hashlib import sha256
import json
import re

SUPERMARKETS=('Aldi Nord', 'Aldi Süd', 'Alnatura', 'Bio Company', 'Budni', 'Denns BioMarkt', 'dm', 'EDEKA', 'E center', 'famila', 'Globus', 'Hit', 'Kaufland', 'Lidl', 'Marktkauf', 'Müller', 'Netto', 'Netto Marken-Discount', 'Norma', 'Penny', 'REWE', 'Rossmann', 'tegut…', 'Trinkgut', 'V-Markt')

CATEGORIES=('produce','bakery','dairy','meat','pantry','frozen','drinks','household','pets','other')

REPEATS=('staple','recurring')
WAITING_LIMIT=200

def clean_text(value,maximum,required=False):
    if not isinstance(value,str): raise ValueError('Ungültiger Einkaufsartikel.')
    value=value.strip()
    if len(value)>maximum or (required and not value): raise ValueError('Ungültiger Einkaufsartikel.')
    return value

def clean_item(payload):
    name=clean_text(payload.get('name',''),120,True)
    quantity=clean_text(payload.get('quantity',''),60)
    if re.fullmatch(r'[-−]\s*\d+(?:[.,]\d+)?\s*(?:mg|g|kg|ml|cl|dl|l|liter|gramm|kilogramm|stück|stk\.?|pcs?)?',quantity,re.IGNORECASE):
        raise ValueError('Negative Einkaufsmenge ist nicht zulässig. / Negative shopping quantity is not allowed.')
    note=clean_text(payload.get('note',''),500)
    category=payload.get('category','other')
    if category not in CATEGORIES: raise ValueError('Ungültige Einkaufskategorie.')
    row={'name':name,'quantity':quantity,'note':note,'category':category}
    if 'supermarket' in payload: row['supermarket']=clean_text(payload['supermarket'],80)
    if 'list_id' in payload: row['list_id']=clean_text(payload['list_id'],100)
    if payload.get('for_person'): row['for_person']=clean_text(payload['for_person'],64)
    if 'custom_category' in payload: row['custom_category']=clean_text(payload['custom_category'],80)
    if payload.get('repeat'):
        if payload['repeat'] not in REPEATS: raise ValueError('Ungültiger Einkaufsartikel.')
        row['repeat']=payload['repeat']
        if row['repeat']=='recurring':
            days=payload.get('repeat_days',7)
            if type(days) is not int or not 1<=days<=365: raise ValueError('Bitte einen Abstand von 1 bis 365 Tagen eintragen.')
            row['repeat_days']=days
    if 'recipe_sources' in payload:
        row['recipe_sources']=clean_recipe_sources(payload['recipe_sources'])
    return row

def clean_recipe_sources(value):
    if not isinstance(value,list) or len(value)>100 or any(not isinstance(x,dict) for x in value): raise ValueError('Invalid recipe sources')
    out=[]
    for x in value:
        source={'recipe_id':clean_text(x.get('recipe_id',''),100),'title':clean_text(x.get('title',''),160,True)}
        if 'meal_id' in x: source['meal_id']=clean_text(x['meal_id'],100)
        if source not in out: out.append(source)
    return out

def offline_conflict(data,payload):
    """Compare the original visible row, not unrelated household revisions."""
    if 'offline_base' not in payload: return False
    base=payload['offline_base']
    if payload.get('action')!='shopping_toggle' or not isinstance(base,dict) or set(base)-{'list_id'}!={'done','name','quantity'} or not isinstance(base.get('list_id',''),str) or type(base['done']) is not bool or not isinstance(base['name'],str) or not isinstance(base['quantity'],str):
        raise ValueError('Invalid offline baseline')
    row=next((x for x in data.get('shopping',[]) if x['id']==payload.get('id')),None)
    if row is None: return True
    if 'list_id' in base and row.get('list_id','')!=base['list_id']: return True
    if row.get('name')!=base['name'] or row.get('quantity','')!=base['quantity']: return True
    return row.get('done')!=base['done'] and row.get('done')!=payload.get('done')

def item_key(name):
    """The same item whatever the spaces and capitals. The browser builds the same key."""
    return ' '.join(name.lower().split()) if isinstance(name,str) else ''

def set_repeat(row,payload):
    """Older clients do not know the field and keep it. An empty value means: only this once."""
    if 'repeat' in payload and not payload['repeat']:
        for k in ('repeat','repeat_days','repeat_from'): row.pop(k,None)
    if row.get('repeat')!='recurring':
        for k in ('repeat_days','repeat_from'): row.pop(k,None)

def _open_again(data,row,at=None):
    """Back on the list. If somebody wrote the same thing down meanwhile, that entry takes over the rhythm."""
    row={k:v for k,v in row.items() if k not in ('repeat_from','due','ingredient_week','ingredient_unit','recipe_sources')}
    for x in data['shopping']:
        if not x['done'] and item_key(x['name'])==item_key(row['name']) and x.get('list_id','')==row.get('list_id','') and x.get('for_person','')==row.get('for_person',''):
            if not x.get('repeat'): x.update({k:row[k] for k in ('repeat','repeat_days') if k in row})
            return
    # A new trip to the shop is a new entry, so finished lists are counted one by one.
    row.update(id=uuid4().hex,done=False)
    data['shopping'].insert(len(data['shopping']) if at is None else at,row)

def put_away(data,item,today):
    """A bought item leaves the cart. What repeats comes back: at once, or when its days are over."""
    at=data['shopping'].index(item); data['shopping'].remove(item)
    if item.get('repeat')=='staple': _open_again(data,item,at)
    elif item.get('repeat')=='recurring':
        due=date.fromisoformat(item.get('repeat_from') or today.isoformat())+timedelta(days=item['repeat_days'])
        waiting=data.setdefault('shopping_waiting',[])
        if due<=today or len(waiting)>=WAITING_LIMIT: _open_again(data,item,at)
        else: waiting.append({**{k:v for k,v in item.items() if k!='repeat_from'},'done':False,'due':due.isoformat()})

def wake_items(data,today):
    """Recurring items whose days are over are open again, whether they still lie in the cart or are waiting."""
    changed=False
    for x in [x for x in data.get('shopping',[]) if x.get('done') and x.get('repeat')=='recurring' and x.get('repeat_from')]:
        if date.fromisoformat(x['repeat_from'])+timedelta(days=x['repeat_days'])<=today:
            at=data['shopping'].index(x); data['shopping'].remove(x); _open_again(data,x,at); changed=True
    for x in [x for x in data.get('shopping_waiting',[]) if x['due']<=today.isoformat()]:
        if len(data.setdefault('shopping',[]))>=500: break
        data['shopping_waiting'].remove(x); _open_again(data,x); changed=True
    return changed

MAX_COMPLETED_LISTS=10000

def clean_completed_lists(value):
    if not isinstance(value,list) or len(value)>MAX_COMPLETED_LISTS:raise ValueError('Invalid shopping progress')
    seen=set()
    result=[]
    for row in value:
        if not isinstance(row,dict) or set(row)!={'key','date'}:raise ValueError('Invalid shopping progress')
        key,day=row['key'],row['date']
        if not isinstance(key,str) or not re.fullmatch(r'[0-9a-f]{64}',key) or key in seen:raise ValueError('Invalid shopping progress key')
        if not isinstance(day,str) or date.fromisoformat(day).isoformat()!=day:raise ValueError('Invalid shopping progress date')
        seen.add(key);result.append({'key':key,'date':day})
    return result

def record_completed_list(data,item,today):
    # A receipt is created only on a real open-to-done transition. Store no
    # product names, quantities or account IDs in the household progress record.
    if not isinstance(today,date):return
    from .planner import preferences
    cfg=preferences(data)
    if not cfg['challenges_enabled'] or not cfg['shopping_enabled']:return
    group=[r for r in data['shopping'] if r.get('list_id','')==item.get('list_id','')]
    if not group or not all(r.get('done') and not r.get('private') and r.get('visibility') not in ('private','confidential') for r in group):return
    signature=sha256(json.dumps(sorted(r['id'] for r in group)).encode()).hexdigest()
    receipts=data.setdefault('shopping_completed_lists',[])
    if not any(r['key']==signature for r in receipts) and len(receipts)<MAX_COMPLETED_LISTS:
        receipts.append({'key':signature,'date':today.isoformat()})

def change_shopping(data,payload,today=None):
    """Apply one validated mutation; caller holds the storage lock."""
    items=data.setdefault('shopping',[])
    action=payload.get('action')
    def market(name,previous=''):
        name=clean_text(name,80)
        if not name or name==previous:return name
        choices=(*SUPERMARKETS,*(s['name'] for s in data.get('shopping_stores',[])))
        for choice in choices:
            if name.casefold()==choice.casefold():return choice
        raise ValueError('Bitte zuerst einen Supermarkt in den Einstellungen anlegen.')
    def checked(p,previous=''):
        value=clean_item(p)
        if 'supermarket' in value:value['supermarket']=market(value['supermarket'],previous)
        if value.get('list_id') and not any(x['id']==value['list_id'] for x in data.get('shopping_lists',[])): raise ValueError('Unknown shopping list')
        if value.get('for_person') and not any(x['id']==value['for_person'] for x in data.get('people',[])): raise ValueError('Person nicht gefunden.')
        return value
    if action=='shopping_add':
        value=checked(payload)
        if len(items)>=500: raise ValueError('Maximal 500 Einkaufsartikel möglich.')
        items.append({'id':uuid4().hex,**value,'done':False})
    elif action=='shopping_add_many':
        rows=payload.get('items')
        if not isinstance(rows,list) or not 1<=len(rows)<=200 or any(not isinstance(x,dict) for x in rows): raise ValueError('Ungültige Zutatenliste.')
        values=[checked(x) for x in rows]
        def key(x): return (' '.join(x['name'].casefold().split()),' '.join(x['quantity'].casefold().split()),x.get('list_id',''),x.get('supermarket','').casefold(),x.get('for_person',''))
        existing={key(x) for x in items if not x['done']}
        additions=[]
        for value in values:
            k=key(value)
            if k not in existing:
                additions.append({'id':uuid4().hex,**value,'done':False}); existing.add(k)
        if len(items)+len(additions)>500: raise ValueError('Maximal 500 Einkaufsartikel möglich.')
        items.extend(additions)
    elif action=='shopping_clear':
        if payload.get('confirmation')!='CLEAR_COMPLETED': raise ValueError('Löschen muss ausdrücklich bestätigt werden.')
        target=payload.get('list_id')
        if target is not None and (not isinstance(target,str) or target and not any(x['id']==target for x in data.get('shopping_lists',[]))): raise ValueError('Unknown shopping list')
        for x in [x for x in items if x['done'] and (target is None or x.get('list_id','')==target)]: put_away(data,x,today or date.today())
    else:
        waiting=data.get('shopping_waiting',[])
        item=next((x for x in (*items,*(waiting if action in ('shopping_edit','shopping_delete','shopping_wake') else ())) if x['id']==payload.get('id')),None)
        if item is None: raise ValueError('Einkaufsartikel nicht gefunden.')
        if action=='shopping_edit':
            if payload.get('market_only') is True:
                if item['done'] or 'supermarket' not in payload:raise ValueError('Invalid move')
                item['supermarket']=market(payload['supermarket'],item.get('supermarket',''))
                return
            days_before=item.get('repeat_days',0)
            # Older clients do not know the field, so what they leave out stays.
            item.update(checked({**({'for_person':item['for_person']} if item.get('for_person') else {}),**payload},item.get('supermarket','')))
            if not payload.get('for_person',item.get('for_person')): item.pop('for_person',None)
            set_repeat(item,payload)
            if item in waiting:
                if item.get('repeat')!='recurring':
                    # It no longer waits for a day, so it is simply on the list.
                    waiting.remove(item); _open_again(data,item)
                elif payload.get('repeat_days') and payload['repeat_days']!=days_before:
                    item['due']=(date.fromisoformat(item['due'])+timedelta(days=item['repeat_days']-days_before)).isoformat()
            elif item['done'] and item.get('repeat')=='recurring': item.setdefault('repeat_from',(today or date.today()).isoformat())
            # A user edit takes ownership; later recipe reconciliation must not overwrite it.
            item.pop('ingredient_week',None)
            item.pop('ingredient_unit',None)
            item.pop('recipe_sources',None)
        elif action=='shopping_toggle':
            if type(payload.get('done')) is not bool: raise ValueError('Ungültiger Status.')
            was_done=item.get('done')
            item['done']=payload['done']
            if item['done'] and item.get('repeat')=='recurring': item['repeat_from']=(today or date.today()).isoformat()
            elif not item['done']: item.pop('repeat_from',None)
            if item['done'] and not was_done:record_completed_list(data,item,today)
            if item['done']!=bool(was_done):
                from .year_review import note_ticked
                note_ticked(data,item,item['done'],today or date.today())
        elif action=='shopping_delete':
            (waiting if item in waiting else items).remove(item)
        elif action=='shopping_wake':
            if item not in waiting: raise ValueError('Einkaufsartikel nicht gefunden.')
            if len(items)>=500: raise ValueError('Maximal 500 Einkaufsartikel möglich.')
            waiting.remove(item); _open_again(data,item)
        else: raise ValueError('Unbekannte Aktion.')
