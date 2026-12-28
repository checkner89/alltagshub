"""Local inventory, explicit replenishment and normalized ingredient keys."""
from datetime import date,timedelta
from decimal import Decimal, InvalidOperation, ROUND_CEILING
from uuid import uuid4
import unicodedata
from .shopping import CATEGORIES, change_shopping

UNITS=('piece','g','kg','ml','l','pack')
UNIT_LABELS={'piece':'Stk.','g':'g','kg':'kg','ml':'ml','l':'l','pack':'Pack.'}

HISTORY_LIMIT=1000
ARCHIVE_UNITS={'g':('g',1),'kg':('g',1000),'ml':('ml',1),'l':('ml',1000),'piece':('piece',1),'pack':('pack',1)}

def trim_history(data):
    """Keep the newest 1,000 bookings and fold older consume/discard amounts into monthly totals."""
    history=data.setdefault('pantry_history',[])
    old=history[:-HISTORY_LIMIT]
    if not old: return
    archive=data.setdefault('pantry_monthly',{})
    for row in old:
        unit=ARCHIVE_UNITS.get(row.get('unit')); kind=row.get('kind')
        if not unit or kind not in ('consume','discard'): continue
        try: delta=Decimal(str(row['before']))-Decimal(str(row['after']))
        except (KeyError,ArithmeticError,ValueError): continue
        if delta<=0: continue
        month=str(row.get('date',''))[:7]
        bucket=archive.setdefault(month,{}).setdefault(unit[0],{'consume':0.0,'discard':0.0})
        bucket[kind]=float(Decimal(str(bucket[kind]))+delta*unit[1])
    for month in sorted(archive)[:-60]: del archive[month]
    del history[:-HISTORY_LIMIT]

def ingredient_key(name):
    return ' '.join(unicodedata.normalize('NFKC',name).casefold().split())

def text(value,maxlen,required=False):
    if not isinstance(value,str): raise ValueError('Ungültiger Vorratsartikel.')
    value=value.strip()
    if len(value)>maxlen or (required and not value): raise ValueError('Ungültiger Vorratsartikel.')
    return value

def amount(value):
    if isinstance(value,bool) or not isinstance(value,(int,float,str)): raise ValueError('Ungültige Menge.')
    try: number=Decimal(str(value))
    except InvalidOperation: raise ValueError('Ungültige Menge.')
    if not number.is_finite() or not 0<=number<=1000000: raise ValueError('Ungültige Menge.')
    return float(number.quantize(Decimal('0.001')))

def clean_stock(payload):
    name=text(payload.get('name',''),120,True)
    unit=payload.get('unit','piece'); category=payload.get('category','other')
    if unit not in UNITS or category not in CATEGORIES: raise ValueError('Ungültige Vorratskategorie oder Einheit.')
    expiry=text(payload.get('expiry',''),10)
    if expiry:
        try:
            if date.fromisoformat(expiry).isoformat()!=expiry: raise ValueError()
        except ValueError: raise ValueError('Ungültiges Haltbarkeitsdatum.')
    row={'name':name,'ingredient_key':ingredient_key(name),'quantity':amount(payload.get('quantity',0)),
            'minimum':amount(payload.get('minimum',0)),'unit':unit,'category':category,
            'location':text(payload.get('location',''),100),'expiry':expiry,'note':text(payload.get('note',''),500)}
    # Belongs to one person: not for the shared meals, and never bought for everybody.
    if payload.get('owner'): row['owner']=text(payload['owner'],64)
    if 'storage' in payload or 'frozen_on' in payload:
        storage=payload.get('storage','')
        if storage not in ('','ambient','fridge','freezer'): raise ValueError('Invalid storage type')
        frozen_on=text(payload.get('frozen_on',''),10)
        if frozen_on:
            if storage!='freezer' or date.fromisoformat(frozen_on).isoformat()!=frozen_on: raise ValueError('Invalid freezing date')
        row.update(storage=storage,frozen_on=frozen_on)
    if any(k in payload for k in ('warning','target','auto_restock','list_id')):
        row.update(warning=amount(payload.get('warning',row['minimum'])),target=amount(payload.get('target',row['minimum'])),list_id=text(payload.get('list_id',''),100),auto_restock=payload.get('auto_restock',False))
        if row['target']<row['minimum'] or type(row['auto_restock']) is not bool: raise ValueError('Invalid replenishment settings')
    return row

def stock_group(row):
    """What counts together. Something that belongs to one person never fills up the shared stock."""
    return ingredient_key(row['name'])+('\n'+row['owner'] if row.get('owner') else ''), ARCHIVE_UNITS[row['unit']][0]

