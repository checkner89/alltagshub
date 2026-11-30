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

if __name__=="__main__": unittest.main()
