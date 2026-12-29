"""A very small stand-in for Home Assistant, so that the unchanged Alltagshub backend runs inside a web page.

Used by the demo on the website only. Nothing here leaves the page: storage is a dictionary, services do nothing
but answer, and there is no network. Names nobody listed below become harmless placeholders.
"""
import asyncio,copy,enum,importlib,importlib.abc,importlib.machinery,importlib.util,inspect,sys,types
from dataclasses import dataclass
from datetime import date,datetime,time,timedelta,timezone

class HomeAssistantError(Exception): pass
class Unauthorized(HomeAssistantError): pass
class ClientError(Exception): pass
class Invalid(Exception): pass

class Quiet:
    """Answers every call and every attribute with itself."""
    def __init__(self,*a,**k): pass
    def __call__(self,*a,**k): return self
    def __getattr__(self,name):
        if name.startswith('__'): raise AttributeError(name)
        return self
    def __iter__(self): return iter(())
    def __bool__(self): return False
class Named(type):
    """Constants that are only passed on, such as SensorDeviceClass.MONETARY."""
    def __getattr__(cls,name):
        if name.startswith('_'): raise AttributeError(name)
        return name.lower()
class Constants(metaclass=Named): pass
def same(value=None,*a,**k): return value
def nothing(*a,**k): return lambda *a,**k:None
async def later(*a,**k): return None

# ---- time ----
class Clock:
    zone=timezone.utc; fixed=None
def now(zone=None): return Clock.fixed.astimezone(zone or Clock.zone) if Clock.fixed else datetime.now(zone or Clock.zone)
def as_local(value): return value.astimezone(Clock.zone)
def start_of_local_day(value=None):
    value=value or now(); return datetime.combine(value.date() if isinstance(value,datetime) else value,time.min,Clock.zone)

# ---- storage ----
class Store:
    kept={}
    changed=staticmethod(lambda:None)
    def __init__(self,hass,version,key,**k): self.key=key
    async def async_load(self): return copy.deepcopy(Store.kept.get(self.key))
    async def async_save(self,data): Store.kept[self.key]=copy.deepcopy(data); Store.changed()
    async def async_remove(self): Store.kept.pop(self.key,None); Store.changed()

# ---- calendars ----
class CalendarFeature(enum.IntFlag): CREATE_EVENT=1; DELETE_EVENT=2; UPDATE_EVENT=4
class TodoFeature(enum.IntFlag):
    CREATE_TODO_ITEM=1; DELETE_TODO_ITEM=2; UPDATE_TODO_ITEM=4; MOVE_TODO_ITEM=8; SET_DUE_DATE_ON_ITEM=16; SET_DUE_DATETIME_ON_ITEM=32; SET_DESCRIPTION_ON_ITEM=64
@dataclass
class CalendarEvent:
    start:object; end:object; summary:str=''; description:str=''; location:str=''; uid:str=''; recurrence_id:str=''; rrule:str=''
STEP={'DAILY':1,'WEEKLY':7}
class Calendar:
    """One calendar with its events in memory. Knows daily and weekly repeats, which is all the editor needs here."""
    available=True; supported_features=CalendarFeature.CREATE_EVENT|CalendarFeature.DELETE_EVENT|CalendarFeature.UPDATE_EVENT
    platform=types.SimpleNamespace(platform_name='local_calendar'); coordinator=None
    def __init__(self,entity_id,name,rows=()): self.entity_id=entity_id; self.name=name; self.rows=list(rows); self.count=0
    def _all(self,start,end):
        for r in self.rows:
            rule=dict(x.split('=',1) for x in r.get('rrule','').split(';') if '=' in x); step=STEP.get(rule.get('FREQ'),0)*int(rule.get('INTERVAL',1)); length=r['end']-r['start']
            for n in range(400 if step else 1):
                if step and n>=int(rule.get('COUNT',400)): break
                begin=r['start']+timedelta(days=step*n); stop=begin+length; moment=lambda v:v if isinstance(v,datetime) else datetime.combine(v,time.min,Clock.zone)
                if moment(begin)>=end: break
                name=begin.strftime('%Y%m%dT%H%M%S') if step else ''
                if moment(stop)<=start or name in r.get('gone',()): continue
                yield CalendarEvent(begin,stop,r['summary'],r.get('description',''),r.get('location',''),r['uid'],name,r.get('rrule',''))
    async def async_get_events(self,hass,start,end): return sorted(self._all(start,end),key=lambda e:e.start.isoformat())
    async def async_create_event(self,**event):
        self.count+=1; row={'summary':event['summary'],'description':event.get('description') or '','location':event.get('location') or '','start':event['dtstart'],'end':event['dtend'],'uid':f'{self.entity_id}-new-{self.count}','rrule':event.get('rrule') or ''}
        self.rows.append(row); Store.changed()
    async def async_update_event(self,uid,event,recurrence_id=None,recurrence_range=None):
        row=next(r for r in self.rows if r['uid']==uid)
        if recurrence_id: row.setdefault('gone',[]).append(recurrence_id); return await self.async_create_event(**{**event,'rrule':''})
        row.update(summary=event['summary'],description=event.get('description') or '',location=event.get('location') or '',start=event['dtstart'],end=event['dtend'],rrule=event.get('rrule') or ''); Store.changed()
    async def async_delete_event(self,uid,recurrence_id=None,recurrence_range=None):
        row=next((r for r in self.rows if r['uid']==uid),None)
        if row is None: raise HomeAssistantError('gone')
        if recurrence_id: row.setdefault('gone',[]).append(recurrence_id)
        else: self.rows.remove(row)
        Store.changed()
