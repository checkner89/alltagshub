"""0.89: devices create tasks for whoever is home, rewards switch devices, tomorrow at a glance, celebrations, actions."""
import ast
import asyncio
import unittest
from copy import deepcopy
from datetime import date,datetime,timedelta,timezone
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import AsyncMock
from test_intelligent_household import START,person,planner
from household_test import reward_devices as rd,celebrations as c,tomorrow as t,household_actions as ha,recipe_source,backup
from household_test.rewards import change_reward,change_child_reward,child_reward_summary,adult_reward_summary,reward_summary

ROOT=Path(__file__).parents[1]/'custom_components/haushalt_planer'
WASH={'entity':'sensor.washer','from':'','to':'done'}
DAILY={'minutes':10,'count':1,'days':list(range(7)),'fixed':''}

def household(tasks,people=None):
    data=planner.initial()
    data['people'],data['tasks']=planner.clean(people or [person('A',entity='person.a'),person('B',entity='person.b')],tasks,START)
    planner.ensure(data,START)
    return data
def rows(data): return [r for items in data['weeks'].values() for r in items]

class DeviceTasks(unittest.TestCase):
    def laundry(self,**extra): return {'id':'w','name':'Hang laundry',**DAILY,'event_only':True,'allocation':'home','create_trigger':WASH,**extra}
    def test_any_previous_state_and_person_at_home(self):
        data=household([self.laundry()])
        self.assertEqual(planner.device_create(data,'sensor.washer','rinsing','done',START,presence={'person.a':'work','person.b':'home'}),1)
        self.assertEqual(rows(data)[0]['person'],'B')
        self.assertNotIn('wait_home',rows(data)[0])
    def test_waits_for_the_first_arrival(self):
        data=household([self.laundry()])
        away={'person.a':'work','person.b':'not_home'}
        planner.device_create(data,'sensor.washer','x','done',START,presence=away)
        row=rows(data)[0]
        self.assertEqual((row['person'],row['wait_home']),('',True))
        self.assertEqual(planner.assign_arrival(data,'person.a',START,away),0)
        self.assertEqual(planner.assign_arrival(data,'person.a',START,{**away,'person.a':'home'}),1)
        self.assertEqual((row['person'],row['person_name']),('A','A')); self.assertNotIn('wait_home',row)
        self.assertEqual(planner.assign_arrival(data,'person.b',START,{**away,'person.b':'home'}),0)
    def test_without_linked_people_the_task_is_shared_fairly(self):
        data=household([self.laundry()],[person('A'),person('B')])
        planner.device_create(data,'sensor.washer','x','done',START,presence={})
        self.assertTrue(rows(data)[0]['person'])
    def test_repeats_only_when_allowed_and_never_twice_open(self):
        for repeat in (False,True):
            data=household([self.laundry(**({'event_repeat':True} if repeat else {}))]); home={'person.a':'home'}
            self.assertEqual(planner.device_create(data,'sensor.washer','x','done',START,presence=home),1)
            self.assertEqual(planner.device_create(data,'sensor.washer','x','done',START,presence=home),0)
            planner.complete_checked(data,rows(data)[0],True,datetime(2026,12,7,12))
            self.assertEqual(planner.device_create(data,'sensor.washer','x','done',START,presence=home),int(repeat))
            self.assertEqual(len({r['id'] for r in rows(data)}),1+repeat)
    def test_two_tasks_can_share_one_device(self):
        data=household([self.laundry(),self.laundry(id='s',name='Clean the seal')])
        self.assertEqual(planner.device_create(data,'sensor.washer','x','done',START,presence={'person.a':'home'}),2)
    def test_power_trigger_is_validated_and_ignores_state_changes(self):
        rule={'kind':'below','entity':'sensor.power','below':5,'hold':3}
        self.assertEqual(planner.clean_trigger(rule),rule)
        for bad in ({**rule,'below':0},{**rule,'hold':0},{**rule,'hold':True},{**rule,'entity':'switch.x'},{**rule,'below':'5'}):
            with self.assertRaises(ValueError): planner.clean_trigger(bad)
        data=household([self.laundry(create_trigger=rule)])
        self.assertEqual(planner.device_create(data,'sensor.power','9','1',START),0)
        self.assertEqual(planner.create_occurrence(data,data['tasks'][0],START,{'person.a':'home'}),1)
    def test_home_assignment_needs_open_responsibility(self):
        with self.assertRaises(ValueError): household([self.laundry(fixed='A')])

