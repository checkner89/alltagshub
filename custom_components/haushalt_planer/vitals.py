"""Blood sugar, blood pressure and pulse: a diary with a day plan, reminders and plain hints.

Like medicines and the cycle diary this lives in its own Home Assistant store. It never enters the household snapshot,
the household backup, AI requests or diagnostics. A diary is visible to the person it is about, to the account that
created it and to the carers named in it. Administrators get no exception.

Alltagshub is a diary, no medical device and no monitoring. It compares a value with limits and shows general hints.
It never works out a dose.
"""
from datetime import date,datetime,timedelta
import re
from uuid import uuid4
from .care import ALARM_DOMAINS,_clock,_entities,_flag,_ids,_text
from .notice_time import mark,minutes_after,minutes_since

ACTIONS=('list','save','delete','history','add','edit','remove','import','step_done','step_undo','sensor_load')
CHILD_ACTIONS=('list','add','step_done')
UNITS=('mg','mmol')
MMOL=18.016
TAGS=('fasting','before','after','bed','sport','ill','rest')
STEPS=('glucose','bp','insulin','meal','other')
TELL=('none','important','any')
SOURCES=('g','s','d','p')
SAME=90            # minutes around a planned time in which a measurement ticks it off
GRACE=60           # how long after its time a reminder may still come
RECHECK={'g':15,'bp':30}
REPEAT={'g':15,'bp':60,'p':60}
MAX_PROFILES,MAX_ROWS,MAX_IMPORT,MAX_STEPS=40,6000,5000,30
RAW_DAYS,KEEP_DAYS,THIN=30,800,15
# What the household may change, with its default and the range. The urgent values below stay as they are for everybody.
LIMITS={'g_low':(70,54,120),'g_high':(180,120,250),'s_high':(135,110,180),'d_high':(85,65,110),'s_low':(90,70,120),'d_low':(60,40,80),'p_low':(50,40,70),'p_high':(100,80,160)}
RANGE={'g':(20,800),'s':(50,300),'d':(30,200),'p':(20,250)}
URGENT={('g','very_low'),('g','very_high'),('bp','severe'),('p','very_low')}
IMPORTANT=URGENT|{('g','low')}
QUIET=('ok','raised')

def initial(): return {'schema':1,'profiles':[]}
def valid(store): return isinstance(store,dict) and store.get('schema')==1 and isinstance(store.get('profiles'),list)
def stamp(now): return now.strftime('%Y-%m-%dT%H:%M')

# ---- what a value means ------------------------------------------------------------------

def levels(row,limits):
    """[(kind, level)] of one reading. 'raised' is only worth a remark, everything but 'ok' and 'raised' is a hint."""
    out=[]
    if (g:=row.get('g')) is not None:
        out.append(('g','very_low' if g<54 else 'low' if g<limits['g_low'] else 'very_high' if g>250 else 'high' if g>limits['g_high'] else 'ok'))
    if row.get('s') is not None:
        s,d=row['s'],row['d']
        out.append(('bp','severe' if s>=180 or d>=110 else 'high' if s>=limits['s_high'] or d>=limits['d_high'] else 'low' if s<limits['s_low'] or d<limits['d_low'] else 'raised' if limits['s_high']==135 and limits['d_high']==85 and (s>=120 or d>=70) else 'ok'))
    if (p:=row.get('p')) is not None: out.append(('p','very_low' if p<40 else 'low' if p<limits['p_low'] else 'high' if p>limits['p_high'] else 'ok'))
    return out
def worth(wish,pair): return wish!='none' and pair[1] not in QUIET and (wish=='any' or pair in IMPORTANT)

# ---- reading what people enter -----------------------------------------------------------

def _number(value,key):
    if type(value) not in (int,float) or not RANGE[key][0]<=value<=RANGE[key][1]: raise ValueError({'g':'Bitte einen Blutzucker zwischen 20 und 800 mg/dl eintragen.','p':'Bitte einen Puls zwischen 20 und 250 eintragen.'}.get(key,'Bitte den Blutdruck prüfen.'))
    return round(value)
