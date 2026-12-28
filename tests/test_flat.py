"""Living together: shared kitty, own food, bookings, polls, board, moving in and out. Fictional people only."""
from copy import deepcopy
from datetime import date,datetime,timedelta
from pathlib import Path
import sys, types, unittest

pkg=types.ModuleType('flat_tests')
pkg.__path__=[str(Path(__file__).resolve().parents[1]/'custom_components'/'haushalt_planer')]
sys.modules[pkg.__name__]=pkg
from flat_tests import access_policy,backup,kitty,living,moves
from flat_tests.household_tools import checkout
from flat_tests.ingredients import ingredient_report
from flat_tests.pantry import change_pantry,grouped_stock,pantry_view
from flat_tests.planner import clean_preferences,configure,initial,ensure,preferences,without_092
from flat_tests.shopping import change_shopping

NOW=datetime(2026,3,10,12,0); TODAY=NOW.date()
NAMES={'a':'Alex','m':'Mia','s':'Sam'}
def person(pid,**more): return {'id':pid,'name':NAMES[pid],'days':[0,1,2,3,4,5,6],'absences':[],**more}
def home(**settings):
    data=initial(); configure(data,[person(x) for x in NAMES],[],TODAY); data.setdefault('settings',{}).update(kitty_enabled=True,booking_enabled=True,polls_enabled=True,board_enabled=True,moves_enabled=True,**settings); return data
def pay(data,payload,user='ua',who='a',admin=False,now=NOW): kitty.change_kitty(data,payload,now,user,NAMES.get(who,''),who,NAMES,admin)
def spent(cents,payer='a',people=('a','m','s'),**more): return {'action':'kitty_add','title':'Einkauf','cents':cents,'payer':payer,'people':{x:1 for x in people},**more}

