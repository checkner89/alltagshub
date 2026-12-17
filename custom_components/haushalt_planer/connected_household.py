"""Local, bounded connected household planning and task previews."""
from datetime import timedelta
from .planner import preferences,visible_rows,closed,monday,effective_people,available_on
from .ha_bridge import find_task_id

def week_overview(data,today):
    prefs=preferences(data)
    end=today+timedelta(days=6)
    start_key,end_key=today.isoformat(),end.isoformat()
    days=[]
    people=effective_people(data)
    rows=visible_rows(data,[r for key,week in data.get("weeks",{}).items() if monday(today).isoformat()<=key<=monday(end).isoformat() for r in week])
    seen=set()
    unique=[]
    for row in rows:
        if row["id"] not in seen:
            unique.append(row);seen.add(row["id"])
    for i in range(7):
        day=today+timedelta(days=i);key=day.isoformat()
        open_rows=[r for r in unique if r["date"]==key and not closed(r)]
        days.append({"date":key,"open_tasks":len(open_rows),"unassigned":sum(not r.get("person") for r in open_rows),"planned_minutes":sum(r.get("minutes",0) or 0 for r in open_rows),"available_members":sum(available_on(p,day) for p in people)})
    result={"start":start_key,"end":end_key,"days":days,"revision":data["revision"],"recorded_weeks":sorted(k for k in data.get("weeks",{}) if monday(today).isoformat()<=k<=monday(end).isoformat())}
    if prefs["pantry_enabled"]:
        result["expiring_lots"]=sum(bool(r.get("expiry") and r["expiry"]<=end_key and r.get("quantity",0)>0) for r in data.get("pantry",[]))
    if prefs["shopping_enabled"]:
        result["open_shopping"]=sum(not r.get("done") for r in data.get("shopping",[]))
    if prefs["meals_enabled"]:
        result["planned_meals"]=sum(start_key<=r.get("date","")<=end_key for r in data.get("meals",[]))
    return result

def task_preview(data,task_id):
    row=find_task_id(data,task_id)
    if row is None or closed(row) or row.get("backlog_archived"): raise ValueError("Open task not found")
    return {"id":row["id"],"name":row.get("name",""),"date":row["date"],"revision":data["revision"]}

def verify_preview(data,preview):
    if data["revision"]!=preview["revision"]: raise ValueError("Plan changed; request a new preview")
    current=task_preview(data,preview["id"])
    if current!=preview: raise ValueError("Task changed; request a new preview")
    return find_task_id(data,preview["id"])

def record_audit(data,action,actor,now,record_id=""):
    """Bounded local metadata only; never persist credentials or content."""
    if action not in ("task_completed","todo_import","calendar_import","tandoor_import","grocy_import"):
        raise ValueError("Invalid connected audit action")
    if not isinstance(actor,str) or not actor or len(actor)>128: raise ValueError("Invalid actor")
    entries=data.setdefault("connected_audit",[])
    entries.append({"action":action,"actor":actor,"at":now.isoformat(),"record_id":str(record_id)[:200]})
    del entries[:-200]

def audit_view(data):
    return [dict(row) for row in data.get("connected_audit",[])[-200:]]
