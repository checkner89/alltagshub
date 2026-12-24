"""Look back on the year: counts survive the clean-up of old weeks and nobody sees what is not theirs."""
import json
import unittest
from copy import deepcopy
from datetime import date,timedelta

from test_intelligent_household import person,planner
from household_test import year_review as yr,backup,access_policy as policy
from household_test.shopping_budget import change_budget

NYE=date(2026,12,31)

def row(day,name='Dishes',who='A',**extra):
    return {'id':name+day+who+str(extra.get('n','')),'task':name.lower(),'name':name,'date':day,'person':who,'person_name':who,'minutes':10,'done':True,'skipped':False,'completed_at':day+'T18:00:00+01:00',**extra}

def household(rows,today=NYE):
    data=planner.initial(); data['people'],data['tasks']=planner.clean([person('A'),person('B')],[],today)
    for r in rows: data['weeks'].setdefault(planner.monday(date.fromisoformat(r['date'])).isoformat(),[]).append(r)
    return data

def days(start,count,step=1): return [(date.fromisoformat(start)+timedelta(days=i*step)).isoformat() for i in range(count)]

class YearReview(unittest.TestCase):
    def test_the_year_changes_by_itself(self):
        self.assertEqual([yr.review_year(d) for d in (date(2026,12,31),date(2027,1,6),date(2027,12,31),date(2028,1,1))],[2026,2026,2027,2027])
    def test_counts_survive_the_clean_up_of_old_weeks(self):
        data=household([row(d) for d in days('2026-02-02',60)]+[row(d,'Bins','B') for d in days('2026-03-02',20,2)]+[row('2026-02-10','Bins','B',one_time=True,n=1)])
        before=yr.year_review(data,NYE,'A',household=True)
        self.assertTrue(planner.ensure(data,NYE)); self.assertFalse([k for k in data['weeks'] if k<'2026-06'])
        after=yr.year_review(data,NYE,'A',household=True)
        self.assertEqual(after,before); house=after['household']
        self.assertEqual((house['total'],house['tasks'],house['since'],house['first']),(81,[{'name':'Dishes','count':60},{'name':'Bins','count':20}],'','2026-02-02'))
        self.assertEqual(sum(house['months']),81); self.assertEqual(house['best']['count'],2)
        self.assertEqual((after['personal']['total'],after['personal']['tasks']),(60,[{'name':'Dishes','count':60}])); self.assertTrue(after['ready'] and after['final'])
        # The next year starts at zero, and the old one can still be told apart in January.
        self.assertEqual(yr.year_review(data,date(2027,1,3),'A',household=True)['household'],house)
        self.assertFalse(yr.year_review(data,date(2027,12,31),'A',household=True)['ready'])
    def test_weeks_cleared_before_the_tally_count_without_names(self):
        data=household([row(d) for d in days('2026-11-02',12)])
        data['xp_archive']={'2026-03-02':{'A':{'xp':4,'completed':4,'completion_days':{'2026-03-03':3}},'B':{'xp':2,'completed':2}},'2025-12-29':{'A':{'xp':9,'completed':3,'completion_days':{'2025-12-30':2,'2026-01-01':1}}},'2026-11-02':{'A':{'xp':9,'completed':9}}}
        view=yr.year_review(data,NYE,'B',household=True); house=view['household']
        self.assertEqual(house['total'],12+6+1); self.assertEqual(house['months'][:3],[1,0,6]); self.assertEqual(house['since'],'2026-03-09'); self.assertEqual(house['first'],'2026-01-01')
        self.assertEqual(house['best'],{'date':'2026-03-03','count':3}); self.assertEqual(house['tasks'],[{'name':'Dishes','count':12}]); self.assertEqual(view['personal']['total'],2)
    def test_private_skipped_open_and_double_rows_stay_out(self):
        good=[row(d) for d in days('2026-06-01',10)]
        data=household(good+[dict(good[0]),row('2026-06-02','Gift',private=True),row('2026-06-02','Doctor',visibility='confidential'),row('2026-06-02','Skip',skipped=True),row('2026-06-02','Open',done=False)])
        planner.ensure(data,NYE); view=yr.year_review(data,NYE,household=True)
        self.assertEqual(view['household']['total'],10); self.assertNotIn('Gift',json.dumps([view,data['year_tally']])); self.assertNotIn('Doctor',json.dumps([view,data['year_tally']])); self.assertIsNone(view['personal'])
    def test_who_did_it_gets_the_credit_and_a_new_year_splits_the_week(self):
        data=household([row(d,who='A',done_by='B') for d in days('2026-12-28',7)]); 
        self.assertEqual(yr.year_review(data,NYE,'B')['personal']['total'],4); self.assertEqual(yr.year_review(data,NYE,'A')['personal']['total'],0)
        yr.archive_year(data,'2026-12-28'); once=deepcopy(data['year_tally']); yr.archive_year(data,'2026-12-28'); self.assertEqual(data['year_tally'],once)
        self.assertEqual({k:sum(v['days'].values()) for k,v in once['years'].items()},{'2026':4,'2027':3})
    def test_only_three_years_are_kept(self):
        data=household([row(str(y)+'-05-05') for y in range(2022,2028)])
        for key in sorted(data['weeks']): yr.archive_year(data,key)
        self.assertEqual(sorted(data['year_tally']['years']),['2025','2026','2027']); self.assertEqual(len(data['year_tally']['weeks']),3)
    def test_kitchen_shopping_and_car(self):
        data=household([row(d) for d in days('2026-06-01',12)]); data.setdefault('settings',{}).update(vehicles_enabled=True,recipes_enabled=True,meals_enabled=True)
        data['recipes']=[{'id':'r','title':'Pancakes','cooked_dates':['2026-05-01','2026-06-01','2025-06-01']},{'id':'s','title':'Secret','private':True,'cooked_dates':['2026-05-01']}]
        data['meals']=[{'id':'m'+str(i),'date':d,'slot':'dinner','title':'Soup'} for i,d in enumerate(['2026-01-05','2026-01-06','2025-12-31'])]
        for cents,day in ((1000,'2026-02-01'),(3000,'2026-03-01'),(-500,'2026-03-02'),(999,'2025-12-30')): change_budget(data,{'action':'shopping_spend_add','cents':cents,'date':day,'note':'Market'},NYE)
        data['vehicle_fuelings']=[]
        view=yr.year_review(data,NYE,'A',household=True)
        self.assertEqual(view['kitchen'],{'planned_days':2,'cooked':2,'recipes':1,'top':{'name':'Pancakes','count':2}})
        self.assertEqual((view['shopping']['count'],view['shopping']['cents'],view['shopping']['store']),(2,3500,{'name':'Market','count':2}))
        self.assertIsNone(view['vehicles'])
        for part in ('kitchen','shopping','vehicles'): self.assertIsNone(yr.year_review(data,NYE,'A',shared=False)[part])
        data['settings'].update(shopping_enabled=False,recipes_enabled=False,meals_enabled=False); view=yr.year_review(data,NYE,'A',household=True); self.assertIsNone(view['kitchen']); self.assertIsNone(view['shopping'])
    def test_a_child_may_ask_for_the_look_back_only(self):
        child={'role':'child'}
        self.assertTrue(policy.can_endpoint(child,'home',{'action':'year_review'}))
        for action in ('tomorrow','points_read','celebrate_test',None): self.assertFalse(policy.can_endpoint(child,'home',{'action':action}))
        for role in ('guest','kiosk','display','blocked'): self.assertFalse(policy.can_endpoint({'role':role},'home',{'action':'year_review'}))
    def test_backup_keeps_the_tally_and_refuses_a_broken_one(self):
        data=household([row(d) for d in days('2026-06-01',10)]); planner.ensure(data,NYE); tally=data['year_tally']
        self.assertEqual(backup.export_data(data,'all')['year_tally'],tally); self.assertEqual(yr.clean_year_tally(json.loads(json.dumps(tally))),tally)
        self.assertEqual(backup.validated(json.loads(json.dumps(backup.export_data(data,'all'))),'all',planner.initial(),NYE)['year_tally'],tally)
        for path,value in ((('weeks',),['x']),(('years','2026','days'),{'2025-01-01':1}),(('years','2026','people','A','tasks','dishes'),['',1]),(('years','2026','people','A','days'),{'2026-01-01':0}),(('years',),[]) ):
            bad=deepcopy(tally); node=bad
            for k in path[:-1]: node=node[k]
            node[path[-1]]=value
            with self.assertRaises(ValueError): yr.clean_year_tally(bad)

if __name__=='__main__': unittest.main()
