"""Health readings: levels, plan, warnings, sensors, privacy, import. Fictional people only."""
from datetime import datetime,timedelta
from pathlib import Path
import json,os,sys,types,unittest

pkg=types.ModuleType('vital_tests'); pkg.__path__=[str(Path(__file__).resolve().parents[1]/'custom_components'/'haushalt_planer')]; sys.modules[pkg.__name__]=pkg
from vital_tests import access_policy,vitals as v
from vital_tests.push_texts import PUSH_LANGUAGES,tx

NOW=datetime(2027,3,10,12,0); NAMES={'a':'Alex','m':'Mia','s':'Sam'}
def ago(**x): return v.stamp(NOW-timedelta(**x))
def diary(store=None,user='ua',who='a',now=NOW,**extra):
    store=store if store is not None else v.initial(); return store,v.save(store,{'profile':{'person':'a','glucose':True,'bp':True,'carers':['m'],'steps':[],**extra}},user,who,NAMES,now)
def add(row,who='a',now=NOW,**values): return v.add(row,values,who,NAMES.get(who,''),now)

class Levels(unittest.TestCase):
    def test_limits(self):
        _,row=diary(); level=lambda **x: dict(v.levels(x,row['limits']))
        self.assertEqual([level(g=x)['g'] for x in (53,54,69,70,180,181,250,251)],['very_low','low','low','ok','ok','high','high','very_high'])
        self.assertEqual([level(s=s,d=d)['bp'] for s,d in ((119,69),(120,65),(118,72),(134,84),(135,70),(120,85),(179,100),(180,95),(150,110),(89,65),(100,59))],['ok','raised','raised','raised','high','high','high','severe','severe','low','low'])
        self.assertEqual([level(p=x)['p'] for x in (39,40,49,50,100,101)],['very_low','low','low','ok','ok','high'])
    def test_own_limits_never_hide_urgent_values(self):
        _,row=diary(own_limits=True,limits={'g_low':80,'g_high':140,'s_high':130,'d_high':80}); self.assertEqual(dict(v.levels({'g':75,'s':131,'d':70},row['limits'])),{'g':'low','bp':'high'})
        for bad in ({'g_low':40},{'s_high':190},{'g_high':300},{'g_low':120,'g_high':120},{'x':1},{'p_low':'5'}):
            with self.subTest(bad): self.assertRaises(ValueError,diary,own_limits=True,limits=bad)
        # Without the switch the usual ones count, whatever else is sent.
        self.assertEqual(diary(limits={'g_low':80})[1]['limits']['g_low'],70)
    def test_units(self):
        _,row=diary(unit='mmol')
        for shown in (2.9,3.0,3.8,3.9,5.5,10.0,10.1,13.9,14.0): reading=v.clean_values({'g':shown},'mmol'); self.assertEqual(v.shown(reading,'g','mmol'),f'{shown:.1f} mmol/l')
        self.assertEqual([dict(v.levels(v.clean_values({'g':x},'mmol'),row['limits']))['g'] for x in (2.9,3.0,3.8,3.9,10.0,10.1,13.9,14.0)],['very_low','low','low','ok','ok','high','high','very_high'])
    def test_wrong_values(self):
        _,row=diary()
        for bad in ({},{'g':5},{'g':900},{'g':'100'},{'g':True},{'s':120},{'d':80},{'s':80,'d':120},{'s':120,'d':80,'p':5},{'g':100,'at':'x'},{'g':100,'at':v.stamp(NOW+timedelta(hours=1))},{'g':100,'tag':'x'},{'g':100,'note':'x'*201}):
            with self.subTest(bad): self.assertRaises(ValueError,add,row,**bad)
        self.assertEqual(row['readings'],[]); _,only=diary(bp=False); self.assertRaises(ValueError,add,only,s=120,d=80)

