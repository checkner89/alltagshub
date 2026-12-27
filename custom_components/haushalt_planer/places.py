"""Where is that? Looks up one address with OpenStreetMap, only when somebody asks for it.

The answer is kept with the trip, so every address is asked once. The home address is never part of the request.
"""
import asyncio
from collections import OrderedDict
from time import monotonic
from .kitty import text

SEARCH='https://nominatim.openstreetmap.org/search'
AGENT='Alltagshub (+https://github.com/checkner89/alltagshub)'
MISSING='Die Adresssuche ist gerade nicht erreichbar.'
# The service asks for one request a second at most, and to remember what it has said.
PAUSE,KEEP=1.1,60
_known=OrderedDict(); _state={'last':0.0}; _turn=asyncio.Lock()

def point(value):
    """[latitude, longitude] with about a metre of precision, or None."""
    if value in (None,'',[]): return None
    if not isinstance(value,(list,tuple)) or len(value)!=2 or any(type(x) not in (int,float) for x in value): raise ValueError('Ungültige Eingabe.')
    lat,lon=(round(float(x),5) for x in value)
    if not (-85<=lat<=85 and -180<=lon<=180): raise ValueError('Ungültige Eingabe.')
    return [lat,lon]

def tidy(row,country=''):
    """One hit as a short address that a person would write on a letter. The own country goes without saying."""
    if not isinstance(row,dict): return None
    try: spot=point([float(row.get('lat')),float(row.get('lon'))])
    except (TypeError,ValueError): return None
    raw=row.get('address'); a={k:v for k,v in raw.items() if isinstance(v,str)} if isinstance(raw,dict) else {}
    pick=lambda *keys:next((a[k] for k in keys if a.get(k)),'')
    road=' '.join(x for x in (pick('road','square','pedestrian','footway','path','place'),a.get('house_number','')) if x)
    town=' '.join(x for x in (a.get('postcode',''),pick('city','town','village','municipality','hamlet','suburb','county')) if x)
    address=', '.join(x for x in (road,town,'' if country and a.get('country_code','').casefold()==country.casefold() else a.get('country','')) if x) or str(row.get('display_name') or '')
    name=row.get('name') if isinstance(row.get('name'),str) else ''
    if not address: return None
    return {'name':'' if name and address.startswith(name) else name[:80],'address':address[:200],'geo':spot}

def hits(rows,country=''):
    out=[]
    for row in rows if isinstance(rows,list) else []:
        x=tidy(row,country)
        if x and all((x['name'],x['address'])!=(y['name'],y['address']) for y in out): out.append(x)
    return out[:5]

async def find(session,words,lang='en',country=''):
    """Up to five places for these words. ValueError with a sentence for people when the service does not answer."""
    from aiohttp import ClientError,ClientTimeout
    words=' '.join(text(words,300,True).split()); lang=lang if isinstance(lang,str) and lang.isalpha() and len(lang)==2 else 'en'; key=(words.casefold(),lang)
    if key in _known: _known.move_to_end(key); return _known[key]
    async with _turn:
        if key in _known: return _known[key]
        await asyncio.sleep(max(0,_state['last']+PAUSE-monotonic()))
        try:
            async with session.get(SEARCH,params={'q':words,'format':'jsonv2','limit':'8','addressdetails':'1','accept-language':lang},headers={'User-Agent':AGENT,'Accept':'application/json'},timeout=ClientTimeout(total=12),allow_redirects=False) as response:
                if response.status!=200 or int(response.headers.get('Content-Length') or 0)>1_000_000: raise ValueError(MISSING)
                rows=await response.json(content_type=None)
        except (ClientError,asyncio.TimeoutError,OSError): raise ValueError(MISSING) from None
        except ValueError: raise ValueError(MISSING) from None
        finally: _state['last']=monotonic()
        found=_known[key]=hits(rows,country or '')
        while len(_known)>KEEP: _known.popitem(last=False)
        return found
