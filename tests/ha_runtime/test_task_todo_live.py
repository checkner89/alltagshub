import sys,pathlib;sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[2]))
import custom_components.haushalt_planer  # ours has to be found before the one of the test package
from datetime import date,timedelta
import pytest
from pytest_homeassistant_custom_component.common import MockUser
from homeassistant.core import Context
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers import intent
from homeassistant.setup import async_setup_component
from test_care_live import start,DAY  # a Monday

LIST='todo.alltagshub_aufgaben'


async def household(hass,freezer):
    await hass.config.async_set_time_zone('UTC'); freezer.move_to(DAY+' 08:00:00+00:00')
    assert await async_setup_component(hass,'todo',{}); assert await async_setup_component(hass,'intent',{})
    rt,entry=await start(hass)
    def seed(d,t):
        from custom_components.haushalt_planer.planner import configure
        base={'days':[0,1,2,3,4,5,6],'budget':0,'absences':[]}
        configure(d,[{**base,'id':'p1','name':'Alex'},{**base,'id':'p2','name':'Kim'}],[],t)
    await rt['apply'](seed,'test'); await hass.async_block_till_done()
    return rt


async def call(hass,action,context=None,**data):
    await hass.services.async_call('todo',action,data,target={'entity_id':LIST},blocking=True,context=context); await hass.async_block_till_done()


async def items(hass):
    return (await hass.services.async_call('todo','get_items',{},target={'entity_id':LIST},blocking=True,return_response=True))[LIST]['items']


async def test_tasks_can_be_added_from_home_assistant(hass,freezer):
    rt=await household(hass,freezer); monday=date.fromisoformat(DAY); wednesday=(monday+timedelta(days=2)).isoformat()
    await call(hass,'add_item',item='Take out the bins')
    row,=await items(hass)
    assert (row['summary'],row['due'],row['status'])==('Take out the bins',DAY,'needs_action') and row['description'] in ('Alex','Kim')
    assert rt['data']['tasks'][0]['mode']=='once'
    # Said twice, planned once.
    await call(hass,'add_item',item='take out the BINS'); assert len(await items(hass))==1
    await call(hass,'add_item',item='Call the plumber',due_date=wednesday)
    assert [x['due'] for x in await items(hass)]==[DAY,wednesday]
    # A later week is planned and shows up in the list once that week begins.
    later=(monday+timedelta(days=9)).isoformat(); await call(hass,'add_item',item='Descale',due_date=later)
    assert len(await items(hass))==2 and any(t['due_date']==later for t in rt['data']['tasks'] if t['name']=='Descale')
    for bad in (dict(item='Too late',due_date=(monday-timedelta(days=1)).isoformat()),dict(item='x'*101)):
        with pytest.raises(HomeAssistantError): await call(hass,'add_item',**bad)
    assert len(rt['data']['tasks'])==3
    freezer.move_to(later+' 08:00:00+00:00'); await rt['apply'](lambda d,t:None,'test'); await hass.async_block_till_done()
    assert 'Descale' in [x['summary'] for x in await items(hass)]


async def test_another_day_and_done(hass,freezer):
    rt=await household(hass,freezer); monday=date.fromisoformat(DAY); day=lambda n:(monday+timedelta(days=n)).isoformat()
    await call(hass,'add_item',item='Water the plants')
    await call(hass,'update_item',item='Water the plants',due_date=day(3)); row,=await items(hass); assert row['due']==day(3)
    assert rt['data']['tasks'][0]['due_date']==day(3)
    with pytest.raises(HomeAssistantError): await call(hass,'update_item',item='Water the plants',due_date=day(8))
    with pytest.raises(HomeAssistantError): await call(hass,'update_item',item='Water the plants',rename='Something else')
    await call(hass,'update_item',item='Water the plants',status='completed'); row,=await items(hass)
    assert (row['status'],row['due'])==('completed',day(3))
    # Done is done: the same task may come again.
    await call(hass,'add_item',item='Water the plants'); assert sorted(x['status'] for x in await items(hass))==['completed','needs_action']


async def test_assist_adds_and_restricted_accounts_do_not(hass,freezer,hass_admin_user):
    rt=await household(hass,freezer)
    child=MockUser(name='Child',id='child').add_to_hass(hass)
    rt['policy']={**rt['policy'],'profiles':{**rt['policy'].get('profiles',{}),'child':{'role':'child','others':False}}}
    with pytest.raises(HomeAssistantError): await call(hass,'add_item',context=Context(user_id='child'),item='No more homework')
    assert rt['data']['tasks']==[]
    freezer.tick(5)
    name=hass.states.get(LIST).name
    await intent.async_handle(hass,'test','HassListAddItem',{'item':{'value':'take out the bins'},'name':{'value':name}}); await hass.async_block_till_done()
    assert [x['summary'] for x in await items(hass)]==['Take out the bins']
    await call(hass,'add_item',context=Context(user_id=hass_admin_user.id),item='Clean the filter'); assert len(await items(hass))==2


async def test_said_to_assist_with_an_alias(hass,freezer,hass_admin_user):
    from homeassistant.components import conversation
    from homeassistant.helpers import entity_registry as er
    for name in ('homeassistant','conversation'): assert await async_setup_component(hass,name,{})
    rt=await household(hass,freezer); er.async_get(hass).async_update_entity(LIST,aliases={'Aufgaben','Tasks'}); await hass.async_block_till_done()
    for language,text in (('de','Setze Müll rausbringen auf die Aufgabenliste'),('en','Add wash the car to the tasks list')):
        await conversation.async_converse(hass,text,None,Context(user_id=hass_admin_user.id),language=language); await hass.async_block_till_done()
    assert [t['name'] for t in rt['data']['tasks']]==['Müll rausbringen','Wash the car']
