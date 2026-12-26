import sys,pathlib;sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[2]));sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
import custom_components.haushalt_planer as integration
from datetime import timedelta
from uuid import uuid4
from homeassistant.util import dt as dt_util
from test_personal_live import household

AREA='0123456789abcdef0123456789abcdef'
async def ha_get(ws):
    await ws.send_json_auto_id({'type':'haushalt_planer/get'}); return (await ws.receive_json())['result']

GRID=[{'id':'g1','start':'08:00','end':'08:45'},{'id':'g2','start':'09:00','end':'09:45'}]


async def test_timetable_from_the_page_to_the_calendar(hass,hass_ws_client,hass_admin_user,monkeypatch):
    rt,entry,erna,alex_calls,erna_calls,ws,pushes=await household(hass,hass_admin_user,hass_ws_client,None)
    today=dt_util.now().date(); every={'days':list(range(7)),'start':(today-timedelta(days=7)).isoformat(),'grid':GRID,'subjects':[{'name':'Maths','room':'104','bring':'Ruler'}],'cells':[{'name':'Maths','day':d,'slot':'g1'} for d in range(7)]}
    assert not (await alex_calls('change',action='timetable_add',person='erna',**every))['success']
    await ws.send_json_auto_id({'type':'haushalt_planer/get'}); now=(await ws.receive_json())['result']; assert now['preferences']['timetable_enabled'] is False and 'timetables' not in now
    saved=await alex_calls('change',action='configure',revision=now['revision'],people=now['people'],tasks=now['tasks'],preferences={**now['preferences'],'timetable_enabled':True,'family_enabled':True}); assert saved['success'],saved
    made=await alex_calls('change',action='timetable_add',person='erna',name='Class 3b',calendar=True,remind={'on':True,'time':'12:00','when':'always','changes':True,'people':['erna']},**every); assert made['success'],made
    plan=made['result']['timetables'][0]; await hass.async_block_till_done()
    assert hass.states.get('calendar.alltagshub_class_3b_stundenplan')
    tomorrow=today+timedelta(days=1); start=dt_util.start_of_local_day(tomorrow)
    async def lessons(): return (await hass.services.async_call('calendar','get_events',{'entity_id':'calendar.alltagshub_class_3b_stundenplan','start_date_time':start.isoformat(),'end_date_time':(start+timedelta(hours=23)).isoformat()},blocking=True,return_response=True))['calendar.alltagshub_class_3b_stundenplan']['events']
    found=await lessons(); assert [(x['summary'],x['location'],x['start'][11:16]) for x in found]==[('Maths','104','08:00')]
    # The other adult cancels tomorrow's lesson: the calendar follows, and the message goes out once.
    assert (await erna_calls('change',action='timetable_change',id=plan['id'],change={'date':tomorrow.isoformat(),'kind':'changed','slot':'g1','room':'Hall'}))['success']
    await hass.async_block_till_done(); assert (await lessons())[0]['location']=='Hall'
    noon=dt_util.now().replace(hour=12,minute=0); real=integration.dt_util.now; integration.dt_util.now=lambda *a:noon
    try: await rt['personal_tick'](None); await rt['personal_tick'](None)
    finally: integration.dt_util.now=real
    await hass.async_block_till_done(); assert [x.data['title'] for x in pushes]==['Erna: Schule morgen'] and 'Ruler' in pushes[0].data['message']
    # A plan only for chosen people: the other account does not get it, and there is no calendar for it.
    now=(await ha_get(ws))['timetables'][0]
    hidden=await alex_calls('change',action='timetable_edit',id=plan['id'],version=now['version'],person='alex',audience='people'); assert hidden['success'],hidden
    await hass.async_block_till_done(); assert (await erna_calls('change',action='shopping_add',name='Milk'))['result']['timetables']==[] and len((await ha_get(ws))['timetables'])==1
    assert not (await erna_calls('change',action='timetable_delete',id=plan['id'],confirmation='DELETE_TIMETABLE'))['success']
    assert hass.states.get('calendar.alltagshub_class_3b_stundenplan') is None


async def test_school_holidays_are_loaded_once_and_survive(hass,hass_ws_client,hass_admin_user,monkeypatch):
    rt,entry,erna,alex_calls,erna_calls,ws,pushes=await household(hass,hass_admin_user,hass_ws_client,None)
    today=dt_util.now().date(); asked=[]
    async def fetch(hass,payload,start): asked.append(payload); return [{'start':today.isoformat(),'end':(today+timedelta(days=5)).isoformat(),'summary':'Winter break','kind':'break'}]
    monkeypatch.setattr(integration,'fetch_holidays',fetch)
    await rt['apply'](lambda d,t:d['settings'].update(timetable_enabled=True,holiday_region='DE-NW',holiday_school=True),'test')
    await rt['free_tick'](); assert asked==[]  # no plan yet, so nothing is requested
    assert (await alex_calls('change',action='timetable_add',start=today.isoformat(),grid=GRID))['success']
    await rt['free_tick'](); await rt['free_tick']()
    assert [(x['region'],x['kind']) for x in asked]==[('DE-NW','school')]
    seen=(await ha_get(ws)); assert seen['free_days']['school'][0]['summary']=='Winter break' and rt['school_breaks'][0]['start']==today.isoformat()


async def test_only_the_owner_brings_lessons_to_the_household(hass,hass_ws_client,hass_admin_user):
    rt,entry,erna,alex_calls,erna_calls,ws,pushes=await household(hass,hass_admin_user,hass_ws_client,None)
    await rt['apply'](lambda d,t:d['settings'].update(timetable_enabled=True,family_enabled=True),'test')
    made=await erna_calls('private',module='family',action='create',id=AREA,name='Tom',birth='',profile_type='child'); assert made['success'],made
    begin=dt_util.now().replace(hour=8,minute=0,second=0,microsecond=0)
    lesson=await erna_calls('private',module='family',area='event',action='add',id=uuid4().hex,profile_id=AREA,revision=0,kind='lesson',title='Maths',subject='Maths',start=begin.isoformat(),end=(begin+timedelta(minutes=45)).isoformat(),repeat='weekly'); assert lesson['success'],lesson
    assert not (await alex_calls('change',action='timetable_family',ref=AREA,confirmation='SHARE_WITH_HOUSEHOLD'))['success']
    assert not (await erna_calls('change',action='timetable_family',ref=AREA))['success']
    done=await erna_calls('change',action='timetable_family',ref=AREA,confirmation='SHARE_WITH_HOUSEHOLD'); assert done['success'],done
    plan=done['result']['timetables'][0]; assert (plan['name'],[x['name'] for x in plan['subjects']],len(plan['cells']))==('Tom',['Maths'],1)
    assert AREA in rt['private_data']['profiles']
