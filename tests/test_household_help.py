"""Sick days, learned durations and how long the stock lasts."""
import unittest
from copy import deepcopy
from datetime import date, timedelta

from test_planner import planner
from test_homeoffice_091 import MONDAY, household, person, rows, task
from household_test.insights import duration_hints, household_insights, project_insights
from household_test.pantry import change_pantry, pantry_view


def span(kind, start, end):
    return {"kind": kind, "start": start, "end": end}


class SickDays(unittest.TestCase):
    def test_ill_means_no_tasks_no_work_but_at_home(self):
        data = household([person("alex", homeoffice=[0, 1, 2]), person("mia")], [task("a", count=7)])
        planner.set_time_off(data, {"new": span("sick", "2026-06-01", "2026-06-03")}, MONDAY, "alex")
        alex = data["people"][0]
        self.assertEqual((alex["sick"], alex["absences"]), ([{"start": "2026-06-01", "end": "2026-06-03"}], []))
        self.assertEqual([planner.time_off(alex, date(2026, 6, d)) for d in (1, 3, 4)], ["sick", "sick", ""])
        self.assertFalse(planner.home_on(alex, date(2026, 6, 2)))
        self.assertEqual({r["person"] for r in rows(data) if r["date"] <= "2026-06-03"}, {"mia"})
        self.assertIn("alex", {r["person"] for r in rows(data) if r["date"] > "2026-06-03"})

    def test_well_again_earlier_than_expected(self):
        data = household([person("alex"), person("mia")], [])
        planner.set_time_off(data, {"new": span("sick", "2026-06-01", "2026-06-05")}, MONDAY, "alex")
        planner.set_time_off(data, {"old": span("sick", "2026-06-01", "2026-06-05"), "new": span("sick", "2026-06-01", "2026-06-02")}, date(2026, 6, 3), "alex")
        self.assertEqual(data["people"][0]["sick"], [{"start": "2026-06-01", "end": "2026-06-02"}])
        planner.set_time_off(data, {"old": span("sick", "2026-06-01", "2026-06-02")}, date(2026, 6, 3), "alex")
        self.assertNotIn("sick", data["people"][0])

    def test_only_the_person_or_an_administrator(self):
        data = household([person("alex"), person("mia")], [])
        with self.assertRaises(ValueError):
            planner.set_time_off(data, {"people": ["mia"], "new": span("sick", "2026-06-01", "2026-06-01")}, MONDAY, "alex")

    def test_old_sick_days_are_forgotten(self):
        data = household([person("alex", sick=[{"start": "2025-01-01", "end": "2025-01-03"}, {"start": "2026-02-01", "end": "2026-02-03"}])], [])
        planner.set_time_off(data, {"new": span("home", "2026-06-01", "2026-06-01")}, MONDAY, "alex")
        self.assertEqual([x["start"] for x in data["people"][0]["sick"]], ["2026-02-01"])

    def test_streaks_pause_like_on_a_trip(self):
        self.assertEqual(planner.resting({"absences": [1], "sick": [2]}), [1, 2])

    def test_everybody_may_help_with_a_fixed_task(self):
        data = household([person("alex"), person("mia")], [task("a", fixed="alex", days=[0])])
        row = rows(data)[0]
        row.update(person="", person_name="")
        with self.assertRaises(ValueError):
            planner.self_assign(data, row["id"], "mia", False, MONDAY)
        planner.set_time_off(data, {"new": span("sick", "2026-06-01", "2026-06-01")}, MONDAY, "alex")
        row = rows(data)[0]
        self.assertEqual(row["person"], "")
        planner.self_assign(data, row["id"], "mia", False, MONDAY)
        self.assertEqual(rows(data)[0]["person"], "mia")


class LearnedDurations(unittest.TestCase):
    def setUp(self):
        self.data = household([person("alex")], [task("a", minutes=15), task("b", minutes=30)])
        def done(tid, n, minutes):
            day = (MONDAY - timedelta(weeks=n)).isoformat()
            self.data["weeks"].setdefault(day, []).append({"id": f"{tid}{n}", "task": tid, "name": tid, "date": day, "person": "alex", "minutes": 15, "done": True, "actual_minutes": minutes})
        self.done = done

    def test_median_of_what_was_recorded(self):
        for n, minutes in ((1, 26), (2, 24), (3, 90)):
            self.done("a", n, minutes)
        self.assertEqual(duration_hints(self.data, MONDAY), [{"task": "a", "name": "a", "minutes": 15, "usual": 25, "times": 3}])
        planner.set_task_duration(self.data, {"id": "a", "minutes": 25}, MONDAY)
        self.assertEqual(self.data["tasks"][0]["minutes"], 25)
        self.assertEqual(duration_hints(self.data, MONDAY), [])

    def test_too_few_or_too_close(self):
        self.done("a", 1, 40), self.done("a", 2, 40)
        for n in (1, 2, 3):
            self.done("b", n, 33)
        self.assertEqual(duration_hints(self.data, MONDAY), [])

    def test_kept_as_it_is(self):
        for n in (1, 2, 3):
            self.done("a", n, 25)
        with self.assertRaises(ValueError):
            planner.set_task_duration(self.data, {"id": "a", "minutes": 60}, MONDAY)
        planner.set_task_duration(self.data, {"id": "a", "minutes": 25, "keep": True}, MONDAY)
        self.assertEqual((self.data["tasks"][0]["minutes"], duration_hints(self.data, MONDAY)), (15, []))

    def test_only_administrators_see_the_hints(self):
        insights = household_insights(self.data, MONDAY)
        self.assertIn("durations", project_insights(insights, {"role": "admin"}))
        self.assertNotIn("durations", project_insights(insights, {"role": "member", "others": True}))
        self.assertNotIn("durations", project_insights(insights, {"role": "member"}))


class StockForecast(unittest.TestCase):
    def setUp(self):
        self.data = {"pantry": [], "shopping": []}
        change_pantry(self.data, {"action": "pantry_add", "name": "Milch", "quantity": 12, "unit": "l"}, False, date(2026, 5, 1))
        self.id = self.data["pantry"][0]["id"]

    def use(self, amount, day):
        change_pantry(self.data, {"action": "pantry_consume", "id": self.id, "amount": amount}, False, day)

    def test_days_left_from_booked_consumption(self):
        self.use(2, date(2026, 5, 2)), self.use(4, date(2026, 5, 12))
        self.assertNotIn("days_left", pantry_view(self.data, date(2026, 5, 22))[0])
        self.use(4, date(2026, 5, 22))
        row = pantry_view(self.data, date(2026, 5, 22))[0]
        self.assertEqual((row["quantity"], row["days_left"]), (2, 5))
        change_pantry(self.data, {"action": "pantry_restock", "id": self.id}, True, date(2026, 5, 22))
        self.assertEqual(self.data["shopping"][0]["quantity"], "9.2 l")

    def test_enough_left_means_no_shopping(self):
        self.use(1, date(2026, 5, 2)), self.use(1, date(2026, 5, 12)), self.use(1, date(2026, 5, 22))
        self.assertEqual(pantry_view(self.data, date(2026, 5, 22))[0]["days_left"], 90)
        with self.assertRaises(ValueError):
            change_pantry(self.data, {"action": "pantry_restock", "id": self.id}, True, date(2026, 5, 22))

    def test_a_short_time_says_nothing(self):
        for day in (2, 3, 4):
            self.use(2, date(2026, 5, day))
        self.assertNotIn("days_left", pantry_view(self.data, date(2026, 5, 6))[0])


if __name__ == "__main__":
    unittest.main()