class MinimumGap(unittest.TestCase):
    def test_too_early_repetition_is_skipped_and_undo_restores_it(self):
        data=household([{'id':'g','name':'Water plants',**DAILY,'mode':'daily','count':7,'min_gap_days':3}])
        first=rows(data)[0]; self.assertEqual(len(rows(data)),7)
        planner.complete_checked(data,first,True,datetime(2026,12,7,9))
        self.assertEqual([r['date'][-2:] for r in rows(data) if r.get('skipped')],['08','09'])
        planner.complete_checked(data,first,False,datetime(2026,12,7,10))
        self.assertFalse(any(r.get('skipped') or r.get('gap_skip') for r in rows(data)))
    def test_next_week_respects_the_last_completion(self):
        data=household([{'id':'g','name':'Water plants',**DAILY,'mode':'daily','count':7,'min_gap_days':5}])
        sunday=rows(data)[-1]; planner.complete_checked(data,sunday,True,datetime(2026,12,13,9))
        planned=planner.generate(data,START+timedelta(days=7))
        self.assertEqual(min(r['date'] for r in planned),'2026-12-18')
    def test_manual_occurrences_stay_and_tasks_without_gap_are_untouched(self):
        data=household([{'id':'g','name':'Water plants',**DAILY,'mode':'daily','count':7,'min_gap_days':3}])
        rows(data)[1]['manual']=True
        planner.complete_checked(data,rows(data)[0],True,datetime(2026,12,7,9))
        self.assertFalse(rows(data)[1].get('skipped'))
        with self.assertRaises(ValueError): household([{'id':'g','name':'x',**DAILY,'min_gap_days':-1}])

def shop():
    data={**planner.initial(),'revision':1,'people':[{'id':'a','name':'Kid','absences':[]}],'settings':{'challenges_enabled':True,'rewards_enabled':True},'xp_archive':{'2026-08-03':{'a':{'xp':200,'completed':4}}}}
    return data
TV={'entity':'switch.tv','minutes':30}
NOW=datetime(2026,12,7,16,tzinfo=timezone.utc)