class Kitty(unittest.TestCase):
    def test_equal_parts_never_lose_a_cent(self):
        for total in (1,2,100,1000,2399,-1000):
            data=home(); pay(data,spent(total)); row=data['kitty']['entries'][0]
            self.assertEqual(sum(kitty.shares(row).values()),total); self.assertEqual(sum(kitty.balances(data['kitty']).values()),0)
            self.assertLessEqual(max(kitty.shares(row).values())-min((*kitty.shares(row).values(),)) ,1)
    def test_own_items_and_parts(self):
        data=home(); pay(data,spent(3000,extra={'m':600})); shares=kitty.shares(data['kitty']['entries'][0])
        self.assertEqual(shares,{'a':800,'m':1400,'s':800})
        pay(data,{'action':'kitty_add','title':'Miete','cents':100000,'payer':'m','people':{'a':2,'m':1,'s':1}}); self.assertEqual(kitty.shares(data['kitty']['entries'][1]),{'a':50000,'m':25000,'s':25000})
        pay(data,{'action':'kitty_add','title':'Pizza','cents':2000,'payer':'s','people':{},'extra':{'a':1200,'s':800}}); self.assertEqual(kitty.shares(data['kitty']['entries'][2]),{'a':1200,'s':800})
    def test_wrong_splits_are_refused(self):
        data=home()
        for bad in (spent(0),spent(True),spent(10.5),spent(1000,payer='x'),spent(1000,people=()),spent(1000,people=('a','x')),spent(1000,extra={'m':1200}),spent(1000,extra={'m':-5}),{**spent(1000),'people':{'a':0}},{**spent(1000),'title':' '},{**spent(1000),'date':'2026-03-11'},{**spent(1000),'category':'x'}):
            with self.assertRaises(ValueError): pay(data,bad)
        self.assertEqual(data['kitty']['entries'],[])
    def test_few_transfers_settle_everything(self):
        data=home(); pay(data,spent(3000)); pay(data,spent(900,payer='m')); balance=kitty.balances(data['kitty']); self.assertEqual(balance,{'a':1700,'m':-400,'s':-1300})
        found=kitty.transfers(balance); self.assertEqual(found,[{'from':'s','to':'a','cents':1300},{'from':'m','to':'a','cents':400}])
        for x in found: pay(data,{'action':'kitty_settle',**x})
        self.assertEqual(kitty.balances(data['kitty']),{}); self.assertEqual(kitty.transfers({'a':5,'b':-5,'c':7,'d':-7}),[{'from':'d','to':'c','cents':7},{'from':'b','to':'a','cents':5}])
    def test_only_the_author_or_an_admin_changes_an_entry(self):
        data=home(); pay(data,spent(1000)); rid=data['kitty']['entries'][0]['id']
        with self.assertRaises(ValueError): pay(data,{'action':'kitty_delete','id':rid},'um','m')
        pay(data,{**spent(1200),'action':'kitty_edit','id':rid}); self.assertEqual(data['kitty']['entries'][0]['changed']['actor'],'Alex')
        # A deleted entry stays visible for a month, so nobody can make a debt vanish unnoticed.
        pay(data,{'action':'kitty_delete','id':rid},'ux','',True); self.assertEqual(kitty.balances(data['kitty']),{}); self.assertTrue(kitty.kitty_view(data,TODAY,'um','m')['entries'][0]['gone'])
        pay(data,{'action':'kitty_restore','id':rid}); self.assertEqual(kitty.balances(data['kitty'])['a'],800)
        pay(data,{'action':'kitty_delete','id':rid}); pay(data,{'action':'kitty_remind','day':1},now=NOW+timedelta(days=40)); self.assertEqual(data['kitty']['entries'],[])
    def test_view_keeps_accounts_on_the_server(self):
        data=home(); pay(data,spent(1000)); pay(data,{'action':'kitty_settle','from':'m','to':'a','cents':100},'um','m'); view=kitty.kitty_view(data,TODAY,'um','m')
        self.assertFalse(view['entries'][0]['mine']); self.assertTrue(view['settlements'][0]['mine']); self.assertNotIn("'by'",str(view)); self.assertNotIn('ua',str(view)); self.assertEqual(view['months']['2026-03']['cents'],1000)
    def test_monthly_costs_are_booked_once(self):
        data=home(); pay(data,{**spent(60000),'action':'kitty_repeat_save','title':'Miete','category':'rent','every':'month','next':'2026-01-31'})
        self.assertEqual([x['date'] for x in data['kitty']['entries']],['2026-01-31','2026-02-28']); self.assertEqual(data['kitty']['repeats'][0]['next'],'2026-03-31')
        self.assertFalse(kitty.run_due(data,TODAY)); self.assertTrue(ensure(data,date(2026,3,31))); self.assertEqual(len(data['kitty']['entries']),3)
        rid=data['kitty']['repeats'][0]['id']; pay(data,{**spent(61000),'action':'kitty_repeat_save','id':rid,'title':'Miete','category':'rent','every':'month','next':'2026-04-30','paused':True}); self.assertEqual(data['kitty']['repeats'][0]['day'],31)
        self.assertFalse(kitty.run_due(data,date(2027,1,1)))
    def test_old_entries_fold_without_changing_the_balance(self):
        data=home(); box=data['kitty']=kitty.empty(); base={**{k:v for k,v in spent(1001).items() if k!='action'},'extra':{},'category':'food','note':'','by':'ua','actor':'Alex','created':'2026-01-01T00:00'}
        box['entries']=[{**deepcopy(base),'id':f'{n:05}','date':'2026-01-01'} for n in range(kitty.MAX_ENTRIES)]; before=kitty.balances(box)
        pay(data,spent(3)); self.assertEqual(len(box['entries']),kitty.MAX_ENTRIES+1-kitty.FOLD); after=kitty.balances(box); self.assertEqual(sum(after.values()),0); self.assertEqual(after['a']-before['a'],2)
    def test_receipt_goes_into_budget_and_kitty(self):
        data=home(pantry_enabled=True); lines=[{'name':'Milch','quantity':1,'unit':'l','cents':120},{'name':'Joghurt','quantity':1,'unit':'piece','cents':250}]
        p={'lines':lines,'cents':350,'adjustment':-20,'date':'2026-03-10','confirmed':True,'note':'Markt','stock':True,'storage':'fridge','location':'','kitty':{'payer':'a','people':['a','m'],'lines':['','m'],'actor':'a'}}
        checkout(data,p,TODAY,'Alex',preferences(data),'ua'); entry=data['kitty']['entries'][0]
        self.assertEqual((entry['title'],entry['cents'],entry['extra'],kitty.shares(entry)),('Markt',350,{'m':250},{'a':50,'m':300})); self.assertEqual(entry['spend'],data['shopping_spend'][0]['id'])
        self.assertEqual([x.get('owner','') for x in data['pantry']],['','m'])
        with self.assertRaises(ValueError): checkout(home(pantry_enabled=True),{**p,'kitty':{**p['kitty'],'lines':['']}},TODAY,'Alex',preferences(data),'ua')
        self.assertEqual(kitty.from_receipt([{'cents':300}],['m'],200,'a',[])['extra'],{'m':200})
    def test_messages(self):
        data=home(); pay(data,spent(3000)); pay(data,{'action':'kitty_settle','from':'m','to':'a','cents':500},'um','m'); pay(data,{'action':'kitty_remind','day':10})
        jobs=kitty.notices(data,NOW,{'a':'x','m':'y'}); self.assertEqual([(x['to'],x['type']) for x in jobs],[('a','settled')]); self.assertEqual(kitty.notices(data,NOW,{'a':'x'}),[])
        jobs=kitty.notices(data,NOW.replace(hour=18),{'a':'x','m':'y'}); self.assertEqual([(x['to'],x['cents']) for x in jobs],[('m',500)]); self.assertEqual(kitty.notices(data,NOW.replace(hour=19),{'m':'y'}),[])
        self.assertIn('Alex',kitty.message(jobs[0],'de',lambda lang,de,en:de,lambda c:str(c),NAMES)[1])

