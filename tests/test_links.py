"""Connected households: keys, invitations, shares, outages, help, messages and the shared care plan."""
from copy import deepcopy
from datetime import datetime,timedelta,timezone
from pathlib import Path
from zoneinfo import ZoneInfo
import sys, types, unittest
sys.path.insert(0,str(Path(__file__).resolve().parent))

pkg=types.ModuleType('links_tests')
pkg.__path__=[str(Path(__file__).resolve().parents[1]/'custom_components'/'haushalt_planer')]
sys.modules[pkg.__name__]=pkg
from links_tests import care,link_crypto as c,link_lists as g,links as l,message_media as media,messages as m,stays as s

BERLIN=ZoneInfo('Europe/Berlin')
NOW=datetime(2026,12,21,9,0,tzinfo=BERLIN)  # a Monday
later=lambda **x:NOW+timedelta(**x)


class Keys(unittest.TestCase):
    def setUp(self): self.a,self.A=c.new_key(); self.b,self.B=c.new_key()
    def pair(self):
        hello,e=c.client_hello(self.a,self.B); welcome,host=c.server_welcome(self.b,self.A,hello)
        return c.client_session(self.a,self.B,hello,e,welcome),host

    def test_session_both_ways_and_no_replay(self):
        guest,host=self.pair(); frame=guest.seal({'t':'x','v':'Grüße'})
        self.assertEqual(host.open(frame)['v'],'Grüße'); self.assertEqual(guest.open(host.seal({'t':'y'})),{'t':'y'})
        self.assertRaises(c.LinkError,host.open,frame)                       # the same frame again
        self.assertNotIn('Gr'.encode(),frame)
        one,two=guest.seal({'t':'1'}),guest.seal({'t':'2'}); self.assertRaises(c.LinkError,host.open,two)
        self.assertRaises(c.LinkError,guest.open,guest.seal({'t':'z'}))      # sent back to its author
        # Every connection has fresh keys: a recording is useless on the next one.
        self.assertRaises(c.LinkError,self.pair()[1].open,one)

    def test_strangers_get_no_session(self):
        x,X=c.new_key(); hello,e=c.client_hello(x,self.B)
        self.assertRaises(c.LinkError,c.server_welcome,self.b,self.A,hello)
        hello,e=c.client_hello(self.a,self.B); fake,_=c.server_welcome(self.b,self.A,hello)
        for change in ({'e':X},{'n':'0'*64},{'m':'0'*64},{'e':'xx'}): self.assertRaises(c.LinkError,c.client_session,self.a,self.B,hello,e,{**fake,**change})
        for change in ({'e':X},{'n':'0'*64},{'link':'1'*32},{'m':None}): self.assertRaises(c.LinkError,c.server_welcome,self.b,self.A,{**hello,**change})
        self.assertRaises(c.LinkError,c.server_welcome,self.b,self.A,{**hello,'e':'0'*64,'m':hello['m']})

    def test_oversized_and_broken_frames(self):
        guest,host=self.pair(); self.assertRaises(c.LinkError,guest.seal,{'t':'x','v':'a'*(c.MAX_FRAME+1)})
        for bad in (b'',b'abc','text',b'0'*(c.MAX_FRAME+17)): self.assertRaises(c.LinkError,host.open,bad)

    def test_invitation(self):
        now=datetime.now(timezone.utc); invites=l.Invites(); row=invites.make(now,'Berg','https://a.example')
        found=c.unpack_invite('Hallo!\n'+c.pack_invite(row['url'],row['code'],row['public'])+'\nBis bald'); self.assertEqual((found['url'],found['code']),('https://a.example',row['code']))
        typed=c.clean_code(c.show_code(row['code']).lower().replace('-',' ')); key=c.code_key(typed); request=c.join_request(key,self.A,'Tal')
        self.assertIsNone(invites.match({**request,'name':'Other'},now)); self.assertEqual(row['fails'],1)
        hit=invites.match(request,now); self.assertEqual(hit['id'],row['id']); self.assertIsNone(invites.match(request,now))  # only once
        answer=c.join_answer(hit['key'],request,hit['public'],'Berg'); self.assertEqual(c.check_answer(key,request,answer,found['mark'])['name'],'Berg')
        self.assertRaises(c.LinkError,c.check_answer,key,request,{**answer,'pub':self.B},found['mark']); self.assertRaises(c.LinkError,c.check_answer,key,request,answer,'0'*24)
        self.assertEqual(c.compare_number(self.A,self.B),c.compare_number(self.B,self.A))

    def test_invitation_ends_after_time_or_tries(self):
        now=datetime.now(timezone.utc); invites=l.Invites(); row=invites.make(now,'Berg','https://a.example'); good=c.join_request(row['key'],self.A,'Tal'); bad=c.join_request(b'0'*32,self.A,'Tal')
        self.assertIsNone(invites.match(good,now+timedelta(minutes=16)))
        row=invites.make(now,'Berg','https://a.example'); good=c.join_request(row['key'],self.A,'Tal')
        for _ in range(5): self.assertIsNone(invites.match(bad,now))
        self.assertIsNone(invites.match(good,now))
        for junk in (None,{},[],{'pub':1}): self.assertIsNone(invites.match(junk,now))

    def test_addresses(self):
        self.assertEqual(l.clean_url('abc.ui.nabu.casa/lovelace/0?x=1'),'https://abc.ui.nabu.casa'); self.assertEqual(l.clean_url('https://Haus.Example:8123/'),'https://haus.example:8123')
        for bad in ('','http://a.example','https://u:p@a.example','ftp://a.example','https://a b','https://','javascript:alert(1)',None,'https://a.example:99999'): self.assertRaises(ValueError,l.clean_url,bad)
        self.assertEqual(l.clean_url('http://100.64.1.2:8123',True),'http://100.64.1.2:8123')
        for ip in ('127.0.0.1','::1','169.254.169.254','0.0.0.0','224.0.0.1','::ffff:127.0.0.1','fe80::1'): self.assertFalse(l.address_ok(ip,True) or l.address_ok(ip,False),ip)
        for ip in ('192.168.1.2','10.0.0.1','100.64.1.2','fd00::1'): self.assertTrue(l.address_ok(ip,True),ip); self.assertFalse(l.address_ok(ip,False),ip)
        self.assertTrue(l.address_ok('8.8.8.8',False)); self.assertFalse(l.address_ok('x',True))