class DeviceRewards(unittest.TestCase):
    def approved(self,data,title='TV',device=TV):
        change_child_reward(data,{'action':'child_admin_add','revision':1,'title':title,'cost':50,'device':device},START,'kid','a',True)
        rid=data['reward_shop']['a']['rewards'][-1]['id']
        change_child_reward(data,{'action':'child_request','revision':1,'id':rid},START,'kid','a')
        req=data['child_reward_requests']['kid'][-1]['id']
        change_child_reward(data,{'action':'child_admin_approve','revision':1,'id':req,'confirmation':'APPROVE_CHILD_REWARD'},START,'kid','a',True)
        return rd.waiting(data)[0]
    def test_approval_starts_a_session_and_a_second_one_extends_it(self):
        data=shop(); first=rd.begin(data,self.approved(data)['id'],NOW)
        self.assertEqual(datetime.fromisoformat(first['until']),NOW+timedelta(minutes=30))
        second=rd.begin(data,self.approved(data,'More TV')['id'],NOW+timedelta(minutes=10))
        self.assertEqual(datetime.fromisoformat(second['until']),NOW+timedelta(minutes=60))
        over,off=rd.due(data,NOW+timedelta(minutes=31)); self.assertEqual((len(over),off),(1,[]))
        over,off=rd.due(data,NOW+timedelta(minutes=61)); self.assertEqual((len(over),off),(2,['switch.tv']))
        rd.stop(data,first['id']); self.assertEqual(rd.open_sessions(data),[])
    def test_children_see_the_time_but_not_the_device(self):
        data=shop(); rd.begin(data,self.approved(data)['id'],NOW)
        child=child_reward_summary(data,START,'kid','a'); admin=child_reward_summary(data,START,'kid','a',True)
        self.assertNotIn('switch.tv',repr(child)); self.assertEqual(child['rewards'][0]['device_minutes'],30)
        self.assertEqual(admin['rewards'][0]['device'],TV); self.assertEqual(child['sessions'][0]['title'],'TV')
    def test_only_administrators_attach_devices(self):
        data=shop()
        with self.assertRaises(PermissionError): change_reward(data,{'action':'add','revision':1,'title':'x','cost':1,'device':TV},START,'a')
        # A shop that belonged to a child account keeps its approval even when the account becomes an adult one.
        change_child_reward(data,{'action':'child_admin_add','revision':1,'title':'TV','cost':5,'device':TV},START,'kid','a',True)
        rid=data['reward_shop']['a']['rewards'][0]['id']
        for action in ('redeem','edit','delete','archive'):
            with self.assertRaises(PermissionError): change_reward(data,{'action':action,'revision':1,'id':rid,'title':'x','cost':1,'confirmation':'REDEEM_REWARD'},START,'a')
        change_child_reward(data,{'action':'child_admin_edit','revision':1,'id':rid,'title':'TV','cost':5,'device':{}},START,'kid','a',True)
        self.assertNotIn('device',data['reward_shop']['a']['rewards'][0])
    def test_invalid_devices(self):
        for bad in ({'entity':'lock.door','minutes':5},{'entity':'switch.x','minutes':0},{'entity':'switch.x','minutes':721},{'entity':'switch.x','minutes':5,'more':1},'switch.x'):
            with self.assertRaises(ValueError): rd.clean_reward_device(bad)
    def test_guest_network_stays_out_of_exports_views_and_history(self):
        from household_test import settings_recovery
        data=household([]); data.update({k:v for k,v in shop().items() if k in ('settings','xp_archive')}); data['people'],_=planner.clean([person('a')],[],START); data['revision']=1
        wifi={'device':{'entity':'switch.guest','minutes':60},'network':{'ssid':'Guest','password':'fictional-pass'}}
        rd.set_network(data,wifi); rd.begin(data,self.approved(data,'Wi-Fi',wifi['device'])['id'],NOW); rd.prune_networks(data)
        self.assertEqual(rd.network_names(data),{'switch.guest':'Guest'})
        self.assertEqual(rd.session_network(data,'a',rd.open_sessions(data)[0]['id'],NOW)['password'],'fictional-pass')
        for who in ('b','',None): self.assertIsNone(rd.session_network(data,who,rd.open_sessions(data)[0]['id'],NOW))
        from household_test.snapshot import snapshot
        for out in (backup.export_data(data,'all'),backup.validated(backup.export_data(data,'all'),'all',data,START),snapshot(data,START,None,True,'a'),
                    child_reward_summary(data,START,'kid','a'),child_reward_summary(data,START,'kid','a',True),settings_recovery.select_settings(data['settings']),planner.reset_household(data,'RESET')):
            self.assertNotIn('fictional-pass',repr(out))
        for bad in ({'network':{'ssid':'x','password':'longenough'}},{**wifi,'network':{'ssid':'','password':'longenough'}},{**wifi,'network':{'ssid':'x','password':''}},{**wifi,'network':'x'}):
            with self.assertRaises(ValueError): rd.set_network(data,bad)
        rd.set_network(data,{**wifi,'network':{}}); self.assertEqual(rd.networks(data),{})
    def test_backup_never_restores_a_device_link_but_keeps_running_sessions(self):
        data=household([]); data.update({k:v for k,v in shop().items() if k in ('settings','xp_archive')}); data['people'],_=planner.clean([person('a')],[],START); data['revision']=1
        rd.begin(data,self.approved(data)['id'],NOW)
        out=backup.validated(backup.export_data(data,'all'),'all',data,START)
        self.assertNotIn('device',out['reward_shop']['a']['rewards'][0]); self.assertEqual(len(out['reward_sessions']),1)
        self.assertEqual(len(planner.reset_household(data,'RESET')['reward_sessions']),1)