class OwnFood(unittest.TestCase):
    def test_own_stock_is_not_for_everybody(self):
        data=home(); add=lambda **x:change_pantry(data,{'action':'pantry_add','unit':'piece','category':'dairy',**x},True,TODAY)
        add(name='Joghurt',quantity=1); add(name='Joghurt',quantity=4,owner='m'); totals=grouped_stock(data,TODAY); self.assertEqual(sorted(int(v) for v in totals.values()),[1,4]); self.assertEqual([x['stock_quantity'] for x in pantry_view(data,TODAY)],[1,4])
        with self.assertRaises(ValueError): add(name='Käse',quantity=1,owner='nobody')
        row=data['pantry'][1]; change_pantry(data,{'action':'pantry_edit','id':row['id'],'quantity':1,'minimum':2,'target':3,'warning':2,'auto_restock':True},True,TODAY); self.assertEqual(row['owner'],'m')
        self.assertEqual([(x['name'],x.get('for_person')) for x in data['shopping']],[('Joghurt','m')])
        change_pantry(data,{'action':'pantry_edit','id':row['id'],'owner':'','auto_restock':False},True,TODAY); self.assertNotIn('owner',row)
    def test_meals_do_not_use_somebody_elses_food(self):
        data=home(); data['recipes']=[{'id':'r','title':'Müsli','ingredients':'2 Stück Joghurt','yield':'1','text':'','images':[]}]; data['meals']=[{'id':'x','date':'2026-03-10','slot':'dinner','recipe_id':'r','title':'Müsli','servings':1}]
        change_pantry(data,{'action':'pantry_add','name':'Joghurt','quantity':5,'unit':'piece','owner':'m'},True,TODAY); self.assertEqual([x['missing'] for x in ingredient_report(data,date(2026,3,9))['items']],[2])
    def test_shopping_for_one_person(self):
        data=home(); change_shopping(data,{'action':'shopping_add_many','items':[{'name':'Milch'},{'name':'Milch','for_person':'m'},{'name':'Milch','for_person':'m'}]}); self.assertEqual([x.get('for_person','') for x in data['shopping']],['','m'])
        row=data['shopping'][1]; change_shopping(data,{'action':'shopping_edit','id':row['id'],'name':'Hafermilch','category':'dairy'}); self.assertEqual(row['for_person'],'m')
        change_shopping(data,{'action':'shopping_edit','id':row['id'],'name':'Hafermilch','category':'dairy','for_person':''}); self.assertNotIn('for_person',row)
        with self.assertRaises(ValueError): change_shopping(data,{'action':'shopping_add','name':'Tee','for_person':'zz'})

