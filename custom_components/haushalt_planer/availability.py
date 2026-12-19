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


def busy_intervals(events, start, end, tz):
    """Keep local minute ranges only. The end of an all-day event is exclusive."""
    result = {}
    for event in events:
        def local(value):
            if len(value) == 10:
                return datetime.combine(date.fromisoformat(value), time.min, tz)
            dt = datetime.fromisoformat(value)
            return dt.astimezone(tz) if dt.tzinfo else dt.replace(tzinfo=tz)
        a, b = local(event['start']), local(event['end'])
        day = max(start, a.date())
        while day < end and day <= b.date():
            left = a.hour*60 + a.minute if day == a.date() else 0
            right = b.hour*60 + b.minute + int(bool(b.second or b.microsecond)) if day == b.date() else 1440
            if left < right:
                result.setdefault(day.isoformat(), []).append([left, right])
            day += timedelta(days=1)
    for key, spans in result.items():
        merged = []
        for a,b in sorted(spans):
            if merged and a <= merged[-1][1]:
                merged[-1][1] = max(b, merged[-1][1])
            else:
                merged.append([a,b])
        result[key] = merged
    return result


def clock_minutes(value):
    if not isinstance(value, str) or not re.fullmatch(r'(?:[01]\d|2[0-3]):[0-5]\d', value):
        raise ValueError('Invalid time')
    return int(value[:2])*60 + int(value[3:])


def clock_text(value):
    return f'{value//60:02d}:{value%60:02d}'


def find_slot(data, task, person, stamp, rows):
    """Return a free interval inside a task window. Unknown calendars fail closed."""
    if not task.get('window'):
        return {}
    cursor, end = map(clock_minutes, task['window'])
    length = max(1,task['minutes'])
    spans = []
    cfg = person.get('calendar', {})
    if cfg.get('entity'):
        entry = data.get('calendar_cache', {}).get(person['id'], {})
        if entry.get('config') != cfg or not entry.get('start','') <= stamp < entry.get('end',''):
            return None
        spans.extend(entry.get('busy',{}).get(stamp, []))
    for row in rows:
        if row.get('person')==person['id'] and row['date']==stamp and not row.get('skipped') and row.get('slot'):
            spans.append(list(map(clock_minutes,row['slot'])))
    for a,b in sorted(spans):
        if cursor + length <= a:
            break
        cursor = max(cursor,b)
    if cursor + length > end:
        return None
    return {'slot':[clock_text(cursor),clock_text(cursor+length)]}
