"""Bounded read-only aggregation of authorized native HA calendars."""
from datetime import date,datetime
from .meals import clean_calendar_entity

def clean_calendar_ids(value):
    if not isinstance(value,list) or not 1<=len(value)<=5:
        raise ValueError("Select one to five calendars.")
    ids=[clean_calendar_entity(x) for x in value]
    if not all(ids) or len(set(ids))!=len(ids):
        raise ValueError("Invalid calendar selection.")
    return ids

def event_date(value):
    if isinstance(value,dict):
        value=value.get("dateTime") or value.get("date")
    if isinstance(value,(date,datetime)):
        value=value.isoformat()
    if not isinstance(value,str) or len(value)>64:
        return None
    try:
        if len(value)==10:
            return date.fromisoformat(value).isoformat()
        d=datetime.fromisoformat(value.replace("Z","+00:00"))
        return d.isoformat() if d.tzinfo is not None else None
    except ValueError:
        return None

def calendar_events(response,entity):
    if not isinstance(response,dict):
        raise ValueError("Calendar response is invalid.")
    rows=response.get(entity,{}).get("events") if isinstance(response.get(entity),dict) else None
    if not isinstance(rows,list):
        raise ValueError("Calendar events are unavailable.")
    out=[]
    for row in rows[:250]:
        if not isinstance(row,dict): continue
        start,end=event_date(row.get("start")),event_date(row.get("end"))
        if not start or not end: continue
        if (len(start)==10)!=(len(end)==10): continue
        if len(start)==10:
            if date.fromisoformat(end)<=date.fromisoformat(start): continue
        elif datetime.fromisoformat(end)<=datetime.fromisoformat(start): continue
        summary=row.get("summary","")
        out.append({"calendar":entity,"start":start,"end":end,"summary":summary[:250] if isinstance(summary,str) else ""})
    return out
