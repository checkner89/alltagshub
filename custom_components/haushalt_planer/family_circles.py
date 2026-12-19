"""Private, explicitly shared family circles. No implicit admin or household access."""
import base64
from datetime import datetime, date, timedelta
from uuid import uuid4

from .private_records import text, day, timestamp, integer
from .availability import clock_minutes


def selected(items, key):
    result=next((x for x in items if x['id']==key),None)
    if result is None: raise ValueError('Missing record')
    return result


def role_for(circle, uid, role, now):
    if role in ("blocked","kiosk","display"):
        return ""
    if circle["owner"]==uid and role not in ("guest","child"):
        return "owner"
    grant=circle["grants"].get(uid)
    if not grant or grant.get("until") and datetime.fromisoformat(grant["until"])<=now:
        return ""
    if role=="guest" and grant["kind"]!="visitor" or role=="child" and grant["kind"]!="child":
        return ""
    return grant["kind"]


def countdown(item,today):
    due=date.fromisoformat(item["date"])
    if item["birthday"]:
        for year in (today.year,today.year+1):
            try: due=due.replace(year=year,month=int(item['date'][5:7]),day=int(item['date'][8:]))
            except ValueError: due=date(year,2,28)
            if due>=today: break
    return {**item,"days":(due-today).days,"next":due.isoformat()}


def sealed(value):
    required={"format":"alltagshub-private-encrypted-v1","cipher":"AES-256-GCM","iterations":600000,"kdf":"PBKDF2-SHA256"}
    if not isinstance(value,dict) or any(value.get(k)!=v for k,v in required.items()):
        raise ValueError("Invalid encrypted file")
    for k,n in (("iv",12),("salt",16),("data",0)):
        field=text(value.get(k),950000,True)
        size=len(base64.b64decode(field,validate=True))
        if (n and size!=n) or (not n and not 16<size<=710000):
            raise ValueError("Invalid file length")
        required[k]=field
    return required


def view(c,uid,permission,now):
    base={"id":c["id"],"name":c["name"],"revision":c["revision"],"permission":permission,
          "until":c["grants"].get(uid,{}).get("until",""),"today":now.date().isoformat(),
          "now":now.isoformat()}
    if permission=="child":
        wall=c["walls"].get(uid,{})
        return {**base,"wall":wall,"checked":c["checks"].get(uid,{})}
    result={**base,"contacts":c["contacts"],"messages":[],
            "dates":sorted((countdown(x,now.date()) for x in c["dates"]),key=lambda x:x["days"])}
    for m in c["messages"]:
        public={k:m[k] for k in ("id","body","sender","at")}
        public["mine"]=m["from"]==uid
        public["read"]=uid in m["seen"]
        if public["mine"]:
            public["receipts"]=list(m["seen"].values())
        result["messages"].append(public)
    if permission in ("owner","member"):
        result["files"]=[{"id":x["id"],"name":x["name"]} for x in c["files"]]
    if permission=="owner":
        result.update(grants=c["grants"],walls=c["walls"])
    return result


