import importlib.util
from pathlib import Path
from datetime import date,timedelta
import unittest

import sys, types
package=types.ModuleType('household_test')
package.__path__=[str(Path(__file__).resolve().parents[1]/'custom_components/haushalt_planer')]
sys.modules['household_test']=package
spec=importlib.util.spec_from_file_location('household_test.planner',Path(package.__path__[0])/'planner.py')
planner=importlib.util.module_from_spec(spec)
spec.loader.exec_module(planner)

class PlannerTests(unittest.TestCase):
    def setUp(self):
        self.week=date(2026,11,30)
        self.data=planner.initial()
        self.data['people'],self.data['tasks']=planner.clean(
            [{'id':'a','name':'A','days':list(range(7))},{'id':'b','name':'B','days':list(range(7))}],
            [{'id':'t','name':'Reinigung','minutes':20,'count':2,'days':list(range(7)),'fixed':''}],self.week)


    def test_calendar_day_intervals_survive_week_and_year_boundaries(self):
        start=date(2026,12,30)
        task=dict(self.data['tasks'][0],mode='daily',start_date=start.isoformat(),every=2)
        _,self.data['tasks']=planner.clean(self.data['people'],[task],self.week)
        rows=[row for i in range(2) for row in planner.generate(self.data,planner.monday(start)+timedelta(weeks=i))]
        self.assertEqual(sorted(row['date'] for row in rows),[(start+timedelta(days=i)).isoformat() for i in range(0,12,2)])
        task['days']=[0,1,2,3,4]
        self.assertEqual(planner.schedule(task,date(2027,1,4)),([1,3],2))
        with self.assertRaises(ValueError):
            planner.clean(self.data['people'],[dict(task,every=7,days=[0])],self.week)

    def test_every_other_week_is_independent_of_count(self):
        task=dict(self.data['tasks'][0],mode='weekly',start_date='2026-12-02',every=2,count=1,days=[0,2])
        _,tasks=planner.clean(self.data['people'],[task],self.week)
        self.assertEqual([planner.schedule(tasks[0],self.week+timedelta(weeks=i)) for i in range(3)],
                         [([2],1),([],0),([0,2],1)])

    def test_absence_preview_is_read_only_across_cached_weeks(self):
        from copy import deepcopy
        for offset in (0,7,14):
            week=self.week+timedelta(days=offset)
            self.data['weeks'][week.isoformat()]=planner.generate(self.data,week)
        before=deepcopy(self.data)
        result=planner.preview_absence(self.data,'2026-12-07','2026-12-20',self.week)
        self.assertEqual(self.data,before)
        self.assertGreater(result['total'],0)
        self.assertTrue(any(c['before'] and c['before']['date']>='2026-12-14' for c in result['changes']))
        self.assertFalse(any(c['after'] and '2026-12-07'<=c['after']['date']<='2026-12-20' for c in result['changes']))
        with self.assertRaises(ValueError):
            planner.preview_absence(self.data,'2026-12-20','2026-12-07',self.week)
        self.assertEqual(self.data,before)

    def test_absence_preview_rejects_unknown_person(self):
        from copy import deepcopy
        before=deepcopy(self.data)
        with self.assertRaises(ValueError):
            planner.preview_absence(self.data,'2026-12-01','2026-12-03',self.week,'unknown')
        self.assertEqual(self.data,before)

    def test_family_absence_recovery_idempotent(self):
        start,end='2026-12-01','2026-12-03'
        self.assertTrue(planner.add_family_absence(self.data,start,end,self.week))
        self.assertFalse(planner.add_family_absence(self.data,start,end,self.week))
        self.assertTrue(planner.on_vacation(self.data,date(2026,12,2)))
        self.assertFalse(planner.on_vacation(self.data,date(2026,12,4)))
        self.assertTrue(all(not p['absences'] for p in self.data['people']))
        with self.assertRaises(ValueError):
            planner.add_family_absence(self.data,end,start,self.week)

    def test_overdue_recovery_keeps_history(self):
        planner.ensure(self.data,self.week)
        row=self.data['weeks'][self.week.isoformat()][0]
        tomorrow=date.fromisoformat(row['date'])+timedelta(days=1)
        self.assertIn(row,planner.overdue_tasks(self.data,tomorrow))
        self.assertFalse(planner.recover_overdue(self.data,tomorrow,{'id':row['id'],'action':'keep'}))
        self.assertTrue(planner.recover_overdue(self.data,tomorrow,{'id':row['id'],'action':'skip'}))
        self.assertTrue(row['skipped'])
        self.assertNotIn(row,planner.overdue_tasks(self.data,tomorrow))
        self.assertIn(row,self.data['weeks'][self.week.isoformat()])

    def test_overdue_move_respects_capacity_and_preserves_identity(self):
        planner.ensure(self.data,self.week)
        rows=self.data['weeks'][self.week.isoformat()]
        row=rows[0]
        original=row['date']
        identity=row['id']
        tomorrow=date.fromisoformat(original)+timedelta(days=1)
        self.assertTrue(planner.recover_overdue(self.data,tomorrow,{'id':identity,'action':'move'}))
        self.assertEqual(row['id'],identity)
        self.assertEqual(row['original_due_date'],original)
        self.assertGreaterEqual(row['date'],tomorrow.isoformat())
        self.assertEqual(sum(r['id']==identity for rs in self.data['weeks'].values() for r in rs),1)

    def test_overdue_recovery_retains_open_row_during_family_vacation(self):
        planner.ensure(self.data,self.week)
        row=self.data['weeks'][self.week.isoformat()][0]
        tomorrow=date.fromisoformat(row['date'])+timedelta(days=1)
        self.data['settings']={'vacations':[{'start':tomorrow.isoformat(),'end':(self.week+timedelta(days=6)).isoformat()}]}
        with self.assertRaises(ValueError):
            planner.recover_overdue(self.data,tomorrow,{'id':row['id'],'action':'redistribute'})
        self.assertIn(row,planner.overdue_tasks(self.data,tomorrow))
        self.assertFalse(planner.closed(row))

    def test_due_again_replaces_the_older_open_occurrence(self):
        task=dict(self.data['tasks'][0],id='stairs',mode='daily',every=1,days=list(range(7)),count=7)
        def row(day,task='stairs',**extra): return {'id':f'{task}:{day}','task':task,'name':'Treppe','date':(self.week+timedelta(days=day)).isoformat(),'person':'','minutes':5,'done':False,**extra}
        once=dict(task,id='once',mode='once',due_date=self.week.isoformat()); event=dict(task,id='event',event_only=True)
        rows=[row(-3),row(0),row(1),row(2),row(3),row(0,'once',one_time=True),row(0,'event'),row(1,'event')]
        self.data['tasks']=[task,once,event]; self.data['weeks']={self.week.isoformat():rows}
        today=self.week+timedelta(days=2)
        self.assertTrue(planner.drop_superseded(self.data,today))
        self.assertEqual([r['id'] for r in rows if r.get('skipped')],['stairs:-3','stairs:0','stairs:1'])
        self.assertEqual([r['id'] for r in planner.overdue_tasks(self.data,today)],['event:0','once:0','event:1'])
        self.assertFalse(planner.drop_superseded(self.data,today))
        # A reactivated occurrence stays, and one that waits for approval is never dropped.
        rows[1]['skipped']=False; rows[2].update(skipped=False,superseded=False,review_pending=True)
        self.assertFalse(planner.drop_superseded(self.data,today)); self.assertFalse(rows[1]['skipped'] or rows[2]['skipped'])
        # Not due again yet, or the next one was skipped on purpose: the open one stays.
        for after in ([row(3)],[row(2,skipped=True)]):
            self.data['weeks']={self.week.isoformat():[row(1),*after]}
            self.assertFalse(planner.drop_superseded(self.data,today))
        # The planner does it by itself, also across weeks.
        self.data['weeks']={(self.week-timedelta(days=7)).isoformat():[row(-1)],self.week.isoformat():[row(0),row(1)]}
        planner.ensure(self.data,self.week); self.assertTrue(self.data['weeks'][(self.week-timedelta(days=7)).isoformat()][0]['skipped'])

    def test_seasonal_greetings_are_on_until_switched_off(self):
        self.assertTrue(planner.preferences({})['seasonal_greetings'])
        self.assertFalse(planner.clean_preferences({'seasonal_greetings':False})['seasonal_greetings'])
        with self.assertRaises(ValueError): planner.clean_preferences({'seasonal_greetings':'no'})

    def test_overdue_policy_validation(self):
        task={**self.data['tasks'][0],'overdue_policy':'skip'}
        _,tasks=planner.clean(self.data['people'],[task],self.week)
        self.assertEqual(tasks[0]['overdue_policy'],'skip')
        with self.assertRaises(ValueError):
            planner.clean(self.data['people'],[{**task,'overdue_policy':'unknown'}],self.week)

    def test_recipe_categories_across_all_pages(self):
        from household_test.recipe_library import recipe_page
        from household_test.recipes import clean_recipe
        items=[{"id":str(i),**clean_recipe({"title":f"Soup {i:02}","ingredients":"Carrot","categories":["Lunch" if i<25 else "Dinner"],"favorite":i%2==0})} for i in range(50)]
        first=recipe_page(items,None)
        self.assertEqual(first["total"],50)
        self.assertEqual(set(first["categories"]),{"Lunch","Dinner"})
        result=recipe_page(items,None,category="Dinner")
        self.assertEqual(result["total"],25)
        self.assertTrue(all(x["categories"]==["Dinner"] for x in result["items"]))
        self.assertEqual(len(recipe_page(items,None,category="Dinner",page=1)["items"]),1)
        self.assertEqual(recipe_page(items,None,query="Carrot",favorites=True,category="Lunch")["total"],13)
        with self.assertRaises(ValueError): recipe_page(items,None,category=["Lunch"])

    def test_ai_provider_preferences_are_validated_and_not_imported_from_backups(self):
        from household_test.backup import export_data,validated
        prefs=planner.clean_preferences({'ai_enabled':True,'ai_text_entity':'ai_task.text','ai_image_entity':'ai_task.image'})
        self.assertEqual(prefs['ai_text_entity'],'ai_task.text')
        self.assertEqual(prefs['ai_image_entity'],'ai_task.image')
        for bad in (True,123,'calendar.other','ai_task.x/y'):
            with self.assertRaises(ValueError): planner.clean_preferences({'ai_text_entity':bad})
        prefs=planner.clean_preferences({'holiday_region':'DE-NW','holiday_school':True,'holiday_public':False})
        self.assertEqual((prefs['holiday_region'],prefs['holiday_school'],prefs['holiday_public']),('DE-NW',True,False))
        self.assertFalse(planner.clean_preferences({'holiday_region':'','holiday_school':True})['holiday_school'])
        for bad in ('DE-XX','https://example.com',3):
            with self.assertRaises(ValueError): planner.clean_preferences({'holiday_region':bad})
        planner.ensure(self.data,self.week)
        self.data['settings']=prefs
        data=export_data(self.data,'all')
        self.assertNotIn('ai_text_entity',data['settings'])
        self.assertNotIn('ai_image_entity',data['settings'])
        current=planner.initial()
        current['settings']={'ai_enabled':True,'ai_text_entity':'ai_task.current'}
        restored=validated(data,'all',current,self.week)
        self.assertEqual(planner.preferences(restored)['ai_text_entity'],'ai_task.current')
        self.assertEqual(planner.preferences(restored)['ai_image_entity'],'')

    def test_pre_ai_backup_does_not_enable_ai_or_lose_existing_rows(self):
        from household_test.backup import export_data,validated
        planner.ensure(self.data,self.week)
        self.data['settings']={"family_enabled":True,"finance_enabled":True,"ai_enabled":False,"shopping_enabled":True}
        legacy=export_data(self.data,'all')
        legacy.get('settings',{}).pop('ai_enabled',None)
        current=planner.initial()
        current['settings']={"ai_enabled":False,"family_enabled":True,"finance_enabled":True}
        restored=validated(legacy,'all',current,self.week)
        self.assertEqual(restored['weeks'],self.data['weeks'])
        self.assertFalse(planner.preferences(restored)['ai_enabled'])
        self.assertTrue(planner.preferences(restored)['family_enabled'])
        self.assertTrue(planner.preferences(restored)['finance_enabled'])

    def test_repeat_after_completion_186(self):
        from datetime import datetime
        people=[{'id':'a','name':'A','days':list(range(7))}]
        task={'id':'f','name':'Filter','minutes':10,'days':list(range(7)),'fixed':'','mode':'after','after_every':10,'after_unit':'days','start_date':'2026-12-01'}
        self.data['people'],self.data['tasks']=planner.clean(people,[task],self.week)
        self.assertEqual(self.data['tasks'][0]['after_unit'],'days')
        with self.assertRaises(ValueError): planner.clean(people,[{**task,'after_unit':'invalid'}],self.week)
        # First occurrence on the start date, exactly one per week.
        self.data['weeks']={}
        planner.ensure(self.data,date(2026,11,30))
        rows=self.data['weeks']['2026-11-30']
        self.assertEqual([r['date'] for r in rows],['2026-12-01'])
        # Completed late on 3 December: next one is ten days after the completion, not after the plan date.
        planner.toggle_done(rows[0],True,datetime(2026,12,3,18,0))
        self.assertEqual(planner.after_due(self.data,self.data['tasks'][0]),date(2026,12,13))
        self.assertFalse(planner.ensure_after(self.data,date(2026,12,3)))
        preview=planner.generate(self.data,date(2026,12,7))
        self.assertEqual([r['date'] for r in preview],['2026-12-13'])
        self.assertEqual(planner.generate(self.data,date(2026,12,14)),[])
        # Short intervals land in the same week right after completion.
        self.data['tasks'][0]['after_every']=2
        self.assertTrue(planner.ensure_after(self.data,date(2026,12,3)))
        follow=[r for r in self.data['weeks']['2026-11-30'] if r.get('after_next')]
        self.assertEqual([r['date'] for r in follow],['2026-12-05'])
        # Reopening the completed occurrence removes the planned follow-up again.
        planner.toggle_done(rows[0],False,datetime(2026,12,3,19,0))
        self.assertTrue(planner.ensure_after(self.data,date(2026,12,3)))
        self.assertEqual([r for r in self.data['weeks']['2026-11-30'] if r.get('after_next')],[])
        # An overdue open occurrence blocks new planning in later weeks.
        self.assertEqual(planner.generate(self.data,date(2026,12,7),[],date(2026,12,7)),[])

    def test_task_done_over_several_days_counts_from_its_start(self):
        from datetime import datetime
        people=[{'id':'a','name':'A','days':list(range(7))}]
        task={'id':'b','name':'Bathroom','minutes':30,'days':list(range(7)),'fixed':'','mode':'after','after_every':7,'after_unit':'days','start_date':'2026-11-30','checklist':['Shower','Mirror']}
        def finished(first,last,**extra):
            data={**planner.initial(),'weeks':{}}
            data['people'],data['tasks']=planner.clean(people,[{**task,**extra}],self.week)
            planner.ensure(data,date(2026,11,30)); row=data['weeks']['2026-11-30'][0]
            planner.toggle_checklist(row,'Shower',True,first); planner.toggle_checklist(row,'Mirror',True,last)
            planner.toggle_done(row,True,datetime(last.year,last.month,last.day,18),data)
            return data,row
        # Started on Monday, mirror on Friday: due again next Monday.
        data,row=finished(date(2026,11,30),date(2026,12,4))
        self.assertEqual(row['checklist_days'],{'Shower':'2026-11-30','Mirror':'2026-12-04'})
        self.assertEqual(planner.after_due(data,data['tasks'][0]),date(2026,12,7))
        # The household can choose the completion instead.
        data,_=finished(date(2026,11,30),date(2026,12,4),count_from='done')
        self.assertEqual(planner.after_due(data,data['tasks'][0]),date(2026,12,11))
        # Finished later than a whole interval: never due again on the same day or in the past.
        data,_=finished(date(2026,11,30),date(2026,12,10))
        self.assertEqual(planner.after_due(data,data['tasks'][0]),date(2026,12,11))
        # Nothing ticked, or a tick that was taken back: the completion counts as before.
        data,row=finished(date(2026,12,4),date(2026,12,4))
        planner.toggle_done(row,False,datetime(2026,12,4,19),data)
        planner.toggle_checklist(row,'Shower',False,date(2026,12,4)); planner.toggle_checklist(row,'Mirror',False,date(2026,12,4))
        self.assertNotIn('checklist_days',row)
        planner.toggle_done(row,True,datetime(2026,12,5,9),data)
        self.assertEqual(planner.after_due(data,data['tasks'][0]),date(2026,12,12))
        with self.assertRaises(ValueError): planner.clean(people,[{**task,'count_from':'middle'}],self.week)
        self.assertNotIn('count_from',planner.clean(people,[{**task,'checklist':[],'count_from':'done'}],self.week)[1][0])

    def test_minimum_gap_counts_from_the_start_too(self):
        from datetime import datetime
        people=[{'id':'a','name':'A','days':list(range(7))}]
        task={'id':'b','name':'Bathroom','minutes':30,'days':list(range(7)),'count':7,'fixed':'','mode':'daily','min_gap_days':5,'checklist':['Shower','Mirror']}
        for choice,skipped in ((None,['02','03','04']),('done',['02','03','04','05','06'])):
            data={**planner.initial(),'weeks':{}}
            data['people'],data['tasks']=planner.clean(people,[{**task,**({'count_from':choice} if choice else {})}],self.week)
            planner.ensure(data,date(2026,11,30)); rows=data['weeks']['2026-11-30']; first=rows[0]
            planner.toggle_checklist(first,'Shower',True,date(2026,11,30))
            planner.toggle_done(first,True,datetime(2026,12,2,18),data)
            self.assertEqual([r['date'][-2:] for r in rows if r.get('skipped') and r['date']>'2026-12-01'],skipped,choice)

    def test_open_points_show_when_they_were_done_after_the_last_start(self):
        from datetime import datetime
        people=[{'id':'a','name':'A','days':list(range(7))}]
        task={'id':'b','name':'Bathroom','minutes':30,'days':list(range(7)),'fixed':'','mode':'after','after_every':7,'after_unit':'days','start_date':'2026-11-30','checklist':['Shower','Mirror']}
        data={**planner.initial(),'weeks':{}}
        data['people'],data['tasks']=planner.clean(people,[task],self.week)
        planner.ensure(data,date(2026,11,30)); row=data['weeks']['2026-11-30'][0]
        planner.toggle_checklist(row,'Shower',True,date(2026,11,30)); planner.toggle_checklist(row,'Mirror',True,date(2026,12,4))
        planner.toggle_done(row,True,datetime(2026,12,4,18),data)
        self.assertEqual(planner.recent_points(data),{'b':{'Mirror':'2026-12-04'}})
        planner.ensure(data,date(2026,12,7)); follow=data['weeks']['2026-12-07']
        self.assertEqual([r['date'] for r in follow],['2026-12-07'])
        shown=planner.with_recent_points(follow,planner.recent_points(data))[0]
        self.assertEqual(shown['checklist_recent'],{'Mirror':'2026-12-04'}); self.assertNotIn('checklist_recent',follow[0])
        # Ticked points need no hint, and a replan keeps the day.
        planner.toggle_checklist(follow[0],'Mirror',True,date(2026,12,7))
        self.assertNotIn('checklist_recent',planner.with_recent_points(follow,planner.recent_points(data))[0])
        self.assertEqual(planner.checklist_fields(data['tasks'][0],follow[0])['checklist_days'],{'Mirror':'2026-12-07'})

    def test_repeat_after_completion_months_clamp(self):
        self.assertEqual(planner.add_interval(date(2026,1,31),1,'months'),date(2026,2,28))
        self.assertEqual(planner.add_interval(date(2026,11,15),3,'months'),date(2027,2,15))
        self.assertEqual(planner.add_interval(date(2026,12,1),2,'weeks'),date(2026,12,15))

    def test_calendar_recurrence_intervals(self):
        people=[{'id':'a','name':'A','days':list(range(7))}]
        for unit,every,months in [('months',2,2),('quarters',2,6),('years',2,24)]:
            task={'id':'f','name':'Filter','minutes':10,'days':list(range(7)),'fixed':'','mode':'monthly','every':every,'monthly_unit':unit,'monthday':31,'start_date':'2027-01-01'}
            self.data['people'],self.data['tasks']=planner.clean(people,[task],self.week)
            t=self.data['tasks'][0]
            self.assertEqual(t['monthly_unit'],unit)
            self.assertEqual(t['every'],every)
            self.assertEqual(planner.monthly_dates(self.data,2027,1)['f'],date(2027,1,31))
            self.assertEqual(planner.monthly_dates(self.data,2027,2),{})
            target=planner.add_interval(date(2027,1,31),months,'months')
            self.assertEqual(planner.monthly_dates(self.data,target.year,target.month)['f'],target)
            self.assertEqual(planner.schedule(t,planner.monday(target)),([target.weekday()],1))
        self.assertEqual(planner.add_interval(date(2028,2,29),1,'years'),date(2029,2,28))
        self.assertEqual(planner.add_interval(date(2027,1,31),1,'quarters'),date(2027,4,30))

    def test_week_created_once(self):
        self.assertTrue(planner.ensure(self.data,self.week))
        self.assertFalse(planner.ensure(self.data,self.week))
        self.assertEqual(len(self.data['weeks'][self.week.isoformat()]),2)

    def test_balanced(self):
        rows=planner.generate(self.data,self.week)
        self.assertEqual({r['person'] for r in rows},{'a','b'})

    def test_manual_kept(self):
        rows=planner.generate(self.data,self.week)
        r=rows[0]; r.update(manual=True,person='b',person_name='B')
        new=planner.generate(self.data,self.week,rows,self.week)
        self.assertEqual(next(x for x in new if x['id']==r['id'])['person'],'b')
        self.assertEqual(len(new),2)

    def test_deleted_person_not_preserved(self):
        rows=planner.generate(self.data,self.week)
        rows[0].update(manual=True,person='b')
        self.data['people']=self.data['people'][:1]
        new=planner.generate(self.data,self.week,rows,self.week)
        self.assertEqual({r['person'] for r in new},{'a'})

    def test_done_preserved(self):
        rows=planner.generate(self.data,self.week)
        rows[0]['done']=True
        self.data['tasks']=[]
        new=planner.generate(self.data,self.week,rows,self.week)
        self.assertEqual(new,[rows[0]])

    def test_frequency_decrease(self):
        rows=planner.generate(self.data,self.week)
        for r in rows: r['manual']=True
        self.data['tasks'][0]['count']=1
        self.assertEqual(len(planner.generate(self.data,self.week,rows,self.week)),1)

    def test_unassigned_manual_kept(self):
        rows=planner.generate(self.data,self.week)
        rows[0].update(manual=True,person='',person_name='Nicht zugeteilt')
        new=planner.generate(self.data,self.week,rows,self.week)
        self.assertEqual(next(r for r in new if r['id']==rows[0]['id'])['person'],'')

    def test_intervals(self):
        t=self.data['tasks'][0]
        t.update(every=2,anchor=self.week.isoformat())
        self.assertEqual(len(planner.generate(self.data,self.week)),2)
        self.assertEqual(planner.generate(self.data,self.week+timedelta(weeks=1)),[])
        t.update(mode='daily',days=[0,2,4])
        self.assertEqual(len(planner.generate(self.data,self.week)),3)
        t.update(mode='monthly',every=1,monthday=31,days=list(range(7)))
        rows=planner.generate(self.data,date(2027,2,22))
        self.assertEqual([r['date'] for r in rows],['2027-02-28'])

    def test_move_towels_to_today_without_changing_rhythm(self):
        monday=date(2026,12,21)
        task=dict(id='t',name='Handtücher',minutes=10,days=[4],fixed='',mode='after',after_every=7,after_unit='days',start_date='2026-12-25')
        self.data['people'],self.data['tasks']=planner.clean(self.data['people'],[task],monday)
        planner.ensure(self.data,monday)
        rows=self.data['weeks'][monday.isoformat()]
        self.assertEqual(rows[0]['date'],'2026-12-25')
        planner.edit_occurrence(self.data,monday,monday,dict(action='move',single_occurrence=True,id=rows[0]['id'],date='2026-12-21'))
        rebuilt=planner.generate(self.data,monday,rows,monday)
        self.assertEqual([x['date'] for x in rebuilt],['2026-12-21'])
        self.assertEqual(self.data['tasks'][0]['days'],[4])

    def test_move_swap_skip(self):
        planner.ensure(self.data,self.week)
        rows=self.data['weeks'][self.week.isoformat()]
        r,other=rows
        planner.edit_occurrence(self.data,self.week,self.week,{'action':'move','id':r['id'],'date':'2026-12-01'})
        self.assertEqual(r['date'],'2026-12-01')
        original=r['person']
        planner.edit_occurrence(self.data,self.week,self.week,{'action':'swap','id':r['id'],'other':other['id']})
        self.assertEqual(other['person'],original)
        planner.edit_occurrence(self.data,self.week,self.week,{'action':'skip','id':r['id'],'skipped':True})
        self.assertTrue(planner.closed(r))
        self.assertEqual(len(planner.generate(self.data,self.week,rows,self.week)),2)
        planner.edit_occurrence(self.data,self.week,self.week,{'action':'skip','id':r['id'],'skipped':False})
        self.assertFalse(planner.closed(r))

    def test_invalid_moves(self):
        planner.ensure(self.data,self.week)
        rows=self.data['weeks'][self.week.isoformat()]
        r,other=rows
        for target in (other['date'],'2026-12-07','2026-11-29'):
            with self.assertRaises(ValueError):
                planner.edit_occurrence(self.data,self.week,self.week,{'action':'move','id':r['id'],'date':target})
        self.data['people'][0]['days']=[0]
        with self.assertRaises(ValueError):
            planner.edit_occurrence(self.data,self.week,self.week,{'action':'move','id':r['id'],'date':'2026-12-01'})

    def test_budget_and_absence(self):
        a,b=self.data['people']
        a.update(budget=10)
        b.update(absences=[{'start':self.week.isoformat(),'end':(self.week+timedelta(days=6)).isoformat()}])
        rows=planner.generate(self.data,self.week)
        self.assertEqual(len(rows),2)
        self.assertTrue(all(not r['person'] for r in rows))
        a['budget']=20
        rows=planner.generate(self.data,self.week)
        self.assertEqual(sum(r['person']=='a' for r in rows),1)

    def test_next_week_when_current_has_no_days(self):
        self.data['tasks'][0].update(days=[3,4,5],count=1,fixed='a')
        self.assertEqual(planner.generate(self.data,self.week,start=self.week+timedelta(days=6)),[])
        preview=planner.generate(self.data,self.week+timedelta(weeks=1))
        self.assertEqual(len(preview),1)
        self.assertEqual(preview[0]['person'],'a')
        self.assertFalse(self.data['weeks'])

    def test_absence_inclusive(self):
        p=self.data['people'][0]
        p['absences']=[{'start':'2026-11-30','end':'2026-12-01'}]
        self.assertFalse(planner.available_on(p,self.week))
        self.assertFalse(planner.available_on(p,self.week+timedelta(days=1)))
        self.assertTrue(planner.available_on(p,self.week+timedelta(days=2)))

    def test_catalog_only(self):
        people,tasks=planner.clean([], [{'name':'Staubsaugen','description':'Alle Böden'}],self.week)
        self.assertEqual(tasks[0]['description'],'Alle Böden')
        self.assertFalse(tasks[0]['planned'])
        self.assertNotIn('days',tasks[0])
        self.assertNotIn('minutes',tasks[0])
        self.assertEqual(planner.generate({'people':people,'tasks':tasks,'weeks':{}},self.week),[])

    def test_catalog_change_does_not_replan(self):
        planner.ensure(self.data,self.week)
        key=self.week.isoformat()
        rows=self.data['weeks'][key]
        rows[0]['person']='b'
        planner.configure(self.data,self.data['people'],self.data['tasks']+[{'name':'Neue Aufgabe','description':'Nur Bibliothek'}],self.week)
        self.assertEqual(self.data['weeks'][key],rows)
        self.assertEqual(self.data['weeks'][key][0]['person'],'b')

    def test_deactivate_preserves_done(self):
        planner.ensure(self.data,self.week)
        key=self.week.isoformat()
        rows=self.data['weeks'][key]
        rows[0]['done']=True
        t={**self.data['tasks'][0],'planned':False}
        planner.configure(self.data,self.data['people'],[t],self.week)
        self.assertEqual(self.data['weeks'][key],[rows[0]])
        self.assertEqual(planner.generate(self.data,self.week+timedelta(weeks=1)),[])

    def test_activate_catalog_task(self):
        _,tasks=planner.clean([], [{'name':'Staubsaugen','description':'Alle Böden'}],self.week)
        t={**tasks[0],'planned':True,'days':[0],'count':1,'minutes':15}
        self.data['tasks']=planner.clean(self.data['people'],[t],self.week)[1]
        rows=planner.generate(self.data,self.week)
        self.assertEqual(len(rows),1)
        self.assertEqual(rows[0]['description'],'Alle Böden')

    def test_calendar_navigation(self):
        planner.ensure(self.data,self.week)
        current=planner.calendar_view(self.data,self.week)
        self.assertEqual(current['calendar_mode'],'current')
        before=dict(self.data['weeks'])
        future=planner.calendar_view(self.data,self.week,(self.week+timedelta(weeks=3)).isoformat())
        self.assertEqual(future['calendar_mode'],'preview')
        self.assertEqual(len(future['calendar_rows']),2)
        self.assertEqual(self.data['weeks'],before)
        past=planner.calendar_view(self.data,self.week,(self.week-timedelta(weeks=1)).isoformat())
        self.assertFalse(past['calendar_recorded'])
        with self.assertRaises(ValueError):
            planner.calendar_view(self.data,self.week,(self.week+timedelta(weeks=13)).isoformat())
        with self.assertRaises(ValueError):
            planner.calendar_view(self.data,self.week,(self.week+timedelta(days=1)).isoformat())

    def test_reminders_disabled_default(self):
        planner.ensure(self.data,self.week)
        self.assertEqual(planner.reminder_jobs(self.data,self.week,'08:00'),[])

    def test_reminder_selection_and_dedup(self):
        planner.ensure(self.data,self.week)
        self.data['weeks'][self.week.isoformat()][0].update(person='a',date=self.week.isoformat())
        self.data['people'][0]['reminder']={'enabled':True,'service':'mobile_app_test','language':'en'}
        jobs=planner.reminder_jobs(self.data,self.week,'08:00')
        self.assertEqual(len(jobs),1)
        self.assertEqual(jobs[0]['title'],'Household – today')
        self.data['reminder_sent']={jobs[0]['key']:self.week.isoformat()}
        self.assertEqual(planner.reminder_jobs(self.data,self.week,'08:00'),[])
        self.data['reminder_sent']={}
        self.data['people'][0]['absences']=[{'start':self.week.isoformat(),'end':self.week.isoformat()}]
        self.assertEqual(planner.reminder_jobs(self.data,self.week,'08:00'),[])

    def test_reminders_in_all_languages(self):
        planner.ensure(self.data,self.week)
        self.data['weeks'][self.week.isoformat()][0].update(person='a',date=self.week.isoformat())
        expected={'fr':'Maison – aujourd\'hui','nl':'Huishouden – vandaag','pl':'Dom – dziś','da':'Husstand – i dag','es':'Hogar – hoy','it':'Casa – oggi','sv':'Hushåll – i dag'}
        for lang,title in expected.items():
            self.data['people'][0]['reminder']={'enabled':True,'service':'mobile_app_test','language':lang}
            self.assertEqual(planner.reminder_jobs(self.data,self.week,'08:00')[0]['title'],title)
        self.data['people'][0]['reminder']={'enabled':True,'service':'mobile_app_test','language':'auto'}
        self.assertEqual(planner.reminder_jobs(self.data,self.week,'08:00','sv-SE')[0]['title'],'Hushåll – i dag')
        self.assertEqual(planner.reminder_jobs(self.data,self.week,'08:00','ja')[0]['title'],'Household – today')
        with self.assertRaises(ValueError): planner.clean_reminder({'language':'xx'})

    def test_opt_in_presence_reminders_fail_closed(self):
        planner.ensure(self.data,self.week)
        self.data['weeks'][self.week.isoformat()][0].update(person='a',date=self.week.isoformat())
        person=self.data['people'][0]
        person.update(entity='person.test',reminder={'enabled':True,'service':'mobile_app_test','home_only':True})
        for state in ('not_home','work','unknown','unavailable',None):
            self.assertEqual(planner.reminder_jobs(self.data,self.week,'08:00',presence={'person.test':state}),[])
        self.assertEqual(len(planner.reminder_jobs(self.data,self.week,'08:00',presence={'person.test':'home'})),1)
        person['reminder']['home_only']=False
        self.assertEqual(len(planner.reminder_jobs(self.data,self.week,'08:00')),1)
        with self.assertRaises(ValueError): planner.clean_reminder({'home_only':'true'})

    def test_vacation_mode_pauses_only_notifications(self):
        planner.ensure(self.data,self.week)
        self.data['weeks'][self.week.isoformat()][0].update(person='a',date=self.week.isoformat())
        self.data['people'][0]['reminder']={'enabled':True,'service':'mobile_app_test'}
        before=planner.reminder_jobs(self.data,self.week,'08:00')
        self.assertTrue(before)
        self.data.setdefault('settings',{})['vacation_mode']=True
        self.assertEqual(planner.reminder_jobs(self.data,self.week,'08:00'),[])
        self.assertFalse(self.data['weeks'][self.week.isoformat()][0]['done'])
        from household_test.metrics import metrics
        self.assertTrue(metrics(self.data,self.week)['vacation_mode'])
        self.data['settings']['vacation_mode']=False
        self.assertFalse(metrics(self.data,self.week)['vacation_mode'])
        self.assertEqual(planner.reminder_jobs(self.data,self.week,'08:00'),before)

    def test_reminder_validation(self):
        with self.assertRaises(ValueError): planner.clean_reminder({'enabled':True})
        with self.assertRaises(ValueError): planner.clean_reminder({'time':'25:00'})
        with self.assertRaises(ValueError): planner.clean_reminder({'service':'send_message'})

    def test_stats_actual_and_skip(self):
        from datetime import datetime
        planner.ensure(self.data,self.week)
        first,second=self.data['weeks'][self.week.isoformat()]
        planner.toggle_done(first,True,datetime(2026,11,30,12))
        planner.set_actual(first,35)
        second['skipped']=True
        t=planner.statistics(self.data,self.week)['1']['total']
        self.assertEqual((t['planned'],t['actual'],t['recorded'],t['done'],t['skipped']),(20,35,1,1,1))
        planner.toggle_done(first,False,datetime(2026,11,30,13))
        self.assertNotIn('actual_minutes',first)
        with self.assertRaises(ValueError): planner.set_actual(first,10)

    def test_completing_closes_open_checklist_and_undo_restores(self):
        from datetime import datetime
        row={'id':'r','done':False,'checklist':['A','B','C'],'checklist_done':['A']}
        planner.toggle_done(row,True,datetime(2026,11,30,12))
        self.assertEqual(row['checklist_done'],['A','B','C'])
        planner.toggle_done(row,False,datetime(2026,11,30,13))
        self.assertEqual(row['checklist_done'],['A'])
        self.assertNotIn('checklist_auto',row)
        row={'id':'s','done':False,'checklist':['A'],'checklist_done':['A']}
        planner.toggle_done(row,True,datetime(2026,11,30,12)); planner.toggle_done(row,False,datetime(2026,11,30,13))
        self.assertEqual(row['checklist_done'],['A'])

    def test_member_task_add_keeps_content_and_drops_admin_fields(self):
        self.data['rooms']=[{'id':'k','name':'Küche'}]
        new=planner.add_task(self.data,{'id':'chosen','name':'Fenster putzen','description':'innen','room_id':'k','planned':True,'mode':'once','due_date':'2026-12-04','minutes':30,'device':{'entity':'sensor.washer','before':'on','after':'off'}},self.week)
        task=next(t for t in self.data['tasks'] if t['id']==new)
        self.assertNotEqual(new,'chosen')
        self.assertEqual((task['name'],task['room_name'],task['due_date']),('Fenster putzen','Küche','2026-12-04'))
        self.assertFalse(task.get('device',{}).get('entity'))
        self.assertEqual(len(self.data['tasks']),2)
        with self.assertRaises(ValueError): planner.add_task(self.data,{'name':''},self.week)
        with self.assertRaises(ValueError): planner.add_task(self.data,{'name':'X','room_id':'nope'},self.week)
        with self.assertRaises(ValueError): planner.add_task(self.data,['x'],self.week)

    def test_absence_from_private_entry_copies_only_dates(self):
        self.assertTrue(planner.add_absence(self.data,'a','2026-12-02','2026-12-04',self.week))
        person=next(p for p in self.data['people'] if p['id']=='a')
        self.assertEqual(person['absences'],[{'start':'2026-12-02','end':'2026-12-04'}])
        self.assertFalse(planner.add_absence(self.data,'a','2026-12-02','2026-12-04',self.week))
        with self.assertRaises(ValueError): planner.add_absence(self.data,'','2026-12-02','2026-12-04',self.week)
        with self.assertRaises(ValueError): planner.add_absence(self.data,'a','2026-12-05','2026-12-04',self.week)
        with self.assertRaises(ValueError): planner.add_absence(self.data,'zz','2026-12-02','2026-12-04',self.week)

    def test_counter_maintenance_due_once_per_threshold(self):
        from household_test.maintenance import change_maintenance,counter_update
        today=date(2026,12,1)
        change_maintenance(self.data,{'action':'maintenance_add','name':'Filter','due':'2027-06-01','unit':'months','interval':6,'entity':'sensor.hours','counter_every':100},today)
        item=self.data['maintenance'][0]
        self.assertTrue(counter_update(self.data,'sensor.hours','40',today)); self.assertEqual(item['counter_last'],40.0)
        self.assertFalse(counter_update(self.data,'sensor.hours','unknown',today))
        self.assertFalse(counter_update(self.data,'sensor.hours','139',today)); self.assertEqual(item['due'],'2027-06-01')
        self.assertTrue(counter_update(self.data,'sensor.hours','140',today)); self.assertEqual(item['due'],'2026-12-01')
        self.assertFalse(counter_update(self.data,'sensor.hours','150',today))
        change_maintenance(self.data,{'action':'maintenance_complete','id':item['id'],'version':item['version'],'completed_on':'2026-12-01','counter_value':'150'},today)
        self.assertEqual((item['counter_last'],'counter_triggered' in item),(150.0,False))
        self.assertTrue(counter_update(self.data,'sensor.hours','3',today)); self.assertEqual(item['counter_last'],3.0)
        with self.assertRaises(ValueError): change_maintenance(self.data,{'action':'maintenance_add','name':'X','due':'2027-01-01','counter_every':5},today)

    def test_counter_baseline_at_creation_edit_reset_and_delete_0610(self):
        from household_test.maintenance import change_maintenance,counter_baselines,counter_update
        today=date(2026,12,13)
        change_maintenance(self.data,{'action':'maintenance_add','name':'Öl','due':'2027-01-13','unit':'months','interval':1,'entity':'sensor.km','counter_every':500},today)
        item=self.data['maintenance'][0]
        self.assertTrue(counter_baselines(self.data,lambda e:'10029' if e=='sensor.km' else None)); self.assertEqual(item['counter_last'],10029.0)
        self.assertFalse(counter_baselines(self.data,lambda e:'99999'))
        self.assertFalse(counter_update(self.data,'sensor.km','10300',today))
        change_maintenance(self.data,{'action':'maintenance_edit','id':item['id'],'version':item['version'],'name':'Öl','due':'2027-01-13','unit':'months','interval':1,'entity':'sensor.km','counter_every':400},today)
        self.assertEqual(item['counter_last'],10029.0)
        change_maintenance(self.data,{'action':'maintenance_edit','id':item['id'],'version':item['version'],'name':'Öl','due':'2027-01-13','unit':'months','interval':1,'entity':'sensor.other','counter_every':400},today)
        self.assertNotIn('counter_last',item)
        self.assertFalse(counter_baselines(self.data,lambda e:'unknown'))
        with self.assertRaises(ValueError): change_maintenance(self.data,{'action':'maintenance_delete','id':item['id'],'version':item['version']},today)
        change_maintenance(self.data,{'action':'maintenance_delete','id':item['id'],'version':item['version'],'confirmation':'DELETE'},today)
        self.assertEqual(self.data['maintenance'],[])

    def test_deleted_tasks_leave_day_views_but_keep_history_0620(self):
        rows=[{'id':'1','task':self.data['tasks'][0]['id'],'done':True},{'id':'2','task':'gone','done':True},{'id':'3','task':'gone-once','one_time':True,'done':True}]
        self.assertEqual([r['id'] for r in planner.visible_rows(self.data,rows)],['1','3'])

    def test_self_reported_organising_work_in_statistics(self):
        people=[{**p,'org_minutes':90} if p['id']=='a' else p for p in self.data['people']]
        planner.configure(self.data,people,self.data['tasks'],self.week)
        planner.ensure(self.data,self.week)
        stats=planner.statistics(self.data,self.week)
        rows={p['id']:p for p in stats['4']['people']}
        self.assertEqual(rows['a']['organisation'],360)
        self.assertNotIn('organisation',rows['b'])
        with self.assertRaises(ValueError): planner.clean([{**people[0],'org_minutes':5000}],[],self.week)

    def test_missing_actual_not_inferred(self):
        planner.ensure(self.data,self.week)
        self.data['weeks'][self.week.isoformat()][0]['done']=True
        t=planner.statistics(self.data,self.week)['4']['total']
        self.assertEqual((t['actual'],t['recorded'],t['done']),(0,0,1))

    def test_relative_budget_distribution(self):
        self.data['people'][0]['budget']=60
        self.data['people'][1]['budget']=120
        self.data['tasks'][0]['count']=6
        rows=planner.generate(self.data,self.week)
        self.assertEqual(sum(r['person']=='a' for r in rows),2)
        self.assertEqual(sum(r['person']=='b' for r in rows),4)

    def test_midweek_initial_week(self):
        day=self.week+timedelta(days=4)
        self.assertTrue(planner.ensure(self.data,day))
        rows=self.data['weeks'][self.week.isoformat()]
        self.assertTrue(rows)
        self.assertTrue(all(r['date']>=day.isoformat() for r in rows))

    def test_rename_keeps_assignments(self):
        from copy import deepcopy
        planner.ensure(self.data,self.week)
        rows=self.data['weeks'][self.week.isoformat()]
        before=[(r['id'],r['person'],r['date']) for r in rows]
        people=deepcopy(self.data['people'])
        people[0]['name']='Updated'
        planner.configure(self.data,people,self.data['tasks'],self.week)
        self.assertEqual([(r['id'],r['person'],r['date']) for r in self.data['weeks'][self.week.isoformat()]],before)
        self.assertTrue(all(r['person_name']=='Updated' for r in rows if r['person']=='a'))

    def test_device_completion(self):
        from datetime import datetime
        self.data['tasks'][0]['device']={'entity':'vacuum.test','from':'cleaning','to':'docked'}
        planner.ensure(self.data,self.week)
        self.assertEqual(planner.device_complete(self.data,'vacuum.test','unknown','docked',self.week,datetime.now()),0)
        self.assertEqual(planner.device_complete(self.data,'vacuum.test','cleaning','docked',self.week,datetime.now()),1)
        self.assertEqual(planner.device_complete(self.data,'vacuum.test','cleaning','docked',self.week,datetime.now()),0)
        row=self.data['weeks'][self.week.isoformat()][0]
        self.assertTrue(row['done'])
        self.assertEqual((row['completion_source'],row['completion_entity']),('device','vacuum.test'))
        planner.toggle_done(row,False,datetime.now())
        self.assertNotIn('completion_entity',row)

    def test_calendar_overlap_and_all_day(self):
        from household_test.availability import blocked_days
        from zoneinfo import ZoneInfo
        tz=ZoneInfo('Europe/Berlin')
        events=[{'start':'2026-11-30T09:00:00+01:00','end':'2026-11-30T12:00:00+01:00'},{'start':'2026-11-30T10:00:00+01:00','end':'2026-11-30T13:00:00+01:00'},{'start':'2026-12-01','end':'2026-12-02'}]
        self.assertEqual(blocked_days(events,self.week,self.week+timedelta(days=7),tz,300),['2026-12-01'])
        self.assertEqual(blocked_days(events,self.week,self.week+timedelta(days=7),tz,240),['2026-11-30','2026-12-01'])

    def test_calendar_blocks_assignment(self):
        a,b=self.data['people']; a['calendar']={'entity':'calendar.test','limit':360}
        self.data['calendar_cache']={'a':{'config':a['calendar'],'days':[(self.week+timedelta(days=i)).isoformat() for i in range(7)]}}
        self.assertEqual({r['person'] for r in planner.generate(self.data,self.week)},{'b'})

    def test_password_hash_and_access(self):
        from household_test.security import hash_password,verify_password,Access,confirmed_password
        for wrong in ('wrong-password',None,''):
            with self.assertRaises(ValueError): confirmed_password('test-password-123',wrong)
        self.assertEqual(confirmed_password('','',True),'')
        with self.assertRaises(ValueError): confirmed_password('','')
        with self.assertRaises(ValueError): confirmed_password('','not-empty',True)
        self.assertTrue(verify_password('test-password-123',confirmed_password('test-password-123','test-password-123')))
        from types import SimpleNamespace
        encoded=hash_password('test-password-123')
        self.assertNotIn('test-password-123',encoded)
        self.assertTrue(verify_password('test-password-123',encoded))
        self.assertFalse(verify_password('wrong-password',encoded))
        a=Access(); user=SimpleNamespace(id='a',is_admin=True); other=SimpleNamespace(id='b',is_admin=True)
        self.assertFalse(a.allowed(user,None,True))
        token=a.issue(user)
        self.assertTrue(a.allowed(user,token,True))
        self.assertFalse(a.allowed(other,token,True))
        second=a.issue(user)
        self.assertTrue(a.allowed(user,token,True))
        self.assertTrue(a.allowed(user,second,True))
        a.revoke(user,second)
        self.assertFalse(a.allowed(user,second,True))
        self.assertTrue(a.allowed(user,token,True))
        a.reset()
        self.assertFalse(a.allowed(user,token,True))

    def test_access_rejects_malformed_and_expired_tokens(self):
        from household_test.security import Access
        from types import SimpleNamespace
        from unittest.mock import patch
        a=Access(); user=SimpleNamespace(id='a',is_admin=True)
        other=SimpleNamespace(id='b',is_admin=True)
        with patch('household_test.security.monotonic',return_value=100):
            token=a.issue(user)
            self.assertTrue(a.allowed(user,token,True))
            for bad in (None,123,{},b'x','ä'*len(token),'x'*10000,token[:-1]):
                self.assertFalse(a.allowed(user,bad,True))
            self.assertFalse(a.allowed(other,token,True))
            self.assertFalse(a.allowed(SimpleNamespace(id='a',is_admin=False),token,False))
        with patch('household_test.security.monotonic',return_value=1000):
            self.assertFalse(a.allowed(user,token,True))
            self.assertNotIn(user.id,a.tokens)

    def test_reset_requires_confirmation_and_preserves_password(self):
        planner.ensure(self.data,self.week)
        self.data['settings']={'password_hash':'test-hash','actual_time':False,'guide_done':True}
        self.data['calendar_cache']={'test':{}}
        self.data['reminder_sent']={'test':'2026-11-30'}
        self.data['revision']=10
        with self.assertRaises(ValueError): planner.reset_household(self.data,'wrong')
        self.assertTrue(self.data['people'])
        result=planner.reset_household(self.data,'RESET')
        self.assertEqual((result['people'],result['tasks'],result['weeks']),([],[],{}))
        self.assertEqual(result['settings']['password_hash'],'test-hash')
        self.assertFalse(result['settings']['guide_done'])
        self.assertTrue(result['settings']['actual_time'])
        self.assertEqual(result['revision'],10)
        self.assertNotIn('calendar_cache',result)
        self.assertNotIn('reminder_sent',result)

    def test_supermarket_per_item(self):
        from household_test.shopping import change_shopping
        change_shopping(self.data,dict(action='shopping_add_many',items=[dict(name='Milk',supermarket=x) for x in ('Aldi Süd','REWE')]))
        self.assertEqual([x['supermarket'] for x in self.data['shopping']],['Aldi Süd','REWE'])
        with self.assertRaises(ValueError):change_shopping(self.data,dict(action='shopping_add',name='Milk',supermarket='x'*61))

    def test_move_store_preserves_recipe_and_requires_known_market(self):
        from household_test.shopping import change_shopping
        from household_test.kitchen_catalog import change_catalog
        item=dict(id='item',name='Rice',category='pantry',quantity='2 kg',note='Long grain',done=False,supermarket='Old store',ingredient_week='2026-11-30')
        self.data['shopping']=[item.copy()]
        change_shopping(self.data,dict(action='shopping_edit',**item))
        self.data['shopping']=[item.copy()]
        move=dict(action='shopping_edit',id='item',market_only=True,supermarket='Hofladen')
        with self.assertRaises(ValueError):change_shopping(self.data,move)
        change_catalog(self.data,dict(action='store_add',name='Hofladen'),self.week)
        change_shopping(self.data,move)
        self.assertEqual(self.data['shopping'][0],dict(item,supermarket='Hofladen'))
        store=self.data['shopping_stores'][0]
        change_catalog(self.data,dict(action='store_edit',id=store['id'],name='Markthalle'),self.week)
        self.assertEqual(self.data['shopping'][0]['supermarket'],'Markthalle')
        change_shopping(self.data,dict(move,supermarket=''))
        self.assertEqual(self.data['shopping'][0],dict(item,supermarket=''))

    def test_shopping_crud_and_clear(self):
        from household_test.shopping import change_shopping
        change_shopping(self.data,{'action':'shopping_add','name':'Milch','quantity':'2 l','category':'dairy'})
        item=self.data['shopping'][0]
        self.assertEqual(item['quantity'],'2 l')
        change_shopping(self.data,{'action':'shopping_edit','id':item['id'],'name':'Hafermilch','quantity':'1 l','category':'dairy'})
        self.assertEqual(item['name'],'Hafermilch')
        change_shopping(self.data,{'action':'shopping_toggle','id':item['id'],'done':True})
        with self.assertRaises(ValueError): change_shopping(self.data,{'action':'shopping_clear'})
        self.assertEqual(len(self.data['shopping']),1)
        change_shopping(self.data,{'action':'shopping_clear','confirmation':'CLEAR_COMPLETED'})
        self.assertEqual(self.data['shopping'],[])

    def test_shopping_validation_and_reset(self):
        from household_test.shopping import change_shopping
        with self.assertRaises(ValueError): change_shopping(self.data,{'action':'shopping_add','name':' '})
        with self.assertRaises(ValueError): change_shopping(self.data,{'action':'shopping_add','name':'Milch','category':'invalid'})
        change_shopping(self.data,{'action':'shopping_add','name':'Milch'})
        self.assertTrue(planner.preferences(self.data)['shopping_enabled'])
        self.data['settings']={'shopping_enabled':False}
        self.assertFalse(planner.preferences(self.data)['shopping_enabled'])
        self.assertNotIn('shopping',planner.reset_household(self.data,'RESET'))

    def test_pantry_restock_and_validation(self):
        from household_test.pantry import change_pantry
        change_pantry(self.data,{'action':'pantry_add','name':'Milch','quantity':0.5,'minimum':2,'unit':'l','category':'dairy'})
        item=self.data['pantry'][0]
        self.assertEqual(item['ingredient_key'],'milch')
        with self.assertRaises(ValueError): change_pantry(self.data,{'action':'pantry_restock','id':item['id']},False)
        change_pantry(self.data,{'action':'pantry_restock','id':item['id']})
        self.assertEqual(self.data['shopping'][0]['quantity'],'1.5 l')
        with self.assertRaises(ValueError): change_pantry(self.data,{'action':'pantry_restock','id':item['id']})
        self.assertEqual(item['quantity'],0.5)
        for v in ('NaN','Infinity',-1,True):
            with self.assertRaises(ValueError): change_pantry(self.data,{'action':'pantry_add','name':'X','quantity':v})
        with self.assertRaises(ValueError): change_pantry(self.data,{'action':'pantry_add','name':'X','expiry':'2026-02-30'})
        self.assertNotIn('pantry',planner.reset_household(self.data,'RESET'))

    def test_pantry_edit_delete_and_preference(self):
        from household_test.pantry import change_pantry
        change_pantry(self.data,{'action':'pantry_add','name':'Reis','quantity':100,'minimum':50,'unit':'g'})
        item=self.data['pantry'][0]
        change_pantry(self.data,{'action':'pantry_edit','id':item['id'],'name':'Reis','quantity':25,'minimum':50,'unit':'g'})
        self.assertEqual(item['quantity'],25)
        self.data['settings']={'pantry_enabled':False}
        self.assertFalse(planner.preferences(self.data)['pantry_enabled'])
        self.assertEqual(len(self.data['pantry']),1)
        change_pantry(self.data,{'action':'pantry_delete','id':item['id']})
        self.assertEqual(self.data['pantry'],[])

    def test_mela_import_export_fields_and_duplicates(self):
        from household_test.recipes import change_recipes
        import base64,json,io,zipfile
        raw={'id':'mela-test','title':'Pasta','ingredients':'250 g Nudeln','instructions':'Kochen','yield':'2','favorite':True,'categories':['Dinner']}
        buf=io.BytesIO()
        with zipfile.ZipFile(buf,'w') as z: z.writestr('Pasta.melarecipe',json.dumps(raw))
        payload={'action':'recipe_import','file':base64.b64encode(buf.getvalue()).decode()}
        change_recipes(self.data,payload)
        change_recipes(self.data,payload)
        self.assertEqual(len(self.data['recipes']),1)
        self.assertEqual(self.data['recipes'][0]['ingredients'],'250 g Nudeln')
        self.assertTrue(self.data['recipes'][0]['favorite'])
        self.assertNotIn('recipes',planner.reset_household(self.data,'RESET'))

    def test_original_servings_only_update_yield(self):
        from household_test.recipe_library import save_recipe
        from copy import deepcopy
        item={'id':'r','title':'Pasta','yield':'','ingredients':'250 g Pasta','images':['media:'+'a'*64]}
        data={'recipes':[item]}
        before=deepcopy(item)
        save_recipe(data,{'action':'recipe_yield','id':'r','servings':2},None)
        self.assertEqual(item,{**before,'yield':'2'})
        for value in (True,0,101,2.5,'2'):
            with self.assertRaises(ValueError):
                save_recipe(data,{'action':'recipe_yield','id':'r','servings':value},None)
        self.assertEqual(item,{**before,'yield':'2'})

    def test_recipe_validation(self):
        from household_test.recipes import clean_recipe
        with self.assertRaises(ValueError): clean_recipe({'title':''})
        with self.assertRaises(ValueError): clean_recipe({'title':'X','images':['PHN2Zz4=']})
        self.assertEqual(clean_recipe({'title':'X'})['images'],[])

    def test_large_mela_upload_and_omitted_images(self):
        from household_test.recipe_upload import Upload
        from household_test.recipes import import_large_mela
        import base64,json,io,zipfile
        raw={'id':'large','title':'Pasta','ingredients':'250 g Nudeln','images':['invalid'] }
        buf=io.BytesIO()
        with zipfile.ZipFile(buf,'w') as z: z.writestr('Pasta.melarecipe',json.dumps(raw))
        b=buf.getvalue(); u=Upload()
        try:
            session=u.start('a',len(b),True)['session']
            with self.assertRaises(ValueError): u.chunk('b',session,0,base64.b64encode(b).decode())
            with self.assertRaises(ValueError): u.chunk('a',session,1,base64.b64encode(b).decode())
            u.chunk('a',session,0,base64.b64encode(b).decode())
            c=u.get('a',session)
            report=import_large_mela(self.data,c['file'],True)
            self.assertEqual(report,{'added':1,'duplicates':0,'skipped_images':1})
            self.assertEqual(import_large_mela(self.data,c['file'],True)['duplicates'],1)
        finally: u.close()

    def test_media_library_import_and_restore(self):
        from household_test.recipe_media import Media
        from household_test.recipe_library import import_archive,recipe_page,recipe_detail,recipe_image,save_recipe
        from PIL import Image
        import tempfile,base64,json,io,zipfile
        raw=io.BytesIO(); Image.new('RGB',(800,600),'red').save(raw,'JPEG')
        img=base64.b64encode(raw.getvalue()).decode()
        with tempfile.TemporaryDirectory() as path:
            media=Media(path)
            archive=io.BytesIO()
            with zipfile.ZipFile(archive,'w') as z:
                z.writestr('ok.melarecipe',json.dumps({'id':'mela','title':'Pasta','ingredients':'250 g Nudeln','images':[img]}))
                z.writestr('bad.melarecipe','not json')
            progress=[]
            report=import_archive(self.data,archive,media,False,progress.append)
            self.assertEqual(report['added'],1)
            self.assertEqual(report['skipped_recipes'],1)
            self.assertEqual(report['skipped_images'],1)
            item=self.data['recipes'][0]; item['title']='Meine Pasta'
            report=import_archive(self.data,archive,media,True,progress.append)
            self.assertEqual(report['restored_images'],1)
            self.assertEqual(item['title'],'Meine Pasta')
            ref=item['images'][0]
            self.assertTrue(ref.startswith('media:'))
            self.assertEqual(recipe_page(self.data['recipes'],media,'pasta')['total'],1)
            thumb=recipe_page(self.data['recipes'],media)['items'][0]['images'][0]
            with Image.open(io.BytesIO(base64.b64decode(thumb))) as small:
                self.assertLessEqual(max(small.size),240)
            self.assertEqual(recipe_detail(self.data['recipes'],item['id']),item)
            self.assertTrue(recipe_image(self.data['recipes'],media,item['id'],ref)['image'])
            with self.assertRaises(ValueError): recipe_image(self.data['recipes'],media,'not-found',ref)
            self.assertEqual(progress[-1]['processed'],2)
            save_recipe(self.data,{'action':'recipe_delete','id':item['id']},media)
            media.collect(self.data['recipes'])
            self.assertFalse(media.file(ref).exists())

    def test_upload_110_mib_in_chunks(self):
        from household_test.recipe_upload import Upload
        import tempfile,base64
        with tempfile.TemporaryDirectory() as path:
            upload=Upload(path)
            size=110*1024*1024; chunk=b'x'*(256*1024)
            encoded=base64.b64encode(chunk).decode()
            session=upload.start('a',size,True)['session']
            try:
                for offset in range(0,size,len(chunk)):
                    upload.chunk('a',session,offset,encoded)
                c=upload.get('a',session)
                self.assertEqual(c['offset'],size)
                c['file'].seek(0,2); self.assertEqual(c['file'].tell(),size)
            finally: upload.close()

    def test_fractional_servings_validation(self):
        from household_test.meals import clean_servings, change_meals, meal_week
        self.assertEqual(clean_servings(7/3),7/3)
        self.assertEqual(clean_servings(2.5),2.5)
        for value in (True,0,2.1,float('nan'),float('inf'),101,'2'):
            with self.assertRaises(ValueError): clean_servings(value)
        change_meals(self.data,{'action':'meal_add','date':self.week.isoformat(),'slot':'dinner','servings':7/3,'title':'Pasta'},self.week)
        self.assertEqual(meal_week(self.data,self.week)[0]['servings'],7/3)

    def test_meal_plan_crud_and_recipe_link(self):
        from household_test.meals import change_meals,meal_week,week_start
        self.data['recipes']=[{'id':'r','title':'Pasta'}]
        p={'action':'meal_add','date':self.week.isoformat(),'slot':'dinner','servings':2,'recipe_id':'r','title':'ignored','note':'Test'}
        change_meals(self.data,p,self.week)
        row=meal_week(self.data,self.week)[0]
        self.assertEqual(row['title'],'Pasta')
        self.assertTrue(row['recipe_available'])
        self.assertEqual(week_start(self.week.isoformat(),self.week),self.week)
        self.data['recipes'][0]['title']='Neue Pasta'
        self.assertEqual(meal_week(self.data,self.week)[0]['title'],'Neue Pasta')
        self.data['recipes']=[]
        self.assertFalse(meal_week(self.data,self.week)[0]['recipe_available'])
        self.assertEqual(meal_week(self.data,self.week)[0]['title'],'Pasta')
        change_meals(self.data,{**p,'action':'meal_edit','id':row['id'],'recipe_id':'','title':'Suppe','servings':4},self.week)
        self.assertEqual(meal_week(self.data,self.week)[0]['servings'],4)
        self.assertEqual(meal_week(self.data,self.week+timedelta(days=7)),[])
        change_meals(self.data,{'action':'meal_delete','id':row['id']},self.week)
        self.assertEqual(meal_week(self.data,self.week),[])

    def test_meal_validation_preferences_and_reset(self):
        from household_test.meals import change_meals,week_start,clean_calendar_entity
        p={'action':'meal_add','date':self.week.isoformat(),'slot':'lunch','servings':2,'title':'Suppe'}
        for bad in ({'servings':True},{'servings':0},{'slot':'other'},{'date':'2026-02-30'},{'recipe_id':'missing'},{'title':''}):
            with self.assertRaises(ValueError): change_meals(self.data,{**p,**bad},self.week)
        self.assertEqual(self.data['meals'],[])
        with self.assertRaises(ValueError): week_start('2026-12-01',self.week)
        with self.assertRaises(ValueError): clean_calendar_entity('switch.light')
        self.assertEqual(clean_calendar_entity('calendar.meals'),'calendar.meals')
        change_meals(self.data,p,self.week)
        self.data['settings']={'meals_enabled':False,'meal_calendar':'calendar.meals'}
        self.assertFalse(planner.preferences(self.data)['meals_enabled'])
        self.assertEqual(len(self.data['meals']),1)
        cleared=planner.reset_household(self.data,'RESET')
        self.assertNotIn('meals',cleared)
        self.assertNotIn('meal_calendar',cleared['settings'])

    def test_room_assignment_and_planning_preservation(self):
        from household_test.rooms import clean_rooms,assign_rooms
        rooms=clean_rooms([{'id':'k','name':'Küche'},{'id':'b','name':'Bad'}])
        planner.ensure(self.data,self.week)
        tasks=assign_rooms([{**self.data['tasks'][0],'room_id':'k'}],rooms)
        planner.configure(self.data,self.data['people'],tasks,self.week)
        rows=self.data['weeks'][self.week.isoformat()]
        self.assertTrue(rows)
        self.assertEqual(rows[0]['room_name'],'Küche')
        before=[(r['id'],r['person'],r['date']) for r in rows]
        rooms[0]['name']='Wohnküche'
        planner.configure(self.data,self.data['people'],assign_rooms(self.data['tasks'],rooms),self.week)
        self.assertEqual([(r['id'],r['person'],r['date']) for r in self.data['weeks'][self.week.isoformat()]],before)
        self.assertEqual(self.data['weeks'][self.week.isoformat()][0]['room_name'],'Wohnküche')
        with self.assertRaises(ValueError): assign_rooms(tasks,[])
        with self.assertRaises(ValueError): clean_rooms([{'id':'a','name':'Bad'},{'id':'b','name':'BAD'}])

    def test_multiple_rooms_are_one_assignment_and_searchable(self):
        from household_test.rooms import assign_rooms
        from household_test.search import search_household
        rooms=[{'id':'k','name':'Kitchen'},{'id':'b','name':'Bathroom'}]
        self.data['rooms']=rooms
        planner.ensure(self.data,self.week)
        original=self.data['weeks'][self.week.isoformat()]
        before=[(r['id'],r['person'],r['date']) for r in original]
        tasks=assign_rooms([{**self.data['tasks'][0],'room_ids':['k','b'],'room_name':'spoofed'}],rooms)
        planner.configure(self.data,self.data['people'],tasks,self.week)
        rows=self.data['weeks'][self.week.isoformat()]
        self.assertEqual([(r['id'],r['person'],r['date']) for r in rows],before)
        self.assertEqual(rows[0]['room_names'],['Kitchen','Bathroom'])
        self.assertTrue(search_household(self.data,'Bathroom',self.week,'tasks')['groups'])
        ident=planner.add_task(self.data,{'name':'Towels','planned':True,'mode':'once','due_date':self.week.isoformat(),'minutes':10,'room_ids':['b','k']},self.week)
        created=next(t for t in self.data['tasks'] if t['id']==ident)
        self.assertEqual(created['room_ids'],['b','k'])
        new_rows=[r for r in self.data['weeks'][self.week.isoformat()] if r['task']==ident]
        self.assertEqual(len(new_rows),1)
        self.assertEqual(new_rows[0]['room_names'],['Bathroom','Kitchen'])
        from household_test.backup import export_data,validated
        restored=validated(export_data(self.data,'all'),'all',planner.initial(),self.week)
        self.assertEqual(next(t for t in restored['tasks'] if t['id']==ident)['room_ids'],['b','k'])
        self.assertEqual(next(r for r in restored['weeks'][self.week.isoformat()] if r['task']==ident)['room_names'],['Bathroom','Kitchen'])
        for bad in (['k','k'],['missing'],['k',3],'k'):
            with self.assertRaises(ValueError): planner.add_task(self.data,{'name':'Invalid','room_ids':bad},self.week)
        self.assertEqual(assign_rooms([{'room_ids':[]}],rooms)[0]['room_id'],'')
        self.assertEqual(assign_rooms([{'room_ids':['b']}],rooms)[0]['room_names'],['Bathroom'])

    def test_weekly_ingredient_matching_and_shopping(self):
        from household_test.ingredients import ingredient_report,add_missing,parse_line
        from household_test.meals import change_meals
        from household_test.pantry import change_pantry
        self.data['recipes']=[{'id':'r','title':'Reisgericht','yield':'2 Portionen','ingredients':'250 g Reis\n1 l Milch\nSalz nach Geschmack'}]
        change_meals(self.data,{'action':'meal_add','date':self.week.isoformat(),'slot':'dinner','servings':4,'recipe_id':'r','title':'Reisgericht'},self.week)
        change_pantry(self.data,{'action':'pantry_add','name':'Reis','quantity':0.3,'unit':'kg','category':'pantry'})
        change_pantry(self.data,{'action':'pantry_add','name':'Milch','quantity':2,'unit':'l','category':'dairy'})
        report=ingredient_report(self.data,self.week)
        rice=next(x for x in report['items'] if x['name']=='Reis')
        self.assertEqual((rice['needed'],rice['stock'],rice['missing']),(500,300,200))
        self.assertEqual(report['manual_count'],1)
        self.assertIsNone(parse_line('1/2 kg Reis'))
        self.assertEqual(add_missing(self.data,self.week),1)
        self.assertEqual(self.data['shopping'][0]['quantity'],'200 g')
        self.assertEqual(add_missing(self.data,self.week),0)
        self.assertEqual(self.data['pantry'][0]['quantity'],0.3)

    def test_recipe_shopping_reconciliation_preserves_manual_and_purchased_rows(self):
        from household_test.ingredients import add_missing,ingredient_report
        from household_test.shopping import change_shopping
        from household_test.backup import export_data,validated
        from household_test.meals import change_meals
        self.data['recipes']=[{'id':'r','title':'Reis','yield':'1','ingredients':'100 g Reis'}]
        change_meals(self.data,{'action':'meal_add','date':self.week.isoformat(),'slot':'dinner','servings':1,'recipe_id':'r','title':'Reis'},self.week)
        self.data['shopping_lists']=[{'id':'other','name':'Other'}]
        change_shopping(self.data,{'action':'shopping_add','name':'Reis','quantity':'50 g','category':'pantry'})
        self.assertEqual(add_missing(self.data,self.week),1)
        managed=next(x for x in self.data['shopping'] if 'ingredient_week' in x)
        rid=managed['id']
        self.assertEqual(managed['quantity'],'100 g')
        self.data['meals'][0]['servings']=4
        self.assertEqual(add_missing(self.data,self.week),0)
        self.assertEqual(add_missing(self.data,self.week),0)
        self.assertEqual([(x['quantity'],x.get('ingredient_week')) for x in self.data['shopping']],[('50 g',None),('400 g',self.week.isoformat())])
        self.assertEqual(self.data['shopping'][1]['id'],rid)
        self.assertEqual(add_missing(self.data,self.week,'other'),0)
        self.assertEqual(len(self.data['shopping']),2)
        self.data['meals'][0]['servings']=2
        add_missing(self.data,self.week)
        self.assertEqual(self.data['shopping'][1]['quantity'],'200 g')
        # Provenance survives shopping-only backup validation.
        restored=validated(export_data(self.data,'shopping'),'shopping',self.data,self.week)
        self.assertEqual(restored['shopping'][1]['ingredient_week'],self.week.isoformat())
        self.assertEqual(restored['shopping'][1]['ingredient_unit'],'g')
        change_shopping(self.data,{'action':'shopping_toggle','id':rid,'done':True})
        self.data['meals'][0]['servings']=5
        add_missing(self.data,self.week)
        self.assertEqual(self.data['shopping'][1]['quantity'],'200 g')
        self.assertTrue(ingredient_report(self.data,self.week)['items'][0]['purchased'])
        self.assertEqual(len(self.data['shopping']),2)

    def test_meal_change_preview_is_read_only(self):
        from household_test.ingredients import meal_change_preview
        from household_test.meals import change_meals
        from copy import deepcopy
        self.data['recipes']=[{'id':'r','title':'Reis','yield':'1','ingredients':'100 g Reis'}]
        change_meals(self.data,{'action':'meal_add','date':self.week.isoformat(),'slot':'dinner','servings':1,'recipe_id':'r','title':'Reis'},self.week)
        row=self.data['meals'][0]
        before=deepcopy(self.data)
        report=meal_change_preview(self.data,self.week,self.week,{**row,'action':'meal_edit','servings':4})
        self.assertEqual(self.data,before)
        self.assertEqual([(x['before'],x['after']) for x in report['ingredients']],[(100,400)])
        report=meal_change_preview(self.data,self.week,self.week,{'action':'meal_delete','id':row['id']})
        self.assertIsNone(report['after'])
        self.assertEqual(report['ingredients'][0]['after'],0)
        self.assertEqual(self.data,before)

    def test_recipe_shopping_clears_obsolete_managed_rows_without_touching_legacy(self):
        from household_test.ingredients import add_missing
        from household_test.shopping import change_shopping
        from household_test.meals import change_meals
        self.data['recipes']=[{'id':'r','title':'Reis','yield':'1','ingredients':'100 g Reis'}]
        change_meals(self.data,{'action':'meal_add','date':self.week.isoformat(),'slot':'dinner','servings':1,'recipe_id':'r','title':'Reis'},self.week)
        change_shopping(self.data,{'action':'shopping_add','name':'Reis','quantity':'50 g','category':'pantry'})
        add_missing(self.data,self.week)
        self.data['recipes'][0]['ingredients']='100 g Nudeln'
        add_missing(self.data,self.week)
        self.assertEqual([(x['name'],x['quantity']) for x in self.data['shopping']],[('Reis','50 g'),('Nudeln','100 g')])

    def test_r5_shopping_preview_exact_and_read_only(self):
        from household_test.ingredients import add_missing,shopping_sync_preview,parse_line
        from household_test.meals import change_meals
        from household_test.shopping import change_shopping
        from copy import deepcopy
        self.data['recipes']=[{'id':'r','title':'Rice','yield':'1','ingredients':'100 g Rice'}]
        change_meals(self.data,{'action':'meal_add','date':self.week.isoformat(),'slot':'dinner','servings':1,'recipe_id':'r','title':'Rice'},self.week)
        change_shopping(self.data,{'action':'shopping_add','name':'Rice','quantity':'50 g','category':'pantry'})
        original=deepcopy(self.data)
        self.assertEqual(shopping_sync_preview(self.data,self.week)['added'],[{'name':'Rice','quantity':'100 g'}])
        self.assertEqual(self.data,original)
        add_missing(self.data,self.week)
        self.data['meals'][0]['servings']=2
        original=deepcopy(self.data)
        self.assertEqual(shopping_sync_preview(self.data,self.week)['updated'],[{'name':'Rice','before':'100 g','after':'200 g'}])
        self.assertEqual(self.data,original)
        self.data['meals']=[]
        original=deepcopy(self.data)
        self.assertEqual(shopping_sync_preview(self.data,self.week)['removed'],[{'name':'Rice','quantity':'100 g'}])
        self.assertEqual(self.data,original)
        self.assertIsNone(parse_line('1.000 g Rice'))
        self.assertIsNotNone(parse_line('1.2340 kg Rice'))

    def test_recipe_shopping_removal_and_manual_takeover(self):
        from household_test.ingredients import add_missing
        from household_test.shopping import change_shopping
        from household_test.meals import change_meals
        self.data['recipes']=[{'id':'r','title':'Reis','yield':'1','ingredients':'100 g Reis'}]
        change_meals(self.data,{'action':'meal_add','date':self.week.isoformat(),'slot':'dinner','servings':1,'recipe_id':'r','title':'Reis'},self.week)
        add_missing(self.data,self.week)
        self.data['meals']=[]
        add_missing(self.data,self.week)
        self.assertEqual(self.data['shopping'],[])
        change_meals(self.data,{'action':'meal_add','date':self.week.isoformat(),'slot':'dinner','servings':1,'recipe_id':'r','title':'Reis'},self.week)
        add_missing(self.data,self.week)
        rid=self.data['shopping'][0]['id']
        change_shopping(self.data,{'action':'shopping_edit','id':rid,'name':'Reis','quantity':'120 g','category':'pantry'})
        self.assertNotIn('ingredient_week',self.data['shopping'][0])
        self.data['meals']=[]
        add_missing(self.data,self.week)
        self.assertEqual(self.data['shopping'][0]['quantity'],'120 g')

    def test_recipe_picker_does_not_read_thumbnails(self):
        from household_test.recipe_library import recipe_page
        class NoMedia:
            def read(self,*args): raise AssertionError('Unexpected thumbnail read')
        items=[{'id':'r','title':'Pasta','categories':[],'yield':'2','totalTime':'20 min','favorite':False,'ingredients':'Reis','images':['media:'+'a'*64]}]
        page=recipe_page(items,NoMedia(),thumbnails=False)
        self.assertEqual(page['total'],1)
        self.assertEqual(page['items'][0]['images'],[])
        with self.assertRaises(ValueError): recipe_page(items,NoMedia(),thumbnails='false')

    def test_extreme_ingredient_numbers_and_room_ids(self):
        from household_test.ingredients import parse_line
        from household_test.rooms import clean_rooms,assign_rooms
        self.assertIsNone(parse_line('9'*5000+' g Reis'))
        self.assertIsNone(parse_line('0.00000000001 g Reis'))
        self.assertEqual(clean_rooms([{'id':' a ','name':' Küche '}]),[{'id':'a','name':'Küche'}])
        with self.assertRaises(ValueError): clean_rooms([{'id':'a','name':'Bad'},{'id':' a ','name':'Küche'}])
        with self.assertRaises(ValueError): assign_rooms([None],[])

    def test_maintenance_recurring_history_and_concurrency(self):
        from household_test.maintenance import change_maintenance,maintenance_summary,unlink_rooms
        today=date(2026,1,31)
        self.data['rooms']=[{'id':'k','name':'Küche'}]
        change_maintenance(self.data,{'action':'maintenance_add','name':'Filter','due':'2026-01-30','unit':'months','interval':1,'room_id':'k','entity':'sensor.filter'},today)
        item=self.data['maintenance'][0]
        self.assertEqual(maintenance_summary(self.data,today)[0]['status'],'overdue')
        p={'action':'maintenance_complete','id':item['id'],'version':1,'completed_on':'2026-01-31','completion_note':'Gewechselt'}
        change_maintenance(self.data,p,today,'A')
        self.assertEqual(item['due'],'2026-02-28')
        self.assertEqual(item['history'][0]['actor'],'A')
        self.assertEqual(item['history'][0]['scheduled_due'],'2026-01-30')
        self.assertEqual(maintenance_summary(self.data,today)[0]['status'],'soon')
        self.assertNotIn('history',maintenance_summary(self.data,today)[0])
        with self.assertRaises(ValueError): change_maintenance(self.data,p,today)
        unlink_rooms(self.data,[])
        self.assertEqual(item['room_id'],'')
        self.assertEqual(item['history'][0]['room_name'],'Küche')
        change_maintenance(self.data,{'action':'maintenance_archive','id':item['id'],'version':3,'archived':True},today)
        self.assertEqual(maintenance_summary(self.data,today)[0]['status'],'archived')
        self.assertEqual(len(item['history']),1)

    def test_maintenance_one_time_and_validation(self):
        from household_test.maintenance import change_maintenance,maintenance_summary,next_due
        today=self.week
        p={'action':'maintenance_add','name':'Garantie','due':today.isoformat(),'unit':'once','interval':1,'category':'warranty'}
        for bad in ({'due':'2026-02-30'},{'interval':True},{'unit':'hour'},{'room_id':'unknown'},{'entity':'invalid'},{'category':'invalid'}):
            with self.assertRaises(ValueError): change_maintenance(self.data,{**p,**bad},today)
        change_maintenance(self.data,p,today)
        item=self.data['maintenance'][0]
        c={'action':'maintenance_complete','id':item['id'],'version':1}
        with self.assertRaises(ValueError): change_maintenance(self.data,{**c,'completed_on':(today+timedelta(days=1)).isoformat()},today)
        change_maintenance(self.data,c,today)
        self.assertEqual(maintenance_summary(self.data,today)[0]['status'],'completed')
        with self.assertRaises(ValueError): change_maintenance(self.data,{**c,'version':2},today)
        self.assertEqual(next_due(date(2024,2,29),'years',1),'2025-02-28')
        self.data['settings']={'maintenance_enabled':False}
        self.assertFalse(planner.preferences(self.data)['maintenance_enabled'])
        self.assertNotIn('maintenance',planner.reset_household(self.data,'RESET'))

    def test_backup_full_roundtrip_and_media(self):
        from household_test.backup import create_archive,read_archive,install_media,rests
        from household_test.recipe_media import Media
        from household_test.recipe_library import save_recipe
        from household_test.shopping import change_shopping
        from PIL import Image
        import tempfile,io,base64,zipfile,json
        planner.ensure(self.data,self.week)
        self.data['settings']={'password_hash':'private','meal_calendar':'calendar.test'}
        self.data['people'][0]['reminder']['enabled']=True
        self.data['people'][0]['reminder']['service']='mobile_app_test'
        change_shopping(self.data,{'action':'shopping_add','name':'Milch'})
        with tempfile.TemporaryDirectory() as a,tempfile.TemporaryDirectory() as b:
            media=Media(a); target=Media(b)
            raw=io.BytesIO(); Image.new('RGB',(800,600),'red').save(raw,'JPEG')
            save_recipe(self.data,{'action':'recipe_add','title':'Pasta','images':[base64.b64encode(raw.getvalue()).decode()]},media)
            archive=io.BytesIO(); create_archive(self.data,'all',media,archive)
            with zipfile.ZipFile(archive) as z:
                doc=json.loads(z.read('alltagshub.json'))
                self.assertNotIn('password_hash',doc['data']['settings'])
            current=planner.initial(); current['settings']={'password_hash':'retained'}
            self.data['weeks'][self.week.isoformat()][0].update(skipped=True,superseded=True); archive=io.BytesIO(); create_archive(self.data,'all',media,archive)
            restored,scope,counts=read_archive(archive,current,self.week)
            self.assertEqual(scope,'all')
            # Whoever restores hears that reminders wait to be switched on again, and only when there were some.
            self.assertTrue(rests(archive,restored)); quiet=io.BytesIO(); create_archive(restored,'all',media,quiet); self.assertFalse(rests(quiet,read_archive(quiet,current,self.week)[0]))
            self.assertEqual(counts['recipes'],1)
            self.assertEqual(restored['settings']['password_hash'],'retained')
            self.assertFalse(restored['people'][0]['reminder']['enabled'])
            self.assertEqual(restored['weeks'],self.data['weeks'])
            self.assertEqual(restored['shopping'],self.data['shopping'])
            ref=restored['recipes'][0]['images'][0]
            self.assertFalse(target.file(ref).exists())
            install_media(archive,target)
            self.assertTrue(target.file(ref,True).exists())
            self.assertEqual(target.file(ref).read_bytes(),media.file(ref).read_bytes())

    def test_backup_module_and_invalid_archive(self):
        from household_test.backup import create_archive,read_archive,Backup
        from household_test.recipe_media import Media
        import tempfile,io,zipfile,json,base64
        with tempfile.TemporaryDirectory() as path:
            media=Media(path); self.data['shopping']=[{'id':'s','name':'Milch','quantity':'1 l','category':'dairy','note':'','done':False}]
            file=io.BytesIO(); create_archive(self.data,'shopping',media,file)
            current=planner.initial(); current['pantry']=[{'id':'keep'}]
            out,scope,counts=read_archive(file,current,self.week)
            self.assertEqual(out['pantry'],current['pantry'])
            self.assertEqual(out['shopping'],self.data['shopping'])
            self.assertNotIn('shopping',current)
            bad=io.BytesIO()
            with zipfile.ZipFile(bad,'w') as z:
                z.writestr('alltagshub.json',json.dumps({'format':'alltagshub','schema':1,'scope':'shopping','data':{'shopping':self.data['shopping']}}))
                z.writestr('../outside','bad')
            with self.assertRaises(ValueError): read_archive(bad,current,self.week)
            b=Backup(path); c=b.start('admin','import',3)
            try:
                with self.assertRaises(ValueError): b.get('other',c['session'])
                with self.assertRaises(ValueError): b.chunk(c,1,'YWJj')
                self.assertEqual(b.chunk(c,0,base64.b64encode(b'abc').decode())['received'],3)
            finally: b.close()

    def test_recipe_transfer_replay_exact_only(self):
        from household_test.recipe_upload import Upload
        import base64
        u=Upload()
        enc=lambda raw: base64.b64encode(raw).decode()
        try:
            s=u.start('a',6,True)['session']
            self.assertEqual(u.chunk('a',s,0,enc(b'abc'))['received'],3)
            self.assertEqual(u.chunk('a',s,0,enc(b'abc'))['received'],3)
            with self.assertRaises(ValueError): u.chunk('a',s,0,enc(b'abd'))
            with self.assertRaises(ValueError): u.chunk('b',s,0,enc(b'abc'))
            self.assertEqual(u.chunk('a',s,3,enc(b'def'))['received'],6)
            with self.assertRaises(ValueError): u.chunk('a',s,0,enc(b'abc'))
            self.assertEqual(u.chunk('a',s,3,enc(b'def'))['received'],6)
            c=u.get('a',s); c['file'].seek(0)
            self.assertEqual(c['file'].read(),b'abcdef')
        finally: u.close()

    def test_backup_upload_replay_exact_only(self):
        from household_test.backup import Backup
        import tempfile,base64
        enc=lambda raw: base64.b64encode(raw).decode()
        with tempfile.TemporaryDirectory() as path:
            b=Backup(path); c=b.start('admin','import',6)
            try:
                self.assertEqual(b.chunk(c,0,enc(b'abc'))['received'],3)
                self.assertEqual(b.chunk(c,0,enc(b'abc'))['received'],3)
                with self.assertRaises(ValueError): b.chunk(c,0,enc(b'abd'))
                self.assertEqual(b.chunk(c,3,enc(b'def'))['received'],6)
                with self.assertRaises(ValueError): b.chunk(c,0,enc(b'abc'))
                self.assertEqual(b.chunk(c,3,enc(b'def'))['received'],6)
                c['file'].seek(0); self.assertEqual(c['file'].read(),b'abcdef')
                c['candidate']={}
                with self.assertRaises(ValueError): b.chunk(c,3,enc(b'def'))
            finally: b.close()

    def test_backup_download_replay_last_only(self):
        from household_test.backup import Backup,BLOCK
        import tempfile,base64
        with tempfile.TemporaryDirectory() as path:
            b=Backup(path); c=b.start('admin','export')
            try:
                raw=b'x'*BLOCK+b'abc'; c['file'].write(raw); c['size']=len(raw)
                first=b.chunk(c,0); self.assertEqual(b.chunk(c,0),first)
                last=b.chunk(c,BLOCK); self.assertEqual(b.chunk(c,BLOCK),last)
                self.assertEqual(last['received'],len(raw))
                self.assertEqual(base64.b64decode(first['chunk'])+base64.b64decode(last['chunk']),raw)
                with self.assertRaises(ValueError): b.chunk(c,0)
            finally: b.close()

    def test_recipe_transfer_expiry_after_valid_block_only(self):
        from household_test.recipe_upload import Upload
        from unittest.mock import patch
        u=Upload()
        try:
            with patch('household_test.recipe_upload.monotonic',return_value=100):
                session=u.start('a',6,True)['session']
                c=u.get('a',session); f=c['file']
            with patch('household_test.recipe_upload.monotonic',return_value=500):
                with self.assertRaises(ValueError): u.chunk('a',session,1,'YWJj')
                self.assertEqual(c['last'],100)
                u.chunk('a',session,0,'YWJj')
                self.assertEqual(c['last'],500)
            with patch('household_test.recipe_upload.monotonic',return_value=1401):
                u.expire()
                self.assertIsNone(u.current); self.assertTrue(f.closed)
                self.assertIsNone(u.progress)
        finally: u.close()

    def test_backup_transfer_expiry_after_valid_block_only(self):
        from household_test.backup import Backup
        from unittest.mock import patch
        import tempfile
        with tempfile.TemporaryDirectory() as path:
            b=Backup(path)
            try:
                with patch('household_test.backup.monotonic',return_value=100):
                    c=b.start('admin','import',6); f=c['file']
                with patch('household_test.backup.monotonic',return_value=500):
                    b.get('admin',c['session'])
                    with self.assertRaises(ValueError): b.chunk(c,1,'YWJj')
                    self.assertEqual(c['last'],100)
                    b.chunk(c,0,'YWJj'); self.assertEqual(c['last'],500)
                with patch('household_test.backup.monotonic',return_value=1401):
                    b.expire()
                    self.assertIsNone(b.current); self.assertTrue(f.closed)
            finally: b.close()

    def test_batch_shopping_atomic_and_duplicate_safe(self):
        from household_test.shopping import change_shopping
        p={'action':'shopping_add_many','items':[{'name':'Reis','quantity':'250 g'},{'name':' reis ','quantity':'250 g'},{'name':'Reis','quantity':'500 g'},{'name':'Salz'}]}
        change_shopping(self.data,p)
        self.assertEqual(len(self.data['shopping']),3)
        change_shopping(self.data,p)
        self.assertEqual(len(self.data['shopping']),3)
        before=[dict(x) for x in self.data['shopping']]
        with self.assertRaises(ValueError): change_shopping(self.data,{'action':'shopping_add_many','items':[{'name':'New'},{'name':''}]})
        self.assertEqual(self.data['shopping'],before)
        self.data['shopping'][0]['done']=True
        change_shopping(self.data,p)
        self.assertEqual(len(self.data['shopping']),4)

    def test_meal_manual_original_portions_and_known_yield_precedence(self):
        from household_test.meals import change_meals,meal_week
        from household_test.ingredients import ingredient_report
        self.data['recipes']=[{'id':'r','title':'Pasta','yield':'','ingredients':'250 g Nudeln'}]
        p={'action':'meal_add','date':self.week.isoformat(),'slot':'dinner','servings':4,'base_servings':2,'recipe_id':'r','title':'Pasta'}
        change_meals(self.data,p,self.week)
        self.assertEqual(meal_week(self.data,self.week)[0]['base_servings'],2)
        self.assertEqual(ingredient_report(self.data,self.week)['items'][0]['needed'],500)
        self.data['recipes'][0]['yield']='für 4 Personen'
        self.assertEqual(ingredient_report(self.data,self.week)['items'][0]['needed'],250)
        for bad in (True,-1,101,'2'):
            with self.assertRaises(ValueError): change_meals(self.data,{**p,'base_servings':bad},self.week)
        self.assertEqual(len(self.data['meals']),1)

    def test_new_native_metrics_respect_modules_and_date(self):
        from household_test.metrics import metrics
        today=self.week
        self.data['recipes']=[{'id':'r','title':'Pasta'}]
        self.data['shopping']=[{'done':False}]
        self.data['pantry']=[{'quantity':1,'minimum':0,'expiry':today.isoformat()},{'quantity':1,'minimum':0,'expiry':(today-timedelta(days=1)).isoformat()},{'quantity':1,'minimum':0,'expiry':''}]
        self.data['meals']=[{'id':'m','date':today.isoformat(),'slot':'dinner','recipe_id':'r','title':'Pasta'}]
        m=metrics(self.data,today)
        self.assertEqual((m['recipes_count'],m['meals_today'],m['expired_stock']),(1,1,1))
        self.assertTrue(m['has_shopping']); self.assertTrue(m['has_expired_stock'])
        self.assertEqual(metrics(self.data,today+timedelta(days=1))['expired_stock'],2)
        self.data['settings']={k+'_enabled':False for k in ('shopping','pantry','recipes','meals')}
        m=metrics(self.data,today)
        for k in ('recipes_count','meals_today','expired_stock','has_shopping','has_expired_stock'): self.assertNotIn(k,m)

    def test_task_checklist_progress_independent_and_preserved(self):
        from datetime import datetime
        task=self.data['tasks'][0]
        task.update(priority='high',checklist=['Mirror','Floor'])
        planner.ensure(self.data,self.week)
        rows=self.data['weeks'][self.week.isoformat()]
        self.assertEqual(len(rows),2)
        planner.toggle_checklist(rows[0],'Mirror',True)
        self.assertEqual(rows[0]['checklist_done'],['Mirror'])
        self.assertEqual(rows[1]['checklist_done'],[])
        self.assertTrue(all(not r['checklist_done'] for r in planner.generate(self.data,self.week+timedelta(days=7))))
        changed={**task,'checklist':['Mirror','Sink']}
        planner.configure(self.data,self.data['people'],[changed],self.week)
        self.assertEqual(rows[0]['checklist_done'],['Mirror'])
        self.assertEqual(rows[0]['checklist'],['Mirror','Sink'])
        self.assertFalse(rows[0]['done'])
        planner.toggle_done(rows[0],True,datetime.now())
        with self.assertRaises(ValueError): planner.toggle_checklist(rows[0],'Sink',True)
        planner.toggle_done(rows[0],False,datetime.now())
        planner.toggle_checklist(rows[0],'Mirror',False)
        self.assertEqual(rows[0]['checklist_done'],[])

    def test_task_checklist_validation_and_legacy_backup(self):
        from household_test.backup import validated,export_data
        task=self.data['tasks'][0]
        for patch in ({'priority':'urgent'},{'checklist':['A',' A ']},{'checklist':'A'},{'checklist':['x'*161]},{'checklist':[str(i) for i in range(31)]}):
            with self.assertRaises(ValueError): planner.clean(self.data['people'],[{**task,**patch}],self.week)
        task.update(priority='high',checklist=['A','B'])
        planner.ensure(self.data,self.week)
        row=self.data['weeks'][self.week.isoformat()][0]
        planner.toggle_checklist(row,'A',True)
        archive=export_data(self.data,'all')
        restored=validated(archive,'all',planner.initial(),self.week)
        self.assertEqual(restored['weeks'],self.data['weeks'])
        self.assertEqual(restored['tasks'][0]['priority'],'high')
        archive['weeks'][self.week.isoformat()][0]['checklist_done']=['unknown']
        with self.assertRaises(ValueError): validated(archive,'all',planner.initial(),self.week)
        for t in archive['tasks']:
            for key in ('priority','checklist'): t.pop(key,None)
        for items in archive['weeks'].values():
            for item in items:
                for key in ('priority','checklist','checklist_done'): item.pop(key,None)
        restored=validated(archive,'all',planner.initial(),self.week)
        self.assertEqual(restored['tasks'][0]['priority'],'normal')
        self.assertEqual(restored['weeks'][self.week.isoformat()][0]['checklist_done'],[])

    def test_one_time_due_date_and_missed_week_recovery(self):
        from datetime import datetime
        due=self.week+timedelta(days=2)
        task={**self.data['tasks'][0],'mode':'once','due_date':due.isoformat(),'checklist':['A']}
        planner.configure(self.data,self.data['people'],[task],self.week)
        rows=self.data['weeks'][self.week.isoformat()]
        self.assertEqual(len(rows),1)
        self.assertEqual(rows[0]['date'],due.isoformat())
        self.assertTrue(rows[0]['one_time'])
        self.assertEqual(planner.generate(self.data,self.week+timedelta(days=7)),[])
        planner.toggle_done(rows[0],True,datetime.now())
        self.assertFalse(planner.ensure(self.data,self.week))
        self.assertEqual(len(rows),1)
        self.data['weeks']={}
        later=self.week+timedelta(days=14)
        self.assertTrue(planner.ensure(self.data,later))
        old=self.data['weeks'][self.week.isoformat()]
        self.assertEqual(len(old),1)
        self.assertEqual(old[0]['date'],due.isoformat())
        self.assertFalse(old[0]['done'])
        self.assertFalse(planner.ensure(self.data,later))
        planner.toggle_done(old[0],True,datetime.now())
        planner.ensure(self.data,later+timedelta(weeks=20))
        self.assertTrue(old[0]['done'])
        self.assertEqual(len([r for rs in self.data['weeks'].values() for r in rs if r.get('one_time')]),1)

    def test_one_time_rescheduling_and_backup(self):
        from household_test.backup import validated,export_data
        task={**self.data['tasks'][0],'mode':'once','due_date':self.week.isoformat()}
        planner.configure(self.data,self.data['people'],[task],self.week)
        new=self.week+timedelta(days=9)
        planner.configure(self.data,self.data['people'],[{**task,'due_date':new.isoformat()}],self.week)
        self.assertEqual(self.data['weeks'][self.week.isoformat()],[])
        planner.ensure(self.data,new)
        rows=self.data['weeks'][planner.monday(new).isoformat()]
        self.assertEqual(len(rows),1)
        self.assertEqual(rows[0]['date'],new.isoformat())
        restored=validated(export_data(self.data,'all'),'all',planner.initial(),new)
        self.assertEqual(restored['weeks'],self.data['weeks'])
        self.assertEqual(restored['tasks'][0]['due_date'],new.isoformat())
        for bad in ('','2026-02-30','2300-01-01'):
            with self.assertRaises(ValueError): planner.clean(self.data['people'],[{**task,'due_date':bad}],self.week)

    def test_project_progress_and_backup(self):
        from datetime import datetime
        from household_test.backup import validated,export_data
        base=self.data['tasks'][0]
        tasks=[{**base,'project':' Garden ','count':2},{**base,'id':'once','project':'garden','mode':'once','due_date':self.week.isoformat()},{**base,'id':'unscheduled','project':'Garden','planned':False}]
        planner.configure(self.data,self.data['people'],tasks,self.week)
        rows=self.data['weeks'][self.week.isoformat()]
        rec=[r for r in rows if r['task']=='t']; one=next(r for r in rows if r['task']=='once')
        planner.toggle_done(rec[0],True,datetime.now())
        planner.toggle_done(one,True,datetime.now())
        groups=planner.project_summary(self.data,self.week)
        self.assertEqual(len(groups),1)
        self.assertEqual((groups[0]['done'],groups[0]['total'],groups[0]['open'],groups[0]['unscheduled']),(1,3,1,1))
        planner.toggle_done(rec[1],True,datetime.now())
        self.assertEqual(planner.project_summary(self.data,self.week)[0]['done'],2)
        planner.ensure(self.data,self.week+timedelta(days=7))
        self.assertEqual(planner.project_summary(self.data,self.week+timedelta(days=7))[0]['done'],1)
        restored=validated(export_data(self.data,'all'),'all',planner.initial(),self.week)
        self.assertEqual(restored['tasks'][0]['project'],'Garden')
        self.assertEqual(restored['weeks'],self.data['weeks'])
        for bad in (None,'x'*101,'A\nB'):
            with self.assertRaises(ValueError): planner.clean_project(bad)

    def test_self_assignment_identity_and_permissions(self):
        from datetime import datetime
        self.data['people'][0]['entity']='person.a'; self.data['people'][1]['entity']='person.b'
        owners={'person.a':'user_a','person.b':'user_b'}
        self.assertEqual(planner.claim_person(self.data['people'],'user_a',owners.get),'a')
        self.assertEqual(planner.claim_person(self.data['people'],'other',owners.get),'')
        self.assertEqual(planner.claim_person(self.data['people'],'user_a',lambda _: 'user_a'),'')
        planner.ensure(self.data,self.week)
        r=self.data['weeks'][self.week.isoformat()][0]
        r.update(person='',person_name='Nicht zugeteilt')
        planner.self_assign(self.data,r['id'],'a',False,self.week)
        self.assertEqual(r['person'],'a')
        with self.assertRaises(ValueError): planner.self_assign(self.data,r['id'],'b',False,self.week)
        with self.assertRaises(ValueError): planner.self_assign(self.data,r['id'],'b',True,self.week)
        planner.self_assign(self.data,r['id'],'a',True,self.week)
        self.assertEqual(r['person'],'')
        self.data['tasks'][0]['fixed']='b'
        with self.assertRaises(ValueError): planner.self_assign(self.data,r['id'],'a',False,self.week)
        planner.self_assign(self.data,r['id'],'b',False,self.week)
        with self.assertRaises(ValueError): planner.self_assign(self.data,r['id'],'b',True,self.week)
        planner.toggle_done(r,True,datetime.now())
        with self.assertRaises(ValueError): planner.self_assign(self.data,r['id'],'b',True,self.week)

    def test_dashboard_migration_keeps_existing_preferences(self):
        from household_test.dashboard import LEGACY_WIDGETS,WIDGETS,user_layout
        old={'order':list(reversed(LEGACY_WIDGETS)),'visible':['today'],'person':'a','start':'week'}
        new=user_layout({'u':old},'u',[{'id':'a'}])
        self.assertEqual(new['order'][:6],old['order'])
        self.assertEqual(new['order'][6:],list(WIDGETS[6:]))
        self.assertEqual(new['visible'],['today',*WIDGETS[6:]])
        self.assertEqual(new['person'],'a')
        self.assertEqual(new['start'],'week')
        self.assertEqual(old['visible'],['today'])

    def test_global_search_module_filter_and_bounded_summaries(self):
        from household_test.search import search_household
        self.data['tasks'][0].update(name='Küche reinigen',project='Küche',description='Boden',checklist=['Spüle'])
        self.data['shopping']=[{'id':'s','name':'Küchenrolle','quantity':'2','note':''}]
        self.data['recipes']=[{'id':str(i),'title':'Küchenrezept '+str(i),'categories':[],'ingredients':'Pasta','images':['private-image']} for i in range(20)]
        self.data['meals']=[{'id':'m','title':'Küche Pasta','date':self.week.isoformat(),'note':''}]
        self.data['pantry']=[{'id':'p','name':'Reis','location':'Küche','note':''}]
        self.data['maintenance']=[{'id':'w','name':'Küche Filter','due':self.week.isoformat(),'note':''}]
        self.data['inventory']=[{'id':'i','name':'Küchenmaschine','room_id':'','brand':'Acme','model':'K1','serial':'SN-9','note':''}]
        from copy import deepcopy
        before=deepcopy(self.data)
        groups={g['kind']:g for g in search_household(self.data,'KUCHE',self.week)['groups']}
        self.assertEqual(set(groups),{'tasks','projects','shopping','pantry','recipes','meals','maintenance','inventory'})
        self.assertEqual(search_household(self.data,'SN-9',self.week,'inventory')['groups'][0]['items'][0]['id'],'i')
        self.assertEqual(groups['recipes']['total'],20)
        self.assertEqual(len(groups['recipes']['items']),12)
        self.assertEqual(set(groups['recipes']['items'][0]),{'id','title','detail','date'})
        self.assertEqual(self.data,before)
        self.assertEqual(search_household(self.data,'küche spüle',self.week,'tasks')['groups'][0]['items'][0]['id'],'t')
        self.assertEqual(search_household(self.data,'x',self.week),{'groups':[]})
        self.data.setdefault('settings',{})['recipes_enabled']=False
        self.assertEqual(search_household(self.data,'Pasta',self.week,'recipes'),{'groups':[]})
        for q,k in [(None,'all'),('x'*201,'all'),('Pasta','unknown')]:
            with self.assertRaises(ValueError): search_household(self.data,q,self.week,k)

    def test_search_finds_trips_vehicles_and_pets_by_name_only(self):
        from household_test.search import search_household
        self.data.setdefault('settings',{}).update(trips_enabled=True,vehicles_enabled=True,pets_enabled=True)
        self.data['trips']={'rows':[{'id':'t1','title':'Ostsee','place':'Geheimort','stay':'Haus Möwe','start':'2027-07-01','end':'2027-07-08','code':'0482','contact':'Vermieterin','link':'https://example.org/buchung'}],'templates':[]}
        self.data['vehicles']=[{'id':'v1','name':'Ostseebulli','plate':'XY-Z 12'}]
        self.data['pets']=[{'id':'p1','name':'Ostsee-Bruno','chip':'276098','vet':{'name':'Praxis'},'note':'Tablette'}]
        groups={g['kind']:g for g in search_household(self.data,'ostsee',self.week)['groups']}
        self.assertEqual({k:groups[k]['items'][0]['id'] for k in ('trips','vehicles','pets')},{'trips':'t1','vehicles':'v1','pets':'p1'})
        self.assertEqual({r['detail'] for g in ('trips','vehicles','pets') for r in groups[g]['items']},{''})
        for hidden in ('0482','Geheimort','Möwe','Vermieterin','example.org','XY-Z','276098','Praxis','Tablette'):
            self.assertEqual(search_household(self.data,hidden,self.week),{'groups':[]},hidden)
        self.assertEqual([g['kind'] for g in search_household(self.data,'ostsee',self.week,'pets')['groups']],['pets'])
        self.data['settings'].update(trips_enabled=False,vehicles_enabled=False,pets_enabled=False)
        self.assertEqual(search_household(self.data,'ostsee',self.week),{'groups':[]})

    def test_dashboard_layout_independent_users(self):
        from household_test.dashboard import default_layout,clean_layout,user_layout
        people=[{'id':'a'},{'id':'b'}]
        layout=default_layout(); layout['person']='a'; layout['start']='week'
        layout['order'].reverse(); layout['visible']=['shopping','today']
        saved=clean_layout(layout,people)
        self.assertEqual(saved['visible'],['shopping','today'])
        self.assertEqual(user_layout({'u1':saved},'u1',people),saved)
        self.assertEqual(user_layout({'u1':saved},'u2',people),default_layout())
        self.assertEqual(user_layout({'u1':saved},'u1',[] )['person'],'')
        self.assertEqual(saved['person'],'a')
        for bad in ({'order':['today']*6},{'visible':['unknown']},{'person':'missing'},{'start':'other'}):
            with self.assertRaises(ValueError): clean_layout({**layout,**bad},people)
        cal=clean_layout({**layout,'calendars':{'ids':['calendar.home','calendar.work'],'kinds':{'calendar.work':'holiday'},'dashboard':True}},people)
        self.assertEqual(cal['calendars'],{'ids':['calendar.home','calendar.work'],'kinds':{'calendar.work':'holiday'},'dashboard':True})
        self.assertEqual(user_layout({'u1':cal},'u1',people)['calendars']['ids'],['calendar.home','calendar.work'])
        for bad in ({'ids':['https://x']},{'ids':['calendar.a']*2},{'ids':['calendar.'+str(i) for i in range(21)]},{'ids':['calendar.a'],'kinds':{'calendar.b':'holiday'}},{'ids':['calendar.a'],'kinds':{'calendar.a':'normal'}},{'ids':[],'dashboard':'yes'}):
            with self.assertRaises(ValueError): clean_layout({**layout,'calendars':bad},people)

    def test_dashboard_meals_only_today_and_disabled(self):
        from household_test.dashboard import today_meals
        from household_test.meals import change_meals
        for n in range(7):
            change_meals(self.data,{'action':'meal_add','date':self.week.isoformat(),'slot':'dinner','servings':2,'title':'Suppe'},self.week)
        change_meals(self.data,{'action':'meal_add','date':(self.week+timedelta(days=1)).isoformat(),'slot':'lunch','servings':1,'title':'Pasta'},self.week)
        report=today_meals(self.data,self.week)
        self.assertEqual(report['total'],7)
        self.assertEqual(len(report['items']),5)
        self.assertTrue(all(x['title']=='Suppe' for x in report['items']))
        self.data.setdefault('settings',{})['meals_enabled']=False
        self.assertEqual(today_meals(self.data,self.week),{'items':[],'total':0})

    def test_native_metrics_counts_and_date_rollover(self):
        from household_test.metrics import metrics
        today=self.week
        def row(n,day,done=False,skipped=False): return {'id':str(n),'date':day.isoformat(),'done':done,'skipped':skipped}
        self.data['weeks']={(today-timedelta(days=7)).isoformat():[row(1,today-timedelta(days=2)),row(2,today-timedelta(days=1),True)],
                            today.isoformat():[row(3,today),row(4,today,True),row(5,today,False,True),row(6,today+timedelta(days=1))]}
        m=metrics(self.data,today)
        self.assertEqual((m['open_tasks'],m['tasks_today'],m['overdue_tasks']),(3,1,1))
        self.assertEqual(m['tasks_completed_today'],1)
        self.assertAlmostEqual(m['completion_rate'],33.3)
        self.assertTrue(m['has_overdue'])
        tomorrow=metrics(self.data,today+timedelta(days=1))
        self.assertEqual((tomorrow['tasks_today'],tomorrow['overdue_tasks']),(1,2))
        self.assertIsNone(metrics(planner.initial(),today)['completion_rate'])

    def test_native_metrics_modules_and_meal_date(self):
        from household_test.metrics import metrics,SENSOR_DEFS,BINARY_DEFS
        today=self.week
        self.data['shopping']=[{'done':False},{'done':True}]
        self.data['pantry']=[{'quantity':1,'minimum':2},{'quantity':2,'minimum':2}]
        self.data['maintenance']=[{'archived':False,'completed':False,'due':today.isoformat()},{'archived':True,'completed':False,'due':today.isoformat()},{'archived':False,'completed':False,'due':(today+timedelta(days=1)).isoformat()}]
        self.data['recipes']=[{'id':'r','title':'Updated dish'}]
        self.data['meals']=[{'id':'a','date':today.isoformat(),'slot':'dinner','recipe_id':'','title':'Dinner'},{'id':'b','date':today.isoformat(),'slot':'lunch','recipe_id':'r','title':'Old dish'},{'id':'c','date':(today+timedelta(days=1)).isoformat(),'slot':'breakfast','recipe_id':'','title':'Tomorrow'}]
        m=metrics(self.data,today)
        self.assertEqual((m['shopping_items'],m['low_stock'],m['due_maintenance']),(1,1,1))
        self.assertTrue(m['has_low_stock']); self.assertTrue(m['has_due_maintenance'])
        self.assertEqual((m['next_meal'],m['next_meal_date']),('Updated dish',today))
        self.assertEqual(metrics(self.data,today+timedelta(days=1))['next_meal'],'Tomorrow')
        self.assertEqual(len(SENSOR_DEFS),19); self.assertEqual(len(BINARY_DEFS),8)
        self.assertEqual(set(m),{x[0] for x in SENSOR_DEFS+BINARY_DEFS}-{'weekly_xp','weekly_xp_goal','challenges_completed','weekly_goal_met'})
        self.data['settings']={k+'_enabled':False for k in ('shopping','pantry','maintenance','meals')}
        m=metrics(self.data,today)
        for k in ('shopping_items','low_stock','due_maintenance','next_meal','next_meal_date','has_low_stock','has_due_maintenance'): self.assertNotIn(k,m)
        self.assertEqual(metrics(planner.initial(),today)['shopping_items'],0)
        self.assertIsNone(metrics(planner.initial(),today)['next_meal_date'])

    def test_native_room_links_preserve_local_identity(self):
        from household_test.rooms import clean_rooms,resolve_room_links,assign_rooms
        previous=[{'id':'r','name':'Küche'}]
        areas={'k':{'id':'k','name':'Kitchen','ha_floor_id':'eg','ha_floor_name':'Erdgeschoss'}}
        linked=resolve_room_links(clean_rooms([{'id':'r','name':'Küche','ha_area_id':'k','ha_floor_name':'wrong'}]),previous,areas)
        self.assertEqual(linked,[{'id':'r','name':'Küche','ha_area_id':'k','ha_floor_id':'eg','ha_floor_name':'Erdgeschoss'}])
        self.assertEqual(assign_rooms([{'id':'t','room_id':'r'}],linked)[0]['room_name'],'Küche')
        self.assertEqual(resolve_room_links(linked,linked,{}),linked)
        with self.assertRaises(ValueError): resolve_room_links(linked,previous,{})
        with self.assertRaises(ValueError): clean_rooms([*linked,{'id':'b','name':'Bad','ha_area_id':'k'}])
        self.assertEqual(clean_rooms(previous),previous)

    def test_native_room_device_inheritance_and_permissions(self):
        from household_test.rooms import grouped_entity_ids
        from types import SimpleNamespace
        def entity(eid,area=None,device='d',disabled=None):
            return SimpleNamespace(entity_id=eid,area_id=area,device_id=device,disabled_by=disabled)
        entries=[entity('sensor.inherited'),entity('sensor.override','b'),entity('sensor.private'),entity('sensor.disabled',disabled='user'),entity('sensor.unassigned',device='none')]
        result=grouped_entity_ids(entries,{'d':'a'},lambda eid:eid!='sensor.private',{'a','b'})
        self.assertEqual(result,{'a':['sensor.inherited'],'b':['sensor.override']})

    def test_notification_center_opt_in_and_modules(self):
        today=self.week
        p=self.data['people'][0]
        p['reminder']={'enabled':True,'service':'mobile_app_test','language':'de','daily_tasks':False,'maintenance':True,'low_stock':True,'expiry':True,'digest':True}
        self.data['maintenance']=[{'name':'Filter','archived':False,'completed':False,'due':today.isoformat()},{'name':'Archiv','archived':True,'completed':False,'due':today.isoformat()}]
        self.data['pantry']=[{'name':'Milch','quantity':1,'minimum':2,'expiry':today.isoformat()},{'name':'Leer','quantity':0,'minimum':0,'expiry':today.isoformat()}]
        self.data['shopping']=[{'done':False}]
        self.data['meals']=[{'date':today.isoformat()}]
        jobs=planner.reminder_jobs(self.data,today,'08:00')
        self.assertEqual(len(jobs),1)
        message=jobs[0]['message']
        for name in ('Filter','Milch','MHD','Einkaufsartikel: 1','Mahlzeiten heute: 1'): self.assertIn(name,message)
        self.assertNotIn('Archiv',message); self.assertNotIn('Leer',message)
        self.data['reminder_sent']={jobs[0]['key']:today.isoformat()}
        self.assertEqual(planner.reminder_jobs(self.data,today,'08:00'),[])
        self.data['reminder_sent']={}
        self.data['settings']={'maintenance_enabled':False,'pantry_enabled':False,'shopping_enabled':False,'meals_enabled':False}
        message=planner.reminder_jobs(self.data,today,'08:00')[0]['message']
        for name in ('Filter','Milch','MHD','Einkaufsartikel','Mahlzeiten'): self.assertNotIn(name,message)

    def test_notification_quiet_hours_and_legacy_defaults(self):
        cfg=planner.clean_reminder({})
        self.assertTrue(cfg['daily_tasks'])
        self.assertFalse(any(cfg[k] for k in ('maintenance','low_stock','expiry','digest','quiet')))
        cfg=planner.clean_reminder({'quiet':True,'quiet_start':'22:00','quiet_end':'07:00'})
        for t in ('22:00','23:59','00:00','06:59'): self.assertTrue(planner.quiet_at(cfg,t))
        for t in ('07:00','12:00','21:59'): self.assertFalse(planner.quiet_at(cfg,t))
        with self.assertRaises(ValueError): planner.clean_reminder({'quiet':True,'quiet_start':'07:00','quiet_end':'07:00'})
        with self.assertRaises(ValueError): planner.clean_reminder({'digest':'yes'})
        p=self.data['people'][0]
        p['reminder']={'enabled':True,'service':'mobile_app_test','digest':True,'quiet':True,'time':'23:00'}
        self.assertEqual(planner.reminder_jobs(self.data,self.week,'23:00'),[])
        self.assertEqual(planner.reminder_jobs(self.data,self.week,'07:00'),[])

    def test_notification_same_minute_combines_keys(self):
        today=self.week
        p=self.data['people'][0]
        self.data['weeks']={today.isoformat():[{'id':'x','person':p['id'],'date':today.isoformat(),'name':'Test','done':False}]}
        p['reminder']={'enabled':True,'service':'mobile_app_test','time':'08:00','overdue':True,'overdue_time':'08:00','digest':True}
        jobs=planner.reminder_jobs(self.data,today,'08:00')
        self.assertEqual(len(jobs),1)
        self.assertEqual(set(jobs[0]['keys']),{p['id']+':daily',p['id']+':overdue'})
        self.data['reminder_sent']={k:today.isoformat() for k in jobs[0]['keys']}
        self.assertEqual(planner.reminder_jobs(self.data,today,'08:00'),[])


    def test_audit_r3_start_date_vacation_and_multi_weekly(self):
        task=dict(self.data['tasks'][0],start_date='2026-12-02',count=3)
        self.data['people'],self.data['tasks']=planner.clean(self.data['people'],[task],self.week)
        self.data['settings']=planner.clean_preferences({'vacations':[{'start':'2026-12-02','end':'2026-12-04'}]})
        rows=planner.generate(self.data,self.week)
        self.assertEqual(len(rows),2)
        self.assertTrue(all(r['date'] in ('2026-12-05','2026-12-06') for r in rows))
        self.data['tasks'][0]['vacation_keep']=True
        self.assertEqual(len(planner.generate(self.data,self.week)),3)
        self.assertTrue(all(r['date']>='2026-12-02' for r in planner.generate(self.data,self.week)))

    def test_audit_r3_monthly_distribution_and_no_repeat(self):
        tasks=[dict(self.data['tasks'][0],id=f'm{i}',mode='monthly',monthly_flexible=True,monthday=1,minutes=30) for i in range(12)]
        self.data['people'],self.data['tasks']=planner.clean(self.data['people'],tasks,self.week)
        first=planner.monthly_dates(self.data,2026,12,self.week)
        self.assertEqual(len(first),12)
        self.assertGreater(len(set(first.values())),1)
        for offset in range(5):
            week=self.week+timedelta(weeks=offset)
            planner.ensure(self.data,week)
        actual=[r for rows in self.data['weeks'].values() for r in rows if r['date'].startswith('2026-12')]
        self.assertEqual(len({r['task'] for r in actual}),12)
        self.assertEqual(len(actual),12)

    def test_audit_r3_device_effort_and_ambiguous_completion(self):
        from datetime import datetime
        from household_test.challenges import scored_rows,earned_by_person
        rule={'entity':'vacuum.test','from':'returning','to':'docked'}
        tasks=[dict(self.data['tasks'][0],id='machine',assignment_kind='device',assigned_device='vacuum.test',machine_minutes=45,minutes=0,device=rule,count=1),
               dict(self.data['tasks'][0],id='prep',assignment_kind='device',assigned_device='vacuum.test',machine_minutes=45,minutes=5,device=rule,count=1,fixed='a')]
        self.data['people'],self.data['tasks']=planner.clean(self.data['people'],tasks,self.week)
        planner.ensure(self.data,self.week)
        rows=self.data['weeks'][self.week.isoformat()]
        machine=next(r for r in rows if r['task']=='machine')
        prep=next(r for r in rows if r['task']=='prep')
        self.assertEqual((machine['person'],machine['minutes'],machine['machine_minutes']),('',0,45))
        self.assertEqual((prep['person'],prep['minutes']),('a',5))
        self.assertEqual(planner.device_complete(self.data,'vacuum.test','returning','docked',self.week,datetime.now()),0)
        self.data['tasks'][0]['device']={}
        if prep['date']==self.week.isoformat():
            self.assertEqual(planner.device_complete(self.data,'vacuum.test','returning','docked',self.week,datetime.now()),1)
            planner.toggle_done(prep,False,datetime.now())
            self.assertEqual(planner.device_complete(self.data,'vacuum.test','returning','docked',self.week,datetime.now()),0)
        planner.toggle_done(prep,True,datetime.now())
        planner.toggle_done(machine,True,datetime.now())
        self.assertEqual(earned_by_person(scored_rows(rows,self.week.isoformat()))['a']['xp'],1)
        self.assertEqual(planner.statistics(self.data,self.week)['1']['total']['planned'],5)

    def test_audit_r3_archive_roundtrip(self):
        from household_test.backup import export_data,validated
        planner.ensure(self.data,self.week)
        later=self.week+timedelta(weeks=20)
        month=self.week.isoformat()[:7]
        original=[r for r in self.data['weeks'][self.week.isoformat()] if r['date'].startswith(month)]
        self.assertGreater(len(original),0)
        with self.assertRaises(ValueError):
            planner.archive_backlog(self.data,later,month,True,'')
        self.assertEqual(planner.archive_backlog(self.data,later,month,True,'ARCHIVE_BACKLOG'),len(original))
        self.assertTrue(all(r.get('backlog_archived') for r in original))
        self.assertEqual(planner.backlog_groups(self.data,later)[-1]['archived'],len(original))
        self.assertTrue(all(r not in planner.visible_rows(self.data,original) for r in original))
        self.assertEqual(planner.archive_backlog(self.data,later,month,False,'ARCHIVE_BACKLOG'),len(original))
        self.assertTrue(all(not r.get('backlog_archived') for r in original))

