"""Hidden appointments: the rules themselves and the real websocket handlers."""
import ast
import asyncio
from datetime import date,datetime,time,timedelta
from pathlib import Path
from types import SimpleNamespace
import unittest
from unittest.mock import AsyncMock,Mock
from zoneinfo import ZoneInfo
import test_calendar_planning as base
from calendar_plan_tests import access_policy,calendar_planning as cp,calendar_privacy as privacy
from calendar_plan_tests.calendar_read import calendar_events,clean_days

PEOPLE=[{'id':'alex'},{'id':'mia'},{'id':'leo'}]
def rule(**k): return privacy.clean_rule({'calendar':'calendar.test','uid':'u1','title':'Present','hide':['leo'],**k},k.pop('owner','ua') if 'owner' in k else 'ua',PEOPLE)
def row(**k): return {'calendar':'calendar.test','uid':'u1','summary':'Present','start':'2027-01-08T09:00:00+01:00','end':'2027-01-08T10:00:00+01:00',**k}

class Rules(unittest.TestCase):
    def state(self,*rules): return {'schema':1,'rules':list(rules)}
    def names(self,state,viewer,person,wall=False,rows=None): return [x['summary'] for x in privacy.visible(state,rows or [row()],viewer,person,wall)]
    def test_audience_always_includes_the_wall(self):
        self.assertEqual(rule()['hide'],['wall','leo']); self.assertEqual(rule(hide=['everyone','leo'])['hide'],['everyone']); self.assertEqual(rule(hide=['wall'])['hide'],['wall'])
        for bad in ({'hide':['stranger']},{'hide':'leo'},{'calendar':'light.x'},{'uid':'','title':'  '},{'scope':'all'},{'uid':4}):
            with self.assertRaises(ValueError): rule(**bad)
    def test_who_sees_a_hidden_event(self):
        s=self.state(rule())
        self.assertEqual(self.names(s,'ul','leo'),[]); self.assertEqual(self.names(s,'um','mia'),['Present']); self.assertEqual(self.names(s,'ua','alex'),['Present'])
        self.assertEqual(self.names(s,'ua','alex',wall=True),[],'the wall is shared, even with the account of the owner')
        self.assertEqual(self.names(s,'tablet',''),[],'an account without a person could be anybody')
        self.assertEqual(self.names(self.state(rule(hide=['everyone'])),'um','mia'),[])
        self.assertNotIn('hide',privacy.visible(s,[row()],'um','mia')[0]); self.assertEqual(privacy.visible(s,[row()],'ua','alex')[0]['hide'],['wall','leo'])
    def test_identity_survives_a_new_name_and_time_and_a_missing_identity_falls_back_to_the_name(self):
        s=self.state(rule())
        self.assertEqual(self.names(s,'ul','leo',rows=[row(summary='Other',start='2027-02-01T09:00:00+01:00')]),[])
        self.assertEqual(self.names(s,'ul','leo',rows=[row(uid='',summary=' present ')]),[])
        self.assertEqual(self.names(s,'ul','leo',rows=[row(uid='u2')]),['Present'])
        self.assertEqual(self.names(s,'ul','leo',rows=[row(calendar='calendar.other')]),['Present'])
        self.assertEqual(self.names(self.state(rule(scope='calendar')),'ul','leo',rows=[row(uid='u9',summary='Anything')]),[])
    def test_rows_without_identity_are_judged_by_the_identified_reading(self):
        s=self.state(rule()); plain=[{k:v for k,v in row(summary=n).items() if k!='uid'} for n in ('Present','Dentist','Unknown')]
        shown=privacy.project(s,plain,[row(start='2027-01-08T08:00:00+00:00',end='2027-01-08T09:00:00+00:00'),row(uid='u2',summary='Dentist')],'ul','leo',False)
        self.assertEqual([x['summary'] for x in shown],['Dentist'],'an event that cannot be judged stays hidden')
    def test_one_rule_per_event_and_owner(self):
        s=privacy.upsert(self.state(),rule()); s=privacy.upsert(s,rule(hide=['everyone'])); self.assertEqual([r['hide'] for r in s['rules']],[['everyone']])
        s=privacy.upsert(s,rule(owner='um',hide=['alex'])); self.assertEqual(len(s['rules']),2)
        self.assertEqual([r['title'] for r in privacy.own_rules(s,'um')],['Present']); self.assertNotIn('owner',privacy.own_rules(s,'um')[0]); self.assertEqual(privacy.counts(s,'um'),{'ua':1})
        self.assertEqual(len(privacy.upsert(s,rule(hide=[]))['rules']),1)
        full=self.state(*[{**rule(),'uid':str(i)} for i in range(privacy.MAX_RULES)])
        with self.assertRaises(ValueError): privacy.upsert(full,rule(uid='new'))
    def test_edits_keep_the_protection(self):
        s=self.state(rule()); pending=privacy.follow(s,'calendar.test',row(),'Surprise'); during={**s,'rules':[*s['rules'],*pending]}
        self.assertEqual(self.names(during,'ul','leo',rows=[row(uid='u7',summary='Surprise')]),[],'hidden before the new identity is known')
        split=privacy.settle(during,pending,[row(uid='u7',summary='Surprise')],'2027-01-08'); self.assertEqual({r['uid'] for r in split['rules']},{'u1','u7'})
        same=privacy.settle(during,pending,[row(summary='Surprise')],'2027-01-08'); self.assertEqual([(r['uid'],r['title']) for r in same['rules']],[('u1','Surprise')])
        lost=privacy.settle(during,pending,[],'2027-01-08'); self.assertEqual(self.names(lost,'ul','leo',rows=[row(uid='u7',summary='Surprise')]),[])
    def test_reset_never_reveals(self):
        s=privacy.tighten(self.state(rule(),rule(uid='w',hide=['wall']))); self.assertEqual([r['hide'] for r in s['rules']],[['everyone'],['wall']])
    def test_reading_window(self):
        self.assertEqual((clean_days(None),clean_days(42)),(7,42))
        for bad in (0,43,'7',True,7.0):
            with self.assertRaises(ValueError): clean_days(bad)

