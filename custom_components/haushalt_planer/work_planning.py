"""Shared household task planning. All mutations operate on an unpublished copy."""
import base64
from datetime import date, timedelta
from uuid import uuid4

from . import planner
from .access_policy import can_change
from .availability import find_slot
from .private_records import text, integer, day


def selected(rows, key):
    row=next((x for x in rows if x["id"]==key),None)
    if row is None: raise ValueError("Missing or stale selection")
    return row


def attachment(payload):
    name = text(payload.get("name"), 120, True)
    raw = text(payload.get("data"), 700000, True)
    content = base64.b64decode(raw, validate=True)
    signatures = {"image/png": b"\x89PNG\r\n\x1a\n", "image/jpeg": b"\xff\xd8\xff", "application/pdf": b"%PDF-"}
    mime = payload.get("mime")
    if mime not in signatures or not content.startswith(signatures[mime]) or len(content) > 512*1024:
        raise ValueError("Invalid attachment")
    suffix = {"image/png":".png", "image/jpeg":".jpg", "application/pdf":".pdf"}[mime]
    if any(c in name for c in "/\\\r\n\0"):
        raise ValueError("Invalid name")
    return {"id":uuid4().hex,"mime":mime,"data":raw,"name":name if name.lower().endswith(suffix) else name+suffix}


def occurrences(data):
    return {r['id']:r for week in data['weeks'].values() for r in week
            if not r.get('backlog_archived') and not r.get('skipped')}


def can_review(data, row, uid, person, admin):
    req = data.get('review_requests', {}).get(row['id'])
    if not req or not row.get('review_pending') or req['actor'] == uid:
        return False
    return bool(admin or (person and req['reviewer'] == person))


def overview(data, now, uid, person, admin, profile=None):
    today = now.date()
    tasks = {t["id"]: t for t in data["tasks"]}
    start = planner.monday(today)
    rows = []
    for r in occurrences(data).values():
        t = tasks.get(r["task"], {})
        if not t and not r.get("one_time"):
            continue
        if not (start.isoformat() <= r["date"] < (start+timedelta(days=7)).isoformat() or
                r.get("review_pending") or (not r["done"] and r["date"]<today.isoformat())):
            continue
        item = {key:r[key] for key in ("id","task","name","date","minutes","person","person_name","done",
            "slot","slot_unavailable","assignment_reason","manual","allocation_info","review_pending","review_returned","done_by","done_by_name") if key in r}
        item["window"] = t.get("window", [])
        item["reason"] = ("manual" if r.get("manual") else r.get("assignment_reason") or
                          ("fixed" if t.get("fixed") else "fair") if r.get("person") else "unassigned")
        item["can_edit"] = can_change(profile or {"role":"member","others":admin},"toggle",person,r)
        item["can_review"] = can_review(data,r,uid,person,admin)
        if item["can_review"] and data.get("review_requests",{}).get(r["id"],{}).get("proof"): item["proof"] = data["review_requests"][r["id"]]["proof"]
        if t.get("photo_proof"): item["photo_proof"] = True
        item["files"] = [{"name":x["name"],"id":x["id"]} for x in data.get("work_files",{}).get(r["id"],[])]
        rows.append(item)
    # Show the previous, current and next week. Preview rows are not materialized.
    edges = []
    if any(t.get("depends_on") for t in tasks.values()):
        for offset in (-1,0,1):
            week = start+timedelta(weeks=offset)
            source = planner.generate(data,week) if offset==1 else data["weeks"].get(week.isoformat(),[])
            for r in source:
                for dep in tasks.get(r["task"],{}).get("depends_on",[]):
                    prior = max((x for x in source if x["task"]==dep and x["date"]<=r["date"] and not x.get("backlog_archived")),
                                key=lambda x:x["date"],default=None)
                    if not prior: continue
                    edges.append({"date":r["date"],"name":r["name"],"before":tasks.get(dep,{}).get("name",dep),
                        "due":prior["date"], "ready":bool(prior["done"] or prior.get("skipped")),
                        "preview":offset==1})
    return {"revision":data["revision"],"today":today.isoformat(),"rows":sorted(rows,key=lambda x:(x["date"],x["name"])),
            "edges":sorted(edges,key=lambda x:x["date"]), "bundles":data.get("work_bundles",[]),
            "links":[v for v in data.get("work_links",[]) if v["user"]==uid]}


