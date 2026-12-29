import sys,pathlib;sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[2]));sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
import asyncio
from homeassistant.util import dt as dt_util
from pytest_homeassistant_custom_component.common import async_capture_events
from test_personal_live import household
from test_at_once_live import plan

CHILD={'role':'child','others':False,'child_dashboard':'adventure'}


def as_child(rt,user): rt['policy']={**rt['policy'],'profiles':{**rt['policy'].get('profiles',{}),user.id:dict(CHILD)}}


async def test_a_child_without_admin_rights_ticks_its_own_tasks(hass,hass_ws_client,hass_admin_user):
    rt,entry,other,alex,erna,ws,pushes=await household(hass,hass_admin_user,hass_ws_client,None)
    await plan(alex,ws,[{'id':'bed','name':'Make the bed','fixed':'erna'},{'id':'bins','name':'Bins','fixed':'alex'}]); as_child(rt,other); assert not other.is_admin
    row=lambda task:next(x for rows in rt['data']['weeks'].values() for x in rows if x['task']==task and x['date']==dt_util.now().date().isoformat())
    # Two quick taps are one completed task. What belongs to somebody else stays as it is.
    for _ in range(2): sent=await erna('change',action='toggle',id=row('bed')['id'],done=True); assert sent['success'],sent
    assert row('bed')['done'] and row('bed')['person']=='erna'
    no=await erna('change',action='toggle',id=row('bins')['id'],done=True); assert no['error']['code']=='unauthorized' and not row('bins')['done'],no
    # The same child without a member: nothing is ticked and nothing about the others is told.
    hass.states.async_set('person.erna','home',{}); await hass.async_block_till_done()
    no=await erna('change',action='toggle',id=row('bed')['id'],done=False); assert not no['success'] and row('bed')['done'],no
    hers=await hass_ws_client(hass,hass.auth.async_create_access_token(next(iter(other.refresh_tokens.values())))); await hers.send_json_auto_id({'type':'haushalt_planer/get'}); seen=(await hers.receive_json())['result']; assert seen['access']['person_id']=='' and not seen.get('rows') and 'Bins' not in str(seen)
    from custom_components.haushalt_planer.link_service import VERSION
    assert seen['version']==VERSION,'a restricted account hears about the version that runs'


async def test_a_reward_is_announced_once(hass,hass_ws_client,hass_admin_user):
    rt,entry,other,alex,erna,ws,pushes=await household(hass,hass_admin_user,hass_ws_client,None)
    await plan(alex,ws,[],challenges_enabled=True,rewards_enabled=True,reward_events=True); as_child(rt,other); told=async_capture_events(hass,'alltagshub_reward_granted')
    async def reward(who,action,**more):
        answer=await who('reward',action=action,revision=rt['data']['revision'],**more); await hass.async_block_till_done(); return answer
    parent=lambda action,**more: reward(alex,'child_admin_'+action,user_id=other.id,**more)
    given=await parent('adjust',amount=100,reason='Start',confirmation='ADJUST_POINTS'); assert given['success'],given
    offer=await parent('add',title='Film night',cost=20); assert offer['success'],offer
    prize=offer['result']['rewards'][0]['id']
    async def ask(): sent=await reward(erna,'child_request',id=prize); assert sent['success'],sent; return next(x['id'] for x in sent['result']['requests'] if x['status']=='pending')
    # Asking and refusing is nothing to announce.
    first=await ask(); no=await parent('reject',id=first); assert no['success'] and not told,no
    second=await ask(); assert not told
    # Two devices say yes at the same moment, then the page is opened again and Home Assistant loads the data once more.
    tablet=await hass_ws_client(hass)
    async def on_tablet(kind,/,**payload): await tablet.send_json_auto_id({'type':'haushalt_planer/'+kind,'payload':payload}); return await tablet.receive_json()
    yes={'action':'child_admin_approve','user_id':other.id,'id':second,'confirmation':'APPROVE_CHILD_REWARD','revision':rt['data']['revision']}
    answers=await asyncio.gather(alex('reward',**yes),on_tablet('reward',**yes)); await hass.async_block_till_done()
    assert sorted(x['success'] for x in answers)==[False,True],answers
    await erna('reward',action='child_read'); await alex('reward',action='child_admin_read',user_id=other.id)
    assert await hass.config_entries.async_reload(entry.entry_id); await hass.async_block_till_done()
    assert [(x.data['person'],x.data['reward'],x.data['points']) for x in told]==[('Erna','Film night',20)]
    # Without the switch nothing leaves the app.
    rt=hass.data['haushalt_planer']; as_child(rt,other); rt['data']['settings']['reward_events']=False
    third=(await erna('reward',action='child_request',id=prize,revision=rt['data']['revision']))['result']['requests']; third=next(x['id'] for x in third if x['status']=='pending')
    assert (await alex('reward',**{**yes,'id':third,'revision':rt['data']['revision']}))['success']; await hass.async_block_till_done(); assert len(told)==1
