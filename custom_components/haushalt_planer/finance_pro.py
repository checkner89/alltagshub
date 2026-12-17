"""Pure Finance Pro calculations. All money is integer EUR minor units.

These helpers do not write entries, initiate payments or access other books.
Callers must authorize access to the selected book before projecting its data.
"""
from datetime import date
from collections import defaultdict
from .private_records import integer, day, user_id
from .finance_templates import advance, FREQUENCIES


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


def recurring_candidates(book):
    """Conservative suggestions: same note/category/amount in three consecutive months."""
    groups = defaultdict(set)
    for row in book["entries"].values():
        note = " ".join(row.get("note", "").casefold().split())
        if row["status"] == "booked" and row["direction"] == "expense" and note:
            key = (note, row["category"], row["amount"])
            d = date.fromisoformat(day(row["date"]))
            groups[key].add(d.year * 12 + d.month - 1)
    result = []
    for (note, category, amount), months in sorted(groups.items()):
        latest = max(months)
        if {latest, latest - 1, latest - 2} <= months:
            result.append({"note": note, "category": category, "amount": amount,
                           "observed_months": len(months)})
    return result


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
