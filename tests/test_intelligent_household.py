from datetime import date
from copy import deepcopy
import unittest
from test_planner import planner
from household_test.intelligent_household import filtered_recipes, shopping_preview, task_advice, device_signals
from household_test.weekly_suggestions import suggest_week

START=date(2026,12,7)
def recipe(rid,ingredients):
    return {"id":rid,"title":rid,"ingredients":ingredients,"yield":"2"}
def person(pid,**kw):
    return {"id":pid,"name":pid,"days":[0,1,2,3,4,5,6],"budget":100,"absences":[],**kw}
def row(rid,day,who,minutes,**kw):
    return {"id":rid,"task":rid,"name":rid,"date":day,"person":who,"person_name":who,"minutes":minutes,"done":False,**kw}
class IntelligentHouseholdTests(unittest.TestCase):
    def test_explicit_diet_selection_and_local_matching(self):
        data={"people":[person("p",food={"avoid":"Erdnüsse; Milch","dislike":"Reis","prefer":"Tomate","style":"vegan"})],
              "recipes":[recipe("A","100 g Erdnüsse"),recipe("B","100 g Reis"),recipe("C","100 g Tomate")],
              "pantry":[{"name":n,"quantity":100,"unit":"g","category":"other"} for n in ("Erdnüsse","Reis","Tomate")]}
        before=deepcopy(data)
        reviews=filtered_recipes(data,["p"])
        self.assertTrue(reviews["A"]["excluded"])
        self.assertTrue(reviews["B"]["disliked"])
        self.assertTrue(reviews["C"]["review"])
        self.assertEqual(reviews["C"]["preferred"],1)
        result=suggest_week(data,START,START,2,reviews=reviews)
        self.assertEqual([r["recipe_id"] for r in result["items"]],["C","B"])
        self.assertEqual(data,before)
        self.assertFalse(filtered_recipes(data,[])["A"]["excluded"])
        with self.assertRaises(ValueError): filtered_recipes(data,["unknown"])
    def test_shopping_preview_is_read_only(self):
        data={"recipes":[recipe("A","200 g Reis\n1 piece Ei")],"pantry":[{"name":"Reis","quantity":100,"unit":"g","category":"other"}],"shopping":[]}
        before=deepcopy(data)
        result=shopping_preview(data,START,START,[{"date":START.isoformat(),"recipe_id":"A","title":"A","slot":"dinner","servings":2}])
        self.assertEqual(result["total"],2)
        self.assertEqual(next(r for r in result["items"] if r["name"]=="Reis")["missing"],100)
        self.assertEqual(data,before)
    def test_task_priority_budget_and_manual_assignments(self):
        data={"people":[person("A"),person("B"),person("C",absences=[{"start":"2026-12-07","end":"2026-12-13"}])],
              "tasks":[{"id":"a","priority":"high"},{"id":"b","priority":"low"},{"id":"c","priority":"normal","fixed":"A"}],
              "weeks":{START.isoformat():[row("a","2026-12-07","A",40),row("b","2026-12-07","A",40,manual=True),row("c","2026-12-08","A",20)]}}
        before=deepcopy(data)
        result=task_advice(data,START)
        self.assertEqual([r["id"] for r in result],["a","b","c"])
        self.assertEqual(result[0]["suggested"]["id"],"B")
        self.assertEqual(result[0]["suggested"]["after"],40)
        self.assertIsNone(result[1]["suggested"])
        self.assertIsNone(result[2]["suggested"])
        self.assertEqual(data,before)
    def test_only_permitted_opt_in_device_state(self):
        data={"tasks":[{"name":"A","device":{"entity":"sensor.a","to":"on"}},{"name":"B","device":{"entity":"sensor.b","to":"on"}}]}
        seen=[]
        def read(entity):
            seen.append(entity)
            return "on"
        self.assertEqual(device_signals(data,read,lambda entity:entity=="sensor.a"),[{"title":"A","entity":"sensor.a","status":"matches"}])
        self.assertEqual(seen,["sensor.a"])

    def test_avoidance_checks_instructions_and_description(self):
        data = {"people": [person("p", food={"avoid": "Erdnuss", "prefer": "Tomate"})],
                "recipes": [{**recipe("A", "100 g Reis"), "instructions": "Erdnussöl verwenden"},
                            {**recipe("B", "100 g Reis"), "text": "Mit Erdnuss servieren"},
                            recipe("C", "100 g Tomate")], "pantry": []}
        reviews = filtered_recipes(data, ["p"])
        self.assertTrue(reviews["A"]["excluded"])
        self.assertTrue(reviews["B"]["excluded"])
        self.assertFalse(reviews["C"]["excluded"])
        result = suggest_week(data, START, START, 2, reviews=reviews, allow_shopping=True)
        self.assertEqual([r["recipe_id"] for r in result["items"]], ["C"])
        self.assertEqual(result["items"][0]["preference_matches"], 1)

    def test_assignment_avoids_worsening_relative_imbalance(self):
        data = {"people": [person("A"), person("B")],
                "tasks": [{"id": "a", "priority": "high"}, {"id": "b"}],
                "weeks": {START.isoformat(): [row("a", START.isoformat(), "A", 60),
                                             row("b", START.isoformat(), "A", 20)]}}
        result = task_advice(data, START)
        suggestion = result[0]["suggested"]
        self.assertEqual((suggestion["source_before"], suggestion["source_after"]), (80, 20))
        self.assertEqual((suggestion["day_before"], suggestion["day_after"]), (0, 60))
        data["weeks"][START.isoformat()].append(row("c", START.isoformat(), "B", 25))
        self.assertIsNone(task_advice(data, START)[0]["suggested"])

    def test_new_meal_impact_is_read_only(self):
        from household_test.ingredients import meal_change_preview
        data={"revision":1,"recipes":[recipe("A","100 g Reis")],"pantry":[],"shopping":[],"meals":[]}
        before=deepcopy(data)
        result=meal_change_preview(data,START,START,{"action":"meal_add","date":START.isoformat(),"slot":"dinner","recipe_id":"A","title":"A","servings":2})
        self.assertIsNone(result["before"])
        self.assertEqual(result["after"]["title"],"A")
        self.assertEqual(result["ingredients"][0]["after"],100)
        self.assertEqual(data,before)
