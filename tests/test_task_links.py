"""Tasks that belong together: first this, then that, and both on the same day."""
from datetime import date,datetime,timedelta
import importlib
from pathlib import Path
import sys,types
import unittest

package=types.ModuleType('links_test'); package.__path__=[str(Path(__file__).resolve().parents[1]/'custom_components/haushalt_planer')]; sys.modules['links_test']=package
planner=importlib.import_module('links_test.planner')

MONDAY=date(2027,3,1)
ALL=list(range(7))

def person(i,**kw): return {'id':i,'name':i,'days':ALL,'budget':0,**kw}

def task(i,**kw): return {'id':i,'name':i,'minutes':10,'days':ALL,'count':1,'fixed':'','mode':'weekly',**kw}

def home(tasks,today=MONDAY,people=('A','B')):
    data=planner.initial(); data['people'],data['tasks']=planner.clean([person(x) for x in people],tasks,today); planner.ensure(data,today); return data

def days(data,name,week=MONDAY): return [date.fromisoformat(r['date']).weekday() for r in data['weeks'][week.isoformat()] if r['task']==name and not r.get('skipped')]

VACUUM=task('vacuum',mode='daily',every=2,start_date=MONDAY.isoformat())

class Together(unittest.TestCase):
    def test_mopping_always_falls_on_a_vacuuming_day(self):
        """Vacuuming every second day, mopping once a week: a whole year without a miss."""
        data=home([VACUUM,task('mop',same_day=['vacuum'],depends_on=['vacuum'])]); day=MONDAY
        for _ in range(365):
            planner.ensure(data,day); key=planner.monday(day).isoformat(); rows=data['weeks'][key]
            mop=[r['date'] for r in rows if r['task']=='mop']; vacuum={r['date'] for r in rows if r['task']=='vacuum'}
            self.assertEqual(len(mop),1); self.assertIn(mop[0],vacuum)
            for r in planner.visible_rows(data,rows):
                if r['date']==day.isoformat():
                    row=next(x for x in rows if x['id']==r['id']); self.assertEqual(planner.dependency_blockers(data,row),[]); planner.complete_checked(data,row,True,datetime.combine(day,datetime.min.time()))
            day+=timedelta(days=1)

    def test_it_counts_in_both_directions(self):
        for tasks in ([{**VACUUM,'same_day':['mop']},task('mop')],[VACUUM,task('mop',same_day=['vacuum'])]):
            data=home(tasks); self.assertEqual(len(days(data,'vacuum')),4); self.assertIn(days(data,'mop')[0],days(data,'vacuum'))

    def test_a_fixed_day_of_the_rarer_task_pulls_the_other_one(self):
        # Mopping only on Saturdays, vacuuming on Monday, Wednesday, Friday and Sunday: one of them moves to Saturday.
        data=home([VACUUM,task('mop',days=[5],same_day=['vacuum'])]); self.assertEqual(days(data,'mop'),[5]); self.assertEqual(len(days(data,'vacuum')),4); self.assertIn(5,days(data,'vacuum'))
        # Twice a week on any day: Saturday is one of them.
        data=home([task('vacuum',count=2),task('mop',days=[5],same_day=['vacuum'])]); self.assertIn(5,days(data,'vacuum')); self.assertEqual(len(set(days(data,'vacuum'))),2)
        # Fixed days of both that never meet: nothing is dropped and nothing is moved.
        data=home([task('vacuum',days=[0,2],count=2),task('mop',days=[5],same_day=['vacuum'])]); self.assertEqual((days(data,'vacuum'),days(data,'mop')),([0,2],[5]))

    def test_monthly_and_after_completion(self):
        for month in range(4,13):
            first=date(2027,month,1); week=planner.monday(first+timedelta(days=9))
            data=home([VACUUM,task('mop',mode='monthly',monthday=10,same_day=['vacuum'])],today=week)
            if days(data,'mop',week): self.assertIn(days(data,'mop',week)[0],days(data,'vacuum',week))
        data=home([VACUUM,task('mop',mode='after',after_every=7,after_unit='days',start_date='2027-03-02',same_day=['vacuum'])]); self.assertEqual(days(data,'mop'),[2])
        data=home([task('vacuum',mode='after',after_every=2,after_unit='days',start_date=MONDAY.isoformat()),task('mop',same_day=['vacuum'])]); self.assertIn(days(data,'mop')[0],[0,2,4,6])

    def test_three_tasks_on_one_day(self):
        data=home([VACUUM,task('dust',same_day=['vacuum']),task('mop',same_day=['vacuum','dust'])]); self.assertEqual(days(data,'dust'),days(data,'mop')); self.assertIn(days(data,'mop')[0],days(data,'vacuum'))

    def test_moving_one_takes_the_other_along(self):
        data=home([task('vacuum',count=2),task('mop',same_day=['vacuum'])]); rows=data['weeks'][MONDAY.isoformat()]
        shared=days(data,'mop')[0]; row=next(r for r in rows if r['task']=='vacuum' and date.fromisoformat(r['date']).weekday()==shared)
        target=next(d for d in range(1,7) if d not in days(data,'vacuum')); planner.edit_occurrence(data,MONDAY,MONDAY,{'action':'move','id':row['id'],'date':(MONDAY+timedelta(days=target)).isoformat()})
        self.assertTrue(planner.ensure(data,MONDAY)); self.assertIn(days(data,'mop')[0],days(data,'vacuum')); self.assertFalse(planner.keep_together(data,MONDAY),'it settles after one step')
        # A day somebody chose for the follower stays.
        mop=next(r for r in rows if r['task']=='mop'); free=next(d for d in range(1,7) if d not in days(data,'vacuum')); planner.edit_occurrence(data,MONDAY,MONDAY,{'action':'move','id':mop['id'],'date':(MONDAY+timedelta(days=free)).isoformat()})
        planner.ensure(data,MONDAY); self.assertEqual(days(data,'mop'),[free])

    def test_vacation_and_people(self):
        people=[person('A',days=[0,1,2,3]),person('B',days=[4,5,6])]; data=planner.initial(); data['people'],data['tasks']=planner.clean(people,[VACUUM,task('mop',same_day=['vacuum'])],MONDAY); planner.ensure(data,MONDAY)
        self.assertTrue(all(r['person'] for r in data['weeks'][MONDAY.isoformat()])); self.assertIn(days(data,'mop')[0],days(data,'vacuum'))

    def test_a_missing_partner_is_forgotten(self):
        _,tasks=planner.clean([person('A')],[task('mop',same_day=['gone'])],MONDAY); self.assertNotIn('same_day',tasks[0])
        for bad in ('vacuum',['mop'],['a','a'],[1]):
            with self.assertRaises(ValueError): planner.clean([person('A')],[task('mop',same_day=bad)],MONDAY)

