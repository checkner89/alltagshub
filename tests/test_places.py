"""Looking up an address for a trip. No request leaves the test, the answers are written by hand. Fictional places only."""
import asyncio,json,sys,types,unittest
from datetime import date,datetime
from pathlib import Path
from unittest.mock import patch

pkg=types.ModuleType('place_tests'); pkg.__path__=[str(Path(__file__).resolve().parents[1]/'custom_components'/'haushalt_planer')]; sys.modules[pkg.__name__]=pkg
from place_tests import places,planner,trips
NOW=datetime(2027,3,10,19,0)

def hit(name='',road='Strandweg',number='12',town='Musterhafen',lat='53.9885750',lon='11.2016841'):
    return {'lat':lat,'lon':lon,'name':name,'display_name':'long, text','address':{'road':road,'house_number':number,'postcode':'01234','village':town,'country':'Deutschland','country_code':'de'}}

class Answer:
    headers={'Content-Length':'100'}
    def __init__(self,rows,status=200): self.rows,self.status=rows,status
    async def __aenter__(self): return self
    async def __aexit__(self,*_): return False
    async def json(self,**_):
        if isinstance(self.rows,Exception): raise self.rows
        return self.rows
class Session:
    def __init__(self,rows,status=200): self.answer,self.asked=Answer(rows,status),[]
    def get(self,url,**kw): self.asked.append((url,kw)); return self.answer

class Lookup(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        places._known.clear(); places._state['last']=0; self.slept=[]
        async def rest(n): self.slept.append(n)
        fake=types.SimpleNamespace(**{k:getattr(asyncio,k) for k in ('Lock','TimeoutError')},sleep=rest); p=patch.object(places,'asyncio',fake); p.start(); self.addCleanup(p.stop)
        self.enterContext(patch.object(places,'_turn',asyncio.Lock()))
    async def test_short_addresses_and_only_the_words(self):
        s=Session([hit('Haus Seestern'),hit(),hit(),hit('Strandweg',number=''),{'lat':'x'},'no'])
        found=await places.find(s,'  Strandweg  12 ','de','DE')
        self.assertEqual([(x['name'],x['address']) for x in found],[('Haus Seestern','Strandweg 12, 01234 Musterhafen'),('','Strandweg 12, 01234 Musterhafen'),('','Strandweg, 01234 Musterhafen')])
        self.assertEqual(found[0]['geo'],[53.98857,11.20168]); url,kw=s.asked[0]
        self.assertEqual(kw['params'],{'q':'Strandweg 12','format':'jsonv2','limit':'8','addressdetails':'1','accept-language':'de'}); self.assertIn('Alltagshub',kw['headers']['User-Agent']); self.assertTrue(url.startswith('https://'))
        # The same question again is answered from memory, another one waits its turn.
        await places.find(s,'strandweg 12','de','DE'); self.assertEqual(len(s.asked),1); await places.find(s,'Bergweg','en','FR'); self.assertGreater(self.slept[-1],.5)
        self.assertIn('Deutschland',places.hits([hit()],'FR')[0]['address'])
    async def test_a_service_that_does_not_answer(self):
        for bad in (Session([],500),Session(ValueError('x')),Session(asyncio.TimeoutError()),Session(OSError())):
            with self.assertRaisesRegex(ValueError,'nicht erreichbar'): await places.find(bad,'Strandweg','de')
        self.assertEqual(await places.find(Session([]),'Nirgendwo','de'),[]); self.assertEqual(places.hits({'error':1}),[])
        for words in ('','x'*301,None):
            with self.assertRaises(ValueError): await places.find(Session([]),words)
    def test_points(self):
        self.assertIsNone(places.point(None)); self.assertEqual(places.point([1,2.123456789]),[1.0,2.12346])
        for bad in ([1],[1,'2'],[True,1],[90,0],[0,181],'1,2',[float('nan'),1]): self.assertRaises(ValueError,places.point,bad)

class Stay(unittest.TestCase):
    def setUp(self):
        self.data=planner.initial(); planner.configure(self.data,[{'id':'a','name':'Alex','days':list(range(7)),'absences':[]}],[],NOW.date())
    def act(self,**x): return trips.change_trips(self.data,{'action':'trip_save',**x},NOW,'u','Alex','a',{'a':'Alex'})
    def test_the_pin_belongs_to_the_address(self):
        trip=self.act(title='Meer',place='Musterhafen',start='2027-03-20',address='Strandweg 12,  Musterhafen',geo=[53.9,11.2],stay='Haus Seestern',phone='030 23125 000',link='example.org/haus',checkin='16:00',leave_at='09:30')
        self.assertEqual((trip['address'],trip['geo'],trip['link'],trip['checkout']),('Strandweg 12, Musterhafen',[53.9,11.2],'https://example.org/haus',''))
        self.assertEqual(self.act(id=trip['id'],title='Ostsee')['geo'],[53.9,11.2]); self.assertIsNone(self.act(id=trip['id'],address='Bergweg 1')['geo']); self.assertEqual(self.act(id=trip['id'],geo=[1,2])['geo'],[1.0,2.0])
        self.assertEqual(trips.trip_events(self.data,NOW.date(),date(2027,4,1))[0]['location'],'Haus Seestern, Bergweg 1'); self.act(id=trip['id'],address=''); self.assertEqual(trips.trip_events(self.data,NOW.date(),date(2027,4,1))[0]['location'],'Musterhafen')
        # Children and displays get the town, not the booking.
        for view in (trips.small_view(self.data,NOW.date()),trips.small_view(self.data,NOW.date(),'a',True)): self.assertNotIn('Seestern',json.dumps(view)); self.assertNotIn('23125',json.dumps(view))
        back=trips.restore(json.loads(json.dumps(self.data['trips']))); self.assertEqual({k:back['rows'][0][k] for k in ('stay','phone','link','checkin','leave_at','geo')},{k:trip[k] for k in ('stay','phone','link','checkin','leave_at','geo')})
    def test_trips_from_before_and_wrong_input(self):
        trip=self.act(title='Alt',start='2027-03-20'); [trip.pop(k) for k in ('stay','address','geo','phone','link','booking','leave_at','checkin','checkout')]
        self.assertEqual(trips.trip_events(self.data,NOW.date(),date(2027,4,1))[0]['location'],None); trips.trips_view(self.data,NOW.date()); self.assertEqual(self.act(id=trip['id'],note='x')['address'],'')
        for bad in ({'checkin':'24:00'},{'leave_at':'9:00'},{'link':'a b'},{'geo':[1]},{'address':'x'*201},{'phone':5}): self.assertRaises(ValueError,self.act,id=trip['id'],**bad)

if __name__=='__main__': unittest.main()
