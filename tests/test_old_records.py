"""Households grow over many versions. A record written by an earlier one must never keep the app from opening."""
import copy
import unittest
from datetime import date, timedelta
from unittest.mock import patch
import test_planner  # noqa: F401 (registers the package without Home Assistant)
from household_test import snapshot as view
from household_test.pantry import daily_use
from household_test.planner import ensure

TODAY = date(2026, 12, 2)
def ago(days): return (TODAY - timedelta(days=days)).isoformat()


def household():
    data = {
        'people': [{'id': 'a', 'name': 'Alex', 'budget': 0, 'days': list(range(7)), 'absences': [], 'recurring': []}, {'id': 'm', 'name': 'Mila', 'budget': 60, 'days': list(range(7)), 'absences': [], 'recurring': []}],
        'tasks': [{'id': 't', 'name': 'Staubsaugen', 'days': [0, 2], 'minutes': 20, 'people': ['a', 'm'], 'room': '', 'fixed': '', 'difficulty': 'normal', 'priority': 'normal', 'mode': 'weekly', 'interval': 1, 'count': 1}],
        'weeks': {}, 'revision': 1, 'rooms': [], 'settings': {'shopping_enabled': True, 'pantry_enabled': True},
        'shopping': [{'id': 's', 'name': 'Reis', 'quantity': '1 kg', 'done': False, 'category': 'pantry', 'list_id': ''}],
        'shopping_products': [{'id': 'p', 'name': 'Reis', 'quantity': '500 g', 'category': 'pantry', 'barcode': '', 'price_cents': 199}],
        'shopping_spend': [{'id': 'b', 'date': ago(5), 'cents': 398, 'note': '', 'store': 'Markt', 'adjustment': 0,
                            'lines': [{'name': 'Reis', 'quantity': 2, 'unit': 'kg', 'cents': 398}]}],
        'pantry': [{'id': 'r', 'name': 'Reis', 'quantity': 5, 'unit': 'kg', 'minimum': 1, 'location': '', 'expiry': '', 'category': 'pantry'}],
        'pantry_history': [{'id': 'h%d' % n, 'stock_id': 'r', 'date': ago(40 - n * 8), 'before': 9 - n, 'after': 8 - n,
                            'unit': 'kg', 'kind': 'consume', 'name': 'Reis', 'location': ''} for n in range(5)],
    }
    ensure(data, TODAY)
    return data


class OldRecords(unittest.TestCase):
    def open(self, data):
        """Opens like the app does. Nothing may be left out, because that would hide the same mistake."""
        with patch.object(view._LOGGER, 'exception', side_effect=AssertionError('a part was left out')):
            return view.snapshot(data, TODAY, None, True, 'a')

    def test_bookings_without_a_name(self):
        # Stock bookings carried no name before 0.81.6. Opening the app failed on them in 0.91.0-beta.8 and beta.9.
        data = household()
        for row in data['pantry_history']: del row['name'], row['location']
        self.assertEqual(self.open(data)['pantry'][0]['days_left'], self.open(household())['pantry'][0]['days_left'])

    def test_bookings_of_an_item_that_is_gone(self):
        data = household()
        for row in data['pantry_history']: del row['name']; row['stock_id'] = 'gone'
        self.assertEqual(daily_use(data, TODAY), {})
        self.assertNotIn('days_left', self.open(data)['pantry'][0])

    def test_any_missing_part_of_a_record(self):
        rows = {'pantry_history': lambda d: d['pantry_history'], 'products': lambda d: d['shopping_products'],
                'receipt': lambda d: d['shopping_spend'][0]['lines'], 'week': lambda d: d['weeks'][next(iter(d['weeks']))]}
        # Without these a record is no record. Every version has written them.
        always = {('pantry_history', 'before'), ('pantry_history', 'after'), ('week', 'date'), ('week', 'person'), ('week', 'name'),
                  ('week', 'id'), ('week', 'minutes'), ('week', 'done'), ('week', 'task')}
        for name, pick in rows.items():
            for key in sorted({k for row in pick(household()) for k in row}):
                if (name, key) in always: continue
                for empty in (False, True):
                    with self.subTest(record=name, key=key, empty=empty):
                        data = household()
                        for row in pick(data):
                            if empty: row[key] = None
                            else: row.pop(key, None)
                        self.open(data)

    def test_a_broken_extra_never_stops_the_page(self):
        data = household(); view._told.clear()
        with patch.object(view, 'household_insights', side_effect=KeyError('name')), patch.object(view, 'item_prices', side_effect=ValueError()), \
                self.assertLogs(view._LOGGER, 'ERROR') as seen:
            out = view.snapshot(data, TODAY, None, True, 'a'); view.snapshot(copy.deepcopy(data), TODAY, None, True, 'a')
        self.assertEqual((out['insights'], out['shopping_prices']), ({}, {})); self.assertEqual(out['pantry'][0]['name'], 'Reis')
        self.assertEqual(len(seen.records), 2, 'once per part, not with every refresh')


if __name__ == '__main__': unittest.main()
