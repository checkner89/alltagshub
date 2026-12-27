"""Stopovers, round trips, rentals and what still has to be paid. Fictional people and places only."""
import json,sys,unittest
from datetime import datetime,timedelta
from pathlib import Path
from zoneinfo import ZoneInfo
sys.path.insert(0,str(Path(__file__).resolve().parent))
from test_trips import NAMES,NOW,TODAY,act,backup,boss,day,home,off,plan,trips,tx,PUSH_LANGUAGES
route,pays,rentals=trips.trip_route,trips.trip_pays,trips.trip_rentals
def stop(data,trip,a,b,place='Inn',**extra): act(data,'trip_stop_save',id=trip['id'],place=place,start=day(a),end=day(b),**extra); return next(x for x in reversed(sorted(trip['stops'],key=lambda x:x['start']==day(a))) if x['place']==place)
def course(trip): return [(x['place'] if x['stop'] else 'main',x['start'],x['end'],x['nights']) for x in route.stations(trip)]
def money(c): return f'{c/100:.2f} EUR'

class Course(unittest.TestCase):
    def test_a_night_on_the_way_there_and_back_makes_the_trip_longer(self):
        data=home(); trip=boss(data,'trip_save',title='Meer',start=day(3),end=day(10),people=['a','k'],away=True); a=stop(data,trip,2,3); b=stop(data,trip,10,11,'Lodge')
        self.assertEqual(course(trip),[('Inn',day(2),day(3),1),('main',day(3),day(10),7),('Lodge',day(10),day(11),1)]); self.assertEqual((trip['start'],trip['end']),(day(2),day(11)))
        self.assertEqual([(x['from'],x['to'],x['day']) for x in route.legs(trip)],[(None,a['id'],day(2)),(a['id'],'main',day(3)),('main',b['id'],day(10)),(b['id'],None,day(11))])
        # Whoever is entered as away stays away for the longer time, and it goes back with the stopover.
        self.assertEqual(off(data,'k'),[(day(2),day(11))])
        act(data,'trip_stop_delete',id=trip['id'],stop=a['id']); act(data,'trip_stop_delete',id=trip['id'],stop=b['id']); self.assertEqual((trip['start'],trip['end'],off(data,'k')),(day(3),day(10),[(day(3),day(10))])); self.assertEqual(course(trip),[('main',day(3),day(10),7)])
    def test_inside_the_trip_the_main_stay_gets_shorter(self):
        data=home(); trip=plan(data,start=day(2),end=day(10)); a=stop(data,trip,2,3); self.assertEqual((trip['start'],trip['end']),(day(2),day(10))); self.assertEqual(course(trip)[1],('main',day(3),day(10),7))
        act(data,'trip_stop_delete',id=trip['id'],stop=a['id']); self.assertEqual((trip['start'],trip['end']),(day(2),day(10)))
    def test_a_stopover_that_changes_gives_back_what_it_added(self):
        data=home(); trip=plan(data,start=day(3),end=day(10)); a=stop(data,trip,1,3); self.assertEqual(trip['start'],day(1)); act(data,'trip_stop_save',id=trip['id'],stop=a['id'],start=day(2)); self.assertEqual((trip['start'],course(trip)[0][3],len(trip['stops'])),(day(2),1,1))
    def test_a_round_trip_without_a_main_stay(self):
        data=home(); trip=plan(data,start=day(2),end=day(8)); stop(data,trip,2,4,'A'); stop(data,trip,4,6,'B'); stop(data,trip,6,8,'C'); self.assertEqual([x[0] for x in course(trip)],['A','B','C']); self.assertEqual(len(route.legs(trip)),4)
        other=plan(data,start=day(20),end=day(22),stay='Cottage')
        with self.assertRaisesRegex(ValueError,'keine Nacht'): stop(data,other,20,22)
        self.assertEqual(other['stops'],[])
    def test_nobody_sleeps_in_two_places(self):
        data=home(); trip=plan(data,start=day(2),end=day(9)); stop(data,trip,2,4)
        with self.assertRaisesRegex(ValueError,'woanders'): stop(data,trip,3,5,'B')
        with self.assertRaisesRegex(ValueError,'weiterfahrt'): stop(data,trip,6,6,'B')
        with self.assertRaisesRegex(ValueError,'Ort'): stop(data,trip,4,5,'')
        with self.assertRaises(ValueError): stop(data,trip,5,4,'B')
        stop(data,trip,4,4,'Lunch'); self.assertEqual([x[0] for x in course(trip)],['Inn','Lunch','main'])
        stop(data,trip,9,9,'Aunt'); self.assertEqual(course(trip)[-1][0],'Aunt')
    def test_new_days_take_the_stopovers_along(self):
        data=home(); trip=plan(data,start=day(3),end=day(10)); stop(data,trip,2,3); stop(data,trip,10,11,'Lodge'); act(data,'trip_rental_save',id=trip['id'],start=day(4),end=day(6))
        act(data,'trip_save',id=trip['id'],end=day(13)); self.assertEqual([x[1:3] for x in course(trip)],[(day(2),day(3)),(day(3),day(12)),(day(12),day(13))]); self.assertEqual(trip['rentals'][0]['start'],day(4))
        act(data,'trip_save',id=trip['id'],start=day(9),end=day(20)); self.assertEqual([x[1:3] for x in course(trip)],[(day(9),day(10)),(day(10),day(19)),(day(19),day(20))]); self.assertEqual((trip['rentals'][0]['start'],trip['rentals'][0]['end']),(day(11),day(13)))
        with self.assertRaises(ValueError): act(data,'trip_save',id=trip['id'],start=day(9),end=day(9))
        self.assertEqual(trip['end'],day(20))
    def test_the_same_way_again_next_year(self):
        data=home(); trip=plan(data,start=day(3),end=day(10)); a=stop(data,trip,2,3,booking='X1',phone='1'); act(data,'trip_rental_save',id=trip['id'],start=day(4),end=day(6),booking='R1'); act(data,'trip_pay_save',id=trip['id'],cents=100)
        new=plan(data,start=day(100),end=day(110),copy=trip['id'],copy_stops=True); self.assertEqual(course(new)[0],('Inn',day(100),day(101),1)); self.assertNotEqual(new['stops'][0]['id'],a['id']); self.assertEqual((new['stops'][0]['booking'],new['stops'][0]['phone'],new['pays']),('','1',[])); self.assertEqual((new['rentals'][0]['start'],new['rentals'][0]['booking']),(day(102),''))
        self.assertEqual(plan(data,start=day(200),end=day(210),copy=trip['id'])['stops'],[])
    def test_calendar_view_and_older_trips(self):
        data=home(); trip=plan(data,start=day(3),end=day(10)); stop(data,trip,2,3,stay='Zur Linde'); act(data,'trip_rental_save',id=trip['id'],kind='car',host='Muster Rent',address='Airport 1',back_address='Station 2',start=day(4),start_at='10:00',end=day(9))
        zone=ZoneInfo('Europe/Berlin'); found=trips.trip_events(data,TODAY,TODAY+timedelta(days=30),'en',zone); self.assertEqual([x['summary'] for x in found],['Meer','Meer: Zur Linde','Collect: Rental car','Bring back: Rental car'])
        self.assertEqual((found[2]['start'],found[2]['location']),(datetime.combine(TODAY+timedelta(days=4),datetime.min.time().replace(hour=10),zone),'Muster Rent, Airport 1')); self.assertEqual((found[3]['start'],found[3]['location']),(TODAY+timedelta(days=9),'Muster Rent, Station 2'))
        view=trips.trips_view(data,TODAY,'ua')['rows'][0]; self.assertEqual(([x['id'] for x in view['legs']][-2:],len(view['stations'])),(['main','back'],2)); self.assertNotIn('told',view['rentals'][0]); self.assertNotIn('stops',view)
        old=plan(home()); [old.pop(k) for k in ('stops','pays','rentals','purse')]; self.assertEqual([x['id'] for x in route.legs(old)],['main','back']); box=home(); box['trips']={'rows':[old],'templates':[]}; self.assertEqual(trips.trips_view(box,TODAY,'ua')['rows'][0]['pays'],[]); stop(box,old,2,3); act(box,'trip_pay_save',id=old['id'],cents=5); act(box,'trip_rental_save',id=old['id'],start=day(4))

