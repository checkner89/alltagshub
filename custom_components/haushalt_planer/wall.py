"""Wall tablet child lock: a short PIN that keeps children inside the wall view.

The PIN is a convenience lock for a shared tablet, not an access boundary: Home
Assistant authentication and the Alltagshub roles still decide what an account
may do. Only a salted PBKDF2 hash is stored, and verification happens on the
server with a small per-user back-off so the four digits cannot be tried out
quickly from the tablet.
"""
import hashlib
import hmac
import re
import secrets
import time

ITERATIONS=120_000
MAX_FAILURES=5
LOCK_SECONDS=60


def clean_pin(value):
    """'' removes the lock; otherwise 4 to 8 digits."""
    if not isinstance(value,str): raise ValueError('Ungültige PIN.')
    value=value.strip()
    if value and not re.fullmatch(r'\d{4,8}',value): raise ValueError('Die PIN braucht 4 bis 8 Ziffern.')
    return value


def hash_pin(pin,salt=None):
    salt=salt or secrets.token_hex(16)
    digest=hashlib.pbkdf2_hmac('sha256',pin.encode(),bytes.fromhex(salt),ITERATIONS).hex()
    return f'pbkdf2${ITERATIONS}${salt}${digest}'


def check_pin(pin,stored):
    try: kind,rounds,salt,digest=str(stored or '').split('$')
    except ValueError: return False
    if kind!='pbkdf2' or not rounds.isdigit() or not isinstance(pin,str) or not re.fullmatch(r'\d{4,8}',pin): return False
    candidate=hashlib.pbkdf2_hmac('sha256',pin.encode(),bytes.fromhex(salt),int(rounds)).hex()
    return hmac.compare_digest(candidate,digest)


class PinGuard:
    """Per-user failure counter; five wrong tries lock that user out for a minute."""
    def __init__(self,clock=time.monotonic):
        self.clock=clock; self.state={}

    def blocked_for(self,user):
        until=self.state.get(user,(0,0))[1]
        return max(0,int(until-self.clock()+0.999))

    def record(self,user,ok):
        if ok: self.state.pop(user,None); return
        failures,_=self.state.get(user,(0,0))
        failures+=1
        self.state[user]=(0,self.clock()+LOCK_SECONDS) if failures>=MAX_FAILURES else (failures,0)
        if len(self.state)>500: self.state.pop(next(iter(self.state)))
