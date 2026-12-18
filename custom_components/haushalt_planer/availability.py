"""Calendar-derived availability; event content is not retained."""
from datetime import date,datetime,time,timedelta
import re

def clean_calendar(value):
    if not isinstance(value,dict): raise ValueError('Ungültiger Kalender.')
    entity=value.get('entity','')
    limit=value.get('limit',360)
    if not isinstance(entity,str) or (entity and not re.fullmatch(r'calendar\.[a-z0-9_]+',entity)): raise ValueError('Ungültiger Kalender.')
    if type(limit) is not int or not 1<=limit<=1440: raise ValueError('Kalendergrenze muss 1 bis 1440 Minuten betragen.')
    return {'entity':entity,'limit':limit}

def blocked_days(events,start,end,tz,limit):
    """Use a resolved time zone; never load the zone database here."""
    spans={}
    blocked=set()
    def parse(value):
        if len(value)==10: return date.fromisoformat(value)
        d=datetime.fromisoformat(value)
        return (d if d.tzinfo else d.replace(tzinfo=tz)).astimezone(tz)
    for event in events:
        a,b=parse(event['start']),parse(event['end'])
        if isinstance(a,datetime)!=isinstance(b,datetime): raise ValueError('Invalid calendar event')
        if not isinstance(a,datetime):
            day=max(start,a)
            while day<min(end,b): blocked.add(day.isoformat()); day+=timedelta(days=1)
            continue
        day=max(start,a.date())
        while day<end and day<=b.date():
            left=max(a,datetime.combine(day,time.min,tz)); right=min(b,datetime.combine(day+timedelta(days=1),time.min,tz))
            if right>left: spans.setdefault(day,[]).append((left.timestamp(),right.timestamp()))
            day+=timedelta(days=1)
    for day,items in spans.items():
        total=0; last=None
        for a,b in sorted(items):
            if last is None or a>=last: total+=b-a
            elif b>last: total+=b-last
            last=max(last or b,b)
        if total>=limit*60: blocked.add(day.isoformat())
    return sorted(blocked)
