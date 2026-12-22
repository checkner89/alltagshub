"""Optional read-only bank sync for finance books through Enable Banking (0.62.0).

Uses Enable Banking's free restricted mode for personal use: the household registers its own
application at enablebanking.com and links its own accounts. Alltagshub only reads bookings
and balances; it never starts payments. The application key stays in Home Assistant and is
never sent to a browser. Bank logins and TANs happen on the bank's own pages.
"""
import secrets
from datetime import date, datetime, timedelta, timezone

from .bank_import import import_key

API = "https://api.enablebanking.com"
CALLBACK_PATH = "/api/haushalt_planer/bank_callback"
PENDING_MINUTES = 15
CONSENT_DAYS = 90
MAX_PAGES = 20
MAX_LINKS = 10


def initial():
    return {"schema": 1, "app_id": "", "key": "", "links": {}, "pending": {}}


def valid_store(value):
    return isinstance(value, dict) and value.get("schema") == 1 and isinstance(value.get("links"), dict) and isinstance(value.get("pending"), dict)


def clean_app_id(value):
    value = str(value or "").strip()
    if not 8 <= len(value) <= 80 or not all(c.isalnum() or c in "-_" for c in value):
        raise ValueError("Invalid application id")
    return value


def clean_key(value):
    value = str(value or "").strip()
    if len(value) > 8000 or "PRIVATE KEY-----" not in value:
        raise ValueError("Invalid private key")
    return value


def token(app_id, key, now=None):
    """Short-lived RS256 JWT as Enable Banking requires (kid = application id)."""
    import jwt  # PyJWT ships with Home Assistant
    issued = int((now or datetime.now(timezone.utc)).timestamp())
    return jwt.encode({"iss": "enablebanking.com", "aud": "api.enablebanking.com", "iat": issued, "exp": issued + 3600}, key, algorithm="RS256", headers={"kid": app_id, "typ": "JWT"})


def new_pending(store, user, book_id, now, app=False):
    """One short-lived state per authorization; expired ones are dropped."""
    pending = store.setdefault("pending", {})
    for state, row in list(pending.items()):
        if row.get("expires", "") < now.isoformat():
            pending.pop(state, None)
    if len(pending) > 20:
        raise ValueError("Too many pending connections")
    state = secrets.token_urlsafe(24)
    pending[state] = {"user": user, "book": book_id, "expires": (now + timedelta(minutes=PENDING_MINUTES)).isoformat(), **({"app": True} if app else {})}
    return state


def take_pending(store, state, now):
    row = store.get("pending", {}).pop(str(state or ""), None)
    if not row or row.get("expires", "") < now.isoformat():
        return None
    return row


def masked_iban(value):
    value = "".join(str(value or "").split())
    return value[:4] + " … " + value[-4:] if len(value) > 8 else value


def links_for(store, book_id):
    return [dict(x) for x in store.get("links", {}).get(book_id, [])]


def add_session(store, book_id, user, session, now):
    """Remember the accounts of a new bank session for one book."""
    links = store.setdefault("links", {}).setdefault(book_id, [])
    valid_until = str((session.get("access") or {}).get("valid_until") or (now + timedelta(days=CONSENT_DAYS)).isoformat())
    bank = (session.get("aspsp") or {}).get("name", "")
    added = 0
    for account in session.get("accounts") or []:
        uid = str(account.get("uid") or "")
        if not uid or any(x["uid"] == uid for x in links):
            continue
        if len(links) >= MAX_LINKS:
            break
        iban = ((account.get("account_id") or {}).get("iban")) or ""
        links.append({"uid": uid, "session": str(session.get("session_id") or ""), "owner": user, "bank": str(bank)[:80], "name": str(account.get("name") or account.get("product") or bank or "Konto")[:80], "iban": masked_iban(iban), "valid_until": valid_until[:40], "last_sync": ""})
        added += 1
    return added


def transaction_rows(uid, transactions):
    """Enable Banking transactions to import rows. Only booked transactions count."""
    rows = []
    for tx in transactions or []:
        if str(tx.get("status") or "BOOK").upper() not in ("BOOK", "BOOKED"):
            continue
        amount = (tx.get("transaction_amount") or {}).get("amount")
        try:
            cents = round(float(str(amount)) * 100)
        except (TypeError, ValueError):
            continue
        if cents == 0:
            continue
        if str(tx.get("credit_debit_indicator") or "").upper() == "DBIT":
            cents = -abs(cents)
        else:
            cents = abs(cents)
        day = str(tx.get("booking_date") or tx.get("value_date") or tx.get("transaction_date") or "")[:10]
        try:
            date.fromisoformat(day)
        except ValueError:
            continue
        party = ((tx.get("creditor") if cents < 0 else tx.get("debtor")) or {}).get("name", "") or ""
        info = tx.get("remittance_information") or []
        purpose = " ".join(str(x) for x in info) if isinstance(info, list) else str(info)
        reference = str(tx.get("entry_reference") or tx.get("transaction_id") or "")
        note = " · ".join(x for x in (" ".join(str(party).split()), " ".join(purpose.split())) if x)[:1000]
        rows.append({"date": day, "amount": abs(cents), "direction": "expense" if cents < 0 else "income", "note": note, "category": "Bank", "import_key": import_key(day, cents, party, purpose, ("eb:" + uid + ":" + reference) if reference else "")})
    return rows


def sync_start(link, today):
    """Fetch from a week before the last sync, at most 90 days back."""
    floor = today - timedelta(days=CONSENT_DAYS)
    try:
        last = date.fromisoformat(link.get("last_sync", "")[:10]) - timedelta(days=7)
    except ValueError:
        last = floor
    return max(floor, last).isoformat()
