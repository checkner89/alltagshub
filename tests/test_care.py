"""Medicines and the display beside the bed: plan, stock, limits, reminders and who may see what."""
from datetime import date,datetime,timedelta,timezone
from pathlib import Path
import sys, types, unittest
from zoneinfo import ZoneInfo

pkg=types.ModuleType('care_tests')
pkg.__path__=[str(Path(__file__).resolve().parents[1]/'custom_components'/'haushalt_planer')]
sys.modules[pkg.__name__]=pkg
from care_tests import care as c, access_policy as policy
from care_tests.push_texts import tx

PEOPLE={'alex':'Alex','sam':'Sam','mia':'Mia','oma':'Erna'}
TZ=timezone(timedelta(hours=1))
def at(text): return datetime.fromisoformat(text).replace(tzinfo=TZ)
MON=at('2026-12-21T07:00')


class Medicines(unittest.TestCase):
    def setUp(self): self.store=c.initial()
    def add(self,now=MON,**extra):
        return c.save(self.store,{'medicine':{'person':'mia','name':'Vitamin D','dose':'1 drop','times':['08:00'],**extra}},'user-alex','alex',PEOPLE,now)

    def test_only_person_creator_and_carers_can_see_a_medicine(self):
        row=self.add(carers=['sam'])
        self.assertTrue(c.may_see(row,'user-alex',''))
        self.assertTrue(c.may_see(row,'user-sam','sam'))
        self.assertTrue(c.may_see(row,'user-mia','mia'))
        self.assertFalse(c.may_see(row,'user-admin','oma'))
        self.assertFalse(c.may_see(row,'user-admin',''))
        for call in (lambda:c.find(self.store,row['id'],'user-admin','oma'),lambda:c.find(self.store,'missing','user-alex','alex')):
            with self.assertRaisesRegex(ValueError,'nicht gefunden'): call()

    def test_a_child_only_reaches_doses_it_may_tick_itself(self):
        row=self.add()
        with self.assertRaises(ValueError): c.take(self.store,row['id'],{'slot':'2026-12-21T08:00'},'user-mia','mia','Mia',at('2026-12-21T08:05'),True)
        row['self_take']=True
        with self.assertRaises(ValueError): c.take(self.store,row['id'],{'slot':'2026-12-21T08:00','status':'skipped'},'user-mia','mia','Mia',at('2026-12-21T08:05'),True)
        c.take(self.store,row['id'],{'slot':'2026-12-21T08:00'},'user-mia','mia','Mia',at('2026-12-21T08:05'),True)
        self.assertEqual(set(c.child_view(row,MON)),{'id','person','name','dose','note','kind','today'})

    def test_rhythms(self):
        days=[date(2026,12,21)+timedelta(days=n) for n in range(7)]
        weekday=self.add(kind='weekdays',weekdays=[0,2]); every=self.add(kind='interval',every=3,start='2026-12-21'); ended=self.add(end='2026-12-22')
        self.assertEqual([c.due_on(weekday,d) for d in days],[True,False,True,False,False,False,False])
        self.assertEqual([c.due_on(every,d) for d in days],[True,False,False,True,False,False,True])
        self.assertEqual([c.due_on(ended,d) for d in days],[True,True]+[False]*5)

    def test_doses_before_the_plan_was_made_are_not_owed(self):
        row=self.add(now=at('2026-12-21T12:00'),times=['08:00','20:00'])
        self.assertEqual([x['time'] for x in c.slots(row,date(2026,12,21))],['20:00'])
        self.assertEqual([x['time'] for x in c.slots(row,date(2026,12,22))],['08:00','20:00'])

    def test_a_dose_counts_once_and_undo_returns_the_stock(self):
        row=self.add(stock=10,per_dose=1.5); slot={'slot':'2026-12-21T08:00'}; now=at('2026-12-21T08:10')
        _,entry=c.take(self.store,row['id'],slot,'user-alex','alex','Alex',now)
        self.assertEqual(row['stock'],8.5)
        self.assertIsNone(c.take(self.store,row['id'],slot,'user-alex','alex','Alex',now)[1])
        self.assertEqual((row['stock'],len(row['log'])),(8.5,1))
        c.undo(self.store,row['id'],entry['id'],'user-alex','alex',now)
        self.assertEqual((row['stock'],row['log']),(10,[]))

    def test_skipping_keeps_the_stock_and_future_doses_are_refused(self):
        row=self.add(stock=5); now=at('2026-12-21T08:10')
        c.take(self.store,row['id'],{'slot':'2026-12-21T08:00','status':'skipped'},'user-alex','alex','Alex',now)
        self.assertEqual(row['stock'],5)
        for slot in ('2026-12-22T08:00','2026-12-21T09:00','2026-12-19T08:00',None,'x'):
            with self.subTest(slot): self.assertRaises(ValueError,c.take,self.store,row['id'],{'slot':slot},'user-alex','alex','Alex',now)

    def test_when_needed_respects_gap_and_daily_limit(self):
        row=self.add(kind='needed',times=[],gap_hours=6,max_day=2); rid=row['id']
        give=lambda when,**x:c.take(self.store,rid,x,'user-alex','alex','Alex',at(when))
        give('2026-12-21T08:00')
        self.assertEqual(c.needed_state(row,at('2026-12-21T10:00'))['ready'],at('2026-12-21T14:00').isoformat())
        with self.assertRaisesRegex(ValueError,'too_early'): give('2026-12-21T10:00')
        self.assertEqual(c.needed_state(row,at('2026-12-21T14:00'))['ready'],'')
        give('2026-12-21T14:00')
        # The gap is over at 20:00, but two doses in 24 hours were the limit.
        state=c.needed_state(row,at('2026-12-21T21:00'))
        self.assertEqual((state['count'],state['ready']),(2,at('2026-12-22T08:00').isoformat()))
        give('2026-12-21T21:00',confirm=True)
        self.assertEqual(len(row['log']),3)

    def test_a_dose_given_at_night_can_be_entered_later(self):
        row=self.add(kind='needed',times=[],gap_hours=6)
        c.take(self.store,row['id'],{'time':'23:40'},'user-alex','alex','Alex',at('2026-12-22T00:15'))
        self.assertEqual(row['log'][0]['at'][:16],'2026-12-21T23:40')
        self.assertEqual(c.needed_state(row,at('2026-12-22T00:15'))['ready'],at('2026-12-22T05:40').isoformat())

    def test_days_left(self):
        self.assertEqual(c.days_left(self.add(stock=10,times=['08:00','20:00'])),5)
        self.assertEqual(c.days_left(self.add(stock=2,kind='weekdays',weekdays=[0])),14)
        self.assertEqual(c.days_left(self.add(stock=2,kind='interval',every=3,start='2026-12-21')),6)
        self.assertIsNone(c.days_left(self.add()))
        self.assertIsNone(c.days_left(self.add(stock=3,kind='needed',times=[])))

    def test_invalid_input_is_refused(self):
        for bad in ({'person':'nobody'},{'name':' '},{'times':[]},{'times':['25:00']},{'kind':'weekdays'},{'kind':'interval'},{'carers':['nobody']},{'stock':-1},{'stock':True},{'again':7},{'unknown':1},{'start':'2026-12-24','end':'2026-12-23'}):
            with self.subTest(bad): self.assertRaises(ValueError,self.add,**bad)
        self.assertEqual(self.store['medicines'],[])

    def test_log_stays_bounded(self):
        row=self.add(kind='needed',times=[])
        row['log']=[{'id':str(n),'slot':'','at':at('2026-01-01T08:00').isoformat(),'status':'taken','by':'','by_name':'','used':0} for n in range(600)]
        c.take(self.store,row['id'],{},'user-alex','alex','Alex',MON)
        self.assertEqual(len(row['log']),1)


