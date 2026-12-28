"""Medicine reminders and the display beside someone's bed.

Everything here lives in its own Home Assistant store. It never enters the household
snapshot, the household backup file, AI requests or diagnostics. A medicine is visible to
the person it is for, to the account that created it and to the carers named in it.
Administrators get no exception.

Alltagshub only reminds. It knows no active ingredients and never judges a dose.
"""
from copy import deepcopy
from datetime import date,datetime,timedelta
import re
import secrets
from uuid import uuid4
from .notice_time import mark,minutes_after,minutes_since

STYLES=('child','care')
KINDS=('daily','weekdays','interval','needed')
MAX_MEDICINES=200
MAX_ROOMS=40
LOG_DAYS=120
LOG_ROWS=400
AGAIN=(0,10,15,30)
MISSED=(0,30,60,120,240)
WINDDOWN=(0,15,30,45,60)
DUE_WINDOW=240
TRIES=3              # how often a message is offered to Home Assistant again when the phone's service refuses it
HELP_MINUTES=30
MED_ACTION='ALLTAGSHUB_MED_'
HELP_ACTION='ALLTAGSHUB_HELP_'
ACTIONS=('list','save','delete','take','undo','restock','history','room_read','room_list','room_save','room_delete','help','help_done','alarm_save','room_reply','room_seen','room_media')
CHILD_ACTIONS=('list','take','undo','room_read','help','help_done','room_reply','room_seen','room_media')
# What may start a call for help, and what may be switched on when one arrives.
BUTTON_DOMAINS=('button','input_button','event','binary_sensor','input_boolean','switch')
ALARM_DOMAINS=('script','scene','switch','light','siren','button','input_button','input_boolean')


def initial(): return {'schema':1,'medicines':[],'rooms':{},'help':{}}


def valid(store):
    return isinstance(store,dict) and store.get('schema')==1 and isinstance(store.get('medicines'),list) and isinstance(store.get('rooms'),dict) and isinstance(store.get('help'),dict)


def _text(value,limit,required=False):
    if not isinstance(value,str) or len(value.strip())>limit or required and not value.strip(): raise ValueError('Bitte Text prüfen.')
    return value.strip()


def _clock(value):
    if not isinstance(value,str) or not re.fullmatch(r'(?:[01][0-9]|2[0-3]):[0-5][0-9]',value): raise ValueError('Ungültige Uhrzeit.')
    return value


def _flag(value):
    if type(value) is not bool: raise ValueError('Ungültige Einstellung.')
    return value


def _choice(value,allowed):
    if type(value) is not int or value not in allowed: raise ValueError('Ungültige Einstellung.')
    return value


def _amount(value,high=10000):
    if type(value) not in (int,float) or not 0<=value<=high: raise ValueError('Ungültige Menge.')
    value=round(value*4)/4
    return int(value) if value==int(value) else value


def _ids(value,people,limit=20):
    if not isinstance(value,list) or len(value)>limit or any(x not in people for x in value) or len(set(value))!=len(value): raise ValueError('Person nicht gefunden.')
    return list(value)


