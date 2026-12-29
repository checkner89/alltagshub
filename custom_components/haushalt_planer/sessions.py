"""Short-lived application sessions, bound to authenticated HA identities."""
from time import monotonic
import secrets
from .access_policy import digest, profile_for, verify_device

class Sessions:
    def __init__(self,clock=monotonic):
        self.clock=clock
        self.records={}
        self.attempts={}
    def permit(self,user):
        now=self.clock()
        key=user.id
        recent=[t for t in self.attempts.get(key,[]) if now-t<300]
        if len(recent)>=5: return False
        self.attempts[key]=recent+[now]
        return True
    def issue(self,policy,user,device,credential):
        row=verify_device(policy,user,device,credential)
        if row["status"]!="approved" or not profile_for(policy,user)["managed"]: raise PermissionError("Device approval required")
        self.expire()
        if len(self.records)>=2000: raise ValueError("Session limit")
        self.revoke_device(device)
        token=secrets.token_urlsafe(32)
        now=self.clock()
        self.records[digest(token)]={"user":user.id,"device":device,"created":now,"seen":now}
        self.attempts.pop(user.id,None)
        return token
    def expire(self):
        now=self.clock()
        self.records={k:r for k,r in self.records.items() if now-r["seen"]<900 and now-r["created"]<43200}
        self.attempts={k:[t for t in v if now-t<300] for k,v in self.attempts.items() if any(now-t<300 for t in v)}
    def allowed(self,policy,user,token,touch=False):
        self.expire()
        profile=profile_for(policy,user)
        if profile["role"]=="blocked": return False
        if not profile["managed"]: return True
        row=self.records.get(digest(token))
        if not row or row["user"]!=user.id: return False
        device=policy["devices"].get(row["device"])
        if not device or device["status"]!="approved" or device["user_id"]!=user.id: return False
        if touch: row["seen"]=self.clock()
        return True
    def device_of(self,user,token):
        row=self.records.get(digest(token))
        return row["device"] if row and row["user"]==user.id else ""
    def revoke_token(self,user,token):
        key=digest(token); row=self.records.get(key)
        if row and row["user"]==user.id: self.records.pop(key,None)
    def revoke_device(self,device):
        self.records={k:r for k,r in self.records.items() if r["device"]!=device}
    def revoke_user(self,user_id):
        self.records={k:r for k,r in self.records.items() if r["user"]!=user_id}
    def active_devices(self,user_id=None):
        self.expire()
        return {r["device"] for r in self.records.values() if user_id is None or r["user"]==user_id}
