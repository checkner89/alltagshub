"""Pets: today's care, health, food, costs, the heat of a dog and who may see what."""
from datetime import date,datetime,timedelta,timezone
from pathlib import Path
import sys, types, unittest

pkg=types.ModuleType('pet_tests')
pkg.__path__=[str(Path(__file__).resolve().parents[1]/'custom_components'/'haushalt_planer')]
sys.modules[pkg.__name__]=pkg
from pet_tests import pets as p, planner, backup, access_policy as policy
from pet_tests.push_texts import tx, push_date

PEOPLE={'alex':'Alex','sam':'Sam','mia':'Mia'}
TZ=timezone(timedelta(hours=1))
def at(text): return datetime.fromisoformat(text).replace(tzinfo=TZ)
NOW=at('2026-12-21T08:10')
TODAY=NOW.date()


class Base(unittest.TestCase):
    def setUp(self):
        self.data=planner.initial(); self.data['settings']={'pets_enabled':True}
        self.data['people']=[{'id':k,'name':v} for k,v in PEOPLE.items()]
        self.id=self.do('pet_add',name='Luna',species='dog',sex='female',id=None)
    def do(self,action,now=NOW,child=False,who='alex',shopping=True,**extra):
        extra.setdefault('id',getattr(self,'id',None))
        return p.change_pets(self.data,{'action':action,**extra},now,PEOPLE.get(who,''),who,PEOPLE,shopping,child)
    @property
    def pet(self): return self.data['pets'][0]
    def view(self,day=TODAY): return p.pets_view(self.data,day)[0]


