"""Trips and packing lists: suggestions, own things, presents nobody else sees, children, reminders, backup. Fictional people only."""
from datetime import date,datetime,timedelta
from pathlib import Path
import json,os,re,sys,types,unittest

pkg=types.ModuleType('trip_tests'); pkg.__path__=[str(Path(__file__).resolve().parents[1]/'custom_components'/'haushalt_planer')]; sys.modules[pkg.__name__]=pkg
from trip_tests import access_policy,backup,moves,planner,trips
from trip_tests.planner import configure,initial
from trip_tests.push_texts import tx,PUSH_LANGUAGES
from trip_tests.trip_words import TEXTS,WORDS,label

NOW=datetime(2027,3,10,19,0); TODAY=NOW.date(); NAMES={'a':'Alex','m':'Mia','k':'Kim'}
STATIC=Path(__file__).resolve().parents[1]/'custom_components'/'haushalt_planer'/'static'
def home(**settings):
    data=initial(); configure(data,[{'id':k,'name':v,'days':[0,1,2,3,4,5,6],'absences':[]} for k,v in NAMES.items()],[],TODAY); data.setdefault('settings',{}).update(trips_enabled=True,**settings); return data
def act(data,action,user='ua',who='a',child=False,now=NOW,shopping=None,**extra): return trips.change_trips(data,{'action':action,**extra},now,user,NAMES.get(who,''),who,NAMES,child=child,shopping=shopping)
def day(n): return (TODAY+timedelta(days=n)).isoformat()
def plan(data,**extra): return act(data,'trip_save',**{'title':'Meer','start':day(3),'end':day(9),'kinds':['beach'],'people':['a','k'],**extra})
def keys(trip,person=None): return {x['key'] for x in trip['items'] if person is None or x['person']==person}

def off(data,who): return [(x['start'],x['end']) for x in next(p for p in data['people'] if p['id']==who)['absences']]
def boss(data,action,**extra): return trips.change_trips(data,{'action':action,**extra},NOW,'ua','Alex','a',NAMES,admin=True)