class Calendars(dict):
    def get_entity(self,entity_id): return self.get(entity_id)
    @property
    def entities(self): return list(self.values())

# ---- people, states, services ----
class Permissions:
    def check_entity(self,entity,policy): return True
    def access_all_entities(self,policy): return True
class User:
    is_active=True; system_generated=False; is_owner=True; permissions=Permissions(); credentials=()
    def __init__(self,uid,name,admin=True): self.id=uid; self.name=name; self.is_admin=admin
class State:
    def __init__(self,entity_id,state,attributes=None):
        self.entity_id=entity_id; self.state=state; self.attributes=attributes or {}; self.last_changed=self.last_updated=now(); self.domain,self.object_id=entity_id.split('.',1); self.name=self.attributes.get('friendly_name',entity_id)
    def as_dict(self): return {'entity_id':self.entity_id,'state':self.state,'attributes':self.attributes,'last_changed':self.last_changed.isoformat(),'last_updated':self.last_updated.isoformat()}
class States(dict):
    moved=staticmethod(lambda state:None)
    def is_state(self,entity,value): return entity in self and self[entity].state==value
    def async_all(self,domain=None): return [s for s in self.values() if domain is None or s.domain in ([domain] if isinstance(domain,str) else domain)]
    def async_entity_ids(self,domain=None): return [s.entity_id for s in self.async_all(domain)]
    def put(self,entity,state,attributes=None): self[entity]=State(entity,state,attributes); self.moved(self[entity])
class Services:
    def __init__(self,hass): self.hass=hass; self.own={}
    def has_service(self,domain,name): return (domain,name) in self.own or domain in ('light','switch','weather','calendar') or (domain,name)==('notify','demo_phone')
    def async_register(self,domain,name,handler,**k): self.own[domain,name]=handler
    def async_remove(self,domain,name): self.own.pop((domain,name),None)
    def async_services(self): return {'notify':{'demo_phone':{}}}
    async def async_call(self,domain,service,data=None,blocking=False,context=None,target=None,return_response=False,**k):
        data={**(data or {}),**(target or {})}
        if (domain,service) in self.own: return await self.own[domain,service](types.SimpleNamespace(data=data,context=context or Context(),return_response=return_response))
        ids=data.get('entity_id') or []; ids=[ids] if isinstance(ids,str) else ids; states=self.hass.states
        if domain=='weather': return {x:{'forecast':self.hass.forecast(data.get('type'))} for x in ids}
        if domain=='calendar' and service=='get_events':
            start,end=(x if isinstance(x,datetime) else datetime.fromisoformat(x) for x in (data['start_date_time'],data['end_date_time'])); out={}
            for x in ids:
                found=await self.hass.data['calendars'][x].async_get_events(self.hass,start if start.tzinfo else start.replace(tzinfo=Clock.zone),end if end.tzinfo else end.replace(tzinfo=Clock.zone))
                out[x]={'events':[{'start':e.start.isoformat(),'end':e.end.isoformat(),'summary':e.summary,'description':e.description,'location':e.location} for e in found]}
            return out
        if service in ('turn_on','turn_off','toggle'):
            for x in ids:
                if x in states: states.put(x,'on' if service=='turn_on' or service=='toggle' and states[x].state!='on' else 'off',states[x].attributes)
        return {} if return_response else None