class Bookings(unittest.TestCase):
    def setUp(self):
        self.data=home(); self.go({'action':'booking_place_save','name':'Waschmaschine','icon':'laundry','max_hours':4}); self.place=self.data['bookings']['places'][0]['id']
    def go(self,payload,user='ua',who='a',admin=False,child=False,now=NOW): living.change_bookings(self.data,payload,now,user,NAMES.get(who,''),who,NAMES,admin,child)
    def book(self,start,end,**more):
        extra={k:more.pop(k) for k in ('user','who','admin','child') if k in more}; self.go({'action':'booking_add','place':self.place,'start':'2026-03-'+start,'end':'2026-03-'+end,**more},**extra)
    def test_nobody_gets_the_same_time(self):
        self.book('10T18:00','10T20:00'); self.book('10T20:00','10T21:00',user='um',who='m')
        with self.assertRaisesRegex(ValueError,'booking_taken:2026-03-10T18:00.*Alex'): self.book('10T19:00','10T19:30',user='um',who='m')
        for bad in (('10T18:00','10T17:00'),('10T09:00','10T10:00'),('11T08:00','11T13:00'),('11T08:00','11T8:30')):
            with self.assertRaises(ValueError): self.book(*bad)
    def test_series_all_or_nothing(self):
        self.book('24T18:00','24T19:00',user='um',who='m')
        with self.assertRaises(ValueError): self.book('10T18:00','10T19:00',weeks=4)
        self.assertEqual(len(self.data['bookings']['rows']),1); self.book('10T18:00','10T19:00',weeks=2); rows=self.data['bookings']['rows']; self.assertEqual(rows[0]['series'],rows[1]['series'])
        self.go({'action':'booking_delete','id':rows[0]['id'],'series':True}); self.assertEqual(len(self.data['bookings']['rows']),1)
    def test_rights(self):
        self.book('10T18:00','10T19:00'); rid=self.data['bookings']['rows'][0]['id']
        for action in ('booking_delete','booking_end'):
            with self.assertRaises(ValueError): self.go({'action':action,'id':rid},'um','m')
        with self.assertRaises(ValueError): self.go({'action':'booking_place_delete','id':self.place},'um','m')
        self.book('11T18:00','11T19:00',user='us',who='s',child=True,person='a',note='x'); view=living.bookings_view(self.data,NOW,'us','s',small=True); self.assertEqual([(x['name'],x['mine'],'note' in x) for x in view['rows']],[('Alex',False,False),('Sam',True,False)])
        self.go({'action':'booking_end','id':rid},now=NOW.replace(hour=18,minute=20)); self.assertEqual(self.data['bookings']['rows'][0]['end'],'2026-03-10T18:20')
    def test_reminder_once(self):
        self.book('10T13:00','10T14:00',remind=60); prefs=preferences(self.data); jobs=living.notices(self.data,NOW,{'a':'x'},prefs); self.assertEqual([x['type'] for x in jobs],['booking']); self.assertEqual(living.notices(self.data,NOW,{'a':'x'},prefs),[])
        self.assertEqual(living.message(jobs[0],'de',lambda l,de,en:de,str),('Waschmaschine','Du hast reserviert: 13:00 bis 14:00'))

