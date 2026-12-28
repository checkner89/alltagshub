"""Living together under one roof: book shared things, vote on them, and keep what everybody needs on one board.

Bookings use local wall clock times without a zone, like the rest of the household plan.
"""
from datetime import date,datetime,timedelta
from decimal import Decimal,InvalidOperation
from urllib.parse import urlsplit
from uuid import uuid4
from .kitty import day,text

BOOKING_ACTIONS=('booking_place_save','booking_place_delete','booking_add','booking_edit','booking_delete','booking_end')
POLL_ACTIONS=('poll_add','poll_edit','poll_vote','poll_option','poll_close','poll_reopen','poll_delete')
BOARD_ACTIONS=('board_save','board_delete','board_pin','meter_save','meter_delete','meter_read','meter_read_delete')
ACTIONS=(*BOOKING_ACTIONS,*POLL_ACTIONS,*BOARD_ACTIONS)
CHILD_ACTIONS=('booking_add','booking_delete','booking_end','poll_vote')
PLACE_ICONS=('laundry','bath','car','sofa','kitchen','garden','tools','guest','other')
NOTE_KINDS=('rules','wifi','contact','info')
METERS={'power':'kWh','gas':'m³','water':'m³','hot_water':'m³','heat':'kWh','other':''}
REMIND=(0,10,30,60,120,1440)
MAX_PLACES,MAX_BOOKINGS,MAX_POLLS,MAX_NOTES,MAX_METERS,MAX_READINGS=20,1000,100,100,20,400
KEEP_DAYS=60

def whole(value,low,high):
    if type(value) is not int or not low<=value<=high: raise ValueError('Ungültige Eingabe.')
    return value
def flag(value):
    if type(value) is not bool: raise ValueError('Ungültige Eingabe.')
    return value
def moment(value):
    try: found=datetime.strptime(value,'%Y-%m-%dT%H:%M') if isinstance(value,str) and len(value)==16 else None
    except ValueError: found=None
    if not found or not 2000<=found.year<=2200: raise ValueError('Ungültige Uhrzeit.')
    return found
def stamp(value): return value.strftime('%Y-%m-%dT%H:%M')
def find(rows,rid,said='Eintrag nicht gefunden.'):
    row=next((x for x in rows if x['id']==rid),None)
    if row is None: raise ValueError(said)
    return row

# ---- bookings ------------------------------------------------------------------------------------------------
def no_bookings(): return {'places':[],'rows':[]}
def clean_place(x):
    icon=x.get('icon','other')
    if icon not in PLACE_ICONS: raise ValueError('Ungültige Eingabe.')
    return {'name':text(x.get('name',''),60,True),'icon':icon,'max_hours':whole(x.get('max_hours',0),0,336),'note':text(x.get('note',''),200)}
def clash(rows,place,start,end,without=''):
    return next((x for x in rows if x['place']==place and x['id']!=without and x['start']<end and start<x['end']),None)