def perform(store,p,uid,name,role,now,accounts):
    circles=store.get("circles",{})
    op=p.get("op")
    if op=="list":
        return {"circles":[{"id":c["id"],"name":c["name"],"permission":permission}
                 for c in circles.values() if (permission:=role_for(c,uid,role,now))]}
    if op=="create":
        if role not in ("admin","legacy","member"): raise PermissionError()
        if len(circles)>=100: raise ValueError("Circle limit")
        rid=uuid4().hex
        c={"id":rid,"name":text(p.get("name"),80,True),"owner":uid,"revision":0,"grants":{},
           "contacts":[],"dates":[],"messages":[],"files":[],"walls":{},"checks":{}}
        store.setdefault("circles",{})[rid]=c
        return view(c,uid,"owner",now)
    c=circles.get(text(p.get("circle"),32,True))
    permission=role_for(c,uid,role,now) if c else ""
    if not permission: raise PermissionError()
    if op=="open": return view(c,uid,permission,now)
    if op=="accounts" and permission=="owner":
        return {"accounts":[{"id":i,"name":a["name"],"role":a["role"]} for i,a in accounts.items()
                            if i!=uid and a["role"] not in ("blocked","display","kiosk")]}
    if op=="download" and permission in ("member","owner"):
        return selected(c["files"],p.get("item"))
    if integer(p.get("revision"),0,10**9)!=c["revision"]: raise ValueError("Stale circle")
    owner=permission=="owner"
    shared=permission in ("owner","member")
    if op=="delete" and owner and p.get("confirm")=="DELETE":
        del circles[c["id"]]
        return {"deleted":True}
    if op=="grant" and owner:
        target=text(p.get("user"),128,True)
        kind=p.get("kind")
        if target==uid or target not in accounts or kind not in ("member","child","visitor"): raise PermissionError()
        target_role=accounts[target]["role"]
        if target_role in ("display","blocked","kiosk") or (target_role=="guest" and kind!="visitor") or (target_role=="child")!=(kind=="child"):
            raise PermissionError()
        until=timestamp(p.get("until")) if kind=="visitor" else ""
        if until and not now<datetime.fromisoformat(until)<=now+timedelta(days=90): raise ValueError("Invalid expiry")
        if len(c["grants"])>=30 and target not in c["grants"]: raise ValueError("Member limit")
        c["grants"][target]={"name":accounts[target]["name"],"kind":kind,"until":until}
    elif op=="revoke" and owner:
        target=text(p.get("user"),128,True)
        del c["grants"][target]
        c["walls"].pop(target,None)
        c["checks"].pop(target,None)
    elif op=="wall" and owner:
        target=p["user"]
        if c["grants"][target]["kind"]!="child": raise PermissionError()
        clock_minutes(p["wake"])
        wall={"wake":p["wake"]}
        for k in ("morning","evening"):
            if not isinstance(p[k],list) or len(p[k])>16: raise ValueError("Routine limit")
            wall[k]=[text(x,100,True) for x in p[k]]
        c["walls"][target]=wall
        c["checks"].pop(target,None)
    elif op=="check" and permission=="child":
        part=p["part"]
        if part not in ("morning","evening"): raise ValueError()
        pos=integer(p["index"],0,len(c["walls"][uid][part])-1)
        checks=c["checks"].setdefault(uid,{})
        if checks.get("date")!=now.date().isoformat():
            checks.clear()
            checks.update(date=now.date().isoformat(),morning=[],evening=[])
        if pos in checks[part]: checks[part].remove(pos)
        else: checks[part].append(pos)
    elif op=="contact" and shared:
        if len(c["contacts"])>=200: raise ValueError()
        c["contacts"].append({"id":uuid4().hex,"name":text(p.get("name"),100,True),
            "relation":text(p.get("relation",""),80),"phone":text(p.get("phone",""),60),"email":text(p.get("email",""),200)})
    elif op=="date" and shared:
        if len(c["dates"])>=200: raise ValueError()
        c["dates"].append({"id":uuid4().hex,"name":text(p["name"],100,True),"date":day(p["date"]),"birthday":p.get("birthday") is True})
    elif op=="post" and shared:
        if len(c["messages"])>=200: raise ValueError("Message limit")
        c["messages"].insert(0,{"id":uuid4().hex,"from":uid,"sender":name,"at":now.isoformat(),"body":text(p["body"],2000,True),"seen":{}})
    elif op=="ack" and permission in ("visitor","member","owner"):
        message=selected(c["messages"],p["item"])
        if message["from"]==uid: raise PermissionError()
        message["seen"].setdefault(uid,{"name":name,"at":now.isoformat()})
    elif op=="upload" and shared:
        if len(c["files"])>=10 or sum(len(x["files"]) for x in circles.values())>=50: raise ValueError("File limit")
        c["files"].append({"id":uuid4().hex,"name":text(p["name"],100,True),"document":sealed(p["document"])})
    elif op=="remove" and owner and p["section"] in ("messages","contacts","files","dates"):
        items=c[p["section"]]
        items.remove(selected(items,p["item"]))
    else:
        raise PermissionError()
    c["revision"]+=1
    return view(c,uid,permission,now)
