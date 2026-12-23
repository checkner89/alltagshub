"""Messages: inside the household and between connected households. Text only.

A conversation is visible to the people in it and to nobody else, administrators included. It has
its own private store and never enters the household snapshot, the backup file or AI requests.
Old messages disappear by themselves, and everybody can clear a conversation earlier.
"""
from copy import deepcopy
from datetime import datetime,timedelta,timezone
import re
import secrets

KEEP=(30,90,365)
MAX_TEXT=2000
MAX_ROWS=2000
MAX_ROOMS=100
PER_TEN=30
FAIL_DAYS=7
EMOJI=('👍','❤️','😂','😮','😢','🙏')
PUSH=('off','plain','text')
MAX_QUICK=8
ACTIONS=('read','open','send','seen','react','delete','clear','keep','mute','start','leave','prefs','search')
PREFS={'push':'plain','receipts':False,'quick':[]}


def initial(): return {'schema':1,'rooms':{},'prefs':{}}


def valid(store): return isinstance(store,dict) and store.get('schema')==1 and isinstance(store.get('rooms'),dict) and isinstance(store.get('prefs'),dict)


def stamp(now): return now.astimezone(timezone.utc).isoformat(timespec='milliseconds')


def text(value):
    if not isinstance(value,str): raise ValueError('Bitte Text prüfen.')
    value=''.join(c for c in value.replace('\r\n','\n') if c=='\n' or ord(c)>=32).strip()
    if not value: raise ValueError('Bitte schreib zuerst etwas.')
    if len(value)>MAX_TEXT: raise ValueError('Die Nachricht ist zu lang.')
    return value


def _room(rid,kind,members,**extra): return {'id':rid,'kind':kind,'name':'','members':members,'link':'','peer':'','keep':90,'seen':{},'cleared':{},'mute':{},'peer_seen':{},'rows':[],**extra}


def direct_between(store,one,two): return next((x for x in store['rooms'].values() if x['kind']=='direct' and sorted(x['both'])==sorted((one,two))),None)


def sync(store,people,names,links):
    """Rooms that exist by themselves: the household, and one per connected household.

    people: persons who may use messages now. names: everybody in the household.
    links: {link id: {'members':[persons],'peers':{id: name}}}
    Somebody is only dropped once they left the household. An account that is not known for a
    moment, for example while Home Assistant starts, must not cost anyone a conversation.
    """
    rooms=store['rooms']
    if len(people)>1 or 'home' in rooms:
        home=rooms.setdefault('home',_room('home','home',[])); home['members']=[p for p in names if p in people or p in home['members']]
    for lid,link in links.items():
        room=rooms.setdefault('l-'+lid,_room('l-'+lid,'link',[],link=lid)); room['members']=[p for p in link['members'] if p in names]
    for rid,room in list(rooms.items()):
        if room['kind'] in ('link','pair') and room['link'] not in links: del rooms[rid]
        elif room['kind'] in ('group','direct','pair'):
            room['members']=[p for p in room['members'] if p in names]
            if not room['members']: del rooms[rid]
            elif room['kind']=='pair': room['closed']=room['peer'] not in links[room['link']]['peers'] or room['members'][0] not in links[room['link']]['members']
    store['prefs']={k:v for k,v in store['prefs'].items() if k in names}


def drop_link(store,lid): store['rooms']={k:v for k,v in store['rooms'].items() if v['link']!=lid}


def find(store,rid,person):
    room=store['rooms'].get(rid) if isinstance(rid,str) else None
    # The same answer for "not there" and "not yours".
    if room is None or not person or person not in room['members']: raise ValueError('Gespräch nicht gefunden.')
    return room


def row_of(room,rid,person=''):
    row=next((x for x in room['rows'] if x['id']==rid),None)
    if row is None or person and row['at']<=room['cleared'].get(person,''): raise ValueError('Nachricht nicht gefunden.')
    return row


def prefs(store,person): return {**deepcopy(PREFS),**store['prefs'].get(person,{})}


