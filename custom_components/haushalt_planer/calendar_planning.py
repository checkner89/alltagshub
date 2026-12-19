"""Calendar planner validation and draft import (no stored calendar contents)."""
from datetime import date, datetime, time, timedelta, timezone
from email import policy
from email.parser import BytesParser
import base64
import binascii
import re
from zoneinfo import ZoneInfo
from .calendar_read import event_date,event_visibility

MAX_DAYS = 42
MAX_EVENTS = 500
MAX_IMPORT_BYTES = 1536 * 1024
MAX_TEXT = 48000


def date_window(payload):
    start, end = (date.fromisoformat(payload.get(k, "")) for k in ("start", "end"))
    if not 1 <= (end-start).days <= MAX_DAYS:
        raise ValueError("Choose a calendar range of one to 42 days.")
    return start, end


def text(value, limit, required=False):
    if not isinstance(value, str) or len(value) > limit or (required and not value.strip()):
        raise ValueError("Invalid calendar text.")
    return value.strip()


def wall_time(value, tz):
    """Interpret date-only and local date/time values in HA's zone, not the browser zone."""
    if not isinstance(value, str) or len(value)>64:
        raise ValueError("Invalid event date.")
    if len(value)==10:
        return date.fromisoformat(value)
    dt=datetime.fromisoformat(value.replace("Z","+00:00"))
    if dt.tzinfo is None:
        local=dt.replace(tzinfo=tz)
        if local.astimezone(timezone.utc).astimezone(tz).replace(tzinfo=None)!=dt:
            raise ValueError("Time does not exist in the household time zone.")
        if local.utcoffset()!=dt.replace(tzinfo=tz,fold=1).utcoffset():
            raise ValueError("Ambiguous local time. Choose an explicit offset.")
        return local
    return dt.astimezone(tz)


def recurrence(value):
    """Only allow bounded, well-defined recurrence edits through this editor."""
    if not value:
        return None
    if not isinstance(value,str) or len(value)>500:
        raise ValueError("Invalid recurrence rule.")
    parts=value.upper().split(";")
    if len(parts)!=len({p.partition("=")[0] for p in parts}):
        raise ValueError("Duplicate recurrence field.")
    fields=dict(p.split("=",1) for p in parts)
    if fields.get("FREQ") not in ("DAILY","WEEKLY","MONTHLY","YEARLY"):
        raise ValueError("Invalid repeat frequency.")
    if set(fields)-{"FREQ","INTERVAL","COUNT","UNTIL","BYDAY","BYMONTHDAY","BYMONTH","WKST","BYSETPOS"}:
        raise ValueError("Unsupported recurrence field.")
    for key, maximum in (("INTERVAL",365),("COUNT",1000)):
        if key in fields and (not fields[key].isdigit() or not 1<=int(fields[key])<=maximum):
            raise ValueError("Invalid repeat interval or count.")
    if "COUNT" in fields and "UNTIL" in fields:
        raise ValueError("Use a count or end date, not both.")
    if "UNTIL" in fields:
        val=fields["UNTIL"]
        datetime.strptime(val,"%Y%m%d" if len(val)==8 else "%Y%m%dT%H%M%SZ" if val.endswith("Z") else "%Y%m%dT%H%M%S")
    for key in ("BYMONTH","BYMONTHDAY","BYSETPOS"):
        if key in fields:
            maximum=12 if key=="BYMONTH" else 31 if key=="BYMONTHDAY" else 366
            values=[int(v) for v in fields[key].split(",")]
            if len(values)>366 or any(v==0 or abs(v)>maximum or key=="BYMONTH" and v<1 for v in values):
                raise ValueError("Invalid recurrence day or month.")
    if "BYDAY" in fields and not re.fullmatch(r"(?:[+-]?[1-5]?[0-9])?(?:MO|TU|WE|TH|FR|SA|SU)(?:,(?:[+-]?[1-5]?[0-9])?(?:MO|TU|WE|TH|FR|SA|SU))*",fields["BYDAY"]):
        raise ValueError("Invalid recurrence weekdays.")
    if "WKST" in fields and fields["WKST"] not in ("MO","TU","WE","TH","FR","SA","SU"):
        raise ValueError("Invalid week start.")
    return ";".join(parts)


