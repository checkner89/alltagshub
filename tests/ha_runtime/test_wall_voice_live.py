import sys,pathlib;sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[2]/'custom_components'))
from datetime import timedelta
from unittest.mock import patch
from pytest_homeassistant_custom_component.common import MockConfigEntry
from homeassistant.setup import async_setup_component
from homeassistant.core import Context


async def setup(hass):
    import haushalt_planer as hp
    assert await async_setup_component(hass,'http',{})
    assert await async_setup_component(hass,'homeassistant',{})
    assert await async_setup_component(hass,'conversation',{})
    assert await async_setup_component(hass,'todo',{})
    entry=MockConfigEntry(domain='haushalt_planer',data={},title='Alltagshub');entry.add_to_hass(hass)
    with patch('homeassistant.components.panel_custom.async_register_panel'), patch.object(hass.config_entries,'async_forward_entry_setups'):
        assert await hp.async_setup(hass,{})
        assert await hp.async_setup_entry(hass,entry) is not False
    await hass.async_block_till_done()
    rt=hass.data['haushalt_planer']
    def seed(d,t):
        from haushalt_planer.planner import configure
        configure(d,[{'id':'p1','name':'Mia','days':[0,1,2,3,4,5,6],'budget':0,'absences':[]}],[{'id':'t1','name':'Zimmer aufräumen','description':'','planned':True,'days':[0,1,2,3,4,5,6],'count':7,'minutes':10,'fixed':'','mode':'weekly','every':1,'monthday':1,'anchor':(t-timedelta(days=t.weekday())).isoformat()}],t)
        d['meals']=[{'id':'m1','date':t.isoformat(),'slot':'dinner','title':'Pizza','servings':2,'recipe_id':''}]
        d['shopping']=[{'id':'s1','name':'Milch','quantity':'2 l','note':'','category':'other','done':False}]
    await rt['apply'](seed,'test')
    return rt


async def ask(hass,text,language,user_id=None):
    from homeassistant.components import conversation
    result=await conversation.async_converse(hass,text,None,Context(user_id=user_id),language=language)
    return result.response.speech['plain']['speech']


async def test_assist_answers_and_completes(hass,hass_admin_user):
    hass.config.language='de'
    rt=await setup(hass)
    assert await ask(hass,'Was gibt es heute zu essen?','de',hass_admin_user.id)=='Heute gibt es Pizza.'
    assert await ask(hass,'Was steht auf der Einkaufsliste','de',hass_admin_user.id)=='Auf der Einkaufsliste steht 1 Sache: Milch (2 l).'
    assert await ask(hass,'Was muss Mia heute machen','de',hass_admin_user.id)=='Mia hat heute noch: Zimmer aufräumen.'
    assert await ask(hass,"What's for dinner today",'en',hass_admin_user.id)=='Today: Pizza.'
    assert await ask(hass,"Qu'est-ce qu'on mange ce soir ?",'fr',hass_admin_user.id)=="Aujourd'hui : Pizza."
    assert await ask(hass,'Wat moeten we kopen','nl',hass_admin_user.id)=='Er staat 1 item op de boodschappenlijst: Milch (2 l).'
    assert await ask(hass,'Co Mia ma dziś do zrobienia','pl',hass_admin_user.id)=='Mia ma jeszcze: Zimmer aufräumen.'
    assert await ask(hass,'Hvad skal vi købe','da',hass_admin_user.id)=='Der er 1 vare på indkøbslisten: Milch (2 l).'
    assert await ask(hass,'¿Qué cenamos hoy?','es',hass_admin_user.id)=='Hoy: Pizza.'
    assert await ask(hass,'Cosa mangiamo stasera','it',hass_admin_user.id)=='Oggi: Pizza.'
    assert await ask(hass,'Vad står på inköpslistan','sv',hass_admin_user.id)=='Det finns 1 vara på inköpslistan: Milch (2 l).'
    assert await ask(hass,'Was gibt es heute zu essen?','de')=='Bitte nutze ein berechtigtes Konto in Alltagshub.'
    # No implicit write from an anonymous speaker, even for an exact name.
    assert await ask(hass,'Zimmer aufräumen ist erledigt','de')=='Bitte nutze ein berechtigtes Konto in Alltagshub.'
    assert 'Nächste sieben Tage:' in await ask(hass,'Alltagshub Wochenüberblick','de',hass_admin_user.id)
    from homeassistant.util import dt as dt_util
    today=dt_util.now().date().isoformat()
    row=next(r for rows in rt['data']['weeks'].values() for r in rows if r['date']==today)
    assert not row['done']