class Daily(Base):
    def setUp(self):
        super().setUp()
        self.do('pet_plan',plan=[{'kind':'walk','time':'17:00'},{'kind':'food','time':'07:30','amount':'180 g'},{'kind':'medicine','time':'08:00','title':'Drops','until':'2026-12-22'}])
        self.food,self.drops,self.walk=[x['id'] for x in self.pet['plan']]

    def test_a_fixed_time_is_ticked_once_and_shows_who(self):
        self.do('pet_log',slot=self.food); self.do('pet_log',slot=self.food,who='sam')
        rows=[x for x in self.view()['today'] if x['id']==self.food]
        self.assertEqual((len(self.pet['log']),rows[0]['by'],rows[0]['at'][11:16]),(1,'Alex','08:10'))
        # Tomorrow it is open again, and the medicine ends on its last day.
        self.assertNotIn('entry',self.view(TODAY+timedelta(days=1))['today'][0])
        self.assertEqual([x['kind'] for x in self.view(TODAY+timedelta(days=2))['today']],['food','walk'])

    def test_feeding_again_within_three_hours_asks_first(self):
        self.do('pet_log',slot=self.food)
        with self.assertRaisesRegex(ValueError,'fed_recently'): self.do('pet_log',kind='food',now=at('2026-12-21T10:00'))
        self.do('pet_log',kind='food',now=at('2026-12-21T10:00'),confirm=True); self.do('pet_log',kind='food',now=at('2026-12-21T14:00'))
        self.assertEqual(len(self.pet['log']),3)

    def test_a_walk_can_be_added_later_for_somebody_else(self):
        self.do('pet_log',kind='walk',time='06:40',person='sam',note='Long round')
        self.do('pet_log',kind='walk',time='21:15',date='2026-12-20')
        self.assertEqual([(x['at'][:16],x['by']) for x in self.pet['log']],[('2026-12-20T21:15','Alex'),('2026-12-21T06:40','Sam')] if self.pet['log'][0]['at']<self.pet['log'][1]['at'] else [('2026-12-21T06:40','Sam'),('2026-12-20T21:15','Alex')])
        for bad in ({'time':'23:00'},{'time':'25:00'},{'time':'06:00','date':'2026-12-22'},{'time':'06:00','date':'2026-10-01'},{'person':'nobody'}):
            with self.assertRaises(ValueError): self.do('pet_log',kind='walk',**bad)

    def test_changing_the_plan_keeps_what_is_ticked_off(self):
        self.do('pet_log',slot=self.food)
        self.do('pet_plan',plan=[{**x,'time':'07:45'} if x['id']==self.food else x for x in self.pet['plan']])
        self.assertTrue(next(x for x in self.view()['today'] if x['id']==self.food)['entry'])
        self.do('pet_plan',plan=[{'id':'made-up','kind':'food','time':'07:00'}]); self.assertNotEqual(self.pet['plan'][0]['id'],'made-up')

    def test_a_button_ticks_the_nearest_time_and_never_twice_in_a_row(self):
        self.assertEqual(p.press(self.pet,'food',NOW,'Cupboard')['slot'],self.food)
        self.assertIsNone(p.press(self.pet,'food',NOW+timedelta(minutes=5),'Cupboard'))
        self.assertEqual(p.press(self.pet,'food',NOW+timedelta(minutes=25),'Cupboard')['slot'],'')
        self.assertEqual(p.press(self.pet,'walk',NOW,'Door')['slot'],'')
        self.assertEqual(p.press(self.pet,'walk',at('2026-12-21T16:20'),'Door')['slot'],self.walk)

    def test_the_action_finds_the_pet_by_name(self):
        self.assertEqual(p.log_action(self.data,{'pet':'luna','kind':'walk','person':'sam'},NOW,PEOPLE),{'pet':'Luna','kind':'walk','logged':True})
        self.assertFalse(p.log_action(self.data,{'pet':'Luna','kind':'walk'},NOW,PEOPLE)['logged'])
        for bad in ({'pet':'Rex','kind':'walk'},{'pet':'Luna','kind':'food','person':'Nobody'}):
            with self.assertRaises(ValueError): p.log_action(self.data,bad,NOW,PEOPLE)

    def test_a_child_ticks_off_and_takes_back_only_the_own_entry(self):
        self.do('pet_log',slot=self.food,child=True,who='mia')
        seen=p.child_view(self.data,TODAY,'mia')[0]
        self.assertEqual(set(seen),{'id','name','species','photo','leash','today'}); self.assertTrue(seen['today'][0]['mine'])
        self.assertNotIn('entry',p.child_view(self.data,TODAY,'sam')[0]['today'][0])
        with self.assertRaises(ValueError): self.do('pet_log_delete',entry=self.pet['log'][0]['id'],child=True,who='sam')
        self.do('pet_log_delete',entry=self.pet['log'][0]['id'],child=True,who='mia'); self.assertEqual(self.pet['log'],[])
        for action,extra in (('pet_log',{'kind':'food'}),('pet_edit',{}),('pet_delete',{'confirmation':'DELETE_PET'}),('pet_log',{'slot':self.food,'date':'2026-12-20'})):
            with self.assertRaises(ValueError): self.do(action,child=True,who='mia',**extra)

    def test_old_meals_go_and_notes_stay(self):
        self.do('pet_log',kind='note',note='Likes the lake',now=at('2026-01-05T08:00')); self.do('pet_log',kind='food',now=at('2026-01-05T08:00')); self.do('pet_log',kind='walk')
        self.assertEqual([x['kind'] for x in self.pet['log']],['note','walk'])
        with self.assertRaises(ValueError): self.do('pet_log',kind='note')


