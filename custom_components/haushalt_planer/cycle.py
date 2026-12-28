"""Cycle diary. The most private part of Alltagshub.

One diary belongs to one Home Assistant account. It lives in its own store and never enters
the household snapshot, the household backup file, AI requests, sensors, events or diagnostics.
Administrators get no exception. Someone else sees only the parts the owner released for them,
already reduced on the server. Notes, intimacy, temperature, cervical fluid, tests and the kind
of mode are never shared.

Everything about the future is an estimate from the dates entered. It is no contraception and
no diagnosis.
"""
from copy import deepcopy
from datetime import date,timedelta
import re
from statistics import mean,median
from uuid import uuid4

from .security import Access,hash_password,verify_password

MODES=('track','hormonal','pregnant','pause')
MOODS=('calm','happy','energetic','sensitive','sad','irritable','anxious','stressed','unfocused','lonely')
BODY=('cramps','headache','migraine','back','breasts','bloating','nausea','digestion','tired','cravings','skin','dizzy','hot','joints','spotty')
INTIMATE=('protected','unprotected','solo','low','high')
MUCUS=('dry','sticky','creamy','watery','stretchy')
TESTS=('ovulation_no','ovulation_yes','pregnancy_no','pregnancy_yes')
TRACK=('moods','body','energy','sleep','intimate','mucus','temp','tests')
PARTS=('period','fertile','feeling','body')
BEFORE=(0,1,2,3,5)
SPOTTING,LIGHT,MEDIUM,HEAVY=1,2,3,4
MAX_DAYS=5500
MAX_BACK=15*366
BRIDGE=5          # two bleeding days this close belong to one period, even with a day not entered
LOWEST,HIGHEST=15,90   # anything else is probably a period that was not entered
RECENT=6
LUTEAL=14
WIDEST=21        # an estimate never spreads further than this to either side
VARIES=9          # more days than this between shortest and longest count as irregular
KINDS=('flow','feel','moods','body','energy','sleep','intimate','mucus','temp','tests','note')
AHEAD=6
SHARED_DAYS=14
PIN_RESET=timedelta(hours=24)
ACTIONS=('read','start','settings','day','period','period_end','period_remove','skip','shares','pin','unlock','lock','pin_forgot','pin_keep','import','erase','delete')
OPEN_ACTIONS=('read','unlock','lock','pin_forgot')


def initial(): return {'schema':1,'diaries':{}}


def valid(store): return isinstance(store,dict) and store.get('schema')==1 and isinstance(store.get('diaries'),dict)


def default_settings():
    return {'mode':'track','cycle':28,'period':5,'fertile':False,'track':['moods','body','energy','sleep'],
            'before':2,'late':True,'remind':False,'time':'09:00','log':'','plain':False,'irregular':False}


class Lock(Access):
    """Opens a diary with a PIN for a quarter of an hour. Every use starts the quarter again."""
    def open(self,user,token):
        from hmac import compare_digest
        from time import monotonic
        rows=self._active(user)
        if not isinstance(token,str) or not token.isascii() or len(token)!=43: return False
        hit=next((x for x in rows if compare_digest(token,x[0])),None)
        if hit is None: return False
        self.tokens[user.id]=[x for x in rows if x is not hit]+[(hit[0],monotonic()+900)]
        return True
    def close(self,user): self.tokens.pop(user.id,None)


def _text(value,limit):
    if not isinstance(value,str) or len(value.strip())>limit: raise ValueError('Bitte Text prüfen.')
    return value.strip()


def _clock(value):
    if not isinstance(value,str) or not re.fullmatch(r'(?:[01][0-9]|2[0-3]):[0-5][0-9]',value): raise ValueError('Ungültige Uhrzeit.')
    return value


def _flag(value):
    if type(value) is not bool: raise ValueError('Ungültige Einstellung.')
    return value


def _whole(value,low,high):
    if type(value) is not int or not low<=value<=high: raise ValueError('Ungültige Einstellung.')
    return value


