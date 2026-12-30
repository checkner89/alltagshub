"""Pictures a household takes of the things it buys. They belong to the name, so they stay when an item comes back."""
import base64, binascii, hashlib, io
from PIL import Image, ImageOps
from .shopping import item_key

EDGE=320
LIMIT=150
BAD='Bild nicht lesbar oder zu groß.'

def _packed(photo):
    out=io.BytesIO(); photo.save(out,format='JPEG',quality=80,optimize=True)
    return base64.b64encode(out.getvalue()).decode('ascii')

def _opened(value,longest,pixels,formats):
    try:
        if not isinstance(value,str) or not value or len(value)>longest: raise ValueError()
        with Image.open(io.BytesIO(base64.b64decode(value,validate=True))) as im:
            if im.format not in formats or min(im.size)<8 or im.width*im.height>pixels or getattr(im,'is_animated',False): raise ValueError()
            rgba=ImageOps.exif_transpose(im).convert('RGBA'); photo=Image.new('RGB',rgba.size,(255,255,255)); photo.paste(rgba,mask=rgba.getchannel('A'))
            return photo
    except (ValueError,TypeError,OSError,binascii.Error,Image.DecompressionBombError) as err:
        raise ValueError(BAD) from err

def clean_photo(value):
    """Small and without metadata such as the place. The upload itself is never kept."""
    photo=_opened(value,700000,1024*1024,('JPEG','PNG','WEBP')); photo.thumbnail((EDGE,EDGE),Image.Resampling.LANCZOS)
    return _packed(photo)

def _row(image):
    return {'image':image,'tag':hashlib.sha256(image.encode()).hexdigest()[:12]}

def _used(data):
    return {item_key(x.get('name','')) for k in ('shopping','shopping_waiting','shopping_products') for x in data.get(k,[])}

def set_picture(data,name,image):
    """An empty picture removes the old one. When the shelf is full, a picture nobody needs any more makes room."""
    rows=data.setdefault('item_pictures',{}); key=item_key(name)
    if not key: raise ValueError('Bitte einen Namen eintragen.')
    if image=='': rows.pop(key,None)
    else:
        fresh=_row(clean_photo(image))
        if key not in rows and len(rows)>=LIMIT:
            old=next((k for k in rows if k not in _used(data)),None)
            if old is None: raise ValueError('Mehr Bilder passen nicht. Entferne zuerst eines.')
            del rows[old]
        rows[key]=fresh
    if not rows: data.pop('item_pictures')

def renamed(data,old,new):
    """The picture goes along with the new name. It stays with the old one as well while that is still in use."""
    rows=data.get('item_pictures',{}); a,b=item_key(old),item_key(new)
    if a==b or a not in rows or b in rows: return
    row=rows[a]
    if a not in _used(data): del rows[a]
    if len(rows)<LIMIT: rows[b]=row

def view(data):
    """Only which items have a picture. The pictures themselves are read once and on their own."""
    return {key:row['tag'] for key,row in data.get('item_pictures',{}).items()}

def read(data,names):
    if not isinstance(names,list) or len(names)>LIMIT or not all(isinstance(x,str) for x in names): raise ValueError('Bitte einen Namen eintragen.')
    rows=data.get('item_pictures',{})
    return {key:dict(rows[key]) for key in dict.fromkeys(names) if key in rows}

def restore(value):
    if not isinstance(value,dict) or len(value)>LIMIT: raise ValueError(BAD)
    out={}
    for key,row in value.items():
        if not isinstance(row,dict) or not key or len(key)>120 or item_key(key)!=key: raise ValueError(BAD)
        photo=_opened(row.get('image'),200000,EDGE*EDGE,('JPEG',)); out[key]=_row(_packed(photo))
    return out
