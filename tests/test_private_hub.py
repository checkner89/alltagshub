"""Private module regression tests; no Home Assistant runtime needed."""
import unittest
from datetime import datetime, timedelta, timezone
from uuid import uuid4
from copy import deepcopy
from zoneinfo import ZoneInfo
from test_planner import package
from household_test import private_hub as hub
from household_test.planner import preferences

class PrivateHubTests(unittest.TestCase):
    def setUp(self):
        self.data={}
        self.now=datetime(2026,11,30,12,tzinfo=ZoneInfo("Europe/Berlin"))
        self.users={"parent","partner","other"}
        self.child=uuid4().hex
        self.book=uuid4().hex
        self.m("family",id=self.child,name="Child",action="create")
        self.m("finance",id=self.book,name="Book",action="create")

    def m(self,module,user="parent",**payload):
        return hub.mutate(self.data,module,payload,user,self.users,self.now)

    def detail(self,module,rid,user="parent",**payload):
        return hub.detail(self.data,module,user,{"id":rid,**payload},self.now)

    def event(self,kind,**payload):
        r=self.detail("family",self.child)
        return self.m("family",area="event",action="add",id=uuid4().hex,profile_id=self.child,revision=r["revision"],kind=kind,**payload)

    def entry(self,amount,direction="expense",status="booked"):
        r=self.detail("finance",self.book)
        return self.m("finance",area="entry",action="add",id=uuid4().hex,book_id=self.book,revision=r["revision"],amount=amount,direction=direction,status=status,date="2026-11-30",category="Food")

    def test_defaults_and_isolation(self):
        self.assertFalse(preferences({})["family_enabled"])
        self.assertFalse(preferences({})["finance_enabled"])
        self.assertEqual(hub.catalog(self.data,"family","other"),[])
        with self.assertRaises(PermissionError): self.detail("family",self.child,"other")
        with self.assertRaises(PermissionError): self.m("family",user="other",action="delete",id=self.child,revision=0,confirmation="DELETE")
        self.m("family",action="share",id=self.child,revision=0,members=["partner"])
        self.assertEqual(len(hub.catalog(self.data,"family","partner")),1)
        self.assertEqual(hub.catalog(self.data,"finance","partner"),[])
        with self.assertRaises(PermissionError): hub.export_record(self.data,"family","partner",self.child)
        self.m("family",action="share",id=self.child,revision=1,members=[])
        with self.assertRaises(PermissionError): self.detail("family",self.child,"partner")

    def test_concurrent_shared_record_updates_and_revocation(self):
        # Both members edit the same revision; a stale second write must not overwrite the first.
        self.m("family",action="edit",id=self.child,name="Family",profile_type="family",revision=0)
        self.m("family",action="share",id=self.child,revision=1,members=["partner"])
        revision=self.detail("family",self.child,"partner")["revision"]
        first=uuid4().hex; second=uuid4().hex
        self.m("family",area="event",action="add",id=first,profile_id=self.child,revision=revision,kind="family_event",title="Shared appointment",start=self.now.isoformat(),note="SECRET-NOTE")
        before=deepcopy(self.data)
        with self.assertRaises(ValueError):
            self.m("family",user="partner",area="event",action="add",id=second,profile_id=self.child,revision=revision,kind="family_event",title="Stale appointment")
        self.assertEqual(self.data,before)
        self.assertEqual([x["title"] for x in hub.shared_agenda(self.data,"partner",self.now)["items"]],["Shared appointment"])
        self.assertNotIn("SECRET-NOTE",repr(hub.shared_agenda(self.data,"partner",self.now)))
        self.assertEqual(hub.shared_agenda(self.data,"other",self.now)["items"],[])
        new_revision=self.detail("family",self.child)["revision"]
        self.m("family",action="share",id=self.child,revision=new_revision,members=[])
        self.assertEqual(hub.shared_agenda(self.data,"partner",self.now)["items"],[])
        with self.assertRaises(PermissionError):
            self.m("family",user="partner",area="event",action="add",id=second,profile_id=self.child,revision=new_revision+1,kind="family_event",title="Revoked")
        self.assertEqual(len(self.data["profiles"][self.child]["events"]),1)

    def test_excursion_links_checklist_agenda_and_backup(self):
        self.m("family",action="edit",id=self.child,name="Family",profile_type="family",revision=0)
        self.m("family",action="share",id=self.child,revision=1,members=["partner"])
        self.event("excursion",title="Forest walk",start=self.now.isoformat(),activity="hike",place="Forest",route_url="https://www.komoot.com/tour/123?share_token=secret",packing=[{"name":"Water","done":False},{"name":"Jacket","done":False}],route_preview={"distance_m":1200,"ascent_m":45,"points":[[0,0],[1000,1000]]})
        r=self.detail("family",self.child,"partner");event=r["upcoming"][0]
        self.assertEqual(event["route_url"],"https://www.komoot.com/tour/123")
        self.assertEqual(event["place"],"Forest")
        self.assertEqual(event["route_preview"]["distance_m"],1200)
        self.assertNotIn("route_preview",repr(hub.shared_agenda(self.data,"partner",self.now)))
        self.assertEqual(hub.shared_agenda(self.data,"partner",self.now)["items"][0]["kind"],"excursion")
        self.assertNotIn("route_url",repr(hub.shared_agenda(self.data,"partner",self.now)))
        self.assertEqual(hub.shared_agenda(self.data,"other",self.now)["items"],[])
        payload=dict(area="event",action="toggle_excursion_packing",id=event["id"],profile_id=self.child,revision=r["revision"],index=0,done=True)
        with self.assertRaises(PermissionError): self.m("family",user="other",**payload)
        self.m("family",user="partner",**payload)
        with self.assertRaises(ValueError): self.m("family",**payload)
        r=self.detail("family",self.child)
        self.assertTrue(r["upcoming"][0]["packing"][0]["done"])
        with self.assertRaises(ValueError): self.event("excursion",title="Invalid",route_url="https://www.komoot.com.evil.example/tour/1")
        with self.assertRaises(ValueError): self.event("excursion",title="Invalid",route_url="javascript:alert(1)")
        doc=hub.export_record(self.data,"family","parent",self.child)
        new=hub.restore_record(self.data,"family","other",self.users,doc,self.now)
        self.assertTrue(self.detail("family",new,"other")["upcoming"][0]["packing"][0]["done"])
        self.assertEqual(hub.shared_agenda(self.data,"partner",self.now)["loaded"],1)

    def test_revision_and_timer_midnight(self):
        start=self.now.replace(day=29,hour=23,minute=30)
        stop=self.now.replace(hour=1,minute=30)
        self.event("sleep",start=start.isoformat(),end=stop.isoformat())
        r=self.detail("family",self.child)
        self.assertEqual(r["daily"]["sleep_seconds"],5400)
        self.assertEqual(r["history"][-2]["sleep_seconds"],1800)
        with self.assertRaises(ValueError): self.m("family",action="edit",id=self.child,revision=0,name="Wrong")
        self.event("breast_left",running=True)
        with self.assertRaises(ValueError): self.event("breast_right",running=True)
        r=self.detail("family",self.child); timer=r["running"][0]
        self.m("family",area="event",action="stop",id=timer["id"],profile_id=self.child,revision=r["revision"])
        self.assertFalse(self.m("family",area="event",action="stop",id=timer["id"],profile_id=self.child,revision=r["revision"]))

    def test_money_and_budget(self):
        self.entry(10); self.entry(20); self.entry(100,"income")
        self.entry(50,status="planned")
        r=self.detail("finance",self.book)
        self.assertEqual(r["totals"]["booked"]["balance"],70)
        self.assertEqual(r["totals"]["planned"]["expense"],50)
        self.assertEqual(r["categories"],[{"name":"Food","amount":30}])
        with self.assertRaises(ValueError): self.entry(0.1)
        self.m("finance",area="plan",action="add",collection="budgets",book_id=self.book,id=uuid4().hex,revision=r["revision"],title="Food",category="Food",month="2026-11",amount=100)
        self.assertEqual(self.detail("finance",self.book)["budgets"][0]["remaining"],70)

    def test_export_restore_no_grants(self):
        self.event("bottle",amount=120)
        self.m("family",action="share",id=self.child,revision=1,members=["partner"])
        doc=hub.export_record(self.data,"family","parent",self.child)
        self.assertNotIn("owner",doc["record"])
        self.assertNotIn("members",doc["record"])
        new=hub.restore_record(self.data,"family","other",self.users,doc,self.now)
        self.assertNotEqual(new,self.child)
        self.assertEqual(self.detail("family",new,"other")["daily"]["bottle_ml"],120)
        with self.assertRaises(PermissionError): self.detail("family",new,"parent")

    def test_no_future_metrics(self):
        self.event("bottle",amount=80,start=(self.now+timedelta(hours=1)).isoformat())
        self.assertEqual(self.detail("family",self.child)["daily"]["bottle_ml"],0)


    def test_school_and_scoped_todos(self):
        self.m("family",action="edit",id=self.child,name="School child",profile_type="child",revision=0)
        self.event("grade",subject="Mathematics",grade="2+",title="Test")
        with self.assertRaises(ValueError): self.event("grade",subject="",grade="2")
        self.event("parent_meeting",title="Parent evening",start=(self.now+timedelta(days=2)).isoformat())
        self.event("homework",title="Read chapter",subject="German",start=(self.now-timedelta(days=1)).isoformat())
        self.event("todo",title="Sign letter",start=self.now.isoformat())
        r=self.detail("family",self.child)
        self.assertEqual(r["profile_type"],"child")
        self.assertEqual(r["organization"]["open_count"],2)
        self.assertEqual(r["organization"]["overdue_count"],1)
        self.assertEqual(r["organization"]["recent_grades"][0]["grade"],"2+")
        self.assertEqual(r["upcoming"][0]["title"],"Parent evening")
        self.assertEqual(self.detail("family",self.child,query="mathematics")["total"],1)
        todo=r["organization"]["open_todos"][0]
        self.m("family",area="event",action="toggle_todo",id=todo["id"],profile_id=self.child,revision=r["revision"],done=True)
        self.assertEqual(self.detail("family",self.child)["organization"]["open_count"],1)
        doc=hub.export_record(self.data,"family","parent",self.child)
        new=hub.restore_record(self.data,"family","other",self.users,doc,self.now)
        restored=self.detail("family",new,"other")
        self.assertEqual(restored["profile_type"],"child")
        self.assertEqual(restored["organization"]["recent_grades"][0]["subject"],"Mathematics")
        self.assertEqual(restored["organization"]["open_count"],1)
        with self.assertRaises(PermissionError): self.detail("family",new,"parent")

    def test_personal_profile_is_never_shareable(self):
        personal=uuid4().hex
        self.m("family",action="create",id=personal,name="Private",profile_type="personal")
        with self.assertRaises(PermissionError): self.m("family",action="share",id=personal,revision=0,members=["partner"])
        with self.assertRaises(ValueError): self.m("family",action="edit",id=personal,revision=0,name="Shared",profile_type="family")
        # Even an inconsistent legacy grant cannot reveal a personal record.
        self.data["profiles"][personal]["members"]=["partner"]
        self.assertEqual(hub.catalog(self.data,"family","partner"),[])
        with self.assertRaises(PermissionError): self.detail("family",personal,"partner")
        self.m("family",area="event",action="add",id=uuid4().hex,profile_id=personal,revision=0,kind="todo",title="Private task")
        self.assertEqual(self.detail("family",personal)["organization"]["open_count"],1)
        self.data["profiles"][self.child].pop("profile_type")
        self.assertFalse(self.m("family",action="edit",id=self.child,revision=0,name="Child"))

if __name__=="__main__": unittest.main()
