"""Health readings inside Home Assistant: private store, sensors, reminders, devices and the action for automations.

The rules are in vitals.py. Nothing here writes a value, a name or a note into the log."""
from datetime import timedelta
from functools import partial
import logging
import voluptuous as vol
from homeassistant.auth.permissions.const import POLICY_CONTROL,POLICY_READ
from homeassistant.components import websocket_api
from homeassistant.core import callback
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers.event import async_call_later,async_track_state_change_event,async_track_time_change
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util
from . import outbox,vitals
from .planner import preferences
from .push_texts import tx

DOMAIN='haushalt_planer'
EVENT='alltagshub_reading_warning'
GONE=(None,'unknown','unavailable','')
PAIR_WAIT=20      # seconds: a cuff reports the upper, the lower value and the pulse one after the other
_LOGGER=logging.getLogger(__package__)

def number(state):
    """The value in the unit of the diary: mg/dl and mmHg."""
    if state is None or state.state in GONE: return None
    try: value=float(state.state)
    except ValueError: return None
    unit=str(state.attributes.get('unit_of_measurement') or '').casefold()
    if 'mmol' in unit: value*=vitals.MMOL
    elif unit=='kpa': value*=7.50062
    return round(value)

class Vitals:
    def __init__(self,hass,rt,store,data):
        self.hass,self.rt,self.store,self.data=hass,rt,store,data; self._stop=None; self._wait={}; self._sending=set()

    @property
    def on(self): return preferences(self.rt['data'])['vitals_enabled']
    async def commit(self,updated): await self.store.async_save(updated); self.data=updated
    def follow(self):
        """Listen to the sensors people chose, and to nothing else."""
        self.stop()
        wanted=sorted({e for x in self.data['profiles'] for e in x['sources'].values()})
        if wanted: self._stop=async_track_state_change_event(self.hass,wanted,self._changed)
    @callback
    def stop(self):
        if self._stop: self._stop(); self._stop=None
        for cancel in self._wait.values(): cancel()
        self._wait={}

    @callback
    def _changed(self,event):
        entity,old,new=event.data['entity_id'],event.data.get('old_state'),event.data.get('new_state')
        if not self.on or number(new) is None: return
        back=old is None or old.state in GONE
        if not back and old.state==new.state: return
        for x in self.data['profiles']:
            if x['sources'].get('g')==entity: self.hass.async_create_task(self.take(x['id'],'g',back))
            if entity in (x['sources'].get(k) for k in ('s','d','p')) and x['id'] not in self._wait:
                @callback
                def ready(now,rid=x['id'],back=back): self._wait.pop(rid,None); self.hass.async_create_task(self.take(rid,'bp',back))
                self._wait[x['id']]=async_call_later(self.hass,PAIR_WAIT,ready)
    async def take(self,rid,kind,back=False):
        """Write down what the sensors show now."""
        async with self.rt['lock']:
            if self.hass.data.get(DOMAIN) is not self.rt or not self.on: return
            updated=vitals.fork(self.data); row=next((x for x in updated['profiles'] if x['id']==rid),None)
            if row is None: return
            states={k:self.hass.states.get(e) for k,e in row['sources'].items() if (k=='g')==(kind=='g')}; values={k:v for k,x in states.items() if (v:=number(x)) is not None}
            lead=states.get('g' if kind=='g' else 's')
            if lead is None or kind=='bp' and not {'s','d'}<=set(values): return
            # A pulse from another measurement does not belong to this one.
            if kind=='bp' and 'p' in values and abs(states['p'].last_updated-lead.last_updated)>timedelta(minutes=10): del values['p']
            last=next((x for x in reversed(row['readings']) if x['src']=='ha' and ('g' in x)==(kind=='g')),None)
            # After a restart sensors report their old value once more. That is no new measurement.
            if back and last and all(last.get(k)==v for k,v in values.items()): return
            try: keep,jobs=vitals.sensed(row,values,dt_util.as_local(lead.last_updated),dt_util.now())
            except ValueError: return
            rows=self.note(updated,jobs,dt_util.now())
            if keep or rows: await self.commit(updated)
            else: self.data=updated
        await self.tell(rows)

    def note(self,updated,jobs,now):
        """Write down what is about to be sent, before it is saved. The result goes to tell()."""
        rows=outbox.put(updated,jobs,now); self._sending|={x['id'] for x in rows}; return rows
    async def tick(self,now=None):
        from . import care_services
        async with self.rt['lock']:
            if self.hass.data.get(DOMAIN) is not self.rt or not self.on or not self.data['profiles'] and not self.data.get('outbox'): return
            now=dt_util.now(); phones=care_services(self.hass,self.rt['data']); updated=vitals.fork(self.data); jobs=vitals.notices(updated,now,phones); before=updated.get('outbox')
            rows=outbox.left(updated,now,self._sending,lambda job:vitals.wanted(updated,job,now),lambda job:job['to'] in phones)+self.note(updated,jobs,now)
            if jobs or updated.get('outbox')!=before: await self.commit(updated)
            self._sending|={x['id'] for x in rows}
        await self.tell(rows)
    async def tell(self,rows):
        """Hand the messages over and cross out what was answered. What a phone's service refuses stays on the list and goes out again a minute later."""
        if not rows: return
        ids={x['id'] for x in rows}
        try:
            gone=await self._send(rows)
            async with self.rt['lock']:
                if self.hass.data.get(DOMAIN) is not self.rt: return
                updated=vitals.fork(self.data); outbox.done(updated,gone); await self.commit(updated)
        finally: self._sending-=ids
    async def _send(self,rows):
        from . import care_push,care_services,people_names,person_languages
        gone=set(); data=self.rt['data']; phones,languages,names=care_services(self.hass,data),person_languages(self.hass,data),people_names(data); profiles={x['id']:x for x in self.data['profiles']}
        for item in rows:
            job=item['job']; row=profiles.get(job['profile'])
            if row is None: gone.add(item['id']); continue
            if job['what']=='devices': await self._devices(job,names); gone.add(item['id']); continue
            if job['to'] not in phones: continue
            loud=job.get('urgent') or job['what'] in ('again','silent')
            extra={'tag':'alltagshub-reading-'+row['id'][:8]+'-'+job['what'],**({'priority':'high','ttl':0,'channel':'Alltagshub','push':{'interruption-level':'time-sensitive'}} if loud else {})}
            if await care_push(self.hass,phones[job['to']],*vitals.message(job,row,languages.get(job['to'],'en'),names,tx),extra): gone.add(item['id'])
        return gone
    async def _devices(self,job,names):
        if job['event']: self.hass.bus.async_fire(EVENT,{'person':names.get(job['person'],''),'kind':{'g':'glucose','bp':'blood_pressure','p':'pulse'}[job['kind']],'level':job['level']})
        for entity in job['devices']:
            domain=entity.split('.')[0]
            try: await self.hass.services.async_call(domain,'press' if domain in ('button','input_button') else 'turn_on',{'entity_id':entity},blocking=False)
            except Exception: _LOGGER.warning('A device chosen for urgent readings could not be switched on')

    def check(self,user,profile,old=None):
        """Only sensors this person may read and devices this person may switch."""
        known={*((old or {}).get('sources') or {}).values(),*((old or {}).get('devices') or [])}
        wanted=profile.get('sources') if isinstance(profile,dict) else None; devices=profile.get('devices') if isinstance(profile,dict) else None
        for rows,rule in (((wanted or {}).values() if isinstance(wanted,dict) else (),POLICY_READ),(devices if isinstance(devices,list) else (),POLICY_CONTROL)):
            for entity in rows:
                if entity and entity not in known and (not isinstance(entity,str) or self.hass.states.get(entity) is None or not user.permissions.check_entity(entity,rule)): raise ValueError('Diese Entität ist nicht verfügbar.')
    async def recorded(self,row,days):
        """What Home Assistant still remembers of the chosen sensors."""
        if 'recorder' not in self.hass.config.components: raise ValueError('In Home Assistant ist kein Verlauf vorhanden.')
        if type(days) is not int or not 1<=days<=30: raise ValueError('Ungültige Einstellung.')
        from homeassistant.components.recorder import get_instance,history
        start=dt_util.utcnow()-timedelta(days=days); found={}
        for key,entity in row['sources'].items():
            result=await get_instance(self.hass).async_add_executor_job(partial(history.state_changes_during_period,self.hass,start,None,entity,include_start_time_state=False))
            found[key]=[(dt_util.as_local(x.last_updated),v) for x in result.get(entity,[]) if (v:=number(x)) is not None]
        out=[]; last=None
        for at,value in found.get('g',[]):
            if last is None or (at-last).total_seconds()>=vitals.THIN*60: out.append({'at':vitals.stamp(at),'g':value}); last=at
        for at,value in found.get('s',[]):
            near=lambda key:next((v for t,v in found.get(key,[]) if abs((t-at).total_seconds())<=120),None)
            if (low:=near('d')) is not None: out.append({'at':vitals.stamp(at),'s':value,'d':low,**({'p':p} if (p:=near('p')) is not None else {})})
        if not out: raise ValueError('In Home Assistant ist kein Verlauf vorhanden.')
        return out[-vitals.MAX_IMPORT:]
    async def forget(self,user_id,person):
        if not any(x['owner']==user_id for x in self.data['profiles']): return
        updated=vitals.fork(self.data); vitals.forget(updated,user_id,person); await self.commit(updated); self.follow()

