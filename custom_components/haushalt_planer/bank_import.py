"""Bank statement import for finance books (0.62.0).

Reads CSV exports and CAMT.052/053 XML from German and other European banks. Nothing leaves
Home Assistant: the file is parsed here, shown as a preview, and only confirmed rows become
booked entries. Every row carries an import key, so importing the same statement twice, or
an overlapping one, adds nothing twice.
"""
import csv
import hashlib
import io
import re
from datetime import date
from uuid import uuid4
from xml.etree import ElementTree

from .private_records import require, expected_revision, text
from .finance import categorize
from .finance_pots import attach_import, entered_by_hand
from .currency import CURRENCIES, SIGNS

MAX_BYTES = 2 * 1024 * 1024
MAX_ROWS = 5000
DEFAULT_CATEGORY = "Bank"

DATE_HEADERS = ("buchungstag", "buchungsdatum", "datum", "date", "booking date", "valuta", "wertstellung", "value date", "transaction date")
AMOUNT_HEADERS = ("betrag", "betrag (eur)", "betrag in eur", "umsatz", "amount", "betrag (€)", "amount (eur)", "amount (usd)", "amount (gbp)", "betrag (chf)", "betrag in chf")
DEBIT_HEADERS = ("soll", "ausgang", "debit", "lastschrift")
CREDIT_HEADERS = ("haben", "eingang", "credit", "gutschrift")
TEXT_HEADERS = ("verwendungszweck", "buchungstext", "beschreibung", "description", "purpose", "details", "vorgang")
PARTY_HEADERS = ("beguenstigter/zahlungspflichtiger", "begünstigter/zahlungspflichtiger", "zahlungsempfänger", "zahlungsempfaenger", "empfänger", "auftraggeber", "name zahlungsbeteiligter", "name", "payee", "counterparty", "gegenkonto name")
SIGN_HEADERS = ("soll/haben", "s/h", "debit/credit")


def _norm(value):
    return " ".join(str(value or "").replace("﻿", "").strip().strip('"').casefold().split())


MARKS = re.compile(r"[\s\xa0]|" + SIGNS + "|" + "|".join(CURRENCIES), re.I)


def parse_amount(value):
    """German and English money text to integer cents. '1.234,56' and '1,234.56' both work."""
    s = MARKS.sub("", str(value or "").replace("−", "-"))
    if not s:
        return None
    negative = s.startswith("-") or s.endswith("-") or (s.startswith("(") and s.endswith(")"))
    s = s.strip("+-()")
    if re.fullmatch(r"\d{1,3}(\.\d{3})+(,\d{1,2})?|\d+(,\d{1,2})?", s):
        s = s.replace(".", "").replace(",", ".")
    elif re.fullmatch(r"\d{1,3}(,\d{3})+(\.\d{1,2})?|\d+(\.\d{1,2})?", s):
        s = s.replace(",", "")
    else:
        return None
    whole, _, frac = s.partition(".")
    cents = int(whole or "0") * 100 + int((frac + "00")[:2])
    return -cents if negative else cents


def parse_day(value):
    s = str(value or "").strip()
    m = re.fullmatch(r"(\d{4})-(\d{2})-(\d{2})(?:T.*)?", s)
    if m:
        y, mo, d = map(int, m.groups())
    else:
        m = re.fullmatch(r"(\d{1,2})[./](\d{1,2})[./](\d{2}|\d{4})", s)
        if not m:
            return None
        d, mo, y = int(m[1]), int(m[2]), int(m[3])
        if y < 100:
            y += 2000
    try:
        result = date(y, mo, d)
    except ValueError:
        return None
    return result.isoformat() if 2000 <= result.year <= 2200 else None


def import_key(day, cents, party, purpose, reference=""):
    if reference:
        basis = "ref|" + reference.strip()
    else:
        basis = "|".join((day, str(cents), _norm(party), _norm(purpose)))
    return hashlib.sha256(basis.encode("utf-8")).hexdigest()[:32]