class Polls(unittest.TestCase):
    def setUp(self): self.data=home()
    def go(self,payload,user='ua',who='a',admin=False,child=False,now=NOW): living.change_polls(self.data,payload,now,user,NAMES.get(who,''),who,NAMES,admin,child)
    def start(self,**more): self.go({'action':'poll_add','question':'Sofa kaufen?','options':['Ja','Nein'],**more}); return self.data['polls'][-1]
    def test_vote_change_and_result(self):
        poll=self.start(until='2026-03-11T20:00'); yes,no=(x['id'] for x in poll['options']); self.go({'action':'poll_vote','id':poll['id'],'options':[yes]},'um','m'); self.go({'action':'poll_vote','id':poll['id'],'options':[no]},'um','m'); self.go({'action':'poll_vote','id':poll['id'],'options':[no]})
        view=living.polls_view(self.data,NOW,'um','m')[0]; self.assertEqual([x['votes'] for x in view['options']],[0,2]); self.assertEqual(view['options'][1]['people'],['m','a']); self.assertFalse(view['can_edit'])
        for bad in ([yes,no],['zz'],'x',[yes,yes]):
            with self.assertRaises(ValueError): self.go({'action':'poll_vote','id':poll['id'],'options':bad})
        with self.assertRaises(ValueError): self.go({'action':'poll_vote','id':poll['id'],'options':[yes]},now=NOW+timedelta(days=2))
        with self.assertRaises(ValueError): self.go({'action':'poll_close','id':poll['id']},'um','m')
    def test_secret_stays_secret(self):
        poll=self.start(secret=True); self.go({'action':'poll_vote','id':poll['id'],'options':[poll['options'][0]['id']]},'um','m')
        for admin in (False,True): self.assertNotIn('people',living.polls_view(self.data,NOW,'ua','a',admin)[0]['options'][0])
        with self.assertRaises(ValueError): self.go({'action':'poll_edit','id':poll['id'],'question':'Sofa?','secret':False})
    def test_children_only_see_what_is_meant_for_them(self):
        self.start(kids=False); poll=self.start(); self.assertEqual(len(living.polls_view(self.data,NOW,'us','s',child=True)),1)
        with self.assertRaises(ValueError): self.go({'action':'poll_vote','id':self.data['polls'][0]['id'],'options':[]},'us','s',child=True)
        # A tablet for everybody says who is voting. Nobody votes secretly for somebody else.
        self.go({'action':'poll_vote','id':poll['id'],'options':[poll['options'][1]['id']],'voter':'m'},'tablet','',child=True); self.assertEqual(self.data['polls'][-1]['votes'],{'m':[poll['options'][1]['id']]})
        for bad in ('nobody','',None,['m']):
            with self.assertRaises(ValueError): self.go({'action':'poll_vote','id':poll['id'],'options':[],'voter':bad},'ua','a')
        self.go({'action':'poll_vote','id':poll['id'],'options':[],'voter':'m'},'ua','a'); self.assertEqual(self.data['polls'][-1]['votes'],{})
        self.go({'action':'poll_vote','id':poll['id'],'options':[poll['options'][0]['id']]},'us','s',child=True)
        self.assertNotIn('poll_add',access_policy.LIMITED_ACTIONS['child']); self.assertEqual(access_policy.LIMITED_ACTIONS['display'],frozenset())
    def test_open_question_and_messages(self):
        poll=self.start(open=True,until='2026-03-11T20:00'); self.go({'action':'poll_option','id':poll['id'],'text':'Später'},'um','m'); self.assertEqual(len(poll['options']),3)
        with self.assertRaises(ValueError): self.go({'action':'poll_option','id':poll['id'],'text':'ja'},'um','m')
        prefs=preferences(self.data); send=lambda now:[(x['to'],x['type']) for x in living.notices(self.data,now,{'a':'x','m':'y'},prefs)]
        self.assertEqual(send(NOW),[('m','poll')]); self.go({'action':'poll_vote','id':poll['id'],'options':[poll['options'][0]['id']]}); self.assertEqual(send(datetime(2026,3,11,18,0)),[('m','poll_last')]); self.assertEqual(send(datetime(2026,3,11,20,1)),[('a','poll_result'),('m','poll_result')]); self.assertEqual(send(datetime(2026,3,11,20,2)),[])