def clean_medicine(payload,people):
    """The editable part of one medicine. Unknown keys are rejected."""
    allowed={'person','name','dose','note','kind','weekdays','every','start','end','times','gap_hours','max_day','stock','per_dose','refill_days','carers','self_take','remind','again','missed','show_name','paused'}
    if not isinstance(payload,dict) or set(payload)-allowed: raise ValueError('Ungültiges Medikament.')
    if payload.get('person') not in people: raise ValueError('Person nicht gefunden.')
    kind=payload.get('kind','daily')
    if kind not in KINDS: raise ValueError('Ungültiger Rhythmus.')
    times=payload.get('times',[]); weekdays=payload.get('weekdays',[]); every=payload.get('every',2)
    if not isinstance(times,list) or len(times)>8: raise ValueError('Ungültige Uhrzeit.')
    times=sorted({_clock(x) for x in times})
    if kind=='needed': times=[]
    elif not times: raise ValueError('Bitte mindestens eine Uhrzeit angeben.')
    if not isinstance(weekdays,list) or any(type(x) is not int or not 0<=x<=6 for x in weekdays): raise ValueError('Ungültiger Wochentag.')
    weekdays=sorted(set(weekdays)) if kind=='weekdays' else []
    if kind=='weekdays' and not weekdays: raise ValueError('Bitte mindestens einen Wochentag wählen.')
    if type(every) is not int or not 2<=every<=90: raise ValueError('Ungültiger Rhythmus.')
    start,end=payload.get('start',''),payload.get('end','')
    try:
        if start: start=date.fromisoformat(start).isoformat()
        if end: end=date.fromisoformat(end).isoformat()
    except (TypeError,ValueError): raise ValueError('Ungültiges Datum.') from None
    if kind=='interval' and not start: raise ValueError('Bitte ein Startdatum angeben.')
    if start and end and end<start: raise ValueError('Das Ende liegt vor dem Beginn.')
    gap,most,refill=payload.get('gap_hours',0),payload.get('max_day',0),payload.get('refill_days',7)
    if type(gap) is not int or not 0<=gap<=72 or type(most) is not int or not 0<=most<=24 or type(refill) is not int or not 0<=refill<=60: raise ValueError('Ungültige Einstellung.')
    stock=payload.get('stock')
    return {'person':payload['person'],'name':_text(payload.get('name',''),80,True),'dose':_text(payload.get('dose',''),60),'note':_text(payload.get('note',''),200),
            'kind':kind,'weekdays':weekdays,'every':every if kind=='interval' else 2,'start':start,'end':end,'times':times,
            'gap_hours':gap if kind=='needed' else 0,'max_day':most if kind=='needed' else 0,
            'stock':None if stock is None else _amount(stock),'per_dose':_amount(payload.get('per_dose',1),100),'refill_days':refill,
            'carers':[x for x in _ids(payload.get('carers',[]),people) if x!=payload['person']],
            'self_take':_flag(payload.get('self_take',False)),'remind':_flag(payload.get('remind',True)),
            'again':_choice(payload.get('again',15),AGAIN),'missed':_choice(payload.get('missed',60),MISSED),
            'show_name':_flag(payload.get('show_name',False)),'paused':_flag(payload.get('paused',False))}


def may_see(row,user_id,person): return row['owner']==user_id or bool(person) and (row['person']==person or person in row['carers'])


def find(store,rid,user_id,person,child=False):
    row=next((x for x in store['medicines'] if x['id']==rid),None)
    # The same answer for "not there" and "not yours", so that ids cannot be tried out.
    if row is None or not may_see(row,user_id,person) or child and not (row['person']==person and row['self_take']): raise ValueError('Medikament nicht gefunden.')
    return row


def due_on(row,day):
    stamp=day.isoformat()
    if row['kind']=='needed' or row['start'] and stamp<row['start'] or row['end'] and stamp>row['end']: return False
    if row['kind']=='weekdays': return day.weekday() in row['weekdays']
    if row['kind']=='interval': return (day-date.fromisoformat(row['start'])).days%row['every']==0
    return True


def slots(row,day):
    """Planned doses of one day. Doses from before the plan was made are not owed."""
    logged={x['slot']:x for x in row['log'] if x['slot']}
    planned=[day.isoformat()+'T'+clock for clock in row['times']] if due_on(row,day) else []
    out=[]
    for slot in sorted({*planned,*(s for s in logged if s.startswith(day.isoformat()))}):
        entry=logged.get(slot)
        if entry is None and (row['paused'] or slot<row['since']): continue
        out.append({'slot':slot,'time':slot[11:],'status':entry['status'] if entry else 'open',**({'entry':entry['id'],'at':entry['at'],'by':entry['by_name']} if entry else {})})
    return out


def days_left(row):
    """Whole days the stock lasts, or None when there is nothing to work out."""
    if row['stock'] is None or not row['per_dose'] or not row['times']: return None
    share={'weekdays':len(row['weekdays'])/7,'interval':1/row['every']}.get(row['kind'],1)
    return int(row['stock']/(row['per_dose']*len(row['times'])*share)+1e-9)


def needed_state(row,now):
    """When a medicine without fixed times may be given again by the limits the household entered."""
    taken=sorted((datetime.fromisoformat(x['at']) for x in row['log'] if x['status']=='taken'),reverse=True)
    recent=[x for x in taken if now-timedelta(hours=24)<x<=now]
    after=[]
    if row['gap_hours'] and taken: after.append(taken[0]+timedelta(hours=row['gap_hours']))
    if row['max_day'] and len(recent)>=row['max_day']: after.append(recent[row['max_day']-1]+timedelta(hours=24))
    ready=max(after) if after else None
    return {'last':taken[0].isoformat() if taken else '','count':len(recent),'ready':ready.isoformat() if ready and ready>now else ''}