def prepare_event(raw, tz):
    if not isinstance(raw,dict):
        raise ValueError("Invalid event.")
    start,end=wall_time(raw.get("start"),tz),wall_time(raw.get("end"),tz)
    if type(start)!=type(end) or (end.astimezone(timezone.utc)<=start.astimezone(timezone.utc) if isinstance(start,datetime) else end<=start):
        raise ValueError("End must be after start; dates and times must match.")
    result={"summary":text(raw.get("summary",""),250,True),"dtstart":start,"dtend":end,
            "description":text(raw.get("description",""),8000),"location":text(raw.get("location",""),500)}
    rule=recurrence(raw.get("rrule"))
    if rule:
        result["rrule"]=rule
    return result


def event_row(event, entity):
    start,end=event_date(event.start),event_date(event.end)
    if not start or not end or (len(start)==10)!=(len(end)==10):
        return None
    if len(start)==10 and date.fromisoformat(end)<=date.fromisoformat(start):
        return None
    if len(start)>10 and datetime.fromisoformat(end)<=datetime.fromisoformat(start):
        return None
    # Long provider values must not silently become editable truncated text.
    def field(name,limit):
        v=getattr(event,name,None)
        return v if isinstance(v,str) and len(v)<=limit else ""
    uid=field("uid",1024)
    if any(isinstance(getattr(event,k,None),str) and len(getattr(event,k))>limit for k,limit in (("summary",250),("description",8000),("location",500),("rrule",500),("recurrence_id",1024))):
        uid=""
    return {**event_visibility(getattr(event,"private",None),getattr(event,"visibility",None)),"calendar":entity,"start":start,"end":end,"summary":field("summary",250),"description":field("description",8000),
            "location":field("location",500),"uid":uid,"recurrence_id":field("recurrence_id",1024),"rrule":field("rrule",500)}


def mutation_identity(payload, row):
    """Never infer a series-wide edit from an occurrence or stale identity."""
    uid=text(payload.get("uid",""),1024,True)
    rec=text(payload.get("recurrence_id",""),1024)
    if row["uid"]!=uid or row["recurrence_id"]!=rec:
        raise ValueError("Event changed; reload.")
    scope=payload.get("scope","single")
    recurring=bool(row["rrule"] or rec)
    if scope not in ("single","future","series") or not recurring and scope!="single" or recurring and scope!="series" and not rec:
        raise ValueError("Invalid recurrence scope.")
    if scope=="series" and payload.get("action")!="delete":
        raise ValueError("Edit an occurrence or this and future occurrences.")
    return uid, {"recurrence_id":(rec or None) if scope!="series" else None,"recurrence_range":"THISANDFUTURE" if scope=="future" else None}


def _ics_value(value, params, tz):
    if re.fullmatch(r"\d{8}",value):
        return datetime.strptime(value,"%Y%m%d").date().isoformat()
    if not re.fullmatch(r"\d{8}T\d{6}Z?",value):
        raise ValueError("Review unsupported invitation time.")
    dt=datetime.strptime(value,"%Y%m%dT%H%M%SZ" if value.endswith("Z") else "%Y%m%dT%H%M%S")
    if value.endswith("Z"): dt=dt.replace(tzinfo=timezone.utc)
    elif params.get("TZID"): dt=dt.replace(tzinfo=ZoneInfo(params["TZID"]))
    else: return dt.isoformat(timespec="minutes")
    return dt.astimezone(tz).isoformat()


