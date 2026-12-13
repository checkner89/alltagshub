"""Local inventory, explicit replenishment and normalized ingredient keys."""
from datetime import date
from decimal import Decimal, InvalidOperation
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
    if any(k in payload for k in ('warning','target','auto_restock','list_id')):
        row.update(warning=amount(payload.get('warning',row['minimum'])),target=amount(payload.get('target',row['minimum'])),list_id=text(payload.get('list_id',''),100),auto_restock=payload.get('auto_restock',False))
        if row['target']<row['minimum'] or type(row['auto_restock']) is not bool: raise ValueError('Invalid replenishment settings')
    return row

def change_pantry(data,payload,shopping_enabled=True,today=None):
    items=data.setdefault('pantry',[])
    action=payload.get('action')
    def checked(p):
        value=clean_stock(p)
        if value.get('list_id') and not any(x['id']==value['list_id'] for x in data.get('shopping_lists',[])): raise ValueError('Unknown shopping list')
        return value
    if action=='pantry_add':
        value=checked(payload)
        if len(items)>=500: raise ValueError('Maximal 500 Vorratsartikel möglich.')
        item={'id':uuid4().hex,**value}; items.append(item)
        if shopping_enabled: auto_restock(data,item)
        return
    item=next((x for x in items if x['id']==payload.get('id')),None)
    if item is None: raise ValueError('Vorratsartikel nicht gefunden.')
    if action=='pantry_edit':
        old=item['quantity']; old_unit=item['unit']; item.update(checked({**item,**payload}))
        if old_unit==item['unit'] and old!=item['quantity']:
            history=data.setdefault('pantry_history',[])
            history.append({'id':uuid4().hex,'stock_id':item['id'],'date':(today or date.today()).isoformat(),'before':old,'after':item['quantity'],'unit':item['unit']})
            trim_history(data)
        if shopping_enabled: auto_restock(data,item)
    elif action in ('pantry_consume','pantry_discard'):
        consumed=amount(payload.get('amount'))
        if consumed<=0 or consumed>item['quantity']: raise ValueError('Invalid consumption')
        old=item['quantity']; item['quantity']=amount(str(Decimal(str(old))-Decimal(str(consumed))))
        history=data.setdefault('pantry_history',[])
        history.append({'id':uuid4().hex,'stock_id':item['id'],'date':(today or date.today()).isoformat(),'before':old,'after':item['quantity'],'unit':item['unit'],'kind':'discard' if action=='pantry_discard' else 'consume'})
        trim_history(data)
        if shopping_enabled: auto_restock(data,item)
    elif action=='pantry_delete': items.remove(item)
    elif action=='pantry_restock':
        if not shopping_enabled: raise ValueError('Einkaufsliste ist deaktiviert.')
        if item['quantity']>=item['minimum']: raise ValueError('Mindestbestand ist erreicht.')
        deficit=Decimal(str(item.get('target',item['minimum'])))-Decimal(str(item['quantity']))
        if deficit<=0: raise ValueError('Mindestbestand ist erreicht.')
        if any(not x['done'] and ingredient_key(x['name'])==item['ingredient_key'] for x in data.get('shopping',[])):
            raise ValueError('Artikel ist bereits auf der offenen Einkaufsliste.')
        # Stable unit codes for later ingredient matching; free-text quantity in existing shopping schema.
        qty=format(deficit.normalize(),'f')+' '+item['unit']
        change_shopping(data,{'action':'shopping_add','name':item['name'],'quantity':qty,'category':item['category'],'list_id':item.get('list_id','')})
    else: raise ValueError('Unbekannte Aktion.')


def auto_restock(data,item):
    if not item.get('auto_restock') or item['quantity']>=item['minimum']: return False
    if any(not x['done'] and ingredient_key(x['name'])==item['ingredient_key'] for x in data.get('shopping',[])): return False
    if len(data.get('shopping',[]))>=500: return False
    deficit=Decimal(str(item.get('target',item['minimum'])))-Decimal(str(item['quantity']))
    if deficit<=0: return False
    change_shopping(data,{'action':'shopping_add','name':item['name'],'quantity':format(deficit.normalize(),'f')+' '+item['unit'],'category':item['category'],'list_id':item.get('list_id','')})
    return True
