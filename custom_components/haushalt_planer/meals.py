"""Shared meal planning. No writes to external calendars."""
from datetime import date,timedelta
from uuid import uuid4
from copy import deepcopy
from .planner import on_vacation,add_task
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

def clean_diners(value):
    if not isinstance(value,list) or len(value)>30 or any(not isinstance(x,str) or not x or len(x)>100 for x in value):
        raise ValueError("Invalid diners")
    return list(dict.fromkeys(value))

def batch_fields(row):
    extra=row.get('batch_extra',0)
    if type(extra) is not int or not 0<=extra<=100 or row['servings']+extra>100: raise ValueError('Invalid batch servings')
    source=clean_text(row.get('leftover_source_id',''),100)
    if (extra or source) and not row.get('recipe_id') or extra and source: raise ValueError('Batch meals require a linked recipe')
    return {'batch_extra':extra,'leftover_source_id':source} if extra or source else {}

def cooking_servings(row):
    return 0 if row.get('leftover_source_id') else row['servings']+row.get('batch_extra',0)

def validate_batches(rows):
    by_id={row['id']:row for row in rows}
    totals={}
    for row in rows:
        batch_fields(row)
        sid=row.get('leftover_source_id')
        if not sid: continue
        src=by_id.get(sid)
        if not src or src.get('leftover_source_id') or not src.get('batch_extra') or src['recipe_id']!=row['recipe_id'] or (src['date'],SLOTS.index(src['slot']))>=(row['date'],SLOTS.index(row['slot'])):
            raise ValueError('Leftover source must be an earlier batch of the same recipe')
        if (date.fromisoformat(row['date'])-date.fromisoformat(src['date'])).days>7: raise ValueError('Choose a batch within the previous week')
        totals[sid]=totals.get(sid,0)+round(row['servings']*6)
        if totals[sid]>src['batch_extra']*6: raise ValueError('Not enough prepared portions')
    return totals

def batch_sources(data,start):
    rows=data.get('meals',[])
    reserved={}
    for row in rows:
        if row.get('leftover_source_id'): reserved[row['leftover_source_id']]=reserved.get(row['leftover_source_id'],0)+round(row['servings']*6)
    names={r['id']:r['title'] for r in data.get('recipes',[])}
    return [{**{k:r[k] for k in ('id','date','slot','recipe_id','base_servings')},'title':names[r['recipe_id']],'batch_extra':r['batch_extra'],'remaining':max(0,r['batch_extra']*6-reserved.get(r['id'],0))/6} for r in rows if r.get('batch_extra') and r.get('recipe_id') in names and (start-timedelta(days=7)).isoformat()<=r['date']<(start+timedelta(days=7)).isoformat()]

def schedule_preparation(data,row,payload,today):
    """Stage independent one-time tasks alongside the meal, including the side dish."""
    kind=payload['prep_kind']
    due=clean_text(payload.get('prep_date',''),10)
    if kind not in ('batch','thaw','side') or not due or not today<=date.fromisoformat(due)<=date.fromisoformat(row['date']):
        raise ValueError('Vorbereitung zwischen heute und Essenstag wählen / Choose a preparation date between today and the meal')
    side=clean_text(payload.get('prep_side',''),80)
    if kind=='side' and not side: raise ValueError('Beilage angeben / Enter a side dish')
    prefix='Meal Prep' if kind=='batch' else 'Auftauen / Thaw'
    steps=[(due,prefix+' · '+row['title'],15 if kind=='batch' else 5)]
    if kind=='side': steps.append((row['date'],side+' · '+row['title'],15))
    staged=deepcopy(data)
    for day,title,minutes in steps:
        add_task(staged,dict(name=title[:100],description=row['date']+' · '+row['title']+'\n'+row['note'],
            mode='once',planned=True,due_date=day,minutes=minutes,
            fixed=row.get('cook_id','')),today)
    data.update(staged)

def change_meals(data,payload,today):
    # Stage every change so invalid leftover links never partly mutate the plan.
    items=[dict(x) for x in data.setdefault('meals',[])]
    action=payload.get('action')
    if action=='meal_delete':
        item=next((x for x in items if x['id']==payload.get('id')),None)
        if item is None: raise ValueError('Eintrag nicht gefunden.')
        items.remove(item);validate_batches(items);data['meals']=items;return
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
    if 'diners' in payload:
        row['diners']=clean_diners(payload['diners'])
        if not set(row['diners'])<={p['id'] for p in data.get('people',[])}: raise ValueError('Unknown diner')
    row.update(batch_fields({**row,'batch_extra':payload.get('batch_extra',0),'leftover_source_id':payload.get('leftover_source_id','')}))
    if action=='meal_add':
        if len(items)>=3000: raise ValueError('Maximal 3000 Essensplaneinträge möglich.')
        items.append({'id':uuid4().hex,**row})
    else:
        item=next((x for x in items if x['id']==payload.get('id')),None)
        if item is None: raise ValueError('Eintrag nicht gefunden.')
        item.pop('batch_extra',None);item.pop('leftover_source_id',None);item.update(row)
    validate_batches(items)
    if payload.get('prep_kind'):
        schedule_preparation(data,items[-1] if action=='meal_add' else item,payload,today)
    data['meals']=items

