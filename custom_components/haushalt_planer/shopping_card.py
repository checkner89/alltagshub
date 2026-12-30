"""One window for everything about an item: what is on the list and what the household remembers about the product."""
from . import item_pictures
from .kitchen_catalog import change_catalog
from .shopping import change_shopping, item_key, set_repeat

ITEM=('name','quantity','category','custom_category','supermarket','note','list_id','for_person','repeat','repeat_days')
SHARED=('name','category','custom_category','supermarket','repeat','repeat_days')

def _product(data,name,code=''):
    """The product that belongs to this item. The barcode is surer than the name."""
    rows=data.get('shopping_products',[])
    return next((x for x in rows if code and x.get('barcode')==code),None) or next((x for x in rows if item_key(x['name'])==item_key(name)),None)

def _remembered(p):
    out={k:p[k] for k in ('favorite','barcode','price_cents','source') if k in p}
    if type(out.get('favorite',True)) is not bool: raise ValueError('Invalid favourite')
    return out

def _picture(data,p,old):
    if old and item_key(old)!=item_key(p['name']): item_pictures.renamed(data,old,p['name'])
    if p.get('image') is not None: item_pictures.set_picture(data,p['name'],p['image'])

def change_card(data,p,today):
    """All or nothing: the caller works on a copy and keeps it only when nothing was refused."""
    if p.get('kind')=='product': return _change_product(data,p,today)
    if p.get('kind')!='item': raise ValueError('Unbekannte Aktion.')
    item=next((x for x in (*data.get('shopping',[]),*data.get('shopping_waiting',[])) if x['id']==p.get('id')),None)
    if item is None: raise ValueError('Einkaufsartikel nicht gefunden.')
    old=item['name']; values={k:p[k] for k in ITEM if k in p}; known=_remembered(p)
    product=_product(data,old,known.get('barcode',''))
    change_shopping(data,{'action':'shopping_edit','id':item['id'],**values},today)
    if product:
        # The amount stays, because the price of the product belongs to it.
        change_catalog(data,{**product,**{k:values[k] for k in SHARED if k in values},**known,'action':'product_edit','id':product['id']},today)
    elif known.get('favorite') or known.get('barcode') or known.get('price_cents'):
        change_catalog(data,{**{k:v for k,v in values.items() if k not in ('note','for_person')},'favorite':False,**known,'action':'product_add'},today)
    _picture(data,p,old)

def _change_product(data,p,today):
    values={k:p[k] for k in ITEM if k in p and k!='for_person'}; known=_remembered(p); old=''
    if p.get('id'):
        product=next((x for x in data.get('shopping_products',[]) if x['id']==p['id']),None)
        if product is None: raise ValueError('Record not found')
        old=product['name']; change_catalog(data,{**product,**values,**known,'action':'product_edit','id':product['id']},today)
    else: change_catalog(data,{**values,**known,'action':'product_add'},today)
    if 'repeat' in values:
        # How often you need it is the same question on the list.
        for x in list(data.get('shopping',[])):
            if item_key(x['name'])!=item_key(values['name']): continue
            x.update({k:values[k] for k in ('repeat','repeat_days') if values.get(k)}); set_repeat(x,values)
            if x['done'] and x.get('repeat')=='recurring': x.setdefault('repeat_from',today.isoformat())
    _picture(data,p,old)
