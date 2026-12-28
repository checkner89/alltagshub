"""The course of a trip: stopovers, the main stay between them, and the way from one place to the next.

A trip runs from leaving home until coming back. Stopovers take some of these nights, the longest stretch that is left
belongs to the main stay. A round trip is nothing else: several places, one after the other.
"""
from datetime import date,timedelta

MAX_STOPS=20
MAX_DAYS=366
MAIN,BACK='main','back'
STAY=('stay','place','address','geo','phone','link','booking','host','email','host_address','arrive_at','pause','checkin','checkout')

def moved(day,days): return (date.fromisoformat(day)+timedelta(days=days)).isoformat()
def apart(a,b): return (date.fromisoformat(b)-date.fromisoformat(a)).days
def in_order(stops): return sorted(stops,key=lambda x:(x['start'],x['end'],x.get('arrive_at') or x.get('checkin') or '',x['id']))

def main_span(trip):
    """The days of the main stay, or None when the stopovers leave no night for it."""
    stops=[x for x in in_order(trip.get('stops',[])) if x['end']>x['start']]
    if not stops: return trip['start'],trip['end']
    free=[]; at=trip['start']
    for x in stops: free.append((at,x['start'])); at=max(at,x['end'])
    free.append((at,trip['end'])); best=max(free,key=lambda x:apart(*x))
    return best if apart(*best)>0 else None

def stations(trip):
    """Every place of the trip in the order in which they get there."""
    out=[{**{k:x.get(k) for k in STAY},'id':x['id'],'stop':True,'start':x['start'],'end':x['end'],'nights':apart(x['start'],x['end'])} for x in trip.get('stops',[])]; span=main_span(trip)
    if span: out.append({**{k:trip.get(k) for k in STAY},'id':MAIN,'stop':False,'start':span[0],'end':span[1],'nights':apart(*span)})
    return in_order(out)

def legs(trip):
    """The ways: to every place, named after it, and home again."""
    out=[]; before=None
    for x in stations(trip): out.append({'id':x['id'],'day':x['start'],'from':before,'to':x['id']}); before=x['id']
    return [*out,{'id':BACK,'day':trip['end'],'from':before,'to':None}]

def check(trip):
    """Nobody sleeps in two places in the same night."""
    stops=in_order(trip.get('stops',[])); nights=[x for x in stops if x['end']>x['start']]
    if apart(trip['start'],trip['end'])>MAX_DAYS: raise ValueError('Ungültiger Zeitraum.')
    if any(b['start']<a['end'] for a,b in zip(nights,nights[1:])): raise ValueError('In einer dieser Nächte seid ihr schon woanders. Bitte prüft die Tage der Zwischenstopps.')
    if any(x['start']<trip['start'] or x['end']>trip['end'] for x in stops): raise ValueError('Mit diesen Tagen passen die Zwischenstopps nicht mehr. Bitte ändert zuerst dort die Tage.')
    whole=[*((x['start'],x['end']) for x in nights),*filter(None,[main_span(trip)])]
    if any(a<x['start']<b for x in stops if x['end']==x['start'] for a,b in whole): raise ValueError('Ohne Übernachtung geht ein Zwischenstopp nur an einem Tag, an dem ihr weiterfahrt.')

def carried(old,start,end):
    """The stopovers of a trip whose days change: those on the way there stay close to the start, those on the way back close to the end."""
    first,last=apart(old['start'],start),apart(old['end'],end); span=main_span(old)
    return [{**x,**{k:moved(x[k],last if span and x['start']>=span[1] and x['end']>span[0] else first) for k in ('start','end')}} for x in old.get('stops',[])]

def _shrunk(trip,stop):
    """Without this stopover: the days it had added to the trip go with it, as long as it stands at the edge."""
    start,end=trip['start'],trip['end']; a,b=stop.get('grew',[0,0])
    if stop['start']==start: start=min(moved(start,a),end)
    if stop['end']==end: end=max(moved(end,-b),start)
    return {**trip,'stops':[x for x in trip.get('stops',[]) if x is not stop],'start':start,'end':end}

def put(trip,stop,old=None):
    """Add or change a stopover. One before the start or after the end makes the trip longer. Returns what changes on the trip."""
    base=_shrunk(trip,old) if old else dict(trip); before=main_span(base)
    start,end=min(base['start'],stop['start']),max(base['end'],stop['end'])
    stop={**stop,'grew':[apart(start,base['start']),apart(base['end'],end)]}
    if len(base.get('stops',[]))>=MAX_STOPS: raise ValueError('Mehr Einträge sind nicht möglich.')
    new={**base,'stops':in_order([*base.get('stops',[]),stop]),'start':start,'end':end}; check(new)
    if before and apart(*before)>0 and main_span(new) is None and any(trip.get(k) for k in ('stay','address')): raise ValueError('Für eure Unterkunft bliebe keine Nacht übrig. Bitte prüft die Tage.')
    return {k:new[k] for k in ('start','end','stops')}
def without(trip,stop): return {k:v for k,v in _shrunk(trip,stop).items() if k in ('start','end','stops')}