def homes():
    """Two stores that know each other. Alex lives in one, Opa in the other. Mia is a child without a say."""
    a,A=c.new_key(); b,B=c.new_key(); one,two=l.initial(),l.initial()
    x=l.add_link(one,'host','',False,a,B,'Berg','Tal',NOW); y=l.add_link(two,'guest','https://berg.example',False,b,A,'Tal','Berg',NOW)
    for link in (x,y): link['me_ok']=link['peer_ok']=True; l.settle(link); link['last']=l.stamp(NOW)
    l.set_member(x,'alex',True,'alex',['alex','kim'],{'alex':'Alex','kim':'Kim','mia':'Mia'}); l.set_member(y,'opa',True,'opa',['opa'],{'opa':'Opa'})
    x['peers']=[{'id':y['members']['opa']['id'],'name':'Opa','child':False}]; y['peers']=[{'id':x['members']['alex']['id'],'name':'Alex','child':False}]
    return one,two,x,y


def medicine(owner='user-opa',person='opa',**extra):
    store=care.initial(); row=care.save(store,{'medicine':{'person':person,'name':'Ramipril','dose':'5 mg','times':['08:00','20:00'],'stock':6,'refill_days':7,**extra}},owner,person,[person,'x'],datetime(2026,12,20,6,0,tzinfo=BERLIN))
    return store,row


