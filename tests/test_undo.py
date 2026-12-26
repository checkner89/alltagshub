import unittest
from copy import deepcopy
from datetime import date,datetime,timedelta,timezone
import test_planner  # noqa: F401 (registers the package without Home Assistant)
from household_test import planner,undo
from household_test.pantry import change_pantry
from household_test.shopping import change_shopping

NOW=datetime(2026,12,2,12,tzinfo=timezone.utc)

class UndoTest(unittest.TestCase):
    def setUp(self):
        self.data={'shopping':[],'pantry':[],'weeks':{},'shopping_lists':[]}
        for name in ('Milch','Brot','Eier'): change_shopping(self.data,{'action':'shopping_add','name':name})
    def run_step(self,change,action):
        before=deepcopy(self.data); change(); return before,undo.step(before,self.data,action,NOW)
    def test_deleted_item_returns_to_its_place(self):
        rid=self.data['shopping'][1]['id']
        before,saved=self.run_step(lambda:change_shopping(self.data,{'action':'shopping_delete','id':rid}),'shopping_delete')
        self.assertEqual(len(self.data['shopping']),2)
        undo.take_back(self.data,saved,saved['token'],NOW)
        self.assertEqual(self.data['shopping'],before['shopping'])
    def test_clear_brings_back_all_and_keeps_newer_items(self):
        for x in self.data['shopping'][:2]: x['done']=True
        before,saved=self.run_step(lambda:change_shopping(self.data,{'action':'shopping_clear','confirmation':'CLEAR_COMPLETED'}),'shopping_clear')
        change_shopping(self.data,{'action':'shopping_add','name':'Käse'})
        undo.take_back(self.data,saved,saved['token'],NOW)
        self.assertEqual([x['name'] for x in self.data['shopping']],['Milch','Brot','Eier','Käse'])
    def test_newer_change_wins(self):
        rid=self.data['shopping'][0]['id']
        _,saved=self.run_step(lambda:change_shopping(self.data,{'action':'shopping_edit','id':rid,'name':'Hafermilch'}),'shopping_edit')
        change_shopping(self.data,{'action':'shopping_edit','id':rid,'name':'Sojamilch'}); now=deepcopy(self.data)
        with self.assertRaises(ValueError): undo.take_back(self.data,saved,saved['token'],NOW)
        self.assertEqual(self.data,now)
    def test_late_or_foreign_token(self):
        rid=self.data['shopping'][0]['id']
        _,saved=self.run_step(lambda:change_shopping(self.data,{'action':'shopping_delete','id':rid}),'shopping_delete')
        for args in ((saved,'x',NOW),(None,saved['token'],NOW),(saved,None,NOW),(saved,saved['token'],NOW+timedelta(minutes=11))):
            with self.assertRaises(ValueError): undo.take_back(self.data,*args)
    def moved(self,**task):
        week=date(2026,11,30); person={'id':'p','name':'Alex','days':list(range(7)),'budget':0,'absences':[]}
        base={'id':'t','name':'Bad putzen','minutes':20,'days':[0,1,2,3,4,5,6],'count':1,'fixed':'','interval':1,'anchor':week.isoformat(),**task}
        self.data.update(planner.initial()); planner.configure(self.data,[person],[base],week)
        row=self.data['weeks'][week.isoformat()][0]; self.data['work_files']={row['id']:['f']}; self.data['work_links']=[{'id':row['id'],'person':'p'}]
        target='2026-12-04' if row['date']!='2026-12-04' else '2026-12-05'
        before,saved=self.run_step(lambda:planner.edit_occurrence(self.data,week,week,{'action':'move','id':row['id'],'date':target,'single_occurrence':True}),'move')
        self.assertIsNotNone(saved); self.assertNotEqual(self.data['weeks'],before['weeks'])
        return before,saved
    def test_moved_task_goes_back_with_its_files(self):
        before,saved=self.moved()
        undo.take_back(self.data,saved,saved['token'],NOW); self.assertEqual(self.data,before)
    def test_moved_single_task_gets_its_day_back(self):
        before,saved=self.moved(mode='once',due_date='2026-12-02',days=[2])
        self.assertNotEqual(self.data['tasks'],before['tasks'])
        undo.take_back(self.data,saved,saved['token'],NOW); self.assertEqual(self.data,before)
    def test_moved_task_that_was_done_meanwhile_stays(self):
        _,saved=self.moved(); next(iter(self.data['weeks'].values()))[0]['done']=True; now=deepcopy(self.data)
        with self.assertRaises(ValueError): undo.take_back(self.data,saved,saved['token'],NOW)
        self.assertEqual(self.data,now)
    def test_consumption_leaves_no_trace(self):
        day=date(2026,12,2); change_pantry(self.data,{'action':'pantry_add','name':'Reis','quantity':5,'unit':'piece'},False,day); rid=self.data['pantry'][0]['id']
        before,saved=self.run_step(lambda:change_pantry(self.data,{'action':'pantry_consume','id':rid,'amount':2},False,day),'pantry_consume')
        undo.take_back(self.data,saved,saved['token'],NOW)
        self.assertEqual((self.data['pantry'],self.data['pantry_history']),(before['pantry'],before['pantry_history']))
    def test_removed_list_and_full_list(self):
        self.data['shopping_lists']=[{'id':'l','name':'Markt'}]; self.data['shopping'][0]['list_id']='l'; rid=self.data['shopping'][0]['id']
        _,saved=self.run_step(lambda:change_shopping(self.data,{'action':'shopping_delete','id':rid}),'shopping_delete')
        self.data['shopping_lists']=[]; full=deepcopy(self.data); undo.take_back(self.data,saved,saved['token'],NOW)
        self.assertEqual(self.data['shopping'][0]['list_id'],'')
        full['shopping']+=[{'id':str(i),'name':'x'} for i in range(498)]
        with self.assertRaises(ValueError): undo.take_back(full,saved,saved['token'],NOW)
    def test_only_listed_actions_and_weeks_only_change_known_rows(self):
        self.assertIsNone(undo.step({'shopping':[]},self.data,'shopping_add',NOW))
        before={'weeks':{'w':[{'id':'a','person':'p'}]}}; after={'weeks':{'w':[{'id':'a','person':'q'},{'id':'new','person':''}],'v':[{'id':'z'}]}}
        saved=undo.step(before,after,'reassign',NOW); self.assertEqual([x['id'] for x in saved['rows']],['a'])
        undo.take_back(after,saved,saved['token'],NOW); self.assertEqual(after['weeks']['w'],[{'id':'a','person':'p'},{'id':'new','person':''}])

if __name__=='__main__': unittest.main()
