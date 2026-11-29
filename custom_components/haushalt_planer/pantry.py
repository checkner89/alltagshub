"""Local inventory, explicit replenishment and normalized ingredient keys."""
from datetime import date
from decimal import Decimal, InvalidOperation
from uuid import uuid4
import unicodedata
from .shopping import CATEGORIES, change_shopping

UNITS=('piece','g','kg','ml','l','pack')
UNIT_LABELS={'piece':'Stk.','g':'g','kg':'kg','ml':'ml','l':'l','pack':'Pack.'}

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
    return {'name':name,'ingredient_key':ingredient_key(name),'quantity':amount(payload.get('quantity',0)),
            'minimum':amount(payload.get('minimum',0)),'unit':unit,'category':category,
            'location':text(payload.get('location',''),100),'expiry':expiry,'note':text(payload.get('note',''),500)}

def change_pantry(data,payload,shopping_enabled=True):
    items=data.setdefault('pantry',[])
    action=payload.get('action')
    if action=='pantry_add':
        value=clean_stock(payload)
        if len(items)>=500: raise ValueError('Maximal 500 Vorratsartikel möglich.')
        items.append({'id':uuid4().hex,**value})
        return
    item=next((x for x in items if x['id']==payload.get('id')),None)
    if item is None: raise ValueError('Vorratsartikel nicht gefunden.')
    if action=='pantry_edit': item.update(clean_stock(payload))
    elif action=='pantry_delete': items.remove(item)
    elif action=='pantry_restock':
        if not shopping_enabled: raise ValueError('Einkaufsliste ist deaktiviert.')
        deficit=Decimal(str(item['minimum']))-Decimal(str(item['quantity']))
        if deficit<=0: raise ValueError('Mindestbestand ist erreicht.')
        if any(not x['done'] and ingredient_key(x['name'])==item['ingredient_key'] for x in data.get('shopping',[])):
            raise ValueError('Artikel ist bereits auf der offenen Einkaufsliste.')
        # Stable unit codes for later ingredient matching; free-text quantity in existing shopping schema.
        qty=format(deficit.normalize(),'f')+' '+item['unit']
        change_shopping(data,{'action':'shopping_add','name':item['name'],'quantity':qty,'category':item['category']})
    else: raise ValueError('Unbekannte Aktion.')
