"""Timetables: the usual week, changes for single days, free days, messages and who may see what."""
from copy import deepcopy
from datetime import date,datetime,timedelta,timezone
from pathlib import Path
import json, sys, types, unittest

pkg=types.ModuleType('timetable_tests')
pkg.__path__=[str(Path(__file__).resolve().parents[1]/'custom_components'/'haushalt_planer')]
sys.modules[pkg.__name__]=pkg
from timetable_tests import timetable as m, planner, backup, snapshot, access_policy as policy
from timetable_tests.push_texts import tx, push_date

TZ=timezone(timedelta(hours=1))
def at(text): return datetime.fromisoformat(text).replace(tzinfo=TZ)
NOW=at('2027-01-13T08:10')  # a Wednesday
PEOPLE={'alex':'Alex','sam':'Sam','mia':'Mia','tom':'Tom'}
GRID=[{'id':'g1','start':'08:00','end':'08:45'},{'id':'p1','kind':'break','title':'Pause','start':'08:45','end':'09:05'},{'id':'g2','start':'09:05','end':'09:50'},{'id':'g3','start':'09:50','end':'10:35'}]
SUBJECTS=[{'name':'Mathe','color':'ocean','room':'104','teacher':'Frau Berg'},{'name':'Sport','color':'orange','bring':'Sportbeutel'},{'name':'Kunst','color':'rose'}]
CELLS=[{'name':'Mathe','day':2,'slot':'g1'},{'name':'Sport','day':2,'slot':'g2','week':0},{'name':'Kunst','day':2,'slot':'g2','week':1},{'name':'Mathe','day':3,'slot':'g3'}]


class Base(unittest.TestCase):
    def setUp(self):
        self.data=planner.initial(); self.data['settings']={'timetable_enabled':True}
        self.data['people']=[{'id':k,'name':v} for k,v in PEOPLE.items()]
        self.id=self.do('timetable_add',id=None,person='mia',name='Klasse 3b',start='2027-01-04',end='2027-07-28',rotation=2,anchor='2027-01-11',grid=GRID,subjects=SUBJECTS,cells=CELLS)
    def do(self,action,now=NOW,child=False,who='alex',user=None,**extra):
        extra.setdefault('id',getattr(self,'id',None))
        return m.change_timetables(self.data,{'action':action,**extra},now,user=user or 'u-'+who,person=who,people=set(PEOPLE),child=child)
    @property
    def plan(self): return self.data['timetables'][0]
    def day(self,stamp,free=None): return m.day_view(self.plan,date.fromisoformat(stamp),free)
    def subject(self,name): return next(x['id'] for x in self.plan['subjects'] if x['name']==name)
    def edit(self,**fields): return self.do('timetable_edit',version=self.plan['version'],**fields)


class Week(Base):
    def test_the_usual_week_with_alternating_lessons(self):
        a,b=self.day('2027-01-13'),self.day('2027-01-20')
        self.assertEqual([(x['name'],x['room']) for x in a['items']],[('Mathe','104'),('Sport','')])
        self.assertEqual([x['name'] for x in b['items']],['Mathe','Kunst']); self.assertEqual((a['week'],b['week']),(0,1))
        self.assertEqual((a['start'],a['end'],a['bring'],b['bring']),('08:00','09:50',['Sportbeutel'],[]))
        self.assertEqual((self.day('2027-01-16')['state'],self.day('2027-01-11')['state'],self.day('2026-12-30')['state'],self.day('2027-07-29')['state']),('none','none','outside','outside'))

    def test_the_weeks_run_on_over_the_turn_of_the_year_and_the_clock_change(self):
        self.edit(start='2026-09-01',anchor='2026-09-01')
        weeks=[m.week_of(self.plan,date(2026,8,31)+timedelta(weeks=n)) for n in range(60)]
        self.assertEqual(weeks,[n%2 for n in range(60)]); self.assertEqual(m.week_of(self.plan,date(2026,8,30)),1)

    def test_one_lesson_for_a_single_week_splits_the_shared_one(self):
        self.do('timetable_cells',cells=[{'week':1,'day':2,'slot':'g1','subject':self.subject('Kunst')}])
        self.assertEqual(([x['name'] for x in self.day('2027-01-13')['items']],[x['name'] for x in self.day('2027-01-20')['items']]),(['Mathe','Sport'],['Kunst','Kunst']))
        self.do('timetable_cells',cells=[{'week':1,'day':2,'slot':'g1','clear':True}])
        self.assertEqual([x['name'] for x in self.day('2027-01-20')['items']],['Kunst'])
        # Setting every week again leaves one single entry.
        self.do('timetable_cells',cells=[{'week':-1,'day':2,'slot':'g1','subject':self.subject('Mathe')}])
        self.assertEqual([x['week'] for x in self.plan['cells'] if x['day']==2 and x['slot']=='g1'],[-1])

    def test_fewer_weeks_keep_the_first_one(self):
        self.edit(rotation=1)
        self.assertEqual([x['name'] for x in self.day('2027-01-20')['items']],['Mathe','Sport']); self.assertTrue(all(x['week']==-1 for x in self.plan['cells']))

    def test_a_lesson_may_have_its_own_time_and_room(self):
        self.do('timetable_cells',cells=[{'day':2,'slot':'g1','subject':self.subject('Mathe'),'start':'07:55','end':'08:40','room':'Aula'}])
        row=self.day('2027-01-13')['items'][0]; self.assertEqual((row['start'],row['end'],row['room'],row['teacher']),('07:55','08:40','Aula','Frau Berg'))
        for bad in ({'start':'09:00'},{'end':'07:00'},{'start':'09:00','end':'08:00'},{'slot':'p1'},{'slot':'nope'},{'subject':'nope'},{'day':7},{'week':2}):
            with self.assertRaises(ValueError): self.do('timetable_cells',cells=[{'day':2,'slot':'g1','subject':self.subject('Mathe'),**bad}])

    def test_the_grid_is_checked_and_a_removed_period_takes_its_lessons_along(self):
        for bad in ([],[{'start':'08:00','end':'08:00'}],[{'kind':'break','start':'08:00','end':'08:45'}],[{'start':'08:00','end':'08:45'},{'start':'08:40','end':'09:00'}],[{'id':'a','start':'08:00','end':'08:45'},{'id':'a','start':'09:00','end':'09:45'}]):
            with self.assertRaises(ValueError): self.do('timetable_grid',grid=bad)
        self.do('timetable_change',change={'date':'2027-01-14','kind':'cancelled','slot':'g3'})
        self.do('timetable_grid',grid=GRID[:3]); self.assertEqual(({x['slot'] for x in self.plan['cells']},self.plan['changes']),({'g1','g2'},[]))

    def test_subjects_have_one_name_and_deleting_clears_the_lessons(self):
        with self.assertRaises(ValueError): self.do('timetable_subject_save',subject={'name':'mathe'})
        self.do('timetable_subject_save',subject_id=self.subject('Mathe'),subject={'name':'Mathematik','color':'teal'}); self.assertEqual(self.day('2027-01-13')['items'][0]['name'],'Mathematik')
        self.do('timetable_subject_delete',subject_id=self.subject('Mathematik')); self.assertEqual([x['name'] for x in self.day('2027-01-13')['items']],['Sport'])

    def test_both_sides_work_out_the_same_day(self):
        cases=json.loads((Path(__file__).parent/'fixtures'/'timetable-days.json').read_text())
        for x in cases['days']: self.assertEqual(m.day_view(cases['plans'][x['plan']],date.fromisoformat(x['date']),cases['free'] if x['free'] else None),x['view'],x['date'])


