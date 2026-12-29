"""Security regression tests, including actual endpoint guards without HA dependencies."""
import ast
import asyncio
import unittest
from copy import deepcopy
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import AsyncMock
from test_planner import package
from household_test import access_policy as p
from household_test.sessions import Sessions
from household_test.organization import ACTIONS as organization_actions
from household_test.vehicles import MEMBER_ACTIONS as vehicle_member_actions

ROOT=Path(__file__).resolve().parents[1]/"custom_components"/"haushalt_planer"
def user(uid,admin=False,active=True,system=False):
    return SimpleNamespace(id=uid,name=uid,is_admin=admin,is_active=active,system_generated=system)

class PolicyTests(unittest.TestCase):
    def setUp(self):
        self.policy=p.initial_policy()
        self.user=user("member")
        self.admin=user("admin",True)
    def role(self,role,**kw):
        if role=="guest": kw.setdefault("guest_until",(datetime.now(timezone.utc)+timedelta(days=1)).isoformat())
        p.set_profile(self.policy,self.user,{"revision":self.policy["revision"],"role":role,**kw})
        return p.profile_for(self.policy,self.user)
    def test_existing_rights_and_explicit_denial(self):
        legacy=p.profile_for(self.policy,self.user)
        self.assertEqual(legacy["role"],"legacy")
        self.assertTrue(p.can_change(legacy,"recipe_delete"))
        self.assertTrue(p.can_change(legacy,"toggle","",None))
        self.assertFalse(p.can_change(legacy,"configure"))
        self.assertTrue(p.can_change(legacy,"task_add"))
        self.assertTrue(p.can_change(self.role("member"),"task_add"))
        self.assertFalse(p.can_change(self.role("child"),"task_add"))
        self.assertFalse(p.can_change(self.role("guest"),"task_add"))
        legacy=p.profile_for(p.initial_policy(),self.user)
        self.assertFalse(p.can_change(legacy,["toggle"]))
        self.assertFalse(p.can_endpoint(legacy,"change",{"action":[]}))
        self.assertTrue(p.can_change(p.profile_for(self.policy,self.admin),"configure"))
        self.assertFalse(p.can_endpoint(p.profile_for(self.policy,user("inactive",active=False)),"get"))
        self.assertFalse(p.can_endpoint(p.profile_for(self.policy,user("system",system=True)),"get"))
        with self.assertRaises(ValueError): p.set_profile(self.policy,self.admin,{"revision":0,"role":"blocked"})
    def test_child_help_opt_in(self):
        self.assertFalse(p.access_view(self.role("child"))["child_help"])
        self.assertTrue(p.access_view(self.role("child",child_help=True))["child_help"])
        with self.assertRaises(ValueError): self.role("child",child_help="yes")
        self.assertNotIn("child_help",p.access_view(self.role("member")))

    def test_own_task_policy(self):
        member=self.role("member")
        self.assertTrue(p.can_change(member,"toggle","p",{"person":"p"}))
        for action in ("toggle","actual","checklist_toggle"):
            self.assertFalse(p.can_change(member,action,"p",{"person":"other"}))
            self.assertFalse(p.can_change(member,action,"",{"person":""}))
        member=self.role("member",others=True)
        self.assertTrue(p.can_change(member,"toggle","p",{"person":"other"}))
        self.assertTrue(p.can_endpoint(member,"private"))
    def test_all_restricted_roles_deny_private_and_unknown_endpoints(self):
        for role in p.RESTRICTED:
            profile=self.role(role)
            for endpoint in ("private","reward","recipe_read","recipe_upload","ai_draft","meal_read","maintenance_history","search","room_catalog","dashboard","backup","unlock","lock","unknown"):
                self.assertFalse(p.can_endpoint(profile,endpoint),(role,endpoint))
            self.assertFalse(p.can_change(profile,"recipe_delete"))
            self.assertFalse(p.can_change(profile,"configure"))
            self.assertFalse(p.can_change(profile,"shopping_clear"))
        guest=self.role("guest")
        self.assertTrue(p.can_change(guest,"shopping_add"))
        self.policy["profiles"][self.user.id]["guest_until"]="2000-01-01T00:00:00+00:00"
        self.assertEqual(p.profile_for(self.policy,self.user)["role"],"blocked")
        self.assertEqual(p.public_profile(self.policy,self.user)["role"],"guest")
    def test_restricted_projection_allowlist(self):
        data={"revision":1,"weeks":{"w":[{"id":"a","person":"p","name":"own","date":"2026-12-01","done":False,"description":"secret"},
                                       {"id":"b","person":"other","name":"other","date":"2026-12-01","done":False}]},
              "shopping":[{"id":"s","name":"Milk","quantity":"1","done":False,"note":"secret"}],
              "people":[{"name":"secret"}],"settings":{"password_hash":"secret","shopping_enabled":True},"private_modules":{"secret":True}}
        for role in ("child","guest","kiosk","display"):
            out=p.restricted_snapshot(data,date(2026,12,1),self.role(role),"p")
            self.assertNotIn("secret",repr(out))
            self.assertNotIn("people",out)
            if role=="child": self.assertEqual([x["id"] for x in out["tasks"]],["a"])
            if role=="display": self.assertEqual(out["shopping"],[])
        self.assertEqual(data["shopping"][0]["note"],"secret")
    def test_guest_list_scope_read_write_and_revocation(self):
        profile=self.role("guest",guest_list_id="shared")
        data={"revision":1,"weeks":{},"shopping_lists":[{"id":"shared"},{"id":"private"}],"shopping":[{"id":"a","name":"Milk","quantity":"1","done":False,"list_id":"shared"},{"id":"b","name":"SECRET","quantity":"1","done":False,"list_id":"private"},{"id":"c","name":"Default","quantity":"","done":False}]}
        view=p.restricted_snapshot(data,date(2026,12,1),profile,"")
        self.assertEqual([x["id"] for x in view["shopping"]],["a"])
        self.assertNotIn("SECRET",repr(view))
        add=p.guest_shopping_payload(data,profile,{"action":"shopping_add","name":"Bread","recipe_sources":[{"title":"Injected"}]})
        self.assertEqual(add["list_id"],"shared")
        self.assertNotIn("recipe_sources",add)
        for payload in ({"action":"shopping_add","name":"Bread","list_id":"private"},{"action":"shopping_toggle","id":"b","done":True},{"action":"shopping_toggle","id":"c","done":True}):
            with self.assertRaises(PermissionError): p.guest_shopping_payload(data,profile,payload)
        p.guest_shopping_payload(data,profile,{"action":"shopping_toggle","id":"a","done":True})
        data["shopping_lists"].pop(0)
        self.assertEqual(p.restricted_snapshot(data,date(2026,12,1),profile,"")["shopping"],[])
        with self.assertRaises(PermissionError): p.guest_shopping_payload(data,profile,{"action":"shopping_add","name":"Bread"})
        self.role("blocked")
        self.assertFalse(p.can_endpoint(p.profile_for(self.policy,self.user),"get"))

    def test_child_routine_projection_is_own_task_only(self):
        data={"revision":1,"weeks":{"w":[{"id":"a","person":"p","name":"Own","date":"2026-12-06","done":False,"checklist":["Dress","Brush teeth"],"checklist_done":["Dress"],"description":"SECRET"},
             {"id":"b","person":"q","name":"Other","date":"2026-12-06","done":False,"checklist":["OTHER-SECRET"],"checklist_done":[]}]},"settings":{}}
        child=p.restricted_snapshot(data,date(2026,12,6),self.role("child"),"p")
        self.assertEqual(len(child["tasks"]),1)
        self.assertEqual(child["tasks"][0]["checklist"],["Dress","Brush teeth"])
        self.assertEqual(child["tasks"][0]["checklist_done"],["Dress"])
        self.assertNotIn("SECRET",repr(child))
        for role in ("guest","display","kiosk"):
            view=p.restricted_snapshot(data,date(2026,12,6),self.role(role),"p")
            self.assertTrue(all("checklist" not in row for row in view["tasks"]))
        self.assertFalse(p.can_change(self.role("child"),"checklist_toggle","p",{"person":"q"}))

    def test_restricted_snapshot_never_exports_recipe_provenance(self):
        data={"revision":1,"weeks":{},"shopping":[{"id":"s","name":"Rice","quantity":"400 g","done":False,"note":"SECRET","ingredient_week":"2026-12-07","ingredient_unit":"g","list_id":"private-destination"}],"settings":{"shopping_enabled":True}}
        for role in ("guest","kiosk","child","display"):
            out=p.restricted_snapshot(data,date(2026,12,6),self.role(role),"p")
            self.assertNotIn("SECRET",repr(out))
            self.assertNotIn("ingredient_week",repr(out))
            self.assertNotIn("private-destination",repr(out))

    def test_only_children_learn_whether_medicines_are_switched_on(self):
        data={"revision":1,"people":[{"id":"p","name":"P"}],"tasks":[],"settings":{"medicine_enabled":True}}
        seen=lambda role: p.restricted_snapshot(data,date(2026,12,6),self.role(role),"p" if role=="child" else None)["preferences"]
        self.assertIs(seen("child")["medicine_enabled"],True)
        for role in ("guest","kiosk","display"): self.assertNotIn("medicine_enabled",seen(role))
        data["settings"]={}; self.assertIs(seen("child")["medicine_enabled"],False)
        # The private diary and personal lists never appear in a restricted view.
        data["settings"]={"cycle_enabled":True,"todos_enabled":True}
        for role in ("child","guest","kiosk","display"):
            self.assertFalse({"cycle_enabled","todos_enabled"}&set(seen(role)))

    def test_child_dashboard_is_opt_in_and_does_not_change_permissions(self):
        default=self.role("child")
        self.assertEqual(default["child_dashboard"],"classic")
        data={"revision":1,"weeks":{"w":[{"id":"a","person":"p","name":"Own","date":"2026-12-06","done":False,"checklist":["Dress"]},
                {"id":"b","person":"other","name":"OTHER_SECRET","date":"2026-12-06","done":False}]},"settings":{}}
        before=p.restricted_snapshot(data,date(2026,12,6),default,"p")
        for mode in ("adventure","explorer","teen"):
            profile=self.role("child",child_dashboard=mode)
            self.assertEqual(p.public_profile(self.policy,self.user)["child_dashboard"],mode)
            view=p.restricted_snapshot(data,date(2026,12,6),profile,"p")
            self.assertEqual(view["access"]["child_dashboard"],mode)
            self.assertEqual(view["access"]["actions"],before["access"]["actions"])
            self.assertEqual(view["tasks"],before["tasks"])
            self.assertNotIn("OTHER_SECRET",repr(view))
            self.assertFalse(p.can_endpoint(profile,"private"))
            self.assertFalse(p.can_endpoint(profile,"reward"))
            self.assertFalse(p.can_change(profile,"toggle","p",{"person":"other"}))
            self.assertEqual(p.restricted_snapshot(data,date(2026,12,6),profile,"")["tasks"],[])
        old=deepcopy(self.policy)
        for invalid in ("adult","",None,[],42):
            with self.assertRaises(ValueError): self.role("child",child_dashboard=invalid)
            self.assertEqual(self.policy,old)
        self.assertEqual(self.role("child")["child_dashboard"],"teen")
        guest=self.role("guest",child_dashboard="adventure")
        self.assertNotIn("child_dashboard",p.access_view(guest))
        self.assertEqual(self.role("child")["child_dashboard"],"classic")

    def test_child_reward_endpoint_only_allows_request_operations(self):
        for mode in ("classic","adventure","explorer","teen"):
            profile=self.role("child",child_dashboard=mode)
            for action in ("child_read","child_request","child_cancel"):
                self.assertEqual(p.can_endpoint(profile,"reward",{"action":action}),mode!="classic")
            for action in ("read","add","edit","delete","redeem","child_admin_read","child_admin_add","child_admin_edit","child_admin_delete","child_admin_approve","child_admin_reject",None,[]):
                self.assertFalse(p.can_endpoint(profile,"reward",{"action":action}))
        for role in ("guest","display","kiosk","blocked"):
            self.assertFalse(p.can_endpoint(self.role(role),"reward",{"action":"child_read"}))

    def test_wallet_requires_individual_opt_in_and_disallows_child_ledger_writes(self):
        for mode in ("classic","adventure","explorer","teen"):
            for enabled in (False,True):
                profile=self.role("child",child_dashboard=mode,child_wallet=enabled)
                self.assertEqual(p.access_view(profile)["child_wallet"],enabled)
                for action in ("wallet_read","wallet_wish_add","wallet_wish_remove"):
                    self.assertEqual(p.can_endpoint(profile,"reward",{"action":action}),enabled and mode!="classic")
                for action in ("wallet_admin_read","wallet_admin_schedule","wallet_admin_credit","wallet_admin_debit","wallet_admin_period","wallet_admin_wish_done","wallet_admin_wish_remove","wallet_admin_wish_add"):
                    self.assertFalse(p.can_endpoint(profile,"reward",{"action":action}))
        with self.assertRaises(ValueError): self.role("child",child_wallet="yes")
        self.role("member",child_wallet=True)
        self.assertNotIn("child_wallet",p.access_view(p.profile_for(self.policy,self.user)))

    def test_device_approval_and_revoke(self):
        self.role("member",managed=True)
        d=p.new_device(self.policy,self.user,"Kitchen tablet")
        self.assertNotIn(d["credential"],repr(self.policy))
        self.assertNotIn("credential_hash",repr(p.list_devices(self.policy)))
        clock=[0]
        sessions=Sessions(clock=lambda:clock[0])
        with self.assertRaises(PermissionError): sessions.issue(self.policy,self.user,d["id"],d["credential"])
        self.assertFalse(sessions.allowed(self.policy,self.user,None))
        p.device_status(self.policy,d["id"],"approved",self.policy["revision"])
        token=sessions.issue(self.policy,self.user,d["id"],d["credential"])
        self.assertTrue(sessions.allowed(self.policy,self.user,token))
        self.assertFalse(sessions.allowed(self.policy,user("other"),token) if p.profile_for(self.policy,user("other"))["managed"] else bool(sessions.records.get(p.digest(token),{}).get("user")=="other"))
        # A second managed account cannot reuse the first one's session or device.
        other=user("other")
        p.set_profile(self.policy,other,{"revision":self.policy["revision"],"role":"member","managed":True})
        self.assertFalse(sessions.allowed(self.policy,other,token))
        with self.assertRaises(PermissionError): p.verify_device(self.policy,other,d["id"],d["credential"])
        clock[0]=899; self.assertTrue(sessions.allowed(self.policy,self.user,token,touch=True))
        clock[0]=1798; self.assertTrue(sessions.allowed(self.policy,self.user,token))
        clock[0]=1800; self.assertFalse(sessions.allowed(self.policy,self.user,token))
        token=sessions.issue(self.policy,self.user,d["id"],d["credential"])
        p.device_status(self.policy,d["id"],"revoked",self.policy["revision"])
        self.assertFalse(sessions.allowed(self.policy,self.user,token))
        with self.assertRaises(PermissionError): sessions.issue(self.policy,self.user,d["id"],d["credential"])
    def test_devices_can_be_forgotten_one_by_one(self):
        self.role("member",managed=True)
        ids=[p.new_device(self.policy,self.user,"Tablet")["id"] for _ in range(9)]
        self.assertEqual(len(set(ids)),9)
        rev=self.policy["revision"]
        for bad in (rev-1,None,"x",True):
            with self.assertRaises(ValueError): p.forget_device(self.policy,ids[0],bad)
        with self.assertRaises(ValueError): p.forget_device(self.policy,"Tablet",rev)
        with self.assertRaises(ValueError): p.forget_device(self.policy,None,rev)
        self.assertEqual(len(self.policy["devices"]),9)
        # Same name everywhere: exactly the chosen one goes.
        p.forget_device(self.policy,ids[3],rev)
        self.assertEqual(set(self.policy["devices"]),set(ids)-{ids[3]})
        # Somebody else changed the list meanwhile: the old page may not delete anything.
        with self.assertRaises(ValueError): p.forget_device(self.policy,ids[4],rev)
        for rid in ids[:3]: p.device_status(self.policy,rid,"approved",self.policy["revision"])
        s=Sessions(); one=p.new_device(self.policy,self.user,"Phone"); p.device_status(self.policy,one["id"],"approved",self.policy["revision"])
        token=s.issue(self.policy,self.user,one["id"],one["credential"]); self.assertEqual(s.device_of(self.user,token),one["id"]); self.assertEqual(s.device_of(user("other"),token),"")
        p.forget_device(self.policy,one["id"],self.policy["revision"])
        # Even before the session is ended by hand it is worth nothing.
        self.assertFalse(s.allowed(self.policy,self.user,token))
        with self.assertRaises(PermissionError): p.verify_device(self.policy,self.user,one["id"],one["credential"])
    def test_device_limit_counts_per_account(self):
        self.role("member",managed=True)
        for _ in range(12): p.new_device(self.policy,self.user,"Tablet")
        with self.assertRaises(p.DeviceLimit) as err: p.new_device(self.policy,self.user,"One more")
        self.assertEqual((err.exception.count,err.exception.limit),(12,12)); self.assertEqual(len(self.policy["devices"]),12)
        other=user("other"); p.set_profile(self.policy,other,{"revision":self.policy["revision"],"role":"member","managed":True}); p.new_device(self.policy,other,"Phone")
        first=next(iter(self.policy["devices"])); p.forget_device(self.policy,first,self.policy["revision"]); p.new_device(self.policy,self.user,"Now there is room")
    def test_last_use_and_cleanup(self):
        self.role("member",managed=True); rid=p.new_device(self.policy,self.user,"Tablet")["id"]
        self.assertFalse(p.device_used(self.policy,rid)); p.device_status(self.policy,rid,"approved",self.policy["revision"]); rev=self.policy["revision"]
        self.assertTrue(p.device_used(self.policy,rid)); self.assertFalse(p.device_used(self.policy,rid)); self.assertEqual(self.policy["revision"],rev)
        self.assertFalse(p.device_used(self.policy,"gone"))
        old=(datetime.now(timezone.utc)-timedelta(days=91)).isoformat(); row=self.policy["devices"][rid]
        row["used"]=old; self.assertTrue(p.device_used(self.policy,rid))
        off=p.new_device(self.policy,self.user,"Old phone")["id"]; p.device_status(self.policy,off,"revoked",self.policy["revision"]); self.assertTrue(self.policy["devices"][off]["revoked"])
        before=p.new_device(self.policy,self.user,"From an older version")["id"]; p.device_status(self.policy,before,"revoked",self.policy["revision"]); del self.policy["devices"][before]["revoked"]
        self.policy["devices"][off]["revoked"]=old; row["used"]=old
        self.assertEqual(p.forget_old(self.policy),[])
        with self.assertRaises(ValueError): p.set_cleanup(self.policy,"yes",self.policy["revision"])
        with self.assertRaises(ValueError): p.set_cleanup(self.policy,True,0)
        p.set_cleanup(self.policy,True,self.policy["revision"])
        # Unused for long but approved, or revoked on an unknown day: stays.
        self.assertEqual(set(self.policy["devices"]),{rid,before})
    def test_rate_limit_and_session_lock(self):
        self.role("kiosk",managed=True)
        d=p.new_device(self.policy,self.user,"Tablet")
        p.device_status(self.policy,d["id"],"approved",self.policy["revision"])
        clock=[0]; s=Sessions(clock=lambda:clock[0])
        self.assertTrue(all(s.permit(self.user) for _ in range(5)))
        self.assertFalse(s.permit(self.user))
        clock[0]=301; self.assertTrue(s.permit(self.user))
        token=s.issue(self.policy,self.user,d["id"],d["credential"])
        s.revoke_token(self.user,token)
        self.assertFalse(s.allowed(self.policy,self.user,token))

