import sys,pathlib;sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[2]))
import custom_components.haushalt_planer  # ours has to be found before the one of the test package
import asyncio
from pytest_homeassistant_custom_component.common import MockUser
from test_care_live import household

GOOGLE='https://places.googleapis.com/v1/places:searchNearby'
KEY='A'*39
VETS={'elements':[
    {'type':'area','id':9,'tags':{'boundary':'administrative','admin_level':'2','ISO3166-1':'DE','ISO3166-1:alpha2':'DE','timezone':'Europe/Berlin'}},
    {'type':'node','id':1,'lat':52.52,'lon':13.41,'tags':{'amenity':'veterinary','name':'Praxis Eins','phone':'+49 555 1','opening_hours':'24/7'}},
    {'type':'node','id':2,'lat':52.51,'lon':13.40,'tags':{'amenity':'veterinary','name':'Praxis Zwei','opening_hours':'off'}}]}


async def ask(ws,**payload):
    await ws.send_json_auto_id({'type':'haushalt_planer/vet','payload':payload}); return await ws.receive_json()


def urls():
    from custom_components.haushalt_planer import vet_search
    return vet_search.OVERPASS


async def test_settings_consent_and_one_request_per_search(hass,hass_ws_client,hass_admin_user,freezer,aioclient_mock,caplog):
    rt,entry,pushes,ws=await household(hass,hass_admin_user,freezer,hass_ws_client)
    aioclient_mock.post(urls(),json=VETS); aioclient_mock.post(GOOGLE,status=403,text='{}')
    # Without the pets module nobody can ask at all.
    assert (await ask(ws,action='status'))['error']['code']=='unauthorized'
    await rt['apply'](lambda d,t:d['settings'].update(pets_enabled=True),'test')
    assert (await ask(ws,action='status'))['result']['provider']=='off'
    assert (await ask(ws,action='search',geo=[52.5,13.4],km=15,consent='off'))['error']['message']=='Die Suche ist ausgeschaltet.' and aioclient_mock.call_count==0
    assert not (await ask(ws,action='configure',provider='osm'))['success']
    assert (await ask(ws,action='configure',provider='osm',confirmed=True,region='Testland',phone='0555 112',link='https://example.org/'))['result']['provider']=='osm'
    # Configuring asks nothing either, and neither does the own position.
    hass.states.async_set('person.alex','home',{'user_id':hass_admin_user.id,'latitude':52.5,'longitude':13.4}); mine=await ask(ws,action='mine')
    assert mine['result']['spot']['geo'] and aioclient_mock.call_count==0
    assert (await ask(ws,action='search',geo=[52.5,13.4],km=15,consent='google'))['error']['message']=='Bestätigung fehlt.' and aioclient_mock.call_count==0
    found=(await ask(ws,action='search',geo=[52.512345,13.412345],km=15,consent='osm'))['result']
    assert aioclient_mock.call_count==1 and [(x['name'],x['state']) for x in found['rows'] if x['state']!='closed'][0]==('Praxis Eins','open')
    sent=str(aioclient_mock.mock_calls[0]); assert '52.512' in sent and '52.512345' not in sent and 'Alex' not in sent and 'Testland' not in sent
    # The key never comes back, and a refusal of Google asks nobody else.
    assert (await ask(ws,action='configure',provider='google',key=KEY,confirmed=True))['result']=={'provider':'google','region':'','phone':'','link':'','has_key':True}
    assert 'Schlüssel' in (await ask(ws,action='search',geo=[52.5,13.4],km=15,consent='google'))['error']['message'] and aioclient_mock.call_count==2
    log='\n'.join(x.getMessage() for x in caplog.records if x.name.startswith('custom_components')); assert KEY not in log and '52.5' not in log
    assert KEY not in str(rt['data']) and not any(KEY in str(x.attributes) or 'Praxis Eins' in str(x.attributes) for x in hass.states.async_all())
    # A restart keeps the settings and nothing of an answer.
    assert await hass.config_entries.async_reload(entry.entry_id); await hass.async_block_till_done(); rt=hass.data['haushalt_planer']
    assert rt['vet_search']['key']==KEY and (await ask(ws,action='status'))['result']['has_key'] and 'Praxis Eins' not in str(rt['vet_search'])


async def test_only_administrators_change_it_and_rights_are_checked_before_the_answer(hass,hass_ws_client,hass_admin_user,freezer,aioclient_mock,hass_access_token):
    rt,entry,pushes,ws=await household(hass,hass_admin_user,freezer,hass_ws_client); await rt['apply'](lambda d,t:d['settings'].update(pets_enabled=True),'test')
    assert (await ask(ws,action='configure',provider='osm',confirmed=True))['success']
    release=asyncio.Event()
    async def slow(method,url,data):
        await release.wait(); from pytest_homeassistant_custom_component.test_util.aiohttp import AiohttpClientMockResponse
        return AiohttpClientMockResponse(method,url,json=VETS)
    aioclient_mock.post(urls(),side_effect=slow)
    await ws.send_json_auto_id({'type':'haushalt_planer/vet','payload':{'action':'search','geo':[52.5,13.4],'km':15,'consent':'osm'}})
    while not aioclient_mock.call_count: await asyncio.sleep(0)
    # A second tap meanwhile is refused, and once the module is switched off the late answer is not handed out.
    second=await ask(ws,action='search',geo=[52.5,13.4],km=15,consent='osm'); assert second['error']['message']=='Es läuft schon eine Suche.' and aioclient_mock.call_count==1
    await rt['apply'](lambda d,t:d['settings'].update(pets_enabled=False),'test'); release.set(); late=await ws.receive_json(); assert late['error']['code']=='unauthorized' and 'result' not in late and not rt['vet_asking']
    await rt['apply'](lambda d,t:d['settings'].update(pets_enabled=True),'test')
    hass_admin_user.groups=[]; assert (await ask(ws,action='configure',provider='off'))['error']['code']=='unauthorized' and rt['vet_search']['provider']=='osm'
