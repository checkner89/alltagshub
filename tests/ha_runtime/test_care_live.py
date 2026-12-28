import sys,pathlib;sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[2]))
import custom_components.haushalt_planer  # the test package brings its own custom_components folder; ours has to be found first
from datetime import date,timedelta
from unittest.mock import patch
from pytest_homeassistant_custom_component.common import MockConfigEntry,MockUser,async_mock_service
from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import Context
from homeassistant.helpers.dispatcher import async_dispatcher_send
from homeassistant.setup import async_setup_component
from homeassistant.util import dt as dt_util
from custom_components.haushalt_planer.entity import CARE_SIGNAL


async def start(hass,data=None):
    for name in ('http','homeassistant','websocket_api'): assert await async_setup_component(hass,name,{})
    hass.config.components.update(('frontend','panel_custom'))  # no web interface needed here
    hass.data['frontend_extra_module_url']=set()
    entry=MockConfigEntry(domain='haushalt_planer',data=data or {},title='Alltagshub');entry.add_to_hass(hass)
    with patch('homeassistant.components.panel_custom.async_register_panel'):
        assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    return hass.data['haushalt_planer'],entry


# A Monday ahead of the real clock: timers only fire forwards, and on free days the later wake-up time counts.
DAY=(date.today()+timedelta(days=35-date.today().weekday())).isoformat()


async def household(hass,admin,freezer,connect):
    await hass.config.async_set_time_zone('UTC')
    pushes={name:async_mock_service(hass,'notify','mobile_app_'+name) for name in ('alex','erna')}
    hass.states.async_set('person.alex','home',{'user_id':admin.id})
    rt,entry=await start(hass)
    ws=await connect(hass)  # sign in before the clock is moved, the token is only valid for minutes
    freezer.move_to(DAY+' 07:00:00+00:00')
    def seed(d,t):
        from custom_components.haushalt_planer.planner import configure
        base={'days':[0,1,2,3,4,5,6],'budget':0,'absences':[]}
        configure(d,[{**base,'id':'alex','name':'Alex','entity':'person.alex','reminder':{'service':'mobile_app_alex','language':'en'}},{**base,'id':'erna','name':'Erna','reminder':{'service':'mobile_app_erna','language':'de','quiet':True}},{**base,'id':'mia','name':'Mia'}],[],t)
        d['settings'].update(medicine_enabled=True)
    await rt['apply'](seed,'test')
    return rt,entry,pushes,ws


async def tick(hass,freezer,when):
    """Move the clock without firing real timers, which would also close the test connection."""
    freezer.move_to(when); await hass.data['haushalt_planer']['care_tick'](dt_util.now())
    async_dispatcher_send(hass,CARE_SIGNAL); await hass.async_block_till_done()


async def test_reminder_button_and_privacy(hass,hass_ws_client,hass_admin_user,freezer):
    rt,entry,pushes,ws=await household(hass,hass_admin_user,freezer,hass_ws_client)
    async def call(**payload):
        await ws.send_json_auto_id({'type':'haushalt_planer/care','payload':payload}); return await ws.receive_json()
    saved=await call(action='save',medicine={'person':'erna','name':'Secret drops','times':['08:00'],'carers':['alex'],'missed':60,'stock':10})
    assert saved['success'],saved
    await tick(hass,freezer,DAY+' 08:00:11+00:00')
    assert len(pushes['erna'])==1 and not pushes['alex']
    push=pushes['erna'][0].data
    # Quiet hours do not stop a dose, and the lock screen shows no medicine.
    assert push['title']=='Zeit für das Medikament' and 'Secret' not in str(push)
    await tick(hass,freezer,DAY+' 09:00:11+00:00')
    assert pushes['alex'][-1].data['message']=='Erna: 09:00' or pushes['alex'][-1].data['message']=='Erna: 08:00'
    button=pushes['alex'][-1].data['data']['actions'][0]['action']
    stranger=MockUser(name='Stranger',is_owner=False).add_to_hass(hass)
    for user in (None,stranger.id):
        hass.bus.async_fire('mobile_app_notification_action',{'action':button},context=Context(user_id=user)); await hass.async_block_till_done()
        assert rt['care']['medicines'][0]['log']==[]
    hass.bus.async_fire('mobile_app_notification_action',{'action':button},context=Context(user_id=hass_admin_user.id)); await hass.async_block_till_done()
    row=rt['care']['medicines'][0]
    assert row['stock']==9 and row['log'][0]['by_name']=='Alex' and row['log'][0]['slot']==DAY+'T08:00'
    # The reminder disappears on every phone.
    assert pushes['erna'][-1].data['message']=='clear_notification' and pushes['alex'][-1].data['message']=='clear_notification'


