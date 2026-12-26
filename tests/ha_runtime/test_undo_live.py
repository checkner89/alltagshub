import sys,pathlib;sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[2]));sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
from datetime import timedelta
from homeassistant.util import dt as dt_util
from test_personal_live import household


async def test_the_last_step_goes_back_for_whoever_made_it(hass,hass_ws_client,hass_admin_user):
    rt,entry,erna,alex_calls,erna_calls,ws,pushes=await household(hass,hass_admin_user,hass_ws_client,None)
    added=await erna_calls('change',action='shopping_add',name='Milk',quantity='1 l',category='dairy',note=''); assert added['success'],added
    item=next(x for x in rt['data']['shopping'] if x['name']=='Milk')
    gone=await erna_calls('change',action='shopping_delete',id=item['id']); assert gone['success'],gone
    token=gone['result']['undo']; assert not any(x['id']==item['id'] for x in rt['data']['shopping'])
    # The token belongs to one person and is worth one step.
    assert not (await alex_calls('change',action='undo',token=token))['success']
    back=await erna_calls('change',action='undo',token=token); assert back['success'],back
    assert next(x for x in rt['data']['shopping'] if x['id']==item['id'])['quantity']=='1 l' and 'undo' not in back['result']
    assert not (await erna_calls('change',action='undo',token=token))['success']


async def test_calling_in_sick_hands_the_tasks_over_and_an_own_task_can_be_taken(hass,hass_ws_client,hass_admin_user):
    rt,entry,erna,alex_calls,erna_calls,ws,pushes=await household(hass,hass_admin_user,hass_ws_client,None)
    today=dt_util.now().date(); day=today.isoformat()
    await ws.send_json_auto_id({'type':'haushalt_planer/get'}); now=(await ws.receive_json())['result']
    task={'id':'plants','name':'Water the plants','person':'','minutes':20,'interval':1,'unit':'days','start':day,'days':[0,1,2,3,4,5,6],'enabled':True,'fixed':'alex'}
    saved=await alex_calls('change',action='configure',revision=now['revision'],people=now['people'],tasks=[task],preferences=now['preferences']); assert saved['success'],saved
    row=next(x for x in saved['result']['rows'] if x['task']=='plants'); assert row['person']=='alex'
    assert not (await erna_calls('change',action='self_assign',release=False,id=row['id']))['success']
    period={'kind':'sick','start':day,'end':(today+timedelta(days=7)).isoformat()}
    assert not (await erna_calls('change',action='time_off_set',people=['alex'],new=period))['success']
    ill=await alex_calls('change',action='time_off_set',people=['alex'],new=period); assert ill['success'],ill
    row=next(x for x in ill['result']['rows'] if x['task']=='plants'); assert row['person']==''
    taken=await erna_calls('change',action='self_assign',release=False,id=row['id']); assert taken['success'],taken
    assert next(x for x in taken['result']['rows'] if x['id']==row['id'])['person']=='erna'
    # Only somebody with rights over the settings may change how long a task takes.
    assert not (await erna_calls('change',action='task_duration',id='plants',minutes=35))['success']
    assert not (await alex_calls('change',action='task_duration',id='plants',minutes=35))['success'],'nothing was recorded, so there is no suggestion'


