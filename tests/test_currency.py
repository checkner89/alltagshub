import re
import unittest
from pathlib import Path
from test_planner import package
from household_test import bank_import, currency, finance, household_sources, planner

STATIC=Path(__file__).parents[1]/'custom_components/haushalt_planer/static'

class CurrencyTest(unittest.TestCase):
    def test_own_choice_then_home_assistant_then_euro(self):
        self.assertEqual(currency.household_currency('CHF','USD'),'CHF')
        self.assertEqual(currency.household_currency('','USD'),'USD')
        self.assertEqual(currency.household_currency('','KWD'),'EUR')
        self.assertEqual(currency.household_currency(None,None),'EUR')

    def test_preference_is_checked_and_empty_by_default(self):
        self.assertEqual(planner.preferences({})['currency'],'')
        self.assertEqual(planner.clean_preferences({'currency':'GBP'})['currency'],'GBP')
        for bad in ('KWD','usd','<b>',None,1):
            with self.assertRaises(ValueError): planner.clean_preferences({'currency':bad})

    def test_panel_offers_the_same_currencies(self):
        listed=re.search(r"CURRENCIES='(.*?)'",(STATIC/'money.js').read_text(encoding='utf-8'))[1]
        self.assertEqual(tuple(re.findall('[A-Z]{3}',listed)),currency.CURRENCIES)

    def test_finance_book_keeps_its_currency(self):
        data={}
        finance.change_finance(data,{'action':'create','id':'a'*32,'name':'Test','currency':'USD'},'u',{'u'})
        self.assertEqual(data['books']['a'*32]['currency'],'USD')
        with self.assertRaises(ValueError): finance.change_finance(data,{'action':'create','id':'b'*32,'name':'Test','currency':'KWD'},'u',{'u'})

    def test_amounts_with_other_signs(self):
        for text,cents in (('$1,234.50',123450),('12.99 USD',1299),('CHF 3.20',320),('-£5.00',-500),('1.234,56 €',123456),('(4.00)',-400),('1 234,50 kr',123450),('12,50 zł',1250),('R$ 1.234,50',123450),('1.250 Ft',125000),('A$3.20',320)):
            self.assertEqual(bank_import.parse_amount(text),cents,text)
        self.assertEqual(household_sources.receipt_cents('6.36 USD'),636)
        for text in ('$6.36','6,36 kr','6,36 zł','R$ 6,36','SEK 6,36'): self.assertEqual(household_sources.receipt_cents(text),636,text)

    def test_units_are_a_choice_and_sensors_in_miles_are_converted(self):
        self.assertEqual(planner.preferences({})['units'],'')
        self.assertEqual(planner.clean_preferences({'units':'uk'})['units'],'uk')
        for bad in ('imperial',None,1):
            with self.assertRaises(ValueError): planner.clean_preferences({'units':bad})
        self.assertEqual(currency.sensor_km(1000.0,'mi'),1609)
        self.assertEqual(currency.sensor_km(1000.9,'km'),1000)

if __name__=='__main__': unittest.main()