def change_bookings(data,payload,now,user,actor,person,names,admin=False,child=False):
    action=payload.get('action'); box=data.setdefault('bookings',no_bookings()); places,rows=box['places'],box['rows']; today=now.date()
    old=(today-timedelta(days=KEEP_DAYS)).isoformat(); past=[x for x in rows if x['end']<old]; rows[:]=[x for x in rows if x['end']>=old]; clock=stamp(now)
    if past:
        from .year_review import keep_bookings
        keep_bookings(data,past,today)
    def own(row):
        if not (admin or row['by']==user or person and row['person']==person): raise ValueError('Das darf nur, wer es eingetragen hat.')
        return row
    def times(place,payload):
        start=moment(payload.get('start')); end=moment(payload.get('end'))
        if end<=start or end-start>timedelta(days=14): raise ValueError('Das Ende muss nach dem Anfang liegen.')
        if stamp(end)<=clock: raise ValueError('Diese Zeit ist schon vorbei.')
        if start.date()>today+timedelta(days=366): raise ValueError('Das Datum liegt zu weit in der Zukunft.')
        if place['max_hours'] and end-start>timedelta(hours=place['max_hours']): raise ValueError('Das ist länger als hier erlaubt.')
        return start,end
    if action=='booking_place_save':
        value=clean_place(payload)
        if payload.get('id'): find(places,payload['id']).update(value)
        else:
            if len(places)>=MAX_PLACES: raise ValueError('Mehr Einträge sind nicht möglich.')
            places.append({'id':uuid4().hex,**value})
    elif action=='booking_place_delete':
        place=find(places,payload.get('id'))
        if not admin and any(x['place']==place['id'] and x['end']>clock and x['by']!=user and x['person']!=person for x in rows): raise ValueError('Hier hat noch jemand anderes etwas belegt.')
        places.remove(place); rows[:]=[x for x in rows if x['place']!=place['id']]
    elif action in ('booking_add','booking_edit'):
        row=own(find(rows,payload.get('id'))) if action=='booking_edit' else None; place=find(places,payload.get('place') or (row or {}).get('place'))
        who=payload.get('person',(row or {}).get('person',person)) if not child else person
        if who not in names: raise ValueError('Person nicht gefunden.')
        start,end=times(place,payload); weeks=whole(payload.get('weeks',1),1,26) if row is None else 1; remind=payload.get('remind',(row or {}).get('remind',0))
        if type(remind) is not int or remind not in REMIND: raise ValueError('Ungültige Eingabe.')
        fresh=[]
        for n in range(weeks):
            a,b=stamp(start+timedelta(weeks=n)),stamp(end+timedelta(weeks=n)); taken=clash([*rows,*fresh],place['id'],a,b,row['id'] if row else '')
            if taken: raise ValueError('booking_taken:'+taken['start']+'|'+taken['end']+'|'+names.get(taken['person'],''))
            fresh.append({'id':row['id'] if row else uuid4().hex,'place':place['id'],'person':who,'start':a,'end':b,'note':text(payload.get('note',(row or {}).get('note','')),200),'remind':remind,'by':row['by'] if row else user,'sent':False})
        if row: row.update(fresh[0])
        else:
            if len(rows)+len(fresh)>MAX_BOOKINGS: raise ValueError('Mehr Einträge sind nicht möglich.')
            series=uuid4().hex if weeks>1 else ''
            rows.extend({**x,**({'series':series} if series else {})} for x in fresh)
        rows.sort(key=lambda x:(x['start'],x['id']))
    elif action=='booking_end':
        row=own(find(rows,payload.get('id')))
        if not row['start']<=clock<row['end']: raise ValueError('Diese Zeit läuft gerade nicht.')
        if row['start']==clock: rows.remove(row)
        else: row['end']=clock
    elif action=='booking_delete':
        row=own(find(rows,payload.get('id'))); later=flag(payload.get('series',False)) and row.get('series')
        rows[:]=[x for x in rows if x is not row and not (later and x.get('series')==later and x['start']>=row['start'])]
    else: raise ValueError('Unbekannte Aktion.')

def bookings_view(data,now,user='',person='',admin=False,small=False):
    """What is booked from today on. Displays and children see who and when, but no note."""
    box=data.get('bookings') or no_bookings(); clock=stamp(now); floor=now.date().isoformat(); names={x['id']:x['name'] for x in data.get('people',[])}
    rows=[{**{k:x[k] for k in ('id','place','person','start','end','remind')},'name':names.get(x['person'],''),'series':bool(x.get('series')),'mine':admin or x['by']==user or bool(person) and x['person']==person,**({} if small else {'note':x['note']})} for x in sorted(box['rows'],key=lambda x:(x['start'],x['id'])) if x['end']>=floor]
    places=[]
    for p in box['places']:
        own=[x for x in rows if x['place']==p['id'] and x['end']>clock]; current=next((x for x in own if x['start']<=clock),None)
        places.append({**p,'now':current['id'] if current else '','next':next((x['id'] for x in own if x['start']>clock),'')})
    return {'places':places,'rows':rows[:300]}

def booking_events(data,start,end):
    names={x['id']:x['name'] for x in data.get('people',[])}; box=data.get('bookings') or no_bookings(); places={x['id']:x['name'] for x in box['places']}
    return [{'uid':x['id'],'start':moment(x['start']),'end':moment(x['end']),'summary':places[x['place']]+(': '+names[x['person']] if x['person'] in names else ''),'place':x['place'],'description':x['note'] or None} for x in box['rows'] if x['place'] in places and x['start'][:10]<=end.isoformat() and x['end'][:10]>=start.isoformat()]

