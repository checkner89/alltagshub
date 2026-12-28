"""Working from home: usual days, a choice every week, single weeks and tasks that go there first."""
import unittest
from copy import deepcopy
from datetime import date

from test_planner import planner


MONDAY = date(2026, 6, 1)


def person(pid, **extra):
    return {"id": pid, "name": pid.title(), "days": list(range(7)), "budget": 0, "absences": [], "entity": "", **extra}


def task(tid, **extra):
    return {"id": tid, "name": tid, "planned": True, "days": list(range(7)), "count": 1, "fixed": "", "mode": "weekly",
            "every": 1, "minutes": 20, "anchor": MONDAY.isoformat(), **extra}


def household(people, tasks):
    data = planner.initial()
    planner.configure(data, people, tasks, MONDAY, True)
    return data


def rows(data, tid=None):
    return [r for r in data["weeks"][MONDAY.isoformat()] if tid is None or r["task"] == tid]


class HomeofficeDays(unittest.TestCase):
    def test_usual_days_single_weeks_and_a_choice_every_week(self):
        alex = person("alex", homeoffice=[1, 3])
        self.assertTrue(planner.home_on(alex, date(2026, 6, 2)))
        self.assertFalse(planner.home_on(alex, date(2026, 6, 1)))
        alex["homeoffice_weeks"] = {"2026-06-08": [0]}
        self.assertTrue(planner.home_on(alex, date(2026, 6, 8)))
        self.assertFalse(planner.home_on(alex, date(2026, 6, 9)), "an entered week replaces the usual days")
        self.assertTrue(planner.home_on(alex, date(2026, 6, 16)), "the week after is as usual again")
        alex["homeoffice_mode"] = "weekly"
        self.assertFalse(planner.home_on(alex, date(2026, 6, 16)), "nothing entered yet")

    def test_wrong_values_are_refused(self):
        for bad in ({"homeoffice_mode": "x"}, {"homeoffice_weeks": []}, {"homeoffice_weeks": {"2026-06-02": [1]}},
                    {"homeoffice_weeks": {"2026-06-01": [7]}}, {"homeoffice_weeks": {"x": [1]}}):
            with self.subTest(bad=bad), self.assertRaises(ValueError):
                planner.clean([person("alex", **bad)], [])

    def test_everybody_changes_only_their_own_days(self):
        data = household([person("alex", homeoffice=[1]), person("mia")], [])
        planner.set_homeoffice(data, {"week": "2026-06-08", "days": [4, 2]}, MONDAY, "alex")
        self.assertEqual(data["people"][0]["homeoffice_weeks"], {"2026-06-08": [2, 4]})
        planner.set_homeoffice(data, {"week": "2026-06-08", "days": None}, MONDAY, "alex")
        self.assertNotIn("homeoffice_weeks", data["people"][0])
        with self.assertRaises(ValueError):
            planner.set_homeoffice(data, {"person": "mia", "week": "2026-06-08", "days": [1]}, MONDAY, "alex")
        planner.set_homeoffice(data, {"person": "mia", "mode": "weekly", "days": [], "ask": True}, MONDAY, "alex", True)
        self.assertEqual((data["people"][1]["homeoffice_mode"], data["people"][1]["homeoffice_ask"]), ("weekly", True))
        for payload in ({"week": "2026-05-25", "days": [1]}, {"week": "2026-06-02", "days": [1]}, {"week": "2027-06-07", "days": [1]}, {"week": None, "days": [1]}):
            with self.subTest(payload=payload), self.assertRaises(ValueError):
                planner.set_homeoffice(data, payload, MONDAY, "alex")
        with self.assertRaises(ValueError):
            planner.set_homeoffice(data, {"week": "2026-06-08", "days": [1]}, MONDAY, "")

    def test_old_weeks_are_dropped(self):
        data = household([person("alex", homeoffice_weeks={"2026-03-02": [1], "2026-05-25": [2]})], [])
        planner.set_homeoffice(data, {"week": "2026-06-01", "days": [0]}, MONDAY, "alex")
        self.assertEqual(list(data["people"][0]["homeoffice_weeks"]), ["2026-05-25", "2026-06-01"])