def add_inbox(data, entries, due, today):
    due=day(due)
    if due<today.isoformat() or due>(today+timedelta(days=6-today.weekday())).isoformat():
        raise ValueError("Choose this week")
    tasks=[]
    for entry in entries:
        tasks.append({"id":uuid4().hex,"planned":True,"mode":"once","allocation":"pool","due_date":due,
                      "name":text(entry.get("name"),100,True),"minutes":integer(entry.get("minutes",15),1,480),
                      "checklist":planner.clean_checklist(entry.get("checklist",[])),
                      "description":text(entry.get("description",""),4000),"window":entry.get("window",[]),
                      "reviewer":entry.get("reviewer","")})
    planner.configure(data,data["people"],data["tasks"]+tasks,today)
    return [t["id"] for t in tasks]


def apply(data, p, now, uid, person, profile, unlocked):
    if type(p.get("revision")) is not int or p["revision"]!=data["revision"]:
        raise ValueError("Refresh before editing")
    op=p.get("op")
    today=now.date()
    admin=profile["role"]=="admin"
    if op=="inbox":
        add_inbox(data,[{"name":p.get("name"),"minutes":p.get("minutes",15)}],p.get("date"),today)
        return
    if op in ("use_bundle","remove_bundle"):
        bundle=selected(data.get("work_bundles",[]),p.get("bundle"))
        if op=="remove_bundle":
            if not unlocked: raise PermissionError()
            data["work_bundles"].remove(bundle)
        else:
            add_inbox(data,bundle["items"],p.get("date"),today)
        return
    ids=p.get("ids")
    if not isinstance(ids,list) or not 1<=len(ids)<=40 or any(not isinstance(i,str) for i in ids) or len(set(ids))!=len(ids):
        raise ValueError("Invalid selection")
    lookup=occurrences(data)
    rows=[lookup[i] for i in ids]
    tasks={t["id"]:t for t in data["tasks"]}
    if op=="bundle":
        bundles=data.setdefault("work_bundles",[])
        if len(bundles)>=50: raise ValueError("Bundle limit")
        items=[{k:v for k,v in tasks[r["task"]].items() if k in ("name","minutes","checklist","description","reviewer","window")} for r in rows]
        if any(not x['minutes'] for x in items): raise ValueError("Choose household tasks")
        bundles.append({"id":uuid4().hex,"name":text(p.get("name"),80,True),"items":items})
        return
    for r in rows:
        t=tasks.get(r["task"],{})
        if not t and not r.get("one_time"): raise ValueError("Missing task")
        allowed=can_change(profile,"toggle",person,r)
        if op in ("approve","return"):
            if not can_review(data,r,uid,person,admin): raise PermissionError()
            if op=="approve":
                if planner.dependency_blockers(data,r): raise ValueError("Blocked")
                planner.toggle_done(r,True,now,data)
                r["completion_source"]="review"
            else:
                r["review_returned"]=True
                r.pop("done_by",None); r.pop("done_by_name",None)
            r.pop("review_pending",None)
            data["review_requests"].pop(r["id"])
        elif op in ("complete","reopen"):
            if not allowed or r.get("review_pending"): raise PermissionError()
            planner.complete_checked(data,r,op=="complete",now,uid,p.get("proof") if len(rows)==1 else None)
        elif op in ("claim","assign"):
            target=person if op=="claim" else p.get("person")
            if r["done"] or r.get("review_pending") or (op=="claim" and (r.get("person") or not person)) or (op=="assign" and not unlocked):
                raise PermissionError()
            who=selected(planner.effective_people(data),target)
            if not r["minutes"] or not planner.eligible_for(t,who,date.fromisoformat(r["date"]),True):
                raise ValueError("Unavailable")
            week=data["weeks"][planner.monday(date.fromisoformat(r["date"])).isoformat()]
            other=[x for x in week if x["id"]!=r["id"] and not x.get("skipped")]
            if who.get("budget") and sum(x["minutes"] for x in other if x.get("person")==target)+r["minutes"]>who["budget"]:
                raise ValueError("Budget exceeded")
            slot=find_slot(data,t,who,r["date"],other)
            if slot is None: raise ValueError("Window unavailable")
            for key in ("slot_unavailable","slot","allocation_info"): r.pop(key,None)
            r.update(person=target,person_name=who["name"],manual=True,**slot)
        elif op in ("attach","detach"):
            if not allowed or len(rows)!=1: raise PermissionError()
            files=data.setdefault("work_files",{}).setdefault(r["id"],[])
            if op=="attach":
                if len(files)>=4 or sum(len(group) for group in data["work_files"].values())>=40: raise ValueError("Attachment limit")
                files.append(attachment(p))
            else:
                files.remove(selected(files,p.get("file_id")))
        else:
            raise ValueError("Invalid operation")
    planner.ensure_after(data,today)