class Order(unittest.TestCase):
    def test_dust_comes_before_vacuuming(self):
        data=home([task('vacuum',days=[0],depends_on=['dust']),task('dust',days=[0])]); rows=planner.visible_rows(data,data['weeks'][MONDAY.isoformat()])
        self.assertEqual([r['task'] for r in rows],['dust','vacuum']); self.assertEqual(rows[1]['dependency_blockers'],['dust'])
        now=datetime(2027,3,1,10); vacuum=next(r for r in data['weeks'][MONDAY.isoformat()] if r['task']=='vacuum'); dust=next(r for r in data['weeks'][MONDAY.isoformat()] if r['task']=='dust')
        with self.assertRaises(ValueError): planner.complete_checked(data,vacuum,True,now)
        planner.complete_checked(data,dust,True,now); planner.complete_checked(data,vacuum,True,now); self.assertTrue(vacuum['done'])

    def test_nothing_waits_for_something_that_is_not_due(self):
        # Dusting only on Friday: vacuuming on Monday is free, and a skipped dusting does not hold anybody up.
        data=home([task('vacuum',days=[0],depends_on=['dust']),task('dust',days=[4])]); self.assertNotIn('dependency_blockers',planner.visible_rows(data,data['weeks'][MONDAY.isoformat()])[0])
        data=home([task('vacuum',days=[0],depends_on=['dust']),task('dust',days=[0])]); rows=data['weeks'][MONDAY.isoformat()]; next(r for r in rows if r['task']=='dust')['skipped']=True
        self.assertEqual(planner.dependency_blockers(data,next(r for r in rows if r['task']=='vacuum')),[])

    def test_an_open_one_from_sunday_still_counts_on_monday(self):
        data=home([task('vacuum',days=[0],depends_on=['dust']),task('dust',days=[6])]); planner.ensure(data,MONDAY+timedelta(days=7)); row=next(r for r in data['weeks'][(MONDAY+timedelta(days=7)).isoformat()] if r['task']=='vacuum')
        self.assertEqual(planner.dependency_blockers(data,row),['dust'])

    def test_the_first_one_gets_the_earlier_day(self):
        data=home([task('vacuum',depends_on=['dust']),task('dust',days=[3])]); self.assertGreaterEqual(days(data,'vacuum')[0],0)
        data=home([task('dust',days=[3],fixed='A'),task('vacuum',depends_on=['dust'])]); self.assertGreaterEqual(days(data,'vacuum')[0],3)

    def test_deleting_the_first_task_frees_the_second(self):
        data=home([task('vacuum',depends_on=['dust'],same_day=['dust']),task('dust')]); planner.configure(data,data['people'],[t for t in data['tasks'] if t['id']!='dust'],MONDAY)
        self.assertNotIn('depends_on',data['tasks'][0]); self.assertNotIn('same_day',data['tasks'][0])

if __name__=='__main__': unittest.main()
