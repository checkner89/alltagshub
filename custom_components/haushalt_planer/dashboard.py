"""Personal dashboard layout; independent of shared household revision."""
from copy import deepcopy
LEGACY_WIDGETS=('today','overdue','meals','maintenance','shopping','pantry')
PREVIOUS_WIDGETS=(*LEGACY_WIDGETS,'priority','projects','unassigned')
WIDGETS=(*PREVIOUS_WIDGETS,'challenges')

def default_layout():
    return {'order':list(WIDGETS),'visible':list(WIDGETS),'person':'','start':'dashboard'}

def clean_layout(value,people):
    if not isinstance(value,dict): raise ValueError('Ungültiges Dashboard.')
    order=value.get('order'); visible=value.get('visible')
    if not isinstance(order,list) or len(order)!=len(WIDGETS) or any(not isinstance(x,str) for x in order) or set(order)!=set(WIDGETS): raise ValueError('Ungültige Dashboard-Reihenfolge.')
    if not isinstance(visible,list) or any(not isinstance(x,str) for x in visible) or len(set(visible))!=len(visible) or not set(visible)<=set(WIDGETS): raise ValueError('Ungültige Dashboard-Auswahl.')
    person=value.get('person',''); start=value.get('start','dashboard')
    if not isinstance(person,str) or person not in {'',*(p['id'] for p in people)} or start not in ('dashboard','week'): raise ValueError('Ungültige Dashboard-Einstellung.')
    return {'order':list(order),'visible':[x for x in order if x in visible],'person':person,'start':start}

def user_layout(layouts,user,people):
    value=deepcopy(layouts.get(user,default_layout()))
    if not isinstance(value,dict): return default_layout()
    for old in (LEGACY_WIDGETS,PREVIOUS_WIDGETS):
        if isinstance(value.get('order'),list) and len(value['order'])==len(old) and all(isinstance(x,str) for x in value['order']) and set(value['order'])==set(old):
            value['order']+=list(WIDGETS[len(old):])
            if isinstance(value.get('visible'),list): value['visible']+=list(WIDGETS[len(old):])
            break
    if value.get('person') not in {'',*(p['id'] for p in people)}: value['person']=''
    try: return clean_layout(value,people)
    except ValueError: return default_layout()

def today_meals(data,today):
    if not data.get('settings',{}).get('meals_enabled',True): return {'items':[],'total':0}
    from .meals import meal_week
    from .planner import monday
    items=[r for r in meal_week(data,monday(today)) if r['date']==today.isoformat()]
    return {'items':[{k:r[k] for k in ('id','title','slot','servings','recipe_id','recipe_available','base_servings')} for r in items[:5]],'total':len(items)}