def parse_invitation(source, tz):
    """Extract separate drafts, not accept invitations or fetch remote resources."""
    source=re.sub(r"\r?\n[ \t]","",source)
    rows=[]
    for block in re.findall(r"BEGIN:VEVENT\r?\n(.*?)\r?\nEND:VEVENT",source,re.S|re.I)[:30]:
        values={}; warnings=[]
        for line in block.splitlines():
            key,sep,val=line.partition(":")
            if not sep: continue
            parts=key.split(";")
            name=parts.pop(0).upper()
            params=dict(p.split("=",1) for p in parts if "=" in p)
            if name in ("DTSTART","DTEND"):
                try: values["start" if name=="DTSTART" else "end"]=_ics_value(val,params,tz)
                except (ValueError,KeyError): warnings.append("unrecognized_time")
            elif name in ("SUMMARY","DESCRIPTION","LOCATION"):
                values[name.lower()]=re.sub(r"\\([nN,;\\])",lambda m:"\n" if m[1].lower()=="n" else m[1],val)[:{"SUMMARY":250,"DESCRIPTION":8000,"LOCATION":500}[name]]
            elif name=="RRULE":
                try: values["rrule"]=recurrence(val)
                except ValueError: warnings.append("unsupported_recurrence")
            elif name in ("EXDATE","RDATE","RECURRENCE-ID","STATUS","DURATION"):
                warnings.append("review_invitation_exceptions")
        if "review_invitation_exceptions" in warnings: values.pop("rrule",None)
        rows.append({**values,"warnings":sorted(set(warnings))})
    return rows


def text_draft(source):
    """Conservative extraction: dates/times must be explicit, all drafts are editable."""
    first=next((x.strip() for x in source.splitlines() if x.strip() and not x.lower().startswith(("from:","to:","von:","an:"))),"")
    summary=re.sub(r"^(subject|betreff):\s*","",first,flags=re.I)[:250]
    dates=[]
    for m in re.finditer(r"\b(\d{4}-\d{2}-\d{2}|\d{1,2}\.\d{1,2}\.\d{4})\b",source):
        try: d=date.fromisoformat(m[0]) if "-" in m[0] else datetime.strptime(m[0],"%d.%m.%Y").date()
        except ValueError: continue
        if d.isoformat() not in dates: dates.append(d.isoformat())
    times=list(dict.fromkeys(re.findall(r"\b(?:[01]?\d|2[0-3]):[0-5]\d\b",source)))
    draft={"summary":summary,"warnings":["review_extracted_text"]}
    if len(dates)==1 and 1<=len(times)<=2:
        draft["start"]=dates[0]+"T"+times[0].zfill(5)
        if len(times)==2: draft["end"]=dates[0]+"T"+times[1].zfill(5)
    elif len(dates)==1 and not times: draft["start"]=dates[0]
    return draft


def import_drafts(source, tz):
    source=text(source,MAX_TEXT,True)
    return parse_invitation(source,tz) or [text_draft(source)]


def decode_invitation_file(kind, encoded):
    if kind not in ("ics","eml","text") or not isinstance(encoded,str) or len(encoded)>MAX_IMPORT_BYTES*4//3+4:
        raise ValueError("Invalid import file.")
    try: raw=base64.b64decode(encoded,validate=True)
    except (ValueError,binascii.Error) as err: raise ValueError("Invalid import encoding.") from err
    if not raw or len(raw)>MAX_IMPORT_BYTES: raise ValueError("File too large or empty.")
    if kind!="eml":
        return text(raw.decode("utf-8-sig"),MAX_TEXT,True)
    msg=BytesParser(policy=policy.default).parsebytes(raw)
    for part in msg.walk():
        if part.get_content_type()=="text/calendar":
            return text(part.get_content(),MAX_TEXT,True)
    body=msg.get_body(preferencelist=("plain",))
    if body is None: raise ValueError("No plain text or calendar invitation found.")
    return text("Subject: "+str(msg.get("Subject",""))+"\n"+body.get_content(),MAX_TEXT,True)
