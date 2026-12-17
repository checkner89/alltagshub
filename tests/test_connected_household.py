"""Local connected household service regression fixtures."""
import unittest
from datetime import date
from test_planner import package
from household_test.connected_household import week_overview,task_preview,verify_preview

class ConnectedHouseholdTests(unittest.TestCase):
    def test_empty_overview_and_disabled_modules(self):
        data={"revision":0,"weeks":{},"people":[],"tasks":[],"settings":{"shopping_enabled":False,"pantry_enabled":False,"meals_enabled":False}}
        report=week_overview(data,date(2026,12,17))
        self.assertEqual(len(report["days"]),7)
        self.assertEqual(report["recorded_weeks"],[])
        self.assertNotIn("open_shopping",report)
        self.assertNotIn("expiring_lots",report)
        self.assertNotIn("planned_meals",report)
    def test_preview_rejects_missing_and_stale(self):
        data={"revision":1,"weeks":{}}
        with self.assertRaises(ValueError): task_preview(data,"missing")
        with self.assertRaises(ValueError): verify_preview(data,{"revision":0,"id":"missing"})
