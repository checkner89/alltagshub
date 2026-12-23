"""Messages: inside the household and between connected households, with photos and voice messages.

A conversation is visible to the people in it and to nobody else, administrators included. It has
its own private store and never enters the household snapshot, the backup file or AI requests.
Old messages disappear by themselves, and everybody can clear a conversation earlier.

A circle is a conversation across more than two homes. The home that started it keeps the list of
people and passes messages on, because the other homes need no connection with each other.
Everybody in another home is asked first and only sees what is written afterwards.
"""
from copy import deepcopy
from datetime import datetime,timedelta,timezone
import re
import secrets
from .message_media import described

KEEP=(30,90,365)
MAX_TEXT=2000
MAX_ROWS=2000
MAX_ROOMS=100
PER_TEN=30
FAIL_DAYS=7
EMOJI=('👍','❤️','😂','😮','😢','🙏')
PUSH=('off','plain','text')
MAX_QUICK=8
MAX_CIRCLE=20
ACTIONS=('read','open','send','seen','react','delete','clear','keep','mute','start','leave','prefs','search','media','again','circle_answer','circle_edit')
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
        if room['kind']=='circle': sync_circle(rooms,room,names,links)
        elif room['kind'] in ('link','pair') and room['link'] not in links: del rooms[rid]
        elif room['kind'] in ('group','direct','pair'):
            room['members']=[p for p in room['members'] if p in names]
            if not room['members']: del rooms[rid]
            elif room['kind']=='pair': room['closed']=room['peer'] not in links[room['link']]['peers'] or room['members'][0] not in links[room['link']]['members']
    store['prefs']={k:v for k,v in store['prefs'].items() if k in names}


def drop_link(store,lid):
    store['rooms']={k:v for k,v in store['rooms'].items() if v['link']!=lid}
    for room in store['rooms'].values():
        if room['kind']=='circle':
            room['told'].pop(lid,None)
            for x in room['roster'].values():
                if x['link']==lid: x['state']='out'


def join_link(store,lid,person,now):
    """Whoever starts taking part sees the conversation from here on, also after a break."""
    room=store['rooms'].get('l-'+lid)
    if room and person in room['members']: room['cleared'][person]=room['seen'][person]=stamp(now)


def leave_link(store,lid,person):
    """Everything this person wrote and read with this home ends here. Returns their places in circles."""
    room=store['rooms'].get('l-'+lid); places=set()
    if room:
        room['members']=[p for p in room['members'] if p!=person]
        for part in ('seen','cleared','mute'): room[part].pop(person,None)
        if not room['members']: room['rows']=[]
    for rid,room in list(store['rooms'].items()):
        if room['kind']=='pair' and room['link']==lid and room['members']==[person]: del store['rooms'][rid]
        elif room['kind']=='circle' and person in room['members'] and (room['link']==lid or any(x['link']==lid and x['state']!='out' for x in room['roster'].values())):
            places|={(rid,k) for k,x in room['roster'].items() if x['person']==person}; _leave_circle(store,room,person)
            if person in room['asked']: room['asked'].remove(person)
    return places


# ---- circles: one conversation across several homes --------------------------------------------
# roster: {key: {name, home, link, peer, person, state asked|in|out}}. In the home that keeps the
# circle everybody has a link and peer, or a person. Elsewhere only the own people have a person.

def sync_circle(rooms,room,names,links):
    if room['link']:
        if room['link'] not in links: del rooms[room['id']]
        return
    for x in room['roster'].values():
        if x['link']:
            link=links.get(x['link'])
            if link is None: x['state']='out'
            elif not link.get('off'):
                x['home']=link.get('home') or x['home']
                if x['peer'] in link['peers']: x['name']=link['peers'][x['peer']]
                else: x['state']='out'
        elif x['person'] in names: x['name']=names[x['person']]
        else: x['state']='out'
    room['members']=[x['person'] for x in room['roster'].values() if x['person'] and x['state']!='out']
    if not room['members']: room['gone']=True
    # The end is remembered until every home knows.
    if room['gone'] and all(x=='gone' for x in room['told'].values()): del rooms[room['id']]


def _place(room,**fields):
    if sum(x['state']!='out' for x in room['roster'].values())>=MAX_CIRCLE: raise ValueError('Zu viele Personen.')
    room['roster'][secrets.token_hex(8)]={'name':'','home':'','link':'','peer':'','person':'','state':'in',**fields}


