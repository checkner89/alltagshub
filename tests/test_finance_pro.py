import sys, types, unittest
from pathlib import Path
name = "finance_pro_test_package"
package = types.ModuleType(name)
package.__path__ = [str(Path(__file__).resolve().parents[1] / "custom_components" / "haushalt_planer")]
sys.modules[name] = package
from finance_pro_test_package.finance_pro import allocate, split_balances, recurring_candidates, cashflow


class FinanceProTests(unittest.TestCase):
    def test_exact_rounding(self):
        self.assertEqual(allocate(100, {"b": 1, "a": 1, "c": 1}), {"a": 34, "b": 33, "c": 33})
        self.assertEqual(allocate(101, {"a": 5000, "b": 5000}, "percentage"), {"a": 51, "b": 50})
        self.assertEqual(allocate(101, {"a": 0, "b": 101}, "fixed"), {"a": 0, "b": 101})
        for mode, shares in [("fixed", {"a": 99}), ("percentage", {"a": 9999}), ("percentage", {"a": True})]:
            with self.assertRaises(ValueError):
                allocate(100, shares, mode)

    def test_balances_and_scope(self):
        book = {"owner": "a", "members": ["b"], "entries": {
            "e": {"amount": 101, "status": "booked", "direction": "expense"}}}
        split = {"entry_id": "e", "payer": "a", "shares": {"a": 1, "b": 1}}
        self.assertEqual(split_balances(book, [split]), {"a": 50, "b": -50})
        settlement = {"id": "s", "sender": "b", "recipient": "a", "amount": 50}
        self.assertEqual(split_balances(book, [split], [settlement]), {"a": 0, "b": 0})
        with self.assertRaises(ValueError):
            split_balances(book, [split, split])
        with self.assertRaises(ValueError):
            split_balances(book, [dict(split, shares={"outside": 1})])
        with self.assertRaises(ValueError):
            split_balances(book, [split], [settlement, settlement])

    def test_recurring_and_forecast(self):
        entries = {str(m): {"date": f"2026-{m:02d}-01", "amount": 2999,
            "status": "booked", "direction": "expense", "note": " Internet ", "category": "Utility"}
            for m in (1, 2, 3)}
        entries["planned"] = dict(entries["3"], status="planned", date="2026-04-01")
        book = {"entries": entries}
        self.assertEqual(recurring_candidates(book)[0]["amount"], 2999)
        self.assertEqual(cashflow(book, "2026-04-01", 2, 10000), [
            {"month": "2026-04", "income": 0, "expense": 2999, "balance": 7001},
            {"month": "2026-05", "income": 0, "expense": 0, "balance": 7001}])
        del entries["2"]
        self.assertEqual(recurring_candidates(book), [])