class Away(unittest.TestCase):
    """Whoever comes along is away: the days follow the trip, and time away without a trip is offered as one."""
    def test_days_follow_the_trip(self):
        data=home(); trip=boss(data,'trip_save',title='Meer',start=day(3),end=day(9),people=['a','k'],away=True); span=(day(3),day(9))
        self.assertEqual((off(data,'a'),off(data,'k'),off(data,'m')),([span],[span],[])); self.assertEqual(trips.trips_view(data,TODAY,'ua')['rows'][0]['missing'],[]); self.assertNotIn('booked',trips.trips_view(data,TODAY,'ua')['rows'][0])
        boss(data,'trip_save',id=trip['id'],start=day(4),end=day(10)); self.assertEqual((off(data,'a'),off(data,'k')),([(day(4),day(10))],)*2)
        boss(data,'trip_save',id=trip['id'],people=['a','m']); self.assertEqual((off(data,'k'),off(data,'m')),([],[(day(4),day(10))]))
        # Taken out by hand stays out, also when the trip moves, until somebody asks for it.
        planner.set_time_off(data,{'people':['m'],'old':{'kind':'away','start':day(4),'end':day(10)}},TODAY,'m'); boss(data,'trip_save',id=trip['id'],note='x'); self.assertEqual(off(data,'m'),[])
        boss(data,'trip_save',id=trip['id'],start=day(5)); self.assertEqual((off(data,'m'),off(data,'a')),([],[(day(5),day(10))])); self.assertEqual(trips.trips_view(data,TODAY,'ua')['rows'][0]['missing'],['m'])
        boss(data,'trip_save',id=trip['id'],away=True,mark=True); self.assertEqual(off(data,'m'),[(day(5),day(10))])
        boss(data,'trip_save',id=trip['id'],away=False); self.assertEqual((off(data,'a'),off(data,'m')),([],[])); boss(data,'trip_save',id=trip['id'],away=True); boss(data,'trip_delete',id=trip['id']); self.assertEqual((off(data,'a'),off(data,'m')),([],[]))
    def test_own_entries_are_never_touched(self):
        data=home(); own={'kind':'away','start':day(1),'end':day(20)}; planner.set_time_off(data,{'people':['a'],'new':own},TODAY,'a'); trip=boss(data,'trip_save',title='Meer',start=day(3),end=day(9),people=['a','k'],away=True)
        self.assertEqual(off(data,'a'),[(day(1),day(20))]); boss(data,'trip_delete',id=trip['id']); self.assertEqual((off(data,'a'),off(data,'k')),([(day(1),day(20))],[]))
        # A day trip and a finished trip change nothing. What was, stays.
        boss(data,'trip_save',title='Zoo',start=day(2),end=day(2),people=['k'],away=True); self.assertEqual(off(data,'k'),[]); trip=boss(data,'trip_save',title='Alt',start=day(1),end=day(3),people=['k'],away=True)
        trips.change_trips(data,{'action':'trip_delete','id':trip['id']},NOW+timedelta(days=30),'ua','Alex','a',NAMES,admin=True); self.assertEqual(off(data,'k'),[(day(1),day(3))])
    def test_two_trips_at_the_same_time(self):
        data=home(); one,two=(boss(data,'trip_save',title=x,start=day(3),end=day(9),people=['a'],away=True) for x in 'AB'); self.assertEqual(off(data,'a'),[(day(3),day(9))]); boss(data,'trip_delete',id=one['id']); self.assertEqual(off(data,'a'),[(day(3),day(9))]); boss(data,'trip_delete',id=two['id']); self.assertEqual(off(data,'a'),[])
    def test_everybody_only_enters_the_own_days(self):
        data=home(); trip=plan(data,away=True); self.assertEqual((off(data,'a'),off(data,'k')),([(day(3),day(9))],[])); self.assertEqual(trips.trips_view(data,TODAY,'ua')['rows'][0]['missing'],['k'])
        act(data,'trip_save',user='uk',who='k',id=trip['id'],away=True,mark=True); self.assertEqual(off(data,'k'),[(day(3),day(9))]); self.assertRaises(ValueError,act,data,'trip_item_add',child=True,who='m',id=trip['id'],words=['x'])
        # Trips from before stay as they are until somebody taps.
        old=plan(data,title='Alt',start=day(30),end=day(32)); self.assertFalse(old['away']); self.assertEqual(len(off(data,'a')),1)
    def test_time_away_is_offered_as_a_trip(self):
        data=home(); new=lambda a,b:{'kind':'away','start':day(a),'end':day(b)}; planner.set_time_off(data,{'people':['a','k'],'new':new(5,12)},TODAY,'a',True); planner.set_time_off(data,{'people':['m'],'new':new(5,5)},TODAY,'m'); offers=lambda:trips.trips_view(data,TODAY,'ua')['offers']
        self.assertEqual(offers(),[{'start':day(5),'end':day(12),'people':['a','k']}]); trip=boss(data,'trip_save',title='Meer',start=day(6),end=day(11),people=['a'],away=True); self.assertEqual(offers()[0]['people'],['k'])
        boss(data,'trip_skip',start=day(5),end=day(12)); self.assertEqual(offers(),[]); self.assertRaises(ValueError,boss,data,'trip_skip',start='x',end=''); boss(data,'trip_delete',id=trip['id'])
        data['settings']['vacations']=[{'start':day(20),'end':day(25)}]; self.assertEqual(offers(),[{'start':day(20),'end':day(25),'people':list(NAMES)}])
    def test_meals_and_food_while_nobody_is_there(self):
        data=home(); data['meals']=[{'id':str(n),'date':day(d),'slot':'dinner','title':'Suppe','diners':who} for n,(d,who) in enumerate([(3,[]),(5,[]),(6,['a']),(7,['m'])])]; data['pantry']=[{'id':'1','name':'Joghurt','quantity':2,'expiry':day(6)},{'id':'2','name':'Reis','quantity':1,'expiry':day(90)},{'id':'3','name':'Milch','quantity':0,'expiry':day(6)}]
        trip=boss(data,'trip_save',title='Meer',start=day(3),end=day(9),people=list(NAMES)); seen=lambda:trips.trips_view(data,TODAY,'ua')['rows'][0]['meanwhile']; self.assertEqual([x['date'] for x in seen()['meals']],[day(5),day(6),day(7)]); self.assertEqual(seen()['food'],[{'name':'Joghurt','date':day(6)}])
        # Somebody who stays at home eats the yoghurt.
        boss(data,'trip_save',id=trip['id'],people=['a','k']); self.assertEqual([x['id'] for x in seen()['meals']],['2']); self.assertNotIn('food',seen()); data['settings']['meals_enabled']=False; self.assertEqual(seen(),{})
    def test_backup_keeps_the_link(self):
        data=home(); trip=boss(data,'trip_save',title='Meer',start=day(3),end=day(9),people=['a'],away=True); boss(data,'trip_skip',start=day(5),end=day(12)); again=trips.restore(json.loads(json.dumps(data['trips']))); self.assertEqual((again['rows'][0]['away'],again['rows'][0]['booked'],again['skipped']),(True,[['a',day(3),day(9)]],[day(5)+day(12)]))

