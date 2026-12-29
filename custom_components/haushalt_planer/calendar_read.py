"""Bounded read-only aggregation of authorized native HA calendars."""
from datetime import date,datetime
from .meals import clean_calendar_entity

MAX_CALENDAR_SOURCES=20
MAX_CALENDAR_EVENTS=250

def clean_calendar_ids(value):
    if not isinstance(value,list) or not 1<=len(value)<=MAX_CALENDAR_SOURCES:
        raise ValueError("Select one to twenty calendars.")
    ids=[clean_calendar_entity(x) for x in value]
    if not all(ids) or len(set(ids))!=len(ids):
        raise ValueError("Invalid calendar selection.")
    return ids

def clean_days(value):
    """How many days to read. A week unless the wall calendar asks for up to six."""
    if value is None: return 7
    if type(value) is not int or not 1<=value<=42: raise ValueError("Choose one to 42 days.")
    return value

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

def event_visibility(private,visibility):
    """Only mark explicit provider metadata. An absent flag is not consent."""
    if private is True or visibility in ('private','confidential'):return {'private':True}
    if private is False or visibility in ('public','shared'):return {'private':False}
    return {}

def calendar_events(response,entity,*,allow_instant=False):
    if not isinstance(response,dict):
        raise ValueError("Calendar response is invalid.")
    rows=response.get(entity,{}).get("events") if isinstance(response.get(entity),dict) else None
    if not isinstance(rows,list):
        raise ValueError("Calendar events are unavailable.")
    out=[]
    for row in rows[:MAX_CALENDAR_EVENTS]:
        if not isinstance(row,dict): continue
        start,end=event_date(row.get("start")),event_date(row.get("end"))
        if not start or not end: continue
        if (len(start)==10)!=(len(end)==10): continue
        if len(start)==10:
            if date.fromisoformat(end)<=date.fromisoformat(start): continue
        elif datetime.fromisoformat(end)<datetime.fromisoformat(start) or (not allow_instant and datetime.fromisoformat(end)==datetime.fromisoformat(start)): continue
        summary=row.get("summary","")
        out.append({**event_visibility(row.get("private"),row.get("visibility")),"calendar":entity,"start":start,"end":end,"summary":summary[:250] if isinstance(summary,str) else ""})
    return out


class CalendarReadSlots:
    """Fail fast instead of queueing unbounded native calendar requests.

    Used only on the HA event loop. A family often shares one account on the tablet and
    the phone, and turning pages quickly starts the next week before the last one is here:
    three in-flight requests per account, at most eight across the integration.
    """
    def __init__(self, limit=8, each=3):
        self.limit=limit; self.each=each
        self.active=[]

    def acquire(self, user_id):
        if not user_id or self.active.count(user_id)>=self.each or len(self.active)>=self.limit:
            return False
        self.active.append(user_id)
        return True

    def release(self, user_id):
        if user_id in self.active: self.active.remove(user_id)
