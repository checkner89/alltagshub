"""Opt-in preparation tasks for an explicitly selected shared collection calendar."""
from datetime import date,datetime,timedelta
from hashlib import sha256
from .meals import clean_calendar_entity
from .planner import configure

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

def collection_tasks(data,events,cfg,today,tz):
    """Deduplicate by selected source, local pickup date and title. Never remove tasks."""
    if not cfg.get("enabled"): return 0
    existing={t["id"] for t in data["tasks"]}
    existing.update(row["task"] for rows in data["weeks"].values() for row in rows)
    # The receipt protects deliberately deleted generated tasks against re-creation.
    raw=data.get("collection_seen",{})
    cutoff=(today-timedelta(days=90)).isoformat()
    seen={k:v for k,v in raw.items() if isinstance(k,str) and isinstance(v,str) and v>=cutoff} if isinstance(raw,dict) else {}
    new=[]
    for event in events[:250]:
        if event.get("calendar")!=cfg["calendar"]: continue
        try:
            start=event["start"]
            day=date.fromisoformat(start) if len(start)==10 else datetime.fromisoformat(start).astimezone(tz).date()
        except (ValueError,TypeError,KeyError): continue
        if not today<=day<=today+timedelta(days=14): continue
        summary=event.get("summary","").strip()
        if not summary: continue
        identity="collection-"+sha256((cfg["calendar"]+"\0"+day.isoformat()+"\0"+summary).encode()).hexdigest()[:32]
        if identity in existing or identity in seen: continue
        if len(data["tasks"])+len(new)>=100 or len(seen)>=1000: break
        due=max(today,day-timedelta(days=cfg["lead_days"]))
        de=cfg["language"]=="de"
        new.append({"id":identity,"name":(("Müll bereitstellen: " if de else "Prepare waste: ")+summary)[:100],"description":("Abholtermin: " if de else "Collection date: ")+day.isoformat(),"planned":True,"mode":"once","due_date":due.isoformat(),"minutes":cfg["minutes"],"fixed":"","priority":"normal","checklist":[]})
        seen[identity]=day.isoformat();existing.add(identity)
    if new:
        configure(data,data["people"],data["tasks"]+new,today)
        data["collection_seen"]=seen
    return len(new)