class Health(Base):
    def test_done_moves_the_next_date_and_can_be_taken_back(self):
        self.do('pet_care_save',care={'kind':'worming','every':3,'unit':'months','next':'2026-12-20','ahead':7})
        cid=self.pet['care'][0]['id']; self.assertEqual(self.view()['care'][0]['state'],'overdue')
        self.do('pet_care_done',care_id=cid,date='2026-11-30',cents=1250,note='Tablet')
        self.assertEqual((self.pet['care'][0]['next'],self.pet['costs'][0]['cents'],self.view()['care'][0]['state']),('2027-02-28',1250,'ok'))
        self.do('pet_care_undo',care_id=cid,entry=self.pet['care'][0]['history'][0]['id']); self.assertEqual(self.pet['care'][0]['next'],'2026-12-20')
        self.do('pet_care_save',care_id=cid,care={'kind':'vet','title':'Check up','next':'2027-01-05','time':'16:30'}); self.do('pet_care_done',care_id=cid); self.assertEqual(self.pet['care'][0]['next'],'')
        for bad in ({'kind':'magic'},{'kind':'vet','every':-1},{'kind':'vet','next':'2026-02-30'},{'kind':'vet','time':'24:00'}):
            with self.assertRaises(ValueError): self.do('pet_care_save',care=bad)

    def test_weight_has_one_value_per_day(self):
        self.do('pet_weight_add',grams=24100,date='2026-12-01'); self.do('pet_weight_add',grams=24500); self.do('pet_weight_add',grams=24400)
        self.assertEqual([x['grams'] for x in self.pet['weights']],[24100,24400])
        with self.assertRaises(ValueError): self.do('pet_weight_add',grams=100,date='2027-01-01')
        self.do('pet_weight_delete',date='2026-12-01'); self.assertEqual(len(self.pet['weights']),1)

    def test_food_counts_down_and_lands_on_the_list_once(self):
        self.do('pet_food_save',food={'name':'Dry food','per_day':300,'pack':12000,'warn':7,'auto':True},stock=3000)
        food=self.view()['foods'][0]; self.assertEqual((food['left'],food['low'],food['ends']),(10,False,'2026-12-31'))
        later=TODAY+timedelta(days=3); self.assertTrue(p.low_foods(self.data,later,True)); self.assertFalse(p.low_foods(self.data,later,True))
        self.assertEqual([(x['name'],x['quantity']) for x in self.data['shopping']],[('Dry food','12 kg')])
        self.do('pet_food_refill',food_id=food['id'],now=NOW+timedelta(days=3),cents=5499)
        self.assertEqual((self.view(later)['foods'][0]['left'],self.pet['foods'][0]['listed'],self.pet['costs'][0]['kind']),(47,False,'food'))
        self.do('pet_food_save',food_id=food['id'],now=NOW+timedelta(days=4),food={'name':'Dry food','per_day':400,'pack':12000}); self.assertEqual(self.pet['foods'][0]['stock'],14100-300)
        with self.assertRaises(ValueError): self.do('pet_food_shop',food_id=food['id'],shopping=False)

    def test_costs_repeat_until_their_end(self):
        self.do('pet_cost_save',cost={'kind':'insurance','cents':3000,'date':'2025-11-15','every':'month','end':'2026-03-31'})
        self.do('pet_cost_save',cost={'kind':'vet','cents':8000,'date':'2026-05-02'}); self.do('pet_cost_save',cost={'kind':'care','cents':500,'date':'2026-12-31'})
        self.assertEqual(self.view()['spent'],{'year':2026,'total':17000,'last':6000,'kinds':[{'kind':'insurance','cents':9000},{'kind':'vet','cents':8000}]})
        self.assertEqual(p.occurrences({'date':'2026-01-31','every':'month','end':''},'2026-04-30'),['2026-01-31','2026-02-28','2026-03-31','2026-04-30'])