def _invite(room,payload,person,people,links,names):
    own,far=payload.get('people',[]),payload.get('far',[]); here={x['person'] for x in room['roster'].values() if x['person'] and x['state']!='out'}; there={(x['link'],x['peer']) for x in room['roster'].values() if x['link'] and x['state']!='out'}
    if not isinstance(own,list) or not isinstance(far,list) or any(x not in people for x in own): raise ValueError('Person nicht gefunden.')
    for x in far:
        link=links.get(x.get('link')) if isinstance(x,dict) and isinstance(x.get('link'),str) else None
        if link is None or person not in link['members'] or x.get('peer') not in link['peers']: raise ValueError('Person nicht gefunden.')
    for one in dict.fromkeys(own):
        if one not in here: _place(room,person=one,name=names.get(one,'')); room['members'].append(one)
    for lid,peer in dict.fromkeys((x['link'],x['peer']) for x in far):
        if (lid,peer) not in there: _place(room,link=lid,peer=peer,name=links[lid]['peers'][peer],home=links[lid].get('home',''),state='asked')


def _name(value):
    if not isinstance(value,str) or not value.strip() or len(value.strip())>60: raise ValueError('Bitte einen Namen eintragen.')
    return value.strip()


def new_circle(payload,person,people,links,names):
    room=_room('c-'+secrets.token_hex(8),'circle',[],name=_name(payload.get('name','')),roster={},asked=[],told={},gone=False)
    _invite(room,{**payload,'people':[person,*payload.get('people',[])]},person,people,links,names); return room


def edit_circle(room,payload,person,people,links,names):
    """Only the home that started a circle changes its name and its people."""
    if room['kind']!='circle' or room['link']: raise ValueError('Das ändert der Haushalt, der die Gruppe angelegt hat.')
    room['name']=_name(payload.get('name',room['name'])); drop=payload.get('remove',[])
    if not isinstance(drop,list) or any(x not in room['roster'] for x in drop): raise ValueError('Person nicht gefunden.')
    for key in drop:
        x=room['roster'][key]
        if x['person']==person: raise ValueError('Person nicht gefunden.')
        _out(room,key)
    _invite(room,payload,person,people,links,names)


def _out(room,key):
    x=room['roster'][key]; x['state']='out'
    if x['person'] in room['members']:
        room['members'].remove(x['person'])
        for part in ('seen','cleared','mute'): room[part].pop(x['person'],None)


def key_of(room,person='',link='',peer=''):
    """Which entry of the roster this is, only while the person takes part."""
    return next((k for k,x in room['roster'].items() if x['state']=='in' and (x['person']==person if person else x['link']==link and x['peer']==peer and bool(link))),'')


def circle_links(room,but=''): return sorted({x['link'] for x in room['roster'].values() if x['link'] and x['state']=='in' and x['link']!=but}) if not room['link'] else [room['link']]


def circle_out(room,lid,links,names):
    """What one other home may know about a circle: the names of everybody in it."""
    there=[(k,x) for k,x in room['roster'].items() if x['state']!='out']
    if room['gone'] or not any(x['link']==lid for _,x in there): return {'t':'circle','id':room['id'],'gone':True}
    return {'t':'circle','id':room['id'],'gone':False,'name':room['name'],'roster':[{'key':k,'name':names.get(x['person'],x['name']) if x['person'] else x['name'],'home':links[lid].get('self','') if x['person'] else '' if x['link']==lid else x['home'],'state':x['state'],'to':x['peer'] if x['link']==lid else ''} for k,x in there]}


def take_circle(store,lid,message,person_of,clip,now):
    """A circle kept by another home. Returns (room, persons who are asked for the first time)."""
    rid=message.get('id'); room=store['rooms'].get(rid) if isinstance(rid,str) and re.fullmatch(r'c-[0-9a-f]{16}',rid) else None
    if room is not None and (room['kind']!='circle' or room['link']!=lid) or room is None and (not isinstance(rid,str) or not re.fullmatch(r'c-[0-9a-f]{16}',rid)): return None,[]
    rows=message.get('roster') if message.get('gone') is not True else []
    if not isinstance(rows,list) or len(rows)>MAX_CIRCLE+5: return None,[]
    roster={}; mine={}
    for x in rows:
        if not isinstance(x,dict) or not re.fullmatch(r'[0-9a-f]{16}',str(x.get('key'))) or x.get('state') not in ('asked','in') or not clip(x.get('name'),60): continue
        person=person_of(x.get('to')) if x.get('to') else ''
        roster[x['key']]={'name':clip(x['name'],60),'home':clip(x.get('home'),60),'link':'','peer':'','person':person,'state':x['state']}
        if person: mine[person]=x['state']
    if room is None:
        if not mine or len(store['rooms'])>=MAX_ROOMS: return None,[]
        room=store['rooms'][rid]=_room(rid,'circle',[],link=lid,roster={},asked=[],told={},gone=False)
    new=[p for p in mine if p not in room['members']]
    if not mine:
        # Taken out or ended: what somebody already read stays readable, an open question disappears.
        room['members']=[p for p in room['members'] if p not in room['asked']]; room['asked']=[]; room['closed']=True
        for x in room['roster'].values(): x['state']='out'
        if not room['members']: del store['rooms'][rid]
        return None,[]
    room['closed']=False; room['name']=clip(message.get('name'),60) or room['name'] or '?'
    room['roster']={**{k:{**x,'state':'out'} for k,x in list(room['roster'].items())[-40:]},**roster}
    # An answer that is still on its way counts more than an older picture.
    room['asked']=[p for p in room['asked'] if p in mine]+[p for p in new if mine[p]=='asked']; room['members']=[p for p in room['members'] if p in mine]+new
    for p in new: room['cleared'][p]=room['seen'][p]=stamp(now)
    return room,[p for p in new if mine[p]=='asked']


