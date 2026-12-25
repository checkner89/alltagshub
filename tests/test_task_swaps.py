"""Asking somebody to swap or take over a task."""
import unittest
from datetime import datetime, timedelta, timezone

from test_planner import planner
from test_homeoffice_091 import household, person, task
from household_test import access_policy
from household_test.task_swaps import change_swaps, message, swaps_view

NOW = datetime(2026, 6, 1, 9, 0, tzinfo=timezone.utc)
TODAY = NOW.date()


class Swaps(unittest.TestCase):
    def setUp(self):
        self.data = household([person("alex"), person("mia"), person("tom")], [{**task("a"), "fixed": "alex"}, {**task("b"), "fixed": "mia"}])
        planner.ensure(self.data, TODAY)
        rows = self.data["weeks"]["2026-06-01"]
        self.a = next(r for r in rows if r["task"] == "a"); self.b = next(r for r in rows if r["task"] == "b")

    def do(self, who, action, now=NOW, **more):
        return change_swaps(self.data, {"action": action, **more}, who, now, {"alex", "mia"})

    def ask(self, other=True):
        told = self.do("alex", "swap_ask", id=self.a["id"], to="mia", other=self.b["id"] if other else "")
        self.assertEqual([x[:2] for x in told], [("mia", "ask")])
        return told[0][2]["id"]

    def row(self, key):
        return next(r for r in self.data["weeks"]["2026-06-01"] if r["task"] == key)

    def test_nothing_changes_until_the_other_person_agrees(self):
        key = self.ask()
        self.assertEqual((self.row("a")["person"], self.row("b")["person"]), ("alex", "mia"))
        asked = swaps_view(self.data, "mia", TODAY)[0]
        self.assertEqual((asked["name"], asked["get"]["name"], asked["give"]["name"], asked["mine"]), ("Alex", "a", "b", False))
        self.assertEqual(swaps_view(self.data, "tom", TODAY), [])
        for who in ("alex", "tom"):
            with self.assertRaises(ValueError): self.do(who, "swap_answer", id=key, yes=True)
        self.assertEqual([x[:2] for x in self.do("mia", "swap_answer", id=key, yes=True)], [("alex", "yes")])
        self.assertEqual((self.row("a")["person"], self.row("b")["person"]), ("mia", "alex"))
        self.assertTrue(self.row("a")["manual"])
        planner.ensure(self.data, TODAY)
        self.assertEqual(self.row("a")["person"], "mia")
        self.assertEqual([x["state"] for x in swaps_view(self.data, "alex", TODAY)], ["yes"])
        self.assertEqual(swaps_view(self.data, "mia", TODAY), [])
        with self.assertRaises(ValueError): self.do("mia", "swap_answer", id=key, yes=False)

    def test_a_no_and_a_withdrawal_leave_the_plan_alone(self):
        key = self.ask(False)
        self.do("mia", "swap_answer", id=key, yes=False)
        self.assertEqual(self.row("a")["person"], "alex")
        self.do("alex", "swap_cancel", id=key)
        self.assertEqual(self.data["swaps"], [])
        key = self.ask()
        with self.assertRaises(ValueError): self.do("mia", "swap_cancel", id=key)
        self.do("alex", "swap_cancel", id=key)
        self.assertEqual(swaps_view(self.data, "mia", TODAY), [])

    def test_taking_over_without_giving_anything_back(self):
        self.do("mia", "swap_answer", id=self.ask(False), yes=True)
        self.assertEqual((self.row("a")["person"], self.row("b")["person"]), ("mia", "mia"))

    def test_only_own_open_tasks_and_people_with_an_account(self):
        for more in ({"id": self.b["id"], "to": "mia", "other": ""}, {"id": self.a["id"], "to": "tom", "other": ""}, {"id": self.a["id"], "to": "alex", "other": ""},
                     {"id": self.a["id"], "to": "mia", "other": "nope"}, {"id": 5, "to": "mia", "other": ""}):
            with self.assertRaises(ValueError): self.do("alex", "swap_ask", **more)
        with self.assertRaises(ValueError): self.do("", "swap_ask", id=self.a["id"], to="mia", other="")
        self.ask()
        with self.assertRaises(ValueError): self.ask()

    def test_a_request_ends_when_the_plan_moves_on(self):
        key = self.ask()
        planner.toggle_done(self.row("b"), True, NOW, self.data)
        self.assertEqual(swaps_view(self.data, "mia", TODAY), [])
        with self.assertRaises(ValueError): self.do("mia", "swap_answer", id=key, yes=True)
        self.assertEqual(self.data["swaps"], [])

    def test_somebody_away_cannot_be_asked(self):
        next(p for p in self.data["people"] if p["id"] == "mia")["sick"] = [{"start": "2026-06-01", "end": "2026-06-07"}]
        with self.assertRaises(ValueError): self.ask(False)

    def test_answers_are_forgotten_after_a_few_days(self):
        self.do("mia", "swap_answer", id=self.ask(False), yes=False)
        with self.assertRaises(ValueError): self.do("alex", "swap_answer", now=NOW + timedelta(days=5), id="x", yes=True)
        self.assertEqual(self.data["swaps"], [])

    def test_children_answer_but_displays_do_not(self):
        can = lambda role, action: access_policy.can_change({"role": role, "others": False}, action, "mia")
        self.assertTrue(can("child", "swap_answer") and can("member", "swap_ask"))
        self.assertFalse(can("child", "swap_ask") or can("kiosk", "swap_answer") or can("guest", "swap_answer"))

    def test_the_message_names_both_tasks(self):
        self.ask()
        said = message("ask", self.data["swaps"][0], "Alex", "de", lambda lang, de, en: de, lambda day: day[5:])
        self.assertEqual(said, ("Alex: Anfrage für einen Tausch", f"a ({self.a['date'][5:]}) ⇄ b ({self.b['date'][5:]})"))
