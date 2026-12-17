"""Shared family life regressions, without HA runtime."""
import unittest
from datetime import date
from copy import deepcopy
from test_planner import package
from household_test.family_plan import change_family_plan,family_plan_view

class FamilyLifeTests(unittest.TestCase):
    def setUp(self):
        self.today=date(2026,12,6)
        self.policy={"family_plan":{"revision":0,"goals":[],"activities":[]}}
    def change(self,action,**kw):
        change_family_plan(self.policy,{"action":action,"revision":self.policy["family_plan"]["revision"],**kw},self.today)
    def test_anniversaries_leap_day_and_child_projection(self):
        self.change("family_milestone_add",title="Birthday",date="2000-02-29",kind="birthday")
        self.change("family_milestone_add",title="Anniversary",date="2010-12-10",kind="anniversary")
        result=family_plan_view(self.policy,today=self.today)
        self.assertEqual(result["milestones"][0]["next"],"2027-02-28")
        self.assertEqual(result["week"][0]["title"],"Anniversary")
        child=family_plan_view(self.policy,True,self.today)
        self.assertNotIn("date",child["milestones"][0])
        # Random ids may contain "2000"; only the visible values must not leak the birth year.
        self.assertNotIn("2000",str([{k:v for k,v in row.items() if k!="id"} for key in ("milestones","week") for row in child.get(key,[])]))
        self.assertNotIn("2000-02-29",str(child))
        self.change("family_milestone_edit",id=result["milestones"][1]["id"],title="Other",date="2010-12-11",kind="anniversary")
        self.assertEqual(family_plan_view(self.policy,today=self.today)["week"][0]["date"],"2026-12-11")
    def test_trip_checklist_and_conflicts(self):
        self.change("family_trip_add",title="Holiday",start="2026-12-07",end="2026-12-10",template="weekend")
        trip=family_plan_view(self.policy,today=self.today)["trips"][0]
        self.assertEqual(len(trip["packing"]),4)
        self.change("family_trip_pack_toggle",id=trip["id"],item=trip["packing"][0]["id"],done=True)
        self.change("family_trip_pack_add",id=trip["id"],title="Custom")
        self.change("family_trip_edit",id=trip["id"],title="Holiday",start="2026-12-08",end="2026-12-10")
        trip2=family_plan_view(self.policy,today=self.today)["trips"][0]
        self.assertTrue(trip2["packing"][0]["done"])
        self.assertEqual(len(trip2["packing"]),5)
        child=family_plan_view(self.policy,True,self.today)
        self.assertNotIn("packing",child["trips"][0])
        self.assertEqual(child["week"][0]["date"],"2026-12-08")
        before=deepcopy(self.policy)
        with self.assertRaises(ValueError):
            change_family_plan(self.policy,{"action":"family_trip_remove","id":trip["id"],"revision":0,"confirmation":"REMOVE_FAMILY_ITEM"},self.today)
        with self.assertRaises(ValueError):
            self.change("family_trip_add",title="Bad",start="2026-12-08",end="2026-12-07",template="")
        self.assertEqual(before,self.policy)
    def test_departure_return_checklist(self):
        self.change("family_trip_add",title="Trip",start="2026-12-07",end="2026-12-10",template="departure_return")
        trip=family_plan_view(self.policy,today=self.today)["trips"][0]
        self.assertEqual(len([x for x in trip["packing"] if x["phase"]=="departure"]),4)
        self.assertEqual(len([x for x in trip["packing"] if x["phase"]=="return"]),4)
        self.change("family_trip_pack_add",id=trip["id"],title="Custom",phase="return")
        self.change("family_trip_pack_toggle",id=trip["id"],item=trip["packing"][0]["id"],done=True)
        changed=family_plan_view(self.policy,today=self.today)["trips"][0]
        self.assertTrue(changed["packing"][0]["done"])
        self.assertEqual(changed["packing"][-1]["phase"],"return")
        self.assertNotIn("packing",family_plan_view(self.policy,True,self.today)["trips"][0])
        with self.assertRaises(ValueError): self.change("family_trip_pack_add",id=trip["id"],title="Invalid",phase="invalid")

    def test_noticeboard_opt_in_child_visibility_expiry_and_revision(self):
        self.change("family_notice_add",title="Adults",message="PRIVATE FOR ADULTS",expires="",pinned=False)
        self.change("family_notice_add",title="Family",message="Bring lunch",expires="2026-12-07",pinned=True,child_visible=True)
        adult=family_plan_view(self.policy,today=self.today)
        self.assertEqual([x["title"] for x in adult["notices"]],["Family","Adults"])
        child=family_plan_view(self.policy,True,self.today)
        self.assertEqual([x["title"] for x in child["notices"]],["Family"])
        self.assertNotIn("PRIVATE FOR ADULTS",repr(child))
        self.assertEqual(family_plan_view(self.policy,True,date(2026,12,8))["notices"],[])
        rid=adult["notices"][0]["id"]
        before=deepcopy(self.policy)
        for payload in ({"action":"family_notice_add","revision":0,"title":"Stale","message":"No"},{"action":"family_notice_edit","revision":2,"id":rid,"title":"Bad","message":"No","child_visible":"yes"},{"action":"family_notice_remove","revision":2,"id":rid}):
            with self.assertRaises(ValueError): change_family_plan(self.policy,payload,self.today)
        self.assertEqual(self.policy,before)
        self.change("family_notice_edit",id=rid,title="Family",message="Bring lunch",child_visible=False)
        self.assertEqual(family_plan_view(self.policy,True,self.today)["notices"],[])
        self.change("family_notice_remove",id=rid,confirmation="REMOVE_FAMILY_ITEM")
        self.assertEqual(len(family_plan_view(self.policy,today=self.today)["notices"]),1)

    def test_child_help_is_account_bound_and_acknowledged(self):
        from household_test.family_plan import child_help_view,child_help_admin_view,change_child_help
        req={"action":"child_help_request","revision":0}
        change_child_help(self.policy,req,"a","p",self.today)
        self.assertTrue(child_help_view(self.policy,"a","p")["pending"])
        self.assertFalse(child_help_view(self.policy,"b","q")["pending"])
        with self.assertRaises(PermissionError): child_help_view(self.policy,"a","q")
        with self.assertRaises(ValueError): change_child_help(self.policy,req,"a","p",self.today)
        self.assertEqual(len(child_help_admin_view(self.policy)),1)
        self.assertNotIn("person",child_help_admin_view(self.policy)[0])
        change_child_help(self.policy,{"action":"child_help_ack","revision":1},"a","",self.today,True)
        self.assertEqual(child_help_view(self.policy,"a","p")["status"],"acknowledged")
        self.assertEqual(child_help_admin_view(self.policy),[])
        change_child_help(self.policy,{"action":"child_help_request","revision":2},"a","p",self.today)
        change_child_help(self.policy,{"action":"child_help_cancel","revision":3},"a","p",self.today)
        self.assertEqual(child_help_view(self.policy,"a","p")["status"],"cancelled")

    def test_activity_edit_and_shared_week(self):
        self.change("family_activity_add",title="Walk",date="2026-12-07",kind="walk",route="https://www.komoot.com/tour/123?share_token=secret")
        item=family_plan_view(self.policy,today=self.today)["activities"][0]
        self.change("family_activity_edit",id=item["id"],title="Cycle",date="2026-12-09",kind="bike",route="https://www.komoot.com/tour/456")
        self.assertEqual(family_plan_view(self.policy,today=self.today)["week"][0]["title"],"Cycle")
        self.assertNotIn("route",family_plan_view(self.policy,True,self.today)["activities"][0])
        self.change("family_activity_done",id=item["id"],done=True)
        self.assertEqual(family_plan_view(self.policy,today=self.today)["week"],[])
