import unittest
from test_planner import package
from household_test.grocy_import import map_stock,sync_stock

class GrocyImportTests(unittest.TestCase):
    def test_import_preserves_local_consumption_and_deletions(self):
        products={"1":{"name":"Rice","qu_id_stock":2}}
        units={"2":{"name":"kg"}}
        stock={"id":3,"product_id":1,"amount":"2.5","best_before_date":"2999-12-31"}
        source,row=map_stock(stock,products,units,{},"fixture")
        self.assertEqual(row["unit"],"kg")
        self.assertEqual(row["expiry"],"")
        data={}
        self.assertEqual(sync_stock(data,[(source,row)],"fixture")["added"],1)
        self.assertEqual(sync_stock(data,[(source,row)],"fixture")["unchanged"],1)
        data["pantry"][0]["quantity"]=1
        self.assertEqual(sync_stock(data,[(source,row)],"fixture")["conflicts"][0]["reason"],"stock_changed_review_manually")
        data["pantry"].clear()
        self.assertEqual(sync_stock(data,[(source,row)],"fixture")["conflicts"][0]["reason"],"local_deleted")
        # A unit Alltagshub does not have is counted in pieces and named in the note.
        _,odd=map_stock(stock,products,{"2":{"name":"crate"}},{},"fixture")
        self.assertEqual((odd["unit"],odd["quantity"]),("piece",2.5));self.assertIn("crate",odd["note"])