class Sharing(unittest.TestCase):
    def setUp(self):
        self.one,self.two,self.x,self.y=homes(); self.alex=self.x['members']['alex']['id']; self.store,self.med=medicine()
    def share(self,**options): return l.save_share(self.y,{'kind':'care','person':'opa','to':[self.alex],'options':options},'','user-opa','opa','Opa',NOW)
    def deliver(self,now=NOW,n=None):
        self.y['sent']+=1; self.x['last']=l.stamp(now)
        return l.take_shares(self.x,{'rows':l.outgoing(self.y,self.store,{'opa':'Opa'},now),'n':n or self.y['sent']},now)
    def seen(self,now=NOW,online=True): return l.view(self.one,self.x,'user-alex','alex',['alex'],{'alex':'Alex'},now,online,False)['inbox']

    def test_only_the_same_connection_is_named_the_same(self): self.assertEqual(self.x['id'],self.y['id']); self.assertEqual(self.x['number'],self.y['number'])

    def test_nothing_is_shared_by_itself(self):
        self.assertEqual(l.outgoing(self.y,self.store,{},NOW),[])
        self.assertRaises(ValueError,l.save_share,self.y,{'kind':'care','person':'opa','to':[],'options':{}},'','user-opa','opa','Opa',NOW)
        self.assertRaises(ValueError,l.save_share,self.y,{'kind':'care','person':'opa','to':['0'*16],'options':{}},'','user-opa','opa','Opa',NOW)

    def test_names_go_along_and_can_be_left_out(self):
        share=self.share(); self.deliver(); row=self.seen()[0]; self.assertEqual((row['name'],row['meds'][0]['name'],row['meds'][0]['dose']),('Opa','Ramipril','5 mg')); self.assertNotIn('left',row['meds'][0])
        l.save_share(self.y,{'to':[self.alex],'options':{'names':False,'stock':True}},share['id'],'user-opa','opa','Opa',NOW); rows=l.outgoing(self.y,self.store,{'opa':'Opa'},NOW)
        self.assertNotIn('Ramipril',str(rows)); self.deliver(); self.assertEqual(self.seen()[0]['meds'][0]['left'],3)

    def test_single_medicines(self):
        second=care.save(self.store,{'medicine':{'person':'opa','name':'Secret','times':['08:00']}},'user-opa','opa',['opa'],NOW-timedelta(days=1))
        self.share(all=False,ids=[self.med['id']]); self.assertNotIn('Secret',str(l.outgoing(self.y,self.store,{},NOW))); self.assertTrue(second)
        self.assertRaises(ValueError,l.clean_share,{'kind':'care','person':'opa','to':[self.alex],'options':{'all':False}},self.y)

    def test_carers_cannot_pass_on_what_is_not_theirs(self):
        store,_=medicine(owner='user-other',person='opa'); share={**self.share(),'own':False}
        self.assertEqual(l.shared_medicines(store,share),[]); self.assertEqual(len(l.shared_medicines(store,{**share,'own':True})),1)

    def test_states(self):
        self.share(); self.deliver(); self.assertEqual([d['state'] for d in self.seen()[0]['doses'] if d['day']=='2026-12-21'],['open','next'])
        care.take(self.store,self.med['id'],{'slot':'2026-12-21T08:00'},'user-opa','opa','Opa',later(minutes=5)); self.deliver(later(minutes=5)); row=[d for d in self.seen(later(minutes=5))[0]['doses'] if d['day']=='2026-12-21'][0]
        self.assertEqual((row['state'],row['clock']),('taken','09:05'))

    def test_an_outage_is_unknown_and_never_open(self):
        self.share(); self.deliver(); evening=later(hours=12)  # 21:00, the line has been down since 9:00
        states={d['time']:d['state'] for d in self.seen(evening,False)[0]['doses'] if d['day']=='2026-12-21'}; self.assertEqual(states,{'08:00':'open','20:00':'unknown'})
        services={'alex':'mobile_app_alex'}; jobs=l.due_messages(self.one,evening,set(),services); self.assertIn('lost',[j['type'] for j in jobs]); self.assertNotIn('20:00',[j['time'] for j in jobs])
        self.assertNotIn('lost',[j['type'] for j in l.due_messages(self.one,evening+timedelta(minutes=5),set(),services)])
        for job in jobs: self.assertNotIn('Ramipril',' '.join(l.wording(job,'de',lambda lang,de,en:de)))

    def test_no_word_about_an_outage_in_which_nothing_was_due(self):
        self.share(); self.deliver(later(hours=0)); self.assertEqual([j for j in l.due_messages(self.one,later(hours=5),set(),{'alex':'a'}) if j['type']=='lost'],[])

    def test_open_dose_rings_once_after_the_chosen_time(self):
        self.share(); self.deliver(); on={self.x['id']}; services={'alex':'a'}
        l.set_tell(self.x,self.seen()[0]['id'],'alex',{**l.TELL,'open':120}); self.assertEqual(l.due_messages(self.one,later(minutes=30),on,services),[])
        self.assertEqual([j['type'] for j in l.due_messages(self.one,later(minutes=60),on,services)],['open']); self.assertEqual(l.due_messages(self.one,later(minutes=61),on,services),[])
        self.assertRaises(ValueError,l.set_tell,self.x,self.seen()[0]['id'],'kim',l.TELL)

    def test_old_pictures_do_not_win(self):
        self.share(); self.deliver(n=5); self.assertFalse(self.deliver(n=4)); self.assertFalse(self.deliver(n=5)); self.assertTrue(self.deliver(n=6))

    def test_pause_and_end(self):
        share=self.share(); self.deliver(); l.pause_share(self.y,share,'hour','Opa',NOW); self.assertNotIn('Ramipril',str(l.outgoing(self.y,self.store,{},NOW))); self.deliver(); self.assertEqual(self.seen()[0]['state'],'paused')
        self.assertIn('Ramipril',str(l.outgoing(self.y,self.store,{},later(minutes=61))))
        l.end_share(self.y,share,'Opa',NOW); self.deliver(); self.assertEqual(self.seen(),[]); self.assertNotIn('Ramipril',str(self.one))
        self.assertEqual([x['what'] for x in self.y['log']],['started','paused','ended'])

    def test_only_named_people_see_it(self):
        self.share(); self.deliver(); self.assertEqual(l.view(self.one,self.x,'user-kim','kim',['alex','kim'],{'alex':'Alex','kim':'Kim'},NOW,True,True)['inbox'],[])
        # Whoever stops taking part sees nothing any more, whatever still arrives.
        l.set_member(self.x,'alex',False,'alex',['alex'],{'alex':'Alex'}); self.assertEqual(self.seen(),[])

    def test_adults_decide_for_themselves(self):
        names={'alex':'Alex','kim':'Kim','mia':'Mia'}; self.assertRaises(ValueError,l.set_member,self.x,'kim',True,'alex',['alex','kim'],names); l.set_member(self.x,'mia',True,'alex',['alex','kim'],names); self.assertTrue(self.x['members']['mia']['child'])

    def test_disconnect_needs_nobody_and_takes_everything_along(self):
        self.share(); self.deliver(); self.one['calls']['1'*24]={'link':self.x['id']}
        l.end(self.one,self.x,NOW); self.assertNotIn('Ramipril',str(self.one)); self.assertNotIn('Opa',str(self.one)); self.assertEqual(self.one['calls'],{}); self.assertTrue(self.x['key'])
        l.forget(self.two,self.y,NOW); self.assertEqual(self.two['links'],{}); self.assertEqual(self.two['notes'][0]['name'],'Berg')

    def test_junk_from_the_other_side(self):
        rows=[None,{},{'id':'x'},{'id':'a'*24,'kind':'care','state':'ok','to':[self.alex],'name':'O'*500,'data':{'meds':[{'id':'b'*32,'name':'N'*999,'left':-4},5],'doses':[{'m':'b'*32,'due':'soon'},{'m':'zz'},{'m':'b'*32,'due':l.stamp(NOW),'day':'2026-12-21','time':'<b>','status':'open'}]}}]
        self.assertTrue(l.take_shares(self.x,{'n':9,'rows':rows},NOW)); row=self.seen()[0]; self.assertEqual((len(row['name']),len(row['meds'][0]['name']),row['doses']),(60,80,[]))
        for bad in ({'n':0,'rows':[]},{'n':'1','rows':[]},{'n':99,'rows':5}): self.assertRaises(ValueError,l.take_shares,self.x,bad,NOW)
        l.take_info(self.x,{'people':[{'id':'../x','name':'x'},{'id':'c'*16,'name':' '}],'caps':5,'now':'x'},NOW); self.assertEqual(self.x['peers'],[])

    def test_summer_time_and_other_zones(self):
        tokyo=ZoneInfo('Asia/Tokyo'); store,_=medicine(); now=datetime(2027,3,27,12,0,tzinfo=BERLIN); share={'owner':'user-opa','own':True,'person':'opa','options':{'all':True,'ids':[],'names':True,'doses':True,'stock':False,'nudge':True}}
        due=[d['due'] for d in l.care_state(store,share,now)['doses'] if d['time']=='08:00']; self.assertEqual(due,['2027-03-26T07:00:00+00:00','2027-03-27T07:00:00+00:00','2027-03-28T06:00:00+00:00'])
        self.assertEqual(l.care_state(store,share,now.astimezone(tokyo))['doses'][0]['due'][-6:],'+00:00')

    def test_queue(self):
        rid=l.enqueue(self.x,{'t':'msg','id':'1'},NOW,60); self.assertTrue(l.first_time(self.y,rid)); self.assertFalse(l.first_time(self.y,rid))
        self.assertEqual(len(l.confirm(self.x,[rid,'x'])),1); self.assertEqual(self.x['outbox'],[]); l.enqueue(self.x,{'t':'a'},NOW,60); self.assertEqual(l.expire(self.x,later(minutes=59)),[]); self.assertEqual(len(l.expire(self.x,later(minutes=60))),1)

    def test_nudge(self):
        self.share(); self.deliver(); sid=self.seen()[0]['id']; l.nudge(self.x,sid,'alex','Alex',NOW); self.assertRaises(ValueError,l.nudge,self.x,sid,'alex','Alex',later(minutes=1))
        self.assertEqual(l.take_nudge(self.y,self.x['outbox'][0]['m'],NOW),{'person':'opa','name':'Alex'}); self.assertEqual(len(l.nudges_for(self.two,'opa',later(minutes=59))),1); self.assertEqual(l.nudges_for(self.two,'opa',later(minutes=61)),[])
        share=next(iter(self.y['shares'].values())); share['options']['nudge']=False; self.assertIsNone(l.take_nudge(self.y,self.x['outbox'][0]['m'],NOW))