class Rights(unittest.TestCase):
    def test_only_the_people_named_see_it(self):
        store,row=diary(user='um',who='m',carers=[]); self.assertTrue(v.may_see(row,'um','m')); self.assertTrue(v.may_see(row,'ua','a')); self.assertFalse(v.may_see(row,'us','s')); self.assertFalse(v.may_see(row,'',''))
        for rid in (row['id'],'nothing'):
            with self.assertRaisesRegex(ValueError,'Tagebuch nicht gefunden'): v.find(store,rid,'us','s')
        store,row=diary(carers=['s']); v.find(store,row['id'],'us','s')
        with self.assertRaises(ValueError): v.find(store,row['id'],'us','s',lead=True)
        shown=v.view(row,NOW,'us','s',NAMES); self.assertNotIn('devices',shown); self.assertNotIn('owner',str(shown)); self.assertNotIn('ua',str(shown))
        self.assertRaises(ValueError,diary,store); self.assertEqual(len(store['profiles']),1)
    def test_children_only_with_permission(self):
        store,row=diary(person='s',carers=['a','m']); self.assertRaises(ValueError,v.find,store,row['id'],'us','s',True); row['self_entry']=True; self.assertIs(v.find(store,row['id'],'us','s',True),row); self.assertRaises(ValueError,v.find,store,row['id'],'um','m',True)
        self.assertEqual(set(v.child_view(row,NOW)),{'id','person','glucose','bp','unit','today','now','again'})
        for role,action,allowed in (('child','list',True),('child','add',True),('child','history',False),('child','save',False),('guest','list',False),('kiosk','list',False),('display','add',False)): self.assertEqual(bool(access_policy.can_endpoint(access_policy.profile_for({'profiles':{'u':{'role':role,'guest_until':'2099-01-01T00:00:00+00:00'}}},type('U',(),{'id':'u','is_active':True,'is_admin':False,'system_generated':False})()),'vitals',{'action':action})),allowed,(role,action))
    def test_deleted_accounts(self):
        store,_=diary(); diary(store,person='s',carers=['m']); v.forget(store,'ua','a'); self.assertEqual([(x['person'],x['owner']) for x in store['profiles']],[('s','')]); self.assertFalse(v.may_see(store['profiles'][0],'',''))

