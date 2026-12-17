import unittest
from test_planner import package
from household_test.tandoor_sync import map_recipe
from household_test.mealie_sync import sync_recipes

class TandoorTests(unittest.TestCase):
    def test_map_and_preserve_local_changes(self):
        raw={"id":7,"name":"Soup","servings":2,"steps":[{"instruction":"Cook","ingredients":[{"amount":250,"unit":{"name":"g"},"food":{"name":"Carrot"},"note":"chopped"}]}]}
        source,row=map_recipe(raw,"fixture")
        self.assertEqual(source,"tandoor:fixture:7")
        self.assertIn("250 g Carrot chopped",row["ingredients"])
        data={}
        baseline,report=sync_recipes(data,[(source,row)],{})
        self.assertEqual(report["added"],1)
        data["recipes"][0]["title"]="My soup"
        _,remote=map_recipe({**raw,"name":"Updated soup"},"fixture")
        _,report=sync_recipes(data,[(source,remote)],baseline)
        self.assertEqual(report["conflicts"][0]["reason"],"local_changes")
        self.assertEqual(data["recipes"][0]["title"],"My soup")
        with self.assertRaises(ValueError): map_recipe({**raw,"private":True},"fixture")