class ChallengeTests(unittest.TestCase):
    def test_optional_points_and_undo(self):
        from household_test.challenges import challenge_summary
        from copy import deepcopy
        today=date(2026,11,30)
        data={'people':[{'id':'a'},{'id':'b'}],'weeks':{'2026-11-30':[
            {'id':'1','person':'a','date':'2026-11-30','minutes':11,'done':True},
            {'id':'2','person':'b','date':'2026-12-01','minutes':10,'done':False},
            {'id':'3','person':'a','date':'2026-12-01','minutes':20,'done':True,'skipped':True},
            {'id':'1','person':'a','date':'2026-11-30','minutes':11,'done':True}]}}
        self.assertIsNone(challenge_summary(data,today,'a'))
        data['settings']={'challenges_enabled':True}
        before=deepcopy(data)
        result=challenge_summary(data,today,'a')
        self.assertEqual(data,before)
        self.assertEqual(result['household']['points'],3)
        self.assertEqual(result['household']['target'],4)
        self.assertEqual(result['personal']['achievements'],['first','goal'])
        self.assertEqual(len(result['history']),4)
        self.assertIsNone(challenge_summary(data,today,'unknown')['personal'])
        data['weeks']['2026-11-30'][0]['done']=False
        self.assertEqual(challenge_summary(data,today,'a')['personal']['points'],0)
    def test_custom_points_occurrence_and_archive(self):
        from household_test.challenges import challenge_summary,archive_week
        from household_test.backup import export_data,validated
        today=date(2026,11,30); key=today.isoformat()
        data=planner.initial()
        people=[{'id':'a','name':'A','days':list(range(7))}]
        tasks=[{'id':'t','name':'Task','days':[0,1],'count':2,'minutes':15,'fixed':'a','reward_points':125}]
        planner.configure(data,people,tasks,today)
        data['settings']={'challenges_enabled':True}
        rows=data['weeks'][key]
        self.assertEqual(len(rows),2)
        self.assertTrue(all(r['reward_points']==125 for r in rows))
        rows[0]['done']=True
        planner.configure(data,people,[{**tasks[0],'reward_points':0}],today)
        rows=data['weeks'][key]
        self.assertEqual(rows[0]['reward_points'],125)
        self.assertEqual(rows[1]['reward_points'],0)
        rows[1]['done']=True
        self.assertEqual(challenge_summary(data,today,'a')['profile']['xp'],125)
        archive_week(data,key)
        restored=validated(export_data(data,'all'),'all',data,today)
        self.assertEqual(restored['xp_archive'][key]['a']['xp'],125)
        self.assertEqual(restored['weeks'][key][0]['reward_points'],125)
        self.assertEqual(restored['weeks'][key][1]['reward_points'],0)
        with self.assertRaises(ValueError): planner.clean(people,[{**tasks[0],'reward_points':True}],today)

    def test_empty_week_has_no_goal(self):
        from household_test.challenges import challenge_summary
        result=challenge_summary({'settings':{'challenges_enabled':True}},date(2026,11,30))
        self.assertFalse(result['household']['goal_met'])
        self.assertEqual(result['household']['target'],0)
        self.assertFalse(planner.clean_preferences({})['challenges_enabled'])


