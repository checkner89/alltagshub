import sys,pathlib;sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[2]));sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
import asyncio
from datetime import timedelta
from homeassistant.util import dt as dt_util
from test_personal_live import household

EVERY=[0,1,2,3,4,5,6]


async def plan(alex,ws,tasks,**on):
    await ws.send_json_auto_id({'type':'haushalt_planer/get'}); now=(await ws.receive_json())['result']; day=dt_util.now().date().isoformat()
    base={'person':'','minutes':20,'interval':1,'unit':'days','start':day,'days':EVERY,'enabled':True}
    saved=await alex('change',action='configure',revision=now['revision'],people=now['people'],tasks=[{**base,**t} for t in tasks],preferences={**now['preferences'],**on}); assert saved['success'],saved
    return saved['result']


async def test_two_people_reach_for_the_same_thing(hass,hass_ws_client,hass_admin_user):
    rt,entry,other,alex,erna,ws,pushes=await household(hass,hass_admin_user,hass_ws_client,None)
    await plan(alex,ws,[{'id':'plants','name':'Plants','fixed':''}],booking_enabled=True)
    row=lambda:next(x for rows in rt['data']['weeks'].values() for x in rows if x['task']=='plants' and x['date']==dt_util.now().date().isoformat())
    # Nobody has it yet. Both tap "Take Over", one of them gets it and the other one hears about it.
    row().update(person='',person_name='')
    answers=await asyncio.gather(*(who('change',action='self_assign',release=False,id=row()['id']) for who in (alex,erna)))
    assert sorted(x['success'] for x in answers)==[False,True],answers
    winner=('alex','erna')[[x['success'] for x in answers].index(True)]; assert row()['person']==winner
    # Both tick it off. It counts for one person, once.
    await asyncio.gather(*(who('change',action='toggle',id=row()['id'],done=True,brief=True) for who in (alex,erna)))
    assert row()['done'] and row()['person']==winner and sum(x['done'] for rows in rt['data']['weeks'].values() for x in rows)==1
    # The washing machine at the same time.
    made=await alex('change',action='booking_place_save',name='Washing machine'); assert made['success'],made
    place=rt['data']['bookings']['places'][0]['id']; at=(dt_util.now()+timedelta(days=1)).replace(hour=10,minute=0,second=0,microsecond=0,tzinfo=None)
    slot={'place':place,'start':at.isoformat(timespec='minutes'),'end':(at+timedelta(hours=2)).isoformat(timespec='minutes')}
    answers=await asyncio.gather(*(who('change',action='booking_add',**slot) for who in (alex,erna)))
    assert sorted(x['success'] for x in answers)==[False,True] and len(rt['data']['bookings']['rows'])==1,answers


async def test_a_task_with_approval_counts_once_and_can_be_returned(hass,hass_ws_client,hass_admin_user):
    rt,entry,other,alex,erna,ws,pushes=await household(hass,hass_admin_user,hass_ws_client,None)
    await plan(alex,ws,[{'id':'room','name':'Tidy the room','fixed':'erna','reviewer':'alex'}])
    row=lambda:next(x for rows in rt['data']['weeks'].values() for x in rows if x['task']=='room' and x['date']==dt_util.now().date().isoformat())
    for _ in range(2): sent=await erna('change',action='toggle',id=row()['id'],done=True); assert sent['success'],sent
    assert row()['review_pending'] and not row()['done']
    back=await erna('change',action='toggle',id=row()['id'],done=False); assert back['error']['code']=='invalid_input' and row()['review_pending'],'while somebody looks at it, only the reviewer decides'
    async def decide(who): return await who('dashboard',action='work',op='approve',ids=[row()['id']],revision=rt['data']['revision'])
    refused=await decide(erna); assert refused['error']['code']=='unauthorized' and not row()['done'],refused
    # The reviewer taps on the phone and on the tablet at the same moment.
    tablet=await hass_ws_client(hass)
    async def second(kind,/,**payload): await tablet.send_json_auto_id({'type':'haushalt_planer/'+kind,'payload':payload}); return await tablet.receive_json()
    answers=await asyncio.gather(decide(alex),decide(second)); assert sorted(x['success'] for x in answers)==[False,True],answers
    assert row()['done'] and not row().get('review_pending') and not rt['data']['review_requests']


async def test_two_devices_give_one_dose(hass,hass_ws_client,hass_admin_user):
    rt,entry,other,alex,erna,ws,pushes=await household(hass,hass_admin_user,hass_ws_client,None)
    await plan(alex,ws,[],medicine_enabled=True); now=dt_util.now(); day=(now.date()-timedelta(days=1)).isoformat()
    saved=await alex('care',action='save',medicine={'person':'erna','name':'Test drops','times':['08:00'],'carers':['alex'],'stock':10,'start':day}); assert saved['success'],saved
    pill=lambda:rt['care']['medicines'][0]; pill()['since']=day+'T00:00'
    slot=day+'T08:00'; answers=await asyncio.gather(*(who('care',action='take',id=pill()['id'],slot=slot,status='taken') for who in (alex,erna)))
    assert any(x['success'] for x in answers),answers
    assert pill()['stock']==9 and len([x for x in pill()['log'] if x['slot']==slot])==1,pill()
    # Taken back it is there again, and no more than that.
    entry_id=pill()['log'][0]['id']; await asyncio.gather(*(who('care',action='undo',id=pill()['id'],entry=entry_id) for who in (alex,erna)))
    assert pill()['stock']==10 and not [x for x in pill()['log'] if x['slot']==slot],pill()


async def test_two_phones_in_the_shop(hass,hass_ws_client,hass_admin_user):
    rt,entry,other,alex,erna,ws,pushes=await household(hass,hass_admin_user,hass_ws_client,None)
    await alex('change',action='shopping_add',name='Milk',quantity='1 l'); item=lambda:next((x for x in rt['data']['shopping'] if x['name']=='Milk'),None); key=item()['id']
    # Both have it in the trolley: bought once, not put back on the list.
    await asyncio.gather(*(who('change',action='shopping_toggle',id=key,done=True) for who in (alex,erna))); assert item()['done'] and len(rt['data']['shopping'])==1
    # One of them deletes it, the other one ticks an item that is gone and is told so.
    gone=await alex('change',action='shopping_delete',id=key); assert gone['success']
    late=await erna('change',action='shopping_toggle',id=key,done=False,request_id='d'*32,offline_base={'done':True}); assert not late['success'] and item() is None
