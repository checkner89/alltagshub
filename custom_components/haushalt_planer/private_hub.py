"""Access-controlled facade. No private records in the shared household snapshot."""
from copy import deepcopy
from datetime import date, datetime, timedelta, timezone
from uuid import uuid4
import json
from .private_records import identifier, integer, text, day, timestamp, user_id, require, can_access, expected_revision
from .family import change_family
from .baby import change_baby, TIMER_TYPES, TASK_TYPES
from . import bank_import, finance_pots
from .finance import change_finance, change_entry, change_plan, totals, budget_progress, change_rule
from .finance_templates import change_templates, annual_report, advance_contract, contract_reminder_due
from .finance_pro import recurring_candidates, cashflow, change_split, change_settlement, ledger_projection, change_opening_balance, clean_archive, activate_archive, expense_analysis

PAGE=40
MODULES={"family":"profiles","finance":"books"}

def collection(data,module):
    if module not in MODULES: raise ValueError("Invalid module")
    return data.get(MODULES[module],{})

def catalog(data,module,user):
    keys=("id","name","owner","revision","birth","currency","quick_actions","profile_type")
    return [{**{k:r[k] for k in keys if k in r},"can_manage":r["owner"]==user} for r in collection(data,module).values() if can_access(r,user)]

AGENDA_KINDS={"family_event","appointment","school_event","parent_meeting","exam","caregiver","handover","care_appointment","lesson","regular_activity","holiday_care","absence"}

