import sys,pathlib;sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[2]))
import custom_components.haushalt_planer  # ours has to be found before the one of the test package
from datetime import date,timedelta
import pytest
from pytest_homeassistant_custom_component.common import MockUser
from homeassistant.core import Context
from homeassistant.exceptions import HomeAssistantError
from homeassistant.setup import async_setup_component
from test_care_live import start,DAY  # a Monday

LIST='todo.alltagshub_packliste'
day=lambda n:(date.fromisoformat(DAY)+timedelta(days=n)).isoformat()


async def test_the_next_trip_in_home_assistant(hass,freezer,hass_ws_client):
    await hass.config.async_set_time_zone('UTC'); assert await async_setup_component(hass,'todo',{}); rt,entry=await start(hass)
    ws=await hass_ws_client(hass); freezer.move_to(DAY+' 08:00:00+00:00')  # signed in before the clock moves
    def seed(d,t):
        from custom_components.haushalt_planer.planner import configure
        configure(d,[{'days':[0,1,2,3,4,5,6],'budget':0,'absences':[],'id':'p1','name':'Alex'}],[],t); d['settings']['trips_enabled']=True
    await rt['apply'](seed,'test'); await hass.async_block_till_done()
    # Nothing appears before somebody plans a trip.
    assert hass.states.get(LIST) is None and hass.states.get('sensor.alltagshub_tage_bis_reise') is None
    with pytest.raises(HomeAssistantError): await hass.services.async_call('haushalt_planer','add_packing_item',{'name':'Hat'},blocking=True)
    await ws.send_json({'id':1,'type':'haushalt_planer/change','payload':{'action':'trip_save','title':'Sea','place':'Beach','start':day(4),'end':day(8),'kinds':['beach'],'people':['p1']}}); answer=await ws.receive_json(); assert answer['success'],answer
    assert answer['result']['trips']['rows'][0]['title']=='Sea'; await hass.async_block_till_done()
    assert hass.states.get('sensor.alltagshub_tage_bis_reise').state=='4'; left=int(hass.states.get('sensor.alltagshub_packliste_offen').state); assert left>20 and int(hass.states.get(LIST).state)==left
    assert hass.states.get('calendar.alltagshub_reisen').attributes['message']=='Sea'
    # Assist and automations use the list like any other.
    await hass.services.async_call('todo','add_item',{'item':'Kite'},target={'entity_id':LIST},blocking=True); rows=(await hass.services.async_call('todo','get_items',{},target={'entity_id':LIST},blocking=True,return_response=True))[LIST]['items']; assert 'Kite' in [x['summary'] for x in rows] and '5 × Socks' in [x['summary'] for x in rows]
    await hass.services.async_call('todo','update_item',{'item':'Kite','status':'completed'},target={'entity_id':LIST},blocking=True); assert int(hass.states.get(LIST).state)==left
    assert (await hass.services.async_call('haushalt_planer','add_packing_item',{'name':'Hat','person':'Alex','trip':'beach'},blocking=True,return_response=True))['trip']=='Sea'
    stranger=MockUser(name='Guest').add_to_hass(hass)
    with pytest.raises(HomeAssistantError): await hass.services.async_call('todo','add_item',{'item':'Bad'},target={'entity_id':LIST},blocking=True,context=Context(user_id=stranger.id+'x'))
    await rt['apply'](lambda d,t:d['settings'].update(trips_enabled=False),'test'); await hass.async_block_till_done(); assert hass.states.get(LIST).state=='unavailable'
