"""Calendar selection and event projection regression tests."""
import sys,types,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
PACKAGE=ROOT/'custom_components'/'haushalt_planer'
# Load standalone modules without importing Home Assistant runtime.
name='calendar_test_package'
package=types.ModuleType(name)
package.__path__=[str(PACKAGE)]
sys.modules[name]=package
from calendar_test_package.calendar_read import clean_calendar_ids,calendar_events
from calendar_test_package.access_policy import can_endpoint

class CalendarReadTests(unittest.TestCase):
    def test_calendar_selection(self):
        self.assertEqual(clean_calendar_ids(['calendar.home','calendar.work']),['calendar.home','calendar.work'])
        for bad in (None,[],['calendar.home']*2,['light.bad'],[''],['calendar.'+str(i) for i in range(21)]):
            with self.assertRaises(ValueError): clean_calendar_ids(bad)
    def test_event_projection(self):
        entity='calendar.home'
        result=calendar_events({entity:{'events':[{'summary':'<test>','start':'2026-12-01','end':'2026-12-02','description':'secret'}, {'start':'bad','end':'2026-12-02'}, {'start':'2026-12-02','end':'2026-12-01'}]}},entity)
        self.assertEqual(result,[{'calendar':entity,'start':'2026-12-01','end':'2026-12-02','summary':'<test>'}])
    def test_restricted_roles_cannot_query_calendar(self):
        for role in ('child','guest','kiosk','display','blocked'):
            self.assertFalse(can_endpoint({'role':role},'calendar_read'))
        for role in ('admin','legacy','member'):
            self.assertTrue(can_endpoint({'role':role},'calendar_read'))