class HomeofficePlanning(unittest.TestCase):
    def test_marked_tasks_go_to_whoever_is_at_home(self):
        chores = [task("laundry", prefer_home=True, count=2), task("dishwasher", prefer_home=True), task("vacuum", minutes=40), task("bins", minutes=40)]
        data = household([person("alex", homeoffice=[1, 3]), person("mia")], chores)
        for name in ("laundry", "dishwasher"):
            for r in rows(data, name):
                self.assertEqual(r["person"], "alex")
                self.assertIn(date.fromisoformat(r["date"]).weekday(), (1, 3))
                self.assertTrue(r["allocation_info"]["home"])
        # What is left evens the week out again.
        self.assertEqual({r["person"] for r in rows(data) if r["task"] in ("vacuum", "bins")}, {"mia"})

    def test_nobody_at_home_or_no_time_left_means_as_usual(self):
        data = household([person("alex"), person("mia")], [task("laundry", prefer_home=True)])
        self.assertTrue(rows(data)[0]["person"])
        data = household([person("alex", homeoffice=[1], budget=10), person("mia", budget=100)], [task("laundry", prefer_home=True)])
        self.assertEqual(rows(data)[0]["person"], "mia")

    def test_a_fixed_person_gets_a_day_at_home(self):
        data = household([person("alex", homeoffice=[3]), person("mia", homeoffice=[0])], [task("laundry", prefer_home=True, fixed="alex")])
        self.assertEqual([(r["person"], r["date"]) for r in rows(data)], [("alex", "2026-06-04")])

    def test_rotation_keeps_its_turns_and_only_picks_the_day(self):
        data = household([person("alex", homeoffice=[2]), person("mia", homeoffice=[4])], [task("bath", prefer_home=True, allocation="rotation", count=2)])
        self.assertEqual({(r["person"], r["date"]) for r in rows(data)}, {("alex", "2026-06-03"), ("mia", "2026-06-05")})

    def test_a_changed_day_replans_this_week_but_not_for_a_later_one(self):
        data = household([person("alex", homeoffice=[1]), person("mia")], [task("laundry", prefer_home=True), task("vacuum")])
        before = deepcopy(rows(data))
        planner.set_homeoffice(data, {"week": "2026-06-15", "days": [4]}, MONDAY, "alex")
        self.assertEqual(rows(data), before)
        planner.set_homeoffice(data, {"week": "2026-06-01", "days": [4]}, MONDAY, "alex")
        self.assertEqual([r["date"] for r in rows(data, "laundry")], ["2026-06-05"])

    def test_the_choice_for_all_tasks_at_once(self):
        data = household([person("alex", homeoffice=[1])], [task("laundry"), task("pool", allocation="pool"), task("bins", prefer_home=True)])
        planner.set_homeoffice_tasks(data, ["laundry"], MONDAY)
        self.assertEqual([t["id"] for t in data["tasks"] if t.get("prefer_home")], ["laundry"])
        for bad in (["pool"], ["nope"], "laundry", [1]):
            with self.subTest(bad=bad), self.assertRaises(ValueError):
                planner.set_homeoffice_tasks(data, bad, MONDAY)

    def test_question_on_sunday_only_while_the_next_week_is_empty(self):
        reminder = {"enabled": True, "service": "mobile_app_test", "daily_tasks": False, "time": "18:00", "language": "en"}
        data = household([person("alex", homeoffice_mode="weekly", homeoffice_ask=True, reminder=reminder)], [])
        sunday = date(2026, 6, 7)
        jobs = planner.reminder_jobs(data, sunday, "18:00")
        self.assertEqual([j["key"] for j in jobs], ["alex:homeoffice"])
        self.assertIn("next week", jobs[0]["message"])
        self.assertEqual(planner.reminder_jobs(data, date(2026, 6, 6), "18:00"), [])
        planner.set_homeoffice(data, {"week": "2026-06-08", "days": []}, MONDAY, "alex")
        self.assertEqual(planner.reminder_jobs(data, sunday, "18:00"), [], "a week without a day at home is an answer as well")


