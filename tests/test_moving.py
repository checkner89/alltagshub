"""Bringing data over from another household app. All people and entries are fictional."""
import importlib.util
import json
import sys
import tempfile
import types
import unittest
from datetime import date
from pathlib import Path
from zoneinfo import ZoneInfo

root=Path(__file__).parents[1]/'custom_components'/'haushalt_planer'
name='moving_test_package'
package=types.ModuleType(name); package.__path__=[str(root)]; sys.modules[name]=package
def load(module):
    spec=importlib.util.spec_from_file_location(name+'.'+module,root/(module+'.py')); mod=importlib.util.module_from_spec(spec); sys.modules[name+'.'+module]=mod; spec.loader.exec_module(mod); return mod
m=load('moving'); planner=sys.modules[name+'.planner']; rewards=sys.modules[name+'.rewards']

TODAY=date(2026,12,23)  # a Wednesday
TZ=ZoneInfo('Europe/Berlin')
def household(**settings):
    return {'revision':1,'people':[],'tasks':[],'weeks':{},'settings':settings,'recipes':[]}

KIDS={'kids':{'k1':{'name':'Mila','points':42.6,'ha_user_id':'u1'},'k2':{'name':'Ben','points':0}},'parents':{'p1':{'name':'Alex','ha_user_id':'u9'}},
 'chores':{
  'c1':{'name':'Tisch decken','description':'Für alle','default_points':5,'assigned_kids':['k1','k2'],'recurring_frequency':'daily','applicable_days':['mon','wed'],'due_date':'2026-12-23T22:59:00+00:00','state':'pending'},
  'c2':{'name':'Zimmer aufräumen','default_points':10,'assigned_kids':['k1'],'recurring_frequency':'weekly','due_date':'2026-12-26T09:00:00+01:00'},
  'c3':{'name':'Altglas','assigned_kids':['k2'],'recurring_frequency':'biweekly','due_date':'2026-12-28T09:00:00+01:00','default_points':3},
  'c4':{'name':'Aquarium','assigned_kids':['k2'],'recurring_frequency':'custom','custom_interval':10,'custom_interval_unit':'days','due_date':'2026-12-20T09:00:00+01:00'},
  'c5':{'name':'Schon fertig','assigned_kids':['k2'],'recurring_frequency':'none','state':'approved'},
  'c6':{'name':'Irgendwann basteln','assigned_kids':['k2'],'recurring_frequency':'none'},
  'c7':{'name':'Taschengeld zählen','assigned_kids':['Mila'],'recurring_frequency':'monthly','due_date':'2026-12-31T09:00:00+01:00'}},
 'rewards':{'r1':{'name':'Kinoabend','cost':80},'r2':{'name':'Gratis','cost':0}}}

OPS={'meta':{'schema_version':160},'users':{'a':{'name':'Mila','points':7,'can_be_assigned':True,'ha_user_id':None},'b':{'name':'Ben','points':3,'can_be_assigned':True},'c':{'name':'Alex','can_be_assigned':False}},
 'chores':{
  'x':{'name':'Müll','assigned_user_ids':['a','b'],'completion_criteria':'rotation_simple','recurring_frequency':'weekly','due_date':'2026-12-24T17:00:00+00:00','auto_approve':True},
  'y':{'name':'Hausaufgaben','assigned_user_ids':['a','b'],'completion_criteria':'independent','recurring_frequency':'daily','per_assignee_applicable_days':{'a':[0,1,2,3,4],'b':[5]}},
  'z':{'name':'Pflanzen','assigned_user_ids':['a','b'],'completion_criteria':'shared_first','recurring_frequency':'custom_from_complete','custom_interval':3,'custom_interval_unit':'days','due_date':'2026-12-23T17:00:00+00:00'}},
 'rewards':{'r':{'name':'Eis','cost':10,'assigned_user_ids':['b']}}}

