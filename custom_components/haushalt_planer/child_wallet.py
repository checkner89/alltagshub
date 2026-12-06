"""Account-bound pocket money records and voluntary wishlists; no banking or transfers."""
from datetime import date
from uuid import uuid4
from copy import deepcopy

MAX_CENTS=100_000_000
MAX_ENTRIES=2000
MAX_WISHES=50

def _text(v,limit=120):
    if not isinstance(v,str) or not v.strip() or len(v)>limit: raise ValueError("Invalid text")
    return v.strip()

def _amount(v,minimum=1):
    if type(v) is not int or not minimum<=v<=MAX_CENTS: raise ValueError("Invalid cents")
    return v

def _empty(person):
    return {"person":person,"revision":0,"schedule":{"cents":0,"period":"weekly"},"entries":[],"wishes":[]}

def _wallet(policy,account,person):
    if not account or not person: raise PermissionError()
    row=policy.get("child_wallets",{}).get(account)
    if row is not None and row["person"]!=person: raise PermissionError("Household link changed; original ledger retained")
    return row if row is not None else _empty(person)

def _period(today,period):
    if period=="monthly": return today.strftime("%Y-%m")
    iso=today.isocalendar()
    return f"{iso.year}-W{iso.week:02d}"

def wallet_view(policy,account,person,today):
    row=_wallet(policy,account,person)
    balance=sum(e["cents"] for e in row["entries"])
    schedule=row["schedule"]
    period=_period(today,schedule["period"])
    due=bool(schedule["cents"] and not any(e.get("period_key")==period for e in row["entries"]))
    return {"revision":row["revision"],"balance_cents":balance,"schedule":dict(schedule),"period_key":period,"due":due,
            "entries":deepcopy(list(reversed(row["entries"][-50:]))),"entry_count":len(row["entries"]),
            "wishes":deepcopy(row["wishes"])}

def change_wallet(policy,payload,account,person,today,admin=False):
    row=deepcopy(_wallet(policy,account,person))
    view=wallet_view(policy,account,person,today)
    if type(payload.get("revision")) is not int or payload["revision"]!=row["revision"]: raise ValueError("Ledger changed; reload")
    action=payload.get("action")
    if action=="wallet_admin_schedule" and admin:
        period=payload.get("period")
        if period not in ("weekly","monthly"): raise ValueError("Invalid interval")
        row["schedule"]={"period":period,"cents":_amount(payload.get("cents"),0)}
    elif action in ("wallet_admin_credit","wallet_admin_debit","wallet_admin_period") and admin:
        if len(row["entries"])>=MAX_ENTRIES: raise ValueError("Ledger full")
        if payload.get("confirmation")!="RECORD_MONEY": raise ValueError("Confirmation required")
        if action=="wallet_admin_period":
            if not view["due"] or payload.get("period_key")!=view["period_key"]: raise ValueError("Period already recorded or changed")
            cents=row["schedule"]["cents"]
            entry={"kind":"allowance","label":"","period_key":view["period_key"]}
        else:
            cents=_amount(payload.get("cents")) * (-1 if action=="wallet_admin_debit" else 1)
            entry={"kind":"debit" if cents<0 else "credit","label":_text(payload.get("label"))}
        if not 0<=view["balance_cents"]+cents<=MAX_CENTS: raise ValueError("Insufficient balance or limit")
        row["entries"].append({"id":uuid4().hex,"date":today.isoformat(),"cents":cents,**entry})
    elif action=="wallet_wish_add":
        if len(row["wishes"])>=MAX_WISHES: raise ValueError("Wish limit")
        row["wishes"].append({"id":uuid4().hex,"title":_text(payload.get("title")),"target_cents":_amount(payload.get("cents")),"status":"open"})
    elif action in ("wallet_wish_remove","wallet_admin_wish_done","wallet_admin_wish_reopen"):
        wish=next((x for x in row["wishes"] if x["id"]==payload.get("id")),None)
        if not wish: raise ValueError("Wish missing")
        if action=="wallet_wish_remove":
            if wish["status"]!="open" and not admin: raise PermissionError()
            row["wishes"].remove(wish)
        elif admin: wish["status"]="done" if action=="wallet_admin_wish_done" else "open"
        else: raise PermissionError()
    else: raise PermissionError()
    wallets=policy.setdefault("child_wallets",{})
    if account not in wallets and len(wallets)>=700: raise ValueError("Wallet limit")
    row["revision"]+=1
    wallets[account]=row