class TimeOff(unittest.TestCase):
    def test_days_off_end_work_from_home_and_only_being_away_ends_tasks(self):
        data = household([person("alex", homeoffice=[0, 1, 2]), person("mia")], [task("bath", days=[1], fixed="alex"), task("laundry", days=[0], prefer_home=True)])
        planner.set_time_off(data, {"new": {"kind": "home", "start": "2026-06-01", "end": "2026-06-01"}}, MONDAY, "alex")
        alex = data["people"][0]
        self.assertEqual((alex["leave"], alex["absences"]), ([{"start": "2026-06-01", "end": "2026-06-01"}], []))
        self.assertEqual([planner.home_on(alex, MONDAY.replace(day=n)) for n in (1, 2)], [False, True])
        self.assertTrue(planner.available_on(alex, MONDAY), "somebody at home still takes tasks")
        planner.set_time_off(data, {"old": {"kind": "home", "start": "2026-06-01", "end": "2026-06-01"}, "new": {"kind": "away", "start": "2026-06-01", "end": "2026-06-03"}}, MONDAY, "alex")
        alex = data["people"][0]
        self.assertNotIn("leave", alex)
        self.assertFalse(planner.available_on(alex, MONDAY))
        self.assertNotIn("alex", [r["person"] for r in rows(data) if r["date"] <= "2026-06-03"])
        planner.set_time_off(data, {"old": {"kind": "away", "start": "2026-06-01", "end": "2026-06-03"}}, MONDAY, "alex")
        self.assertEqual(data["people"][0]["absences"], [])

    def test_everybody_enters_their_own_and_administrators_several_people(self):
        data = household([person("alex"), person("mia")], [])
        new = {"kind": "away", "start": "2026-07-01", "end": "2026-07-14"}
        with self.assertRaises(ValueError):
            planner.set_time_off(data, {"people": ["mia"], "new": new}, MONDAY, "alex")
        with self.assertRaises(ValueError):
            planner.set_time_off(data, {"people": ["alex", "mia"], "new": new}, MONDAY, "alex")
        for _ in range(2):
            planner.set_time_off(data, {"people": ["alex", "mia"], "new": new}, MONDAY, "alex", True)
        self.assertEqual([x["absences"] for x in data["people"]], [[{"start": "2026-07-01", "end": "2026-07-14"}]] * 2)
        before = deepcopy(data)
        for bad in ({}, {"new": {**new, "kind": "x"}}, {"new": {**new, "end": "2026-06-30"}}, {"new": {**new, "end": "2028-06-30"}}, {"new": []}, {"new": "x"},
                    {"old": {**new, "end": "2026-07-13"}}, {"people": [], "new": {"kind": "home"}}, {"people": ["x"], "new": new}, {"people": ["alex", "alex"], "new": new}, {"people": [1], "new": new}, {"people": ["alex", "mia"], "old": new}):
            with self.assertRaises(ValueError, msg=bad):
                planner.set_time_off(data, bad, MONDAY, "alex", True)
        self.assertEqual(data, before)

    def test_no_question_on_sunday_before_a_week_off(self):
        reminder = {"enabled": True, "service": "mobile_app_x", "time": "18:00"}
        data = household([person("alex", homeoffice_mode="weekly", homeoffice_ask=True, reminder=reminder)], [])
        ask = lambda: [j["key"] for j in planner.reminder_jobs(data, date(2026, 6, 7), "18:00")]
        self.assertEqual(ask(), ["alex:homeoffice"])
        planner.set_time_off(data, {"new": {"kind": "home", "start": "2026-06-08", "end": "2026-06-12"}}, MONDAY, "alex")
        self.assertEqual(ask(), [])


