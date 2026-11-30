"""Access-controlled facade. No private records in the shared household snapshot."""
from copy import deepcopy
from datetime import datetime, timedelta, timezone
from uuid import uuid4
import json
from .private_records import identifier, integer, text, day, timestamp, user_id, require, can_access, expected_revision
from .family import change_family
from .baby import change_baby, TIMER_TYPES
from .finance import change_finance, change_entry, change_plan, totals, budget_progress

PAGE=40
MODULES={"family":"profiles","finance":"books"}

def collection(data,module):
    if module not in MODULES: raise ValueError("Invalid module")
    return data.get(MODULES[module],{})

def catalog(data,module,user):
    keys=("id","name","owner","revision","birth","currency","quick_actions")
    return [{**{k:r[k] for k in keys if k in r},"can_manage":r["owner"]==user} for r in collection(data,module).values() if can_access(r,user)]

def paginate(rows,payload):
    page=integer(payload.get("page",0),0,10000)
    page=min(page,max(0,(len(rows)-1)//PAGE))
    return {"rows":deepcopy(rows[page*PAGE:(page+1)*PAGE]),"total":len(rows),"page":page,"page_size":PAGE}

def family_detail(profile,payload,now):
    events=list(profile["events"].values())
    query=text(payload.get("query",""),200).casefold()
    kind=text(payload.get("kind",""),40)
    zone=now.tzinfo
    today=now.date()
    def local(value): return datetime.fromisoformat(value).astimezone(zone)
    today_events=[e for e in events if local(e["start"]).date()==today]
    begin=datetime.combine(today,datetime.min.time(),zone).astimezone(timezone.utc)
    end=datetime.combine(today+timedelta(days=1),datetime.min.time(),zone).astimezone(timezone.utc)
    def duration(e):
        start=max(datetime.fromisoformat(e["start"]),begin)
        stop=min(datetime.fromisoformat(e["end"]) if e["end"] else now.astimezone(timezone.utc),end)
        return max(0,int((stop-start).total_seconds()))
    sleep=sum(duration(e) for e in events if e["kind"]=="sleep")
    breast=sum(duration(e) for e in events if e["kind"] in ("breast_left","breast_right"))
    daily={"bottle_ml":sum(e["amount"] or 0 for e in today_events if e["kind"]=="bottle"),"pump_ml":sum(e["amount"] or 0 for e in today_events if e["kind"]=="pump"),"diapers":sum(e["kind"].startswith("diaper_") for e in today_events),"sleep_seconds":sleep,"breast_seconds":breast,"count":len(today_events)}
    matching=[e for e in events if (not kind or e["kind"]==kind) and (not query or query in e["note"].casefold())]
    matching.sort(key=lambda e:(e["start"],e["id"]),reverse=True)
    running=[deepcopy(e) for e in events if e["kind"] in TIMER_TYPES and not e["end"]]
    upcoming=sorted([e for e in events if e["kind"] in ("appointment","routine","caregiver","handover") and local(e["start"]).date()>=today],key=lambda e:e["start"])[:12]
    return {"daily":daily,"running":running,"upcoming":deepcopy(upcoming),**paginate(matching,payload)}

def finance_detail(book,payload,now):
    month=text(payload.get("month",now.date().isoformat()[:7]),7,True)
    day(month+"-01")
    query=text(payload.get("query",""),200).casefold()
    direction=payload.get("direction","")
    status=payload.get("status","")
    if direction not in ("","income","expense") or status not in ("","booked","planned"): raise ValueError("Invalid filter")
    category=text(payload.get("category",""),80).casefold()
    entries=[r for r in book["entries"].values() if r["date"][:7]==month and (not direction or r["direction"]==direction) and (not status or r["status"]==status) and (not category or r["category"].casefold()==category) and (not query or query in (r["category"]+" "+r["note"]).casefold())]
    entries.sort(key=lambda x:(x["date"],x["id"]),reverse=True)
    return {"month":month,"totals":totals(book,month),"budgets":budget_progress(book,month),"contracts":deepcopy(list(book["contracts"].values())),"goals":deepcopy(list(book["goals"].values())),**paginate(entries,payload)}

def detail(data,module,user,payload,now):
    record=require(collection(data,module),payload.get("id"),user)
    base={k:deepcopy(v) for k,v in record.items() if k not in ("events","entries","budgets","contracts","goals","members")}
    base["can_manage"]=record["owner"]==user
    if base["can_manage"]: base["members"]=deepcopy(record.get("members",[]))
    return {**base,**(family_detail(record,payload,now) if module=="family" else finance_detail(record,payload,now))}

def mutate(data,module,payload,user,active_users,now):
    if user not in active_users: raise PermissionError("Inactive user")
    area=payload.get("area","record")
    if module=="family":
        if area=="record":
            if payload.get("action")=="quick_actions":
                record=require(collection(data,module),payload.get("id"),user,True)
                expected_revision(record,payload)
                enabled=payload.get("enabled")
                if type(enabled) is not bool: raise ValueError("Invalid preference")
                if record.get("quick_actions",False)==enabled: return False
                record["quick_actions"]=enabled
                record["revision"]+=1
                return True
            return change_family(data,payload,user,active_users)
        if area=="event": return change_baby(data,payload,user,now)
    elif module=="finance":
        if area=="record": return change_finance(data,payload,user,active_users)
        if area=="entry": return change_entry(data,payload,user)
        if area=="plan": return change_plan(data,payload,user)
    raise ValueError("Invalid action")

def export_record(data,module,user,rid):
    record=deepcopy(require(collection(data,module),rid,user,True))
    # Owner-only export; access grants and device opt-ins are never portable.
    for key in ("owner","members","revision","quick_actions"): record.pop(key,None)
    for group in ("events","entries"):
        for row in record.get(group,{}).values(): row.pop("author",None)
    result={"format":"alltagshub-private","schema":1,"module":module,"record":record}
    if len(json.dumps(result,ensure_ascii=False).encode())>8*1024*1024: raise ValueError("Export too large")
    return result

def restore_record(data,module,user,active_users,doc,now):
    """Import as a NEW private record, never copy permissions or device opt-ins."""
    if not isinstance(doc,dict) or doc.get("format")!="alltagshub-private" or type(doc.get("schema")) is not int or doc["schema"]!=1 or doc.get("module")!=module: raise ValueError("Invalid backup")
    if len(json.dumps(doc,ensure_ascii=False,allow_nan=False).encode())>8*1024*1024: raise ValueError("Backup too large")
    source=doc.get("record")
    if not isinstance(source,dict): raise ValueError("Invalid backup")
    rid=uuid4().hex
    payload={"action":"create","id":rid,"name":source.get("name"),"birth":source.get("birth",""),"currency":source.get("currency","EUR")}
    mutate(data,module,payload,user,active_users,now)
    record=collection(data,module)[rid]
    groups=("events",) if module=="family" else ("entries","budgets","contracts","goals")
    for group in groups:
        rows=source.get(group,{})
        if not isinstance(rows,dict) or len(rows)>(10000 if group in ("events","entries") else 1000): raise ValueError("Invalid backup records")
        for key,row in rows.items():
            identifier(key)
            if not isinstance(row,dict) or row.get("id")!=key: raise ValueError("Invalid backup row")
            p={**row,"action":"add","revision":record["revision"]}
            if module=="family":
                running=row.get("end")==""
                p.update(profile_id=rid,running=running,end=row.get("end",""))
                mutate(data,module,{**p,"area":"event"},user,active_users,now)
                if running:
                    start=timestamp(row.get("start"))
                    if datetime.fromisoformat(start)>now: raise ValueError("Invalid running timer")
                    record["events"][key]["start"]=start
            elif group=="entries": mutate(data,module,{**p,"area":"entry","book_id":rid},user,active_users,now)
            else: mutate(data,module,{**p,"area":"plan","book_id":rid,"collection":group},user,active_users,now)
    return rid
