import sys,pathlib;sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[2]));sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
from datetime import timedelta
from homeassistant.util import dt as dt_util
from test_personal_live import household


async def test_everybody_enters_their_own_days_and_tasks_follow(hass,hass_ws_client,hass_admin_user):
    rt,entry,erna,alex_calls,erna_calls,ws,pushes=await household(hass,hass_admin_user,hass_ws_client,None)
    today=dt_util.now().date(); this=today-timedelta(days=today.weekday()); following=(this+timedelta(weeks=1)).isoformat()
    days=lambda result,who:next(x for x in result['people'] if x['id']==who)
    # An account without administrator rights enters its own days, and only those.
    mine=await erna_calls('change',action='homeoffice_set',person='erna',mode='fixed',days=[1,3],ask=False); assert mine['success'],mine
    assert days(mine['result'],'erna')['homeoffice']==[1,3]
    assert not (await erna_calls('change',action='homeoffice_set',person='alex',mode='fixed',days=[1]))['success']
    assert not (await erna_calls('change',action='homeoffice_tasks',ids=[]))['success']
    # One week differs. The usual days stay.
    week=await erna_calls('change',action='homeoffice_set',person='erna',week=following,days=[2]); assert days(week['result'],'erna')['homeoffice_weeks']=={following:[2]} and days(week['result'],'erna')['homeoffice']==[1,3]
    assert not (await erna_calls('change',action='homeoffice_set',person='erna',week=(this-timedelta(weeks=1)).isoformat(),days=[2]))['success']
    # A daily task for whoever is at home lands on Erna on that day.
    await ws.send_json_auto_id({'type':'haushalt_planer/get'}); now=(await ws.receive_json())['result']
    task={'id':'wash','name':'Laundry','person':'','minutes':20,'count':7,'interval':1,'unit':'days','start':today.isoformat(),'days':[0,1,2,3,4,5,6],'enabled':True}
    saved=await alex_calls('change',action='configure',revision=now['revision'],people=now['people'],tasks=[task],preferences=now['preferences']); assert saved['success'],saved
    chosen=await alex_calls('change',action='homeoffice_tasks',ids=['wash']); assert chosen['success'],chosen
    assert next(x for x in chosen['result']['tasks'] if x['id']=='wash')['prefer_home'] is True
    home=(this+timedelta(weeks=1,days=2)).isoformat(); rows=[x for week in rt['data']['weeks'].values() for x in (week.values() if isinstance(week,dict) else week) if isinstance(x,dict) and x.get('task')=='wash']
    assert rows and all(x['person'] in ('alex','erna') for x in rows)
    from custom_components.haushalt_planer.planner import ensure
    ensure(rt['data'],this+timedelta(weeks=1)); week=rt['data']['weeks'][following]; found=[x for x in (week.values() if isinstance(week,dict) else week) if isinstance(x,dict) and x.get('task')=='wash' and x['date']==home]
    assert [x['person'] for x in found]==['erna']
    back=await erna_calls('change',action='homeoffice_set',person='erna',week=following,days=None); assert 'homeoffice_weeks' not in days(back['result'],'erna') or not days(back['result'],'erna')['homeoffice_weeks']


async def test_the_code_for_a_display_is_for_administrators_and_this_app(hass,hass_ws_client,hass_admin_user):
    rt,entry,erna,alex_calls,erna_calls,ws,pushes=await household(hass,hass_admin_user,hass_ws_client,None); url='http://homeassistant.local:8123/haushalt-planer?wall=1&wall_profile=wall-1'
    assert (await alex_calls('wall',action='address_qr',url=url))['result']['qr']
    assert not (await erna_calls('wall',action='address_qr',url=url))['success']
    assert not (await alex_calls('wall',action='address_qr',url='javascript:alert(1)'))['success']
