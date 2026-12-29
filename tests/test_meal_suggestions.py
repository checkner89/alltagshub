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

    def test_season_decides_between_equal_recipes(self):
        rice="100 g Reis"; season=lambda rid,months: {**recipe(rid,rice),"season_months":months}
        data={"pantry":[stock("Reis",1,"kg")],"recipes":[recipe("A alt",rice),season("B Suppe",[9,10,11]),season("C Spargel",[4,5,6]),season("D Eintopf",[1,2,11,12]),recipe("E auch",rice)]}
        order=lambda day:[r["id"][0] for r in suggest_recipes(data,2,8,day)]
        self.assertEqual(order(None),list("ABCDE")); self.assertEqual(order("2027-05-03"),list("CAEBD")); self.assertEqual(order("2027-10-20"),list("BAECD"))
        # New Year does not break a season, and several separate ranges are fine.
        self.assertEqual(order("2026-12-31"),list("DAEBC")); self.assertEqual(order("2027-01-01"),order("2026-12-31")); self.assertEqual(order("2028-02-29"),list("DAEBC"))
        row=suggest_recipes(data,2,1,"2027-05-03")[0]; self.assertEqual((row["season_months"],row["in_season"]),([4,5,6],True))
        self.assertNotIn("in_season",suggest_recipes(data,2)[0]); self.assertNotIn("in_season",suggest_recipes(data,2,8,"2027-05-03")[1])
        # The pantry still comes first: clearly better covered beats the season.
        data["recipes"]=[season("C Spargel",[5]),recipe("Z voll",rice)]; data["recipes"][0]["ingredients"]="100 g Reis\n1 kg Spargel\n200 g Schinken"
        self.assertEqual(order("2027-05-03"),list("ZC"))
        for wrong in ("2027-02-29","2027-5-3",5,"heute-abend","2027-05-03T"):
            with self.assertRaises(ValueError): suggest_recipes(data,2,8,wrong)

    def test_order_without_seasons_stays(self):
        import random; rnd=random.Random(93); names=["Reis","Milch","Mehl","Ei","Butter"]
        data={"pantry":[stock(n,rnd.randint(50,400),"g") for n in names[:4]],"recipes":[recipe("R%03d"%i,"\n".join("%d g %s"%(rnd.randint(10,500),n) for n in rnd.sample(names,rnd.randint(1,5)))) for i in range(300)]}
        self.assertEqual(suggest_recipes(data,2,20),suggest_recipes(data,2,20,"2027-05-03"))
