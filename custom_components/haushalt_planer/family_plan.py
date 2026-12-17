"""Explicitly shared household goals and activities. No private profile data or external requests."""
from datetime import date,timedelta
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
    return {"revision":0,"goals":[],"activities":[],"milestones":[],"trips":[],"notices":[]}

PACKING_TEMPLATES={
    "daytrip":("water","snacks","weather","firstaid"),
    "weekend":("clothes","toiletries","charger","documents"),
    "holiday":("clothes","toiletries","charger","documents","medication","weather"),
    "departure_return":("windows","appliances","keys","petcare","unpack","laundry","restock","resume_reminders"),
}
def _anniversary(row,today):
    original=date.fromisoformat(row["date"])
    def occurrence(year):
        try:return original.replace(year=year)
        except ValueError:return date(year,2,28)
    current=occurrence(max(today.year,original.year))
    if current<today:current=occurrence(current.year+1)
    return current.isoformat()

def family_week(plan,today):
    """Only explicitly shared items; no private profile dates or notes."""
    end=today+timedelta(days=7); rows=[]
    for item in plan.get("milestones",[]):
        stamp=_anniversary(item,today)
        if today.isoformat()<=stamp<end.isoformat():
            rows.append({"id":item["id"],"title":item["title"],"date":stamp,"kind":item["kind"]})
    for item in plan.get("activities",[]):
        if not item["done"] and today.isoformat()<=item["date"]<end.isoformat():
            rows.append({"id":item["id"],"title":item["title"],"date":item["date"],"kind":"activity"})
    for item in plan.get("trips",[]):
        if item["end"]>=today.isoformat() and item["start"]<end.isoformat():
            rows.append({"id":item["id"],"title":item["title"],"date":max(item["start"],today.isoformat()),"kind":"trip"})
    return sorted(rows,key=lambda x:(x["date"],x["kind"],x["id"]))[:50]

def family_plan_view(policy,child=False,today=None):
    row=policy.get("family_plan",_empty())
    # No URLs or notes are returned to restricted accounts.
    stamp=(today or date.today()).isoformat()
    notices=[deepcopy(x) for x in row.get("notices",[]) if (not child or x.get("child_visible") is True) and (not x["expires"] or x["expires"]>=stamp)]
    notices.sort(key=lambda x:(not x["pinned"],x["created"],x["id"]))
    return {"revision":row["revision"],"goals":deepcopy(row["goals"]),"notices":notices,
            "activities":[{k:v for k,v in x.items() if not child or k not in ("route","note")} for x in row["activities"]],
            "milestones":[{**x,"next":_anniversary(x,today or date.today())} if not child else {"id":x["id"],"title":x["title"],"kind":x["kind"],"next":_anniversary(x,today or date.today())} for x in row.get("milestones",[])],
            "trips":[{k:deepcopy(v) for k,v in x.items() if not child or k in ("id","title","start","end")} for x in row.get("trips",[])],
            "week":family_week(row,today or date.today())}