class Changes(Base):
    def test_cancelled_moved_and_extra_lessons(self):
        self.do('timetable_change',change={'date':'2027-01-13','kind':'cancelled','slot':'g1','note':'Krank'})
        self.do('timetable_change',change={'date':'2027-01-13','kind':'changed','slot':'g2','room':'Halle 2','teacher':'Herr Kunz'})
        self.do('timetable_change',change={'date':'2027-01-13','kind':'changed','slot':'g3','title':'Chorprobe'})
        day=self.day('2027-01-13'); self.assertEqual([(x['name'],x['state'],x['room']) for x in day['items']],[('Mathe','cancelled','104'),('Sport','changed','Halle 2'),('Chorprobe','changed','')])
        self.assertEqual((day['start'],day['end'],day['changed'],day['items'][0]['note'],day['items'][1]['teacher']),('09:05','10:35',True,'Krank','Herr Kunz'))
        # A second entry for the same lesson takes the place of the first.
        self.do('timetable_change',change={'date':'2027-01-13','kind':'changed','slot':'g1','subject':self.subject('Kunst')})
        row=self.day('2027-01-13')['items'][0]; self.assertEqual((len(self.plan['changes']),row['name'],row['room']),(3,'Kunst',''))
        self.do('timetable_change_delete',change_id=self.plan['changes'][-1]['id']); self.assertEqual(self.day('2027-01-13')['items'][0]['name'],'Mathe')

    def test_who_stands_in_for_whom(self):
        self.do('timetable_change',change={'date':'2027-01-13','kind':'changed','slot':'g1','teacher':'Herr Kunz'}); self.do('timetable_change',change={'date':'2027-01-13','kind':'changed','slot':'g2','teacher':'Herr Kunz'})
        self.do('timetable_change',change={'date':'2027-01-14','kind':'changed','slot':'g3','teacher':'Frau Berg','room':'7'})
        self.assertEqual([(x['teacher'],x['cover'],x['instead']) for x in self.day('2027-01-13')['items'][:2]],[('Herr Kunz','Herr Kunz','Frau Berg'),('Herr Kunz','Herr Kunz','')])
        self.assertEqual([(x['cover'],x['instead']) for x in self.day('2027-01-14')['items'] if x['slot']=='g3'],[('','')])

    def test_a_whole_day_and_an_event(self):
        self.do('timetable_change',change={'date':'2027-01-13','until':'2027-01-14','kind':'free','title':'Lehrerausflug'})
        self.do('timetable_change',change={'date':'2027-01-20','kind':'event','title':'Wandertag','start':'08:30','end':'12:00','bring':'Trinkflasche'})
        self.assertEqual([(self.day(x)['state'],self.day(x)['title']) for x in ('2027-01-13','2027-01-14','2027-01-20')],[('free','Lehrerausflug')]*2+[('event','Wandertag')])
        self.assertEqual((self.day('2027-01-20')['bring'],self.day('2027-01-20')['start']),(['Trinkflasche'],'08:30'))
        for bad in ({'kind':'event'},{'kind':'free','until':'2027-01-01'},{'kind':'free','until':'2028-01-01'},{'kind':'changed','slot':'g1'},{'kind':'cancelled'},{'kind':'other'},{'date':'2026-01-01','kind':'free'}):
            with self.assertRaises(ValueError): self.do('timetable_change',change={'date':'2027-01-13',**bad})

    def test_everything_cancelled_means_no_school(self):
        for slot in ('g1','g2'): self.do('timetable_change',change={'date':'2027-01-13','kind':'cancelled','slot':slot})
        self.assertEqual((self.day('2027-01-13')['state'],self.day('2027-01-13')['start']),('free',''))

    def test_old_changes_are_tidied_up(self):
        self.do('timetable_change',change={'date':'2027-01-13','kind':'free'})
        self.do('timetable_change',now=NOW+timedelta(days=90),change={'date':'2027-04-20','kind':'free'}); self.assertEqual([x['date'] for x in self.plan['changes']],['2027-04-20'])