def apply_week_suggestion(data,payload,today):
    """Atomic confirmed batch, never overwrite a plan or change a shopping list."""
    start=week_start(payload.get('week'),today)
    rows=payload.get('rows')
    if not isinstance(rows,list) or not 1<=len(rows)<=7:
        raise ValueError('Invalid weekly batch')
    staged={**data,'meals':[dict(x) for x in data.get('meals',[])]}
    occupied={(x['date'],x['slot']) for x in staged['meals']}
    for row in rows:
        if not isinstance(row,dict) or not isinstance(row.get('recipe_id'),str) or not row['recipe_id'] or not isinstance(row.get('date'),str) or not isinstance(row.get('slot'),str):
            raise ValueError('Weekly batch requires linked recipes')
        day=date.fromisoformat(row.get('date',''))
        key=(day.isoformat(),row.get('slot'))
        diners=clean_diners(row.get('diners',[]))
        absent=any(any(a['start']<=day.isoformat()<=a['end'] for a in p.get('absences',[])) for p in data.get('people',[]) if p['id'] in diners)
        if day<today or not start<=day<start+timedelta(days=7) or on_vacation(data,day) or absent or key in occupied:
            raise ValueError('Meal is unavailable or already planned')
        change_meals(staged,{**row,'action':'meal_add'},today)
        occupied.add(key)
    data['meals']=staged['meals']

def meal_week(data,start):
    end=start+timedelta(days=7)
    recipes={r['id']:r['title'] for r in data.get('recipes',[])}
    rows=[]
    for item in data.get('meals',[]):
        if start.isoformat()<=item['date']<end.isoformat():
            row=dict(item)
            row['title']=recipes.get(row['recipe_id'],row['title'])
            row['recipe_available']=bool(row['recipe_id'] in recipes)
            if row.get('leftover_source_id'):
                from .progress_evidence import identity
                row['leftovers_confirmed']=identity('leftover_use',row['id']) in data.get('progress_activity',{}).get('leftover_use',{})
            rows.append(row)
    return sorted(rows,key=lambda x:(x['date'],SLOTS.index(x['slot']),x['id']))

def save_generated_meal(data,payload,today,image_ref=''):
    """Validate both records before publishing either. Caller holds the revision lock."""
    from .ai_assistant import meal_recipe_fields
    from .recipes import clean_recipe, MAX_LIBRARY
    row=meal_recipe_fields(payload.get("generated_recipe"))
    if payload.get("recipe_id") or payload.get("id"):
        raise ValueError("A generated recipe can only create a new meal")
    value=clean_recipe({"title":row["title"],"yield":row["servings"],"text":row["description"],
                        "ingredients":row["ingredients"],"instructions":row["instructions"],
                        "prepTime":row["prep_time"],"cookTime":row["cook_time"],
                        "categories":row["categories"],"notes":"KI-generierter Vorschlag / AI-generated suggestion. Zutaten und Eignung prüfen / Review ingredients and suitability."})
    recipes=data.get("recipes",[])
    # Only reuse an exact recipe, never a title-only match (different allergens/quantities).
    def signature(r):
        return tuple(" ".join(str(r.get(k,"")).split()) for k in ("title","yield","ingredients","instructions"))
    existing=next((r for r in recipes if signature(r)==signature(value)),None)
    if existing is None and len(recipes)>=MAX_LIBRARY:
        raise ValueError("Recipe library full")
    uid=uuid4().hex
    recipe=existing or {"id":uid,"mela_id":uid,**value}
    if image_ref:
        recipe=dict(recipe); recipe["images"]=[image_ref,*[x for x in recipe.get("images") or [] if x!=image_ref]][:10]
        if existing: existing=recipe
    proposed={**data,"recipes":[recipe if r.get("id")==recipe["id"] else r for r in recipes] if existing else [*recipes,recipe],"meals":[*data.get("meals",[])],"people":data.get("people",[])}
    change_meals(proposed,{**payload,"action":"meal_add","recipe_id":recipe["id"],"base_servings":0},today)
    data.update(proposed)

def meal_prep_reminder(data,payload,today):
    """Create an independent editable household reminder for a saved meal."""
    from .organization import change_organization
    row=next((x for x in data.get('meals',[]) if x['id']==payload.get('id')),None)
    if row is None: raise ValueError('Meal not found')
    kind=payload.get('kind')
    if kind not in ('prep','thaw'): raise ValueError('Invalid preparation kind')
    due=date.fromisoformat(payload.get('date',''))
    if not isinstance(payload.get('note',''),str) or len(payload.get('note',''))>800: raise ValueError('Invalid preparation note')
    if not today<=due<=date.fromisoformat(row['date']): raise ValueError('Reminder date must be between today and meal')
    title=('Auftauen / Thaw: ' if kind=='thaw' else 'Vorbereiten / Prepare: ')+row['title']
    clock=payload.get('time','')
    if any(not x.get('done') and x.get('title')==title[:120] and x.get('date')==due.isoformat() and x.get('time')==clock for x in data.get('household_reminders',[])): raise ValueError('Reminder already exists')
    change_organization(data,{'action':'reminder_add','title':title[:120],'date':due.isoformat(),'time':clock,'note':('Geplante Mahlzeit / Planned meal: '+row['date']+'\n'+str(payload.get('note','')))[:1000]},today)