async def async_open(hass,rt):
    store=Store(hass,1,DOMAIN+'_vitals',private=True); data=await store.async_load()
    if data is None: data=vitals.initial()
    # Never replace an unreadable file with an empty one: it may hold years of somebody's readings.
    if not vitals.valid(data): raise ValueError('Invalid Alltagshub health store; refusing unsafe fallback')
    rt['vitals']=Vitals(hass,rt,store,data)
def start(hass,entry,rt):
    service=rt['vitals']; service.follow(); entry.async_on_unload(service.stop); entry.async_on_unload(async_track_time_change(hass,service.tick,second=40))

@websocket_api.websocket_command({'type':'haushalt_planer/vitals',vol.Optional('session'):str,'payload':dict})
@websocket_api.async_response
async def ws_vitals(hass,connection,msg):
    """The diaries this account may see. Kept apart from the household snapshot."""
    from . import authorize,care_services,linked_person,people_names,share_people
    rt=hass.data.get(DOMAIN)
    if not rt: connection.send_error(msg['id'],'not_ready','Integration nicht eingerichtet.'); return
    payload=msg['payload']; action=payload.get('action'); service=rt['vitals']; jobs=[]; result={}
    async with rt['lock']:
        profile=await authorize(hass,rt,connection,msg,'vitals')
        if profile is None: return
        now=dt_util.now(); data=rt['data']; names=people_names(data); user=connection.user; person=linked_person(hass,data,user) or ''; child=profile['role']=='child'; name=names.get(person) or user.name or ''
        updated=vitals.fork(service.data) if action not in ('list','history') else service.data; open_=lambda lead=False: vitals.find(updated,payload.get('id'),user.id,person,child,lead)
        try:
            if not preferences(data)['vitals_enabled']: raise ValueError('Gesundheitswerte sind ausgeschaltet.')
            if action not in vitals.ACTIONS or child and action not in vitals.CHILD_ACTIONS: raise ValueError('Ungültige Aktion.')
            if action=='save':
                service.check(user,payload.get('profile'),vitals.find(updated,payload['id'],user.id,person) if payload.get('id') else None); result['id']=vitals.save(updated,payload,user.id,person,names,now)['id']
            elif action=='delete':
                if payload.get('confirmation')!='DELETE_READINGS': raise ValueError('Bestätigung fehlt.')
                updated['profiles'].remove(open_(True))
            elif action=='history': result=vitals.history(open_(),now,payload.get('days'))
            elif action=='add': reading,jobs=vitals.add(open_(),payload,person,name,now,'child' if child else 'hand'); result['added']={'id':reading['id'],'levels':dict(vitals.levels(reading,open_()['limits']))}
            elif action=='edit': vitals.edit(open_(),payload,now)
            elif action=='remove': vitals.remove(open_(),payload.get('readings'))
            elif action=='import': result['imported']=vitals.bring(open_(True),payload.get('rows'),payload.get('unit','mg'),name,now,'ha' if payload.get('sensor') is True else 'import')
            elif action=='sensor_load': row=open_(True); result['imported']=vitals.bring(row,await service.recorded(row,payload.get('days',10)),'mg','',now,'ha')
            elif action in ('step_done','step_undo'): vitals.step(open_(),payload.get('slot'),action=='step_done',name,now)
            if action not in ('list','history'):
                queued=service.note(updated,jobs,now); await service.commit(updated)
                if action in ('save','delete'): service.follow()
            if action!='history':
                rows=service.data['profiles']
                result.update({'profiles':[vitals.child_view(x,now) for x in rows if x['person']==person and x['self_entry']]} if child else {'profiles':[vitals.view(x,now,user.id,person,names) for x in rows if vitals.may_see(x,user.id,person)],'person':person,'people':await share_people(hass,rt),'phones':sorted(care_services(hass,data))},today=now.date().isoformat(),limits={k:list(v) for k,v in vitals.LIMITS.items()})
        except (ValueError,TypeError,KeyError) as err: connection.send_error(msg['id'],'invalid_input',str(err) if not isinstance(err,KeyError) else 'Ungültige Eingabe.'); return
    connection.send_result(msg['id'],result)
    if jobs: await service.tell(queued)