def upcoming_occurrences(event,now,days=7,include_future=False):
    """Expand recurring dates in HA local time; include ongoing multi-day events."""
    today=now.date();end_day=today+timedelta(days=days)
    start=datetime.fromisoformat(event["start"]).astimezone(now.tzinfo)
    stop=datetime.fromisoformat(event.get("end") or event["start"]).astimezone(now.tzinfo)
    repeat=event.get("repeat","none");step={"daily":1,"weekly":7,"biweekly":14}.get(repeat,0)
    if step and start.date()<today:
        elapsed=(today-start.date()).days;shift=max(0,elapsed//step)*step
        start+=timedelta(days=shift);stop+=timedelta(days=shift)
        if stop.date()<today:
            start+=timedelta(days=step);stop+=timedelta(days=step)
    if not step and stop.date()<today:return []
    if start.date()>=end_day and not include_future:return []
    # Ongoing multi-day care is shown at today, but its original start/end remain editable.
    result=[]
    while len(result)<days+1:
        if start.date()>=end_day and (not include_future or result):break
        if stop.date()>=today:
            occurrence=start if start.date()>=today else datetime.combine(today,datetime.min.time(),now.tzinfo)
            result.append(occurrence)
        if not step or start.date()>=end_day:break
        start+=timedelta(days=step);stop+=timedelta(days=step)
    return result

def manually_cancelled(event, occurrence):
    return event.get("kind")=="lesson" and occurrence.date().isoformat() in event.get("cancelled_dates",[])

def availability_week(profiles,now):
    """Date-level schedule evidence only, not a presence or free-time guarantee."""
    today=now.date()
    days=[today+timedelta(days=i) for i in range(7)]
    result=[]
    for profile in profiles:
        buckets=[{"date":d.isoformat(),"scheduled":0,"away":False,"holiday_uncertain":False} for d in days]
        for event in profile.get("events",{}).values():
            if event.get("kind") not in AGENDA_KINDS: continue
            start=datetime.fromisoformat(event["start"]).astimezone(now.tzinfo)
            end=datetime.fromisoformat(event.get("end") or event["start"]).astimezone(now.tzinfo)
            step={"daily":1,"weekly":7,"biweekly":14}.get(event.get("repeat"),0)
            for d,bucket in zip(days,buckets):
                # Include occurrences overlapping the day; midnight at the end is exclusive.
                index=max(0,(d-start.date()).days//step) if step else 0
                for n in {index,max(0,index-1)} if step else {0}:
                    begin=start+timedelta(days=n*step); stop=end+timedelta(days=n*step)
                    lo=datetime.combine(d,datetime.min.time(),now.tzinfo)
                    hi=datetime.combine(d+timedelta(days=1),datetime.min.time(),now.tzinfo)
                    if begin>=hi or (stop<=lo if stop>begin else begin<lo): continue
                    if manually_cancelled(event,begin): continue
                    if event["kind"]=="absence": bucket["away"]=True
                    else:
                        bucket["scheduled"]+=1
                        if event["kind"]=="lesson" and event.get("school_break_pause") is True: bucket["holiday_uncertain"]=True
        result.append({"profileId":profile["id"],"profileName":profile["name"],"days":buckets})
    return result

def shared_agenda(data,user,now):
    """Minimal seven-day overview, authorized at the source, without private detail records."""
    kinds=AGENDA_KINDS
    profiles=[r for r in collection(data,"family").values() if r.get("profile_type") not in ("personal","pet") and can_access(r,user)]
    profiles=sorted(profiles,key=lambda r:r["id"])[:8]
    rows=[]
    for record in profiles:
        for event in record.get("events",{}).values():
            if event.get("kind") not in kinds: continue
            for start in upcoming_occurrences(event,now):
                rows.append({"day":start.date().isoformat(),"id":event["id"],"profileId":record["id"],
                             "profileName":record["name"],"title":event.get("title",""),
                             "kind":event["kind"],"occurrence":start.isoformat(),**({"end":event["end"]} if event["kind"]=="absence" else {}),**({"manually_cancelled":True} if manually_cancelled(event,start) else {}),**({"school_break_pause":True} if event.get("kind")=="lesson" and event.get("school_break_pause") is True else {})})
    rows.sort(key=lambda r:(r["day"],r["occurrence"],r["profileId"],r["id"]))
    return {"items":rows[:40],"loaded":len(profiles),"availability":availability_week(profiles,now)}
    
def paginate(rows,payload):
    page=integer(payload.get("page",0),0,10000)
    page=min(page,max(0,(len(rows)-1)//PAGE))
    return {"rows":deepcopy(rows[page*PAGE:(page+1)*PAGE]),"total":len(rows),"page":page,"page_size":PAGE}

def family_detail(profile,payload,now):
    events=list(profile["events"].values())
    query=text(payload.get("query",""),200).casefold()
    kind=text(payload.get("kind",""),40)
    zone=now.tzinfo
    today=now.date()
    def local(value): return datetime.fromisoformat(value).astimezone(zone)
    history=[]
    # Split durations at local midnight, including DST and running timers.
    buckets={}
    for offset in range(6,-1,-1):
        d=today-timedelta(days=offset)
        buckets[d]={"date":d.isoformat(),"bottle_ml":0,"pump_ml":0,"diapers":0,"sleep_seconds":0,"breast_seconds":0,"count":0}
    bounds=[(d,datetime.combine(d,datetime.min.time(),zone).astimezone(timezone.utc),datetime.combine(d+timedelta(days=1),datetime.min.time(),zone).astimezone(timezone.utc)) for d in buckets]
    for e in events:
        start=datetime.fromisoformat(e["start"])
        stop=datetime.fromisoformat(e["end"]) if e["end"] else now.astimezone(timezone.utc)
        kind_e=e["kind"]
        d=local(e["start"]).date()
        if d in buckets and start<=now:
            b=buckets[d]; b["count"]+=1
            if kind_e=="bottle": b["bottle_ml"]+=e["amount"] or 0
            elif kind_e=="pump": b["pump_ml"]+=e["amount"] or 0
            elif kind_e.startswith("diaper_"): b["diapers"]+=1
        if kind_e in ("sleep","breast_left","breast_right"):
            key="sleep_seconds" if kind_e=="sleep" else "breast_seconds"
            for d,begin,end in bounds:
                buckets[d][key]+=max(0,int((min(stop,end,now)-max(start,begin)).total_seconds()))
    history=list(buckets.values())
    daily=buckets[today]
    measurements={}
    for k in ("weight","height","head"):
        measurements[k]=[{"start":e["start"],"amount":e["amount"]} for e in sorted((e for e in events if e["kind"]==k and datetime.fromisoformat(e["start"])<=now),key=lambda e:e["start"])[-20:]]
    matching=[e for e in events if (not kind or e["kind"]==kind) and (not query or query in " ".join(str(e.get(k,"")) for k in ("note","title","subject","grade")).casefold())]
    matching.sort(key=lambda e:(e["start"],e["id"]),reverse=True)
    running=[deepcopy(e) for e in events if e["kind"] in TIMER_TYPES and not e["end"]]
    upcoming=[];week_agenda=[]
    for event in events:
        if event["kind"] not in AGENDA_KINDS|{"routine"}: continue
        occurrences=upcoming_occurrences(event,now,include_future=True)
        for start in occurrences:
            occurrence={**event,"occurrence":start.isoformat(),"manually_cancelled":manually_cancelled(event,start)}
            upcoming.append(occurrence)
            if start.date()<today+timedelta(days=7):
                # Dedicated bounded timetable does not depend on the 12-item upcoming preview.
                week_agenda.append({k:occurrence[k] for k in ("id","kind","start","end","occurrence","title","repeat","subject","school_break_pause","manually_cancelled") if k in occurrence})
    week_agenda=sorted(week_agenda,key=lambda e:(datetime.fromisoformat(e["occurrence"]),e["id"]))
    week_total=len(week_agenda)
    upcoming=sorted(upcoming,key=lambda e:datetime.fromisoformat(e["occurrence"]))[:12]
    todos=sorted((e for e in events if e["kind"] in TASK_TYPES and not e.get("done",False)),key=lambda e:(e["start"],e["id"]))
    grades=sorted((e for e in events if e["kind"]=="grade"),key=lambda e:(e["start"],e["id"]),reverse=True)
    homework=sorted((e for e in events if e["kind"]=="homework" and not e.get("done",False)),key=lambda e:(e.get("study_day") or local(e["start"]).date().isoformat(),e["start"],e["id"]))
    homework_plan={"total":len(homework),"overdue":sum(local(e["start"]).date()<today for e in homework),"items":[{**deepcopy(e),"due_day":local(e["start"]).date().isoformat()} for e in homework[:40]],"planned_minutes":sum(e.get("study_minutes",0) for e in homework if e.get("study_day")==today.isoformat())}
    organization={"homework_plan":homework_plan,"open_count":len(todos),"overdue_count":sum(local(e["start"]).date()<today for e in todos),"open_todos":deepcopy(todos[:20]),"recent_grades":deepcopy(grades[:20]),"grade_count":len(grades)}
    return {"daily":daily,"history":history,"measurements":measurements,"running":running,"upcoming":deepcopy(upcoming),"week_agenda":deepcopy(week_agenda[:100]),"week_total":week_total,"organization":organization,**paginate(matching,payload)}

def finance_detail(book,payload,now):
    month=text(payload.get("month",now.date().isoformat()[:7]),7,True)
    day(month+"-01")
    query=text(payload.get("query",""),200).casefold()
    direction=payload.get("direction","")
    status=payload.get("status","")
    if direction not in ("","income","expense") or status not in ("","booked","planned"): raise ValueError("Invalid filter")
    category=text(payload.get("category",""),80).casefold()
    entries=[r for r in book["entries"].values() if r["date"][:7]==month and (not direction or r["direction"]==direction) and (not status or r["status"]==status) and (not category or r["category"].casefold()==category) and (not query or query in (r["category"]+" "+r["note"]).casefold())]
    entries.sort(key=lambda x:(x["date"],x["id"]),reverse=True)
    categories={}
    history={}
    anchor=date.fromisoformat(month+"-01")
    for offset in range(5,-1,-1):
        n=anchor.year*12+anchor.month-1-offset
        y,m=divmod(n,12)
        history[f"{y:04d}-{m+1:02d}"]={"month":f"{y:04d}-{m+1:02d}","income":0,"expense":0}
    for row in book["entries"].values():
        if row["status"]!="booked": continue
        key=row["date"][:7]
        if key in history: history[key][row["direction"]]+=row["amount"]
        if key==month and row["direction"]=="expense":
            name=row["category"]
            categories[name]=categories.get(name,0)+row["amount"]
    return {"finance_pro":{**deepcopy(ledger_projection(book)),"recurring":recurring_candidates(book,now.date().isoformat()),"expense_analysis":expense_analysis(book,month),"opening_balance":book.get("opening_balances",{}).get(month),"cashflow":cashflow(book,month+"-01",6,book.get("opening_balances",{}).get(month,0))},"month":month,"annual":annual_report(book,int(month[:4])),"templates":deepcopy(list(book.get("templates",{}).values())),"history":list(history.values()),"rules":deepcopy(list(book.get("rules",{}).values())),"categories":sorted(({"name":k,"amount":v} for k,v in categories.items()),key=lambda x:-x["amount"]),"totals":totals(book,month),"budgets":budget_progress(book,month),"contracts":deepcopy(list(book["contracts"].values())),"goals":deepcopy(list(book["goals"].values())),**paginate(entries,payload)}

def detail(data,module,user,payload,now):
    record=require(collection(data,module),payload.get("id"),user)
    base={k:deepcopy(v) for k,v in record.items() if k not in ("events","entries","budgets","contracts","goals","templates","members","reminder_sent","splits","settlements","opening_balances","shared_ledger_archive","budget_reviews","account")}
    base["can_manage"]=record["owner"]==user
    if base["can_manage"]:
        base["members"]=deepcopy(record.get("members",[]))
        if module=="finance" and record.get("shared_ledger_archive"):
            base["archive_participants"]=deepcopy(record["shared_ledger_archive"]["participants"])
    view={**base,**(family_detail(record,payload,now) if module=="family" else finance_detail(record,payload,now))}
    if module=="finance":
        view["has_account"]=bool(record.get("account"))
        # Only the page that shows the household account asks for it.
        if isinstance(payload.get("account"),dict): view["account"]=finance_pots.view(record,user,payload["account"],now,finance_pots.income_of(data,record["id"],user))
        elif view["has_account"]: view["account_summary"]=finance_pots.summary(record,view["month"])
    if module=="finance" and base["can_manage"]:
        # These milestones never enter shared XP, HA events, or household records.
        reviews=record.get('budget_reviews',[])
        view['private_milestones']=[
            {'id':'savings','current':sum(g['saved']>=g['amount'] for g in record['goals'].values()),'target':1},
            {'id':'budget','current':len({b['month'] for b in record['budgets'].values()}),'target':1},
            {'id':'budget_review','current':len(reviews),'target':3}]
        view['budget_reviewed']=view['month'] in reviews
    return view

def mutate(data,module,payload,user,active_users,now):
    if user not in active_users: raise PermissionError("Inactive user")
    area=payload.get("area","record")
    if module=="family":
        if area=="record":
            if payload.get("action") in ("quick_actions","reminders"):
                setting=payload["action"]
                record=require(collection(data,module),payload.get("id"),user,True)
                expected_revision(record,payload)
                enabled=payload.get("enabled")
                if type(enabled) is not bool: raise ValueError("Invalid preference")
                if record.get(setting,False)==enabled: return False
                record[setting]=enabled
                record["revision"]+=1
                return True
            return change_family(data,payload,user,active_users)
        if area=="event": return change_baby(data,payload,user,now)
    elif module=="finance":
        if area=="record":
            if payload.get("action")=="reminders":
                record=require(collection(data,module),payload.get("id"),user,True)
                expected_revision(record,payload)
                enabled=payload.get("enabled")
                if type(enabled) is not bool: raise ValueError("Invalid preference")
                if record.get("reminders",False)==enabled: return False
                record["reminders"]=enabled
                record["revision"]+=1
                return True
            changed=change_finance(data,payload,user,active_users)
            if changed: finance_pots.forget(data)
            return changed
        if area=="budget_review":
            record=require(collection(data,module),payload.get('book_id'),user,True)
            expected_revision(record,payload)
            month=text(payload.get('month'),7,True)
            day(month+'-01')
            if payload.get('action')!='review' or payload.get('confirmation')!='BUDGET_REVIEWED' or month>now.date().isoformat()[:7] or not any(b['month']==month for b in record['budgets'].values()):raise ValueError('Review an existing budget first')
            reviews=record.setdefault('budget_reviews',[])
            if month in reviews:return False
            if len(reviews)>=1200:raise ValueError('Review history full')
            reviews.append(month);reviews.sort();record['revision']+=1
            return True
        if area=="ledger_archive": return activate_archive(data,payload,user)
        if area=="opening_balance": return change_opening_balance(data,payload,user)
        if area=="split": return change_split(data,payload,user)
        if area=="settlement": return change_settlement(data,payload,user)
        if area=="entry": return change_entry(data,payload,user)
        if area=="import": return bank_import.commit(data,user,payload)
        if area=="account": return finance_pots.change(data,payload,user,now)
        if area=="rule": return change_rule(data,payload,user)
        if area=="plan": return advance_contract(data,payload,user) if payload.get("action")=="advance" else change_plan(data,payload,user)
        if area=="template": return change_templates(data,payload,user,now.date())
    raise ValueError("Invalid action")

def export_record(data,module,user,rid):
    record=deepcopy(require(collection(data,module),rid,user,True))
    # Owner-only export; access grants and device opt-ins are never portable.
    for key in ("owner","members","revision","quick_actions","reminders","reminder_sent"): record.pop(key,None)
    # Shared identities must not be copied into a restored private book.
    if module=="finance":
        if record.get("account"): record["account"]=finance_pots.export(record["account"],user,finance_pots.income_of(data,rid,user))
        identities=sorted({record_id for row in record.get("splits",{}).values() for record_id in (row["payer"],*row["shares"])} | {record_id for row in record.get("settlements",{}).values() for record_id in (row["sender"],row["recipient"])})
        aliases={key:f"participant-{i+1}" for i,key in enumerate(identities)}
        splits=record.pop("splits",{})
        settlements=record.pop("settlements",{})
        if splits or settlements:
            record["shared_ledger_archive"]={"splits":{k:{**v,"payer":aliases[v["payer"]],"shares":{aliases[p]:a for p,a in v["shares"].items()}} for k,v in splits.items()},"settlements":{k:{**v,"sender":aliases[v["sender"]],"recipient":aliases[v["recipient"]]} for k,v in settlements.items()}}
    for group in ("events","entries"):
        for row in record.get(group,{}).values(): row.pop("author",None)
    result={"format":"alltagshub-private","schema":1,"module":module,"record":record}
    if len(json.dumps(result,ensure_ascii=False).encode())>8*1024*1024: raise ValueError("Export too large")
    return result

def restore_record(data,module,user,active_users,doc,now):
    """Import as a NEW private record, never copy permissions or device opt-ins."""
    if not isinstance(doc,dict) or doc.get("format")!="alltagshub-private" or type(doc.get("schema")) is not int or doc["schema"]!=1 or doc.get("module")!=module: raise ValueError("Invalid backup")
    if len(json.dumps(doc,ensure_ascii=False,allow_nan=False).encode())>8*1024*1024: raise ValueError("Backup too large")
    source=doc.get("record")
    if not isinstance(source,dict): raise ValueError("Invalid backup")
    rid=uuid4().hex
    payload={"action":"create","id":rid,"name":source.get("name"),"birth":source.get("birth",""),"profile_type":source.get("profile_type","baby"),"currency":source.get("currency","EUR")}
    mutate(data,module,payload,user,active_users,now)
    record=collection(data,module)[rid]
    groups=("events",) if module=="family" else ("entries","budgets","contracts","goals","templates","rules")
    for group in groups:
        rows=source.get(group,{})
        if not isinstance(rows,dict) or len(rows)>(10000 if group in ("events","entries") else 1000): raise ValueError("Invalid backup records")
        for key,row in rows.items():
            identifier(key)
            if not isinstance(row,dict) or row.get("id")!=key: raise ValueError("Invalid backup row")
            p={**row,"action":"add","revision":record["revision"]}
            if module=="family":
                running=row.get("end")==""
                p.update(profile_id=rid,running=running,end=row.get("end",""))
                mutate(data,module,{**p,"area":"event"},user,active_users,now)
                if running:
                    start=timestamp(row.get("start"))
                    if datetime.fromisoformat(start)>now: raise ValueError("Invalid running timer")
                    record["events"][key]["start"]=start
            elif group=="entries": mutate(data,module,{**p,"area":"entry","book_id":rid},user,active_users,now)
            elif group=="templates": mutate(data,module,{**p,"area":"template","book_id":rid,"automatic":False},user,active_users,now)
            elif group=="rules": mutate(data,module,{**p,"area":"rule","book_id":rid},user,active_users,now)
            else: mutate(data,module,{**p,"area":"plan","book_id":rid,"collection":group},user,active_users,now)
    if module=="finance":
        from .household_ledger import restore
        restore(record,source)
        opening=source.get("opening_balances",{})
        if not isinstance(opening,dict) or len(opening)>1200: raise ValueError("Invalid opening balances")
        for month,amount in opening.items():
            change_opening_balance(data,{"book_id":rid,"revision":record["revision"],"action":"set","month":month,"amount":amount},user)
        reviews=source.get('budget_reviews',[])
        if not isinstance(reviews,list) or len(reviews)>1200 or any(not isinstance(m,str) or len(m)!=7 or day(m+'-01')!=m+'-01' for m in reviews) or len(set(reviews))!=len(reviews):raise ValueError('Invalid review history')
        if reviews:record['budget_reviews']=sorted(reviews)
        if source.get("account"):
            mine=finance_pots.restore(record,source["account"],user)
            if mine: data.setdefault("account_income",{})[rid]={user:mine}
        if "shared_ledger_archive" in source:
            record["shared_ledger_archive"]=clean_archive(record,source["shared_ledger_archive"])
    return rid

def in_school_break(day,breaks):
    """True only for a confirmed school-break day (end exclusive); unknown status (no data) never suppresses."""
    key=day.isoformat()
    return any(isinstance(b,dict) and str(b.get("start",""))<=key<str(b.get("end","")) for b in breaks or ())

def due_reminders(data,now,enabled_modules,breaks=()):
    """Owner-only generic reminder hints; no private content in the message.

    Lessons set to "cancel during school holidays" do not trigger a reminder on a
    confirmed school-break day. Without confirmed holiday data the reminder stays.
    """
    day_key=now.date().isoformat()
    result=[]
    for module in enabled_modules:
        for record in collection(data,module).values():
            if not record.get("reminders",False) or record.get("reminder_sent")==day_key: continue
            if module=="family":
                summary=family_detail(record,{},now)
                due=any(not row.get("manually_cancelled",False) and datetime.fromisoformat(row["occurrence"]).astimezone(now.tzinfo).date()==now.date() and not (row.get("kind")=="lesson" and row.get("school_break_pause") is True and in_school_break(now.date(),breaks)) for row in summary["upcoming"]) or any(datetime.fromisoformat(row["start"]).astimezone(now.tzinfo).date()<=now.date() for row in summary["organization"]["open_todos"])
            else:
                due=any(contract_reminder_due(row,day_key) for row in record["contracts"].values())
            if due: result.append((module,record["id"],record["owner"]))
    return result
