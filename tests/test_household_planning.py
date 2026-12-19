"""Approval, scheduling, external status pairing and circle privacy regressions."""
from datetime import datetime, timedelta, timezone
from pathlib import Path
import base64
import sys
import types
import unittest

pkg=types.ModuleType('work_tests')
pkg.__path__=[str(Path(__file__).resolve().parents[1]/'custom_components'/'haushalt_planer')]
sys.modules[pkg.__name__]=pkg
from work_tests import planner, work_planning as work, family_circles as circles, access_policy
from work_tests.availability import busy_intervals, find_slot
from work_tests.organization import change_timer, elapsed_timers


class Tasks(unittest.TestCase):
    def setUp(self):
        self.now=datetime(2026,12,14,8,tzinfo=timezone.utc)
        self.today=self.now.date()
        self.data=planner.initial()
        self.people=[dict(id=k,name=k,days=list(range(7)),budget=120) for k in ('a','b')]
        self.task=dict(id="school",name="Bag",planned=True,days=[0],minutes=20,fixed="a",reviewer="b",window=["09:00","10:00"])
        planner.configure(self.data,self.people,[self.task],self.today)
        self.row=next(iter(work.occurrences(self.data).values()))
        self.profile={"role":"member","others":False}
    def apply(self,op,user='one',person='a',**p):
        work.apply(self.data,{'op':op,'revision':0,'ids':[self.row['id']],**p},self.now,user,person,self.profile,False)

    def test_submit_reject_resubmit_approval_no_self_award(self):
        self.apply("complete")
        self.assertTrue(self.row["review_pending"])
        self.assertFalse(self.row["done"])
        self.assertNotIn("completed_at",self.row)
        self.assertFalse(work.can_review(self.data,self.row,'one','b',True))
        self.assertFalse(work.can_review(self.data,self.row,'other','a',False))
        self.assertTrue(work.can_review(self.data,self.row,'other','b',False))
        with self.assertRaises(PermissionError): self.apply("approve",person='b')
        with self.assertRaises(ValueError): planner.toggle_checklist(self.row,'foo',True)
        self.apply("return",'two','b')
        self.assertTrue(self.row['review_returned'])
        self.apply("complete")
        self.apply("approve",'two','b')
        self.assertTrue(self.row['done'])
        self.assertEqual(self.row['completion_source'],'review')
        self.assertNotIn(self.row["id"],self.data["review_requests"])

    def test_approval_survives_replanning_and_is_not_credited_early(self):
        self.apply('complete')
        planner.configure(self.data,self.people,[{**self.task,'days':[0,1]}],self.today,True)
        rows=work.occurrences(self.data)
        self.assertTrue(rows[self.row['id']]['review_pending'])
        self.assertFalse(rows[self.row['id']]['done'])
        self.assertNotIn('one',repr(work.overview(self.data,self.now,'two','b',False)['rows'][0].get('submitter','')))
        with self.assertRaises(ValueError): planner.complete_checked(self.data,self.row,False,self.now)

    def test_windows_avoid_private_calendar_and_other_tasks(self):
        slot=busy_intervals([{'start':'2026-12-14T09:00:00+00:00','end':'2026-12-14T09:10:00+00:00','summary':'secret'},
                             {'start':'2026-12-14T09:08:00+00:00','end':'2026-12-14T09:20:00+00:00'}],
                             self.today,self.today+timedelta(days=7),timezone.utc)
        self.assertEqual(slot,{'2026-12-14':[[540,560]]})
        cfg={'entity':'calendar.private','limit':360}
        self.people[0]['calendar']=cfg
        self.data['calendar_cache']={'a':dict(config=cfg,busy=slot,start='2026-12-14',end='2026-12-21',days=[])}
        tasks=[{**self.task,'id':str(i)} for i in range(3)]
        planner.configure(self.data,self.people,tasks,self.today,True)
        rows=list(work.occurrences(self.data).values())
        self.assertEqual(sorted(r['slot'] for r in rows if r.get('slot')),[['09:20','09:40'],['09:40','10:00']])
        self.assertEqual(sum(r.get('slot_unavailable',False) for r in rows),1)
        self.assertIsNone(find_slot({},self.task,self.people[0],'2026-12-14',[]))
        with self.assertRaises(ValueError):planner.clean(self.people,[{**self.task,'window':['10:00','10:01']}])

    def test_inbox_and_reusable_bundle_claim(self):
        self.apply("bundle",name="School")
        bundle=self.data['work_bundles'][0]
        self.apply("use_bundle",bundle=bundle['id'],date=self.today.isoformat())
        new=next(r for r in work.occurrences(self.data).values() if not r['person'])
        self.apply("claim",ids=[new["id"]])
        self.assertEqual(new['person'],'a')
        self.assertEqual(new['slot'],['09:20','09:40'])
        self.assertEqual(len(bundle["items"]),1)
        with self.assertRaises(ValueError):self.apply('complete',revision=-1)
        with self.assertRaises(ValueError):self.apply('complete',ids=['x','x'])

    def test_files_are_only_read_by_explicit_request(self):
        encoded=base64.b64encode(b'%PDF-1.6 content').decode()
        self.apply('attach',mime='application/pdf',name='doc',data=encoded)
        self.assertNotIn(encoded,str(work.overview(self.data,self.now,'one','a',False)))
        with self.assertRaises(ValueError):self.apply('attach',mime='image/jpeg',name='doc',data=encoded)
        with self.assertRaises(PermissionError):self.apply('attach','two','b',mime='application/pdf',name='doc',data=encoded)

    def test_bundle_and_attachment_backup_and_manual_move(self):
        from work_tests.backup import validated,export_data
        planner.configure(self.data,self.people,[{**self.task,'days':[0,1]}],self.today,True)
        self.row=next(iter(work.occurrences(self.data).values()))
        self.apply("bundle",name="Pack")
        self.apply('attach',mime='application/pdf',name='doc',data=base64.b64encode(b'%PDF-1.6').decode())
        old=self.row['id']
        self.data['work_links']=[dict(id=old,user='one',uid='foo',entity='todo.external')]
        planner.edit_occurrence(self.data,self.today,self.today,dict(action='move',id=old,date='2026-12-15'))
        after=self.row['id']
        self.assertNotEqual(after,old)
        self.assertIn(after,self.data['work_files'])
        self.assertEqual(self.data['work_links'][0]['id'],after)
        out=validated(export_data(self.data,'all'),'all',self.data,self.today)
        self.assertEqual(out['work_files'],self.data['work_files'])
        self.assertEqual(out['work_bundles'],self.data['work_bundles'])
        self.assertNotIn('work_links',out)

    def test_pending_frozen_for_move_delete_and_checklist(self):
        self.row['checklist']=['Pack']
        self.apply('complete')
        with self.assertRaises(ValueError):planner.toggle_checklist(self.row,'Pack',True)
        with self.assertRaises(ValueError):planner.edit_occurrence(self.data,self.today,self.today,dict(action='skip',id=self.row['id'],skipped=True))
        with self.assertRaises(ValueError):planner.configure(self.data,self.people,[],self.today)
        with self.assertRaises(ValueError):planner.complete_checked(self.data,self.row,True,self.now)
        with self.assertRaises(ValueError):self.apply('use_bundle',bundle='removed',date=self.today.isoformat())

    def test_remote_id_pairing_and_both_directions(self):
        self.data["tasks"][0].pop("reviewer")
        key='todo.test'
        remote=work.remote_rows({key:{'items':[{'summary':'Bag','uid':'1','status':'needs_action'}]}},key)['1']
        def sync(op,seen):
            return work.reconcile(self.data,dict(revision=0,op=op,id=self.row['id'],summary='Bag',seen=seen,entity=key),
                remote,self.now,'one','a',self.profile)
        self.assertIsNone(sync('pull',False))
        remote["done"]=True
        with self.assertRaises(ValueError): sync("sync",False)
        self.assertIsNone(sync('sync',True))
        self.assertTrue(self.row['done'])
        self.apply('reopen')
        self.assertEqual(sync('sync',True),{'entity_id':key,'item':'1','status':'needs_action'})
        self.assertEqual(len(self.data['work_links']),1)
        sync('unlink',True)
        self.assertFalse(self.data['work_links'])

    def test_external_import_to_inbox(self):
        work.reconcile(self.data,dict(revision=0,op='import',summary='Feed cat',seen=False,entity='todo.example'),
            {'name':'Feed cat','done':False,'uid':'uniq'},self.now,'one','a',self.profile)
        row=work.occurrences(self.data)[self.data['work_links'][0]['id']]
        self.assertEqual(row['name'],'Feed cat')
        self.assertEqual(row['person'],'')

    def test_previous_current_and_next_week_dependency_dates(self):
        planner.configure(self.data,self.people,[self.task,{**self.task,'id':'later','days':[2],'depends_on':['school']}],self.today)
        edges=work.overview(self.data,self.now,'one','a',False)['edges']
        self.assertEqual([x['due'] for x in edges],['2026-12-14','2026-12-21'])
        self.assertTrue(edges[-1]['preview'])


