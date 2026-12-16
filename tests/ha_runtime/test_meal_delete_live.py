import sys,pathlib;sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[2]/'custom_components'))
from unittest.mock import patch
from pytest_homeassistant_custom_component.common import MockConfigEntry
from homeassistant.util import dt as dt_util
from homeassistant.setup import async_setup_component

# Regression for #141: deleting a meal, a recipe and archiving maintenance through the real
# websocket path must work for an HA administrator and for an unconfigured (legacy) household account.
async def _setup(hass):
    import haushalt_planer as hp
    assert await async_setup_component(hass,'http',{})
    entry=MockConfigEntry(domain='haushalt_planer',data={},title='Alltagshub');entry.add_to_hass(hass)
    with patch('homeassistant.components.panel_custom.async_register_panel'), patch.object(hass.config_entries,'async_forward_entry_setups'):
        assert await hp.async_setup(hass,{})
        assert await hp.async_setup_entry(hass,entry) is not False
    await hass.async_block_till_done()
    return hass.data['haushalt_planer']

async def _delete_meal(client,rt):
    today=dt_util.now().date().isoformat()
    rt['data'].setdefault('settings',{})['meals_enabled']=True
    rt['data']['meals']=[{'id':'m1','date':today,'slot':'dinner','title':'Feta pasta','servings':2,'recipe_id':'','base_servings':0,'note':''}]
    await client.send_json_auto_id({'type':'haushalt_planer/change','payload':{'action':'meal_delete','id':'m1'}})
    return await client.receive_json()

async def test_admin_can_delete_meal(hass,hass_ws_client):
    rt=await _setup(hass)
    client=await hass_ws_client(hass)
    msg=await _delete_meal(client,rt)
    assert msg['success'],msg
    assert rt['data']['meals']==[]

async def test_household_member_can_delete_meal(hass,hass_ws_client,hass_read_only_access_token):
    rt=await _setup(hass)
    client=await hass_ws_client(hass,hass_read_only_access_token)
    msg=await _delete_meal(client,rt)
    assert msg['success'],msg
    assert rt['data']['meals']==[]
