"""Local finance books. Monetary values are integer minor units, never floats."""
from copy import deepcopy
from .private_records import text, identifier, user_id, members, can_access, require, expected_revision, integer, day

from .currency import CURRENCIES

def guard_entry(book,old,row=None):
    from .finance_pots import guard_entry as guard
    guard(book,old,row)

def read_finance(data,user):
    return [deepcopy(p) for p in data.get("books",{}).values() if can_access(p,user)]

def change_finance(data,payload,user,active_users):
    user=user_id(user)
    if user not in active_users: raise PermissionError("Inactive user")
    action=payload.get("action")
    books=data.setdefault("books",{})
    rid=identifier(payload.get("id"))
    if action=="create":
        name=text(payload.get("name"),80,True)
        currency=payload.get("currency","EUR")
        if currency not in CURRENCIES: raise ValueError("Unsupported currency")
        if rid in books:
            old=require(books,rid,user,True)
            if old["name"]==name and old["currency"]==currency: return False
            raise ValueError("ID already exists")
        if len(books)>=100: raise ValueError("Book limit")
        books[rid]={"id":rid,"owner":user,"members":[],"name":name,"currency":currency,"revision":0,"entries":{},"budgets":{},"contracts":{},"goals":{},"templates":{},"rules":{}}
        return True
    book=require(books,rid,user,True)
    expected_revision(book,payload)
    if action=="edit":
        values={"name":text(payload.get("name"),80,True)}
    elif action=="share":
        values={"members":members(payload.get("members"),user,active_users)}
        allowed={user,*values["members"]}
        referenced={person for row in book.get("splits",{}).values() for person in (row["payer"],*row["shares"])}
        referenced.update(person for row in book.get("settlements",{}).values() for person in (row["sender"],row["recipient"]))
        if not referenced<=allowed: raise ValueError("Remove related splits and settlements before removing a member")
    elif action=="delete":
        if payload.get("confirmation")!="DELETE": raise ValueError("Confirmation required")
        del books[rid]
        return True
    else: raise ValueError("Unknown finance action")
    if all(book[k]==v for k,v in values.items()): return False
    book.update(values)
    book["revision"]+=1
    return True

def change_entry(data,payload,user):
    book=require(data.get("books",{}),payload.get("book_id"),user)
    entries=book["entries"]
    rid=identifier(payload.get("id"))
    action=payload.get("action")
    old=entries.get(rid)
    if action=="add" and old:
        if old["author"]==user: return False
        raise PermissionError("Record not accessible")
    expected_revision(book,payload)
    if action=="delete":
        if not old or payload.get("confirmation")!="DELETE": raise ValueError("Confirmation required")
        if rid in book.get("splits",{}): raise ValueError("Remove split before deleting booking")
        guard_entry(book,old)
        for key,link in list(book.get('receipts',{}).items()):
            if link['entry']==rid: del book['receipts'][key]
        del entries[rid]
    elif action in ("add","edit"):
        if action=="edit" and not old: raise ValueError("Unknown entry")
        if action=="add" and len(entries)>=10000: raise ValueError("Entry limit")
        direction=payload.get("direction")
        status=payload.get("status","booked")
        if direction not in ("income","expense") or status not in ("booked","planned"): raise ValueError("Invalid entry type")
        row={"id":rid,"amount":integer(payload.get("amount"),1,10**11),"direction":direction,"status":status,"date":day(payload.get("date")),"category":text(payload.get("category"),80,True),"note":text(payload.get("note",""),1000),"author":old["author"] if old else user}
        if old and old.get("project") and direction=="expense": row["project"]=old["project"]
        if old and any(link["entry"]==rid for link in book.get("receipts",{}).values()) and any(row[k]!=old[k] for k in ("amount","direction","status","date","note","category")):
            raise ValueError("Unlink receipt before editing")
        source=old or payload
        if source.get("import_key"):
            row["import_key"]=text(source["import_key"],64,True); row["source"]=source.get("source") if source.get("source") in ("file","bank") else "file"
        if old==row: return False
        if rid in book.get("splits",{}) and any(row[k]!=old[k] for k in ("amount","direction","status")): raise ValueError("Remove split before changing amount or booking type")
        if old: guard_entry(book,old,row)
        entries[rid]=row
    else: raise ValueError("Unknown entry action")
    book["revision"]+=1
    return True

def totals(book,month=None):
    rows=[r for r in book["entries"].values() if month is None or r["date"][:7]==month]
    result={}
    for status in ("booked","planned"):
        income=sum(r["amount"] for r in rows if r["status"]==status and r["direction"]=="income")
        expense=sum(r["amount"] for r in rows if r["status"]==status and r["direction"]=="expense")
        result[status]={"income":income,"expense":expense,"balance":income-expense}
    return result