class Plan(unittest.TestCase):
    steps=[{'kind':'bp','times':['07:00','19:00'],'weekdays':[],'text':'','missed':60},{'kind':'insulin','times':['12:30'],'weekdays':[2],'text':'Wie im Plan'}]
    def test_a_measurement_ticks_off_its_step(self):
        early=NOW-timedelta(days=1); _,row=diary(steps=self.steps,now=early); today=lambda: [(x['time'],bool(x['done'])) for x in v.slots(row,NOW.date())]
        self.assertEqual(today(),[('07:00',False),('12:30',False),('19:00',False)]); reading,_=add(row,at=NOW.strftime('%Y-%m-%dT08:20'),s=120,d=75); self.assertEqual(today()[0],('07:00',True)); add(row,at=NOW.strftime('%Y-%m-%dT10:00'),s=121,d=75); add(row,g=100); self.assertEqual([x for x in today() if x[1]],[('07:00',True)])
        v.remove(row,[reading['id']]); self.assertEqual(today()[0],('07:00',False)); slot=v.slots(row,NOW.date())[1]['slot']; v.step(row,slot,True,'Alex',NOW); self.assertTrue(today()[1][1]); v.step(row,slot,False,'Alex',NOW); self.assertFalse(today()[1][1]); self.assertRaises(ValueError,v.step,row,'x',True,'Alex',NOW)
        self.assertEqual(len(v.slots(row,NOW.date()+timedelta(days=1))),2)
    def test_reminders(self):
        store,row=diary(steps=self.steps,now=NOW-timedelta(days=1)); at=lambda clock: datetime.fromisoformat(NOW.strftime('%Y-%m-%dT')+clock); run=lambda clock:[(x['what'],x['to']) for x in v.notices(store,at(clock))]
        self.assertEqual(run('06:59'),[]); self.assertEqual(run('07:00'),[('step','a')]); self.assertEqual(run('07:01'),[]); self.assertEqual(run('07:15'),[('step','a')]); self.assertEqual(run('07:40'),[]); self.assertEqual(run('08:00'),[('missed','m')]); self.assertEqual(run('08:30'),[]); add(row,now=at('19:00'),s=120,d=75); self.assertEqual(run('19:00'),[]); self.assertEqual(run('15:00'),[])
        # A new time is not owed for the hours before it was planned.
        _,late=diary(steps=self.steps); self.assertEqual([x['time'] for x in v.slots(late,NOW.date())],['12:30','19:00'])
    def test_nothing_counts_as_sent_without_a_phone(self):
        store,row=diary(steps=self.steps,now=NOW-timedelta(days=1)); at=lambda clock: datetime.fromisoformat(NOW.strftime('%Y-%m-%dT')+clock); run=lambda clock,phones:[(x['what'],x['to']) for x in v.notices(store,at(clock),phones)]
        shown=lambda clock:[bool(x.get('untold')) for x in v.view(row,at(clock),'u','a',NAMES)['today']]
        self.assertEqual(run('07:00',{}),[]); self.assertEqual(row['sent'],{}); self.assertEqual(shown('07:30'),[True,False,False]); self.assertEqual(run('07:40',{'a':'x'}),[('step','a')]); self.assertEqual(run('07:41',{'a':'x'}),[]); self.assertEqual(shown('07:41'),[False]*3)
        self.assertEqual(run('08:00',{'a':'x'}),[('step','a')]); self.assertEqual(run('08:10',{'a':'x','m':'y'}),[('missed','m')]); self.assertEqual(run('08:11',{'a':'x','m':'y'}),[])
    def test_wrong_plans(self):
        for bad in ({'kind':'x'},{'times':[]},{'times':['25:00']},{'weekdays':[7]},{'until':'x'},{'again':7},{'kind':'insulin','text':''},{'dose':4}):
            with self.subTest(bad): self.assertRaises(ValueError,v.clean_step,{'kind':'bp','times':['07:00'],**bad})
        for bad in ({'glucose':False,'bp':False},{'person':'x'},{'carers':['x']},{'phone':'call me'},{'sources':{'s':'sensor.a'}},{'sources':{'g':'lock.door'}},{'devices':['lock.door']},{'tell':'all'},{'extra':1}): self.assertRaises(ValueError,diary,**bad)