class Board(unittest.TestCase):
    def setUp(self): self.data=home()
    def go(self,payload,now=NOW): living.change_board(self.data,payload,now,'ua','Alex','a',NAMES)
    def test_password_only_when_asked(self):
        self.go({'action':'board_save','kind':'wifi','title':'WLAN','ssid':'Haus','password':'geheim!!'}); note=self.data['board']['notes'][0]; self.assertNotIn('geheim',str(living.board_view(self.data,TODAY))); self.assertEqual(living.board_view(self.data,TODAY,shared=True)['notes'],[])
        self.go({'action':'board_save','id':note['id'],'kind':'wifi','title':'WLAN oben','ssid':'Haus'}); self.assertEqual(living.board_secret(self.data,note['id']),{'ssid':'Haus','password':'geheim!!'})
        self.go({'action':'board_save','id':note['id'],'kind':'wifi','title':'WLAN','ssid':'Haus','everyone':True}); self.assertNotIn('ssid',living.board_view(self.data,TODAY,shared=True)['notes'][0])
    def test_only_real_links(self):
        for bad in ({'link':'javascript:alert(1)'},{'link':'ftp://x'},{'link':'https://a:b@x.de'},{'phone':'12<b>'},{'kind':'x'}):
            with self.assertRaises(ValueError): self.go({'action':'board_save','title':'Test',**bad})
    def test_meter(self):
        self.go({'action':'meter_save','name':'Strom','kind':'power','every':1}); rid=self.data['board']['meters'][0]['id']; read=lambda day,value,**x:self.go({'action':'meter_read','id':rid,'date':day,'value':value,**x})
        self.assertTrue(living.board_view(self.data,TODAY)['meters'][0]['due']); read('2026-02-08','1000,5'); read('2026-03-10','1090.5'); view=living.board_view(self.data,TODAY)['meters'][0]; self.assertEqual((view['readings'][0]['used'],view['readings'][0]['per_day'],view['due']),(90.0,3.0,False))
        for bad in (('2026-03-01','900'),('2026-02-01','1001'),('2026-03-11','1100'),('2026-03-09','x')):
            with self.assertRaises(ValueError): read(*bad)
        read('2026-03-10','3',replaced=True); self.assertIsNone(living.board_view(self.data,TODAY)['meters'][0]['readings'][0]['used'])

