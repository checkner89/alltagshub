import unittest
from datetime import datetime,timedelta,timezone
from copy import deepcopy
from test_planner import package
from household_test import settings_recovery as recovery

class SettingsRecoveryTests(unittest.TestCase):
    def test_schedule_retention_and_secret_exclusion(self):
        now=datetime(2026,12,17,0,tzinfo=timezone.utc)
        settings={"shopping_enabled":False,"password_hash":"secret","wall_pin_hash":"secret","ai_text_entity":"ai_task.secret","bank_token":"secret"}
        history,changed=recovery.capture(None,settings,now)
        self.assertTrue(changed)
        self.assertNotIn("secret",repr(history))
        _,changed=recovery.capture(history,settings,now+timedelta(hours=11))
        self.assertFalse(changed)
        history["retention"]=2
        for offset in (12,24):
            history,changed=recovery.capture(history,settings,now+timedelta(hours=offset))
            self.assertTrue(changed)
        self.assertEqual(len(history["snapshots"]),2)
    def test_checksum_preview_and_settings_only_restore(self):
        history,_=recovery.capture(None,{"shopping_enabled":False},datetime.now(timezone.utc))
        row=history["snapshots"][0]
        current={"shopping_enabled":True,"password_hash":"keep","ai_text_entity":"ai_task.keep"}
        self.assertIn({"key":"shopping_enabled","before":True,"after":False},recovery.preview(current,row))
        restored=recovery.restored(current,row)
        self.assertFalse(restored["shopping_enabled"])
        self.assertEqual(restored["password_hash"],"keep")
        self.assertEqual(restored["ai_text_entity"],"ai_task.keep")
        corrupt=deepcopy(row);corrupt["settings"]["shopping_enabled"]=True
        with self.assertRaises(ValueError): recovery.validate(corrupt)
        with self.assertRaises(ValueError): recovery.retention(0)

    def test_layout_owner_and_checksum(self):
        from household_test.dashboard import default_layout
        doc=recovery.layout_document(default_layout(),"alice",[])
        self.assertEqual(recovery.validate_layout(doc,"alice",[]),default_layout())
        with self.assertRaises(ValueError): recovery.validate_layout(doc,"bob",[])
        bad=deepcopy(doc);bad["layout"]["start"]="week"
        with self.assertRaises(ValueError): recovery.validate_layout(bad,"alice",[])
