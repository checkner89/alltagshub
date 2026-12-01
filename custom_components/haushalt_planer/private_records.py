"""Shared validation for explicitly scoped, local private records."""
from datetime import date, datetime, timezone
from uuid import UUID

def text(value, limit=200, required=False):
    if not isinstance(value, str) or len(value)>limit or (required and not value.strip()):
        raise ValueError("Invalid text")
    return value.strip()

def integer(value, low, high):
    if type(value) is not int or not low<=value<=high:
        raise ValueError("Invalid number")
    return value

def identifier(value):
    if not isinstance(value,str):
        raise ValueError("Invalid record ID")
    try:
        if UUID(value).hex != value: raise ValueError()
    except (ValueError,AttributeError) as err:
        raise ValueError("Invalid record ID") from err
    return value

def day(value):
    value=text(value,10,True)
    result=date.fromisoformat(value)
    if result.isoformat()!=value or not 1900<=result.year<=2200:
        raise ValueError("Invalid date")
    return value

def timestamp(value):
    value=text(value,64,True)
    result=datetime.fromisoformat(value)
    if result.tzinfo is None or not 1900<=result.year<=2200:
        raise ValueError("Timestamp must include a timezone")
    return result.astimezone(timezone.utc).isoformat()

def user_id(value):
    return text(value,128,True)

def members(value, owner, active):
    if not isinstance(value,list) or len(value)>20:
        raise ValueError("Invalid members")
    result=sorted(set(user_id(v) for v in value)-{owner})
    if not set(result)<=set(active):
        raise ValueError("Unknown or inactive user")
    return result

def can_access(record,user):
    return bool(user and (record["owner"]==user or (record.get("profile_type")!="personal" and user in record.get("members",[]))))

def require(records, rid, user, owner_only=False):
    record=records.get(identifier(rid))
    if not record or not can_access(record,user) or (owner_only and record["owner"]!=user):
        raise PermissionError("Record not accessible")
    return record

def expected_revision(record, payload):
    if type(payload.get("revision")) is not int or payload["revision"]!=record["revision"]:
        raise ValueError("Record changed; reload first")
