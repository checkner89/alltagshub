"""Central Alltagshub policy. HA authentication remains mandatory.

Policies are stored separately from household backups and resets. Unconfigured
active HA accounts retain legacy access; explicit restricted roles deny by
default. The integration does not grant or revoke Home Assistant-wide rights.
"""
from copy import deepcopy
from uuid import uuid4
from datetime import datetime, timedelta, timezone
import hashlib
import hmac
import secrets
from .family_focus import personal_week

ROLES=("legacy","member","child","guest","kiosk","display","blocked")
RESTRICTED=frozenset(("child","guest","kiosk","display","blocked"))
PET_ACTIONS=("pet_add","pet_edit","pet_delete","pet_plan","pet_log","pet_log_delete","pet_care_save","pet_care_done","pet_care_undo","pet_care_delete",
    "pet_weight_add","pet_weight_delete","pet_heat_start","pet_heat_end","pet_heat_edit","pet_heat_note","pet_heat_ok","pet_heat_delete",
    "pet_food_save","pet_food_refill","pet_food_shop","pet_food_delete","pet_cost_save","pet_cost_delete","pet_remind","pet_import","pet_vet")
TIMETABLE_ACTIONS=("timetable_add","timetable_edit","timetable_delete","timetable_copy","timetable_grid","timetable_subject_save","timetable_subject_delete",
    "timetable_cells","timetable_fill","timetable_import","timetable_change","timetable_change_delete","timetable_work","timetable_work_delete","timetable_work_done","timetable_steps","timetable_family")
FLAT_ACTIONS=("kitty_add","kitty_edit","kitty_delete","kitty_restore","kitty_settle","kitty_settle_delete","kitty_repeat_save","kitty_repeat_delete","kitty_pay","kitty_remind",
    "booking_place_save","booking_place_delete","booking_add","booking_edit","booking_delete","booking_end",
    "poll_add","poll_edit","poll_vote","poll_option","poll_close","poll_reopen","poll_delete",
    "board_save","board_delete","board_pin","meter_save","meter_delete","meter_read","meter_read_delete",
    "trip_save","trip_delete","trip_item_add","trip_item_edit","trip_item_delete","trip_item_toggle","trip_item_take","trip_shop","trip_template_save","trip_template_delete","trip_skip","trip_stop_save","trip_stop_delete","trip_entry_save","trip_entry_delete","trip_pay_save","trip_pay_delete","trip_pay_done","trip_pay_back","trip_file_add","trip_file_delete","trip_rental_save","trip_rental_delete","trip_purse_set","trip_spend_save","trip_spend_delete","trip_settle","trip_settle_delete")
MOVE_ACTIONS=("move_in","move_out","deposit_save","deposit_return","deposit_delete")
SHARED_ACTIONS=frozenset((*PET_ACTIONS,*FLAT_ACTIONS,*TIMETABLE_ACTIONS,"fuel_add","vehicle_service_done","vehicle_contract_check","vehicle_odometer","toggle","task_add","undo","absence_add","homeoffice_set","time_off_set","swap_ask","swap_answer","swap_cancel","shopping_budget_set","shopping_spend_add","shopping_spend_delete","actual","checklist_toggle","self_assign",
    "shopping_add","shopping_add_many","shopping_edit","shopping_card","shopping_wake","shopping_toggle","shopping_delete","shopping_clear",
    "pantry_add","pantry_edit","pantry_delete","pantry_restock","pantry_consume","pantry_discard","pantry_thaw_reminder","pantry_inventory",
    "recipe_add","recipe_edit","recipe_delete","recipe_favorite","recipe_rate","recipe_import","recipe_yield","recipe_cooked","recipe_cook_consume","recipe_bulk_edit","recipe_cookbook_add","recipe_cookbook_delete","recipe_food_add","recipe_food_edit","recipe_food_merge",
    "meal_prep_reminder","meal_confirm_leftovers","meal_add","meal_edit","meal_delete","meal_shop","meal_recipe_add","meal_batch_add",
    "list_add","list_edit","list_delete","store_add","store_edit","store_delete","store_picture","product_add","product_edit","product_delete","product_shop","template_save","template_apply","template_delete","template_copy_previous",
    "maintenance_add","maintenance_edit","maintenance_complete","maintenance_archive","maintenance_delete",
    "inventory_add","inventory_edit","inventory_delete","inventory_maintenance","reminder_add","reminder_edit","reminder_delete","reminder_done","reminder_snooze","timer_start","timer_plan","timer_cancel","timer_ack"))
