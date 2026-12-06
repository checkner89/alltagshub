"""Explicitly shared household goals and activities. No private profile data or external requests."""
from datetime import date
from urllib.parse import urlsplit
from uuid import uuid4
from copy import deepcopy
from re import fullmatch

def _text(v,limit=120):
    if not isinstance(v,str) or not v.strip() or len(v)>limit: raise ValueError("Invalid text")
    return v.strip()

def _number(v,a,b):
    if type(v) is not int or not a<=v<=b: raise ValueError("Invalid number")
    return v

def _date(v):
    if not isinstance(v,str) or len(v)!=10: raise ValueError("Invalid date")
    d=date.fromisoformat(v)
    if d.isoformat()!=v or not 1900<=d.year<=2200: raise ValueError("Invalid date")
    return v

def route_link(value):
    if value=="": return ""
    if not isinstance(value,str) or len(value)>512: raise ValueError("Invalid Komoot link")
    parts=urlsplit(value)
    if parts.scheme!="https" or parts.netloc.lower() not in ("www.komoot.com","komoot.com","www.komoot.de","komoot.de"): raise ValueError("Only HTTPS Komoot routes allowed")
    # Only public-style canonical tour links, no invitation, access token or live tracking URLs.
    match=fullmatch(r"/(?:[a-z]{2}/)?tour/([0-9]{1,20})/?",parts.path)
    if not match: raise ValueError("Use a saved Komoot tour link")
    return "https://www.komoot.com/tour/"+match[1]

def _empty():
    return {"revision":0,"goals":[],"activities":[]}

def family_plan_view(policy,child=False):
    row=policy.get("family_plan",_empty())
    # No URLs or notes are returned to restricted accounts.
    return {"revision":row["revision"],"goals":deepcopy(row["goals"]),
            "activities":[{k:v for k,v in x.items() if not child or k not in ("route","note")} for x in row["activities"]]}

def change_family_plan(policy,payload,today):
    row=deepcopy(policy.get("family_plan",_empty()))
    if type(payload.get("revision")) is not int or payload["revision"]!=row["revision"]: raise ValueError("Plan changed; reload")
    action=payload.get("action")
    if action in ("family_goal_add","family_activity_add"):
        kind="goals" if action=="family_goal_add" else "activities"
        if len(row[kind])>=100: raise ValueError("Plan limit")
        item={"id":uuid4().hex,"title":_text(payload.get("title"))}
        if kind=="goals":
            item.update(target=_number(payload.get("target"),1,10000),current=0)
        else:
            stamp=_date(payload.get("date"))
            if stamp<today.isoformat(): raise ValueError("Activity date is in the past")
            kind_value=payload.get("kind")
            if kind_value not in ("walk","bike","hike","home","outing","other"): raise ValueError("Invalid activity type")
            item.update(date=stamp,kind=kind_value,done=False,route=route_link(payload.get("route","")))
        row[kind].append(item)
    elif action in ("family_goal_progress","family_goal_remove","family_activity_done","family_activity_remove"):
        kind="goals" if action.startswith("family_goal") else "activities"
        item=next((x for x in row[kind] if x["id"]==payload.get("id")),None)
        if item is None: raise ValueError("Item unavailable")
        if action.endswith("_remove"):
            if payload.get("confirmation")!="REMOVE_FAMILY_ITEM": raise ValueError("Confirmation required")
            row[kind].remove(item)
        elif action=="family_goal_progress":
            item["current"]=_number(payload.get("current"),0,item["target"])
        else:
            if type(payload.get("done")) is not bool: raise ValueError("Invalid status")
            item["done"]=payload["done"]
    else: raise PermissionError()
    row["revision"]+=1
    policy["family_plan"]=row
