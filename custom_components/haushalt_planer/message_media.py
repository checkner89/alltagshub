"""Photos and voice messages of conversations: small private files, read only through a conversation.

A photo is written anew before it is stored, so the original with its place and camera data never
gets here. Nothing in this folder has an address of its own.
"""
import base64
import hashlib
import io
import os
from pathlib import Path
import re
import secrets
import shutil
import tempfile
from PIL import Image,ImageOps

IDENT=re.compile(r'[0-9a-f]{24}')
MAX_PHOTO=900*1024
MAX_VOICE=1536*1024
MAX_SECONDS=180
EDGE=1600
MAX_DISK=512*1024*1024
RESERVE=128*1024*1024
PART=256*1024
VOICE={'audio/mp4':lambda raw:raw[4:8]==b'ftyp','audio/webm':lambda raw:raw[:4]==b'\x1a\x45\xdf\xa3','audio/ogg':lambda raw:raw[:4]==b'OggS'}


def _bytes(value,limit):
    if not isinstance(value,str) or not value or len(value)>limit*4//3+8: raise ValueError('Die Datei ist zu groß.')
    try: return base64.b64decode(value,validate=True)
    except ValueError: raise ValueError('Die Datei ist nicht lesbar.') from None


def _meta(kind,mime,raw,w=0,h=0,secs=0): return {'id':secrets.token_hex(12),'kind':kind,'mime':mime,'size':len(raw),'sum':hashlib.sha256(raw).hexdigest(),'w':w,'h':h,'secs':secs}


def new_photo(value):
    """Returns (bytes, description). Smaller, turned the right way, and without any metadata."""
    raw=_bytes(value,6*1024*1024)
    try:
        with Image.open(io.BytesIO(raw)) as im:
            if im.format not in ('JPEG','PNG','WEBP') or im.width<1 or im.height<1 or im.width*im.height>40_000_000 or getattr(im,'is_animated',False): raise ValueError()
            photo=ImageOps.exif_transpose(im).convert('RGB'); photo.thumbnail((EDGE,EDGE),Image.Resampling.LANCZOS)
            clean=Image.new('RGB',photo.size); clean.paste(photo)
        for quality in (82,70,55):
            out=io.BytesIO(); clean.save(out,format='JPEG',quality=quality,optimize=True)
            if out.tell()<=MAX_PHOTO: return out.getvalue(),_meta('photo','image/jpeg',out.getvalue(),*clean.size)
        raise ValueError()
    except (OSError,ValueError,Image.DecompressionBombError): raise ValueError('Das Foto ist nicht lesbar oder zu groß.') from None


def new_voice(value,mime,secs):
    raw=_bytes(value,MAX_VOICE); mime=mime.split(';')[0].strip().lower() if isinstance(mime,str) else ''
    if type(secs) not in (int,float) or not 0<secs<=MAX_SECONDS+2 or mime not in VOICE or not VOICE[mime](raw) or len(raw)>MAX_VOICE: raise ValueError('Die Aufnahme ist nicht lesbar oder zu lang.')
    return raw,_meta('voice',mime,raw,secs=max(1,min(MAX_SECONDS,round(secs))))


def described(value):
    """The description another home sent, or None. The file itself is checked when it arrives."""
    if not isinstance(value,dict): return None
    number=lambda key,limit:value.get(key) if type(value.get(key)) is int and 0<=value[key]<=limit else 0
    out={'id':value.get('id'),'kind':value.get('kind'),'mime':value.get('mime'),'sum':value.get('sum'),'size':number('size',MAX_VOICE),'w':number('w',EDGE),'h':number('h',EDGE),'secs':number('secs',MAX_SECONDS)}
    if not isinstance(out['id'],str) or not IDENT.fullmatch(out['id']) or not isinstance(out['sum'],str) or not re.fullmatch(r'[0-9a-f]{64}',out['sum']) or not out['size']: return None
    if out['kind']=='photo' and out['mime']=='image/jpeg' and out['size']<=MAX_PHOTO and out['w'] and out['h'] or out['kind']=='voice' and out['mime'] in VOICE and out['secs']: return out
    return None


def fits(meta,raw):
    """Whether what arrived is what was announced."""
    if len(raw)!=meta['size'] or hashlib.sha256(raw).hexdigest()!=meta['sum']: return False
    if meta['kind']=='voice': return VOICE[meta['mime']](raw)
    try:
        with Image.open(io.BytesIO(raw)) as im:
            if im.format!='JPEG' or im.size!=(meta['w'],meta['h']): return False
            im.load(); return True
    except (OSError,ValueError,Image.DecompressionBombError): return False


class Files:
    def __init__(self,path):
        self.path=Path(path); self.path.mkdir(mode=0o700,parents=True,exist_ok=True)
        self.used=sum(p.stat().st_size for p in self.path.glob('*.bin'))

    def file(self,mid):
        if not isinstance(mid,str) or not IDENT.fullmatch(mid): raise ValueError('Nachricht nicht gefunden.')
        return self.path/(mid+'.bin')

    def room_for(self,size): return self.used+size<=MAX_DISK and shutil.disk_usage(self.path).free>size+RESERVE

    def save(self,mid,raw):
        path=self.file(mid)
        if not self.room_for(len(raw)): raise ValueError('Der Platz für Fotos und Sprachnachrichten ist voll. Bitte lösche ältere.')
        fd,name=tempfile.mkstemp(dir=self.path,prefix='.part-')
        try:
            with os.fdopen(fd,'wb') as out: out.write(raw)
            os.replace(name,path); self.used+=len(raw)
        finally:
            if os.path.exists(name): os.unlink(name)

    def read(self,mid,start=0,size=-1):
        try:
            with open(self.file(mid),'rb') as source: source.seek(start); return source.read(size)
        except OSError: raise ValueError('Diese Datei gibt es nicht mehr.') from None

    def drop(self,ids):
        for mid in ids:
            path=self.file(mid)
            try: size=path.stat().st_size; path.unlink(); self.used=max(0,self.used-size)
            except OSError: pass

    def sweep(self,live):
        """After a restart: what no conversation knows any more."""
        self.drop([p.stem for p in self.path.glob('*.bin') if IDENT.fullmatch(p.stem) and p.stem not in live])
        for p in self.path.glob('.part-*'): p.unlink(missing_ok=True)