class Help(unittest.TestCase):
    def setUp(self):
        self.one,self.two,self.x,self.y=homes(); self.care=care.initial(); self.alex=self.x['members']['alex']['id']
        l.save_share(self.y,{'kind':'help','person':'opa','to':[self.alex]},'','user-opa','opa','Opa',NOW); l.take_shares(self.x,{'n':1,'rows':l.outgoing(self.y,self.care,{'opa':'Opa'},NOW,callers={'opa'})},NOW)
    def call(self,now=NOW):
        row=care.ask_help(self.care,'opa',now,{'opa'}); row['far']=l.send_help(self.two,'opa',row['token'],'Opa',now); return row

    def test_round_trip(self):
        row=self.call(); self.assertEqual(row['far'][0]['state'],'wait'); call=l.take_help(self.one,self.x,self.y['outbox'][0]['m'],NOW); self.assertEqual((call['name'],call['to']),('Opa',['alex']))
        self.assertIsNone(l.take_help(self.one,self.x,self.y['outbox'][0]['m'],NOW))  # twice counts once
        care.far_help(self.care,row['token'],self.y['id'],'got',['Alex']); self.assertEqual(care.help_view(self.care,'opa',NOW)['far'][0],{'name':'Berg','state':'got','to':['Alex']})
        self.assertIsNone(l.answer_far(self.one,call['token'],'coming','kim','Kim',NOW)); self.assertIsNone(l.answer_far(self.one,'x','coming','alex','Alex',NOW))
        l.answer_far(self.one,call['token'],'calling','alex','Alex',NOW); answer=self.x['outbox'][0]['m']; self.assertEqual((answer['name'],answer['kind']),('Alex','calling'))
        care.far_help(self.care,answer['call'],self.y['id'],coming='Alex (Berg)',kind='calling'); self.assertEqual(care.ringing(self.care,NOW),[]); self.assertEqual(care.help_view(self.care,'opa',NOW)['kind'],'calling')

    def test_repeats_once_and_expires(self):
        self.call(); call=l.take_help(self.one,self.x,self.y['outbox'][0]['m'],NOW); self.assertEqual(l.repeats(self.one,later(minutes=4)),[]); self.assertEqual(len(l.repeats(self.one,later(minutes=5))),1); self.assertEqual(l.repeats(self.one,later(minutes=6)),[])
        self.assertFalse(l.call_active(call,later(minutes=31))); self.assertIsNone(l.answer_far(self.one,call['token'],'coming','alex','Alex',later(minutes=31))); self.assertEqual(len(l.expire(self.y,later(minutes=30))),1)

    def test_all_well_again(self):
        row=self.call(); l.take_help(self.one,self.x,self.y['outbox'][0]['m'],NOW); l.tell_help(self.two,'opa',row['token'],NOW,over=True); call=l.take_help_state(self.one,self.x,self.y['outbox'][1]['m']); self.assertFalse(l.call_active(call,NOW))

    def test_late_call_with_a_wrong_clock(self):
        self.call(); self.x['info']['skew']=3600; message={**self.y['outbox'][0]['m'],'at':l.stamp(later(minutes=60))}; call=l.take_help(self.one,self.x,message,later(minutes=10)); self.assertEqual(call['at'],l.stamp(NOW)); self.assertTrue(l.call_view(call,later(minutes=10))['late'])

    def test_real_buttons(self):
        for args,want in ((('event.a','unknown','2026'),True),(('event.a','unavailable','2026'),False),(('button.a','1','2'),True),(('binary_sensor.a','off','on'),True),(('binary_sensor.a','on','off'),False),(('binary_sensor.a','unavailable','on'),False),(('binary_sensor.a',None,'on'),False),(('event.a','1','unavailable'),False)): self.assertEqual(care.pressed(*args),want,args)
        people=['opa','alex']; care.save_alarm(self.care,{'run':['script.ring'],'buttons':{'opa':{'entities':['event.bed'],'contacts':['alex']}}},people); self.assertEqual(care.contacts(self.care,'opa'),['alex']); self.assertEqual(care.callers(self.care),{'opa'})
        self.assertRaises(ValueError,care.save_alarm,self.care,{'run':['lock.door']},people); self.assertRaises(ValueError,care.save_alarm,self.care,{'buttons':{'opa':{'entities':['event.bed']}}},people); care.save_alarm(self.care,{'buttons':{'opa':{'entities':['event.bed']}}},people,{'opa'})
        self.assertRaises(ValueError,care.ask_help,care.initial(),'opa',NOW)


