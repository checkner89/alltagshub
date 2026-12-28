"""Personal dashboard layout; independent of shared household revision."""
import re
from copy import deepcopy
from .calendar_read import MAX_CALENDAR_SOURCES
LEGACY_WIDGETS=('today','overdue','meals','maintenance','shopping','pantry')
PREVIOUS_WIDGETS=(*LEGACY_WIDGETS,'priority','projects','unassigned')
WIDGETS=(*PREVIOUS_WIDGETS,'challenges')

# Optional studio layouts are independent of legacy dashboard preferences.
PROGRESS_WIDGETS=('my-level', 'my-xp', 'weekly-goal', 'my-mission', 'household-level', 'my-badges', 'reward-balance', 'shared-mission', 'my-streak')
STUDIO_WIDGETS=(*PROGRESS_WIDGETS,'tasks','calendar','tomorrow','family','overdue','projects','meals','shopping','pantry','maintenance','fuel','pets','timetable','kitty','booking','polls','board','trips','medicine','vitals','cycle','todos','messages','connected','reminders','approvals','balance','meal-week','recipe-idea','rooms','inventory','vehicles','hints','challenges','quick','weather','waste','budget','notes','ai-brief','ha-link')
STUDIO_MULTI=('tasks','fuel','pets','timetable','todos','notes','ha-link')
STUDIO_DEVICES=('desktop','tablet','mobile','kiosk')
STUDIO_SIZES=('s','m','l','xl')
STUDIO_MAX=24
STUDIO_LIMITS=(3,5,8,12)
STUDIO_OPTIONS={'tasks':('person','range','limit'),'overdue':('person','limit'),'calendar':('limit',),'projects':('limit',),'shopping':('limit',),'pantry':('limit',),'maintenance':('limit',),'fuel':('vehicle','metric'),'pets':('pet','limit'),'timetable':('plan','range'),'kitty':('limit',),'booking':('limit',),'polls':('limit',),'board':('limit',),'trips':('limit',),'reminders':('limit',),'todos':('list','limit'),'approvals':('limit',),'rooms':('limit',),'inventory':('limit',),'weather':('entity',),'waste':('entity',),'notes':('text',),'ha-link':('path',)}
# Older 0.63 drafts used these identifiers; they are dropped without error.
STUDIO_RETIRED=('today','priority','unassigned')
KEY=re.compile(r'^[a-z][a-z0-9-]{0,23}$')
# Internal Home Assistant path for the ha-link widget, for example /lovelace or /dashboard-wall/kitchen.
HA_PATH=re.compile(r'^/(?:[a-z0-9_-]{1,100}(?:/[a-z0-9_-]{1,100}){0,3})?$')
# 0.77: the same studio system on every page. Native page sections are ordered or hidden
# with "section" items; custom pages hold their own widget layouts.
PAGE_TABS=('my-tasks','catalog','week','search','notifications','shopping','meals','recipes','pantry','maintenance','projects','finance','inventory','family','people-view','stats','challenges','rewards','vehicles','pets','timetable','kitty','booking','polls','board','trips','moves','homeoffice','medicine','vitals','cycle','todos','messages','connected')
PAGE_MAX=32
CUSTOM_PAGES_MAX=12
CUSTOM_PAGE_ID=re.compile(r'^[a-z0-9]{4,16}$')
CUSTOM_PAGE_ICONS=('star','home','heart','note','sun','family','shopping','meals','finance','maintenance','projects','week','my-tasks','pantry','recipes','challenges')

def clean_studio_settings(widget,value):
    if value is None: return {}
    if not isinstance(value,dict): raise ValueError('Ungültige Widget-Optionen.')
    allowed=STUDIO_OPTIONS.get(widget,()); out={}
    for name,item in value.items():
        if name not in allowed: raise ValueError('Ungültige Widget-Optionen.')
        if name=='person' and isinstance(item,str) and len(item)<=64: out[name]=item
        elif name in ('vehicle','list','pet','plan') and isinstance(item,str) and len(item)<=64: out[name]=item
        elif name=='metric' and item in ('consumption','price','cost'): out[name]=item
        elif name=='range' and item in ('today','week'): out[name]=item
        elif name=='limit' and type(item) is int and item in STUDIO_LIMITS: out[name]=item
        elif name=='entity' and isinstance(item,str) and re.match(r'^(weather|calendar)\.[a-z0-9_]{1,200}$',item) and item.startswith('weather.' if widget=='weather' else 'calendar.'): out[name]=item
        elif name=='text' and isinstance(item,str) and len(item)<=500: out[name]=item
        elif name=='path' and isinstance(item,str) and (item=='' or HA_PATH.match(item)): out[name]=item
        else: raise ValueError('Ungültige Widget-Optionen.')
    return out