class SchoolDates(Base):
    EVENING={'kind':'parents','date':'2027-01-20','start':'19:00','end':'20:30','room':'Aula','note':'Wahl','ahead':3}
    def test_a_school_date_stands_beside_the_lessons(self):
        before=self.day('2027-01-20'); self.do('timetable_work',work=self.EVENING); found=self.plan['work'][-1]
        self.assertEqual((found['kind'],found['title'],found['until'],found['room']),('parents','','','Aula')); self.assertEqual(self.day('2027-01-20'),before)
        with self.assertRaises(ValueError): self.do('timetable_work',work={**self.EVENING,'kind':'other'})
        with self.assertRaises(ValueError): self.do('timetable_work',work={**self.EVENING,'end':'18:00'})

    def test_several_days_only_for_school_dates(self):
        self.do('timetable_work',work={'kind':'project','title':'Zirkus','date':'2027-01-20','until':'2027-01-22'}); self.assertEqual(self.plan['work'][-1]['until'],'2027-01-22')
        self.do('timetable_work',work={'kind':'exam','title':'X','date':'2027-01-20','until':'2027-01-22'}); self.assertEqual(self.plan['work'][-1]['until'],'')
        for until in ('2027-01-19','2029-01-01'):
            with self.assertRaises(ValueError,msg=until): self.do('timetable_work',work={'kind':'trip','date':'2027-01-20','until':until})

    def test_the_calendar_shows_them_as_one_entry(self):
        self.do('timetable_work',work=self.EVENING); self.do('timetable_work',work={'kind':'project','title':'Zirkus','date':'2027-01-20','until':'2027-01-22','start':'08:00'}); self.do('timetable_change',change={'date':'2027-01-21','until':'2027-01-22','kind':'free','title':'Fortbildung'})
        found=[x for x in m.events(self.plan,date(2027,1,21),date(2027,1,23)) if x.get('until')]
        self.assertEqual([(x['summary'],x['date'].isoformat(),x['until'].isoformat(),x.get('off',False)) for x in found],[('Zirkus','2027-01-20','2027-01-22',False),('Fortbildung','2027-01-21','2027-01-22',True)])
        self.assertEqual([(x['work'],x['start']) for x in m.events(self.plan,date(2027,1,20),date(2027,1,21)) if x.get('work')=='parents'],[('parents','19:00')])

    def test_they_go_away_after_a_while_and_survive_a_backup(self):
        self.do('timetable_work',work=self.EVENING); again=m.restore(json.loads(json.dumps(self.data['timetables'])))[0]; self.assertEqual([x['kind'] for x in again['work']],['parents'])
        # A backup from before had no last day.
        old=json.loads(json.dumps(self.data['timetables'])); del old[0]['work'][0]['until']; self.assertEqual(m.restore(old)[0]['work'][0]['until'],'')
        m.prune(self.plan,date(2027,3,20)); self.assertEqual(len(self.plan['work']),1); m.prune(self.plan,date(2027,3,22)); self.assertEqual(self.plan['work'],[])


class Together(Base):
    """One day off for several children."""
    def setUp(self):
        super().setUp(); self.other=self.do('timetable_add',id=None,person='sam',name='Klasse 1',start='2027-01-04',rotation=2,anchor='2027-01-11',grid=GRID,subjects=SUBJECTS,cells=CELLS)
    def rows(self): return [[(x['title'],x['date'],x['until']) for x in y['changes']] for y in self.data['timetables']]
    def off(self,plans,change_id=None,**fields): self.do('timetable_change',plans=plans,**({'change_id':change_id} if change_id else {}),change={'date':'2027-01-25','kind':'free','title':'Fortbildung',**fields})
    def test_one_entry_for_both_and_one_change_for_both(self):
        self.off([self.id,self.other]); self.assertEqual(self.rows(),[[('Fortbildung','2027-01-25','')]]*2)
        self.off([self.id,self.other],self.plan['changes'][0]['id'],date='2027-01-26',until='2027-01-27'); self.assertEqual(self.rows(),[[('Fortbildung','2027-01-26','2027-01-27')]]*2)
        self.off([self.id],self.plan['changes'][0]['id'],date='2027-01-26'); self.assertEqual(self.rows(),[[('Fortbildung','2027-01-26','')],[]]); self.assertEqual(self.plan['changes'][0]['group'],'')
        self.off([self.id,self.other],self.plan['changes'][0]['id']); self.assertEqual([len(x) for x in self.rows()],[1,1])

    def test_deleting_for_one_or_for_all(self):
        self.off([self.id,self.other]); self.do('timetable_change_delete',change_id=self.plan['changes'][0]['id']); self.assertEqual([len(x) for x in self.rows()],[0,1])
        self.do('timetable_change_delete',id=self.other,change_id=self.data['timetables'][1]['changes'][0]['id']); self.off([self.id,self.other]); self.do('timetable_change_delete',change_id=self.plan['changes'][0]['id'],all=True); self.assertEqual(self.rows(),[[],[]])

    def test_only_plans_the_person_may_see(self):
        self.do('timetable_edit',id=self.other,version=self.data['timetables'][1]['version'],audience='people',viewers=[])
        with self.assertRaises(ValueError): self.do('timetable_change',who='mia',plans=[self.id,self.other],change={'date':'2027-01-25','kind':'free'})
        with self.assertRaises(ValueError): self.off([self.other])
        self.assertEqual(self.rows(),[[],[]])

    def test_a_child_changes_only_its_own_plan(self):
        self.edit(self_edit=True); self.off([self.id,self.other]); self.do('timetable_change',child=True,who='mia',plans=[self.id,self.other],change_id=self.plan['changes'][0]['id'],change={'date':'2027-01-25','kind':'free','title':'Neu'})
        self.assertEqual(self.rows(),[[('Neu','2027-01-25','')],[('Fortbildung','2027-01-25','')]])
        self.do('timetable_change_delete',child=True,who='mia',change_id=self.plan['changes'][0]['id'],all=True); self.assertEqual([len(x) for x in self.rows()],[0,1])

    def test_one_message_for_both(self):
        for x in list(self.data['timetables']): self.do('timetable_edit',id=x['id'],version=x['version'],remind={'on':False,'time':'18:00','when':'always','changes':True,'people':['sam']})
        self.off([self.id,self.other]); jobs=m.notices(self.data,at('2027-01-12T09:00'),{'sam':'phone_sam'}); self.assertEqual([(x['name'],x['kind']) for x in jobs],[('Mia, Sam','free')])


