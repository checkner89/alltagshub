"""Keys, invitations and encrypted sessions between two connected households.

Only well-known building blocks from the cryptography package that Home Assistant ships:
X25519, HKDF, HMAC-SHA256, scrypt and ChaCha20-Poly1305. No Home Assistant account, token or
password is ever exchanged. Every connection has its own key pair, so ending one connection
says nothing about another.
"""
import base64
import hashlib
import hmac
import json
import re
import secrets

VERSION=1
ALPHABET='23456789ABCDEFGHJKLMNPQRSTUVWXYZ'
CODE_LENGTH=12
MAX_FRAME=768*1024
HEX32=re.compile(r'[0-9a-f]{64}')


class LinkError(ValueError):
    """The other side did not prove who it is, or sent something unreadable."""


def _hex(value):
    if not isinstance(value,str) or not HEX32.fullmatch(value): raise LinkError('invalid')
    return bytes.fromhex(value)


def _mac(key,*parts):
    # Every part carries its length, so that two parts cannot be shifted into each other.
    data=b''.join(len(x).to_bytes(4,'big')+x for x in (p if isinstance(p,bytes) else str(p).encode() for p in parts))
    return hmac.new(key,data,hashlib.sha256).hexdigest()


def _same(a,b): return isinstance(a,str) and isinstance(b,str) and a.isascii() and hmac.compare_digest(a,b)


def new_key():
    from cryptography.hazmat.primitives.asymmetric.x25519 import X25519PrivateKey
    key=X25519PrivateKey.generate()
    return key.private_bytes_raw().hex(),key.public_key().public_bytes_raw().hex()


def public_of(private):
    from cryptography.hazmat.primitives.asymmetric.x25519 import X25519PrivateKey
    return X25519PrivateKey.from_private_bytes(_hex(private)).public_key().public_bytes_raw().hex()


def _shared(private,public):
    from cryptography.hazmat.primitives.asymmetric.x25519 import X25519PrivateKey,X25519PublicKey
    try: return X25519PrivateKey.from_private_bytes(_hex(private)).exchange(X25519PublicKey.from_public_bytes(_hex(public)))
    except ValueError: raise LinkError('invalid') from None


def _derive(material,salt,info,length):
    from cryptography.hazmat.primitives.hashes import SHA256
    from cryptography.hazmat.primitives.kdf.hkdf import HKDF
    return HKDF(algorithm=SHA256(),length=length,salt=salt,info=info).derive(material)


# ---- invitation ------------------------------------------------------------------------------

def new_code(): return ''.join(secrets.choice(ALPHABET) for _ in range(CODE_LENGTH))


def clean_code(value):
    """What someone typed: spaces, dashes and small letters do not matter."""
    text=re.sub(r'[\s\-]+','',value).upper() if isinstance(value,str) else ''
    if len(text)!=CODE_LENGTH or any(x not in ALPHABET for x in text): raise LinkError('code')
    return text


def show_code(code): return '-'.join(code[i:i+4] for i in range(0,CODE_LENGTH,4))


def code_key(code):
    """Slow on purpose. Sixty random bits and fifteen minutes leave nothing to guess offline."""
    return hashlib.scrypt(clean_code(code).encode(),salt=b'alltagshub-pair-1',n=2**14,r=8,p=1,dklen=32)


def fingerprint(public): return hashlib.sha256(_hex(public)).hexdigest()[:24]


def link_id(one,two): return hashlib.sha256(b'alltagshub-link'+b''.join(sorted((_hex(one),_hex(two))))).hexdigest()[:32]


def compare_number(one,two):
    """Six digits that both sides see. They only match when nobody sits in between."""
    value=int.from_bytes(hashlib.sha256(b'alltagshub-compare'+b''.join(sorted((_hex(one),_hex(two))))).digest()[:8],'big')%1000000
    return f'{value:06d}'


def pack_invite(url,code,public):
    raw=json.dumps({'u':url,'c':code,'k':fingerprint(public)},separators=(',',':')).encode()
    return 'AH1.'+base64.urlsafe_b64encode(raw).decode().rstrip('=')


def unpack_invite(text):
    """The text behind the QR code. Returns address, code and the expected fingerprint."""
    match=re.search(r'AH1\.([A-Za-z0-9_\-]{20,2000})',text) if isinstance(text,str) and len(text)<=4000 else None
    if not match: raise LinkError('code')
    try:
        data=json.loads(base64.urlsafe_b64decode(match[1]+'='*(-len(match[1])%4)))
        url,code,mark=data['u'],clean_code(data['c']),data['k']
    except (ValueError,KeyError,TypeError): raise LinkError('code') from None
    if not isinstance(url,str) or not isinstance(mark,str) or not re.fullmatch(r'[0-9a-f]{24}',mark): raise LinkError('code')
    return {'url':url,'code':code,'mark':mark}


def join_request(key,public,name):
    nonce=secrets.token_hex(32)
    return {'v':VERSION,'pub':public,'nonce':nonce,'name':name,'mac':_mac(key,'join',public,nonce,name)}