def clean_studio(value,sections=False,limit=STUDIO_MAX):
    """Validate device-specific ordered widgets; old accounts need no migration."""
    if not isinstance(value,dict) or any(k not in STUDIO_DEVICES for k in value):
        raise ValueError('Ungültiges Dashboard-Gerät.')
    result={}
    for device, widgets in value.items():
        if not isinstance(widgets,list) or len(widgets)>limit:
            raise ValueError('Ungültige Dashboard-Widgets.')
        seen=set()
        result[device]=[]
        for widget in widgets:
            if not isinstance(widget,dict):
                raise ValueError('Ungültiges Dashboard-Widget.')
            name=widget.get('id'); size=widget.get('size','m'); key=widget.get('key',name)
            if name in STUDIO_RETIRED and 'key' not in widget: continue
            if sections and name=='section':
                hidden=(widget.get('settings') or {}).get('hidden',False) if isinstance(widget.get('settings') or {},dict) else None
                if not isinstance(key,str) or not KEY.match(key) or not key.startswith('section-') or key in seen or size not in STUDIO_SIZES or type(hidden) is not bool or set((widget.get('settings') or {}).keys())-{'hidden'}:
                    raise ValueError('Ungültiger Seitenbereich.')
                seen.add(key); row={'id':'section','key':key,'size':size}
                if hidden: row['settings']={'hidden':True}
                result[device].append(row); continue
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
    if 'pages' in value: result['pages']=clean_page_layouts(value['pages'])
    if 'custom_pages' in value: result['custom_pages']=clean_custom_pages(value['custom_pages'])
    return result

def clean_page_layouts(value):
    """Per page and device: native sections (order, hidden) plus added widgets."""
    if not isinstance(value,dict) or any(k not in PAGE_TABS for k in value): raise ValueError('Ungültige Seitenanpassung.')
    return {tab:clean_studio(layout,sections=True,limit=PAGE_MAX) for tab,layout in value.items()}

def clean_custom_pages(value):
    """Own pages: title, icon and a widget layout per device. No household data."""
    if not isinstance(value,list) or len(value)>CUSTOM_PAGES_MAX: raise ValueError('Ungültige eigene Seiten.')
    result=[]; seen=set()
    for page in value:
        if not isinstance(page,dict) or set(page)-{'id','title','icon','studio'}: raise ValueError('Ungültige eigene Seite.')
        pid=page.get('id'); title=page.get('title'); icon=page.get('icon','star')
        if not isinstance(pid,str) or not CUSTOM_PAGE_ID.match(pid) or pid in seen: raise ValueError('Ungültige eigene Seite.')
        if not isinstance(title,str) or not title.strip() or len(title.strip())>40 or any(ord(c)<32 for c in title): raise ValueError('Ungültiger Seitenname.')
        if icon not in CUSTOM_PAGE_ICONS: raise ValueError('Ungültiges Seitensymbol.')
        seen.add(pid)
        result.append({'id':pid,'title':title.strip(),'icon':icon,'studio':clean_studio(page.get('studio',{}))})
    return result

CALENDAR_KINDS=('holiday','break','birthday','absence')

def clean_calendars(value):
    """Account-wide calendar view choice: up to twenty entity ids, optional kind per id."""
    import re
    if not isinstance(value,dict): raise ValueError('Ungültige Kalenderauswahl.')
    ids=value.get('ids',[]); kinds=value.get('kinds',{}); dashboard=value.get('dashboard',False)
    if not isinstance(ids,list) or len(ids)>MAX_CALENDAR_SOURCES or any(not isinstance(x,str) or not re.fullmatch(r'calendar\.[a-z0-9_]{1,200}',x) for x in ids) or len(set(ids))!=len(ids): raise ValueError('Ungültige Kalenderauswahl.')
    if not isinstance(kinds,dict) or any(k not in ids or v not in CALENDAR_KINDS for k,v in kinds.items()) or type(dashboard) is not bool: raise ValueError('Ungültige Kalenderauswahl.')
    result={'ids':list(ids),'kinds':{k:kinds[k] for k in ids if k in kinds},'dashboard':dashboard}
    if 'people' in value:
        people=value['people']
        if not isinstance(people,dict) or len(people)>100 or any(not isinstance(k,str) or not 1<=len(k)<=100 or not isinstance(v,list) or len(v)>MAX_CALENDAR_SOURCES or any(not isinstance(x,str) or x not in ids for x in v) or len(set(v))!=len(v) for k,v in people.items()):
            raise ValueError('Invalid calendar assignments.')
        result['people']={k:list(v) for k,v in people.items() if v}
    return result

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
    return {'items':[{k:r[k] for k in ('id','title','slot','servings','recipe_id','recipe_available','base_servings','diners') if k in r} for r in items[:5]],'total':len(items)}