class Stay(unittest.TestCase):
    def test_contact_hours_and_people(self):
        data=home(); trip=plan(data,host=' Familie Muster ',email='haus@example.com',host_address='Hafen 3',checkin='16:00',checkout='10:00',arrive_at='17:00',pause=30,drive=True); self.assertEqual((trip['host'],trip['email'],trip['pause'],trip['drive']),('Familie Muster','haus@example.com',30,True))
        for bad in ({'email':'haus'},{'email':'a b@c'},{'email':'<a@b>'},{'pause':999},{'arrive_at':'25:00'},{'checkin':'7'}): self.assertRaises(ValueError,plan,data,**bad)
        # One entry for each person, and a thing of the list comes back when somebody wants it after all.
        act(data,'trip_item_add',id=trip['id'],words=['Buch'],people=['a','k'],qty=2); self.assertEqual([(x['person'],x['qty']) for x in trip['items'] if x['text']=='Buch'],[('a',2),('k',2)])
        gone=[x['id'] for x in trip['items'] if x['key']=='passport' or x['key']=='swimwear']; act(data,'trip_item_delete',id=trip['id'],items=gone); self.assertNotIn('swimwear',keys(trip)); act(data,'trip_item_add',id=trip['id'],key='swimwear',group='clothes',people=['a']); act(data,'trip_save',id=trip['id']); self.assertEqual(keys(trip,'a')&{'swimwear'},{'swimwear'}); self.assertNotIn('swimwear',keys(trip,'k')); self.assertRaises(ValueError,act,data,'trip_item_add',id=trip['id'],key='nope')
        # Children and displays do not learn whom to call or when the house is empty.
        small=str(trips.small_view(data,TODAY,'k',True))+str(trips.small_view(data,TODAY)); [self.assertNotIn(x,small) for x in ('Muster','example.com','Hafen','16:00','drive','booked','missing')]
    def test_the_evening_before_names_the_departure(self):
        job={'title':'Meer','days':1,'open':2,'leave':'09:30'}; self.assertIn('Abfahrt um 09:30.',trips.message(job,'de',tx)[1]); self.assertNotIn('09:30',trips.message({**job,'days':2},'de',tx)[1])
    def test_window_and_server_know_the_same_things(self):
        source=(Path(__file__).parents[1]/'custom_components/haushalt_planer/static/trips-words.js').read_text(encoding='utf-8'); found={key:(group,phase,each=='true') for group,phase,each,names in re.findall(r"^ \['(\w+)','(\w+)',(true|false),'([\w ]+)'\]",source,re.M) for key in names.split()}
        self.assertEqual(found,{x[0]:tuple(x[1:4]) for x in trips.CATALOG})

