"""Cycle diary: working out cycles, estimates, sharing in parts, PIN and messages."""
from datetime import date,datetime,timedelta,timezone
from pathlib import Path
from types import SimpleNamespace
import sys, types, unittest

pkg=types.ModuleType('cycle_tests')
pkg.__path__=[str(Path(__file__).resolve().parents[1]/'custom_components'/'haushalt_planer')]
sys.modules[pkg.__name__]=pkg
from cycle_tests import cycle as c, access_policy as policy, planner
from cycle_tests.push_texts import tx

PEOPLE={'lena':'Lena','kim':'Kim','sam':'Sam'}
TODAY=date(2026,12,20)
def back(n): return (TODAY-timedelta(days=n)).isoformat()


class Base(unittest.TestCase):
    def setUp(self):
        self.store=c.initial()
        self.diary=c.start(self.store,{'settings':{}},'user-lena','lena','Lena',TODAY)
    def bleed(self,ago,days=5):
        for i in range(days): self.diary['days'].setdefault(back(ago-i),{})['flow']=3
    def set(self,**settings): c.change(self.diary,'settings',{'settings':{**self.diary['settings'],**settings}},PEOPLE,'lena',TODAY)


class Cycles(Base):
    def test_first_day_fills_the_period_but_never_the_future(self):
        store=c.initial(); d=c.start(store,{'last':back(2),'settings':{'cycle':30,'period':6}},'u','','Kim',TODAY)
        self.assertEqual(sorted(d['days']),[back(2),back(1),back(0)])
        self.assertEqual(c.forecast(d,TODAY)[0]['start'],(TODAY+timedelta(days=28)).isoformat())
        self.assertRaises(ValueError,c.start,store,{},'u','','Kim',TODAY)

    def test_spotting_starts_nothing_and_a_forgotten_day_splits_nothing(self):
        self.diary['days'].update({back(20):{'flow':1},back(10):{'flow':3},back(7):{'flow':2}})
        self.assertEqual(c.periods(self.diary['days']),[(TODAY-timedelta(days=10),TODAY-timedelta(days=7))])

    def test_estimate_follows_the_own_cycles(self):
        for ago in (100,72,42,14): self.bleed(ago)
        use=c.usual(self.diary,TODAY); self.assertEqual((use['cycle'],use['period'],use['known'],use['low'],use['high'],use['varies']),(28,5,3,1,2,False))
        first=c.forecast(self.diary,TODAY)[0]
        self.assertEqual(first['start'],(TODAY+timedelta(days=14)).isoformat()); self.assertNotIn('fertile',first)
        self.assertEqual(c.state(self.diary,TODAY),{'day':15,'phase':'middle','late':0,'start':back(14),'last':back(10)})

    def test_fertile_days_only_when_wanted_and_only_when_tracking(self):
        self.bleed(14); self.set(fertile=True); row=c.forecast(self.diary,TODAY)[0]
        self.assertEqual(row['ovulation'],back(0)); self.assertEqual(row['fertile'],[back(7),(TODAY+timedelta(days=3)).isoformat()],'wider while there are no cycles to go by')
        self.assertEqual(c.state(self.diary,TODAY)['phase'],'fertile')
        self.set(mode='hormonal'); self.assertNotIn('fertile',c.forecast(self.diary,TODAY)[0])
        for mode in ('pregnant','pause'):
            self.set(mode=mode); self.assertEqual(c.forecast(self.diary,TODAY),[]); self.assertEqual(c.state(self.diary,TODAY)['phase'],'none')

    def test_late_and_long_silence(self):
        # Up to the latest estimated day a period is expected, only then it is late.
        self.bleed(31); now=c.state(self.diary,TODAY); self.assertEqual((now['phase'],now['late']),('before',0)); self.assertEqual(c.forecast(self.diary,TODAY)[0]['to'],back(0))
        now=c.state(self.diary,TODAY+timedelta(days=2)); self.assertEqual((now['phase'],now['late']),('late',2)); self.assertEqual(c.forecast(self.diary,TODAY)[0]['start'],back(0))
        self.assertEqual(c.state(self.diary,TODAY+timedelta(days=70))['phase'],'none'); self.assertEqual(c.forecast(self.diary,TODAY+timedelta(days=70)),[])

    def test_period_ends_with_the_first_entry_without_bleeding(self):
        self.bleed(3,3); self.assertEqual(c.state(self.diary,TODAY)['phase'],'period')
        self.diary['days'][back(0)]={'feel':4}; self.assertEqual(c.state(self.diary,TODAY)['phase'],'middle')

    def test_gaps_and_excluded_cycles_do_not_count(self):
        for ago in (300,200,172,140,112): self.bleed(ago)
        self.assertEqual([x['odd'] for x in c.cycles(self.diary)],[True,False,False,False])
        c.change(self.diary,'skip',{'start':back(172),'on':True},PEOPLE,'lena',TODAY)
        self.assertEqual(c.usual(self.diary,TODAY)['cycle'],28); self.assertEqual(c.statistics(self.diary,TODAY)['counted'],2)
        c.change(self.diary,'period_remove',{'start':back(172)},PEOPLE,'lena',TODAY); self.assertEqual(self.diary['skip'],[])

    def starts(self,*lengths,last=10):
        ago=last+sum(lengths)
        for n in (*lengths,0): self.bleed(ago); ago-=n

    def test_irregular_cycles_give_an_honest_range(self):
        self.starts(26,41,29,35); use=c.usual(self.diary,TODAY); row=c.forecast(self.diary,TODAY)[0]
        self.assertEqual((use['cycle'],use['low'],use['high'],use['varies'],use['recent']),(32,6,9,True,[26,41,29,35]))
        # The shortest cycle gives the earliest day and the longest the latest one.
        self.assertEqual((row['from'],row['to']),((TODAY+timedelta(days=16)).isoformat(),(TODAY+timedelta(days=31)).isoformat()))
        self.assertEqual(c.state(self.diary,TODAY+timedelta(days=31))['phase'],'before'); self.assertEqual(c.state(self.diary,TODAY+timedelta(days=32))['late'],1)

    def test_irregular_can_be_said_before_there_are_cycles(self):
        self.bleed(10); self.set(irregular=True); use=c.usual(self.diary,TODAY); self.assertEqual((use['low'],use['high'],use['varies']),(7,7,True))
        self.starts(28,28,29); use=c.usual(self.diary,TODAY); self.assertEqual((use['low'],use['high'],use['varies']),(1,1,False),'own cycles count more')

    def test_a_period_not_entered_does_not_spoil_the_estimate(self):
        self.starts(28,29,57,28,27); rows=c.cycles(self.diary); self.assertEqual([x['gap'] for x in rows],[False,False,True,False,False])
        self.assertEqual((c.usual(self.diary,TODAY)['cycle'],c.usual(self.diary,TODAY)['high']),(28,1)); start=rows[2]['start']
        # The owner knows better: it can count after all, and be left out again.
        c.change(self.diary,'skip',{'start':start,'on':False},PEOPLE,'lena',TODAY); self.assertIn(57,c.usual(self.diary,TODAY)['recent'])
        c.change(self.diary,'skip',{'start':start,'on':True},PEOPLE,'lena',TODAY); self.assertNotIn(57,c.usual(self.diary,TODAY)['recent'])

    def test_long_cycles_are_no_gaps(self):
        self.starts(45,60,38,52); self.assertFalse(any(x['gap'] for x in c.cycles(self.diary)))

    def test_statistics_describe_and_do_not_judge(self):
        for ago in (140,100,60,20): self.bleed(ago)
        for ago in (140,100,60): self.diary['days'][back(ago)].update(feel=2,moods=['irritable'],body={'cramps':3}); self.diary['days'][back(ago-15)]={'feel':5}
        s=c.statistics(self.diary,TODAY)
        self.assertEqual((s['average'],s['shortest'],s['longest'],s['check']),(40,40,40,['long']))
        self.assertEqual((s['phases']['period']['feel'],s['phases']['middle']['feel'],s['phases']['before']['feel']),(2,5,None))
        self.assertEqual([(x['id'],x['cycles'],x['phase']) for x in s['common']],[('cramps',3,'period'),('irritable',3,'period')])
        self.assertEqual(s['curve'],[{'day':1,'feel':2,'n':3},{'day':16,'feel':5,'n':3}])