# ---- polls ---------------------------------------------------------------------------------------------------
def clean_question(x): return {'question':text(x.get('question',''),200,True),'note':text(x.get('note',''),500),'multi':flag(x.get('multi',False)),'secret':flag(x.get('secret',False)),'open':flag(x.get('open',False)),'kids':flag(x.get('kids',True))}
def until_of(value,now=None):
    if value in ('',None): return ''
    found=stamp(moment(value))
    if now and found<=stamp(now): raise ValueError('Das Ende liegt in der Vergangenheit.')
    return found
def is_closed(poll,now): return bool(poll['closed']) or bool(poll['until']) and poll['until']<=stamp(now)
def options_of(value):
    if not isinstance(value,list) or not 2<=len(value)<=12: raise ValueError('Bitte mindestens zwei Möglichkeiten eintragen.')
    names=[text(x,100,True) for x in value]
    if len({x.casefold() for x in names})!=len(names): raise ValueError('Eine Möglichkeit steht doppelt da.')
    return names

def change_polls(data,payload,now,user,actor,person,names,admin=False,child=False):
    action=payload.get('action'); polls=data.setdefault('polls',[])
    if action=='poll_add':
        row={'id':uuid4().hex,**clean_question(payload),'options':[{'id':uuid4().hex[:8],'text':x} for x in options_of(payload.get('options'))],'until':until_of(payload.get('until',''),now),'votes':{},'by':user,'person':person,'actor':str(actor)[:100],'created':stamp(now),'closed':'','told':[]}
        polls.append(row)
        # Finished ones make room, the oldest first.
        while len(polls)>MAX_POLLS:
            done=next((x for x in polls if is_closed(x,now)),None)
            if done is None: polls.remove(row); raise ValueError('Mehr Einträge sind nicht möglich.')
            polls.remove(done)
        return
    row=find(polls,payload.get('id'),'Abstimmung nicht gefunden.'); shut=is_closed(row,now)
    if child and not row['kids']: raise ValueError('Abstimmung nicht gefunden.')
    if action=='poll_vote':
        if 'voter' in payload:
            # On a tablet for everybody the tap says who is voting. A secret vote stays on the own device.
            if row['secret']: raise ValueError('Geheime Abstimmungen gehen nur am eigenen Gerät.')
            person=payload['voter']
            if not isinstance(person,str) or person not in names: raise ValueError('Person nicht gefunden.')
        if not person: raise ValueError('Dein Konto ist mit keiner Person verknüpft.')
        if shut: raise ValueError('Diese Abstimmung ist beendet.')
        picks=payload.get('options')
        if not isinstance(picks,list) or any(not isinstance(x,str) for x in picks) or len(set(picks))!=len(picks) or not set(picks)<={x['id'] for x in row['options']} or len(picks)>1 and not row['multi']: raise ValueError('Ungültige Auswahl.')
        if picks: row['votes'][person]=picks
        else: row['votes'].pop(person,None)
        return
    if action=='poll_option':
        if shut or not (row['open'] or admin or row['by']==user): raise ValueError('Diese Abstimmung ist beendet.')
        row['options']=[*row['options'],{'id':uuid4().hex[:8],'text':options_of([*(x['text'] for x in row['options']),payload.get('text')])[-1]}]; return
    if not (admin or row['by']==user): raise ValueError('Das darf nur, wer es eingetragen hat.')
    if action=='poll_edit':
        value=clean_question(payload)
        # Whoever voted secretly must not be named afterwards.
        if row['votes'] and (value['secret']!=row['secret'] or value['multi']!=row['multi']): raise ValueError('Es wurde schon abgestimmt. Das lässt sich nicht mehr ändern.')
        row.update(value,until=until_of(payload.get('until',''),now) if payload.get('until','')!=row['until'] else row['until'])
    elif action=='poll_close': row['closed']=row['closed'] or stamp(now)
    elif action=='poll_reopen': row.update(closed='',until='' if row['until']<=stamp(now) else row['until'],told=[x for x in row['told'] if x!='result'])
    elif action=='poll_delete': polls.remove(row)
    else: raise ValueError('Unbekannte Aktion.')