class OptionalProjectsTests(unittest.TestCase):
    def test_disabled_projects_are_not_searchable_and_keep_assignments(self):
        from household_test.search import search_household
        data={'settings':{'projects_enabled':False},'tasks':[{'id':'t','name':'Cleaning','project':'Secret garden'}]}
        self.assertEqual(search_household(data,'Secret garden',date(2026,11,30)),{'groups':[]})
        self.assertEqual(data['tasks'][0]['project'],'Secret garden')
        data['settings']['projects_enabled']=True
        self.assertEqual(search_household(data,'Secret garden',date(2026,11,30),'projects')['groups'][0]['total'],1)


class TeamChallengeTests(unittest.TestCase):
    def test_team_goals_profile_and_archive(self):
        from household_test.challenges import challenge_summary,archive_week
        today=date(2026,11,30)
        current='2026-11-30'; old='2026-08-03'
        data={'settings':{'challenges_enabled':True},'people':[{'id':'a','name':'A'},{'id':'b','name':'B'}],'weeks':{
            old:[{'id':'old','person':'a','date':old,'minutes':480,'done':True}],
            current:[{'id':'a1','person':'a','date':current,'minutes':20,'done':True},{'id':'b1','person':'b','date':current,'minutes':10,'done':False}]}}
        result=challenge_summary(data,today,'a')
        self.assertEqual(result['profile']['xp'],100)
        self.assertEqual(result['profile']['level'],2)
        self.assertEqual([(g['current'],g['target']) for g in result['goals']],[(4,5),(1,2),(1,2)])
        self.assertEqual([p['id'] for p in result['team']],['a','b'])
        archive_week(data,old)
        self.assertEqual(challenge_summary(data,today,'a')['profile']['xp'],100)
        del data['weeks'][old]
        self.assertEqual(challenge_summary(data,today,'a')['profile']['xp'],100)
        data['weeks'][current][0]['done']=False
        self.assertEqual(challenge_summary(data,today,'a')['profile']['xp'],96)
        self.assertIsNone(challenge_summary(data,today,'unknown')['profile'])
    def test_xp_archive_backup_and_retention(self):
        from household_test.backup import export_data,validated
        from household_test.challenges import archive_week
        today=date(2026,11,30); data=planner.initial()
        old='2026-08-03'; data['xp_archive']={old:{'a':{'xp':4,'completed':1}}}
        archive=export_data(data,'all')
        self.assertEqual(validated(archive,'all',data,today)['xp_archive'],data['xp_archive'])
        archive.pop('xp_archive')
        self.assertEqual(validated(archive,'all',data,today)['xp_archive'],data['xp_archive'])
        data['weeks'][old]=[{'id':'r','person':'a','date':old,'minutes':20,'done':True,'task':'t'}]
        planner.ensure(data,today)
        self.assertNotIn(old,data['weeks'])
        self.assertEqual(data['xp_archive'][old]['a']['xp'],4)


