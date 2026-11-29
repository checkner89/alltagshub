"""Persistent local shopping list, independent from external HA to-do lists."""
from uuid import uuid4

CATEGORIES=('produce','bakery','dairy','meat','pantry','frozen','drinks','household','pets','other')

def clean_text(value,maximum,required=False):
    if not isinstance(value,str): raise ValueError('Ungültiger Einkaufsartikel.')
    value=value.strip()
    if len(value)>maximum or (required and not value): raise ValueError('Ungültiger Einkaufsartikel.')
    return value

def clean_item(payload):
    name=clean_text(payload.get('name',''),120,True)
    quantity=clean_text(payload.get('quantity',''),60)
    note=clean_text(payload.get('note',''),500)
    category=payload.get('category','other')
    if category not in CATEGORIES: raise ValueError('Ungültige Einkaufskategorie.')
    return {'name':name,'quantity':quantity,'note':note,'category':category}

def change_shopping(data,payload):
    """Apply one validated mutation; caller holds the storage lock."""
    items=data.setdefault('shopping',[])
    action=payload.get('action')
    if action=='shopping_add':
        value=clean_item(payload)
        if len(items)>=500: raise ValueError('Maximal 500 Einkaufsartikel möglich.')
        items.append({'id':uuid4().hex,**value,'done':False})
    elif action=='shopping_add_many':
        rows=payload.get('items')
        if not isinstance(rows,list) or not 1<=len(rows)<=200 or any(not isinstance(x,dict) for x in rows): raise ValueError('Ungültige Zutatenliste.')
        values=[clean_item(x) for x in rows]
        def key(x): return (' '.join(x['name'].casefold().split()),' '.join(x['quantity'].casefold().split()))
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
        data['shopping']=[x for x in items if not x['done']]
    else:
        item=next((x for x in items if x['id']==payload.get('id')),None)
        if item is None: raise ValueError('Einkaufsartikel nicht gefunden.')
        if action=='shopping_edit':
            item.update(clean_item(payload))
        elif action=='shopping_toggle':
            if type(payload.get('done')) is not bool: raise ValueError('Ungültiger Status.')
            item['done']=payload['done']
        elif action=='shopping_delete':
            items.remove(item)
        else: raise ValueError('Unbekannte Aktion.')
