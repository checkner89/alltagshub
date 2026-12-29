"""Is a place open right now? Reads the opening_hours of OpenStreetMap.

Only the part of the notation that can be read without guessing is understood: weekdays, months, single dates, public
holidays, times and "off". Everything else, for example "by appointment", school holidays or sunset, makes the answer
"unknown". Nobody should drive to a closed door because an unusual rule was read in a hopeful way.
"""
import re
from datetime import date,timedelta

DAYS=('Mo','Tu','We','Th','Fr','Sa','Su')
MONTHS=('Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec')
OPEN,CLOSED,UNKNOWN='open','closed','unknown'
_TOKEN=re.compile(r'\s*(?:(\d{1,2}):(\d{2})|(24/7)|"([^"]*)"|(\|\||[;,\-–+:])|([A-Za-z]+)|(\d{1,2})(?![\d:]))')

class Unclear(ValueError): pass

def _tokens(text):
    out=[]; at=0; text=text.rstrip()
    while at<len(text):
        m=_TOKEN.match(text,at)
        if not m: raise Unclear(text)
        at=m.end()
        if m[1] is not None:
            minutes=int(m[1])*60+int(m[2])
            if int(m[2])>59 or minutes>48*60: raise Unclear(text)
            out.append(('time',minutes))
        elif m[3]: out.append(('always',0))
        elif m[4] is not None: out.append(('note',m[4]))
        elif m[5]: out.append(('-' if m[5] in '-–' else m[5],0))
        elif m[6]:
            word=m[6]
            if word in DAYS: out.append(('day',DAYS.index(word)))
            elif word in MONTHS: out.append(('month',MONTHS.index(word)+1))
            elif word=='PH': out.append(('PH',0))
            elif word in ('off','closed','open','unknown'): out.append((CLOSED if word=='off' else word,0))
            else: raise Unclear(word)
        else: out.append(('number',int(m[7])))
    return out

class _Reader:
    def __init__(self,tokens): self.t=tokens; self.i=0
    def peek(self,ahead=0): return self.t[self.i+ahead][0] if self.i+ahead<len(self.t) else ''
    def take(self,kind):
        if self.peek()!=kind: raise Unclear(kind)
        value=self.t[self.i][1]; self.i+=1; return value

def _dates(r):
    """Months or dates in front of a rule, as pairs of (month,day). The end may lie before the start: over New Year."""
    spans=[]
    while r.peek()=='month':
        first=r.take('month'); a=(first,r.take('number')) if r.peek()=='number' else (first,0); b=a
        if r.peek()=='-':
            r.take('-')
            if r.peek()=='number':
                if not a[1]: raise Unclear('date')
                b=(first,r.take('number'))
            else:
                last=r.take('month'); b=(last,r.take('number')) if r.peek()=='number' else (last,0)
                if bool(a[1])!=bool(b[1]): raise Unclear('date')
        spans.append(((a[0],a[1] or 1),(b[0],b[1] or 31)))
        while r.peek()==',' and r.peek(1)=='number':
            if not a[1]: raise Unclear('date')
            r.take(','); day=r.take('number'); spans.append(((b[0],day),(b[0],day)))
        if r.peek()==',' and r.peek(1)=='month': r.take(','); continue
        break
    if any(not 1<=d<=31 for pair in spans for _,d in pair): raise Unclear('date')
    if spans and r.peek()==':': r.take(':')
    return spans

def _days(r):
    days=set(); holiday=False; seen=False
    while r.peek() in ('day','PH'):
        seen=True
        if r.peek()=='PH': r.take('PH'); holiday=True
        else:
            a=r.take('day'); b=a
            if r.peek()=='-': r.take('-'); b=r.take('day')
            while True:
                days.add(a)
                if a==b: break
                a=(a+1)%7
        if r.peek()==',' and r.peek(1) in ('day','PH'): r.take(','); continue
        break
    if holiday and r.peek()=='day': raise Unclear('PH')
    return (days,holiday) if seen else (None,False)