class RewardShopTests(unittest.TestCase):
    def test_rewards_are_personal_and_redemption_does_not_reduce_level(self):
        from household_test.rewards import change_reward,reward_summary,clean_reward_shop
        today=date(2026,11,30); key=today.isoformat()
        data={'settings':{'challenges_enabled':True,'rewards_enabled':True},'revision':1,'people':[{'id':'a'},{'id':'b'}],'weeks':{key:[{'id':'r','person':'a','date':key,'minutes':480,'done':True}]},'xp_archive':{'2026-08-03':{'a':{'xp':100,'completed':2}}}}
        base={'action':'add','revision':1,'title':'Coffee','cost':100}
        change_reward(data,base,today,'a')
        rid=reward_summary(data,today,'a')['rewards'][0]['id']
        self.assertEqual(reward_summary(data,today,'b')['rewards'],[])
        redeem={'action':'redeem','id':rid,'revision':1,'confirmation':'REDEEM_REWARD'}
        with self.assertRaises(ValueError): change_reward(data,redeem,today,'b')
        change_reward(data,redeem,today,'a')
        data['revision']+=1
        self.assertEqual(reward_summary(data,today,'a')['available'],96)
        self.assertEqual(reward_summary(data,today,'a')['earned'],196)
        with self.assertRaises(ValueError): change_reward(data,redeem,today,'a')
        with self.assertRaises(ValueError): change_reward(data,{**redeem,'revision':2},today,'a')
        data['weeks'][key][0]['done']=False
        self.assertEqual(reward_summary(data,today,'a')['available'],0)
        self.assertEqual(clean_reward_shop(data['reward_shop']),data['reward_shop'])
        data['settings']['rewards_enabled']=False
        with self.assertRaises(ValueError): reward_summary(data,today,'a')
    def test_child_reward_requests_are_account_bound_and_debit_only_on_approval(self):
        from household_test.rewards import change_child_reward,child_reward_summary,change_reward
        today=date(2026,11,30); key=today.isoformat()
        data={'settings':{'challenges_enabled':True,'rewards_enabled':True},'revision':1,
              'people':[{'id':'a'},{'id':'b'}],'weeks':{key:[{'id':'r','person':'a','date':key,'minutes':480,'done':True}]},
              'xp_archive':{'2026-08-03':{'a':{'xp':100,'completed':2}}}}
        def act(action,account='kid',person='a',admin=False,**kw):
            change_child_reward(data,{'action':action,'revision':data['revision'],**kw},today,account,person,admin)
            data['revision']+=1
        def view(account='kid',person='a'):
            return child_reward_summary(data,today,account,person)
        act('child_admin_add',admin=True,title='Board game night',cost=100)
        reward=view()['rewards'][0]['id']
        balance=view()['available']
        act('child_request',id=reward)
        request=view()['requests'][0]['id']
        self.assertEqual(view()['available'],balance)
        self.assertEqual(view()['requests'][0]['status'],'pending')
        self.assertEqual(view('other')['requests'],[])
        self.assertEqual(view('kid','b')['requests'],[])
        with self.assertRaises(ValueError): act('child_request',id=reward)
        with self.assertRaises(PermissionError): act('child_admin_approve',id=request,confirmation='APPROVE_CHILD_REWARD')
        with self.assertRaises(ValueError): act('child_admin_approve',account='other',admin=True,id=request,confirmation='APPROVE_CHILD_REWARD')
        with self.assertRaises(ValueError): act('child_admin_approve',admin=True,id=request)
        with self.assertRaises(ValueError): change_child_reward(data,{'action':'child_admin_approve','id':request,'revision':1,'confirmation':'APPROVE_CHILD_REWARD'},today,'kid','a',True)
        act('child_admin_approve',admin=True,id=request,confirmation='APPROVE_CHILD_REWARD')
        self.assertEqual(view()['available'],balance-100)
        self.assertEqual(view()['requests'][0]['status'],'approved')
        self.assertEqual(len(view()['redemptions']),1)
        with self.assertRaises(ValueError): act('child_admin_approve',admin=True,id=request,confirmation='APPROVE_CHILD_REWARD')
        act('child_admin_add',admin=True,title='Picnic',cost=20)
        reward=view()['rewards'][-1]['id']
        act('child_request',id=reward)
        pending=view()['requests'][0]['id']
        act('child_cancel',id=pending)
        self.assertEqual(view()['requests'][0]['status'],'cancelled')
        act('child_request',id=reward)
        pending=view()['requests'][0]['id']
        change_reward(data,{'action':'edit','id':reward,'title':'Picnic','cost':21,'revision':data['revision']},today,'a')
        data['revision']+=1
        with self.assertRaises(ValueError): act('child_admin_approve',admin=True,id=pending,confirmation='APPROVE_CHILD_REWARD')
        act('child_admin_reject',admin=True,id=pending)
        self.assertEqual(view()['requests'][0]['status'],'rejected')
        self.assertEqual(view()['available'],balance-100)

    def test_reward_backup_and_legacy_restore(self):
        from household_test.backup import export_data,validated
        today=date(2026,11,30); data=planner.initial()
        data['reward_shop']={'a':{'rewards':[{'id':'r','title':'Tea','cost':5}],'redemptions':[]}}
        archive=export_data(data,'all')
        self.assertEqual(validated(archive,'all',data,today)['reward_shop'],data['reward_shop'])
        archive.pop('reward_shop')
        self.assertEqual(validated(archive,'all',data,today)['reward_shop'],data['reward_shop'])