class Module(unittest.IsolatedAsyncioTestCase):
    """The real functions from __init__ against a small stand-in for Home Assistant."""
    def setUp(self):
        tree=ast.parse((ROOT/'__init__.py').read_text()); names=('light_state','flash_lights','celebrate','switch_reward','start_rewards','announce_rewards','presence_now','notify_assigned')
        from household_test.push_texts import push_language,tx
        import logging
        self.clock=datetime(2026,12,7,15)
        self.ns={'asyncio':asyncio,'reward_devices':rd,'celebrations':c,'preferences':planner.preferences,'dt_util':SimpleNamespace(now=lambda:self.clock),'DOMAIN':'haushalt_planer','push_language':push_language,'tx':tx,'closed':planner.closed,'quiet_at':planner.quiet_at,'clean_reminder':planner.clean_reminder,'_LOGGER':logging.getLogger('test')}
        exec(compile(ast.Module(body=[n for n in tree.body if getattr(n,'name','') in names],type_ignores=[]),'<init>','exec'),self.ns)
        self.states={}; self.calls=[]; self.events=[]; self.tasks=[]
        async def call(domain,service,data,**_): self.calls.append((domain,service,data))
        self.hass=SimpleNamespace(states=SimpleNamespace(get=self.states.get),services=SimpleNamespace(async_call=AsyncMock(side_effect=call),has_service=lambda *a:True),
            bus=SimpleNamespace(async_fire=lambda *a:self.events.append(a)),config=SimpleNamespace(language='de'),data={},async_create_background_task=lambda coro,name:self.tasks.append(asyncio.ensure_future(coro)))
    async def test_lights_return_to_their_exact_state(self):
        on=SimpleNamespace(state='on',attributes={'brightness':90,'color_mode':'color_temp','color_temp_kelvin':2700,'supported_color_modes':['color_temp','xy']})
        self.states.update({'light.a':on,'light.b':SimpleNamespace(state='off',attributes={'supported_color_modes':['onoff']}),'light.gone':SimpleNamespace(state='unavailable',attributes={})})
        await self.ns['flash_lights'](self.hass,['light.a','light.b','light.gone','light.none'],[1,2,3],0)
        self.assertEqual([x for x in self.calls if x[2]['entity_id']=='light.a'][-1],('light','turn_on',{'entity_id':'light.a','brightness':90,'color_temp_kelvin':2700}))
        self.assertEqual([x for x in self.calls if x[2]['entity_id']=='light.b'][-1],('light','turn_off',{'entity_id':'light.b'}))
        self.assertFalse(any('rgb_color' in x[2] for x in self.calls if x[2]['entity_id']=='light.b'))
        self.assertEqual({x[2]['entity_id'] for x in self.calls},{'light.a','light.b'})
    async def test_lights_are_restored_when_the_flash_is_cancelled(self):
        self.states['light.a']=SimpleNamespace(state='off',attributes={'supported_color_modes':['rgb']})
        job=asyncio.ensure_future(self.ns['flash_lights'](self.hass,['light.a'],[1,2,3],5)); await asyncio.sleep(0.01); job.cancel()
        with self.assertRaises(asyncio.CancelledError): await job
        self.assertEqual(self.calls[-1][1],'turn_off')
    def runtime(self,**cfg):
        return {'data':{'people':[{'id':'a','name':'Mia'}],'settings':{'celebrations':{**c.DEFAULTS,'enabled':True,'tts':'tts.home','speakers':['media_player.kitchen'],'occasions':['day','person'],**cfg}}}}
    async def test_announcement_names_only_with_permission_and_only_once_a_day(self):
        for names,text in ((False,'Super, wieder jemand mit allem fertig!'),(True,'Mia hat für heute alles geschafft!')):
            rt=self.runtime(names=names); self.calls.clear()
            self.assertTrue(self.ns['celebrate'](self.hass,rt,'person','a')); await asyncio.gather(*self.tasks)
            self.assertEqual(self.calls,[('tts','speak',{'entity_id':'tts.home','media_player_entity_id':['media_player.kitchen'],'message':text})])
            self.assertFalse(self.ns['celebrate'](self.hass,rt,'person','a'))
    async def test_quiet_time_vacation_and_unselected_occasions(self):
        self.assertFalse(self.ns['celebrate'](self.hass,self.runtime(),'reward','a'))
        rt=self.runtime(); rt['data']['settings']['vacation_mode']=True; self.assertFalse(self.ns['celebrate'](self.hass,rt,'day'))
        self.clock=datetime(2026,12,7,21); self.assertFalse(self.ns['celebrate'](self.hass,self.runtime(),'day'))
    async def test_unreachable_device_refuses_the_reward(self):
        data=shop(); DeviceRewards().approved(data); self.states['switch.tv']=SimpleNamespace(state='unavailable')
        with self.assertRaises(ValueError): await self.ns['start_rewards'](self.hass,data)
        self.assertEqual(self.calls,[])
        self.states['switch.tv']=SimpleNamespace(state='off')
        self.assertEqual(len(await self.ns['start_rewards'](self.hass,data)),1)
        self.assertEqual(self.calls,[('switch','turn_on',{'entity_id':'switch.tv'})]); self.assertEqual(rd.waiting(data),[])
    async def test_named_event_is_opt_in(self):
        for allowed in (False,True):
            before=shop(); data=deepcopy(before); data['settings']['reward_events']=allowed; DeviceRewards().approved(data); self.states['switch.tv']=SimpleNamespace(state='off'); await self.ns['start_rewards'](self.hass,data)
            self.events.clear(); self.ns['announce_rewards'](self.hass,{'data':data},before,data)
            self.assertEqual(len(self.events),int(allowed))
        self.assertEqual({k:self.events[0][1][k] for k in ('person','reward','points','entity_id','minutes')},{'person':'Kid','reward':'TV','points':50,'entity_id':'switch.tv','minutes':30})
    async def test_new_task_push_respects_quiet_hours(self):
        cfg={'enabled':True,'service':'mobile_app_fixture','quiet':True,'quiet_start':'14:00','quiet_end':'16:00','language':'en'}
        data=household([{'id':'w','name':'Hang laundry',**DAILY,'event_only':True,'event_notify':True,'create_trigger':WASH}],[person('A',reminder=cfg)]); before=deepcopy(data)
        planner.device_create(data,'sensor.washer','x','done',START)
        await self.ns['notify_assigned'](self.hass,{},before,data); self.assertEqual(self.calls,[])
        self.clock=datetime(2026,12,7,17); await self.ns['notify_assigned'](self.hass,{},before,data)
        self.assertEqual(self.calls,[('notify','mobile_app_fixture',{'title':'New task for you','message':'Hang laundry'})])
        self.calls.clear(); await self.ns['notify_assigned'](self.hass,{},data,data); self.assertEqual(self.calls,[])