class Family(unittest.TestCase):
    def setUp(self):
        self.now=datetime(2026,12,14,8,tzinfo=timezone.utc)
        self.data={}
        self.accounts={k:dict(name=k,role=v) for k,v in [('parent','admin'),('child','child'),('guest','guest'),('adult','member')]}
        self.group=circles.perform(self.data,{'op':'create','name':'School'},'parent','Parent','admin',self.now,self.accounts)
    def call(self,op,actor='parent',**details):
        rid=self.group['id']
        p={'circle':rid,'op':op,'revision':self.data['circles'][rid]['revision'],**details}
        return circles.perform(self.data,p,actor,actor,self.accounts[actor]['role'],self.now,self.accounts)

    def test_visitors_expire_and_cannot_access_documents_or_other_profiles(self):
        self.call('grant',kind='visitor',user='guest',until=(self.now+timedelta(hours=1)).isoformat())
        self.call('contact',name='School',phone='123')
        view=self.call('open','guest')
        self.assertEqual(view['contacts'][0]['name'],'School')
        self.assertNotIn('files',view)
        for op in ('download','grant','post','wall','upload','accounts'):
            with self.assertRaises(PermissionError): self.call(op,'guest')
        self.now+=timedelta(hours=1)
        with self.assertRaises(PermissionError):self.call('open','guest')
        self.assertFalse(self.call('list','guest')['circles'])
        self.assertFalse(access_policy.can_endpoint({'role':'guest'},'private',{'module':'family','action':'detail'}))
        self.assertTrue(access_policy.can_endpoint({'role':'guest'},'private',{'module':'family','action':'circle','op':'ack'}))

    def test_read_receipts_are_explicit_and_scoped(self):
        self.call('grant',kind='member',user='adult')
        msg=self.call('post',body='Hi')['messages'][0]
        self.assertFalse(self.call('open','adult')['messages'][0]['read'])
        self.call('ack','adult',item=msg['id'])
        self.assertEqual(self.call('open')['messages'][0]['receipts'][0]['name'],'adult')
        self.call('revoke',user='adult')
        with self.assertRaises(PermissionError):self.call('open','adult')

    def test_child_gets_only_own_routine_and_resets_each_day(self):
        self.call('grant',kind='child',user='child')
        self.call('wall',user='child',wake='07:10',morning=['Bag'],evening=['Teeth'])
        self.call('post',body='Secret')
        v=self.call('check','child',part='morning',index=0)
        self.assertNotIn('Secret',str(v));self.assertEqual(v['checked']['morning'],[0])
        self.now+=timedelta(days=1)
        v=self.call('check','child',part='evening',index=0)
        self.assertEqual(v['checked']['morning'],[])
        self.assertEqual(v['checked']['evening'],[0])
        self.assertNotIn('files',v)

    def test_document_envelope_and_cross_circle_denial(self):
        self.call('grant',user='adult',kind='member')
        with self.assertRaises(ValueError):self.call('upload',document={'plaintext':'X'},name='Plan')
        enc=lambda n:base64.b64encode(b'x'*n).decode()
        doc=dict(format='alltagshub-private-encrypted-v1',iterations=600000,kdf='PBKDF2-SHA256',cipher='AES-256-GCM',iv=enc(12),salt=enc(16),data=enc(30))
        f=self.call('upload',document=doc,name='Plan')['files'][0]
        self.assertNotIn("document",f)
        self.assertEqual(self.call('download','adult',item=f['id'])['document'],doc)
        other=self.call('create',name='Second')
        with self.assertRaises(PermissionError):self.call('open','adult',circle=other['id'])

    def test_birthday_and_shared_timer(self):
        self.assertEqual(self.call('date',name='Sam',date='2010-12-15',birthday=True)['dates'][0]['days'],1)
        change_timer(self.data,{'action':'timer_start','title':'Pizza','seconds':30},self.now)
        self.assertFalse(elapsed_timers(self.data,self.now))
        self.assertTrue(elapsed_timers(self.data,self.now+timedelta(seconds=30)))
        self.assertFalse(elapsed_timers(self.data,self.now+timedelta(seconds=31)))