class Reminders(unittest.TestCase):
    def setUp(self):
        self.store=c.initial(); self.phones={'alex':'mobile_app_alex','sam':'mobile_app_sam','oma':'mobile_app_oma'}
    def add(self,**extra):
        return c.save(self.store,{'medicine':{'person':'oma','name':'Drops','times':['08:00'],'carers':['alex','sam'],**extra}},'user-alex','alex',PEOPLE,MON)
    def tick(self,when): return [(x['type'],x['to']) for x in c.notices(self.store,at(when),self.phones)]

    def test_rings_once_again_and_then_tells_the_carers(self):
        self.add(again=15,missed=60)
        self.assertEqual(self.tick('2026-12-21T07:59'),[])
        self.assertEqual(self.tick('2026-12-21T08:00'),[('due','oma')])
        self.assertEqual(self.tick('2026-12-21T08:01'),[])
        self.assertEqual(self.tick('2026-12-21T08:15'),[('again','oma')])
        self.assertEqual(self.tick('2026-12-21T08:16'),[])
        self.assertEqual(self.tick('2026-12-21T09:00'),[('missed','alex'),('missed','sam')])
        self.assertEqual(self.tick('2026-12-21T09:01'),[])

    def test_a_taken_dose_is_quiet(self):
        row=self.add(); self.tick('2026-12-21T08:00')
        c.take(self.store,row['id'],{'slot':'2026-12-21T08:00'},'user-alex','alex','Alex',at('2026-12-21T08:05'))
        self.assertEqual(self.tick('2026-12-21T08:15')+self.tick('2026-12-21T09:30'),[])

    def test_without_an_own_phone_the_carers_are_reminded(self):
        del self.phones['oma']; self.phones['sam']='mobile_app_alex'
        self.add(); self.assertEqual(self.tick('2026-12-21T08:00'),[('due','alex')])

    def test_a_restart_catches_up_but_not_hours_later(self):
        self.add(); self.assertEqual(self.tick('2026-12-21T08:20'),[('due','oma')])
        self.store=c.initial(); self.add(missed=60); self.assertEqual(self.tick('2026-12-21T14:00'),[])

    def test_late_doses_are_followed_past_midnight(self):
        self.add(times=['23:30'],again=0,missed=60)
        self.assertEqual(self.tick('2026-12-21T23:30'),[('due','oma')])
        self.assertEqual(self.tick('2026-12-22T00:30'),[('missed','alex'),('missed','sam')])

    def test_paused_and_muted_medicines_are_quiet(self):
        self.add(paused=True); self.add(remind=False); self.assertEqual(self.tick('2026-12-21T08:00'),[])

    def test_refill_is_announced_once_in_the_daytime(self):
        row=self.add(stock=8,refill_days=7,remind=False)
        self.assertEqual(self.tick('2026-12-21T10:00'),[])
        c.take(self.store,row['id'],{'slot':'2026-12-21T08:00'},'user-alex','alex','Alex',at('2026-12-21T10:01'))
        self.assertEqual(self.tick('2026-12-21T22:00'),[])
        self.assertEqual(self.tick('2026-12-22T09:00'),[('refill','oma'),('refill','alex'),('refill','sam')])
        self.assertEqual(self.tick('2026-12-22T09:01'),[])
        c.restock(self.store,row['id'],30,'user-alex','alex'); self.assertEqual(row['stock'],37)

    def test_the_message_names_the_medicine_only_when_wanted(self):
        self.add(missed=60); jobs=c.notices(self.store,at('2026-12-21T09:00'),self.phones)
        texts=[c.message(x,'en',PEOPLE,tx) for x in jobs]
        self.assertEqual(texts[0],('Time for the medicine','08:00'))
        self.assertEqual(texts[1],('Medicine still open','Erna: 08:00'))
        self.store=c.initial(); self.add(show_name=True,dose='5 drops')
        self.assertEqual(c.message(c.notices(self.store,at('2026-12-21T08:00'),self.phones)[0],'de',PEOPLE,tx),('Zeit für das Medikament','Drops, 5 drops, 08:00'))

    def test_push_button_finds_exactly_its_dose(self):
        row=self.add(); job=c.notices(self.store,at('2026-12-21T08:00'),self.phones)[0]
        self.assertEqual(c.by_token(self.store,job['token']),(row,'2026-12-21T08:00'))
        for bad in ('','0'*24,None,job['token']+'0'): self.assertIsNone(c.by_token(self.store,bad))

    # ---- nobody there to be told: it must not look as if somebody had been ----
    def untold(self,row,when): return [bool(x.get('untold')) for x in c.view(row,at(when),'user-alex',PEOPLE)['today']]

    def test_without_any_phone_nothing_counts_as_sent(self):
        row=self.add(again=15,missed=60,stock=3,refill_days=7); phones=self.phones; self.phones={}
        self.assertEqual(self.tick('2026-12-21T08:00')+self.tick('2026-12-21T09:30'),[])
        self.assertEqual((row['sent'],row['refill_sent']),({},False)); self.assertEqual(self.untold(row,'2026-12-21T09:30'),[True])
        self.phones=phones
        self.assertEqual(sorted(self.tick('2026-12-21T09:31')),[('due','oma'),('missed','alex'),('missed','sam'),('refill','alex'),('refill','oma'),('refill','sam')])
        self.assertEqual(self.tick('2026-12-21T09:32'),[]); self.assertEqual(self.untold(row,'2026-12-21T09:32'),[False])

    def test_a_phone_that_comes_back_too_late_does_not_ring(self):
        row=self.add(); phones=self.phones; self.phones={}; self.tick('2026-12-21T08:00'); self.phones=phones
        self.assertEqual(self.tick('2026-12-21T12:30'),[]); self.assertEqual(self.untold(row,'2026-12-21T12:30'),[True])

    def test_the_second_ring_the_carers_and_the_refill_wait_for_a_phone_each(self):
        row=self.add(again=15,missed=60,stock=3,refill_days=7,carers=['alex']); mine=self.phones
        self.phones={'oma':mine['oma']}; self.assertEqual(self.tick('2026-12-21T08:00'),[('due','oma')])
        self.phones={}; self.assertEqual(self.tick('2026-12-21T08:20'),[]); self.phones={'oma':mine['oma']}; self.assertEqual(self.tick('2026-12-21T08:30'),[('again','oma')])
        self.assertEqual(self.tick('2026-12-21T09:00'),[('refill','oma')]); self.phones=mine; self.assertEqual(self.tick('2026-12-21T09:20'),[('missed','alex')]); self.assertEqual(self.tick('2026-12-21T09:21'),[])

    def test_a_refused_message_is_offered_again_but_not_for_ever(self):
        row=self.add(); tokens=set()
        for minute in range(3):
            jobs=c.notices(self.store,at(f'2026-12-21T08:0{minute}'),self.phones); self.assertEqual([x['type'] for x in jobs],['due']); tokens.add(jobs[0]['token']); c.refused(self.store,jobs)
        self.assertEqual(len(tokens),1); self.assertEqual(self.tick('2026-12-21T08:03'),[]); self.assertEqual(self.untold(row,'2026-12-21T08:05'),[True])

    def test_a_refused_refill_notice_stops_after_three_tries(self):
        self.add(stock=3,refill_days=7,remind=False)
        for minute in range(3): jobs=c.notices(self.store,at(f'2026-12-21T10:0{minute}'),self.phones); self.assertEqual({x['type'] for x in jobs},{'refill'}); c.refused(self.store,jobs)
        self.assertEqual(self.tick('2026-12-21T10:03'),[])

    def test_entries_of_older_versions_still_count_as_sent(self):
        row=self.add(again=15); row['sent']['2026-12-21T08:00']={'token':'0'*24,'again':False,'missed':False}
        self.assertEqual(self.tick('2026-12-21T08:05'),[]); self.assertEqual(self.untold(row,'2026-12-21T08:05'),[False]); self.assertEqual(self.tick('2026-12-21T08:15'),[('again','oma')])

    def test_the_nights_when_the_clock_changes(self):
        zone=ZoneInfo('Europe/Berlin'); utc=timezone.utc
        def night(day,times,start,minutes):
            self.store=c.initial(); c.save(self.store,{'medicine':{'person':'oma','name':'Drops','times':times,'again':15}},'user-alex','alex',PEOPLE,at('2027-01-01T07:00')); out=[]
            for n in range(minutes):
                now=(datetime.fromisoformat(start).replace(tzinfo=utc)+timedelta(minutes=n)).astimezone(zone); out+=[(x['type'],now.strftime('%H:%M %z')) for x in c.notices(self.store,now,self.phones)]
            return out
        # Spring: 02:30 does not exist. It rings right after the jump and again a real quarter of an hour later.
        self.assertEqual(night('2027-03-28',['02:30'],'2027-03-28T00:00',180),[('due','03:00 +0200'),('again','03:15 +0200')])
        self.assertEqual(night('2027-03-28',['01:55'],'2027-03-28T00:00',180),[('due','01:55 +0100'),('again','03:10 +0200')])
        # Autumn: 02:30 comes twice and rings once.
        self.assertEqual(night('2027-10-31',['02:30'],'2027-10-30T23:30',240),[('due','02:30 +0200'),('again','02:45 +0200')])
        self.assertEqual(night('2027-10-31',['02:50'],'2027-10-30T23:30',240),[('due','02:50 +0200'),('again','02:05 +0100')])
        # Home Assistant was off for a while: once it is back, one ring and the full wait before the next.
        self.assertEqual(night('2027-10-31',['02:30'],'2027-10-31T01:10',60),[('due','02:10 +0100'),('again','02:25 +0100')])


