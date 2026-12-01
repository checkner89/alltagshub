"""Local finance books. Monetary values are integer minor units, never floats."""
from copy import deepcopy
from calendar import monthrange
from datetime import date
from uuid import UUID,uuid5
from .private_records import text, identifier, user_id, members, can_access, require, expected_revision, integer, day

# Initial currency support explicitly restricted to two-decimal EUR.
CURRENCIES=("EUR",)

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
        books[rid]={"id":rid,"owner":user,"members":[],"name":name,"currency":currency,"revision":0,"entries":{},"budgets":{},"contracts":{},"goals":{}}
        return True
    book=require(books,rid,user,True)
    expected_revision(book,payload)
    if action=="edit":
        values={"name":text(payload.get("name"),80,True)}
    elif action=="share":
        values={"members":members(payload.get("members"),user,active_users)}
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
        del entries[rid]
    elif action in ("add","edit"):
        if action=="edit" and not old: raise ValueError("Unknown entry")
        if action=="add" and len(entries)>=10000: raise ValueError("Entry limit")
        direction=payload.get("direction")
        status=payload.get("status","booked")
        if direction not in ("income","expense") or status not in ("booked","planned"): raise ValueError("Invalid entry type")
        row={"id":rid,"amount":integer(payload.get("amount"),1,10**11),"direction":direction,"status":status,"date":day(payload.get("date")),"category":text(payload.get("category"),80,True),"note":text(payload.get("note",""),1000),"author":old["author"] if old else user}
        if old==row: return False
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
            if interval not in ("monthly","quarterly","yearly"): raise ValueError("Invalid interval")
            next_date=day(payload.get("next_date"))
            anchor=old.get("anchor_day",date.fromisoformat(next_date).day) if old and old["next_date"]==next_date else date.fromisoformat(next_date).day
            row.update(interval=interval,next_date=next_date,anchor_day=anchor,note=text(payload.get("note",""),1000))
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


def next_contract_date(value,interval,anchor):
    current=date.fromisoformat(day(value))
    if interval not in ("monthly","quarterly","yearly"): raise ValueError("Invalid interval")
    anchor=integer(anchor,1,31)
    year,month=divmod(current.year*12+current.month-1+{"monthly":1,"quarterly":3,"yearly":12}[interval],12)
    return day(date(year,month+1,min(anchor,monthrange(year,month+1)[1])).isoformat())

def materialize_contract(data,payload,user):
    """Explicit single occurrence, planned only; advance only after atomic validation."""
    book=require(data.get("books",{}),payload.get("book_id"),user)
    expected_revision(book,payload)
    contract=book["contracts"].get(identifier(payload.get("id")))
    if not contract or payload.get("confirmation")!="PLAN": raise ValueError("Confirmation required")
    due=day(payload.get("date"))
    if due!=contract["next_date"]: raise ValueError("Contract changed")
    rid=uuid5(UUID(contract["id"]),"alltagshub-contract:"+book["id"]+":"+due).hex
    entries=book["entries"]
    if rid in entries: raise ValueError("Occurrence already exists")
    if len(entries)>=10000: raise ValueError("Entry limit")
    anchor=contract.get("anchor_day",date.fromisoformat(due).day)
    following=next_contract_date(due,contract["interval"],anchor)
    entries[rid]={"id":rid,"amount":contract["amount"],"direction":"expense","status":"planned","date":due,"category":contract["title"][:80],"note":contract.get("note",""),"author":user}
    contract.update(next_date=following,anchor_day=anchor)
    book["revision"]+=1
    return True
