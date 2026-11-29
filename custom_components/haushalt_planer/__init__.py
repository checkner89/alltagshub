import asyncio
import logging
from copy import deepcopy
from pathlib import Path
from datetime import timedelta,date
import voluptuous as vol
from homeassistant.components import frontend,panel_custom,websocket_api
from homeassistant.components.http import StaticPathConfig
from homeassistant.helpers.storage import Store
from homeassistant.helpers.event import async_track_time_change
from homeassistant.util import dt as dt_util
from .planner import initial,clean,ensure,generate,monday,closed,edit_occurrence,available_on,configure,calendar_view,reminder_jobs,statistics,set_actual,toggle_done
_LOGGER=logging.getLogger(__name__)
DOMAIN='haushalt_planer'; URL='/haushalt_planer_static'
async def async_setup(hass,config):
    await hass.http.async_register_static_paths([StaticPathConfig(URL,str(Path(__file__).parent/'static'),False)])
    websocket_api.async_register_command(hass,ws_get); websocket_api.async_register_command(hass,ws_change)
    return True
async def async_setup_entry(hass,entry):
    store=Store(hass,1,DOMAIN); data=await store.async_load() or initial()
    rt={'store':store,'data':data,'lock':asyncio.Lock()}
    hass.data[DOMAIN]=rt
    async def refresh_week(now):
        async with rt['lock']:
            if hass.data.get(DOMAIN) is not rt: return
            updated=deepcopy(rt['data'])
            if ensure(updated,dt_util.now().date()):
                updated['revision']+=1
                await store.async_save(updated)
                rt['data']=updated
    await refresh_week(dt_util.now())
    async def dispatch_reminders(now):
        async with rt['lock']:
            if hass.data.get(DOMAIN) is not rt: return
            updated=deepcopy(rt['data']); local=dt_util.now(); changed=ensure(updated,local.date())
            jobs=reminder_jobs(updated,local.date(),local.strftime('%H:%M'),hass.config.language)
            if jobs:
                sent=updated.setdefault('reminder_sent',{})
                sent.update({job['key']:local.date().isoformat() for job in jobs})
                cutoff=(local.date()-timedelta(days=2)).isoformat()
                updated['reminder_sent']={k:v for k,v in sent.items() if v>=cutoff}
            if changed: updated['revision']+=1
            if changed or jobs:
                await store.async_save(updated); rt['data']=updated
        for job in jobs:
            if hass.data.get(DOMAIN) is not rt: return
            if not hass.services.has_service('notify',job['service']):
                _LOGGER.warning('Configured household mobile notification action is unavailable'); continue
            try:
                await hass.services.async_call('notify',job['service'],{'title':job['title'],'message':job['message']},blocking=True)
            except Exception:
                _LOGGER.exception('Household reminder delivery failed')
    await panel_custom.async_register_panel(hass,frontend_url_path=DOMAIN,webcomponent_name='haushalt-planer-panel',sidebar_title='Haushalt' if str(hass.config.language).lower().startswith('de') else 'Household',sidebar_icon='mdi:home-heart',module_url=URL+'/panel.js?v=0.1.9',require_admin=False)
    entry.async_on_unload(async_track_time_change(hass,refresh_week,hour=0,minute=5,second=0))
    entry.async_on_unload(async_track_time_change(hass,dispatch_reminders,second=0))
    return True
async def async_unload_entry(hass,entry):
    frontend.async_remove_panel(hass,DOMAIN); hass.data.pop(DOMAIN,None); return True
def snapshot(data,today,requested=None):
    key=monday(today).isoformat()
    next_week=monday(today)+timedelta(weeks=1)
    preview=generate(data,next_week)
    rows=data['weeks'].get(key,[])
    return {'version':'0.1.9','statistics':statistics(data,today),**calendar_view(data,today,requested),'people':data['people'],'tasks':data['tasks'],'revision':data['revision'],'today':today.isoformat(),'week':key,'rows':rows,'overdue':[r for k,items in data['weeks'].items() if k<key for r in items if not closed(r)],'next_week':next_week.isoformat(),'next_rows':preview}
