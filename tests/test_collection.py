import sys,types,unittest
from datetime import date,timezone
from copy import deepcopy
from pathlib import Path
name='collection_test_package'
p=types.ModuleType(name);p.__path__=[str(Path(__file__).resolve().parents[1]/'custom_components'/'haushalt_planer')]
sys.modules[name]=p
from collection_test_package.collection import clean_collection,collection_tasks,collection_view,collection_plan,collection_title,collection_prune
from collection_test_package.planner import initial
from collection_test_package.calendar_read import calendar_events

class CollectionTests(unittest.TestCase):
    def setUp(self):
        self.today=date(2026,12,1)
        self.cfg=clean_collection({'enabled':True,'calendar':'calendar.waste','confirmation':True,'lead_days':1},'admin')
        self.event={'calendar':'calendar.waste','start':'2026-12-03','end':'2026-12-04','summary':'Paper'}
    def test_title_drops_trailing_pickup_date(self):
        for raw,want in (('Biotonne am 17.12.2026','Biotonne'),('Altpapier, blau, Gelbe Tonne am 18.12.2026','Altpapier, blau, Gelbe Tonne'),('Papier (17.12.)','Papier'),('Paper on 2026-12-17','Paper'),('Paper','Paper'),('12.12.2026','12.12.2026')):
            self.assertEqual(collection_title(raw),want)
        data=initial(); cfg=clean_collection({'enabled':True,'calendar':'calendar.waste','confirmation':True,'lead_days':1,'language':'de'},'admin')
        collection_tasks(data,[{**self.event,'summary':'Biotonne am 03.12.2026'}],cfg,self.today,timezone.utc)
        self.assertEqual(data['tasks'][0]['name'],'Müll bereitstellen: Biotonne')
    def test_prune_removes_only_old_finished_pickups(self):
        from collection_test_package.planner import configure
        data=initial()
        collection_tasks(data,[self.event,{**self.event,'start':'2026-12-10','summary':'Bio'}],self.cfg,self.today,timezone.utc)
        manual={'id':'manual','name':'Manual','planned':True,'mode':'once','due_date':'2026-12-02','days':[2],'minutes':5,'fixed':'','priority':'normal','checklist':[]}
        configure(data,data['people'],data['tasks']+[manual],self.today)
        self.assertEqual(collection_prune(data,date(2026,12,20)),0,'too recent')
        later=date(2027,1,20)
        self.assertEqual(collection_prune(data,later),2)
        self.assertEqual([t['id'] for t in data['tasks']],['manual'],'only automatic pickups are removed')
        self.assertEqual(collection_tasks(data,[self.event],self.cfg,self.today,timezone.utc),0,'pruned pickups are not created again')
    def test_prune_keeps_open_occurrence(self):
        data=initial()
        collection_tasks(data,[self.event],self.cfg,self.today,timezone.utc)
        task=data['tasks'][0]
        data['weeks']['2026-11-30']=[{'id':task['id']+':x','task':task['id'],'done':False,'date':'2027-01-05','one_time':True}]
        self.assertEqual(collection_prune(data,date(2027,1,20)),0)
    def test_explicit_consent(self):
        for bad in ({'enabled':True,'calendar':'calendar.waste'}, {'enabled':True,'calendar':'sensor.waste','confirmation':True}, {'enabled':True,'calendar':'calendar.waste','confirmation':True,'lead_days':3}):
            with self.assertRaises(ValueError): clean_collection(bad,'admin')
    def test_tasks_idempotent_and_deletion_not_recreated(self):
        data=initial()
        self.assertEqual(collection_tasks(data,[self.event,self.event],self.cfg,self.today,timezone.utc),1)
        self.assertEqual(data['tasks'][0]['due_date'],'2026-12-02')
        self.assertEqual(data['tasks'][0]['mode'],'once')
        self.assertEqual(collection_tasks(data,[self.event],self.cfg,self.today,timezone.utc),0)
        data['tasks']=[]
        self.assertEqual(collection_tasks(data,[self.event],self.cfg,self.today,timezone.utc),0)
    def test_source_and_date_limits(self):
        data=initial()
        self.assertEqual(collection_tasks(data,[{**self.event,'calendar':'calendar.private'},{**self.event,'start':'2026-12-30'}],self.cfg,self.today,timezone.utc),0)
        data['settings']={'collection':self.cfg}
        self.assertNotIn('owner',collection_view(data))

    def test_preview_deduplicates_and_explains_limit_without_mutation(self):
        data=initial()
        original=deepcopy(data)
        new,seen,preview=collection_plan(data,[self.event,self.event],self.cfg,self.today,timezone.utc)
        self.assertEqual(data,original)
        self.assertEqual(len(new),1)
        self.assertEqual(preview,[{'title':'Paper','date':'2026-12-03','due':'2026-12-02','status':'new'}])
        self.assertEqual(collection_tasks(data,[self.event],self.cfg,self.today,timezone.utc),1)
        self.assertEqual(data['tasks'][-1]['description'],'Abholtermin: 03.12.2026')
        self.assertEqual(collection_plan(data,[self.event],self.cfg,self.today,timezone.utc)[2][0]['status'],'existing')
        full=initial(); full['tasks']=[{'id':str(i)} for i in range(500)]
        before=deepcopy(full)
        self.assertEqual(collection_plan(full,[self.event],self.cfg,self.today,timezone.utc)[2][0]['status'],'limit')
        self.assertEqual(collection_tasks(full,[self.event],self.cfg,self.today,timezone.utc),0)
        self.assertEqual(full,before)

    def test_instant_pickup_events_from_abfallapp(self):
        entity="calendar.waste"
        instant="2026-12-10T07:00:00+01:00"
        response={entity:{"events":[{"start":{"dateTime":instant},"end":{"dateTime":instant},"summary":"Restabfall"},{"start":{"dateTime":instant},"end":{"dateTime":"2026-12-10T06:00:00+01:00"},"summary":"Invalid reversed event"}]}}
        self.assertEqual(calendar_events(response,entity),[])
        rows=calendar_events(response,entity,allow_instant=True)
        self.assertEqual(len(rows),1)
        self.assertEqual(rows[0]["summary"],"Restabfall")
        data=initial()
        self.assertEqual(collection_tasks(data,rows,self.cfg,date(2026,12,7),timezone.utc),1)
        self.assertEqual(data["tasks"][0]["due_date"],"2026-12-09")
        self.assertEqual(collection_tasks(data,rows,self.cfg,date(2026,12,7),timezone.utc),0)
