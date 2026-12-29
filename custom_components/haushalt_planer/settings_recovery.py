"""Local settings-only recovery history. Explicit allowlist; no credentials or private records."""
import hashlib
import hmac
import json
from datetime import datetime,timedelta,timezone
from copy import deepcopy
from uuid import uuid4
from .planner import WALL_EXTRA_SWITCHES,clean_preferences

KEYS=("currency","units","progress_mode","progress_ha","progress_missions","progress_badges","progress_seasons","season_ids","progress_compare","level_step","level_growth","xp_weighted","xp_pool","xp_priority","xp_substitute","xp_difficulty","xp_responsibility","streak_enabled","streak_target","streak_frequency","weekly_bonus","series_bonus","series_bonus_every","level_titles","planned_time","actual_time","guide_done","seasonal_greetings","vacation_mode","vacations","shopping_enabled","pantry_enabled","recipes_enabled","meals_enabled","meal_breakfast","maintenance_enabled","challenges_enabled","projects_enabled","rewards_enabled","holiday_region","holiday_school","holiday_public","ha_lists","wall_idle","wall_night","wall_tasks","wall_calendar","wall_meals","wall_shopping","wall_weather","wall_forecast","wall_clock","wall_date","wall_season","wall_empty_people","wall_profile_switch",*WALL_EXTRA_SWITCHES)
# 0.92.1 refuses a whole history with a name it does not know. wall_tick and wall_keyboard therefore stay out:
# restoring leaves them as they are.
WALL_KEYS=("wall_layout","wall_background","wall_calendar_view","wall_profiles","wall_accessibility")
DEFAULT_RETENTION=14
MAX_BYTES=128*1024

def retention(value):
    if type(value) is not int or not 2<=value<=60: raise ValueError("Retention must be 2–60 snapshots")
    return value

def select_settings(settings):
    checked=clean_preferences({k:deepcopy(v) for k,v in settings.items() if k in KEYS+WALL_KEYS})
    result={k:checked[k] for k in KEYS if k in checked}
    if "wall_profiles" in settings:
        profiles=[]
        for row in checked["wall_profiles"]:
            safe={k:deepcopy(v) for k,v in row.items() if k!="experience"}
            if "experience" in row:
                safe["experience"]={**row["experience"],"mode":"clock","source":"","actions":[]}
            profiles.append(safe)
        result["wall_profiles"]=profiles
    for key in ("wall_layout","wall_background","wall_calendar_view"):
        if key in settings: result[key]=checked[key]
    if "wall_accessibility" in settings: result["wall_accessibility"]=checked["wall_accessibility"]
    return result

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
    if not isinstance(values,dict): raise ValueError("Invalid settings fields")
    if not isinstance(record["checksum"],str) or not hmac.compare_digest(digest({k:v for k,v in record.items() if k!="checksum"}),record["checksum"]): raise ValueError("Snapshot checksum mismatch")
    # An older version may have stored a value in a form that is normalised differently today.
    # A newer version may have stored settings that do not exist here yet, after going back to this one.
    # The checksum above proves the snapshot is untouched, so migrate it instead of dropping the whole history.
    current={k:v for k,v in select_settings(values).items() if k in values}
    if current==values: return deepcopy(record)
    migrated={**deepcopy(record),"settings":current}
    migrated["checksum"]=digest({k:v for k,v in migrated.items() if k!="checksum"})
    return migrated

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
    values=validate(record)["settings"]
    if "wall_profiles" in values:
        existing={p["id"]:p for p in settings.get("wall_profiles",[])}
        for row in values["wall_profiles"]:
            previous=existing.get(row["id"],{})
            if "experience" in previous:
                row["experience"]={**row.get("experience",previous["experience"]),"mode":previous["experience"]["mode"],"source":previous["experience"]["source"],"actions":deepcopy(previous["experience"]["actions"])}
    result.update(values)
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

def layout_history(raw):
    if raw is None: return {}
    if not isinstance(raw,dict) or len(raw)>1000: raise ValueError("Invalid layout history")
    digest_limit(raw)
    for owner,rows in raw.items():
        if not isinstance(owner,str) or not owner or len(owner)>128 or not isinstance(rows,list) or len(rows)>14: raise ValueError("Invalid layout history")
        seen=set()
        for row in rows:
            if not isinstance(row,dict) or set(row)!={"id","created","document"}: raise ValueError("Invalid layout snapshot")
            if not isinstance(row["id"],str) or len(row["id"])!=32 or any(ch not in "0123456789abcdef" for ch in row["id"]) or row["id"] in seen or datetime.fromisoformat(row["created"]).tzinfo is None: raise ValueError("Invalid layout snapshot")
            seen.add(row["id"])
            doc=row["document"]
            if not isinstance(doc,dict) or doc.get("owner")!=owner or doc.get("format")!="alltagshub-personal-layout" or doc.get("schema")!=1 or not isinstance(doc.get("checksum"),str) or not hmac.compare_digest(doc["checksum"],digest({k:v for k,v in doc.items() if k!="checksum"})): raise ValueError("Invalid layout snapshot")
    return deepcopy(raw)

def digest_limit(history):
    if len(json.dumps(history,ensure_ascii=False,allow_nan=False).encode())>16*1024*1024: raise ValueError("Layout history storage limit reached")

def capture_layout(history,owner,layout,people,now,force=False):
    history=layout_history(history)
    rows=history.get(owner,[])
    if rows and not force and now-datetime.fromisoformat(rows[-1]["created"])<timedelta(hours=12): return history,False
    document=layout_document(layout,owner,people)
    history[owner]=(rows+[{"id":uuid4().hex,"created":now.astimezone(timezone.utc).isoformat(),"document":document}])[-14:]
    digest_limit(history)
    return history,True

def find_layout(history,owner,rid):
    row=next((x for x in history.get(owner,[]) if x["id"]==rid),None)
    if row is None: raise ValueError("Personal snapshot not found")
    return deepcopy(row["document"])