class Context:
    def __init__(self,user_id=None,parent_id=None,id=None): self.user_id=user_id; self.parent_id=parent_id; self.id=id or 'demo'
class Entry:
    entry_id='demo'; title='Alltagshub'; options={}; domain='haushalt_planer'; runtime_data=None
    def __init__(self): self.data={}; self.ends=[]
    def async_on_unload(self,end): self.ends.append(end)
class Home:
    """What Home Assistant hands to an integration as `hass`."""
    def __init__(self,language,users,folder,zone='Europe/Berlin'):
        self.data={}; self.states=States(); self.services=Services(self); self.commands={}; self.forecast=lambda kind:[]; self.tasks=set()
        self.loop=asyncio.get_event_loop(); self.is_running=True; people={u.id:u for u in users}
        self.config=types.SimpleNamespace(language=language,currency='EUR',country='DE',time_zone=zone,location_name={'de':'Zuhause'}.get(language,'Home'),media_dirs={},units=types.SimpleNamespace(length_unit='km'),latitude=51.0,longitude=10.0,path=lambda *a:'/'.join((folder,*a)),components=set(),internal_url=None,external_url=None)
        async def user(uid): return people.get(uid)
        async def everyone(): return list(people.values())
        self.auth=types.SimpleNamespace(async_get_user=user,async_get_users=everyone); self.http=types.SimpleNamespace(register_view=same,async_register_static_paths=later)
        self.bus=types.SimpleNamespace(async_fire=nothing(),async_listen=nothing,async_listen_once=nothing); self.config_entries=types.SimpleNamespace(async_forward_entry_setups=later,async_unload_platforms=later,async_update_entry=nothing(),async_entries=lambda *a:[])
    async def async_add_executor_job(self,job,*a): return job(*a)
    def async_create_task(self,work,*a,**k):
        task=asyncio.ensure_future(work); self.tasks.add(task); task.add_done_callback(self.tasks.discard); return task
    async_create_background_task=async_create_task
class Connection:
    """One caller of the WebSocket. Answers arrive in `answer`."""
    def __init__(self,user): self.user=user; self.subscriptions={}; self.answer=None
    def send_result(self,number,result=None): self.answer={'result':result}
    def send_error(self,number,code,message): self.answer={'error':{'code':code,'message':message}}
    def send_message(self,message): pass
    def send_event(self,*a): pass
def command(schema):
    def mark(fn): fn.kind=next(v for k,v in schema.items() if k=='type'); return fn
    return mark
async def call(hass,user,message):
    """What the panel asks. Runs the same functions Home Assistant would run."""
    connection=Connection(user); fn=hass.commands.get(message.get('type'))
    if fn is None: return {'error':{'code':'unknown_command','message':'Unknown command.'}}
    found=fn(hass,connection,{'id':1,**message})
    if inspect.isawaitable(found): await found
    return connection.answer or {'result':None}

def register(hass,fn): hass.commands[fn.kind]=fn
class View:
    requires_auth=True
    def json(self,*a,**k): return None
class Marker(str):
    """vol.Optional('x') is still the key 'x'."""
    def __new__(cls,name='',default=None,**k): return super().__new__(cls,name)