class Entries(Base):
    def test_day(self):
        c.change(self.diary,'day',{'date':back(1),'entry':{'flow':2,'feel':4,'moods':['happy','calm'],'body':{'back':2},'temp':36.555,'note':' tired ','keep':True}},PEOPLE,'lena',TODAY)
        self.assertEqual(self.diary['days'][back(1)],{'flow':2,'feel':4,'moods':['calm','happy'],'body':{'back':2},'temp':36.55 if round(36.555,2)==36.55 else 36.56,'note':'tired','keep':True})
        c.change(self.diary,'day',{'date':back(1),'entry':{'keep':True}},PEOPLE,'lena',TODAY); self.assertEqual(self.diary['days'],{})
        for bad in ({'flow':5},{'feel':6},{'moods':['x']},{'body':{'back':4}},{'temp':60},{'temp':True},{'x':1},{'note':'x'*501},{'mucus':'x'}):
            with self.subTest(bad): self.assertRaises(ValueError,c.clean_entry,bad)
        for day in ((TODAY+timedelta(days=1)).isoformat(),'2000-01-01','x',None): self.assertRaises(ValueError,c.change,self.diary,'day',{'date':day,'entry':{'feel':1}},PEOPLE,'lena',TODAY)

    def test_adding_an_earlier_period_keeps_what_was_entered(self):
        self.diary['days'][back(30)]={'flow':4,'note':'x'}
        c.change(self.diary,'period',{'start':back(31),'end':back(28)},PEOPLE,'lena',TODAY)
        self.assertEqual([self.diary['days'][back(i)]['flow'] for i in (31,30,29,28)],[3,4,3,3])
        for bad in ({'start':back(1),'end':back(2)},{'start':back(60),'end':back(30)}): self.assertRaises(ValueError,c.change,self.diary,'period',bad,PEOPLE,'lena',TODAY)
        c.change(self.diary,'period_remove',{'start':back(31)},PEOPLE,'lena',TODAY); self.assertEqual(self.diary['days'],{back(30):{'note':'x'}})

    def test_the_end_of_a_period_can_be_set_to_any_day(self):
        end=lambda start,last: c.change(self.diary,'period_end',{'start':back(start),'end':back(last)},PEOPLE,'lena',TODAY)
        flows=lambda: {k:v['flow'] for k,v in self.diary['days'].items() if 'flow' in v}
        c.change(self.diary,'period',{'start':back(4),'end':back(0)},PEOPLE,'lena',TODAY); self.diary['days'][back(1)]['note']='x'
        # Too many days were filled in: the period was over two days ago.
        end(4,2); self.assertEqual(flows(),{back(4):3,back(3):3,back(2):3,back(1):0,back(0):0}); self.assertEqual(self.diary['days'][back(1)]['note'],'x')
        self.assertEqual([c.periods(self.diary['days'])[-1][1].isoformat(),c.state(self.diary,TODAY)['phase']!='period'],[back(2),True])
        # Changed again, later than before: the days in between are filled in.
        end(4,0); self.assertEqual(set(flows().values()),{3}); state=c.state(self.diary,TODAY); self.assertEqual((state['phase'],state['last'],state['ended']),('period',back(0),True))
        # Tomorrow nobody asks whether it is still going on.
        self.assertNotEqual(c.state(self.diary,TODAY+timedelta(days=1))['phase'],'period')
        # An earlier period ends before the next one starts, and never before its own start.
        c.change(self.diary,'period',{'start':back(33),'end':back(30)},PEOPLE,'lena',TODAY); end(33,28); self.assertEqual(c.periods(self.diary['days'])[0][1].isoformat(),back(28)); self.assertEqual(self.diary['ended'],back(0))
        for bad in ((33,34),(33,4),(33,5),(20,18)):
            with self.subTest(bad): self.assertRaises(ValueError,end,*bad)
        self.assertRaises(ValueError,c.change,self.diary,'period_end',{'start':back(4),'end':(TODAY+timedelta(days=1)).isoformat()},PEOPLE,'lena',TODAY)

    def test_import_fills_gaps_only(self):
        self.diary['days'][back(3)]={'flow':2,'note':'mine'}; days={back(3):{'flow':4,'feel':2},back(2):{'flow':3},(TODAY+timedelta(days=3)).isoformat():{'flow':3},back(1):{}}
        c.change(self.diary,'import',{'days':days},PEOPLE,'lena',TODAY); self.assertEqual(self.diary['days'],{back(3):{'flow':2,'note':'mine','feel':2},back(2):{'flow':3}})
        for bad in (None,{},[],{back(1):{'x':1}}):
            with self.assertRaises(ValueError): c.change(self.diary,'import',{'days':bad},PEOPLE,'lena',TODAY)

    def test_erase_by_kind_and_time(self):
        self.diary['days']={back(400):{'flow':3,'note':'old'},back(5):{'flow':3,'feel':2,'note':'new','keep':True},back(4):{'note':'x','keep':True}}
        with self.assertRaises(ValueError): c.change(self.diary,'erase',{'kinds':['note']},PEOPLE,'lena',TODAY)
        c.change(self.diary,'erase',{'kinds':['note'],'before':back(300),'confirmation':'ERASE'},PEOPLE,'lena',TODAY); self.assertEqual(self.diary['days'][back(400)],{'flow':3}); self.assertEqual(self.diary['days'][back(5)]['note'],'new')
        c.change(self.diary,'erase',{'kinds':['note'],'confirmation':'ERASE'},PEOPLE,'lena',TODAY); self.assertEqual(self.diary['days'],{back(400):{'flow':3},back(5):{'flow':3,'feel':2,'keep':True}})
        c.change(self.diary,'erase',{'kinds':list(c.KINDS),'confirmation':'ERASE'},PEOPLE,'lena',TODAY); self.assertEqual(self.diary['days'],{})
        for bad in ([],['shares'],None):
            with self.assertRaises(ValueError): c.change(self.diary,'erase',{'kinds':bad,'confirmation':'ERASE'},PEOPLE,'lena',TODAY)

    def test_settings_are_checked(self):
        for bad in ({'mode':'x'},{'cycle':10},{'period':0},{'before':4},{'fertile':1},{'track':['x']},{'log':'25:00'},{'x':1}):
            with self.subTest(bad): self.assertRaises(ValueError,c.clean_settings,bad)