class PlanningEndpoint(unittest.IsolatedAsyncioTestCase):
    """Call the production dispatcher with only HA I/O replaced by a synthetic provider."""
    def setUp(self):
        import ast
        import asyncio
        from copy import deepcopy
        from unittest.mock import AsyncMock, Mock
        from types import SimpleNamespace as NS
        self.ns=NS
        fixture=Tasks()
        fixture.setUp()
        self.data=fixture.data
        self.data['tasks'][0].pop('reviewer')
        self.key=fixture.row['id']
        self.entity='todo.shared'
        self.permissions={'read','control'}
        self.allowed=True
        self.user=NS(id='one',is_admin=False,permissions=NS(check_entity=lambda entity,right:right in self.permissions))
        self.conn=NS(user=self.user,send_error=Mock(),send_result=Mock())
        async def auth(*args):
            if self.allowed: return {'role':'member','others':False}
            self.conn.send_error(1,'unauthorized','Not allowed')
        async def executor(fn,*args):
            return fn(*args)
        self.rt={'lock':asyncio.Lock(),'data':self.data,'access':NS(allowed=lambda *args:False),
                 'store':NS(async_save=AsyncMock())}
        self.hass=NS(data={'domain':self.rt},async_add_executor_job=executor,
                     states=NS(get=lambda entity:NS(attributes={'supported_features':4})),
                     auth=NS(async_get_user=AsyncMock(return_value=self.user)),
                     services=NS(async_call=AsyncMock(side_effect=self.provider)))
        self.sent=[]
        self.remote={"summary":"Bag","uid":"source-id","status":"needs_action"}
        self.on_read=lambda:None
        src=Path(pkg.__path__[0])/'__init__.py'
        fn=next(x for x in ast.parse(src.read_text()).body if isinstance(x,ast.AsyncFunctionDef) and x.name=='async_work')
        ns=dict(DOMAIN='domain',authorize=auth,linked_person=lambda *args:'a',POLICY_READ='read',POLICY_CONTROL='control',
                dt_util=NS(now=lambda:fixture.now),asyncio=asyncio,deepcopy=deepcopy,Context=NS,work_planning=work,
                HomeAssistantError=RuntimeError,publish_metrics=Mock(),fire_changes=Mock())
        exec(compile(ast.Module(body=[fn],type_ignores=[]),str(src),'exec'),ns)
        self.handler=ns['async_work']
    async def provider(self,domain,service,data,**kwargs):
        self.assertFalse(self.rt['lock'].locked())
        self.assertEqual(kwargs["context"].user_id,self.user.id)
        if service=='get_items':
            self.on_read()
            return {self.entity:{"items":[dict(self.remote)]}}
        self.assertEqual(service,'update_item')
        self.sent.append(data)
    async def invoke(self,op,**kwargs):
        from unittest.mock import patch
        self.conn.send_error.reset_mock()
        self.conn.send_result.reset_mock()
        msg={'id':1,'payload':{'action':'work','op':op,'id':self.key,'entity':self.entity,'uid':'source-id',
                             'summary':'Bag','seen':False,'revision':self.rt['data']['revision'],**kwargs}}
        module=self.ns(TodoListEntityFeature=self.ns(UPDATE_TODO_ITEM=4))
        with patch.dict(sys.modules,{'homeassistant.components.todo':module}):
            await self.handler(self.hass,self.conn,msg,self.rt)

    async def test_updates_require_control_and_do_not_hold_household_lock(self):
        work.occurrences(self.data)[self.key]['done']=True
        self.permissions.remove('control')
        await self.invoke('push')
        self.assertEqual(self.conn.send_error.call_args.args[1],'unauthorized')
        self.assertEqual(self.sent,[])
        self.assertNotIn('work_links',self.data)
        self.permissions.add('control')
        await self.invoke('push')
        self.conn.send_error.assert_not_called()
        self.assertEqual(self.sent,[{'entity_id':self.entity,'item':'source-id','status':'completed'}])
        self.assertEqual(self.rt['data']['revision'],1)

    async def test_revoke_after_read_discards_result(self):
        self.on_read=lambda:setattr(self,'allowed',False)
        await self.invoke('remote')
        self.conn.send_result.assert_not_called()
        self.conn.send_error.assert_called_once()
        self.assertFalse(self.sent)

    async def test_changed_remote_record_and_local_batch_rollback(self):
        self.remote['summary']='Changed'
        await self.invoke('push')
        self.assertEqual(self.conn.send_error.call_args.args[1],'invalid_input')
        self.assertFalse(self.sent)
        row=work.occurrences(self.data)[self.key]
        self.data['weeks']['2026-12-14'].append({**row,'id':'other','person':'b'})
        await self.invoke('complete',ids=[self.key,'other'])
        self.assertEqual(self.conn.send_error.call_args.args[1],'unauthorized')
        self.assertFalse(row['done'])
        self.rt['store'].async_save.assert_not_awaited()