def _row(day, cents, party, purpose, reference=""):
    if day is None or cents is None or cents == 0:
        return None
    note = " · ".join(x for x in (" ".join(str(party or "").split()), " ".join(str(purpose or "").split())) if x)[:1000]
    return {"date": day, "amount": abs(cents), "direction": "expense" if cents < 0 else "income", "note": note, "category": DEFAULT_CATEGORY, "import_key": import_key(day, cents, party, purpose, reference)}


def _pick(header, names):
    """First column matching the most specific name; names are listed by priority."""
    for name in names:
        if name in header:
            return header.index(name)
    for name in names:
        for i, h in enumerate(header):
            if h.startswith(name):
                return i
    return None


def parse_csv(content):
    lines = content.splitlines()
    # Banks put account details above the table; the header is the first line naming a date and an amount.
    start = None
    for i, line in enumerate(lines[:40]):
        low = _norm(line)
        if any(h in low for h in DATE_HEADERS) and any(h in low for h in AMOUNT_HEADERS + DEBIT_HEADERS + CREDIT_HEADERS):
            start = i
            break
    if start is None:
        raise ValueError("No transaction table found")
    sample = lines[start]
    delimiter = max((";", ",", "\t", "|"), key=sample.count)
    reader = csv.reader(io.StringIO("\n".join(lines[start:])), delimiter=delimiter)
    header = [_norm(h) for h in next(reader)]
    i_date = _pick(header, DATE_HEADERS)
    i_amount = _pick(header, AMOUNT_HEADERS)
    i_debit = _pick(header, DEBIT_HEADERS)
    i_credit = _pick(header, CREDIT_HEADERS)
    i_text = _pick(header, TEXT_HEADERS)
    i_party = _pick(header, PARTY_HEADERS)
    i_sign = _pick(header, SIGN_HEADERS)
    if i_date is None or (i_amount is None and i_debit is None and i_credit is None):
        raise ValueError("No transaction table found")
    rows = []
    for cells in reader:
        if not any(c.strip() for c in cells):
            continue
        get = lambda i: cells[i] if i is not None and i < len(cells) else ""
        cents = parse_amount(get(i_amount)) if i_amount is not None else None
        if cents is None:
            debit, credit = parse_amount(get(i_debit)), parse_amount(get(i_credit))
            cents = (credit or 0) - abs(debit or 0) if (debit or credit) else None
        if cents is not None and i_sign is not None and _norm(get(i_sign)) in ("s", "soll", "debit", "d", "dbit"):
            cents = -abs(cents)
        row = _row(parse_day(get(i_date)), cents, get(i_party), get(i_text))
        if row:
            rows.append(row)
        if len(rows) > MAX_ROWS:
            raise ValueError("Too many rows")
    return rows


def _local(tag):
    return tag.rsplit("}", 1)[-1]


def _find(node, *path):
    for part in path:
        node = next((c for c in node if _local(c.tag) == part), None) if node is not None else None
    return node


def _text(node, *path):
    found = _find(node, *path)
    return (found.text or "").strip() if found is not None and found.text else ""


def parse_camt(content):
    # No DTDs or entities: a statement never needs them, and refusing them blocks entity attacks.
    if re.search(r"<!DOCTYPE|<!ENTITY", content, re.I):
        raise ValueError("Invalid statement")
    try:
        root = ElementTree.fromstring(content)
    except ElementTree.ParseError as err:
        raise ValueError("Invalid statement") from err
    rows = []
    for entry in root.iter():
        if _local(entry.tag) != "Ntry":
            continue
        status = _text(entry, "Sts") or _text(entry, "Sts", "Cd")
        if status and status.upper() not in ("BOOK", "BOOKED"):
            continue
        amount = _find(entry, "Amt")
        cents = parse_amount(amount.text if amount is not None else "")
        if cents is None:
            continue
        if _text(entry, "CdtDbtInd").upper() == "DBIT":
            cents = -abs(cents)
        day = parse_day(_text(entry, "BookgDt", "Dt") or _text(entry, "BookgDt", "DtTm") or _text(entry, "ValDt", "Dt"))
        details = _find(entry, "NtryDtls", "TxDtls")
        purpose = " ".join(x.text.strip() for x in (details.iter() if details is not None else []) if _local(x.tag) == "Ustrd" and x.text) or _text(entry, "AddtlNtryInf")
        party = ""
        if details is not None:
            parties = _find(details, "RltdPties")
            if parties is not None:
                party = _text(parties, "Cdtr", "Nm") or _text(parties, "Cdtr", "Pty", "Nm") if cents < 0 else _text(parties, "Dbtr", "Nm") or _text(parties, "Dbtr", "Pty", "Nm")
        reference = _text(entry, "AcctSvcrRef") or (_text(details, "Refs", "AcctSvcrRef") if details is not None else "")
        row = _row(day, cents, party, purpose, reference)
        if row:
            rows.append(row)
        if len(rows) > MAX_ROWS:
            raise ValueError("Too many rows")
    return rows


