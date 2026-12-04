"""Shared platform primitives. No private payloads or credentials in diagnostics."""
from collections import OrderedDict
from datetime import datetime, timezone, timedelta
from time import monotonic
from uuid import uuid4
import hashlib
import json
import re

REQUEST_ID=re.compile(r"^[0-9a-f]{32}$")
RECEIPT_LIMIT=512
AUDIT_LIMIT=300
SAFE_UNDO={"shopping_toggle"}

# Public wire-contract version is independent of the stored data schema.
PROTOCOL_MIN=1
PROTOCOL_MAX=1
STORAGE_SCHEMA=1

def protocol_status(version):
    """Read-only compatibility metadata; never describes account permissions."""
    return {"version":version,"live":True,"storage_schema":STORAGE_SCHEMA,
            "protocol":{"min":PROTOCOL_MIN,"max":PROTOCOL_MAX}}

def fingerprint(payload):
    raw=json.dumps({k:v for k,v in payload.items() if k not in ("token","request_id")},sort_keys=True,separators=(",",":"),allow_nan=False)
    return hashlib.sha256(raw.encode()).hexdigest()

def receipt(data,user,request_id,payload):
    if request_id is None: return False
    if not isinstance(request_id,str) or not REQUEST_ID.fullmatch(request_id): raise ValueError("Invalid request ID")
    digest=fingerprint(payload)
    row=data.get("_receipts",{}).get(request_id)
    if row is None: return False
    if row.get("user")!=user or row.get("fingerprint")!=digest: raise ValueError("Request ID conflict")
    return True

def record_receipt(data,user,request_id,payload):
    if request_id is None: return
    rows=data.setdefault("_receipts",{})
    rows[request_id]={"user":user,"fingerprint":fingerprint(payload)}
    while len(rows)>RECEIPT_LIMIT: del rows[next(iter(rows))]

def preserve_receipts(previous,candidate):
    if "_receipts" in previous: candidate["_receipts"]=dict(previous["_receipts"])
    return candidate

def state_of(data,action,rid):
    if action=="shopping_toggle":
        row=next((x for x in data.get("shopping",[]) if x.get("id")==rid),None)
    elif action=="toggle":
        row=next((x for rows in data.get("weeks",{}).values() for x in rows if x.get("id")==rid),None)
    else: return None
    if row is None: return None
    return hashlib.sha256(json.dumps(row,sort_keys=True,separators=(",",":"),allow_nan=False).encode()).hexdigest(),row.get("done")

def record_audit(before,after,action,actor,rid,now):
    # No names, descriptions, financial or family data, tokens, or arbitrary payloads.
    entries=list(after.get("_audit",[]))
    cutoff=(now-timedelta(days=30)).isoformat()
    entries=[dict(r) for r in entries if r.get("at","")>=cutoff]
    if action=="shopping_toggle":
        for entry in entries:
            if entry.get("target")==rid: entry["superseded"]=True
    event={"id":uuid4().hex,"at":now.isoformat(),"action":action,"actor":actor,"revision":after["revision"]}
    if action in SAFE_UNDO:
        old=state_of(before,action,rid); new=state_of(after,action,rid)
        if old and new and type(old[1]) is bool and type(new[1]) is bool and old[1]!=new[1]:
            event.update(target=rid,before=old[1],after_digest=new[0])
    entries.append(event)
    after["_audit"]=entries[-AUDIT_LIMIT:]

def audit_view(data,now):
    cutoff=(now-timedelta(days=30)).isoformat()
    return [{"id":x["id"],"at":x["at"],"action":x["action"],"actor":x["actor"],
             "undoable":bool(x.get("after_digest") and not x.get("undone") and not x.get("superseded") and x["action"]=="shopping_toggle" and (state_of(data,x["action"],x.get("target")) or (None,))[0]==x["after_digest"])}
            for x in reversed(data.get("_audit",[])) if x.get("at","")>=cutoff]

def undo_shopping(data,event_id,now):
    row=next((x for x in data.get("_audit",[]) if x["id"]==event_id),None)
    if not row or row.get("undone") or row.get("superseded") or row["action"]!="shopping_toggle" or not row.get("after_digest") or row["at"]<(now-timedelta(days=30)).isoformat(): raise ValueError("Undo unavailable")
    current=state_of(data,row["action"],row["target"])
    if not current or current[0]!=row["after_digest"]: raise ValueError("Record changed; undo unavailable")
    item=next(x for x in data["shopping"] if x["id"]==row["target"])
    item["done"]=row["before"]
    row["undone"]=True

class LiveHub:
    """Bounded subscribers; only shared invalidation signals, never records."""
    def __init__(self):
        self.listeners={}
        self.stamp=None
        self.sent=0
        self.started=monotonic()
    def subscribe(self,callback):
        if len(self.listeners)>=256: raise ValueError("Subscription limit")
        key=uuid4().hex
        self.listeners[key]=callback
        return lambda:self.listeners.pop(key,None)
    def publish(self,stamp):
        if stamp==self.stamp: return
        self.stamp=stamp
        for key,callback in list(self.listeners.items()):
            try: callback(); self.sent+=1
            except Exception: self.listeners.pop(key,None)
    def close(self):
        self.listeners.clear()
    def diagnostics(self):
        return {"subscriptions":len(self.listeners),"signals":self.sent,"uptime_seconds":int(monotonic()-self.started)}
