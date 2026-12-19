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

    def test_private_pet_caregiver_access(self):
        pet=uuid4().hex
        self.m("family",id=pet,name="Pet",profile_type="pet",action="create")
        self.m("family",id=pet,action="share",revision=0,members=["partner"])
        eid=uuid4().hex
        self.m("family",area="event",action="add",id=eid,profile_id=pet,revision=1,kind="handover",note="Private instructions")
        self.assertEqual(self.detail("family",pet,"partner")["rows"][0]["note"],"Private instructions")
        with self.assertRaises(PermissionError):
            self.detail("family",pet,"other")
        with self.assertRaises(PermissionError):
            self.m("family",user="partner",area="event",action="delete",id=eid,profile_id=pet,revision=2,confirmation="DELETE")
        with self.assertRaises(PermissionError):
            self.m("family",user="partner",action="share",id=pet,revision=2,members=["other"])
        self.assertEqual(hub.shared_agenda(self.data,"partner",self.now)["items"],[])
        self.m("family",user="partner",area="event",action="add",id=uuid4().hex,profile_id=pet,revision=2,kind="feeding")
        self.m("family",action="share",id=pet,revision=3,members=[])
        with self.assertRaises(PermissionError):
            self.detail("family",pet,"partner")
        self.assertEqual(hub.catalog(self.data,"family","partner"),[])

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

    def test_finance_milestones_stay_in_owner_book_and_backup(self):
        self.m('finance',area='plan',collection='budgets',action='add',book_id=self.book,revision=0,id=uuid4().hex,title='Food',category='Food',month='2026-11',amount=10000)
        self.m('finance',area='plan',collection='goals',action='add',book_id=self.book,revision=1,id=uuid4().hex,title='Goal',amount=1000,saved=1000)
        self.m('finance',action='share',id=self.book,revision=2,members=['partner'])
        review=dict(area='budget_review',action='review',book_id=self.book,revision=3,month='2026-11',confirmation='BUDGET_REVIEWED')
        with self.assertRaises(PermissionError):self.m('finance',user='partner',**review)
        self.assertTrue(self.m('finance',**review))
        self.assertFalse(self.m('finance',**{**review,'revision':4}))
        self.assertTrue(self.detail('finance',self.book)['budget_reviewed'])
        self.assertNotIn('private_milestones',self.detail('finance',self.book,'partner'))
        self.assertNotIn('budget_reviews',self.detail('finance',self.book,'partner'))
        doc=hub.export_record(self.data,'finance','parent',self.book)
        new=hub.restore_record(self.data,'finance','parent',self.users,doc,self.now)
        self.assertTrue(self.detail('finance',new)['budget_reviewed'])

    def test_finance_pro_projection_is_scoped_and_read_only(self):
        for month in (8, 9, 10, 11):
            self.m("finance",area="entry",action="add",id=uuid4().hex,book_id=self.book,
                   revision=self.detail("finance",self.book)["revision"],amount=2999,
                   direction="expense",status="booked",date=f"2026-{month:02d}-01",category="Utility",note="Internet")
        self.entry(500,status="planned")
        before=deepcopy(self.data)
        pro=self.detail("finance",self.book)["finance_pro"]
        self.assertEqual(pro["recurring"][0]["amount"],2999)
        self.assertEqual(pro["cashflow"][0]["expense"],500)
        self.assertEqual(self.data,before)
        with self.assertRaises(PermissionError):
            self.detail("finance",self.book,"other")
        self.assertEqual(self.detail("finance",self.book,month="2200-12")["finance_pro"]["cashflow"][0]["month"],"2200-12")

    def test_finance_pro_ledger_persistence(self):
        self.m("finance",action="share",id=self.book,revision=0,members=["partner"])
        self.entry(101)
        book=self.data["books"][self.book]
        eid=next(iter(book["entries"]))
        def write(area, action="set", user="parent", **kw):
            return self.m("finance",user=user,area=area,action=action,book_id=self.book,revision=book["revision"],**kw)
        write("split",id=eid,payer="parent",shares={"parent":1,"partner":1})
        balances=self.detail("finance",self.book,"partner")["finance_pro"]["balances"]
        self.assertEqual(sum(balances.values()),0)
        sid=uuid4().hex
        write("settlement",id=sid,sender="partner",recipient="parent",amount=balances["parent"],date="2026-11-30")
        self.assertEqual(self.detail("finance",self.book)["finance_pro"]["balances"],{"parent":0,"partner":0})
        with self.assertRaises(PermissionError):
            write("split",user="partner",id=eid,payer="partner",shares={"partner":1})
        with self.assertRaises(ValueError):
            write("entry",action="delete",id=eid,confirmation="DELETE")
        with self.assertRaises(ValueError):
            self.m("finance",action="share",id=self.book,revision=book["revision"],members=[])
        doc=hub.export_record(self.data,"finance","parent",self.book)
        self.assertNotIn("splits",doc["record"])
        self.assertNotIn("settlements",doc["record"])
        write("settlement",action="delete",id=sid,confirmation="DELETE")
        write("split",action="delete",id=eid,confirmation="DELETE")
        self.m("finance",action="share",id=self.book,revision=book["revision"],members=[])
        with self.assertRaises(PermissionError):
            self.detail("finance",self.book,"partner")

    def test_finance_pro_opening_balance(self):
        self.m("finance",area="opening_balance",action="set",book_id=self.book,revision=0,month="2026-11",amount=-1000)
        self.entry(500,status="planned")
        detail=self.detail("finance",self.book)
        self.assertEqual(detail["finance_pro"]["opening_balance"],-1000)
        self.assertEqual(detail["finance_pro"]["cashflow"][0]["balance"],-1500)
        self.assertIsNone(self.detail("finance",self.book,month="2026-12")["finance_pro"]["opening_balance"])
        with self.assertRaises(PermissionError):
            self.m("finance",user="other",area="opening_balance",action="set",book_id=self.book,revision=2,month="2026-11",amount=0)

    def test_finance_archive_explicit_mapping(self):
        self.m("finance",action="share",id=self.book,revision=0,members=["partner"])
        self.entry(100)
        book=self.data["books"][self.book]
        eid=next(iter(book["entries"]))
        self.m("finance",area="split",action="set",id=eid,book_id=self.book,revision=book["revision"],payer="parent",shares={"parent":1,"partner":1})
        doc=hub.export_record(self.data,"finance","parent",self.book)
        new=hub.restore_record(self.data,"finance","parent",self.users,doc,self.now)
        restored=self.data["books"][new]
        self.assertEqual(restored["members"],[])
        self.assertEqual(self.detail("finance",new)["finance_pro"]["balances"],{"parent":0})
        mapping={"participant-1":"parent","participant-2":"partner"}
        def activate():
            return self.m("finance",area="ledger_archive",action="restore",confirmation="RESTORE",book_id=new,revision=restored["revision"],mapping=mapping)
        with self.assertRaises(ValueError): activate()
        self.m("finance",action="share",id=new,revision=restored["revision"],members=["partner"])
        self.assertTrue(activate())
        self.assertEqual(self.detail("finance",new)["finance_pro"]["balances"],{"parent":50,"partner":-50})
        self.assertNotIn("shared_ledger_archive",restored)
        self.assertEqual(self.detail("finance",new)["finance_pro"]["expense_analysis"][0]["current"],100)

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

    def test_homework_study_plan_and_backup(self):
        self.m("family",action="edit",id=self.child,name="School",profile_type="child",revision=0)
        self.event("homework",title="Read",subject="English",start=(self.now+timedelta(days=2)).isoformat(),study_day="2026-11-30",study_minutes=25)
        self.event("homework",title="Past",start=(self.now-timedelta(days=1)).isoformat())
        for fields in ({"study_day":"2026-12-03"},{"study_minutes":481},{"study_minutes":True}):
            with self.assertRaises(ValueError): self.event("homework",title="Bad",start=(self.now+timedelta(days=2)).isoformat(),**fields)
        r=self.detail("family",self.child);plan=r["organization"]["homework_plan"]
        self.assertEqual((plan["total"],plan["overdue"],plan["planned_minutes"]),(2,1,25))
        item=next(x for x in plan["items"] if x["title"]=="Read")
        self.assertEqual(item["due_day"],"2026-12-02")
        self.m("family",area="event",action="toggle_todo",id=item["id"],profile_id=self.child,revision=r["revision"],done=True)
        self.assertEqual(self.detail("family",self.child)["organization"]["homework_plan"]["planned_minutes"],0)
        doc=hub.export_record(self.data,"family","parent",self.child)
        restored=hub.restore_record(self.data,"family","other",self.users,doc,self.now)
        entry=next(x for x in self.detail("family",restored,"other")["rows"] if x.get("title")=="Read")
        self.assertEqual((entry["study_day"],entry["study_minutes"]),("2026-11-30",25))
        self.assertEqual(hub.shared_agenda(self.data,"partner",self.now)["availability"],[])

    def test_availability_multiday_absence_and_cancelled_lesson(self):
        self.event("absence",title="Private trip",start="2026-11-29T18:00:00+01:00",end="2026-12-02T00:00:00+01:00")
        self.event("lesson",title="Lesson",start="2026-11-23T09:00:00+01:00",end="2026-11-23T10:00:00+01:00",repeat="weekly",cancelled_dates=["2026-11-30"])
        self.event("lesson",title="Other lesson",start="2026-12-01T09:00:00+01:00",end="2026-12-01T10:00:00+01:00",repeat="weekly",school_break_pause=True)
        view=hub.shared_agenda(self.data,"parent",self.now)["availability"][0]
        self.assertEqual([x["away"] for x in view["days"]],[True,True,False,False,False,False,False])
        self.assertEqual(view["days"][0]["scheduled"],0)
        self.assertEqual(view["days"][1]["scheduled"],1)
        self.assertTrue(view["days"][1]["holiday_uncertain"])
        self.assertNotIn("Private trip",repr(view))
        self.assertEqual(hub.shared_agenda(self.data,"other",self.now)["availability"],[])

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