def parse_statement(content):
    if not isinstance(content, str) or not content.strip():
        raise ValueError("Empty statement")
    if len(content.encode("utf-8")) > MAX_BYTES:
        raise ValueError("Statement too large")
    stripped = content.lstrip("﻿ \r\n\t")
    rows = parse_camt(stripped) if stripped.startswith("<") else parse_csv(stripped)
    if not rows:
        raise ValueError("No transactions found")
    return rows


def preview(data, user, payload):
    book = require(data.get("books", {}), payload.get("book_id"), user)
    rows = parse_statement(payload.get("document"))
    known = {r.get("import_key") for r in book["entries"].values() if r.get("import_key")}
    fresh = [r for r in rows if r["import_key"] not in known]
    seen = set()
    unique = []
    for r in fresh:
        if r["import_key"] not in seen:
            seen.add(r["import_key"])
            unique.append(r)
    for r in unique:
        r["category"] = categorize(book, r["direction"], r.get("note", "")) or r.get("category") or DEFAULT_CATEGORY
    # A booking somebody entered and assigned in the household account is the same movement, not a second one.
    same = entered_by_hand(book, unique)
    unique = [r for r in unique if r["import_key"] not in same]
    income = sum(r["amount"] for r in unique if r["direction"] == "income")
    expense = sum(r["amount"] for r in unique if r["direction"] == "expense")
    return {"total": len(rows), "new": len(unique), "duplicates": len(rows) - len(unique) - len(same), "matched": len(same), "income": income, "expense": expense, "first": min((r["date"] for r in unique), default=""), "last": max((r["date"] for r in unique), default=""), "rows": unique[:20]}


def add_rows(book, rows, user, source):
    """Book new rows once. Returns the number added."""
    known = {r.get("import_key") for r in book["entries"].values() if r.get("import_key")}
    added = 0
    same = entered_by_hand(book, [r for r in {r["import_key"]: r for r in rows}.values() if r["import_key"] not in known])
    for r in rows:
        if r["import_key"] in known:
            continue
        if r["import_key"] in same:
            attach_import(book, same[r["import_key"]], r, source)
            known.add(r["import_key"])
            continue
        if len(book["entries"]) >= 10000:
            raise ValueError("Entry limit")
        rid = uuid4().hex
        book["entries"][rid] = {"id": rid, "amount": int(r["amount"]), "direction": r["direction"], "status": "booked", "date": r["date"], "category": text(categorize(book, r["direction"], r.get("note", "")) or r.get("category") or DEFAULT_CATEGORY, 80, True), "note": text(r.get("note", ""), 1000), "author": user, "import_key": r["import_key"], "source": source}
        known.add(r["import_key"])
        added += 1
    if added or same:
        book["revision"] += 1
    return added


def commit(data, user, payload):
    if payload.get("confirmation") != "IMPORT_BANK":
        raise ValueError("Confirmation required")
    book = require(data.get("books", {}), payload.get("book_id"), user)
    expected_revision(book, payload)
    rows = parse_statement(payload.get("document"))
    before = book["revision"]
    add_rows(book, rows, user, "file")
    return book["revision"] != before
