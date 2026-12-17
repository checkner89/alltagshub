"""Phase 4 regressions: legacy data, destinations, barcode, stock and templates."""
import unittest
from datetime import date
from copy import deepcopy
from test_planner import package
from household_test import planner, access_policy
from household_test.shopping import change_shopping
from household_test.pantry import change_pantry
from household_test.kitchen_catalog import change_catalog, barcode, week_copy_preview
from household_test.meals import change_meals, meal_week
from household_test.backup import export_data, validated

class KitchenTests(unittest.TestCase):
    def setUp(self):
        self.data=planner.initial()
        self.today=date(2026,11,30)
    def catalog(self,action,**kw):
        change_catalog(self.data,{"action":action,**kw},self.today)
    def make_list(self):
        self.catalog("list_add",name="REWE")
        return self.data["shopping_lists"][0]["id"]
    def test_lists_preserve_legacy_and_clear_only_selected(self):
        change_shopping(self.data,{"action":"shopping_add","name":"Legacy"})
        rid=self.make_list()
        change_shopping(self.data,{"action":"shopping_add","name":"Milk","list_id":rid,"custom_category":"Breakfast"})
        with self.assertRaises(ValueError): change_shopping(self.data,{"action":"shopping_add","name":"Invalid","list_id":"unknown"})
        for item in self.data["shopping"]: change_shopping(self.data,{"action":"shopping_toggle","id":item["id"],"done":True})
        change_shopping(self.data,{"action":"shopping_clear","confirmation":"CLEAR_COMPLETED","list_id":rid})
        self.assertEqual([x["name"] for x in self.data["shopping"]],["Legacy"])
        change_shopping(self.data,{"action":"shopping_add","name":"Bread","list_id":rid})
        self.catalog("list_delete",id=rid,confirmation="DELETE")
        self.assertEqual(self.data["shopping"][1]["list_id"],"")
    def test_product_and_barcode(self):
        self.assertEqual(barcode("3017620422003"),"3017620422003")
        with self.assertRaises(ValueError): barcode("3017620422004")
        rid=self.make_list()
        self.catalog("product_add",name="Milk",quantity="1 l",barcode="3017620422003",list_id=rid,price_cents=125,source="Open Food Facts",custom_category="Breakfast")
        p=self.data["shopping_products"][0]
        with self.assertRaises(ValueError): self.catalog("product_add",name="Duplicate",barcode=p["barcode"])
        self.catalog("product_shop",id=p["id"]); self.catalog("product_shop",id=p["id"])
        self.assertEqual(len(self.data["shopping"]),1)
        self.assertEqual(self.data["shopping"][0]["custom_category"],"Breakfast")
        self.assertEqual(self.data["shopping"][0]["list_id"],rid)
    def test_catalog_price_history_and_backup(self):
        rid=self.make_list()
        self.catalog("product_add",name="Milk",quantity="1 l",list_id=rid,price_cents=125)
        p=self.data["shopping_products"][0]
        self.assertEqual(p["price_history"],[{"date":"2026-11-30","price_cents":125,"quantity":"1 l","list_name":"REWE"}])
        self.today=date(2026,12,1)
        self.catalog("product_edit",**{**p,"favorite":False})
        self.assertEqual(len(p["price_history"]),1)
        self.catalog("product_edit",**{**p,"price_cents":139,"price_history":[{"invalid":True}]})
        self.assertEqual([x["price_cents"] for x in p["price_history"]],[125,139])
        self.catalog("product_edit",**{**p,"price_cents":0})
        self.assertEqual(len(p["price_history"]),2)
        restored=validated(export_data(self.data,"shopping"),"shopping",planner.initial(),self.today)
        self.assertEqual(restored["shopping_products"],self.data["shopping_products"])
        from household_test.kitchen_catalog import clean_price_history
        for bad in ([{"date":"invalid","price_cents":1}],[{"date":"2026-12-01","price_cents":True}],[{}]*41):
            with self.assertRaises(ValueError): clean_price_history(bad)

    def test_stock_warning_target_consume_and_no_duplicates(self):
        rid=self.make_list()
        change_pantry(self.data,{"action":"pantry_add","name":"Rice","quantity":5,"minimum":2,"warning":4,"target":6,"unit":"kg","list_id":rid,"auto_restock":True},True,self.today)
        item=self.data["pantry"][0]
        change_pantry(self.data,{"action":"pantry_consume","id":item["id"],"amount":3.5},True,self.today)
        self.assertEqual(item["quantity"],1.5)
        self.assertEqual(self.data["shopping"][0]["quantity"],"4.5 kg")
        self.assertEqual(self.data["shopping"][0]["list_id"],rid)
        change_pantry(self.data,{"action":"pantry_consume","id":item["id"],"amount":0.5},True,self.today)
        self.assertEqual(len(self.data["shopping"]),1)
        self.assertEqual(self.data["pantry_history"][-1]["kind"],"consume")
        with self.assertRaises(ValueError): change_pantry(self.data,{"action":"pantry_consume","id":item["id"],"amount":2},True,self.today)
        self.assertEqual(item["quantity"],1)
    def test_grouped_stock_restock_compatible_units_and_dates(self):
        from household_test.pantry import pantry_view
        def add(**kw):
            change_pantry(self.data,{"action":"pantry_add","name":"Rice","quantity":0,"minimum":0,"unit":"g",**kw},True,self.today)
            return self.data["pantry"][-1]
        other=add(quantity=700)
        add(quantity=1000,expiry="2026-11-29")
        add(quantity=12,unit="piece")
        main=add(quantity=0.5,unit="kg",minimum=1,target=2,auto_restock=True)
        self.assertEqual(self.data.get("shopping",[]),[])
        self.assertEqual(pantry_view(self.data,self.today)[-1]["stock_quantity"],1.2)
        with self.assertRaises(ValueError):
            change_pantry(self.data,{"action":"pantry_restock","id":main["id"]},True,self.today)
        change_pantry(self.data,{"action":"pantry_consume","id":other["id"],"amount":300},True,self.today)
        self.assertEqual(self.data["shopping"][0]["quantity"],"1.1 kg")
        change_pantry(self.data,{"action":"pantry_consume","id":other["id"],"amount":100},True,self.today)
        self.assertEqual(len(self.data["shopping"]),1)
        self.assertEqual(len(self.data["pantry"]),4)
        self.assertNotIn("stock_quantity",main)

    def test_freezer_storage_and_explicit_thaw_reminders(self):
        payload={"action":"pantry_add","name":"Peas","unit":"g","quantity":250,"storage":"freezer","frozen_on":"2026-11-29","location":"Drawer 1"}
        change_pantry(self.data,payload,True,self.today)
        lot=self.data["pantry"][0]
        self.assertEqual((lot["storage"],lot["frozen_on"]),("freezer","2026-11-29"))
        restored=validated(export_data(self.data,"pantry"),"pantry",planner.initial(),self.today)
        self.assertEqual(restored["pantry"],self.data["pantry"])
        for bad in ({"storage":"fridge"},{"frozen_on":"2026-12-01"},{"storage":"unknown"}):
            with self.assertRaises(ValueError): change_pantry(self.data,{**payload,**bad},True,self.today)
        reminder={"action":"pantry_thaw_reminder","id":lot["id"],"revision":self.data["revision"],"date":"2026-12-01","time":"18:00","note":"For dinner"}
        for bad in ({"revision":-1},{"date":"2026-11-29"},{"time":"25:00"}):
            with self.assertRaises(ValueError): change_pantry(self.data,{**reminder,**bad},True,self.today)
        change_pantry(self.data,reminder,True,self.today)
        self.assertEqual(self.data["household_reminders"][0]["title"],"Auftauen / Thaw: Peas")
        self.assertIn("Drawer 1",self.data["household_reminders"][0]["note"])
        self.assertEqual(lot["quantity"],250)
        with self.assertRaises(ValueError): change_pantry(self.data,reminder,True,self.today)
        for role in access_policy.RESTRICTED:
            self.assertFalse(access_policy.can_change({"role":role,"managed":False,"others":False},"pantry_thaw_reminder"))

    def test_offline_conflict_preserves_changed_rows(self):
        from household_test.shopping import offline_conflict
        data={"shopping":[{"id":"s","name":"Milk","quantity":"1 l","done":False}]}
        payload={"action":"shopping_toggle","id":"s","done":True,"offline_base":{"name":"Milk","quantity":"1 l","done":False}}
        self.assertFalse(offline_conflict(data,payload))
        data["shopping"][0]["done"]=True
        self.assertFalse(offline_conflict(data,payload))
        data["shopping"][0]["quantity"]="2 l"
        self.assertTrue(offline_conflict(data,payload))
        self.assertTrue(offline_conflict({"shopping":[]},payload))
        with self.assertRaises(ValueError): offline_conflict(data,{**payload,"offline_base":{"done":"yes"}})

    def test_template_copy_and_idempotency(self):
        self.data["people"]=[{"id":"p"}]
        change_meals(self.data,{"action":"meal_add","date":"2026-11-30","slot":"dinner","title":"Pasta","servings":2,"cook_id":"p"},self.today)
        self.catalog("template_save",week="2026-11-30",name="Weekly meals")
        tid=self.data["meal_templates"][0]["id"]
        self.catalog("template_apply",week="2026-12-07",id=tid)
        self.catalog("template_apply",week="2026-12-07",id=tid)
        rows=meal_week(self.data,date(2026,12,7))
        self.assertEqual(len(rows),1)
        self.assertEqual(rows[0]["cook_id"],"p")
        self.assertEqual(rows[0]["servings"],2)
    def test_copy_previous_week_preview_and_free_slots(self):
        for day,title in (("2026-11-30","Pasta"),("2026-12-01","Soup"),("2026-12-07","Existing")):
            change_meals(self.data,{"action":"meal_add","date":day,"slot":"dinner","title":title,"servings":2},self.today)
        before=deepcopy(self.data)
        preview=week_copy_preview(self.data,date(2026,12,7),self.today)
        self.assertEqual(self.data,before)
        self.assertEqual([x["title"] for x in preview["items"]],["Soup"])
        self.assertEqual(preview["skipped"],1)
        with self.assertRaises(ValueError): self.catalog("template_copy_previous",week="2026-12-07",revision=-1,confirmation="COPY")
        for _ in range(2): self.catalog("template_copy_previous",week="2026-12-07",revision=self.data["revision"],confirmation="COPY")
        self.assertEqual([x["title"] for x in meal_week(self.data,date(2026,12,7))],["Existing","Soup"])
    def test_backup_scoped_and_legacy(self):
        rid=self.make_list()
        self.catalog("product_add",name="Milk",list_id=rid,barcode="3017620422003",source="Open Food Facts")
        change_shopping(self.data,{"action":"shopping_add","name":"Milk","list_id":rid})
        backup=export_data(self.data,"shopping")
        restored=validated(backup,"shopping",planner.initial(),self.today)
        self.assertEqual(restored["shopping_lists"],self.data["shopping_lists"])
        self.assertEqual(restored["shopping_products"],self.data["shopping_products"])
        self.assertEqual(restored["shopping"],self.data["shopping"])
        self.assertEqual(validated({"shopping":[]},"shopping",self.data,self.today)["shopping"],[])
        self.assertNotIn("shopping_lists",export_data(planner.initial(),"shopping"))
    def test_restricted_roles_deny_catalog_and_external_lookup(self):
        for role in access_policy.RESTRICTED:
            profile={"role":role,"managed":False,"others":False}
            self.assertFalse(access_policy.can_endpoint(profile,"product_lookup"))
            for action in ("list_add","product_add","product_shop","template_apply","pantry_consume"):
                self.assertFalse(access_policy.can_change(profile,action))

