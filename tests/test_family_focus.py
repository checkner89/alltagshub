"""Family progress uses the authenticated person's link, not an arbitrary selection."""
from datetime import date
from copy import deepcopy
import unittest
from test_planner import planner
from household_test.family_focus import personal_week, family_focus
from household_test.access_policy import restricted_snapshot

TODAY=date(2026,12,8)
WEEK="2026-12-07"
def fixture():
    return {"revision":1,"people":[{"id":"a","name":"Alex"},{"id":"b","name":"Private person"}],
            "weeks":{WEEK:[
                {"id":"a1","person":"a","name":"Own completed","date":"2026-12-08","minutes":20,"done":True},
                {"id":"a2","person":"a","name":"Own upcoming","date":"2026-12-09","minutes":10,"done":False},
                {"id":"a3","person":"a","name":"Own skipped","date":"2026-12-10","minutes":5,"done":False,"skipped":True},
                {"id":"b1","person":"b","name":"SECRET TASK","date":"2026-12-08","minutes":100,"done":True}]},
            "settings":{"challenges_enabled":True,"rewards_enabled":True},
            "reward_shop":{"a":{"redemptions":[{"cost":1}]},"b":{"redemptions":[{"cost":2}]}},
            "private_modules":{"secret":"PRIVATE PROFILE"}}

class FamilyFocusTests(unittest.TestCase):
    def test_account_progress_and_rewards(self):
        data=fixture(); before=deepcopy(data)
        a=family_focus(data,TODAY,"a")
        b=family_focus(data,TODAY,"b")
        self.assertEqual(a["personal"]["total"],2)
        self.assertEqual(a["personal"]["done"],1)
        self.assertEqual(a["personal"]["upcoming"],1)
        self.assertEqual(a["personal"]["reward_points"],3)
        self.assertEqual(b["personal"]["reward_points"],18)
        self.assertEqual(a["goals"],b["goals"])
        self.assertNotIn("SECRET",repr(a))
        self.assertNotIn("Private person",repr(a))
        self.assertIsNone(personal_week(data,TODAY,"unknown"))
        self.assertEqual(data,before)

    def test_child_projection_no_reward_or_other_person(self):
        data=fixture()
        profile={"role":"child","managed":True,"others":False}
        result=restricted_snapshot(data,TODAY,profile,"a")
        self.assertEqual(result["personal_week"]["done"],1)
        self.assertEqual(result["personal_week"]["total"],2)
        self.assertNotIn("reward_points",result["personal_week"])
        self.assertNotIn("SECRET",repr(result))
        self.assertNotIn("PRIVATE PROFILE",repr(result))
        self.assertNotIn("family_focus",result)
        self.assertIsNone(restricted_snapshot(data,TODAY,profile,"")["personal_week"])
        for role in ("guest","display","kiosk"):
            self.assertNotIn("personal_week",restricted_snapshot(data,TODAY,{**profile,"role":role},"a"))

    def test_module_disabled(self):
        data=fixture(); data["settings"]["challenges_enabled"]=False
        result=family_focus(data,TODAY,"a")
        self.assertEqual(result["goals"],[])
        self.assertNotIn("reward_points",result["personal"])

    def test_shared_agenda_only_authorized_appointment_fields(self):
        from datetime import datetime, timezone
        from household_test.private_hub import shared_agenda
        now=datetime(2026,12,8,12,tzinfo=timezone.utc)
        event={"id":"appointment","kind":"school_event","title":"School","start":"2026-12-09T10:00:00+00:00","note":"SECRET NOTE","subject":"SECRET SUBJECT"}
        def profile(rid,owner,members,kind="child"):
            return {"id":rid,"name":rid,"owner":owner,"members":members,"profile_type":kind,
                    "events":{"appointment":event,"grade":{**event,"id":"grade","kind":"grade","title":"SECRET GRADE"}}}
        data={"profiles":{"shared":profile("shared","owner",["reader"]),"other":profile("other","stranger",[]),"personal":profile("personal","reader",[],"personal")}}
        before=deepcopy(data)
        out=shared_agenda(data,"reader",now)
        self.assertEqual(out["loaded"],1)
        self.assertEqual([r["profileId"] for r in out["items"]],["shared"])
        self.assertNotIn("SECRET",repr(out))
        self.assertEqual(data,before)
        data["profiles"]["shared"]["members"]=[]
        self.assertEqual(shared_agenda(data,"reader",now)["items"],[])
