"""Persistent local shopping list, independent from external HA to-do lists."""
from uuid import uuid4
import re

CATEGORIES=('produce','bakery','dairy','meat','pantry','frozen','drinks','household','pets','other')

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
    if 'list_id' in payload: row['list_id']=clean_text(payload['list_id'],100)
    if 'custom_category' in payload: row['custom_category']=clean_text(payload['custom_category'],80)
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

def change_shopping(data,payload):
    """Apply one validated mutation; caller holds the storage lock."""
    items=data.setdefault('shopping',[])
    action=payload.get('action')
    def checked(p):
        value=clean_item(p)
        if value.get('list_id') and not any(x['id']==value['list_id'] for x in data.get('shopping_lists',[])): raise ValueError('Unknown shopping list')
        return value
    if action=='shopping_add':
        value=checked(payload)
        if len(items)>=500: raise ValueError('Maximal 500 Einkaufsartikel möglich.')
        items.append({'id':uuid4().hex,**value,'done':False})
    elif action=='shopping_add_many':
        rows=payload.get('items')
        if not isinstance(rows,list) or not 1<=len(rows)<=200 or any(not isinstance(x,dict) for x in rows): raise ValueError('Ungültige Zutatenliste.')
        values=[checked(x) for x in rows]
        def key(x): return (' '.join(x['name'].casefold().split()),' '.join(x['quantity'].casefold().split()),x.get('list_id',''))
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
        data['shopping']=[x for x in items if not x['done'] or target is not None and x.get('list_id','')!=target]
    else:
        item=next((x for x in items if x['id']==payload.get('id')),None)
        if item is None: raise ValueError('Einkaufsartikel nicht gefunden.')
        if action=='shopping_edit':
            item.update(checked(payload))
            # A user edit takes ownership; later recipe reconciliation must not overwrite it.
            item.pop('ingredient_week',None)
            item.pop('ingredient_unit',None)
            item.pop('recipe_sources',None)
        elif action=='shopping_toggle':
            if type(payload.get('done')) is not bool: raise ValueError('Ungültiger Status.')
            item['done']=payload['done']
        elif action=='shopping_delete':
            items.remove(item)
        else: raise ValueError('Unbekannte Aktion.')