class Rooms(unittest.TestCase):
    def setUp(self): self.store=c.initial()
    def room(self,**extra): return c.save_room(self.store,'mia',{'style':'child','sleep':'19:30','wake':'06:45','wake_free':'07:30',**extra},PEOPLE)

    def test_wake_time_on_school_days_weekends_and_holidays(self):
        room=self.room(); breaks=[{'start':'2026-12-23','end':'2027-01-05'}]
        self.assertEqual(c.wake_time(room,date(2026,12,22),breaks),'06:45')
        self.assertEqual(c.wake_time(room,date(2026,12,26)),'07:30')
        self.assertEqual(c.wake_time(room,date(2026,12,23),breaks),'07:30')
        self.assertFalse(c.may_get_up(room,at('2026-12-22T06:44')))
        self.assertTrue(c.may_get_up(room,at('2026-12-22T06:45')))
        self.assertTrue(c.may_get_up(room,at('2026-12-22T19:29')))
        self.assertFalse(c.may_get_up(room,at('2026-12-22T19:30')))

    def test_black_and_white_for_e_ink_is_a_choice_per_display(self):
        self.room(); self.assertIs(c.room_view(self.store,'mia',MON)['eink'],False)
        self.room(eink=True); self.assertIs(c.room_view(self.store,'mia',MON)['eink'],True)
        # Displays saved before the choice existed stay in colour.
        del self.store['rooms']['mia']['eink']; self.assertIs(c.room_view(self.store,'mia',MON)['eink'],False)
        with self.assertRaises(ValueError): self.room(eink='yes')

    def test_sleep_after_midnight(self):
        room=self.room(sleep='00:30',wake='09:00',wake_free='10:00')
        self.assertTrue(c.may_get_up(room,at('2026-12-22T00:10')))
        self.assertFalse(c.may_get_up(room,at('2026-12-22T00:30')))
        self.assertTrue(c.may_get_up(room,at('2026-12-22T23:59')))

    def test_help_call_answer_and_repeat(self):
        self.room(help=True,contacts=['alex']); now=at('2026-12-21T21:00')
        row=c.ask_help(self.store,'mia',now)
        self.assertIsNone(c.ask_help(self.store,'mia',now+timedelta(seconds=10)))
        self.assertEqual(c.answer_help(self.store,row['token'],'Alex'),'mia')
        self.assertEqual(c.answer_help(self.store,row['token'],'Sam'),'mia')
        self.assertEqual(c.help_view(self.store,'mia',now)['coming'],'Alex')
        self.assertNotIn('token',c.help_view(self.store,'mia',now))
        self.assertIsNone(c.help_view(self.store,'mia',now+timedelta(minutes=31)))
        self.assertIsNone(c.answer_help(self.store,'0'*24,'Sam'))

    def test_help_needs_someone_else_to_notify(self):
        for bad in ({'help':True},{'help':True,'contacts':['mia']},{'sleep':'06:45'},{'style':'x'},{'winddown':7}):
            with self.subTest(bad): self.assertRaises(ValueError,self.room,**bad)
        self.assertEqual(self.store['rooms'],{})
        self.assertRaises(ValueError,c.ask_help,self.store,'mia',MON)

    def test_display_only_shows_released_medicines(self):
        self.room()
        for name,own in (('Shown',True),('Secret',False)):
            c.save(self.store,{'medicine':{'person':'mia','name':name,'times':['08:00'],'self_take':own}},'user-alex','alex',PEOPLE,MON)
        shown=c.room_view(self.store,'mia',MON)
        self.assertEqual([x['name'] for x in shown['medicines']],['Shown'])
        self.assertNotIn('contacts',shown); self.assertNotIn('Secret',str(shown))
        self.assertRaises(ValueError,c.room_view,self.store,'sam',MON)

    def test_store_shape_and_endpoint_rules(self):
        self.assertTrue(c.valid(c.initial()))
        for bad in (None,[],{'schema':2},{'schema':1,'medicines':{}}): self.assertFalse(c.valid(bad))
        for role in ('guest','kiosk','display','blocked'): self.assertFalse(policy.can_endpoint({'role':role},'care',{'action':'list'}))
        self.assertTrue(policy.can_endpoint({'role':'child'},'care',{'action':'take'}))
        for action in ('save','delete','history','room_save','restock'): self.assertFalse(policy.can_endpoint({'role':'child'},'care',{'action':action}))
        self.assertEqual({a for a in c.ACTIONS if policy.can_endpoint({'role':'child'},'care',{'action':a})},set(c.CHILD_ACTIONS))


class Module(unittest.TestCase):
    def test_the_module_can_be_switched_on(self):
        from care_tests import planner
        self.assertIs(planner.preferences({})['medicine_enabled'],False)
        self.assertIs(planner.preferences({'settings':{'medicine_enabled':True}})['medicine_enabled'],True)
        self.assertIs(planner.clean_preferences({'medicine_enabled':True})['medicine_enabled'],True)

if __name__=='__main__': unittest.main()
