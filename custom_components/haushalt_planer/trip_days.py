"""What a trip means for the rest of the household.

Whoever comes along is away for that time: no tasks, no work from home, not planned for meals. These days are ordinary
time off, so every part of Alltagshub already knows them. The trip only remembers which ones it entered, so that they
follow when the dates or the people change. The other way round, time away without a trip is offered as one.
"""
from copy import deepcopy
from datetime import date,timedelta
from .planner import configure,missed_pickup,preferences

AHEAD=timedelta(days=200)
LEAD=timedelta(days=3)
MAX_SKIPPED=100

def _rows(data): return (data.get('trips') or {}).get('rows',[])
def _nights(a,b): return (date.fromisoformat(b)-date.fromisoformat(a)).days
def _covered(person,family,start,end): return any(x['start']<=start and x['end']>=end for x in [*person.get('absences',[]),*family])

def missing(data,trip,today):
    """Who comes along without being entered as away. A day trip needs nothing."""
    if trip['end']<today.isoformat() or not _nights(trip['start'],trip['end']): return []
    known={x['id']:x for x in data['people']}; family=preferences(data)['vacations']
    return [who for who in trip['people'] if who in known and not _covered(known[who],family,trip['start'],trip['end'])]

def follow(data,trip,today,own,admin=False,again=False,gone=False):
    """Enter, move or take away the days of one trip. Everybody enters the own days, administrators those of others too.

    again: somebody asks for it, also for days that were taken out by hand. gone: the trip was deleted."""
    if not gone and trip['end']<today.isoformat(): return
    people=deepcopy(data['people']); known={x['id']:x for x in people}; family=preferences(data)['vacations']; span={'start':trip['start'],'end':trip['end']}
    want=[] if gone or not trip.get('away') or not _nights(trip['start'],trip['end']) else [x for x in trip['people'] if x in known]
    kept=[]; loose=set(); changed=False
    for who,start,end in trip.get('booked',[]):
        old={'start':start,'end':end}; person=known.get(who)
        if person is None: continue
        there=old in person.get('absences',[])
        if who in want and not there and not again: kept.append([who,span['start'],span['end']]); continue   # taken out by hand, so it stays out
        if who in want and there and old==span: kept.append([who,start,end]); continue
        if there and end>=today.isoformat():
            person['absences']=[x for x in person['absences'] if x!=old]; changed=True; loose.add(who)
            if who in want: want=[x for x in want if x!=who]; _enter(person,span,family); kept.append([who,span['start'],span['end']])
    have={x[0] for x in kept}
    for who in want:
        if who in have or who!=own and not admin or _covered(known[who],family,**span): continue
        _enter(known[who],span,family); kept.append([who,span['start'],span['end']]); changed=True
    trip['booked']=kept
    # Another trip of the same days may have relied on what was just taken away.
    for other in _rows(data):
        if other is trip or not other.get('away') or other['end']<today.isoformat() or not _nights(other['start'],other['end']): continue
        for who in loose:
            if who in other['people'] and who not in {x[0] for x in other.get('booked',[])} and not _covered(known[who],family,other['start'],other['end']):
                _enter(known[who],{'start':other['start'],'end':other['end']},family); other.setdefault('booked',[]).append([who,other['start'],other['end']])
    if changed: configure(data,people,data['tasks'],today)
def _enter(person,span,family):
    if not _covered(person,family,**span): person['absences']=sorted([*person.get('absences',[]),dict(span)],key=lambda x:(x['start'],x['end']))

def offers(data,today):
    """Time away with at least one night and without a trip, so that the packing list is one tap away."""
    now=today.isoformat(); far=(today+AHEAD).isoformat(); skipped=set((data.get('trips') or {}).get('skipped',[])); found={}; everybody=[x['id'] for x in data['people']]
    for x in preferences(data)['vacations']: found.setdefault((x['start'],x['end']),[]).extend(everybody)
    for person in data['people']:
        for x in person.get('absences',[]): found.setdefault((x['start'],x['end']),[]).append(person['id'])
    return [{'start':a,'end':b,'people':people} for (a,b),who in sorted(found.items()) if now<=a<=far and 1<=_nights(a,b)<=60 and a+b not in skipped
        for people in [[x for x in dict.fromkeys(who) if not any(x in y['people'] and y['start']<=b and y['end']>=a for y in _rows(data))]] if people][:3]

def skip(data,payload):
    try: key=date.fromisoformat(payload.get('start')).isoformat()+date.fromisoformat(payload.get('end')).isoformat()
    except (ValueError,TypeError): raise ValueError('Ungültiges Datum.')
    box=data['trips']; box['skipped']=[*[x for x in box.get('skipped',[]) if x!=key],key][-MAX_SKIPPED:]

def meanwhile(data,trip,today):
    """What goes on at home although nobody is there: planned meals, food that goes off and bins. Only when all are away."""
    prefs=preferences(data); everybody={x['id'] for x in data['people']}; out={}
    if trip['end']<today.isoformat() or not _nights(trip['start'],trip['end']): return out
    first,last=trip['start'],trip['end']; away=set(trip['people'])
    # The first and the last day are travel days, breakfast at home or dinner after the way back can be right.
    if prefs['meals_enabled']:
        rows=[x for x in data.get('meals',[]) if first<x['date']<last and set(x.get('diners') or everybody)<=away]
        if rows: out['meals']=[{'id':x['id'],'date':x['date'],'title':x['title']} for x in sorted(rows,key=lambda x:x['date'])[:20]]
    rows=[x for x in data.get('tasks',[]) if first<=x.get('due_date','')<=last and missed_pickup(data,x)]
    if rows: out['bins']=[{'name':x['name'],'date':x['due_date']} for x in sorted(rows,key=lambda x:(x['due_date'],x['name']))[:20]]
    if prefs['pantry_enabled'] and everybody and everybody<=away:
        # What goes off long before they leave has nothing to do with the trip. Only right before leaving the last days at home count, too.
        early=today.isoformat() if today>=date.fromisoformat(first)-LEAD else first
        rows=sorted({(x['expiry'],x['name']) for x in data.get('pantry',[]) if x.get('expiry') and early<=x['expiry']<=last and x.get('quantity',0)>0})
        if rows: out['food']=[{'name':b,'date':a} for a,b in rows[:20]]
    return out