class Chat(unittest.TestCase):
    NAMES={'alex':'Alex','kim':'Kim','mia':'Mia'}
    def setUp(self): self.store=m.initial(); self.links={'L':{'members':['alex'],'peers':{'f'*16:'Opa'}}}; self.sync()
    def sync(self,people=('alex','kim'),links=None): m.sync(self.store,list(people),self.NAMES,self.links if links is None else links)
    def say(self,room,who,text,now=NOW,reply=''): return m.send(self.store['rooms'][room],who,self.NAMES[who],text,reply,now)
    def rows(self,room,who): return m.rows_view(self.store,m.find(self.store,room,who),who,self.NAMES,{'L':{'f'*16:'Opa'}})['rows']

    def test_rooms(self):
        self.assertEqual(set(self.store['rooms']),{'home','l-L'}); self.assertRaises(ValueError,m.find,self.store,'l-L','kim'); self.assertRaises(ValueError,m.find,self.store,'home','')
        room=m.start(self.store,{'people':['kim']},'alex',['alex','kim'],{}); self.assertIs(m.start(self.store,{'people':['alex']},'kim',['alex','kim'],{}),room); self.assertRaises(ValueError,m.find,self.store,room['id'],'mia')
        self.assertRaises(ValueError,m.start,self.store,{'people':['kim','mia']},'alex',['alex','kim','mia'],{}); self.assertRaises(ValueError,m.start,self.store,{'link':'L','peer':'f'*16},'kim',['alex','kim'],self.links)
        pair=m.start(self.store,{'link':'L','peer':'f'*16},'alex',['alex'],self.links); self.assertEqual(m.title(pair,'alex',self.NAMES,{'L':'Tal'},{'L':{'f'*16:'Opa'}}),'Opa')
        self.sync(links={}); self.assertEqual({x['kind'] for x in self.store['rooms'].values()},{'home','direct'})

    def test_a_missing_account_at_startup_costs_nothing(self):
        self.say('home','kim','Hallo'); self.sync(people=()); m.clear(self.store['rooms']['home'],'alex',False); self.assertEqual(len(self.rows('home','kim')),1)

    def test_unread_clear_and_delete(self):
        row=self.say('home','alex','Eins'); self.assertEqual(m.unread(self.store['rooms']['home'],'kim'),1); self.assertEqual(m.unread(self.store['rooms']['home'],'alex'),0)
        m.seen(self.store['rooms']['home'],'kim',row['id']); self.assertEqual(m.unread(self.store['rooms']['home'],'kim'),0); self.assertEqual(self.rows('home','alex')[0]['read'],[]); m.save_prefs(self.store,'kim',{'receipts':True}); self.assertEqual(self.rows('home','alex')[0]['read'],['Kim'])
        self.assertRaises(ValueError,m.delete,self.store['rooms']['home'],row['id'],'kim'); answer=self.say('home','kim','Zwei',later(minutes=1),row['id']); m.clear(self.store['rooms']['home'],'kim',False); self.assertEqual(self.rows('home','kim'),[]); self.assertEqual(len(self.rows('home','alex')),2)
        m.delete(self.store['rooms']['home'],row['id'],'alex'); shown=self.rows('home','alex'); self.assertEqual((shown[0]['text'],shown[0]['gone'],shown[1]['reply']['gone']),('',True,True)); m.clear(self.store['rooms']['home'],'alex',False); self.assertEqual(self.store['rooms']['home']['rows'],[]); self.assertTrue(answer)

    def test_clear_mine_for_everybody(self):
        self.say('home','alex','Geheim'); self.say('home','kim','Bleibt',later(minutes=1)); self.assertEqual(len(m.clear(self.store['rooms']['home'],'alex',True)),1); self.assertNotIn('Geheim',str(self.store)); self.assertIn('Bleibt',str(self.store))

    def test_limits_and_age(self):
        for bad in ('','  \n',None,'x'*2001): self.assertRaises(ValueError,self.say,'home','alex',bad)
        for _ in range(30): self.say('home','alex','x')
        self.assertRaises(ValueError,self.say,'home','alex','x'); self.say('home','kim','x'); m.prune_room(self.store['rooms']['home'],later(days=89)); self.assertEqual(len(self.store['rooms']['home']['rows']),31); m.prune_room(self.store['rooms']['home'],later(days=91)); self.assertEqual(self.store['rooms']['home']['rows'],[])

    def test_from_another_home(self):
        room=self.store['rooms']['l-L']; good={'id':'a'*24,'at':m.stamp(NOW),'text':'Hallo'}; self.assertTrue(m.receive(room,good,'f'*16,'Opa',0,NOW)); self.assertIsNone(m.receive(room,good,'f'*16,'Opa',0,NOW)); self.assertRaises(ValueError,m.receive,room,{**good,'id':'b'*24,'text':'x'*3000},'f'*16,'Opa',0,NOW)
        # Two hours late: it keeps its time as a note but shows up as new.
        m.seen(room,'alex','a'*24); mine=self.say('l-L','alex','Da',later(hours=1)); late=m.receive(room,{'id':'c'*24,'at':m.stamp(later(minutes=30)),'text':'Spät'},'f'*16,'Opa',0,later(hours=2)); self.assertTrue(late['at']>mine['at'] and late['sent']); self.assertEqual(m.unread(room,'alex'),1)
        self.assertEqual(mine['state'],'wait'); m.mark(self.store,mine['id'],'sent'); self.assertEqual(self.rows('l-L','alex')[1]['state'],'sent'); m.mark(self.store,mine['id'],'failed'); self.assertEqual(mine['state'],'sent')
        room['peer_seen']['f'*16]=mine['at']; self.assertEqual(self.rows('l-L','alex')[1]['read'],['Opa'])

    def test_pushes(self):
        row=self.say('home','alex','Privat'); go=lambda **x:m.push_rows(self.store,self.store['rooms']['home'],row,self.NAMES,{},NOW,{'alex':'a','kim':'k'},lambda p:x.get('quiet',False))
        self.assertEqual(go(),[{'to':'kim','service':'k','text':''}]); m.save_prefs(self.store,'kim',{'push':'text'}); self.assertEqual(go()[0]['text'],'Privat'); self.assertEqual(go(quiet=True),[]); m.set_mute(self.store['rooms']['home'],'kim','hours',NOW); self.assertEqual(go(),[]); m.set_mute(self.store['rooms']['home'],'kim','',NOW); m.save_prefs(self.store,'kim',{'push':'off'}); self.assertEqual(go(),[])

    def test_reactions_search_leave(self):
        row=self.say('home','alex','Kuchen im Ofen'); room=self.store['rooms']['home']; m.react(room,row['id'],'kim','👍'); m.react(room,row['id'],'kim','❤️'); self.assertEqual(self.rows('home','kim')[0]['re'],[{'emoji':'❤️','mine':True,'name':'Kim'}]); self.assertRaises(ValueError,m.react,room,row['id'],'kim','<b>')
        self.assertEqual(len(m.search(self.store,'kim','kuchen',self.NAMES,{},{})),1); self.assertEqual(m.search(self.store,'mia','kuchen',self.NAMES,{},{}),[]); self.assertRaises(ValueError,m.search,self.store,'kim','k',self.NAMES,{},{}); self.assertRaises(ValueError,m.leave,self.store,room,'kim')
        self.assertRaises(ValueError,m.save_prefs,self.store,'kim',{'quick':['x'*121]}); self.assertRaises(ValueError,m.save_prefs,self.store,'kim',{'push':'loud'})


