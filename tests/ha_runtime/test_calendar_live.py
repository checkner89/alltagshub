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


async def test_rights_and_abilities_are_checked_again_right_before_writing(hass,hass_ws_client,hass_admin_user):
    """What the page saw a minute ago does not count. Without the entity, the right or the ability nothing is written."""
    from unittest.mock import patch
    from homeassistant.components.calendar import DATA_COMPONENT,CalendarEntity,CalendarEntityFeature,CalendarEvent
    start=datetime(2026,12,1,10,tzinfo=timezone.utc); every=CalendarEntityFeature.CREATE_EVENT|CalendarEntityFeature.UPDATE_EVENT|CalendarEntityFeature.DELETE_EVENT
    class Full(CalendarEntity):
        _attr_name='Shared';_attr_unique_id='full';_attr_should_poll=False;_attr_supported_features=every;writes=[];during=None
        @property
        def event(self): return None
        async def async_get_events(self,hass,start_date,end_date):
            if self.during: await self.during()
            return [CalendarEvent(start=start,end=start+timedelta(hours=1),summary='Dentist',uid='one')]
        async def async_create_event(self,**event): self.writes.append('create')
        async def async_update_event(self,uid,event,recurrence_id=None,recurrence_range=None): self.writes.append('update')
        async def async_delete_event(self,uid,recurrence_id=None,recurrence_range=None): self.writes.append('delete')
    assert await async_setup_component(hass,'calendar',{});entity=Full();await hass.data[DATA_COMPONENT].async_add_entities([entity]);await hass.async_block_till_done()
    rt,entry,erna,admin,member,ws,pushes=await household(hass,hass_admin_user,hass_ws_client,None); id=entity.entity_id
    read=dict(action='read',calendars=[id],start='2026-12-01',end='2026-12-02');row=(await admin('calendar_plan',**read))['result']['events'][0]
    event={'summary':'Moved','start':'2026-12-01T12:00','end':'2026-12-01T13:00'}
    def change(action,ask=admin): return ask('calendar_plan',action=action,calendar=id,uid='one',recurrence_id='',scope='single',expected=row,event=event)
    for action in ('update','delete'): assert (await change(action))['result']=={'saved':True}
    assert entity.writes==['update','delete']; entity.writes.clear()
    # The ability goes away while the event is being read again.
    async def poorer(): entity._attr_supported_features=CalendarEntityFeature.CREATE_EVENT
    entity.during=poorer
    for action in ('update','delete'):
        entity._attr_supported_features=every; assert (await change(action))['error']['code']=='unsupported'
    entity._attr_supported_features=every
    # The right goes away at the same moment.
    from homeassistant.auth.permissions.const import POLICY_CONTROL
    lost=[]
    async def no_right(): lost.append(1)
    entity.during=no_right; was=type(hass_admin_user.permissions).check_entity
    def may(self,entity_id,key): return not (lost and entity_id==id and key==POLICY_CONTROL) and was(self,entity_id,key)
    with patch.object(type(hass_admin_user.permissions),'check_entity',may): refused=await change('delete')
    assert refused['error']['code']=='unauthorized',refused
    # And without the entity it ends with a clear answer as well, reading included.
    entity.during=None; await entity.async_remove(force_remove=True); await hass.async_block_till_done()
    assert (await change('create'))['error']['code']=='unsupported'
    assert (await admin('calendar_plan',**read))['result']['incomplete']==[id]
    # Not even the calendar component itself has to be there.
    with patch.dict(hass.data): hass.data.pop(DATA_COMPONENT); assert (await change('create'))['error']['code']=='unsupported'
    assert entity.writes==[]
