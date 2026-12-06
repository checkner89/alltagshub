"""Validated baby care, sleep and development logs. No medical interpretation."""
from datetime import datetime
import re
from urllib.parse import urlsplit
from .private_records import identifier, text, integer, timestamp, require, expected_revision

TIMER_TYPES={"breast_left","breast_right","sleep","pump"}
AMOUNT_TYPES={"bottle","pump"}
TASK_TYPES={"todo","homework"}
TITLE_TYPES=TASK_TYPES|{"exam","parent_meeting","school_event","care_appointment","family_event","excursion"}
SCHOOL_TYPES={"grade","exam","homework"}
EVENT_TYPES=TIMER_TYPES|AMOUNT_TYPES|TITLE_TYPES|{"grade"}|{"supply","solid_food","diaper_wet","diaper_dirty","diaper_mixed","care","note","routine","weight","height","head","milestone","appointment","handover","caregiver","packing"}
MEASUREMENTS={"weight":(1,100000),"height":(1,3000),"head":(1,1500)}
ACTIVITIES={"walk","hike","cycle","visit","other"}

def excursion_route(value):
    """Only direct HTTPS Komoot routes; discard tracking parameters, never fetch."""
    value=text(value,500)
    if not value: return ""
    parsed=urlsplit(value)
    if parsed.scheme!="https" or parsed.netloc.lower() not in ("komoot.com","www.komoot.com","komoot.de","www.komoot.de") or not re.fullmatch(r"/(?:[a-z]{2}(?:-[a-z]{2})?/)?(?:tour|smarttour)/[0-9]+/?",parsed.path):
        raise ValueError("Invalid Komoot tour link")
    return "https://"+parsed.netloc.lower()+parsed.path.rstrip("/")

def excursion_fields(payload,current):
    activity=payload.get("activity","other")
    if activity not in ACTIVITIES: raise ValueError("Invalid excursion activity")
    source=payload.get("packing",[])
    if not isinstance(source,list) or len(source)>30: raise ValueError("Invalid packing list")
    prior={x["name"]:x["done"] for x in (current or {}).get("packing",[])}
    packing=[];seen=set()
    for item in source:
        if not isinstance(item,dict): raise ValueError("Invalid packing item")
        name=text(item.get("name"),120,True)
        done=item.get("done",False)
        if type(done) is not bool or name.casefold() in seen: raise ValueError("Invalid packing item")
        seen.add(name.casefold())
        packing.append({"name":name,"done":prior.get(name,False) if current else done})
    route=payload.get("route_preview")
    if route is not None:
        if not isinstance(route,dict): raise ValueError("Invalid route preview")
        distance=integer(route.get("distance_m"),0,20000000)
        ascent=route.get("ascent_m")
        if ascent is not None: ascent=integer(ascent,0,1000000)
        points=route.get("points")
        if not isinstance(points,list) or not 2<=len(points)<=200: raise ValueError("Invalid route shape")
        points=[[integer(p[0],0,1000),integer(p[1],0,1000)] for p in points if isinstance(p,list) and len(p)==2]
        if len(points)!=len(route["points"]): raise ValueError("Invalid route point")
        route={"distance_m":distance,"ascent_m":ascent,"points":points}
        if "breaks" in payload["route_preview"]:
            breaks=payload["route_preview"]["breaks"]
            if not isinstance(breaks,list) or len(breaks)>199: raise ValueError("Invalid route segments")
            breaks=[integer(x,1,len(points)-1) for x in breaks]
            if breaks!=sorted(set(breaks)): raise ValueError("Invalid route segment order")
            route["breaks"]=breaks
    return {"activity":activity,"place":text(payload.get("place",""),200),"route_url":excursion_route(payload.get("route_url","")),"packing":packing,"route_preview":route}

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
    elif action=="toggle_excursion_packing":
        if not current or current["kind"]!="excursion" or type(payload.get("done")) is not bool: raise ValueError("Invalid packing action")
        index=integer(payload.get("index"),0,29)
        if index>=len(current["packing"]): raise ValueError("Unknown packing item")
        item=current["packing"][index]
        if item["done"]==payload["done"]: return False
        item["done"]=payload["done"]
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
        if kind in TITLE_TYPES:
            event["title"]=text(payload.get("title"),120,True)
        if kind=="excursion":
            event.update(excursion_fields(payload,current if current and current["kind"]=="excursion" else None))
        if kind in SCHOOL_TYPES:
            event["subject"]=text(payload.get("subject"),80,kind=="grade")
        if kind=="grade":
            event["grade"]=text(payload.get("grade"),24,True)
            event["title"]=text(payload.get("title",""),120)
        if kind=="packing" or kind in TASK_TYPES:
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