class FamilyLifePrivateTests(PrivateHubTests):
    def test_repeating_lessons_and_holiday_care_stay_in_authorized_profile(self):
        start=self.now.replace(hour=8,minute=0)
        self.event("lesson",title="Math",subject="Math",start=start.isoformat(),end=(start+timedelta(hours=1)).isoformat(),repeat="daily",note="PRIVATE-LESSON-NOTE")
        self.event("holiday_care",title="Holiday care",start=(start-timedelta(days=1)).isoformat(),end=(start+timedelta(days=2)).isoformat(),repeat="none")
        r=self.detail("family",self.child)
        self.assertEqual(len([x for x in r["upcoming"] if x["kind"]=="lesson"]),7)
        self.assertEqual(len([x for x in r["upcoming"] if x["kind"]=="holiday_care"]),1)
        self.assertEqual(hub.shared_agenda(self.data,"other",self.now)["items"],[])
        self.m("family",action="share",id=self.child,revision=r["revision"],members=["partner"])
        agenda=hub.shared_agenda(self.data,"partner",self.now)["items"]
        self.assertEqual(len(agenda),8)
        self.assertNotIn("PRIVATE-LESSON-NOTE",repr(agenda))
        self.assertEqual(len({x["occurrence"] for x in agenda if x["kind"]=="lesson"}),7)
        with self.assertRaises(ValueError):
            self.event("lesson",title="Invalid",subject="Test",start=start.isoformat(),end=(start+timedelta(days=1)).isoformat(),repeat="daily")
    def test_local_recurrence_across_dst(self):
        tz=ZoneInfo("Europe/Berlin")
        start=datetime(2026,3,27,8,tzinfo=tz)
        now=datetime(2026,3,28,12,tzinfo=tz)
        event={"start":start.astimezone(timezone.utc).isoformat(),"end":(start+timedelta(hours=1)).astimezone(timezone.utc).isoformat(),"repeat":"daily"}
        occurrences=hub.upcoming_occurrences(event,now)
        self.assertEqual(len(occurrences),7)
        self.assertTrue(all(x.hour==8 for x in occurrences))
        self.assertNotEqual(occurrences[0].utcoffset(),occurrences[-1].utcoffset())

    def test_biweekly_lesson_anchor_and_backup(self):
        start=self.now.replace(hour=8)
        self.event("lesson",title="Week A",subject="Math",start=start.isoformat(),end=(start+timedelta(hours=1)).isoformat(),repeat="biweekly",school_break_pause=True)
        detail=self.detail("family",self.child)
        self.assertEqual(len(detail["week_agenda"]),1)
        event=detail["upcoming"][0]
        self.assertEqual(hub.upcoming_occurrences(event,self.now+timedelta(days=7)),[])
        self.assertEqual(hub.upcoming_occurrences(event,self.now+timedelta(days=14))[0].date(),start.date()+timedelta(days=14))
        doc=hub.export_record(self.data,"family","parent",self.child)
        imported=hub.restore_record(self.data,"family","parent",self.users,doc,self.now)
        self.assertEqual(self.detail("family",imported)["week_agenda"][0]["repeat"],"biweekly")
        self.assertEqual(hub.shared_agenda(self.data,"other",self.now)["items"],[])
        with self.assertRaises(ValueError):
            self.event("lesson",title="Invalid",start=start.isoformat(),end=(start+timedelta(days=14)).isoformat(),repeat="biweekly")

    def test_lesson_reminder_pauses_only_on_confirmed_school_break(self):
        start=self.now.replace(hour=14)
        self.event("lesson",title="Math",subject="Math",start=start.isoformat(),end=(start+timedelta(hours=1)).isoformat(),repeat="daily",school_break_pause=True)
        hub.collection(self.data,"family")[self.child]["reminders"]=True
        today=self.now.date()
        self.assertEqual(len(hub.due_reminders(self.data,self.now,["family"])),1)
        holidays=[{"start":today.isoformat(),"end":(today+timedelta(days=5)).isoformat()}]
        self.assertEqual(hub.due_reminders(self.data,self.now,["family"],holidays),[])
        later=[{"start":(today+timedelta(days=1)).isoformat(),"end":(today+timedelta(days=5)).isoformat()}]
        self.assertEqual(len(hub.due_reminders(self.data,self.now,["family"],later)),1)
        ended=[{"start":(today-timedelta(days=5)).isoformat(),"end":today.isoformat()}]
        self.assertEqual(len(hub.due_reminders(self.data,self.now,["family"],ended)),1)

    def test_pet_profile_logs_feeding_and_walks(self):
        self.m("family",action="edit",id=self.child,name="Bello",profile_type="pet",revision=0)
        self.event("feeding",start=self.now.isoformat(),note="Morning")
        self.event("walk",start=self.now.isoformat())
        rows=self.detail("family",self.child)["rows"]
        self.assertEqual(sorted(r["kind"] for r in rows),["feeding","walk"])
        self.assertEqual(self.detail("family",self.child)["profile_type"],"pet")

    def test_individual_lesson_cancellation_keeps_series(self):
        day=self.now.date().isoformat()
        self.event("lesson",title="Math",repeat="daily",cancelled_dates=[day,day])
        detail=self.detail("family",self.child)
        self.assertEqual(len(detail["week_agenda"]),7)
        self.assertTrue(detail["week_agenda"][0]["manually_cancelled"])
        self.assertFalse(detail["week_agenda"][1]["manually_cancelled"])
        self.m("family",action="share",id=self.child,revision=detail["revision"],members=["partner"])
        shared=hub.shared_agenda(self.data,"partner",self.now)["items"]
        self.assertTrue(shared[0]["manually_cancelled"])
        self.assertNotIn("cancelled_dates",shared[0])
        doc=hub.export_record(self.data,"family","parent",self.child)
        imported=hub.restore_record(self.data,"family","parent",self.users,doc,self.now)
        self.assertTrue(self.detail("family",imported)["week_agenda"][0]["manually_cancelled"])
        with self.assertRaises(ValueError): self.event("lesson",title="Invalid",cancelled_dates=["2026-02-30"])
        with self.assertRaises(ValueError): self.event("holiday_care",title="Invalid",cancelled_dates=[day])

    def test_absence_range_and_authorized_projection(self):
        start=self.now-timedelta(days=1)
        end=self.now+timedelta(days=3)
        self.event("absence",title="Vacation",start=start.isoformat(),end=end.isoformat(),note="PRIVATE")
        detail=self.detail("family",self.child)
        self.assertEqual(detail["week_agenda"][0]["kind"],"absence")
        self.assertEqual(hub.shared_agenda(self.data,"other",self.now)["items"],[])
        self.m("family",action="share",id=self.child,revision=detail["revision"],members=["partner"])
        shared=hub.shared_agenda(self.data,"partner",self.now)["items"]
        self.assertEqual(datetime.fromisoformat(shared[0]["end"]),end)
        self.assertNotIn("PRIVATE",repr(shared))
        with self.assertRaises(ValueError): self.event("absence",title="Invalid")
        with self.assertRaises(ValueError): self.event("absence",title="Invalid",start=start.isoformat(),end=(start+timedelta(days=367)).isoformat())

    def test_school_break_pause_projection_and_private_backup(self):
        self.event("lesson",title="Math",subject="Math",repeat="weekly",school_break_pause=True)
        detail=self.detail("family",self.child)
        self.assertTrue(detail["week_agenda"][0]["school_break_pause"])
        self.assertTrue(detail["upcoming"][0]["school_break_pause"])
        self.assertEqual(hub.shared_agenda(self.data,"other",self.now)["items"],[])
        self.m("family",action="share",id=self.child,revision=detail["revision"],members=["partner"])
        self.assertTrue(hub.shared_agenda(self.data,"partner",self.now)["items"][0]["school_break_pause"])
        doc=hub.export_record(self.data,"family","parent",self.child)
        imported=hub.restore_record(self.data,"family","parent",self.users,doc,self.now)
        self.assertTrue(self.detail("family",imported)["week_agenda"][0]["school_break_pause"])
        self.assertEqual(hub.catalog(self.data,"family","other"),[])
        with self.assertRaises(ValueError):self.event("holiday_care",title="Care",school_break_pause=True)
        with self.assertRaises(ValueError):self.event("lesson",title="Math",school_break_pause="true")
        self.event("lesson",title="Holiday workshop",repeat="none",school_break_pause=False)
        self.assertFalse(next(x for x in self.detail("family",self.child)["week_agenda"] if x["title"]=="Holiday workshop")["school_break_pause"])
