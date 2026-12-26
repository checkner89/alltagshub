import sys,pathlib;sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[2]));sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
import custom_components.haushalt_planer  # the test package brings its own custom_components folder; ours has to be found first
from datetime import date,timedelta
from unittest.mock import patch
from pytest_homeassistant_custom_component.common import async_mock_service
from homeassistant.util import dt as dt_util
from test_care_live import start

TODAY=date.today()
def day(n): return (TODAY+timedelta(days=n)).isoformat()


async def household(hass,admin,client,users):
    """Two adults with their own accounts. The administrator is one of them."""
    from homeassistant.auth.models import Credentials
    await hass.config.async_set_time_zone('UTC')
    other=await hass.auth.async_create_user('Erna',group_ids=['system-users'])
    hass.states.async_set('person.alex','home',{'user_id':admin.id}); hass.states.async_set('person.erna','home',{'user_id':other.id})
    pushes=async_mock_service(hass,'notify','mobile_app_erna')
    rt,entry=await start(hass)
    def seed(d,t):
        from custom_components.haushalt_planer.planner import configure
        base={'days':[0,1,2,3,4,5,6],'budget':0,'absences':[]}
        configure(d,[{**base,'id':'alex','name':'Alex','entity':'person.alex'},{**base,'id':'erna','name':'Erna','entity':'person.erna','reminder':{'service':'mobile_app_erna','language':'de'}}],[],t)
        d['settings'].update(cycle_enabled=True,todos_enabled=True)
    await rt['apply'](seed,'test')
    refresh=await hass.auth.async_create_refresh_token(other,'http://example.test'); token=hass.auth.async_create_access_token(refresh)
    mine=await client(hass); hers=await client(hass,token)
    def caller(ws):
        async def call(kind,/,**payload):
            await ws.send_json_auto_id({'type':'haushalt_planer/'+kind,'payload':payload}); return await ws.receive_json()
        return call
    return rt,entry,other,caller(mine),caller(hers),mine,pushes


async def test_cycle_diary_is_private_and_shared_in_parts(hass,hass_ws_client,hass_admin_user):
    rt,entry,erna,alex_calls,erna_calls,ws,pushes=await household(hass,hass_admin_user,hass_ws_client,None)
    made=await erna_calls('cycle',action='start',settings={'cycle':28,'period':5},last=day(-10)); assert made['success'],made
    assert (await erna_calls('cycle',action='day',date=day(-1),entry={'feel':2,'moods':['sad'],'note':'Secret note','intimate':['solo'],'body':{'cramps':2}}))['success']
    # Nobody else sees it, not even the administrator, and it is in no household data.
    seen=(await alex_calls('cycle',action='read'))['result']; assert seen['diary'] is None and seen['shared']==[]
    from custom_components.haushalt_planer import diagnostics
    await ws.send_json_auto_id({'type':'haushalt_planer/get'}); snap=await ws.receive_json()
    assert 'Secret note' not in str(snap)+str(await diagnostics.async_get_config_entry_diagnostics(hass,entry))+str(rt['data'])
    assert not (await alex_calls('cycle',action='day',date=day(-1),entry={'feel':1}))['success']
    # One part released: only this part arrives.
    assert (await erna_calls('cycle',action='shares',shares=[{'person':'alex','parts':['period'],'tell':False}]))['success']
    part=(await alex_calls('cycle',action='read'))['result']['shared'][0]
    assert part['name']=='Erna' and part['state']['day']==11 and 'days' not in part and 'Secret' not in str(part)
    await erna_calls('cycle',action='shares',shares=[{'person':'alex','parts':['feeling'],'tell':False}])
    part=(await alex_calls('cycle',action='read'))['result']['shared'][0]
    assert part['days']==[{'date':day(-1),'feel':2,'moods':['sad']}] and 'state' not in part and 'solo' not in str(part)
    # With a PIN the diary only opens with the key, and what is shared stays shared.
    key=(await erna_calls('cycle',action='pin',pin='4711'))['result']['key']
    closed=(await erna_calls('cycle',action='read'))['result']; assert closed['locked'] and 'diary' not in closed
    assert (await erna_calls('cycle',action='day',date=day(0),entry={'feel':3}))['error']['message']=='locked'
    assert (await erna_calls('cycle',action='read',key=key))['result']['diary']['pin'] is True
    assert not (await erna_calls('cycle',action='unlock',pin='0000'))['success']
    assert (await erna_calls('cycle',action='unlock',pin='4711'))['result']['diary']['days'][day(-1)]['note']=='Secret note'
    # An account that is removed takes its diary with it.
    from copy import deepcopy
    guest=await hass.auth.async_create_user('Ida',group_ids=['system-users']); rt['cycle']['diaries'][guest.id]=deepcopy(rt['cycle']['diaries'][erna.id])
    await hass.auth.async_remove_user(guest); await hass.async_block_till_done()
    assert list(rt['cycle']['diaries'])==[erna.id]