ADMIN_ACTIONS=frozenset((*MOVE_ACTIONS,"meal_breakfast","pet_triggers","homeoffice_tasks","task_duration","configure","password","reset","reassign","move","swap","skip","collection_config","archive_backlog","family_absence_add","overdue_recover","vehicle_add","vehicle_edit","vehicle_delete","fuel_edit","fuel_delete","vehicle_service_add","vehicle_service_edit","vehicle_service_delete","vehicle_contract","vehicle_odometer_delete"))
SHARED_ENDPOINTS=frozenset(("get","home","change","recipe_read","recipe_upload","recipe_source","recipe_document","meal_read","maintenance_history","search","dashboard","room_catalog","reward","private","platform","product_lookup","calendar_read","calendar_plan","ai_draft","wall","import","bank","care","vitals","cycle","todos","connected","messages","vet"))
ADMIN_ENDPOINTS=frozenset(("unlock","lock","backup","spritmonitor"))
LIMITED_ACTIONS={
    "child":frozenset(("toggle","checklist_toggle","self_assign","swap_answer","shopping_add","shopping_toggle","pet_log","pet_log_delete","timetable_change","timetable_change_delete","timetable_work","timetable_work_delete","timetable_work_done","timetable_steps","booking_add","booking_delete","booking_end","poll_vote","trip_item_add","trip_item_toggle")),
    "guest":frozenset(("shopping_add","shopping_toggle")),
    "kiosk":frozenset(("shopping_add","shopping_toggle","pet_log","poll_vote","trip_item_toggle")),
    "display":frozenset(),
    "blocked":frozenset(),
}
CHILD_DASHBOARDS=("classic","adventure","explorer","teen")
MAX_PROFILES=1000
MAX_DEVICES=2000
MAX_USER_DEVICES=12
FORGET_DAYS=90

class DeviceLimit(ValueError):
    """No place for another device. Says how many there are and may be."""
    def __init__(self,count,limit):
        super().__init__(f"Device limit {count}/{limit}"); self.count=count; self.limit=limit

def initial_policy():
    return {"schema":1,"revision":0,"profiles":{},"devices":{}}

def valid_user(user):
    return bool(user and getattr(user,"id",None) and getattr(user,"is_active",False) and not getattr(user,"system_generated",False))

def guest_expired(row):
    if row.get("role")!="guest": return False
    try:
        until=datetime.fromisoformat(row.get("guest_until",""))
        return until.tzinfo is None or until<=datetime.now(timezone.utc)
    except (ValueError,TypeError): return True

def profile_for(policy,user):
    if not valid_user(user):
        return {"role":"blocked","managed":False,"others":False,"avatar":"default"}
    if user.is_admin:
        return {"role":"admin","managed":False,"others":True,"avatar":"default"}
    row=policy.get("profiles",{}).get(user.id,{})
    role=row.get("role","legacy")
    if role not in ROLES or guest_expired(row): role="blocked"
    return {"role":role,"managed":role not in ("legacy","blocked") and bool(row.get("managed",False)),
            "others":role=="legacy" or (role=="member" and row.get("others") is True),
            "avatar":row.get("avatar","default"),"display_name":row.get("display_name",""),
            **({"guest_list_id":row.get("guest_list_id","")} if role=="guest" else {}),
            **({"child_help":row.get("child_help") is True} if role=="child" else {}),
            **({"child_wallet":row.get("child_wallet") is True} if role=="child" else {}),
            **({"child_messages":row.get("child_messages") is True} if role=="child" else {}),
            **({"child_dashboard":row.get("child_dashboard","classic") if row.get("child_dashboard","classic") in CHILD_DASHBOARDS else "classic"} if role=="child" else {})}