class FreeDays(Base):
    FREE={'school':[{'start':'2027-01-18','end':'2027-01-23','summary':'Winterferien'}],'public':[{'start':'2027-01-13','end':'2027-01-14','summary':'Feiertag'}]}
    def test_holidays_pause_only_when_the_plan_says_so(self):
        self.assertEqual((self.day('2027-01-20',self.FREE)['state'],self.day('2027-01-20',self.FREE)['title'],self.day('2027-01-13',self.FREE)['state']),('holiday','Winterferien','holiday'))
        self.edit(pause_school=False,pause_public=False); self.assertEqual([self.day(x,self.FREE)['state'] for x in ('2027-01-20','2027-01-13')],['school','school'])

    def test_an_event_in_the_holidays_still_counts(self):
        self.do('timetable_change',change={'date':'2027-01-20','kind':'event','title':'Ferienprogramm'}); self.assertEqual(self.day('2027-01-20',self.FREE)['title'],'Ferienprogramm')

    def test_only_the_chosen_region_and_kind_count(self):
        self.assertEqual(m.wants_free(self.data,NOW.date()),[])
        self.data['settings'].update(holiday_region='DE-NW',holiday_school=True); self.assertEqual(m.wants_free(self.data,NOW.date()),['school'])
        self.data['free_days']=m.learn_free(m.learn_free({},'DE-NW','school',self.FREE['school']),'DE-NW','public',self.FREE['public'])
        self.assertEqual((len(m.free_of(self.data)['school']),m.free_of(self.data)['public']),(1,[]))
        self.data['settings']['holiday_region']='DE-BY'; self.assertEqual(m.free_of(self.data),{'school':[],'public':[]})
        self.assertEqual(m.learn_free(self.data['free_days'],'DE-BY','public',[])['school'],[])
        self.edit(end='2027-01-08'); self.assertEqual(m.wants_free(self.data,NOW.date()),[])


class Access(Base):
    def test_only_the_chosen_people_see_a_plan(self):
        self.edit(audience='people',viewers=['sam'],wall=True,calendar=True)
        self.assertEqual((self.plan['wall'],self.plan['calendar']),(False,False))
        seen=lambda who,user='x':len(m.timetable_view(self.data,who,user))
        self.assertEqual((seen('alex'),seen('sam'),seen('mia'),seen('tom'),seen('','u-alex')),(0,1,1,0,1))
        with self.assertRaises(ValueError): self.do('timetable_subject_save',who='tom',subject={'name':'Musik'})
        self.assertFalse({'by','sent'}&set(m.timetable_view(self.data,'sam')[0]))

    def test_a_child_sees_its_own_plan_and_edits_changes_only_when_allowed(self):
        change={'change':{'date':'2027-01-13','kind':'cancelled','slot':'g1'}}
        with self.assertRaises(ValueError): self.do('timetable_change',child=True,who='mia',**change)
        self.edit(self_edit=True); self.do('timetable_change',child=True,who='mia',**change)
        for who,action,extra in (('tom','timetable_change',change),('','timetable_change',change),('mia','timetable_delete',{'confirmation':'DELETE_TIMETABLE'}),('mia','timetable_subject_save',{'subject':{'name':'X'}})):
            with self.assertRaises(ValueError): self.do(action,child=True,who=who,**extra)
        own=m.child_view(self.data,NOW.date(),'mia')[0]; self.assertTrue(own['self_edit']); self.assertFalse({'remind','viewers','audience','by','sent','version'}&set(own))
        self.assertEqual((m.child_view(self.data,NOW.date(),'tom'),len(m.child_view(self.data,NOW.date(),''))),([],1))
        self.edit(wall=False); self.assertEqual(m.child_view(self.data,NOW.date(),''),[])

    def test_the_restricted_views(self):
        look=lambda role,person='':policy.restricted_snapshot(self.data,NOW.date(),{**policy.profile_for({},None),'role':role,'managed':False,'others':False},person)
        self.assertEqual([len(look(r,p).get('timetables',[])) for r,p in (('child','mia'),('child','tom'),('child',''),('kiosk',''),('display',''),('guest',''))],[1,0,0,1,1,0])
        self.data['settings']['timetable_enabled']=False; self.assertNotIn('timetables',look('child','mia')); self.assertNotIn('timetables',snapshot.snapshot(self.data,NOW.date()))
        child={'role':'child','managed':False,'others':False}; self.assertTrue(policy.can_change(child,'timetable_change')); self.assertFalse(policy.can_change(child,'timetable_edit'))
        self.assertFalse(policy.can_change({**child,'role':'kiosk'},'timetable_change')); self.assertEqual(set(m.ACTIONS),set(policy.TIMETABLE_ACTIONS))


