from datetime import date
from copy import deepcopy
import unittest
from test_planner import planner
from household_test.weekly_suggestions import suggest_week

START = date(2026, 12, 7)
def recipe(rid, ingredients="100 g Rice", original="2"):
    return {"id": rid, "title": rid, "ingredients": ingredients, "yield": original}
def stock(name, quantity, unit="g"):
    return {"name": name, "quantity": quantity, "unit": unit}
def meal(rid, day="2026-12-07", slot="lunch", servings=2):
    return {"id": day+slot, "date": day, "slot": slot, "servings": servings,
            "recipe_id": rid, "title": rid or "Manual"}
class WeeklySuggestionsTests(unittest.TestCase):
    def test_existing_meals_and_stock_allocation(self):
        data = {"recipes":[recipe("A"),recipe("B"),recipe("C"),recipe("D")],
                "pantry":[stock("Rice", 0.3, "kg")],
                "meals":[meal("A"),meal("", "2026-12-08", "dinner")]}
        before = deepcopy(data)
        result = suggest_week(data, START, START, 2, excluded_dates=["2026-12-09"])
        self.assertEqual([(r["date"],r["recipe_id"]) for r in result["items"]],
                         [("2026-12-07","B"),("2026-12-10","C")])
        self.assertEqual(result["unfilled"], ["2026-12-11","2026-12-12","2026-12-13"])
        self.assertEqual(result["unresolved_meals"],1)
        self.assertEqual(data,before)
    def test_soon_expiring_stock_is_used_first(self):
        spinach={**stock("Spinach",200),"expiry":"2026-12-09"}
        data={"recipes":[recipe("A","100 g Rice"),recipe("Z","100 g Spinach")],"pantry":[stock("Rice",500),spinach],"meals":[]}
        first=suggest_week(data,START,START,2)["items"][0]
        self.assertEqual((first["recipe_id"],first["uses_expiring"]),("Z",["Spinach"]))
        far={**spinach,"expiry":"2027-01-30"}
        data["pantry"]=[stock("Rice",500),far]
        first=suggest_week(data,START,START,2)["items"][0]
        self.assertEqual((first["recipe_id"],first["uses_expiring"]),("A",[]))
    def test_each_day_looks_at_its_own_month(self):
        season=lambda rid,months:{**recipe(rid,"100 g Rice"),"season_months":months}
        data={"recipes":[recipe("Always"),season("Asparagus",[4,5,6]),season("Pumpkin",[9,10]),season("Stew",[4])],"pantry":[stock("Rice",5000)],"meals":[]}
        start=date(2027,4,26); rules={"max_repeats":7}
        got=[(r["date"][5:],r["recipe_id"],r.get("in_season")) for r in suggest_week(data,start,start,2,rules=rules)["items"]]
        self.assertEqual(got[:5],[("04-%d"%d,"Asparagus",True) for d in range(26,31)]); self.assertEqual({x[1] for x in got[5:]},{"Asparagus"})
        data["recipes"][1]["season_months"]=[4]
        got=[(r["date"][5:],r["recipe_id"]) for r in suggest_week(data,start,start,2,rules=rules)["items"]]
        self.assertEqual(got[4:],[("04-30","Asparagus"),("05-01","Always"),("05-02","Always")])
        # An empty pantry with shopping allowed works the same way, and what expires soon still comes first.
        data["pantry"]=[]; self.assertEqual(suggest_week(data,start,start,2,allow_shopping=True)["items"][0]["recipe_id"],"Asparagus")
        data["recipes"].append(recipe("Spinach","100 g Spinach")); data["pantry"]=[stock("Rice",5000),{**stock("Spinach",200),"expiry":"2027-04-28"}]
        self.assertEqual(suggest_week(data,start,start,2)["items"][0]["recipe_id"],"Spinach")
    def test_no_past_slots_or_double_allocation(self):
        data={"recipes":[recipe("A"),recipe("B"),recipe("C")],
              "pantry":[stock("Rice",200)],"meals":[meal("A",slot="dinner")]}
        result=suggest_week(data,START,date(2026,12,8),4)
        self.assertEqual([(r["date"],r["recipe_id"]) for r in result["items"]],[("2026-12-08","B")])
    def test_units_and_uncertain_ingredients(self):
        data={"recipes":[recipe("A","100 g Rice"),recipe("B","100 ml Rice\\n1 piece Egg".replace("\\n","\n"))],
              "pantry":[stock("Rice",200),stock("Rice",100,"ml"),stock("Egg",1,"piece")]}
        result=suggest_week(data,START,START,2)
        self.assertEqual(len(result["items"]),1)
        self.assertEqual(result["items"][0]["recipe_id"],"B")
        self.assertEqual(result["items"][0]["unknown"],1)
    def test_invalid_inputs(self):
        for kwargs in ({"slot":"invalid"},{"excluded_dates":["2026-01-01"]},{"excluded_dates":"2026-12-07"}):
            with self.assertRaises(ValueError):
                suggest_week({},START,START,2,**kwargs)

    def test_explicit_shopping_mode_works_without_stock(self):
        data = {"recipes": [recipe("A"), recipe("B"), recipe("C")],
                "pantry": [], "meals": [meal("A", slot="dinner")]}
        before = deepcopy(data)
        self.assertEqual(suggest_week(data, START, START, 2)["items"], [])
        result = suggest_week(data, START, START, 2, excluded_dates=["2026-12-08"],
                              reviews={"C": {"excluded": True}}, allow_shopping=True)
        self.assertEqual([(r["date"], r["recipe_id"]) for r in result["items"]], [("2026-12-09", "B")])
        self.assertTrue(result["items"][0]["shopping_only"])
        self.assertEqual(result["items"][0]["missing"], 1)
        self.assertEqual(data, before)
        with self.assertRaises(ValueError):
            suggest_week(data, START, START, 2, allow_shopping="false")

    def test_locked_draft_reserves_stock_before_other_days(self):
        data={"recipes":[recipe("A"),recipe("B"),recipe("C")],"pantry":[stock("Rice",200)],"meals":[]}
        original=deepcopy(data)
        rules={"fixed_drafts":{"2026-12-10":"A"},"avoid_drafts":{"2026-12-07":"B"}}
        result=suggest_week(data,START,START,2,rules=rules)
        self.assertEqual([(r["date"],r["recipe_id"]) for r in result["items"]],[("2026-12-07","C"),("2026-12-10","A")])
        self.assertEqual(result["fixed_dates"],["2026-12-10"])
        self.assertEqual(data,original)
        with self.assertRaises(ValueError):
            suggest_week(data,START,START,2,excluded_dates=["2026-12-10"],rules=rules)
        with self.assertRaises(ValueError):
            suggest_week(data,START,START,2,rules={"fixed_drafts":{"2026-12-10":"missing"}})
        with self.assertRaises(ValueError):
            suggest_week(data,START,START,2,rules={"fixed_drafts":{"2026-12-10":"A","2026-12-11":"A"}})
        with self.assertRaises(ValueError):
            suggest_week(data,START,START,2,rules={"fixed_drafts":{"2026-12-10":"A"},"avoid_drafts":{"2026-12-10":"A"}})

    def test_future_meals_cannot_reserve_stock_after_recorded_expiry(self):
        data={"recipes":[recipe("A"),recipe("B")],"pantry":[{**stock("Rice",200),"expiry":"2026-12-07"}],"meals":[]}
        before=deepcopy(data)
        result=suggest_week(data,START,START,2,excluded_dates=["2026-12-07"])
        self.assertEqual(result["items"],[])
        result=suggest_week(data,START,START,2,allow_shopping=True,excluded_dates=["2026-12-07"])
        self.assertTrue(all(row["shopping_only"] and not row["uses_expiring"] for row in result["items"]))
        self.assertEqual(data,before)

    def test_future_reservation_preserves_short_dated_lot_for_earlier_meal(self):
        data={"recipes":[recipe("A"),recipe("B")],"pantry":[{**stock("Rice",100),"expiry":"2026-12-07"},stock("Rice",100)],"meals":[meal("A","2026-12-10","dinner")]}
        result=suggest_week(data,START,START,2)
        self.assertEqual([(r["date"],r["recipe_id"],r["uses_expiring"]) for r in result["items"]],[("2026-12-07","B",["Rice"])])

    def test_locked_late_meal_and_early_meal_use_distinct_lots(self):
        data={"recipes":[recipe("A"),recipe("B")],"pantry":[{**stock("Rice",100),"expiry":"2026-12-07"},{**stock("Rice",100),"expiry":"2026-12-10"}],"meals":[]}
        result=suggest_week(data,START,START,2,rules={"fixed_drafts":{"2026-12-10":"A"}})
        self.assertEqual([(r["date"],r["recipe_id"]) for r in result["items"]],[("2026-12-07","B"),("2026-12-10","A")])
