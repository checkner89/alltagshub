"""Shared meal planning. No writes to external calendars."""
from datetime import date,timedelta
from uuid import uuid4
import re
import math
SLOTS=('breakfast','lunch','dinner','snack')

def week_start(value,today):
    if not isinstance(value,str): raise ValueError('Ungültiges Datum.')
    d=date.fromisoformat(value)
    if d.isoformat()!=value or d.weekday()!=0 or abs((d-today).days)>371: raise ValueError('Ungültige Kalenderwoche.')
    return d

def clean_calendar_entity(value):
    if not isinstance(value,str) or (value and not re.fullmatch(r'calendar\.[a-z0-9_]{1,200}',value)): raise ValueError('Ungültiger Essenskalender.')
    return value

def clean_text(value,maxlen):
    if not isinstance(value,str) or len(value)>maxlen: raise ValueError('Ungültiger Essensplaneintrag.')
    return value.strip()

def clean_servings(value):
    """Accept whole, half and third portions on a sixth-serving grid."""
    if type(value) not in (int,float) or not math.isfinite(value) or not 1/6<=value<=100 or abs(value*6-round(value*6))>1e-7:
        raise ValueError('Portionen müssen zwischen 1/6 und 100 liegen.')
    ticks=round(value*6)
    return ticks//6 if ticks%6==0 else ticks/6

def change_meals(data,payload,today):
    items=data.setdefault('meals',[])
    action=payload.get('action')
    if action=='meal_delete':
        item=next((x for x in items if x['id']==payload.get('id')),None)
        if item is None: raise ValueError('Eintrag nicht gefunden.')
        items.remove(item); return
    if action not in ('meal_add','meal_edit'): raise ValueError('Unbekannte Aktion.')
    day=clean_text(payload.get('date',''),10)
    d=date.fromisoformat(day)
    if d.isoformat()!=day or abs((d-today).days)>371: raise ValueError('Ungültiges Datum.')
    slot=payload.get('slot')
    if slot not in SLOTS: raise ValueError('Ungültige Mahlzeit.')
    servings=clean_servings(payload.get('servings'))
    base=payload.get('base_servings',0)
    if type(base) is not int or not 0<=base<=100: raise ValueError('Ungültige Ausgangsportionen.')
    recipe_id=clean_text(payload.get('recipe_id',''),100)
    title=clean_text(payload.get('title',''),160)
    if recipe_id:
        r=next((r for r in data.get('recipes',[]) if r['id']==recipe_id),None)
        if r is None: raise ValueError('Rezept nicht gefunden.')
        title=r['title']
    if not title: raise ValueError('Bitte ein Gericht eingeben.')
    row={'date':day,'slot':slot,'servings':servings,'recipe_id':recipe_id,'base_servings':base if recipe_id else 0,'title':title,'note':clean_text(payload.get('note',''),500)}
    if 'cook_id' in payload:
        cook=clean_text(payload['cook_id'],100)
        if cook and not any(p['id']==cook for p in data.get('people',[])): raise ValueError('Unknown cook')
        row['cook_id']=cook
    if action=='meal_add':
        if len(items)>=3000: raise ValueError('Maximal 3000 Essensplaneinträge möglich.')
        items.append({'id':uuid4().hex,**row})
    else:
        item=next((x for x in items if x['id']==payload.get('id')),None)
        if item is None: raise ValueError('Eintrag nicht gefunden.')
        item.update(row)

def meal_week(data,start):
    end=start+timedelta(days=7)
    recipes={r['id']:r['title'] for r in data.get('recipes',[])}
    rows=[]
    for item in data.get('meals',[]):
        if start.isoformat()<=item['date']<end.isoformat():
            row=dict(item)
            row['title']=recipes.get(row['recipe_id'],row['title'])
            row['recipe_available']=bool(row['recipe_id'] in recipes)
            rows.append(row)
    return sorted(rows,key=lambda x:(x['date'],SLOTS.index(x['slot']),x['id']))