class Renting(unittest.TestCase):
    def test_what_is_needed_for_it_goes_on_the_list(self):
        data=home(); trip=plan(data,transport='plane'); has=lambda:{x['key'] for x in trip['items']}&{'driving_licence','credit_card','helmet'}; self.assertEqual(has(),set())
        act(data,'trip_rental_save',id=trip['id'],kind='car',start=day(4),end=day(6)); self.assertEqual(has(),{'driving_licence','credit_card'}); act(data,'trip_rental_save',id=trip['id'],kind='bike',start=day(4)); self.assertIn('helmet',has())
        for x in list(trip['rentals']): act(data,'trip_rental_delete',id=trip['id'],rental=x['id'])
        self.assertEqual(has(),set())
    def test_wrong_input(self):
        data=home(); trip=plan(data)
        for bad in ({'start':''},{'start':day(5),'end':day(4)},{'start':day(5),'start_at':'10:00','end_at':'09:00'},{'start':day(5),'kind':'x'},{'start':day(5),'kind':'other'},{'start':day(5),'link':'a b'}):
            with self.assertRaises(ValueError): act(data,'trip_rental_save',id=trip['id'],**bad)
        with self.assertRaises(ValueError): act(data,'trip_rental_delete',id=trip['id'],rental='no')
    def test_the_evening_before(self):
        data=home(); trip=plan(data); act(data,'trip_rental_save',id=trip['id'],kind='bike',host='Radhaus',start=day(1),start_at='10:00',end=day(3)); rows=data['trips']['rows']; phones={'a':'notify.a','k':'notify.k','m':'notify.m'}
        self.assertEqual(rentals.notices(rows,NOW.replace(hour=12),phones),[]); jobs=rentals.notices(rows,NOW,phones); self.assertEqual([x['to'] for x in jobs],['a','k']); self.assertEqual(rentals.message(jobs[0],'en',tx),('Meer','Collect tomorrow: Rental bikes, 10:00, Radhaus.')); self.assertEqual(rentals.notices(rows,NOW,phones),[])
        self.assertEqual(rentals.message(rentals.notices(rows,NOW+timedelta(days=2),phones)[0],'de',tx)[1],'Morgen zurückgeben: Leihräder, Radhaus.')

