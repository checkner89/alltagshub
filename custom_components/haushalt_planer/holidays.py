"""Read-only, opt-in regional holidays. Public data: OpenHolidays API (ODbL 1.0)."""
import asyncio
from datetime import date,timedelta
from collections import OrderedDict

REGIONS=frozenset('DE-'+x for x in ('BW','BY','BE','BB','HB','HH','HE','MV','NI','NW','RP','SL','SN','ST','SH','TH'))
REGIONS=REGIONS.union(['AT', 'CH', 'BE', 'FR', 'NL', 'LU', 'IT', 'ES', 'PT', 'PL', 'CZ', 'SK', 'HU', 'SI', 'HR', 'LI'])
KINDS={'school':'SchoolHolidays','public':'PublicHolidays'}
TTL=86400
MAX_CACHE=64

def rolling_school_start(payload,today):
    """The timetable may request exactly the current seven days, not arbitrary dates."""
    if payload.get("period")!="next7" or payload.get("kind")!="school" or payload.get("week")!=today.isoformat():
        raise ValueError("Invalid school timetable period")
    return today

def holiday_query(payload,start):
    region,kind=payload.get('region'),payload.get('kind')
    if payload.get('consent') is not True or not isinstance(region,str) or region not in REGIONS or not isinstance(kind,str) or kind not in KINDS:
        raise ValueError('Select a region, holiday type and consent')
    return KINDS[kind], {'countryIsoCode':region[:2],**({'subdivisionCode':region} if '-' in region else {}),'languageIsoCode':'DE','validFrom':start.isoformat(),'validTo':(start+timedelta(days=6)).isoformat()}

def holiday_window(payload,start):
    """One provider request covers the current and the next calendar year."""
    endpoint,params=holiday_query(payload,start)
    return endpoint,{**params,'validFrom':date(start.year,1,1).isoformat(),'validTo':date(start.year+1,12,31).isoformat()}

def holiday_all(doc,kind):
    """All provider rows with exclusive end, deduplicated and sorted."""
    return holiday_rows(doc,date(1900,1,1),kind,days=None)

def holiday_view(rows,start,limit=3):
    """Rows touching the seven days from start plus the next entries within a year."""
    end=start+timedelta(days=7); horizon=start+timedelta(days=366)
    week=[r for r in rows if r['start']<end.isoformat() and r['end']>start.isoformat()]
    upcoming=[r for r in rows if end.isoformat()<=r['start']<horizon.isoformat()][:limit]
    return week,upcoming

def holiday_rows(doc,start,kind,days=7):
    """Provider dates are inclusive. Convert to exclusive end for the app calendar."""
    if not isinstance(doc,list) or len(doc)>600 or kind not in KINDS: raise ValueError('Invalid holiday response')
    end=start+timedelta(days=days) if days else date(9999,1,1)
    out={}
    for row in doc:
        if not isinstance(row,dict): raise ValueError('Invalid holiday record')
        first=date.fromisoformat(row['startDate']); last=date.fromisoformat(row['endDate'])
        if last<first or (last-first).days>366: raise ValueError('Invalid holiday dates')
        if last<start or first>=end: continue
        names=row.get('name')
        if not isinstance(names,list): raise ValueError('Invalid holiday names')
        names=[x for x in names if isinstance(x,dict) and isinstance(x.get('text'),str) and x['text'].strip()]
        if not names: raise ValueError('Missing holiday name')
        title=next((x['text'] for x in names if x.get('language')=='DE'),names[0]['text']).strip()[:250]
        key=(first.isoformat(),(last+timedelta(days=1)).isoformat(),title)
        out[key]={'start':key[0],'end':key[1],'summary':title,'kind':'break' if kind=='school' else 'holiday'}
    return [out[k] for k in sorted(out)]

class HolidayCache:
    def __init__(self):
        self.items=OrderedDict()
        self.active=set()
        self.running={}
        self.last_request={}
    def get(self,key,now):
        item=self.items.get(key)
        if item and now-item[0]<TTL:
            self.items.move_to_end(key);return item[1]
        return None
    def acquire(self,key,user,now):
        # A global cap and one external request every two seconds per account.
        self.last_request={u:t for u,t in self.last_request.items() if now-t<60}
        if key in self.active or len(self.active)>=4 or now-self.last_request.get((user,key[1]),-100)<2: return False
        self.last_request[user,key[1]]=now;self.active.add(key);return True
    def release(self,key):
        self.active.discard(key)
    async def shared(self,key,user,now,start):
        """The rows for this region, kind and year. Whoever asks for the same while it runs waits for that one request.

        `start` begins the request as a task of its own: when one page is closed, the others still get their answer.
        None means that too many different requests run already."""
        task=self.running.get(key)
        if task is None:
            if not self.acquire(key,user,now): return None
            task=self.running[key]=start()
            def done(task,key=key):
                self.running.pop(key,None);self.release(key)
                if not task.cancelled(): task.exception()
            task.add_done_callback(done)
        return await asyncio.shield(task)
    def put(self,key,value,now):
        self.items[key]=(now,value);self.items.move_to_end(key)
        while len(self.items)>MAX_CACHE:self.items.popitem(last=False)
