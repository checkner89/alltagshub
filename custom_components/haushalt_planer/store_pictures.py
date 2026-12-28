"""Pictures a household adds for its own supermarkets. Alltagshub ships none and never fetches one."""
import base64, binascii, hashlib, io
from PIL import Image, ImageChops, ImageDraw, ImageOps

SIZE=(192,114)  # three times the badge, so it stays sharp on phones
LIMIT=60
BAD='Bild nicht lesbar oder zu groß.'

def store_key(name):
    """The same key as in the browser, so lower and not casefold (ß stays ß)."""
    return name.strip().lower() if isinstance(name,str) else ''

def _plain(im):
    """The colour of the edge when all four corners agree. A photo has none."""
    w,h=im.size; corners=[im.getpixel(xy) for xy in ((0,0),(w-1,0),(0,h-1),(w-1,h-1))]
    if all(max(c[i] for c in corners)-min(c[i] for c in corners)<=12 for i in range(3)): return corners[0]
    return None

def _marks(photo,ground):
    """Where something stands on the ground colour, or None."""
    return ImageChops.difference(photo,Image.new('RGB',photo.size,ground)).convert('L').point(lambda x:255 if x>20 else 0).getbbox()

def _trim(photo,ground):
    box=_marks(photo,ground); return photo.crop(box) if box else photo

def _tile(photo):
    """The colour of a sign with rounded corners. Its straight edges carry one colour, a circle's do not."""
    w,h=photo.size; at=[(w*k//10,y) for k in (3,5,7) for y in (3,h-4)]+[(x,h*k//10) for k in (3,5,7) for x in (3,w-4)]
    seen=[photo.getpixel(xy) for xy in at]
    return seen[0] if all(max(c[i] for c in seen)-min(c[i] for c in seen)<=16 for i in range(3)) else None

def _packed(photo):
    out=io.BytesIO(); photo.quantize(128).save(out,format='PNG',optimize=True)
    return base64.b64encode(out.getvalue()).decode('ascii')

def clean_picture(value):
    """The whole picture without its empty edge, small, without metadata. Never keeps the upload itself."""
    if not isinstance(value,str) or not value or len(value)>400000: raise ValueError(BAD)
    try:
        raw=base64.b64decode(value,validate=True)
        with Image.open(io.BytesIO(raw)) as im:
            if im.format not in ('JPEG','PNG','WEBP') or min(im.size)<8 or im.width*im.height>640*640 or getattr(im,'is_animated',False): raise ValueError()
            rgba=im.convert('RGBA'); photo=Image.new('RGB',rgba.size,(255,255,255)); photo.paste(rgba,mask=rgba.getchannel('A'))
        edge=_plain(photo)
        if edge is None and 1.2<=photo.width/photo.height<=2.4:
            return _packed(ImageOps.fit(photo,SIZE,method=Image.Resampling.LANCZOS))
        edge=edge or (255,255,255)
        photo=_trim(photo,edge); tile=_tile(photo) if min(photo.size)>=20 else None
        apart=sum(abs(a-b) for a,b in zip(tile,edge)) if tile else 0
        if apart>=60:
            # Carry the sign on into its corners and to the edge of the badge, so there is no frame within a frame.
            sign=photo.crop((2,2,photo.width-2,photo.height-2))
            for xy in ((0,0),(sign.width-1,0),(0,sign.height-1),(sign.width-1,sign.height-1)): ImageDraw.floodfill(sign,xy,tile,thresh=apart*.8)
            if _marks(sign,tile): photo,edge=_trim(sign,tile),tile
        room=(SIZE[0]-20,SIZE[1]-20); scale=min(room[0]/photo.width,room[1]/photo.height)
        photo=photo.resize((max(1,round(photo.width*scale)),max(1,round(photo.height*scale))),Image.Resampling.LANCZOS)
        clean=Image.new('RGB',SIZE,edge); clean.paste(photo,((SIZE[0]-photo.width)//2,(SIZE[1]-photo.height)//2))
        return _packed(clean)
    except (ValueError,TypeError,OSError,binascii.Error,Image.DecompressionBombError) as err:
        raise ValueError(BAD) from err

def _row(name,image):
    return {'name':name.strip(),'image':image,'tag':hashlib.sha256(image.encode()).hexdigest()[:12]}

def set_picture(data,p):
    """Set or remove the picture of one store. Works for known chains and for the household's own stores."""
    name=p.get('name'); key=store_key(name)
    if not key or len(name)>60 or any(ord(c)<32 for c in name): raise ValueError('Bitte einen Namen eintragen.')
    rows=data.setdefault('store_pictures',{})
    if p.get('image')=='': rows.pop(key,None)
    else:
        if key not in rows and len(rows)>=LIMIT: raise ValueError('Mehr Bilder passen nicht. Entferne zuerst eines.')
        rows[key]=_row(name,clean_picture(p.get('image')))
    if not rows: data.pop('store_pictures')

def renamed(data,old,new):
    """The picture moves along, unless the new name already has one."""
    rows=data.get('store_pictures',{}); a,b=store_key(old),store_key(new)
    if a==b or a not in rows: return
    row=rows.pop(a); rows.setdefault(b,{**row,'name':new.strip()})

def view(data):
    """Only which stores have a picture. The pictures themselves are read once and on their own."""
    return {key:row['tag'] for key,row in data.get('store_pictures',{}).items()}

def read(data,names):
    if not isinstance(names,list) or len(names)>LIMIT or not all(isinstance(x,str) for x in names): raise ValueError('Bitte einen Namen eintragen.')
    rows=data.get('store_pictures',{})
    return {key:{'tag':rows[key]['tag'],'image':rows[key]['image']} for key in dict.fromkeys(names) if key in rows}

def restore(value):
    if not isinstance(value,dict) or len(value)>LIMIT: raise ValueError(BAD)
    out={}
    for key,row in value.items():
        if not isinstance(row,dict): raise ValueError(BAD)
        name=row.get('name')
        if not isinstance(name,str) or store_key(name)!=key or not key or len(name)>60: raise ValueError(BAD)
        out[key]=_row(name,_stored(row.get('image')))
    return out

def _stored(value):
    """A picture out of a backup already has its final size. Read it again so nothing else gets in."""
    try:
        if not isinstance(value,str) or len(value)>100000: raise ValueError()
        with Image.open(io.BytesIO(base64.b64decode(value,validate=True))) as im:
            if im.format!='PNG' or im.size!=SIZE or getattr(im,'is_animated',False): raise ValueError()
            return _packed(im.convert('RGB'))
    except (ValueError,TypeError,OSError,binascii.Error,Image.DecompressionBombError) as err:
        raise ValueError(BAD) from err
