import sys,pathlib;sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[2]))
import custom_components.haushalt_planer  # ours has to be found before the one of the test package
from datetime import timedelta
import pytest
from pytest_homeassistant_custom_component.common import MockUser,async_capture_events,async_mock_service
from homeassistant.core import Context
from homeassistant.exceptions import HomeAssistantError
from test_care_live import household,DAY

MMOL={'unit_of_measurement':'mmol/L'}


async def ask(ws,**payload):
    await ws.send_json_auto_id({'type':'haushalt_planer/vitals','payload':payload}); return await ws.receive_json()


async def test_a_diary_with_sensors_warnings_and_privacy(hass,hass_ws_client,hass_admin_user,freezer,caplog):
    rt,entry,pushes,ws=await household(hass,hass_admin_user,freezer,hass_ws_client)
    assert (await ask(ws,action='list'))['error']['message']=='Gesundheitswerte sind ausgeschaltet.'
    await rt['apply'](lambda d,t:d['settings'].update(vitals_enabled=True),'test')
    for entity,value,attributes in (('sensor.sugar','6.1',MMOL),('sensor.upper','unknown',{}),('sensor.lower','unknown',{}),('sensor.beat','unknown',{}),('light.hall','off',{})): hass.states.async_set(entity,value,attributes)
    lights=async_mock_service(hass,'light','turn_on'); events=async_capture_events(hass,'alltagshub_reading_warning')
    profile={'person':'alex','carers':['erna'],'glucose':True,'bp':True,'steps':[{'kind':'bp','times':['07:05'],'weekdays':[],'text':'Secret plan'}],'sources':{'g':'sensor.sugar','s':'sensor.upper','d':'sensor.lower','p':'sensor.beat'},'devices':['light.hall'],'event':True,'warn':'any'}
    assert not (await ask(ws,action='save',profile={**profile,'sources':{'g':'sensor.none'}}))['success']
    made=await ask(ws,action='save',profile=profile); assert made['success'],made; rid=made['result']['id']; service=rt['vitals']
    # Sugar arrives in the unit of the sensor and is compared with the limits.
    freezer.tick(5); hass.states.async_set('sensor.sugar','2.8',MMOL); await hass.async_block_till_done(); row=service.data['profiles'][0]
    assert row['readings'][-1]['g']==50 and row['readings'][-1]['src']=='ha' and len(pushes['alex'])==1 and len(pushes['erna'])==1
    said=pushes['erna'][-1].data; assert '50' not in said['message'] and '2.8' not in said['message'] and said['data']['priority']=='high'
    assert [x.data['entity_id'] for x in lights]==['light.hall'] or [x.data['entity_id'] for x in lights]==[['light.hall']]; assert events[0].data=={'person':'Alex','kind':'glucose','level':'very_low'}
    freezer.tick(5); hass.states.async_set('sensor.sugar','2.7',MMOL); await hass.async_block_till_done(); assert len(pushes['alex'])==1
    # After a restart the same old value is not taken for a new one.
    hass.states.async_set('sensor.sugar','unavailable'); freezer.tick(5); hass.states.async_set('sensor.sugar','2.8',MMOL); await hass.async_block_till_done(); assert len(service.data['profiles'][0]['readings'])==1
    hass.states.async_set('sensor.sugar','5.5',MMOL); await hass.async_block_till_done(); assert service.data['profiles'][0]['again']=={}
    # A cuff reports three values shortly after each other. They become one reading, and it ticks off the planned one.
    for entity,value in (('sensor.upper','128'),('sensor.lower','79'),('sensor.beat','64')): hass.states.async_set(entity,value); await hass.async_block_till_done()
    # The clock is not turned here, because that would end the connection.
    assert set(service._wait)=={rid}; service._wait.pop(rid)(); await service.take(rid,'bp'); last=service.data['profiles'][0]['readings'][-1]; assert (last['s'],last['d'],last['p'])==(128,79,64)
    shown=(await ask(ws,action='list'))['result']['profiles'][0]; assert shown['today'][0]['done'] and shown['now']['bp']['level']=='raised' and 'owner' not in shown
    # Another administrator sees nothing, and learns nothing from guessing the id.
    other=MockUser(name='Other',is_owner=False).add_to_hass(hass); other.groups=hass_admin_user.groups
    with pytest.raises(HomeAssistantError): await hass.services.async_call('haushalt_planer','log_reading',{'person':'Alex','glucose':100},blocking=True,context=Context(user_id=other.id))
    # An automation may write, also in the other unit, and later than now is refused.
    await hass.services.async_call('haushalt_planer','log_reading',{'person':'Alex','glucose':6.0,'unit':'mmol/L','note':'Quiet note'},blocking=True); assert service.data['profiles'][0]['readings'][-1]['g']==108
    with pytest.raises(HomeAssistantError): await hass.services.async_call('haushalt_planer','log_reading',{'person':'Alex','systolic':120},blocking=True)
    with pytest.raises(HomeAssistantError): await hass.services.async_call('haushalt_planer','log_reading',{'person':'Mia','glucose':100},blocking=True)
    added=await ask(ws,action='add',id=rid,s=185,d=100); assert added['result']['added']['levels']['bp']=='severe'
    # Nothing of it is in the household snapshot, and nothing in the log.
    snapshot=str(rt['data'])+str((await _get(ws))); assert 'Secret plan' not in snapshot and 'Quiet note' not in snapshot and 'readings' not in str(rt['data'])
    ours='\n'.join(x.getMessage() for x in caplog.records if x.name.startswith('custom_components')); assert 'Secret plan' not in ours and 'Quiet note' not in ours
    before=len(pushes['alex']); freezer.tick(31*60); await service.tick(); assert len(pushes['alex'])==before+1 and 'again' in pushes['alex'][-1].data['message']


async def test_a_deleted_diary_stops_listening(hass,hass_ws_client,hass_admin_user,freezer):
    rt,entry,pushes,ws=await household(hass,hass_admin_user,freezer,hass_ws_client); await rt['apply'](lambda d,t:d['settings'].update(vitals_enabled=True),'test'); hass.states.async_set('sensor.sugar','6.1',MMOL)
    service=rt['vitals']; rid=(await ask(ws,action='save',profile={'person':'alex','carers':[],'glucose':True,'sources':{'g':'sensor.sugar'}}))['result']['id']; assert not (await ask(ws,action='delete',id=rid))['success']
    # A sensor without any history says so instead of adding nothing silently.
    assert (await ask(ws,action='sensor_load',id=rid))['error']['message']=='In Home Assistant ist kein Verlauf vorhanden.'
    gone=await ask(ws,action='delete',id=rid,confirmation='DELETE_READINGS'); assert gone['result']['profiles']==[] and service.data['profiles']==[]
    before=len(pushes['alex']); hass.states.async_set('sensor.sugar','2.0',MMOL); await hass.async_block_till_done(); assert len(pushes['alex'])==before


async def _get(ws):
    await ws.send_json_auto_id({'type':'haushalt_planer/get'}); return (await ws.receive_json())['result']
