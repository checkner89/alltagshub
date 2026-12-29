"""Trips from 0.92.1-beta.4: the way in, who takes care of what, deposits that come back, and only what matters for the days away."""
import json,unittest
from datetime import timedelta
from test_trips import NAMES,NOW,TODAY,act,backup,boss,day,home,keys,plan,trips,tx,PUSH_LANGUAGES
entry,pays,days,policy=trips.trip_entry,trips.trip_pays,trips.trip_days,__import__('test_trips').access_policy

def view(data,user='ua',who='a',admin=False,today=TODAY): return trips.trips_view(data,today,user,who,admin)['rows'][0]
class WayIn(unittest.TestCase):
    def start(self):
        data=home(); trip=plan(data,address='Hafen 3'); act(data,'trip_stop_save',id=trip['id'],place='Flensburg',start=day(2),end=day(3)); stop=trip['stops'][0]['id']
        act(data,'trip_entry_save',id=trip['id'],place='main',where='Schlüsselbox am Eingang',code='0074'); act(data,'trip_entry_save',id=trip['id'],place=stop,code='#0815'); return data,trip,stop
    def test_every_place_has_its_own(self):
        data,trip,stop=self.start(); self.assertEqual(view(data)['entry'],{'main':{'where':'Schlüsselbox am Eingang','code':True},stop:{'where':'','code':True}})
        self.assertEqual((entry.read(data,trip['id'],'main','a',False,TODAY),entry.read(data,trip['id'],stop,'k',False,TODAY)),('0074','#0815'))
        # The page does not know the code, so changing the words keeps it. An empty one deletes it.
        act(data,'trip_entry_save',id=trip['id'],place='main',where='Links neben der Tür'); self.assertEqual(entry.read(data,trip['id'],'main','a',False,TODAY),'0074')
        act(data,'trip_entry_save',id=trip['id'],place='main',code=''); self.assertEqual(view(data)['entry']['main'],{'where':'Links neben der Tür','code':False}); self.assertRaises(ValueError,entry.read,data,trip['id'],'main','a',False,TODAY)
        self.assertRaises(ValueError,act,data,'trip_entry_save',id=trip['id'],place='main',where=''); act(data,'trip_entry_delete',id=trip['id'],place='main'); self.assertEqual(set(view(data)['entry']),{stop})
        act(data,'trip_stop_delete',id=trip['id'],stop=stop); self.assertNotIn(entry.STORE,data)
        for bad in ({'place':'zz','code':'1'},{'place':None,'code':'1'},{'place':'main','code':74},{'place':'main','code':'9'*41}): self.assertRaises(ValueError,act,data,'trip_entry_save',id=trip['id'],**bad)
    def test_only_who_comes_along(self):
        data,trip,stop=self.start(); self.assertEqual(view(data,'um','m')['entry'],{}); self.assertRaises(ValueError,entry.read,data,trip['id'],'main','m',False,TODAY); self.assertRaises(ValueError,act,data,'trip_entry_save','um','m',id=trip['id'],place='main',code='1')
        self.assertEqual(entry.read(data,trip['id'],'main','m',True,TODAY),'0074'); self.assertRaises(ValueError,entry.read,data,trip['id'],'main','',False,TODAY); self.assertRaises(ValueError,entry.read,data,'nope','main','a',True,TODAY)
        for role in ('child','kiosk','display','guest'):
            for action in entry.ACTIONS: self.assertFalse(policy.can_change({'role':role},action),role)
    def test_the_code_goes_nowhere_else(self):
        data,trip,stop=self.start(); act(data,'trip_template_save',id=trip['id'],name='Strand'); again=act(data,'trip_save',title='Neu',start=day(50),end=day(57),people=['a'],copy=trip['id'],copy_stops=True); self.assertNotIn('entry',again)
        clock=NOW.replace(hour=18)+timedelta(days=2); told=trips.notices(json.loads(json.dumps(data)),clock,{'a':'notify.a'})+pays.notices(json.loads(json.dumps(data['trips']['rows'])),clock,{'a':'notify.a'})
        out=(trips.trips_view(data,TODAY,'ua','a',True),trips.small_view(data,TODAY),trips.small_view(data,TODAY,'k',True),trips.trip_events(data,TODAY,TODAY+timedelta(days=90)),backup.export_data(data,'all'),data['trips']['templates'],told)
        for part in out: self.assertNotIn('0074',str(part)); self.assertNotIn('0815',str(part))
        for part in out[1:3]: self.assertNotIn('Schlüsselbox',str(part))
        self.assertEqual(entry.read(data,trip['id'],'main','a',False,TODAY),'0074','the export must not change the household')
    def test_some_days_later_it_is_gone(self):
        data,trip,stop=self.start(); last=TODAY+timedelta(days=9); self.assertTrue(view(data,today=last+timedelta(days=7))['entry']); self.assertEqual(view(data,today=last+timedelta(days=8))['entry'],{}); self.assertRaises(ValueError,entry.read,data,trip['id'],'main','a',True,last+timedelta(days=8))
        act(data,'trip_save',title='Neu',start=day(40),people=['a'],now=NOW+timedelta(days=20)); self.assertNotIn(entry.STORE,data)
        data,trip,stop=self.start(); act(data,'trip_delete',id=trip['id']); self.assertNotIn(entry.STORE,data)
    def test_an_older_version_does_not_send_it(self):
        # 0.92.0 sends a trip with every field it does not know, and exports the trips as they are.
        data,trip,stop=self.start(); self.assertNotIn('0074',json.dumps(data['trips'])); self.assertNotIn('0815',json.dumps(data['trips'])); self.assertNotIn('Schlüsselbox',json.dumps(data['trips']))
        before={**data}; kept=json.dumps(before[entry.STORE]); act(data,'trip_entry_save',id=trip['id'],place='main',code='1'); self.assertEqual(json.dumps(before[entry.STORE]),kept,'the state before stays as it was')