def view(row,now,user_id,names):
    left=days_left(row)
    return {**{k:deepcopy(v) for k,v in row.items() if k not in ('owner','log','sent','since','refill_sent','refill_tries')},'mine':row['owner']==user_id,'person_name':names.get(row['person'],''),
            'today':[{**x,**({'untold':True} if untold(row,x,now) else {})} for x in slots(row,now.date())],**({'needed':needed_state(row,now)} if row['kind']=='needed' else {}),'days_left':left,'low':left is not None and bool(row['refill_days']) and left<=row['refill_days']}


def child_view(row,now):
    """Only what a child needs to tick off their own dose."""
    return {**{k:row[k] for k in ('id','person','name','dose','note','kind')},'today':slots(row,now.date())}


def _prune(row,now):
    floor=(now-timedelta(days=LOG_DAYS)).isoformat()
    row['log']=[x for x in row['log'] if x['at']>=floor][-LOG_ROWS:]
    edge=(now.date()-timedelta(days=2)).isoformat()
    row['sent']={k:v for k,v in row['sent'].items() if k>=edge}


def save(store,payload,user_id,person,people,now):
    fields=clean_medicine(payload.get('medicine'),people)
    rid=payload.get('id','')
    stamp=now.strftime('%Y-%m-%dT%H:%M')
    if rid:
        row=find(store,rid,user_id,person)
        plan=('kind','weekdays','every','start','times','paused')
        if any(row[k]!=fields[k] for k in plan): row['since']=stamp
        if fields['stock']!=row['stock']: row['refill_sent']=False; row.pop('refill_tries',None)
        row.update(fields); return row
    if len(store['medicines'])>=MAX_MEDICINES: raise ValueError('Zu viele Medikamente.')
    row={'id':uuid4().hex,'owner':user_id,**fields,'log':[],'sent':{},'since':stamp,'refill_sent':False}
    store['medicines'].append(row); return row


def take(store,rid,payload,user_id,person,name,now,child=False):
    """Tick off a planned dose or record one that was given when needed."""
    row=find(store,rid,user_id,person,child)
    status=payload.get('status','taken')
    if status not in ('taken','skipped') or child and status!='taken': raise ValueError('Ungültiger Status.')
    slot=payload.get('slot',''); moment=now
    if row['kind']=='needed' and not slot:
        if status!='taken': raise ValueError('Ungültiger Status.')
        if payload.get('time'):
            hour,minute=map(int,_clock(payload['time']).split(':')); moment=now.replace(hour=hour,minute=minute,second=0,microsecond=0)
            # "23:40" entered shortly after midnight was yesterday evening.
            if moment>now: moment-=timedelta(days=1)
        if needed_state(row,moment)['ready'] and payload.get('confirm') is not True: raise ValueError('too_early')
    else:
        if not isinstance(slot,str) or not re.fullmatch(r'\d{4}-\d\d-\d\dT\d\d:\d\d',slot): raise ValueError('Einnahme nicht gefunden.')
        day=date.fromisoformat(slot[:10])
        if not now.date()-timedelta(days=1)<=day<=now.date() or not any(x['slot']==slot for x in slots(row,day)): raise ValueError('Einnahme nicht gefunden.')
        # Two people may tick the same dose. The first entry counts, the stock drops once.
        if any(x['slot']==slot for x in row['log']): return row,None
    used=0
    if status=='taken' and row['stock'] is not None:
        used=min(row['stock'],row['per_dose']); row['stock']=_amount(row['stock']-used)
    entry={'id':uuid4().hex,'slot':slot,'at':moment.isoformat(timespec='minutes'),'status':status,'by':person or '','by_name':_text(name or '',80),'used':used}
    row['log'].append(entry); row['log'].sort(key=lambda x:x['at']); _prune(row,now)
    return row,entry


def undo(store,rid,entry_id,user_id,person,now,child=False):
    row=find(store,rid,user_id,person,child)
    entry=next((x for x in row['log'] if x['id']==entry_id),None)
    if entry is None or child and (entry['by']!=person or datetime.fromisoformat(entry['at']).date()!=now.date()): raise ValueError('Einnahme nicht gefunden.')
    row['log'].remove(entry)
    if row['stock'] is not None: row['stock']=_amount(min(10000,row['stock']+entry['used']))
    # The household has seen this dose already, so undoing it does not ring again.
    return row


