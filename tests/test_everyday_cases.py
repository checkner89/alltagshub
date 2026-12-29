"""Situations households describe again and again, each worked through once from start to end."""
import unittest
from copy import deepcopy
from datetime import date,datetime,timedelta
from zoneinfo import ZoneInfo

from test_intelligent_household import person,planner
from household_test import ingredients,meals,pantry,shopping,stays

EVERY=[0,1,2,3,4,5,6]
MONDAY=date(2027,3,22)  # the clocks change on the Sunday of this week

def household(tasks=(),today=MONDAY,**reminder):
    data=planner.initial(); who=person('A'); who['reminder']={'enabled':True,'service':'mobile_app_a','time':'08:00','overdue':False,**reminder}
    data['people'],data['tasks']=planner.clean([who],[{'minutes':10,'count':1,'days':EVERY,'fixed':'A',**t} for t in tasks],today); planner.ensure(data,today); return data

def day_of(data,today,task):
    planner.ensure(data,today); return next((r for rows in data['weeks'].values() for r in rows if r['task']==task and r['date']==today.isoformat() and not r.get('skipped')),None)

class Everyday(unittest.TestCase):
    def test_done_late_in_the_evening_and_due_again_the_next_morning(self):
        # Not a distance of 24 hours but the next day, also in the nights in which the clock is changed.
        for change in (date(2027,3,27),date(2027,10,30)):
            data=household([{'id':'daily','name':'Dishes','mode':'daily'},{'id':'again','name':'Stretch','mode':'after','after_every':1,'after_unit':'days','start_date':change.isoformat()}],change)
            for task in ('daily','again'):
                planner.toggle_done(day_of(data,change,task),True,datetime(change.year,change.month,change.day,21,50,tzinfo=ZoneInfo('Europe/Berlin')),data)
            for days in (1,2):
                day=change+timedelta(days=days)
                for task in ('daily','again'):
                    row=day_of(data,day,task); self.assertIsNotNone(row,(task,day)); self.assertFalse(row['done']); planner.toggle_done(row,True,datetime(day.year,day.month,day.day,21,50,tzinfo=ZoneInfo('Europe/Berlin')),data)
    def test_only_fridays_means_one_message_on_friday(self):
        data=household([{'id':'bins','name':'Bins','mode':'weekly','days':[4]}]); friday=MONDAY+timedelta(days=4); rung=[]
        for i in range(14):
            day=MONDAY+timedelta(days=i); planner.ensure(data,day)
            for clock in ('08:00','12:00','19:00'): rung+=[(day,clock) for _ in planner.reminder_jobs(data,day,clock)]
            if friday<=day<friday+timedelta(days=7): self.assertTrue(any(r['task']=='bins' and not r['done'] and not r.get('skipped') and r['date']==friday.isoformat() for rows in data['weeks'].values() for r in rows),'left open, it can still be found')
        self.assertEqual(rung,[(friday,'08:00'),(friday+timedelta(days=7),'08:00')])

    def kitchen(self,week,count=5):
        data={'recipes':[{'id':'r','title':'Rice porridge','servings':2,'ingredients':'100 g Rice'}],'meals':[],'shopping':[],'pantry':[],'people':[{'id':'A','name':'A'}],'revision':0}
        for i in range(count): meals.change_meals(data,{'action':'meal_add','date':(week+timedelta(days=i)).isoformat(),'slot':'breakfast','recipe_id':'r','servings':2,'base_servings':2},week)
        return data
    def rice(self,data): return [(x['quantity'],x['done']) for x in data['shopping'] if x['name']=='Rice']
    def test_five_equal_breakfasts_are_one_line_with_the_sum(self):
        data=self.kitchen(MONDAY); ingredients.add_missing(data,MONDAY); self.assertEqual(self.rice(data),[('500 g',False)])
        ingredients.add_missing(data,MONDAY); self.assertEqual(self.rice(data),[('500 g',False)],'working it out again adds nothing')
        meals.change_meals(data,{'action':'meal_delete','id':data['meals'][-1]['id']},MONDAY); ingredients.add_missing(data,MONDAY); self.assertEqual(self.rice(data),[('400 g',False)])
        # What is in the cupboard counts, something past its date does not.
        pantry.change_pantry(data,{'action':'pantry_add','name':'Rice','quantity':150,'unit':'g'},False,MONDAY); ingredients.add_missing(data,MONDAY); self.assertEqual(self.rice(data),[('250 g',False)])
        pantry.change_pantry(data,{'action':'pantry_add','name':'Rice','quantity':999,'unit':'g','expiry':(MONDAY-timedelta(days=1)).isoformat()},False,MONDAY); ingredients.add_missing(data,MONDAY); self.assertEqual(self.rice(data),[('250 g',False)])
        self.assertIn('past its date',' '.join(x['line'] for x in ingredients.ingredient_report(data,MONDAY)['manual']))
    def test_a_second_list_does_not_double_the_amount(self):
        data=self.kitchen(MONDAY); data['shopping_lists']=[{'id':'market','name':'Market'}]; ingredients.add_missing(data,MONDAY,'market'); ingredients.add_missing(data,MONDAY)
        self.assertEqual([(x['quantity'],x['list_id']) for x in data['shopping']],[('500 g','market')])
    def test_moving_a_meal_to_the_next_week_changes_both_lists(self):
        following=MONDAY+timedelta(days=7); data=self.kitchen(MONDAY); shopping.change_shopping(data,{'action':'shopping_add','name':'Candles','quantity':'2'}); shopping.change_shopping(data,{'action':'shopping_add','name':'Rice','quantity':'1 bag'})
        for week in (MONDAY,following): ingredients.add_missing(data,week)
        self.assertEqual(self.rice(data),[('1 bag',False),('500 g',False)])
        meal=data['meals'][0]; meals.change_meals(data,{**meal,'action':'meal_edit','date':(following+timedelta(days=1)).isoformat()},MONDAY)
        for week in (MONDAY,following): ingredients.add_missing(data,week)
        self.assertEqual(self.rice(data),[('1 bag',False),('400 g',False),('100 g',False)]); self.assertEqual([x['name'] for x in data['shopping'] if x['quantity']=='2'],['Candles'])
        # Bought already: the line stays as it is, whatever is planned afterwards.
        next(x for x in data['shopping'] if x['quantity']=='400 g')['done']=True; before=deepcopy(data['shopping']); meals.change_meals(data,{'action':'meal_delete','id':data['meals'][1]['id']},MONDAY); ingredients.add_missing(data,MONDAY)
        self.assertEqual([x for x in data['shopping'] if x['done']],[x for x in before if x['done']])
    def test_every_other_week_over_a_whole_year(self):
        base={'child':'Mia','start':MONDAY.isoformat(),'pattern':'h'*7+'g'*7,'time':'17:00','place':''}; plan={'base':base,'swaps':{}}
        for i in range(400):
            day=MONDAY+timedelta(days=i); self.assertEqual(stays.holder(plan,day),'h' if i//7%2==0 else 'g',day)
        self.assertEqual([x['date'] for x in stays.handovers(plan,MONDAY,28)],[(MONDAY+timedelta(days=7*n)).isoformat() for n in range(4)])

if __name__=='__main__': unittest.main()