class Moves(unittest.TestCase):
    def task(self,**x): return {'id':'t','name':'Bad putzen','days':[2],'count':1,'minutes':30,'fixed':'m','mode':'weekly','every':1,'monthday':1,'anchor':'2026-03-09',**x}
    def test_move_in_joins_plan_and_costs(self):
        data=home(); pay(data,{**spent(90000),'action':'kitty_repeat_save','title':'Miete','every':'month','next':'2026-04-01'}); repeat=data['kitty']['repeats'][0]
        moves.change_moves(data,{'action':'move_in','name':'Kim','date':'2026-03-10','repeats':[repeat['id']],'deposit':{'cents':50000,'paid_on':'2026-03-01'}},NOW,configure); new=data['people'][-1]
        self.assertEqual((new['name'],repeat['people'][new['id']]),('Kim',1)); self.assertEqual(moves.moves_view(data,'a')['deposits'],[]); self.assertEqual(moves.moves_view(data,new['id'])['deposits'][0]['cents'],50000)
        with self.assertRaises(ValueError): moves.change_moves(data,{'action':'move_in','name':'kim'},NOW,configure)
    def test_move_out_hands_everything_over(self):
        data=home(); configure(data,data['people'],[self.task()],TODAY); pay(data,spent(3000)); pay(data,{**spent(90000),'action':'kitty_repeat_save','title':'Miete','every':'month','next':'2026-04-01'}); pay(data,{**spent(3000,payer='m'),'action':'kitty_repeat_save','title':'Internet','every':'month','next':'2026-04-01'})
        change_pantry(data,{'action':'pantry_add','name':'Käse','quantity':1,'owner':'m'},True,TODAY); change_shopping(data,{'action':'shopping_add','name':'Tee','for_person':'m'})
        living.change_bookings(data,{'action':'booking_place_save','name':'Bad'},NOW,'um','Mia','m',NAMES); living.change_bookings(data,{'action':'booking_add','place':data['bookings']['places'][0]['id'],'start':'2026-03-12T10:00','end':'2026-03-12T11:00'},NOW,'um','Mia','m',NAMES)
        moves.change_moves(data,{'action':'deposit_save','person':'m','cents':40000},NOW,configure); go={'action':'move_out','person':'m','confirmation':'MOVE_OUT','tasks':{'t':'s'},'deposit':{'cents':40000}}
        for bad in ({**go,'confirmation':''},go,{**go,'open_balance':True,'tasks':{'t':'x'}},{**go,'person':'x'}):
            with self.assertRaises(ValueError): moves.change_moves(deepcopy(data),bad,NOW,configure)
        moves.change_moves(data,{**go,'open_balance':True},NOW,configure)
        self.assertEqual([x['id'] for x in data['people']],['a','s']); self.assertEqual(data['tasks'][0]['fixed'],'s'); self.assertNotIn('owner',data['pantry'][0]); self.assertEqual(data['shopping'],[]); self.assertEqual(data['bookings']['rows'],[])
        rent,net=data['kitty']['repeats']; self.assertEqual((set(rent['people']),rent['paused'],net['paused']),({'a','s'},False,True)); view=kitty.kitty_view(data,TODAY,'ua','a'); self.assertEqual((view['former'],view['balances']['m']),({'m':'Mia'},-1000)); self.assertEqual(data['moves']['deposits']['m']['returned'],40000)
        pay(data,{'action':'kitty_settle','from':'m','to':'a','cents':1000}); self.assertNotIn('m',kitty.balances(data['kitty']))
    def test_blocked_account_loses_every_device(self):
        policy=access_policy.initial_policy(); policy['devices']['d']={'user_id':'u','status':'approved','credential_hash':'x'}; access_policy.shut_out(policy,'u'); self.assertEqual((policy['profiles']['u']['role'],policy['devices']['d']['status'],policy['devices']['d']['credential_hash']),('blocked','revoked',''))