def answer_circle(store,room,person,yes,now):
    if room['kind']!='circle' or person not in room['asked']: raise ValueError('Gespräch nicht gefunden.')
    if yes is not True and yes is not False: raise ValueError('Ungültige Einstellung.')
    room['asked'].remove(person)
    if yes: room['cleared'][person]=room['seen'][person]=stamp(now)
    else: _leave_circle(store,room,person)


def _leave_circle(store,room,person):
    if room['link']:
        room['members'].remove(person)
        for part in ('seen','cleared','mute'): room[part].pop(person,None)
        if not room['members']: del store['rooms'][room['id']]
    else:
        key=next((k for k,x in room['roster'].items() if x['person']==person and x['state']!='out'),'')
        if key: _out(room,key)
        if not room['members']: room['gone']=True; room['rows']=[]


def find(store,rid,person,asked=False):
    room=store['rooms'].get(rid) if isinstance(rid,str) else None
    # Somebody who was asked but did not answer yet sees the question and nothing else.
    if room is not None and person in room.get('asked',()) and not asked: room=None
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


def start(store,payload,person,people,links,names=None):
    """A conversation with one person or a small group in this home, or with one person of a connected home."""
    peer=payload.get('peer'); far=payload.get('far')
    if far is not None:
        if not isinstance(far,list) or not isinstance(payload.get('people',[]),list): raise ValueError('Person nicht gefunden.')
        if len(far)==1 and not payload.get('people') and isinstance(far[0],dict): return start(store,{'link':far[0].get('link'),'peer':far[0].get('peer')},person,people,links,names)
    if far:
        room=new_circle(payload,person,people,links,names or {})
    elif peer is not None:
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
            room=_room('g-'+secrets.token_hex(8),'group',[person,*to],name=_name(payload.get('name','')))
    if len(store['rooms'])>=MAX_ROOMS: raise ValueError('Zu viele Gespräche.')
    store['rooms'][room['id']]=room; return room


def busy(room,who,now):
    edge=stamp(now-timedelta(minutes=10)); return sum(x['from']==who and x['at']>edge for x in room['rows'])>=PER_TEN


def _trim(room): room['rows']=sorted(room['rows'],key=lambda x:x['at'])[-MAX_ROWS:]


def send(room,person,name,value,reply,now,media=None):
    """Adds one message of this home. Rooms with another home start as waiting."""
    if room.get('closed'): raise ValueError('Dieses Gespräch ist beendet.')
    if busy(room,person,now): raise ValueError('Das waren viele Nachrichten auf einmal. Bitte warte ein paar Minuten.')
    if reply: row_of(room,reply,person)
    at=stamp(now)
    if room['rows'] and at<=room['rows'][-1]['at']: at=stamp(datetime.fromisoformat(room['rows'][-1]['at'])+timedelta(milliseconds=1))
    left=circle_links(room) if room['kind']=='circle' else [room['link']] if room['link'] else []
    row={'id':secrets.token_hex(12),'at':at,'from':person,'name':name,'text':'' if media and value in ('',None) else text(value),'reply':reply or '','re':{},'gone':False,'state':'wait' if left else '','left':left,**({'media':{**media,'have':True}} if media else {})}
    room['rows'].append(row); room['seen'][person]=at; _trim(room); return row