class Paying(unittest.TestCase):
    def test_open_paid_and_the_shared_kitty(self):
        data=home(); trip=plan(data); act(data,'trip_pay_save',id=trip['id'],kind='rest',cents=80000,due=day(5)); act(data,'trip_pay_save',id=trip['id'],kind='deposit',cents=20000,due=day(1)); self.assertEqual([x['kind'] for x in trip['pays']],['deposit','rest']); first=trip['pays'][0]
        with self.assertRaisesRegex(ValueError,'Kasse'): act(data,'trip_pay_done',id=trip['id'],pay=first['id'],done=True,kitty=True)
        self.assertEqual(first['paid'],''); payload={'action':'trip_pay_done','id':trip['id'],'pay':first['id'],'done':True,'kitty':True,'title':'Meer: Anzahlung'}
        from functools import partial
        for _ in range(2): trips.change_trips(data,payload,NOW,'ua','Alex','a',NAMES,pool=partial(trips.book,data,payload,NOW,'ua','Alex','a',NAMES))
        self.assertEqual((first['paid'],first['paid_by'],first['kitty']),(day(0),'Alex',True)); booked=data['kitty']['entries']; self.assertEqual([(x['title'],x['cents'],x['payer'],x['people'],x['category']) for x in booked],[('Meer: Anzahlung',20000,'a',{'a':1,'k':1},'travel')])
        act(data,'trip_pay_done',id=trip['id'],pay=first['id'],done=False); self.assertEqual((first['paid'],first['kitty']),('',False)); act(data,'trip_pay_delete',id=trip['id'],pay=first['id']); self.assertEqual(len(trip['pays']),1)
        for bad in ({'cents':0},{'cents':1.5},{'cents':5,'kind':'x'},{'cents':5,'kind':'other'},{'cents':5,'due':'soon'},{'cents':5,'remind':1}):
            with self.assertRaises(ValueError): act(data,'trip_pay_save',id=trip['id'],**bad)
    def test_children_displays_and_calendars_never_see_it(self):
        data=home(); trip=plan(data,note='x'); act(data,'trip_pay_save',id=trip['id'],kind='other',name='Fähre geheim',cents=12345,due=day(2)); act(data,'trip_rental_save',id=trip['id'],start=day(4),booking='R9')
        for x in (trips.small_view(data,TODAY,'k',True),trips.small_view(data,TODAY),trips.trip_events(data,TODAY,TODAY+timedelta(days=30))): self.assertNotRegex(json.dumps(x,default=str),'geheim|12345|pays|R9')
        from test_trips import access_policy as policy
        for role in ('child','kiosk'):
            for action in ('trip_pay_save','trip_pay_done','trip_stop_save','trip_rental_save'): self.assertFalse(policy.can_change({'role':role},action))
    def test_reminders_before_it_is_due(self):
        data=home(); trip=plan(data,start=day(20),end=day(25)); act(data,'trip_pay_save',id=trip['id'],kind='rest',cents=84000,due=day(4)); act(data,'trip_pay_save',id=trip['id'],kind='site',cents=100,due=day(4),remind=False); rows=data['trips']['rows']; at=lambda n:pays.notices(rows,NOW+timedelta(days=n),{'a':'notify.a','m':'notify.m'}); say=lambda jobs:[(x['to'],pays.message(x,'de',tx,money)[1]) for x in jobs]
        self.assertEqual([say(at(n)) for n in (0,1,1,2,3,4,5,6)],[[],[('a','Restzahlung, 840.00 EUR. Fällig in 3 Tagen.')],[],[],[('a','Restzahlung, 840.00 EUR. Morgen fällig.')],[],[('a','Restzahlung, 840.00 EUR. Überfällig. Schon bezahlt? Dann hake es auf der Reise ab.')],[]])
        act(data,'trip_pay_save',id=trip['id'],pay=trip['pays'][0]['id'],due=day(9)); self.assertEqual(len(at(6)),1); act(data,'trip_pay_done',id=trip['id'],pay=next(x['id'] for x in trip['pays'] if x['kind']=='rest'),done=True); self.assertEqual(at(9),[])
        for lang in PUSH_LANGUAGES:
            for left in (-1,0,1,3): self.assertTrue(pays.message({'title':'T','kind':'rest','name':'','cents':100,'left':left},lang,tx,money)[1])
    def test_it_loses_its_place_with_the_stopover(self):
        data=home(); trip=plan(data); a=stop(data,trip,2,3); act(data,'trip_pay_save',id=trip['id'],cents=1,place=a['id']); act(data,'trip_pay_save',id=trip['id'],cents=2,place='main'); act(data,'trip_stop_delete',id=trip['id'],stop=a['id']); self.assertEqual(sorted(x['place'] for x in trip['pays']),['','main'])

