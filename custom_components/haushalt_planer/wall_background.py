"""Own background pictures for the wall display.

Pictures are re-encoded before they are stored, so no metadata such as a location stays in the
file. They live next to the recipe pictures in the Home Assistant configuration folder and are
only served through the authenticated websocket, never through a public address.
"""
import base64
import hashlib
import io
import os
import re
import shutil
import tempfile
from pathlib import Path

from PIL import Image, ImageOps

REF=re.compile(r'[0-9a-f]{64}')
MAX_IMAGES=12
MAX_INPUT=3_400_000      # base64 characters, below Home Assistant's websocket message limit
MAX_FILE=1_400_000
RESERVE=128*1024*1024


class BackgroundError(ValueError):
    """A problem the person can solve. The code lets the frontend explain it in their language."""
    def __init__(self,code): super().__init__(code); self.code=code


def encode(value):
    """Return (picture, preview) as plain JPEG bytes."""
    if not isinstance(value,str) or not value or len(value)>MAX_INPUT: raise BackgroundError('image_too_large')
    try:
        raw=base64.b64decode(value,validate=True)
        with Image.open(io.BytesIO(raw)) as im:
            if im.format not in ('JPEG','PNG','WEBP') or im.width<1 or im.height<1 or im.width*im.height>40_000_000 or getattr(im,'is_animated',False): raise ValueError()
            photo=ImageOps.exif_transpose(im)
            if 'A' in photo.getbands() or 'transparency' in photo.info:
                rgba=photo.convert('RGBA'); clean=Image.new('RGB',rgba.size,'white'); clean.paste(rgba,mask=rgba.getchannel('A'))
            else:
                photo=photo.convert('RGB'); clean=Image.new('RGB',photo.size); clean.paste(photo)
        clean.thumbnail((2560,1920),Image.Resampling.LANCZOS)
        for quality in (84,72,58):
            out=io.BytesIO(); clean.save(out,'JPEG',quality=quality,optimize=True)
            if out.tell()<=MAX_FILE: break
        else: raise ValueError()
        clean.thumbnail((320,240)); small=io.BytesIO(); clean.save(small,'JPEG',quality=70,optimize=True)
        return out.getvalue(),small.getvalue()
    except (OSError,ValueError,TypeError,Image.DecompressionBombError) as err:
        raise BackgroundError('image_invalid') from err


class WallBackgrounds:
    def __init__(self,path):
        self.path=Path(path)

    def file(self,ref,thumb=False):
        if not isinstance(ref,str) or not REF.fullmatch(ref): raise BackgroundError('image_missing')
        return self.path/(ref+('.thumb.jpg' if thumb else '.jpg'))

    def refs(self):
        files=[p for p in self.path.glob('*.jpg') if REF.fullmatch(p.stem) and p.is_file()] if self.path.is_dir() else []
        return [p.stem for p in sorted(files,key=lambda p:(p.stat().st_mtime_ns,p.name))]

    def list(self):
        rows=[]
        for ref in self.refs():
            try: rows.append({'id':ref,'thumb':base64.b64encode(self.file(ref,True).read_bytes()).decode('ascii')})
            except OSError: rows.append({'id':ref,'thumb':''})
        return rows

    def _write(self,path,raw):
        fd,name=tempfile.mkstemp(dir=self.path,prefix='.wall-')
        try:
            with os.fdopen(fd,'wb') as f: f.write(raw)
            os.replace(name,path)
        finally:
            if os.path.exists(name): os.unlink(name)

    def add(self,value):
        full,small=encode(value)
        ref=hashlib.sha256(full).hexdigest(); known=self.refs()
        if ref in known: return ref
        if len(known)>=MAX_IMAGES: raise BackgroundError('images_full')
        self.path.mkdir(mode=0o700,parents=True,exist_ok=True)
        if shutil.disk_usage(self.path).free<len(full)+len(small)+RESERVE: raise BackgroundError('storage_full')
        self._write(self.file(ref,True),small); self._write(self.file(ref),full)
        return ref

    def read(self,ref):
        try: raw=self.file(ref).read_bytes()
        except OSError as err: raise BackgroundError('image_missing') from err
        return base64.b64encode(raw).decode('ascii')

    def clear(self):
        for ref in self.refs(): self.remove(ref)

    def remove(self,ref):
        for thumb in (False,True): self.file(ref,thumb).unlink(missing_ok=True)


def used(settings):
    """Pictures the saved wall settings refer to. Other accounts may only read these."""
    rows=[settings.get('wall_background')]+[p.get('background') for p in settings.get('wall_profiles',[]) if isinstance(p,dict)]
    return {r['image'] for r in rows if isinstance(r,dict) and r.get('mode')=='image' and r.get('image')}