class Suggestions(unittest.TestCase):
    def test_the_list_follows_the_trip(self):
        data=home(); sea=plan(data,transport='car',weather=['warm']); self.assertLessEqual({'swimwear','sun_hat','car_check','plants','windows','unpack'},keys(sea)); self.assertFalse({'ski_gear','passport','liquids_bag','pet_food','diapers'}&keys(sea))
        self.assertEqual([x['qty'] for x in sea['items'] if x['key']=='socks'],[7,7]); self.assertEqual({x['person'] for x in sea['items'] if x['key']=='swimwear'},{'a','k'})
        # A day out needs neither pyjamas nor somebody for the plants.
        out=plan(data,start=day(1),end=day(1),kinds=['hike'],people=['a']); self.assertIn('hiking_shoes',keys(out)); self.assertFalse({'pyjamas','underwear','plants','unpack'}&keys(out))
        ski=plan(data,kinds=['ski'],abroad=True,laundry=True,start=day(20),end=day(40)); self.assertLessEqual({'ski_gear','passport','travel_detergent','helmet'},keys(ski)); self.assertEqual({x['qty'] for x in ski['items'] if x['key']=='underwear'},{5})
        self.assertEqual([x['title'] for x in data['trips']['rows']],['Meer']*3); self.assertEqual([x['start'] for x in data['trips']['rows']],sorted(x['start'] for x in data['trips']['rows']))
    def test_changing_the_trip_keeps_what_people_did(self):
        data=home(); trip=plan(data); act(data,'trip_item_add',id=trip['id'],words=['Drachen']); pick=lambda key,who='a': next(x for x in trip['items'] if x['key']==key and x['person']==who)
        act(data,'trip_item_toggle',id=trip['id'],items=[pick('swimwear')['id']],done=True); act(data,'trip_item_delete',id=trip['id'],items=[pick('pyjamas')['id']]); act(data,'trip_item_edit',id=trip['id'],item=pick('socks')['id'],qty=3)
        act(data,'trip_save',id=trip['id'],kinds=['city'],people=['a','m'],end=day(5))
        self.assertTrue(pick('swimwear')['done']); self.assertEqual(pick('socks')['qty'],3); self.assertEqual(pick('socks','m')['qty'],3); self.assertNotIn('pyjamas',keys(trip,'a')); self.assertIn('pyjamas',keys(trip,'m')); self.assertNotIn('k',{x['person'] for x in trip['items']}); self.assertIn('Drachen',[x['text'] for x in trip['items']])
        # Renaming a suggestion makes it an own thing, and it does not come back a second time.
        act(data,'trip_item_edit',id=trip['id'],item=pick('towel')['id'],text='Großes Handtuch') if 'towel' in keys(trip) else None
        shoes=pick('shoes'); act(data,'trip_item_edit',id=trip['id'],item=shoes['id'],text='Sandalen'); act(data,'trip_save',id=trip['id'],note='x'); self.assertNotIn('shoes',keys(trip,'a')); self.assertEqual((shoes['key'],shoes['text']),('','Sandalen'))
    def test_wrong_input(self):
        data=home()
        for bad in ({'title':''},{'start':'x'},{'end':day(1)},{'end':day(900)},{'kinds':['moon']},{'people':['zz']},{'transport':'rocket'},{'remind':4},{'forecast':'sun.sun'},{'pets':['x']},{'start':day(-9),'end':day(-2)}):
            with self.subTest(bad): self.assertRaises(ValueError,plan,data,**bad)
        trip=plan(data)
        for bad in ({'words':[]},{'words':['']},{'words':['x'],'person':'m'},{'words':['x'],'group':'z'},{'words':['x'],'phase':'z'},{'words':['x'],'qty':-1}): self.assertRaises(ValueError,act,data,'trip_item_add',id=trip['id'],**bad)
        self.assertRaises(ValueError,act,data,'trip_shop',id=trip['id'],words=['x'])
    def test_every_word_exists_in_the_app_too(self):
        self.assertEqual(set(WORDS),set(trips.KEYS)); page=(STATIC/'trips-words.js').read_text(encoding='utf8'); found={k:(a,b) for k,a,b in re.findall(r"(\w+):\['([^']*)','([^']*)'\]",page[page.index('ITEMS'):])}
        self.assertEqual({k:found.get(k) for k in WORDS},WORDS); self.assertEqual(label({'key':'socks','text':'','qty':5}),'5 × Socken')
        self.assertEqual(label({'key':'socks','text':'','qty':5},'fr'),'5 × Chaussettes'); self.assertEqual(label({'key':'socks','text':'','qty':0},'xx'),'Socks'); self.assertEqual(label({'key':'','text':'Bow tie','qty':2},'fr'),'2 × Bow tie')
        self.assertEqual(set(TEXTS),set(PUSH_LANGUAGES)-{'de','en'}); self.assertEqual({lang for lang,words in TEXTS.items() if set(words)!=set(WORDS) or not all(words.values())},set(),'run tools/build-i18n.py')

