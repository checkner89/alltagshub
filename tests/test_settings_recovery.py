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

    def test_legacy_snapshot_without_new_progress_keys_still_restores(self):
        history,_=recovery.capture(None,{"level_growth":5,"progress_badges":False},datetime.now(timezone.utc))
        row=history["snapshots"][0]
        self.assertEqual(recovery.restored({},row)["level_growth"],5)
        self.assertFalse(recovery.restored({},row)["progress_badges"])
        for key in ("level_growth","progress_missions","progress_badges","progress_seasons","progress_compare","xp_difficulty","xp_responsibility"):
            del row["settings"][key]
        row["checksum"]=recovery.digest({k:v for k,v in row.items() if k!="checksum"})
        self.assertEqual(recovery.validate(row),row)
        self.assertEqual(recovery.restored({"level_growth":8,"progress_badges":False},row)["level_growth"],8)
        self.assertFalse(recovery.restored({"level_growth":8,"progress_badges":False},row)["progress_badges"])
        bad=deepcopy(row);bad["settings"]["level_step"]=0
        bad["checksum"]=recovery.digest({k:v for k,v in bad.items() if k!="checksum"})
        with self.assertRaises(ValueError):recovery.validate(bad)

    def test_snapshot_normalised_by_an_older_version_is_migrated_not_dropped(self):
        history,_=recovery.capture(None,{"shopping_enabled":False,"wall_profiles":[{"id":"kitchen","name":"Kitchen"}]},datetime.now(timezone.utc))
        row=history["snapshots"][0]
        # Older releases stored fewer profile keys. The checksum still matches what they wrote.
        old=deepcopy(row);old["settings"]["wall_profiles"][0].pop("density")
        old["checksum"]=recovery.digest({k:v for k,v in old.items() if k!="checksum"})
        loaded=recovery.state({"retention":14,"snapshots":[old]})
        self.assertEqual(loaded["snapshots"][0]["settings"]["wall_profiles"][0]["density"],"normal")
        self.assertEqual(recovery.state(loaded),loaded)
        tampered=deepcopy(old);tampered["settings"]["shopping_enabled"]=True
        with self.assertRaises(ValueError): recovery.state({"retention":14,"snapshots":[tampered]})
        invalid=deepcopy(old);invalid["settings"]["wall_profiles"][0]["size"]="huge"
        invalid["checksum"]=recovery.digest({k:v for k,v in invalid.items() if k!="checksum"})
        with self.assertRaises(ValueError): recovery.state({"retention":14,"snapshots":[invalid]})
    def test_going_back_a_version_keeps_the_history(self):
        """0.92.1 refuses the whole history when a snapshot holds a name it does not know. This version drops only that name."""
        settings={"wall_tick":{"tick":"confetti"},"wall_keyboard":"own","meals_enabled":True}
        history,_=recovery.capture(None,settings,datetime.now(timezone.utc))
        self.assertFalse({"wall_tick","wall_keyboard"}&set(history["snapshots"][0]["settings"]))
        self.assertEqual({k:recovery.restored({**settings,"meals_enabled":False},history["snapshots"][0])[k] for k in settings},settings)
        newer=history["snapshots"][0]; newer["settings"]["something_new"]=1; newer["checksum"]=recovery.digest({k:v for k,v in newer.items() if k!="checksum"})
        kept=recovery.state(history)["snapshots"][0]["settings"]; self.assertTrue(kept["meals_enabled"]); self.assertNotIn("something_new",kept)

    def test_wall_layout_is_part_of_the_settings_history(self):
        layout={"order":["progress","calendar"],"zones":{"progress":"main"}}
        history,_=recovery.capture(None,{"wall_layout":layout,"wall_progress":True},datetime.now(timezone.utc))
        restored=recovery.restored({"wall_layout":{},"wall_progress":False},history["snapshots"][0])
        self.assertEqual((restored["wall_layout"],restored["wall_progress"]),(layout,True))
    def test_layout_owner_and_checksum(self):
        from household_test.dashboard import default_layout
        doc=recovery.layout_document(default_layout(),"alice",[])
        self.assertEqual(recovery.validate_layout(doc,"alice",[]),default_layout())
        with self.assertRaises(ValueError): recovery.validate_layout(doc,"bob",[])
        bad=deepcopy(doc);bad["layout"]["start"]="week"
        with self.assertRaises(ValueError): recovery.validate_layout(bad,"alice",[])

    def test_automatic_layout_history_and_owner_isolation(self):
        from household_test.dashboard import default_layout
        now=datetime(2026,12,17,tzinfo=timezone.utc)
        history,changed=recovery.capture_layout(None,"alice",default_layout(),[],now)
        self.assertTrue(changed)
        self.assertFalse(recovery.capture_layout(history,"alice",default_layout(),[],now+timedelta(hours=1))[1])
        rid=history["alice"][0]["id"]
        self.assertEqual(recovery.find_layout(history,"alice",rid)["owner"],"alice")
        with self.assertRaises(ValueError): recovery.find_layout(history,"bob",rid)
    def test_wall_profile_backup_excludes_action_content_and_preserves_bindings(self):
        settings={"wall_profiles":[{"id":"kitchen","name":"Kitchen","experience":{"mode":"website","source":"https://example.invalid/path","actions":[{"id":"note","title":"Note","kind":"info","content":"SENSITIVE"}]}}]}
        history,_=recovery.capture(None,settings,datetime.now(timezone.utc))
        row=history["snapshots"][0]
        self.assertNotIn("SENSITIVE",repr(row))
        self.assertNotIn("example.invalid",repr(row))
        restored=recovery.restored(settings,row)
        self.assertEqual(restored["wall_profiles"][0]["experience"]["actions"][0]["content"],"SENSITIVE")