def can_endpoint(profile,endpoint,payload=None):
    role=profile["role"]; p=payload or {}
    if role=="blocked": return False
    if endpoint=="change" and not isinstance(p.get("action"),str): return False
    if role=="admin": return endpoint in SHARED_ENDPOINTS|ADMIN_ENDPOINTS
    if role=="child" and endpoint=="reward" and p.get('action')=='child_progress_preferences':
        return profile.get('child_dashboard') in ('adventure','explorer','teen')
    if role=="child" and endpoint=="reward" and p.get('action')=='mission_reply':
        return profile.get('child_dashboard') in ('adventure','explorer','teen') and p.get('op') in ('accept','decline')
    if role=="child" and endpoint=="reward":
        return profile.get("child_dashboard") in ("adventure","explorer","teen") and (p.get("action") in ("child_read","child_request","child_cancel","wifi_read") or profile.get("child_wallet") is True and p.get("action") in ("wallet_read","wallet_wish_add","wallet_wish_remove"))
    if role in ("guest","child") and endpoint=="private" and p.get("module")=="family" and p.get("action")=="circle":
        return p.get("op") in ("list","open", "check" if role=="child" else "ack")
    # A child sees and ticks off only their own doses and their own display. care.py checks the person.
    if role=="child" and endpoint=="care": return p.get("action") in ("list","take","undo","room_read","help","help_done","room_reply","room_seen","room_media")
    if role=="child" and endpoint=="vitals": return p.get("action") in ("list","add","step_done")
    # Around New Year a child may look back on their own tasks. The view holds nothing of others.
    if role=="child" and endpoint=="home": return p.get("action")=="year_review"
    # Only when an adult of the household switched messages on for this child.
    if role=="child" and endpoint=="messages": return profile.get("child_messages") is True
    if role in RESTRICTED:
        return endpoint in ("get","platform") or (endpoint=="wall" and p.get("action") in ("status","verify")) or (endpoint=="change" and p.get("action") in LIMITED_ACTIONS[role])
    return endpoint in SHARED_ENDPOINTS

def can_change(profile,action,person_id="",row=None):
    role=profile["role"]
    if not isinstance(action,str): return False
    if role=="admin": return action in SHARED_ACTIONS|ADMIN_ACTIONS
    if role in RESTRICTED:
        if action not in LIMITED_ACTIONS[role]: return False
    elif action not in SHARED_ACTIONS: return False
    if action in ("toggle","actual","checklist_toggle") and not profile["others"]:
        return bool(person_id and row and row.get("person")==person_id)
    if action=="self_assign" and role!="admin": return bool(person_id)
    return True

def access_view(profile,person_id=""):
    role=profile["role"]
    return {"role":role,"managed":profile["managed"],"restricted":role in RESTRICTED,
            "others":profile["others"],"avatar":profile.get("avatar","default"),
            "display_name":profile.get("display_name",""),"person_id":person_id,
            **({"guest_list_id":profile.get("guest_list_id","")} if role=="guest" else {}),
            **({"child_help":profile.get("child_help") is True} if role=="child" else {}),
            **({"child_wallet":profile.get("child_wallet") is True} if role=="child" else {}),
            **({"child_messages":profile.get("child_messages") is True} if role=="child" else {}),
            "actions":sorted(a for a in SHARED_ACTIONS|ADMIN_ACTIONS if can_change(profile,a,person_id,{"person":person_id})),
            **({"child_dashboard":profile.get("child_dashboard","classic")} if role=="child" else {})}

def public_profile(policy,user):
    row=profile_for(policy,user)
    stored=policy.get("profiles",{}).get(user.id,{})
    return {"id":user.id,"name":user.name or user.id,"is_admin":bool(user.is_admin),**row,
            "role":row["role"] if user.is_admin else stored.get("role","legacy"),"effective_role":row["role"],
            "guest_until":stored.get("guest_until",""),"guest_list_id":stored.get("guest_list_id",""),"managed":bool(stored.get("managed",False)) if not user.is_admin else False,
            "has_password":bool(stored.get("password_hash")),
            "child_dashboard":row.get("child_dashboard","classic"),"child_wallet":row.get("child_wallet") is True,"child_messages":row.get("child_messages") is True,"child_help":row.get("child_help") is True}

def _text(v,limit,required=False):
    if not isinstance(v,str) or len(v)>limit or (required and not v.strip()): raise ValueError("Invalid text")
    return v.strip()

