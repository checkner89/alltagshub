"""Golden round trip: a full synthetic household survives export and restore unchanged (roadmap 0.59)."""
import io,json,unittest,zipfile
from datetime import date
from test_planner import planner
from household_test.backup import export_data, read_archive
from household_test.maintenance import change_maintenance, counter_update
from household_test.shopping_budget import change_budget
from household_test.pantry import trim_history

TODAY=date(2026,12,13)

def archive(doc):
    f=io.BytesIO()
    with zipfile.ZipFile(f,'w') as z: z.writestr('alltagshub.json',json.dumps(doc))
    return f

def household():
    data=planner.initial()
    data['rooms']=[{'id':'k','name':'Kitchen','ha_area_id':''}]
    people=[{'id':'a','name':'Alex','days':list(range(7)),'org_minutes':60},{'id':'b','name':'Sam','days':[0,2,4]}]
    tasks=[{'id':f't{i}','name':f'Task {i}','minutes':10+i,'count':1,'days':[i%7],'fixed':'','room_id':'k' if i%2 else ''} for i in range(40)]
    data['people'],data['tasks']=planner.clean(people,tasks,TODAY)
    planner.ensure(data,TODAY)
    change_maintenance(data,{'action':'maintenance_add','name':'Filter','due':'2027-03-01','unit':'months','interval':3,'room_id':'k','entity':'sensor.hours','counter_every':100},TODAY)
    counter_update(data,'sensor.hours','12.5',TODAY)
    change_budget(data,{'action':'shopping_budget_set','monthly_cents':40000},TODAY)
    change_budget(data,{'action':'shopping_spend_add','cents':8550,'note':'Weekly'},TODAY,'Alex')
    data['pantry_history']=[{'id':f'h{i}','stock_id':'s','date':'2026-11-01','before':2,'after':1,'unit':'kg','kind':'consume'} for i in range(1005)]
    trim_history(data)
    return data