class Purse(unittest.TestCase):
    """Costs on the way, also with friends who have no account."""
    def start(self,**extra):
        data=home(); trip=plan(data); act(data,'trip_purse_set',id=trip['id'],on=True,guests=[{'name':'Tom'},{'name':'Eva'}],**extra); return data,trip,[x['id'] for x in trip['purse']['guests']]
    def view(self,data,who='a'): return trips.trips_view(data,TODAY,'ua',who)['rows'][0]['purse']
    def test_split_between_everybody_and_settled_as_one_household(self):
        data,trip,(tom,eva)=self.start(); all_={x:1 for x in ('a','k',tom,eva)}; act(data,'trip_spend_save',id=trip['id'],title='Einkauf',cents=10000,payer='a',people=all_); act(data,'trip_spend_save',id=trip['id'],title='Fähre',cents=6000,payer=tom,people=all_)
        x=self.view(data); self.assertEqual((x['total'],x['mine'],x['one'],x['balance']),(16000,8000,True,{'@home':2000,tom:2000,eva:-4000})); self.assertEqual({(y['from'],y['to'],y['cents']) for y in x['transfers']},{(eva,'@home',2000),(eva,tom,2000)})
        act(data,'trip_settle',id=trip['id'],**{'from':eva,'to':'@home','cents':2000}); self.assertEqual((trip['purse']['settlements'][0]['to'],self.view(data)['balance']),('a',{tom:2000,eva:-2000}))
        # Everybody on their own: then Alex and Kim have to settle between each other, too.
        act(data,'trip_purse_set',id=trip['id'],together=False); x=self.view(data,'k'); self.assertEqual((x['mine'],x['balance']['k'],sum(x['balance'].values())),(4000,-4000,0)); act(data,'trip_settle_delete',id=trip['id'],row=trip['purse']['settlements'][0]['id']); self.assertEqual(self.view(data)['settlements'],[])
    def test_who_is_in_an_expense_stays(self):
        data,trip,(tom,eva)=self.start(); act(data,'trip_spend_save',id=trip['id'],title='Eis',cents=900,payer='k',people={tom:1,'k':1}); row=trip['purse']['entries'][0]
        with self.assertRaisesRegex(ValueError,'Ausgabe'): act(data,'trip_purse_set',id=trip['id'],guests=[{'id':eva,'name':'Eva'}])
        act(data,'trip_purse_set',id=trip['id'],guests=[{'id':tom,'name':'Thomas'}]); act(data,'trip_save',id=trip['id'],people=['a']); act(data,'trip_spend_save',id=trip['id'],spend=row['id'],title='Eis',cents=800,payer='k',people={tom:1,'k':1}); self.assertEqual((row['cents'],self.view(data)['names'],self.view(data)['guests'][0]['name']),(800,{'k':'Kim'},'Thomas'))
        with self.assertRaises(ValueError): act(data,'trip_spend_save',id=trip['id'],title='Eis',cents=800,payer='k',people={tom:1})
        for bad in ({'title':''},{'cents':0},{'payer':'zz'},{'people':{}},{'date':day(2)},{'spend':'no'}):
            with self.assertRaises(ValueError): act(data,'trip_spend_save',**{'id':trip['id'],'title':'x','cents':5,'payer':'a','people':{'a':1},**bad})
        act(data,'trip_spend_delete',id=trip['id'],row=row['id']); act(data,'trip_purse_set',id=trip['id'],on=False); self.assertEqual(self.view(data),{'on':False,'guests':trip['purse']['guests']})
        with self.assertRaisesRegex(ValueError,'ausgeschaltet'): act(data,'trip_spend_save',id=trip['id'],title='x',cents=5,payer='a',people={'a':1})
    def test_a_payment_lands_in_it_and_nobody_else_sees_it(self):
        data,trip,(tom,eva)=self.start(); act(data,'trip_pay_save',id=trip['id'],cents=40000); act(data,'trip_pay_done',id=trip['id'],pay=trip['pays'][0]['id'],done=True,kitty=True,payer=tom,title='Anzahlung'); x=self.view(data); self.assertEqual((x['entries'][0]['payer'],x['balance'][tom],len(x['entries'][0]['people'])),(tom,30000,4)); self.assertNotIn('kitty',data)
        for y in (trips.small_view(data,TODAY,'k',True),trips.small_view(data,TODAY),trips.trip_events(data,TODAY,TODAY+timedelta(days=30))): self.assertNotRegex(json.dumps(y,default=str),'Tom|40000|purse')
        from test_trips import access_policy as policy
        self.assertFalse(any(policy.can_change({'role':r},a) for r in ('child','kiosk') for a in trips.trip_purse.ACTIONS))
    def test_backup_and_the_next_trip_with_the_same_friends(self):
        data,trip,(tom,eva)=self.start(); act(data,'trip_spend_save',id=trip['id'],title='Eis',cents=900,payer='k',people={tom:1,'k':1}); act(data,'trip_settle',id=trip['id'],**{'from':tom,'to':'k','cents':450}); self.assertEqual(self.view(data)['transfers'],[]); back=trips.restore(json.loads(json.dumps(data['trips'])))['rows'][0]; self.assertEqual(back['purse'],trip['purse'])
        new=plan(data,start=day(50),end=day(55),copy=trip['id'],copy_stops=True)['purse']; self.assertEqual(([x['name'] for x in new['guests']],new['on'],new['entries']),(['Tom','Eva'],True,[]))
        for break_ in (lambda x:x['entries'][0].update(cents='9'),lambda x:x['guests'].append(x['guests'][0]),lambda x:x.update(on=1),lambda x:x['settlements'][0].update(cents=-1)):
            bad=json.loads(json.dumps(data['trips'])); break_(bad['rows'][0]['purse'])
            with self.assertRaises((ValueError,TypeError,KeyError)): trips.restore(bad)

