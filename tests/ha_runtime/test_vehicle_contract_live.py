import sys,pathlib;sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[2]));sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
import custom_components.haushalt_planer  # the test package brings its own custom_components folder; ours has to be found first
from datetime import timedelta
from homeassistant.util import dt as dt_util
from test_personal_live import household


async def test_a_lease_from_the_page_and_who_sees_what_it_costs(hass,hass_ws_client,hass_admin_user):
    rt,entry,erna,alex,erna_calls,ws,pushes=await household(hass,hass_admin_user,hass_ws_client,None)
    await ws.send_json_auto_id({'type':'haushalt_planer/get'}); now=(await ws.receive_json())['result']
    assert (await alex('change',action='configure',revision=now['revision'],people=now['people'],tasks=now['tasks'],preferences={**now['preferences'],'vehicles_enabled':True}))['success']
    car=(await alex('change',action='vehicle_add',name='Kombi',fuel='electric'))['result']['vehicles'][0]
    today=dt_util.now().date(); start=(today-timedelta(days=400)).isoformat(); end=(today+timedelta(days=60)).isoformat()
    lease={'kind':'lease','start':start,'end':end,'km':20000,'km_per':'total','start_odometer':10,'rate_cents':31900,'extra_cents':9.5,'remind_days':90}
    assert not (await erna_calls('change',action='vehicle_contract',vehicle=car['id'],version=car['version'],contract=lease))['success']
    saved=await alex('change',action='vehicle_contract',vehicle=car['id'],version=car['version'],contract=lease); assert saved['success'],saved
    assert saved['result']['vehicles'][0]['contract']['rate_cents']==31900
    # Every adult may enter the odometer and tick the return, but the amounts stay with the admin.
    seen=await erna_calls('change',action='vehicle_odometer',vehicle=car['id'],date=today.isoformat(),odometer=21010); assert seen['success'],seen
    mine=seen['result']['vehicles'][0]; assert mine['odometer']==21010 and 'rate_cents' not in mine['contract'] and 'extra_cents' not in mine['contract'] and mine['contract']['costs_hidden']
    ticked=await erna_calls('change',action='vehicle_contract_check',vehicle=car['id'],key='keys',done=True); assert ticked['result']['vehicles'][0]['contract']['checks']==['keys']
    assert not (await erna_calls('change',action='vehicle_odometer_delete',vehicle=car['id'],id=mine['readings'][0]['id']))['success']
    assert '31900' not in str(ticked['result']['vehicles'])
    await ws.send_json_auto_id({'type':'haushalt_planer/get'}); full=await ws.receive_json(); assert full['result']['vehicles'][0]['contract']['rate_cents']==31900
    shared=await alex('change',action='vehicle_contract',vehicle=car['id'],version=full['result']['vehicles'][0]['version'],contract={**lease,'share_costs':True}); assert shared['success']
    assert (await erna_calls('change',action='vehicle_contract_check',vehicle=car['id'],key='keys',done=True))['result']['vehicles'][0]['contract']['rate_cents']==31900