HUB={'data':{
  'h1':{'title':'Spülmaschine','assigned_to':'u1','assignment_mode':'direct','star_value':2,'recur_type':'weekdays','recur_weekdays':[0,3],'due_date':'2026-12-24T18:00:00+00:00','notes':'Leise','important':True,'estimate_minutes':15,'status':'open'},
  'h2':{'title':'Bad','assignment_mode':'auto_rotation','rotation_group':['u1','fhp_1'],'recur_type':'interval','recur_interval_days':2,'recur_interval_unit':'weeks','due_date':'2026-12-25T18:00:00+00:00','no_approval_required':True},
  'h3':{'title':'Einmal','assigned_to':'u1','status':'approved'},
  'h4':{'title':'Filter','assigned_to':'fhp_1','recur_type':'monthly_nth','recur_weekdays':[1],'recur_month_nth':2,'recur_next_due':'2027-01-12T00:00:00+00:00'},
  'h5':{'title':'Wünsche','star_request':{'by':'u1'}},
  'h6':{'title':'Paket holen','assigned_to':'chore_bin','assignment_mode':'chore_bin','due_date':'2026-12-20T10:00:00+00:00'}},
 'rewards':{'balances':{'u1':12},'catalog':[{'id':'i1','title':'Spielzeit','cost_stars':20,'for_users':['u1']}]},
 'settings':{'localPeople':[{'id':'fhp_1','name':'Oma Ruth'}]},
 'recipes':{'recipes':[{'uid':'q1','name':'Linsensuppe','description':'Einfach','link':'https://example.org/suppe','rating':'up','category':'Suppe'},{'name':''},{'uid':'q2','name':'Böse','link':'javascript:alert(1)'}]}}


class Files(unittest.TestCase):
    def setUp(self):
        self.folder=tempfile.TemporaryDirectory(); self.addCleanup(self.folder.cleanup); self.path=Path(self.folder.name)
    def write(self,file,data):
        path=self.path/file; path.parent.mkdir(exist_ok=True); path.write_text(json.dumps({'version':1,'key':file,'data':data}),encoding='utf-8'); return path
    def load(self,source,names=None): return m.load(self.path,source,names or {},TZ,TODAY)
    def bring(self,data,source,people=None,parts=m.PARTS,entities=None,**extra):
        view=m.preview(data,source,entities or {})
        chosen=people if people is not None else {x['id']:x['choice'] for x in view['people']}
        return m.move(data,source,{'stamp':source['stamp'],'people':chosen,'parts':list(parts),**extra},entities or {},TODAY,'admin',iter(f'rec{i}' for i in range(99)).__next__,'de')


class Finding(Files):
    def test_only_known_files_are_offered_and_nothing_is_written(self):
        self.write('kidschores_data',KIDS); self.write('choreops/choreops_data_abc',OPS); self.write('choreops/choreops_data_pending_1',OPS); self.write('family_hub_chores_e1',HUB['data']); self.write('auth',{'users':[]}); self.write('family_hub_chores_e1.bak',{})
        self.assertEqual([x[0] for x in m.find(self.path)],['kidschores:kidschores_data','choreops:choreops_data_abc','family_hub:e1'])
        before={p:p.read_bytes() for p in self.path.rglob('*') if p.is_file()}
        self.load('family_hub:e1',{'u1':'Mila'}); self.assertEqual(before,{p:p.read_bytes() for p in self.path.rglob('*') if p.is_file()})
        for bad in ('../auth','kidschores:auth','family_hub:../auth',''):
            with self.assertRaises(ValueError): self.load(bad)

    def test_damaged_or_empty_files_are_explained(self):
        (self.path/'kidschores_data').write_text('{"data":',encoding='utf-8')
        with self.assertRaisesRegex(ValueError,'nicht lesen'): self.load('kidschores:kidschores_data')
        for odd in (None,[],{'kids':[1],'chores':{'a':3,'b':{'name':5}}},{'kids':{'k':{'name':'Mila','points':'viel'}},'chores':{'c':{'name':'X','assigned_kids':None,'recurring_frequency':'custom','custom_interval':'a','due_date':'gestern'}}}):
            self.write('kidschores_data',odd); source=self.load('kidschores:kidschores_data'); self.bring(household(),source)