def save_prefs(store,person,value):
    if not isinstance(value,dict) or set(value)-set(PREFS): raise ValueError('Ungültige Einstellung.')
    new={**prefs(store,person),**value}
    if new['push'] not in PUSH or type(new['receipts']) is not bool or not isinstance(new['quick'],list) or len(new['quick'])>MAX_QUICK: raise ValueError('Ungültige Einstellung.')
    quick=[text(x) for x in new['quick']]
    if any(len(x)>120 for x in quick): raise ValueError('Eine Schnellantwort darf höchstens 120 Zeichen haben.')
    store['prefs'][person]={**new,'quick':list(dict.fromkeys(quick))}


def start(store,payload,person,people,links):
    """A conversation with one person or a small group in this home, or with one person of a connected home."""
    peer=payload.get('peer')
    if peer is not None:
        link=links.get(payload.get('link')) if isinstance(payload.get('link'),str) else None
        if link is None or person not in link['members'] or peer not in link['peers']: raise ValueError('Person nicht gefunden.')
        rid='p-'+secrets.token_hex(8); old=next((x for x in store['rooms'].values() if x['kind']=='pair' and x['link']==payload['link'] and x['peer']==peer and x['members']==[person]),None)
        if old: return old
        room=_room(rid,'pair',[person],link=payload['link'],peer=peer)
    else:
        to=payload.get('people')
        if not isinstance(to,list) or not to or len(set(map(str,to)))!=len(to) or person in to or any(x not in people for x in to): raise ValueError('Person nicht gefunden.')
        if len(to)==1:
            old=direct_between(store,person,to[0])
            if old: old['members']=[person,to[0]]; return old
            room=_room('d-'+secrets.token_hex(8),'direct',[person,to[0]],both=[person,to[0]])
        else:
            name=payload.get('name','')
            if not isinstance(name,str) or not name.strip() or len(name.strip())>60: raise ValueError('Bitte einen Namen eintragen.')
            room=_room('g-'+secrets.token_hex(8),'group',[person,*to],name=name.strip())
    if len(store['rooms'])>=MAX_ROOMS: raise ValueError('Zu viele Gespräche.')
    store['rooms'][room['id']]=room; return room


def busy(room,who,now):
    edge=stamp(now-timedelta(minutes=10)); return sum(x['from']==who and x['at']>edge for x in room['rows'])>=PER_TEN


def _trim(room): room['rows']=sorted(room['rows'],key=lambda x:x['at'])[-MAX_ROWS:]


def send(room,person,name,value,reply,now):
    """Adds one message of this home. Rooms with another home start as waiting."""
    if room.get('closed'): raise ValueError('Dieses Gespräch ist beendet.')
    if busy(room,person,now): raise ValueError('Das waren viele Nachrichten auf einmal. Bitte warte ein paar Minuten.')
    if reply: row_of(room,reply,person)
    at=stamp(now)
    if room['rows'] and at<=room['rows'][-1]['at']: at=stamp(datetime.fromisoformat(room['rows'][-1]['at'])+timedelta(milliseconds=1))
    row={'id':secrets.token_hex(12),'at':at,'from':person,'name':name,'text':text(value),'reply':reply or '','re':{},'gone':False,'state':'wait' if room['link'] else ''}
    room['rows'].append(row); room['seen'][person]=at; _trim(room); return row


def receive(room,message,sender,name,skew,now):
    """A message from a connected home. sender is the member there, already checked by the caller."""
    rid=message.get('id')
    if not isinstance(rid,str) or not re.fullmatch(r'[0-9a-f]{24}',rid) or any(x['id']==rid for x in room['rows']) or busy(room,'~'+sender,now): return None
    try: sent=datetime.fromisoformat(message['at'])-timedelta(seconds=skew)
    except (TypeError,ValueError,KeyError): sent=now
    if sent.tzinfo is None: sent=now
    reply=message.get('reply') if any(x['id']==message.get('reply') for x in room['rows']) else ''
    # Written during an outage: it keeps its time, but never lands in the future or among read messages.
    at=min(max(stamp(sent),stamp(now-timedelta(days=FAIL_DAYS))),stamp(now)); newest=max(room['seen'].values(),default='')
    row={'id':rid,'at':max(at,stamp(datetime.fromisoformat(newest)+timedelta(milliseconds=1))) if newest and at<=newest else at,'sent':stamp(sent) if stamp(sent)<at or newest and at<=newest else '','from':'~'+sender,'name':name,'text':text(message.get('text')),'reply':reply or '','re':{},'gone':False,'state':''}
    room['rows'].append(row); _trim(room); return row