def sugar(value,unit): return value*MMOL if unit=='mmol' and type(value) in (int,float) else value
def clean_values(x,unit='mg'):
    out={}
    if x.get('g') is not None: out['g']=_number(sugar(x['g'],unit),'g')
    if x.get('s') is not None or x.get('d') is not None:
        out['s'],out['d']=_number(x.get('s'),'s'),_number(x.get('d'),'d')
        if out['s']<=out['d']: raise ValueError('Der obere Wert muss höher sein als der untere.')
    if x.get('p') is not None: out['p']=_number(x['p'],'p')
    if not out: raise ValueError('Bitte einen Wert eintragen.')
    return out
def _at(value,now):
    if value in (None,''): return stamp(now)
    try: at=datetime.fromisoformat(value) if isinstance(value,str) and re.fullmatch(r'\d{4}-\d\d-\d\dT\d\d:\d\d',value) else None
    except ValueError: at=None
    if at is None: raise ValueError('Ungültiges Datum.')
    if at>now.replace(tzinfo=None)+timedelta(minutes=2): raise ValueError('Der Zeitpunkt liegt in der Zukunft.')
    if at<now.replace(tzinfo=None)-timedelta(days=3660): raise ValueError('Der Zeitpunkt liegt zu weit zurück.')
    return stamp(at)
def _extra(x):
    tag=x.get('tag','')
    if tag and tag not in TAGS: raise ValueError('Ungültige Auswahl.')
    note=_text(x.get('note',''),200); return {**({'tag':tag} if tag else {}),**({'note':note} if note else {})}
def clean_step(x):
    if not isinstance(x,dict) or set(x)-{'id','kind','text','times','weekdays','until','remind','again','missed'} or x.get('kind') not in STEPS: raise ValueError('Ungültiger Plan.')
    times,weekdays,until=x.get('times',[]),x.get('weekdays',[]),x.get('until','')
    if not isinstance(times,list) or not 1<=len(times)<=8: raise ValueError('Bitte mindestens eine Uhrzeit angeben.')
    if not isinstance(weekdays,list) or any(type(d) is not int or not 0<=d<=6 for d in weekdays): raise ValueError('Ungültiger Wochentag.')
    if until:
        try: until=date.fromisoformat(until).isoformat()
        except (TypeError,ValueError): raise ValueError('Ungültiges Datum.') from None
    if x.get('again',15) not in (0,10,15,30) or x.get('missed',0) not in (0,30,60,120): raise ValueError('Ungültige Einstellung.')
    rid=x.get('id') or uuid4().hex[:12]
    if not isinstance(rid,str) or not re.fullmatch('[0-9a-f]{12}',rid): raise ValueError('Ungültiger Plan.')
    return {'id':rid,'kind':x['kind'],'text':_text(x.get('text',''),160,x['kind'] in ('insulin','meal','other')),'times':sorted({_clock(t) for t in times}),'weekdays':sorted(set(weekdays)),'until':until or '','remind':_flag(x.get('remind',True)),'again':x.get('again',15),'missed':x.get('missed',0)}
