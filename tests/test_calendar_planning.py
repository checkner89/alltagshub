"""Calendar planner validation, local drafts and permission regressions."""
import base64
from datetime import date, datetime, timezone
from pathlib import Path
import sys
import types
import unittest
from zoneinfo import ZoneInfo
pkg=types.ModuleType('calendar_plan_tests');pkg.__path__=[str(Path(__file__).resolve().parents[1]/'custom_components'/'haushalt_planer')];sys.modules[pkg.__name__]=pkg
from calendar_plan_tests import calendar_planning as cp
from calendar_plan_tests.calendar_read import clean_calendar_ids
from calendar_plan_tests.dashboard import clean_calendars
from calendar_plan_tests.access_policy import can_endpoint

class CalendarPlanning(unittest.TestCase):
    def setUp(self): self.tz=ZoneInfo('Europe/Berlin')
    def test_calendar_window(self):
        self.assertEqual(cp.date_window({'start':'2027-01-01','end':'2027-02-12'}),(date(2027,1,1),date(2027,2,12)))
        for start,end in [('2027-01-01','2027-02-13'),('2027-02-01','2027-01-01'),('bad','2027-02-01')]:
            with self.assertRaises(ValueError): cp.date_window({'start':start,'end':end})
    def test_20_sources_and_person_mapping(self):
        ids=['calendar.'+str(i) for i in range(20)]
        self.assertEqual(clean_calendar_ids(ids),ids)
        self.assertEqual(clean_calendars({'ids':ids,'people':{'p':ids[:3]}})['people'],{'p':ids[:3]})
        for bad in ({'p':['calendar.secret']},{'p':[ids[0],ids[0]]},{'p':'calendar.0'}):
            with self.assertRaises(ValueError): clean_calendars({'ids':ids,'people':bad})
    def test_local_time_and_recurrence(self):
        event=cp.prepare_event({'summary':'School','start':'2027-07-12T09:00','end':'2027-07-12T10:00','rrule':'FREQ=WEEKLY;COUNT=4'},self.tz)
        self.assertEqual(event['dtstart'].astimezone(timezone.utc).isoformat(),'2027-07-12T07:00:00+00:00')
        self.assertEqual(event['rrule'],'FREQ=WEEKLY;COUNT=4')
        all_day=cp.prepare_event({'summary':'Holiday','start':'2027-07-12','end':'2027-07-14'},self.tz)
        self.assertEqual(all_day['dtend'],date(2027,7,14))
        for value in ('2027-03-28T02:30','2027-10-31T02:30'):
            with self.assertRaises(ValueError): cp.wall_time(value,self.tz)
        for rule in ('FREQ=SECONDLY','FREQ=DAILY;COUNT=0','FREQ=MONTHLY;INTERVAL=9999','FREQ=DAILY;COUNT=4;UNTIL=20280101','FREQ=WEEKLY;BYDAY=XX'):
            with self.assertRaises(ValueError): cp.recurrence(rule)
    def test_bad_event(self):
        for start,end in [('2027-01-01','2027-01-01'),('2027-01-01','2027-01-01T10:00'),('2027-01-01T11:00','2027-01-01T10:00')]:
            with self.assertRaises(ValueError): cp.prepare_event({'summary':'Bad','start':start,'end':end},self.tz)
    def test_occurrence_scope(self):
        row={'uid':'a','recurrence_id':'20270101T090000','rrule':'FREQ=WEEKLY'}
        base={'uid':'a','recurrence_id':row['recurrence_id'],'action':'update'}
        self.assertEqual(cp.mutation_identity(base,row),('a',{'recurrence_id':row['recurrence_id'],'recurrence_range':None}))
        self.assertEqual(cp.mutation_identity({**base,'scope':'future'},row)[1]['recurrence_range'],'THISANDFUTURE')
        with self.assertRaises(ValueError): cp.mutation_identity({**base,'scope':'series'},row)
        self.assertIsNone(cp.mutation_identity({**base,'action':'delete','scope':'series'},row)[1]['recurrence_id'])
        with self.assertRaises(ValueError): cp.mutation_identity({**base,'uid':'stale'},row)
    def test_import_ics_and_mail(self):
        ics='BEGIN:VCALENDAR\nBEGIN:VEVENT\nSUMMARY:School\nDTSTART;TZID=Europe/Berlin:20270108T090000\nDTEND;TZID=Europe/Berlin:20270108T100000\nRRULE:FREQ=WEEKLY;COUNT=4\nEXDATE:20270115T090000\nEND:VEVENT\nEND:VCALENDAR'
        row=cp.import_drafts(ics,self.tz)[0];self.assertEqual(row['summary'],'School');self.assertEqual(row['start'],'2027-01-08T09:00:00+01:00')
        self.assertIn('review_invitation_exceptions',row['warnings'])
        mail=b'Subject: School meeting\r\nContent-Type: text/plain; charset=utf-8\r\n\r\n08.01.2027 09:00 - 10:00'
        draft=cp.import_drafts(cp.decode_invitation_file('eml',base64.b64encode(mail).decode()),self.tz)[0]
        self.assertEqual(draft['summary'],'School meeting');self.assertEqual(draft['start'],'2027-01-08T09:00');self.assertEqual(draft['end'],'2027-01-08T10:00')
        self.assertNotIn('end',cp.text_draft('School meeting at 9'))
    def test_restricted_roles(self):
        for role in ('child','guest','kiosk','display','blocked'):
            self.assertFalse(can_endpoint({'role':role},'calendar_plan'))
        for role in ('admin','legacy','member'):
            self.assertTrue(can_endpoint({'role':role},'calendar_plan'))

