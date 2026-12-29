import sys,pathlib;sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[2]));sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
import custom_components.haushalt_planer  # the test package brings its own custom_components folder; ours has to be found first
from datetime import datetime,timedelta,timezone
from homeassistant.setup import async_setup_component
from test_personal_live import household


async def test_a_calendar_like_caldav_only_takes_new_events(hass,hass_ws_client,hass_admin_user):
    """The real calendar entity decides. Home Assistant's CalDAV entity supports adding and nothing else."""
    from homeassistant.components.calendar import DATA_COMPONENT,CalendarEntity,CalendarEntityFeature,CalendarEvent
    start=datetime(2026,12,1,10,tzinfo=timezone.utc)
    class Dav(CalendarEntity):
        _attr_name='Family';_attr_unique_id='dav-family';_attr_supported_features=CalendarEntityFeature.CREATE_EVENT;_attr_should_poll=False
        rows=[CalendarEvent(start=start,end=start+timedelta(hours=1),summary='Dentist',uid='one')];updated=0
        @property
        def coordinator(self): raise AssertionError('Alltagshub reached into another integration')
        @property
        def event(self): return None
        async def async_get_events(self,hass,start_date,end_date): return list(self.rows)
        async def async_create_event(self,**event): self.rows=[*self.rows,CalendarEvent(start=event['dtstart'],end=event['dtend'],summary=event['summary'],uid='two')]
        async def async_update(self): self.updated+=1
    assert await async_setup_component(hass,'calendar',{});entity=Dav();await hass.data[DATA_COMPONENT].async_add_entities([entity]);await hass.async_block_till_done()
    rt,entry,erna,admin,member,ws,pushes=await household(hass,hass_admin_user,hass_ws_client,None)
    read=dict(action='read',calendars=[entity.entity_id],start='2026-12-01',end='2026-12-02')
    seen=(await admin('calendar_plan',**read))['result'];assert seen['capabilities']=={entity.entity_id:{'create':True,'update':False,'delete':False}}
    row=seen['events'][0];event={'summary':'Moved','start':'2026-12-01T12:00','end':'2026-12-01T13:00'}
    for action in ('update','delete'):
        refused=await admin('calendar_plan',action=action,calendar=entity.entity_id,uid='one',recurrence_id='',scope='single',expected=row,event=event);assert refused['error']['code']=='unsupported',refused
    assert (await admin('calendar_plan',action='create',calendar=entity.entity_id,event=event))['result']=={'saved':True}
    assert entity.updated==1,'the new event shows up right away'
    assert [x['summary'] for x in (await admin('calendar_plan',**read))['result']['events']]==['Dentist','Moved']