def clean_profile(x,people):
    allowed={'person','carers','glucose','bp','unit','limits','own_limits','help_low','help_high','help_bp','phone','steps','warn','tell','sources','show_values','self_entry','devices','event'}
    if not isinstance(x,dict) or set(x)-allowed: raise ValueError('Ungültige Einstellung.')
    if x.get('person') not in people: raise ValueError('Person nicht gefunden.')
    glucose,bp=_flag(x.get('glucose',False)),_flag(x.get('bp',False))
    if not glucose and not bp: raise ValueError('Bitte auswählen, was du festhalten möchtest.')
    if x.get('unit','mg') not in UNITS or x.get('warn','important') not in TELL or x.get('tell','important') not in TELL: raise ValueError('Ungültige Einstellung.')
    given=x.get('limits') or {}; own=_flag(x.get('own_limits',False)); limits={}
    if not isinstance(given,dict) or set(given)-set(LIMITS): raise ValueError('Ungültige Grenzwerte.')
    for key,(usual,low,high) in LIMITS.items():
        value=given.get(key,usual) if own else usual
        if type(value) is not int or not low<=value<=high: raise ValueError('Bitte die Grenzwerte prüfen. Sehr niedrige und sehr hohe Werte lassen sich nicht verschieben.')
        limits[key]=value
    if limits['g_low']>=limits['g_high'] or limits['s_low']>=limits['s_high'] or limits['d_low']>=limits['d_high'] or limits['p_low']>=limits['p_high']: raise ValueError('Ungültige Grenzwerte.')
    sources=x.get('sources') or {}; steps=x.get('steps',[])
    if not isinstance(sources,dict) or set(sources)-set(SOURCES) or any(v and (not isinstance(v,str) or not re.fullmatch(r'(sensor|number|input_number)\.[a-z0-9_]{1,200}',v)) for v in sources.values()): raise ValueError('Ungültiger Sensor.')
    if bool(sources.get('s'))!=bool(sources.get('d')): raise ValueError('Für den Blutdruck bitte beide Sensoren wählen, oben und unten.')
    if not isinstance(steps,list) or len(steps)>MAX_STEPS: raise ValueError('Ungültiger Plan.')
    steps=[clean_step(s) for s in steps]
    if len({s['id'] for s in steps})!=len(steps): raise ValueError('Ungültiger Plan.')
    phone=_text(x.get('phone',''),40)
    if phone and not re.fullmatch(r'[0-9+()/ .-]{3,40}',phone): raise ValueError('Ungültige Telefonnummer.')
    return {'person':x['person'],'carers':[p for p in _ids(x.get('carers',[]),people) if p!=x['person']],'glucose':glucose,'bp':bp,'unit':x.get('unit','mg'),'own_limits':own,'limits':limits,
        **{k:_text(x.get(k,''),400) for k in ('help_low','help_high','help_bp')},'phone':phone,'steps':steps,'warn':x.get('warn','important'),'tell':x.get('tell','important'),
        'sources':{k:v for k,v in sources.items() if v and (glucose if k=='g' else bp)},'show_values':_flag(x.get('show_values',False)),'self_entry':_flag(x.get('self_entry',False)),'devices':_entities(x.get('devices',[]),ALARM_DOMAINS,10),'event':_flag(x.get('event',False))}

# ---- who may do what ---------------------------------------------------------------------

def may_see(row,user_id,person): return bool(user_id) and row['owner']==user_id or bool(person) and (row['person']==person or person in row['carers'])
def leads(row,user_id,person): return bool(user_id) and row['owner']==user_id or bool(person) and row['person']==person
def find(store,rid,user_id,person,child=False,lead=False):
    row=next((x for x in store['profiles'] if x['id']==rid),None)
    # The same answer for "not there" and "not yours", so that ids cannot be tried out.
    if row is None or not may_see(row,user_id,person) or child and not (row['person']==person and row['self_entry']) or lead and not leads(row,user_id,person): raise ValueError('Tagebuch nicht gefunden.')
    return row

# ---- day plan ----------------------------------------------------------------------------

def slots(row,day):
    out=[]; today=day.isoformat()
    for s in row['steps']:
        if s['weekdays'] and day.weekday() not in s['weekdays'] or s['until'] and today>s['until']: continue
        for clock in s['times']:
            key=f"{today}T{clock}|{s['id']}"; done=row['done'].get(key)
            if done is None and key[:16]<row['since']: continue
            out.append({'slot':key,'time':clock,'step':s['id'],'kind':s['kind'],'text':s['text'],'done':done['at'] if done else '','by':done['by'] if done else ''})
    return sorted(out,key=lambda x:(x['time'],x['step']))