def change_plan(data,payload,user):
    book=require(data.get("books",{}),payload.get("book_id"),user)
    collection=payload.get("collection")
    if collection not in ("budgets","contracts","goals"): raise ValueError("Invalid collection")
    rows=book[collection]
    rid=identifier(payload.get("id"))
    action=payload.get("action")
    old=rows.get(rid)
    expected_revision(book,payload)
    if action=="delete":
        if not old or payload.get("confirmation")!="DELETE": raise ValueError("Confirmation required")
        del rows[rid]
    elif action in ("add","edit"):
        if action=="edit" and not old: raise ValueError("Unknown record")
        if action=="add" and old: raise ValueError("ID already exists")
        if not old and len(rows)>=1000: raise ValueError("Record limit")
        row={"id":rid,"title":text(payload.get("title"),100,True),"amount":integer(payload.get("amount"),1,10**11)}
        if collection=="budgets":
            month=text(payload.get("month"),7,True)
            day(month+"-01")
            row.update(month=month,category=text(payload.get("category"),80,True))
            if any(x["id"]!=rid and x["month"]==month and x["category"].casefold()==row["category"].casefold() for x in rows.values()): raise ValueError("Duplicate budget")
        elif collection=="contracts":
            interval=payload.get("interval")
            if interval not in ("monthly","quarterly","halfyearly","yearly"): raise ValueError("Invalid interval")
            next_date=day(payload.get("next_date"))
            row.update(interval=interval,next_date=next_date,note=text(payload.get("note",""),1000),provider=text(payload.get("provider",""),120),reference=text(payload.get("reference",""),160),cancellation_date=day(payload["cancellation_date"]) if payload.get("cancellation_date") else "",anchor_day=integer(payload.get("anchor_day",int(next_date[-2:])),1,31))
            # Optional additive fields, compatible with finance books from earlier versions.
            kind=payload.get("contract_type",(old or {}).get("contract_type","contract"))
            status=payload.get("contract_status",(old or {}).get("contract_status","active"))
            if kind not in ("contract","subscription") or status not in ("active","notice_sent","confirmed","ended"):
                raise ValueError("Invalid contract type or status")
            details={}
            for key in ("start_date","end_date","trial_until","notice_date"):
                value=payload.get(key,(old or {}).get(key,""))
                details[key]=day(value) if value else ""
            if details["start_date"] and any(details[key] and details[key]<details["start_date"] for key in ("end_date","trial_until","notice_date")):
                raise ValueError("Invalid contract dates")
            if status in ("confirmed","ended") and not details["end_date"]:
                raise ValueError("Confirm the contract end date")
            if status=="notice_sent" and not details["notice_date"]:
                raise ValueError("Enter the notice date")
            # Existing records remain unchanged until edited. No automatic termination or bank action.
            row.update(contract_type=kind,contract_status=status,contract_category=text(payload.get("contract_category",(old or {}).get("contract_category","")),80),**details)
        else:
            row.update(saved=integer(payload.get("saved",0),0,10**11),target_date=day(payload["target_date"]) if payload.get("target_date") else "")
        if old==row: return False
        rows[rid]=row
    else: raise ValueError("Unknown plan action")
    book["revision"]+=1
    return True

def budget_progress(book,month):
    day(month+"-01")
    result=[]
    for row in book["budgets"].values():
        if row["month"]!=month: continue
        spent=sum(x["amount"] for x in book["entries"].values() if x["status"]=="booked" and x["direction"]=="expense" and x["date"][:7]==month and x["category"].casefold()==row["category"].casefold())
        result.append({**row,"spent":spent,"remaining":row["amount"]-spent})
    return result


# Category rules for imported bookings (0.67.0). A rule matches a text in the booking note.
MAX_RULES=100
RULE_DIRECTIONS=("any","income","expense")
IMPORT_CATEGORY="Bank"

def categorize(book,direction,note):
    """Category of the first matching rule, or None."""
    haystack=str(note or "").casefold()
    for rule in book.get("rules",{}).values():
        if rule["direction"] in ("any",direction) and rule["match"].casefold() in haystack:
            return rule["category"]
    return None

def change_rule(data,payload,user):
    book=require(data.get("books",{}),payload.get("book_id"),user)
    expected_revision(book,payload)
    rules=book.setdefault("rules",{})
    action=payload.get("action")
    if action=="apply":
        changed=0
        for row in book["entries"].values():
            if not row.get("import_key") or row["category"]!=IMPORT_CATEGORY: continue
            category=categorize(book,row["direction"],row["note"])
            if category and category!=row["category"]:
                row["category"]=category; changed+=1
        if not changed: return False
        book["revision"]+=1
        return True
    rid=identifier(payload.get("id"))
    if action=="delete":
        if rid not in rules: raise ValueError("Unknown rule")
        del rules[rid]
    elif action in ("add","edit"):
        if action=="edit" and rid not in rules: raise ValueError("Unknown rule")
        if action=="add" and rid not in rules and len(rules)>=MAX_RULES: raise ValueError("Rule limit")
        match=text(payload.get("match"),60,True)
        if len(match)<2: raise ValueError("Invalid text")
        direction=payload.get("direction","any")
        if direction not in RULE_DIRECTIONS: raise ValueError("Invalid rule")
        row={"id":rid,"match":match,"category":text(payload.get("category"),80,True),"direction":direction}
        if rules.get(rid)==row: return False
        if any(x["id"]!=rid and x["match"].casefold()==match.casefold() and x["direction"]==direction for x in rules.values()): raise ValueError("Duplicate rule")
        rules[rid]=row
    else: raise ValueError("Unknown rule action")
    book["revision"]+=1
    return True
