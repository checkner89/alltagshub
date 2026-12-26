"""The demo on the website runs the real backend. A change there must not leave the demo without its household."""
import json,subprocess,sys,tempfile,unittest
from datetime import date
from pathlib import Path

BUILD=Path(__file__).resolve().parents[1]/'tools/site/demo/build.py'

# In a process of its own: other tests put their own stand-ins for Home Assistant into sys.modules.
VISIT="""
import asyncio,json,sys
from datetime import date,timedelta
sys.path[:0]=[sys.argv[1],sys.argv[2]]
import demo
async def main():
    visit=demo.Demo(); states=json.loads(await visit.open(open(sys.argv[3],encoding='utf-8').read(),'de',date.today().isoformat(),60))
    async def ask(kind,payload=None,user='alex'): return json.loads(await visit.ask(json.dumps({'user':user,'message':{'type':'haushalt_planer/'+kind,**({'payload':payload} if payload else {})}})))
    first=(await ask('get'))['result']; row=next(x for x in first['rows'] if not x['done'] and x['date']==date.today().isoformat())
    done=(await ask('change',{'action':'toggle','id':row['id'],'done':True})); again=(await ask('get'))['result']
    child=await ask('get',user='mia'); light=json.loads(await visit.ask(json.dumps({'user':'alex','message':{'type':'call_service','domain':'light','service':'toggle','service_data':{'entity_id':'light.kitchen'}}})))
    week=await ask('calendar_read',{'calendars':['calendar.family','calendar.alex'],'week':(date.today()-timedelta(days=date.today().weekday())).isoformat()})
    print(json.dumps({'states':sorted(states),'today':first['today'],'people':len(first['people']),'pantry':len(first['pantry']),'done':next(x['done'] for x in again['rows'] if x['id']==row['id']),'error':done.get('error'),
        'role':child['result']['access']['role'],'light':light['states']['light.kitchen']['state'],'events':len(week.get('result',{}).get('events',[])),'week':str(week)[:200]}))
asyncio.run(main())
"""

class SiteDemo(unittest.TestCase):
    def test_household_is_filled_and_answers(self):
        with tempfile.TemporaryDirectory() as folder:
            for language in ('de','en'):
                made=subprocess.run([sys.executable,str(BUILD),folder,language,'1'],capture_output=True,text=True,timeout=120)
                self.assertEqual(made.returncode,0,made.stderr[-1500:])
            text=(Path(folder)/f'de-{date.today().weekday()}.json').read_text(encoding='utf-8')
            self.assertNotIn('settings_recovery',text)
            run=subprocess.run([sys.executable,'-c',VISIT,str(BUILD.parent),str(BUILD.parents[3]/'custom_components'),str(Path(folder)/f"de-{date.today().weekday()}.json")],capture_output=True,text=True,timeout=120)
            self.assertEqual(run.returncode,0,run.stderr[-1500:]); seen=json.loads(run.stdout.splitlines()[-1])
        self.assertEqual((seen['today'],seen['people'],seen['done'],seen['error'],seen['role'],seen['light']),(date.today().isoformat(),4,True,None,'child','on'))
        self.assertGreaterEqual(seen['pantry'],6); self.assertGreaterEqual(seen['events'],3,seen['week']); self.assertIn('calendar.family',seen['states'])

    def test_dates_move_by_days_and_months(self):
        code="import sys; sys.path.insert(0,sys.argv[1]); import demo; from datetime import date; print(demo.moved('{\"a\":\"2026-12-28\",\"m\":\"2026-12\",\"t\":\"2026-12-28T06:30:00+01:00\",\"id\":\"task:2026-12-28:0\"}',7,date(2026,12,28)))"
        run=subprocess.run([sys.executable,'-c',code,str(BUILD.parent)],capture_output=True,text=True,timeout=60)
        self.assertEqual(json.loads(run.stdout),{'a':'2027-01-04','m':'2027-01','t':'2027-01-04T06:30:00+01:00','id':'task:2027-01-04:0'},run.stderr[-800:])

if __name__=='__main__': unittest.main()
