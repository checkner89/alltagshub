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
    def __init__(self):
        self.tokens={}
        self.attempts={}
    def allowed(self,user,token,protected):
        if not user.is_admin: return False
        if not protected: return True
        record=self.tokens.get(user.id)
        if not record: return False
        if monotonic()>=record[1]:
            self.tokens.pop(user.id,None)
            return False
        return bool(isinstance(token,str) and token.isascii() and len(token)==len(record[0]) and hmac.compare_digest(token,record[0]))
    def permit_attempt(self,user):
        now=monotonic()
        values=[x for x in self.attempts.get(user.id,[]) if now-x<300]
        if len(values)>=5: return False
        self.attempts[user.id]=values+[now]
        return True
    def issue(self,user):
        token=secrets.token_urlsafe(32)
        self.tokens[user.id]=(token,monotonic()+900)
        self.attempts.pop(user.id,None)
        return token
    def revoke(self,user):
        self.tokens.pop(user.id,None)
    def reset(self):
        self.tokens.clear()
