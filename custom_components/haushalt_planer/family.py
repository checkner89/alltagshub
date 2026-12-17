"""Private family profiles and event history, with per-child access."""
from copy import deepcopy
from .private_records import text, identifier, day, user_id, members, can_access, require, expected_revision

PROFILE_TYPES=frozenset(("baby","child","adult","senior","family","personal","pet"))

def profile_type(value):
    if not isinstance(value,str) or value not in PROFILE_TYPES: raise ValueError("Invalid family profile type")
    return value

def read_family(data, user):
    return [deepcopy(p) for p in data.get("profiles",{}).values() if can_access(p,user)]

def change_family(data, payload, user, active_users):
    user=user_id(user)
    if user not in active_users: raise PermissionError("Inactive user")
    action=payload.get("action")
    profiles=data.setdefault("profiles",{})
    rid=identifier(payload.get("id"))
    if action=="create":
        name=text(payload.get("name"),80,True)
        birth=payload.get("birth","")
        birth=day(birth) if birth else ""
        kind=profile_type(payload.get("profile_type","baby"))
        if rid in profiles:
            old=require(profiles,rid,user,True)
            if old["name"]==name and old["birth"]==birth and old.get("profile_type","baby")==kind: return False
            raise ValueError("ID already exists")
        if len(profiles)>=100: raise ValueError("Profile limit")
        profiles[rid]={"id":rid,"owner":user,"members":[],"name":name,"birth":birth,"profile_type":kind,"revision":0,"events":{}}
        return True
    profile=require(profiles,rid,user,True)
    expected_revision(profile,payload)
    if action=="edit":
        birth=payload.get("birth","")
        old_kind=profile.get("profile_type","baby")
        kind=profile_type(payload.get("profile_type",old_kind))
        if (kind=="pet")!=(old_kind=="pet") and (profile.get("events") or profile.get("members")): raise ValueError("Only empty unshared profiles can change pet type")
        if (kind=="personal")!=(old_kind=="personal"): raise ValueError("Personal profile type cannot be changed")
        values={"name":text(payload.get("name"),80,True),"birth":day(birth) if birth else "","profile_type":kind}
    elif action=="share":
        if profile.get("profile_type")=="personal": raise PermissionError("Personal profile cannot be shared")
        values={"members":members(payload.get("members"),user,active_users)}
    elif action=="delete":
        if payload.get("confirmation")!="DELETE": raise ValueError("Confirmation required")
        del profiles[rid]
        return True
    else: raise ValueError("Unknown family action")
    if all(profile.get(k,"baby" if k=="profile_type" else None)==v for k,v in values.items()): return False
    profile.update(values)
    profile["revision"]+=1
    return True
