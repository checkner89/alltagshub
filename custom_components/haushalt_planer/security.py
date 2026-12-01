"""Local password protection; HA administrator authorization is still required."""
import hashlib
import hmac
import secrets
from time import monotonic

def hash_password(password):
    if not isinstance(password,str) or not 8<=len(password)<=128:
        raise ValueError('Passwort muss 8 bis 128 Zeichen enthalten.')
    salt=secrets.token_hex(16)
    digest=hashlib.scrypt(password.encode(),salt=bytes.fromhex(salt),n=16384,r=8,p=1,dklen=32).hex()
    return salt+':'+digest

def confirmed_password(password,confirmation,allow_empty=False):
    """Require exact confirmation before hashing; never store the confirmation."""
    if not isinstance(password,str) or not isinstance(confirmation,str) or password!=confirmation:
        raise ValueError('Passwörter stimmen nicht überein.')
    if allow_empty and password=='': return ''
    return hash_password(password)

def verify_password(password,encoded):
    if not isinstance(password,str) or not 8<=len(password)<=128: return False
    try:
        salt,digest=encoded.split(':')
        actual=hashlib.scrypt(password.encode(),salt=bytes.fromhex(salt),n=16384,r=8,p=1,dklen=32).hex()
        return hmac.compare_digest(actual,digest)
    except (ValueError,TypeError,AttributeError): return False

class Access:
    """Independent, bounded admin unlock tokens; global changes revoke all."""
    def __init__(self):
        self.tokens={}
        self.attempts={}
    def _active(self,user):
        now=monotonic()
        records=[r for r in self.tokens.get(user.id,[]) if r[1]>now]
        if records: self.tokens[user.id]=records
        else: self.tokens.pop(user.id,None)
        return records
    def allowed(self,user,token,protected):
        if not user.is_admin: return False
        if not protected: return True
        records=self._active(user)
        if not isinstance(token,str) or not token.isascii() or len(token)!=43: return False
        return any(hmac.compare_digest(token,r[0]) for r in records)
    def permit_attempt(self,user):
        now=monotonic()
        values=[x for x in self.attempts.get(user.id,[]) if now-x<300]
        if len(values)>=5: return False
        self.attempts[user.id]=values+[now]
        return True
    def issue(self,user):
        token=secrets.token_urlsafe(32)
        self.tokens[user.id]=(self._active(user)+[(token,monotonic()+900)])[-12:]
        self.attempts.pop(user.id,None)
        return token
    def revoke(self,user,token=None):
        if token is None:
            self.tokens.pop(user.id,None)
            return
        records=[r for r in self._active(user) if not isinstance(token,str) or not token.isascii() or not hmac.compare_digest(token,r[0])]
        if records: self.tokens[user.id]=records
        else: self.tokens.pop(user.id,None)
    def reset(self):
        self.tokens.clear()