# Execute the actual websocket handler with a fake HA calendar entity. This
# checks permission/feature/identity boundaries without touching a live calendar.
import ast
import asyncio
from copy import deepcopy
from enum import IntFlag
from types import SimpleNamespace
from unittest.mock import AsyncMock, Mock
from calendar_plan_tests.calendar_read import CalendarReadSlots
from calendar_plan_tests import calendar_privacy,caldav_edit

class Feature(IntFlag):
    CREATE_EVENT=1
    DELETE_EVENT=2
    UPDATE_EVENT=4

class CalendarEndpoint(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        src=Path(__file__).resolve().parents[1]/'custom_components'/'haushalt_planer'/'__init__.py'
        body=[x for x in ast.parse(src.read_text()).body if isinstance(x,ast.AsyncFunctionDef) and x.name in ('identified_events','ws_calendar_plan')]
        for fn in body: fn.decorator_list=[]
        self.tz=ZoneInfo('Europe/Berlin')
        self.event=SimpleNamespace(start=datetime(2027,1,8,9,tzinfo=self.tz),end=datetime(2027,1,8,10,tzinfo=self.tz),summary='School',description='',location='',uid='uid',rrule='FREQ=WEEKLY',recurrence_id='20270108T090000')
        self.entity=SimpleNamespace(entity_id='calendar.test',available=True,supported_features=Feature.CREATE_EVENT|Feature.UPDATE_EVENT|Feature.DELETE_EVENT,async_get_events=AsyncMock(return_value=[self.event]),async_update_event=AsyncMock(),async_create_event=AsyncMock(),async_delete_event=AsyncMock())
        self.permitted={'read':True,'control':True}
        self.user=SimpleNamespace(id='user',is_active=True,system_generated=False,permissions=SimpleNamespace(check_entity=lambda id,perm:self.permitted.get(perm,False)))
        self.component=SimpleNamespace(get_entity=Mock(return_value=self.entity))
        self.runtime={'lock':asyncio.Lock(),'person':'alex','data':{'people':[{'id':'alex'},{'id':'mia'},{'id':'leo'}]},'calendar_privacy':calendar_privacy.initial(),'calendar_privacy_store':SimpleNamespace(async_save=AsyncMock())}
        async def executor(fn,*args): return fn(*args)
        self.hass=SimpleNamespace(data={'haushalt_planer':self.runtime,'calendar':self.component},auth=SimpleNamespace(async_get_user=AsyncMock(return_value=self.user)),async_add_executor_job=executor)
        self.connection=SimpleNamespace(user=self.user,send_error=Mock(),send_result=Mock())
        self.allowed=True
        async def authorize(hass,rt,connection,msg,endpoint):
            if self.allowed: return {'role':'member'}
            connection.send_error(msg['id'],'unauthorized','Not authorized')
        from calendar_plan_tests import access_policy
        ns={'cp':cp,'asyncio':asyncio,'DOMAIN':'haushalt_planer','CalendarEntityFeature':Feature,'CALENDAR_COMPONENT':'calendar','CalendarReadSlots':CalendarReadSlots,
            'caldav_edit':caldav_edit,'dt_util':SimpleNamespace(get_default_time_zone=lambda:self.tz,utcnow=lambda:datetime(2027,1,1,tzinfo=timezone.utc)),'authorize':authorize,'policy':access_policy,'POLICY_READ':'read','POLICY_CONTROL':'control','date':date,'datetime':datetime,'time':__import__('datetime').time,'timedelta':__import__('datetime').timedelta,
            'clean_calendar_ids':clean_calendar_ids,'HomeAssistantError':RuntimeError,'privacy':calendar_privacy,'linked_person':lambda hass,data,user:self.runtime['person']}
        exec(compile(ast.Module(body=body,type_ignores=[]),'<actual calendar endpoint>','exec'),ns);self.handler=ns['ws_calendar_plan']
    async def send(self,payload):
        self.connection.send_error.reset_mock();self.connection.send_result.reset_mock()
        await self.handler(self.hass,self.connection,{'id':1,'payload':payload})
    async def test_native_authorization_and_read_features(self):
        read={'action':'read','calendars':['calendar.test'],'start':'2027-01-08','end':'2027-01-09'}
        self.allowed=False;await self.send(read);self.component.get_entity.assert_not_called();self.connection.send_error.assert_called_once()
        self.allowed=True;self.permitted['read']=False;await self.send(read);self.entity.async_get_events.assert_not_called()
        self.permitted['read']=True;self.permitted['control']=False;await self.send(read)
        result=self.connection.send_result.call_args.args[1];self.assertEqual(result['events'][0]['uid'],'uid');self.assertFalse(result['capabilities']['calendar.test']['update'])
        self.permitted['control']=True;await self.send(read);self.assertTrue(self.connection.send_result.call_args.args[1]['capabilities']['calendar.test']['update'])
    async def test_stale_write_and_occurrence_exception(self):
        row=cp.event_row(self.event,'calendar.test')
        mutation={'action':'update','calendar':'calendar.test','uid':'uid','recurrence_id':row['recurrence_id'],'scope':'single','expected':row,'event':{'summary':'Updated','start':'2027-01-08T10:00','end':'2027-01-08T11:00','rrule':'FREQ=WEEKLY'}}
        self.permitted['control']=False;await self.send(mutation);self.entity.async_update_event.assert_not_called()
        self.permitted['control']=True;self.event.summary='Changed elsewhere';await self.send(mutation);self.entity.async_update_event.assert_not_called();self.assertEqual(self.connection.send_error.call_args.args[1],'conflict')
        self.event.summary='School';await self.send(mutation);self.entity.async_update_event.assert_awaited_once()
        args=self.entity.async_update_event.call_args;self.assertNotIn('rrule',args.args[1]);self.assertEqual(args.kwargs['recurrence_id'],row['recurrence_id']);self.assertTrue(self.connection.send_result.call_args.args[1]['saved'])
    async def test_create_and_delete_feature_guards(self):
        payload={'action':'create','calendar':'calendar.test','event':{'summary':'New','start':'2027-01-08','end':'2027-01-09'}}
        self.entity.supported_features=Feature.DELETE_EVENT;await self.send(payload);self.entity.async_create_event.assert_not_called()
        self.entity.supported_features=Feature.CREATE_EVENT|Feature.DELETE_EVENT;await self.send(payload);self.entity.async_create_event.assert_awaited_once()
        row=cp.event_row(self.event,'calendar.test');await self.send({'action':'delete','calendar':'calendar.test','scope':'single','uid':'uid','recurrence_id':row['recurrence_id'],'expected':row})
        self.entity.async_delete_event.assert_awaited_once_with('uid',recurrence_id=row['recurrence_id'],recurrence_range=None)
    async def test_apple_and_other_caldav_calendars_change_single_events_only(self):
        from unittest.mock import patch
        self.entity.supported_features=Feature.CREATE_EVENT
        self.entity.platform=SimpleNamespace(platform_name='caldav');self.entity.coordinator=SimpleNamespace(calendar=SimpleNamespace(search=Mock()),async_request_refresh=AsyncMock())
        self.event.rrule=None;self.event.recurrence_id=None
        read={'action':'read','calendars':['calendar.test'],'start':'2027-01-08','end':'2027-01-09'}
        await self.send(read);caps=self.connection.send_result.call_args.args[1]['capabilities']['calendar.test']
        self.assertEqual(caps,{'create':True,'update':True,'delete':True,'series':False})
        row=cp.event_row(self.event,'calendar.test')
        change={'action':'update','calendar':'calendar.test','uid':'uid','recurrence_id':'','scope':'single','expected':row,'event':{'summary':'Moved','start':'2027-01-08T10:00','end':'2027-01-08T11:00'}}
        with patch.object(caldav_edit,'async_update',AsyncMock()) as update,patch.object(caldav_edit,'async_delete',AsyncMock()) as delete:
            await self.send(change);update.assert_awaited_once();self.assertEqual(update.call_args.args[2:4],('uid',self.event.start))
            self.entity.coordinator.async_request_refresh.assert_awaited_once()
            await self.send({**change,'action':'delete'});delete.assert_awaited_once()
            self.permitted['control']=False;await self.send(change);update.assert_awaited_once();self.permitted['control']=True
            update.side_effect=caldav_edit.CannotEdit('people');await self.send(change);self.assertEqual(self.connection.send_error.call_args.args[1],'calendar_people')
            update.side_effect=caldav_edit.CannotEdit('gone');await self.send(change);self.assertEqual(self.connection.send_error.call_args.args[1],'conflict')
            self.event.recurrence_id='20270108T090000';row=cp.event_row(self.event,'calendar.test');update.reset_mock()
            await self.send({**change,'recurrence_id':row['recurrence_id'],'expected':row});update.assert_not_awaited();self.assertEqual(self.connection.send_error.call_args.args[1],'calendar_series')
        self.entity.async_update_event.assert_not_called();self.entity.async_delete_event.assert_not_called()