def again(room,rid,person):
    """Tries once more to deliver what did not arrive in time."""
    row=row_of(room,rid,person)
    if row['from']!=person or row['gone'] or row['state']!='failed': raise ValueError('Nachricht nicht gefunden.')
    row['left']=circle_links(room) if room['kind']=='circle' else [room['link']] if room['link'] else []
    row['state']='wait' if row['left'] else 'sent'; return row


def receive(room,message,sender,name,skew,now):
    """A message from a connected home. sender is the member there, already checked by the caller."""
    rid=message.get('id')
    if not isinstance(rid,str) or not re.fullmatch(r'[0-9a-f]{24}',rid) or any(x['id']==rid for x in room['rows']) or busy(room,'~'+sender,now): return None
    try: sent=datetime.fromisoformat(message['at'])-timedelta(seconds=skew)
    except (TypeError,ValueError,KeyError): sent=now
    if sent.tzinfo is None: sent=now
    media=described(message.get('media'))
    if message.get('media') and media is None: raise ValueError('invalid')
    reply=message.get('reply') if any(x['id']==message.get('reply') for x in room['rows']) else ''
    # Written during an outage: it keeps its time, but never lands in the future or among read messages.
    at=min(max(stamp(sent),stamp(now-timedelta(days=FAIL_DAYS))),stamp(now)); newest=max(room['seen'].values(),default='')
    row={'id':rid,'at':max(at,stamp(datetime.fromisoformat(newest)+timedelta(milliseconds=1))) if newest and at<=newest else at,'sent':stamp(sent) if stamp(sent)<at or newest and at<=newest else '','from':'~'+sender,'name':name,'text':'' if media and not message.get('text') else text(message.get('text')),'reply':reply or '','re':{},'gone':False,'state':'',**({'media':{**media,'have':False}} if media else {})}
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
    _blank(row); return row


def _blank(row): row.update(text='',gone=True,re={}); row.pop('media',None)


def files(store): return {x['media']['id'] for room in store['rooms'].values() for x in room['rows'] if x.get('media')}


def clear(room,person,mine):
    """Clears the conversation for this person. With mine, own messages also vanish for everybody."""
    gone=[]
    if mine:
        for row in room['rows']:
            if row['from']==person and not row['gone']: _blank(row); gone.append(row['id'])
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
    if room['kind']=='circle': _leave_circle(store,room,person); return
    if room['kind'] not in ('group','direct','pair'): raise ValueError('Dieses Gespräch gehört zum Haushalt.')
    room['members'].remove(person)
    for key in ('seen','cleared','mute'): room[key].pop(person,None)
    if not room['members']: del store['rooms'][room['id']]


def mark(store,rid,state,lid=''):
    """delivered or failed, for a message that went to other homes. It counts once every home has it."""
    for room in store['rooms'].values():
        for row in room['rows']:
            if row['id']==rid and row['state']=='wait':
                left=[x for x in row.get('left',[]) if lid and x!=lid]; row['left']=left
                if state=='failed': row['lost']=True
                if not left: row['state']='failed' if row.pop('lost',False) else 'sent'; row.pop('left',None)
                return True
    return False


def who(room,key,names,peers,fallback=''):
    """The name behind a sender: somebody here, somebody in the connected home, or in a circle."""
    if not key.startswith('~'): return names.get(key,fallback)
    if room['kind']=='circle': return room['roster'].get(key[1:],{}).get('name') or fallback
    return peers.get(room['link'],{}).get(key[1:],fallback)


def shown_media(row): return {k:row['media'][k] for k in ('id','kind','w','h','secs','have')} if row.get('media') else None


def title(room,person,names,homes,peers):
    if room['kind'] in ('home','group','circle'): return room['name']
    if room['kind']=='link': return homes.get(room['link'],'')
    if room['kind']=='pair': return peers.get(room['link'],{}).get(room['peer'],'')
    return next((names[x] for x in room['both'] if x!=person and x in names),'')