def check_join(key,request):
    return isinstance(request,dict) and isinstance(request.get('name'),str) and all(isinstance(request.get(k),str) and HEX32.fullmatch(request[k]) for k in ('pub','nonce')) and _same(_mac(key,'join',request['pub'],request['nonce'],request['name']),request.get('mac'))


def join_answer(key,request,public,name):
    nonce=secrets.token_hex(32)
    return {'v':VERSION,'pub':public,'nonce':nonce,'name':name,'mac':_mac(key,'host',public,nonce,name,request['mac'])}


def check_answer(key,request,answer,mark=''):
    if not isinstance(answer,dict) or not isinstance(answer.get('name'),str) or any(not isinstance(answer.get(k),str) or not HEX32.fullmatch(answer[k]) for k in ('pub','nonce')): raise LinkError('invalid')
    if not _same(_mac(key,'host',answer['pub'],answer['nonce'],answer['name'],request['mac']),answer.get('mac')) or mark and not _same(fingerprint(answer['pub']),mark): raise LinkError('invalid')
    return answer


# ---- session ---------------------------------------------------------------------------------

class Session:
    """One open line. Numbers count up in each direction, so nothing can be repeated or reordered."""
    def __init__(self,send_key,receive_key):
        from cryptography.hazmat.primitives.ciphers.aead import ChaCha20Poly1305
        self._out=ChaCha20Poly1305(send_key); self._in=ChaCha20Poly1305(receive_key); self._sent=self._got=0
    def seal(self,message):
        raw=json.dumps(message,ensure_ascii=False,separators=(',',':')).encode()
        if len(raw)>MAX_FRAME: raise LinkError('too_large')
        nonce=self._sent.to_bytes(12,'big'); self._sent+=1
        return self._out.encrypt(nonce,raw,b'')
    def open(self,frame):
        from cryptography.exceptions import InvalidTag
        if not isinstance(frame,(bytes,bytearray)) or len(frame)>MAX_FRAME+16: raise LinkError('invalid')
        try: raw=self._in.decrypt(self._got.to_bytes(12,'big'),bytes(frame),b'')
        except InvalidTag: raise LinkError('invalid') from None
        self._got+=1
        try: message=json.loads(raw)
        except (ValueError,RecursionError): raise LinkError('invalid') from None
        if not isinstance(message,dict) or not isinstance(message.get('t'),str): raise LinkError('invalid')
        return message


def _hello_key(private,peer): return _derive(_shared(private,peer),b'alltagshub-link',b'hello',32)


def _keys(first,second,third,fourth,transcript):
    # Fresh keys for every connection: old recordings stay closed even if a stored key leaks later.
    block=_derive(first+second+third+fourth,hashlib.sha256(transcript.encode()).digest(),b'alltagshub-session',64)
    return block[:32],block[32:]


def client_hello(private,peer):
    """The side that dials starts. Returns the message and what is needed for the answer."""
    key,public=new_key(); nonce=secrets.token_hex(32); link=link_id(public_of(private),peer)
    return {'v':VERSION,'link':link,'e':public,'n':nonce,'m':_mac(_hello_key(private,peer),'hello',link,public,nonce)},key


def hello_link(message):
    value=message.get('link') if isinstance(message,dict) else None
    if not isinstance(value,str) or not re.fullmatch(r'[0-9a-f]{32}',value): raise LinkError('invalid')
    return value


def server_welcome(private,peer,hello):
    """The side that is dialled. A caller without the key gets no answer that helps it."""
    if any(not isinstance(hello.get(k),str) or not HEX32.fullmatch(hello[k]) for k in ('e','n')): raise LinkError('invalid')
    mac_key=_hello_key(private,peer)
    if not _same(_mac(mac_key,'hello',hello_link(hello),hello['e'],hello['n']),hello.get('m')): raise LinkError('invalid')
    key,public=new_key(); nonce=secrets.token_hex(32)
    welcome={'v':VERSION,'e':public,'n':nonce,'m':_mac(mac_key,'welcome',public,nonce,hello['m'])}
    there,back=_keys(_shared(key,hello['e']),_shared(private,hello['e']),_shared(key,peer),_shared(private,peer),hello['m']+welcome['m'])
    return welcome,Session(back,there)


def client_session(private,peer,hello,ephemeral,welcome):
    if not isinstance(welcome,dict) or any(not isinstance(welcome.get(k),str) or not HEX32.fullmatch(welcome[k]) for k in ('e','n')): raise LinkError('invalid')
    if not _same(_mac(_hello_key(private,peer),'welcome',welcome['e'],welcome['n'],hello['m']),welcome.get('m')): raise LinkError('invalid')
    there,back=_keys(_shared(ephemeral,welcome['e']),_shared(ephemeral,peer),_shared(private,welcome['e']),_shared(private,peer),hello['m']+welcome['m'])
    return Session(there,back)