async def test_cycle_import_and_partial_delete(hass,hass_ws_client,hass_admin_user):
    rt,entry,erna,alex_calls,erna_calls,ws,pushes=await household(hass,hass_admin_user,hass_ws_client,None)
    assert (await erna_calls('cycle',action='start',settings={'cycle':28,'period':5,'irregular':True},last=day(-10)))['success']
    await erna_calls('cycle',action='day',date=day(-1),entry={'feel':2,'body':{'cramps':2},'note':'Mine'})
    days={day(-38+n):{'flow':3} for n in range(4)}|{day(-1):{'body':{'headache':1},'note':'Other'}}
    seen=(await erna_calls('cycle',action='import',days=days))['result']['diary']
    assert seen['days'][day(-38)]=={'flow':3} and seen['days'][day(-1)]['note']=='Mine' and seen['usual']['recent']==[28]
    # Nobody else can reach it, and nothing goes without the confirmation.
    assert not (await alex_calls('cycle',action='erase',kinds=['note'],confirmation='ERASE'))['success']
    assert not (await erna_calls('cycle',action='erase',kinds=['note']))['success']
    left=(await erna_calls('cycle',action='erase',kinds=['note','body'],confirmation='ERASE'))['result']['diary']['days']
    assert left[day(-1)]=={'feel':2} and left[day(-38)]=={'flow':3}
    assert not (await erna_calls('cycle',action='import',days={}))['success']

async def test_cycle_reminder_says_nothing_on_the_lock_screen(hass,hass_ws_client,hass_admin_user,freezer):
    rt,entry,erna,alex_calls,erna_calls,ws,pushes=await household(hass,hass_admin_user,hass_ws_client,None)
    await erna_calls('cycle',action='start',settings={'cycle':28,'period':5},last=day(-10))
    assert (await erna_calls('cycle',action='settings',settings={'remind':True,'before':2,'time':'09:00'}))['success']
    freezer.move_to(day(16)+' 09:00:20+00:00'); await rt['personal_tick'](dt_util.now()); await hass.async_block_till_done()
    assert len(pushes)==1; assert not any(w in str(pushes[0].data).lower() for w in ('periode','zyklus','period','cycle diary'))
    await rt['personal_tick'](dt_util.now()); await hass.async_block_till_done(); assert len(pushes)==1


async def test_one_failing_reminder_does_not_hold_back_the_others(hass,hass_ws_client,hass_admin_user,freezer,caplog):
    from custom_components.haushalt_planer import cycle
    rt,entry,erna,alex_calls,erna_calls,ws,pushes=await household(hass,hass_admin_user,hass_ws_client,None)
    await erna_calls('cycle',action='start',settings={'cycle':28,'period':5},last=day(-10))
    lid=(await erna_calls('todos',action='list_save',list={'name':'Work','colour':'blue','workdays':True}))['result']['id']
    assert (await erna_calls('todos',action='item_save',list=lid,item={'text':'Write report','due':day(1),'remind':True,'time':'09:00'}))['success']
    freezer.move_to(day(1)+' 09:00:20+00:00')
    with patch.object(cycle,'notices',side_effect=ValueError('Secret note')):
        await rt['personal_tick'](dt_util.now()); await hass.async_block_till_done()
    assert [x.data['message'] for x in pushes]==['Write report'] and 'cycle_notes' in caplog.text and 'Secret note' not in caplog.text


async def test_records_of_earlier_versions_open(hass,hass_ws_client,hass_admin_user):
    """Stock bookings had no name before 0.81.6. In 0.91.0-beta.8 and beta.9 the whole app stayed closed because of them."""
    rt,entry,erna,alex_calls,erna_calls,ws,pushes=await household(hass,hass_admin_user,hass_ws_client,None)
    def seed(d,t):
        d['settings'].update(pantry_enabled=True)
        d['pantry']=[{'id':'r','name':'Reis','quantity':5.0,'unit':'kg','minimum':1.0,'location':'','expiry':'','category':'pantry'}]
        d['pantry_history']=[{'id':'h%d'%n,'stock_id':'r','date':day(-40+n*8),'before':9-n,'after':8-n,'unit':'kg','kind':'consume'} for n in range(5)]
    await rt['apply'](seed,'test')
    await ws.send_json_auto_id({'type':'haushalt_planer/get'}); seen=await ws.receive_json()
    assert seen['success'],seen
    assert seen['result']['pantry'][0]['days_left']>0