def polls_view(data,now,user='',person='',admin=False,child=False):
    names={x['id']:x['name'] for x in data.get('people',[])}; out=[]
    for x in data.get('polls',[]):
        if child and not x['kids']: continue
        count={o['id']:0 for o in x['options']}; who={o['id']:[] for o in x['options']}
        for pid,picks in x['votes'].items():
            for o in picks:
                if o in count: count[o]+=1; who[o].append(pid)
        best=max(count.values(),default=0); shut=is_closed(x,now)
        out.append({**{k:x[k] for k in ('id','question','note','multi','secret','open','until','created','kids')},'author':names.get(x['person'],x['actor']),'done':shut,'options':[{**o,'votes':count[o['id']],'best':best>0 and count[o['id']]==best,**({} if x['secret'] else {'people':[p for p in who[o['id']] if p in names]})} for o in x['options']],
            'voted':len(x['votes']),'mine':x['votes'].get(person,[]) if person else [],'can_vote':bool(person) and not shut,'can_edit':not child and (admin or x['by']==user)})
    return sorted(out,key=lambda x:(x['done'],x['until'] or '9999' if not x['done'] else '',[-ord(c) for c in x['created']]))[:40]

# ---- board ---------------------------------------------------------------------------------------------------
def no_board(): return {'notes':[],'meters':[]}
def clean_note(x):
    kind=x.get('kind','info'); link=text(x.get('link',''),400)
    if kind not in NOTE_KINDS: raise ValueError('Ungültige Eingabe.')
    if link:
        try: found=urlsplit(link)
        except ValueError: found=None
        if not found or found.scheme not in ('http','https') or not found.hostname or found.username: raise ValueError('Bitte eine Adresse mit https:// eintragen.')
    phone=text(x.get('phone',''),40)
    if phone and any(c not in '+0123456789 ()/-' for c in phone): raise ValueError('Bitte die Telefonnummer prüfen.')
    row={'kind':kind,'title':text(x.get('title',''),80,True),'text':text(x.get('text',''),4000),'phone':phone,'mail':text(x.get('mail',''),120),'link':link,'pinned':flag(x.get('pinned',False)),'everyone':flag(x.get('everyone',False)),'ssid':'','password':''}
    if kind=='wifi': row.update(ssid=text(x.get('ssid',''),64),password=x.get('password','') if isinstance(x.get('password',''),str) and len(x.get('password',''))<=128 and '\n' not in x.get('password','') else text(None,1))
    return row
def clean_meter(x):
    kind=x.get('kind','power')
    if kind not in METERS: raise ValueError('Ungültige Eingabe.')
    return {'name':text(x.get('name',''),60,True),'kind':kind,'unit':text(x.get('unit') or METERS[kind],12),'number':text(x.get('number',''),60),'place':text(x.get('place',''),80),'every':whole(x.get('every',0),0,12)}
def reading(value):
    """Thousandths as a whole number, so that nothing is lost to rounding."""
    if isinstance(value,bool) or not isinstance(value,(int,float,str)): raise ValueError('Ungültiger Zählerstand.')
    try: found=Decimal(str(value).strip().replace(',','.'))
    except InvalidOperation: raise ValueError('Ungültiger Zählerstand.')
    if not found.is_finite() or not 0<=found<=10**9: raise ValueError('Ungültiger Zählerstand.')
    return int((found*1000).to_integral_value())

def change_board(data,payload,now,user,actor,person,names,admin=False,child=False):
    action=payload.get('action'); box=data.setdefault('board',no_board()); today=now.date(); who=str(actor)[:100]
    if action=='board_save':
        old=find(box['notes'],payload['id']) if payload.get('id') else None
        # Without a new password the stored one stays. The page never receives it unasked.
        value=clean_note({**({'password':old['password']} if old else {}),**payload}); value.update(actor=who,updated=stamp(now))
        if old: old.update(value)
        else:
            if len(box['notes'])>=MAX_NOTES: raise ValueError('Mehr Einträge sind nicht möglich.')
            box['notes'].append({'id':uuid4().hex,**value})
    elif action=='board_delete': box['notes'].remove(find(box['notes'],payload.get('id')))
    elif action=='board_pin': find(box['notes'],payload.get('id'))['pinned']=flag(payload.get('pinned'))
    elif action=='meter_save':
        value=clean_meter(payload)
        if payload.get('id'): find(box['meters'],payload['id']).update(value)
        else:
            if len(box['meters'])>=MAX_METERS: raise ValueError('Mehr Einträge sind nicht möglich.')
            box['meters'].append({'id':uuid4().hex,**value,'readings':[]})
    elif action=='meter_delete': box['meters'].remove(find(box['meters'],payload.get('id')))
    elif action=='meter_read':
        meter=find(box['meters'],payload.get('id')); value=reading(payload.get('value')); when=day(payload.get('date',today.isoformat()),today); fresh=flag(payload.get('replaced',False))
        rest=[x for x in meter['readings'] if x['date']!=when]; before=max((x for x in rest if x['date']<when),key=lambda x:x['date'],default=None); after=min((x for x in rest if x['date']>when),key=lambda x:x['date'],default=None)
        if not fresh and before and value<before['value'] or after and not after['replaced'] and value>after['value']: raise ValueError('meter_order')
        meter['readings']=sorted([*rest,{'id':uuid4().hex,'date':when,'value':value,'actor':who,'replaced':fresh}],key=lambda x:x['date'])[-MAX_READINGS:]
    elif action=='meter_read_delete':
        meter=find(box['meters'],payload.get('id')); meter['readings'].remove(find(meter['readings'],payload.get('reading')))
    else: raise ValueError('Unbekannte Aktion.')