def _times(r):
    out=[]
    while r.peek()=='time':
        a=r.take('time'); r.take('-'); b=r.take('time')
        if a>=1440 or r.peek()=='+': raise Unclear('time')
        if b<=a: b+=1440
        if b-a>1440: raise Unclear('time')
        out.append((a,b))
        if r.peek()==',' and r.peek(1)=='time': r.take(','); continue
        break
    return out

def read(text):
    """The rules in their order. Raises Unclear for anything that is not understood completely."""
    if not isinstance(text,str) or not text.strip() or len(text)>1000: raise Unclear('empty')
    r=_Reader(_tokens(text)); rules=[]; add=False
    while r.i<len(r.t):
        if r.peek()==';': r.take(';'); add=False; continue
        dates=_dates(r); days,holiday=_days(r); times=[]
        if r.peek()=='always': r.take('always'); times=[(0,1440)]
        elif r.peek()=='time': times=_times(r)
        state=OPEN
        if r.peek() in (OPEN,CLOSED,UNKNOWN): state=r.peek(); r.i+=1
        elif not times and r.peek()!='note': raise Unclear('no hours')
        if r.peek()=='note': r.take('note'); state=CLOSED if state==CLOSED else UNKNOWN
        rules.append({'dates':dates,'days':days,'holiday':holiday,'times':times,'state':state,'add':add})
        if r.peek()==',': r.take(','); add=True
        elif r.peek() in (';',''): add=False
        else: raise Unclear(r.peek())
    if not rules: raise Unclear('empty')
    return rules

def _fits(rule,day,holiday):
    if rule['dates']:
        now=(day.month,day.day)
        if not any(a<=now<=b if a<=b else now>=a or now<=b for a,b in rule['dates']): return False
    if rule['days'] is None: return True
    return holiday and rule['holiday'] or day.weekday() in rule['days']

def _cut(spans,a,b):
    out=[]
    for x,y,state in spans:
        if b<=x or y<=a: out.append((x,y,state)); continue
        if x<a: out.append((x,a,state))
        if b<y: out.append((b,y,state))
    return out

def _day(rules,day,holiday):
    """What is open on this day, as (from,to,state) in minutes since midnight. May reach into the next day."""
    spans=[]
    for rule in rules:
        if not _fits(rule,day,holiday): continue
        if rule['state']==CLOSED:
            spans=[] if not rule['times'] else spans
            for a,b in rule['times']: spans=_cut(spans,a,b)
            continue
        if not rule['add']: spans=[]
        for a,b in rule['times'] or [(0,1440)]: spans=_cut(spans,a,b)+[(a,b,rule['state'])]
    return spans

def _look(rules,at,minute,before,today,after):
    spans=[(a-1440,b-1440,s) for a,b,s in _day(rules,at-timedelta(days=1),before)]+_day(rules,at,today)+[(a+1440,b+1440,s) for a,b,s in _day(rules,at+timedelta(days=1),after)]
    here=[x for x in spans if x[0]<=minute<x[1]]
    if any(x[2]==UNKNOWN for x in here): return UNKNOWN,None
    if not here: return CLOSED,None
    end=max(x[1] for x in here)
    while True:
        more=[x[1] for x in spans if x[2]==OPEN and x[0]<=end<x[1]]
        if not more: break
        end=max(more)
    return OPEN,end if end-minute<1440 else None