async def test_medicines_stay_private(hass,hass_ws_client,hass_admin_user,freezer):
    rt,entry,pushes,ws=await household(hass,hass_admin_user,freezer,hass_ws_client)
    async def call(**payload):
        await ws.send_json_auto_id({'type':'haushalt_planer/care','payload':payload}); return await ws.receive_json()
    await call(action='save',medicine={'person':'erna','name':'Secret drops','times':['08:00']})
    row=rt['care']['medicines'][0]; rid=row['id']
    # Nothing of this is part of the household snapshot, the diagnostics or the household data.
    from custom_components.haushalt_planer import diagnostics
    await ws.send_json_auto_id({'type':'haushalt_planer/get'}); snap=await ws.receive_json()
    report=await diagnostics.async_get_config_entry_diagnostics(hass,entry)
    assert 'Secret drops' not in str(snap)+str(report)+str(rt['data'])
    # An administrator who is neither carer nor creator gets no exception.
    row['owner']='someone-else'; row['carers']=[]
    assert (await call(action='list'))['result']['medicines']==[]
    for action in ('history','take','delete'): assert not (await call(action=action,id=rid,slot=DAY+'T08:00',confirmation='DELETE_MEDICINE'))['success']


async def test_room_display_help_and_sensor(hass,hass_ws_client,hass_admin_user,freezer):
    rt,entry,pushes,ws=await household(hass,hass_admin_user,freezer,hass_ws_client)
    async def call(**payload):
        await ws.send_json_auto_id({'type':'haushalt_planer/care','payload':payload}); return await ws.receive_json()
    room={'style':'care','sleep':'22:00','wake':'08:00','wake_free':'09:00','help':True,'contacts':['alex','mia']}
    assert (await call(action='room_save',person='erna',room=room))['success']
    await hass.async_block_till_done()
    sensor=next(x for x in hass.states.async_all('binary_sensor') if 'may_get_up' in x.entity_id)
    assert sensor.state=='off'
    await tick(hass,freezer,DAY+' 08:00:00+00:00'); assert hass.states.get(sensor.entity_id).state=='on'
    events=[]; hass.bus.async_listen('alltagshub_help_requested',lambda e:events.append(e.data))
    asked=(await call(action='help',person='erna'))['result']; await hass.async_block_till_done()
    # Mia has no phone, and the display says who really got the message.
    assert asked['call']['sent']==['Alex'] and 'token' not in asked['call'] and events==[{'person':'Erna'}]
    again=await call(action='help',person='erna'); assert again['success'] and len(pushes['alex'])==1
    button=pushes['alex'][0].data['data']['actions'][0]['action']
    hass.bus.async_fire('mobile_app_notification_action',{'action':button},context=Context(user_id=hass_admin_user.id)); await hass.async_block_till_done()
    assert (await call(action='room_read',person='erna'))['result']['call']['coming']=='Alex'
    assert (await call(action='help_done',person='erna'))['result']['call'] is None
    # The display may tick off a released dose, and only that.
    base={'person':'erna','times':['08:30']}
    await call(action='save',medicine={**base,'name':'Shown','self_take':True}); await call(action='save',medicine={**base,'name':'Hidden'})
    shown={x['name']:x['id'] for x in rt['care']['medicines']}
    view=(await call(action='room_read',person='erna'))['result']; assert [x['name'] for x in view['medicines']]==['Shown']
    assert (await call(action='take',room='erna',id=shown['Shown'],slot=DAY+'T08:30'))['success']
    assert not (await call(action='take',room='erna',id=shown['Hidden'],slot=DAY+'T08:30'))['success']
    assert (await call(action='room_delete',person='erna'))['success']; await hass.async_block_till_done()
    assert hass.states.get(sensor.entity_id) is None