def rows_view(store,room,person,names,peers,limit=60,before=''):
    cleared=room['cleared'].get(person,''); all_rows=[x for x in room['rows'] if x['at']>cleared and (not before or x['at']<before)]; shown=all_rows[-limit:]
    by={x['id']:x for x in room['rows']}; open_readers={p for p in room['members'] if p!=person and prefs(store,p)['receipts']}
    known=lambda key,fallback='':who(room,key,names,peers,fallback)
    out=[]
    for x in shown:
        mine=x['from']==person; quote=by.get(x['reply'])
        readers=[names[p] for p in room['members'] if p in open_readers and p in names and room['seen'].get(p,'')>=x['at']]+[n for mid,at in room['peer_seen'].items() if at>=x['at'] and (n:=known('~'+mid))] if mine else []
        out.append({'id':x['id'],'at':x['at'],'sent':x.get('sent',''),'mine':mine,'far':x['from'].startswith('~'),'person':'' if x['from'].startswith('~') else x['from'],'name':known(x['from'],x['name']),'text':x['text'],'media':shown_media(x),'gone':x['gone'],'state':x['state'],'read':readers,
            're':[{'emoji':e,'mine':k==person,'name':known(k)} for k,e in x['re'].items()],'reply':{'id':quote['id'],'name':known(quote['from'],quote['name']),'text':'' if quote['at']<=cleared else quote['text'][:140],'media':'' if quote['at']<=cleared or not quote.get('media') else quote['media']['kind'],'gone':quote['gone'] or quote['at']<=cleared} if quote else None})
    return {'rows':out,'more':len(all_rows)>len(shown)}


def overview(store,person,names,homes,peers,now):
    out=[]
    for room in store['rooms'].values():
        if person not in room['members']: continue
        asked=person in room.get('asked',()); circle=[x for x in room['roster'].values() if x['state']!='out'] if room['kind']=='circle' else []
        rows=[] if asked else [x for x in room['rows'] if x['at']>room['cleared'].get(person,'')]; last=rows[-1] if rows else None
        out.append({'id':room['id'],'kind':room['kind'],'title':title(room,person,names,homes,peers),'home':homes.get(room['link'],''),'link':room['link'],'closed':room.get('closed') is True,'keep':room['keep'],'muted':muted(room,person,now),'unread':1 if asked else unread(room,person),'asked':asked,
            **({'circle':[{'key':k,'name':x['name'],'home':x['home'],'state':x['state'],'mine':x['person']==person,'ref':'' if room['link'] else x['person'] or x['link']+':'+x['peer']} for k,x in room['roster'].items() if x['state']!='out'],'keeper':not room['link']} if room['kind']=='circle' else {}),
            'people':[p for p in room['members']],'names':[x['name'] for x in circle] if room['kind']=='circle' else [names[p] for p in room['members'] if p in names]+([x for x in peers.get(room['link'],{}).values()] if room['kind']=='link' else []),
            'last':{'at':last['at'],'text':last['text'][:120],'media':last['media']['kind'] if last.get('media') else '','gone':last['gone'],'mine':last['from']==person,'name':who(room,last['from'],names,peers,last['name'])} if last else None})
    return sorted(out,key=lambda x:x['last']['at'] if x['last'] else '',reverse=True)


def search(store,person,query,names,homes,peers):
    if not isinstance(query,str) or not 2<=len(query.strip())<=60: raise ValueError('Bitte mindestens zwei Zeichen eingeben.')
    word=query.strip().casefold(); out=[]
    for room in store['rooms'].values():
        if person not in room['members'] or person in room.get('asked',()): continue
        for x in room['rows']:
            if not x['gone'] and x['at']>room['cleared'].get(person,'') and word in x['text'].casefold():
                out.append({'room':room['id'],'kind':room['kind'],'title':title(room,person,names,homes,peers),'id':x['id'],'at':x['at'],'name':who(room,x['from'],names,peers,x['name']),'text':x['text'][:200]})
    return sorted(out,key=lambda x:x['at'],reverse=True)[:50]


def push_rows(store,room,row,names,peers,now,services,quiet):
    """Who hears of this message now. Nobody in quiet hours, nobody who muted the conversation."""
    out=[]; used=set()
    for person in room['members']:
        service=services.get(person); wish=prefs(store,person)['push']
        if not service or person in room.get('asked',()) or service in used or person==row['from'] or wish=='off' or muted(room,person,now) or quiet(person): continue
        used.add(service); out.append({'to':person,'service':service,'text':row['text'][:180] if wish=='text' else ''})
    return out


def waiting_for(store,person,now,names,peers,homes,hours=24):
    """For the display beside the bed: what this person has not answered or read yet, newest last."""
    out=[]; edge=stamp(now-timedelta(hours=hours))
    for room in store['rooms'].values():
        if person not in room['members'] or person in room.get('asked',()): continue
        for x in room['rows']:
            if x['from']!=person and not x['gone'] and x['at']>max(edge,room['seen'].get(person,''),room['cleared'].get(person,'')):
                out.append({'room':room['id'],'id':x['id'],'at':x['at'],'name':who(room,x['from'],names,peers,x['name']),'home':room['name'] if room['kind']=='circle' else homes.get(room['link'],''),'text':x['text'][:600],'media':shown_media(x)})
    return sorted(out,key=lambda x:x['at'])[-5:]