def status(text,now,holiday):
    """(state, minutes since midnight at which it closes or None) for the local time of the place.

    holiday(day) says True, False or None when it differs within the area. Without a rule for public holidays nobody
    knows whether the usual hours count on such a day, so the answer is unknown then.
    """
    try: rules=read(text)
    except Unclear: return UNKNOWN,None
    if len(rules)==1 and rules[0]['times']==[(0,1440)] and rules[0]['state']==OPEN and rules[0]['days'] is None and not rules[0]['dates']: return OPEN,None
    today=now.date(); minute=now.hour*60+now.minute; named=any(r['holiday'] for r in rules); cases=[]
    for day in (today-timedelta(days=1),today,today+timedelta(days=1)):
        special=holiday(day); dated=any(r['dates'] and all(a==b for a,b in r['dates']) and _fits(r,day,False) for r in rules)
        cases.append([bool(special)] if special is not None else [True,False])
        if day==today and special is not False and not named and not dated: return UNKNOWN,None
    found={_look(rules,today,minute,a,b,c) for a in cases[0] for b in cases[1] for c in cases[2]}
    states={x[0] for x in found}
    if len(states)>1: return UNKNOWN,None
    ends={x[1] for x in found}; return states.pop(),ends.pop() if len(ends)==1 else None

# ---- public holidays ---------------------------------------------------------------------------------------------------
# Numbers count from Easter Sunday. The first list applies in the whole country, the second only in parts of it.
_ALWAYS={
 'DE':('01-01 05-01 10-03 12-25 12-26 -2 1 39 50','01-06 03-08 08-08 08-15 09-20 10-31 11-01 0 49 60 repentance'),
 'AT':('01-01 01-06 05-01 08-15 10-26 11-01 12-08 12-25 12-26 1 39 50 60',''),
 'BE':('01-01 05-01 07-21 08-15 11-01 11-11 12-25 0 1 39 49 50',''),
 'NL':('01-01 12-25 12-26 0 1 39 49 50','04-26 04-27 05-05 -2'),
 'LU':('01-01 05-01 05-09 06-23 08-15 11-01 12-25 12-26 1 39 50',''),
 'DK':('01-01 12-25 12-26 -3 -2 0 1 39 49 50','06-05'),
 'PL':('01-01 01-06 05-01 05-03 08-15 11-01 11-11 12-24 12-25 12-26 0 1 49 60',''),
 'CZ':('01-01 05-01 05-08 07-05 07-06 09-28 10-28 11-17 12-24 12-25 12-26 -2 1',''),
 'FR':('01-01 05-01 05-08 07-14 08-15 11-01 11-11 12-25 1 39 50','12-26 -2'),
 'NO':('01-01 05-01 05-17 12-25 12-26 -3 -2 0 1 39 49 50',''),
 'CH':('01-01 08-01 12-25 39','01-02 01-06 03-01 03-19 05-01 06-23 06-29 08-15 09-25 11-01 12-08 12-26 -2 1 50 60'),
}
_ELSEWHERE='01-01 01-06 05-01 08-15 11-01 12-25 12-26 -3 -2 0 1 39 49 50 60'
_HALF='12-24 12-31'

def easter(year):
    a,b,c=year%19,year//100,year%100; h=(19*a+b-b//4-(b-(b+8)//25+1)//3+15)%30; k=(32+2*(b%4)+2*(c//4)-h-c%4)%7; m=(a+11*h+22*k)//451; n=h+k-7*m+114
    return date(year,n//31,n%31+1)

def _on(words,day):
    offset=(day-easter(day.year)).days
    for word in words.split():
        if word=='repentance':
            # The Wednesday before 23 November.
            last=date(day.year,11,22)
            if day==last-timedelta(days=(last.weekday()-2)%7): return True
        elif '-' in word[1:]:
            if day.strftime('%m-%d')==word: return True
        elif int(word)==offset: return True
    return False

def holidays_of(country):
    """A function that answers for one day: a public holiday, not one, or None when it depends on the exact place.

    Holidays of single regions stay None on purpose: the search point tells the country for sure, but a practice nearby
    may lie across a regional border. "Unknown" is right then, "open" could be wrong.
    """
    whole,parts=_ALWAYS.get(country,('',_ELSEWHERE))
    return lambda day: True if _on(whole,day) else None if _on(_HALF,day) or _on(parts,day) else False
