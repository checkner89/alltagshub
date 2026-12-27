"""Tomorrow at a glance: meal, missing ingredients, expiring stock and chores. Local rules only, no AI.

Appointments are not read here. The caller already has the events its account may see and only
passes on whether the evening is busy, so hidden events never influence what others are told.
"""
from datetime import timedelta
from .planner import monday,preferences,on_vacation,available_on,closed,generate,visible_rows
from .meals import meal_week,change_meals,SLOTS
from .ingredients import ingredient_report
from .pantry import ingredient_key
from .kitchen_foods import food_resolver
from .weekly_suggestions import suggest_week
from .recipe_library import recipe_minutes
from .shopping import change_shopping
from decimal import Decimal

QUICK_MINUTES=30
MAX_SKIP=50

def clean_skip(value):
    if value is None: return []
    if not isinstance(value,list) or len(value)>MAX_SKIP or any(not isinstance(x,str) or not x or len(x)>100 for x in value): raise ValueError('Invalid suggestion')
    return list(dict.fromkeys(value))

def tomorrow_rows(data,day):
    week=monday(day); rows=data['weeks'].get(week.isoformat())
    # The coming week is only written down on Monday; until then its preview is what will be planned.
    if rows is None: rows=generate(data,week)
    return [r for r in visible_rows(data,rows) if r['date']==day.isoformat() and not closed(r)]

def missing_items(data,day):
    """Ingredients that the meals of this day still need, compared with the pantry."""
    prefs=preferences(data)
    if not prefs['recipes_enabled'] or not prefs['pantry_enabled']: return [],0
    report=ingredient_report(data,monday(day),day)
    rows=[{'name':x['name'],'quantity':format(Decimal(str(x['missing'])).normalize(),'f'),'unit':x['unit'],'category':x['category'],'recipe_sources':x['recipe_sources'],'on_list':bool(x['on_list'])}
          for x in report['items'] if x['missing']>0 and not x['unit_conflict'] and not x['purchased']]
    return rows,report['manual_count']

def expiring(data,today,day):
    if not preferences(data)['pantry_enabled']: return []
    rows=[x for x in data.get('pantry',[]) if x.get('expiry') and today.isoformat()<=x['expiry']<=(day+timedelta(days=1)).isoformat() and x['quantity']>0 and not x.get('owner')]
    return [{'name':x['name'],'expiry':x['expiry']} for x in sorted(rows,key=lambda x:(x['expiry'],x['name']))]

def used_names(data,recipe_id):
    recipe=next((r for r in data.get('recipes',[]) if r['id']==recipe_id),None)
    if recipe is None: return set()
    from .ingredients import recipe_ingredients
    return {ingredient_key(parsed[0]) for _,parsed in recipe_ingredients(recipe,food_resolver(data)) if parsed}

def suggestion(data,today,day,quick,skip,reviews=None):
    """One dinner for tomorrow. A busy evening asks for a quick recipe first, then for any that fits."""
    prefs=preferences(data)
    if not all(prefs[k] for k in ('meals_enabled','recipes_enabled','pantry_enabled')) or not data.get('recipes'): return None
    servings=max(1,sum(1 for p in data['people'] if not any(a['start']<=day.isoformat()<=a['end'] for a in p.get('absences',[]))))
    others=[(monday(day)+timedelta(days=n)).isoformat() for n in range(7) if monday(day)+timedelta(days=n)!=day]
    checked={**(reviews or {}),**{rid:{'excluded':True} for rid in skip}}
    for limit in ((QUICK_MINUTES,0) if quick else (0,)):
        rules={'avoid_recent_days':3,**({'max_minutes':limit} if limit else {})}
        found=suggest_week(data,monday(day),today,servings,'dinner',others,checked,True,rules)['items']
        if found: return {**found[0],'quick':bool(limit)}
    return None