def _tick(row,reading,name):
    """A measurement ticks off the planned one it belongs to, the nearest within an hour and a half."""
    at=datetime.fromisoformat(reading['at']); kinds={'glucose':'g' in reading,'bp':'s' in reading}
    for kind in (k for k,on in kinds.items() if on):
        near=[(abs((datetime.fromisoformat(x['slot'][:16])-at).total_seconds())/60,x['slot']) for x in slots(row,at.date()) if x['kind']==kind and not x['done']]
        if near and min(near)[0]<=SAME: row['done'][min(near)[1]]={'at':reading['at'],'by':name,'reading':reading['id']}

# ---- changes -----------------------------------------------------------------------------

def _tidy(row,now):
    """Sugar from a sensor stays complete for a month and one line per day after that. Everything else stays."""
    edge=stamp(now-timedelta(days=RAW_DAYS)); old=[x for x in row['readings'] if x['src']=='ha' and 'g' in x and x['at']<edge]
    for x in old:
        g=x['g']; box=row['days'].setdefault(x['at'][:10],{'n':0,'sum':0,'min':g,'max':g,'low':0,'high':0}); level=dict(levels(x,row['limits']))['g']
        box.update(n=box['n']+1,sum=box['sum']+g,min=min(box['min'],g),max=max(box['max'],g),low=box['low']+(level in ('low','very_low')),high=box['high']+(level in ('high','very_high')))
    if old: gone={x['id'] for x in old}; row['readings']=[x for x in row['readings'] if x['id'] not in gone]
    floor=(now.date()-timedelta(days=KEEP_DAYS)).isoformat(); row['days']={k:v for k,v in row['days'].items() if k>=floor}
    hand=(now.date()-timedelta(days=60)).isoformat(); row['done']={k:v for k,v in row['done'].items() if k>=hand}
    row['sent']={k:v for k,v in row['sent'].items() if k>=(now.date()-timedelta(days=2)).isoformat()}
def _put(row,reading):
    if len(row['readings'])>=MAX_ROWS: raise ValueError('Das Tagebuch ist voll. Bitte alte Werte exportieren und löschen.')
    row['readings'].append(reading); row['readings'].sort(key=lambda x:x['at'])

def save(store,payload,user_id,person,people,now):
    fields=clean_profile(payload.get('profile'),people); rid=payload.get('id','')
    if rid:
        row=find(store,rid,user_id,person,lead=True); before={s['id']:s for s in row['steps']}
        # Times that were not planned until now are not owed for the hours before.
        if any(before.get(s['id'],{}).get('times')!=s['times'] or before[s['id']]['weekdays']!=s['weekdays'] for s in fields['steps']): row['since']=stamp(now)
        row.update(fields); row['told']={}; row['live']={k:v for k,v in row['live'].items() if k in row['sources']}; return row
    if len(store['profiles'])>=MAX_PROFILES: raise ValueError('Mehr Einträge sind nicht möglich.')
    if any(x['person']==fields['person'] and may_see(x,user_id,person) for x in store['profiles']): raise ValueError('Für diese Person gibt es schon ein Tagebuch.')
    row={'id':uuid4().hex,'owner':user_id,**fields,'readings':[],'days':{},'done':{},'sent':{},'told':{},'again':{},'live':{},'since':stamp(now)}
    store['profiles'].append(row); return row

def add(row,payload,person,name,now,src='hand'):
    """One value typed in. Returns the reading and the messages that follow from it."""
    reading={'id':uuid4().hex[:16],'at':_at(payload.get('at'),now),**clean_values(payload,payload.get('unit',row['unit'])),**_extra(payload),'by':name,'src':src}
    if any(k in reading and not row[flag] for k,flag in (('g','glucose'),('s','bp'),('p','bp'))): raise ValueError('Dieser Wert gehört nicht zu diesem Tagebuch.')
    _put(row,reading); _tick(row,reading,name); return reading,alerts(row,reading,now,person)
