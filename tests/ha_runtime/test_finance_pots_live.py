import sys,pathlib;sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[2]))
import custom_components.haushalt_planer  # ours has to be found before the one of the test package
import json
from pytest_homeassistant_custom_component.common import MockUser
from test_care_live import household,DAY

rid=lambda n:f'{n:032x}'
KIM,POT,COST=rid(1),rid(3),rid(5)


async def test_account_is_private_survives_a_restart_and_a_stale_page_changes_nothing(hass,hass_ws_client,hass_admin_user,freezer,caplog):
    rt,entry,pushes,ws=await household(hass,hass_admin_user,freezer,hass_ws_client); await rt['apply'](lambda d,t:d['settings'].update(finance_enabled=True),'test'); bid=rid(77); first=DAY[:7]+'-01'
    async def ask(**payload): await ws.send_json_auto_id({'type':'haushalt_planer/private','payload':{'module':'finance',**payload}}); return await ws.receive_json()
    async def account(**p): return (await ask(action='detail',id=bid,account=p))['result']
    assert (await ask(action='create',id=bid,name='Secret book',currency='EUR'))['success']
    book=await account(); assert book['account']['ready'] is False
    plan={'start':{'date':first,'balance':8000,'included':[],'plan_from':first[:7]},'people':[{'id':KIM,'name':'Alex','mine':True}],'pots':[{'id':POT,'name':'Secret pot','opening':8000}],
          'costs':[{'id':COST,'name':'Secret cost','category':'','from':first[:7],'kind':'month','amount':2000,'mode':'one','shares':{KIM:1},'use':'flex','due':[],'pots':{POT:1}}],'buffer':0}
    # What does not add up is refused as a whole.
    wrong=await ask(area='account',action='setup',book_id=bid,revision=book['revision'],**{**plan,'buffer':100}); assert not wrong['success'] and (await account())['account']['ready'] is False
    made=await ask(area='account',action='setup',book_id=bid,revision=book['revision'],**plan); assert made['success'],made
    # The page still holds the old revision. Nothing is booked twice.
    pay={'area':'account','action':'book','book_id':bid,'id':rid(9),'direction':'income','amount':2000,'date':DAY,'category':'Beitrag','person':KIM,'month':first[:7],'auto':True}
    assert not (await ask(**pay,revision=book['revision']))['success']
    now=(await account())['revision']; assert (await ask(**pay,revision=now))['success']; again=await ask(**pay,revision=now)
    view=(await account(pot=POT))['account']; assert view['pots'][0]['balance']==10000 and view['check']['bank']==10000 and len(view['linked'])==1,again
    # Nobody else sees it, not even another administrator, and it is in no entity, no snapshot and no log.
    other=MockUser(name='Other',is_owner=False).add_to_hass(hass); other.groups=hass_admin_user.groups
    from custom_components.haushalt_planer import private_hub
    assert private_hub.catalog(rt['private_data'],'finance',other.id)==[]
    await ws.send_json_auto_id({'type':'haushalt_planer/get'}); snapshot=json.dumps((await ws.receive_json())['result'])
    everywhere=snapshot+json.dumps(rt['data'],default=str)+' '.join(str(x.attributes)+x.state for x in hass.states.async_all())+'\n'.join(x.getMessage() for x in caplog.records if x.name.startswith('custom_components'))
    for word in ('Secret book','Secret pot','Secret cost'): assert word not in everywhere
    # After a restart the same numbers come from the store.
    assert await hass.config_entries.async_reload(entry.entry_id); await hass.async_block_till_done()
    after=(await account(pot=POT))['account']; assert after==view
