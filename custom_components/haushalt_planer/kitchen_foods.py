"""Explicit household food identities. Aliases never infer equivalence."""
from uuid import uuid4
from .pantry import ingredient_key
from .kitchen_recipe import _text, _labels

def clean_food(value):
    name=_text(value.get('name',''),120,True)
    aliases=_labels(value.get('aliases',[]))
    labels=list(dict.fromkeys([name,*aliases]))
    if any(not ingredient_key(x) for x in labels):
        raise ValueError('Invalid food name')
    return {'name':name,'aliases':[x for x in aliases if ingredient_key(x)!=ingredient_key(name)]}

def validate_foods(foods):
    if len(foods)>500: raise ValueError('Food catalog limit')
    seen={}
    for food in foods:
        for label in [food['name'],*food.get('aliases',[])]:
            k=ingredient_key(label)
            if k in seen and seen[k]!=food['id']: raise ValueError('Food name or alias already assigned')
            seen[k]=food['id']

def food_resolver(data):
    foods={x['id']:x for x in data.get('kitchen_foods',[])}
    aliases={ingredient_key(label):food['name'] for food in foods.values() for label in [food['name'],*food.get('aliases',[])]}
    def resolve(name,food_id=''):
        return foods[food_id]['name'] if food_id in foods else aliases.get(ingredient_key(name),name)
    return resolve

def change_food_catalog(data,p):
    foods=[dict(x) for x in data.get('kitchen_foods',[])]
    action=p['action']
    if action=='recipe_food_add':
        foods.append({'id':uuid4().hex,**clean_food(p)})
    elif action=='recipe_food_edit':
        row=next((x for x in foods if x['id']==p.get('id')),None)
        if row is None: raise ValueError('Unknown food')
        out=clean_food(p)
        if ingredient_key(row['name'])!=ingredient_key(out['name']):
            out=clean_food({**out,'aliases':list(dict.fromkeys([*out['aliases'],row['name']]))})
        row.update(out)
    elif action=='recipe_food_merge':
        source=next((x for x in foods if x['id']==p.get('id')),None)
        target=next((x for x in foods if x['id']==p.get('target_id')),None)
        if source is None or target is None or source is target: raise ValueError('Choose two different foods')
        target.update(clean_food({**target,'aliases':list(dict.fromkeys([*target.get('aliases',[]),source['name'],*source.get('aliases',[])]))}))
        foods.remove(source)
        validate_foods(foods)
        # Only remap explicitly linked recipe rows. Preserve every stock lot and its expiry.
        data['recipes']=[{**r,'ingredient_rows':[{**row,'food_id':target['id']} if row.get('food_id')==source['id'] else row for row in r['ingredient_rows']]} if any(row.get('food_id')==source['id'] for row in r.get('ingredient_rows',[])) else r for r in data.get('recipes',[])]
    else:
        raise ValueError('Unknown food catalog action')
    validate_foods(foods)
    data['kitchen_foods']=foods
