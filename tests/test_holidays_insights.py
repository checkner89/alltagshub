import asyncio
import unittest
from datetime import date
from copy import deepcopy
from test_planner import planner
from household_test.holidays import holiday_query,holiday_rows,HolidayCache,rolling_school_start,holiday_window,holiday_all,holiday_view
from household_test.insights import household_insights,project_insights
from household_test.pantry import change_pantry
from household_test.access_policy import can_change

class SharedHolidayTests(unittest.IsolatedAsyncioTestCase):
    async def test_the_same_question_is_asked_once(self):
        cache=HolidayCache(); key=('DE-NW','school','2026'); calls=[]; gate=asyncio.Event()
        async def ask():
            calls.append(1); await gate.wait(); cache.put(key,[{'start':'2026-12-23'}],1); return [{'start':'2026-12-23'}]
        start=lambda:asyncio.create_task(ask())
        waiting=[asyncio.create_task(cache.shared(key,user,0.1*i,start)) for i,user in enumerate(('phone','tablet','wall','phone','school'))]
        await asyncio.sleep(0); await asyncio.sleep(0)
        self.assertEqual(len(calls),1)
        # One page is closed: the request goes on for the others, even when it was the one that began it.
        waiting[0].cancel(); waiting[3].cancel(); await asyncio.sleep(0); gate.set()
        got=await asyncio.gather(*waiting,return_exceptions=True)
        self.assertIsInstance(got[0],asyncio.CancelledError); self.assertEqual([x for x in got if isinstance(x,list)],[[{'start':'2026-12-23'}]]*3)
        self.assertEqual((len(calls),cache.running,cache.active),(1,{},set())); self.assertIsNotNone(cache.get(key,2))
    async def test_a_failure_reaches_everybody_and_blocks_nobody(self):
        cache=HolidayCache(); key=('DE-NW','school','2026')
        async def fail(): await asyncio.sleep(0); raise ValueError('offline')
        got=await asyncio.gather(*(cache.shared(key,u,0,lambda:asyncio.create_task(fail())) for u in ('a','b')),return_exceptions=True)
        self.assertEqual([type(x) for x in got],[ValueError,ValueError]); self.assertEqual((cache.running,cache.active),({},set()))
    async def test_limits_stay(self):
        cache=HolidayCache(); gate=asyncio.Event()
        async def ask(): await gate.wait(); return []
        start=lambda:asyncio.create_task(ask())
        runs=[asyncio.create_task(cache.shared(('DE-NW','school',str(2026+i)),'u'+str(i),0,start)) for i in range(4)]; await asyncio.sleep(0); await asyncio.sleep(0)
        self.assertIsNone(await cache.shared(('DE-BY','school','2026'),'u9',0,start))
        gate.set(); await asyncio.gather(*runs); await asyncio.sleep(0)
        self.assertIsNone(await cache.shared(('DE-BY','school','2026'),'u1',1,start)); self.assertEqual(await cache.shared(('DE-BY','school','2026'),'u1',2.1,start),[])

class HolidayTests(unittest.TestCase):
    def test_regions_consent_and_exclusive_end(self):
        start=date(2026,12,28)
        endpoint,params=holiday_query({'region':'DE-NW','kind':'school','consent':True},start)
        self.assertEqual(endpoint,'SchoolHolidays')
        self.assertEqual(params['validTo'],'2027-01-03')
        row={'startDate':'2026-12-23','endDate':'2027-01-06','name':[{'language':'DE','text':'Beispiel'}]}
        self.assertEqual(holiday_rows([row,row],start,'school'),[{'start':'2026-12-23','end':'2027-01-07','summary':'Beispiel','kind':'break'}])
        self.assertEqual(holiday_rows([row],date(2027,1,11),'public'),[])
        for bad in ({'consent':False},{'region':'https://example.com'},{'kind':'invalid'}):
            with self.assertRaises(ValueError):holiday_query({'region':'DE-NW','kind':'school','consent':True,**bad},start)
        with self.assertRaises(ValueError):holiday_rows([dict(row,endDate='2026-12-01')],start,'school')

    def test_country_without_subdivision(self):
        for region in ('AT','CH','NL','FR'):
            self.assertEqual(planner.clean_preferences({'holiday_region':region})['holiday_region'],region)
            _,params=holiday_window(dict(region=region,kind='public',consent=True),date(2026,1,1))
            self.assertEqual(params['countryIsoCode'],region)
            self.assertNotIn('subdivisionCode',params)

    def test_year_window_and_upcoming(self):
        start=date(2026,12,7)
        endpoint,params=holiday_window({'region':'DE-NW','kind':'public','consent':True},start)
        self.assertEqual((endpoint,params['validFrom'],params['validTo'],params['subdivisionCode']),('PublicHolidays','2026-01-01','2027-12-31','DE-NW'))
        doc=[{'startDate':'2026-12-25','endDate':'2026-12-25','name':[{'language':'DE','text':'1. Weihnachtstag'}]},{'startDate':'2026-12-08','endDate':'2026-12-08','name':[{'language':'EN','text':'Sample'}]},{'startDate':'2027-01-01','endDate':'2027-01-01','name':[{'language':'DE','text':'Neujahr'}]}]
        rows=holiday_all(doc,'public')
        self.assertEqual([r['start'] for r in rows],['2026-12-08','2026-12-25','2027-01-01'])
        week,upcoming=holiday_view(rows,start)
        self.assertEqual([r['summary'] for r in week],['Sample'])
        self.assertEqual([r['summary'] for r in upcoming],['1. Weihnachtstag','Neujahr'])
        self.assertEqual(holiday_view(rows,date(2026,12,21))[0][0]['end'],'2026-12-26')

    def test_rolling_timetable_period(self):
        today=date(2026,12,31)
        request={"period":"next7","kind":"school","week":"2026-12-31","region":"DE-NW","consent":True}
        self.assertEqual(rolling_school_start(request,today),today)
        endpoint,params=holiday_query(request,rolling_school_start(request,today))
        self.assertEqual((endpoint,params["validFrom"],params["validTo"]),("SchoolHolidays","2026-12-31","2027-01-06"))
        for bad in ({"week":"2026-12-28"},{"kind":"public"},{"period":"next30"}):
            with self.assertRaises(ValueError):rolling_school_start({**request,**bad},today)
        with self.assertRaises(ValueError):holiday_query({**request,"consent":False},today)

    def test_cache_expiry_and_bounded_concurrency(self):
        cache=HolidayCache()
        key=('DE-NW','school','2026-12-28')
        self.assertTrue(cache.acquire(key,'a',100))
        self.assertFalse(cache.acquire(key,'b',100))
        cache.release(key);cache.put(key,[],100)
        self.assertEqual(cache.get(key,101),[])
        self.assertIsNone(cache.get(key,86500))
        self.assertFalse(cache.acquire(key,'a',101))
        self.assertTrue(cache.acquire(key,'a',102))