class Circle(unittest.TestCase):
    """Berg keeps a circle with Opa (Tal) and Tante (See). Tal and See do not know each other."""
    ALEX,OPA,TANTE='a'*16,'f'*16,'e'*16
    def setUp(self):
        self.names={'alex':'Alex','kim':'Kim'}; self.links={'T':{'members':['alex'],'peers':{self.OPA:'Opa'},'home':'Tal','self':'Berg'},'S':{'members':['alex'],'peers':{self.TANTE:'Tante'},'home':'See','self':'Berg'}}
        self.berg,self.tal=m.initial(),m.initial(); m.sync(self.berg,['alex','kim'],self.names,self.links)
        self.room=m.start(self.berg,{'people':['kim'],'far':[{'link':'T','peer':self.OPA},{'link':'S','peer':self.TANTE}],'name':'Fest'},'alex',['alex','kim'],self.links,self.names)
    def tell(self,lid='T',store=None): return m.take_circle(self.tal if store is None else store,'B',m.circle_out(self.room,lid,self.links,self.names),{self.OPA:'opa'}.get if lid=='T' else {self.TANTE:'tante'}.get,l.clip,NOW)
    def key(self,name): return next(k for k,x in self.room['roster'].items() if x['name']==name)

    def test_everybody_elsewhere_is_asked_first(self):
        room,asked=self.tell(); self.assertEqual(asked,['opa']); self.assertEqual([(x['name'],x['home']) for x in room['roster'].values()],[('Alex','Berg'),('Kim','Berg'),('Opa',''),('Tante','See')]); self.assertNotIn(self.TANTE,str(room))
        self.assertRaises(ValueError,m.find,self.tal,room['id'],'opa'); self.assertTrue(m.find(self.tal,room['id'],'opa',True)); shown=m.overview(self.tal,'opa',{'opa':'Opa'},{'B':'Berg'},{},NOW)[0]; self.assertEqual((shown['asked'],shown['unread'],len(shown['circle']),shown['keeper']),(True,1,4,False))
        self.assertEqual(m.circle_links(self.room),[]); self.assertEqual(m.key_of(self.room,link='T',peer=self.OPA),'')
        self.assertEqual(self.tell()[1],[]); m.answer_circle(self.tal,room,'opa',True,NOW); self.assertTrue(m.find(self.tal,room['id'],'opa')); self.assertRaises(ValueError,m.answer_circle,self.tal,room,'opa',True,NOW)

    def test_a_message_counts_once_every_home_has_it(self):
        for name in ('Opa','Tante'): self.room['roster'][self.key(name)]['state']='in'
        row=m.send(self.room,'alex','Alex','Hallo','',NOW); self.assertEqual((row['state'],row['left']),('wait',['S','T'])); m.mark(self.berg,row['id'],'sent','T'); self.assertEqual(row['state'],'wait'); m.mark(self.berg,row['id'],'sent','S'); self.assertEqual(row['state'],'sent')
        row=m.send(self.room,'alex','Alex','Noch','',NOW); m.mark(self.berg,row['id'],'failed','T'); m.mark(self.berg,row['id'],'sent','S'); self.assertEqual(row['state'],'failed')
        got=m.receive(self.room,{'id':'c'*24,'at':m.stamp(NOW),'text':'Ich auch'},self.key('Opa'),'Opa',0,later(minutes=1)); self.assertEqual(m.rows_view(self.berg,self.room,'kim',self.names,{})['rows'][-1]['name'],'Opa'); self.assertEqual(got['state'],'')

    def test_taken_out_and_ended(self):
        room,_=self.tell(); m.answer_circle(self.tal,room,'opa',True,NOW); self.room['roster'][self.key('Opa')]['state']='in'
        self.assertRaises(ValueError,m.edit_circle,room,{'name':'x'},'opa',['opa'],{},{}); m.edit_circle(self.room,{'name':'Weihnachten','remove':[self.key('Tante')]},'alex',['alex','kim'],self.links,self.names)
        self.assertTrue(m.circle_out(self.room,'S',self.links,self.names)['gone']); self.tell(); self.assertEqual(room['name'],'Weihnachten')
        m.leave(self.berg,self.room,'alex'); self.assertEqual(self.room['members'],['kim']); m.leave(self.berg,self.room,'kim'); self.room['told']['T']='x'; m.sync(self.berg,['alex','kim'],self.names,self.links); self.assertIn(self.room['id'],self.berg['rooms'])
        self.tell(); self.assertTrue(room['closed']); self.assertTrue(m.find(self.tal,room['id'],'opa')); self.room['told']['T']='gone'; m.sync(self.berg,['alex','kim'],self.names,self.links); self.assertNotIn(self.room['id'],self.berg['rooms'])

    def test_a_lost_connection_and_a_switch(self):
        self.room['roster'][self.key('Opa')]['state']='in'; m.sync(self.berg,['alex','kim'],self.names,{k:{'members':[],'peers':{},'off':True} for k in 'TS'}); self.assertEqual(self.room['roster'][self.key('Opa')]['state'],'in')
        m.drop_link(self.berg,'T'); self.assertEqual(self.room['roster'][self.key('Opa')]['state'],'out'); m.sync(self.berg,['alex'],{'alex':'Alex'},{'S':self.links['S']}); self.assertEqual(self.room['members'],['alex'])

    def test_no_and_junk(self):
        room,_=self.tell(); m.answer_circle(self.tal,room,'opa',False,NOW); self.assertEqual(self.tal['rooms'],{})
        for bad in ({'id':'x'},{'id':'c-'+'0'*16},{'id':'c-'+'0'*16,'roster':'x'},{'id':'c-'+'0'*16,'roster':[{'key':'1'*16,'name':'X','state':'in','to':'?'}]}): self.assertEqual(m.take_circle(self.tal,'B',bad,{}.get,l.clip,NOW),(None,[]))
        self.assertRaises(ValueError,m.start,self.berg,{'far':[{'link':'T','peer':self.OPA},{'link':'S','peer':self.TANTE}],'name':'Fest'},'kim',['alex','kim'],self.links,self.names)
        # One person alone is a conversation of two, not a circle.
        self.assertEqual(m.start(self.berg,{'far':[{'link':'T','peer':self.OPA}]},'alex',['alex'],self.links,self.names)['kind'],'pair')


