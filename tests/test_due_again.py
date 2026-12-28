"""When a chore comes back, and doing tomorrow's chore today, also from Sunday to Monday."""
import json,sys,types,unittest
from datetime import date,datetime,timedelta,timezone
from pathlib import Path

package=types.ModuleType('again_tests'); package.__path__=[str(Path(__file__).resolve().parents[1]/'custom_components'/'haushalt_planer')]; sys.modules['again_tests']=package
from again_tests import planner as p,backup,tomorrow

SUNDAY=date(2026,12,27); MONDAY=SUNDAY+timedelta(days=1); ALL=list(range(7)); NOON=datetime(2026,12,27,12,tzinfo=timezone.utc)
PEOPLE=[{'id':'a','name':'Alex','days':ALL},{'id':'s','name':'Sam','days':ALL}]
OTHERS=[{'id':f'x{d}','name':f'Aufgabe {d}','minutes':30,'count':1,'days':[d],'fixed':''} for d in (0,2,3,5)]
def home(*tasks,today=SUNDAY,others=OTHERS):
    data=p.initial(); data['people'],data['tasks']=p.clean(PEOPLE,others,today); p.ensure(data,today)
    p.configure(data,PEOPLE,[*others,*({'minutes':15,'fixed':'','days':ALL,'count':1,**x} for x in tasks)],today); return data
def fridge(**more): return {'id':'k','name':'Kühlschrank','start_date':SUNDAY.isoformat(),**more}
def dates(data,weeks=6,task='k'):
    rows=[r for r in data['weeks'][p.monday(SUNDAY).isoformat()]]
    for n in range(1,weeks+1): rows+=p.preview_week(data,p.monday(SUNDAY)+timedelta(weeks=n))
    return [date.fromisoformat(r['date']) for r in rows if r['task']==task]

class Again(unittest.TestCase):
    def test_a_weekly_chore_created_on_sunday_is_not_back_on_tuesday(self):
        found=dates(home(fridge(mode='weekly'))); self.assertEqual(found[0],SUNDAY); self.assertEqual(len(found),7)
        for a,b in zip(found,found[1:]): self.assertGreaterEqual((b-a).days,5,found)
    def test_the_first_time_is_the_chosen_day(self):
        for day in range(5):
            today=MONDAY+timedelta(days=day); data=p.initial(); data['people'],data['tasks']=p.clean(PEOPLE,OTHERS,today); p.ensure(data,today)
            for mode in ({'mode':'weekly'},{'mode':'weekly','count':2},{'mode':'monthly','monthly_flexible':True,'monthday':1}):
                p.configure(data,PEOPLE,[*OTHERS,{'id':'k','name':'K','minutes':15,'fixed':'','days':ALL,'count':1,'start_date':today.isoformat(),**mode}],today)
                self.assertEqual(min(r['date'] for r in data['weeks']['2026-12-28'] if r['task']=='k'),today.isoformat(),mode)
                p.configure(data,PEOPLE,OTHERS,today)
    def test_other_rhythms_keep_their_distance(self):
        two=dates(home(fridge(mode='weekly',every=2)),8); self.assertTrue(all((b-a).days>=10 for a,b in zip(two,two[1:])),two)
        month=dates(home(fridge(mode='monthly',monthly_flexible=True,monthday=27)),4); self.assertEqual([x.month for x in month],[12,1],'the preview shows a month once'); self.assertGreaterEqual((month[1]-month[0]).days,15)
        often=dates(home(fridge(mode='weekly',count=3)),3); self.assertEqual(len(often),10); self.assertTrue(all((b-a).days>=1 for a,b in zip(often,often[1:])))
    def test_fixed_days_stay_exactly_as_chosen(self):
        self.assertEqual([x.weekday() for x in dates(home(fridge(mode='weekly',days=[1,6],count=2)),2)],[6,1,6,1,6]); self.assertEqual(dates(home(fridge(mode='daily',every=2)),1),[SUNDAY+timedelta(days=n) for n in (0,2,4,6)])
    def test_distance_never_leaves_a_chore_out(self):
        # Only one person, only Mondays and Tuesdays: too close is still better than nobody and never.
        data=home(fridge(mode='weekly',days=[0,6])); data['people'][0]['days']=data['people'][1]['days']=[0,6]; row=next(r for r in p.preview_week(data,MONDAY) if r['task']=='k'); self.assertTrue(row['person']); self.assertEqual(row['date'],'2027-01-03')
        data=home(fridge(mode='weekly',days=[5,6])); data['people'][0]['days']=data['people'][1]['days']=[5]; row=next(r for r in p.preview_week(data,MONDAY) if r['task']=='k'); self.assertEqual((row['date'],bool(row['person'])),('2027-01-02',True))
    def test_the_day_it_was_done_counts(self):
        data=home(fridge(mode='weekly')); row=next(r for r in data['weeks']['2026-12-21'] if r['task']=='k'); p.toggle_done(row,True,NOON+timedelta(days=1),data)
        self.assertGreaterEqual((dates(data,1)[1]-MONDAY).days,5)
        p.toggle_done(row,False,NOON,data); row['skipped']=True; self.assertEqual(p.last_occurrence(data,data['tasks'][-1],MONDAY),None,'a skipped one does not count')

