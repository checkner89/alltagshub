"""Read-only Lovelace view boundaries and queued shopping regressions."""
from datetime import date
from pathlib import Path
import sys
import types
import unittest

pkg = types.ModuleType("card_tests")
pkg.__path__ = [str(Path(__file__).resolve().parents[1] / "custom_components" / "haushalt_planer")]
sys.modules[pkg.__name__] = pkg
from card_tests.dashboard_cards import card_data, VIEWS
from card_tests.access_policy import can_endpoint
from card_tests.shopping import offline_conflict


class DashboardCardTests(unittest.TestCase):
    def setUp(self):
        self.today = date(2026, 12, 18)
        day = self.today.isoformat()
        task = {"id": "a", "task": "t", "name": "Post", "person": "a", "date": day, "done": False}
        self.data = {
            "people": [{"id": "a", "name": "Alex", "entity": "secret", "absences": [{"start": day, "end": day}]},
                       {"id": "b", "name": "Sam"}],
            "settings": {"password_hash": "secret"},
            "tasks": [{"id": "t"}],
            "weeks": {"2026-12-14": [task, dict(task, id="b", person="b", done=True),
                                    dict(task, id="c", skipped=True), dict(task, id="d", task="deleted")],
                      "2026-12-07": [dict(task, id="old", date="2026-12-10")]},
            "shopping": [{"id": "s", "name": "Milch", "quantity": "1 l", "done": False, "list_id": "market", "note": "secret"}],
            "shopping_lists": [{"id": "market", "name": "Markt"}],
            "pantry": [{"name": "Mehl", "quantity": 100, "minimum": 200, "unit": "g"}],
            "meals": [{"id": "m", "date": "2026-12-20", "title": "Pizza", "recipe_id": "", "slot": "lunch"}],
            "maintenance": [{"name": "Filter", "due": "2026-12-01", "room_id": "", "archived": False,
                             "history": [], "completed": False, "note": "secret"}]
        }

    def view(self, views, person="a"):
        return card_data(self.data, self.today, person, views, ["calendar.home"])

    def test_all_cards_and_private_fields(self):
        result = self.view(sorted(VIEWS))
        self.assertNotIn("secret", str(result))
        self.assertEqual(result["progress"], {"total": 2, "done": 1})
        self.assertEqual(result["members"][0]["open_today"], 1)
        self.assertTrue(result["members"][0]["away"])
        self.assertEqual([x["date"] for x in result["tasks"]], ["2026-12-10", "2026-12-18"])
        self.assertEqual(result["shopping"][0]["list_id"], "market")
        self.assertTrue(result["pantry"][0]["low"])
        self.assertEqual(result["maintenance"][0]["status"], "overdue")
        self.assertEqual(result["meals"][0]["title"], "Pizza")
        self.assertEqual(result["calendar"], ["calendar.home"])

    def test_no_fallback_to_someone_elses_tasks(self):
        result = self.view(["tasks"], "")
        self.assertEqual(result, {"today": "2026-12-18", "tasks": [], "linked": False})
        self.assertNotIn("away", self.view(["progress"])["members"][0])
        self.assertEqual(set(self.view(["family"])), {"today", "members"})

    def test_disabled_modules_and_invalid_views(self):
        views = ["meals", "shopping", "pantry", "maintenance"]
        self.data["settings"].update({x+"_enabled": False for x in views})
        self.assertEqual(self.view(views), {"today": "2026-12-18"})
        for invalid in [None, [], ["finance"], "tasks", ["tasks"]*10, [{}]]:
            with self.assertRaises(ValueError):
                self.view(invalid)

    def test_timetables_only_for_those_who_may_see_them(self):
        import json, os
        from card_tests import timetable
        sys.path.insert(0, str(Path(__file__).parent))
        from timetable_example import NOW, build
        def cards(lang, person="p", user="u-p"):
            data = {**build(lang == "de", timetable, True), "people": [{"id": "p", "name": "Alex"}, {"id": "m", "name": "Mila"}],
                    "settings": {"timetable_enabled": True}}
            data["timetables"][1].update(audience="people", viewers=[])
            return card_data(data, NOW.date(), person, ["timetable"], [], user)["timetable"]
        made = json.loads(json.dumps({lang: cards(lang) for lang in ("de", "en")}))
        path = Path(__file__).parent / "fixtures" / "timetable-cards.json"
        if os.environ.get("ALLTAGSHUB_EXAMPLE") == "1":
            path.write_text(json.dumps(made, separators=(",", ":"), sort_keys=True, ensure_ascii=False) + "\n", encoding="utf8")
        self.assertEqual(json.loads(path.read_text(encoding="utf8")), made)
        self.assertEqual([x["name"] for x in made["en"]], ["Mila", "Alex"])
        self.assertEqual([x["name"] for x in cards("en", "x", "u-x")], ["Mila"])
        self.assertNotIn("grade", str(made))
        self.assertNotIn("timetable", self.view(["timetable"]))
        day = next(x for x in made["en"][0]["days"] if x["date"] == "2027-01-13")
        self.assertEqual([(x["cover"], x["instead"]) for x in day["items"] if x["cover"]], [("Frau Vogel", "Herr Winter")])

    def test_restricted_users_have_no_dashboard_endpoint(self):
        for role in ["guest", "child", "display", "kiosk", "blocked"]:
            self.assertFalse(can_endpoint({"role": role}, "dashboard", {"action": "cards"}))

    def test_moved_items_require_review_and_old_clients_still_work(self):
        base = {"name": "Milch", "quantity": "1 l", "done": False}
        change = {"action": "shopping_toggle", "id": "s", "offline_base": base, "done": True}
        self.assertFalse(offline_conflict(self.data, change))
        base["list_id"] = "market"
        self.assertFalse(offline_conflict(self.data, change))
        base["list_id"] = "other"
        self.assertTrue(offline_conflict(self.data, change))
        base["list_id"] = 1
        with self.assertRaises(ValueError):
            offline_conflict(self.data, change)