def remote_rows(response, entity):
    """Only stable HA IDs can be paired. Never guess based on a title."""
    items=response[entity]["items"]
    if not isinstance(items,list) or len(items)>2000: raise ValueError("Invalid response")
    rows={}
    for x in items:
        if not x.get("uid") or x.get("status") not in ("completed","needs_action"): continue
        key=text(x["uid"],512,True)
        if key in rows: raise ValueError("Duplicate UID")
        rows[key]={"uid":key,"name":text(x["summary"],500,True),"done":x["status"]=="completed"}
    return rows


def reconcile(data,p,remote,now,uid,person,profile):
    """Return one outbound change or apply the corresponding inbound status."""
    if type(p.get("revision")) is not int or p.get("revision")!=data["revision"]: raise ValueError("Stale list")
    entity=p["entity"]
    if not isinstance(entity,str) or not isinstance(remote.get("uid"),str): raise ValueError("Invalid link")
    links=data.setdefault("work_links",[])
    link=next((x for x in links if x["user"]==uid and x["entity"]==entity and x["uid"]==remote["uid"]),None)
    if p.get("op")=="unlink":
        if not link: raise ValueError("Missing link")
        links.remove(link)
        return None
    if remote["done"] is not p.get("seen") or remote["name"]!=p.get("summary"): raise ValueError("External item changed")
    if link and p.get("op")=="import": raise ValueError("Already linked")
    if not link:
        if len(links)>=500: raise ValueError("Link limit")
        if p.get("op")=="import":
            if remote["done"]: raise ValueError("Choose an open item")
            task=add_inbox(data,[{"name":remote["name"]}],now.date().isoformat(),now.date())[0]
            key=next(r["id"] for r in occurrences(data).values() if r["task"]==task)
        else:
            key=p["id"]
        if any(x["id"]==key and x["user"]==uid for x in links): raise ValueError("Already linked")
        link={"user":uid,"entity":entity,"uid":remote["uid"],"id":key}
        links.append(link)
    row=occurrences(data)[link["id"]]
    if not can_change(profile,"toggle",person,row) and p.get("op")!="import": raise PermissionError()
    if row.get("review_pending"): raise ValueError("Review pending")
    direction=p.get("op")
    if direction=="sync":
        if "base" not in link: raise ValueError("Choose initial direction")
        direction="pull" if remote["done"]!=link["base"] else "push"
    if direction not in ("import","pull","push"): raise ValueError("Choose direction")
    if direction=="pull" and remote["done"]!=row["done"]:
        planner.complete_checked(data,row,remote["done"],now,uid)
        planner.ensure_after(data,now.date())
    link["base"]=remote["done"] if row.get("review_pending") else row["done"]
    if direction=="push" and remote["done"]!=row["done"]:
        return {"entity_id":entity,"item":remote["uid"],"status":"completed" if row["done"] else "needs_action"}
    return None