def meter_view(meter,today):
    rows=meter['readings']; out=[]
    for n,x in enumerate(rows):
        before=rows[n-1] if n else None; days=(date.fromisoformat(x['date'])-date.fromisoformat(before['date'])).days if before else 0
        used=x['value']-before['value'] if before and not x['replaced'] else None
        out.append({'id':x['id'],'date':x['date'],'value':x['value']/1000,'actor':x['actor'],'replaced':x['replaced'],'used':used/1000 if used is not None else None,'days':days,'per_day':round(used/1000/days,3) if used is not None and days else None})
    due=False
    if meter['every']: due=not rows or (today-date.fromisoformat(rows[-1]['date'])).days>=round(meter['every']*30.4)
    return {**{k:meter[k] for k in ('id','name','kind','unit','number','place','every')},'due':due,'readings':out[::-1][:60]}
def board_view(data,today,shared=False):
    """The password of a network is only sent when somebody asks for it, never with the household."""
    box=data.get('board') or no_board(); notes=[{**{k:v for k,v in x.items() if k!='password'},'secret':bool(x['password'])} for x in box['notes'] if x['everyone'] or not shared]
    if shared: return {'notes':[{k:x[k] for k in ('id','kind','title','text','phone','pinned')} for x in sorted(notes,key=lambda x:(not x['pinned'],NOTE_KINDS.index(x['kind']),x['title'].casefold()))]}
    return {'notes':sorted(notes,key=lambda x:(not x['pinned'],NOTE_KINDS.index(x['kind']),x['title'].casefold())),'meters':[meter_view(x,today) for x in box['meters']]}
def board_secret(data,rid): return {'ssid':(row:=find((data.get('board') or no_board())['notes'],rid))['ssid'],'password':row['password']}

# ---- messages ------------------------------------------------------------------------------------------------
def notices(data,now,services,prefs):
    """Messages due this minute. Marks them as sent in the data passed in."""
    jobs=[]; clock=stamp(now); names={x['id']:x['name'] for x in data.get('people',[])}
    if prefs['booking_enabled']:
        box=data.get('bookings') or no_bookings(); places={x['id']:x['name'] for x in box['places']}
        for x in box['rows']:
            if x['sent'] or not x['remind'] or stamp(moment(x['start'])-timedelta(minutes=x['remind']))>clock: continue
            if x['start']>=clock and not services.get(x['person']): continue
            x['sent']=True
            if x['start']>=clock and services.get(x['person']): jobs.append({'service':services[x['person']],'to':x['person'],'type':'booking','name':places.get(x['place'],''),'start':x['start'],'end':x['end']})
    if prefs['polls_enabled']:
        for x in data.get('polls',[]):
            shut=is_closed(x,now); old=shut and max(x['closed'],x['until'] if x['until']<=clock else '')<stamp(now-timedelta(days=2)); to=lambda skip:{services[k]:k for k in names if services.get(k) and k not in skip}
            def tell(kind,people,**extra): jobs.extend({'service':a,'to':b,'type':kind,'name':x['question'],**extra} for a,b in people.items())
            if 'new' not in x['told']:
                x['told'].append('new')
                if not shut: tell('poll',to({x['person']}),author=names.get(x['person'],x['actor']))
            elif not services and not old: continue
            elif 'last' not in x['told'] and not shut and x['until'] and stamp(now+timedelta(hours=3))>=x['until'] and stamp(moment(x['created'])+timedelta(hours=6))<=x['until']:
                x['told'].append('last'); tell('poll_last',to(set(x['votes'])),until=x['until'])
            elif shut and 'result' not in x['told'] and '08:00'<=clock[11:]<'22:00':
                x['told'].append('result')
                if old: continue
                count={o['id']:sum(o['id'] in v for v in x['votes'].values()) for o in x['options']}; best=max(count.values(),default=0)
                if best: tell('poll_result',to(set()),best=[o['text'] for o in x['options'] if count[o['id']]==best])
    return jobs