def edit(row,payload,now):
    old=next((x for x in row['readings'] if x['id']==payload.get('reading')),None)
    if old is None: raise ValueError('Eintrag nicht gefunden.')
    new={'id':old['id'],'at':_at(payload.get('at') or old['at'],now),**clean_values(payload,payload.get('unit',row['unit'])),**_extra(payload),'by':old['by'],'src':old['src']}
    row['readings'][row['readings'].index(old)]=new; row['readings'].sort(key=lambda x:x['at']); return new
def remove(row,ids):
    if not isinstance(ids,list) or not 1<=len(ids)<=500 or any(not isinstance(x,str) for x in ids): raise ValueError('Ungültige Eingabe.')
    gone={x['id'] for x in row['readings']}&set(ids)
    if not gone: raise ValueError('Eintrag nicht gefunden.')
    row['readings']=[x for x in row['readings'] if x['id'] not in gone]; row['done']={k:v for k,v in row['done'].items() if v.get('reading') not in gone}
def bring(row,rows,unit,name,now,src='import'):
    """Values out of a file or out of the history of Home Assistant. What is there already is not added a second time."""
    if not isinstance(rows,list) or not 1<=len(rows)<=MAX_IMPORT or unit not in UNITS: raise ValueError('Die Datei enthält keine passenden Werte.')
    mark=lambda x:(x['at'],x.get('g'),x.get('s'),x.get('d')); have={mark(x) for x in row['readings']}; fresh=[]; skipped=0
    folded=set(row['days']) if src=='ha' else ()
    for x in rows:
        try:
            if not isinstance(x,dict): raise ValueError
            values=clean_values({k:x.get(k) for k in SOURCES if x.get(k) is not None and row['glucose' if k=='g' else 'bp']},unit); reading={'id':uuid4().hex[:16],'at':_at(x.get('at'),now),**values,**_extra(x),'by':name,'src':src}
        except ValueError: skipped+=1; continue
        # A day that is one line already has these values in it.
        if mark(reading) in have or reading['at'][:10] in folded: continue
        have.add(mark(reading)); fresh.append(reading)
    row['readings'].extend(fresh); row['readings'].sort(key=lambda x:x['at']); _tidy(row,now)
    if len(row['readings'])>MAX_ROWS: raise ValueError('Das Tagebuch ist voll. Bitte alte Werte exportieren und löschen.')
    return {'added':len(fresh),'skipped':skipped}
def step(row,slot,done,name,now):
    found=next((x for day in (now.date(),now.date()-timedelta(days=1)) for x in slots(row,day) if x['slot']==slot),None)
    if found is None: raise ValueError('Eintrag nicht gefunden.')
    if done and not found['done']: row['done'][slot]={'at':stamp(now),'by':name}
    if not done: row['done'].pop(slot,None)

def sensed(row,values,at,now):
    """A value from a sensor. The newest is always shown, one every quarter of an hour is kept, a change of level at once.

    Returns (anything to store, messages)."""
    values=clean_values(values); reading={'id':uuid4().hex[:16],'at':stamp(at),**values,'by':'','src':'ha'}; found=levels(reading,row['limits'])
    for k in values: row['live'][k]={'v':values[k],'at':reading['at']}
    kind='g' if 'g' in values else 'bp'; last=next((x for x in reversed(row['readings']) if x['src']=='ha' and ('g' in x)==(kind=='g')),None)
    # Two different values within one minute are both real: the second one may be the dangerous one.
    if last and (last['at']>reading['at'] or last['at']==reading['at'] and all(last.get(k)==x for k,x in values.items())): return False,[]
    jobs=alerts(row,reading,now,'')
    if last and kind=='g' and (at.replace(tzinfo=None)-datetime.fromisoformat(last['at'])).total_seconds()<THIN*60 and dict(levels(last,row['limits'])).get('g')==dict(found).get('g'): return bool(jobs),jobs
    _tidy(row,now)
    if len(row['readings'])<MAX_ROWS: _put(row,reading); _tick(row,reading,'')
    return True,jobs