class Warnings(unittest.TestCase):
    def who(self,jobs): return [(x['what'],x['to'],x['kind'],x['level']) for x in jobs]
    def test_low_sugar_asks_for_a_second_measurement(self):
        store,row=diary(); _,jobs=add(row,g=62); self.assertEqual(self.who(jobs),[('warn','m','g','low')]); later=NOW+timedelta(minutes=15)
        self.assertEqual(v.notices(store,NOW+timedelta(minutes=14)),[]); self.assertEqual([(x['what'],x['to']) for x in v.notices(store,later)],[('again','a')]); self.assertEqual(v.notices(store,later),[]); self.assertEqual([(x['what'],x['to']) for x in v.notices(store,NOW+timedelta(minutes=30))],[('silent','m')]); self.assertEqual(row['again'],{})
        _,jobs=add(row,now=later,g=65); self.assertIn('g',row['again']); add(row,now=later,g=95); self.assertEqual((row['again'],row['told']),({},{}))
    def test_who_is_told(self):
        for tell,values,count in (('important',{'g':200},0),('any',{'g':200},1),('important',{'s':185,'d':95},1),('none',{'g':40},0),('important',{'s':140,'d':85},0),('any',{'s':125,'d':75},0),('important',{'p':38},1)):
            with self.subTest((tell,values)): self.assertEqual(len(add(diary(tell=tell)[1],**values)[1]),count)
        # Somebody else typed it in: then the person is told as well, the one who typed is not.
        self.assertEqual(self.who(add(diary()[1],who='m',g=45)[1]),[('warn','a','g','very_low')]); self.assertEqual(add(diary()[1],g=45,at=ago(hours=5))[1],[])
    def test_devices_only_when_chosen(self):
        self.assertEqual([x['what'] for x in add(diary(tell='none',devices=['light.hall'],event=True)[1],g=45)[1]],['devices']); self.assertEqual(add(diary(tell='none',devices=['light.hall'])[1],g=65)[1],[])
    def test_messages_hide_values_until_somebody_wants_them(self):
        store,row=diary(steps=[{'kind':'insulin','times':['12:00'],'text':'Geheimer Plan'}],now=NOW-timedelta(days=1)); _,jobs=add(row,g=45); jobs+=v.notices(store,NOW)
        for x in ({'what':'again','to':'a','person':'a','kind':'g'},{'what':'silent','to':'m','person':'a','kind':'g'},{**jobs[-1],'what':'missed','to':'m'}): jobs.append(x)
        self.assertEqual({x['what'] for x in jobs},{'warn','step','again','silent','missed'})
        for lang in PUSH_LANGUAGES:
            for job in jobs:
                title,text=v.message(job,row,lang,NAMES,tx); self.assertNotIn('45',text); self.assertNotIn('Geheim',text); self.assertEqual('Alex: ' in text,job['to']=='m')
                if lang not in ('de','en'): self.assertNotIn(text.removeprefix('Alex: '),v.message(job,row,'en',NAMES,tx)[1]); self.assertNotEqual(title,'Health readings')
        row['show_values']=True; self.assertIn('45 mg/dl, 12:00',v.message(jobs[0],row,'de',NAMES,tx)[1]); self.assertIn('Geheimer Plan',v.message(jobs[1],row,'de',NAMES,tx)[1])

class Sensors(unittest.TestCase):
    def test_sensor_values_are_thinned_and_warn_once(self):
        _,row=diary(sources={'g':'sensor.sugar'}); at=lambda m: NOW+timedelta(minutes=m); feed=lambda m,g: v.sensed(row,{'g':g},at(m),at(m))
        self.assertEqual(feed(0,110)[0],True); self.assertEqual(feed(5,112),(False,[])); self.assertEqual(row['live']['g']['v'],112); keep,jobs=feed(10,68); self.assertTrue(keep); self.assertEqual({x['to'] for x in jobs},{'a','m'}); self.assertEqual(feed(15,66)[1],[]); self.assertEqual(feed(12,66),(False,[])); self.assertEqual(len(feed(26,64)[1]),2); self.assertEqual(len(feed(27,50)[1]),2); feed(45,100); self.assertEqual((row['told'],row['again']),({},{}))
        self.assertEqual([x['level'] for x in feed(45,52)[1]],['very_low']*2); feed(45,100)
        self.assertEqual(v.view(row,at(45),'ua','a',NAMES)['now']['g']['g'],100)
    def test_old_sensor_values_become_one_line_a_day(self):
        _,row=diary(sources={'g':'sensor.sugar'}); start=NOW-timedelta(days=40)
        for n in range(40*24): v.sensed(row,{'g':60 if n%24==3 else 200 if n%24==20 else 100},start+timedelta(hours=n),start+timedelta(hours=n))
        add(row,g=101,at=ago(days=39)); v._tidy(row,NOW); self.assertTrue(9<=len(row['days'])<=11); self.assertIn(101,[x.get('g') for x in row['readings']]); s=v.stats(row,NOW,90)['g']; self.assertEqual((s['n'],s['low'],s['high'],s['min'],s['max']),(40*24+1,40,40,60,200)); self.assertEqual(s['inside'],92)
        self.assertEqual(sum(x['n'] for x in v.history(row,NOW,4000)['days'].values())+len(v.history(row,NOW,4000)['readings']),40*24+1)
    def test_blood_pressure_pairs(self):
        _,row=diary(sources={'s':'sensor.s','d':'sensor.d','p':'sensor.p'}); self.assertTrue(v.sensed(row,{'s':130,'d':80,'p':70},NOW,NOW)[0]); self.assertEqual(v.sensed(row,{'s':130,'d':80,'p':70},NOW,NOW),(False,[])); self.assertEqual(v.latest(row,'s')['d'],80)

