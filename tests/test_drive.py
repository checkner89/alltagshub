"""When to leave for a trip: counted back from the arrival, with breaks and room for holiday traffic. Fictional trips only."""
import asyncio,sys,types,unittest
from datetime import date,datetime,timedelta
from pathlib import Path
from zoneinfo import ZoneInfo

pkg=types.ModuleType('drive_tests'); pkg.__path__=[str(Path(__file__).resolve().parents[1]/'custom_components'/'haushalt_planer')]; sys.modules[pkg.__name__]=pkg
from drive_tests import drive
ZONE=ZoneInfo('Europe/Berlin'); NOW=datetime(2027,3,10,8,0,tzinfo=ZONE)  # a Wednesday
def trip(n=2,length=5,**x): return {'id':'t1','start':(NOW.date()+timedelta(days=n)).isoformat(),'end':(NOW.date()+timedelta(days=n+length)).isoformat(),'checkin':'16:00','checkout':'10:00','geo':[54.0,11.2],'place':'Sea',**x}
class Road:
    """Friday afternoon is slow, everything else is not."""
    def __init__(self,usual=180,slow=240,now=None): self.usual,self.slow,self.now,self.asked=usual,slow,now,[]
    async def __call__(self,delta,live):
        self.asked.append((delta,live)); at=NOW+timedelta(minutes=delta)
        if live and delta==0 and self.now: return self.now,300
        return (self.slow if at.weekday()==4 and at.hour>=12 else self.usual),300
run=asyncio.run

class Leaving(unittest.TestCase):
    def test_counted_back_from_the_check_in(self):
        road=Road(); x=run(drive.there(road,trip(),NOW,{}))
        # The drive around noon falls into the rush hour, so rather leave a little earlier: 16:00 less 4 hours, a break and the margin.
        self.assertEqual((x['minutes'],x['pause'],x['margin'],x['why'],x['basis'],x['leave'],x['arrive'],x['leave_day']),(240,15,25,'','day','11:20','16:00',trip()['start']))
        self.assertLessEqual(len(road.asked),3); self.assertFalse(any(live for _,live in road.asked)); self.assertNotIn('live',x)
    def test_an_own_arrival_and_own_breaks_count(self):
        x=run(drive.there(Road(),trip(arrive_at='12:00',pause=60),NOW,{})); self.assertEqual((x['arrive'],x['pause'],x['leave']),('12:00',60,'07:40'))
        self.assertEqual([drive.breaks(n) for n in (30,120,121,240,241,600)],[0,0,15,15,30,60]); self.assertEqual(drive.breaks(600,0),0)
    def test_far_ahead_a_usual_day_like_it_is_asked_for(self):
        road=Road(); x=run(drive.there(road,trip(30),NOW,{})); self.assertEqual(x['basis'],'weekday'); week=7*24*60
        self.assertTrue(all(0<=d<=week and not live for d,live in road.asked)); self.assertEqual((NOW+timedelta(minutes=road.asked[-1][0])).weekday(),date.fromisoformat(trip(30)['start']).weekday())
    def test_a_long_way_starts_the_day_before(self):
        x=run(drive.there(Road(usual=840,slow=840),trip(3,arrive_at='09:00'),NOW,{})); self.assertEqual(x['leave_day'],trip(2)['start'])
    def test_on_the_day_the_traffic_of_now_counts(self):
        road=Road(now=205); x=run(drive.there(road,trip(0),NOW,{})); self.assertEqual(x['live'],{'minutes':205,'km':300,'more':25,'pause':15,'arrive':'11:40'}); self.assertFalse(x['late']); self.assertIn((0,True),road.asked)
        # Too late for the check-in time: only what counts now, and nothing in the past.
        late=run(drive.there(Road(now=205),trip(0,checkin='07:00'),NOW,{})); self.assertEqual(set(late),{'live'})
        self.assertTrue(run(drive.there(Road(),trip(0,checkin='09:00'),NOW,{}))['late'])
    def test_without_a_time_nothing_is_made_up(self):
        road=Road(); self.assertEqual(run(drive.there(road,trip(checkin=''),NOW,{})),{}); self.assertEqual(run(drive.home(road,trip(checkout=''),NOW,{})),{}); self.assertEqual(road.asked,[])
    def test_the_way_home_starts_at_the_check_out(self):
        x=run(drive.home(Road(),trip(),NOW,{})); self.assertEqual((x['leave'],x['arrive'],x['pause'],x['margin']),('10:00','13:35',15,20)); self.assertEqual(x['leave_day'],trip()['end'])