class Celebrations(unittest.TestCase):
    def day(self,*done): return {'weeks':{'2026-12-07':[{'date':'2026-12-07','person':p,'done':d} for p,d in done]}}
    def test_only_the_last_task_is_an_occasion(self):
        a=self.day(('a',False),('a',False),('b',False))
        b=self.day(('a',True),('a',False),('b',False)); d=self.day(('a',True),('a',True),('b',False)); e=self.day(('a',True),('a',True),('b',True))
        self.assertIsNone(c.finished(a,b,'2026-12-07')); self.assertEqual(c.finished(b,d,'2026-12-07'),('person','a')); self.assertEqual(c.finished(d,e,'2026-12-07'),('day',''))
        self.assertIsNone(c.finished(e,d,'2026-12-07')); self.assertIsNone(c.finished(e,e,'2026-12-07')); self.assertIsNone(c.finished(a,{'weeks':{}},'2026-12-07'))
    def test_every_language_has_every_line(self):
        self.assertEqual({frozenset(v) for v in c.TEXTS.values()},{frozenset(c.TEXTS['en'])}); self.assertEqual(len(c.TEXTS),9)
        for lang in c.TEXTS:
            for occasion in c.OCCASIONS:
                self.assertNotIn('{',c.line(lang,occasion)+c.line(lang,occasion,'Mia'))
    def test_settings(self):
        self.assertEqual(c.clean_celebrations({}),c.DEFAULTS)
        for bad in ({'lights':['switch.x']},{'tts':'light.x'},{'occasions':['x']},{'start':'20:00','end':'08:00'},{'color':'black'},{'x':1}):
            with self.assertRaises(ValueError): c.clean_celebrations({**c.DEFAULTS,**bad})
        self.assertFalse(planner.preferences({})['celebrations']['enabled']); self.assertFalse(planner.preferences({})['reward_events'])