class Sharing(Base):
    def share(self,*parts,person='kim',**extra): c.change(self.diary,'shares',{'shares':[{'person':person,'parts':list(parts),**extra}]},PEOPLE,'lena',TODAY)
    def seen(self,person='kim'): return c.shared_with(self.store,person,'user-'+person,TODAY,PEOPLE)
    def fill(self):
        self.bleed(14); self.set(fertile=True)
        self.diary['days'][back(1)]={'feel':2,'moods':['sad'],'body':{'cramps':3},'note':'SECRET','intimate':['protected'],'temp':36.6,'tests':['pregnancy_yes'],'mucus':'dry'}
        self.diary['days'][back(2)]={'feel':1,'keep':True}

    def test_nothing_without_a_share(self):
        self.fill(); self.assertEqual(self.seen(),[]); self.share(); self.assertEqual(self.diary['shares'],[])
        self.share('period'); self.assertEqual(self.seen('sam'),[]); self.assertEqual(c.shared_with(self.store,'','x',TODAY,PEOPLE),[])

    def test_each_part_stays_on_its_own(self):
        self.fill()
        self.share('period'); row=self.seen()[0]
        self.assertEqual(set(row),{'id','name','parts','state','forecast','periods'}); self.assertEqual(row['state'],{'day':15,'phase':'middle','late':0}); self.assertNotIn('fertile',str(row))
        self.share('period','fertile'); self.assertIn('fertile',self.seen()[0]['forecast'][0]); self.assertEqual(self.seen()[0]['state']['phase'],'fertile')
        self.share('feeling'); self.assertEqual(self.seen()[0]['days'],[{'date':back(1),'feel':2,'moods':['sad']}]); self.assertNotIn('state',self.seen()[0])
        self.share('body'); self.assertEqual(self.seen()[0]['days'],[{'date':back(1),'body':{'cramps':3}}])

    def test_the_private_part_never_leaves(self):
        self.fill(); self.share(*c.PARTS)
        for word in ('SECRET','protected','36.6','pregnancy','dry','mode','pin','settings'): self.assertNotIn(word,str(self.seen()))
        self.set(mode='pregnant'); self.assertNotIn('pregnant',str(self.seen())); self.assertEqual(self.seen()[0]['state']['phase'],'none')

    def test_only_people_with_an_account(self):
        for bad in ('lena','nobody'): self.assertRaises(ValueError,self.share,'period',person=bad)
        self.assertRaises(ValueError,self.share,'notes'); self.share('feeling',tell=True); self.assertFalse(self.diary['shares'][0]['tell'])

    def test_children_guests_and_walls_have_no_access(self):
        for endpoint in ('cycle','todos'):
            for role in ('child','guest','kiosk','display','blocked'): self.assertFalse(policy.can_endpoint({'role':role},endpoint,{'action':'read'}))
            for role in ('admin','member','legacy'): self.assertTrue(policy.can_endpoint({'role':role},endpoint,{'action':'read'}))