class Heat(Base):
    def heat(self,day=TODAY): return self.view(day)['heat']

    def test_only_an_intact_female_dog(self):
        self.assertIsNotNone(self.heat())
        for change in ({'species':'cat'},{'sex':'male'},{'neutered':True}):
            self.assertFalse(p.can_season({**self.pet,**change}))
        self.do('pet_edit',version=1,name='Luna',species='dog',sex='female',neutered=True); self.assertIsNone(self.heat())
        with self.assertRaises(ValueError): self.do('pet_heat_start')

    def test_day_phase_and_lead_until_it_is_over(self):
        self.do('pet_heat_start',start='2026-12-16'); now=self.heat()['now']
        self.assertEqual((now['day'],now['phase'],now['leash'],now['stand_from'],now['stand_until']),(6,'pre',True,'2026-12-25','2027-01-02'))
        self.assertTrue(p.child_view(self.data,TODAY)[0]['leash'])
        self.assertEqual([self.heat(TODAY+timedelta(days=n))['now']['phase'] for n in (3,4,12,13)],['pre','stand','stand','late'])
        self.assertTrue(self.heat(TODAY+timedelta(days=30))['now']['ask']); self.assertFalse(self.heat(TODAY+timedelta(days=60))['now']['leash'])
        # What the household observes counts more than the average.
        self.do('pet_heat_note',heat_id=self.pet['heats'][0]['id'],signs=['accepts'],bleeding='pale'); now=self.heat()['now']
        self.assertEqual((now['phase'],now['seen'],now['stand_from']),('stand',True,'2026-12-21'))
        self.do('pet_heat_end',heat_id=self.pet['heats'][0]['id']); self.assertIsNone(self.heat()['now'])

    def test_next_one_comes_from_the_average_and_then_from_own_gaps(self):
        self.do('pet_heat_start',start='2025-10-01',end='2025-10-20'); nxt=self.heat()['next']; self.assertEqual((nxt['date'],nxt['own']),('2026-05-01',False))
        self.do('pet_heat_start',start='2026-04-19',end='2026-05-08'); nxt=self.heat()['next']; self.assertEqual((nxt['date'],nxt['own'],self.heat()['gap'],self.heat()['length']),('2026-11-05',True,200,20))
        # Two years without an entry: a season is missing in the diary, so this gap does not count.
        self.do('pet_heat_start',start='2023-10-01',end='2023-10-20'); self.assertEqual(self.heat()['gap'],200)

    def test_weeks_after_a_season(self):
        self.do('pet_heat_start',start='2026-11-01',end='2026-11-20'); after=self.heat()['after']; self.assertEqual((after['from'],after['until'],after['active']),('2026-12-18','2027-01-15',True))
        self.assertIsNone(self.heat(date(2027,1,16))['after'])
        self.do('pet_heat_ok',heat_id=self.pet['heats'][0]['id']); self.assertIsNone(self.heat()['after'])

    def test_dates_must_make_sense(self):
        self.do('pet_heat_start',start='2026-06-01',end='2026-06-20')
        for bad in ({'start':'2026-06-10','end':'2026-06-25'},{'start':'2026-05-30'},{'start':'2027-01-01'},{'start':'2026-08-10','end':'2026-08-01'}):
            with self.assertRaises(ValueError): self.do('pet_heat_start',**bad)
        self.do('pet_heat_start'); hid=self.pet['heats'][1]['id']
        with self.assertRaises(ValueError): self.do('pet_heat_start',start='2026-12-20')
        with self.assertRaises(ValueError): self.do('pet_heat_edit',heat_id=hid,start='2026-06-15')
        with self.assertRaises(ValueError): self.do('pet_heat_note',heat_id=hid,date='2026-12-20',signs=['tired'])
        self.do('pet_heat_edit',heat_id=hid,start='2026-12-18'); self.do('pet_heat_note',heat_id=hid,date='2026-12-19',note='Restless'); self.do('pet_heat_note',heat_id=hid,date='2026-12-19')
        self.assertEqual(self.pet['heats'][1]['notes'],[]); self.do('pet_heat_delete',heat_id=hid); self.assertEqual(len(self.pet['heats']),1)


class Messages(Base):
    def setUp(self):
        super().setUp(); self.do('pet_remind',remind={'people':['alex','sam','mia'],'late':30})
    def ring(self,now,services=None): return p.notices(self.data,now,services or {'alex':'phone_a','sam':'phone_a','mia':'phone_m'})

    def test_open_meal_rings_once_per_phone(self):
        self.do('pet_plan',plan=[{'kind':'food','time':'07:30'}])
        self.assertEqual(self.ring(at('2026-12-21T07:59')),[]); jobs=self.ring(at('2026-12-21T08:00')); self.assertEqual([(x['service'],x['type']) for x in jobs],[('phone_a','late'),('phone_m','late')]); self.assertEqual(self.ring(at('2026-12-21T08:01')),[])
        self.assertEqual(p.message(jobs[0],'de',tx,lambda v:push_date('de',v)),('Noch offen für Luna','Futter, 07:30'))
        # After a long restart nobody is rung out of bed for breakfast.
        self.assertEqual(self.ring(at('2026-12-22T11:00')),[])

    def test_dates_ring_ahead_and_on_the_day_in_daytime(self):
        self.do('pet_care_save',care={'kind':'vaccination','every':1,'unit':'years','next':'2026-12-28','ahead':7})
        self.assertEqual(self.ring(at('2026-12-21T06:00')),[]); jobs=self.ring(at('2026-12-21T09:00')); self.assertEqual(p.message(jobs[0],'en',tx,lambda v:push_date('en',v)),('Luna: Vaccination','Due on 28 December'))
        self.assertEqual(self.ring(at('2026-12-22T09:00')),[]); jobs=self.ring(at('2026-12-28T09:00')); self.assertEqual(p.message(jobs[0],'de',tx,lambda v:push_date('de',v)),('Luna: Impfung','Heute fällig'))
        self.assertEqual(self.ring(at('2026-12-30T09:00')),[]); self.assertIn('War fällig am 28.12.',p.message(self.ring(at('2026-12-31T09:00'))[0],'de',tx,lambda v:push_date('de',v))[1])

    def test_heat_and_food_messages(self):
        self.do('pet_heat_start',start='2026-11-01',end='2026-11-20'); self.assertEqual([x['type'] for x in self.ring(at('2026-12-21T09:00'),{'alex':'a'})],['after'])
        self.do('pet_food_save',food={'name':'Dry food','per_day':300,'pack':12000,'warn':7},stock=1500); jobs=self.ring(at('2026-12-21T09:01'),{'alex':'a'}); self.assertEqual(p.message(jobs[0],'en',tx,str),('Luna: Dry food','Days left: 5'))
        self.do('pet_heat_start',start='2026-12-20'); self.assertEqual([x['type'] for x in self.ring(at('2027-01-20T09:00'),{'alex':'a'})],['ask'])
        self.do('pet_edit',version=1,name='Luna',sex='female',archived=True); self.assertEqual(self.ring(at('2027-02-20T09:00'),{'alex':'a'}),[])


