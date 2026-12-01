import sys,types,unittest
from datetime import date
from pathlib import Path
from uuid import uuid4
name='finance_phase5_test_package'
p=types.ModuleType(name);p.__path__=[str(Path(__file__).resolve().parents[1]/'custom_components'/'haushalt_planer')]
sys.modules[name]=p
from finance_phase5_test_package.finance import change_finance
from finance_phase5_test_package.finance_templates import change_templates,generate_due,annual_report,advance
class FinanceTemplatesTests(unittest.TestCase):
    def setUp(self):
        self.data={};self.user='owner';self.bookid=uuid4().hex;self.tid=uuid4().hex
        change_finance(self.data,{'action':'create','id':self.bookid,'name':'Book'},self.user,{self.user})
        self.book=self.data['books'][self.bookid]
        self.today=date(2026,3,31)
    def create(self,**changes):
        p={'book_id':self.bookid,'revision':self.book['revision'],'id':self.tid,'action':'add','title':'Internet','amount':2999,'direction':'expense','category':'Utility','frequency':'monthly','next_date':'2026-01-31','anchor_day':31,'automatic':True,**changes}
        return change_templates(self.data,p,self.user,self.today)
    def test_recurrence_month_end_and_idempotency(self):
        self.assertTrue(self.create())
        self.assertTrue(generate_due(self.book,self.today.isoformat(),self.user,True))
        self.assertEqual(sorted(x['date'] for x in self.book['entries'].values()),['2026-01-31','2026-02-28','2026-03-31'])
        self.assertEqual(self.book['templates'][self.tid]['next_date'],'2026-04-30')
        self.assertFalse(generate_due(self.book,self.today.isoformat(),self.user,True))
        report=annual_report(self.book,2026);self.assertEqual(report['planned_expense'],8997);self.assertEqual(report['booked_expense'],0)
    def test_no_access_and_owner_only_automation(self):
        self.book['members']=['member'];self.create()
        p={'book_id':self.bookid,'revision':self.book['revision'],'id':self.tid,'action':'delete','confirmation':'DELETE'}
        with self.assertRaises(PermissionError): change_templates(self.data,p,'outsider',self.today)
        with self.assertRaises(PermissionError): change_templates(self.data,p,'member',self.today)
        self.assertEqual(advance('2028-01-31',1,31),'2028-02-29')