def change_family_plan(policy,payload,today):
    row=deepcopy(policy.get("family_plan",_empty()))
    if type(payload.get("revision")) is not int or payload["revision"]!=row["revision"]: raise ValueError("Plan changed; reload")
    action=payload.get("action")
    row.setdefault("milestones",[]);row.setdefault("trips",[])
    if action in ("family_notice_add","family_notice_edit","family_notice_remove"):
        items=row.setdefault("notices",[])
        item=next((x for x in items if x["id"]==payload.get("id")),None)
        if action=="family_notice_remove":
            if not item or payload.get("confirmation")!="REMOVE_FAMILY_ITEM": raise ValueError("Confirmation required")
            items.remove(item)
        else:
            title=_text(payload.get("title"))
            message=_text(payload.get("message"),1000)
            expires=payload.get("expires","")
            if expires!="":
                expires=_date(expires)
                if expires<today.isoformat(): raise ValueError("Expiry is in the past")
            pinned=payload.get("pinned",False); child_visible=payload.get("child_visible",False)
            if type(pinned) is not bool or type(child_visible) is not bool: raise ValueError("Invalid notice flags")
            value={"title":title,"message":message,"expires":expires,"pinned":pinned,"child_visible":child_visible}
            if action=="family_notice_edit":
                if not item: raise ValueError("Notice unavailable")
                item.update(value)
            else:
                # Expired notices are invisible and may be pruned when explicitly adding.
                items[:]=[x for x in items if not x["expires"] or x["expires"]>=today.isoformat()]
                if len(items)>=50: raise ValueError("Notice limit")
                items.append({"id":uuid4().hex,"created":today.isoformat(),**value})
    elif action in ("family_milestone_add","family_milestone_edit","family_milestone_remove"):
        items=row["milestones"]
        item=next((x for x in items if x["id"]==payload.get("id")),None)
        if action.endswith("_remove"):
            if not item or payload.get("confirmation")!="REMOVE_FAMILY_ITEM":raise ValueError("Confirmation required")
            items.remove(item)
        else:
            title=_text(payload.get("title"));stamp=_date(payload.get("date"));kind=payload.get("kind")
            if kind not in ("birthday","anniversary"):raise ValueError("Invalid occasion")
            if action.endswith("_edit"):
                if not item:raise ValueError("Item unavailable")
                item.update(title=title,date=stamp,kind=kind)
            else:
                if len(items)>=100:raise ValueError("Occasion limit")
                items.append({"id":uuid4().hex,"title":title,"date":stamp,"kind":kind})
    elif action in ("family_trip_add","family_trip_edit","family_trip_remove","family_trip_pack_add","family_trip_pack_toggle","family_trip_pack_remove"):
        trips=row["trips"];trip=next((x for x in trips if x["id"]==payload.get("id")),None)
        if action=="family_trip_add":
            if len(trips)>=50:raise ValueError("Trip limit")
            start,end=_date(payload.get("start")),_date(payload.get("end"))
            if start<today.isoformat() or end<start or (date.fromisoformat(end)-date.fromisoformat(start)).days>366:raise ValueError("Invalid trip dates")
            template=payload.get("template","")
            if not isinstance(template,str) or template not in ("",*PACKING_TEMPLATES):raise ValueError("Invalid packing template")
            trips.append({"id":uuid4().hex,"title":_text(payload.get("title")),"start":start,"end":end,
                         "packing":[{"id":uuid4().hex,"template":key,"done":False,**({"phase":"departure" if key in ("windows","appliances","keys","petcare") else "return"} if template=="departure_return" else {})} for key in PACKING_TEMPLATES.get(template,())]})
        elif not trip:raise ValueError("Trip unavailable")
        elif action=="family_trip_edit":
            start,end=_date(payload.get("start")),_date(payload.get("end"))
            if end<start or (date.fromisoformat(end)-date.fromisoformat(start)).days>366:raise ValueError("Invalid trip dates")
            trip.update(title=_text(payload.get("title")),start=start,end=end)
        elif action=="family_trip_remove":
            if payload.get("confirmation")!="REMOVE_FAMILY_ITEM":raise ValueError("Confirmation required")
            trips.remove(trip)
        elif action=="family_trip_pack_add":
            if len(trip["packing"])>=100:raise ValueError("Packing limit")
            phase=payload.get("phase","packing")
            if phase not in ("packing","departure","return"):raise ValueError("Invalid checklist phase")
            trip["packing"].append({"id":uuid4().hex,"title":_text(payload.get("title")),"done":False,**({"phase":phase} if phase!="packing" else {})})
        else:
            item=next((x for x in trip["packing"] if x["id"]==payload.get("item")),None)
            if not item:raise ValueError("Packing item unavailable")
            if action=="family_trip_pack_remove":
                if payload.get("confirmation")!="REMOVE_FAMILY_ITEM":raise ValueError("Confirmation required")
                trip["packing"].remove(item)
            else:
                if type(payload.get("done")) is not bool:raise ValueError("Invalid status")
                item["done"]=payload["done"]
    elif action in ("family_goal_add","family_activity_add"):
        kind="goals" if action=="family_goal_add" else "activities"
        if len(row[kind])>=100: raise ValueError("Plan limit")
        item={"id":uuid4().hex,"title":_text(payload.get("title"))}
        if kind=="goals":
            unit=payload.get("unit","count")
            if unit not in ("count","minutes","points"): raise ValueError("Invalid goal unit")
            reward=payload.get("reward","")
            if reward!="": reward=_text(reward)
            item.update(target=_number(payload.get("target"),1,10000),current=0,unit=unit,reward=reward)
        else:
            stamp=_date(payload.get("date"))
            if stamp<today.isoformat(): raise ValueError("Activity date is in the past")
            kind_value=payload.get("kind")
            if kind_value not in ("walk","bike","hike","home","outing","other"): raise ValueError("Invalid activity type")
            item.update(date=stamp,kind=kind_value,done=False,route=route_link(payload.get("route","")))
        row[kind].append(item)
    elif action in ("family_goal_progress","family_goal_reward","family_goal_remove","family_activity_done","family_activity_remove","family_activity_edit"):
        kind="goals" if action.startswith("family_goal") else "activities"
        item=next((x for x in row[kind] if x["id"]==payload.get("id")),None)
        if item is None: raise ValueError("Item unavailable")
        if action.endswith("_remove"):
            if payload.get("confirmation")!="REMOVE_FAMILY_ITEM": raise ValueError("Confirmation required")
            row[kind].remove(item)
        elif action=="family_activity_edit":
            stamp=_date(payload.get("date"));kind_value=payload.get("kind")
            if stamp<today.isoformat() or kind_value not in ("walk","bike","hike","home","outing","other"):raise ValueError("Invalid activity")
            item.update(title=_text(payload.get("title")),date=stamp,kind=kind_value,route=route_link(payload.get("route","")))
        elif action=="family_goal_reward":
            if payload.get("confirmation")!="CONFIRM_FAMILY_REWARD" or not item.get("reward") or item["current"]<item["target"] or item.get("rewarded_on"): raise ValueError("Reward unavailable or already confirmed")
            item["rewarded_on"]=today.isoformat()
        elif action=="family_goal_progress":
            current=_number(payload.get("current"),0,item["target"])
            if item.get("rewarded_on") and current!=item["current"]: raise ValueError("Rewarded goal is closed")
            item["current"]=current
        else:
            if type(payload.get("done")) is not bool: raise ValueError("Invalid status")
            item["done"]=payload["done"]
    else: raise PermissionError()
    row["revision"]+=1
    policy["family_plan"]=row