async def test_a_tick_made_offline_arrives_once_with_its_own_time(hass,hass_ws_client,hass_admin_user):
    rt,entry,erna,alex_calls,erna_calls,ws,pushes=await household(hass,hass_admin_user,hass_ws_client,None)
    day=dt_util.now().date().isoformat()
    await ws.send_json_auto_id({'type':'haushalt_planer/get'}); now=(await ws.receive_json())['result']
    task={'id':'plants','name':'Water the plants','person':'','minutes':20,'interval':1,'unit':'days','start':day,'days':[0,1,2,3,4,5,6],'enabled':True,'fixed':'alex'}
    saved=await alex_calls('change',action='configure',revision=now['revision'],people=now['people'],tasks=[task],preferences=now['preferences']); assert saved['success'],saved
    row=next(x for x in saved['result']['rows'] if x['task']=='plants'); at=dt_util.now()-timedelta(minutes=30)
    tick=dict(action='toggle',id=row['id'],done=True,brief=True,request_id='a'*32,offline_base={'done':False},offline_at=at.isoformat())
    first=await alex_calls('change',**tick); assert first['success'] and set(first['result'])=={'revision'},first
    kept=lambda:next(x for rows in rt['data']['weeks'].values() for x in rows if x['id']==row['id'])
    assert kept()['done'] and dt_util.parse_datetime(kept()['completed_at'])==at
    revision=rt['data']['revision']; again=await alex_calls('change',**tick); assert again['success'] and rt['data']['revision']==revision
    lost=await alex_calls('change',**{**tick,'id':'gone','request_id':'b'*32}); assert lost['error']['code']=='conflict',lost
    # Nobody may tick for somebody else, offline or not.
    assert not (await erna_calls('change',**{**tick,'done':False,'request_id':'c'*32}))['success']


async def test_a_swap_only_happens_when_the_other_person_agrees(hass,hass_ws_client,hass_admin_user):
    rt,entry,erna,alex_calls,erna_calls,ws,pushes=await household(hass,hass_admin_user,hass_ws_client,None)
    day=dt_util.now().date().isoformat()
    await ws.send_json_auto_id({'type':'haushalt_planer/get'}); now=(await ws.receive_json())['result']
    base={'person':'','minutes':20,'interval':1,'unit':'days','start':day,'days':[0,1,2,3,4,5,6],'enabled':True}
    saved=await alex_calls('change',action='configure',revision=now['revision'],people=now['people'],tasks=[{**base,'id':'plants','name':'Plants','fixed':'alex'},{**base,'id':'bins','name':'Bins','fixed':'erna'}],preferences=now['preferences']); assert saved['success'],saved
    pick=lambda key:next(x for x in rt['data']['weeks'][saved['result']['week']] if x['task']==key)
    asked=await alex_calls('change',action='swap_ask',id=pick('plants')['id'],to='erna',other=pick('bins')['id']); assert asked['success'],asked
    swap=asked['result']['swaps'][0]; assert swap['mine'] and swap['state']=='open' and pick('plants')['person']=='alex'
    await hass.async_block_till_done(); assert [x.data['title'] for x in pushes]==[next(p['name'] for p in now['people'] if p['id']=='alex')+': Anfrage für einen Tausch'] and 'Plants' in pushes[0].data['message'],pushes
    assert not (await alex_calls('change',action='swap_answer',id=swap['id'],yes=True))['success']
    seen=await erna_calls('change',action='swap_cancel',id='gone'); assert [(x['name'],x['mine'],x['get']['name']) for x in seen['result']['swaps']]==[(next(p['name'] for p in now['people'] if p['id']=='alex'),False,'Plants')],seen['result']['swaps']
    done=await erna_calls('change',action='swap_answer',id=swap['id'],yes=True); assert done['success'],done
    assert (pick('plants')['person'],pick('bins')['person'])==('erna','alex')
    await hass.async_block_till_done()


async def test_the_phone_says_when_to_start_a_dish(hass,hass_ws_client,hass_admin_user,freezer):
    rt,entry,erna,alex_calls,erna_calls,ws,pushes=await household(hass,hass_admin_user,hass_ws_client,None); pushes.clear()
    done=await erna_calls('change',action='timer_plan',items=[{'title':'Rice','seconds':60},{'title':'Salad','seconds':4000}]); assert done['success'],done
    assert [x['title'] for x in done['result']['household_timers'] if x['status']=='running']==['Rice','Salad']
    from pytest_homeassistant_custom_component.common import async_fire_time_changed
    freezer.tick(70); async_fire_time_changed(hass); await hass.async_block_till_done()
    assert [x['status'] for x in rt['data']['household_timers']]==['elapsed','running']
    told=[x for x in pushes if x.data.get('title')=='Rice']; assert len(told)==1,[x.data for x in pushes]
