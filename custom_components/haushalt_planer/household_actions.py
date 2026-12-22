"""What automations may add: tasks, recipes and meals. Pure mutations on a staged copy."""
from uuid import uuid4
from .planner import add_task,closed,preferences,DAYS
from .meals import change_meals
from .recipes import clean_recipe
from .importers import add_recipes

def find_person(data,value):
    """Match by id, linked HA person or name. Unknown and ambiguous names are refused, never guessed."""
    if not value: return ''
    exact=[p for p in data['people'] if value in (p['id'],p.get('entity'))]
    rows=exact or [p for p in data['people'] if p['name'].casefold()==value.strip().casefold()]
    if len(rows)!=1: raise ValueError('Person not found or not unique: '+value)
    return rows[0]['id']

def create_task(data,call,today):
    name=call['name'].strip(); due=call.get('date') or today
    if due<today: raise ValueError('The date must not be in the past.')
    if call.get('skip_if_open',True):
        found=next((r for rows in data['weeks'].values() for r in rows if r['name'].casefold()==name.casefold() and not closed(r) and not r.get('backlog_archived') and (call.get('repeat_days') or r['date']<=due.isoformat())),None)
        if found is None and any(t['name'].casefold()==name.casefold() and t.get('mode')==('after' if call.get('repeat_days') else 'once') and (call.get('repeat_days') or t.get('due_date')==due.isoformat()) and not any(r['task']==t['id'] and closed(r) for rows in data['weeks'].values() for r in rows) for t in data['tasks']): found={'id':''}
        if found is not None: return {'created':False,'task':name,'id':found['id']}
    task={'name':name,'description':call.get('description',''),'minutes':call.get('minutes',15),'priority':call.get('priority','normal'),
          'checklist':[x for x in call.get('checklist',[]) if x.strip()],'fixed':find_person(data,call.get('person','')),'planned':True}
    if call.get('repeat_days'): task.update(mode='after',after_every=call['repeat_days'],after_unit='days',days=list(DAYS),start_date=due.isoformat())
    else: task.update(mode='once',due_date=due.isoformat())
    tid=add_task(data,task,today)
    row=next((r for rows in data['weeks'].values() for r in rows if r['task']==tid),None)
    return {'created':True,'task':name,'id':row['id'] if row else '','person':row.get('person_name','') if row and row.get('person') else '','date':due.isoformat()}

def create_recipe(data,recipe,link):
    """Add once. The same source address never creates a second recipe."""
    if not preferences(data)['recipes_enabled']: raise ValueError('Recipe module disabled')
    if link and (known:=next((r for r in data.get('recipes',[]) if r.get('link')==link),None)): return {'created':False,'title':known['title'],'id':known['id']}
    if link: recipe={**recipe,'link':link}
    uid=uuid4().hex
    add_recipes(data,[(uid,clean_recipe({**recipe,'images':[]}))],lambda:uid)
    return {'created':True,'title':data['recipes'][-1]['title'],'id':uid}

def create_meal(data,call,today):
    if not preferences(data)['meals_enabled']: raise ValueError('Essensplanung ist deaktiviert.')
    day=(call.get('date') or today).isoformat(); title=call['title'].strip(); slot=call.get('slot','dinner')
    rows=[r for r in data.get('recipes',[]) if r['title'].casefold()==title.casefold()]
    recipe=rows[0]['id'] if len(rows)==1 else ''
    if any(m['date']==day and m['slot']==slot and m['title'].casefold()==title.casefold() for m in data.get('meals',[])): return {'created':False,'title':title,'date':day,'recipe':bool(recipe)}
    change_meals(data,{'action':'meal_add','date':day,'slot':slot,'title':title,'recipe_id':recipe,'servings':call.get('servings') or max(1,len(data['people'])),'base_servings':0},today)
    return {'created':True,'title':title,'date':day,'recipe':bool(recipe)}