def kitchen():
    data=household([{'id':'x','name':'Sweep',**DAILY,'mode':'daily','count':7}])
    def recipe(rid,title,time,ingredients): return {'id':rid,'mela_id':rid,'title':title,'yield':'2','totalTime':time,'ingredients':ingredients}
    data['recipes']=[recipe('slow','Roast','PT2H','500 g Beef'),recipe('fast','Spinach pasta','20 min','200 g Spinach\n100 ml Cream'),recipe('other','Omelette','10 min','4 pieces Egg')]
    data['pantry']=[{'id':'s','name':'Spinach','quantity':300,'unit':'g','minimum':0,'expiry':'2026-12-08','category':'produce'}]
    data['shopping']=[]; data['meals']=[]
    return data

class Tomorrow(unittest.TestCase):
    def test_busy_evening_gets_a_quick_recipe_that_uses_expiring_stock(self):
        v=t.tomorrow_view(kitchen(),START,quick=True)
        self.assertEqual((v['date'],v['suggestion']['title'],v['suggestion']['minutes'],v['suggestion']['quick']),('2026-12-08','Spinach pasta',20,True))
        self.assertEqual([(x['name'],x['quantity'],x['unit']) for x in v['missing']],[('Cream','100','ml')])
        self.assertEqual(v['expiring'],[{'name':'Spinach','expiry':'2026-12-08','used':True}]); self.assertEqual(len(v['tasks']),1)
    def test_other_suggestions_never_repeat_and_run_out_quietly(self):
        data=kitchen(); seen=[]
        while (v:=t.tomorrow_view(data,START,skip=seen))['suggestion']: seen.append(v['suggestion']['recipe_id'])
        self.assertEqual(sorted(seen),['fast','other','slow'])
        self.assertTrue(t.tomorrow_view(data,START)['more']); self.assertFalse(t.tomorrow_view(data,START,skip=seen[:2])['more'])
        for bad in ('x',[1],['']*2,['a']*51):
            with self.assertRaises(ValueError): t.tomorrow_view(data,START,skip=bad)
    def test_one_tap_plans_everything_once(self):
        data=kitchen(); v=t.tomorrow_view(data,START,quick=True)
        call={'date':v['date'],'recipe_id':'fast','servings':v['suggestion']['servings'],'shop':True}
        self.assertEqual(t.apply_tomorrow(data,call,START),{'planned':True,'added':1})
        self.assertEqual(data['meals'][0]['title'],'Spinach pasta'); self.assertEqual(data['shopping'][0]['quantity'],'100 ml')
        with self.assertRaises(ValueError): t.apply_tomorrow(data,call,START)
        after=t.tomorrow_view(data,START); self.assertIsNone(after['suggestion']); self.assertTrue(after['missing'][0]['on_list'])
        self.assertEqual(len(data['shopping']),1)
        with self.assertRaises(ValueError): t.apply_tomorrow(data,{**call,'date':'2026-12-07'},START)
    def test_failure_leaves_the_plan_untouched_for_the_caller(self):
        data=kitchen(); before=deepcopy(data)
        with self.assertRaises(ValueError): t.apply_tomorrow(data,{'date':'2026-12-08','recipe_id':'missing','servings':2},START)
        self.assertEqual(data,before)
    def test_sunday_looks_into_the_coming_week(self):
        v=t.tomorrow_view(kitchen(),START+timedelta(days=6)); self.assertEqual(v['date'],'2026-12-14'); self.assertEqual(len(v['tasks']),1)
    def test_disabled_modules_and_vacation(self):
        data=kitchen(); data['settings']={'meals_enabled':False,'pantry_enabled':False}
        v=t.tomorrow_view(data,START); self.assertEqual((v['meals'],v['suggestion'],v['expiring']),([],None,[]))
        data['settings']={'vacations':[{'start':'2026-12-08','end':'2026-12-09'}]}
        self.assertTrue(t.tomorrow_view(data,START)['vacation'])
    def test_evening_push_has_no_appointments_and_is_opt_in(self):
        data=kitchen(); data['people'][0]['reminder']={'enabled':True,'service':'mobile_app_fixture','language':'en','daily_tasks':False}
        self.assertEqual(planner.reminder_jobs(data,START,'19:00'),[])
        data['people'][0]['reminder']['tomorrow']=True
        job=planner.reminder_jobs(data,START,'19:00')[0]
        self.assertEqual(job['title'],'Tomorrow at a glance'); self.assertIn('Dinner idea',job['message']); self.assertIn('Use soon: Spinach',job['message'])

