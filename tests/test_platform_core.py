"""Phase 3 transport, privacy and bounded history regressions."""
import unittest
from datetime import datetime, timezone, timedelta
from copy import deepcopy
from test_planner import package
from household_test import platform_core as p
from household_test.backup import export_data

class PlatformTests(unittest.TestCase):
    def setUp(self):
        self.now=datetime.now(timezone.utc)
        self.data={"revision":1,"shopping":[{"id":"s","name":"Secret item","done":False}]}
    def test_receipt_conflict_and_replay(self):
        rid="a"*32
        payload={"action":"shopping_add","name":"Milk","request_id":rid}
        self.assertFalse(p.receipt(self.data,"u",rid,payload))
        p.record_receipt(self.data,"u",rid,payload)
        self.assertTrue(p.receipt(self.data,"u",rid,payload))
        for user,body in (("other",payload),("u",{**payload,"name":"Other"})):
            with self.assertRaises(ValueError): p.receipt(self.data,user,rid,body)
        self.assertNotIn("Milk",repr(self.data["_receipts"]))
        self.assertNotIn("_receipts",export_data(self.data,"shopping"))
        candidate=p.preserve_receipts(self.data,{})
        self.assertTrue(p.receipt(candidate,"u",rid,payload))
    def test_history_privacy_and_safe_undo(self):
        before=deepcopy(self.data); self.data["shopping"][0]["done"]=True; self.data["revision"]=2
        p.record_audit(before,self.data,"shopping_toggle","u","s",self.now)
        out=p.audit_view(self.data,self.now)
        self.assertTrue(out[0]["undoable"])
        self.assertNotIn("Secret item",repr(self.data["_audit"]))
        self.assertNotIn("_audit",export_data(self.data,"shopping"))
        p.undo_shopping(self.data,out[0]["id"],self.now)
        self.assertFalse(self.data["shopping"][0]["done"])
        with self.assertRaises(ValueError): p.undo_shopping(self.data,out[0]["id"],self.now)
    def test_undo_conflict_and_expiry(self):
        before=deepcopy(self.data); self.data["shopping"][0]["done"]=True
        p.record_audit(before,self.data,"shopping_toggle","u","s",self.now)
        row=p.audit_view(self.data,self.now)[0]
        self.data["shopping"][0]["name"]="changed"
        with self.assertRaises(ValueError): p.undo_shopping(self.data,row["id"],self.now)
        self.assertEqual(p.audit_view(self.data,self.now+timedelta(days=31)),[])
    def test_older_toggle_cannot_be_undone_after_later_toggle(self):
        for value in (True,False,True):
            before=deepcopy(self.data); self.data["shopping"][0]["done"]=value
            self.data["revision"]+=1
            p.record_audit(before,self.data,"shopping_toggle","u","s",self.now)
        out=p.audit_view(self.data,self.now)
        self.assertTrue(out[0]["undoable"])
        self.assertFalse(out[2]["undoable"])
        with self.assertRaises(ValueError): p.undo_shopping(self.data,out[2]["id"],self.now)
    def test_live_hub_coalesces_and_unsubscribes(self):
        hub=p.LiveHub(); calls=[]
        cancel=hub.subscribe(lambda:calls.append(True))
        hub.publish((1,"today")); hub.publish((1,"today")); hub.publish((2,"today"))
        self.assertEqual(len(calls),2)
        cancel(); hub.publish((3,"today"))
        self.assertEqual(len(calls),2)
        self.assertEqual(hub.diagnostics()["subscriptions"],0)

    def test_protocol_status_is_additive_read_only_and_independent_of_storage(self):
        result=p.protocol_status("0.16.0")
        self.assertEqual(result,{"version":"0.16.0","live":True,"storage_schema":1,
                                 "protocol":{"min":1,"max":1}})
        result["protocol"]["max"]=999
        self.assertEqual(p.protocol_status("0.16.0")["protocol"]["max"],1)
        self.assertNotIn("permissions",result)
