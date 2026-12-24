import sys,pathlib;sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[2]))
import custom_components.haushalt_planer  # ours has to be found before the one of the test package
import pytest
from pytest_homeassistant_custom_component.common import MockConfigEntry
from homeassistant.helpers import area_registry as ar,device_registry as dr,entity_registry as er
from test_care_live import start


async def test_devices_of_a_room_are_found_without_a_warning(hass,hass_admin_user,caplog):
    from custom_components.haushalt_planer.ha_areas import area_entities
    entry=MockConfigEntry(domain='demo'); entry.add_to_hass(hass)
    kitchen=ar.async_get(hass).async_create('Kitchen'); hall=ar.async_get(hass).async_create('Hall')
    device=dr.async_get(hass).async_get_or_create(config_entry_id=entry.entry_id,identifiers={('demo','lamp')})
    dr.async_get(hass).async_update_device(device.id,area_id=kitchen.id)
    add=er.async_get(hass).async_get_or_create
    lamp=add('light','demo','lamp',device_id=device.id,config_entry=entry); fan=add('fan','demo','fan'); add('light','demo','lost')
    er.async_get(hass).async_update_entity(fan.entity_id,area_id=hall.id)
    for row in (lamp,fan): hass.states.async_set(row.entity_id,'on')
    found=area_entities(hass,hass_admin_user,{kitchen.id,hall.id})
    assert lamp.entity_id in str(found[kitchen.id]) and fan.entity_id in str(found[hall.id]) and lamp.entity_id not in str(found[hall.id])
    assert 'deprecated' not in caplog.text


@pytest.mark.parametrize('kind,payload',[
    ('change',{'action':'device_records'}),('change',{'action':'move'}),('change',{'action':'shopping_edit','id':[]}),
    ('care',{'action':'room_read','room':['x']}),('care',{'action':'list','room':['x']}),
    ('wall',{'action':'background_delete','id':['x']}),('wall',{'action':'background_delete'}),('wall',{'action':'background_read','id':['x']}),
])
async def test_broken_requests_get_a_clear_answer(hass,hass_ws_client,kind,payload,caplog):
    rt,entry=await start(hass); rt['data']['settings']['medicine_enabled']=True; client=await hass_ws_client(hass); before=rt['data']['revision']; caplog.clear()
    await client.send_json_auto_id({'type':'haushalt_planer/'+kind,'payload':{'revision':before,**payload}})
    answer=await client.receive_json()
    assert answer['success'] or answer['error']['code']!='unknown_error',answer
    assert rt['data']['revision']==before and 'Traceback' not in caplog.text


async def test_a_member_asking_for_a_broken_picture_gets_a_clear_answer(hass,hass_ws_client,hass_read_only_access_token,caplog):
    await start(hass); client=await hass_ws_client(hass,hass_read_only_access_token); caplog.clear()
    await client.send_json_auto_id({'type':'haushalt_planer/wall','payload':{'action':'background_read','id':['x']}})
    assert (await client.receive_json())['error']['code']=='unauthorized' and 'Traceback' not in caplog.text