def message(job,lang,tx,fmt):
    if job['type']=='booking':
        same=job['start'][:10]==job['end'][:10]
        return job['name'],tx(lang,'Du hast reserviert: {a} bis {b}','You booked: {a} to {b}').format(a=job['start'][11:],b=job['end'][11:] if same else fmt(job['end'][:10])+' '+job['end'][11:])
    if job['type']=='poll': return tx(lang,'Neue Abstimmung','New poll'),(job['author']+': ' if job['author'] else '')+job['name']
    if job['type']=='poll_last': return tx(lang,'Abstimmung endet bald','Poll ends soon'),job['name']+' ('+tx(lang,'bis {t}','until {t}').format(t=job['until'][11:])+')'
    return tx(lang,'Ergebnis der Abstimmung','Result of the poll'),job['name']+' '+' / '.join(job['best'])

# ---- backup --------------------------------------------------------------------------------------------------
def listed(value,limit):
    if not isinstance(value,list) or len(value)>limit or any(not isinstance(x,dict) for x in value): raise ValueError('Ungültige Eingabe.')
    ids=[text(x.get('id'),64,True) for x in value]
    if len(set(ids))!=len(ids): raise ValueError('Ungültige Eingabe.')
    return value
def restore_bookings(value):
    places=[{'id':x['id'],**clean_place(x)} for x in listed(value.get('places',[]),MAX_PLACES)]; known={x['id'] for x in places}; rows=[]
    for x in listed(value.get('rows',[]),MAX_BOOKINGS):
        start,end=stamp(moment(x.get('start'))),stamp(moment(x.get('end')))
        if end<=start or x.get('place') not in known or x.get('remind',0) not in REMIND: raise ValueError('Ungültige Eingabe.')
        rows.append({'id':x['id'],'place':x['place'],'person':text(x.get('person',''),64),'start':start,'end':end,'note':text(x.get('note',''),200),'remind':x.get('remind',0),'by':text(x.get('by',''),64),'sent':False,**({'series':text(x['series'],64)} if x.get('series') else {})})
    return {'places':places,'rows':rows}
def restore_polls(value):
    out=[]
    for x in listed(value,MAX_POLLS):
        options=[{'id':o['id'],'text':text(o.get('text',''),100,True)} for o in listed(x.get('options'),12)]; known={o['id'] for o in options}; votes=x.get('votes',{})
        if len(options)<2 or not isinstance(votes,dict) or any(not isinstance(v,list) or not set(v)<=known for v in votes.values()): raise ValueError('Ungültige Eingabe.')
        out.append({'id':x['id'],**clean_question(x),'options':options,'until':until_of(x.get('until','')),'votes':{text(k,64,True):list(v) for k,v in votes.items()},'by':text(x.get('by',''),64),'person':text(x.get('person',''),64),'actor':text(x.get('actor',''),100),'created':stamp(moment(x.get('created'))),'closed':until_of(x.get('closed','')),'told':['new']})
    return out
def restore_board(value):
    notes=[{'id':x['id'],**clean_note(x),'actor':text(x.get('actor',''),100),'updated':stamp(moment(x.get('updated')))} for x in listed(value.get('notes',[]),MAX_NOTES)]; meters=[]
    for x in listed(value.get('meters',[]),MAX_METERS):
        rows=[{'id':r['id'],'date':day(r.get('date'),date(2200,12,31)),'value':whole(r.get('value'),0,10**12),'actor':text(r.get('actor',''),100),'replaced':flag(r.get('replaced',False))} for r in listed(x.get('readings',[]),MAX_READINGS)]
        meters.append({'id':x['id'],**clean_meter(x),'readings':sorted(rows,key=lambda r:r['date'])})
    return {'notes':notes,'meters':meters}