class KidsChores(Files):
    def setUp(self):
        super().setUp(); self.write('kidschores_data',KIDS); self.source=self.load('kidschores:kidschores_data')

    def test_people_tasks_rewards_and_points_come_over(self):
        data=household(); report=self.bring(data,self.source)
        self.assertEqual(report,{'people':2,'tasks':7,'rewards':2,'points':1,'recipes':0})
        people={p['name']:p['id'] for p in data['people']}; self.assertEqual(set(people),{'Mila','Ben'},'parents are only matched, never created by themselves')
        tasks={(t['name'],t.get('fixed')):t for t in data['tasks']}
        table=tasks['Tisch decken',people['Mila']]; self.assertEqual((table['mode'],table['days'],table['reward_points'],table['reviewer'],table['description']),('daily',[0,2],5,'@admin','Für alle')); self.assertIn(('Tisch decken',people['Ben']),tasks)
        self.assertEqual([tasks['Zimmer aufräumen',people['Mila']][k] for k in ('mode','days','every','count')],['weekly',[5],1,1])
        glass=tasks['Altglas',people['Ben']]; self.assertEqual((glass['days'],glass['every'],glass['start_date']),([0],2,'2026-12-28'))
        tank=tasks['Aquarium',people['Ben']]; self.assertEqual((tank['mode'],tank['every'],tank['start_date']),('daily',10,'2026-12-23'),'overdue counts from today')
        self.assertEqual((tasks['Taschengeld zählen',people['Mila']]['mode'],tasks['Taschengeld zählen',people['Mila']]['monthday']),('monthly',31),'an old file names the child instead of its id')
        self.assertFalse(next(t for t in data['tasks'] if t['name']=='Irgendwann basteln')['planned']); self.assertFalse(any(t['name']=='Schon fertig' for t in data['tasks']))
        shop=data['reward_shop'][people['Mila']]; self.assertEqual([(r['title'],r['cost'],r['managed'],r['approval_required']) for r in shop['rewards']],[('Kinoabend',80,True,True),('Gratis',1,True,True)])
        self.assertEqual((shop['adjustments'][0]['amount'],shop['adjustments'][0]['reason']),(43,'Übernommen aus KidsChores'))
        self.assertEqual(rewards.clean_reward_shop(data['reward_shop']),data['reward_shop'],'a backup accepts it')
        self.assertEqual(rewards.reward_summary(data,TODAY,people['Mila'])['available'],43)

    def test_a_second_time_changes_nothing(self):
        data=household(); self.bring(data,self.source); before=json.dumps(data,sort_keys=True)
        view=m.preview(data,self.source,{}); self.assertEqual({x['state'] for x in view['tasks']},{'moved'}); self.assertEqual([x['moved'] for x in view['people']],[True,False,False]); self.assertEqual([x['new'] for x in view['rewards']],[False,False])
        self.assertEqual(self.bring(data,self.source),{'people':0,'tasks':0,'rewards':0,'points':0,'recipes':0}); self.assertEqual(json.dumps(data,sort_keys=True),before)

    def test_people_are_matched_by_account_then_by_name(self):
        data=household(); planner.configure(data,[{'id':'x','name':'Mimi','days':[0],'entity':'person.mila'},{'id':'y','name':' ben ','days':[0]},{'id':'z','name':'Alex','days':[0]}],[],TODAY)
        view=m.preview(data,self.source,{'u1':'person.mila'}); self.assertEqual({x['name']:x['choice'] for x in view['people']},{'Mila':'x','Ben':'y','Alex':'z'})
        self.bring(data,self.source,entities={'u1':'person.mila'}); self.assertEqual(len(data['people']),3); self.assertEqual({t['fixed'] for t in data['tasks'] if t['planned']},{'x','y'})
        with self.assertRaisesRegex(ValueError,'nur einmal'): self.bring(household()|{'people':data['people']},self.source,{'k1':'x','k2':'x'})
        with self.assertRaises(ValueError): self.bring(data,self.source,{'k1':'nobody'})

    def test_people_parts_and_tasks_can_be_left_out(self):
        data=household(); report=self.bring(data,self.source,{'k1':'new','k2':'skip'},['tasks'],skip_tasks=['c2:k1'])
        self.assertEqual((report['people'],report['rewards'],report['points']),(1,0,0)); self.assertEqual({t['name'] for t in data['tasks']},{'Tisch decken','Taschengeld zählen'}); self.assertFalse(data['settings'].get('rewards_enabled'))
        for bad in (['tasks','geld'],'tasks',None):
            with self.assertRaises(ValueError): self.bring(household(),self.source,parts=bad) if isinstance(bad,list) else m.move(household(),self.source,{'stamp':self.source['stamp'],'people':{},'parts':bad},{},TODAY,'a',str)

    def test_a_change_in_the_other_app_asks_again(self):
        old=self.source['stamp']; self.write('kidschores_data',{**KIDS,'rewards':{}}); fresh=self.load('kidschores:kidschores_data')
        with self.assertRaisesRegex(ValueError,'geändert'): m.move(household(),fresh,{'stamp':old,'people':{},'parts':[]},{},TODAY,'a',str)

    def test_too_many_people_leave_everything_as_it_is(self):
        data=household(); planner.configure(data,[{'id':str(i),'name':f'P{i}','days':[0]} for i in range(29)],[],TODAY)
        with self.assertRaisesRegex(ValueError,'Personen'): self.bring(data,self.source)
        self.assertEqual((len(data['people']),data['tasks']),(29,[]))