def react(room,rid,who,emoji,person=''):
    row=row_of(room,rid,person)
    if emoji not in ('',*EMOJI) or row['gone']: raise ValueError('Ungültige Auswahl.')
    if emoji: row['re'][who]=emoji
    else: row['re'].pop(who,None)
    return row


def delete(room,rid,who):
    """Taken back for everybody. The place stays, the words are gone."""
    row=row_of(room,rid)
    if row['from']!=who: raise ValueError('Nur eigene Nachrichten lassen sich löschen.')
    row.update(text='',gone=True,re={}); return row


def clear(room,person,mine):
    """Clears the conversation for this person. With mine, own messages also vanish for everybody."""
    gone=[]
    if mine:
        for row in room['rows']:
            if row['from']==person and not row['gone']: row.update(text='',gone=True,re={}); gone.append(row['id'])
    if room['rows']: room['cleared'][person]=room['rows'][-1]['at']; room['seen'][person]=room['rows'][-1]['at']
    prune_room(room,None); return gone


def prune_room(room,now):
    """What nobody here can see any more is really removed."""
    floor=min((room['cleared'].get(p,'') for p in room['members']),default='')
    if now is not None: floor=max(floor,stamp(now-timedelta(days=room['keep'])))
    room['rows']=[x for x in room['rows'] if x['at']>floor]


def seen(room,person,upto):
    row=row_of(room,upto,person)
    if row['at']>room['seen'].get(person,''): room['seen'][person]=row['at']; return True
    return False


def unread(room,person): return sum(x['from']!=person and not x['gone'] and x['at']>max(room['seen'].get(person,''),room['cleared'].get(person,'')) for x in room['rows'])


def muted(room,person,now): value=room['mute'].get(person,''); return value=='open' or bool(value) and value>stamp(now)


def set_mute(room,person,value,now):
    if value not in ('','hours','open'): raise ValueError('Ungültige Einstellung.')
    if value: room['mute'][person]='open' if value=='open' else stamp(now+timedelta(hours=8))
    else: room['mute'].pop(person,None)


def leave(store,room,person):
    if room['kind'] not in ('group','direct','pair'): raise ValueError('Dieses Gespräch gehört zum Haushalt.')
    room['members'].remove(person)
    for key in ('seen','cleared','mute'): room[key].pop(person,None)
    if not room['members']: del store['rooms'][room['id']]


def mark(store,rid,state):
    """delivered or failed, for a message that went to another home."""
    for room in store['rooms'].values():
        for row in room['rows']:
            if row['id']==rid and row['state']=='wait': row['state']=state; return True
    return False


def title(room,person,names,homes,peers):
    if room['kind'] in ('home','group'): return room['name']
    if room['kind']=='link': return homes.get(room['link'],'')
    if room['kind']=='pair': return peers.get(room['link'],{}).get(room['peer'],'')
    return next((names[x] for x in room['both'] if x!=person and x in names),'')


