"""Standalone feasibility kernel: local SQLite, isolated account stores, no HA runtime.

Only a trusted embedding process may provision accounts or issue sessions. This is
not an HTTP server, login service, HA emulator or production synchronization API.
"""
from contextlib import contextmanager
from copy import deepcopy
from datetime import date
from hashlib import sha256
from secrets import token_urlsafe
from threading import RLock
from time import monotonic
import json
import re
import sqlite3

from .shopping import change_shopping
from .platform_core import receipt, record_receipt, protocol_status, STORAGE_SCHEMA

ACCOUNT = re.compile(r"[A-Za-z0-9_-]{1,80}")
SHOP_ACTIONS = frozenset(("shopping_add","shopping_add_many","shopping_edit",
                          "shopping_toggle","shopping_delete","shopping_clear"))
MODULES = ("tasks","shopping","recipes","pantry","meals","maintenance","family",
           "finance","rewards","challenges","projects","ai","calendar","areas")
MAX_SESSIONS = 128
SESSION_SECONDS = 900

class PlatformError(Exception):
    def __init__(self, code):
        super().__init__(code)
        self.code = code

class LocalStore:
    """Trusted local storage. SQLite transactions serialize revision checks/writes."""
    def __init__(self, path):
        self._lock = RLock()
        self._db = sqlite3.connect(str(path), isolation_level=None, check_same_thread=False)
        try:
            self._db.execute("PRAGMA busy_timeout=5000")
            with self.transaction():
                schema = self._db.execute("PRAGMA user_version").fetchone()[0]
                if schema not in (0, STORAGE_SCHEMA):
                    raise PlatformError("storage_incompatible")
                if schema == 0:
                    self._db.execute("CREATE TABLE accounts (id TEXT PRIMARY KEY, state TEXT NOT NULL)")
                    self._db.execute(f"PRAGMA user_version={STORAGE_SCHEMA}")
                else:
                    self._db.execute("SELECT id,state FROM accounts LIMIT 0")
        except Exception:
            self._db.close()
            raise

    @contextmanager
    def transaction(self):
        with self._lock:
            self._db.execute("BEGIN IMMEDIATE")
            try:
                yield
                self._db.execute("COMMIT")
            except BaseException:
                if self._db.in_transaction:
                    self._db.execute("ROLLBACK")
                raise

    def provision(self, account):
        if not isinstance(account,str) or not ACCOUNT.fullmatch(account):
            raise PlatformError("invalid_account")
        with self.transaction():
            self._db.execute("INSERT OR IGNORE INTO accounts VALUES (?,?)",
                             (account, '{"revision":0,"shopping":[]}'))

    def _read(self, account):
        row = self._db.execute("SELECT state FROM accounts WHERE id=?", (account,)).fetchone()
        if row is None:
            raise PlatformError("unauthorized")
        data = json.loads(row[0])
        if not isinstance(data,dict) or type(data.get("revision")) is not int or not isinstance(data.get("shopping"),list):
            raise PlatformError("storage_invalid")
        return data

    def read(self, account):
        with self.transaction():
            return self._read(account)

    def mutate(self, account, payload):
        if not isinstance(payload,dict) or not isinstance(payload.get("action"),str) or payload["action"] not in SHOP_ACTIONS:
            raise PlatformError("unsupported")
        with self.transaction():
            before = self._read(account)
            request_id = payload.get("request_id")
            if not isinstance(request_id,str):
                raise PlatformError("invalid_input")
            try:
                if receipt(before,account,request_id,payload):
                    return before
                if type(payload.get("expected_revision")) is not int or payload["expected_revision"] != before["revision"]:
                    raise PlatformError("conflict")
                candidate = deepcopy(before)
                change_shopping(candidate,payload,date.today())
                candidate["revision"] += 1
                record_receipt(candidate,account,request_id,payload)
                encoded = json.dumps(candidate,allow_nan=False,separators=(",",":"))
            except (TypeError,ValueError,KeyError):
                raise PlatformError("invalid_input") from None
            self._db.execute("UPDATE accounts SET state=? WHERE id=?", (encoded,account))
            return candidate

    def close(self):
        with self._lock:
            self._db.close()

class LocalPlatform:
    """In-process adapter with scoped, expiring, revocable memory-only sessions.

    Session issuance is deliberately not exposed through request(). A production
    host must supply authentication, transport protection and secure OS storage.
    """
    def __init__(self, store, clock=monotonic):
        self.store = store
        self.clock = clock
        self._lock = RLock()
        self._sessions = {}
        self.online = True

    def issue(self, account):
        with self._lock:
            self.store.read(account)
            now = self.clock()
            self._sessions = {k:v for k,v in self._sessions.items() if v[1]>now}
            if len(self._sessions)>=MAX_SESSIONS:
                raise PlatformError("session_limit")
            token = token_urlsafe(32)
            self._sessions[sha256(token.encode()).digest()] = (account,now+SESSION_SECONDS)
            return token

    def revoke(self, token):
        if isinstance(token,str) and len(token)<=128:
            with self._lock:
                self._sessions.pop(sha256(token.encode()).digest(),None)

    def _account(self, token):
        if not isinstance(token,str) or len(token)>128:
            raise PlatformError("session_required")
        key = sha256(token.encode()).digest()
        row = self._sessions.get(key)
        if row is None or row[1]<=self.clock():
            self._sessions.pop(key,None)
            raise PlatformError("session_required")
        return row[0]

    def request(self, token, operation, payload=None):
        with self._lock:
            if not self.online:
                raise PlatformError("offline")
            account = self._account(token)
            if payload is None: payload = {}
            if not isinstance(payload,dict) or any(k in payload for k in ("account","user_id","token","session")):
                raise PlatformError("invalid_input")
            if operation=="platform":
                if payload.get("action")=="status":
                    return {**protocol_status("0.27.9"),"live":False,"mode":"standalone-prototype"}
                if payload.get("action")=="capabilities":
                    return {"modules":{k:k=="shopping" for k in MODULES}}
                raise PlatformError("unsupported")
            if operation=="get":
                if payload: raise PlatformError("invalid_input")
                data=self.store.read(account)
            elif operation=="change":
                data=self.store.mutate(account,payload)
            else:
                raise PlatformError("unsupported")
            # Deliberately minimal projection; never expose receipts or other accounts.
            return {"revision":data["revision"],"shopping":deepcopy(data["shopping"])}