class Endpoints(base.CalendarEndpoint):
    def setUp(self):
        super().setUp(); self.user.is_admin=False; self.user.name='Alex'
    async def rules(self,**payload): await self.send({'action':'privacy',**payload}); return self.connection.send_result.call_args.args[1] if self.connection.send_result.called else None
    def become(self,uid,person,admin=False):
        self.user.id=uid; self.user.is_admin=admin; self.runtime['person']=person
    async def read(self):
        await self.send({'action':'read','calendars':['calendar.test'],'start':'2027-01-08','end':'2027-01-09'}); return [x['summary'] for x in self.connection.send_result.call_args.args[1]['events']]
    async def test_hidden_for_others_and_untouchable(self):
        self.become('ua','alex'); await self.rules(op='set',calendar='calendar.test',uid='uid',title='School',hide=['leo'])
        self.runtime['calendar_privacy_store'].async_save.assert_awaited_once(); self.assertEqual(await self.read(),['School'])
        self.become('ul','leo'); self.assertEqual(await self.read(),[]); self.assertEqual((await self.rules(op='list'))['rules'],[])
        shown=cp.event_row(self.event,'calendar.test'); await self.send({'action':'delete','calendar':'calendar.test','scope':'single','uid':'uid','recurrence_id':shown['recurrence_id'],'expected':shown})
        self.assertEqual(self.connection.send_error.call_args.args[1],'conflict'); self.entity.async_delete_event.assert_not_called()
        # Another member can neither lift nor see the rule.
        rid=self.runtime['calendar_privacy']['rules'][0]['id']; await self.rules(op='remove',id=rid); await self.rules(op='clear',owner='ua'); self.assertEqual(self.connection.send_error.call_args.args[1],'invalid_input'); self.assertEqual(await self.read(),[])
        self.become('ub','mia',admin=True); seen=await self.rules(op='list'); self.assertEqual(seen['rules'],[]); self.assertEqual([(x['owner'],x['count']) for x in seen['others']],[('ua',1)]); self.assertNotIn('School',str(seen))
        await self.rules(op='clear',owner='ua'); self.become('ul','leo'); self.assertEqual(await self.read(),['School'])
    async def test_a_new_event_is_hidden_before_it_exists(self):
        self.become('ua','alex'); before=[]
        async def create(**event): before.append([r['title'] for r in self.runtime['calendar_privacy']['rules']]); self.event.summary=event['summary']; self.event.uid='fresh'
        self.entity.async_create_event.side_effect=create
        await self.send({'action':'create','calendar':'calendar.test','hide':['everyone'],'event':{'summary':'Gift','start':'2027-01-08T09:00','end':'2027-01-08T10:00'}})
        self.assertEqual(before,[['Gift']]); self.assertEqual(self.runtime['calendar_privacy']['rules'][0]['uid'],'fresh'); self.become('ul','leo'); self.assertEqual(await self.read(),[])
        self.become('ua','alex'); self.entity.async_create_event.reset_mock(); await self.send({'action':'create','calendar':'calendar.test','hide':['stranger'],'event':{'summary':'Gift','start':'2027-01-08T09:00','end':'2027-01-08T10:00'}}); self.entity.async_create_event.assert_not_called()

class SharedReading(unittest.IsolatedAsyncioTestCase):
    async def test_service_rows_are_filtered_and_errors_never_reveal(self):
        src=Path(__file__).resolve().parents[1]/'custom_components'/'haushalt_planer'/'__init__.py'
        body=[x for x in ast.parse(src.read_text()).body if isinstance(x,ast.AsyncFunctionDef) and x.name in ('identified_events','shown_events')]
        tz=ZoneInfo('Europe/Berlin'); event=SimpleNamespace(start=datetime(2027,1,8,9,tzinfo=tz),end=datetime(2027,1,8,10,tzinfo=tz),summary='Present',uid='u1')
        entity=SimpleNamespace(async_get_events=AsyncMock(return_value=[event])); hass=SimpleNamespace(data={'calendar':SimpleNamespace(get_entity=lambda id:entity)})
        ns={'cp':cp,'privacy':privacy,'CALENDAR_COMPONENT':'calendar','HomeAssistantError':RuntimeError,'datetime':datetime,'time':time,'linked_person':lambda hass,data,user:user.person}
        exec(compile(ast.Module(body=body,type_ignores=[]),'<reading>','exec'),ns)
        rows=calendar_events({'calendar.test':{'events':[{'start':'2027-01-08T09:00:00+01:00','end':'2027-01-08T10:00:00+01:00','summary':'Present'}]}},'calendar.test')
        rt={'data':{},'calendar_privacy':{'rules':[rule()]}}; args=(hass,rt,rows,'calendar.test',date(2027,1,4),date(2027,1,11),tz)
        leo,mia=SimpleNamespace(id='ul',person='leo'),SimpleNamespace(id='um',person='mia')
        self.assertEqual(await ns['shown_events'](*args,leo),[]); entity.async_get_events.assert_awaited_once()
        self.assertEqual(await ns['shown_events'](*args,mia),rows); entity.async_get_events.assert_awaited_once()
        self.assertEqual(await ns['shown_events'](*args,SimpleNamespace(id='ua',person='alex'),True),[])
        entity.async_get_events.side_effect=OSError()
        with self.assertRaises(OSError): await ns['shown_events'](*args,leo)

if __name__=='__main__': unittest.main()