class Lists(unittest.TestCase):
    def test_a_present_stays_secret(self):
        data=home(); trip=plan(data); act(data,'trip_item_add','um','m',id=trip['id'],words=['Ring'],private=True); secret=trip['items'][-1]
        self.assertNotIn('Ring',str(trips.trips_view(data,TODAY,'ua'))); self.assertIn('Ring',str(trips.trips_view(data,TODAY,'um'))); self.assertNotIn("'by'",str(trips.trips_view(data,TODAY,'um')))
        for view in (trips.small_view(data,TODAY),trips.small_view(data,TODAY,'k',True),trips.trips_view(data,TODAY)): self.assertNotIn('Ring',str(view))
        self.assertRaises(ValueError,act,data,'trip_item_toggle',id=trip['id'],items=[secret['id']],done=True); self.assertRaises(ValueError,act,data,'trip_item_delete',id=trip['id'],items=[secret['id']])
        before=len(trips.open_items(trip)); act(data,'trip_item_toggle','um','m',id=trip['id'],items=[secret['id']],done=True); self.assertEqual(len(trips.open_items(trip)),before)
        act(data,'trip_template_save',id=trip['id'],name='Strand'); self.assertNotIn('Ring',str(data['trips']['templates'])); again=act(data,'trip_save',title='Neu',start=day(50),people=['a'],copy=trip['id'],suggest=False); self.assertNotIn('Ring',str(again))
    def test_templates_and_words(self):
        data=home(); trip=plan(data); act(data,'trip_item_add',id=trip['id'],words=['Drachen','drachen','Ball']); act(data,'trip_item_add',id=trip['id'],words=['DRACHEN'])
        self.assertEqual([x['text'] for x in trip['items'] if x['text']].count('DRACHEN'),0); act(data,'trip_template_save',id=trip['id'],name='Strand'); act(data,'trip_template_save',id=trip['id'],name='strand'); box=data['trips']; self.assertEqual(len(box['templates']),1)
        new=act(data,'trip_save',title='Nochmal',start=day(60),end=day(62),people=['m'],template=box['templates'][0]['id'],words=['Karten'],suggest=False); texts=[x['text'] for x in new['items'] if x['text']]; self.assertIn('Ball',texts); self.assertIn('Karten',texts); self.assertFalse(any(x['done'] for x in new['items'])); self.assertLessEqual({x['person'] for x in new['items']},{'','m'})
        act(data,'trip_template_delete',id=box['templates'][0]['id']); self.assertEqual(box['templates'],[]); act(data,'trip_delete',id=new['id']); self.assertEqual(len(box['rows']),1)
        bought=[]; act(data,'trip_shop',id=trip['id'],words=['Sonnencreme'],shopping=bought.append); self.assertEqual(bought,['Sonnencreme'])
    def test_children_pack_their_own_case(self):
        data=home(); trip=plan(data); pick=lambda key,who: next(x['id'] for x in trip['items'] if x['key']==key and x['person']==who)
        act(data,'trip_item_toggle','uk','k',True,id=trip['id'],items=[pick('swimwear','k')],done=True); act(data,'trip_item_add','uk','k',True,id=trip['id'],words=['Kuschelhase'],person='a',phase='leave',private=True); mine=trip['items'][-1]; self.assertEqual((mine['person'],mine['phase'],mine['private']),('k','pack',False))
        self.assertRaises(ValueError,act,data,'trip_item_toggle','uk','k',True,id=trip['id'],items=[pick('swimwear','a')],done=True); self.assertRaises(ValueError,act,data,'trip_item_toggle','um','m',True,id=trip['id'],items=[pick('sunscreen','')],done=True)
        view=trips.small_view(data,TODAY,'k',True)['rows'][0]; self.assertEqual({x['person'] for x in view['items']},{'','k'}); self.assertEqual({x['phase'] for x in view['items']},{'pack'}); self.assertNotIn('note',view); self.assertEqual(trips.small_view(data,TODAY,'m',True)['rows'],[])
        self.assertEqual(set(trips.CHILD_ACTIONS),{x for x in trips.ACTIONS if x in access_policy.LIMITED_ACTIONS['child']}); self.assertEqual({x for x in trips.ACTIONS if x in access_policy.LIMITED_ACTIONS['kiosk']},{'trip_item_toggle'}); self.assertLessEqual(set(trips.ACTIONS),access_policy.SHARED_ACTIONS)
        user=type('U',(),{'id':'u','is_active':True,'is_admin':False,'system_generated':False})()
        for role,sees in (('child',True),('kiosk',True),('display',True),('guest',False)):
            snap=access_policy.restricted_snapshot(data,TODAY,access_policy.profile_for({'profiles':{'u':{'role':role,'guest_until':'2099-01-01T00:00:00+00:00'}}},user),'k',NOW,'u'); self.assertEqual('trips' in snap,sees,role)

