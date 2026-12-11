import sys,pathlib;sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[2]/'custom_components'))
from datetime import timedelta
from unittest.mock import patch
from pytest_homeassistant_custom_component.common import MockConfigEntry
from homeassistant.util import dt as dt_util
from homeassistant.setup import async_setup_component

async def test_todo_calendar_actions_events(hass):
    hass.config.language='de'
    import haushalt_planer as hp
    from haushalt_planer import todo as hp_todo, calendar as hp_cal
    from homeassistant.helpers.entity_component import EntityComponent
    assert await async_setup_component(hass,'http',{})
    assert await async_setup_component(hass,'todo',{})
    assert await async_setup_component(hass,'calendar',{})
    entry=MockConfigEntry(domain='haushalt_planer',data={},title='Alltagshub');entry.add_to_hass(hass)
    with patch('homeassistant.components.panel_custom.async_register_panel'), patch.object(hass.config_entries,'async_forward_entry_setups'):
        assert await hp.async_setup(hass,{})
        assert await hp.async_setup_entry(hass,entry) is not False
    from homeassistant.components.todo.const import DATA_COMPONENT as TODO_C
    from homeassistant.components.calendar.const import DATA_COMPONENT as CAL_C
    await hp_todo.async_setup_entry(hass,entry,lambda ents:hass.async_create_task(hass.data[TODO_C].async_add_entities(ents)))
    await hp_cal.async_setup_entry(hass,entry,lambda ents:hass.async_create_task(hass.data[CAL_C].async_add_entities(ents)))
    await hass.async_block_till_done()
    rt=hass.data['haushalt_planer']
    for eid in ('todo.alltagshub_einkaufsliste','todo.alltagshub_aufgaben','calendar.alltagshub_haushaltsplan','calendar.alltagshub_essensplan'):
        assert hass.states.get(eid) is not None, eid
    events=[]
    hass.bus.async_listen('haushalt_planer_shopping_item_added',lambda e:events.append(('shop',e.data)))
    hass.bus.async_listen('haushalt_planer_task_completed',lambda e:events.append(('task',e.data)))
    await hass.services.async_call('todo','add_item',{'item':'Milch (2 Liter)'},target={'entity_id':'todo.alltagshub_einkaufsliste'},blocking=True)
    await hass.async_block_till_done()
    assert rt['data']['shopping'][-1]['name']=='Milch' and rt['data']['shopping'][-1]['quantity']=='2 Liter'
    assert hass.states.get('todo.alltagshub_einkaufsliste').state=='1'
    res=await hass.services.async_call('todo','get_items',{},target={'entity_id':'todo.alltagshub_einkaufsliste'},blocking=True,return_response=True)
    assert res['todo.alltagshub_einkaufsliste']['items'][0]['summary']=='Milch (2 Liter)'
    await hass.services.async_call('todo','update_item',{'item':'Milch (2 Liter)','status':'completed'},target={'entity_id':'todo.alltagshub_einkaufsliste'},blocking=True)
    assert rt['data']['shopping'][-1]['done'] is True
    await hass.services.async_call('haushalt_planer','add_shopping_item',{'name':'Brot'},blocking=True)
    assert rt['data']['shopping'][-1]['name']=='Brot'
    await hass.services.async_call('todo','remove_item',{'item':['Brot']},target={'entity_id':'todo.alltagshub_einkaufsliste'},blocking=True)
    assert all(x['name']!='Brot' for x in rt['data']['shopping'])
    # a planned task, then complete via action
    today=dt_util.now().date()
    async def add_task(data,today):
        from haushalt_planer.planner import configure
        configure(data,[{'id':'p1','name':'Alex','days':[0,1,2,3,4,5,6],'budget':0,'absences':[]}],[{'id':'t1','name':'Müll rausbringen','description':'','planned':True,'days':[0,1,2,3,4,5,6],'count':7,'minutes':5,'fixed':'','mode':'weekly','every':1,'monthday':1,'anchor':(today-timedelta(days=today.weekday())).isoformat()}],today)
    await rt['apply'](lambda d,t:__import__('haushalt_planer.planner',fromlist=['configure']).configure(d,[{'id':'p1','name':'Alex','days':[0,1,2,3,4,5,6],'budget':0,'absences':[]}],[{'id':'t1','name':'Müll rausbringen','description':'','planned':True,'days':[0,1,2,3,4,5,6],'count':7,'minutes':5,'fixed':'','mode':'weekly','every':1,'monthday':1,'anchor':(t-timedelta(days=t.weekday())).isoformat()}],t),'test')
    await hass.async_block_till_done()
    items=(await hass.services.async_call('todo','get_items',{},target={'entity_id':'todo.alltagshub_aufgaben'},blocking=True,return_response=True))['todo.alltagshub_aufgaben']['items']
    assert items, items
    result=await hass.services.async_call('haushalt_planer','complete_task',{'task':'müll rausbringen'},blocking=True,return_response=True)
    assert result['task']=='Müll rausbringen' and result['date']==today.isoformat(), result
    await hass.async_block_till_done()
    assert ('task',{'task':'Müll rausbringen','person':'Alex','date':today.isoformat(),'source':'action'}) in events
    assert any(k=='shop' and e['name']=='Milch' for k,e in events)
    ev=await hass.services.async_call('calendar','get_events',{'start_date_time':dt_util.start_of_local_day().isoformat(),'end_date_time':(dt_util.start_of_local_day()+timedelta(days=2)).isoformat()},target={'entity_id':'calendar.alltagshub_haushaltsplan'},blocking=True,return_response=True)
    assert any('Müll rausbringen' in e['summary'] for e in ev['calendar.alltagshub_haushaltsplan']['events']), ev
    # switch off
    await rt['apply'](lambda d,t:d['settings'].update({'ha_lists':False}),'test')
    await hass.async_block_till_done()
    assert hass.states.get('todo.alltagshub_einkaufsliste').state=='unavailable'