def grouped_stock(data,today):
    """Sum date-eligible lots in canonical units, without merging records."""
    totals={}
    day=today.isoformat()
    for row in data.get('pantry',[]):
        if row.get('expiry') and row['expiry']<day: continue
        key=stock_group(row)
        totals[key]=totals.get(key,Decimal(0))+Decimal(str(row['quantity']))*ARCHIVE_UNITS[row['unit']][1]
    return totals

def stock_total(totals,row):
    return totals.get(stock_group(row),Decimal(0))/ARCHIVE_UNITS[row['unit']][1]

FORECAST_DAYS=120
def daily_use(data,today):
    """Consumption per day in base units, from booked consumption only. Three days of use over two weeks are the least to go by."""
    since=(today-timedelta(days=FORECAST_DAYS)).isoformat(); used={}
    # Bookings of earlier versions may lack the name. Then the item they belong to knows it.
    names={row.get('id'):row.get('name') for row in data.get('pantry',[])}; owners={row.get('id'):row.get('owner') for row in data.get('pantry',[])}
    for row in data.get('pantry_history',[]):
        unit=ARCHIVE_UNITS.get(row.get('unit'))
        name=row.get('name') or names.get(row.get('stock_id'))
        if row.get('kind')!='consume' or not unit or not name or not since<=(row.get('date') or '')<=today.isoformat(): continue
        try: delta=Decimal(str(row['before']))-Decimal(str(row['after']))
        except (KeyError,ArithmeticError): continue
        if delta<=0: continue
        days=used.setdefault(stock_group({'name':name,'unit':row['unit'],'owner':row.get('owner',owners.get(row.get('stock_id')))}),{}); days[row['date']]=days.get(row['date'],Decimal(0))+delta*unit[1]
    result={}
    for key,days in used.items():
        first=min(days); span=(today-date.fromisoformat(first)).days
        # The first booking covers the time before it, so it only marks the start.
        if len(days)>=3 and span>=14: result[key]=sum(v for d,v in days.items() if d!=first)/span
    return result

def days_left(totals,rates,row):
    rate=rates.get(stock_group(row))
    return min(365,int(totals.get(stock_group(row),Decimal(0))/rate)) if rate else None

def pantry_view(data,today):
    totals=grouped_stock(data,today); rates=daily_use(data,today); result=[]
    for row in data.get('pantry',[]):
        left=days_left(totals,rates,row)
        result.append({**row,'stock_quantity':float(stock_total(totals,row)),**({'days_left':left} if left is not None else {})})
    return result

def refill(total,row,rate):
    """How much is missing up to the target, or enough for four weeks when the stock runs out soon."""
    missing=Decimal(str(row.get('target',row['minimum'])))-total
    if total<Decimal(str(row['minimum'])): return missing
    if not rate or total>=rate*RUNS_OUT: return None
    need=rate*28-total
    need=need.to_integral_value(ROUND_CEILING) if row['unit'] in ('piece','pack') else need.quantize(Decimal('1') if row['unit'] in ('g','ml') else Decimal('0.1'),ROUND_CEILING)
    return max(missing,need)
RUNS_OUT=8

def movement(data, row, before, today, kind, **extra):
    data.setdefault('pantry_history', []).append({
        'id': uuid4().hex, 'stock_id': row['id'], 'date': today.isoformat(),
        'kind': kind, 'before': before, 'after': row['quantity'], 'unit': row['unit'],
        'name': row['name'], 'location': row.get('location', ''), **({'owner': row['owner']} if row.get('owner') else {}), **extra})
    trim_history(data)
    if kind == 'consume':
        from .progress_evidence import record_activity
        record_activity(data, 'stock', today.isoformat(), today, row=row)