class Backup(unittest.TestCase):
    def test_everything_comes_back(self):
        data=home(); trip=plan(data); a=stop(data,trip,2,3); act(data,'trip_pay_save',id=trip['id'],cents=100,place=a['id'],due=day(2)); act(data,'trip_rental_save',id=trip['id'],start=day(4)); trip['pays'][0]['told']=['early']; back=trips.restore(json.loads(json.dumps(data['trips'])))['rows'][0]
        self.assertEqual((back['stops'],back['rentals']),(trip['stops'],trip['rentals'])); self.assertEqual({**back['pays'][0],'told':['early']},trip['pays'][0])
        out={'trips':{'rows':[back],'templates':[]}}; backup.carry_marks(out,data,{}); self.assertEqual(back['pays'][0]['told'],['early'])
        for break_ in (lambda x:x['stops'][0].update(start=day(-5)),lambda x:x['pays'][0].update(cents='1'),lambda x:x['pays'].append(x['pays'][0]),lambda x:x['rentals'][0].update(kind='x'),lambda x:x.update(stops=[1])):
            bad=json.loads(json.dumps(data['trips'])); break_(bad['rows'][0])
            with self.assertRaises((ValueError,TypeError,KeyError)): trips.restore(bad)
        self.assertEqual(trips.restore({'rows':[{k:v for k,v in trip.items() if k not in ('stops','pays','rentals','purse')}],'templates':[]})['rows'][0]['stops'],[])

if __name__=='__main__': unittest.main()
