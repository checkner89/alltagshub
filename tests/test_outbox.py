import sys,types,unittest
from copy import deepcopy
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo
root=Path(__file__).resolve().parents[1]/'custom_components'/'haushalt_planer'
if 'custom_components.haushalt_planer' not in sys.modules:
    for name,path in (('custom_components',root.parent),('custom_components.haushalt_planer',root)):
        module=types.ModuleType(name); module.__path__=[str(path)]; sys.modules.setdefault(name,module)
from custom_components.haushalt_planer import care as c,outbox,vitals as v

TZ=ZoneInfo('Europe/Berlin')
def at(text): return datetime.fromisoformat(text).replace(tzinfo=TZ)
class Handover(unittest.TestCase):
    """Due, on its way and answered are three states. A stop in between neither loses nor doubles a message."""
    def setUp(self):
        self.store=c.initial(); self.phones={'oma':'mobile_app_oma'}
        self.row=c.save(self.store,{'medicine':{'person':'oma','name':'Tropfen','times':['08:00'],'again':15}},'user','oma',{'oma':'Oma','alex':'Alex'},at('2026-12-20T09:00'))
    def minute(self,when,sending=(),phones=None):
        now=at(when); phones=self.phones if phones is None else phones; new=c.notices(self.store,now,phones)
        return outbox.left(self.store,now,set(sending),lambda j:c.wanted(self.store,j,now),lambda j:j['service'] in phones.values())+outbox.put(self.store,new,now)
    def restart(self): self.store=deepcopy(self.store)
    def kinds(self,rows): return [x['job']['type'] for x in rows]

    def test_stop_before_the_answer_offers_it_again_with_the_same_tag(self):
        first=self.minute('2026-12-21T08:00'); self.assertEqual(self.kinds(first),['due']); self.restart()
        second=self.minute('2026-12-21T08:01'); self.assertEqual(self.kinds(second),['due'])
        self.assertEqual(second[0]['id'],first[0]['id']); self.assertEqual(second[0]['job']['token'],first[0]['job']['token'])
        outbox.done(self.store,{second[0]['id']}); self.assertNotIn('outbox',self.store); self.assertEqual(self.minute('2026-12-21T08:02'),[])
    def test_stop_after_the_answer_sends_nothing_twice(self):
        rows=self.minute('2026-12-21T08:00'); outbox.done(self.store,{rows[0]['id']}); self.restart(); self.assertEqual(self.minute('2026-12-21T08:01'),[])
    def test_a_slow_handover_is_not_started_a_second_time(self):
        rows=self.minute('2026-12-21T08:00'); self.assertEqual(self.minute('2026-12-21T08:01',{rows[0]['id']}),[]); self.assertEqual(len(self.store['outbox']),1)
    def test_waits_for_a_phone_without_counting_and_gives_up_in_the_end(self):
        self.minute('2026-12-21T08:00'); self.assertEqual(self.minute('2026-12-21T08:01',phones={}),[]); self.assertEqual(self.store['outbox'][0]['n'],1)
        self.assertEqual([len(self.minute(f'2026-12-21T08:0{m}')) for m in range(2,6)],[1,1,0,0]); self.assertNotIn('outbox',self.store)
    def test_a_dose_that_was_taken_or_rang_again_is_not_repeated(self):
        self.minute('2026-12-21T08:00'); self.assertEqual(self.kinds(self.minute('2026-12-21T08:15')),['again'])
        c.take(self.store,self.row['id'],{'slot':'2026-12-21T08:00'},'user','oma','Oma',at('2026-12-21T08:16')); self.assertEqual(self.minute('2026-12-21T08:17'),[])
        self.assertNotIn('outbox',self.store)
    def test_an_old_message_is_dropped(self):
        self.minute('2026-12-21T08:00'); self.assertEqual(self.minute('2026-12-21T12:30'),[]); self.assertNotIn('outbox',self.store)
    def test_devices_are_never_switched_on_a_guess(self):
        store=v.initial(); row={'id':'x','done':{}}; store['profiles']=[row]; now=at('2026-12-21T08:00')
        self.assertFalse(v.wanted(store,{'profile':'x','what':'devices'},now)); self.assertTrue(v.wanted(store,{'profile':'x','what':'warn'},now)); self.assertFalse(v.wanted(store,{'profile':'gone','what':'warn'},now))
        step={'profile':'x','what':'step','step':{'slot':'2026-12-21T08:00|a'}}; self.assertTrue(v.wanted(store,step,now)); row['done']['2026-12-21T08:00|a']={'at':'08:01','by':''}; self.assertFalse(v.wanted(store,step,now))

if __name__=='__main__': unittest.main()
