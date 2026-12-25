"""What the shopping list roughly costs and where."""
import unittest

from test_planner import planner  # noqa: F401  loads the package under test
from household_test.basket import basket, item_prices
from household_test.household_tools import measure


def item(name, quantity="", done=False, list_id=""):
    return {"id": name, "name": name, "quantity": quantity, "done": done, "list_id": list_id}


def line(name, cents, quantity=1, unit="piece"):
    return {"name": name, "cents": cents, "quantity": quantity, "unit": unit}


def home(**more):
    return {"shopping": [item("Milk"), item("Bread"), item("Cheese"), item("Salt")], "shopping_products": [], "shopping_stores": [{"id": "a", "name": "Corner shop", "list_id": ""}, {"id": "b", "name": "Market", "list_id": ""}],
            "shopping_spend": [{"date": "2026-05-01", "store": "a", "lines": [line("milk", 120), line("Bread", 200), line("Cheese", 300)]}, {"date": "2026-05-02", "store": "b", "lines": [line("Milk", 100), line("Cheese", 180)]}], **more}


class Basket(unittest.TestCase):
    def test_the_latest_price_anywhere_counts(self):
        self.assertEqual(item_prices(home(), measure), {"Milk": 100, "Bread": 200, "Cheese": 180})
        self.assertEqual(item_prices({"shopping": [item("Milk")]}, measure), {})

    def test_one_shop_or_two(self):
        plan = basket(home(), "", measure)
        self.assertEqual((plan["home"]["store"], plan["home"]["total"], plan["count"]), ("Corner shop", 620, 4))
        self.assertEqual(plan["split"]["saving"], 140)
        self.assertEqual([(x["store"], x["total"], [y["name"] for y in x["items"]]) for x in plan["split"]["parts"]], [("Corner shop", 200, ["Bread"]), ("Market", 280, ["Milk", "Cheese"])])

    def test_no_second_shop_without_a_saving(self):
        data = home(); data["shopping_spend"][1]["lines"] = [line("Milk", 120)]
        plan = basket(data, "", measure)
        self.assertIsNone(plan["split"]); self.assertEqual(plan["home"]["total"], 620)
        self.assertIsNone(basket(home(shopping_spend=[]), "", measure))
        self.assertIsNone(basket(home(), "other", measure))

    def test_things_in_the_cart_are_not_planned_again(self):
        data = home(); data["shopping"][2]["done"] = True
        self.assertEqual(basket(data, "", measure)["split"]["saving"], 20)

    def test_a_piece_on_the_receipt_and_grams_on_the_list(self):
        data = home(shopping=[item("Flour", "1,5 kg"), item("Rice", "500 g"), item("Apples", "2 kg")], shopping_spend=[{"date": "2026-05-01", "lines": [line("Flour", 90), line("Rice", 210), line("Apples", 300, 1.5, "kg")]}],
                    shopping_products=[{"id": "1", "name": "Flour", "quantity": "1 kg"}])
        self.assertEqual(item_prices(data, measure), {"Flour": 180, "Rice": 210, "Apples": 400})

    def test_own_products_with_whole_packs(self):
        data = home(shopping=[item("Pasta", "700 g")], shopping_spend=[], shopping_products=[{"id": "1", "name": "Pasta", "quantity": "500 g", "price_cents": 99}, {"id": "2", "name": "Pasta", "quantity": "1 kg", "price_cents": 180}])
        self.assertEqual(item_prices(data, measure), {"Pasta": 180})

    def test_refunds_and_unknown_shops_do_no_harm(self):
        data = home(shopping_spend=[{"date": "2026-05-01", "store": "gone", "lines": [line("Milk", -100), line("Bread", 210)]}])
        self.assertEqual(item_prices(data, measure), {"Bread": 210})
        self.assertIsNone(basket(data, "", measure))