def _some(value,allowed):
    if not isinstance(value,list) or len(value)>len(allowed) or any(x not in allowed for x in value): raise ValueError('Ungültige Auswahl.')
    return [x for x in allowed if x in value]


def _day(value,today):
    try: day=date.fromisoformat(value)
    except (TypeError,ValueError): raise ValueError('Ungültiges Datum.') from None
    if day>today: raise ValueError('Der Tag liegt in der Zukunft.')
    if (today-day).days>MAX_BACK: raise ValueError('Der Tag liegt zu weit zurück.')
    return day


def clean_entry(payload):
    """What was entered for one day. An empty result removes the day."""
    if not isinstance(payload,dict) or set(payload)-{'flow','feel','energy','sleep','moods','body','intimate','mucus','temp','tests','note','keep'}: raise ValueError('Ungültiger Eintrag.')
    out={}
    # 0 is an answer too: no bleeding today, so the period is over.
    if payload.get('flow') is not None: out['flow']=_whole(payload['flow'],0,HEAVY)
    for key in ('feel','energy','sleep'):
        if payload.get(key): out[key]=_whole(payload[key],1,5)
    for key,allowed in (('moods',MOODS),('intimate',INTIMATE),('tests',TESTS)):
        if payload.get(key): out[key]=_some(payload[key],allowed)
    if payload.get('body'):
        body=payload['body']
        if not isinstance(body,dict) or any(k not in BODY for k in body): raise ValueError('Ungültige Auswahl.')
        out['body']={k:_whole(body[k],1,3) for k in BODY if k in body}
    if payload.get('mucus'):
        if payload['mucus'] not in MUCUS: raise ValueError('Ungültige Auswahl.')
        out['mucus']=payload['mucus']
    if payload.get('temp') is not None and payload.get('temp')!='':
        temp=payload['temp']
        if type(temp) not in (int,float) or not 34<=temp<=42: raise ValueError('Bitte eine Temperatur zwischen 34 und 42 Grad eintragen.')
        out['temp']=round(temp,2)
    note=_text(payload.get('note',''),500)
    if note: out['note']=note
    if out and payload.get('keep') is True: out['keep']=True
    return out


def clean_settings(payload):
    if not isinstance(payload,dict) or set(payload)-set(default_settings()): raise ValueError('Ungültige Einstellung.')
    base={**default_settings(),**payload}
    if base['mode'] not in MODES or type(base['before']) is not int or base['before'] not in BEFORE: raise ValueError('Ungültige Einstellung.')
    return {'mode':base['mode'],'cycle':_whole(base['cycle'],LOWEST,HIGHEST),'period':_whole(base['period'],1,14),'fertile':_flag(base['fertile']),'track':_some(base['track'],TRACK),
            'before':base['before'],'late':_flag(base['late']),'remind':_flag(base['remind']),'time':_clock(base['time']),'log':_clock(base['log']) if base['log'] else '','plain':_flag(base['plain']),'irregular':_flag(base['irregular'])}


def clean_shares(value,people,own):
    if not isinstance(value,list) or len(value)>20: raise ValueError('Ungültige Freigabe.')
    out=[]
    for row in value:
        if not isinstance(row,dict) or set(row)-{'person','parts','tell'}: raise ValueError('Ungültige Freigabe.')
        if row.get('person') not in people or row['person']==own or any(x['person']==row['person'] for x in out): raise ValueError('Person nicht gefunden.')
        parts=_some(row.get('parts',[]),PARTS)
        if parts: out.append({'person':row['person'],'parts':parts,'tell':_flag(row.get('tell',False)) and 'period' in parts})
    return out


# ---- working out cycles ---------------------------------------------------------------------

def periods(days):
    """First and last bleeding day of every period, oldest first. Spotting starts no period."""
    out=[]
    for stamp in sorted(k for k,v in days.items() if v.get('flow',0)>=LIGHT):
        day=date.fromisoformat(stamp)
        if out and (day-out[-1][1]).days<=BRIDGE: out[-1][1]=day
        else: out.append([day,day])
    return [tuple(x) for x in out]