KNOWN={
 'voluptuous':dict(Invalid=Invalid,Optional=Marker,Required=Marker,Schema=Quiet,All=Quiet,Any=Quiet,In=Quiet,Range=Quiet,Length=Quiet,Coerce=Quiet,Exclusive=Marker,Inclusive=Marker,ALLOW_EXTRA=1),
 'aiohttp':dict(ClientError=ClientError,ClientSSLError=ClientError,ClientTimeout=Quiet,ClientSession=Quiet,DummyCookieJar=Quiet,TCPConnector=Quiet,WSMsgType=Constants,web=Quiet()),
 'aiohttp.abc':dict(AbstractResolver=type('AbstractResolver',(),{})),
 'homeassistant.exceptions':dict(HomeAssistantError=HomeAssistantError,Unauthorized=Unauthorized,ServiceValidationError=HomeAssistantError),
 'homeassistant.core':dict(callback=same,Context=Context,SupportsResponse=Constants,HomeAssistant=Home,ServiceCall=object),
 'homeassistant.const':dict(Platform=Constants),
 'homeassistant.auth.permissions.const':dict(POLICY_READ='read',POLICY_CONTROL='control',POLICY_EDIT='edit'),
 'homeassistant.components.calendar':dict(DATA_COMPONENT='calendars',CalendarEntityFeature=CalendarFeature,CalendarEvent=CalendarEvent,CalendarEntity=type('CalendarEntity',(),{})),
 'homeassistant.components.todo':dict(TodoListEntityFeature=TodoFeature,TodoItemStatus=Constants),
 'homeassistant.components.http':dict(HomeAssistantView=View),
 'homeassistant.components.websocket_api':dict(websocket_command=command,async_response=same,require_admin=same,async_register_command=register),
 'homeassistant.components.panel_custom':dict(async_register_panel=later),
 'homeassistant.components.frontend':dict(add_extra_js_url=nothing(),remove_extra_js_url=nothing(),async_remove_panel=nothing()),
 'homeassistant.helpers.storage':dict(Store=Store),
 'homeassistant.helpers.entity_component':dict(async_update_entity=later),
 'homeassistant.helpers.dispatcher':dict(async_dispatcher_send=nothing(),async_dispatcher_connect=nothing),
 'homeassistant.helpers.event':dict(async_call_later=nothing,async_track_time_change=nothing,async_track_state_change_event=nothing,async_track_time_interval=nothing),
 'homeassistant.helpers.network':dict(NoURLAvailableError=type('NoURLAvailableError',(HomeAssistantError,),{}),get_url=lambda *a,**k:'https://demo.invalid'),
 'homeassistant.util.dt':dict(now=now,utcnow=lambda:now(timezone.utc),as_local=as_local,as_utc=lambda v:v.astimezone(timezone.utc),start_of_local_day=start_of_local_day,get_default_time_zone=lambda:Clock.zone,get_time_zone=lambda name:Clock.zone,UTC=timezone.utc,parse_datetime=datetime.fromisoformat,parse_date=date.fromisoformat),
 'homeassistant.util':dict(slugify=lambda s,**k:''.join(c if c.isalnum() else '_' for c in str(s).lower())),
}
ROOTS=['homeassistant','voluptuous','aiohttp']
def no_pictures(*a,**k): raise ValueError('In der Demo lassen sich keine Bilder speichern.')
KNOWN['PIL']=dict(Image=types.SimpleNamespace(open=no_pictures,new=no_pictures,MAX_IMAGE_PIXELS=0,DecompressionBombError=ValueError,DecompressionBombWarning=Warning,Resampling=Constants),ImageOps=Quiet(),UnidentifiedImageError=ValueError)
class Finder(importlib.abc.MetaPathFinder,importlib.abc.Loader):
    def find_spec(self,name,path=None,target=None):
        return importlib.machinery.ModuleSpec(name,self,is_package=True) if name.split('.')[0] in ROOTS else None
    def create_module(self,spec): return types.ModuleType(spec.name)
    def exec_module(self,module):
        module.__path__=[]; module.__dict__.update(KNOWN.get(module.__name__,{}))
        def missing(name):
            if name.startswith('__'): raise AttributeError(name)
            full=module.__name__+'.'+name
            if full in KNOWN: return importlib.import_module(full)
            # A class somebody derives from has to be a class. Everything else stays quiet.
            value=type(name,(),{}) if name[:1].isupper() and name.upper()!=name else Quiet(); setattr(module,name,value); return value
        module.__getattr__=missing

def install(zone,fixed=None):
    if importlib.util.find_spec('PIL') is None: ROOTS.append('PIL')
    Clock.zone=zone; Clock.fixed=fixed; KNOWN['homeassistant.util.dt']['DEFAULT_TIME_ZONE']=Clock.zone
    sys.meta_path.insert(0,Finder())
    # A web page has one thread. Work that would go to another one simply runs.
    async def inline(job,*a,**k): return job(*a,**k)
    asyncio.to_thread=inline

async def start(hass,integration):
    await integration.async_setup(hass,{}); entry=Entry()
    if await integration.async_setup_entry(hass,entry) is False: raise RuntimeError('Alltagshub did not start')
    return entry