class Actions(unittest.TestCase):
    def test_task(self):
        data=household([]); out=ha.create_task(data,{'name':'Empty tank','person':'person.b','minutes':5,'date':START},START)
        self.assertTrue(out['created']); self.assertEqual(rows(data)[0]['person'],'B')
        self.assertFalse(ha.create_task(data,{'name':'empty TANK','date':START},START)['created'])
        self.assertTrue(ha.create_task(data,{'name':'Empty tank','date':START,'skip_if_open':False},START)['created'])
        later=START+timedelta(days=30); self.assertTrue(ha.create_task(data,{'name':'Descale','date':later},START)['created'])
        self.assertFalse(ha.create_task(data,{'name':'Descale','date':later},START)['created'])
        for bad in ({'name':'x','person':'Nobody'},{'name':'x','date':START-timedelta(days=1)}):
            with self.assertRaises(ValueError): ha.create_task(data,bad,START)
    def test_repeating_task(self):
        data=household([]); call={'name':'Filter','repeat_days':30}
        self.assertTrue(ha.create_task(data,call,START)['created']); self.assertEqual(data['tasks'][0]['after_every'],30); self.assertFalse(ha.create_task(data,call,START)['created'])
    def test_recipe_and_meal(self):
        data=household([]); data.update(recipes=[],meals=[])
        first=ha.create_recipe(data,{'title':'Soup'},'https://example.org/soup'); self.assertTrue(first['created'])
        self.assertEqual(ha.create_recipe(data,{'title':'Soup'},'https://example.org/soup'),{**first,'created':False})
        self.assertTrue(ha.create_meal(data,{'title':'soup'},START)['recipe']); self.assertFalse(ha.create_meal(data,{'title':'Soup'},START)['created'])
        self.assertFalse(ha.create_meal(data,{'title':'Pizza','slot':'lunch'},START)['recipe'])
    def test_recipe_page(self):
        html='<script type="application/ld+json">{"@graph":[{"@type":"Recipe","name":"Pan&amp;cakes","recipeYield":["4","4 servings"],"totalTime":"PT20M","recipeIngredient":["200 g <b>Flour</b>","2 Eggs"],"recipeInstructions":[{"@type":"HowToSection","itemListElement":[{"@type":"HowToStep","text":"Mix"},{"@type":"HowToStep","text":"Fry"}]}]}]}</script>'
        r=recipe_source.page_recipe(html)
        self.assertEqual((r['title'],r['yield'],r['totalTime'],r['ingredients'],r['instructions']),('Pan&cakes','4','PT20M','200 g Flour\n2 Eggs','Mix\n\nFry'))
        with self.assertRaises(ValueError): recipe_source.page_recipe('<p>No recipe</p>')

if __name__=='__main__': unittest.main()
