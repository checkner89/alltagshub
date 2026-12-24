import unittest
from datetime import date
from test_planner import planner
from household_test.ha_bridge import shopping_todo_items,split_summary,task_todo_items,find_open_row,move_todo_item,plan_events,meal_events,newly_completed
from household_test.household_actions import create_task


class HaBridgeTests(unittest.TestCase):
    def data(self):
        return {'shopping_lists':[{'id':'l1','name':'Drogerie'}],
                'shopping':[{'id':'a','name':'Milch','quantity':'2 Liter','note':'','done':False},{'id':'b','name':'Seife','quantity':'','note':'Lavendel','list_id':'l1','done':True}],
                'weeks':{'2026-12-07':[{'id':'r1','name':'Müll rausbringen','date':'2026-12-08','person':'p1','person_name':'Alex','done':False},
                                       {'id':'r2','name':'Müll rausbringen','date':'2026-12-10','person':'p2','person_name':'Sam','done':False},
                                       {'id':'r3','name':'Staubsaugen','date':'2026-12-12','person':'p1','person_name':'Alex','done':True},
                                       {'id':'r4','name':'Bad putzen','date':'2026-12-11','person':'p2','person_name':'Sam','done':False,'skipped':True}]},
                'meals':[{'id':'m2','date':'2026-12-10','slot':'dinner','title':'Suppe'},{'id':'m1','date':'2026-12-10','slot':'lunch','title':'Pasta'},{'id':'m3','date':'2027-01-01','slot':'lunch','title':'Später'}]}

    def test_shopping_items_and_summary_round_trip(self):
        rows=shopping_todo_items(self.data())
        self.assertEqual([(r['summary'],r['done'],r['description']) for r in rows],[('Milch (2 Liter)',False,None),('Seife',True,'Drogerie · Lavendel')])
        self.assertEqual(split_summary('Milch (2 Liter)'),('Milch','2 Liter'))
        self.assertEqual(split_summary(' Brot '),('Brot',''))
        self.assertEqual(split_summary('(nur Klammer)'),('(nur Klammer)',''))

    def test_tasks_this_week_without_skipped(self):
        rows=task_todo_items(self.data(),date(2026,12,10))
        self.assertEqual([r['uid'] for r in rows],['r1','r2','r3'])
        self.assertEqual(rows[1]['description'],'Sam')

    def test_another_day_only_within_the_rest_of_this_week(self):
        today=date(2026,12,9); d={'people':[{'id':'p1','name':'Alex','days':list(range(7)),'budget':0,'absences':[]}],'tasks':[],'weeks':{}}
        planner.ensure(d,today); create_task(d,{'name':'Descale'},today); planner.ensure(d,today)
        rows=d['weeks']['2026-12-07']; row=rows[0]; before=row['id']
        for bad in (date(2026,12,8),date(2026,12,14)):
            with self.assertRaises(ValueError): move_todo_item(d,today,row,bad)
        move_todo_item(d,today,row,date(2026,12,9)); self.assertEqual(row['id'],before)
        move_todo_item(d,today,row,date(2026,12,12)); self.assertEqual((row['date'],d['tasks'][0]['due_date']),('2026-12-12','2026-12-12'))
        row['done']=True
        with self.assertRaises(ValueError): move_todo_item(d,today,row,date(2026,12,13))

    def test_find_open_row_prefers_today_and_person(self):
        d=self.data()
        self.assertEqual(find_open_row(d,date(2026,12,10),'müll rausbringen')['id'],'r2')
        self.assertEqual(find_open_row(d,date(2026,12,10),'Müll rausbringen','Alex')['id'],'r1')
        self.assertIsNone(find_open_row(d,date(2026,12,10),'Staubsaugen'))
        self.assertIsNone(find_open_row(d,date(2026,12,10),'Bad putzen'))
        self.assertIsNone(find_open_row(d,date(2026,12,10),'  '))

    def test_calendar_events(self):
        d=self.data()
        events=plan_events(d,date(2026,12,7),date(2026,12,14))
        self.assertEqual([e['summary'] for e in events],['Müll rausbringen · Alex','Müll rausbringen · Sam','Staubsaugen · Alex'])
        self.assertEqual(events[2]['description'],'✓')
        meals=meal_events(d,date(2026,12,7),date(2026,12,14))
        self.assertEqual([e['summary'] for e in meals],['Mittagessen: Pasta','Abendessen: Suppe'])
        self.assertEqual(meal_events(d,date(2026,12,7),date(2026,12,14),german=False)[0]['summary'],'Lunch: Pasta')

    def test_newly_completed(self):
        before=self.data();after=self.data();after['weeks']['2026-12-07'][0]['done']=True
        self.assertEqual([r['id'] for r in newly_completed(before,after)],['r1'])

    def test_preference_default(self):
        self.assertTrue(planner.preferences({})['ha_lists'])
        self.assertFalse(planner.clean_preferences({'ha_lists':False})['ha_lists'])
