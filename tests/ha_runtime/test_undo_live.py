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