# ---- messages ----------------------------------------------------------------------------

def alerts(row,reading,now,who):
    """Who has to know about this value. who: the person that typed it in and therefore sees the hint already."""
    jobs=[]
    # An old value from last week is no reason to alarm anybody.
    if datetime.fromisoformat(reading['at'])<now.replace(tzinfo=None)-timedelta(minutes=45): return jobs
    for kind,level in levels(reading,row['limits']):
        told=row['told'].get(kind)
        if kind in RECHECK:
            if (kind,level) in (('g','very_low'),('g','low'),('bp','severe')): row['again'][kind]={'at':stamp(now+timedelta(minutes=RECHECK[kind])),'stage':0}
            else: row['again'].pop(kind,None)
        if level in QUIET: row['told'].pop(kind,None); continue
        if reading['src']=='ha' and told and told['level']==level and now.replace(tzinfo=None)-datetime.fromisoformat(told['at'])<timedelta(minutes=REPEAT[kind]): continue
        row['told'][kind]={'level':level,'at':stamp(now)}; pair=(kind,level); base={'profile':row['id'],'person':row['person'],'kind':kind,'level':level,'reading':reading,'urgent':pair in URGENT}
        if worth(row['warn'],pair) and row['person']!=who: jobs.append({'what':'warn','to':row['person'],**base})
        if worth(row['tell'],pair): jobs+=[{'what':'warn','to':x,**base} for x in row['carers'] if x!=who]
        if pair in URGENT and (row['devices'] or row['event']): jobs.append({'what':'devices','to':'','devices':row['devices'],'event':row['event'],**base})
    return jobs

def notices(store,now,phones=None):
    """Reminders of the day plan and for measuring again. Runs once a minute. phones: who can be reached, None means everybody."""
    jobs=[]; reach=lambda who: phones is None or who in phones
    for row in store['profiles']:
        base={'profile':row['id'],'person':row['person']}; known={s['id']:s for s in row['steps']}
        for kind,x in list(row['again'].items()):
            if minutes_after(x['at'],now)<0: continue
            if x['stage']==0:
                x.update(stage=1,said=mark(now)); jobs.append({'what':'again','to':row['person'],'kind':kind,**base})
                if row['tell']=='none' or not row['carers']: del row['again'][kind]
            elif (minutes_since(x['said'],now) if x.get('said') else minutes_after(x['at'],now))>=15: del row['again'][kind]; jobs+=[{'what':'silent','to':c,'kind':kind,**base} for c in row['carers']]
        for day in (now.date()-timedelta(days=1),now.date()):
            for x in slots(row,day):
                s=known[x['step']]
                if x['done'] or not s['remind'] or not 0<=(late:=minutes_after(x['slot'][:16],now))<=GRACE+s['missed']: continue
                sent=row['sent'].get(x['slot'],{'n':0,'missed':False}); was=dict(sent)
                # Nothing counts as sent while there is no phone to send it to.
                if reach(row['person']) and late<=GRACE and (sent['n']==0 or sent['n']==1 and s['again'] and (minutes_since(sent['at'],now) if sent.get('at') else late)>=s['again']): sent.update(n=sent['n']+1,at=mark(now)); jobs.append({'what':'step','to':row['person'],'step':x,**base})
                if s['missed'] and late>=s['missed'] and not sent['missed'] and (told:=[c for c in row['carers'] if reach(c)]): sent['missed']=True; jobs+=[{'what':'missed','to':c,'step':x,**base} for c in told]
                if sent!=was: row['sent'][x['slot']]=sent
    return jobs

