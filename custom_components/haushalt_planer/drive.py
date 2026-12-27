"""When to leave for a trip: the driving time for that day and hour, with breaks and a margin.

Alltagshub knows no roads. It asks the Waze Travel Time integration of Home Assistant, if the household has set it up,
and only after somebody has turned this on for the trip.
"""
import asyncio
from datetime import date,datetime,time,timedelta
from math import ceil
from . import trip_route

WAZE=('waze_travel_time','get_travel_times')
REGIONS={'US':'us','CA':'na','MX':'na','IL':'il','AU':'au','NZ':'au'}
TROUBLE='Die Fahrzeit lässt sich gerade nicht abrufen.'

def available(hass): return hass.services.has_service(*WAZE)

def ahead(when,now):
    """Minutes from now, and how good that is: this very day, or a usual day like it. Traffic is known a week ahead at most."""
    left=(when.timestamp()-now.timestamp())/60; week=7*24*60
    if left<=0: return 0,'now'
    if left<=week: return round(left),'day'
    return round(left%week),'weekday'

def busy_day(day,free):
    """Why this day may be slower than an ordinary one: (reason, share added to the driving time)."""
    inside=edge=False
    for x in free.get('school',[]):
        first,last=date.fromisoformat(x['start']),date.fromisoformat(x['end'])
        # The wave starts with the weekend at which the holidays begin or end.
        gap=min(abs((day-first).days),abs((day-last).days)); edge=edge or gap<=1 or gap<=3 and day.weekday()>=4
        inside=inside or first<=day<=last
    if edge: return 'edge',.25
    for x in free.get('public',[]):
        first,last=date.fromisoformat(x['start']),date.fromisoformat(x['end'])
        if first-timedelta(days=1)<=day<=last+timedelta(days=1): return 'public',.2
    if inside and day.weekday()>=4: return 'school',.15
    return '',.1

def margin(minutes,day,free):
    why,share=busy_day(day,free)
    return min(90,max(5 if minutes<30 else 10,5*ceil(minutes*share/5))),why