async def test_todo_lists_belong_to_one_person_until_shared(hass,hass_ws_client,hass_admin_user):
    rt,entry,erna,alex_calls,erna_calls,ws,pushes=await household(hass,hass_admin_user,hass_ws_client,None)
    made=(await erna_calls('todos',action='list_save',list={'name':'Work secret','colour':'blue','workdays':True}))['result']; lid=made['id']
    assert (await erna_calls('todos',action='item_save',list=lid,item={'text':'Write report','due':day(0),'repeat':'weekly'}))['success']
    assert (await alex_calls('todos',action='read'))['result']['lists']==[]
    assert not (await alex_calls('todos',action='item_save',list=lid,item={'text':'x'}))['success']
    await ws.send_json_auto_id({'type':'haushalt_planer/get'}); assert 'Work secret' not in str(await ws.receive_json())
    assert (await erna_calls('todos',action='list_save',id=lid,list={'name':'Work secret','colour':'blue','workdays':True,'shared':['alex']}))['success']
    got=(await alex_calls('todos',action='read'))['result']['lists'][0]; assert got['mine'] is False and got['owner_name']=='Erna'
    item=got['items'][0]['id']; after=(await alex_calls('todos',action='item_done',list=lid,id=item,on=True))['result']['lists'][0]
    # A repeated entry comes back for the next time.
    assert sorted(bool(x['done']) for x in after['items'])==[False,True]
    assert not (await alex_calls('todos',action='list_delete',list=lid,confirmation='DELETE_LIST'))['success']
    assert (await alex_calls('todos',action='list_leave',list=lid))['result']['lists']==[]
    assert len((await erna_calls('todos',action='read'))['result']['lists'])==1


async def test_points_go_back_to_zero_only_for_administrators(hass,hass_ws_client,hass_admin_user):
    rt,entry,erna,alex_calls,erna_calls,ws,pushes=await household(hass,hass_admin_user,hass_ws_client,None)
    from custom_components.haushalt_planer import backup
    def seed(d,t):
        d['settings'].update(challenges_enabled=True,rewards_enabled=True,progress_mode='family')
        d['xp_archive']={(t-timedelta(days=t.weekday()+7)).isoformat():{'alex':{'xp':250,'earned_points':90,'completed':12},'erna':{'xp':40,'completed':3}}}
    await rt['apply'](seed,'test')
    seen=(await alex_calls('home',action='points_read'))['result']
    assert [(x['id'],x['xp'],x['points']) for x in seen['people']]==[('alex',250,90),('erna',40,40)] and seen['team']['xp']==290
    order={'action':'points_reset','ids':['alex',''],'what':['xp','points'],'revision':seen['revision'],'confirmation':'RESET_POINTS'}
    for action in (order,{'action':'points_read'},{**order,'action':'points_restore'}): assert (await erna_calls('home',**action))['error']['code']=='unauthorized'
    assert not (await alex_calls('home',**{**order,'confirmation':''}))['success']
    archive=str(rt['data']['xp_archive'])
    after=(await alex_calls('home',**order))['result']
    assert [(x['xp'],x['points']) for x in after['people']]==[(0,0),(40,40)] and after['team']['xp']==0 and str(rt['data']['xp_archive'])==archive
    assert not (await alex_calls('home',**order))['success']  # an outdated revision never resets twice
    assert (await alex_calls('reward',action='read'))['result']['available']==0
    # A backup carries the new start with it, and it can be taken back.
    copy=backup.validated(backup.export_data(rt['data'],'all'),'all',rt['data'],dt_util.now().date()); assert copy['points_reset']==rt['data']['points_reset']
    back=(await alex_calls('home',action='points_restore',ids=['alex',''],revision=after['revision']))['result']
    assert [(x['xp'],x['points'],x['reset']) for x in back['people']]==[(250,90,''),(40,40,'')] and back['team']['xp']==290
    # With a settings password the points stay locked until it is entered.
    from custom_components.haushalt_planer.security import hash_password
    await rt['apply'](lambda d,t:d['settings'].update(password_hash=hash_password('fictional-1234')),'test')
    assert (await alex_calls('home',action='points_read'))['error']['code']=='unauthorized'