class Household(Base):
    def test_earlier_entries_are_copied_and_the_original_stays(self):
        item={'id':'inv1','name':'Rex','category':'pet','care':[{'kind':'feeding','date':'2026-12-20','note':'','caregiver':'Sam'},{'kind':'vaccination','date':'2026-03-02','note':'Combined','caregiver':'Vet'},{'kind':'vet','date':'2027-01-10','note':'','caregiver':''},{'kind':'handover','date':'2026-12-19','note':'Key at the neighbour','caregiver':'Sam'}]}
        before=repr(item); rid=p.bring(self.data,'inventory',item,NOW); pet=p.find(self.data['pets'],rid)
        self.assertEqual((repr(item),sorted(x['kind'] for x in pet['log']),[(x['kind'],x['next'],len(x['history'])) for x in pet['care']]),(before,['food','note'],[('vaccination','',1),('vet','2027-01-10',0)]))
        with self.assertRaises(ValueError): p.bring(self.data,'inventory',item,NOW)
        area={'id':'f1','name':'Luna','birth':'2022-04-01','events':{str(i):x for i,x in enumerate([{'kind':'walk','start':'2026-12-20T07:00:00+00:00','note':'','amount':None},{'kind':'weight','start':'2026-12-01T07:00:00+00:00','amount':24000,'note':''},{'kind':'care_appointment','title':'Vaccination','start':'2026-06-01T07:00:00+00:00','note':'','amount':None},{'kind':'care_appointment','title':'Check up','start':'2027-02-01T09:00:00+00:00','note':'','amount':None},{'kind':'todo','title':'Buy brush','start':'2026-12-01T07:00:00+00:00','note':'','amount':None}])}}
        p.bring(self.data,'family',area,NOW,self.id)
        self.assertEqual((self.pet['source'],self.pet['weights'][0]['grams'],self.pet['log'][0]['at'][11:16],sorted((x['kind'],x['next'],x['time']) for x in self.pet['care'])),('family:f1',24000,'08:00',[('vet','',''),('vet','2027-02-01','10:00')]))

    def test_backup_keeps_everything_and_refuses_foreign_values(self):
        self.do('pet_plan',plan=[{'kind':'food','time':'07:30'}]); self.do('pet_log',slot=self.pet['plan'][0]['id']); self.do('pet_care_save',care={'kind':'worming','every':3,'next':'2026-12-20'}); self.do('pet_care_done',care_id=self.pet['care'][0]['id'])
        self.do('pet_heat_start',start='2026-12-16'); self.do('pet_heat_note',heat_id=self.pet['heats'][0]['id'],signs=['tired']); self.do('pet_food_save',food={'name':'Dry food','per_day':300},stock=100); self.do('pet_cost_save',cost={'kind':'vet','cents':100,'date':'2026-12-01'}); self.do('pet_weight_add',grams=24000); self.do('pet_triggers',triggers=[{'entity':'binary_sensor.cupboard','kind':'food'}])
        back=p.restore([self.pet])[0]; self.assertEqual({k:v for k,v in back.items() if k not in ('triggers','sent')},{k:v for k,v in self.pet.items() if k not in ('triggers','sent')}); self.assertEqual(back['triggers'],[])
        for change in ({'name':''},{'species':'dragon'},{'log':[{**self.pet['log'][0],'kind':'<b>'}]},{'costs':[{**self.pet['costs'][0],'cents':-5}]},{'heats':[self.pet['heats'][0]]*2}):
            with self.assertRaises(ValueError): p.restore([{**self.pet,**change}])
        self.assertIn('pets',backup.EXTRA['all'])

    def test_vet_with_address_and_emergency_number(self):
        self.do('pet_edit',version=1,name='Luna',card={'chip':'276'})
        self.do('pet_vet',vet=' Example Vets ',vet_phone='030 000000',address='Example Street 1\nExample Town',emergency='030 111111',hours='Mon to Fri')
        self.assertEqual((self.pet['card']['vet'],self.pet['card']['vet_phone'],self.pet['card']['chip'],self.pet['version']),('Example Vets','030 000000','276',3))
        self.assertEqual(self.pet['practice'],{'address':'Example Street 1\nExample Town','emergency':'030 111111','hours':'Mon to Fri'})
        self.do('pet_edit',version=3,name='Luna',card=self.pet['card']); self.assertEqual(self.pet['practice']['emergency'],'030 111111')
        self.assertEqual(p.restore([self.pet])[0]['practice'],self.pet['practice'])
        old={k:v for k,v in self.pet.items() if k!='practice'}; self.assertEqual(p.restore([old])[0]['practice'],{'address':'','emergency':'','hours':''})
        for bad in ({'address':'x'*201},{'emergency':5},{'hours':'x'*301},{'vet':'x'*161}):
            with self.assertRaises(ValueError): self.do('pet_vet',**bad)
        seen=policy.restricted_snapshot(self.data,TODAY,{'role':'child','managed':False,'others':False},'mia'); self.assertNotIn('Example Street',str(seen))

    def test_who_receives_what(self):
        self.do('pet_edit',version=1,name='Luna',sex='female',card={'vet':'Dr. Example','chip':'276000000000000'}); self.do('pet_heat_start')
        for role in ('child','kiosk','display'):
            seen=policy.restricted_snapshot(self.data,TODAY,{'role':role,'managed':False,'others':False},'mia'); self.assertTrue(seen['pets'][0]['leash']); self.assertNotIn('Dr. Example',str(seen)); self.assertTrue(seen['preferences']['pets_enabled'])
        self.assertNotIn('pets',policy.restricted_snapshot(self.data,TODAY,{'role':'guest','managed':False,'others':False},''))
        self.data['settings']['pets_enabled']=False; self.assertNotIn('pets',policy.restricted_snapshot(self.data,TODAY,{'role':'child','managed':False,'others':False},'mia'))
        may=lambda role,action:policy.can_change({'role':role,'managed':False,'others':role=='member'},action,'mia')
        self.assertEqual([may('child','pet_log'),may('child','pet_edit'),may('kiosk','pet_log'),may('display','pet_log'),may('guest','pet_log'),may('member','pet_edit'),may('member','pet_triggers'),may('admin','pet_triggers')],[True,False,True,False,False,True,False,True])
        self.assertEqual(set(p.ACTIONS),set(policy.PET_ACTIONS)|{'pet_triggers'})

    def test_profile_checks(self):
        for bad in ({'name':''},{'name':'X','species':'dragon'},{'name':'X','birthday':'2026-13-01'},{'name':'X','photo':'no picture'},{'name':'X','card':{'secret':'x'}},{'name':'X','interval_months':2}):
            with self.assertRaises(ValueError): self.do('pet_add',**bad)
        with self.assertRaises(ValueError): self.do('pet_edit',version=9,name='Luna')
        with self.assertRaises(ValueError): self.do('pet_delete')
        for bad in ({'entity':'light.kitchen','kind':'food'},{'entity':'button.x','kind':'medicine'}):
            with self.assertRaises(ValueError): self.do('pet_triggers',triggers=[bad])
        self.do('pet_delete',confirmation='DELETE_PET'); self.assertEqual(self.data['pets'],[])


class Example(unittest.TestCase):
    def test_browser_example_matches_the_server(self):
        import json,os
        from pets_example import build
        path=Path(__file__).parent/'fixtures'/'pets-example.json'; made=json.loads(json.dumps({lang:build(lang=='de',p) for lang in ('de','en')}))
        if os.environ.get('ALLTAGSHUB_EXAMPLE')=='1': path.write_text(json.dumps(made,separators=(',',':'),sort_keys=True,ensure_ascii=False)+'\n',encoding='utf8')
        self.assertEqual(json.loads(path.read_text(encoding='utf8')),made)


if __name__=='__main__': unittest.main()