def tomorrow_view(data,today,*,quick=False,skip=None,reviews=None):
    if type(quick) is not bool: raise ValueError('Invalid suggestion')
    skip=clean_skip(skip); day=today+timedelta(days=1); stamp=day.isoformat(); prefs=preferences(data)
    result={'date':stamp,'revision':data['revision'],'vacation':prefs['vacation_mode'] or on_vacation(data,day),'meals':[],'suggestion':None,'missing':[],'check':0,'expiring':[],'tasks':[],'open_today':0}
    rows=tomorrow_rows(data,day)
    result['tasks']=[{'id':r['id'],'name':r['name'],'person':r.get('person') or '','person_name':r.get('person_name','') if r.get('person') else '','minutes':r['minutes']} for r in rows if r.get('assignment_kind')!='device' or r['minutes']]
    result['open_today']=sum(not closed(r) and not r.get('backlog_archived') and r['date']==today.isoformat() for r in data['weeks'].get(monday(today).isoformat(),[]))
    away={p['id'] for p in data['people'] if not available_on(p,day)}
    result['away_tasks']=sum(r['person'] in away for r in result['tasks'] if r['person'])
    if result['vacation']: return result
    recipes={r['id']:r for r in data.get('recipes',[])}
    planned=data
    if prefs['meals_enabled']:
        result['meals']=[{'id':m['id'],'slot':m['slot'],'title':m['title'],'recipe_id':m['recipe_id'],'minutes':recipe_minutes(recipes[m['recipe_id']]) if m['recipe_id'] in recipes else None}
                         for m in sorted(meal_week(data,monday(day)),key=lambda m:SLOTS.index(m['slot'])) if m['date']==stamp]
        if not any(m['slot']=='dinner' for m in result['meals']):
            found=suggestion(data,today,day,quick,skip,reviews)
            if found:
                result['suggestion']={k:found[k] for k in ('recipe_id','title','servings','covered','missing','quick','uses_expiring')}
                result['suggestion']['minutes']=recipe_minutes(recipes[found['recipe_id']])
                result['more']=len(skip)<50 and suggestion(data,today,day,quick,[*skip,found['recipe_id']],reviews) is not None
                planned=with_meal(data,today,day,found['recipe_id'],found['servings'])
        result['missing'],result['check']=missing_items(planned,day)
    soon=expiring(data,today,day)
    dishes=[m['recipe_id'] for m in result['meals']]+([result['suggestion']['recipe_id']] if result['suggestion'] else [])
    used=set().union(*(used_names(data,rid) for rid in dishes)) if dishes else set()
    resolve=food_resolver(data)
    result['expiring']=[{**x,'used':ingredient_key(resolve(x['name'])) in used} for x in soon][:8]
    return result

def with_meal(data,today,day,recipe_id,servings):
    staged={**data,'meals':[dict(x) for x in data.get('meals',[])]}
    recipe=next((r for r in data.get('recipes',[]) if r['id']==recipe_id),None)
    if recipe is None: raise ValueError('Rezept nicht gefunden.')
    change_meals(staged,{'action':'meal_add','date':day.isoformat(),'slot':'dinner','servings':servings,'recipe_id':recipe_id,'base_servings':0},today)
    return staged

def apply_tomorrow(data,payload,today):
    """One tap: plan the suggested dinner and put what is missing on the list. All or nothing."""
    day=today+timedelta(days=1); prefs=preferences(data)
    if payload.get('date')!=day.isoformat(): raise ValueError('Plan wurde geändert. Bitte neu laden.')
    planned=False
    if payload.get('recipe_id'):
        if not prefs['meals_enabled'] or not prefs['recipes_enabled']: raise ValueError('Benötigte Module sind deaktiviert.')
        if any(m['date']==day.isoformat() and m['slot']=='dinner' for m in data.get('meals',[])): raise ValueError('Mahlzeit bereits geplant. Bitte neu laden.')
        data['meals']=with_meal(data,today,day,payload['recipe_id'],payload.get('servings'))['meals']; planned=True
    added=0
    if payload.get('shop') is True:
        if not prefs['shopping_enabled']: raise ValueError('Einkaufsliste ist deaktiviert.')
        list_id=payload.get('list_id','')
        staged={**data,'shopping':[dict(x) for x in data.get('shopping',[])]}
        for item in missing_items(data,day)[0]:
            if item['on_list']: continue
            change_shopping(staged,{'action':'shopping_add','name':item['name'],'quantity':item['quantity']+' '+item['unit'],'category':item['category'],'list_id':list_id})
            # Same provenance as the weekly comparison, so a later one updates this row instead of adding a second.
            staged['shopping'][-1].update(ingredient_week=monday(day).isoformat(),ingredient_unit=item['unit'],recipe_sources=item['recipe_sources']); added+=1
        data['shopping']=staged['shopping']
    if not planned and not added: raise ValueError('Nothing to plan')
    return {'planned':planned,'added':added}
