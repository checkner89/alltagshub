"""Personal dashboard layout; independent of shared household revision."""
import re
from copy import deepcopy
LEGACY_WIDGETS=('today','overdue','meals','maintenance','shopping','pantry')
PREVIOUS_WIDGETS=(*LEGACY_WIDGETS,'priority','projects','unassigned')
WIDGETS=(*PREVIOUS_WIDGETS,'challenges')

# Optional studio layouts are independent of legacy dashboard preferences.
STUDIO_WIDGETS=('tasks','calendar','family','overdue','projects','meals','shopping','pantry','maintenance','hints','challenges','quick','weather','waste','budget','notes')
STUDIO_MULTI=('tasks','notes')
STUDIO_DEVICES=('desktop','tablet','mobile','kiosk')
STUDIO_SIZES=('s','m','l','xl')
STUDIO_MAX=24
STUDIO_LIMITS=(3,5,8,12)
STUDIO_OPTIONS={'tasks':('person','range','limit'),'overdue':('person','limit'),'calendar':('limit',),'projects':('limit',),'shopping':('limit',),'pantry':('limit',),'maintenance':('limit',),'weather':('entity',),'waste':('entity',),'notes':('text',)}
# Older 0.63 drafts used these identifiers; they are dropped without error.
STUDIO_RETIRED=('today','priority','unassigned')
KEY=re.compile(r'^[a-z][a-z0-9-]{0,23}$')

def clean_studio_settings(widget,value):
    if value is None: return {}
    if not isinstance(value,dict): raise ValueError('Ungültige Widget-Optionen.')
    allowed=STUDIO_OPTIONS.get(widget,()); out={}
    for name,item in value.items():
        if name not in allowed: raise ValueError('Ungültige Widget-Optionen.')
        if name=='person' and isinstance(item,str) and len(item)<=64: out[name]=item
        elif name=='range' and item in ('today','week'): out[name]=item
        elif name=='limit' and type(item) is int and item in STUDIO_LIMITS: out[name]=item
        elif name=='entity' and isinstance(item,str) and re.match(r'^(weather|calendar)\.[a-z0-9_]{1,200}$',item) and item.startswith('weather.' if widget=='weather' else 'calendar.'): out[name]=item
        elif name=='text' and isinstance(item,str) and len(item)<=500: out[name]=item
        else: raise ValueError('Ungültige Widget-Optionen.')
    return out

def clean_studio(value):
    """Validate device-specific ordered widgets; old accounts need no migration."""
    if not isinstance(value,dict) or any(k not in STUDIO_DEVICES for k in value):
        raise ValueError('Ungültiges Dashboard-Gerät.')
    result={}
    for device, widgets in value.items():
        if not isinstance(widgets,list) or len(widgets)>STUDIO_MAX:
            raise ValueError('Ungültige Dashboard-Widgets.')
        seen=set()
        result[device]=[]
        for widget in widgets:
            if not isinstance(widget,dict):
                raise ValueError('Ungültiges Dashboard-Widget.')
            name=widget.get('id'); size=widget.get('size','m'); key=widget.get('key',name)
            if name in STUDIO_RETIRED and 'key' not in widget: continue
            if not isinstance(name,str) or name not in STUDIO_WIDGETS or not isinstance(size,str) or size not in STUDIO_SIZES:
                raise ValueError('Ungültiges Dashboard-Widget.')
            if not isinstance(key,str) or not KEY.match(key) or key in seen or (key!=name and (name not in STUDIO_MULTI or not key.startswith(name+'-'))):
                raise ValueError('Ungültiges Dashboard-Widget.')
            seen.add(key)
            row={'id':name,'size':size}
            if key!=name: row['key']=key
            settings=clean_studio_settings(name,widget.get('settings'))
            if settings: row['settings']=settings
            result[device].append(row)
    return result

def default_layout():
    return {'order':list(WIDGETS),'visible':list(WIDGETS),'person':'','start':'dashboard'}

def clean_layout(value,people):
    if not isinstance(value,dict): raise ValueError('Ungültiges Dashboard.')
    order=value.get('order'); visible=value.get('visible')
    if not isinstance(order,list) or len(order)!=len(WIDGETS) or any(not isinstance(x,str) for x in order) or set(order)!=set(WIDGETS): raise ValueError('Ungültige Dashboard-Reihenfolge.')
    if not isinstance(visible,list) or any(not isinstance(x,str) for x in visible) or len(set(visible))!=len(visible) or not set(visible)<=set(WIDGETS): raise ValueError('Ungültige Dashboard-Auswahl.')
    person=value.get('person',''); start=value.get('start','dashboard')
    if not isinstance(person,str) or person not in {'',*(p['id'] for p in people)} or start not in ('dashboard','week'): raise ValueError('Ungültige Dashboard-Einstellung.')
    result={'order':list(order),'visible':[x for x in order if x in visible],'person':person,'start':start}
    if 'calendars' in value: result['calendars']=clean_calendars(value['calendars'])
    if 'studio' in value: result['studio']=clean_studio(value['studio'])
    return result

CALENDAR_KINDS=('holiday','break','birthday','absence')

def clean_calendars(value):
    """Account-wide calendar view choice: up to five entity ids, optional kind per id."""
    import re
    if not isinstance(value,dict): raise ValueError('Ungültige Kalenderauswahl.')
    ids=value.get('ids',[]); kinds=value.get('kinds',{}); dashboard=value.get('dashboard',False)
    if not isinstance(ids,list) or len(ids)>5 or any(not isinstance(x,str) or not re.fullmatch(r'calendar\.[a-z0-9_]{1,200}',x) for x in ids) or len(set(ids))!=len(ids): raise ValueError('Ungültige Kalenderauswahl.')
    if not isinstance(kinds,dict) or any(k not in ids or v not in CALENDAR_KINDS for k,v in kinds.items()) or type(dashboard) is not bool: raise ValueError('Ungültige Kalenderauswahl.')
    return {'ids':list(ids),'kinds':{k:kinds[k] for k in ids if k in kinds},'dashboard':dashboard}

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