def rows_view(store,room,person,names,peers,limit=60,before=''):
    cleared=room['cleared'].get(person,''); all_rows=[x for x in room['rows'] if x['at']>cleared and (not before or x['at']<before)]; shown=all_rows[-limit:]
    by={x['id']:x for x in room['rows']}; open_readers={p for p in room['members'] if p!=person and prefs(store,p)['receipts']}
    who=lambda key,fallback='':peers.get(room['link'],{}).get(key[1:],fallback) if key.startswith('~') else names.get(key,fallback)
    out=[]
    for x in shown:
        mine=x['from']==person; quote=by.get(x['reply'])
        readers=[names[p] for p in room['members'] if p in open_readers and p in names and room['seen'].get(p,'')>=x['at']]+[n for mid,at in room['peer_seen'].items() if at>=x['at'] and (n:=peers.get(room['link'],{}).get(mid))] if mine else []
        out.append({'id':x['id'],'at':x['at'],'sent':x.get('sent',''),'mine':mine,'far':x['from'].startswith('~'),'person':'' if x['from'].startswith('~') else x['from'],'name':who(x['from'],x['name']),'text':x['text'],'gone':x['gone'],'state':x['state'],'read':readers,
            're':[{'emoji':e,'mine':k==person,'name':who(k)} for k,e in x['re'].items()],'reply':{'id':quote['id'],'name':who(quote['from'],quote['name']),'text':'' if quote['at']<=cleared else quote['text'][:140],'gone':quote['gone'] or quote['at']<=cleared} if quote else None})
    return {'rows':out,'more':len(all_rows)>len(shown)}


def overview(store,person,names,homes,peers,now):
    out=[]
    for room in store['rooms'].values():
        if person not in room['members']: continue
        rows=[x for x in room['rows'] if x['at']>room['cleared'].get(person,'')]; last=rows[-1] if rows else None
        out.append({'id':room['id'],'kind':room['kind'],'title':title(room,person,names,homes,peers),'home':homes.get(room['link'],''),'link':room['link'],'closed':room.get('closed') is True,'keep':room['keep'],'muted':muted(room,person,now),'unread':unread(room,person),
            'people':[p for p in room['members']],'names':[names[p] for p in room['members'] if p in names]+([x for x in peers.get(room['link'],{}).values()] if room['kind']=='link' else []),
            'last':{'at':last['at'],'text':last['text'][:120],'gone':last['gone'],'mine':last['from']==person,'name':peers.get(room['link'],{}).get(last['from'][1:],last['name']) if last['from'].startswith('~') else names.get(last['from'],last['name'])} if last else None})
    return sorted(out,key=lambda x:x['last']['at'] if x['last'] else '',reverse=True)


def search(store,person,query,names,homes,peers):
    if not isinstance(query,str) or not 2<=len(query.strip())<=60: raise ValueError('Bitte mindestens zwei Zeichen eingeben.')
    word=query.strip().casefold(); out=[]
    for room in store['rooms'].values():
        if person not in room['members']: continue
        for x in room['rows']:
            if not x['gone'] and x['at']>room['cleared'].get(person,'') and word in x['text'].casefold():
                out.append({'room':room['id'],'kind':room['kind'],'title':title(room,person,names,homes,peers),'id':x['id'],'at':x['at'],'name':peers.get(room['link'],{}).get(x['from'][1:],x['name']) if x['from'].startswith('~') else names.get(x['from'],x['name']),'text':x['text'][:200]})
    return sorted(out,key=lambda x:x['at'],reverse=True)[:50]


def push_rows(store,room,row,names,peers,now,services,quiet):
    """Who hears of this message now. Nobody in quiet hours, nobody who muted the conversation."""
    out=[]; used=set()
    for person in room['members']:
        service=services.get(person); wish=prefs(store,person)['push']
        if not service or service in used or person==row['from'] or wish=='off' or muted(room,person,now) or quiet(person): continue
        used.add(service); out.append({'to':person,'service':service,'text':row['text'][:180] if wish=='text' else ''})
    return out


def waiting_for(store,person,now,names,peers,homes,hours=24):
    """For the display beside the bed: what this person has not answered or read yet, newest last."""
    out=[]; edge=stamp(now-timedelta(hours=hours))
    for room in store['rooms'].values():
        if person not in room['members']: continue
        for x in room['rows']:
            if x['from']!=person and not x['gone'] and x['at']>max(edge,room['seen'].get(person,''),room['cleared'].get(person,'')):
                out.append({'room':room['id'],'id':x['id'],'at':x['at'],'name':peers.get(room['link'],{}).get(x['from'][1:],x['name']) if x['from'].startswith('~') else names.get(x['from'],x['name']),'home':homes.get(room['link'],''),'text':x['text'][:600]})
    return sorted(out,key=lambda x:x['at'])[-5:]