class InsightTests(unittest.TestCase):
    def test_monthly_scope_and_matched_actual_only(self):
        today=date(2026,12,6)
        rows=[{'id':'a','person':'p','date':'2026-12-01','minutes':60,'done':True,'actual_minutes':40},
              {'id':'b','person':'q','date':'2026-12-02','minutes':90,'done':True},
              {'id':'c','person':'p','date':'2026-12-07','minutes':100,'done':False},
              {'id':'d','person':'','date':'2026-12-03','minutes':15,'done':False}]
        data={'people':[{'id':'p','name':'P'},{'id':'q','name':'Q'}],'weeks':{'2026-11-30':rows},
              'shopping':[{'category':'produce','done':True},{'category':'produce','done':False}],
              'pantry_history':[{'date':'2026-12-01','unit':'kg','before':2,'after':1,'kind':'consume'},
                               {'date':'2026-12-02','unit':'g','before':300,'after':50,'kind':'discard'},
                               {'date':'2026-12-03','unit':'g','before':800,'after':0}],
              'pantry':[{'name':'Risk','quantity':1,'minimum':0,'expiry':'2026-12-10'}],
              'meals':[{'date':'2026-12-01','slot':'dinner'},{'date':'2026-12-01','slot':'lunch'}]}
        before=deepcopy(data)
        result=household_insights(data,today,'p');last=result['household']['months'][-1]
        self.assertEqual((last['planned'],last['done'],last['open'],last['actual'],last['matched_planned']),(165,2,1,40,60))
        self.assertEqual(result['personal']['months'][-1]['planned'],60)
        self.assertEqual(result['kitchen']['pantry']['monthly_flows'],[{'unit':'g','consumed':1000.0,'discarded':250.0}])
        self.assertEqual(result['kitchen']['meals']['planned_days'],1)
        self.assertEqual(result['kitchen']['pantry']['expiry_risk'],1)
        self.assertNotIn('household',project_insights(result,{'role':'member','others':False}))
        self.assertEqual(project_insights(result,{'role':'child'}),{})
        self.assertEqual(data,before)

    def test_disposal_is_distinct_from_consumption(self):
        today=date(2026,12,6);data={}
        change_pantry(data,{'action':'pantry_add','name':'Rice','quantity':500,'unit':'g','category':'other'},False,today)
        item=data['pantry'][0]
        change_pantry(data,{'action':'pantry_discard','id':item['id'],'amount':100},False,today)
        self.assertEqual(item['quantity'],400)
        self.assertEqual([x['kind'] for x in data['pantry_history']],['add','discard'])
        with self.assertRaises(ValueError):change_pantry(data,{'action':'pantry_discard','id':item['id'],'amount':401},False,today)
        self.assertEqual(item['quantity'],400)
        self.assertFalse(can_change({'role':'child'},'pantry_discard'))

class PantryArchiveTests(unittest.TestCase):
    def test_trimmed_bookings_stay_in_monthly_totals(self):
        from household_test.pantry import trim_history
        old=[{'date':'2026-12-01','unit':'kg','before':2,'after':1,'kind':'consume'},{'date':'2026-11-03','unit':'g','before':300,'after':50,'kind':'discard'}]
        recent=[{'date':'2026-12-05','unit':'piece','before':1,'after':1,'kind':'consume'}]*1000
        data={'people':[],'weeks':{},'pantry':[],'pantry_history':old+recent}
        trim_history(data)
        self.assertEqual(len(data['pantry_history']),1000)
        self.assertEqual(data['pantry_monthly'],{'2026-12':{'g':{'consume':1000.0,'discard':0.0}},'2026-11':{'g':{'consume':0.0,'discard':250.0}}})
        flows=household_insights(data,date(2026,12,10),'p')['kitchen']['pantry']
        self.assertEqual(flows['monthly_flows'],[{'unit':'g','consumed':1000.0,'discarded':0.0}])
        self.assertEqual(flows['archived_months'],2)