def restock(store,rid,amount,user_id,person):
    row=find(store,rid,user_id,person)
    row['stock']=_amount(min(10000,(row['stock'] or 0)+_amount(amount))); row['refill_sent']=False; row.pop('refill_tries',None)
    return row


def _handed(sent): return sent is not None and (bool(sent.get('at')) or not sent.get('tries'))


def untold(row,dose,now):
    """An open dose whose reminder has not left Home Assistant, because no phone is connected or the phone's service refused it."""
    if dose['status']!='open' or not row['remind'] or row['paused'] or row['kind']=='needed': return False
    return minutes_after(dose['slot'],now)>=1 and not _handed(row['sent'].get(dose['slot']))


def notices(store,now,services):
    """Messages that are due this minute. Changes the store passed in, returns the jobs.

    A dose rings once, once more if wanted, and tells the carers if it stays open. After a
    restart of Home Assistant a dose that is only a little late still rings. Nothing counts as
    sent while there is no phone to send it to: it rings once when a phone is back in time.
    """
    def to(people):
        # Two people can share one phone. It rings once.
        out={}
        for person in people:
            if services.get(person): out.setdefault(services[person],person)
        return [{'service':k,'to':v} for k,v in out.items()]
    jobs=[]
    for row in store['medicines']:
        if row['paused']: continue
        first=to([row['person']]) or to(row['carers']); own=services.get(row['person'])
        if row['remind'] and row['kind']!='needed':
            for day in (now.date()-timedelta(days=1),now.date()):
                for dose in slots(row,day):
                    if dose['status']!='open' or (age:=minutes_after(dose['slot'],now))<0: continue
                    sent=row['sent'].get(dose['slot'])
                    base={'medicine':row['id'],'person':row['person'],'slot':dose['slot'],'time':dose['time'],'name':row['name'] if row['show_name'] else '','dose':row['dose'] if row['show_name'] else ''}
                    if not _handed(sent) and (sent or {}).get('tries',{}).get('due',0)<TRIES:
                        if age>DUE_WINDOW or not first: continue
                        sent=row['sent'].setdefault(dose['slot'],{'token':secrets.token_hex(12),'again':False,'missed':False}); sent['at']=mark(now)
                        jobs+=[{**base,'type':'due','token':sent['token'],**x} for x in first]
                    elif first and row['again'] and not sent['again'] and age<=DUE_WINDOW and row['again']<=(minutes_since(sent['at'],now) if sent.get('at') else age):
                        sent['again']=True
                        jobs+=[{**base,'type':'again','token':sent['token'],**x} for x in first]
                    if row['missed'] and not sent['missed'] and row['missed']<=age<=row['missed']+DUE_WINDOW and (carers:=to(row['carers'])):
                        sent['missed']=True
                        jobs+=[{**base,'type':'missed','token':sent['token'],**x} for x in carers if x['service']!=own]
        left=days_left(row)
        if left is not None and row['refill_days'] and left<=row['refill_days'] and not row['refill_sent'] and 9<=now.hour<20 and (told:=to([row['person'],*row['carers']])):
            row['refill_sent']=True
            jobs+=[{'medicine':row['id'],'person':row['person'],'slot':'','time':'','name':row['name'] if row['show_name'] else '','dose':'','type':'refill','token':'','days':left,**x} for x in told]
    return jobs


def wanted(store,job,now):
    """Whether a message without an answer still has to go out: the dose is open and nothing newer was said about it."""
    row=next((x for x in store['medicines'] if x['id']==job['medicine']),None)
    if row is None or row['paused']: return False
    if job['type']=='refill': return row['refill_sent']
    sent=row['sent'].get(job['slot'])
    if sent is None or any(x['slot']==job['slot'] for x in row['log']): return False
    return job['type']!='due' or not sent['again']


