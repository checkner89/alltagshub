from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from standalone.standalone_core import LocalStore, LocalPlatform, PlatformError

class StandaloneContractTests(unittest.TestCase):
    def setUp(self):
        self.tmp=TemporaryDirectory()
        self.path=Path(self.tmp.name)/"local.sqlite"
        self.store=LocalStore(self.path)
        self.store.provision("alice")
        self.store.provision("bob")
        self.now=0
        self.platform=LocalPlatform(self.store,lambda:self.now)
        self.a=self.platform.issue("alice")
        self.b=self.platform.issue("bob")
    def tearDown(self):
        self.store.close()
        self.tmp.cleanup()
    def change(self,token,revision=0,request_id="a"*32,**kw):
        return self.platform.request(token,"change",{"action":"shopping_add","name":"Milk","expected_revision":revision,"request_id":request_id,**kw})
    def assertCode(self,code,fn):
        with self.assertRaises(PlatformError) as ctx: fn()
        self.assertEqual(ctx.exception.code,code)
    def test_persistence_account_and_capabilities(self):
        result=self.change(self.a)
        self.assertEqual(result["revision"],1)
        self.assertEqual(result["shopping"][0]["name"],"Milk")
        self.assertEqual(self.platform.request(self.b,"get"),{"revision":0,"shopping":[]})
        self.assertEqual([k for k,v in self.platform.request(self.a,"platform",{"action":"capabilities"})["modules"].items() if v],["shopping"])
        self.assertFalse(self.platform.request(self.a,"platform",{"action":"status"})["live"])
        self.assertCode("invalid_input",lambda:self.platform.request(self.a,"get",{"account":"bob"}))
        self.assertCode("unsupported",lambda:self.platform.request(self.a,"private",{"module":"family"}))
        self.store.close()
        self.store=LocalStore(self.path)
        self.platform=LocalPlatform(self.store,lambda:self.now)
        self.assertCode("session_required",lambda:self.platform.request(self.a,"get"))
        self.assertEqual(self.platform.request(self.platform.issue("alice"),"get"),result)
    def test_conflict_idempotency_rollback(self):
        first=self.change(self.a)
        self.assertEqual(self.change(self.a),first)
        self.assertCode("invalid_input",lambda:self.change(self.a,name="Other"))
        self.assertCode("conflict",lambda:self.change(self.a,request_id="b"*32))
        self.assertCode("invalid_input",lambda:self.change(self.a,revision=1,request_id="b"*32,name=""))
        self.assertEqual(self.platform.request(self.a,"get"),first)
        self.assertEqual(self.change(self.a,revision=1,request_id="b"*32)["revision"],2)
    def test_offline_expiry_revocation(self):
        self.platform.online=False
        self.assertCode("offline",lambda:self.change(self.a))
        self.platform.online=True
        self.assertEqual(self.platform.request(self.a,"get")["revision"],0)
        self.platform.revoke(self.a)
        self.assertCode("session_required",lambda:self.platform.request(self.a,"get"))
        self.now=901
        self.assertCode("session_required",lambda:self.platform.request(self.b,"get"))
        self.assertCode("unauthorized",lambda:self.platform.issue("unknown"))
    def test_concurrent_store_revision(self):
        other=LocalStore(self.path)
        try:
            self.change(self.a)
            self.assertCode("conflict",lambda:other.mutate("alice",{"action":"shopping_add","name":"Bread","expected_revision":0,"request_id":"b"*32}))
        finally: other.close()

    def test_domain_parity_and_schema_rejection(self):
        import sqlite3
        from standalone.shopping import change_shopping
        expected={"shopping":[]}
        change_shopping(expected,{"action":"shopping_add","name":"Milk"})
        actual=self.change(self.a)["shopping"]
        self.assertEqual([{k:v for k,v in r.items() if k!="id"} for r in actual],
                         [{k:v for k,v in r.items() if k!="id"} for r in expected["shopping"]])
        self.assertCode("unsupported",lambda:self.platform.request(self.a,"change",{"action":[]}))
        path=Path(self.tmp.name)/"future.sqlite"
        # AH-095: close the helper connection explicitly; Windows keeps an open SQLite file locked.
        from contextlib import closing
        with closing(sqlite3.connect(path)) as db, db:
            db.execute("PRAGMA user_version=999")
        self.assertCode("storage_incompatible",lambda:LocalStore(path))
