"""A word of warning before a week gets too full."""
import unittest
from datetime import date

from test_planner import planner
from household_test.insights import heavy_weeks, household_insights, project_insights

TODAY = date(2026, 6, 3)


def row(day, person, minutes, **more):
    return {"id": f"{day}{person}{minutes}", "task": "t", "date": day, "person": person, "minutes": minutes, "done": False, **more}


def data(budget=0, weeks=None):
    base = {"people": [{"id": "alex", "name": "Alex", "budget": budget}, {"id": "mila", "name": "Mila", "budget": 0}], "tasks": [{"id": "t"}, {"id": "p", "allocation": "pool"}], "weeks": {"2026-06-01": []}}
    base["weeks"].update(weeks or {})
    return base


PAST = {f"2026-05-{d:02}": [row(f"2026-05-{d:02}", "alex", 100, done=True)] for d in (4, 11, 18, 25)}


class HeavyWeeks(unittest.TestCase):
    def test_measured_by_the_usual_week(self):
        preview = [row("2026-06-09", "alex", 60), row("2026-06-11", "alex", 100)]
        found = heavy_weeks(data(weeks=PAST), TODAY, preview)
        self.assertEqual(found, [{"person": "alex", "name": "Alex", "week": "2026-06-08", "next": True, "planned": 160, "limit": 100, "budget": False, "day": "2026-06-11", "day_minutes": 100}])
        self.assertEqual(heavy_weeks(data(weeks=PAST), TODAY, [row("2026-06-09", "alex", 140)]), [], "a little more is no reason to worry")
        self.assertEqual(heavy_weeks(data(), TODAY, preview), [], "nothing to compare with yet")

    def test_measured_by_the_own_budget(self):
        self.assertEqual([(x["planned"], x["limit"], x["budget"]) for x in heavy_weeks(data(90), TODAY, [row("2026-06-09", "alex", 100)])], [(100, 90, True)])
        self.assertEqual(heavy_weeks(data(100), TODAY, [row("2026-06-09", "alex", 100)]), [])

    def test_a_week_that_is_done_is_no_warning(self):
        now = {"2026-06-01": [row("2026-06-02", "alex", 200, done=True), row("2026-06-05", "alex", 50, skipped=True)]}
        self.assertEqual(heavy_weeks(data(90, now), TODAY, []), [])

    def test_tasks_nobody_has_time_for(self):
        preview = [row("2026-06-09", "", 30), row("2026-06-10", "", 20, manual=True), {**row("2026-06-10", "", 20), "task": "p"}]
        self.assertEqual([(x["tasks"], x["planned"], x["person"]) for x in heavy_weeks(data(), TODAY, preview)], [(1, 30, "")])

    def test_members_without_insight_only_see_their_own(self):
        base = {"people": [{"id": "alex", "name": "Alex", "budget": 90}, {"id": "mila", "name": "Mila", "budget": 90}], "tasks": [], "weeks": {}, "settings": {}}
        found = household_insights(base, TODAY, "alex", [row("2026-06-09", "alex", 100), row("2026-06-09", "mila", 100)])
        self.assertEqual([x["person"] for x in project_insights(found, {"role": "member", "others": False})["heavy"]], ["alex"])
        self.assertEqual(len(project_insights(found, {"role": "admin"})["heavy"]), 2)
        self.assertEqual(project_insights(found, {"role": "child"}), {})