class EverybodyAway(unittest.TestCase):
    """Everybody entered the time off on their own, so nothing may wait in the calendar without a person."""
    SPAN = {"start": "2026-06-03", "end": "2026-06-06"}

    def away(self, data, *people, kind="away", today=MONDAY):
        planner.set_time_off(data, {"people": list(people), "new": {"kind": kind, **self.SPAN}}, today, "alex", True)

    def test_no_tasks_while_all_are_away_on_their_own(self):
        data = household([person("alex"), person("kim")], [task("vacuum", count=7), task("plants", count=7, vacation_keep=True)])
        self.away(data, "alex")
        self.assertEqual({r["person"] for r in rows(data, "vacuum") if "2026-06-03" <= r["date"] <= "2026-06-06"}, {"kim"})
        self.away(data, "kim")
        self.assertEqual([r["date"] for r in rows(data, "vacuum")], ["2026-06-01", "2026-06-02", "2026-06-07"])
        self.assertEqual(len(rows(data, "plants")), 7, "a task that goes on in the holidays stays")
        self.assertTrue(planner.on_vacation(data, date(2026, 6, 4)))
        self.assertFalse(planner.on_vacation(data, date(2026, 6, 7)))

    def test_free_days_at_home_and_illness_change_nothing(self):
        for kind in ("home", "sick"):
            data = household([person("alex"), person("kim")], [task("vacuum", count=7)])
            self.away(data, "alex", "kim", kind=kind)
            self.assertEqual(len(rows(data, "vacuum")), 7, kind)

    def test_children_without_tasks_do_not_keep_the_plan_alive(self):
        data = household([person("alex"), person("mia", days=[])], [task("vacuum", count=7)])
        self.away(data, "alex")
        self.assertEqual(len(rows(data, "vacuum")), 3)
        self.assertFalse(planner.on_vacation(data, date(2026, 6, 4)), "somebody is still at home for meals")

    def test_a_plan_from_before_is_cleared_once(self):
        data = household([person("alex"), person("kim")], [task("vacuum", count=7), task("windows", days=[2, 6], count=1)])
        for x in data["people"]:
            x["absences"] = [dict(self.SPAN)]
        for r in rows(data):
            if "2026-06-03" <= r["date"] <= "2026-06-06":
                r.update(person="", person_name="Nicht zugeteilt")
        self.assertTrue(planner.ensure(data, MONDAY))
        self.assertFalse([r for r in rows(data) if "2026-06-03" <= r["date"] <= "2026-06-06"])
        self.assertEqual([r["date"] for r in rows(data, "windows")], ["2026-06-07"], "moves to a day at home")
        self.assertFalse(planner.ensure(data, MONDAY), "nothing left to do")

    def test_a_task_given_by_hand_does_not_stay_with_somebody_away(self):
        data = household([person("alex"), person("kim")], [task("vacuum", days=[3], count=1), task("call", days=[0, 4], count=1)])
        for tid, extra in (("vacuum", {}), ("call", {"manual_date": True, "date": "2026-06-05"})):
            rows(data, tid)[0].update(person="alex", person_name="Alex", manual=True, **extra)
        self.away(data, "alex")
        self.assertEqual(rows(data, "vacuum")[0]["person"], "kim")
        self.assertEqual([(r["date"], r["person"]) for r in rows(data, "call")], [("2026-06-05", "")], "the chosen day stays")

    def test_bins_and_tasks_with_a_date(self):
        once = lambda tid: task(tid, mode="once", due_date="2026-06-04", days=[3])
        data = household([person("alex"), person("kim")], [once("collection-1"), once("parcel")])
        self.away(data, "alex")
        self.assertEqual(len(rows(data, "collection-1")), 1)
        self.away(data, "kim")
        self.assertEqual(rows(data, "collection-1"), [])
        self.assertEqual(len(rows(data, "parcel")), 1, "somebody chose this day")
        planner.ensure(data, date(2026, 6, 7))
        self.assertEqual(rows(data, "collection-1"), [], "and does not come back as overdue")
        old = {"kind": "away", **self.SPAN}
        for who in ("alex", "kim"):
            planner.set_time_off(data, {"people": [who], "old": old}, MONDAY, "alex", True)
        self.assertEqual(len(rows(data, "collection-1")), 1, "without the time off it is planned again")

if __name__ == "__main__":
    unittest.main()