@websocket_api.websocket_command({'type':'haushalt_planer/get',vol.Optional('week'):str})
@websocket_api.async_response
async def ws_get(hass,connection,msg):
    rt=hass.data.get(DOMAIN)
    if not rt: connection.send_error(msg['id'],'not_ready','Integration nicht eingerichtet.'); return
    async with rt['lock']:
        data=deepcopy(rt['data']); today=dt_util.now().date()
        if ensure(data,today): data['revision']+=1; await rt['store'].async_save(data); rt['data']=data
        try: result=snapshot(data,today,msg.get('week'))
        except (ValueError,TypeError) as err: connection.send_error(msg['id'],'invalid_input',str(err)); return
        connection.send_result(msg['id'],result)
@websocket_api.websocket_command({'type':'haushalt_planer/change','payload':dict})
@websocket_api.async_response
async def ws_change(hass,connection,msg):
    rt=hass.data.get(DOMAIN)
    if not rt: connection.send_error(msg['id'],'not_ready','Integration nicht eingerichtet.'); return
    payload=msg['payload']; action=payload.get('action')
    if action not in ('toggle','actual') and not connection.user.is_admin: connection.send_error(msg['id'],'unauthorized','Nur Administratoren dürfen Einstellungen ändern.'); return
    async with rt['lock']:
        data=deepcopy(rt['data']); today=dt_util.now().date(); ensure(data,today); week=monday(today); key=week.isoformat()
        try:
            if action=='toggle':
                row=next((r for rows in data['weeks'].values() for r in rows if r['id']==payload.get('id')),None)
                if row is None or row.get('skipped') or type(payload.get('done')) is not bool: raise ValueError('Aufgabe nicht gefunden.')
                toggle_done(row,payload['done'],dt_util.now())
            elif action=='actual':
                row=next((r for rows in data['weeks'].values() for r in rows if r['id']==payload.get('id')),None)
                if row is None: raise ValueError('Aufgabe nicht gefunden.')
                if 'minutes' not in payload: raise ValueError('Ist-Zeit muss zwischen 1 und 1440 Minuten liegen.')
                set_actual(row,payload['minutes'])
            elif action=='configure':
                if type(payload.get('revision')) is not int or payload['revision']!=rt['data']['revision']: raise ValueError('Plan wurde geändert. Bitte neu laden.')
                previous={p['id']:p.get('reminder',{}) for p in data['people']}
                configure(data,payload.get('people'),payload.get('tasks'),today)
                for person in data['people']:
                    cfg=person['reminder']; old=previous.get(person['id'],{})
                    if cfg['enabled'] and (not old.get('enabled') or old.get('service')!=cfg['service']) and not hass.services.has_service('notify',cfg['service']): raise ValueError('Benachrichtigungsgerät nicht verfügbar.')
            elif action=='reassign':
                row=next((r for r in data['weeks'][key] if r['id']==payload.get('id')),None); who=payload.get('person'); person=next((p for p in data['people'] if p['id']==who),None)
                if not row or closed(row) or (who and (not person or not available_on(person,date.fromisoformat(row['date'])))): raise ValueError('Ungültige Zuweisung.')
                row['person']=who or ''; row['person_name']=person['name'] if person else 'Nicht zugeteilt'; row['manual']=True
            elif action in ('move','swap','skip'):
                edit_occurrence(data,week,today,payload)
            else: raise ValueError('Unbekannte Aktion.')
        except (ValueError,TypeError,AttributeError) as err: connection.send_error(msg['id'],'invalid_input',str(err)); return
        data['revision']+=1; await rt['store'].async_save(data); rt['data']=data
        connection.send_result(msg['id'],snapshot(data,today))
