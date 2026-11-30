"""Local finance books. Monetary values are integer minor units, never floats."""
from copy import deepcopy
from .private_records import text, identifier, user_id, members, can_access, require, expected_revision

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