def change_pantry(data,payload,shopping_enabled=True,today=None):
    today=today or date.today()
    items=data.setdefault('pantry',[])
    action=payload.get('action')
    if action=='pantry_inventory':
        from .progress_evidence import inventory_confirm
        inventory_confirm(data,payload,today)
        return
    def checked(p):
        value=clean_stock(p)
        if value.get('frozen_on','')>today.isoformat(): raise ValueError('Freezing date cannot be in the future')
        if value.get('list_id') and not any(x['id']==value['list_id'] for x in data.get('shopping_lists',[])): raise ValueError('Unknown shopping list')
        if value.get('owner') and not any(x['id']==value['owner'] for x in data.get('people',[])): raise ValueError('Person nicht gefunden.')
        return value
    if action=='pantry_add':
        value=checked(payload)
        if len(items)>=500: raise ValueError('Maximal 500 Vorratsartikel möglich.')
        item={'id':uuid4().hex,**value}; items.append(item)
        movement(data,item,0,today,"add")
        if shopping_enabled: auto_restock_group(data,item,today)
        return
    item=next((x for x in items if x['id']==payload.get('id')),None)
    if item is None: raise ValueError('Vorratsartikel nicht gefunden.')
    if action=='pantry_thaw_reminder':
        from .organization import change_organization
        if item.get('storage')!='freezer' or item['quantity']<=0: raise ValueError('Choose a freezer lot with stock')
        if type(payload.get('revision')) is not int or payload['revision']!=data.get('revision',0): raise ValueError('Stock changed; refresh first')
        due=date.fromisoformat(text(payload.get('date',''),10,True))
        if due<today: raise ValueError('Reminder date is in the past')
        clock=text(payload.get('time',''),5)
        note=text(payload.get('note',''),500)
        title=('Auftauen / Thaw: '+item['name'])[:120]
        context='Charge / Lot: '+item['id']
        details='\n'.join(filter(None,[context, str(item['quantity'])+' '+item['unit'], item.get('location',''),note]))
        if any(not x.get('done') and x.get('date')==due.isoformat() and x.get('time')==clock and x.get('note','').split('\n')[0]==context for x in data.get('household_reminders',[])): raise ValueError('Reminder already exists')
        change_organization(data,{'action':'reminder_add','title':title,'date':due.isoformat(),'time':clock,'note':details},today)
        return
    if action=='pantry_edit':
        old=item['quantity']; old_unit=item['unit']; value=checked({**item,**payload}); item.update(value)
        if 'owner' not in value: item.pop('owner',None)
        if old_unit==item['unit'] and old!=item['quantity']:
            movement(data,item,old,today,'edit')
        if shopping_enabled: auto_restock_group(data,item,today)
    elif action in ('pantry_consume','pantry_discard'):
        consumed=amount(payload.get('amount'))
        if consumed<=0 or consumed>item['quantity']: raise ValueError('Invalid consumption')
        old=item['quantity']; item['quantity']=amount(str(Decimal(str(old))-Decimal(str(consumed))))
        movement(data,item,old,today,'discard' if action=='pantry_discard' else 'consume')
        if shopping_enabled: auto_restock_group(data,item,today)
    elif action=='pantry_delete':
        movement(data,{**item,'quantity':0},item['quantity'],today,'delete')
        items.remove(item)
    elif action=='pantry_restock':
        if not shopping_enabled: raise ValueError('Einkaufsliste ist deaktiviert.')
        total=stock_total(grouped_stock(data,today),item)
        rate=daily_use(data,today).get(stock_group(item))
        deficit=refill(total,item,rate/ARCHIVE_UNITS[item['unit']][1] if rate else None)
        if deficit is None or deficit<=0: raise ValueError('Mindestbestand ist erreicht.')
        if any(not x['done'] and ingredient_key(x['name'])==item['ingredient_key'] and x.get('for_person','')==item.get('owner','') for x in data.get('shopping',[])):
            raise ValueError('Artikel ist bereits auf der offenen Einkaufsliste.')
        # Stable unit codes for later ingredient matching; free-text quantity in existing shopping schema.
        qty=format(deficit.normalize(),'f')+' '+item['unit']
        change_shopping(data,{'action':'shopping_add','name':item['name'],'quantity':qty,'category':item['category'],'list_id':item.get('list_id',''),**({'for_person':item['owner']} if item.get('owner') else {})})
    else: raise ValueError('Unbekannte Aktion.')


def auto_restock_group(data,item,today):
    """Use the highest explicit deficit among opted-in matching lots; never add twice."""
    totals=grouped_stock(data,today)
    key=stock_group(item)
    candidates=[]
    for row in data.get('pantry',[]):
        if stock_group(row)!=key or not row.get('auto_restock'): continue
        total=stock_total(totals,row)
        if total>=Decimal(str(row['minimum'])): continue
        deficit=Decimal(str(row.get('target',row['minimum'])))-total
        if deficit>0: candidates.append((deficit*ARCHIVE_UNITS[row['unit']][1],row['id'],deficit,row))
    if not candidates or len(data.get('shopping',[]))>=500: return False
    # Conflicting preferred destinations require manual resolution, not arbitrary routing.
    if len({r.get('list_id','') for _,_,_,r in candidates})>1: return False
    _,_,deficit,row=max(candidates,key=lambda x:(x[0],x[1]))
    if any(not x['done'] and ingredient_key(x['name'])==ingredient_key(row['name']) and x.get('for_person','')==row.get('owner','') for x in data.get('shopping',[])): return False
    change_shopping(data,{'action':'shopping_add','name':row['name'],'quantity':format(deficit.normalize(),'f')+' '+row['unit'],'category':row['category'],'list_id':row.get('list_id',''),**({'for_person':row['owner']} if row.get('owner') else {})})
    from .year_review import note_restock
    note_restock(data,row,today)
    return True


def auto_restock(data,item,today=None):
    """Compatibility entry point for existing callers."""
    return auto_restock_group(data,item,today or date.today())
