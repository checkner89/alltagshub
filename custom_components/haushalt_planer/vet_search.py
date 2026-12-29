"""Which vet nearby is open now? Asked only when somebody taps for it, from the service this household has chosen.

Off by default. The request holds the confirmed point, rounded to about 100 metres, and the radius, nothing about the
animal, the person or the trip. Nothing is stored or cached here: neither the point nor the hits.
"""
import asyncio,math,re
from datetime import datetime,timedelta,timezone
from time import monotonic
from . import opening_hours
from .kitty import text
from .places import AGENT,point

GOOGLE='https://places.googleapis.com/v1/places:searchNearby'
OVERPASS='https://overpass-api.de/api/interpreter'
FIELDS=','.join('places.'+x for x in ('id','displayName','formattedAddress','location','currentOpeningHours','utcOffsetMinutes','nationalPhoneNumber','businessStatus','attributions','googleMapsUri'))
PROVIDERS=('off','google','osm')
RADII=(15,30,50)
SHOWN,MAX_BYTES=20,4_000_000
OFF='Die Suche ist ausgeschaltet.'
DOWN='Die Suche ist gerade nicht erreichbar.'
BUSY='Es läuft schon eine Suche.'
KEY='Google lehnt den Schlüssel ab. Bitte in den Einstellungen prüfen.'
QUOTA='Das Kontingent bei Google ist aufgebraucht.'
WAIT='Der Suchdienst bittet um eine Pause. Bitte in einer Minute noch einmal versuchen.'

def initial(): return {'provider':'off','key':'','region':'','phone':'','link':''}

def stored(value):
    """What the own store holds, made safe. Anything unexpected switches the search off."""
    if not isinstance(value,dict): return initial()
    out={k:value[k] if isinstance(value.get(k),str) else '' for k in initial()}
    if out['provider'] not in PROVIDERS or out['provider']=='google' and not out['key']: out['provider']='off'
    return out

def configure(old,p):
    provider=p.get('provider')
    if provider not in PROVIDERS: raise ValueError('Ungültige Eingabe.')
    if provider!='off' and provider!=old['provider'] and p.get('confirmed') is not True: raise ValueError('Bestätigung fehlt.')
    key=p.get('key') or (old['key'] if provider=='google' else '')
    if provider!='google': key=''
    elif not isinstance(key,str) or not re.fullmatch(r'[A-Za-z0-9_\-]{20,120}',key.strip()): raise ValueError('Bitte den Schlüssel von Google vollständig einfügen.')
    link=text(p.get('link',''),300)
    if link and not re.fullmatch(r'https://[^\s<>"\']+\.[^\s<>"\']+',link): raise ValueError('Der Link muss mit https:// beginnen.')
    phone=text(p.get('phone',''),40)
    if phone and not re.fullmatch(r'\+?[\d\s()/\-]{3,40}',phone): raise ValueError('Bitte prüfe die Telefonnummer.')
    return {'provider':provider,'key':key.strip(),'region':text(p.get('region',''),60),'phone':phone,'link':link}

def public(cfg):
    """For every adult of the household. The key itself never leaves the server."""
    return {k:cfg[k] for k in ('provider','region','phone','link')}|{'has_key':bool(cfg['key'])}

def distance(a,b):
    """As the crow flies, in kilometres."""
    r=math.pi/180; x=math.sin((b[0]-a[0])*r/2)**2+math.cos(a[0]*r)*math.cos(b[0]*r)*math.sin((b[1]-a[1])*r/2)**2
    return 12742*math.asin(math.sqrt(x))