def set_profile(policy,user,payload):
    if not valid_user(user) or user.is_admin: raise ValueError("HA administrator roles cannot be changed here")
    if type(payload.get("revision")) is not int or payload["revision"]!=policy["revision"]: raise ValueError("Access policy changed; reload")
    role=payload.get("role"); managed=payload.get("managed",False); others=payload.get("others",False)
    if role not in ROLES or type(managed) is not bool or type(others) is not bool: raise ValueError("Invalid access policy")
    avatar=payload.get("avatar","default")
    if avatar not in ("default","green","blue","purple","orange","slate"): raise ValueError("Invalid avatar")
    profiles=policy["profiles"]; old=profiles.get(user.id,{})
    if user.id not in profiles and len(profiles)>=MAX_PROFILES: raise ValueError("Profile limit")
    guest_until=""; guest_list_id=""
    if role=="guest":
        guest_until=_text(payload.get("guest_until",""),64,True)
        until=datetime.fromisoformat(guest_until)
        if until.tzinfo is None or until<=datetime.now(timezone.utc): raise ValueError("Guest expiry must be in the future")
        guest_until=until.astimezone(timezone.utc).isoformat()
        guest_list_id=_text(payload.get("guest_list_id",old.get("guest_list_id","")),100)
    mode=payload.get("child_dashboard",old.get("child_dashboard","classic"))
    if not isinstance(mode,str) or mode not in CHILD_DASHBOARDS: raise ValueError("Invalid child dashboard")
    help_enabled=payload.get("child_help",old.get("child_help",False))
    if type(help_enabled) is not bool: raise ValueError("Invalid help preference")
    wallet=payload.get("child_wallet",old.get("child_wallet",False))
    if type(wallet) is not bool: raise ValueError("Invalid wallet preference")
    chat=payload.get("child_messages",old.get("child_messages",False))
    if type(chat) is not bool: raise ValueError("Invalid message preference")
    row={**old,**({"child_messages":chat and role=="child"} if chat or "child_messages" in old else {}),"child_help":help_enabled and role=="child","child_wallet":wallet and role=="child","child_dashboard":mode if role=="child" else "classic","guest_until":guest_until,"guest_list_id":guest_list_id,"role":role,"managed":managed and role not in ("legacy","blocked"),
         "others":others and role=="member","avatar":avatar,"display_name":_text(payload.get("display_name",""),80)}
    if row==old: return False
    profiles[user.id]=row; policy["revision"]+=1
    return True

def shut_out(policy,user_id):
    """Somebody has moved out: no access to Alltagshub any more, on no device."""
    policy["profiles"][user_id]={**policy["profiles"].get(user_id,{}),"role":"blocked","managed":False,"others":False}
    for row in policy["devices"].values():
        if row["user_id"]==user_id: row.update(status="revoked",credential_hash="")
    policy["revision"]+=1

def set_personal_hash(policy,user,encoded):
    if not valid_user(user) or user.is_admin: raise PermissionError("Not authorized")
    row=policy["profiles"].setdefault(user.id,{})
    if len(policy["profiles"])>MAX_PROFILES: raise ValueError("Profile limit")
    row["password_hash"]=encoded
    policy["revision"]+=1

def digest(token):
    if not isinstance(token,str) or not token.isascii() or not 30<=len(token)<=128:
        return ""
    return hashlib.sha256(token.encode()).hexdigest()

def now_iso():
    return datetime.now(timezone.utc).isoformat()

def new_device(policy,user,label):
    if not valid_user(user) or not profile_for(policy,user)["managed"]: raise PermissionError("Device management not enabled")
    devices=policy["devices"]
    forget_old(policy)
    mine=sum(d["user_id"]==user.id and d["status"]!="revoked" for d in devices.values())
    if mine>=MAX_USER_DEVICES: raise DeviceLimit(mine,MAX_USER_DEVICES)
    if len(devices)>=MAX_DEVICES: raise DeviceLimit(len(devices),MAX_DEVICES)
    token=secrets.token_urlsafe(32); rid=uuid4().hex
    devices[rid]={"id":rid,"user_id":user.id,"name":_text(label,80,True),"status":"pending","credential_hash":digest(token),"created":now_iso()}
    policy["revision"]+=1
    return {"id":rid,"credential":token,"status":"pending"}

def verify_device(policy,user,rid,token):
    row=policy.get("devices",{}).get(rid) if isinstance(rid,str) else None
    hashed=digest(token)
    if not row or row["user_id"]!=user.id or not hashed or not hmac.compare_digest(row.get("credential_hash",""),hashed): raise PermissionError("Device not authorized")
    return row

def list_devices(policy,user_id=None):
    return [{k:v for k,v in row.items() if k!="credential_hash"} for row in policy["devices"].values() if user_id is None or row["user_id"]==user_id]

def device_status(policy,rid,status,revision):
    if type(revision) is not int or revision!=policy["revision"]: raise ValueError("Access policy changed; reload")
    row=policy["devices"].get(rid)
    if not row or status not in ("approved","revoked") or row["status"]=="revoked": raise ValueError("Invalid device")
    if status=="approved" and row["status"]!="pending": raise ValueError("Device already approved")
    row["status"]=status; policy["revision"]+=1
    if status=="revoked": row["credential_hash"]=""; row["revoked"]=now_iso()
    return True