class Plans(Base):
    def test_next_term_is_a_copy_without_the_changes(self):
        self.do('timetable_change',change={'date':'2027-01-13','kind':'free'}); new=self.do('timetable_copy',start='2027-08-30',end='',name='Klasse 4b')
        copy=m.find(self.data['timetables'],new); self.assertEqual((copy['name'],copy['changes'],len(copy['cells']),copy['anchor']),('Klasse 4b',[],4,'2027-01-11'))
        copy['cells'].clear(); self.assertEqual(len(self.plan['cells']),4)

    def test_edit_needs_the_current_version_and_keeps_people_who_left(self):
        version=self.plan['version']; self.edit(name='3b')
        with self.assertRaisesRegex(ValueError,'neu laden'): self.do('timetable_edit',version=version,name='x')
        self.edit(viewers=['tom']); m.change_timetables(self.data,{'action':'timetable_edit','id':self.id,'version':self.plan['version'],'name':'ok'},NOW,user='u-alex',person='alex',people={'alex'})
        with self.assertRaises(ValueError): self.edit(person='nobody')
        for bad in ({'rotation':5},{'days':[]},{'days':[7]},{'end':'2026-01-01'},{'start':''},{'show':{'times':1}},{'audience':'all'}):
            with self.assertRaises(ValueError): self.edit(**bad)

    def test_a_pasted_table_adds_missing_subjects(self):
        self.do('timetable_fill',replace=True,subjects=[{'name':'Musik'},{'name':'mathe'}],cells=[{'name':'Musik','day':0,'slot':'g1'},{'name':'MATHE','day':0,'slot':'g2'}])
        self.assertEqual(([x['name'] for x in self.plan['subjects']],[x['name'] for x in self.day('2027-01-11')['items']],self.day('2027-01-13')['state']),(['Mathe','Sport','Kunst','Musik'],['Musik','Mathe'],'none'))

    def test_lessons_from_a_family_area(self):
        def lesson(i,name,start,end,repeat='weekly'): return {'id':str(i),'kind':'lesson','title':name,'subject':name,'start':at(start).isoformat(),'end':at(end).isoformat(),'repeat':repeat,'school_break_pause':True}
        rows=[lesson(1,'Mathe','2027-01-04T08:00','2027-01-04T08:45'),lesson(2,'Deutsch','2027-01-05T08:10','2027-01-05T08:55'),lesson(3,'Kunst','2027-01-06T10:00','2027-01-06T11:30','biweekly'),lesson(4,'Einmal','2027-01-06T12:00','2027-01-06T13:00','none')]
        record={'name':'Tom','person':'','events':{x['id']:x for x in rows}}
        new=m.from_family(self.data,record,NOW,user='u',person='alex',people=set(PEOPLE),zone=TZ); plan=m.find(self.data['timetables'],new)
        self.assertEqual((plan['rotation'],plan['pause_school'],[x['name'] for x in plan['subjects']]),(2,True,['Mathe','Deutsch','Kunst']))
        self.assertEqual([(x['name'],x['start']) for x in m.day_view(plan,date(2027,1,19))['items']],[('Deutsch','08:10')])
        self.assertEqual([m.day_view(plan,date(2027,1,x))['state'] for x in (13,20)],['none','school'])
        with self.assertRaises(ValueError): m.from_family(self.data,{'events':{}},NOW,user='u',person='',people=set(),zone=TZ)

    def test_tests_homework_and_school_dates_come_along_from_the_family_area(self):
        def entry(i,kind,start,**more): return {'id':str(i),'kind':kind,'title':'','start':at(start).isoformat(),'repeat':'none',**more}
        rows=[entry(1,'exam','2027-01-20T09:00',title='Brüche',subject='Mathe',end=at('2027-01-20T09:45').isoformat(),note='Nur für uns'),entry(2,'homework','2027-01-18T16:00',title='Seite 12',subject='Mathe'),
              entry(3,'parent_meeting','2027-01-21T19:00',title='Elternabend 3b'),entry(4,'homework','2027-01-18T16:00',title='Fertig',done=True),entry(5,'exam','2026-12-01T09:00',title='Lange her'),entry(6,'grade','2027-01-19T09:00',title='Test',grade='1')]
        record={'name':'Tom','person':'','events':{x['id']:x for x in rows}}
        plan=m.find(self.data['timetables'],m.from_family(self.data,record,NOW,user='u',person='alex',people=set(PEOPLE),zone=TZ))
        self.assertEqual([(x['kind'],x['title'],x['date'],x['start'],x['end'],x['note'],x['grade']) for x in plan['work']],[('homework','Seite 12','2027-01-18','','','',None),('exam','Brüche','2027-01-20','09:00','09:45','',None),('parents','Elternabend 3b','2027-01-21','19:00','','',None)])
        self.assertEqual(([x['name'] for x in plan['subjects']],plan['cells'],bool(plan['grid'])),(['Mathe'],[],True))

    def test_a_backup_brings_everything_back_and_rejects_anything_odd(self):
        self.do('timetable_change',change={'date':'2027-01-13','kind':'cancelled','slot':'g1'}); self.data['people']=[]; saved=json.loads(json.dumps(backup.export_data(self.data,'all')))
        back=backup.validated(saved,'all',planner.initial(),NOW.date())['timetables'][0]
        self.assertEqual({k:back[k] for k in ('id','person','name','grid','subjects','cells','anchor')},{k:self.plan[k] for k in ('id','person','name','grid','subjects','cells','anchor')})
        self.assertEqual(m.day_view(back,date(2027,1,13)),self.day('2027-01-13')); self.assertTrue(back['changes'][0]['told'])
        for spoil in (lambda x:x['cells'][0].update(slot='nope'),lambda x:x.update(id='../x'),lambda x:x['subjects'][0].update(color='url(x)'),lambda x:x.update(grid=[]),lambda x:x['subjects'].append(x['subjects'][0])):
            bad=deepcopy(saved['timetables']); spoil(bad[0])
            with self.assertRaises(ValueError): m.restore(bad)
        with self.assertRaises(ValueError): m.restore([saved['timetables'][0]]*2)


