"""Local finance books. Monetary values are integer minor units, never floats."""
from copy import deepcopy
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