class Pin(Base):
    def test_pin(self):
        for bad in ('123','abcd','123456789',1234,None): self.assertRaises(ValueError,c.pin_hash,bad)
        self.diary['pin']=c.pin_hash('2580'); self.assertNotIn('2580',self.diary['pin'])
        self.assertTrue(c.pin_ok(self.diary,'2580')); self.assertFalse(c.pin_ok(self.diary,'2581')); self.assertFalse(c.pin_ok(self.diary,None)); self.assertEqual(c.pin_hash(''),'')

    def test_lock_works_without_being_an_administrator(self):
        lock=c.Lock(); user,other=SimpleNamespace(id='a',is_admin=False),SimpleNamespace(id='b',is_admin=True); key=lock.issue(user)
        self.assertTrue(lock.open(user,key)); self.assertFalse(lock.open(other,key)); self.assertFalse(lock.open(user,'x')); lock.close(user); self.assertFalse(lock.open(user,key))

    def test_forgotten_pin_needs_a_day(self):
        now=datetime(2026,12,20,8,tzinfo=timezone.utc); self.diary.update(pin='x',pin_reset=(now+c.PIN_RESET).isoformat())
        c.settle(self.diary,now+timedelta(hours=23)); self.assertEqual(self.diary['pin'],'x')
        c.settle(self.diary,now+timedelta(hours=24)); self.assertEqual((self.diary['pin'],self.diary['pin_reset']),('',''))


