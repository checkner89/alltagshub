import sys,types,unittest
from pathlib import Path
name='phase6_calendar_test_package'
p=types.ModuleType(name);p.__path__=[str(Path(__file__).resolve().parents[1]/'custom_components'/'haushalt_planer')]
sys.modules[name]=p
from phase6_calendar_test_package.calendar_read import CalendarReadSlots

class CalendarReadSlotsTests(unittest.TestCase):
    def test_per_account_and_global_limits(self):
        slots=CalendarReadSlots()
        self.assertFalse(slots.acquire(''))
        # The tablet, the phone and a week that is still on its way may share one account.
        for _ in range(3): self.assertTrue(slots.acquire('one'))
        self.assertFalse(slots.acquire('one'))
        for user in ('two','three','four','five','six'): self.assertTrue(slots.acquire(user))
        self.assertFalse(slots.acquire('seven'))
        slots.release('two'); slots.release('two')
        self.assertTrue(slots.acquire('seven')); self.assertEqual(len(slots.active),8)
        slots.release('one'); self.assertTrue(slots.acquire('one')); self.assertFalse(slots.acquire('one'))
    def test_release_allows_retry(self):
        slots=CalendarReadSlots(1)
        self.assertTrue(slots.acquire('a'))
        try:
            raise TimeoutError()
        except TimeoutError:
            pass
        finally:
            slots.release('a')
        self.assertTrue(slots.acquire('a'))