def refused(store,jobs):
    """Messages that no phone's service accepted. They are offered again, a few times at most."""
    for rid,slot,kind in {(x['medicine'],x['slot'],x['type']) for x in jobs}:
        row=next((x for x in store['medicines'] if x['id']==rid),None)
        if row is None: continue
        sent=row if kind=='refill' else row['sent'].get(slot)
        if sent is None: continue
        key='refill_tries' if kind=='refill' else 'tries'; count=(sent.get(key,0) if kind=='refill' else sent.get(key,{}).get(kind,0))+1
        sent[key]=count if kind=='refill' else {**sent.get(key,{}),kind:count}
        if kind=='due': sent.pop('at',None)
        elif count<TRIES: sent['refill_sent' if kind=='refill' else kind]=False


def message(job,lang,names,tx):
    """Title and text of one push. Without the household's consent it names no medicine."""
    own=job['to']==job['person']; who='' if own else names.get(job['person'],'')+': '
    what=job['name']+(', '+job['dose'] if job['dose'] else '')
    if job['type']=='refill':
        text=tx(lang,'Vorrat reicht noch für Tage: ','Days of stock left: ')+str(job['days'])
        return tx(lang,'Medikament nachkaufen','Refill medicine'),who+(what+'. ' if what else '')+text
    if job['type']=='missed': return tx(lang,'Medikament noch offen','Medicine still open'),who+(what+', ' if what else '')+job['time']
    return tx(lang,'Zeit für das Medikament','Time for the medicine'),who+(what+', ' if what else '')+job['time']


def by_token(store,token):
    if not isinstance(token,str) or not re.fullmatch(r'[0-9a-f]{24}',token): return None
    return next(((row,slot) for row in store['medicines'] for slot,sent in row['sent'].items() if secrets.compare_digest(sent['token'],token)),None)


# ---- the display beside the bed ---------------------------------------------------------

def clean_room(payload,people):
    if not isinstance(payload,dict) or set(payload)-{'style','sleep','wake','wake_free','winddown','help','contacts','eink','messages'}: raise ValueError('Ungültige Anzeige.')
    if payload.get('style') not in STYLES: raise ValueError('Ungültige Anzeige.')
    sleep,wake=_clock(payload.get('sleep','19:30')),_clock(payload.get('wake','06:45'))
    free=_clock(payload.get('wake_free',wake))
    if sleep in (wake,free): raise ValueError('Schlafen und Aufstehen brauchen verschiedene Uhrzeiten.')
    contacts=_ids(payload.get('contacts',[]),people); need=_flag(payload.get('help',False))
    return {'style':payload['style'],'sleep':sleep,'wake':wake,'wake_free':free,'winddown':_choice(payload.get('winddown',30),WINDDOWN),'help':need,'contacts':contacts,'eink':_flag(payload.get('eink',False)),'messages':_flag(payload.get('messages',False))}


def save_room(store,person,payload,people,far=()):
    """far: people whose call for help also goes to a connected household."""
    if person not in people: raise ValueError('Person nicht gefunden.')
    room=clean_room(payload,people)
    if room['help'] and not room['contacts'] and person not in far: raise ValueError('Bitte mindestens eine Person wählen, die benachrichtigt wird.')
    if person in room['contacts']: raise ValueError('Bitte eine andere Person zum Benachrichtigen wählen.')
    rooms={k:v for k,v in store['rooms'].items() if k in people}
    if person not in rooms and len(rooms)>=MAX_ROOMS: raise ValueError('Zu viele Anzeigen.')
    rooms[person]=room; store['rooms']=rooms
    return room


def free_day(day,breaks=()):
    return day.weekday()>=5 or any(x['start']<=day.isoformat()<=x['end'] for x in breaks)


def wake_time(room,day,breaks=()): return room['wake_free' if free_day(day,breaks) else 'wake']


def may_get_up(room,now,breaks=()):
    """True outside the sleeping time. Sleep may start before or after midnight."""
    clock=now.strftime('%H:%M'); wake,sleep=wake_time(room,now.date(),breaks),room['sleep']
    return wake<=clock<sleep if wake<sleep else clock>=wake or clock<sleep


def help_view(store,person,now):
    row=store['help'].get(person)
    if not row or now-datetime.fromisoformat(row['at'])>timedelta(minutes=HELP_MINUTES): return None
    return {'at':row['at'],'sent':list(row['sent']),'coming':row['coming'],'kind':row.get('kind',''),'far':[{k:x[k] for k in ('name','state','to')} for x in row.get('far',[])]}


