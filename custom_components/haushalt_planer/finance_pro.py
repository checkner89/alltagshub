"""Pure Finance Pro calculations. All money is integer EUR minor units.

These helpers do not write entries, initiate payments or access other books.
Callers must authorize access to the selected book before projecting its data.
"""
from datetime import date
from collections import defaultdict
from .private_records import integer, day, user_id, identifier, require, expected_revision
from .finance_templates import advance


def allocate(amount, shares, mode="equal"):
    """Allocate cents deterministically; percentages use integer basis points."""
    amount = integer(amount, 1, 10**11)
    if not isinstance(shares, dict) or not 1 <= len(shares) <= 21:
        raise ValueError("Invalid shares")
    for key in shares:
        if user_id(key) != key:
            raise ValueError("Invalid participant")
    if mode == "fixed":
        result = {k: integer(v, 0, amount) for k, v in shares.items()}
        if sum(result.values()) != amount:
            raise ValueError("Shares must sum to amount")
        return result
    if mode == "equal":
        weights = dict.fromkeys(shares, 1)
    elif mode == "percentage":
        weights = {k: integer(v, 0, 10000) for k, v in shares.items()}
        if sum(weights.values()) != 10000:
            raise ValueError("Percentages must sum to 100")
    else:
        raise ValueError("Invalid split mode")
    total = sum(weights.values())
    result = {k: amount * v // total for k, v in weights.items()}
    order = sorted(weights, key=lambda k: (-(amount * weights[k] % total), k))
    for k in order[:amount - sum(result.values())]:
        result[k] += 1
    return result


def split_balances(book, splits, settlements=()):
    """Calculate net claims for current book members only; never move money."""
    allowed = {book["owner"], *book.get("members", [])}
    balances = dict.fromkeys(sorted(allowed), 0)
    seen = set()
    for split in splits:
        entry_id = split["entry_id"]
        if entry_id in seen:
            raise ValueError("Duplicate split")
        seen.add(entry_id)
        entry = book["entries"].get(entry_id)
        payer = split["payer"]
        shares = split["shares"]
        if (not entry or entry["status"] != "booked" or entry["direction"] != "expense"
                or payer not in allowed or not set(shares) <= allowed):
            raise ValueError("Invalid expense split")
        allocations = allocate(entry["amount"], shares, split.get("mode", "equal"))
        balances[payer] += entry["amount"]
        for person, amount in allocations.items():
            balances[person] -= amount
    seen.clear()
    for row in settlements:
        rid, sender, recipient = row["id"], row["sender"], row["recipient"]
        if rid in seen or sender == recipient or sender not in allowed or recipient not in allowed:
            raise ValueError("Invalid settlement")
        seen.add(rid)
        amount = integer(row["amount"], 1, 10**11)
        balances[sender] += amount
        balances[recipient] -= amount
    return balances


def recurring_candidates(book, as_of=None):
    """Conservative suggestions: same note/category/amount in three consecutive months."""
    groups = defaultdict(set)
    for row in book["entries"].values():
        note = " ".join(row.get("note", "").casefold().split())
        if row["status"] == "booked" and row["direction"] == "expense" and note and (as_of is None or row["date"] <= as_of):
            key = (note, row["category"], row["amount"])
            d = date.fromisoformat(day(row["date"]))
            groups[key].add(d.year * 12 + d.month - 1)
    result = []
    current = date.fromisoformat(day(as_of)) if as_of else None
    cutoff = current.year * 12 + current.month - 1 if current else None
    for (note, category, amount), months in sorted(groups.items()):
        latest = max(months)
        if (cutoff is None or latest >= cutoff - 1) and {latest, latest - 1, latest - 2} <= months:
            result.append({"note": note, "category": category, "amount": amount,
                           "observed_months": len(months)})
    return result[:40]


def cashflow(book, start, months, opening_balance):
    """Monthly scenario from planned entries only, not a live bank balance.

    Explicitly excludes templates and contracts to prevent double counting.
    Opening balance is supplied by the caller as of the first day.
    """
    start = day(start)
    if not start.endswith("-01"):
        raise ValueError("Start must be first of month")
    months = integer(months, 1, 24)
    balance = integer(opening_balance, -10**13, 10**13)
    rows = []
    for offset in range(months):
        if int(start[:4]) * 12 + int(start[5:7]) - 1 + offset > 2200 * 12 + 11:
            break
        month = advance(start, offset, 1)[:7]
        income = expense = 0
        for row in book["entries"].values():
            if row["status"] != "planned" or row["date"][:7] != month:
                continue
            if row["direction"] == "income":
                income += row["amount"]
            elif row["direction"] == "expense":
                expense += row["amount"]
        balance += income - expense
        rows.append({"month": month, "income": income, "expense": expense, "balance": balance})
    return rows

def change_split(data, payload, user):
    book = require(data.get("books", {}), payload.get("book_id"), user, True)
    expected_revision(book, payload)
    rid = identifier(payload.get("id"))
    rows = book.get("splits", {})
    action = payload.get("action")
    if action == "delete":
        if rid not in rows or payload.get("confirmation") != "DELETE":
            raise ValueError("Confirmation required")
        updated = dict(rows)
        del updated[rid]
    elif action == "set":
        if rid not in rows and len(rows) >= 10000:
            raise ValueError("Split limit")
        row = {"entry_id": rid, "payer": user_id(payload.get("payer")),
               "mode": payload.get("mode", "equal"), "shares": payload.get("shares")}
        if not isinstance(row["shares"], dict):
            raise ValueError("Invalid shares")
        updated = {**rows, rid: row}
        split_balances(book, updated.values(), book.get("settlements", {}).values())
        if rows.get(rid) == row:
            return False
    else:
        raise ValueError("Invalid split action")
    book["splits"] = updated
    book["revision"] += 1
    return True


def change_settlement(data, payload, user):
    book = require(data.get("books", {}), payload.get("book_id"), user, True)
    expected_revision(book, payload)
    rid = identifier(payload.get("id"))
    rows = book.get("settlements", {})
    action = payload.get("action")
    if action == "delete":
        if rid not in rows or payload.get("confirmation") != "DELETE":
            raise ValueError("Confirmation required")
        updated = dict(rows)
        del updated[rid]
    elif action == "set":
        if rid not in rows and len(rows) >= 1000:
            raise ValueError("Settlement limit")
        row = {"id": rid, "sender": user_id(payload.get("sender")),
               "recipient": user_id(payload.get("recipient")),
               "amount": integer(payload.get("amount"), 1, 10**11),
               "date": day(payload.get("date"))}
        updated = {**rows, rid: row}
        split_balances(book, book.get("splits", {}).values(), updated.values())
        if rows.get(rid) == row:
            return False
    else:
        raise ValueError("Invalid settlement action")
    book["settlements"] = updated
    book["revision"] += 1
    return True


def ledger_projection(book):
    splits = book.get("splits", {})
    settlements = book.get("settlements", {})
    balances = split_balances(book, splits.values(), settlements.values())
    return {"balances": balances, "splits": splits,
            "settlements": sorted(settlements.values(), key=lambda r: (r["date"], r["id"]), reverse=True)}

def change_opening_balance(data, payload, user):
    book = require(data.get("books", {}), payload.get("book_id"), user, True)
    expected_revision(book, payload)
    month = day(payload.get("month", "") + "-01")[:7]
    balances = dict(book.get("opening_balances", {}))
    if payload.get("action") == "delete":
        if month not in balances:
            return False
        del balances[month]
    elif payload.get("action") == "set":
        amount = integer(payload.get("amount"), -10**13, 10**13)
        if balances.get(month) == amount:
            return False
        if month not in balances and len(balances) >= 1200:
            raise ValueError("Opening balance limit")
        balances[month] = amount
    else:
        raise ValueError("Invalid opening balance action")
    book["opening_balances"] = balances
    book["revision"] += 1
    return True

def clean_archive(book, archive):
    """Validate a portable ledger without granting any permissions."""
    if not isinstance(archive, dict):
        raise ValueError("Invalid archive")
    splits, settlements = archive.get("splits", {}), archive.get("settlements", {})
    if not isinstance(splits, dict) or not isinstance(settlements, dict) or len(splits)>10000 or len(settlements)>1000:
        raise ValueError("Invalid archive")
    aliases = set()
    def alias(value):
        if not isinstance(value, str) or value not in {f"participant-{i}" for i in range(1,22)}:
            raise ValueError("Invalid archive participant")
        aliases.add(value)
        return value
    clean_splits, clean_settlements = {}, {}
    for key, row in splits.items():
        identifier(key)
        if not isinstance(row, dict) or row.get("entry_id") != key or not isinstance(row.get("shares"), dict):
            raise ValueError("Invalid archived split")
        shares = {alias(k):v for k,v in row["shares"].items()}
        mode = row.get("mode","equal")
        if mode=="equal":
            shares = dict.fromkeys(shares,1)
        clean_splits[key] = {"entry_id":key,"payer":alias(row.get("payer")),"shares":shares,"mode":mode}
    for key, row in settlements.items():
        identifier(key)
        if not isinstance(row,dict) or row.get("id")!=key:
            raise ValueError("Invalid archived settlement")
        clean_settlements[key] = {"id":key,"sender":alias(row.get("sender")),"recipient":alias(row.get("recipient")),"amount":integer(row.get("amount"),1,10**11),"date":day(row.get("date"))}
    virtual = {"owner":"archive-owner","members":sorted(aliases),"entries":book["entries"]}
    split_balances(virtual,clean_splits.values(),clean_settlements.values())
    return {"splits":clean_splits,"settlements":clean_settlements,"participants":sorted(aliases)}


def activate_archive(data, payload, user):
    book = require(data.get("books",{}),payload.get("book_id"),user,True)
    expected_revision(book,payload)
    if payload.get("confirmation")!="RESTORE" or not book.get("shared_ledger_archive"):
        raise ValueError("Confirmation required")
    if book.get("splits") or book.get("settlements"):
        raise ValueError("Existing shared ledger")
    archive=clean_archive(book,book["shared_ledger_archive"])
    mapping=payload.get("mapping")
    allowed={book["owner"],*book.get("members",[])}
    if not isinstance(mapping,dict) or set(mapping)!=set(archive["participants"]) or any(not isinstance(v,str) or v not in allowed for v in mapping.values()) or len(set(mapping.values()))!=len(mapping):
        raise ValueError("Map each participant to a different authorized member")
    splits={k:{**v,"payer":mapping[v["payer"]],"shares":{mapping[p]:a for p,a in v["shares"].items()}} for k,v in archive["splits"].items()}
    settlements={k:{**v,"sender":mapping[v["sender"]],"recipient":mapping[v["recipient"]]} for k,v in archive["settlements"].items()}
    split_balances(book,splits.values(),settlements.values())
    book.update(splits=splits,settlements=settlements)
    del book["shared_ledger_archive"]
    book["revision"]+=1
    return True


def expense_analysis(book, month):
    """Booked monthly category changes, excluding planned transactions."""
    day(month+"-01")
    year, m=map(int,month.split("-"))
    previous=f"{year-1:04d}-12" if m==1 else f"{year:04d}-{m-1:02d}"
    sums=defaultdict(lambda:[0,0])
    for row in book["entries"].values():
        if row["status"]!="booked" or row["direction"]!="expense":
            continue
        key=row["date"][:7]
        if key in (month,previous):
            sums[row["category"]][int(key==previous)]+=row["amount"]
    return sorted(({"category":k,"current":v[0],"previous":v[1],"change":v[0]-v[1]} for k,v in sums.items()),key=lambda r:(-abs(r["change"]),r["category"]))[:40]