class GamificationIntegrationTests(unittest.TestCase):
    def test_metrics_and_optional_notification(self):
        from household_test.metrics import metrics
        today=date(2026,11,30); key=today.isoformat()
        data=planner.initial()
        data['settings']={'challenges_enabled':True}
        data['people']=[{'id':'a','name':'A','reminder':{'enabled':True,'service':'mobile_app_test','time':'08:00','daily_tasks':False,'gamification':True}}]
        data['weeks'][key]=[{'id':'r','person':'a','date':key,'minutes':20,'done':True}]
        m=metrics(data,today)
        self.assertEqual((m['weekly_xp'],m['weekly_xp_goal'],m['challenges_completed'],m['weekly_goal_met']),(4,4,3,True))
        self.assertIn('4/4 Hubits',planner.reminder_jobs(data,today,'08:00')[0]['message'])
        data['reminder_sent']={'a:daily':key}
        self.assertEqual(planner.reminder_jobs(data,today,'08:00'),[])
        data['reminder_sent']={}
        data['settings']['challenges_enabled']=False
        self.assertNotIn('weekly_xp',metrics(data,today))
        self.assertEqual(planner.reminder_jobs(data,today,'08:00'),[])
    def test_dashboard_migration_keeps_order_and_visibility(self):
        from household_test.dashboard import PREVIOUS_WIDGETS,user_layout
        old={'order':list(reversed(PREVIOUS_WIDGETS)),'visible':['today'],'person':'','start':'week'}
        new=user_layout({'u':old},'u',[])
        self.assertEqual(new['order'],old['order']+['challenges'])
        self.assertEqual(new['visible'],['today','challenges'])