class Messages(Base):
    SERVICES={'alex':'phone_alex','sam':'phone_sam'}
    def setUp(self):
        super().setUp(); self.edit(remind={'on':True,'time':'18:00','when':'always','changes':True,'people':['alex','sam']})
    def tick(self,stamp,free=None): return m.notices(self.data,at(stamp),self.SERVICES,free)
    def say(self,job,lang='en'): return m.message(job,lang,tx,lambda d:push_date(lang,d))

    def test_the_evening_before_once(self):
        self.assertEqual(self.tick('2027-01-12T17:59'),[]); jobs=self.tick('2027-01-12T18:00')
        self.assertEqual(([x['service'] for x in jobs],self.tick('2027-01-12T18:01')),(['phone_alex','phone_sam'],[]))
        self.assertEqual(self.say(jobs[0]),('Mia: School tomorrow','08:00 – 09:50. Take along: Sportbeutel'))
        self.assertEqual(self.say(jobs[0],'de')[0],'Mia: Schule morgen'); self.assertNotEqual(self.say(jobs[0],'fr')[0],self.say(jobs[0])[0])

    def test_quiet_when_there_is_nothing_to_say(self):
        self.assertEqual(self.tick('2027-01-15T18:00'),[]); self.assertEqual(self.tick('2027-01-19T18:00',FreeDays.FREE),[]); self.assertEqual(self.tick('2027-01-12T23:10'),[])
        self.edit(remind={**self.plan['remind'],'when':'bring'}); self.assertEqual((len(self.tick('2027-01-12T18:00')),self.tick('2027-01-13T18:00')),(2,[]))

    def test_changes_are_told_to_the_others(self):
        self.do('timetable_change',change={'date':'2027-01-14','kind':'cancelled','slot':'g3'}); jobs=self.tick('2027-01-13T09:00')
        self.assertEqual([x['service'] for x in jobs],['phone_sam']); self.assertIn('Cancelled: Mathe',self.say(jobs[0])[1]); self.assertEqual(self.tick('2027-01-13T09:01'),[])
        self.edit(remind={**self.plan['remind'],'when':'changes'}); found=self.tick('2027-01-13T18:00'); self.assertEqual((len(found),self.say(found[0])[1]),(2,'No school'))

    def test_a_message_names_who_stands_in_and_where_the_evening_is(self):
        self.edit(remind={**self.plan['remind'],'work':True}); self.do('timetable_change',change={'date':'2027-01-13','kind':'changed','slot':'g1','teacher':'Herr Kunz'})
        self.assertIn('Substitute: Herr Kunz for Frau Berg',self.say(self.tick('2027-01-12T09:00')[0])[1])
        self.do('timetable_work',work=SchoolDates.EVENING); told=[self.say(x) for x in self.tick('2027-01-17T18:00') if x['type']=='work']; self.assertEqual(len(told),2); self.assertIn('Parents’ evening',told[0][1]); self.assertIn('19:00. Aula. Wahl',told[0][1])

    def test_who_may_not_see_the_plan_hears_nothing(self):
        self.edit(audience='people',viewers=['sam']); self.assertEqual([x['service'] for x in self.tick('2027-01-12T18:00')],['phone_sam'])