def wanted(store,job,now):
    """Whether a message without an answer still helps. Buttons and events are never repeated on a guess."""
    row=next((x for x in store['profiles'] if x['id']==job['profile']),None)
    if row is None or job['what']=='devices': return False
    if job['what'] in ('step','missed'): return job['step']['slot'] not in row['done']
    return True

def untold(row,x,now):
    """An open entry of today's plan whose reminder found no phone."""
    s=next(y for y in row['steps'] if y['id']==x['step'])
    return not x['done'] and s['remind'] and minutes_after(x['slot'][:16],now)>=1 and not row['sent'].get(x['slot'],{}).get('n')

def shown(reading,kind,unit):
    if kind=='g': return f"{reading['g']/MMOL:.1f} mmol/l" if unit=='mmol' else f"{reading['g']} mg/dl"
    return f"{reading['s']}/{reading['d']} mmHg" if kind=='bp' else f"{reading['p']}/min"
def message(job,row,lang,names,tx):
    """Title and text. Values and own words only when the person wants to see them on the lock screen."""
    title=tx(lang,'Gesundheitswerte','Health readings'); name=names.get(row['person'],''); mine=job['to']==row['person']; what=job['what']
    lead='' if mine or not name else name+': '
    if what=='again': return title,tx(lang,'Bitte jetzt noch einmal messen.','Please measure again now.')
    if what=='silent': return title,lead+tx(lang,'Die Kontrollmessung fehlt noch. Bitte schau nach.','The repeat measurement is still missing. Please check.')
    if what in ('step','missed'):
        x=job['step']; plain=tx(lang,'Zeit zum Messen','Time to measure') if x['kind'] in ('glucose','bp') else tx(lang,'Etwas aus deinem Tagesplan ist dran','Something in your day plan is due') if mine else tx(lang,'Etwas aus dem Tagesplan','Something in the day plan')
        text=x['text'] if row['show_values'] and x['text'] else plain
        return title,lead+(text if what=='step' else text+' · '+x['time']+' · '+tx(lang,'noch offen','still open'))
    word={'very_low':tx(lang,'Ein Wert ist sehr niedrig.','A value is very low.'),'low':tx(lang,'Ein Wert ist niedrig.','A value is low.'),'high':tx(lang,'Ein Wert ist erhöht.','A value is high.'),'very_high':tx(lang,'Ein Wert ist sehr hoch.','A value is very high.'),'severe':tx(lang,'Ein Wert ist sehr hoch.','A value is very high.')}[job['level']]
    text=lead+word+(' '+shown(job['reading'],job['kind'],row['unit'])+', '+job['reading']['at'][11:]+'.' if row['show_values'] else '')
    return title,text+' '+tx(lang,'Was jetzt zu tun ist, steht in Alltagshub.','Alltagshub shows what to do now.')

# ---- what the page shows -----------------------------------------------------------------

def _mean(rows): return round(sum(rows)/len(rows)) if rows else None
def stats(row,now,days):
    """Averages and shares of the last days, sensor days that are already folded included."""
    edge=stamp(now-timedelta(days=days)); recent=[x for x in row['readings'] if x['at']>=edge]; limits=row['limits']; out={}
    if row['glucose']:
        rows=[x for x in recent if 'g' in x]; seen=[dict(levels(x,limits))['g'] for x in rows]; n,total=len(rows),sum(x['g'] for x in rows); low,high=sum(x in ('low','very_low') for x in seen),sum(x in ('high','very_high') for x in seen); least,most=[x['g'] for x in rows],[x['g'] for x in rows]
        for key,x in row['days'].items():
            if key>=edge[:10]: n+=x['n']; total+=x['sum']; low+=x['low']; high+=x['high']; least.append(x['min']); most.append(x['max'])
        out['g']={'n':n,'avg':round(total/n) if n else None,'low':low,'high':high,'inside':round(100*(n-low-high)/n) if n else None,'min':min(least,default=None),'max':max(most,default=None)}
    if row['bp']:
        rows=[x for x in recent if 's' in x]; part=lambda pick:{'n':len(pick),'s':_mean([x['s'] for x in pick]),'d':_mean([x['d'] for x in pick]),'p':_mean([x['p'] for x in pick if 'p' in x])}
        out['bp']={**part(rows),'morning':part([x for x in rows if x['at'][11:]<'12:00']),'evening':part([x for x in rows if x['at'][11:]>='17:00']),'pulse':_mean([x['p'] for x in recent if 'p' in x])}
        mean=out['bp']; mean['level']=dict(levels({'s':mean['s'],'d':mean['d']},limits))['bp'] if mean['n'] else ''
    return out