def _gap(length,others):
    """True when a cycle is about as long as two or three usual ones: then a period was probably not entered."""
    if len(others)<3: return False
    middle=median(others); times=round(length/middle)
    return times>=2 and length>max(others)+7 and abs(length-times*middle)<=max(4,(max(others)-min(others)+1)//2)


def cycles(diary):
    """Finished cycles, oldest first. Left out: what the owner excluded and gaps that look like missing entries."""
    rows=periods(diary['days']); skip=set(diary['skip']); count=set(diary.get('count',())); out=[]
    for (start,end),(following,_) in zip(rows,rows[1:]):
        length=(following-start).days
        out.append({'start':start.isoformat(),'length':length,'period':(end-start).days+1,'skipped':start.isoformat() in skip,'odd':not LOWEST<=length<=HIGHEST})
    for i,row in enumerate(out):
        near=[x['length'] for x in out[max(0,i-RECENT):i+RECENT+1] if x is not row and not x['skipped'] and not x['odd']]
        row['gap']=not row['odd'] and row['start'] not in count and _gap(row['length'],near)
    return out


def counts(row): return not (row['skipped'] or row['odd'] or row['gap'])


def usual(diary,today):
    """The owner's own numbers: from the last six cycles, or from the setting until there are any.

    low and high say how many days earlier or later the next period may start. With three cycles or more they
    are what really happened: the shortest and the longest of them. That is wide for irregular cycles on purpose.
    """
    good=[x['length'] for x in cycles(diary) if counts(x)][-RECENT:]
    done=[(end-start).days+1 for start,end in periods(diary['days']) if (today-end).days>=2][-RECENT:]
    settings=diary['settings']; length=round(median(good)) if good else settings['cycle']
    low=high=7 if settings.get('irregular') else 3
    if len(good)>=3: low,high=length-min(good),max(good)-length
    elif good: low,high=max(low,length-min(good)),max(high,max(good)-length)
    return {'cycle':length,'period':min(14,round(median(done))) if done else settings['period'],'low':min(WIDEST,max(1,low)),'high':min(WIDEST,max(1,high)),
            'known':len(good),'recent':good,'varies':(max(good)-min(good)>VARIES) if len(good)>=3 else bool(settings.get('irregular'))}


def forecast(diary,today,fertile=None):
    """Estimated periods ahead. Nothing without a period, while paused, or when entries stopped long ago."""
    rows=periods(diary['days']); mode=diary['settings']['mode']; use=usual(diary,today)
    if not rows or mode in ('pregnant','pause') or (today-rows[-1][0]).days>HIGHEST: return []
    if fertile is None: fertile=diary['settings']['fertile']
    fertile=fertile and mode=='track'
    first=rows[-1][0]+timedelta(days=use['cycle']); base=max(first,today); out=[]
    for i in range(AHEAD):
        start=base+timedelta(days=use['cycle']*i); low,high=(min(WIDEST,use[k]+i//2) for k in ('low','high'))
        # Once the usual day has passed, the latest day stays where it was.
        last=max(today,first+timedelta(days=high)) if i==0 else start+timedelta(days=high)
        row={'start':start.isoformat(),'end':(start+timedelta(days=use['period']-1)).isoformat(),
            'from':max(today,start-timedelta(days=low)).isoformat(),'to':last.isoformat()}
        # A late period says nothing about when the next egg is released.
        ovulation=start-timedelta(days=LUTEAL)
        if fertile and not (i==0 and first<today) and ovulation>rows[-1][0]:
            # One day to either side is already in the usual window. Cycles that vary more make it wider.
            row['ovulation']=ovulation.isoformat()
            row['fertile']=[max(rows[-1][1]+timedelta(days=1) if i==0 else date.min,ovulation-timedelta(days=4+use['low'])).isoformat(),(ovulation+timedelta(days=use['high'])).isoformat()]
        out.append(row)
    return out


def state(diary,today,fertile=None):
    """Where today is in the cycle. Late means later than the owner's cycles ever were, not later than the average."""
    rows=periods(diary['days']); mode=diary['settings']['mode']; use=usual(diary,today)
    if not rows or mode in ('pregnant','pause') or (today-rows[-1][0]).days>HIGHEST:
        return {'day':0,'phase':'none','late':0,'start':rows[-1][0].isoformat() if rows else ''}
    start,end=rows[-1]; number=(today-start).days+1; following=start+timedelta(days=use['cycle']); late=max(0,(today-following).days-use['high'])
    ahead=forecast(diary,today,fertile); entry=diary['days'].get(today.isoformat(),{})
    window=ahead[0].get('fertile') if ahead else None
    # Whoever entered today as the last day is not asked again tomorrow.
    ended=diary.get('ended')==end.isoformat()
    bleeding=entry.get('flow',0)>=LIGHT or not ended and not entry.get('flow') and (today-end).days<=2 and number<=use['period'] and not entry
    if bleeding: phase='period'
    elif late: phase='late'
    elif window and window[0]<=today.isoformat()<=window[1]: phase='fertile'
    elif (following-today).days<=max(7,use['low']): phase='before'
    else: phase='middle'
    return {'day':number,'phase':phase,'late':late,'start':start.isoformat(),'last':end.isoformat(),**({'ended':True} if ended else {})}


def _phase_of(day,start,period,length):
    offset=(day-start).days
    return 'period' if offset<period else 'before' if offset>=length-7 else 'middle'


def statistics(diary,today):
    """Averages, and how the owner felt in each part of the cycle. Counts only finished cycles."""
    all_rows=cycles(diary); good=[x for x in all_rows if counts(x)]; recent=good[-RECENT:]
    lengths=[x['length'] for x in recent]
    phases={k:{'feel':[],'energy':[],'sleep':[]} for k in ('period','middle','before')}
    seen={}; curve={}
    for row in good[-12:]:
        start=date.fromisoformat(row['start'])
        for offset in range(row['length']):
            day=start+timedelta(days=offset); entry=diary['days'].get(day.isoformat())
            if not entry: continue
            phase=_phase_of(day,start,row['period'],row['length'])
            for key in ('feel','energy','sleep'):
                if key in entry: phases[phase][key].append(entry[key])
            if 'feel' in entry: curve.setdefault(offset+1,[]).append(entry['feel'])
            for kind,keys in (('moods',entry.get('moods',())),('body',entry.get('body',()))):
                for key in keys:
                    hit=seen.setdefault((kind,key),{'days':0,'cycles':set(),'phase':{}})
                    hit['days']+=1; hit['cycles'].add(row['start']); hit['phase'][phase]=hit['phase'].get(phase,0)+1
    common=sorted(({'kind':k[0],'id':k[1],'days':v['days'],'cycles':len(v['cycles']),'phase':max(v['phase'],key=v['phase'].get)} for k,v in seen.items()),key=lambda x:(-x['cycles'],-x['days'],x['id']))[:10]
    check=[]
    if len(recent)>=3 and diary['settings']['mode']=='track':
        if sum(x<24 for x in lengths)>=2: check.append('short')
        if sum(x>38 for x in lengths)>=2: check.append('long')
        if max(lengths)-min(lengths)>VARIES: check.append('vary')
        if sum(x['period']>8 for x in recent)>=2: check.append('bleeding')
    return {'cycles':list(reversed(all_rows[-36:])),'counted':len(good),'of':min(len(good),12),'average':round(mean(lengths),1) if lengths else None,'shortest':min(lengths) if lengths else None,'longest':max(lengths) if lengths else None,
            'period':round(mean(x['period'] for x in recent),1) if recent else None,
            'phases':{k:{**{key:round(mean(v),1) if v else None for key,v in rows.items()},'days':len(rows['feel'])} for k,rows in phases.items()},
            'curve':[{'day':k,'feel':round(mean(v),1),'n':len(v)} for k,v in sorted(curve.items())],'common':common,'check':check}


# ---- what the owner and others see ------------------------------------------------------------

def view(diary,today):
    use=usual(diary,today)
    return {'settings':deepcopy(diary['settings']),'days':deepcopy(diary['days']),'shares':deepcopy(diary['shares']),'state':state(diary,today),'usual':use,'forecast':forecast(diary,today),
            'periods':[[a.isoformat(),b.isoformat()] for a,b in periods(diary['days'])],'previews':{x['person']:shared_view(diary,x,today) for x in diary['shares']},'statistics':statistics(diary,today),'pin':bool(diary['pin']),'reset_at':diary['pin_reset']}


def shared_view(diary,share,today):
    """Only what was released, worked out here so that nothing else ever leaves the server."""
    parts=share['parts']; out={'parts':list(parts)}
    if 'period' in parts:
        fertile='fertile' in parts and diary['settings']['fertile']; now=state(diary,today,fertile)
        floor=(today-timedelta(days=100)).isoformat()
        out.update(state={k:now[k] for k in ('day','phase','late')},forecast=forecast(diary,today,fertile)[:3],periods=[[a.isoformat(),b.isoformat()] for a,b in periods(diary['days']) if b.isoformat()>=floor])
    elif 'fertile' in parts:
        out['forecast']=[{'fertile':x['fertile'],'ovulation':x['ovulation']} for x in forecast(diary,today)[:3] if 'fertile' in x]
    if 'feeling' in parts or 'body' in parts:
        rows=[]
        for back in range(SHARED_DAYS):
            stamp=(today-timedelta(days=back)).isoformat(); entry=diary['days'].get(stamp)
            if not entry or entry.get('keep'): continue
            row={k:deepcopy(entry[k]) for k in (('feel','energy','sleep','moods') if 'feeling' in parts else ())+(('body',) if 'body' in parts else ()) if k in entry}
            if row: rows.append({'date':stamp,**row})
        out['days']=rows
    return out


def shared_with(store,person,user_id,today,names):
    """Diaries of others that were released for this person."""
    if not person: return []
    out=[]
    for owner,diary in store['diaries'].items():
        share=next((x for x in diary['shares'] if x['person']==person),None)
        if share is None or owner==user_id: continue
        out.append({'id':diary['id'],'name':names.get(diary['person'],'') or diary['name'],**shared_view(diary,share,today)})
    return sorted(out,key=lambda x:x['name'])


# ---- changes ---------------------------------------------------------------------------------------

def _fill(diary,start,end):
    day=start
    while day<=end:
        entry=diary['days'].setdefault(day.isoformat(),{})
        if entry.get('flow',0)<LIGHT: entry['flow']=MEDIUM
        day+=timedelta(days=1)


def _span(start,end,today):
    start=_day(start,today); end=_day(end or start.isoformat(),today)
    if end<start: raise ValueError('Das Ende liegt vor dem Beginn.')
    if (end-start).days>20: raise ValueError('Bitte den Zeitraum prüfen.')
    return start,end


def start(store,payload,user_id,person,name,today):
    if user_id in store['diaries']: raise ValueError('Das Tagebuch gibt es schon.')
    settings=clean_settings(payload.get('settings',{}))
    diary={'id':uuid4().hex,'person':person or '','name':_text(name or '',80),'settings':settings,'days':{},'skip':[],'shares':[],'pin':'','pin_reset':'','sent':{}}
    if payload.get('last'):
        first=_day(payload['last'],today); _fill(diary,first,min(today,first+timedelta(days=settings['period']-1)))
    store['diaries'][user_id]=diary
    return diary


def bring(diary,days,today):
    """Entries from another app. What is already in the diary stays as it is, only gaps are filled."""
    if not isinstance(days,dict) or not days or len(days)>MAX_DAYS: raise ValueError('In der Datei wurden keine Einträge gefunden.')
    for stamp,value in days.items():
        entry=clean_entry(value)
        if not entry: continue
        try: day=_day(stamp,today)
        except ValueError: continue
        mine=diary['days'].setdefault(day.isoformat(),{})
        for key,item in entry.items(): mine.setdefault(key,item)


def erase(diary,payload,today):
    """Remove chosen kinds of entries, all of them or only those before a day. Everything else stays."""
    kinds=_some(payload.get('kinds'),KINDS)
    if not kinds or payload.get('confirmation')!='ERASE': raise ValueError('Bestätigung fehlt.')
    before=_day(payload['before'],today).isoformat() if payload.get('before') else ''
    for stamp in list(diary['days']):
        if before and stamp>=before: continue
        entry=diary['days'][stamp]
        for key in kinds: entry.pop(key,None)
        if not set(entry)-{'keep'}: del diary['days'][stamp]


def _finish(diary,payload,today):
    """The last day of bleeding. Missing days before it are filled in, bleeding entered after it is taken back."""
    rows=periods(diary['days']); at=next((n for n,x in enumerate(rows) if x[0].isoformat()==payload.get('start')),None)
    if at is None: raise ValueError('Eintrag nicht gefunden.')
    start,old=rows[at]; end=_day(payload.get('end'),today)
    if end<start: raise ValueError('Das Ende liegt vor dem Beginn.')
    if (end-start).days>20 or at+1<len(rows) and end>=rows[at+1][0]: raise ValueError('Bitte den Zeitraum prüfen.')
    _fill(diary,start,end)
    for n in range(1,(old-end).days+1):
        entry=diary['days'].get((end+timedelta(days=n)).isoformat())
        if entry and entry.get('flow',0)>=LIGHT: entry['flow']=0
    after=(end+timedelta(days=1)).isoformat()
    if end<today: diary['days'].setdefault(after,{}).setdefault('flow',0)
    if at+1==len(rows): diary['ended']=end.isoformat()


def change(diary,action,payload,people,own,today):
    """Every change to an open diary. People: only those who can receive a share."""
    if action=='settings': diary['settings']=clean_settings(payload.get('settings'))
    elif action=='day':
        day=_day(payload.get('date'),today).isoformat(); entry=clean_entry(payload.get('entry'))
        if entry: diary['days'][day]=entry
        else: diary['days'].pop(day,None)
    elif action=='period': _fill(diary,*_span(payload.get('start'),payload.get('end'),today))
    elif action=='period_end': _finish(diary,payload,today)
    elif action=='period_remove':
        row=next((x for x in periods(diary['days']) if x[0].isoformat()==payload.get('start')),None)
        if row is None: raise ValueError('Eintrag nicht gefunden.')
        for stamp in [k for k in diary['days'] if row[0].isoformat()<=k<=row[1].isoformat()]:
            diary['days'][stamp].pop('flow',None)
            if not set(diary['days'][stamp])-{'keep'}: del diary['days'][stamp]
    elif action=='skip':
        stamp=payload.get('start'); row=next((x for x in cycles(diary) if x['start']==stamp),None); on=_flag(payload.get('on'))
        if row is None: raise ValueError('Eintrag nicht gefunden.')
        diary['skip']=[x for x in diary['skip'] if x!=stamp]+([stamp] if on else [])
        diary['count']=[x for x in diary.get('count',[]) if x!=stamp]+([] if on or not row['gap'] else [stamp])
    elif action=='import': bring(diary,payload.get('days'),today)
    elif action=='erase': erase(diary,payload,today)
    elif action=='shares': diary['shares']=clean_shares(payload.get('shares'),people,own)
    elif action=='pin_keep': diary['pin_reset']=''
    else: raise ValueError('Ungültige Aktion.')
    if len(diary['days'])>MAX_DAYS: raise ValueError('Zu viele Einträge.')
    known={a.isoformat() for a,_ in periods(diary['days'])}; diary['skip']=[x for x in diary['skip'] if x in known]
    if 'count' in diary: diary['count']=[x for x in diary['count'] if x in known]


def pin_hash(value):
    if value=='': return ''
    if not isinstance(value,str) or not re.fullmatch(r'[0-9]{4,8}',value): raise ValueError('Die PIN braucht 4 bis 8 Ziffern.')
    return hash_password('cycle-pin:'+value)


def pin_ok(diary,value): return isinstance(value,str) and bool(re.fullmatch(r'[0-9]{4,8}',value)) and verify_password('cycle-pin:'+value,diary['pin'])


def settle(diary,now):
    """A forgotten PIN is dropped a day after the owner asked for it, not at once: the owner sees the request."""
    if diary['pin_reset'] and now.isoformat()>=diary['pin_reset']: diary['pin']=''; diary['pin_reset']=''


# ---- messages --------------------------------------------------------------------------------------------

def notices(store,now,services):
    """Messages due this minute. Changes the store passed in. Each one is sent once per cycle, the daily one once per day."""
    jobs=[]; today=now.date(); stamp=today.isoformat()
    minute=now.hour*60+now.minute
    def due(clock):
        hour,part=map(int,clock.split(':'))
        # After a restart a message may still be up to two hours late, not longer.
        return 0<=minute-(hour*60+part)<120
    for diary in store['diaries'].values():
        settings,sent=diary['settings'],diary['sent']; own=services.get(diary['person']); plain=settings['plain']
        if settings['remind'] and settings['log'] and own and due(settings['log']) and sent.get('log')!=stamp:
            sent['log']=stamp
            if not set(diary['days'].get(stamp,{}))-{'flow','keep'}: jobs.append({'type':'log','to':diary['person'],'service':own,'plain':plain,'about':''})
        rows=periods(diary['days'])
        if not rows or settings['mode'] in ('pregnant','pause') or (today-rows[-1][0]).days>HIGHEST or not due(settings['time']): continue
        start=rows[-1][0].isoformat(); left=(rows[-1][0]+timedelta(days=usual(diary,today)['cycle'])-today).days
        if 0<=left<=(settings['before'] or 2) and sent.get('before')!=start:
            sent['before']=start
            if settings['remind'] and settings['before'] and own: jobs.append({'type':'before','to':diary['person'],'service':own,'plain':plain,'about':'','days':left})
            for share in diary['shares']:
                service=services.get(share['person'])
                if share['tell'] and service and service!=own: jobs.append({'type':'before','to':share['person'],'service':service,'plain':plain,'about':diary['person'],'name':diary['name'],'days':left})
        if settings['late'] and settings['remind'] and own and left==-1-usual(diary,today)['high'] and sent.get('late')!=start:
            sent['late']=start; jobs.append({'type':'late','to':diary['person'],'service':own,'plain':plain,'about':''})
    return jobs


def message(job,lang,names,tx):
    """Title and text. Unless the owner wants plain words, a lock screen shows nothing about a cycle."""
    if not job['plain']: return 'Alltagshub',tx(lang,'Schau kurz in dein Tagebuch.','Take a quick look at your diary.') if not job['about'] else tx(lang,'Es gibt einen Hinweis für dich.','There is a note for you.')
    who=(names.get(job['about'],'') or job.get('name',''))+': ' if job['about'] else ''
    if job['type']=='log': return tx(lang,'Wie geht es dir heute?','How are you today?'),tx(lang,'Trag es kurz in dein Tagebuch ein.','Note it in your diary.')
    if job['type']=='late': return 'Alltagshub',tx(lang,'Deine Periode ist später als geschätzt.','Your period is later than estimated.')
    text=tx(lang,'Periode voraussichtlich heute','Period expected today') if job['days']==0 else tx(lang,'Periode voraussichtlich morgen','Period expected tomorrow') if job['days']==1 else tx(lang,'Tage bis zur nächsten Periode (geschätzt): ','Days until the next period (estimate): ')+str(job['days'])
    return 'Alltagshub',who+text