class Holidays(unittest.TestCase):
    FREE={'school':[{'start':'2027-03-26','end':'2027-04-09'}],'public':[{'start':'2027-05-06','end':'2027-05-06'}]}
    def why(self,text): return drive.busy_day(date.fromisoformat(text),self.FREE)[0]
    def test_the_waves_at_the_beginning_and_the_end(self):
        for day in ('2027-03-25','2027-03-26','2027-03-27','2027-03-28','2027-04-09','2027-04-10','2027-04-11'): self.assertEqual(self.why(day),'edge',day)
        self.assertEqual(self.why('2027-04-02'),'school'); self.assertEqual(self.why('2027-04-01'),''); self.assertEqual(self.why('2027-05-05'),'public'); self.assertEqual(self.why('2027-06-04'),''); self.assertEqual(drive.busy_day(date(2027,3,26),{})[0],'')
    def test_the_margin_stays_within_reason(self):
        self.assertEqual(drive.margin(180,date(2027,3,26),self.FREE),(45,'edge')); self.assertEqual(drive.margin(900,date(2027,3,26),self.FREE)[0],90); self.assertEqual([drive.margin(n,date(2027,6,9),{})[0] for n in (10,40,120)],[5,10,15])

class Asking(unittest.TestCase):
    class Hass:
        def __init__(self,answer=None,on=True):
            self.calls=[]; self.config=types.SimpleNamespace(latitude=53.1,longitude=10.2,country='DE'); self.services=self; self.answer=answer; self.on=on
        def has_service(self,*_): return self.on
        async def async_call(self,domain,name,data,**kw):
            self.calls.append(data); assert kw=={'blocking':True,'return_response':True}
            return self.answer or {'routes':[{'duration':200.4,'distance':301.2},{'duration':179.6,'distance':310.7}]}
    def setUp(self):
        errors=types.ModuleType('homeassistant.exceptions'); errors.HomeAssistantError=type('HomeAssistantError',(Exception,),{}); self.old={k:sys.modules.get(k) for k in ('homeassistant','homeassistant.exceptions')}
        sys.modules.update({'homeassistant':types.ModuleType('homeassistant'),'homeassistant.exceptions':errors})
    def tearDown(self):
        for k,v in self.old.items():
            if v is None: sys.modules.pop(k,None)
            else: sys.modules[k]=v
    def test_only_two_places_and_an_hour_are_sent(self):
        hass=self.Hass(); rt={}; x=run(drive.for_trip(hass,rt,trip(title='Secret',people=['p1']),'main',NOW,{})); self.assertEqual((x['minutes'],x['km'],x['at']),(180,311,'08:00'))
        self.assertEqual(set(hass.calls[0]),{'origin','destination','region','units','realtime','time_delta'}); self.assertEqual((hass.calls[0]['origin'],hass.calls[0]['destination'],hass.calls[0]['region']),('53.10000,10.20000','54.00000,11.20000','eu')); self.assertTrue(all(c['time_delta']['minutes']<60 for c in hass.calls))
        # Opened again: the same answer, no new question. Another check-in: asked again.
        n=len(hass.calls); run(drive.for_trip(hass,rt,trip(),'main',NOW,{})); self.assertEqual(len(hass.calls),n); run(drive.for_trip(hass,rt,trip(checkin='18:00'),'main',NOW,{})); self.assertGreater(len(hass.calls),n)
        back=self.Hass(); run(drive.for_trip(back,{},trip(geo=None,address='Beach road 1'),'back',NOW,{})); self.assertEqual((back.calls[0]['origin'],back.calls[0]['destination']),('Beach road 1','53.10000,10.20000'))
    def test_with_stopovers_every_way_has_its_own_two_ends(self):
        stop=lambda n,a,b,**x:{'id':n,'place':n,'start':(NOW.date()+timedelta(days=a)).isoformat(),'end':(NOW.date()+timedelta(days=b)).isoformat(),'pause':-1,**x}
        tour=trip(2,8,place='Sea',stops=[stop('Inn',2,3,checkin='18:00',checkout='09:00',pause=0),stop('Lodge',9,10,checkout='11:00')]); ask=lambda way:(lambda hass:(run(drive.for_trip(hass,{},tour,way,NOW,{})),hass.calls[0]))(self.Hass())
        x,call=ask('Inn'); self.assertEqual((call['origin'],call['destination'],x['arrive'],x['pause'],x['leave_day']),('53.10000,10.20000','Inn','18:00',0,tour['start']))
        x,call=ask('main'); self.assertEqual((call['origin'],call['destination'],x['arrive'],x['leave_day']),('Inn','54.00000,11.20000','16:00',stop('',3,3)['start']))
        # The lodge has no check-in: counted on from the check-out before it.
        x,call=ask('Lodge'); self.assertEqual((call['origin'],call['destination'],x['leave']),('54.00000,11.20000','Lodge','10:00'))
        x,call=ask('back'); self.assertEqual((call['origin'],call['destination'],x['leave'],x['leave_day']),('Lodge','53.10000,10.20000','11:00',tour['end']))
        with self.assertRaises(ValueError): ask('Nowhere')
    def test_trouble_is_one_plain_sentence(self):
        for hass in (self.Hass(on=False),self.Hass({'routes':[]}),self.Hass({'routes':[{'name':'x'}]})):
            with self.assertRaisesRegex(ValueError,'Fahrzeit'): run(drive.for_trip(hass,{},trip(),'main',NOW,{}))
        with self.assertRaisesRegex(ValueError,'Adresse'): run(drive.for_trip(self.Hass(),{},trip(geo=None,place=''),'main',NOW,{}))

if __name__=='__main__': unittest.main()