class ChoreOps(Files):
    def test_turns_pools_and_own_days(self):
        self.write('choreops/choreops_data',OPS); data=household(progress_mode='minimal'); planner.configure(data,[{'id':'p','name':'Alex','days':[0]}],[],TODAY)
        report=self.bring(data,self.load('choreops:choreops_data')); self.assertEqual((report['people'],report['tasks'],report['rewards'],report['points']),(2,4,1,2))
        ids={p['name']:p for p in data['people']}; tasks={}
        for t in data['tasks']: tasks.setdefault(t['name'],[]).append(t)
        bins=tasks['Müll'][0]; self.assertEqual((bins['allocation'],bins['days'],bins['required_skills'],bins.get('reviewer')),('rotation',[3],['gruppe mila, ben'],None))
        self.assertIn('gruppe mila, ben',ids['Mila']['skills']); self.assertNotIn('skills',ids['Alex'],'only the two take turns')
        self.assertEqual({t['fixed']:t['days'] for t in tasks['Hausaufgaben']},{ids['Mila']['id']:[0,1,2,3,4],ids['Ben']['id']:[5]})
        self.assertEqual([tasks['Pflanzen'][0][k] for k in ('allocation','mode','after_every','after_unit')],['pool','after',3,'days'])
        self.assertEqual((list(data['reward_shop'][ids['Ben']['id']]['rewards'])[0]['title'],data['reward_shop'][ids['Mila']['id']]['rewards']),('Eis',[])); self.assertEqual(data['settings']['progress_mode'],'motivation')


