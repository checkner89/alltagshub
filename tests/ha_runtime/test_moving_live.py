import sys,pathlib;sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[2]));sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
import custom_components.haushalt_planer  # the test package brings its own custom_components folder; ours has to be found first
import json
from pathlib import Path
import pytest
from test_personal_live import household

KIDS={'kids':{'k1':{'name':'Mila','points':12.0},'k2':{'name':'erna','points':5}},'chores':{'c1':{'name':'Set the table','assigned_kids':['k1','k2'],'recurring_frequency':'daily','default_points':2}},'rewards':{'r1':{'name':'Movie night','cost':10}}}


@pytest.fixture
def other_app(hass,tmp_path):
    before=hass.config.config_dir; hass.config.config_dir=str(tmp_path); folder=tmp_path/'.storage'; folder.mkdir()
    (folder/'kidschores_data').write_text(json.dumps({'version':1,'key':'kidschores_data','data':KIDS}),encoding='utf-8')
    yield folder/'kidschores_data'
    hass.config.config_dir=before


async def test_moving_from_another_app(hass,other_app,hass_ws_client,hass_admin_user):
    rt,entry,erna,admin,member,ws,pushes=await household(hass,hass_admin_user,hass_ws_client,None); before=other_app.read_bytes()
    found=(await admin('import',source='move',action='sources'))['result']['sources']; assert found==[{'id':'kidschores:kidschores_data','app':'KidsChores'}]
    for payload in ({'action':'sources'},{'action':'preview','id':found[0]['id']}): assert not (await member('import',source='move',**payload))['success']
    assert not (await admin('import',source='move',action='preview',id='kidschores:../auth'))['success']
    view=(await admin('import',source='move',action='preview',id=found[0]['id']))['result']; people={x['id']:x['choice'] for x in view['people']}; assert people=={'k1':'new','k2':'erna'}
    choice=dict(source='move',action='apply',id=view['id'],stamp=view['stamp'],people=people,parts=['tasks','rewards','points'],skip_tasks=[],language='en')
    assert not (await admin('import',**choice))['success'],'nothing happens without a confirmation'
    revision=rt['data']['revision']; done=await admin('import',**choice,confirmed=True); assert done['success'],done
    assert done['result']=={'people':1,'tasks':2,'rewards':1,'points':2,'recipes':0} and rt['data']['revision']==revision+1
    await ws.send_json_auto_id({'type':'haushalt_planer/get'}); snap=(await ws.receive_json())['result']
    assert [p['name'] for p in snap['people']]==['Alex','Erna','Mila'] and [t['name'] for t in snap['tasks']]==['Set the table']*2
    assert sum(r['task_name']=='Set the table' if 'task_name' in r else r['name']=='Set the table' for r in snap['rows'])>=2,'the plan shows them right away'
    # A password for the settings also guards this, and a second run adds nothing.
    assert (await admin('import',**choice,confirmed=True))['result']=={'people':0,'tasks':0,'rewards':0,'points':0,'recipes':0}
    rt['data']['settings']['password_hash']='x'; assert 'gesperrt' in (await admin('import',source='move',action='sources'))['error']['message']
    assert other_app.read_bytes()==before
