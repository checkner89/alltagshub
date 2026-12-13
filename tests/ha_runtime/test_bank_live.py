import sys,pathlib;sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[2]/'custom_components'))
from unittest.mock import patch
from pytest_homeassistant_custom_component.common import MockConfigEntry
from homeassistant.setup import async_setup_component

async def test_bank_callback_rejects_unknown_state_and_links_valid_one(hass,hass_client_no_auth):
    import haushalt_planer as hp
    from haushalt_planer import enable_banking as eb
    from haushalt_planer.finance import change_finance
    assert await async_setup_component(hass,'http',{})
    entry=MockConfigEntry(domain='haushalt_planer',data={},title='Alltagshub');entry.add_to_hass(hass)
    with patch('homeassistant.components.panel_custom.async_register_panel'), patch.object(hass.config_entries,'async_forward_entry_setups'):
        assert await hp.async_setup(hass,{})
        assert await hp.async_setup_entry(hass,entry) is not False
    rt=hass.data['haushalt_planer']
    change_finance(rt['private_data'],{'action':'create','id':'b'*32,'name':'Konto'},'owner',{'owner'})
    client=await hass_client_no_auth()
    response=await client.get(eb.CALLBACK_PATH+'?state=unknown&code=x',allow_redirects=False)
    assert response.status==302 and response.headers['Location'].endswith('bank=cancelled')
    from homeassistant.util import dt as dt_util
    state=eb.new_pending(rt['bank'],'owner','b'*32,dt_util.utcnow())
    session={'session_id':'s','aspsp':{'name':'Testbank'},'accounts':[{'uid':'acc','account_id':{'iban':'DE89370400440532013000'},'name':'Giro'}]}
    with patch.object(hp,'bank_api',return_value=session):
        response=await client.get(eb.CALLBACK_PATH+'?state='+state+'&code=abc',allow_redirects=False)
    assert response.headers['Location'].endswith('bank=linked')
    assert eb.links_for(rt['bank'],'b'*32)[0]['uid']=='acc'
    response=await client.get(eb.CALLBACK_PATH+'?state='+state+'&code=abc',allow_redirects=False)
    assert response.headers['Location'].endswith('bank=cancelled')
    await hp.async_unload_entry(hass,entry)
