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

    def test_todo_stable_id_and_calendar_counts(self):
        from household_test.connected_household import todo_import_rows,sync_todo,calendar_counts,record_audit,audit_view
        from datetime import datetime,timezone
        entity="todo.external"
        rows=todo_import_rows(entity,{entity:{"items":[{"uid":"1","summary":"Milk (2 l)","status":"needs_action"},{"uid":"1","summary":"Duplicate","status":"needs_action"},{"uid":"2","summary":"Done","status":"completed"}]}})
        self.assertEqual(len(rows),1)
        data={}
        self.assertEqual(sync_todo(data,rows)["added"],1)
        data["shopping"].clear()
        self.assertEqual(sync_todo(data,rows)["unchanged"],1)
        self.assertEqual(data["shopping"],[])
        events=[{"start":"2026-12-17","end":"2026-12-19","summary":"PRIVATE"}]
        days=calendar_counts(events,date(2026,12,17),timezone.utc)
        self.assertEqual([x["events"] for x in days],[1,1,0,0,0,0,0])
        self.assertNotIn("PRIVATE",repr(days))
        for _ in range(201): record_audit(data,"todo_import","admin",datetime.now(timezone.utc))
        self.assertEqual(len(audit_view(data)),200)