class Rhythms(Files):
    def test_every_rhythm_of_the_chore_apps_can_be_planned(self):
        kinds={'daily_multi':'daily','quarterly':'monthly','yearly':'monthly','custom_1_week':'weekly','custom_1_month':'monthly','custom_1_quarter':'monthly','custom_1_year':'monthly','custom_from_complete_date_only':'after','unknown_new':'once'}
        chores={k:{'name':k,'assigned_user_ids':['a'],'recurring_frequency':k,'due_date':'2027-02-28T10:00:00+01:00'} for k in kinds}
        for i,(every,unit) in enumerate([(3,'hours'),(1,'days'),(14,'days'),(90,'days'),(400,'days'),(3,'weeks'),(2,'months'),(5,'years'),(0,'days'),(None,None)]): chores[f'c{i}']={'name':f'c{i}','assigned_user_ids':['a'],'recurring_frequency':'custom','custom_interval':every,'custom_interval_unit':unit,'due_date':'2027-01-04T10:00:00+01:00'}
        self.write('choreops/choreops_data',{'users':OPS['users'],'chores':chores}); source=self.load('choreops:choreops_data'); data=household(); self.assertEqual(self.bring(data,source)['tasks'],19); self.assertEqual(source['about'],3,'several times a day, every few hours and an unknown rhythm')
        tasks={t['name']:t for t in data['tasks']}; self.assertEqual({k:tasks[k]['mode'] for k in kinds},kinds); self.assertEqual((tasks['quarterly']['monthly_unit'],tasks['yearly']['monthly_unit'],tasks['yearly']['monthday']),('quarters','years',28))
        self.assertEqual([(tasks[f'c{i}']['mode'],tasks[f'c{i}'].get('every',1),tasks[f'c{i}'].get('after_every')) for i in range(10)],[('daily',1,None),('daily',1,None),('weekly',2,None),('after',1,90),('after',1,365),('weekly',3,None),('monthly',2,None),('monthly',5,None),('daily',1,None),('daily',1,None)])


class FamilyHub(Files):
    def test_tasks_stars_rewards_and_recipes(self):
        for key in HUB: self.write(f"family_hub_{'chores' if key=='data' else key}_e1",HUB[key])
        source=self.load('family_hub:e1',{'u1':'Mila'}); data=household(); view=m.preview(data,source,{'u1':'person.mila'})
        self.assertEqual((view['done'],view['about'],view['recipes'],view['app']),(1,1,2,'Family Hub'))
        report=self.bring(data,source,entities={'u1':'person.mila'}); self.assertEqual(report,{'people':2,'tasks':4,'rewards':1,'points':1,'recipes':2})
        people={p['name']:p for p in data['people']}; self.assertEqual((people['Mila']['entity'],people['Oma Ruth']['entity']),('person.mila',''))
        tasks={t['name']:t for t in data['tasks']}; dishes=tasks['Spülmaschine']; self.assertEqual((dishes['days'],dishes['count'],dishes['minutes'],dishes['priority'],dishes['reward_points'],dishes['description']),([0,3],2,15,'high',2,'Leise'))
        self.assertEqual((tasks['Bad']['allocation'],tasks['Bad']['every'],tasks['Bad']['days'],tasks['Bad'].get('required_skills'),tasks['Bad'].get('reviewer')),('rotation',2,[4],None,None)); self.assertEqual((tasks['Filter']['mode'],tasks['Filter']['monthday']),('monthly',12))
        self.assertEqual((tasks['Paket holen']['mode'],tasks['Paket holen']['due_date'],tasks['Paket holen']['allocation']),('once','2026-12-23','pool'))
        soup,odd=data['recipes']; self.assertEqual((soup['title'],soup['link'],soup['favorite'],soup['categories']),('Linsensuppe','https://example.org/suppe',True,['Suppe'])); self.assertEqual(odd['link'],'')
        self.assertTrue(data['settings']['recipes_enabled']); self.assertEqual(self.bring(data,source)['recipes'],0)

    def test_tasks_that_already_exist_are_marked(self):
        self.write('family_hub_chores_e1',HUB['data']); data=household(); planner.configure(data,[],[{'id':'t','name':'bad'}],TODAY)
        states={x['name']:x['state'] for x in m.preview(data,self.load('family_hub:e1',{'u1':'Mila'}),{})['tasks']}; self.assertEqual((states['Bad'],states['Spülmaschine']),('known','new'))


if __name__=='__main__': unittest.main()
