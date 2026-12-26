"""Everybody rates recipes for themselves."""
import unittest

from test_planner import planner  # noqa: F401  loads the package under test
from household_test.access_policy import can_change
from household_test.recipe_library import clean_ratings, forget_ratings, rate_recipe, recipe_page, recipe_stars, save_recipe
from household_test.recipes import clean_recipe


def home():
    return {"people": [{"id": x} for x in ("a", "b", "kid")], "recipes": [{"id": k, "mela_id": k, **clean_recipe({"title": k, **more})} for k, more in (("Soup", {"rating": 3}), ("Pie", {}), ("Salad", {"rating": 5}))]}


class Ratings(unittest.TestCase):
    def rate(self, data, stars, person="", own="a", recipe="Soup"):
        rate_recipe(data, {"id": recipe, "stars": stars, "person": person}, own, ["a", "b"])

    def test_the_average_counts_and_the_shared_rating_until_then(self):
        data = home(); soup = data["recipes"][0]
        self.assertEqual(recipe_stars(soup), 3)
        self.rate(data, 5); self.rate(data, 4, own="b"); self.rate(data, 4, "kid")
        self.assertEqual((soup["ratings"], recipe_stars(soup)), ({"a": 5, "b": 4, "kid": 4}, 4.3))
        self.rate(data, 0); self.rate(data, 0, own="b"); self.rate(data, 0, "kid")
        self.assertNotIn("ratings", soup); self.assertEqual(recipe_stars(soup), 3)

    def test_nobody_votes_for_somebody_with_an_account(self):
        data = home()
        for bad in ({"stars": 5, "person": "b"}, {"stars": 5, "person": "gone"}, {"stars": 6}, {"stars": True}, {"stars": 3, "own": ""}):
            with self.assertRaises(ValueError): self.rate(data, **bad)
        self.assertNotIn("ratings", data["recipes"][0])
        for role in ("child", "guest", "kiosk", "display", "blocked"): self.assertFalse(can_change({"role": role}, "recipe_rate"))

    def test_list_filter_and_order_use_the_average(self):
        data = home(); self.rate(data, 2, recipe="Salad"); self.rate(data, 4, recipe="Pie")
        page = recipe_page(data["recipes"], None, filters={"sort": "rating"})
        self.assertEqual([(x["title"], x["rating"]) for x in page["items"]], [("Pie", 4.0), ("Soup", 3), ("Salad", 2.0)])
        self.assertEqual([x["title"] for x in recipe_page(data["recipes"], None, filters={"min_rating": 4})["items"]], ["Pie"])

    def test_an_edit_keeps_the_votes_and_cannot_set_them(self):
        data = home(); self.rate(data, 5)
        save_recipe(data, {"action": "recipe_edit", "id": "Soup", "title": "Soup", "ratings": {"b": 1}}, None)
        self.assertEqual(data["recipes"][0]["ratings"], {"a": 5})
        self.assertNotIn("ratings", clean_recipe({"title": "New", "ratings": {"b": 1}}))

    def test_votes_leave_with_the_person_and_are_checked_in_a_backup(self):
        data = home(); self.rate(data, 5); self.rate(data, 1, "kid"); data["people"] = [{"id": "a"}]; forget_ratings(data)
        self.assertEqual(data["recipes"][0]["ratings"], {"a": 5})
        self.assertEqual(clean_ratings({"a": 5}), {"a": 5})
        for bad in ([], {"a": 0}, {"a": 6}, {"": 3}, {"a": True}):
            with self.assertRaises(ValueError): clean_ratings(bad)