class Around(unittest.TestCase):
    def test_reminders_once_each(self):
        data=home(); trip=plan(data,start=day(2),end=day(4),remind=2); services={'a':'notify.a','k':'notify.k','m':'notify.m'}
        jobs=trips.notices(data,NOW,services); self.assertEqual({(x['service'],x['days']) for x in jobs},{('notify.a',2),('notify.k',2)}); self.assertEqual(trips.notices(data,NOW,services),[]); later=NOW+timedelta(days=1); self.assertEqual(trips.notices(data,later.replace(hour=9),services),[]); jobs=trips.notices(data,later,services); self.assertEqual({x['days'] for x in jobs},{1}); self.assertEqual(trips.notices(data,later,services),[])
        for lang in PUSH_LANGUAGES:
            title,body=trips.message(jobs[0],lang,tx); self.assertEqual(title,'Meer'); self.assertIn(str(jobs[0]['open']),body); self.assertNotIn('{',body)
            if lang not in ('de','en'): self.assertNotIn('packing',body); self.assertNotIn('leave',body)
        quiet=plan(home(),start=day(1),remind=0); self.assertTrue(quiet); act(data,'trip_save',id=trip['id'],start=day(3)); self.assertEqual(trip['told'],[])
    def test_calendar_and_numbers(self):
        data=home(); plan(data); event,=trips.trip_events(data,TODAY,TODAY+timedelta(days=30)); self.assertEqual((event['start'],event['end']),(TODAY+timedelta(days=3),TODAY+timedelta(days=10))); self.assertEqual(trips.trip_events(data,TODAY,TODAY),[]); self.assertEqual(trips.upcoming(data,TODAY+timedelta(days=9))['title'],'Meer'); self.assertIsNone(trips.upcoming(data,TODAY+timedelta(days=10)))
    def test_service_picks_the_right_trip(self):
        data=home(); plan(data,place='Rügen'); plan(data,title='Berge',start=day(40),end=day(44),people=['a']); self.assertEqual(trips.add_action(data,{'name':'Hut'},NOW,NAMES)['trip'],'Meer'); self.assertEqual(trips.add_action(data,{'name':'Hut','trip':'berge'},NOW,NAMES,'a')['trip'],'Berge')
        for call,who in (({'name':'x','trip':'Mond'},''),({'name':'x','trip':'Berge'},'k')): self.assertRaises(ValueError,trips.add_action,data,call,NOW,NAMES,who)
        self.assertRaises(ValueError,trips.add_action,home(),{'name':'x'},NOW,NAMES)
    def test_backup_and_moving_out(self):
        data=home(); trip=plan(data); act(data,'trip_item_add',id=trip['id'],words=['Ring'],private=True); act(data,'trip_item_toggle',id=trip['id'],items=[trip['items'][0]['id']],done=True); act(data,'trip_template_save',id=trip['id'],name='Strand')
        out=backup.validated(backup.export_data(data,'all'),'all',initial(),TODAY)['trips']; self.assertEqual(out['templates'],data['trips']['templates']); self.assertEqual(out['rows'][0]['items'],trip['items']); self.assertEqual({k:v for k,v in out['rows'][0].items() if k!='told'},{k:v for k,v in trip.items() if k!='told'})
        moves.move_out(data,{'person':'k','confirmation':'MOVE_OUT','stock':'share'},NOW,configure); self.assertEqual(trip['people'],['a']); self.assertNotIn('k',{x['person'] for x in trip['items']})

class Example(unittest.TestCase):
    def test_browser_example_matches_the_server(self):
        sys.path.insert(0,str(Path(__file__).parent)); from trips_example import build
        path=Path(__file__).parent/'fixtures'/'trips-example.json'; made=json.loads(json.dumps({lang:build(lang=='de',trips,planner) for lang in ('de','en')}))
        if os.environ.get('ALLTAGSHUB_EXAMPLE')=='1': path.write_text(json.dumps(made,separators=(',',':'),sort_keys=True,ensure_ascii=False)+'\n',encoding='utf8')
        self.assertEqual(json.loads(path.read_text(encoding='utf8')),made)

if __name__=='__main__': unittest.main()