class Taking(unittest.TestCase):
    def test_somebody_takes_care_of_it(self):
        data=home(); trip=plan(data); act(data,'trip_item_add',id=trip['id'],words=['Ladegerät']); shared=trip['items'][-1]; act(data,'trip_item_take',id=trip['id'],items=[shared['id']],taker='k')
        self.assertEqual((shared['taker'],shared['person'],shared['done']),('k','','')); self.assertIn(shared,trips.open_items(trip,'k')); self.assertNotIn(shared,trips.open_items(trip,'a')); self.assertIn(shared,trips.open_items(trip)); self.assertIn("'taker': 'k'",str(trips.small_view(data,TODAY)))
        act(data,'trip_item_edit',id=trip['id'],item=shared['id'],qty=2); self.assertEqual(shared['taker'],'k'); act(data,'trip_template_save',id=trip['id'],name='S'); self.assertNotIn('taker',str(data['trips']['templates']))
        self.assertEqual([x.get('taker') for x in trips.restore(json.loads(json.dumps(data['trips'])))['rows'][0]['items'] if x['text']=='Ladegerät'],['k'])
        act(data,'trip_save',id=trip['id'],people=['a','m']); self.assertFalse(shared['taker']); act(data,'trip_item_take',id=trip['id'],items=[shared['id']],taker='a'); act(data,'trip_item_take',id=trip['id'],items=[shared['id']],taker=''); self.assertEqual(shared['taker'],'')
        act(data,'trip_item_edit',id=trip['id'],item=shared['id'],taker='a'); act(data,'trip_item_edit',id=trip['id'],item=shared['id'],person='m'); self.assertEqual(shared['taker'],'')
        self.assertRaises(ValueError,act,data,'trip_item_take',id=trip['id'],items=[shared['id']],taker='a'); act(data,'trip_item_edit',id=trip['id'],item=shared['id'],person=''); self.assertRaises(ValueError,act,data,'trip_item_take',id=trip['id'],items=[shared['id']],taker='k')
        act(data,'trip_item_add',id=trip['id'],words=['Zelt'],taker='m'); self.assertEqual(trip['items'][-1]['taker'],'m')

