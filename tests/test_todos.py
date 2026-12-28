"""Personal to-do lists: private by default, sharing, repeating, reminders."""
from datetime import date,datetime,timedelta,timezone
from pathlib import Path
import sys, types, unittest

pkg=types.ModuleType('todos_tests')
pkg.__path__=[str(Path(__file__).resolve().parents[1]/'custom_components'/'haushalt_planer')]
sys.modules[pkg.__name__]=pkg
from todos_tests import todos as t

PEOPLE=['alex','kim']
NAMES={'alex':'Alex','kim':'Kim'}
NOW=datetime(2026,12,21,8,0,tzinfo=timezone.utc)  # a Monday


class Lists(unittest.TestCase):
    def setUp(self):
        self.store=t.initial(); self.row=self.do('list_save',list={'name':'Work'})
    def do(self,action,user='alex',now=NOW,**payload): return t.change(self.store,action,payload,'user-'+user,user,NAMES[user],PEOPLE,now)
    def add(self,**item): self.do('item_save',list=self.row['id'],item={'text':'Offer',**item}); return self.row['items'][-1]

    def test_private_until_shared(self):
        self.add(); rid=self.row['id']
        self.assertEqual(t.view(self.store,'user-kim','kim',NAMES),[])
        for action,extra in (('item_save',{'item':{'text':'x'}}),('clear_done',{}),('list_delete',{'confirmation':'DELETE_LIST'})): self.assertRaises(ValueError,self.do,action,'kim',list=rid,**extra)
        self.do('list_save',id=rid,list={'name':'Work','shared':['kim']})
        seen=t.view(self.store,'user-kim','kim',NAMES)[0]; self.assertEqual((seen['mine'],seen['owner_name'],len(seen['items'])),(False,'Alex',1)); self.assertNotIn('sent',seen['items'][0])
        self.do('item_save','kim',list=rid,item={'text':'From Kim'})
        # Only the owner changes, shares or deletes the list itself.
        self.assertRaises(ValueError,self.do,'list_save','kim',id=rid,list={'name':'x'}); self.assertRaises(ValueError,self.do,'list_delete','kim',list=rid,confirmation='DELETE_LIST')
        self.assertRaises(ValueError,self.do,'list_leave',list=rid); self.do('list_leave','kim',list=rid); self.assertEqual(t.view(self.store,'user-kim','kim',NAMES),[])

    def test_checks(self):
        for bad in ({'text':''},{'text':'x'*201},{'text':'x','due':'x'},{'text':'x','time':'08:00'},{'text':'x','repeat':'daily'},{'text':'x','due':'2026-12-21','remind':True},{'text':'x','y':1}):
            with self.subTest(bad): self.assertRaises(ValueError,t.clean_item,bad)
        for bad in ({'name':''},{'name':'x','colour':'x'},{'name':'x','shared':['alex']},{'name':'x','shared':['nobody']}):
            with self.subTest(bad): self.assertRaises(ValueError,self.do,'list_save',list=bad)
        self.assertRaises(ValueError,self.do,'list_delete',list=self.row['id'])

    def test_done_and_back(self):
        item=self.add(); self.do('item_done',list=self.row['id'],id=item['id'],on=True); self.assertEqual(item['by'],'Alex'); self.assertTrue(item['done'])
        self.do('item_done',list=self.row['id'],id=item['id'],on=False); self.assertEqual((item['done'],item['by']),('',''))
        self.do('item_done',list=self.row['id'],id=item['id'],on=True); self.do('clear_done',list=self.row['id']); self.assertEqual(self.row['items'],[])

    def test_repeating_comes_back_once(self):
        item=self.add(due='2026-12-01',repeat='weekly'); self.do('item_done',list=self.row['id'],id=item['id'],on=True)
        self.assertEqual([x['due'] for x in self.row['items'] if not x['done']],['2026-12-22'])
        self.do('item_done',list=self.row['id'],id=item['id'],on=False); self.assertEqual(len(self.row['items']),1)

    def test_next_dates(self):
        day=date(2027,1,29)
        for due,repeat,expected in (('2027-01-29','workdays','2027-02-01'),('2027-01-31','monthly','2027-02-28'),('2026-10-31','monthly','2027-01-31'),('2024-02-29','yearly','2027-02-28'),('2027-01-20','daily','2027-01-30')):
            with self.subTest(repeat=repeat,due=due): self.assertEqual(t.following(due,repeat,day),expected)

    def test_order_and_moving(self):
        a,b=self.add(text='A'),self.add(text='B'); self.do('item_order',list=self.row['id'],order=[b['id'],a['id']]); self.assertEqual([x['text'] for x in self.row['items']],['B','A'])
        self.assertRaises(ValueError,self.do,'item_order',list=self.row['id'],order=[a['id']])
        other=self.do('list_save',list={'name':'Private'}); self.do('item_save',list=self.row['id'],id=a['id'],to=other['id'],item={'text':'A'})
        self.assertEqual(([x['text'] for x in self.row['items']],[x['text'] for x in other['items']]),(['B'],['A']))

    def test_reminder_rings_once_per_phone(self):
        self.do('list_save',id=self.row['id'],list={'name':'Work','shared':['kim']}); item=self.add(due='2026-12-21',time='08:00',remind=True)
        self.assertEqual(t.notices(self.store,NOW-timedelta(minutes=1),{'alex':'a','kim':'k'}),[]); self.assertEqual(t.notices(self.store,NOW,{}),[])
        self.assertEqual([(x['service'],x['title'],x['text']) for x in t.notices(self.store,NOW,{'alex':'a','kim':'a'})],[('a','Work','Offer')]); self.assertEqual(t.notices(self.store,NOW,{'alex':'a'}),[])
        self.do('item_save',list=self.row['id'],id=item['id'],item={'text':'Offer','due':'2026-12-21','time':'09:00','remind':True}); self.assertEqual(len(t.notices(self.store,NOW+timedelta(hours=1),{'alex':'a'})),1)

    def test_old_done_items_go(self):
        item=self.add(); self.do('item_done',list=self.row['id'],id=item['id'],on=True); self.add(); last=self.row['items'][-1]
        self.do('item_done',now=NOW+timedelta(days=100),list=self.row['id'],id=last['id'],on=True); self.assertEqual([x['id'] for x in self.row['items']],[last['id']])
        self.assertTrue(t.valid(t.initial())); self.assertFalse(t.valid(None))

if __name__=='__main__': unittest.main()