class ChallengeAnalyticsTests(unittest.TestCase):
    def test_analytics_archived_and_missing_weeks(self):
        from household_test.challenges import challenge_analytics
        today=date(2026,11,30); data=planner.initial()
        data['people']=[{'id':'a'},{'id':'b'}]
        data['xp_archive']={'2026-11-02':{'a':{'xp':100,'completed':2}}}
        data['weeks']={'2026-11-30':[{'id':'r','person':'a','date':'2026-11-30','minutes':20,'done':True}]}
        result=challenge_analytics(data,today,'a')
        self.assertEqual(len(result['weeks']),12)
        self.assertEqual(result['weeks'][-1]['level'],2)
        self.assertEqual(result['months'][-1]['personal_xp'],104)
        self.assertEqual(result['months'][-1]['goals_recorded'],1)
        self.assertEqual(result['weeks'][-2]['recorded'],0)
        self.assertIsNone(challenge_analytics(data,today,'unknown')['weeks'][-1]['personal_xp'])
        data['weeks']['2026-11-02']=[]
        self.assertEqual(challenge_analytics(data,today,'a')['months'][-1]['personal_xp'],4)


class GeneratedMealTests(unittest.TestCase):
    def setUp(self):
        self.today=date(2026,11,30)
        self.data=planner.initial()
        self.data["people"],self.data["tasks"]=planner.clean([{"id":"a","name":"Fixture","days":[0],"food":{"avoid":"peanuts","dislike":"olives"}}],[],self.today)
        self.recipe={"title":"Rice bowl","note":"","servings":"2","ingredients":"200 g Rice","instructions":"Cook rice","description":"Quick dinner","prep_time":"5 min","cook_time":"10 min","categories":["Dinner"]}
        self.payload={"action":"meal_recipe_add","date":self.today.isoformat(),"slot":"dinner","title":"Rice bowl","servings":4,"recipe_id":"","note":"","cook_id":"a","diners":["a"],"generated_recipe":self.recipe}

    def test_atomic_recipe_meal_reuse_and_ingredient_report(self):
        from household_test.meals import save_generated_meal
        from household_test.ingredients import ingredient_report,add_missing
        from household_test.recipes import clean_recipe
        self.data["recipes"]=[{"id":"different","mela_id":"different",**clean_recipe({"title":"Rice bowl","yield":"2","ingredients":"300 g Rice","instructions":"Cook rice"})}]
        save_generated_meal(self.data,self.payload,self.today)
        linked=self.data["meals"][0]["recipe_id"]
        self.assertNotEqual(linked,"different")
        self.assertEqual(len(self.data["recipes"]),2)
        self.assertEqual(self.data["meals"][0]["diners"],["a"])
        self.assertEqual(ingredient_report(self.data,self.today)["items"][0]["needed"],400)
        self.assertEqual(add_missing(self.data,self.today),1)
        self.assertEqual(add_missing(self.data,self.today),0)
        save_generated_meal(self.data,{**self.payload,"date":"2026-12-01"},self.today)
        self.assertEqual(len(self.data["recipes"]),2)
        self.assertEqual(self.data["meals"][1]["recipe_id"],linked)

    def test_generated_image_is_attached_to_the_new_recipe(self):
        from household_test.meals import save_generated_meal
        save_generated_meal(self.data,{**self.payload,"generated_image":"ignored-here"},self.today,"0"*64+".jpg")
        recipe=next(r for r in self.data["recipes"] if r["id"]==self.data["meals"][0]["recipe_id"])
        self.assertEqual(recipe["images"],["0"*64+".jpg"])
        save_generated_meal(self.data,{**self.payload,"date":"2026-12-01"},self.today,"1"*64+".jpg")
        self.assertEqual(len(self.data["recipes"]),1)
        self.assertEqual(self.data["recipes"][0]["images"],["1"*64+".jpg","0"*64+".jpg"])

    def test_failed_write_leaves_both_collections_unchanged(self):
        from household_test.meals import save_generated_meal
        from copy import deepcopy
        before=deepcopy(self.data)
        for changes in ({"slot":"invalid"},{"diners":["unknown"]},{"generated_recipe":{**self.recipe,"ingredients":""}},{"servings":0}):
            with self.assertRaises(ValueError): save_generated_meal(self.data,{**self.payload,**changes},self.today)
            self.assertEqual(self.data,before)

    def test_food_profile_only_in_unlocked_projection(self):
        from household_test.snapshot import snapshot
        from household_test.access_policy import restricted_snapshot
        planner.ensure(self.data,self.today)
        self.assertEqual(snapshot(self.data,self.today,unlocked=True)["people"][0]["food"]["avoid"],"peanuts")
        self.assertNotIn("food",snapshot(self.data,self.today,unlocked=False)["people"][0])
        self.assertNotIn("people",restricted_snapshot(self.data,self.today,{"role":"kiosk","managed":True,"others":False},""))
        for bad in ({"avoid":"x"*501},{"unknown":"x"},{"avoid":123}):
            with self.assertRaises(ValueError): planner.clean_food(bad)

if __name__=='__main__': unittest.main()


class MealVisualTests(unittest.TestCase):
    def test_bounded_recipe_previews_and_daily_ingredients(self):
        from household_test.recipe_library import recipe_card_previews
        from household_test.ingredients import ingredient_report
        from household_test.recipes import clean_recipe
        from household_test.meals import change_meals
        today=date(2026,11,30); data=planner.initial()
        data['recipes']=[{'id':'r',**clean_recipe({'title':'Soup','yield':'2','ingredients':'200 g carrot','totalTime':'20 min'})}]
        self.assertEqual(recipe_card_previews(data['recipes'],None,['r','missing']),{'items':[{'id':'r','time':'20 min','minutes':20,'image':''}]})
        with self.assertRaises(ValueError): recipe_card_previews(data['recipes'],None,['r']*17)
        for day in (today,today+timedelta(days=1)):
            change_meals(data,{'action':'meal_add','date':day.isoformat(),'slot':'dinner','servings':2,'recipe_id':'r','title':'Soup'},today)
        self.assertEqual(ingredient_report(data,today,today)['items'][0]['needed'],200)
        self.assertEqual(ingredient_report(data,today)['items'][0]['needed'],400)


class SmartReminderTests(unittest.TestCase):
    def test_opt_in_rules_respect_time_modules_and_dedup(self):
        today=date(2026,12,1)
        cfg={'enabled':True,'service':'mobile_app_test','language':'en','daily_tasks':False,'manual_reminders':True,'warranty':True,'meal_gap':True,'unassigned':True,'shopping_pending':True}
        data={'people':[{'id':'p','reminder':cfg,'absences':[]}], 'weeks':{'2026-11-30':[{'id':'t','name':'SECRET_TASK','person':'','date':today.isoformat(),'done':False}]},'household_reminders':[{'title':'SECRET_TITLE','date':today.isoformat(),'time':'07:00','done':False},{'title':'Late','date':today.isoformat(),'time':'09:00','done':False},{'title':'Postponed','date':today.isoformat(),'snooze_date':'2026-12-02','done':False}], 'inventory':[{'name':'SECRET_WARRANTY','warranty_until':'2026-12-31'}], 'shopping':[{'name':'SECRET_GROCERY','done':False}]}
        jobs=planner.reminder_jobs(data,today,'08:00')
        self.assertEqual(len(jobs),1)
        message=jobs[0]['message']
        for expected in ('Due shared reminders: 1','Warranties expiring within 30 days: 1','No lunch or dinner planned','Due unassigned tasks: 1','Open shopping items: 1'):
            self.assertIn(expected,message)
        self.assertNotIn('SECRET',message)
        self.assertEqual(planner.reminder_jobs(data,today,'07:59'),[])
        data['settings']={'maintenance_enabled':False,'shopping_enabled':False,'meals_enabled':False}
        message=planner.reminder_jobs(data,today,'08:00')[0]['message']
        self.assertNotIn('Warranties',message)
        self.assertNotIn('shopping',message)
        self.assertNotIn('lunch',message)
        data['reminder_sent']={jobs[0]['key']:today.isoformat()}
        self.assertEqual(planner.reminder_jobs(data,today,'08:00'),[])
        self.assertFalse(planner.clean_reminder({})['manual_reminders'])
        with self.assertRaises(ValueError): planner.clean_reminder({'meal_gap':'yes'})

    def test_smart_automation_entities_use_date_only_and_respect_modules(self):
        from household_test.metrics import metrics
        today=date(2026,12,1)
        data={'weeks':{'2026-11-30':[{'id':'t','date':'2026-12-01','person':'','done':False}]},'household_reminders':[{'date':'2026-12-01','time':'23:00','done':False},{'date':'2026-12-01','snooze_date':'2026-12-02','done':False}], 'inventory':[{'warranty_until':'2026-12-31'},{'warranty_until':'2026-11-30'}]}
        r=metrics(data,today)
        self.assertEqual(r['reminders_due_by_date'],1)
        self.assertEqual(r['unassigned_due'],1)
        self.assertEqual(r['warranties_30d'],1)
        self.assertTrue(r['meal_plan_gap'])
        data['settings']={'maintenance_enabled':False,'meals_enabled':False}
        r=metrics(data,today)
        self.assertNotIn('warranties_30d',r)
        self.assertNotIn('meal_plan_gap',r)

class AuditR3Tests(unittest.TestCase):
    setUp = PlannerTests.setUp