class Media(unittest.TestCase):
    def photo(self,size=(2400,1200)):
        import base64,io
        from PIL import Image
        im=Image.new('RGB',size,(20,90,80)); exif=Image.Exif(); exif[0x010e]='Geheimer Ort'; out=io.BytesIO(); im.save(out,'JPEG',exif=exif); return base64.b64encode(out.getvalue()).decode()
    def test_photo_is_written_anew(self):
        raw,meta=media.new_photo(self.photo()); self.assertNotIn(b'Geheimer',raw); self.assertEqual((meta['w'],meta['h'],meta['kind']),(1600,800,'photo')); self.assertTrue(media.fits(media.described(meta),raw)); self.assertFalse(media.fits(meta,raw+b'x'))
        for bad in ('','%%%','aGFsbG8=',None): self.assertRaises(ValueError,media.new_photo,bad)
        for change in ({'mime':'text/html'},{'id':'../x'},{'size':0},{'size':10**9},{'sum':'x'},{'kind':'file'},{'w':0}): self.assertIsNone(media.described({**meta,**change}))
    def test_voice(self):
        import base64
        sound=base64.b64encode(b'\x1a\x45\xdf\xa3'+b'0'*100).decode(); raw,meta=media.new_voice(sound,'audio/webm;codecs=opus',3.4); self.assertEqual((meta['mime'],meta['secs']),('audio/webm',3)); self.assertTrue(media.fits(media.described(meta),raw))
        for args in ((sound,'audio/mp4',3),(sound,'audio/webm',500),(sound,'audio/webm',0),(sound,'text/html',3),('','audio/webm',3)): self.assertRaises(ValueError,media.new_voice,*args)
    def test_files_and_conversation(self):
        import tempfile
        with tempfile.TemporaryDirectory() as folder:
            files=media.Files(folder+'/m'); raw,meta=media.new_photo(self.photo((40,30))); files.save(meta['id'],raw); self.assertEqual(files.read(meta['id'],2,5),raw[2:7]); self.assertRaises(ValueError,files.read,'../../etc'); self.assertRaises(ValueError,files.read,'0'*24)
            store=m.initial(); m.sync(store,['alex','kim'],{'alex':'Alex','kim':'Kim'},{}); room=store['rooms']['home']; row=m.send(room,'alex','Alex','','',NOW,meta); self.assertEqual(m.files(store),{meta['id']}); self.assertEqual(m.rows_view(store,room,'kim',{'alex':'Alex','kim':'Kim'},{})['rows'][0]['media'],{'id':meta['id'],'kind':'photo','w':40,'h':30,'secs':0,'have':True})
            self.assertRaises(ValueError,m.send,room,'alex','Alex','','',NOW); m.delete(room,row['id'],'alex'); self.assertEqual(m.files(store),set()); files.sweep(set()); self.assertEqual((files.used,list(files.path.iterdir())),(0,[]))


class Lists(unittest.TestCase):
    def setUp(self): self.x,self.y={},{}; self.row,_=self.do('list_save',name='Weihnachten',kind='shopping',to=['p'])
    def do(self,action,side='host',now=NOW,**payload): row,news=g.change(self.x if side=='host' else self.y,action,payload,side,'alex' if side=='host' else 'opa','Alex' if side=='host' else 'Opa',['alex','opa'],['p'],now); return row,news
    def across(self,back=False,now=NOW):
        import json
        source,target=(self.y,self.x) if back else (self.x,self.y); row=source[self.row['id']]; return g.merge(target,json.loads(json.dumps(g.outgoing(row))),'host' if back else 'guest',['opa'],['p'],now)
    def test_both_add_and_tick(self):
        rid=self.row['id']; self.assertEqual(self.across()[1],'list'); self.assertEqual(self.do('list_item',id=rid,item={'text':'Gans','who':'them'})[1],'list_for'); self.assertEqual(self.across()[1],'list_for'); self.assertEqual(self.across()[1],'')
        view=g.view(self.y[rid],'guest')['items'][0]; self.assertEqual((view['text'],view['who'],view['by']),('Gans','us','Alex')); self.do('list_done','guest',later(minutes=1),id=rid,item=view['id'],on=True); self.across(True); self.assertTrue(g.view(self.x[rid],'host')['items'][0]['done'])
        # Both change the same entry during an outage: the newer change wins on both sides.
        self.do('list_item',now=later(minutes=2),id=rid,item_id=view['id'],item={'text':'Ente'}); self.do('list_item','guest',later(minutes=3),id=rid,item_id=view['id'],item={'text':'Pute'}); self.across(); self.across(True); self.assertEqual([next(iter(z[rid]['items'].values()))['text'] for z in (self.x,self.y)],['Pute','Pute'])
        self.do('list_clear',now=later(minutes=4),id=rid); self.across(); self.assertEqual(g.view(self.y[rid],'guest')['items'],[]); self.assertNotIn('Pute',str(self.y))
    def test_end_and_limits(self):
        rid=self.row['id']; self.across(); self.assertRaises(ValueError,g.find,self.x,rid,'kim'); self.assertRaises(ValueError,self.do,'list_delete',id=rid); self.assertEqual(self.do('list_delete',id=rid,confirmation='DELETE_LIST')[1],'list_gone'); self.assertEqual(self.across()[1],'list_gone'); self.assertEqual(self.across(True)[1],'')
        for bad in ({'name':'','kind':'tasks','to':['p']},{'name':'x','kind':'x','to':['p']},{'name':'x','kind':'tasks','to':[]},{'name':'x','kind':'tasks','to':['q']}): self.assertRaises(ValueError,self.do,'list_save',**bad)
        for bad in (None,{},{'id':'0'*24},{'id':'0'*24,'kind':'tasks','name':'x','v':1,'items':{'1'*16:{'text':'x'*500,'who':'','due':'','done':0,'by':'','at':1,'v':1}}},{'id':'0'*24,'kind':'tasks','name':'x','v':1,'items':{'../x':{}}}): self.assertRaises((ValueError,AttributeError),g.merge,self.y,bad,'guest',['opa'],['p'],NOW)
    def test_dates_only_for_things_to_do(self):
        row,_=self.do('list_save',name='Umzug',kind='tasks',to=['p']); self.do('list_item',id=row['id'],item={'text':'Kisten','due':'2026-12-27'}); self.assertEqual(g.view(row,'host')['items'][0]['due'],'2026-12-27'); self.assertRaises(ValueError,self.do,'list_item',id=row['id'],item={'text':'x','due':'morgen'})