def breaks(minutes,chosen=-1):
    """A quarter of an hour for every two hours at the wheel, unless somebody chose something else."""
    return chosen if chosen>=0 else 15*int(max(0,minutes-1)//120)

def _at(day,clock,zone): return datetime.combine(date.fromisoformat(day),time.fromisoformat(clock),zone) if clock else None
def _down(when): return when.replace(minute=when.minute//5*5,second=0,microsecond=0)
def _day(when): return when.date().isoformat()
def _clock(when): return when.strftime('%H:%M')

async def there(ask,trip,now,free):
    """Counted back from the hour they want to be there. ask(minutes from now, live) gives (minutes, km)."""
    goal=_at(trip['start'],trip.get('arrive_at') or trip.get('checkin'),now.tzinfo); pause=trip.get('pause',-1); found={}; day=_day(now)
    if goal and goal>now:
        guess=goal-timedelta(hours=3); tried=[]
        for _ in range(3):
            delta,basis=ahead(guess,now); minutes,km=await ask(delta,basis!='weekday' and delta<120)
            extra,why=margin(minutes,guess.date(),free); rest=breaks(minutes,pause); leave=_down(goal-timedelta(minutes=minutes+rest+extra))
            tried.append((leave,minutes,km,extra,why,rest,basis))
            # The first hour was only a guess. Ask again for the one that came out, until it no longer moves.
            if len(tried)>1 and abs((leave-guess).total_seconds())<1800: break
            guess=leave
        else: tried=[min(tried[-2:],key=lambda x:x[0])]  # Just before or in the rush hour: rather leave a little too early.
        leave,minutes,km,extra,why,rest,basis=tried[-1]
        found={'leave':_clock(leave),'leave_day':_day(leave),'arrive':_clock(goal),'minutes':minutes,'km':km,'pause':rest,'margin':extra,'why':why,'basis':basis,'late':leave<now}
    if trip['start']==day: found['live']=await live(ask,now,pause)
    return found

async def home(ask,trip,now,free):
    """Counted on from the hour they have to be out."""
    leave=_at(trip['end'],trip.get('checkout'),now.tzinfo); pause=trip.get('pause',-1); found={}
    if leave and leave>now:
        delta,basis=ahead(leave,now); minutes,km=await ask(delta,basis!='weekday' and delta<120); extra,why=margin(minutes,leave.date(),free); rest=breaks(minutes,pause)
        goal=leave+timedelta(minutes=minutes+rest+extra)
        found={'leave':_clock(leave),'leave_day':_day(leave),'arrive':_clock(goal),'minutes':minutes,'km':km,'pause':rest,'margin':extra,'why':why,'basis':basis,'late':False}
    if trip['end']==_day(now): found['live']=await live(ask,now,pause)
    return found

async def live(ask,now,pause=-1):
    minutes,km=await ask(0,True); usual,_=await ask(0,False); rest=breaks(minutes,pause)
    return {'minutes':minutes,'km':km,'more':minutes-usual,'pause':rest,'arrive':_clock(now+timedelta(minutes=minutes+rest))}

def fresh_for(trip,way,now):
    """How long an answer is good enough, in seconds. On the day itself the traffic counts."""
    left=(date.fromisoformat(leg_of(trip,way)[0]['day'])-now.date()).days
    return 600 if left<=0 else 3600 if left==1 else 6*3600

def leg_of(trip,way):
    """One way of the trip with the places at both ends: (way, from, to). None is home."""
    places={x['id']:x for x in trip_route.stations(trip)}; leg=next((x for x in trip_route.legs(trip) if x['id']==way),None)
    if leg is None: raise ValueError('Reise nicht gefunden.')
    return leg,places.get(leg['from']),places.get(leg['to'])
def rule_of(trip,way):
    """Counted back from the arrival, or on from the hour they have to be out: (rule, what it needs to know)."""
    leg,a,b=leg_of(trip,way); pause=trip.get('pause',-1); goal=b and (b['arrive_at'] or b['checkin'])
    if b and (b['pause'] or 0)>=0 and b['pause'] is not None: pause=b['pause']
    if b and (goal or not (a and a['checkout'])): return there,{'start':leg['day'],'checkin':goal,'pause':pause}
    return home,{'end':leg['day'],'checkout':a and a['checkout'],'pause':pause}

def spot(value): return '%.5f,%.5f'%(value[0],value[1])

async def work_out(hass,trip,way,now,free):
    from homeassistant.exceptions import HomeAssistantError
    if not available(hass): raise ValueError(TROUBLE)
    _,a,b=leg_of(trip,way); rule,facts=rule_of(trip,way); known={}
    ends=[spot((hass.config.latitude,hass.config.longitude)) if x is None else spot(x['geo']) if x['geo'] else x['address'] or x['place'] for x in (a,b)]
    if not all(ends): raise ValueError('Bitte zuerst eine Adresse eintragen.')
    async def ask(delta,real):
        if (delta,real) in known: return known[delta,real]
        answer=await hass.services.async_call(*WAZE,{'origin':ends[0],'destination':ends[1],'region':REGIONS.get(hass.config.country,'eu'),'units':'metric','realtime':real,'time_delta':{'hours':delta//60,'minutes':delta%60}},blocking=True,return_response=True)
        best=min(answer['routes'],key=lambda x:x['duration']); known[delta,real]=(max(1,round(best['duration'])),max(0,round(best['distance']))); return known[delta,real]
    try:
        async with asyncio.timeout(90): return await rule(ask,facts,now,free)
    except (HomeAssistantError,TimeoutError,KeyError,IndexError,TypeError,ValueError) as err: raise ValueError(TROUBLE) from err

async def for_trip(hass,rt,trip,way,now,free,again=False):
    """One question at a time, and the answer is kept for a while: opening the page twice asks once."""
    from time import monotonic
    lock=rt.setdefault('drive_lock',asyncio.Lock()); kept=rt.setdefault('drives',{})
    about=[*leg_of(trip,way),rule_of(trip,way)[1]]
    async with lock:
        old=kept.get((trip['id'],way))
        if old and old['about']==about and monotonic()-old['at']<(60 if again else fresh_for(trip,way,now)): return old['found']
        found={**await work_out(hass,trip,way,now,free),'at':_clock(now)}
        kept[trip['id'],way]={'about':about,'at':monotonic(),'found':found}
        while len(kept)>20: kept.pop(next(iter(kept)))
        return found