class RestoreMigrationTests(unittest.TestCase):
    def test_checklist_days_and_counted_day_survive(self):
        data=planner.initial()
        data['people'],data['tasks']=planner.clean([{'id':'a','name':'Alex','days':list(range(7))}],[{'id':'b','name':'Bathroom','minutes':10,'days':list(range(7)),'fixed':'','mode':'after','after_every':7,'after_unit':'days','start_date':TODAY.isoformat(),'checklist':['Shower','Mirror'],'count_from':'done'}],TODAY)
        planner.ensure(data,TODAY); row=next(r for rows in data['weeks'].values() for r in rows)
        planner.toggle_checklist(row,'Shower',True,TODAY)
        doc={'format':'alltagshub','schema':1,'scope':'all','data':json.loads(json.dumps(export_data(data,'all')))}
        out,_,_=read_archive(archive(doc),planner.initial(),TODAY)
        self.assertEqual(out['tasks'][0]['count_from'],'done')
        self.assertEqual([r['checklist_days'] for rows in out['weeks'].values() for r in rows],[{'Shower':TODAY.isoformat()}])
        for rows in doc['data']['weeks'].values(): rows[0]['checklist_days']={'Window':TODAY.isoformat()}
        with self.assertRaises(ValueError): read_archive(archive(doc),planner.initial(),TODAY)
    def test_full_household_round_trip(self):
        data=household()
        doc={'format':'alltagshub','schema':1,'scope':'all','data':json.loads(json.dumps(export_data(data,'all')))}
        out,scope,counts=read_archive(archive(doc),planner.initial(),TODAY)
        self.assertEqual(scope,'all')
        self.assertEqual([p['name'] for p in out['people']],['Alex','Sam'])
        self.assertEqual(out['people'][0]['org_minutes'],60)
        self.assertEqual(len(out['tasks']),40)
        self.assertEqual(sum(len(v) for v in out['weeks'].values()),sum(len(v) for v in data['weeks'].values()))
        self.assertEqual(out['maintenance'][0]['counter_every'],100)
        self.assertEqual(out['maintenance'][0]['counter_last'],12.5)
        self.assertEqual(out['shopping_budget'],{'monthly_cents':40000})
        self.assertEqual([x['cents'] for x in out['shopping_spend']],[8550])
        self.assertEqual(len(out['pantry_history']),1000)
        self.assertEqual(out['pantry_monthly'],data['pantry_monthly'])

    def test_older_backup_without_new_sections_still_restores(self):
        data=household()
        old=json.loads(json.dumps(export_data(data,'all')))
        for key in ('shopping_spend','shopping_budget','pantry_monthly','xp_archive','reward_shop'):
            old.pop(key,None)
        for p in old['people']: p.pop('org_minutes',None)
        for m in old['maintenance']:
            for k in ('counter_every','counter_last'): m.pop(k,None)
        out,_,_=read_archive(archive({'format':'alltagshub','schema':1,'scope':'all','data':old}),planner.initial(),TODAY)
        self.assertEqual(len(out['tasks']),40)
        self.assertEqual(out['maintenance'][0]['counter_every'],0)
        self.assertNotIn('shopping_spend',out)

    def test_avatar_only_restore_preserves_household_and_rejects_unknown_people(self):
        import base64
        from PIL import Image
        image=io.BytesIO()
        Image.new("RGB",(128,128),"green").save(image,format="PNG")
        data=household()
        data["people"][0]["avatar"]=planner.clean_avatar(base64.b64encode(image.getvalue()).decode())
        payload=export_data(data,"avatars")
        self.assertEqual(set(payload),{"avatars"})
        current=household()
        current["people"][0]["name"]="Renamed"
        before=json.loads(json.dumps(current))
        out,scope,counts=read_archive(archive({"format":"alltagshub","schema":1,"scope":"avatars","data":payload}),current,TODAY)
        self.assertEqual(scope,"avatars")
        self.assertEqual(counts,{"avatars":1})
        self.assertEqual(out["people"][0]["avatar"],data["people"][0]["avatar"])
        self.assertEqual(out["people"][0]["name"],"Renamed")
        self.assertEqual(out["tasks"],current["tasks"])
        self.assertEqual(out["weeks"],current["weeks"])
        self.assertEqual(current,before)
        payload["avatars"][0]["id"]="unknown"
        with self.assertRaises(ValueError):
            read_archive(archive({"format":"alltagshub","schema":1,"scope":"avatars","data":payload}),current,TODAY)
    def test_recipe_archive_missing_media_rejected(self):
        data=household()
        from household_test.recipes import clean_recipe
        ref="media:"+"a"*64
        data["recipes"]=[{"id":"recipe-1","mela_id":"fixture-1",**clean_recipe({"title":"Soup"}),"images":[ref]}]
        doc={"format":"alltagshub","schema":1,"scope":"kitchen","data":export_data(data,"kitchen")}
        with self.assertRaises(ValueError):
            read_archive(archive(doc),planner.initial(),TODAY)

    def test_full_restore_preserves_local_connected_operational_state(self):
        current=household()
        current["connected_todo_ledger"]={"source":"local"}
        current["connected_audit"]=[{"action":"todo_import"}]
        current["connected_mcp_enabled"]=False
        current["grocy_imports"]={"source":{"id":"local"}}
        payload=export_data(household(),"all")
        out,_,_=read_archive(archive({"format":"alltagshub","schema":1,"scope":"all","data":payload}),current,TODAY)
        for key in ("connected_todo_ledger","connected_audit","connected_mcp_enabled","grocy_imports"):
            self.assertNotIn(key,payload)
            self.assertEqual(out[key],current[key])

class RestoreFailureTests(unittest.IsolatedAsyncioTestCase):
    async def test_store_failure_preserves_original_error_and_old_references(self):
        from unittest.mock import patch
        from household_test import backup
        from types import SimpleNamespace
        current={"recipes":[{"id":"old"}]}
        candidate={"recipes":[{"id":"new"}]}
        collected=[]
        async def run_sync(fn,*args): return fn(*args)
        async def save(data): raise OSError("disk full")
        def collect(rows):
            collected.extend(rows)
            raise RuntimeError("cleanup failed")
        with patch.object(backup,"install_media"):
            with self.assertRaisesRegex(OSError,"disk full"):
                await backup.commit_archive_restore(candidate,current,None,SimpleNamespace(collect=collect),save,run_sync)
        self.assertEqual(collected,current["recipes"])
        self.assertEqual(current,{"recipes":[{"id":"old"}]})
    async def test_successful_save_is_not_invalidated_by_cleanup_failure(self):
        from unittest.mock import patch
        from household_test import backup
        from types import SimpleNamespace
        candidate={"recipes":[]}
        committed=[]
        async def run_sync(fn,*args): return fn(*args)
        async def save(data): committed.append(data)
        def collect(rows): raise OSError("cleanup")
        media=SimpleNamespace(collect=collect)
        with patch.object(backup,"install_media"):
            await backup.commit_archive_restore(candidate,{},None,media,save,run_sync)
        self.assertEqual(committed,[candidate])
        self.assertFalse(await backup.finish_archive_restore(candidate,media,run_sync))

if __name__=='__main__': unittest.main()