class Early(unittest.TestCase):
    VACUUM={'id':'v','name':'Saugen','mode':'weekly','days':[0],'count':1,'checklist':['Flur','Küche']}
    def setUp(self):
        self.data=home(self.VACUUM); self.row=next(r for r in tomorrow.tomorrow_rows(self.data,MONDAY) if r['task']=='v')
    def week(self,day,task='v'): return [r for r in self.data['weeks'].get(p.monday(day).isoformat(),[]) if r['task']==task]
    def test_done_on_sunday_is_done_for_monday(self):
        row=p.take_early(self.data,SUNDAY,self.row['id']); p.toggle_done(row,True,NOON,self.data); p.give_back(self.data,row,SUNDAY)
        self.assertEqual((row['date'],row['early_for'],row['done']),(SUNDAY.isoformat(),MONDAY.isoformat(),True)); self.assertEqual([r for r in tomorrow.tomorrow_rows(self.data,MONDAY) if r['task']=='v'],[]); self.assertIsNone(p.early_row(self.data,SUNDAY,self.row['id']))
        copy=backup.validated(json.loads(json.dumps(backup.export_data(self.data,'all'))),'all',p.initial(),SUNDAY)
        for data in (self.data,copy):
            p.ensure(data,MONDAY); self.assertEqual([r for r in data['weeks']['2026-12-28'] if r['task']=='v'],[]); self.assertEqual(len([r for r in p.preview_week(data,date(2027,1,4)) if r['task']=='v']),1)
    def test_unticking_gives_it_back(self):
        row=p.take_early(self.data,SUNDAY,self.row['id']); p.toggle_done(row,True,NOON,self.data); p.toggle_done(row,False,NOON,self.data); p.give_back(self.data,row,SUNDAY)
        self.assertEqual(self.week(SUNDAY),[]); self.assertIsNotNone(p.early_row(self.data,SUNDAY,self.row['id']))
        row=p.take_early(self.data,SUNDAY,self.row['id']); p.toggle_done(row,True,NOON,self.data); p.ensure(self.data,MONDAY); p.toggle_done(row,False,NOON,self.data); p.give_back(self.data,row,MONDAY)
        self.assertEqual(self.week(SUNDAY),[]); back,=self.week(MONDAY); self.assertEqual((back['date'],back['done'],'early_for' in back),(MONDAY.isoformat(),False,False))
    def test_started_but_not_finished_moves_on(self):
        row=p.take_early(self.data,SUNDAY,self.row['id']); p.toggle_checklist(row,'Flur',True,SUNDAY); self.assertEqual(len(self.week(SUNDAY)),1); p.ensure(self.data,MONDAY)
        self.assertEqual(self.week(SUNDAY),[]); back,=self.week(MONDAY); self.assertEqual((back['date'],back['checklist_done']),(MONDAY.isoformat(),['Flur'])); self.assertFalse(p.ensure(self.data,MONDAY))
    def test_only_tomorrow_and_only_from_a_week_that_is_not_there_yet(self):
        later=next(r for r in p.generate(self.data,MONDAY) if r['date']>MONDAY.isoformat())
        for rid in (later['id'],'missing',None,7,self.week(SUNDAY)[0]['id'] if self.week(SUNDAY) else ''): self.assertIsNone(p.take_early(self.data,SUNDAY,rid))
        self.assertIsNone(p.take_early(self.data,SUNDAY-timedelta(days=1),self.row['id'])); p.ensure(self.data,MONDAY); self.assertIsNone(p.take_early(self.data,SUNDAY,self.row['id']))
    def test_a_tick_from_a_phone_that_was_offline(self):
        tick={'id':self.row['id'],'done':True,'offline_base':{'done':False}}; self.assertFalse(p.task_conflict(self.data,tick,SUNDAY)); self.assertTrue(p.task_conflict(self.data,{**tick,'id':'missing'},SUNDAY)); p.ensure(self.data,MONDAY); self.assertFalse(p.task_conflict(self.data,tick,MONDAY))
    def test_other_rhythms(self):
        for extra in ({'mode':'daily'},{'mode':'after','after_every':2,'after_unit':'weeks','start_date':MONDAY.isoformat()},{'mode':'once','due_date':MONDAY.isoformat()},{'mode':'monthly','monthday':28}):
            self.data=home({'id':'v','name':'V',**extra}); rid=next(r['id'] for r in tomorrow.tomorrow_rows(self.data,MONDAY) if r['task']=='v'); row=p.take_early(self.data,SUNDAY,rid); p.toggle_done(row,True,NOON,self.data); p.ensure_after(self.data,SUNDAY); p.ensure(self.data,MONDAY)
            self.assertNotIn(MONDAY.isoformat(),[r['date'] for r in self.week(MONDAY)],extra); self.assertEqual(len(self.week(MONDAY)),6 if extra['mode']=='daily' else 0,extra)

if __name__=='__main__': unittest.main()