async def test_store_survives_a_restart_and_is_never_replaced(hass,hass_storage,hass_admin_user):
    hass_storage['haushalt_planer_care']={'version':1,'key':'haushalt_planer_care','data':{'schema':9}}
    entry=MockConfigEntry(domain='haushalt_planer',data={},title='Alltagshub');entry.add_to_hass(hass)
    for name in ('http','homeassistant','websocket_api'): assert await async_setup_component(hass,name,{})
    hass.config.components.update(('frontend','panel_custom'))
    hass.data['frontend_extra_module_url']=set()
    with patch('homeassistant.components.panel_custom.async_register_panel'): assert not await hass.config_entries.async_setup(entry.entry_id)
    assert entry.state in (ConfigEntryState.SETUP_ERROR,ConfigEntryState.SETUP_RETRY)
    assert hass_storage['haushalt_planer_care']['data']=={'schema':9}


async def test_a_stop_during_the_handover_neither_loses_nor_doubles_a_reminder(hass,hass_ws_client,hass_admin_user,freezer):
    rt,entry,pushes,ws=await household(hass,hass_admin_user,freezer,hass_ws_client)
    await ws.send_json_auto_id({'type':'haushalt_planer/care','payload':{'action':'save','medicine':{'person':'erna','name':'Drops','times':['08:00','09:00'],'again':0,'missed':0}}}); assert (await ws.receive_json())['success']
    async def restart():
        assert await hass.config_entries.async_unload(entry.entry_id); await hass.async_block_till_done()
        with patch('homeassistant.components.panel_custom.async_register_panel'): assert await hass.config_entries.async_setup(entry.entry_id)
        await hass.async_block_till_done()
    class Stopped(Exception): pass
    # Right before the handover: written down, never handed over.
    freezer.move_to(DAY+' 08:00:11+00:00')
    with patch('custom_components.haushalt_planer.care_push',side_effect=Stopped):
        try: await hass.data['haushalt_planer']['care_tick'](dt_util.now())
        except Stopped: pass
    assert not pushes['erna'] and len(hass.data['haushalt_planer']['care']['outbox'])==1
    await restart(); await tick(hass,freezer,DAY+' 08:01:11+00:00')
    assert len(pushes['erna'])==1; tag=pushes['erna'][0].data['data']['tag']
    await tick(hass,freezer,DAY+' 08:02:11+00:00'); assert len(pushes['erna'])==1 and 'outbox' not in hass.data['haushalt_planer']['care']
    # Right after an answered handover: nothing is repeated.
    await tick(hass,freezer,DAY+' 09:00:11+00:00'); assert len(pushes['erna'])==2 and pushes['erna'][1].data['data']['tag']!=tag
    await restart(); await tick(hass,freezer,DAY+' 09:01:11+00:00'); assert len(pushes['erna'])==2
    # Handed over, but the answer was never written down: once more under the same tag, so the phone replaces it.
    from custom_components.haushalt_planer import care as rules
    live=hass.data['haushalt_planer']; row=live['care']['medicines'][0]; slot=DAY+'T09:00'
    live['care']['outbox']=[{'id':'a'*32,'at':DAY+'T09:01:11+00:00','n':1,'job':{'medicine':row['id'],'person':'erna','slot':slot,'time':'09:00','name':'','dose':'','type':'due','token':row['sent'][slot]['token'],'service':'mobile_app_erna','to':'erna'}}]
    await tick(hass,freezer,DAY+' 09:02:11+00:00'); assert len(pushes['erna'])==3 and pushes['erna'][2].data['data']['tag']==pushes['erna'][1].data['data']['tag']
    assert rules.valid(hass.data['haushalt_planer']['care'])
