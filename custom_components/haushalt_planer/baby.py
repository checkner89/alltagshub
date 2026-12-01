"""Validated baby care, sleep and development logs. No medical interpretation."""
from datetime import datetime
from .private_records import identifier, text, integer, timestamp, require, expected_revision

TIMER_TYPES={"breast_left","breast_right","sleep","pump"}
AMOUNT_TYPES={"bottle","pump"}
EVENT_TYPES=TIMER_TYPES|AMOUNT_TYPES|{"supply","solid_food","diaper_wet","diaper_dirty","diaper_mixed","care","note","routine","weight","height","head","milestone","appointment","handover","caregiver","packing"}
MEASUREMENTS={"weight":(1,100000),"height":(1,3000),"head":(1,1500)}
def change_baby(data,payload,user,now):
    profile=require(data.get("profiles",{}),payload.get("profile_id"),user)
    events=profile["events"]
    rid=identifier(payload.get("id"))
    action=payload.get("action")
    current=events.get(rid)
    if action=="add" and current:
        if current["author"]==user: return False
        raise PermissionError("Record not accessible")
    if action=="stop" and current and current["kind"] in TIMER_TYPES and current["end"]: return False
    expected_revision(profile,payload)
    if action=="delete":
        if not current: raise ValueError("Unknown event")
        if payload.get("confirmation")!="DELETE": raise ValueError("Confirmation required")
        del events[rid]
    elif action=="toggle_packing":
        if not current or current["kind"]!="packing" or type(payload.get("done")) is not bool: raise ValueError("Invalid checklist item")
        if current.get("done",False)==payload["done"]: return False
        current["done"]=payload["done"]
    elif action=="stop":
        if not current or current["kind"] not in TIMER_TYPES: raise ValueError("Unknown timer")
        if current["end"]: return False
        end=timestamp(now.isoformat())
        if datetime.fromisoformat(end)<datetime.fromisoformat(current["start"]): raise ValueError("End before start")
        current["end"]=end
    elif action in ("add","edit"):
        if action=="edit" and not current: raise ValueError("Unknown event")
        if action=="add" and len(events)>=10000: raise ValueError("Event limit")
        kind=payload.get("kind")
        if kind not in EVENT_TYPES: raise ValueError("Unknown event type")
        start=timestamp(payload.get("start",now.isoformat()))
        end=payload.get("end","")
        running=payload.get("running",False)
        if type(running) is not bool: raise ValueError("Invalid running flag")
        if running:
            if kind not in TIMER_TYPES or end: raise ValueError("Invalid timer")
            if any(v["id"]!=rid and (v["kind"]==kind or {v["kind"],kind}<={"breast_left","breast_right"}) and not v["end"] for v in events.values()): raise ValueError("Timer already running")
            if action=="add": start=timestamp(now.isoformat())
        else:
            end=timestamp(end) if end else start
            if datetime.fromisoformat(end)<datetime.fromisoformat(start): raise ValueError("End before start")
        amount=payload.get("amount")
        if kind in AMOUNT_TYPES:
            if amount is not None: amount=integer(amount,0,5000)
            elif kind=="bottle": raise ValueError("Amount required")
        elif kind in MEASUREMENTS:
            amount=integer(amount,*MEASUREMENTS[kind])
        elif kind=="supply":
            amount=integer(amount,0,100000)
        elif amount is not None: raise ValueError("Unexpected amount")
        event={"id":rid,"kind":kind,"start":start,"end":end,"amount":amount,"note":text(payload.get("note",""),2000),"author":current["author"] if current else user}
        if kind=="packing":
            done=payload.get("done",False)
            if type(done) is not bool: raise ValueError("Invalid checklist state")
            event["done"]=done
        if kind=="routine":
            repeat=payload.get("repeat","none")
            if repeat not in ("none","daily","weekly"): raise ValueError("Invalid repeat")
            event["repeat"]=repeat
        if current==event: return False
        events[rid]=event
    else: raise ValueError("Unknown event action")
    profile["revision"]+=1
    return True