class Messages(Base):
    def at(self,days,clock='09:00'): return datetime.combine(TODAY+timedelta(days=days),datetime.strptime(clock,'%H:%M').time(),timezone.utc)
    def test_once_per_cycle_and_plain_only_on_request(self):
        self.bleed(14); self.set(remind=True,before=2); phones={'lena':'phone_l','kim':'phone_k'}
        c.change(self.diary,'shares',{'shares':[{'person':'kim','parts':['period'],'tell':True}]},PEOPLE,'lena',TODAY)
        self.assertEqual(c.notices(self.store,self.at(11),phones),[]); self.assertEqual(c.notices(self.store,self.at(12,'08:59'),phones),[])
        jobs=c.notices(self.store,self.at(12),phones); self.assertEqual([(x['type'],x['to']) for x in jobs],[('before','lena'),('before','kim')])
        self.assertEqual(c.notices(self.store,self.at(12,'09:01'),phones),[]); self.assertEqual(c.notices(self.store,self.at(13),phones),[])
        for job in jobs: self.assertNotIn('eriod',str(c.message(job,'en',PEOPLE,tx)))
        self.assertEqual(c.message({**jobs[1],'plain':True},'en',PEOPLE,tx)[1],'Lena: Days until the next period (estimate): 2')
        self.assertEqual([x['type'] for x in c.notices(self.store,self.at(17),phones)],[]); self.assertEqual([x['type'] for x in c.notices(self.store,self.at(18),phones)],['late'])

    def test_daily_question_only_when_nothing_was_entered(self):
        self.set(remind=True,log='20:00'); phones={'lena':'p'}
        self.assertEqual([x['type'] for x in c.notices(self.store,self.at(0,'20:00'),phones)],['log']); self.assertEqual(c.notices(self.store,self.at(0,'20:01'),phones),[])
        self.diary['days'][(TODAY+timedelta(days=1)).isoformat()]={'feel':3}; self.assertEqual(c.notices(self.store,self.at(1,'20:00'),phones),[])
        self.set(remind=False); self.assertEqual(c.notices(self.store,self.at(2,'20:00'),phones),[])

    def test_every_language_has_the_words(self):
        for kind,extra in (('log',{}),('late',{}),('before',{'days':0}),('before',{'days':1}),('before',{'days':3})):
            for plain in (True,False):
                job={'type':kind,'to':'lena','plain':plain,'about':'',**extra}
                for lang in ('fr','nl','pl','da','es','it','sv'): self.assertNotEqual(c.message(job,lang,PEOPLE,tx)[1],c.message(job,'en',PEOPLE,tx)[1],(kind,lang))


