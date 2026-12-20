"""Opt-in preparation tasks for an explicitly selected shared collection calendar."""
from datetime import date,datetime,timedelta
from hashlib import sha256
import re
from .meals import clean_calendar_entity
from .planner import MAX_TASKS, closed, configure

_TRAILING_DATE=re.compile(r"\s*(?:[-,:(]\s*)?(?:(?:am|on|vom|ab)\s+)?(?:\d{1,2}\.\s?\d{1,2}\.(?:\s?\d{2,4})?|\d{4}-\d{2}-\d{2}|\d{1,2}/\d{1,2}/\d{2,4})\)?\s*$",re.IGNORECASE)

def collection_title(summary):
    """Drop a trailing pickup date from the source title; the task shows the date itself."""
    title=_TRAILING_DATE.sub("",summary).strip(" -,:")
    return title or summary

def clean_collection(value,owner):
    if not isinstance(value,dict) or not isinstance(owner,str) or not owner:
        raise ValueError("Invalid collection settings.")
    enabled=value.get("enabled",False)
    lead=value.get("lead_days",1)
    minutes=value.get("minutes",5)
    language=value.get("language","de")
    calendar=clean_calendar_entity(value.get("calendar",""))
    if type(enabled) is not bool or type(lead) is not int or not 0<=lead<=2 or type(minutes) is not int or not 1<=minutes<=60 or language not in ("de","en") or enabled and not calendar:
        raise ValueError("Invalid collection settings.")
    if enabled and value.get("confirmation") is not True:
        raise ValueError("Confirm that event titles become shared tasks.")
    return {"enabled":enabled,"calendar":calendar,"lead_days":lead,"minutes":minutes,"language":language,"owner":owner}

def collection_view(data):
    raw=data.get("settings",{}).get("collection",{})
    return {"enabled":raw.get("enabled",False),"calendar":raw.get("calendar",""),"lead_days":raw.get("lead_days",1),"minutes":raw.get("minutes",5),"language":raw.get("language","de")}

def collection_plan(data,events,cfg,today,tz):
    """Read-only plan, with an explicit reason for every matching pickup."""
    existing={t["id"] for t in data["tasks"]}
    existing.update(row["task"] for rows in data["weeks"].values() for row in rows)
    raw=data.get("collection_seen",{})
    cutoff=(today-timedelta(days=90)).isoformat()
    seen={k:v for k,v in raw.items() if isinstance(k,str) and isinstance(v,str) and v>=cutoff} if isinstance(raw,dict) else {}
    new=[]; preview=[]; unique=set()
    for event in events[:250]:
        if event.get("calendar")!=cfg["calendar"]: continue
        try:
            start=event["start"]
            day=date.fromisoformat(start) if len(start)==10 else datetime.fromisoformat(start).astimezone(tz).date()
        except (ValueError,TypeError,KeyError): continue
        if not today<=day<=today+timedelta(days=14): continue
        summary=event.get("summary","")
        if not isinstance(summary,str) or not summary.strip(): continue
        summary=summary.strip()
        identity="collection-"+sha256((cfg["calendar"]+"\0"+day.isoformat()+"\0"+summary).encode()).hexdigest()[:32]
        if identity in unique: continue
        unique.add(identity)
        due=max(today,day-timedelta(days=cfg["lead_days"]))
        status="existing" if identity in existing or identity in seen else "limit" if len(data["tasks"])+len(new)>=MAX_TASKS or len(seen)>=1000 else "new"
        preview.append({"title":summary[:250],"date":day.isoformat(),"due":due.isoformat(),"status":status})
        if status!="new": continue
        de=cfg["language"]=="de"
        new.append({"id":identity,"name":(("Müll bereitstellen: " if de else "Prepare waste: ")+collection_title(summary))[:100],"description":("Abholtermin: " if de else "Collection date: ")+day.strftime("%d.%m.%Y"),"planned":True,"mode":"once","due_date":due.isoformat(),"minutes":cfg["minutes"],"fixed":"","priority":"normal","checklist":[]})
        seen[identity]=day.isoformat();existing.add(identity)
    preview.sort(key=lambda row:(row["date"],row["title"]))
    return new,seen,preview

def collection_tasks(data,events,cfg,today,tz):
    """Deduplicate by selected source, local pickup date and title. Never remove tasks."""
    if not cfg.get("enabled"): return 0
    new,seen,_=collection_plan(data,events,cfg,today,tz)
    if new:
        configure(data,data["people"],data["tasks"]+new,today)
        data["collection_seen"]=seen
    return len(new)

PRUNE_AFTER_DAYS=30

def collection_prune(data,today):
    """Remove finished pickup tasks once their date is more than 30 days past.

    Only automatic pickup tasks (id prefix ``collection-``, mode ``once``) qualify,
    and only when no open occurrence within the last 30 days or later is left. Finished occurrences stay in the
    weekly history, so calendar and statistics keep them.
    """
    cutoff=(today-timedelta(days=PRUNE_AFTER_DAYS)).isoformat()
    open_tasks={row["task"] for rows in data.get("weeks",{}).values() for row in rows if not closed(row) and str(row.get("date",""))>=cutoff}
    keep=[];removed=0
    for task in data["tasks"]:
        if str(task.get("id","")).startswith("collection-") and task.get("mode")=="once" and str(task.get("due_date",""))<cutoff and task["id"] not in open_tasks:
            removed+=1
        else:
            keep.append(task)
    if removed:
        configure(data,data["people"],keep,today)
    return removed