async def test_wall_pin_and_imports_over_websocket(hass,hass_ws_client,hass_admin_user):
    hass.config.language='de'
    rt=await setup(hass)
    hass.states.async_set('todo.bring_einkauf','2',{'friendly_name':'Bring Einkauf'})
    async def fake_get_items(call):
        return {'todo.bring_einkauf':{'items':[{'summary':'Äpfel','status':'needs_action','uid':'1'},{'summary':'Milch (2 l)','status':'needs_action','uid':'2'}]}}
    from homeassistant.core import SupportsResponse
    hass.services.async_remove('todo','get_items')
    hass.services.async_register('todo','get_items',fake_get_items,supports_response=SupportsResponse.ONLY)
    ws=await hass_ws_client(hass)
    async def call(kind,payload):
        await ws.send_json_auto_id({'type':'haushalt_planer/'+kind,'payload':payload})
        return await ws.receive_json()
    assert (await call('wall',{'action':'status'}))['result']=={'pin':False,'wait':0}
    assert (await call('wall',{'action':'set','pin':'12'}))['success'] is False
    assert (await call('wall',{'action':'set','pin':'2468'}))['result']=={'pin':True}
    from haushalt_planer.snapshot import snapshot
    from homeassistant.util import dt as dt_util
    assert rt['data']['settings']['wall_pin_hash'].startswith('pbkdf2$')
    view=str(snapshot({**rt['data'],'meals':[]},dt_util.now().date(),None,True,''))
    assert 'pbkdf2' not in view and 'wall_pin_hash' not in view
    assert (await call('wall',{'action':'verify','pin':'1111'}))['result']['ok'] is False
    assert (await call('wall',{'action':'verify','pin':'2468'}))['result']['ok'] is True
    res=(await call('import',{'source':'todo','entity':'todo.bring_einkauf'}))['result']
    assert res=={'added':1,'found':2}, res   # Milch (2 l) is already on the list
    res=(await call('import',{'source':'text','text':'- 500 g Mehl\nEier (10)\n'}))['result']
    assert res=={'added':2,'found':2}
    names=[x['name'] for x in rt['data']['shopping']]
    assert names==['Milch','Äpfel','Mehl','Eier']
    assert (await call('import',{'source':'todo','entity':'todo.alltagshub_einkaufsliste'}))['success'] is False

async def test_wall_privacy_and_kiosk_identity_over_websocket(hass,hass_ws_client,hass_admin_user):
    rt=await setup(hass)
    ws=await hass_ws_client(hass)
    async def call(kind,payload):
        await ws.send_json_auto_id({'type':'haushalt_planer/'+kind,'payload':payload})
        return await ws.receive_json()
    def configure_wall(d,t):
        d['settings']['wall_accessibility']={'privacy':'locked','kiosk':True,'idle_lock':5}
    await rt['apply'](configure_wall,'test')
    assert (await call('wall',{'action':'privacy_verify','pin':'2468'}))['result']['ok'] is False
    assert (await call('wall',{'action':'set','pin':'2468'}))['success']
    assert (await call('wall',{'action':'kiosk_pin_set','person':'p1','pin':'1357'}))['success']
    privacy=(await call('wall',{'action':'privacy_verify','pin':'2468'}))['result']
    kiosk=(await call('wall',{'action':'kiosk_login','person':'p1','pin':'1357'}))['result']
    assert privacy['ok'] and kiosk['ok']
    from homeassistant.util import dt as dt_util
    row=next(r for rows in rt['data']['weeks'].values() for r in rows if r['date']==dt_util.now().date().isoformat())
    payload={'action':'toggle','id':row['id'],'done':True,'wall_view':True,'wall_profile':''}
    assert not (await call('change',payload))['success']
    payload.update(wall_privacy_token=privacy['lease'],wall_kiosk_token=kiosk['lease'])
    assert (await call('change',payload))['success']
    events=(await call('wall',{'action':'kiosk_audit'}))['result']['events']
    assert events[-1]['person']=='p1' and events[-1]['task']==row['id']
    assert (await call('wall',{'action':'wall_logout','lease':kiosk['lease']}))['success']
    assert not (await call('change',{**payload,'done':False}))['success']