class Numbers(unittest.TestCase):
    def test_averages(self):
        _,row=diary()
        for n in range(8): add(row,at=(NOW-timedelta(days=n)).strftime('%Y-%m-%dT07:00'),s=140,d=90,p=60); n and add(row,at=(NOW-timedelta(days=n)).strftime('%Y-%m-%dT19:00'),s=120,d=70,p=80)
        s=v.stats(row,NOW,7)['bp']; self.assertEqual((s['morning']['s'],s['evening']['s'],s['s'],s['d'],s['pulse'],s['level']),(140,120,130,80,70,'raised')); self.assertIsNone(v.stats(row,NOW,7)['g']['avg']); self.assertEqual(v.stats(diary()[1],NOW,7)['bp']['level'],'')
    def test_import(self):
        _,row=diary(); add(row,g=100,at=ago(days=1)); rows=[{'at':ago(days=1),'g':100},{'at':ago(days=2),'g':120},{'at':ago(days=2),'g':120},{'at':ago(days=3),'s':130,'d':80,'p':60},{'at':'x','g':100},{'at':ago(days=4),'g':4},{'at':v.stamp(NOW+timedelta(days=3)),'g':100}]
        self.assertEqual(v.bring(row,rows,'mg','Alex',NOW),{'added':2,'skipped':3}); self.assertEqual(v.bring(row,rows,'mg','Alex',NOW)['added'],0); self.assertEqual([x['at'] for x in row['readings']],sorted(x['at'] for x in row['readings'])); self.assertEqual(row['told'],{})
        self.assertEqual(v.bring(row,[{'at':ago(days=9),'g':5.5}],'mmol','Alex',NOW)['added'],1); self.assertEqual(row['readings'][0]['g'],99)
        for bad in (None,[],[{}]*(v.MAX_IMPORT+1)): self.assertRaises(ValueError,v.bring,row,bad,'mg','Alex',NOW)
    def test_a_long_sensor_file_is_folded_and_not_counted_twice(self):
        _,row=diary(); rows=[{'at':v.stamp(NOW-timedelta(minutes=15*n)),'g':90+n%40} for n in range(4900,0,-1)]
        self.assertEqual(v.bring(row,rows,'mg','Alex',NOW,'ha')['added'],4900); n=v.stats(row,NOW,90)['g']['n']; self.assertEqual(n,4900); self.assertTrue(row['days']); v.bring(row,rows,'mg','Alex',NOW,'ha'); self.assertEqual(v.stats(row,NOW,90)['g']['n'],n)
    def test_edit_and_copy(self):
        store,row=diary(); reading,_=add(row,g=100); copy=v.fork(store); other=copy['profiles'][0]; v.edit(other,{'reading':reading['id'],'g':130},NOW); v.remove(other,[reading['id']]); self.assertEqual(row['readings'][0]['g'],100); self.assertRaises(ValueError,v.edit,row,{'reading':'x','g':1},NOW); self.assertTrue(v.valid(json.loads(json.dumps(store)))); self.assertFalse(v.valid([]))

class Example(unittest.TestCase):
    def test_browser_example_matches_the_server(self):
        sys.path.insert(0,str(Path(__file__).parent)); from vitals_example import build
        path=Path(__file__).parent/'fixtures'/'vitals-example.json'; made=json.loads(json.dumps({lang:build(lang=='de',v) for lang in ('de','en')}))
        if os.environ.get('ALLTAGSHUB_EXAMPLE')=='1': path.write_text(json.dumps(made,separators=(',',':'),sort_keys=True,ensure_ascii=False)+'\n',encoding='utf8')
        self.assertEqual(json.loads(path.read_text(encoding='utf8')),made)

if __name__=='__main__': unittest.main()
