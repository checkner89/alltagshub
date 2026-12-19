"""Read-only consumption preview and explicit revision-checked application."""
from collections import defaultdict
from datetime import date
from decimal import Decimal, ROUND_DOWN
from copy import deepcopy
from .ingredients import UNITS,YIELD,recipe_ingredients
from .kitchen_foods import food_resolver
from .pantry import ingredient_key,change_pantry
from .meals import clean_servings

def consumption_preview(data,rid,servings,base_override=0,today=None):
    day=(today or date.today()).isoformat()
    recipe=next((r for r in data.get('recipes',[]) if r['id']==rid),None)
    if not recipe: raise ValueError('Recipe not found')
    servings=clean_servings(servings)
    base=YIELD.fullmatch(recipe.get('yield',''))
    base=int(base[1]) if base and 1<=int(base[1])<=100 else base_override
    if type(base) is not int or not 1<=base<=100: raise ValueError('Confirm original servings first')
    scale=Decimal(round(servings*6))/Decimal(base*6)
    resolve=food_resolver(data)
    requirements={}; units=defaultdict(set); manual=[]
    for line,parsed in recipe_ingredients(recipe,resolve):
        if not parsed:
            manual.append(str(line)[:500]); continue
        name,unit,quantity=parsed
        key=(ingredient_key(name),unit);units[key[0]].add(unit)
        row=requirements.setdefault(key,{'name':name,'needed':Decimal(0)})
        row['needed']+=quantity*scale
    stocks=defaultdict(list);stock_units=defaultdict(set)
    for row in data.get('pantry',[]):
        if Decimal(str(row['quantity']))<=0 or (row.get('expiry') and row['expiry']<day): continue
        name=ingredient_key(resolve(row['name']))
        unit=UNITS.get(row['unit'])
        stock_units[name].add(unit[0] if unit else row['unit'])
        if unit: stocks[name,unit[0]].append((row,Decimal(str(unit[1]))))
    allocations=[];shortfalls=[]
    for key,item in sorted(requirements.items()):
        name,unit=key;remaining=item['needed']
        if len(units[name])>1 or stock_units[name]-{unit}:
            manual.append(item['name']+' · incompatible units');continue
        for row,factor in sorted(stocks[key],key=lambda pair:(pair[0].get('expiry') or '9999-12-31',pair[0]['id'])):
            take=min(remaining/factor,Decimal(str(row['quantity']))).quantize(Decimal('.001'),rounding=ROUND_DOWN)
            if take<=0: continue
            allocations.append({'stock_id':row['id'],'name':row['name'],'unit':row['unit'],'amount':float(take),'expiry':row.get('expiry',''),'before':row['quantity']})
            remaining-=take*factor
            if remaining<=0: break
        if remaining>0: shortfalls.append({'name':item['name'],'unit':unit,'amount':float(remaining.quantize(Decimal('.001')))})
    return {'recipe_id':rid,'servings':servings,'base_servings':base_override,'revision':data.get('revision',0),'allocations':allocations,'manual':manual,'shortfalls':shortfalls}

def apply_consumption(data,payload,today):
    if type(payload.get('revision')) is not int or payload['revision']!=data.get('revision',0): raise ValueError('Stock changed; recalculate')
    preview=consumption_preview(data,payload.get('id'),payload.get('servings'),payload.get('base_servings',0),today)
    selected=payload.get('stock_ids')
    if not isinstance(selected,list) or not selected or len(selected)>500 or any(not isinstance(x,str) for x in selected) or len(set(selected))!=len(selected):
        raise ValueError('Select stock lots to consume')
    choices={r['stock_id']:r for r in preview['allocations']}
    if not set(selected)<=choices.keys(): raise ValueError('Stock selection changed')
    staged=deepcopy(data)
    for sid in selected:
        change_pantry(staged,{'action':'pantry_consume','id':sid,'amount':choices[sid]['amount']},False,today)
    r=next(r for r in staged['recipes'] if r['id']==payload['id'])
    r['cooked_dates']=sorted(set([today.isoformat(),*r.get('cooked_dates',[])]),reverse=True)[:365]
    from .progress_evidence import record_activity
    record_activity(staged,'recipes',r['id'],min(r['cooked_dates']),row=r)
    record_activity(staged,'cooking',r['id']+':'+today.isoformat(),today,row=r)
    for key in ('pantry','pantry_history','pantry_monthly','recipes','progress_activity'):
        if key in staged: data[key]=staged[key]
