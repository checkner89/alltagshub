"""Validated baby care, sleep and development logs. No medical interpretation."""
from datetime import datetime,timedelta
from .private_records import identifier, text, integer, timestamp, day, require, expected_revision

TIMER_TYPES={"breast_left","breast_right","sleep","pump"}
AMOUNT_TYPES={"bottle","pump"}
TASK_TYPES={"todo","homework"}
TITLE_TYPES=TASK_TYPES|{"exam","parent_meeting","school_event","care_appointment","family_event","lesson","regular_activity","holiday_care","absence"}
SCHOOL_TYPES={"grade","exam","homework","lesson"}
EVENT_TYPES=TIMER_TYPES|AMOUNT_TYPES|TITLE_TYPES|{"grade"}|{"supply","solid_food","diaper_wet","diaper_dirty","diaper_mixed","care","note","routine","weight","height","head","milestone","appointment","handover","caregiver","packing","feeding","walk"}
PET_TYPES={"feeding","walk","care_appointment","handover","caregiver","routine","note","todo","family_event","appointment","weight","absence"}
MEASUREMENTS={"weight":(1,100000),"height":(1,3000),"head":(1,1500)}
def change_baby(data,payload,user,now):
    profile=require(data.get("profiles",{}),payload.get("profile_id"),user)
    events=profile["events"]
    rid=identifier(payload.get("id"))
    action=payload.get("action")
    current=events.get(rid)
    pet=profile.get("profile_type")=="pet"
    if pet and user!=profile["owner"] and current and current["author"]!=user and action not in ("toggle_todo",):
        raise PermissionError("Caregivers can only edit their own entries")
    if action=="add" and current:
        if current["author"]==user: return False
        raise PermissionError("Record not accessible")
    if action=="stop" and current and current["kind"] in TIMER_TYPES and current["end"]: return False
    expected_revision(profile,payload)
    if action=="delete":
        if not current: raise ValueError("Unknown event")
        if payload.get("confirmation")!="DELETE": raise ValueError("Confirmation required")
        del events[rid]
    elif action in ("toggle_packing","toggle_todo"):
        if not current or current["kind"] not in ({"packing"} if action=="toggle_packing" else TASK_TYPES) or type(payload.get("done")) is not bool: raise ValueError("Invalid checklist item")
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
        if pet and kind not in PET_TYPES: raise ValueError("Invalid pet care event")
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
        if kind=="absence" and not (datetime.fromisoformat(start)<datetime.fromisoformat(end)<=datetime.fromisoformat(start)+timedelta(days=366)):
            raise ValueError("Absence requires an end within 366 days")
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
        if kind in TITLE_TYPES:
            event["title"]=text(payload.get("title"),120,True)
        if kind in SCHOOL_TYPES:
            event["subject"]=text(payload.get("subject",""),80,kind=="grade")
        if kind=="homework":
            planned=payload.get("study_day",current.get("study_day","") if current and current["kind"]==kind else "")
            if planned:
                planned=day(planned)
                if planned>datetime.fromisoformat(start).astimezone(now.tzinfo).date().isoformat(): raise ValueError("Study day after due date")
            elif planned!="": raise ValueError("Invalid study day")
            estimate=payload.get("study_minutes",current.get("study_minutes",0) if current and current["kind"]==kind else 0)
            event.update(study_day=planned,study_minutes=integer(estimate,0,480))
        if kind=="grade":
            event["grade"]=text(payload.get("grade"),24,True)
            event["title"]=text(payload.get("title",""),120)
        if kind=="packing" or kind in TASK_TYPES:
            done=payload.get("done",False)
            if type(done) is not bool: raise ValueError("Invalid checklist state")
            event["done"]=done
        pause=payload.get("school_break_pause",current.get("school_break_pause",False) if current and current["kind"]==kind=="lesson" else False)
        if type(pause) is not bool or (pause and kind!="lesson"): raise ValueError("Invalid school break preference")
        if kind=="lesson": event["school_break_pause"]=pause
        cancelled=payload.get("cancelled_dates",current.get("cancelled_dates",[]) if current and current["kind"]==kind=="lesson" else [])
        if not isinstance(cancelled,list) or len(cancelled)>100 or (cancelled and kind!="lesson"): raise ValueError("Invalid cancellation dates")
        if kind=="lesson": event["cancelled_dates"]=sorted(set(day(d) for d in cancelled))
        if kind in ("routine","lesson","regular_activity","holiday_care"):
            repeat=payload.get("repeat","none")
            if repeat not in ("none","daily","weekly","biweekly"): raise ValueError("Invalid repeat")
            event["repeat"]=repeat
            if kind in ("lesson","regular_activity","holiday_care") and (datetime.fromisoformat(end)-datetime.fromisoformat(start)).total_seconds()>31*86400: raise ValueError("Event duration limit")
            if kind in ("lesson","regular_activity","holiday_care") and repeat!="none" and datetime.fromisoformat(end)-datetime.fromisoformat(start)>=timedelta(days={"daily":1,"weekly":7,"biweekly":14}[repeat]): raise ValueError("Overlapping recurrence")
        if current==event: return False
        events[rid]=event
    else: raise ValueError("Unknown event action")
    profile["revision"]+=1
    return True