class Household(unittest.TestCase):
    def test_restricted_roles_never_see_money(self):
        data=home(); pay(data,spent(1000)); living.change_board(data,{'action':'board_save','title':'Intern','text':'nur Erwachsene'},NOW,'ua','Alex','a',NAMES)
        for role in ('child','guest','kiosk','display'):
            view=access_policy.restricted_snapshot(data,TODAY,{**access_policy.profile_for({'profiles':{'u':{'role':role,'guest_until':'2099-01-01T00:00:00+00:00'}}},type('U',(),{'id':'u','is_active':True,'is_admin':False,'system_generated':False})())},'s',NOW,'u'); self.assertNotIn('kitty',view); self.assertNotIn('moves',view); self.assertNotIn('nur Erwachsene',str(view))
        for action in (*kitty.ACTIONS,*moves.ACTIONS): self.assertFalse(any(action in x for x in access_policy.LIMITED_ACTIONS.values()))
        self.assertFalse(set(moves.ACTIONS)&access_policy.SHARED_ACTIONS); self.assertEqual(set(living.CHILD_ACTIONS),{x for x in living.ACTIONS if x in access_policy.LIMITED_ACTIONS['child']})
    def test_backup_brings_everything_back(self):
        data=home(); pay(data,spent(1000)); pay(data,{'action':'kitty_settle','from':'m','to':'a','cents':100}); pay(data,{**spent(5),'action':'kitty_repeat_save','title':'Netz','next':'2026-04-01'}); kitty.leave(data['kitty'],'zz','Weg')
        for run,payload in ((living.change_bookings,{'action':'booking_place_save','name':'Bad'}),(living.change_polls,{'action':'poll_add','question':'Q?','options':['1','2']}),(living.change_board,{'action':'board_save','kind':'wifi','title':'WLAN','password':'x'}),(living.change_board,{'action':'meter_save','name':'Gas','kind':'gas'})): run(data,payload,NOW,'ua','Alex','a',NAMES)
        living.change_board(data,{'action':'meter_read','id':data['board']['meters'][0]['id'],'value':'3,2'},NOW,'ua','Alex','a',NAMES); moves.change_moves(data,{'action':'deposit_save','person':'a','cents':100},NOW,configure)
        out=backup.validated(backup.export_data(data,'all'),'all',initial(),TODAY)
        self.assertEqual(kitty.balances(out['kitty']),kitty.balances(data['kitty'])); self.assertEqual(out['board'],data['board']); self.assertEqual(out['bookings'],data['bookings']); self.assertEqual(out['moves'],data['moves']); self.assertEqual(out['polls'][0]['options'],data['polls'][0]['options'])
    def test_settings_stay_readable_for_091(self):
        prefs=clean_preferences({'household_type':'flat','wall_layout':{'order':['meals','booking','timetable','polls']},'wall_options':{'home_cards':{'board':['person.a'],'meals':['person.a']}}}); self.assertNotIn('booking',str(without_092(prefs['wall_layout']))); self.assertEqual(prefs['wall_layout']['order'],['meals']); self.assertEqual(prefs['wall_options'],{'home_cards':{'meals':['person.a']}})
        back=preferences({'settings':prefs}); self.assertEqual(back['wall_layout']['order'],['meals','booking','timetable','polls']); self.assertEqual(set(back['wall_options']['home_cards']),{'board','meals'}); self.assertEqual(back['household_type'],'flat')
        self.assertEqual(clean_preferences(back)['wall_new'],prefs['wall_new'])
        with self.assertRaises(ValueError): clean_preferences({'household_type':'x'})
        alone=preferences({'settings':clean_preferences({'household_type':'single','welcome':True})}); self.assertEqual((alone['household_type'],alone['welcome']),('single',True)); self.assertFalse(preferences({'settings':{}})['welcome'])
        with self.assertRaises(ValueError): clean_preferences({'welcome':'yes'})

class SharedStock(unittest.TestCase):
    def test_own_food_stays_out_of_shared_numbers(self):
        from flat_tests.metrics import metrics
        from flat_tests.tomorrow import expiring
        data=home(pantry_enabled=True,recipes_enabled=True)
        change_pantry(data,{'action':'pantry_add','name':'Joghurt','quantity':1,'unit':'piece','category':'dairy','minimum':3,'expiry':'2026-03-11','owner':'s'},TODAY)
        self.assertEqual((expiring(data,TODAY,TODAY),metrics(data,TODAY)['low_stock']),([],0))
        data['pantry'][0].pop('owner'); self.assertEqual(metrics(data,TODAY)['low_stock'],1); self.assertEqual([x['name'] for x in expiring(data,TODAY,TODAY)],['Joghurt'])


class Example(unittest.TestCase):
    def test_browser_example_matches_the_server(self):
        import json,os
        from flat_tests import planner
        sys.path.insert(0,str(Path(__file__).parent)); from flat_example import build
        path=Path(__file__).parent/'fixtures'/'flat-example.json'; made=json.loads(json.dumps({lang:build(lang=='de',kitty,living,moves,planner) for lang in ('de','en')}))
        if os.environ.get('ALLTAGSHUB_EXAMPLE')=='1': path.write_text(json.dumps(made,separators=(',',':'),sort_keys=True,ensure_ascii=False)+'\n',encoding='utf8')
        self.assertEqual(json.loads(path.read_text(encoding='utf8')),made)


if __name__=='__main__': unittest.main()