class Progress817Tests(unittest.TestCase):
    def setUp(self):
        self.today=date(2026,12,14)
        self.key=self.today.isoformat()
        self.data=planner.initial()
        self.data['settings']={'challenges_enabled':True,'rewards_enabled':True,'progress_mode':'family'}
        self.row={'id':'occ1','task':'t','name':'Kitchen','person':'a','date':self.key,'minutes':15,'done':False,'reward_points':125}
        self.data.update(people=[{'id':k,'name':k,'days':list(range(7))} for k in ('a','b')],weeks={self.key:[self.row]})

    def summary(self,person='a'):
        from household_test.challenges import challenge_summary
        return challenge_summary(self.data,self.today,person)

    def test_hubits_mission_bonus_is_split_reversible_and_never_spent(self):
        from household_test.challenges import change_mission,reconcile_missions,challenge_analytics
        from household_test.backup import validated,export_data
        from household_test.rewards import change_reward,reward_summary
        proposal=dict(op='create',title='Kitchen team',revision=0,target=1,participants=['a','b'],
            start=self.key,end=self.key,period='daily',badge='Team',bonus_xp=25,bonus_points=10)
        with self.assertRaises(PermissionError):change_mission(self.data,proposal,self.today,'a')
        change_mission(self.data,proposal,self.today,'a',True)
        mission=self.data['missions'][0]
        self.assertFalse(reconcile_missions(self.data,self.today))
        change_mission(self.data,dict(op='accept',id=mission['id'],revision=0),self.today,'b')
        planner.complete_checked(self.data,self.row,True,self.today)
        self.assertTrue(reconcile_missions(self.data,self.today))
        self.assertFalse(reconcile_missions(self.data,self.today))
        self.assertEqual(self.summary()['profile']['xp'],16)
        self.assertEqual(self.summary('b')['profile']['xp'],12)
        self.assertEqual(self.summary()['shared']['xp'],28)
        self.assertEqual(reward_summary(self.data,self.today,'a')['available'],130)
        self.assertEqual(challenge_analytics(self.data,self.today,'a')['weeks'][-1]['personal_xp'],16)
        change_reward(self.data,dict(action='add',revision=0,title='Film',cost=100),self.today,'a')
        shop=reward_summary(self.data,self.today,'a')
        change_reward(self.data,dict(action='redeem',id=shop['rewards'][0]['id'],revision=0,confirmation='REDEEM_REWARD'),self.today,'a')
        self.assertEqual(self.summary()['profile']['xp'],16)
        restored=validated(export_data(self.data,'all'),'all',self.data,self.today)
        self.assertEqual(restored['missions'],self.data['missions'])
        planner.complete_checked(self.data,self.row,False,self.today)
        self.assertTrue(reconcile_missions(self.data,self.today))
        self.assertEqual(self.summary()['profile']['xp'],0)
        self.assertEqual(self.summary('b')['profile']['xp'],0)
        self.assertEqual(reward_summary(self.data,self.today,'a')['available'],0)
        self.assertEqual(len(self.data['missions'][0]['award_history']),2)

    def test_hubits_weekly_and_series_awards_are_idempotent(self):
        from household_test.challenges import reconcile_missions,challenge_analytics
        from household_test.backup import validated,export_data
        from household_test.rewards import reward_summary
        self.data['settings'].update(weekly_bonus=250,series_bonus=100,series_bonus_every=1,streak_frequency='daily')
        self.assertFalse(reconcile_missions(self.data,self.today))
        planner.complete_checked(self.data,self.row,True,self.today)
        self.assertTrue(reconcile_missions(self.data,self.today))
        self.assertFalse(reconcile_missions(self.data,self.today))
        self.assertEqual(self.summary()['profile']['xp'],353)
        self.assertEqual(challenge_analytics(self.data,self.today,'a')['weeks'][-1]['personal_xp'],353)
        self.assertEqual(reward_summary(self.data,self.today,'a')['available'],125)
        self.assertFalse(reconcile_missions(self.data,self.today+timedelta(days=1)))
        self.assertEqual(validated(export_data(self.data,'all'),'all',self.data,self.today)['progress_awards'],self.data['progress_awards'])
        planner.complete_checked(self.data,self.row,False,self.today)
        self.assertTrue(reconcile_missions(self.data,self.today))
        self.assertEqual(self.summary()['profile']['xp'],0)
        planner.complete_checked(self.data,self.row,True,self.today)
        self.assertTrue(reconcile_missions(self.data,self.today))
        self.assertEqual(self.summary()['profile']['xp'],353)
        self.assertEqual(len(self.data['progress_awards']['a']),2)
        self.assertTrue(all(len(r['history'])==3 for r in self.data['progress_awards']['a'].values()))

    def test_stock_inventory_evidence_is_explicit_private_safe_and_deduplicated(self):
        from household_test.progress_evidence import inventory_confirm,record_activity,recorded
        from household_test.backup import validated,export_data
        from household_test.challenges import household_badges
        self.data['pantry']=[{'id':'stock1','location':'Fridge'},{'id':'stock2','location':'Cupboard'}]
        payload=dict(revision=0,confirmation='INVENTORY_CHECKED',location='Fridge',stock_ids=['stock1'])
        for bad in [{**payload,'revision':1},{**payload,'stock_ids':[]},{**payload,'confirmation':''}]:
            with self.assertRaises(ValueError):inventory_confirm(self.data,bad,self.today)
        inventory_confirm(self.data,payload,self.today)
        inventory_confirm(self.data,{**payload,'location':'Cupboard','stock_ids':['stock2']},self.today)
        self.assertEqual(len(recorded(self.data,'inventory',self.today)),1)
        record_activity(self.data,'recipes','private',self.today,row={'private':True})
        self.assertEqual(recorded(self.data,'recipes',self.today),{})
        badges={b['id']:b for b in household_badges(self.data,self.today,planner.preferences(self.data))}
        self.assertEqual(badges['inventory']['date'],self.key)
        self.data['pantry']=[]
        self.assertEqual(validated(export_data(self.data,'all'),'all',self.data,self.today)['progress_activity'],self.data['progress_activity'])

    def test_meal_milestones_require_actual_planning_and_leftover_confirmation(self):
        from household_test.progress_evidence import record_meal_plans,confirm_leftover_use,recorded
        from household_test.challenges import household_badges
        from household_test.meals import meal_week
        future=self.today+timedelta(days=7)
        self.data['meals']=[{'id':str(i),'date':(future+timedelta(days=i)).isoformat(),'slot':'dinner','recipe_id':'','title':'Dinner'} for i in range(7)]
        self.assertTrue(record_meal_plans(self.data,self.today,[future.isoformat()]))
        self.assertFalse(record_meal_plans(self.data,self.today,[future.isoformat()]))
        self.assertEqual(list(recorded(self.data,'weekly_menu',self.today).values()),[self.key])
        row=dict(id='actual',date=self.key,slot='dinner',recipe_id='',title='Leftovers',leftover_source_id='source')
        self.data['meals'].append(row)
        payload=dict(revision=0,confirmation='LEFTOVERS_USED',id='actual')
        for bad in [{**payload,'revision':1},{**payload,'confirmation':''},{**payload,'id':'0'}]:
            with self.assertRaises(ValueError):confirm_leftover_use(self.data,bad,self.today)
        row['private']=True
        with self.assertRaises(ValueError):confirm_leftover_use(self.data,payload,self.today)
        row.pop('private')
        self.assertTrue(confirm_leftover_use(self.data,payload,self.today))
        self.assertFalse(confirm_leftover_use(self.data,payload,self.today))
        self.assertTrue(meal_week(self.data,self.today)[0]['leftovers_confirmed'])
        self.data['meals']=[]
        badges={b['id']:b for b in household_badges(self.data,self.today,planner.preferences(self.data))}
        self.assertEqual(badges['menu']['date'],self.key)
        self.assertEqual(badges['leftover_use']['date'],self.key)

    def test_expired_task_mission_and_week_bonus_correct_when_reopened(self):
        from household_test.challenges import change_mission,reconcile_missions,challenge_summary
        self.data['settings'].update(weekly_bonus=250)
        change_mission(self.data,dict(op='create',title='Kitchen',revision=0,target=1,participants=['a'],
            start=self.key,end=self.key,bonus_xp=25),self.today,'a',True)
        planner.complete_checked(self.data,self.row,True,self.today)
        self.assertTrue(reconcile_missions(self.data,self.today))
        later=self.today+timedelta(days=7)
        self.assertEqual(challenge_summary(self.data,later,'a')['profile']['xp'],278)
        planner.complete_checked(self.data,self.row,False,later)
        self.assertTrue(reconcile_missions(self.data,later))
        self.assertEqual(challenge_summary(self.data,later,'a')['profile']['xp'],0)
        self.assertEqual(len(self.data['missions'][0]['award_history']),2)

    def test_monthly_series_award_is_not_repeated_each_week(self):
        from household_test.challenges import reconcile_missions,challenge_summary
        self.data['settings'].update(series_bonus=100,series_bonus_every=1,streak_frequency='monthly')
        planner.complete_checked(self.data,self.row,True,self.today)
        self.assertTrue(reconcile_missions(self.data,self.today))
        later=self.today+timedelta(days=7)
        another={**self.row,'id':'occ2','date':later.isoformat(),'done':False}
        self.data['weeks'][later.isoformat()]=[another]
        planner.complete_checked(self.data,another,True,later)
        self.assertFalse(reconcile_missions(self.data,later))
        self.assertEqual(challenge_summary(self.data,later,'a')['profile']['xp'],106)

    def test_room_and_weekly_goal_milestones_survive_retention_and_backup(self):
        from household_test.challenges import archive_week,challenge_summary
        from household_test.backup import validated,export_data
        self.row['room_id']='room1'
        self.data['rooms']=[{'id':'room1','name':'Kitchen'}]
        planner.complete_checked(self.data,self.row,True,self.today)
        def badges(today):
            return {b['id']:b for b in challenge_summary(self.data,today,'a')['profile']['catalog']}
        self.assertEqual(badges(self.today)['room']['date'],self.key)
        self.assertEqual(badges(self.today)['personal_goal']['date'],self.key)
        self.assertEqual(badges(self.today)['team_goal']['date'],self.key)
        private={**self.row,'id':'private','private':True,'done':False}
        self.data['weeks'][self.key].append(private)
        self.assertFalse(badges(self.today)['room']['unlocked'])
        self.data['weeks'][self.key].remove(private)
        planner.complete_checked(self.data,self.row,False,self.today)
        self.assertFalse(badges(self.today)['room']['unlocked'])
        planner.complete_checked(self.data,self.row,True,self.today)
        archive_week(self.data,self.key)
        later=self.today+timedelta(days=7)
        self.data['weeks']={}
        restored=validated(export_data(self.data,'all'),'all',self.data,later)
        self.data=restored
        self.assertEqual(badges(later)['room']['date'],self.key)
        self.assertEqual(badges(later)['personal_goal']['date'],self.key)
        self.assertEqual(badges(later)['team_goal']['date'],self.key)

    def test_hubits_titles_cosmetic_unlock_and_child_projection(self):
        from household_test.challenges import update_progress_preferences
        from household_test.rewards import change_reward,reward_summary
        from household_test.access_policy import restricted_snapshot
        self.data['settings']['level_titles']=[[1,'Eigener Titel','Own title']]
        self.assertEqual(self.summary()['profile']['title'],['Eigener Titel','Own title'])
        with self.assertRaises(ValueError):planner.clean_preferences({'level_titles':[[2,'X','Y']]})
        with self.assertRaises(PermissionError):update_progress_preferences(self.data,dict(revision=0,icon='crown'),self.today,'a')
        planner.complete_checked(self.data,self.row,True,self.today)
        change_reward(self.data,dict(action='add',revision=0,title='Crown',cost=10,kind='avatar',cosmetic='icon:crown'),self.today,'a')
        rid=reward_summary(self.data,self.today,'a')['rewards'][0]['id']
        redeem=dict(action='redeem',revision=0,id=rid,confirmation='REDEEM_REWARD')
        change_reward(self.data,redeem,self.today,'a')
        with self.assertRaises(ValueError):change_reward(self.data,redeem,self.today,'a')
        update_progress_preferences(self.data,dict(revision=0,icon='crown'),self.today,'a')
        view=restricted_snapshot(self.data,self.today,{'role':'child','child_dashboard':'adventure','others':False,'managed':False},'a')['child_progress']
        self.assertEqual(view['icon'],'crown')
        self.assertEqual(view['xp'],3)
        self.assertNotIn('history',view)
        self.assertNotIn('crown',self.summary('b')['profile']['icons'])

    def test_success_push_requires_explicit_opt_in_and_respects_quiet_hours(self):
        self.data['people'][0]['reminder']={'enabled':True,'service':'mobile_app_test','time':'08:00','daily_tasks':False}
        planner.complete_checked(self.data,self.row,True,self.today)
        tomorrow=self.today+timedelta(days=1)
        self.assertEqual(planner.reminder_jobs(self.data,tomorrow,'08:00'),[])
        self.data['progress_preferences']={'a':{'success_push':True}}
        jobs=planner.reminder_jobs(self.data,tomorrow,'08:00')
        self.assertEqual(len(jobs),1)
        self.assertNotIn('Kitchen',jobs[0]['message'])
        self.data['progress_preferences']['a'].update(feedback_quiet=True,feedback_start='07:00',feedback_end='09:00')
        self.assertEqual(planner.reminder_jobs(self.data,tomorrow,'08:00'),[])
        self.data['settings']['challenges_enabled']=False
        self.assertEqual(planner.reminder_jobs(self.data,tomorrow,'08:00'),[])

    def test_ha_aggregate_missions_require_all_participants_to_consent(self):
        from household_test.challenges import change_mission,reconcile_missions
        from household_test.metrics import metrics
        self.data['settings']['progress_ha']=True
        change_mission(self.data,dict(op='create',title='Kitchen team',revision=0,target=1,participants=['a','b'],
            start=self.key,end=self.key),self.today,'a',True)
        mission=self.data['missions'][0]
        change_mission(self.data,dict(op='accept',id=mission['id'],revision=0),self.today,'b')
        self.data['progress_preferences']={'a':{'automation_events':True}}
        self.assertEqual(metrics(self.data,self.today)['progress_attributes']['active_missions'],0)
        self.data['progress_preferences']['b']={'automation_events':True}
        self.assertEqual(metrics(self.data,self.today)['progress_attributes']['active_missions'],1)
        planner.complete_checked(self.data,self.row,True,self.today)
        reconcile_missions(self.data,self.today)
        attrs=metrics(self.data,self.today)['progress_attributes']
        self.assertEqual(attrs['completed_missions'],1)
        self.assertNotIn('Kitchen team',str(attrs))

    def test_success_push_reports_level_and_reward_without_identity(self):
        from household_test.rewards import change_reward
        self.data['people'][0]['reminder']={'enabled':True,'service':'mobile_app_test','time':'08:00','daily_tasks':False}
        self.data['progress_preferences']={'a':{'success_push':True,'badges':False}}
        self.data['settings']['level_step']=3
        change_reward(self.data,dict(action='add',revision=0,title='Private title',cost=100),self.today,'a')
        planner.complete_checked(self.data,self.row,True,self.today)
        tomorrow=self.today+timedelta(days=1)
        jobs=planner.reminder_jobs(self.data,tomorrow,'08:00',language='en')
        self.assertEqual(len(jobs),1)
        self.assertIn('everyday level',jobs[0]['message'])
        self.data['settings']['level_step']=100
        jobs=planner.reminder_jobs(self.data,tomorrow,'08:00',language='en')
        self.assertEqual(len(jobs),1)
        self.assertIn('reward is now available',jobs[0]['message'])
        self.assertNotIn('Private title',jobs[0]['message'])

    def test_repeatable_custom_milestone_has_new_nonoverlapping_period(self):
        from household_test.challenges import change_mission,reconcile_missions
        from household_test.backup import validated,export_data
        change_mission(self.data,dict(op='create',title='Kitchen',revision=0,target=1,participants=['a'],
            start=self.key,end=self.key,period='daily',badge='Kitchen pro',repeatable=True,bonus_xp=25),self.today,'a',True)
        original=self.data['missions'][0]['id']
        request=dict(op='repeat',id=original,revision=0)
        with self.assertRaises(ValueError):change_mission(self.data,request,self.today,'a',True)
        planner.complete_checked(self.data,self.row,True,self.today)
        reconcile_missions(self.data,self.today)
        with self.assertRaises(PermissionError):change_mission(self.data,request,self.today,'a')
        change_mission(self.data,request,self.today,'a',True)
        another=self.data['missions'][1]
        self.assertEqual(another['repeated_from'],original)
        self.assertEqual(another['start'],(self.today+timedelta(days=1)).isoformat())
        self.assertFalse(another['awarded_on'])
        self.assertEqual(self.summary()['profile']['xp'],28)
        self.assertFalse(reconcile_missions(self.data,self.today))
        with self.assertRaises(ValueError):change_mission(self.data,request,self.today,'a',True)
        self.assertEqual(validated(export_data(self.data,'all'),'all',self.data,self.today)['missions'],self.data['missions'])

    def test_group_reward_catalog_keeps_independent_balances_and_atomic_validation(self):
        from household_test.rewards import distribute_reward,reward_summary,change_reward
        from household_test.backup import validated,export_data
        payload=dict(revision=0,title='Family film',cost=100,kind='family',approval_required=False)
        self.data['progress_preferences']={'b':{'participating':False}}
        with self.assertRaises(ValueError):distribute_reward(self.data,payload,self.today,[('a',False),('b',True)])
        self.assertFalse(self.data.get('reward_shop'))
        self.data['progress_preferences']['b']['participating']=True
        group=distribute_reward(self.data,payload,self.today,[('a',False),('b',True)])
        a=reward_summary(self.data,self.today,'a')['rewards'][0]
        b=reward_summary(self.data,self.today,'b')['rewards'][0]
        self.assertEqual(a['catalog_group'],group)
        self.assertEqual(b['catalog_group'],group)
        self.assertNotEqual(a['id'],b['id'])
        self.assertFalse(a['approval_required'])
        self.assertTrue(b['approval_required'])
        planner.complete_checked(self.data,self.row,True,self.today)
        change_reward(self.data,dict(action='redeem',id=a['id'],revision=0,confirmation='REDEEM_REWARD'),self.today,'a')
        self.assertEqual(reward_summary(self.data,self.today,'a')['available'],25)
        self.assertEqual(reward_summary(self.data,self.today,'b')['available'],0)
        self.assertEqual(self.summary()['profile']['xp'],3)
        restored=validated(export_data(self.data,'all'),'all',self.data,self.today)
        self.assertEqual(restored['reward_shop'],self.data['reward_shop'])

    def test_credit_is_per_instance_and_independent_of_redemption(self):
        from household_test.rewards import reward_summary,change_reward
        for state in [True,True,False,True]:
            planner.complete_checked(self.data,self.row,state,self.today)
            self.assertEqual(self.summary()['profile']['xp'],3 if state else 0)
        change_reward(self.data,{'action':'add','revision':0,'title':'Trip','cost':100},self.today,'a')
        shop=reward_summary(self.data,self.today,'a')
        self.assertEqual(shop['available'],125)
        change_reward(self.data,{'action':'redeem','id':shop['rewards'][0]['id'],'revision':0,'confirmation':'REDEEM_REWARD'},self.today,'a')
        self.assertEqual(self.summary()['profile']['xp'],3)
        self.assertEqual(reward_summary(self.data,self.today,'a')['available'],25)
        self.data['weeks'][self.key].extend([self.row,{**self.row,'id':'occ2'}])
        self.assertEqual(self.summary()['shared']['xp'],6)
        self.assertEqual(self.summary('b')['profile']['history'],[])

    def test_legacy_and_archive_round_trip(self):
        from household_test.challenges import archive_week
        from household_test.backup import validated,export_data
        self.row['done']=True
        self.assertEqual(self.summary()['profile']['xp'],125)
        self.data['weeks'][self.key].append({**self.row,'id':'occ2','progress_xp':3})
        archive_week(self.data,self.key)
        restored=validated(export_data(self.data,'all'),'all',self.data,self.today)
        self.assertEqual(restored['weeks'][self.key][1]['progress_xp'],3)
        restored['weeks']={}
        self.data=restored
        self.assertEqual(self.summary()['profile']['xp'],128)
        self.assertEqual(self.summary()['profile']['earned_points'],250)

    def test_modes_and_week_pause(self):
        from household_test.challenges import weekly_series
        self.data['settings']['challenges_enabled']=False
        planner.complete_checked(self.data,self.row,True,self.today)
        self.assertIsNone(self.summary())
        self.data['settings']['challenges_enabled']=True
        for mode in ('minimal','motivation','family'):
            self.data['settings']['progress_mode']=mode
            summary=self.summary()
            self.assertEqual(summary['profile']['xp'],0)
            self.assertEqual(summary['shared'] is not None,mode=='family')
            self.assertEqual('series' in summary['profile'],mode!='minimal')
        weeks={key:{'a':{'completed':2}} for key in ('2026-11-30',self.key)}
        pause=[{'start':'2026-12-07','end':'2026-12-13'}]
        self.assertEqual(weekly_series(weeks,self.today,2,'a',pause)['current'],2)
        self.assertEqual(weekly_series(weeks,self.today,2,'a')['current'],1)

    def test_mission_scope_consent_and_revision(self):
        from household_test.challenges import change_mission
        from household_test.backup import validated,export_data
        payload={'op':'create','title':'Kitchen','revision':0,'target':1,'participants':['a','b'],'start':self.key,'end':self.key}
        with self.assertRaises(PermissionError):change_mission(self.data,payload,self.today,'a')
        change_mission(self.data,payload,self.today,'a',True)
        self.assertEqual(self.summary()['missions'][0]['status'],'waiting')
        self.assertEqual(self.summary('b')['missions'][0]['status'],'proposed')
        self.assertEqual(self.summary('unknown')['missions'],[])
        reply={'revision':0,'id':self.data['missions'][0]['id'],'op':'accept'}
        with self.assertRaises(ValueError):change_mission(self.data,{**reply,'revision':9},self.today,'b')
        change_mission(self.data,reply,self.today,'b')
        planner.complete_checked(self.data,self.row,True,self.today)
        self.assertEqual(self.summary('b')['missions'][0]['status'],'completed')
        self.assertEqual(validated(export_data(self.data,'all'),'all',self.data,self.today)['missions'],self.data['missions'])
        planner.complete_checked(self.data,self.row,False,self.today)
        self.assertEqual(self.summary()['missions'][0]['current'],0)

    def test_optional_growing_level_curve_preserves_xp_and_legacy_settings(self):
        from household_test.challenges import level_progress,challenge_analytics
        from household_test.backup import validated,export_data
        for base,growth in ((10,0),(10,1000),(100,25),(10000,1)):
            for level in (1,2,3,100,100000):
                n=level-1
                threshold=n*base+growth*n*(n-1)//2
                cost=base+n*growth
                for delta in (0,cost-1):
                    result=level_progress(threshold+delta,base,growth)
                    self.assertEqual((result['level'],result['level_xp'],result['next_level_xp']), (level,delta,cost))
        self.assertEqual(planner.clean_preferences({})['level_growth'],0)
        self.row['minutes']=100
        self.data['settings'].update(level_step=10,level_growth=10)
        planner.complete_checked(self.data,self.row,True,self.today)
        personal=self.summary()['profile']
        self.assertEqual((personal['xp'],personal['level'],personal['level_xp'],personal['next_level_xp']), (20,2,10,20))
        self.assertEqual(self.summary()['shared']['level'],2)
        self.assertEqual(challenge_analytics(self.data,self.today,'a')['weeks'][-1]['level'],2)
        self.assertEqual(validated(export_data(self.data,'all'),'all',self.data,self.today)['settings']['level_growth'],10)
        self.data['settings']['level_growth']=0
        self.assertEqual(self.summary()['profile']['level'],3)
        self.assertEqual(self.summary()['profile']['xp'],20)

    def test_invalid_configuration(self):
        for key,value in [('level_step',0),('level_growth',-1),('level_growth',1001),('streak_target',True),('progress_mode','invalid'),('xp_weighted',2)]:
            with self.assertRaises(ValueError):planner.clean_preferences({key:value})

    def test_shop_archive_and_correction_history(self):
        from household_test.rewards import change_reward,reward_summary,adjust_points,clean_reward_shop
        planner.complete_checked(self.data,self.row,True,self.today)
        change_reward(self.data,{'action':'add','revision':0,'title':'Trip','cost':70},self.today,'a')
        shop=reward_summary(self.data,self.today,'a')
        rid=shop['rewards'][0]['id']
        change_reward(self.data,{'action':'archive','revision':0,'id':rid},self.today,'a')
        self.assertEqual(reward_summary(self.data,self.today,'a')['rewards'],[])
        with self.assertRaises(ValueError):
            change_reward(self.data,{'action':'redeem','id':rid,'revision':0,'confirmation':'REDEEM_REWARD'},self.today,'a')
        change_reward(self.data,{'action':'restore','revision':0,'id':rid},self.today,'a')
        payload={'revision':0,'confirmation':'ADJUST_POINTS','reason':'Correction','amount':-60}
        adjust_points(self.data,payload,self.today,'a','admin')
        self.assertEqual(reward_summary(self.data,self.today,'a')['available'],65)
        self.assertEqual(self.summary()['profile']['xp'],3)
        with self.assertRaises(ValueError):adjust_points(self.data,{**payload,'amount':-66},self.today,'a','admin')
        self.assertEqual(clean_reward_shop(self.data['reward_shop']),self.data['reward_shop'])

    def test_points_start_again_without_touching_anything_else(self):
        from copy import deepcopy
        from household_test.rewards import adjust_points,change_reward,reward_summary
        from household_test.points_reset import change_points,clean_points_reset,points_view
        planner.complete_checked(self.data,self.row,True,self.today)
        adjust_points(self.data,{'revision':0,'confirmation':'ADJUST_POINTS','reason':'Gift','amount':40},self.today,'a','admin')
        change_reward(self.data,{'action':'add','revision':0,'title':'Trip','cost':30},self.today,'a')
        rid=reward_summary(self.data,self.today,'a')['rewards'][0]['id']
        change_reward(self.data,{'action':'redeem','id':rid,'revision':0,'confirmation':'REDEEM_REWARD'},self.today,'a')
        before=deepcopy(self.data); earlier=reward_summary(self.data,self.today,'a'); profile=self.summary()['profile']
        self.assertGreater(earlier['available'],0); self.assertGreater(profile['xp'],0)
        view=next(x for x in points_view(self.data,self.today)['people'] if x['id']=='a')
        self.assertEqual((view['xp'],view['points'],view['reset']),(profile['xp'],earlier['available'],''))
        payload={'action':'points_reset','revision':0,'ids':['a'],'confirmation':'RESET_POINTS'}
        for wrong in ({'confirmation':'RESET'},{'revision':9},{'ids':[]},{'ids':['nobody']},{'ids':['a','a']},{'ids':'a'},{'what':[]},{'what':['tasks']}):
            with self.assertRaises(ValueError):change_points(self.data,{**payload,**wrong},self.today)
        self.assertEqual(self.data,before)
        change_points(self.data,{**payload,'what':['points']},self.today)
        self.assertEqual((reward_summary(self.data,self.today,'a')['available'],self.summary()['profile']['xp']),(0,profile['xp']))
        change_points(self.data,{**payload,'what':['xp']},self.today)
        self.assertEqual((reward_summary(self.data,self.today,'a')['available'],self.summary()['profile']['xp']),(0,0))
        change_points(self.data,payload,self.today)
        marks=self.data.pop('points_reset')
        self.assertEqual(self.data,before)
        self.data['points_reset']=marks
        after=reward_summary(self.data,self.today,'a')
        self.assertEqual((after['available'],after['deficit'],after['earned'],after['spent']),(0,0,0,0))
        self.assertEqual((len(after['rewards']),len(after['redemptions'])),(1,1))
        now=self.summary()['profile']
        self.assertEqual((now['xp'],now['level'],now['completed']),(0,1,profile['completed']))
        adjust_points(self.data,{'revision':0,'confirmation':'ADJUST_POINTS','reason':'Gift','amount':7},self.today,'a','admin')
        self.assertEqual(reward_summary(self.data,self.today,'a')['available'],7)
        self.assertEqual(clean_points_reset(self.data['points_reset']),self.data['points_reset'])
        for broken in ([],{'a':{}},{'a':{**marks['a'],'xp':-1}},{'a':{**marks['a'],'xp':True}},{'a':{**marks['a'],'date':'x'}}):
            with self.assertRaises(ValueError):clean_points_reset(broken)
        change_points(self.data,{'action':'points_restore','revision':0,'ids':['a']},self.today)
        self.assertEqual(reward_summary(self.data,self.today,'a')['available'],earlier['available']+7)
        self.assertEqual(self.summary()['profile']['xp'],profile['xp'])

    def test_points_of_one_person_or_of_the_family_level(self):
        from household_test.points_reset import change_points,points_view
        self.data['settings']={**self.data.get('settings',{}),'progress_mode':'family'}
        planner.complete_checked(self.data,self.row,True,self.today)
        own=self.summary()['profile']['xp']
        self.assertEqual(self.summary()['shared']['xp'],own)
        change_points(self.data,{'action':'points_reset','revision':0,'ids':[''],'confirmation':'RESET_POINTS'},self.today)
        self.assertEqual((self.summary()['shared']['xp'],self.summary()['profile']['xp']),(0,own))
        view=points_view(self.data,self.today)
        self.assertEqual((view['team']['xp'],view['team']['reset']),(0,self.today.isoformat()))

    def test_household_attributes_are_opt_in_and_anonymous(self):
        from household_test.metrics import metrics
        planner.complete_checked(self.data,self.row,True,self.today)
        self.assertNotIn('progress_attributes',metrics(self.data,self.today))
        self.data['settings']['progress_ha']=True
        self.assertEqual(metrics(self.data,self.today)['progress_attributes'],{'household_level':1,'household_xp':3,'xp_remaining':97,'active_missions':0,'completed_missions':0,'household_series':1})
        self.data['settings']['challenges_enabled']=False
        self.assertNotIn('progress_attributes',metrics(self.data,self.today))

    def test_progress_widget_layout_round_trip(self):
        from household_test.dashboard import clean_studio,PROGRESS_WIDGETS
        items=[{'id':key,'size':'m'} for key in PROGRESS_WIDGETS]
        self.assertEqual(len(items),9)
        self.assertEqual(clean_studio({'mobile':items})['mobile'],items)

    def test_profile_pause_private_and_opt_out(self):
        from household_test.challenges import update_progress_preferences
        from household_test.backup import export_data,validated
        for person in ('','unknown'):
            with self.assertRaises(PermissionError):update_progress_preferences(self.data,{'revision':0},self.today,person)
        update_progress_preferences(self.data,{'revision':0,'pause_week':True,'participating':False,'frame':'blue',
            'compare':True,'seasonal':True},self.today,'a')
        planner.complete_checked(self.data,self.row,True,self.today)
        self.assertEqual(self.summary()['profile']['xp'],0)
        self.assertEqual(self.summary()['shared']['xp'],0)
        self.assertTrue(self.summary()['profile']['options']['pause_week'])
        self.assertFalse(self.summary('b')['profile']['options']['pause_week'])
        restored=validated(export_data(self.data,'all'),'all',self.data,self.today)
        self.assertEqual(restored['progress_preferences']['a']['frame'],'blue')
        self.assertFalse(restored['progress_preferences']['a']['compare'])
        self.assertEqual(restored['weeks'][self.key][0]['progress_paused'],True)

    def test_seasonal_suggestions_and_recorded_badges(self):
        from household_test.challenges import seasonal_suggestion,household_badges
        self.assertEqual(seasonal_suggestion(date(2026,4,5),True)['id'],'easter')
        self.assertEqual(seasonal_suggestion(date(2026,4,5),False)['id'],'spring')
        self.assertEqual(seasonal_suggestion(date(2026,12,25),False)['id'],'yearend')
        self.assertIsNone(self.summary()['seasonal'])
        self.data['recipes']=[{'cooked_dates':['2026-12-15']},{'private':True,'cooked_dates':['2026-12-01']}]
        def badges():
            return {b['id']:b for b in household_badges(self.data,self.today,planner.preferences(self.data))}
        self.assertIsNone(badges()['cook']['date'])
        self.data['recipes'].append({'cooked_dates':[self.key]})
        self.assertEqual(badges()['cook']['date'],self.key)
        self.assertEqual(badges()['variety']['current'],1)

    def test_child_projection_limits_missions(self):
        from household_test.access_policy import restricted_snapshot,can_endpoint
        from household_test.challenges import change_mission
        profile={'role':'child','child_dashboard':'adventure','others':False,'managed':False}
        payload={'op':'create','title':'Invitation','revision':0,'target':1,'participants':['a','b'],'start':self.key,'end':self.key}
        change_mission(self.data,payload,self.today,'a',True)
        view=restricted_snapshot(self.data,self.today,profile,'b')['child_progress']
        self.assertEqual(view['missions'][0]['title'],'Invitation')
        self.assertNotIn('participants',repr(view))
        self.assertNotIn('history',repr(view))
        self.assertNotIn('child_progress',restricted_snapshot(self.data,self.today,profile,''))
        self.assertFalse(can_endpoint(profile,'reward',{'action':'mission_reply','op':'create'}))
        self.assertTrue(can_endpoint(profile,'reward',{'action':'mission_reply','op':'accept'}))
        self.assertFalse(can_endpoint(profile,'reward',{'action':'progress_preferences'}))

    def test_personal_xp_does_not_read_private_task_records(self):
        self.row.update(done=True,private=True)
        self.assertEqual(self.summary()['profile']['xp'],0)
        self.assertEqual(self.summary()['shared']['xp'],0)
        self.assertEqual(self.summary()['profile']['history'],[])

    def test_weekly_xp_uses_same_rate_as_profile_and_not_shop_price(self):
        from household_test.challenges import challenge_analytics
        self.assertEqual(self.summary()['personal']['possible'],3)
        self.data['settings']['xp_weighted']=False
        self.assertEqual(self.summary()['personal']['possible'],1)
        planner.complete_checked(self.data,self.row,True,self.today)
        self.data['settings']['xp_weighted']=True
        self.assertEqual(self.summary()['household']['points'],1)
        self.assertEqual(self.summary()['profile']['earned_points'],125)
        self.assertEqual(challenge_analytics(self.data,self.today,'a')['weeks'][-1]['personal_xp'],1)

    def test_reopened_task_respects_later_opt_out(self):
        for state in (True,False):planner.complete_checked(self.data,self.row,state,self.today)
        self.data['settings']['challenges_enabled']=False
        planner.complete_checked(self.data,self.row,True,self.today)
        self.data['settings']['challenges_enabled']=True
        self.assertEqual(self.summary()['profile']['earned_points'],0)
        self.assertEqual(self.summary()['household']['points'],0)

    def test_invite_withdrawal_and_missing_consent(self):
        from household_test.challenges import change_mission,clean_missions
        change_mission(self.data,dict(revision=0,op='create',participants=['a','b'],title='Trip',
            start=self.key,end=self.key,target=1),self.today,'a',True)
        item=self.data['missions'][0]
        with self.assertRaises(ValueError):clean_missions([{**item,'status':'active'}])
        change_mission(self.data,dict(revision=0,id=item['id'],op='cancel'),self.today,'a')
        self.row['done']=True
        self.assertEqual(self.summary('b')['missions'][0]['current'],0)
        self.assertEqual(self.summary()['missions'][0]['status'],'cancelled')

    def test_personal_streak_grace_requires_four_successes_and_no_repeat(self):
        from datetime import timedelta
        from household_test.challenges import weekly_series,update_progress_preferences
        weeks={(self.today-timedelta(weeks=n)).isoformat():{'a':{'completed':2}} for n in (5,4,3,2,0)}
        self.assertEqual(weekly_series(weeks,self.today,2,'a',grace=True)['current'],5)
        self.assertEqual(weekly_series(weeks,self.today+timedelta(weeks=2),2,'a',grace=True)['current'],0)
        update_progress_preferences(self.data,{'revision':0,'weekly_target':8,'pause_week':True},self.today,'a')
        update_progress_preferences(self.data,{'revision':0,'grace':True},self.today,'a')
        self.assertEqual(self.summary()['profile']['series']['target'],8)
        self.assertTrue(self.summary()['profile']['options']['pause_week'])
        self.assertEqual(self.summary('b')['profile']['series']['target'],1)
        with self.assertRaises(ValueError):update_progress_preferences(self.data,{'revision':0,'weekly_target':True},self.today,'a')

    def test_household_level_event_deduplicates_undo_and_settings_changes(self):
        from household_test.metrics import household_milestone
        runtime={}
        low={'household_xp':99,'household_level':1}
        high={'household_xp':100,'household_level':2}
        self.assertIsNone(household_milestone(runtime,None,low))
        self.assertEqual(household_milestone(runtime,low,high),{'level':2})
        self.assertIsNone(household_milestone(runtime,high,low))
        self.assertIsNone(household_milestone(runtime,low,high))
        self.assertIsNone(household_milestone(runtime,high,{**high,'household_level':4}))
        self.assertIsNone(household_milestone(runtime,high,None))
        self.assertNotIn('highest_household_level',runtime)

    def test_minimal_and_opt_out_suppress_family_shop_and_daily_feedback(self):
        from household_test.rewards import reward_summary
        from household_test.family_focus import family_focus
        self.data['people'][0]['reminder']={'enabled':True,'service':'mobile_app_test','time':'08:00','daily_tasks':False,'gamification':True}
        for mode,participating in [('minimal',True),('family',False)]:
            self.data['settings']['progress_mode']=mode
            self.data['progress_preferences']={'a':{'participating':participating}}
            self.assertEqual(planner.reminder_jobs(self.data,self.today,'08:00'),[])
            with self.assertRaises(ValueError):reward_summary(self.data,self.today,'a')
            focus=family_focus(self.data,self.today,'a')
            self.assertNotIn('reward_points',focus['personal'])
            self.assertEqual(focus['goals'],[])

    def test_backup_cannot_relabel_private_rows_as_shared_progress(self):
        from household_test.backup import validated,export_data
        for marker in ({'private':True},{'visibility':'confidential'},{'visibility':'private'}):
            self.data['weeks'][self.key]=[{**self.row,'done':True,**marker}]
            self.assertEqual(self.summary()['shared']['xp'],0)
            with self.assertRaises(ValueError):validated(export_data(self.data,'all'),'all',self.data,self.today)

    def test_pool_splitting_and_substitution(self):
        from household_test.challenges import archive_week
        from household_test.backup import validated,export_data
        self.data['settings'].update(xp_pool=True,xp_priority=True,xp_substitute=True)
        items=[{**self.row,'minutes':1,'id':str(i),'reward_points':2} for i in range(10)]
        self.data['weeks'][self.key]=items
        for row in items:planner.complete_checked(self.data,row,True,self.today)
        self.assertEqual(self.summary()['profile']['xp'],2)
        self.assertEqual(self.summary()['profile']['earned_points'],20)
        extra={**self.row,'minutes':20,'priority':'high','assignment_reason':'substitute'}
        items.append(extra)
        planner.complete_checked(self.data,extra,True,self.today)
        self.assertEqual(self.summary()['household']['points'],8)
        self.data['settings']['xp_pool']=False
        self.assertEqual(self.summary()['shared']['xp'],8)
        self.data=validated(export_data(self.data,'all'),'all',self.data,self.today)
        archive_week(self.data,self.key)
        self.data['weeks']={}
        self.assertEqual(self.summary()['profile']['xp'],8)

    def test_opt_in_difficulty_and_responsibility_preserve_awarded_xp(self):
        from household_test.challenges import xp_basis
        from household_test.backup import validated,export_data
        self.row.update(minutes=480,xp_difficulty=2,xp_responsibility=1,priority='high',assignment_reason='substitute')
        self.assertEqual(xp_basis(self.row,planner.preferences(self.data)),(1920,False))
        self.data['settings'].update(xp_difficulty=True,xp_responsibility=True,xp_priority=True,xp_substitute=True,xp_pool=True)
        planner.complete_checked(self.data,self.row,True,self.today)
        self.assertEqual(self.row['progress_units'],4320)
        self.assertEqual(self.summary()['profile']['xp'],216)
        restored=validated(export_data(self.data,'all'),'all',self.data,self.today)
        self.assertEqual(restored['weeks'][self.key][0]['xp_difficulty'],2)
        self.assertEqual(restored['weeks'][self.key][0]['xp_responsibility'],1)
        planner.complete_checked(self.data,self.row,False,self.today)
        self.data['settings'].update(xp_difficulty=False,xp_responsibility=False,xp_weighted=False,xp_pool=False)
        planner.complete_checked(self.data,self.row,True,self.today)
        self.assertEqual(self.summary()['profile']['xp'],216)
        for field,value in (('xp_difficulty',3),('xp_responsibility',-1)):
            with self.assertRaises(ValueError):planner.clean([], [{'id':'t','name':'Task','planned':False,field:value}],self.today)

    def test_fixed_hubits_use_configured_value_and_freeze_the_receipt(self):
        from household_test.backup import validated,export_data
        self.data['settings'].update(xp_weighted=False,xp_fixed=25)
        planner.complete_checked(self.data,self.row,True,self.today)
        self.assertEqual(self.summary()['profile']['xp'],25)
        self.assertEqual(self.summary()['profile']['earned_points'],125)
        planner.complete_checked(self.data,self.row,False,self.today)
        self.data['settings']['xp_fixed']=50
        self.data['settings']['challenges_enabled']=False
        planner.complete_checked(self.data,self.row,True,self.today)
        self.assertTrue(self.row['progress_paused'])
        self.assertEqual(self.row['progress_xp'],25)
        self.data=validated(export_data(self.data,'all'),'all',self.data,self.today)
        self.row=self.data['weeks'][self.key][0]
        planner.complete_checked(self.data,self.row,False,self.today)
        self.data['settings']['challenges_enabled']=True
        planner.complete_checked(self.data,self.row,True,self.today)
        self.assertEqual(self.summary()['profile']['xp'],25)
        self.data=validated(export_data(self.data,'all'),'all',self.data,self.today)
        self.assertEqual(planner.preferences(self.data)['xp_fixed'],50)
        self.assertEqual(self.summary()['profile']['xp'],25)
        for value in (0,1001,True):
            with self.assertRaises(ValueError):planner.clean_preferences({'xp_fixed':value})

    def test_reward_availability_is_enforced_at_debit_and_restore(self):
        from household_test.rewards import change_reward,reward_summary,clean_reward_shop
        planner.complete_checked(self.data,self.row,True,self.today)
        def act(action,**values):
            change_reward(self.data,dict(action=action,revision=0,**values),self.today,'a')
        act('add',title='Trip',kind='activity',valid_from='2026-12-15',cost=20)
        row=reward_summary(self.data,self.today,'a')['rewards'][0]
        self.assertTrue(row['unavailable'])
        with self.assertRaises(ValueError):act('redeem',id=row['id'],confirmation='REDEEM_REWARD')
        with self.assertRaises(ValueError):act('edit',id=row['id'],title='Trip',cost=20,valid_until='2026-12-12')
        act('edit',id=row['id'],title='Trip',cost=20,valid_from=self.key,valid_until=self.key)
        act('redeem',id=row['id'],confirmation='REDEEM_REWARD')
        self.assertEqual(clean_reward_shop(self.data['reward_shop'])['a']['redemptions'][0]['kind'],'activity')
        self.assertEqual(reward_summary(self.data,self.today,'a')['available'],105)

    def test_mission_counts_actual_completion_and_quiet_time_validation(self):
        from household_test.challenges import change_mission,update_progress_preferences,mission_count,scored_rows
        from household_test.backup import export_data,validated
        change_mission(self.data,dict(revision=0,op='create',title='Catch up',start=self.key,end=self.key,target=1),self.today,'a')
        prior=self.today-timedelta(weeks=1); key=prior.isoformat()
        old={**self.row,'id':'older','date':key,'done':False}
        self.data['weeks'][key]=[old]
        planner.complete_checked(self.data,old,True,self.today)
        self.assertEqual(self.summary()['missions'][0]['status'],'completed')
        planner.complete_checked(self.data,old,False,self.today)
        self.assertEqual(self.summary()['missions'][0]['current'],0)
        # A task checked ahead of its due date is not a later challenge activity.
        self.row['done']=True
        self.row['completed_at']=prior.isoformat()
        self.assertEqual(mission_count(self.data['missions'][0],scored_rows([self.row],self.key)),0)
        update_progress_preferences(self.data,dict(revision=0,feedback_quiet=True,feedback_start='21:30',feedback_end='07:30'),self.today,'a')
        options=self.summary()['profile']['options']
        self.assertTrue(options['feedback_quiet'])
        self.assertEqual(options['feedback_start'],'21:30')
        restored=validated(export_data(self.data,'all'),'all',self.data,self.today)
        self.assertEqual(restored['progress_preferences']['a']['feedback_end'],'07:30')
        for value in ('25:00','21:30'):
            with self.assertRaises(ValueError):update_progress_preferences(self.data,dict(revision=0,feedback_end=value),self.today,'a')

    def test_shopping_achievement_uses_real_completion_and_is_not_replayed(self):
        from household_test.challenges import change_mission
        from household_test.shopping import change_shopping
        from household_test.backup import validated,export_data
        change_mission(self.data,dict(revision=0,op='create',title='Shopping',metric='shopping',start=self.key,end=self.key,target=1),self.today,'a')
        for title in ('Milk','Bread'):change_shopping(self.data,{'action':'shopping_add','name':title})
        a,b=[r['id'] for r in self.data['shopping']]
        def check(rid,done=True,today=self.today):
            change_shopping(self.data,{'action':'shopping_toggle','id':rid,'done':done},today)
        check(a)
        self.assertEqual(self.summary()['missions'][0]['current'],0)
        check(b)
        self.assertEqual(self.summary()['missions'][0]['status'],'completed')
        receipt=self.data['shopping_completed_lists'][0]
        self.assertEqual(set(receipt),{'key','date'})
        check(b,False);check(b);check(b,False,self.today+timedelta(days=1));check(b,True,self.today+timedelta(days=1))
        self.assertEqual(len(self.data['shopping_completed_lists']),1)
        change_shopping(self.data,{'action':'shopping_clear','confirmation':'CLEAR_COMPLETED'})
        self.assertEqual(self.summary()['missions'][0]['current'],1)
        self.assertEqual(validated(export_data(self.data,'all'),'all',self.data,self.today)['shopping_completed_lists'],[receipt])

    def test_routine_streak_counts_scheduled_weeks_and_protects_absences(self):
        from household_test.challenges import routine_series
        self.data['tasks']=[{'id':'t','name':'Kitchen','mode':'weekly'}]
        self.data['people'][0]['absences']=[dict(start=(self.today-timedelta(weeks=2)).isoformat(),end=(self.today-timedelta(weeks=2)+timedelta(days=6)).isoformat())]
        retained={}
        for offset,done in ((5,True),(4,True),(2,False),(1,True),(0,False)):
            day=(self.today-timedelta(weeks=offset)).isoformat()
            retained[day]=[({**self.row,'date':day,'task':'t','done':done},1)]
        result=routine_series(self.data,self.today,retained,'a')
        self.assertEqual(result,[{'id':'t','title':'Kitchen','current':3,'best':3,'recorded':3}])
        self.assertEqual(routine_series(self.data,self.today,retained,'b'),[])
        # Reopening an older, unprotected routine week breaks the series.
        retained[(self.today-timedelta(weeks=1)).isoformat()][0][0]['done']=False
        self.assertEqual(routine_series(self.data,self.today,retained,'a')[0]['current'],0)

    def test_routine_and_unlock_date_survive_week_archiving_and_backup(self):
        from household_test.challenges import archive_week
        from household_test.backup import validated,export_data
        self.data['tasks']=[{'id':'t','name':'Kitchen','mode':'weekly','days':[0],'minutes':15,'count':1,'fixed':'a'}]
        for offset in range(4,0,-1):
            week=(self.today-timedelta(weeks=offset)).isoformat()
            row={**self.row,'id':'arch'+str(offset),'date':week,'done':False}
            self.data['weeks'][week]=[row]
            planner.complete_checked(self.data,row,True,date.fromisoformat(week))
            archive_week(self.data,week)
            del self.data['weeks'][week]
        restored=validated(export_data(self.data,'all'),'all',self.data,self.today)
        self.data=restored
        profile=self.summary()['profile']
        self.assertEqual(profile['routine_series'][0]['current'],4)
        self.assertEqual(profile['routine_series'][0]['best'],4)
        catalog={x['id']:x for x in profile['catalog']}
        self.assertEqual(catalog['tasks_1']['date'],(self.today-timedelta(weeks=4)).isoformat())
        self.assertTrue(catalog['routine']['unlocked'])
        self.assertEqual(self.summary('b')['profile']['routine_series'],[])
        # A legacy aggregate lacks occurrence identities and never fabricates them.
        for entries in self.data['xp_archive'].values():
            entries['a'].pop('routines');entries['a'].pop('completion_days')
        self.assertEqual(self.summary()['profile']['routine_series'],[])
        self.assertIsNone(next(x for x in self.summary()['profile']['catalog'] if x['id']=='tasks_1')['date'])

    def test_optional_modules_hide_history_without_resetting_it(self):
        from household_test.challenges import change_mission
        create=dict(revision=0,op='create',title='Kitchen',badge='Chef',start=self.key,end=self.key,target=1)
        change_mission(self.data,create,self.today,'a')
        planner.complete_checked(self.data,self.row,True,self.today)
        base=self.summary()
        self.assertEqual(base['missions'][0]['status'],'completed')
        self.assertIn('catalog',base['profile'])
        self.data['settings'].update(progress_badges=False,progress_missions=False,progress_seasons=False,progress_compare=False)
        disabled=self.summary()
        self.assertFalse(any(disabled['features'].values()))
        self.assertEqual(disabled['missions'],[])
        self.assertNotIn('catalog',disabled['profile'])
        self.assertEqual(disabled['personal']['achievements'],[])
        self.assertNotIn('badges',disabled['shared'])
        self.assertEqual(disabled['profile']['xp'],base['profile']['xp'])
        with self.assertRaises(PermissionError):change_mission(self.data,create,self.today,'a')
        self.data['settings']['progress_missions']=True
        self.data['settings']['progress_badges']=True
        self.assertEqual(self.summary()['missions'][0]['status'],'completed')
        self.assertIn('catalog',self.summary()['profile'])

    def test_reward_requests_survive_backup_without_replaying_approval(self):
        from copy import deepcopy
        from household_test.rewards import change_child_reward,adult_reward_summary,change_reward
        from household_test.backup import export_data,validated
        planner.complete_checked(self.data,self.row,True,self.today)
        def act(action,admin=False,**kw):
            change_child_reward(self.data,dict(action=action,revision=0,**kw),self.today,'member','a',admin,adult=True,actor='approver' if admin else 'member')
        act('child_admin_add',True,title='Trip',cost=25,approval_required=True)
        rid=adult_reward_summary(self.data,self.today,'member','a')['rewards'][0]['id']
        act('child_request',id=rid)
        before=export_data(self.data,'all')
        req=adult_reward_summary(self.data,self.today,'member','a')['requests'][0]['id']
        act('child_admin_approve',True,id=req,confirmation='APPROVE_CHILD_REWARD')
        restored=validated(before,'all',self.data,self.today)
        self.assertEqual(restored['child_reward_requests']['member'][0]['status'],'approved')
        self.assertEqual(restored['child_reward_requests']['member'][0]['resolved_by'],'approver')
        self.assertNotIn('resolved_by',adult_reward_summary(restored,self.today,'member','a')['requests'][0])
        from_other=validated(before,'all',planner.initial(),self.today)
        self.assertEqual(from_other['child_reward_requests']['member'][0]['status'],'cancelled')
        with self.assertRaises(ValueError):change_child_reward(from_other,dict(action='child_admin_approve',revision=from_other['revision'],id=req,confirmation='APPROVE_CHILD_REWARD'),self.today,'member','a',True,adult=True)
        bad=deepcopy(before);bad['child_reward_requests']['member'][0]['cost']=0
        with self.assertRaises(ValueError):validated(bad,'all',self.data,self.today)

    def test_custom_achievement_can_only_feature_own_earned_mission(self):
        from household_test.challenges import change_mission,update_progress_preferences
        from household_test.backup import export_data,validated
        change_mission(self.data,dict(revision=0,op='create',title='Kitchen',badge='<Chef>',start=self.key,end=self.key,target=1),self.today,'a')
        badge='mission_'+self.data['missions'][0]['id']
        with self.assertRaises(PermissionError):update_progress_preferences(self.data,dict(revision=0,featured=badge),self.today,'a')
        planner.complete_checked(self.data,self.row,True,self.today)
        achievement=next(b for b in self.summary()['profile']['catalog'] if b['id']==badge)
        self.assertTrue(achievement['unlocked']);self.assertEqual(achievement['title'],'<Chef>')
        self.assertIsNone(achievement['date'])
        with self.assertRaises(PermissionError):update_progress_preferences(self.data,dict(revision=0,featured=badge),self.today,'b')
        update_progress_preferences(self.data,dict(revision=0,featured=badge),self.today,'a')
        self.assertEqual(self.summary()['profile']['options']['featured'],badge)
        self.assertEqual(validated(export_data(self.data,'all'),'all',self.data,self.today)['progress_preferences']['a']['featured'],badge)
        # Reopening an occurrence takes away its unearned feature again.
        planner.complete_checked(self.data,self.row,False,self.today)
        achievement=next(b for b in self.summary()['profile']['catalog'] if b['id']==badge)
        self.assertFalse(achievement['unlocked'])

    def test_module_missions_only_count_dated_shared_activity(self):
        from household_test.challenges import change_mission
        create=dict(revision=0,op='create',title='Kitchen',metric='recipes',badge='Chef',start=self.key,end=self.key,target=1)
        change_mission(self.data,create,self.today,'a')
        self.data['recipes']=[{'cooked_dates':[self.key],'private':True},{'cooked_dates':['2026-12-01',self.key]}]
        self.assertEqual(self.summary()['missions'][0]['current'],0)
        self.data['recipes'].append({'cooked_dates':[self.key,self.key]})
        self.assertEqual(self.summary()['missions'][0]['status'],'completed')
        self.assertEqual(self.summary()['missions'][0]['current'],1)
        self.assertEqual(self.summary()['missions'][0]['badge'],'Chef')
        self.data['settings']['recipes_enabled']=False
        self.assertEqual(self.summary()['missions'],[])
        with self.assertRaises(PermissionError):change_mission(self.data,create,self.today,'a')
        with self.assertRaises(ValueError):change_mission(self.data,{**create,'metric':'private_books'},self.today,'a')

    def test_event_consent_baseline_and_replay(self):
        from household_test.metrics import metrics,progress_events
        from household_test.challenges import change_mission
        from household_test.rewards import change_reward,reward_summary
        runtime={}
        def events():
            signals={}
            metrics(self.data,self.today,signals)
            return progress_events(runtime,signals)
        self.data['settings'].update(progress_ha=True,level_step=10)
        self.row['minutes']=50
        change_mission(self.data,dict(revision=0,op='create',title='Private label',start=self.key,end=self.key,target=1),self.today,'a')
        self.assertEqual(events(),[])
        self.data['progress_preferences']={'a':{'automation_events':True}}
        self.assertEqual(events(),[])
        planner.complete_checked(self.data,self.row,True,self.today)
        self.assertEqual(events(),['alltagshub_achievement_unlocked','alltagshub_challenge_completed','alltagshub_level_up'])
        for state in [True,False,True]:
            planner.complete_checked(self.data,self.row,state,self.today)
            self.assertEqual(events(),[])
        change_reward(self.data,dict(revision=0,action='add',title='Private',cost=1),self.today,'a')
        rid=reward_summary(self.data,self.today,'a')['rewards'][0]['id']
        change_reward(self.data,dict(revision=0,action='redeem',id=rid,confirmation='REDEEM_REWARD'),self.today,'a')
        self.assertEqual(events(),['alltagshub_reward_redeemed'])
        self.assertEqual(events(),[])
        from household_test.rewards import change_child_reward,adult_reward_summary
        change_child_reward(self.data,dict(revision=0,action='child_admin_add',title='Agreed',cost=1,approval_required=True),self.today,'member','a',True,adult=True)
        managed=next(x for x in adult_reward_summary(self.data,self.today,'member','a')['rewards'] if x.get('managed'))
        change_child_reward(self.data,dict(revision=0,action='child_request',id=managed['id']),self.today,'member','a',adult=True)
        self.assertEqual(events(),['alltagshub_reward_requested'])
        self.assertEqual(events(),[])
        self.data['settings']['progress_ha']=False
        self.assertEqual(events(),[])
        self.assertEqual(runtime['progress_signals'],{})

    def test_calendar_month_only_projects_shared_saved_tasks(self):
        from datetime import timedelta
        self.data['tasks']=[{'id':'t'}]
        self.row.update(description='Sensitive notes')
        self.data['weeks'][self.key].extend([{**self.row,'id':'p','private':True},{**self.row,'id':'a','backlog_archived':True}])
        rows=planner.month_task_rows(self.data,self.today,self.today,self.today+timedelta(days=42))
        self.assertEqual([x['id'] for x in rows],['occ1'])
        self.assertNotIn('description',rows[0])
        self.assertNotIn('reward_points',rows[0])
        self.assertEqual(planner.month_task_rows(self.data,self.today+timedelta(days=98),self.today,self.today+timedelta(days=42)),[])

    def test_badges_use_verified_activity_and_dates(self):
        from household_test.challenges import update_progress_preferences
        self.row.update(assignment_reason='substitute',room_ids=['r'])
        self.data['tasks']=[{'id':'t','project':'Kitchen'},{'id':'t2','project':'Kitchen'}]
        planner.complete_checked(self.data,self.row,True,self.today)
        def badges():
            return {b['id']:b for b in self.summary()['profile']['catalog']}
        self.assertEqual(badges()['cover']['date'],self.key)
        self.assertTrue(badges()['room']['unlocked'])
        self.assertFalse(badges()['project']['unlocked'])
        self.assertFalse(badges()['full_week']['unlocked'])
        self.data['weeks'][self.key].append({**self.row,'id':'other','task':'t2','person':'b'})
        self.assertTrue(badges()['project']['unlocked'])
        self.assertFalse(self.summary('b')['profile']['catalog'][1]['unlocked'])
        update_progress_preferences(self.data,dict(revision=0,featured='cover'),self.today,'a')
        self.assertEqual(self.summary()['profile']['options']['featured'],'cover')
        with self.assertRaises(ValueError):update_progress_preferences(self.data,dict(revision=0,featured='<svg>'),self.today,'a')

    def test_suggestion_respects_absence_and_atomic_replacement(self):
        from household_test.challenges import change_mission,update_progress_preferences
        self.row['priority']='high'
        self.assertIsNone(self.summary()['suggestion'])
        update_progress_preferences(self.data,dict(revision=0,suggestions=True),self.today,'a')
        self.data['people'][0]['absences']=[dict(start=self.key,end=self.key)]
        self.assertIsNone(self.summary()['suggestion'])
        self.data['people'][0]['absences']=[]
        plan=self.summary()['suggestion']
        self.assertEqual((plan['metric'],plan['target']),('priority',1))
        create=dict(plan,revision=0,op='create',title='Focus')
        change_mission(self.data,create,self.today,'a')
        previous=self.data['missions'][0]['id']
        with self.assertRaises(PermissionError):change_mission(self.data,dict(create,replace=previous),self.today,'b')
        with self.assertRaises(ValueError):change_mission(self.data,dict(create,replace=previous,target=-1),self.today,'a')
        self.assertEqual(self.data['missions'][0]['status'],'active')
        change_mission(self.data,dict(create,replace=previous,title='Other'),self.today,'a')
        self.assertEqual([m['status'] for m in self.summary()['missions']],['cancelled','active'])

    def test_module_suggestions_only_use_shared_enabled_records(self):
        from household_test.challenges import update_progress_preferences,change_mission
        self.row['done']=True
        self.data['settings'].update(shopping_enabled=True,pantry_enabled=True)
        self.data['shopping']=[{'id':'private','done':False,'private':True}]
        self.data['pantry']=[]
        update_progress_preferences(self.data,dict(revision=0,suggestions=True),self.today,'a')
        self.assertIsNone(self.summary()['suggestion'])
        self.data['shopping'].append({'id':'shared','done':False})
        plan=self.summary()['suggestion']
        self.assertEqual((plan['metric'],plan['scope'],plan['target']),('shopping','household',1))
        change_mission(self.data,dict(plan,revision=0,op='create',title='Shop'),self.today,'a')
        self.assertIsNone(self.summary()['suggestion'])
        self.data['pantry'].append({'id':'stock'})
        self.assertEqual(self.summary()['suggestion']['metric'],'inventory')
        self.data['settings']['pantry_enabled']=False
        self.assertIsNone(self.summary()['suggestion'])
        self.data['people'][0]['absences']=[dict(start=self.key,end=self.key)]
        self.data['settings']['pantry_enabled']=True
        self.assertIsNone(self.summary()['suggestion'])

    def test_profile_icon_level_and_activity_scope(self):
        from household_test.challenges import update_progress_preferences
        self.data['settings']['level_step']=10
        with self.assertRaises(PermissionError):update_progress_preferences(self.data,dict(revision=0,icon='leaf'),self.today,'a')
        self.row.update(minutes=50)
        planner.complete_checked(self.data,self.row,True,self.today)
        update_progress_preferences(self.data,dict(revision=0,icon='leaf'),self.today,'a')
        self.assertIn('leaf',self.summary()['profile']['icons'])
        self.assertNotIn('leaf',self.summary('b')['profile']['icons'])
        self.assertEqual(self.summary('b')['profile']['receipts'],[])
        self.assertEqual(self.summary()['profile']['receipts'][0]['points'],125)
        self.assertEqual(self.summary()['profile']['receipts'][0]['xp'],10)
        planner.complete_checked(self.data,self.row,False,self.today)
        self.assertNotIn('leaf',self.summary()['profile']['icons'])
        self.assertFalse(self.summary()['profile']['receipts'])
