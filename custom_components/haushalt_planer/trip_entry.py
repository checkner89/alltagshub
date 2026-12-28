"""How to get into a place on the way: where the key is, and the code of the key box.

Every stay and every stopover has its own. The code never leaves with the trip itself: the page only learns that there
is one, and asks for it when somebody taps. Calendars, messages, displays, children, copies of a trip and the backup
file never get it. Some days after the trip it is deleted.

The codes do not stand with the trips, but in a place of their own: an older version, which somebody goes back to, sends a
trip with everything it does not know. It does not send this.
"""
from datetime import timedelta
from .kitty import text

ACTIONS=('trip_entry_save','trip_entry_delete')
KEEP=timedelta(days=7)
STORE='trip_entries'

def may(trip,person,admin): return admin or bool(person) and person in trip['people']
def of(data,trip): return (data.get(STORE) or {}).get(trip['id'],{})
def _put(data,trip,places):
    # Always a new object: the state before a change is still in use elsewhere.
    rest={k:v for k,v in (data.get(STORE) or {}).items() if k!=trip['id']}
    if places: rest[trip['id']]=places
    if rest: data[STORE]=rest
    else: data.pop(STORE,None)
def tidy(data,today):
    edge=(today-KEEP).isoformat(); trips={x['id']:x for x in (data.get('trips') or {}).get('rows',[])}
    for key in list(data.get(STORE) or {}):
        if key not in trips or trips[key]['end']<edge: _put(data,{'id':key},{})
def drop(data,trip,place): _put(data,trip,{k:v for k,v in of(data,trip).items() if k!=place})

def change(data,trip,payload,places,allowed):
    if not allowed: raise ValueError('Den Zugang sehen nur Erwachsene, die mitfahren.')
    place=payload.get('place')
    if not isinstance(place,str) or place not in places: raise ValueError('Eintrag nicht gefunden.')
    if payload['action']=='trip_entry_delete': return drop(data,trip,place)
    old=of(data,trip).get(place,{}); row={'where':text(payload.get('where',old.get('where','')) or '',80),'code':old.get('code','')}
    # The page does not know the old code, so it only sends one when somebody typed a new one. It is text, a zero in front stays.
    if 'code' in payload:
        if not isinstance(payload['code'],str): raise ValueError('Ungültige Eingabe.')
        row['code']=text(payload['code'],40)
    if not row['where'] and not row['code']: raise ValueError('Bitte eintragen, wo der Schlüssel ist, oder den Code.')
    _put(data,trip,{**of(data,trip),place:row})

def view(data,trip,allowed,today):
    if not allowed or trip['end']<(today-KEEP).isoformat(): return {}
    return {k:{'where':x['where'],'code':bool(x['code'])} for k,x in of(data,trip).items()}
def read(data,trip_id,place,person,admin,today):
    """The code itself, for one tap."""
    trip=next((x for x in (data.get('trips') or {}).get('rows',[]) if x['id']==trip_id),None)
    if trip is None or not isinstance(place,str) or not view(data,trip,may(trip,person,admin),today).get(place,{}).get('code'): raise ValueError('Eintrag nicht gefunden.')
    return of(data,trip)[place]['code']
