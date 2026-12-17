"""Local settings-only recovery history. Explicit allowlist; no credentials or private records."""
import hashlib
import hmac
import json
from datetime import datetime,timedelta,timezone
from copy import deepcopy
from uuid import uuid4
from .planner import clean_preferences

KEYS=("planned_time","actual_time","guide_done","vacation_mode","vacations","shopping_enabled","pantry_enabled","recipes_enabled","meals_enabled","maintenance_enabled","challenges_enabled","projects_enabled","rewards_enabled","holiday_region","holiday_school","holiday_public","ha_lists","wall_idle","wall_night","wall_tasks","wall_calendar","wall_meals","wall_shopping","wall_weather","wall_forecast","wall_empty_people")
DEFAULT_RETENTION=14
MAX_BYTES=128*1024

def retention(value):
    if type(value) is not int or not 2<=value<=60: raise ValueError("Retention must be 2–60 snapshots")
    return value

def select_settings(settings):
    checked=clean_preferences({k:deepcopy(v) for k,v in settings.items() if k in KEYS})
    return {k:checked[k] for k in KEYS if k in checked}

def digest(value):
    raw=json.dumps(value,ensure_ascii=False,sort_keys=True,separators=(",",":"),allow_nan=False).encode()
    if len(raw)>MAX_BYTES: raise ValueError("Settings snapshot too large")
    return hashlib.sha256(raw).hexdigest()

def validate(record):
    if not isinstance(record,dict) or set(record)!={"schema","id","created","settings","checksum"} or type(record["schema"]) is not int or record["schema"]!=1: raise ValueError("Invalid snapshot schema")
    rid=record["id"]
    if not isinstance(rid,str) or len(rid)!=32 or any(ch not in "0123456789abcdef" for ch in rid): raise ValueError("Invalid snapshot ID")
    created=datetime.fromisoformat(record["created"])
    if created.tzinfo is None: raise ValueError("Invalid snapshot date")
    values=record["settings"]
    if not isinstance(values,dict) or not set(values)<=set(KEYS) or select_settings(values)!=values: raise ValueError("Invalid settings fields")
    if not isinstance(record["checksum"],str) or not hmac.compare_digest(digest({k:v for k,v in record.items() if k!="checksum"}),record["checksum"]): raise ValueError("Snapshot checksum mismatch")
    return deepcopy(record)

def state(raw):
    if raw is None: return {"retention":DEFAULT_RETENTION,"snapshots":[]}
    if not isinstance(raw,dict) or set(raw)!={"retention","snapshots"}: raise ValueError("Invalid backup history")
    keep=retention(raw["retention"]); rows=raw["snapshots"]
    if not isinstance(rows,list) or len(rows)>keep: raise ValueError("Invalid backup history size")
    result=[validate(x) for x in rows]
    if len({x["id"] for x in result})!=len(result): raise ValueError("Duplicate snapshots")
    return {"retention":keep,"snapshots":sorted(result,key=lambda x:datetime.fromisoformat(x["created"]))}

def capture(history,settings,now,force=False):
    history=state(history)
    if now.tzinfo is None: raise ValueError("Timezone required")
    rows=history["snapshots"]
    if rows and not force and now-datetime.fromisoformat(rows[-1]["created"])<timedelta(hours=12): return history,False
    snapshot={"schema":1,"id":uuid4().hex,"created":now.astimezone(timezone.utc).isoformat(),"settings":select_settings(settings)}
    snapshot["checksum"]=digest(snapshot)
    history["snapshots"]=(rows+[snapshot])[-history["retention"]:]
    return history,True

def find(history,rid):
    row=next((x for x in state(history)["snapshots"] if x["id"]==rid),None)
    if row is None: raise ValueError("Snapshot not found")
    return row

def listing(history):
    current=state(history)
    return {"retention":current["retention"],"interval_hours":12,"snapshots":[{"id":x["id"],"created":x["created"]} for x in reversed(current["snapshots"])]}

def preview(settings,record):
    values=validate(record)["settings"]
    current=select_settings(settings)
    return [{"key":k,"before":deepcopy(current.get(k)),"after":deepcopy(v)} for k,v in values.items() if current.get(k)!=v]

def restored(settings,record):
    result=deepcopy(settings)
    result.update(validate(record)["settings"])
    return result

def layout_document(layout,owner,people):
    from .dashboard import clean_layout
    value={"format":"alltagshub-personal-layout","schema":1,"owner":owner,"layout":clean_layout(layout,people)}
    value["checksum"]=digest(value)
    return value

def validate_layout(document,owner,people):
    from .dashboard import clean_layout
    if not isinstance(document,dict) or set(document)!={"format","schema","owner","layout","checksum"} or document["format"]!="alltagshub-personal-layout" or type(document["schema"]) is not int or document["schema"]!=1 or document["owner"]!=owner:
        raise ValueError("Layout backup is not for this account")
    if not isinstance(document["checksum"],str) or not hmac.compare_digest(document["checksum"],digest({k:v for k,v in document.items() if k!="checksum"})):
        raise ValueError("Layout checksum mismatch")
    return clean_layout(document["layout"],people)
