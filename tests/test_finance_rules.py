import unittest
from uuid import uuid4
from test_planner import package
from household_test import finance, bank_import

USER='u1'
def book():
    data={'books':{}}
    bid=uuid4().hex
    finance.change_finance(data,{'action':'create','id':bid,'name':'Konto'},USER,{USER})
    return data,bid

class FinanceRuleTests(unittest.TestCase):
    def rule(self,data,bid,match,category,direction='any',action='add',rid=None):
        b=data['books'][bid]
        return finance.change_rule(data,{'book_id':bid,'revision':b['revision'],'action':action,'id':rid or uuid4().hex,'match':match,'category':category,'direction':direction},USER)
    def test_rules_categorize_imports_and_existing_bookings(self):
        data,bid=book();b=data['books'][bid]
        bank_import.add_rows(b,[{'date':'2026-11-02','amount':2350,'direction':'expense','note':'REWE Markt Berlin','import_key':'k1'},{'date':'2026-11-03','amount':900,'direction':'expense','note':'Stadtwerke','import_key':'k2'}],USER,'file')
        self.assertEqual({r['category'] for r in b['entries'].values()},{'Bank'})
        self.assertTrue(self.rule(data,bid,'rewe','Lebensmittel'))
        self.assertTrue(finance.change_rule(data,{'book_id':bid,'revision':b['revision'],'action':'apply'},USER))
        cats={r['note']:r['category'] for r in b['entries'].values()}
        self.assertEqual(cats['REWE Markt Berlin'],'Lebensmittel');self.assertEqual(cats['Stadtwerke'],'Bank')
        self.assertFalse(finance.change_rule(data,{'book_id':bid,'revision':b['revision'],'action':'apply'},USER))
        bank_import.add_rows(b,[{'date':'2026-11-05','amount':1200,'direction':'expense','note':'rewe to go','import_key':'k3'}],USER,'file')
        self.assertEqual([r['category'] for r in b['entries'].values() if r['import_key']=='k3'],['Lebensmittel'])
    def test_direction_and_validation(self):
        data,bid=book();b=data['books'][bid]
        self.rule(data,bid,'Gehalt','Einkommen','income')
        self.assertIsNone(finance.categorize(b,'expense','Gehalt Rückbuchung'))
        self.assertEqual(finance.categorize(b,'income','GEHALT November'),'Einkommen')
        for match,cat,direction in (('x','A','any'),('ok','','any'),('ok','A','sideways')):
            with self.subTest(match=match), self.assertRaises(ValueError): self.rule(data,bid,match,cat,direction)
        with self.assertRaises(ValueError): self.rule(data,bid,'gehalt','Doppelt','income')
        with self.assertRaises(PermissionError):
            finance.change_rule(data,{'book_id':bid,'revision':b['revision'],'action':'apply'},'other')