def example():
    """A fictional diary as the server answers it. The browser tests use the same file."""
    today=date(2026,12,6); at=lambda n:(today-timedelta(days=n)).isoformat()
    store=c.initial(); d=c.start(store,{'settings':{'cycle':28,'period':5}},'u','p','Alex',today)
    c.change(d,'settings',{'settings':{**d['settings'],'fertile':True}},{'g':'Ruth'},'p',today)
    starts=(18,47,74,104,132)
    for s in starts:
        c.change(d,'period',{'start':at(s),'end':at(s-4)},{},'p',today)
    for n in range(1,132):
        if n%3==0: continue
        day=min(s-n for s in starts if s>=n); entry=dict(d['days'].get(at(n),{}))
        entry.update(feel=2 if day<3 else 3 if day<8 else 5 if day<17 else 4 if day<23 else 2,energy=2 if day<4 or day>23 else 4)
        if day<3: entry['body']={'cramps':2}
        elif day>22: entry.update(moods=['irritable'],body={'headache':1})
        elif 8<=day<17: entry['moods']=['happy']
        c.change(d,'day',{'date':at(n),'entry':entry},{},'p',today)
    c.change(d,'shares',{'shares':[{'person':'g','parts':['period','feeling'],'tell':False}]},{'g':'Ruth'},'p',today)
    return c.view(d,today)


class Module(unittest.TestCase):
    def test_browser_example_matches_the_server(self):
        import json,os
        path=Path(__file__).parent/'fixtures'/'cycle-example.json'
        if os.environ.get('ALLTAGSHUB_EXAMPLE')=='1': path.write_text(json.dumps(example(),separators=(',',':'),sort_keys=True)+'\n')
        self.assertEqual(json.loads(path.read_text()),json.loads(json.dumps(example())))

    def test_switches_and_store(self):
        for key in ('cycle_enabled','todos_enabled'):
            self.assertIs(planner.preferences({})[key],False); self.assertIs(planner.clean_preferences({key:True})[key],True)
        self.assertTrue(c.valid(c.initial())); self.assertFalse(c.valid({'schema':1}))

if __name__=='__main__': unittest.main()