def _entities(value,domains,limit):
    if not isinstance(value,list) or len(value)>limit or any(not isinstance(x,str) or len(x)>200 or not re.fullmatch('(?:'+'|'.join(domains)+r')\.[a-z0-9_]+',x) for x in value): raise ValueError('Ungültiges Gerät.')
    return list(dict.fromkeys(value))


def alarm(store): return store.get('alarm') or {'run':[],'buttons':{}}


def save_alarm(store,payload,people,far=()):
    """Real buttons that call for help, and what happens in this home when somebody calls."""
    if not isinstance(payload,dict) or set(payload)-{'run','buttons'} or not isinstance(payload.get('buttons',{}),dict): raise ValueError('Ungültige Einstellung.')
    buttons={}
    for person,row in payload.get('buttons',{}).items():
        if person not in people or not isinstance(row,dict) or set(row)-{'entities','contacts'}: raise ValueError('Person nicht gefunden.')
        entities=_entities(row.get('entities',[]),BUTTON_DOMAINS,10); contacts=[x for x in _ids(row.get('contacts',[]),people) if x!=person]
        if not entities: continue
        if not contacts and person not in far: raise ValueError('Bitte mindestens eine Person wählen, die benachrichtigt wird.')
        buttons[person]={'entities':entities,'contacts':contacts}
    store['alarm']={'run':_entities(payload.get('run',[]),ALARM_DOMAINS,10),'buttons':buttons}
    return store['alarm']


def pressed(entity,old,new):
    """Whether a change of this entity means that somebody pressed it. Coming back online does not."""
    if old is None or new in ('unavailable','unknown') or old=='unavailable' or old==new: return False
    return entity.split('.')[0] in ('button','input_button','event') or old=='off' and new=='on'


def callers(store): return {p for p,room in store['rooms'].items() if room['help']}|set(alarm(store)['buttons'])


def contacts(store,person):
    room=store['rooms'].get(person) or {'help':False}
    return list(dict.fromkeys([*(room['contacts'] if room['help'] else []),*alarm(store)['buttons'].get(person,{}).get('contacts',[])]))


def ask_help(store,person,now,far=()):
    """Start a call for help. Pressing again within half a minute does not ring twice."""
    if person not in callers(store) and person not in far: raise ValueError('Hilfe-Knopf ist nicht eingerichtet.')
    old=store['help'].get(person)
    if old and now-datetime.fromisoformat(old['at'])<timedelta(seconds=30): return None
    row={'at':now.isoformat(timespec='seconds'),'token':secrets.token_hex(12),'sent':[],'coming':'','kind':'','far':[]}
    store['help'][person]=row
    return row


def answer_help(store,token,name):
    if not isinstance(token,str) or not re.fullmatch(r'[0-9a-f]{24}',token): return None
    for person,row in store['help'].items():
        if secrets.compare_digest(row['token'],token):
            if not row['coming']: row['coming']=_text(name or '',80); row['kind']='coming'
            return person
    return None


def far_help(store,token,link,state='',names=(),coming='',kind=''):
    """What a connected household reports about a call that went there."""
    person=next((p for p,row in store['help'].items() if secrets.compare_digest(row['token'],token)),None) if isinstance(token,str) else None
    if person is None: return None
    row=store['help'][person]
    for x in row.get('far',[]):
        if x['link']==link and state: x.update(state=state,to=list(names))
    if coming and not row['coming']: row['coming']=coming; row['kind']=kind
    return person


def ringing(store,now):
    """People who called and have no answer yet. Drives the on/off entity for automations."""
    return [p for p in store['help'] if (row:=help_view(store,p,now)) and not row['coming']]


def room_view(store,person,now,breaks=()):
    room=store['rooms'].get(person) if isinstance(person,str) else None
    if room is None: raise ValueError('Für diese Person ist keine Anzeige eingerichtet.')
    today=now.date(); tomorrow=today+timedelta(days=1)
    return {'person':person,**{k:room[k] for k in ('style','sleep','winddown','help')},'eink':room.get('eink') is True,'messages_on':room.get('messages') is True,'wake_today':wake_time(room,today,breaks),'wake_tomorrow':wake_time(room,tomorrow,breaks),
            'date':today.isoformat(),'call':help_view(store,person,now),
            'medicines':[child_view(row,now) for row in store['medicines'] if row['person']==person and row['self_take'] and row['kind']!='needed']}
