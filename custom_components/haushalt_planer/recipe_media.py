"""Private recipe media. Only authenticated websocket reads."""
import base64, hashlib, io, os, re, shutil, tempfile
from pathlib import Path
from PIL import Image, ImageOps

REF=re.compile(r'media:[0-9a-f]{64}$')
MAX_DISK=1024*1024*1024
RESERVE=128*1024*1024
MAX_RAW=20*1024*1024

class Media:
    def __init__(self,path):
        self.path=Path(path)
        self.path.mkdir(mode=0o700,parents=True,exist_ok=True)
        self.used=sum(p.stat().st_size for p in self.path.glob('*.jpg') if p.is_file())
    def file(self,ref,thumb=False):
        if not isinstance(ref,str) or not REF.fullmatch(ref): raise ValueError('Ungültiger Bildverweis.')
        return self.path/(ref[6:]+('.thumb.jpg' if thumb else '.jpg'))
    def _write(self,path,raw):
        if path.exists(): return
        if self.used+len(raw)>MAX_DISK or shutil.disk_usage(self.path).free<len(raw)+RESERVE: raise OSError('Bildspeicher voll.')
        fd,name=tempfile.mkstemp(dir=self.path,prefix='.media-')
        try:
            with os.fdopen(fd,'wb') as f: f.write(raw)
            os.replace(name,path); self.used+=len(raw)
        finally:
            if os.path.exists(name): os.unlink(name)
    def save(self,encoded):
        if not isinstance(encoded,str) or len(encoded)>MAX_RAW*4//3+8: raise ValueError('Rezeptbild zu groß.')
        try:
            raw=base64.b64decode(encoded,validate=True)
            if len(raw)>MAX_RAW: raise ValueError()
            with Image.open(io.BytesIO(raw)) as im:
                if im.format not in ('JPEG','PNG') or im.width*im.height>40_000_000: raise ValueError()
                img=ImageOps.exif_transpose(im)
                img.thumbnail((1600,1600))
                if 'A' in img.getbands() or 'transparency' in img.info:
                    rgba=img.convert('RGBA'); bg=Image.new('RGB',rgba.size,'white'); bg.paste(rgba,mask=rgba.getchannel('A')); img=bg
                else: img=img.convert('RGB')
                out=io.BytesIO(); img.save(out,'JPEG',quality=84,optimize=True); full=out.getvalue()
                if len(full)>1536*1024:
                    out=io.BytesIO(); img.save(out,'JPEG',quality=68,optimize=True); full=out.getvalue()
                if len(full)>1536*1024: raise ValueError()
                img.thumbnail((240,240)); out=io.BytesIO(); img.save(out,'JPEG',quality=70,optimize=True); thumb=out.getvalue()
        except (OSError,Image.DecompressionBombError,ValueError,TypeError) as err:
            raise ValueError('Rezeptbild nicht lesbar oder zu groß.') from err
        ref='media:'+hashlib.sha256(full).hexdigest()
        self._write(self.file(ref),full); self._write(self.file(ref,True),thumb)
        return ref
    def read(self,ref,thumb=False):
        try:
            p=self.file(ref,thumb)
            if p.stat().st_size>1536*1024: raise ValueError('Rezeptbild zu groß.')
            return base64.b64encode(p.read_bytes()).decode('ascii')
        except OSError as err: raise ValueError('Rezeptbild nicht verfügbar.') from err
    def collect(self,recipes):
        live={x[6:] for r in recipes for x in r.get('images',[]) if isinstance(x,str) and REF.fullmatch(x)}
        for p in self.path.glob('*.jpg'):
            match=re.fullmatch(r'([0-9a-f]{64})(?:\.thumb)?\.jpg',p.name)
            if match and match[1] not in live:
                try:
                    size=p.stat().st_size; p.unlink(); self.used=max(0,self.used-size)
                except OSError: pass
    def migrate(self,recipes):
        changed=False
        for r in recipes:
            for n,img in enumerate(r.get('images',[])):
                if isinstance(img,str) and not REF.fullmatch(img):
                    try: r['images'][n]=self.save(img); changed=True
                    except (ValueError,OSError): pass
        return changed