def latest(row,key):
    live=row['live'].get(key); found=next((x for x in reversed(row['readings']) if key in x),None)
    if live and (found is None or live['at']>=found['at']): other=row['live'].get('d') if key=='s' else None; found={'at':live['at'],key:live['v'],**({'d':other['v']} if other else {}),'src':'ha'}
    return found
def public(reading,row): return {**{k:v for k,v in reading.items()},'levels':dict(levels(reading,row['limits']))}
def _now(row):
    out={}
    for kind,key in (('g','g'),('bp','s'),('p','p')):
        if row['glucose' if kind=='g' else 'bp'] and (x:=latest(row,key)): x={k:v for k,v in x.items() if k in ('at','src','tag',*({'g':('g',),'bp':('s','d'),'p':('p',)}[kind]))}; out[kind]={**x,'level':dict(levels(x,row['limits']))[kind]}
    return out
def view(row,now,user_id,person,names):
    lead=leads(row,user_id,person); keep=('id','person','carers','glucose','bp','unit','limits','own_limits','help_low','help_high','help_bp','phone','steps','self_entry','sources')
    return {**{k:row[k] for k in keep},'lead':lead,**({k:row[k] for k in ('warn','tell','show_values','devices','event')} if lead else {}),'person_name':names.get(row['person'],''),'now':_now(row),'today':[{**x,**({'untold':True} if untold(row,x,now) else {})} for x in slots(row,now.date())],'again':{k:x['at'] for k,x in row['again'].items()},
        'recent':[public(x,row) for x in reversed(row['readings'][-12:])],'count':len(row['readings']),'stats':{str(n):stats(row,now,n) for n in (7,30)}}
def child_view(row,now): return {**{k:row[k] for k in ('id','person','glucose','bp','unit')},'today':slots(row,now.date()),'now':_now(row),'again':{k:x['at'] for k,x in row['again'].items()}}
def history(row,now,days):
    if type(days) is not int or not 1<=days<=4000: raise ValueError('Ungültige Einstellung.')
    edge=stamp(now-timedelta(days=days)); return {'readings':[public(x,row) for x in row['readings'] if x['at']>=edge],'days':{k:v for k,v in sorted(row['days'].items()) if k>=edge[:10]},'stats':stats(row,now,days)}

def forget(store,user_id,person):
    """A deleted account takes its own diary along. One that others still care for stays with them."""
    for row in [x for x in store['profiles'] if x['owner']==user_id]:
        if row['person']==person or not row['carers']: store['profiles'].remove(row)
        else: row['owner']=''

def fork(store):
    """A copy that may be changed without touching what is being shown. Readings are replaced, never edited in place."""
    rows=[]
    for x in store['profiles']: rows.append({**x,'readings':list(x['readings']),'days':{k:dict(v) for k,v in x['days'].items()},'done':dict(x['done']),'sent':{k:dict(v) for k,v in x['sent'].items()},**{key:{k:dict(v) for k,v in x[key].items()} for key in ('told','again','live')}})
    return {**store,'profiles':rows}
