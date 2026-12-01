import unittest
from test_planner import package
from household_test.finance import change_finance,change_plan,materialize_contract,next_contract_date
class RecurringFinanceTests(unittest.TestCase):
    def setUp(self):
        self.data={}
        self.book='a'*32
        self.contract='b'*32
        change_finance(self.data,{'action':'create','id':self.book,'name':'Household'},'owner',{'owner'})
        change_plan(self.data,{'action':'add','collection':'contracts','id':self.contract,'book_id':self.book,'revision':0,'title':'Rent','amount':100000,'interval':'monthly','next_date':'2027-01-31'},'owner')
        self.p={'action':'materialize','id':self.contract,'book_id':self.book,'revision':1,'date':'2027-01-31','confirmation':'PLAN'}
    def test_explicit_planned_and_month_end(self):
        self.assertTrue(materialize_contract(self.data,self.p,'owner'))
        b=self.data['books'][self.book]
        self.assertEqual(len(b['entries']),1)
        self.assertEqual(next(iter(b['entries'].values()))['status'],'planned')
        self.assertEqual(b['contracts'][self.contract]['next_date'],'2027-02-28')
        with self.assertRaises(ValueError): materialize_contract(self.data,self.p,'owner')
        materialize_contract(self.data,{**self.p,'revision':2,'date':'2027-02-28'},'owner')
        self.assertEqual(b['contracts'][self.contract]['next_date'],'2027-03-31')
    def test_permissions_confirmation_and_revision(self):
        with self.assertRaises(PermissionError): materialize_contract(self.data,self.p,'outsider')
        with self.assertRaises(ValueError): materialize_contract(self.data,{**self.p,'confirmation':''},'owner')
        with self.assertRaises(ValueError): materialize_contract(self.data,{**self.p,'date':'2027-02-01'},'owner')
        self.assertEqual(self.data['books'][self.book]['entries'],{})
    def test_quarter_and_leap(self):
        self.assertEqual(next_contract_date('2024-02-29','yearly',29),'2025-02-28')
        self.assertEqual(next_contract_date('2026-11-30','quarterly',31),'2027-02-28')