class EndpointTests(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        tree=ast.parse((ROOT/"__init__.py").read_text())
        self.functions={n.name:n for n in tree.body if isinstance(n,ast.AsyncFunctionDef)}
        network=next(n for n in tree.body if getattr(n,"name","")=="set_reward_network")
        from household_test.rewards import adult_reward_summary,adjust_points
        from household_test import pets,timetable,reward_devices,task_swaps,kitty,living,moves,trips
        self.namespace={"kitty":kitty,"living":living,"moves":moves,"trips":trips,"task_swaps":task_swaps,"pets":pets,"timetable":timetable,"reward_devices":reward_devices,"check_reward_device":lambda hass,p:None,"announce_rewards":lambda *args:None,"asyncio":asyncio,"policy":p,"DOMAIN":"haushalt_planer","organization_actions":organization_actions,"vehicle_member_actions":vehicle_member_actions,"adult_reward_summary":adult_reward_summary,"adjust_points":adjust_points}
        exec(compile(ast.Module(body=[network],type_ignores=[]),"<network>","exec"),self.namespace)
        for name,node in self.functions.items():
            if name in ("authorize","start_rewards","switch_reward","stop_reward") or name.startswith("ws_"):
                node=deepcopy(node); node.decorator_list=[]
                exec(compile(ast.Module(body=[node],type_ignores=[]),"<actual endpoints>","exec"),self.namespace)
        self.user=user("member")
        self.policy=p.initial_policy()
        self.runtime={"policy":self.policy,"sessions":Sessions(),"lock":asyncio.Lock(),"dashboard_lock":asyncio.Lock(),"upload":SimpleNamespace(current=None)}
        self.hass=SimpleNamespace(data={"haushalt_planer":self.runtime},auth=SimpleNamespace(async_get_user=AsyncMock(return_value=self.user)))
        self.errors=[]; self.results=[]
        self.connection=SimpleNamespace(user=self.user,send_error=lambda *args:self.errors.append(args),send_result=lambda *args:self.results.append(args))
    async def test_blocked_account_cannot_read_or_write_any_endpoint(self):
        p.set_profile(self.policy,self.user,{"revision":0,"role":"blocked"})
        names=[n for n in self.functions if n.startswith("ws_") and n!="ws_access"]
        self.assertEqual(len(names),30)
        self.assertIn('ws_home',names)
        self.assertIn("ws_vet",names)
        self.assertIn("ws_care",names)
        self.assertIn('ws_spritmonitor',names)
        self.assertIn("ws_calendar_plan",names)
        self.assertIn('ws_bank',names)
        self.assertIn('ws_wall',names)
        self.assertIn('ws_import',names)
        self.assertIn('ws_ai_draft',names)
        self.assertIn('ws_recipe_source',names)
        self.assertIn('ws_recipe_document',names)
        for name in names:
            self.errors.clear(); self.results.clear()
            await self.namespace[name](self.hass,self.connection,{"id":1,"payload":{"action":"status"}})
            self.assertTrue(self.errors,name)
            self.assertEqual(self.errors[0][1],"unauthorized",name)
            self.assertEqual(self.results,[],name)

    async def test_device_list_belongs_to_unlocked_admins(self):
        admin=user("boss",True); store=SimpleNamespace(async_save=AsyncMock()); allowed=[True]
        self.runtime.update(policy_store=store,data={"settings":{}},read_cache=SimpleNamespace(invalidate_views=lambda:None,invalidate_user=lambda x:None),access=SimpleNamespace(allowed=lambda who,*a:who.is_admin and allowed[0]))
        p.set_profile(self.policy,self.user,{"revision":self.policy["revision"],"role":"member","managed":True}); rid=p.new_device(self.policy,self.user,"Tablet")["id"]
        call=self.namespace["ws_access"]; send=lambda **payload:call(self.hass,self.connection,{"id":1,"payload":payload})
        async def who(u): self.connection.user=u; self.hass.auth.async_get_user=AsyncMock(return_value=u)
        self.namespace.update(deepcopy=deepcopy,linked_person=lambda *a:"")
        await send(action="forget",device=rid,revision=self.policy["revision"]); self.assertEqual(self.errors[-1][1],"unauthorized")
        await who(admin); allowed[0]=False; await send(action="forget",device=rid,revision=self.policy["revision"]); self.assertEqual(self.errors[-1][1],"unauthorized")
        allowed[0]=True; await send(action="forget",device=rid,revision=0); self.assertEqual(self.errors[-1][1],"invalid_input"); store.async_save.assert_not_awaited()
        # Not saved means not forgotten, and nobody is told it worked.
        store.async_save=AsyncMock(side_effect=OSError("disk full")); count=len(self.results)
        with self.assertRaises(OSError): await send(action="forget",device=rid,revision=self.policy["revision"])
        self.assertIn(rid,self.runtime["policy"]["devices"]); self.assertEqual(len(self.results),count)
        store.async_save=AsyncMock(); await send(action="forget",device=rid,revision=self.policy["revision"]); self.assertNotIn(rid,self.runtime["policy"]["devices"]); self.assertEqual(len(self.results),count+1)
        for _ in range(12): p.new_device(self.runtime["policy"],self.user,"Tablet")
        await who(self.user); await send(action="register",name="One more"); self.assertEqual(self.errors[-1][1:],("device_limit","12/12"))

    async def test_ai_endpoint_requires_opt_in_permissions_and_consent(self):
        from household_test import ai_assistant
        from household_test.planner import preferences
        import json
        self.namespace.update(ai_assistant=ai_assistant,preferences=preferences,asyncio=asyncio,monotonic=lambda:100,
                              POLICY_READ="read",POLICY_CONTROL="control",Context=lambda **kwargs:kwargs)
        self.runtime["data"]={"settings":{}}
        self.user.permissions=SimpleNamespace(check_entity=lambda entity,action:True)
        result={"title":"Pasta","servings":"","ingredients":"Rice","instructions":"Cook","notes":""}
        self.hass.states=SimpleNamespace(get=lambda entity:SimpleNamespace(state="unknown",attributes={"supported_features":7}))
        self.hass.services=SimpleNamespace(has_service=lambda domain,service:True,async_call=AsyncMock(return_value={"data":json.dumps(result)}))
        msg={"id":1,"payload":{"mode":"recipe","entity":"ai_task.example","text":"Recipe text","language":"en","consent":True}}
        endpoint=self.namespace["ws_ai_draft"]
        await endpoint(self.hass,self.connection,msg)
        self.assertEqual(self.errors[-1][1],"unauthorized")
        self.runtime["data"]["settings"]["ai_enabled"]=True
        self.user.permissions.check_entity=lambda entity,action:action=="read"
        await endpoint(self.hass,self.connection,msg)
        self.assertEqual(self.errors[-1][1],"unauthorized")
        self.user.permissions.check_entity=lambda entity,action:True
        await endpoint(self.hass,self.connection,{**msg,"payload":{**msg["payload"],"consent":False}})
        self.assertEqual(self.errors[-1][1],"invalid_input")
        self.hass.services.async_call.assert_not_called()
        self.hass.states.get=lambda entity:SimpleNamespace(state="unknown",attributes={"supported_features":10})
        await endpoint(self.hass,self.connection,msg)
        self.assertEqual(self.errors[-1][1],"unsupported")
        self.hass.services.async_call.assert_not_called()
        self.hass.states.get=lambda entity:SimpleNamespace(state="unknown",attributes={"supported_features":7})
        before=deepcopy(self.runtime["data"])
        await endpoint(self.hass,self.connection,msg)
        self.assertEqual(self.results[-1][1],{"mode":"recipe","draft":result})
        self.assertEqual(self.runtime["data"],before)
        call=self.hass.services.async_call.await_args
        self.assertEqual(call.args[:2],("ai_task","generate_data"))
        self.assertEqual(set(call.args[2]),{"task_name","entity_id","instructions","structure"})
        self.assertEqual(set(call.args[2]["structure"]),set(result))
        self.assertTrue(all(x["required"] for x in call.args[2]["structure"].values()))
        self.assertEqual(call.kwargs["context"],{"user_id":"member"})
        self.assertNotIn("conversation_id",call.args[2])
        await endpoint(self.hass,self.connection,msg)
        self.assertEqual(self.errors[-1][1],"rate_limit")
        self.hass.services.async_call.assert_awaited_once()


    async def test_recipe_executor_releases_lock_and_rechecks_revoked_access(self):
        from household_test.planner import preferences
        from household_test.recipe_library import recipe_page,recipe_detail,recipe_image
        self.namespace.update(preferences=preferences,recipe_page=recipe_page,recipe_detail=recipe_detail,recipe_image=recipe_image)
        self.runtime.update(data={"revision":1,"settings":{},"recipes":[]},media=None)
        async def executor(*args):
            self.assertFalse(self.runtime["lock"].locked())
            p.set_profile(self.policy,self.user,{"revision":0,"role":"blocked"})
            return {"items":[],"total":0}
        self.hass.async_add_executor_job=executor
        await self.namespace["ws_recipe_read"](self.hass,self.connection,{"id":1,"payload":{"action":"list","category":"Test"}})
        self.assertEqual(self.errors[-1][1],"unauthorized")
        self.assertEqual(self.results,[])
        self.assertEqual(self.runtime["recipe_reads"],0)

    async def test_ai_connection_test_admin_only_and_no_arbitrary_text(self):
        from household_test import ai_assistant
        from household_test.planner import preferences
        self.namespace.update(ai_assistant=ai_assistant,preferences=preferences,asyncio=asyncio,monotonic=lambda:100,
                              POLICY_READ="read",POLICY_CONTROL="control",Context=lambda **kwargs:kwargs)
        self.runtime["data"]={"settings":{"ai_enabled":True}}
        self.user.permissions=SimpleNamespace(check_entity=lambda entity,action:True)
        self.hass.states=SimpleNamespace(get=lambda entity:SimpleNamespace(state="unknown",attributes={"supported_features":7}))
        self.hass.services=SimpleNamespace(has_service=lambda domain,service:True,async_call=AsyncMock(return_value={"data":'{"status":"ok"}'}))
        msg={"id":1,"payload":{"mode":"test","entity":"ai_task.example","text":ai_assistant.TEST_TEXT,"language":"en","consent":True}}
        endpoint=self.namespace["ws_ai_draft"]
        await endpoint(self.hass,self.connection,msg)
        self.assertEqual(self.errors[-1][1],"unauthorized")
        self.hass.services.async_call.assert_not_called()
        self.user.is_admin=True
        await endpoint(self.hass,self.connection,{**msg,"payload":{**msg["payload"],"text":"private data"}})
        self.assertEqual(self.errors[-1][1],"invalid_input")
        self.hass.services.async_call.assert_not_called()
        await endpoint(self.hass,self.connection,msg)
        self.assertEqual(self.results[-1][1],{"mode":"test","draft":{"status":"ok"}})
        self.hass.services.async_call.assert_awaited_once()

    async def test_parallel_reward_writes_only_debit_once(self):
        from household_test.rewards import reward_summary,change_reward
        today=date(2026,11,30)
        self.namespace.update(dt_util=SimpleNamespace(now=lambda:datetime(2026,11,30)),deepcopy=deepcopy,
            linked_person=lambda hass,data,u:'a',reward_summary=reward_summary,change_reward=change_reward,
            publish_metrics=lambda hass,rt:None)
        data={'settings':{'challenges_enabled':True,'rewards_enabled':True},'revision':1,
              'people':[{'id':'a'}],'weeks':{},'xp_archive':{'2026-08-03':{'a':{'xp':100,'completed':2}}}}
        change_reward(data,{'action':'add','revision':1,'title':'Game','cost':70},today,'a')
        rid=reward_summary(data,today,'a')['rewards'][0]['id']
        async def persist(_):await asyncio.sleep(0)
        self.runtime.update(data=data,store=SimpleNamespace(async_save=AsyncMock(side_effect=persist)))
        endpoint=self.namespace['ws_reward']
        payload={'action':'redeem','revision':1,'id':rid,'confirmation':'REDEEM_REWARD'}
        await asyncio.gather(*(endpoint(self.hass,self.connection,{'id':i,'payload':payload}) for i in range(10)))
        self.assertEqual(len(self.results),1)
        self.assertEqual(len(self.errors),9)
        self.assertEqual(self.runtime['store'].async_save.await_count,1)
        self.assertEqual(reward_summary(self.runtime['data'],today,'a')['available'],30)

    async def test_agreed_adult_rewards_are_private_and_approval_is_atomic(self):
        from household_test.rewards import reward_summary,change_reward,change_child_reward
        today=date(2026,11,30); member=self.user; admin=user("parent",True); other=user("other")
        self.hass.auth.async_get_user.side_effect=lambda uid:{u.id:u for u in (member,admin,other)}.get(uid)
        self.namespace.update(dt_util=SimpleNamespace(now=lambda:datetime(2026,11,30)),deepcopy=deepcopy,
            linked_person=lambda h,d,u:{"member":"a","other":"b"}.get(u.id,""),
            reward_summary=reward_summary,change_reward=change_reward,change_child_reward=change_child_reward,
            publish_metrics=lambda h,r:None)
        data={'settings':{'challenges_enabled':True,'rewards_enabled':True},'revision':1,
              'people':[{'id':'a'},{'id':'b'}],'weeks':{},'xp_archive':{'2026-08-03':{'a':{'xp':100,'completed':2}}}}
        change_reward(data,{'action':'add','revision':1,'title':'Private choice','cost':3},today,'a')
        self.runtime.update(data=data,store=SimpleNamespace(async_save=AsyncMock()),access=SimpleNamespace(allowed=lambda u,t,protected:u.is_admin and t=='unlocked'))
        endpoint=self.namespace['ws_reward']
        async def call(actor,action,**kw):
            self.connection.user=actor;self.results.clear();self.errors.clear()
            await endpoint(self.hass,self.connection,{'id':1,'payload':{'action':action,**kw}})
        await call(member,'adult_admin_add',user_id=member.id,revision=1,title='Movie night',cost=70,approval_required=True)
        self.assertEqual(self.errors[-1][1],'unauthorized')
        await call(admin,'adult_admin_add',user_id=member.id,token='unlocked',revision=1,title='Movie night',cost=70,approval_required=True)
        admin_view=self.results[-1][1];self.assertNotIn('available',admin_view);self.assertEqual(len(admin_view['rewards']),1)
        self.assertNotIn('Private choice',str(admin_view));rid=admin_view['rewards'][0]['id']
        await call(member,'redeem',id=rid,revision=2,confirmation='REDEEM_REWARD')
        self.assertEqual(self.errors[-1][1],'unauthorized')
        await call(member,'edit',id=rid,revision=2,title='Movie',cost=1)
        self.assertEqual(self.errors[-1][1],'unauthorized')
        await call(member,'adult_request',id=rid,revision=2)
        result=self.results[-1][1];request=result['requests'][0]['id'];self.assertEqual(result['available'],100)
        await call(other,'adult_cancel',id=request,revision=3)
        self.assertEqual(self.errors[-1][1],'invalid_input')
        # Two simultaneous approvals of the same request are serialized.
        self.connection.user=admin; self.results.clear();self.errors.clear()
        approve={'action':'adult_admin_approve','id':request,'revision':3,'confirmation':'APPROVE_CHILD_REWARD','user_id':member.id,'token':'unlocked'}
        await asyncio.gather(*(endpoint(self.hass,self.connection,{'id':n,'payload':approve}) for n in range(2)))
        self.assertEqual(len(self.results),1);self.assertEqual(len(self.errors),1)
        await call(member,'read')
        result=self.results[-1][1];self.assertEqual(result['available'],30);self.assertEqual(result['requests'][0]['status'],'approved')
        self.assertEqual(len(result['redemptions']),1)
        await call(member,'adult_admin_adjust',user_id=member.id,revision=4,amount=10,reason='Correction',confirmation='ADJUST_POINTS')
        self.assertEqual(self.errors[-1][1],'unauthorized')
        await call(admin,'adult_admin_adjust',user_id=member.id,revision=4,amount=-31,reason='Too much',confirmation='ADJUST_POINTS',token='unlocked')
        self.assertEqual(self.errors[-1][1],'invalid_input')
        await call(admin,'adult_admin_adjust',user_id=member.id,revision=4,amount=10,reason='Correction',confirmation='ADJUST_POINTS',token='unlocked')
        self.assertNotIn('available',self.results[-1][1])
        await call(member,'read')
        result=self.results[-1][1];self.assertEqual(result['available'],40);self.assertEqual(result['adjustments'][0]['reason'],'Correction')
        self.assertEqual(self.runtime['data']['reward_shop']['a']['adjustments'][0]['actor'],admin.id)

    async def test_guest_network_only_reaches_the_person_whose_reward_runs(self):
        from household_test.rewards import reward_summary,change_reward,child_reward_summary,change_child_reward
        from household_test import reward_devices as rd
        kid=self.user; other=user("other"); admin=user("parent",True); guest=user("guest")
        p.set_profile(self.policy,kid,{"revision":0,"role":"child","child_dashboard":"adventure"})
        p.set_profile(self.policy,other,{"revision":1,"role":"child","child_dashboard":"teen"})
        p.set_profile(self.policy,guest,{"revision":2,"role":"kiosk"})
        self.hass.auth.async_get_user.side_effect=lambda uid:{u.id:u for u in (kid,other,admin,guest)}.get(uid)
        async def executor(fn,*args): return fn(*args)
        clock=[datetime(2026,11,30,16,tzinfo=timezone.utc)]; calls=[]
        async def call_service(domain,service,data,**_): calls.append((service,data["entity_id"]))
        self.hass.async_add_executor_job=executor
        self.hass.states=SimpleNamespace(get=lambda e:SimpleNamespace(state="off")); self.hass.services=SimpleNamespace(async_call=call_service)
        self.namespace.update(dt_util=SimpleNamespace(now=lambda:clock[0]),deepcopy=deepcopy,
            linked_person=lambda h,d,u:{"member":"a","other":"b","guest":"a","parent":"c"}.get(u.id,""),action_response=lambda kind,value:{"qr":"QR:"+value["ssid"]},
            reward_summary=reward_summary,change_reward=change_reward,child_reward_summary=child_reward_summary,change_child_reward=change_child_reward,publish_metrics=lambda h,r:None)
        data={"settings":{"challenges_enabled":True,"rewards_enabled":True},"revision":1,"people":[{"id":"a"},{"id":"b"},{"id":"c"}],"weeks":{},"xp_archive":{"2026-08-03":{"a":{"xp":100,"completed":2}}}}
        self.runtime.update(data=data,store=SimpleNamespace(async_save=AsyncMock()),access=SimpleNamespace(allowed=lambda u,t,protected:u.is_admin and t=="unlocked"))
        endpoint=self.namespace["ws_reward"]; seen=[]
        async def call(actor,action,**kw):
            self.connection.user=actor;self.results.clear();self.errors.clear()
            await endpoint(self.hass,self.connection,{"id":1,"payload":{"action":action,**kw}})
            if self.results: seen.append((actor.id,action,self.results[-1][1])); return self.results[-1][1]
            return self.errors[-1][1]
        wifi={"ssid":"Guest","password":"fictional-pass","auth":"WPA","hidden":False}; device={"entity":"switch.guest_wifi","minutes":60}
        offer={"user_id":kid.id,"title":"Wi-Fi","cost":50,"device":device,"network":wifi}
        self.assertEqual(await call(kid,"child_admin_add",revision=1,**offer),"unauthorized")
        self.assertEqual(await call(admin,"child_admin_add",revision=1,**offer),"unauthorized")
        self.assertEqual(await call(admin,"child_admin_add",revision=1,token="unlocked",**{**offer,"device":{"entity":"light.lamp","minutes":60}}),"invalid_input")
        self.assertEqual(await call(kid,"child_request",revision=1,id="x",network=wifi),"unauthorized")
        view=await call(admin,"child_admin_add",revision=1,token="unlocked",**offer); self.assertEqual(view["networks"],{"switch.guest_wifi":"Guest"}); rid=view["rewards"][0]["id"]
        request=(await call(kid,"child_request",revision=2,id=rid))["requests"][0]["id"]
        self.assertEqual(await call(kid,"wifi_read",id=request),"unauthorized")
        await call(admin,"child_admin_approve",revision=3,token="unlocked",user_id=kid.id,id=request,confirmation="APPROVE_CHILD_REWARD"); self.assertEqual(calls,[("turn_on","switch.guest_wifi")])
        mine=await call(kid,"child_read"); running=mine["sessions"][0]; self.assertIs(running["wifi"],True); self.assertNotIn("networks",mine)
        for actor in (other,guest,admin): self.assertEqual(await call(actor,"wifi_read",id=running["id"]),"unauthorized",actor.id)
        self.assertFalse(any("fictional-pass" in repr(x) for x in seen))
        self.assertEqual(await call(kid,"wifi_read",id=running["id"]),{"ssid":"Guest","password":"fictional-pass","qr":"QR:Guest"})
        # Editing without new details keeps the network. When the time is up or the reward is stopped, nobody gets it.
        await call(admin,"child_admin_edit",revision=4,token="unlocked",user_id=kid.id,id=rid,title="Wi-Fi",cost=60,device=device); self.assertEqual(rd.network_names(self.runtime["data"]),{"switch.guest_wifi":"Guest"})
        clock[0]+=timedelta(minutes=61); self.assertEqual(await call(kid,"wifi_read",id=running["id"]),"unauthorized"); clock[0]-=timedelta(minutes=61)
        await call(admin,"child_admin_stop",revision=5,token="unlocked",user_id=kid.id,id=running["id"]); self.assertEqual(await call(kid,"wifi_read",id=running["id"]),"unauthorized")
        # The last reward that used the switch takes the password with it.
        await call(admin,"child_admin_delete",revision=6,token="unlocked",user_id=kid.id,id=rid,confirmation="DELETE_REWARD"); self.assertEqual(rd.networks(self.runtime["data"]),{})

    async def test_child_reward_endpoint_binds_account_and_requires_admin_settings_access(self):
        from household_test.rewards import reward_summary,change_reward,child_reward_summary,change_child_reward
        today=date(2026,11,30); key=today.isoformat()
        kid=self.user; other=user("other"); admin=user("parent",True)
        p.set_profile(self.policy,kid,{"revision":0,"role":"child","child_dashboard":"adventure"})
        p.set_profile(self.policy,other,{"revision":1,"role":"child","child_dashboard":"teen"})
        self.hass.auth.async_get_user.side_effect=lambda uid: {u.id:u for u in (kid,other,admin)}.get(uid)
        self.namespace.update(dt_util=SimpleNamespace(now=lambda:datetime(2026,11,30)),deepcopy=deepcopy,
                              linked_person=lambda hass,data,u:{"member":"a","other":"b"}.get(u.id,""),
                              reward_summary=reward_summary,change_reward=change_reward,
                              child_reward_summary=child_reward_summary,change_child_reward=change_child_reward,
                              publish_metrics=lambda hass,rt:None)
        data={'settings':{'challenges_enabled':True,'rewards_enabled':True},'revision':1,
              'people':[{'id':'a'},{'id':'b'}],'weeks':{key:[{'id':'r','person':'a','date':key,'minutes':480,'done':True}]},
              'xp_archive':{'2026-08-03':{'a':{'xp':100,'completed':2}}}}
        self.runtime.update(data=data,store=SimpleNamespace(async_save=AsyncMock()),access=SimpleNamespace(allowed=lambda u,t,protected:u.is_admin and t=="unlocked"))
        endpoint=self.namespace["ws_reward"]
        async def call(actor,action,**kw):
            self.connection.user=actor
            self.results.clear(); self.errors.clear()
            await endpoint(self.hass,self.connection,{"id":1,"payload":{"action":action,**kw}})
        await call(kid,"child_admin_add",user_id=kid.id,revision=1,title="Game",cost=50)
        self.assertEqual(self.errors[-1][1],"unauthorized")
        await call(admin,"child_admin_add",user_id=kid.id,revision=1,title="Game",cost=50)
        self.assertEqual(self.errors[-1][1],"unauthorized")
        await call(admin,"child_admin_add",user_id=kid.id,revision=1,title="Game",cost=50,token="unlocked")
        reward=self.results[-1][1]["rewards"][0]["id"]
        await call(kid,"child_request",user_id=other.id,revision=2,id=reward)
        request=self.results[-1][1]["requests"][0]["id"]
        self.assertEqual(self.results[-1][1]["available"],196)
        await call(other,"child_read",user_id=kid.id)
        self.assertEqual(self.results[-1][1]["requests"],[])
        await call(kid,"redeem",id=reward,revision=3,confirmation="REDEEM_REWARD")
        self.assertEqual(self.errors[-1][1],"unauthorized")
        await call(admin,"child_admin_approve",user_id=kid.id,id=request,revision=3,confirmation="APPROVE_CHILD_REWARD",token="unlocked")
        self.assertEqual(self.results[-1][1]["available"],146)
        self.assertEqual(self.runtime["store"].async_save.await_count,3)
        await call(admin,"child_admin_approve",user_id=kid.id,id=request,revision=4,confirmation="APPROVE_CHILD_REWARD",token="unlocked")
        self.assertEqual(self.errors[-1][1],"invalid_input")
        self.assertEqual(self.runtime["store"].async_save.await_count,3)

    async def test_wallet_and_family_plan_endpoints_respect_admin_unlock_and_child_scope(self):
        from household_test.child_wallet import wallet_view,change_wallet
        from household_test.family_plan import family_plan_view,change_family_plan
        from household_test.planner import preferences
        kid=self.user; other=user("other"); admin=user("parent",True)
        p.set_profile(self.policy,kid,{"revision":0,"role":"child","child_dashboard":"adventure","child_wallet":True})
        p.set_profile(self.policy,other,{"revision":1,"role":"child","child_dashboard":"teen","child_wallet":True})
        self.hass.auth.async_get_user.side_effect=lambda uid: {u.id:u for u in (kid,other,admin)}.get(uid)
        self.namespace.update(dt_util=SimpleNamespace(now=lambda:datetime(2026,12,6)),deepcopy=deepcopy,
                              linked_person=lambda hass,data,u:{"member":"a","other":"b"}.get(u.id,""),
                              wallet_view=wallet_view,change_wallet=change_wallet,family_plan_view=family_plan_view,
                              change_family_plan=change_family_plan,preferences=preferences)
        self.runtime.update(data={"settings":{"family_enabled":True},"people":[{"id":"a"},{"id":"b"}],"revision":1},
            policy_store=SimpleNamespace(async_save=AsyncMock()),access=SimpleNamespace(allowed=lambda u,t,protected:u.is_admin and t=="unlocked"))
        async def call(actor,endpoint,action,**kw):
            self.connection.user=actor
            self.results.clear(); self.errors.clear()
            await self.namespace[endpoint](self.hass,self.connection,{"id":1,"payload":{"action":action,**kw}})
        await call(kid,"ws_reward","wallet_admin_credit",user_id=kid.id,revision=0,cents=500,label="Cash",confirmation="RECORD_MONEY")
        self.assertEqual(self.errors[-1][1],"unauthorized")
        await call(admin,"ws_reward","wallet_admin_credit",user_id=kid.id,revision=0,cents=500,label="Cash",confirmation="RECORD_MONEY")
        self.assertEqual(self.errors[-1][1],"unauthorized")
        await call(admin,"ws_reward","wallet_admin_credit",user_id=kid.id,revision=0,cents=500,label="Cash",confirmation="RECORD_MONEY",token="unlocked")
        self.assertEqual(self.results[-1][1]["balance_cents"],500)
        await call(other,"ws_reward","wallet_read",user_id=kid.id)
        self.assertEqual(self.results[-1][1]["balance_cents"],0)
        await call(kid,"ws_reward","wallet_wish_add",user_id=other.id,revision=1,title="Book",cents=1000)
        self.assertEqual(self.results[-1][1]["wishes"][0]["title"],"Book")
        await call(kid,"ws_platform","family_notice_add",revision=0,title="Unauthorized",message="No")
        self.assertEqual(self.errors[-1][1],"unauthorized")
        await call(kid,"ws_platform","family_goal_add",revision=0,title="Walk",target=4)
        self.assertEqual(self.errors[-1][1],"unauthorized")
        await call(admin,"ws_platform","family_activity_add",revision=0,title="Walk",date="2026-12-07",kind="walk",route="https://www.komoot.com/tour/123",token="unlocked")
        self.assertEqual(self.results[-1][1]["activities"][0]["route"],"https://www.komoot.com/tour/123")
        await call(kid,"ws_platform","family_plan_read")
        self.assertNotIn("route",self.results[-1][1]["activities"][0])
        self.assertEqual(self.runtime["policy_store"].async_save.await_count,3)
        self.runtime["data"]["settings"]["family_enabled"]=False
        await call(kid,"ws_platform","family_plan_read")
        self.assertEqual(self.errors[-1][1],"unauthorized")

    async def test_managed_session_and_stale_identity(self):
        p.set_profile(self.policy,self.user,{"revision":0,"role":"member","managed":True})
        await self.namespace["ws_get"](self.hass,self.connection,{"id":1})
        self.assertEqual(self.errors[-1][1],"session_required")
        self.hass.auth.async_get_user.return_value=user("member",active=False)
        await self.namespace["ws_recipe_upload"](self.hass,self.connection,{"id":2,"payload":{"action":"status"}})
        self.assertEqual(self.errors[-1][1],"unauthorized")
    async def test_restricted_role_direct_private_and_import_calls(self):
        p.set_profile(self.policy,self.user,{"revision":0,"role":"kiosk"})
        for name,payload in (("ws_private",{"module":"finance","action":"list"}),("ws_recipe_upload",{"action":"status"}),("ws_recipe_source",{"url":"https://example.com/","consent":True}),("ws_recipe_document",{"kind":"pdf","file":"AA==","consent":True}),("ws_ai_draft",{"mode":"recipe","entity":"ai_task.example","text":"Test","language":"en","consent":True}),("ws_change",{"action":"recipe_delete"}),("ws_search",{"query":"secret"}),("ws_product_lookup",{"barcode":"3017620422003","consent":True}),("ws_calendar_read",{"calendars":["calendar.private"],"week":"2026-11-30"}),("ws_change",{"action":"inventory_add"}),("ws_change",{"action":"reminder_add"}),("ws_change",{"action":"product_add"})):
            await self.namespace[name](self.hass,self.connection,{"id":1,"payload":payload})
            self.assertEqual(self.errors[-1][1],"unauthorized")
            self.assertEqual(self.results,[])

# Advertised module availability is a conservative presentation hint, not an authorization grant.
# Private profile membership, entity permissions and row-level access must still be checked on every call.
def capability_view(profile,prefs):
    role=profile["role"]
    shared=role not in RESTRICTED and role!="blocked"
    return {
        "tasks":role in ("admin","legacy","member","child","kiosk","display"),
        "shopping":role!="blocked" and role!="display" and prefs.get("shopping_enabled",True) is True,
        **{name:shared and prefs.get(name+"_enabled",default) is True
           for name,default in (("recipes",True),("pantry",True),("meals",True),("maintenance",True),
                                ("family",False),("finance",False),("rewards",False),("challenges",False),
                                ("projects",True),("ai",False))},
        "calendar":can_endpoint(profile,"calendar_read"),
        "areas":can_endpoint(profile,"room_catalog"),
    }

class RoleMatrixTests(unittest.TestCase):
    """Role × action matrix: restricted roles get exactly their short list, nobody but admins gets admin actions."""
    def test_every_role_against_every_action(self):
        policy=p.initial_policy(); member=user("matrix")
        admin=p.profile_for(policy,user("boss",True))
        for action in sorted(p.SHARED_ACTIONS|p.ADMIN_ACTIONS):
            self.assertTrue(p.can_change(admin,action,"x",{"person":"x"}),action)
        for role in p.ROLES:
            kw={"guest_until":(datetime.now(timezone.utc)+timedelta(days=1)).isoformat()} if role=="guest" else {}
            p.set_profile(policy,member,{"revision":policy["revision"],"role":role,**kw})
            profile=p.profile_for(policy,member)
            for action in sorted(p.SHARED_ACTIONS|p.ADMIN_ACTIONS):
                allowed=p.can_change(profile,action,"x",{"person":"x"})
                if action in p.ADMIN_ACTIONS: self.assertFalse(allowed,(role,action))
                elif role in p.RESTRICTED: self.assertEqual(allowed,action in p.LIMITED_ACTIONS[role],(role,action))
                else: self.assertTrue(allowed,(role,action))