def device_used(policy,rid,hours=1):
    """Notes the last use, at most once an hour. The revision stays: nobody's open page is out of date because of this."""
    row=policy["devices"].get(rid)
    if not row or row["status"]!="approved": return False
    last=_moment(row.get("used"))
    if last and datetime.now(timezone.utc)-last<timedelta(hours=hours): return False
    row["used"]=now_iso(); return True

def forget_device(policy,rid,revision):
    """Removes exactly this one entry, whatever its name. Whoever used it has no access any more."""
    if type(revision) is not int or revision!=policy["revision"]: raise ValueError("Access policy changed; reload")
    if not isinstance(rid,str) or rid not in policy["devices"]: raise ValueError("Invalid device")
    del policy["devices"][rid]; policy["revision"]+=1

def set_cleanup(policy,on,revision):
    if type(revision) is not int or revision!=policy["revision"]: raise ValueError("Access policy changed; reload")
    if type(on) is not bool: raise ValueError("Invalid switch")
    policy["forget_revoked"]=on; policy["revision"]+=1; forget_old(policy)

def forget_old(policy,now=None):
    """Only when it is switched on, and only revoked devices whose day is known. Everything else stays, however long it was not used."""
    if policy.get("forget_revoked") is not True: return []
    edge=(now or datetime.now(timezone.utc))-timedelta(days=FORGET_DAYS)
    gone=[rid for rid,row in policy["devices"].items() if row["status"]=="revoked" and (when:=_moment(row.get("revoked"))) and when<edge]
    for rid in gone: del policy["devices"][rid]
    if gone: policy["revision"]+=1
    return gone

def _moment(value):
    try: when=datetime.fromisoformat(value)
    except (TypeError,ValueError): return None
    return when if when.tzinfo else None

def guest_list_available(data,profile):
    rid=profile.get("guest_list_id","")
    return isinstance(rid,str) and (not rid or any(x["id"]==rid for x in data.get("shopping_lists",[])))

def guest_shopping_payload(data,profile,payload):
    """Enforce a single list on every guest write, including queued replays."""
    if profile["role"]!="guest": return payload
    if not guest_list_available(data,profile): raise PermissionError("Guest list unavailable")
    rid=profile.get("guest_list_id","")
    if payload.get("action")=="shopping_add":
        if payload.get("list_id",rid)!=rid: raise PermissionError("List not shared")
        # Guests cannot inject private recipe provenance or arbitrary metadata.
        return {**{k:v for k,v in payload.items() if k in ("action","name","quantity","request_id","expected_revision")},"list_id":rid}
    if payload.get("action")=="shopping_toggle":
        row=next((x for x in data.get("shopping",[]) if x["id"]==payload.get("id")),None)
        if not row or row.get("list_id","")!=rid: raise PermissionError("List not shared")
    return payload