class ShoppingBudgetTests(unittest.TestCase):
    def test_confirmed_totals_refunds_and_month_view(self):
        from datetime import date
        from household_test.shopping_budget import change_budget, budget_view
        data={}; today=date(2026,12,13)
        change_budget(data,{'action':'shopping_budget_set','monthly_cents':40000},today)
        change_budget(data,{'action':'shopping_spend_add','cents':8550,'note':'Wocheneinkauf'},today,'A')
        change_budget(data,{'action':'shopping_spend_add','cents':-450,'date':'2026-12-10'},today)
        change_budget(data,{'action':'shopping_spend_add','cents':1000,'date':'2026-11-30'},today)
        view=budget_view(data,today)
        self.assertEqual((view['spent_cents'],view['remaining_cents'],view['count']),(8100,31900,2))
        for bad in ({'cents':0},{'cents':12.5},{'cents':100,'date':'2026-12-14'},{'cents':100,'note':'x'*200}):
            with self.assertRaises(ValueError): change_budget(data,{'action':'shopping_spend_add',**bad},today)
        change_budget(data,{'action':'shopping_spend_delete','id':view['entries'][0]['id']},today)
        self.assertEqual(budget_view(data,today)['count'],1)
        self.assertIsNone(budget_view({},today)['remaining_cents'])
