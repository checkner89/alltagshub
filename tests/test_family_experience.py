"""Family 0.41: exact cent arithmetic, account binding, explicit period records and shared plan."""
import unittest
from copy import deepcopy
from datetime import date
from test_planner import package
from household_test import child_wallet as w, family_plan as f

class ChildWalletTests(unittest.TestCase):
    def setUp(self):
        self.policy={}
        self.today=date(2026,12,6)
    def view(self,account="kid",person="p",today=None):
        return w.wallet_view(self.policy,account,person,today or self.today)
    def act(self,action,admin=False,account="kid",person="p",today=None,**fields):
        d=today or self.today
        w.change_wallet(self.policy,{"action":action,"revision":self.view(account,person,d)["revision"],**fields},account,person,d,admin)
    def test_schedule_records_once_per_period_and_no_automatic_transfer(self):
        self.act("wallet_admin_schedule",True,period="weekly",cents=250)
        self.assertTrue(self.view()["due"])
        self.assertEqual(self.view()["balance_cents"],0)
        period=self.view()["period_key"]
        with self.assertRaises(PermissionError): self.act("wallet_admin_period",period_key=period,confirmation="RECORD_MONEY")
        with self.assertRaises(ValueError): self.act("wallet_admin_period",True,period_key=period)
        self.act("wallet_admin_period",True,period_key=period,confirmation="RECORD_MONEY")
        self.assertEqual(self.view()["balance_cents"],250)
        self.assertFalse(self.view()["due"])
        with self.assertRaises(ValueError): self.act("wallet_admin_period",True,period_key=period,confirmation="RECORD_MONEY")
        tomorrow=date(2026,12,7)
        self.assertTrue(self.view(today=tomorrow)["due"])
        self.assertEqual(self.view(today=tomorrow)["balance_cents"],250)
        self.act("wallet_admin_period",True,today=tomorrow,period_key=self.view(today=tomorrow)["period_key"],confirmation="RECORD_MONEY")
        self.assertEqual(self.view(today=tomorrow)["balance_cents"],500)
    def test_money_and_wishes_separated_and_bound_to_account_and_person(self):
        self.act("wallet_admin_credit",True,cents=101,label="Cash",confirmation="RECORD_MONEY")
        self.act("wallet_wish_add",title="Book",cents=1500)
        wish=self.view()["wishes"][0]["id"]
        self.assertEqual(self.view()["balance_cents"],101)
        self.assertEqual(self.view("other","p")["wishes"],[])
        self.assertEqual(self.view("other","p")["balance_cents"],0)
        with self.assertRaises(PermissionError): self.view("kid","another")
        with self.assertRaises(PermissionError): self.act("wallet_admin_wish_done",id=wish)
        self.act("wallet_admin_wish_done",True,id=wish)
        self.assertEqual(self.view()["balance_cents"],101)
        with self.assertRaises(PermissionError): self.act("wallet_wish_remove",id=wish)
        self.act("wallet_admin_debit",True,cents=1,label="Spent",confirmation="RECORD_MONEY")
        self.assertEqual(self.view()["balance_cents"],100)
        before=deepcopy(self.policy)
        for amount in (True,0,-1,1.5,101):
            with self.assertRaises(ValueError): self.act("wallet_admin_debit",True,cents=amount,label="Invalid",confirmation="RECORD_MONEY")
            self.assertEqual(self.policy,before)
        with self.assertRaises(ValueError):
            w.change_wallet(self.policy,{"action":"wallet_wish_add","revision":0,"title":"Stale","cents":10},"kid","p",self.today)
        self.assertEqual(self.policy,before)
        self.assertNotIn("person",self.view())

class SharedFamilyPlanTests(unittest.TestCase):
    def setUp(self):
        self.policy={}
        self.today=date(2026,12,6)
    def act(self,action,**kw):
        f.change_family_plan(self.policy,{"action":action,"revision":f.family_plan_view(self.policy)["revision"],**kw},self.today)
    def test_goal_progress_and_confirmation(self):
        self.act("family_goal_add",title="Family walks",target=4)
        g=f.family_plan_view(self.policy)["goals"][0]
        self.act("family_goal_progress",id=g["id"],current=1)
        self.assertEqual(f.family_plan_view(self.policy,True)["goals"][0]["current"],1)
        for n in (-1,5,True,1.5):
            with self.assertRaises(ValueError): self.act("family_goal_progress",id=g["id"],current=n)
        with self.assertRaises(ValueError): self.act("family_goal_remove",id=g["id"])
        self.act("family_goal_remove",id=g["id"],confirmation="REMOVE_FAMILY_ITEM")
        self.assertEqual(f.family_plan_view(self.policy)["goals"],[])
    def test_shared_reward_and_flexible_goal_progress(self):
        self.act("family_goal_add",title="Family reading",target=60,unit="minutes",reward="Game night")
        g=f.family_plan_view(self.policy,True,self.today)["goals"][0]
        self.assertEqual((g["unit"],g["reward"],g["current"]),("minutes","Game night",0))
        with self.assertRaises(ValueError): self.act("family_goal_reward",id=g["id"],confirmation="CONFIRM_FAMILY_REWARD")
        self.act("family_goal_progress",id=g["id"],current=35)
        self.act("family_goal_progress",id=g["id"],current=60)
        with self.assertRaises(ValueError): self.act("family_goal_reward",id=g["id"])
        self.act("family_goal_reward",id=g["id"],confirmation="CONFIRM_FAMILY_REWARD")
        self.assertEqual(f.family_plan_view(self.policy,True,self.today)["goals"][0]["rewarded_on"],self.today.isoformat())
        before=deepcopy(self.policy)
        with self.assertRaises(ValueError): self.act("family_goal_reward",id=g["id"],confirmation="CONFIRM_FAMILY_REWARD")
        with self.assertRaises(ValueError): self.act("family_goal_progress",id=g["id"],current=59)
        with self.assertRaises(ValueError): self.act("family_goal_add",title="Invalid",target=1,unit="money")
        self.assertEqual(self.policy,before)

    def test_activity_link_is_canonical_and_not_projected_to_child(self):
        self.act("family_activity_add",title="Walk",kind="walk",date="2026-12-07",route="https://www.komoot.com/de/tour/123?share_token=secret")
        item=f.family_plan_view(self.policy)["activities"][0]
        self.assertEqual(item["route"],"https://www.komoot.com/tour/123")
        self.assertNotIn("route",f.family_plan_view(self.policy,True)["activities"][0])
        self.assertNotIn("secret",repr(self.policy))
        self.act("family_activity_done",id=item["id"],done=True)
        self.assertTrue(f.family_plan_view(self.policy,True)["activities"][0]["done"])
        for url in ("http://komoot.com/tour/123","https://komoot.com.evil.example/tour/123","https://evil@komoot.com/tour/123","https://komoot.com/live/123","https://komoot.com/tour/123/track","javascript:alert(1)"):
            with self.assertRaises(ValueError): f.route_link(url)
        with self.assertRaises(ValueError): self.act("family_activity_add",title="Past",kind="walk",date="2026-12-05",route="")
        with self.assertRaises(ValueError): f.change_family_plan(self.policy,{"action":"family_goal_add","revision":0,"title":"Stale","target":1},self.today)