class Paid(unittest.TestCase):
    def start(self,**extra):
        data=home(); trip=plan(data); act(data,'trip_pay_save',id=trip['id'],kind='security',cents=20000); pay=trip['pays'][0]; act(data,'trip_pay_done',id=trip['id'],pay=pay['id'],done=True,**extra); return data,trip,pay
    def test_who_and_when(self):
        data,trip,pay=self.start(payer='k',when=day(-4)); self.assertEqual((pay['paid'],pay['paid_by']),(day(-4),NAMES['k']))
        for bad in ({'when':day(1)},{'when':'x'},{'payer':'zz'}): self.assertRaises(ValueError,act,data,'trip_pay_done',id=trip['id'],pay=pay['id'],done=True,**bad)
        act(data,'trip_purse_set',id=trip['id'],on=True,guests=[{'name':'Tom'}]); tom=trip['purse']['guests'][0]['id']; act(data,'trip_pay_save',id=trip['id'],kind='rest',cents=5000); rest=next(x for x in trip['pays'] if x['kind']=='rest')
        act(data,'trip_pay_done',id=trip['id'],pay=rest['id'],done=True,payer=tom,when=day(-2),kitty=True,title='Rest'); self.assertEqual((rest['paid_by'],trip['purse']['entries'][0]['date'],trip['purse']['entries'][0]['payer']),('Tom',day(-2),tom))
    def test_a_deposit_comes_back_in_parts(self):
        data,trip,pay=self.start(kitty=True); do=lambda **x: act(data,'trip_pay_back',id=trip['id'],pay=pay['id'],**x); self.assertFalse(pay['kitty']); self.assertEqual(pays.held(pay),20000)
        do(cents=12000); self.assertEqual((pays.held(pay),pay['back_cents'],pay['kept_cents'],pay['back_on']),(8000,12000,0,day(0)))
        for bad in ({'cents':8001},{'cents':0},{'cents':-1},{'cents':100,'when':day(1)}): self.assertRaises(ValueError,do,**bad)
        do(cents=5000,keep=True,why='Endreinigung'); self.assertEqual((pays.held(pay),pay['back_cents'],pay['kept_cents'],pay['kept_why']),(0,17000,3000,'Endreinigung'))
        same=trips.restore(json.loads(json.dumps(data['trips'])))['rows'][0]['pays'][0]; self.assertEqual({k:same[k] for k in pays.BACK},{k:pay[k] for k in pays.BACK}); self.assertRaises(ValueError,act,data,'trip_pay_save',id=trip['id'],pay=pay['id'],cents=100)
        do(done=False); self.assertEqual(pays.held(pay),20000); do(cents=0,keep=True); self.assertEqual(pay['kept_cents'],20000); act(data,'trip_pay_done',id=trip['id'],pay=pay['id'],done=False); self.assertFalse(set(pays.BACK)&set(pay)); self.assertRaises(ValueError,do,cents=100)
    def test_only_what_is_kept_goes_into_the_kitty(self):
        data,trip,pay=self.start(); act(data,'trip_purse_set',id=trip['id'],on=True,guests=[]); act(data,'trip_pay_back',id=trip['id'],pay=pay['id'],cents=15000,keep=True,kitty=True,payer='a',title='Kaution'); self.assertEqual([x['cents'] for x in trip['purse']['entries']],[5000])
    def test_one_reminder_after_the_trip(self):
        data,trip,pay=self.start(); rows=data['trips']['rows']; at=lambda n: pays.notices(rows,NOW.replace(hour=18)+timedelta(days=n),{'a':'notify.a','k':'notify.k'})
        self.assertEqual(at(9+6),[]); jobs=at(9+7); self.assertEqual(sorted(x['service'] for x in jobs),['notify.a','notify.k']); self.assertEqual(at(9+8),[])
        for lang in ('de','en',*PUSH_LANGUAGES): self.assertIn('200',pays.message(jobs[0],lang,tx,lambda n:str(n//100))[1])
        data,trip,pay=self.start(); act(data,'trip_pay_back',id=trip['id'],pay=pay['id'],cents=20000); rows=data['trips']['rows']; self.assertEqual(at(9+7),[])

class Season(unittest.TestCase):
    def test_mosquitoes_have_a_season(self):
        trip=lambda start,**x: act(home(),'trip_save',**{'title':'T','start':start,'people':['a'],**x}); now=NOW.replace(month=1,day=5); has=lambda t:'insect_spray' in keys(t)
        go=lambda month,**x: trip(f'{NOW.year+1}-{month:02d}-10',end=f'{NOW.year+1}-{month:02d}-14',**x)
        self.assertTrue(has(go(6,kinds=['hike']))); self.assertFalse(has(go(6,kinds=['hike'],weather=['cold']))); self.assertFalse(has(go(6,kinds=['city'])))
        self.assertFalse(has(go(2,kinds=['hike']))); self.assertFalse(has(go(2,kinds=['camping']))); self.assertTrue(has(go(2,kinds=['hike'],geo=[-33.9,18.4],address='Kapstadt'))); self.assertTrue(has(go(2,weather=['warm'])))
    def test_what_somebody_chose_stays(self):
        data=home(); trip=act(data,'trip_save',title='T',start=f'{NOW.year+1}-02-10',end=f'{NOW.year+1}-02-14',kinds=['hike'],people=['a']); act(data,'trip_item_add',id=trip['id'],key='insect_spray',group='wash'); act(data,'trip_save',id=trip['id'],note='x'); self.assertIn('insect_spray',keys(trip))

class Pantry(unittest.TestCase):
    def names(self,data,today=TODAY): return [x['name'] for x in (view(data,'ua','a',True,today)['meanwhile'] or {}).get('food',[])]
    def test_only_what_goes_off_while_they_are_away(self):
        data=home(); plan(data,start=day(40),end=day(50),people=list(NAMES)); data['pantry']=[{'id':str(n),'name':f'in {n}','quantity':1,'expiry':day(n)} for n in (3,38,39,40,45,50,51)]
        self.assertEqual(self.names(data),['in 40','in 45','in 50'],'milk of June has nothing to do with September')
        self.assertEqual(self.names(data,TODAY+timedelta(days=36)),['in 40','in 45','in 50']); self.assertEqual(self.names(data,TODAY+timedelta(days=37)),['in 38','in 39','in 40','in 45','in 50'])
    def test_somebody_at_home_still_eats_it(self):
        data=home(); plan(data,start=day(10),end=day(12),people=['a']); data['pantry']=[{'id':'x','name':'Milch','quantity':1,'expiry':day(11)}]; self.assertEqual(self.names(data),[])
class DueToday(unittest.TestCase):
    def test_who_sees_a_payment_with_the_tasks(self):
        yours=lambda data,who,adults=('a','m'):trips.trips_view(data,TODAY,'u',who,True,adults)['rows'][0]['yours']
        data=home(); plan(data,people=['a','k']); self.assertEqual([yours(data,x) for x in ('a','m','')],[True,False,False])
        # A school trip: only the child travels, so every adult gets it.
        data=home(); plan(data,people=['k']); self.assertEqual([yours(data,x) for x in ('a','m','')],[True,True,False])
        self.assertNotIn('yours',str(trips.small_view(data,TODAY,'k',True)))
if __name__=='__main__': unittest.main()