class Stays(unittest.TestCase):
    """Mia: one week here, one week there."""
    def setUp(self): self.one,self.two={}, {}; self.p,self.q='a'*16,'b'*16
    def do(self,home,action,now=NOW,**payload):
        plans,role,person,peer=(self.one,'host','alex',self.q) if home==1 else (self.two,'guest','kim',self.p); return s.change(plans,action,payload,role,person,['alex' if home==1 else 'kim'],[peer],now)
    def give(self,home,now=NOW):
        source,target,role,person=(self.one,self.two,'guest','kim') if home==1 else (self.two,self.one,'host','alex')
        return [s.merge(target,deepcopy(s.outgoing(p)),role,[person],[self.p if home==1 else self.q],now)[1] for p in source.values()]
    def agreed(self):
        plan,_=self.do(1,'stay_save',plan={'child':'Mia','start':'2026-12-21','pattern':'h'*7+'g'*7,'time':'17:00','place':'Schule'},to=[self.q]); self.assertEqual(self.give(1),['plan'])
        there=self.two[plan['id']]; self.assertIsNone(there['base']); self.do(2,'stay_answer',id=plan['id'],v=there['next']['v'],yes=True); self.assertEqual(self.give(2),['plan_yes']); return plan['id']

    def test_counts_only_when_both_agree(self):
        rid=self.agreed(); here,there=s.view(self.one[rid],'host',NOW),s.view(self.two[rid],'guest',NOW)
        self.assertEqual([d['us'] for d in here['days'][:14]],[True]*7+[False]*7); self.assertEqual([d['us'] for d in there['days'][:14]],[False]*7+[True]*7); self.assertEqual(here['plan']['pattern'],'h'*7+'g'*7); self.assertEqual(there['plan']['pattern'],'g'*7+'h'*7)
        self.assertEqual((here['handovers'][1]['date'],here['handovers'][1]['us'],here['handovers'][1]['place']),('2026-12-28',False,'Schule'))

    def test_nobody_agrees_for_the_other(self):
        rid=self.agreed(); forged=s.outgoing(self.two[rid]); forged=deepcopy(forged); forged['base'].update(pattern='g'*14,v=forged['base']['v']+5)
        self.assertEqual(s.merge(self.one,forged,'host',['alex'],[self.q],NOW)[1],'plan'); self.assertEqual(self.one[rid]['base']['pattern'],'h'*7+'g'*7); self.assertEqual(self.one[rid]['next']['by'],'g')
        self.do(1,'stay_answer',id=rid,v=self.one[rid]['next']['v'],yes=False)
        swap={'from':'2026-12-23','to':'2026-12-24','who':'g','note':'','by':'g','state':'yes','v':1}; s.merge(self.one,{**s.outgoing(self.two[rid]),'swaps':{'c'*16:swap}},'host',['alex'],[self.q],NOW); self.assertEqual(self.one[rid]['swaps']['c'*16]['state'],'asked')

    def test_swap(self):
        rid=self.agreed(); self.do(2,'stay_swap',id=rid,swap={'from':'2026-12-24','to':'2026-12-25','us':True,'note':'Heiligabend'}); self.assertEqual(self.give(2),['swap']); sid=next(iter(self.one[rid]['swaps']))
        self.assertRaises(ValueError,self.do,2,'stay_swap_answer',id=rid,swap=sid,answer='yes'); self.do(1,'stay_swap_answer',id=rid,swap=sid,answer='yes'); self.assertEqual(self.give(1),['swap_yes'])
        for plans,role,us in ((self.one,'host',False),(self.two,'guest',True)): self.assertEqual([d['us'] for d in s.view(plans[rid],role,NOW)['days'][3:5]],[us,us])
        self.assertEqual(self.give(1),['']); self.assertRaises(ValueError,self.do,1,'stay_swap',id=rid,swap={'from':'2026-12-01','to':'2026-12-02','us':True})

    def test_packing_starts_anew_after_a_handover(self):
        rid=self.agreed(); self.do(1,'stay_item',id=rid,text='Kuscheltier'); self.give(1); iid=next(iter(self.two[rid]['items'])); self.do(2,'stay_item_done',later(minutes=1),id=rid,item=iid,on=True); self.give(2); self.assertTrue(s.view(self.one[rid],'host',NOW)['items'][0]['done'])
        self.assertTrue(s.view(self.one[rid],'host',later(hours=9))['items'][0]['done'] is False)  # Monday 17:00 was a handover
        self.do(1,'stay_item_delete',later(minutes=2),id=rid,item=iid); self.give(1); self.give(2); self.assertEqual(s.view(self.two[rid],'guest',NOW)['items'],[])

    def test_reminder_the_evening_before(self):
        rid=self.agreed(); plan=self.one[rid]; self.assertIsNone(s.tomorrow(plan,later(days=6,hours=8))); self.assertEqual(s.tomorrow(plan,later(days=6,hours=9))['date'],'2026-12-28'); self.assertIsNone(s.tomorrow(plan,later(days=6,hours=10)))

    def test_end_and_junk(self):
        rid=self.agreed(); self.do(1,'stay_delete',id=rid,confirmation='DELETE_PLAN'); self.assertEqual(self.give(1),['plan_gone']); self.assertFalse(s.may_see(self.two[rid],'kim'))
        for bad in (None,{},{'id':'x'},{'id':'d'*24,'next':{'by':'g'}},{'id':'d'*24,'swaps':[1]},{'id':'d'*24,'items':{'x':{}}}): self.assertRaises((ValueError,AttributeError),s.merge,self.one,bad,'host',['alex'],[self.q],NOW)
        self.assertRaises(ValueError,s.clean_fields,{'child':'Mia','start':'2026-12-21','pattern':'hgh','time':''})


class Example(unittest.TestCase):
    def test_browser_example_matches_the_server(self):
        import json,os
        from connected_example import build
        path=Path(__file__).parent/'fixtures'/'connected-example.json'; made=json.loads(json.dumps({lang:build(lang=='de',care,c,g,l,m,s) for lang in ('de','en')}))
        if os.environ.get('ALLTAGSHUB_EXAMPLE')=='1': path.write_text(json.dumps(made,separators=(',',':'),sort_keys=True,ensure_ascii=False)+'\n',encoding='utf8')
        self.assertEqual(json.loads(path.read_text(encoding='utf8')),made)


if __name__=='__main__': unittest.main()