def position(state_of,entity,user_id,now):
    """Where the own person entity was seen last, with its age in minutes. None without a position."""
    state=state_of(entity) if entity.startswith('person.') else None
    if state is None or state.attributes.get('user_id')!=user_id: return None
    # The person entity also changes for other reasons. The tracker behind it knows when the position came in.
    source=state_of(state.attributes['source']) if isinstance(state.attributes.get('source'),str) else None; seen=source if source is not None and source.attributes.get('latitude')==state.attributes.get('latitude') else state
    try: spot=point([float(state.attributes['latitude']),float(state.attributes['longitude'])])
    except (KeyError,TypeError,ValueError): return None
    return {'geo':spot,'minutes':max(0,int((now-seen.last_updated).total_seconds()//60))}

def rough(spot): return [round(x,3) for x in spot]

def _words(value,limit): return ' '.join(value.split())[:limit] if isinstance(value,str) else ''
def _phone(value):
    first=_words(value,120).split(';')[0].strip()
    return first if re.fullmatch(r'\+?[\d\s()/.\-]{5,40}',first) else ''
def _https(value): return value if isinstance(value,str) and len(value)<=500 and re.fullmatch(r'https://[^\s<>"\']+',value) else ''

# ---- Google Places -----------------------------------------------------------------------------------------------------
def google_body(spot,km):
    lat,lon=rough(spot)
    return {'includedTypes':['veterinary_care'],'rankPreference':'DISTANCE','maxResultCount':20,'locationRestriction':{'circle':{'center':{'latitude':lat,'longitude':lon},'radius':float(km*1000)}}}

def google_rows(doc,spot,now):
    """Every hit with all its fields from the same object. now is an aware moment."""
    if not isinstance(doc,dict) or not isinstance(doc.get('places',[]),list): raise ValueError(DOWN)
    out=[]
    for x in doc.get('places',[])[:20]:
        if not isinstance(x,dict) or not isinstance(x.get('id'),str): continue
        business=x.get('businessStatus')
        if business=='CLOSED_PERMANENTLY' or business=='FUTURE_OPENING': continue
        try: at=point([float(x['location']['latitude']),float(x['location']['longitude'])])
        except (KeyError,TypeError,ValueError): continue
        hours=x.get('currentOpeningHours') if isinstance(x.get('currentOpeningHours'),dict) else {}; flag=hours.get('openNow')
        state='closed' if business=='CLOSED_TEMPORARILY' or flag is False else 'open' if flag is True else 'unknown'
        shift=x.get('utcOffsetMinutes'); there=now.astimezone(timezone(timedelta(minutes=shift))) if type(shift) is int and abs(shift)<=840 else None; closes=''
        if state=='open' and there:
            try: end=datetime.fromisoformat(hours['nextCloseTime'].replace('Z','+00:00')).astimezone(there.tzinfo)
            except (KeyError,TypeError,ValueError,AttributeError): end=None
            if end and timedelta(0)<end-now<timedelta(hours=24): closes=end.strftime('%H:%M')
        name=x.get('displayName'); notes=[]
        for y in x.get('attributions') or [] if isinstance(x.get('attributions'),list) else []:
            if isinstance(y,dict) and _words(y.get('provider'),120): notes.append({'name':_words(y['provider'],120),'link':_https(y.get('providerUri'))})
        page=_https(x.get('googleMapsUri'))
        out.append({'provider':'google','id':x['id'][:200],'name':_words(name.get('text') if isinstance(name,dict) else '',160),'address':_words(x.get('formattedAddress'),240),'phone':_phone(x.get('nationalPhoneNumber')),
            'geo':at,'km':round(distance(spot,at),1),'state':state,'closes':closes,'there':there.strftime('%H:%M') if there else '','rough':False,'notes':notes[:5],
            'page':page if re.match(r'https://(maps|www)\.google\.[a-z.]+/',page) else ''})
    return sorted(out,key=lambda y:y['km'])

# ---- OpenStreetMap ------------------------------------------------------------------------------------------------------
# Time zone and dialling code of countries with one time zone. ES and PT: the islands are told apart by their region.
_LANDS={'DE':('Europe/Berlin','49'),'AT':('Europe/Vienna','43'),'CH':('Europe/Zurich','41'),'LI':('Europe/Vaduz','423'),'NL':('Europe/Amsterdam','31'),'BE':('Europe/Brussels','32'),'LU':('Europe/Luxembourg','352'),
 'FR':('Europe/Paris','33'),'IT':('Europe/Rome','39'),'ES':('Europe/Madrid','34'),'PT':('Europe/Lisbon','351'),'DK':('Europe/Copenhagen','45'),'SE':('Europe/Stockholm','46'),'NO':('Europe/Oslo','47'),'FI':('Europe/Helsinki','358'),
 'PL':('Europe/Warsaw','48'),'CZ':('Europe/Prague','420'),'SK':('Europe/Bratislava','421'),'HU':('Europe/Budapest','36'),'SI':('Europe/Ljubljana','386'),'HR':('Europe/Zagreb','385'),'GB':('Europe/London','44'),'IE':('Europe/Dublin','353'),
 'GR':('Europe/Athens','30'),'RO':('Europe/Bucharest','40'),'BG':('Europe/Sofia','359'),'EE':('Europe/Tallinn','372'),'LV':('Europe/Riga','371'),'LT':('Europe/Vilnius','370'),'MT':('Europe/Malta','356')}
_ISLANDS={'ES-CN':'Atlantic/Canary','PT-20':'Atlantic/Azores','PT-30':'Atlantic/Madeira'}

def overpass_query(spot,km):
    lat,lon=('%.3f'%x for x in spot)
    return ('[out:json][timeout:8];nwr["amenity"="veterinary"](around:'+str(int(km)*1000)+','+lat+','+lon+');out center tags;'
        'is_in('+lat+','+lon+')->.a;area.a["boundary"="administrative"]["admin_level"~"^[24]$"];out tags;')

def land_of(elements,home=None,spot=None):
    """(country, time zone name) at the search point, from the answer itself. '' when it is not certain."""
    country=region=zone=''
    for x in elements:
        t=x.get('tags') if isinstance(x,dict) and x.get('type')=='area' else None
        if not isinstance(t,dict): continue
        if t.get('admin_level')=='2': country=t.get('ISO3166-1') or t.get('ISO3166-1:alpha2') or country
        elif isinstance(t.get('ISO3166-2'),str): region=t['ISO3166-2']
        if isinstance(t.get('timezone'),str) and ';' not in t['timezone']: zone=t['timezone'] if t.get('admin_level')=='4' or not zone else zone
    country=country if isinstance(country,str) and re.fullmatch('[A-Z]{2}',country) else ''
    if country in _LANDS: return country,_ISLANDS.get(region,_LANDS[country][0])
    if country and home and home[0]==country and spot and distance(home[1],spot)<50: return country,home[2]
    return country,zone if country else ''

def _address(t):
    road=' '.join(x for x in (_words(t.get('addr:street') or t.get('addr:place'),100),_words(t.get('addr:housenumber'),20)) if x)
    town=' '.join(x for x in (_words(t.get('addr:postcode'),20),_words(t.get('addr:city'),80)) if x)
    return ', '.join(x for x in (road,town) if x)

def osm_rows(doc,spot,now,land,zone):
    """zone is the tzinfo of the place or None. Without a certain time zone no opening hours are read."""
    if not isinstance(doc,dict) or not isinstance(doc.get('elements'),list): raise ValueError(DOWN)
    out={}; there=now.astimezone(zone) if zone else None
    for x in doc['elements']:
        t=x.get('tags') if isinstance(x,dict) else None
        if not isinstance(t,dict) or t.get('amenity')!='veterinary' or x.get('type') not in ('node','way','relation') or type(x.get('id')) is not int: continue
        area=x['type']!='node'; at=x.get('center') if area else x
        try: at=point([float(at['lat']),float(at['lon'])])
        except (KeyError,TypeError,ValueError): continue
        phone=_phone(t.get('phone') or t.get('contact:phone') or t.get('contact:mobile') or t.get('mobile')); digits=re.sub(r'[^\d+]','',phone); code=_LANDS.get(land,('',''))[1]
        # A practice across the border may have other holidays and another clock.
        abroad=t.get('addr:country',land)!=land or bool(code and digits.startswith('+') and not digits.startswith('+'+code))
        state,end='unknown',None
        if there and not abroad and t.get('opening_hours'): state,end=opening_hours.status(t['opening_hours'],there,opening_hours.holidays_of(land))
        row={'provider':'osm','id':x['type']+'/'+str(x['id']),'name':_words(t.get('name') or t.get('operator'),160),'address':_address(t),'phone':phone,'geo':at,'km':round(distance(spot,at),1),'state':state,
            'closes':'%02d:%02d'%(end%1440//60,end%60) if end is not None else '','there':there.strftime('%H:%M') if there else '','rough':area,'notes':[],'page':'https://www.openstreetmap.org/'+x['type']+'/'+str(x['id'])}
        out[row['id']]=row
    rows=sorted(out.values(),key=lambda y:y['km']); kept=[]
    for row in rows:
        # The same practice is sometimes there twice, as a point and as its building. Two different answers are no answer.
        twin=next((y for y in kept if row['name'] and y['name'].casefold()==row['name'].casefold() and distance(y['geo'],row['geo'])<.15),None)
        if not twin: kept.append(row); continue
        if twin['state']=='unknown' and row['state']!='unknown': kept[kept.index(twin)]=row
        elif row['state'] not in ('unknown',twin['state']): twin.update(state='unknown',closes='')
    return kept

def answer(provider,rows,km,now):
    """What the page may show. Closed ones are only counted."""
    shown=[x for x in rows if x['state']!='closed']; first=next((x for x in shown if x['state']=='open'),None); list_=shown[:SHOWN]
    if first and first not in list_: list_[-1]=first
    return {'provider':provider,'at':now.astimezone(timezone.utc).isoformat(timespec='seconds'),'km':km,'rows':list_,'found':len(rows),'closed':len(rows)-len(shown),'left_out':len(shown)-len(list_)}

# ---- asking ----------------------------------------------------------------------------------------------------------------
_pause={}

async def _ask(session,provider,**options):
    from aiohttp import ClientError,ClientTimeout
    if _pause.get(provider,0)>monotonic(): raise ValueError(WAIT)
    try:
        async with session.post(GOOGLE if provider=='google' else OVERPASS,timeout=ClientTimeout(total=12),allow_redirects=False,**options) as response:
            if response.status==429:
                wait=response.headers.get('Retry-After',''); _pause[provider]=monotonic()+min(600,max(60,int(wait) if wait.isdigit() else 60))
                raise PermissionError(QUOTA if provider=='google' else WAIT)
            if provider=='google' and response.status in (400,401,403): raise PermissionError(KEY)
            if response.status!=200: raise PermissionError(DOWN)
            body=response.content; raw=await body.read(MAX_BYTES+1)
            while len(raw)<=MAX_BYTES and (more:=await body.read(MAX_BYTES+1)): raw+=more
            if len(raw)>MAX_BYTES: raise PermissionError(DOWN)
        import json
        return json.loads(raw)
    except PermissionError as err: raise ValueError(str(err)) from None
    except (ClientError,asyncio.TimeoutError,OSError,ValueError): raise ValueError(DOWN) from None

async def search(session,cfg,spot,km,now,home=None,zone_of=None):
    """One request to the chosen service, never to another one when that fails. ValueError with a sentence for people."""
    if cfg['provider']=='off': raise ValueError(OFF)
    spot=point(spot)
    if spot is None or km not in RADII: raise ValueError('Ungültige Eingabe.')
    if cfg['provider']=='google':
        doc=await _ask(session,'google',json=google_body(spot,km),headers={'X-Goog-Api-Key':cfg['key'],'X-Goog-FieldMask':FIELDS,'Accept':'application/json'})
        return answer('google',google_rows(doc,spot,now),km,now)
    doc=await _ask(session,'osm',data={'data':overpass_query(spot,km)},headers={'User-Agent':AGENT,'Accept':'application/json'})
    # Overpass reports its own time limit inside an answer that looks fine otherwise.
    if not isinstance(doc,dict) or 'error' in str(doc.get('remark','')).lower(): raise ValueError(DOWN)
    land,name=land_of(doc.get('elements') if isinstance(doc.get('elements'),list) else [],home,spot); zone=await zone_of(name) if name else None
    return answer('osm',osm_rows(doc,spot,now,land,zone),km,now)