class Work(Base):
    EXAM={'kind':'exam','title':'Brüche','date':'2027-01-20','start':'08:00','end':'08:45','room':'104','ahead':3}
    def setUp(self):
        super().setUp(); self.do('timetable_work',work={**self.EXAM,'subject':self.subject('Mathe')})
    @property
    def exam(self): return self.plan['work'][0]
    def view(self,person,user): return m.timetable_view(self.data,person,user)[0]

    def test_an_exam_with_a_study_plan(self):
        self.assertEqual((self.exam['done'],self.exam['steps'],self.exam['grade'],self.exam['weight']),(False,[],None,1))
        self.do('timetable_steps',work_id=self.exam['id'],steps=[{'id':'b','date':'2027-01-18','text':'Wiederholen'},{'id':'a','date':'2027-01-14','text':'Kürzen','minutes':30}])
        self.assertEqual([x['id'] for x in self.exam['steps']],['a','b'])
        self.do('timetable_work_done',work_id=self.exam['id'],step_id='a',done=True)
        # The form was still open with the old state, and moved the step.
        self.do('timetable_steps',work_id=self.exam['id'],steps=[{'id':'a','date':'2027-01-15','text':'Kürzen','minutes':30,'done':False}])
        self.assertEqual([(x['id'],x['date'],x['done']) for x in self.exam['steps']],[('a','2027-01-15',True)])
        self.do('timetable_work',work_id=self.exam['id'],work={**self.EXAM,'title':'Brüche und Prozent'}); self.assertEqual((len(self.plan['work']),len(self.exam['steps'])),(1,1))
        self.do('timetable_work_done',work_id=self.exam['id'],done=True); self.assertTrue(self.exam['done'])
        for bad in ({**self.EXAM,'title':''},{**self.EXAM,'kind':'party'},{**self.EXAM,'start':'09:00'},{**self.EXAM,'grade':-1},{**self.EXAM,'grade':True},{**self.EXAM,'subject':'x'},{**self.EXAM,'date':'20.01.2027'}):
            with self.assertRaises(ValueError,msg=bad): self.do('timetable_work',work=bad)

    def test_grades_are_for_the_person_and_whoever_made_the_plan(self):
        self.do('timetable_work',work_id=self.exam['id'],work={**self.EXAM,'subject':self.subject('Mathe'),'grade':1.7,'weight':2})
        self.do('timetable_subject_save',subject_id=self.subject('Mathe'),subject={'name':'Mathe','credits':5,'grade':2.3,'passed':True})
        for person,user,sees in (('alex','u-alex',True),('mia','u-mia',True),('sam','u-sam',False),('','',False)):
            row=self.view(person,user); self.assertEqual((row['grades'],row['work'][0]['grade'],row['subjects'][0]['grade'],row['subjects'][0]['passed']),(sees,1.7 if sees else None,2.3 if sees else None,sees))
            self.assertEqual(row['subjects'][0]['credits'],5)
        # Somebody who does not see a grade cannot wipe it or release it either.
        self.do('timetable_work',who='sam',work_id=self.exam['id'],work={**self.EXAM,'grade':None}); self.assertEqual((self.exam['grade'],self.exam['weight']),(1.7,2))
        self.do('timetable_subject_save',who='sam',subject_id=self.subject('Mathe'),subject={'name':'Mathe'}); self.assertEqual(self.plan['subjects'][0]['grade'],2.3)
        with self.assertRaises(ValueError): self.do('timetable_edit',who='sam',version=self.plan['version'],grades_shared=True)
        self.do('timetable_copy',who='sam',person='tom',name='',start='2027-08-01',end=''); self.assertNotIn(2.3,[x['grade'] for x in self.data['timetables'][1]['subjects']])
        self.edit(grades_shared=True); self.assertTrue(self.view('sam','u-sam')['grades'])
        today=NOW.date(); self.assertEqual(m.child_view(self.data,today,'mia')[0]['work'][0]['grade'],1.7); wall=m.child_view(self.data,today)[0]
        self.assertEqual((wall['work'][0]['grade'],wall['subjects'][0]['grade'],wall['grades']),(None,None,False))

    def test_a_child_ticks_off_and_adds_only_when_allowed(self):
        self.do('timetable_work_done',child=True,who='mia',work_id=self.exam['id'],done=True); self.assertTrue(self.exam['done'])
        homework={'kind':'homework','title':'Seite 12','date':'2027-01-15'}
        with self.assertRaises(ValueError): self.do('timetable_work',child=True,who='mia',work=homework)
        with self.assertRaises(ValueError): self.do('timetable_work_done',child=True,who='tom',work_id=self.exam['id'],done=False)
        self.edit(self_edit=True); self.do('timetable_work',child=True,who='mia',work={**homework,'grade':1}); self.assertIsNone(self.plan['work'][1]['grade'])
        self.do('timetable_work',work_id=self.exam['id'],work={**self.EXAM,'grade':5}); self.do('timetable_work',child=True,who='mia',work_id=self.exam['id'],work={**self.EXAM,'grade':1}); self.assertEqual(self.exam['grade'],5)
        with self.assertRaises(ValueError): self.do('timetable_work_delete',child=True,who='mia',work_id=self.exam['id'])
        self.do('timetable_work_delete',child=True,who='mia',work_id=self.plan['work'][1]['id']); self.assertEqual(len(self.plan['work']),1)

    def test_reminders_for_exams_and_studying(self):
        self.edit(remind={'on':False,'time':'18:00','when':'always','changes':False,'work':True,'learn':True,'learn_time':'15:30','people':['alex']})
        self.do('timetable_steps',work_id=self.exam['id'],steps=[{'id':'a','date':'2027-01-15','text':'Kürzen','minutes':30}])
        def said(stamp): return [m.message(x,'de',tx,lambda d:d[8:]) for x in m.notices(self.data,at(stamp),{'alex':'notify.alex'})]
        self.assertEqual(said('2027-01-15T15:00'),[]); self.assertEqual(said('2027-01-15T15:30'),[('Mia: Heute lernen','Mathe: Kürzen (30 min)')]); self.assertEqual(said('2027-01-15T15:31'),[])
        # What was not studied yesterday comes up again today.
        self.assertEqual(said('2027-01-16T15:30'),[('Mia: Heute lernen','Mathe: Kürzen (30 min)')]); self.do('timetable_work_done',work_id=self.exam['id'],step_id='a',done=True)
        self.assertEqual(said('2027-01-16T18:00'),[]); self.assertEqual(said('2027-01-17T18:00'),[('Mia: In 3 Tagen','Prüfung: Mathe · Brüche. 20, 08:00. 104')])
        self.assertEqual(said('2027-01-19T18:00'),[('Mia: Morgen','Prüfung: Mathe · Brüche. 20, 08:00. 104')])
        self.do('timetable_work_done',work_id=self.exam['id'],done=True); self.assertEqual(said('2027-01-18T15:30'),[])

    def test_the_evening_message_names_what_is_due(self):
        self.edit(type='study',remind={'on':True,'time':'18:00','when':'always','changes':False,'work':True,'people':['alex']})
        jobs=m.notices(self.data,at('2027-01-19T18:00'),{'alex':'notify.alex'}); self.assertEqual(len(jobs),1)
        title,body=m.message(jobs[0],'de',tx,lambda d:d); self.assertEqual(title,'Mia: Uni morgen'); self.assertIn('Prüfung: Mathe · Brüche',body)

    def test_lessons_and_exams_from_a_calendar_file(self):
        events=[{'name':'Statistik','day':0,'start':'10:15','end':'11:45','room':'H1','type':'lecture'},{'name':'Statistik','day':1,'week':1,'start':'10:00','end':'12:00','type':'exercise'},{'name':'Mathe','day':5,'start':'14:15','end':'15:45'}]
        self.do('timetable_import',events=events,rotation=2,anchor='2027-01-11',subjects=[{'name':'Statistik'},{'name':'Mathe'}],work=[{'kind':'exam','subject':'Statistik','title':'Klausur','date':'2027-02-18','grade':1}])
        self.assertEqual([(x['start'],x['end']) for x in self.plan['grid']],[('10:00','12:00'),('14:15','15:45')]); self.assertEqual(self.plan['days'],[0,1,2,3,4,5])
        self.assertEqual([(x['name'],x['start'],x['end'],x['type']) for x in self.day('2027-01-11')['items']],[('Statistik','10:15','11:45','lecture')])
        self.assertEqual((self.day('2027-01-12')['items'],self.day('2027-01-19')['items'][0]['type']),([],'exercise'))
        self.assertEqual((self.plan['work'][1]['title'],self.plan['work'][1]['grade'],len(self.plan['subjects'])),('Klausur',None,4))
        again=len(self.plan['work']); self.do('timetable_import',events=[],work=[{'kind':'exam','subject':'Statistik','title':'Klausur','date':'2027-02-18'}]); self.assertEqual((len(self.plan['work']),len(self.plan['cells'])),(again,3))
        with self.assertRaises(ValueError): self.do('timetable_import',events=[{'name':'X','day':0,'start':'10:00','end':'09:00'}])

    def test_links_are_plain_https_addresses(self):
        self.do('timetable_subject_save',subject={'name':'Online','link':'https://meet.example.org/kurs?id=1'})
        for bad in ('http://example.org','javascript:alert(1)','https://exa mple.org','https://example.org/"><img'):
            with self.assertRaises(ValueError,msg=bad): self.do('timetable_subject_save',subject={'name':'Y','link':bad})

    def test_deleting_a_subject_keeps_its_exams(self):
        self.do('timetable_work',work={**self.EXAM,'title':'','subject':self.subject('Mathe')}); self.do('timetable_subject_delete',subject_id=self.subject('Mathe'))
        self.assertEqual([(x['subject'],x['title']) for x in self.plan['work']],[('','Brüche'),('','Mathe')])

    def test_a_backup_keeps_exams_and_an_adult_looks_after_the_grades_again(self):
        self.do('timetable_work',work_id=self.exam['id'],work={**self.EXAM,'grade':2}); self.do('timetable_steps',work_id=self.exam['id'],steps=[{'id':'a','date':'2027-01-15','text':'Kürzen'}])
        self.data['timetables']=m.restore(json.loads(json.dumps(self.data['timetables']))); self.assertEqual((self.exam['grade'],len(self.exam['steps']),self.plan['by']),(2,1,''))
        self.assertFalse(self.view('alex','u-alex')['grades']); self.edit(name='4b'); self.assertTrue(self.view('alex','u-alex')['grades'])

    def test_exams_are_in_the_calendar_and_homework_is_not(self):
        self.do('timetable_work',work={'kind':'homework','title':'Seite 12','date':'2027-01-20'})
        found=[x for x in m.events(self.plan,date(2027,1,20),date(2027,1,21)) if x.get('work')]; self.assertEqual([(x['summary'],x['work'],x['start']) for x in found],[('Mathe · Brüche','exam','08:00')])


class Calendar(Base):
    def test_events_leave_out_what_does_not_take_place(self):
        self.do('timetable_change',change={'date':'2027-01-13','kind':'cancelled','slot':'g1'}); self.do('timetable_change',change={'date':'2027-01-14','kind':'event','title':'Museum'})
        self.assertEqual([(x['date'].isoformat(),x['summary'],x['start']) for x in m.events(self.plan,date(2027,1,11),date(2027,1,18))],[('2027-01-13','Sport','09:05'),('2027-01-14','Museum','')])


class Example(unittest.TestCase):
    def test_browser_example_matches_the_server(self):
        import os
        sys.path.insert(0,str(Path(__file__).parent)); from timetable_example import build
        path=Path(__file__).parent/'fixtures'/'timetable-example.json'; made=json.loads(json.dumps({lang:build(lang=='de',m) for lang in ('de','en')}))
        if os.environ.get('ALLTAGSHUB_EXAMPLE')=='1': path.write_text(json.dumps(made,separators=(',',':'),sort_keys=True,ensure_ascii=False)+'\n',encoding='utf8')
        self.assertEqual(json.loads(path.read_text(encoding='utf8')),made)


if __name__=='__main__': unittest.main()
