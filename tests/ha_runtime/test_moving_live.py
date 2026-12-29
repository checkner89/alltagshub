import sys,pathlib;sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[2]));sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
import custom_components.haushalt_planer  # the test package brings its own custom_components folder; ours has to be found first
import json
from test_personal_live import household

KIDS={'kids':{'k1':{'name':'Mila','points':12.0},'k2':{'name':'erna','points':5}},'chores':{'c1':{'name':'Set the table','assigned_kids':['k1','k2'],'recurring_frequency':'daily','default_points':2}},'rewards':{'r1':{'name':'Movie night','cost':10}}}


async def test_moving_from_another_app(hass,hass_ws_client,hass_admin_user):
    rt,entry,erna,admin,member,ws,pushes=await household(hass,hass_admin_user,hass_ws_client,None)
    files=[{'name':'kidschores_data','key':'kidschores_data','data':KIDS}]; before=json.dumps(files)
    assert not (await member('import',source='move',action='preview',files=files))['success']
    # The way before the upload, which looked into the storage, is gone.
    for old in ({'action':'sources'},{'action':'preview','id':'kidschores:kidschores_data'},{'action':'preview','files':[{'name':'x','data':{'users':[]}}]}): assert not (await admin('import',source='move',**old))['success']
    view=(await admin('import',source='move',action='preview',files=files))['result']; people={x['id']:x['choice'] for x in view['people']}; assert people=={'k1':'new','k2':'erna'}
    choice=dict(source='move',action='apply',files=files,stamp=view['stamp'],people=people,parts=['tasks','rewards','points'],skip_tasks=[],language='en')
    assert not (await admin('import',**choice))['success'],'nothing happens without a confirmation'
    revision=rt['data']['revision']; done=await admin('import',**choice,confirmed=True); assert done['success'],done
    assert done['result']=={'people':1,'tasks':2,'rewards':1,'points':2,'recipes':0} and rt['data']['revision']==revision+1
    await ws.send_json_auto_id({'type':'haushalt_planer/get'}); snap=(await ws.receive_json())['result']
    assert [p['name'] for p in snap['people']]==['Alex','Erna','Mila'] and [t['name'] for t in snap['tasks']]==['Set the table']*2
    assert sum(r['task_name']=='Set the table' if 'task_name' in r else r['name']=='Set the table' for r in snap['rows'])>=2,'the plan shows them right away'
    # A password for the settings also guards this, and a second run adds nothing.
    assert (await admin('import',**choice,confirmed=True))['result']=={'people':0,'tasks':0,'rewards':0,'points':0,'recipes':0}
    rt['data']['settings']['password_hash']='x'; assert 'gesperrt' in (await admin('import',source='move',action='preview',files=files))['error']['message']
    assert json.dumps(files)==before


async def test_a_broken_or_foreign_file_leaves_the_household_as_it_is(hass,hass_ws_client,hass_admin_user):
    """Preview, giving up, a damaged file, a file that is too large, and an account without the right for it."""
    rt,entry,erna,admin,member,ws,pushes=await household(hass,hass_admin_user,hass_ws_client,None)
    good={'name':'kidschores_data','key':'kidschores_data','data':KIDS}; same=json.dumps(rt['data'],sort_keys=True,default=str)
    view=(await admin('import',source='move',action='preview',files=[good]))['result']
    choice=dict(source='move',action='apply',stamp=view['stamp'],people={x['id']:x['choice'] for x in view['people']},parts=['tasks','rewards','points'],skip_tasks=[],language='de',confirmed=True)
    cut={**KIDS,'chores':'broken'}; other={**KIDS,'kids':{'x':{'name':'Someone','points':1}}}
    for files in ([],[{}],[{'name':'x'}],[{**good,'data':cut}],[{**good,'data':other}],[good,{'name':'core.config','data':{'users':[]}}],[good]*9,[{**good,'data':'text'}]):
        refused=await admin('import',**choice,files=files); assert not refused['success'],files
    for action in ('preview','apply'): assert not (await member('import',**{**choice,'action':action},files=[good]))['success']
    assert json.dumps(rt['data'],sort_keys=True,default=str)==same,'not even a part of it came over'