def restricted_snapshot(data,today,profile,person,now=None,user_id=""):
    """Minimal allowlisted projection for shared devices. Never copy raw rows."""
    role=profile["role"]; stamp=today.isoformat()
    tasks=[]
    catalog={t.get("id"):t for t in data.get("tasks",[]) if isinstance(t,dict)}
    if role in ("child","kiosk","display"):
        for rows in data.get("weeks",{}).values():
            for row in rows:
                if row.get("date")!=stamp or row.get("skipped"): continue
                if role=="child" and (not person or row.get("person")!=person): continue
                task={k:row.get(k) for k in ("id","name","date","done")}
                # Only a child linked to this specific task may receive its checklist.
                if role=="child" and can_change(profile,"checklist_toggle",person,row):
                    checklist=[x for x in row.get("checklist",[]) if isinstance(x,str)][:30]
                    checked=row.get("checklist_done",[])
                    task.update(checklist=checklist,checklist_done=[x for x in checklist if x in checked])
                if row.get("review_pending"): task["review_pending"]=True
                if row.get("review_returned"): task["review_returned"]=True
                if row.get("slot"): task["slot"]=row["slot"]
                if role=="child" and catalog.get(row.get("task"),{}).get("reviewer") and catalog[row["task"]].get("photo_proof"): task["photo_proof"]=True
                tasks.append(task)
    shopping=[]
    if role in ("child","guest","kiosk") and data.get("settings",{}).get("shopping_enabled",True):
        shopping=[{k:x.get(k) for k in ("id","name","quantity","done")} for x in data.get("shopping",[]) if role!="guest" or guest_list_available(data,profile) and x.get("list_id","")==profile.get("guest_list_id","")]
    progress={}
    settings=data.get('settings',{})
    pets_on=role in ("child","kiosk","display") and settings.get("pets_enabled") is True
    if pets_on:
        from .pets import child_view
        progress["pets"]=child_view(data,today,person if role=="child" else "")
    if role=="child" and person and data.get("swaps"):
        from .task_swaps import swaps_view
        progress["swaps"]=[x for x in swaps_view(data,person,today) if not x["mine"]]
    # Children may vote and book for themselves. A wall tablet shows what is booked and the notes meant for everybody, and asks who is voting.
    flat={}
    if role in ("child","kiosk","display"):
        from . import living
        if settings.get("booking_enabled") is True: flat["booking_enabled"]=True; progress["bookings"]=living.bookings_view(data,now or datetime.combine(today,datetime.min.time()),user_id,person,small=True)
        if settings.get("polls_enabled") is True: flat["polls_enabled"]=True; progress["polls"]=living.polls_view(data,now or datetime.combine(today,datetime.min.time()),"",person if role=="child" else "",child=True)
        if settings.get("board_enabled") is True: flat["board_enabled"]=True; progress["board"]=living.board_view(data,today,shared=True)
        if settings.get("trips_enabled") is True:
            from .trips import small_view
            flat["trips_enabled"]=True; progress["trips"]=small_view(data,today,person or "",role=="child")
        if flat: progress["people_names"]={x["id"]:x["name"] for x in data.get("people",[])}
    timetable_on=role in ("child","kiosk","display") and settings.get("timetable_enabled") is True and (role!="child" or bool(person))
    if timetable_on:
        from .timetable import child_view as child_plans,free_view
        progress["timetables"]=child_plans(data,today,person if role=="child" else ""); progress["free_days"]=free_view(data,today)
    if (role=='child' and person and profile.get('child_dashboard') in ('adventure','explorer','teen')
        and settings.get('challenges_enabled') is True and settings.get('progress_mode')=='family'):
        from .challenges import challenge_summary
        summary=challenge_summary(data,today,person)
        if summary['profile'] and summary['profile']['options'].get('participating',True):
            progress['child_progress']={key:summary['profile'][key] for key in ('level','level_xp','next_level_xp','xp')}
            progress['child_progress']['icons']=summary['profile'].get('icons',[])
            progress['child_progress']['icon']=summary['profile']['options'].get('icon','photo')
            progress['child_progress']['milestones']=[b['id'] for b in summary['profile'].get('catalog',[]) if b['unlocked'] and not b['id'].startswith('mission_')]
            progress['child_progress']['household_level']=summary['shared']['level']
            progress['child_progress']['missions']=[{key:item[key] for key in ('id','title','current','target','status','end','shared')}
                for item in summary['missions'] if item['status'] in ('proposed','active','waiting','completed','paused')]
    return {**progress,**({"circles_enabled":True} if role in ("guest","child") and data.get("settings",{}).get("family_enabled") else {}),**({"personal_week":personal_week(data,today,person,False)} if role=="child" else {}),"version":"0.93.0-beta.7","today":stamp,"revision":data["revision"],"access":access_view(profile,person),
            "tasks":tasks,"shopping":shopping,"preferences":{**flat,**({"pets_enabled":True} if pets_on else {}),**({"timetable_enabled":True} if timetable_on else {}),"currency":data.get("settings",{}).get("currency",""),"seasonal_greetings":data.get("settings",{}).get("seasonal_greetings",True),"shopping_enabled":data.get("settings",{}).get("shopping_enabled",True),
                           **({"medicine_enabled":data.get("settings",{}).get("medicine_enabled") is True,**({"messages_enabled":data.get("settings",{}).get("messages_enabled") is True} if profile.get("child_messages") else {}),"child_rewards_enabled":bool(person and profile.get("child_dashboard") in ("adventure","explorer","teen") and data.get("settings",{}).get("challenges_enabled") is True and data.get("settings",{}).get("rewards_enabled") is True and data.get('progress_preferences',{}).get(person,{}).get('participating',True)),
                               "child_family_plan_enabled":bool(person and profile.get("child_dashboard") in ("adventure","explorer","teen") and data.get("settings",{}).get("family_enabled") is True)} if role=="child" else {})},
            "protected":False,"settings_unlocked":False}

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