def child_help_view(policy,account,person):
    """Only the current account and its linked person may inspect their request."""
    if not account or not person: raise PermissionError()
    row=policy.get("child_help_requests",{}).get(account)
    if row and row["person"]!=person: raise PermissionError("Household link changed")
    return {"pending":bool(row and row["status"]=="pending"),"status":row["status"] if row else "none","revision":row["revision"] if row else 0}

def child_help_admin_view(policy):
    """No messages, task details, locations or other private fields."""
    return [{"account":account,"status":row["status"],"date":row["date"],"revision":row["revision"]} for account,row in policy.get("child_help_requests",{}).items() if row["status"]=="pending"]

def change_child_help(policy,payload,account,person,today,admin=False):
    action=payload.get("action")
    rows=policy.setdefault("child_help_requests",{})
    old=rows.get(account)
    if not account or (not admin and (not person or old and old["person"]!=person)): raise PermissionError()
    if type(payload.get("revision")) is not int or payload["revision"]!=(old["revision"] if old else 0): raise ValueError("Request changed; refresh")
    if action=="child_help_request" and not admin:
        if old and old["status"]=="pending": return
        if not old and len(rows)>=700: raise ValueError("Request limit")
        rows[account]={"person":person,"status":"pending","date":today.isoformat(),"revision":(old["revision"] if old else 0)+1}
    elif old and old["status"]=="pending" and ((admin and action=="child_help_ack") or (not admin and action=="child_help_cancel")):
        old.update(status="acknowledged" if admin else "cancelled",revision=old["revision"]+1)
    else: raise ValueError("No pending request")
