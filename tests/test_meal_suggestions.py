"""Pantry suggestions are read-only and conservative."""
import unittest
from copy import deepcopy
from test_planner import planner
from household_test.meal_suggestions import suggest_recipes

def recipe(id, ingredients, original="2"):
    return {"id": id, "title": id, "yield": original, "ingredients": ingredients}

def stock(name, quantity, unit):
    return {"name": name, "quantity": quantity, "unit": unit}

class MealSuggestionsTests(unittest.TestCase):
    def test_scaling_aggregation_ranking_and_no_writes(self):
        data = {"pantry": [stock("Reis", 0.3, "kg"), stock("Tomate", 2, "piece")],
                "recipes": [recipe("B", "100 g Reis\n1 Stück Tomate\nSalz nach Geschmack"),
                            recipe("A", "50 g Reis\n50 g Reis\n1 Stück Tomate"),
                            recipe("C", "100 g Reis", "unknown")]}
        before = deepcopy(data)
        rows = suggest_recipes(data, 4)
        self.assertEqual([r["id"] for r in rows], ["A", "B"])
        self.assertEqual((rows[0]["covered"], rows[0]["missing"], rows[0]["unknown"]), (2, 0, 0))
        self.assertEqual(rows[1]["unknown"], 1)
        self.assertEqual(data, before)
        self.assertEqual(suggest_recipes(data, 8), [])

    def test_conflict_and_shortfall(self):
        data = {"pantry": [stock("Reis", 200, "g"), stock("Milch", 1, "l"),
                           stock("Milch", 200, "g")],
                "recipes": [recipe("A", "100 g Reis\n100 ml Milch\n1 Stück Ei")]}
        row = suggest_recipes(data, 2)[0]
        self.assertEqual((row["covered"], row["missing"], row["unknown"]), (1, 1, 1))

    def test_empty_and_bad_input(self):
        self.assertEqual(suggest_recipes({}, 2), [])
        for value in (0, True, float("nan"), 101):
            with self.assertRaises(ValueError):
                suggest_recipes({}, value)
        with self.assertRaises(ValueError):
            suggest_recipes({}, 2, 21)
