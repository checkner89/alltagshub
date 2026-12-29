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
        self.assertEqual((after['personal']['total'],after['personal']['tasks']),(60,[{'name':'Dishes','count':60}])); self.assertTrue(after['ready']); self.assertFalse(after['final'],'the last day still belongs to the year')
        # The next year starts at zero, and the old one can still be told apart in January.
        later=yr.year_review(data,date(2027,1,3),'A',household=True); self.assertEqual(later['household'],house); self.assertTrue(later['final']); self.assertEqual(later['years'],[2026])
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
    def test_the_busiest_week_is_only_named_when_there_is_one(self):
        level=household([row(d) for d in days('2026-06-01',14)]); self.assertIsNone(yr.year_review(level,NYE,household=True)['household']['week'])
        front=household([row(d) for d in days('2026-06-01',14)]+[row('2026-06-10','Bins')]); self.assertEqual(yr.year_review(front,NYE,household=True)['household']['week'],{'start':'2026-06-08','count':8})
        # Taking the tick back takes the lead away again.
        front['weeks']['2026-06-08'][-1]['done']=False; self.assertIsNone(yr.year_review(front,NYE,household=True)['household']['week'])
        # A week that started in the old year begins on New Year's Day here.
        turn=household([row(d) for d in days('2027-01-01',3)]+[row('2027-02-02')]); self.assertEqual(yr.year_review(turn,date(2027,12,31),household=True)['household']['week']['start'],'2027-01-01')
    def test_trips_that_are_over_with_name_and_nights_only(self):
        data=household([]); data.setdefault('settings',{})['trips_enabled']=True
        trip=lambda i,title,start,end,**x:{'id':i,'title':title,'place':'Geheimort','start':start,'end':end,'stay':'Haus','code':'0482','people':['A'],**x}
        data['trips']={'rows':[trip('b','Harbour','2026-08-01','2026-08-08'),trip('a','Hills','2026-03-01','2026-03-02'),trip('c','Next year','2026-12-30','2027-01-03'),trip('d','Old','2025-05-01','2025-05-04')],'templates':[]}
        view=yr.year_review(data,NYE,'A',household=True); self.assertEqual(view['trips'],{'count':2,'nights':8,'items':[{'name':'Hills','nights':1},{'name':'Harbour','nights':7}]}); self.assertTrue(view['ready'])
        for hidden in ('Geheimort','0482','Haus'): self.assertNotIn(hidden,json.dumps(view))
        self.assertIsNone(yr.year_review(data,NYE,'A',shared=False)['trips']); data['settings']['trips_enabled']=False; self.assertIsNone(yr.year_review(data,NYE,'A',household=True)['trips'])
    def test_only_three_years_are_kept(self):
        data=household([row(str(y)+'-05-05') for y in range(2022,2028)])
        for key in sorted(data['weeks']): yr.archive_year(data,key)
        self.assertEqual(sorted(data['year_tally']['years']),['2025','2026','2027']); self.assertEqual(len(data['year_tally']['weeks']),3)
    def test_kitchen_shopping_and_car(self):
        data=household([row(d) for d in days('2026-06-01',12)]); data.setdefault('settings',{}).update(vehicles_enabled=True,recipes_enabled=True,meals_enabled=True)
        data['recipes']=[{'id':'r','title':'Pancakes','season_months':[6,7],'cooked_dates':['2026-05-01','2026-06-01','2025-06-01']},{'id':'s','title':'Secret','private':True,'cooked_dates':['2026-05-01']}]
        data['meals']=[{'id':'m'+str(i),'date':d,'slot':'dinner','title':'Soup'} for i,d in enumerate(['2026-01-05','2026-01-06','2025-12-31'])]
        for cents,day in ((1000,'2026-02-01'),(3000,'2026-03-01'),(-500,'2026-03-02'),(999,'2025-12-30')): change_budget(data,{'action':'shopping_spend_add','cents':cents,'date':day,'note':'Market'},NYE)
        data['vehicle_fuelings']=[]
        view=yr.year_review(data,NYE,'A',household=True)
        self.assertEqual(view['kitchen'],{'planned_days':2,'cooked':2,'recipes':1,'season':1,'top':{'name':'Pancakes','count':2},'others':[]})
        self.assertEqual((view['shopping']['count'],view['shopping']['cents'],view['shopping']['store']),(2,3500,{'name':'Market','count':2}))
        self.assertIsNone(view['vehicles'])
        for part in ('kitchen','shopping','vehicles'): self.assertIsNone(yr.year_review(data,NYE,'A',shared=False)[part])
        data['settings'].update(shopping_enabled=False,recipes_enabled=False,meals_enabled=False); view=yr.year_review(data,NYE,'A',household=True); self.assertIsNone(view['kitchen']); self.assertIsNone(view['shopping'])
    def test_months_tell_their_best_days(self):
        data=household([row(d) for d in ('2026-06-01','2026-06-02','2026-06-03','2026-07-01')]+[row(d,'Bins','B') for d in ('2026-06-01','2026-06-03')]); house=yr.year_review(data,NYE,'A',household=True)['household']
        self.assertEqual(house['detail'][5],{'peak':2,'days':[1,3],'several':2}); self.assertEqual(house['detail'][6],{'peak':1,'days':[],'several':0}); self.assertEqual(house['detail'][0]['peak'],0)
    def test_an_average_needs_enough_time_and_every_name(self):
        data=household([row(d) for d in days('2026-01-01',300)]+[row(d,'Bins','B') for d in days('2026-01-01',30)]+[row(d,'Bath') for d in days('2026-01-01',20)]); house=yr.year_review(data,NYE,'A',household=True)['household']
        self.assertEqual((house['weekly'],house['share']),(7,100)); self.assertEqual(yr.year_review(household([row(d) for d in days('2026-12-01',20)]),NYE,'A',household=True)['household']['weekly'],0)
    def test_every_area_opens_the_look_back_by_itself(self):
        data=household([]); data.setdefault('settings',{}).update(meals_enabled=True); self.assertEqual([yr.year_review(data,NYE,'A',household=True)[k] for k in ('ready','preview')],[False,False])
        data['meals']=[{'id':'m'+str(i),'date':d,'slot':'dinner','title':'Soup'} for i,d in enumerate(days('2026-03-01',250))]; view=yr.year_review(data,NYE,'A',household=True)
        self.assertTrue(view['ready']); self.assertEqual((view['household']['total'],view['kitchen']['planned_days']),(0,250))
        data['meals']=data['meals'][:2]; view=yr.year_review(data,NYE,'A',household=True); self.assertEqual((view['ready'],view['preview']),(False,True))
    def test_the_distance_stays_within_the_year_and_each_car_counts_for_itself(self):
        data=household([]); data.setdefault('settings',{}).update(vehicles_enabled=True); data['vehicles']=[{'id':'a','name':'Van'},{'id':'b','name':'City'}]
        stop=lambda v,d,o:{'vehicle':v,'date':d,'odometer':o,'price_cents':5000}
        data['fuelings']=[stop('a','2026-03-01',1000),stop('a','2027-01-02',12000)]; view=yr.year_review(data,date(2027,12,31),'A',household=True)['vehicles']
        self.assertEqual((view['km'],view['stops']),(0,1))
        data['fuelings']+=[stop('a','2027-06-01',15000),stop('b','2027-02-01',500),stop('b','2027-02-20',900)]; view=yr.year_review(data,date(2027,12,31),'A',household=True)['vehicles']
        self.assertEqual((view['km'],view['stops'],view['cars'][0]),(3400,4,{'name':'Van','stops':2,'cents':10000,'km':3000,'from':'2027-01-02','to':'2027-06-01'}))
        data['vehicles'][1]['readings']=[{'id':'r','date':'2027-03-01','odometer':1000}]; self.assertEqual(yr.year_review(data,date(2027,12,31),'A',household=True)['vehicles']['cars'][1]['km'],500)
    def test_older_years_stay_readable(self):
        data=household([row(d) for y in (2024,2025,2026) for d in days(str(y)+'-05-01',12)]); ask=lambda today,**kw:yr.year_review(data,today,'A',household=True,**kw)
        self.assertEqual(ask(date(2026,8,1))['years'],[2025,2024]); self.assertEqual(ask(NYE)['years'],[2026,2025,2024]); self.assertEqual(ask(date(2026,8,1),year=2025)['household']['total'],12)
        for bad in (2023,2027,'2025',True):
            with self.assertRaises(ValueError): ask(NYE,year=bad)
    def test_ticked_items_count_once_and_can_be_taken_back(self):
        from household_test.shopping import change_shopping as change
        data=household([]); change(data,{'action':'shopping_add','name':'Milk'},NYE); item=data['shopping'][0]['id']; tick=lambda v,day=NYE:change(data,{'action':'shopping_toggle','id':item,'done':v},day); count=lambda y='2026':data['year_counts']['years'].get(y,{}).get('ticked',0)
        tick(True); tick(True); self.assertEqual(count(),1); tick(False); self.assertEqual(count(),0); tick(True); tick(False,date(2027,1,1)); self.assertEqual((count(),count('2027')),(0,0)); tick(True,date(2027,1,1)); self.assertEqual((count(),count('2027')),(0,1))
        change(data,{'action':'shopping_clear','confirmation':'CLEAR_COMPLETED'},NYE); self.assertEqual(count('2027'),1,'clearing the list does not undo the shopping'); view=yr.year_review(data,date(2027,1,1),'A',household=True,year=2026); self.assertIsNone(view['shopping'])
    def test_restocks_upkeep_and_bookings(self):
        from datetime import datetime
        from household_test.maintenance import change_maintenance
        from household_test import living
        data=household([]); data.setdefault('settings',{}).update(pantry_enabled=True,maintenance_enabled=True,booking_enabled=True)
        yr.note_restock(data,{'name':'Oats'},date(2026,12,1))
        yr.note_restock(data,{'name':'Oats'},date(2026,12,1)); yr.note_restock(data,{'name':'oats '},date(2026,12,9)); yr.note_restock(data,{'name':'Secret','owner':'A'},NYE); self.assertNotIn('Secret',json.dumps(data['year_counts']))
        shop=yr.year_review(data,NYE,'A',household=True)['shopping']; self.assertEqual((shop['restocks'],shop['restock'],shop['since']),(3,{'name':'oats ','count':2},'2026-12-01'))
        change_maintenance(data,{'action':'maintenance_add','name':'Filter','category':'filter','unit':'months','interval':3,'due':'2026-03-01','room_id':'','entity':'','note':''},date(2026,3,1)); item=data['maintenance'][0]
        for day in ('2026-03-01','2026-06-01','2026-09-01'): change_maintenance(data,{'action':'maintenance_complete','id':item['id'],'version':item['version'],'completed_on':day},NYE)
        self.assertEqual(yr.year_review(data,NYE,'A',household=True)['care']['items'],[{'name':'Filter','count':3}])
        change_maintenance(data,{'action':'maintenance_delete','id':item['id'],'version':item['version'],'confirmation':'DELETE'},NYE); self.assertEqual(yr.year_review(data,NYE,'A',household=True)['care']['done'],3)
        data['bookings']={'places':[{'id':'p','name':'Washer','icon':'laundry','max_hours':0,'note':''}],'rows':[{'id':str(i),'place':'p','person':'A','start':s,'end':e,'note':'','remind':0,'by':'u','sent':False} for i,(s,e) in enumerate((('2026-02-01T10:00','2026-02-01T11:00'),('2026-12-31T08:00','2026-12-31T09:00'),('2026-12-31T20:00','2026-12-31T21:00')))]}
        view=lambda:yr.year_review(data,NYE,'A',household=True,now=datetime(2026,12,31,12))['care']['bookings']; self.assertEqual(view(),2,'one is still to come')
        living.change_bookings(data,{'action':'booking_place_save','name':'Bath','icon':'bath','max_hours':0,'note':''},datetime(2026,12,31,12),'u','A','A',{},True); self.assertEqual(len(data['bookings']['rows']),2); self.assertEqual(view(),2)
        kept=backup.validated(json.loads(json.dumps(backup.export_data(data,'all'))),'all',planner.initial(),NYE); self.assertEqual(kept['year_counts'],data['year_counts'])
        for path,value in ((('start',),'x'),(('open',),[]),(('years','2026','ticked'),-1),(('years','2026','care'),{'x':['x']})):
            bad=deepcopy(data['year_counts']); node=bad
            for k in path[:-1]: node=node[k]
            node[path[-1]]=value
            with self.assertRaises(ValueError): yr.clean_year_counts(bad)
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
