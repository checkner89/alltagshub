"""All purchases here are fictional."""
from datetime import date
import unittest
from test_planner import planner
from household_test.shopping_stats import shopping_stats
from household_test import household_tools as tools

TODAY=date(2026,12,14)
def line(name,cents,quantity=1,unit='piece',**x): return dict(name=name,cents=cents,quantity=quantity,unit=unit,**x)

class ShoppingStatsTests(unittest.TestCase):
    def setUp(self):
        self.data={**planner.initial(),'shopping_stores':[{'id':'s','name':'Markt am Park'}],'shopping_spend':[
            dict(id='1',date='2026-12-01',cents=1000,note='Markt am Park',store='s',adjustment=0,lines=[line('Milch',250,2),line('Kartoffeln',750,1.5,'kg')]),
            dict(id='2',date='2026-12-05',cents=2000,note='markt am  park',adjustment=-100,lines=[line('milch',150),line('Milch',150),line('Käse',1800,500,'g')]),
            dict(id='3',date='2026-11-20',cents=3000,note='',actor='Alex'),
            dict(id='4',date='2026-11-21',cents=-500,note=''),
            dict(id='5',date='2026-01-10',cents=900,note='Hofladen',adjustment=0,lines=[line('Milch',900,6,'l')]),
            dict(id='6',date='2025-12-31',cents=9999,note='')]}

    def test_spending_average_and_refunds(self):
        r=shopping_stats(self.data,TODAY,3)
        self.assertEqual((r['spent_cents'],r['refund_cents'],r['count'],r['average_cents'],r['receipts']),(5500,500,3,2000,2))
        self.assertEqual(r['monthly'],[dict(month='2026-10',cents=0),dict(month='2026-11',cents=2500),dict(month='2026-12',cents=3000)])
        self.assertEqual(shopping_stats(self.data,TODAY,1)['count'],2)
        year=shopping_stats(self.data,TODAY,12); self.assertEqual((year['count'],len(year['monthly']),year['monthly'][0]['month']),(4,12,'2026-01'))

    def test_stores_are_joined_by_name(self):
        stores=shopping_stats(self.data,TODAY,3)['stores']
        self.assertEqual([(x['name'].casefold().split(),x['count'],x['cents'],x['average_cents']) for x in stores],[([],1,3000,3000),(['markt','am','park'],2,3000,1500)])

    def test_items_count_purchases_and_price_per_unit(self):
        items={x['name'].casefold():x for x in shopping_stats(self.data,TODAY,3)['items']}
        milk=items['milch']; self.assertEqual((milk['count'],milk['cents'],milk['quantity'],milk['per_unit'],milk['last']),(2,550,4,138,'2026-12-05'))
        self.assertEqual((items['kartoffeln']['unit'],items['kartoffeln']['per_unit']),('g',500))
        self.assertEqual(items['käse']['per_unit'],3600)
        # Pieces and litres together have no common price.
        milk={x['name']:x for x in shopping_stats(self.data,TODAY,12)['items']}['Milch']; self.assertNotIn('per_unit',milk); self.assertEqual(milk['count'],3)

    def test_a_linked_product_joins_the_same_name_without_a_link(self):
        self.data['shopping_spend'][0]['lines'][0]['product_id']='p1'
        self.assertEqual({x['name'].casefold():x['count'] for x in shopping_stats(self.data,TODAY,3)['items']}['milch'],2)

    def test_purchases_newest_first_and_empty_household(self):
        r=shopping_stats(self.data,TODAY,3); self.assertEqual([x['id'] for x in r['purchases']],['2','1','4','3'])
        self.assertEqual(r['purchases'][0]['adjustment'],-100)
        empty=shopping_stats(planner.initial(),TODAY,1); self.assertEqual((empty['count'],empty['average_cents'],empty['items'],empty['purchases']),(0,0,[],[]))
        for bad in (0,2,'3',True,None):
            with self.assertRaises(ValueError): shopping_stats(self.data,TODAY,bad)

    def test_reading_needs_the_module_and_changes_nothing(self):
        prefs=planner.preferences(self.data); before=repr(self.data)
        call=lambda prefs: tools.shared(self.data,dict(area='shopping',op='stats',months=3),TODAY,'a','Alex',prefs)
        self.assertEqual(call({**prefs,'shopping_enabled':True})['count'],3); self.assertEqual(repr(self.data),before)
        with self.assertRaises(PermissionError): call({**prefs,'shopping_enabled':False})

if __name__=='__main__': unittest.main()