async def log_reading(hass,call,authorize_action):
    """The action for automations, buttons and voice assistants."""
    from . import linked_person,people_names
    from .household_actions import find_person
    rt=hass.data.get(DOMAIN)
    if not rt: raise HomeAssistantError('Alltagshub is not set up.')
    await authorize_action(call,rt); service=rt['vitals']
    async with rt['lock']:
        data=rt['data']; now=dt_util.now(); updated=vitals.fork(service.data)
        try:
            if not service.on: raise ValueError('Health readings are switched off in Alltagshub.')
            who=find_person(data,call.data['person']); rows=[x for x in updated['profiles'] if x['person']==who]
            if call.context.user_id is not None:
                user=await hass.auth.async_get_user(call.context.user_id); me=linked_person(hass,data,user) or ''; rows=[x for x in rows if vitals.may_see(x,user.id,me)]
            if len(rows)!=1: raise ValueError('There is no diary for this person.')
            at=call.data.get('time'); payload={'g':call.data.get('glucose'),'unit':{'mmol/L':'mmol','mg/dL':'mg'}.get(call.data.get('unit'),rows[0]['unit']),'s':call.data.get('systolic'),'d':call.data.get('diastolic'),'p':call.data.get('pulse'),'note':call.data.get('note',''),'at':vitals.stamp(dt_util.as_local(at)) if at else ''}
            _,jobs=vitals.add(rows[0],payload,'',people_names(data).get(who,'') if call.context.user_id else 'Home Assistant',now,'action')
        except ValueError as err: raise HomeAssistantError(str(err)) from err
        rows=service.note(updated,jobs,now); await service.commit(updated)
    await service.tell(rows)
def register(hass,authorize_action):
    from homeassistant.helpers import config_validation as cv
    websocket_api.async_register_command(hass,ws_vitals); value=lambda low,high:vol.All(vol.Coerce(float),vol.Range(min=low,max=high))
    async def run(call): await log_reading(hass,call,authorize_action)
    hass.services.async_register(DOMAIN,'log_reading',run,schema=vol.Schema({vol.Required('person'):vol.All(str,vol.Length(min=1,max=150)),vol.Optional('glucose'):value(1,800),vol.Optional('unit'):vol.In(('mg/dL','mmol/L')),vol.Optional('systolic'):value(50,300),vol.Optional('diastolic'):value(30,200),vol.Optional('pulse'):value(20,250),vol.Optional('time'):cv.datetime,vol.Optional('note'):vol.All(str,vol.Length(max=200))}))
