import sys,types,unittest
from datetime import date,timezone
from pathlib import Path
name='collection_test_package'
p=types.ModuleType(name);p.__path__=[str(Path(__file__).resolve().parents[1]/'custom_components'/'haushalt_planer')]
sys.modules[name]=p
from collection_test_package.collection import clean_collection,collection_tasks,collection_view
from collection_test_package.planner import initial

class CollectionTests(unittest.TestCase):
    def setUp(self):
        self.today=date(2026,12,1)
        self.cfg=clean_collection({'enabled':True,'calendar':'calendar.waste','confirmation':True,'lead_days':1},'admin')
        self.event={'calendar':'calendar.waste','start':'2026-12-03','end':'2026-12-04','summary':'Paper'}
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
