"""Connected households: who is connected, who shares what with whom, and what the others shared.

This file holds only rules on plain data. Keys and sessions are in link_crypto.py, the lines
between the homes in link_service.py. The store is private: it never enters the household
snapshot, the backup file, AI requests or diagnostics.

Nothing is shared by itself. Every share names one area, the people on the other side who may see
it, and belongs to the account that made it. Everything that arrives is treated as untrusted.
"""
from copy import deepcopy
from datetime import datetime,timedelta,timezone
import hashlib
import ipaddress
import json
import re
import secrets
from urllib.parse import urlsplit
from uuid import uuid4
from . import care,link_crypto as crypto,link_items,link_lists,stays

KINDS=('care','help','calendar')
MAX_LINKS=10
MAX_SHARES=60
MAX_PEOPLE=30
MAX_OUTBOX=2000
KEEP_MINUTES=60*24*365*5
INVITE_MINUTES=15
INVITE_TRIES=5
PENDING_HOURS=48
FAREWELL_DAYS=30
STALE_MINUTES=5
LOST_HOURS=2
REVIEW_DAYS=182
HELP_MINUTES=30
HELP_AGAIN=5
HELP_SECONDS=20
NUDGE_MINUTES=60
OPEN_AFTER=(0,15,30,60,120,240)
HELP_ACTION='ALLTAGSHUB_FAR_'
ANSWERS=('coming','calling')
TELL={'open':60,'skipped':True,'taken':False,'lost':True,'low':True}
CAPS=('care','help','calendar','chat','stay','list','media','circle')


def initial(): return {'schema':1,'links':{},'calls':{},'notes':[]}


def valid(store): return isinstance(store,dict) and store.get('schema')==1 and isinstance(store.get('links'),dict) and isinstance(store.get('calls'),dict) and isinstance(store.get('notes'),list)


def _text(value,limit,required=False):
    if not isinstance(value,str) or len(value.strip())>limit or required and not value.strip(): raise ValueError('Bitte Text prüfen.')
    return value.strip()


def _flag(value):
    if type(value) is not bool: raise ValueError('Ungültige Einstellung.')
    return value


def clip(value,limit): return ' '.join(value.split())[:limit] if isinstance(value,str) else ''


def ident(value): return value if isinstance(value,str) and re.fullmatch(r'[0-9a-f]{8,64}',value) else ''


def utc(value): return value.astimezone(timezone.utc)


def stamp(value): return utc(value).isoformat(timespec='seconds')


def moment(value):
    """An instant from the other side, or None."""
    try: found=datetime.fromisoformat(value)
    except (TypeError,ValueError): return None
    return utc(found) if found.tzinfo else None


# ---- address ---------------------------------------------------------------------------------

def clean_url(value,private=False):
    """Only the address of the other Home Assistant, never a path, an account or a query."""
    text=value.strip() if isinstance(value,str) else ''
    if not text or len(text)>300 or any(c.isspace() or ord(c)<32 for c in text) or '\\' in text: raise ValueError('Bitte die Adresse prüfen.')
    if '://' not in text: text='https://'+text
    parts=urlsplit(text)
    try: host,port=(parts.hostname or '').encode('idna').decode().lower(),parts.port
    except (ValueError,UnicodeError): raise ValueError('Bitte die Adresse prüfen.') from None
    if not host or parts.username is not None or parts.password is not None or parts.scheme not in ('https','http'): raise ValueError('Bitte die Adresse prüfen.')
    if parts.scheme=='http' and not private: raise ValueError('Die Adresse muss mit https:// beginnen.')
    if ':' in host: host='['+host+']'
    elif not re.fullmatch(r'[a-z0-9_-]+(?:\.[a-z0-9_-]+)*',host): raise ValueError('Bitte die Adresse prüfen.')
    return parts.scheme+'://'+host+(f':{port}' if port and port!={'https':443,'http':80}[parts.scheme] else '')


def address_ok(value,private):
    """Where a line may lead. Never to this machine itself, and into a home network only when confirmed."""
    try: ip=ipaddress.ip_address(value)
    except ValueError: return False
    ip=getattr(ip,'ipv4_mapped',None) or ip
    if ip.is_loopback or ip.is_link_local or ip.is_multicast or ip.is_unspecified: return False
    if ip.is_global: return True
    return private and (ip.is_private or ip in ipaddress.ip_network('100.64.0.0/10') if ip.version==4 else private and ip.is_private)


# ---- invitation and pairing ------------------------------------------------------------------

class Invites:
    """Open invitations of this home. Only in memory: a restart ends them."""
    def __init__(self): self.rows=[]
    def live(self,now):
        self.rows=[x for x in self.rows if x['until']>now and x['fails']<INVITE_TRIES]
        return self.rows
    def make(self,now,name,url):
        self.live(now); self.rows=self.rows[-2:]
        private,public=crypto.new_key(); code=crypto.new_code()
        row={'id':uuid4().hex,'code':code,'key':crypto.code_key(code),'private':private,'public':public,'name':name,'url':url,'until':now+timedelta(minutes=INVITE_MINUTES),'fails':0}
        self.rows.append(row); return row
    def drop(self,rid): self.rows=[x for x in self.rows if x['id']!=rid]
    def match(self,request,now):
        """The invitation this request belongs to. A wrong code counts against every open one."""
        rows=self.live(now)
        found=next((x for x in rows if crypto.check_join(x['key'],request)),None)
        if found is None:
            for row in rows: row['fails']+=1
            return None
        # Used up, also when the answer is lost on the way.
        self.drop(found['id']); return found


def connected(store): return [x for x in store['links'].values() if x['state']!='ended']


FAREWELL=('id','role','url','private','key','peer','created','ended')


def _blank(): return {'number':'','self_name':'','name':'','peer_name':'','me_ok':False,'peer_ok':False,'members':{},'peers':[],'shares':{},'inbox':{},'got':0,'sent':0,'outbox':[],'seen':[],'nudges':[],'stays':{},'lists':{},'log':[],'last':'','lost_told':'','info':{}}


def add_link(store,role,url,private_net,private,peer,name,peer_name,now):
    """role: "host" waits to be dialled, "guest" dials."""
    if len(connected(store))>=MAX_LINKS: raise ValueError('Es sind schon zu viele Haushalte verbunden.')
    own=crypto.public_of(private); lid=crypto.link_id(own,peer)
    store['links'][lid]={**_blank(),'id':lid,'role':role,'url':url,'private':private_net is True,'key':private,'peer':peer,'number':crypto.compare_number(own,peer),
        'self_name':name,'peer_name':clip(peer_name,60) or 'Alltagshub','state':'pending','created':stamp(now),'ended':''}
    return store['links'][lid]


def title(link): return link['name'] or link['peer_name']


def find(store,lid,states=('active','pending')):
    link=store['links'].get(lid) if isinstance(lid,str) else None
    if link is None or link['state'] not in states: raise ValueError('Verbindung nicht gefunden.')
    return link


def settle(link):
    if link['state']=='pending' and link['me_ok'] and link['peer_ok']: link['state']='active'


def end(store,link,now):
    """Ends at once, without asking the other side. What came from there is gone here at once.

    Only what is needed to say goodbye stays for a while, so that the other home hears of it when it
    is back online: the key, the address and two dates. No name, no list, no plan.
    """
    link['ended']=stamp(now); _strip(link)
    store['calls']={k:v for k,v in store['calls'].items() if v['link']!=link['id']}


def _strip(link):
    bare={**_blank(),**{k:link[k] for k in FAREWELL},'state':'ended'}
    if link!=bare: link.clear(); link.update(bare)


def tidy_ended(store,now):
    """Runs at every start and every minute, also while connected households are switched off.

    Ended connections keep nothing but the goodbye, whichever version ended them, and go after a while.
    """
    for lid,link in list(store['links'].items()):
        old=moment(link['ended'] or link['created'])
        if link['state']=='ended':
            _strip(link)
            if utc(now)-old>timedelta(days=FAREWELL_DAYS): del store['links'][lid]
        elif link['state']=='pending' and utc(now)-old>timedelta(hours=PENDING_HOURS): del store['links'][lid]
        else:
            for part in ('stays','lists'): link[part]={k:x for k,x in link[part].items() if not stays.forgotten(x,now)}


def forget(store,link,now,note=True):
    """The other side ended it."""
    if note and link['state']!='ended': store['notes']=[*store['notes'][-9:],{'id':uuid4().hex,'at':stamp(now),'name':title(link)}]
    store['calls']={k:v for k,v in store['calls'].items() if v['link']!=link['id']}
    store['links'].pop(link['id'],None)


# ---- people ----------------------------------------------------------------------------------

def may_decide(person,own,adults): 
    """People with their own adult account decide for themselves. For children and people without an
    account, for example a grandparent who only uses the display, an adult of the household decides."""
    return bool(person) and (person==own or person not in adults)


def join(link,person,own,adults,names):
    """Starts from nothing, also for somebody who took part before: with a new id, so that no old share fits."""
    if person not in names or not may_decide(person,own,adults): raise ValueError('Das entscheidet jede Person selbst.')
    if len(link['members'])>=MAX_PEOPLE: raise ValueError('Zu viele Personen.')
    link['members'].setdefault(person,{'id':secrets.token_hex(8),'child':person not in adults})


def _given_up(link,person): return [s for s in link['shares'].values() if person in (s.get('by'),s['person'])]


def _alone(link,part,person): return [x for x in link[part].values() if not x['gone'] and x['mine']==[person]]


def leaving(link,person,names):
    """What ends when this person stops taking part. Shown before they decide."""
    return {'shares':[{'kind':s['kind'],'name':names.get(s['person'],'')} for s in _given_up(link,person)],
        'plans':[(x['base'] or x['next'] or {'child':''})['child'] for x in _alone(link,'stays',person)],'lists':[x['name'] for x in _alone(link,'lists',person)]}


def leave(store,link,person,name,now):
    """Ends everything this person shared here and everything they could see from there, for good."""
    mid=member_id(link,person)
    for share in _given_up(link,person): end_share(link,share,name,now)
    for part in ('stays','lists'):
        for row in _alone(link,part,person): stays.close(row,now); queue(link,part,row['id'],'',now)
        for row in link[part].values(): row['mine']=[p for p in row['mine'] if p!=person]
    link['members'].pop(person,None)
    if mid:
        for sid,row in list(link['inbox'].items()):
            row['to']=[x for x in row['to'] if x!=mid]; row['tell'].pop(mid,None); row['told']={k:v for k,v in row['told'].items() if not k.startswith(mid)}
            if not row['to']: del link['inbox'][sid]
        # What this person wrote and what is still waiting here does not go out any more.
        link['outbox']=[x for x in link['outbox'] if x['m'].get('t') in SHARED or mid not in (x['m'].get('from'),x['m'].get('by'))]
    for token,call in list(store['calls'].items()):
        if call['link']!=link['id']: continue
        call['to']=[p for p in call['to'] if p!=person]
        if not call['to']: del store['calls'][token]


def member_id(link,person): return link['members'].get(person,{}).get('id','')


def person_of(link,mid): return next((p for p,x in link['members'].items() if x['id']==mid),'') if mid else ''


def tidy_people(store,names,now):
    """People who no longer exist take their place and their shares along."""
    for link in store['links'].values():
        gone={p for p in [*link['members'],*(p for s in link['shares'].values() for p in (s.get('by'),s['person'])),*(p for part in ('stays','lists') for x in link[part].values() for p in x['mine'])] if p and p not in names}
        for person in gone: leave(store,link,person,'',now)


# ---- sharing: what leaves this home ----------------------------------------------------------

def given(link,now):
    """The shares that count at this moment. Somebody who does not take part shares nothing, whatever is stored."""
    return [s for s in link['shares'].values() if link['state']=='active' and s.get('by') in link['members'] and not is_paused(s,now)]


def is_paused(share,now): return share['paused']=='open' or bool(share['paused']) and moment(share['paused'])>utc(now)


def clean_share(payload,link,old=None):
    """The choices of one share. Who may share what is checked by the caller."""
    if not isinstance(payload,dict) or set(payload)-{'kind','person','to','options'}: raise ValueError('Ungültige Freigabe.')
    kind=payload.get('kind') if old is None else old['kind']; person=payload.get('person','') if old is None else old['person']
    if kind not in KINDS or not isinstance(person,str): raise ValueError('Ungültige Freigabe.')
    to=payload.get('to'); known={x['id'] for x in link['peers']}
    if not isinstance(to,list) or not to or len(set(map(str,to)))!=len(to) or any(x not in known for x in to): raise ValueError('Bitte mindestens eine Person auswählen, die es sehen darf.')
    raw=payload.get('options',{})
    if not isinstance(raw,dict): raise ValueError('Ungültige Freigabe.')
    if kind=='care':
        if set(raw)-{'all','ids','names','doses','stock','nudge'}: raise ValueError('Ungültige Freigabe.')
        ids=raw.get('ids',[])
        if not isinstance(ids,list) or len(ids)>200 or any(not ident(x) for x in ids): raise ValueError('Ungültige Freigabe.')
        options={'all':_flag(raw.get('all',True)),'ids':list(dict.fromkeys(ids)),'names':_flag(raw.get('names',True)),'doses':_flag(raw.get('doses',True)),'stock':_flag(raw.get('stock',False)),'nudge':_flag(raw.get('nudge',True))}
        if not options['all'] and not options['ids']: raise ValueError('Bitte mindestens ein Medikament auswählen.')
        if options['all']: options['ids']=[]
    elif kind=='calendar':
        if set(raw)-{'calendars','busy','places','days'}: raise ValueError('Ungültige Freigabe.')
        rows=raw.get('calendars',[])
        if not isinstance(rows,list) or not 1<=len(rows)<=10 or any(not isinstance(x,str) or not re.fullmatch(r'calendar\.[a-z0-9_]{1,200}',x) for x in rows): raise ValueError('Bitte mindestens einen Kalender auswählen.')
        days=raw.get('days',14)
        if days not in (7,14,28): raise ValueError('Ungültige Freigabe.')
        busy=_flag(raw.get('busy',False)); options={'calendars':list(dict.fromkeys(rows)),'busy':busy,'places':_flag(raw.get('places',False)) and not busy,'days':days}
    else:
        if raw: raise ValueError('Ungültige Freigabe.')
        options={}
    if kind!='calendar' and not person: raise ValueError('Person nicht gefunden.')
    return {'kind':kind,'person':person if kind!='calendar' else '','to':list(to),'options':options}


def _log(link,share,what,by,now): link['log']=[*link['log'][-199:],{'at':stamp(now),'owner':share['owner'],'kind':share['kind'],'person':share['person'],'what':what,'by':by,'to':[x['name'] for x in link['peers'] if x['id'] in share['to']]}]


def save_share(link,payload,rid,user_id,own,name,now):
    if link['state']!='active': raise ValueError('Verbindung nicht gefunden.')
    if not member_id(link,own): raise ValueError('Bitte mach zuerst bei dieser Verbindung mit.')
    old=own_share(link,rid,user_id) if rid else None
    fields=clean_share(payload,link,old)
    if old: old.update(fields,by=own,reviewed=stamp(now)); _log(link,old,'changed',name,now); return old
    if len(link['shares'])>=MAX_SHARES: raise ValueError('Zu viele Freigaben.')
    if any(s['owner']==user_id and s['kind']==fields['kind'] and s['person']==fields['person'] for s in link['shares'].values()): raise ValueError('Diese Freigabe gibt es schon. Du kannst sie bearbeiten.')
    share={'id':secrets.token_hex(12),'owner':user_id,'by':own,'own':own==fields['person'],**fields,'paused':'','created':stamp(now),'reviewed':stamp(now)}
    link['shares'][share['id']]=share; _log(link,share,'started',name,now); return share


def own_share(link,rid,user_id):
    share=link['shares'].get(rid) if isinstance(rid,str) else None
    if share is None or share['owner']!=user_id: raise ValueError('Freigabe nicht gefunden.')
    return share


def pause_share(link,share,until,name,now):
    if until not in ('','hour','tomorrow','open'): raise ValueError('Ungültige Einstellung.')
    share['paused']={'':'','open':'open','hour':stamp(now+timedelta(hours=1)),'tomorrow':stamp(datetime.combine(now.date()+timedelta(days=1),datetime.min.time(),now.tzinfo))}[until]
    share['reviewed']=stamp(now); _log(link,share,'paused' if until else 'resumed',name,now)


def end_share(link,share,name,now): _log(link,share,'ended',name,now); del link['shares'][share['id']]


def shared_medicines(store,share):
    """Medicines this account may pass on: its own entries, and everything about its own person."""
    opts=share['options']
    return [m for m in store['medicines'] if m['person']==share['person'] and (m['owner']==share['owner'] or share['own']) and (opts['all'] or m['id'] in opts['ids'])]


def care_state(store,share,now):
    """Yesterday to tomorrow. Tomorrow is needed so that the other side can tell "not yet" from "unknown"."""
    opts=share['options']; meds=[]; doses=[]
    for row in shared_medicines(store,share):
        left=care.days_left(row)
        meds.append({'id':row['id'],'name':row['name'] if opts['names'] else '','dose':row['dose'] if opts['names'] and opts['doses'] else '','needed':row['kind']=='needed','paused':row['paused'],
                     **({'left':left,'low':left is not None and bool(row['refill_days']) and left<=row['refill_days']} if opts['stock'] else {}),
                     **({'last':stamp(datetime.fromisoformat(care.needed_state(row,now)['last']))} if row['kind']=='needed' and care.needed_state(row,now)['last'] else {})})
        for offset in (-1,0,1):
            for slot in care.slots(row,now.date()+timedelta(days=offset)):
                doses.append({'m':row['id'],'day':slot['slot'][:10],'time':slot['time'],'due':stamp(datetime.fromisoformat(slot['slot']).replace(tzinfo=now.tzinfo)),'status':slot['status'],**({'at':stamp(datetime.fromisoformat(slot['at'])),'clock':slot['at'][11:16]} if slot.get('at') else {})})
    return {'day':now.date().isoformat(),'meds':meds[:60],'doses':sorted(doses,key=lambda x:x['due'])[:300],'nudge':opts['nudge']}


def outgoing(link,store,names,now,events=None,callers=()):
    """Everything this home currently shares over one connection, as one complete message."""
    rows=[]
    for share in link['shares'].values():
        if share.get('by') not in link['members']: continue
        to=[x for x in share['to'] if any(p['id']==x for p in link['peers'])]
        if not to: continue
        row={'id':share['id'],'kind':share['kind'],'to':to,'name':names.get(share['person'],'') if share['person'] else ''}
        if is_paused(share,now): rows.append({**row,'state':'paused','data':{}}); continue
        data=care_state(store,share,now) if share['kind']=='care' else {'ready':share['person'] in callers} if share['kind']=='help' else {'events':(events or {}).get(share['id'],[]),'known':share['id'] in (events or {})}
        rows.append({**row,'state':'ok','data':data})
    return rows


def digest(value): return hashlib.sha256(json.dumps(value,sort_keys=True,ensure_ascii=False).encode()).hexdigest()


# ---- the queue: what must arrive even after an outage ----------------------------------------

def enqueue(link,message,now,minutes):
    """Kept until the other side confirms it or it is no longer of use."""
    if link['state']!='active': return ''
    if len(link['outbox'])>=MAX_OUTBOX:
        first=next((x for x in link['outbox'] if x['m'].get('t') not in SHARED),link['outbox'][0]); link['outbox']=[x for x in link['outbox'] if x is not first]
    rid=secrets.token_hex(12); link['outbox']=[*link['outbox'],{'id':rid,'until':stamp(now+timedelta(minutes=minutes)),'m':message}]
    return rid


SHARED=('stay','list','seen')
PARTS={'stays':'stay','lists':'list'}


def queue(link,part,rid,by,now,full=False):
    """A plan or a list changed here. Only a note waits: the picture is made when it goes out, see render()."""
    kind=PARTS[part]; old=[x for x in link['outbox'] if x['m'].get('t')==kind and x['m']['id']==rid]
    link['outbox']=[x for x in link['outbox'] if x not in old]
    enqueue(link,{'t':kind,'id':rid,'by':by,'full':full or any(x['m']['full'] for x in old)},now,KEEP_MINUTES)


def queue_seen(link,part,row,now):
    """Tells the other home how far its picture was taken over. It may then forget what was deleted."""
    kind=PARTS[part]; link['outbox']=[x for x in link['outbox'] if (x['m'].get('t'),x['m'].get('of'),x['m'].get('id'))!=('seen',kind,row['id'])]
    enqueue(link,{'t':'seen','of':kind,'id':row['id'],'n':row['seen']},now,KEEP_MINUTES)


def reply(link,part,raw,again,now):
    """After a picture arrived: the own one where the other home needs it, otherwise a short confirmation when it deleted something."""
    row=link[part].get(raw['id'])
    if again: queue(link,part,raw['id'],'',now)
    elif row and not row['gone'] and any(isinstance(x,dict) and x.get('gone') is True for x in raw.get('items',{}).values()): queue_seen(link,part,row,now)


def render(link,message,now):
    """What really goes out. None when there is nothing left to tell."""
    part=next((k for k,x in PARTS.items() if x==message.get('t')),'')
    if not part: return message
    row=link[part].get(message['id'])
    if row is None: return None
    rules=stays if part=='stays' else link_lists; frm=message['by'] if person_of(link,message['by']) else next((x['id'] for x in link['members'].values()),'')
    return {'t':message['t'],{'stays':'plan','lists':'list'}[part]:rules.outgoing(row,now,message['full']),'to':list(row['to']),'from':frm}


def answered(link,message,good):
    """The other home took a plan or a list over, or could not."""
    part=next((k for k,x in PARTS.items() if x==message.get('t')),''); row=link[part].get(message['id']) if part else None
    if row: row['stuck']=not good


def take_seen(link,message):
    part=next((k for k,x in PARTS.items() if x==message.get('of')),''); row=link[part].get(message.get('id')) if part and isinstance(message.get('id'),str) else None
    # Nobody can confirm a picture that was never sent.
    if row and not row['gone'] and type(message.get('n')) is int and 0<message['n']<=row['n']: link_items.confirm(row,message['n'])


def expire(link,now):
    """Returns the messages that never arrived."""
    late=[x for x in link['outbox'] if moment(x['until'])<=utc(now)]
    if late: link['outbox']=[x for x in link['outbox'] if x not in late]
    return late


def confirm(link,ids):
    done=[x for x in link['outbox'] if x['id'] in ids]; link['outbox']=[x for x in link['outbox'] if x['id'] not in ids]
    return done


def first_time(link,rid):
    """A message that comes twice counts once."""
    if rid in link['seen']: return False
    link['seen']=[*link['seen'][-1999:],rid]; return True


# ---- receiving -------------------------------------------------------------------------------

def _clean_people(value):
    out=[]
    for x in value if isinstance(value,list) else []:
        if isinstance(x,dict) and ident(x.get('id')) and clip(x.get('name'),60) and all(y['id']!=x['id'] for y in out): out.append({'id':x['id'],'name':clip(x['name'],60),'child':x.get('child') is True})
    return out[:MAX_PEOPLE]


def take_info(link,message,now):
    there=moment(message.get('now')); skew=int((there-utc(now)).total_seconds()) if there else 0
    caps=message.get('caps')
    link['info']={'version':clip(message.get('version'),20),'zone':clip(message.get('zone'),60),'caps':[x for x in caps if isinstance(x,str) and len(x)<=20][:20] if isinstance(caps,list) else [],'skew':skew}
    link['peer_name']=clip(message.get('name'),60) or link['peer_name']; link['peer_ok']=message.get('ok') is True or link['peer_ok']
    settle(link)
    if link['state']=='active': link['peers']=_clean_people(message.get('people'))


def _clean_care(raw):
    meds=[]; doses=[]
    for x in raw.get('meds',[])[:60] if isinstance(raw.get('meds'),list) else []:
        if not isinstance(x,dict) or not ident(x.get('id')): continue
        left=x.get('left')
        meds.append({'id':x['id'],'name':clip(x.get('name'),80),'dose':clip(x.get('dose'),60),'needed':x.get('needed') is True,'paused':x.get('paused') is True,'last':stamp(moment(x['last'])) if moment(x.get('last')) else '',
                     **({'left':left if type(left) is int and 0<=left<=100000 else None,'low':x.get('low') is True} if 'left' in x else {})})
    known={x['id'] for x in meds}
    for x in raw.get('doses',[])[:300] if isinstance(raw.get('doses'),list) else []:
        if not isinstance(x,dict) or x.get('m') not in known or not moment(x.get('due')) or x.get('status') not in ('open','taken','skipped') or not re.fullmatch(r'\d\d:\d\d',str(x.get('time'))) or not re.fullmatch(r'\d{4}-\d\d-\d\d',str(x.get('day'))): continue
        doses.append({'m':x['m'],'day':x['day'],'time':x['time'],'due':stamp(moment(x['due'])),'status':x['status'],'at':stamp(moment(x['at'])) if moment(x.get('at')) else '','clock':x['clock'] if re.fullmatch(r'\d\d:\d\d',str(x.get('clock'))) else ''})
    return {'day':raw['day'] if re.fullmatch(r'\d{4}-\d\d-\d\d',str(raw.get('day'))) else '','meds':meds,'doses':doses,'nudge':raw.get('nudge') is True}


def _clean_calendar(raw):
    out=[]
    for x in raw.get('events',[])[:400] if isinstance(raw.get('events'),list) else []:
        if not isinstance(x,dict) or any(not re.fullmatch(r'\d{4}-\d\d-\d\d(?:T[0-9:.+\-Z]{5,25})?',str(x.get(k))) for k in ('start','end')): continue
        out.append({'start':x['start'],'end':x['end'],'title':clip(x.get('title'),200),'place':clip(x.get('place'),200)})
    return {'events':out,'known':raw.get('known') is True}


def take_shares(link,message,now):
    """The complete list from the other side. What is no longer in it is gone here too."""
    count=message.get('n')
    if type(count) is not int or not 0<count<2**53: raise ValueError('invalid')
    # An older picture that comes late never replaces a newer one.
    if count<=link['got']: return False
    rows=message.get('rows'); found={}
    if not isinstance(rows,list): raise ValueError('invalid')
    for row in rows[:MAX_SHARES]:
        if not isinstance(row,dict) or not ident(row.get('id')) or row.get('kind') not in KINDS or row.get('state') not in ('ok','paused') or not isinstance(row.get('data'),dict) or not isinstance(row.get('to'),list): continue
        old=link['inbox'].get(row['id'],{}); kind=row['kind']; to=[x for x in row['to'] if any(m['id']==x for m in link['members'].values())]
        # Not for anybody who takes part here: it is not even kept.
        if not to: continue
        data={} if row['state']=='paused' else _clean_care(row['data']) if kind=='care' else _clean_calendar(row['data']) if kind=='calendar' else {'ready':row['data'].get('ready') is True}
        plan=digest([[m['id'],m['name'],m['dose'],m['paused']] for m in data['meds']]+sorted({(d['m'],d['time']) for d in data['doses']})) if kind=='care' and data else old.get('plan','')
        found[row['id']]={'id':row['id'],'kind':kind,'name':clip(row.get('name'),60),'to':to,'state':row['state'],'at':stamp(now),'data':data,
            'plan':plan,'changed':stamp(now) if old.get('plan') and plan!=old['plan'] else old.get('changed',''),'tell':{k:v for k,v in old.get('tell',{}).items() if person_of(link,k)},'told':old.get('told',{})}
    link['inbox']=found; link['got']=count
    return True


def set_tell(link,sid,person,value):
    """How this person wants to hear about a shared medicine plan."""
    row=link['inbox'].get(sid) if isinstance(sid,str) else None; mid=member_id(link,person)
    if row is None or row['kind']!='care' or not mid or mid not in row['to']: raise ValueError('Freigabe nicht gefunden.')
    if not isinstance(value,dict) or set(value)!=set(TELL) or value['open'] not in OPEN_AFTER or type(value['open']) is bool or any(type(value[k]) is not bool for k in TELL if k!='open'): raise ValueError('Ungültige Einstellung.')
    row['tell'][mid]=dict(value)


def last_contact(link,online):
    """When the other home was last heard, or None while it is there. Nothing is waited for: from this
    moment on nobody here knows what happens over there."""
    return None if online else moment(link['last']) or moment(link['created'])


def offline_since(link,now,online):
    """The same for messages on the phone, which wait a few minutes: a short break is no news."""
    last=last_contact(link,online)
    return None if last is None or utc(now)-last<timedelta(minutes=STALE_MINUTES) else last


def dose_state(dose,now,down):
    """taken, skipped, next or open. Without a connection: unknown, or last when it was open before."""
    if dose['status']!='open': return dose['status']
    due=moment(dose['due'])
    if due>utc(now): return 'next'
    return 'open' if down is None else 'unknown' if due>=down else 'last'


def due_messages(store,now,online,services,quiet=lambda person:False):
    """Messages about what others shared, due this minute. Changes the store that is passed in."""
    jobs=[]
    for link in store['links'].values():
        if link['state']!='active': continue
        down=offline_since(link,now,link['id'] in online); lost=[]
        for row in link['inbox'].values():
            if row['kind']!='care' or row['state']!='ok': continue
            edge=stamp(now-timedelta(days=3)); row['told']={k:v for k,v in row['told'].items() if v>=edge}
            names={m['id']:m for m in row['data']['meds']}
            for mid in row['to']:
                person=person_of(link,mid); service=services.get(person)
                if not service: continue
                tell={**TELL,**row['tell'].get(mid,{})}; base={'to':person,'service':service,'name':row['name'],'home':title(link),'link':link['id'],'share':row['id']}
                def once(key):
                    if key in row['told']: return False
                    row['told'][key]=stamp(now); return True
                for dose in row['data']['doses']:
                    age=(utc(now)-moment(dose['due'])).total_seconds()/60
                    if not 0<=age<=24*60: continue
                    state=dose_state(dose,now,down); key=mid+dose['m']+dose['due']
                    if state in ('open','last') and tell['open'] and age>=tell['open'] and age<=tell['open']+240 and once(key+'o'): jobs.append({**base,'type':state,'time':dose['time']})
                    if state=='skipped' and tell['skipped'] and age<=12*60 and once(key+'s'): jobs.append({**base,'type':'skipped','time':dose['time']})
                    if state=='unknown' and tell['lost']: lost.append((person,service,row['name']))
                today=[d for d in row['data']['doses'] if d['day']==row['data']['day']]
                if tell['taken'] and today and all(d['status']=='taken' for d in today) and once(mid+row['data']['day']+'t'): jobs.append({**base,'type':'taken','time':''})
                low=[m for m in names.values() if m.get('low')]
                if low and tell['low'] and once(mid+'low'+','.join(sorted(m['id'] for m in low))): jobs.append({**base,'type':'low','time':''})
                if not low:
                    for key in [k for k in row['told'] if k.startswith(mid+'low')]: del row['told'][key]
                else:
                    for key in [k for k in row['told'] if k.startswith(mid+'low')]: row['told'][key]=stamp(now)
        # One message per outage, and only when a dose fell into it.
        if down is None: link['lost_told']=''
        elif lost and not link['lost_told'] and utc(now)-down>=timedelta(hours=LOST_HOURS):
            link['lost_told']=stamp(now); done=set()
            for person,service,name in lost:
                if service not in done: done.add(service); jobs.append({'to':person,'service':service,'name':name,'home':title(link),'link':link['id'],'share':'','type':'lost','time':''})
    return jobs


def wording(job,lang,tx):
    """No medicine is ever named on the lock screen, only the person."""
    who=job['name'] or job['home']
    if job['type']=='open': return who,tx(lang,'Einnahme noch offen, geplant um ','Dose still open, planned for ')+job['time']
    if job['type']=='last': return who,tx(lang,'Keine Verbindung. Die Einnahme war zuletzt noch offen, geplant um ','No connection. The dose was last seen open, planned for ')+job['time']
    if job['type']=='skipped': return who,tx(lang,'Einnahme ausgelassen, geplant um ','Dose skipped, planned for ')+job['time']
    if job['type']=='taken': return who,tx(lang,'Für heute ist alles genommen.','Everything has been taken today.')
    if job['type']=='low': return who,tx(lang,'Ein Medikament geht zur Neige.','A medicine is running low.')
    return job['home'],tx(lang,'Keine Verbindung. Ob alles genommen wurde, ist gerade nicht bekannt.','No connection. Whether everything was taken is currently unknown.')


# ---- a friendly reminder on the other side ---------------------------------------------------

def nudge(link,sid,person,name,now):
    """Asks the other home to remind once. Nothing can be ticked off from here."""
    row=link['inbox'].get(sid) if isinstance(sid,str) else None; mid=member_id(link,person)
    if row is None or row['kind']!='care' or row['state']!='ok' or not mid or mid not in row['to'] or not row['data']['nudge']: raise ValueError('Freigabe nicht gefunden.')
    last=moment(row.get('nudged',''))
    if last and utc(now)-last<timedelta(minutes=5): raise ValueError('Du hast gerade erst erinnert. Bitte warte ein paar Minuten.')
    if not any(dose_state(d,now,None)=='open' for d in row['data']['doses']): raise ValueError('Gerade ist nichts offen.')
    row['nudged']=stamp(now); enqueue(link,{'t':'nudge','share':sid,'by':mid,'name':name},now,NUDGE_MINUTES)


def take_nudge(link,message,now):
    share=link['shares'].get(message.get('share')) if isinstance(message.get('share'),str) else None
    name=next((x['name'] for x in link['peers'] if x['id']==message.get('by')),'')
    if share not in given(link,now) or share['kind']!='care' or not share['options']['nudge'] or not name or message['by'] not in share['to']: return None
    link['nudges']=[x for x in link['nudges'] if moment(x['at'])>utc(now)-timedelta(minutes=NUDGE_MINUTES) and x['person']!=share['person']][-20:]+[{'person':share['person'],'name':name,'at':stamp(now)}]
    return {'person':share['person'],'name':name}


def nudges_for(store,person,now): return [{'name':x['name'],'at':x['at']} for link in store['links'].values() for x in link['nudges'] if x['person']==person and moment(x['at'])>utc(now)-timedelta(minutes=NUDGE_MINUTES)]


# ---- call for help ---------------------------------------------------------------------------

def help_links(store,person,now):
    """Every connection that gets a call for help from this person."""
    return [(link,share) for link in store['links'].values() for share in given(link,now) if share['kind']=='help' and share['person']==person]


def send_help(store,person,token,name,now):
    """Token names this call on both sides. Returns the homes it goes to."""
    out=[]
    for link,share in help_links(store,person,now):
        enqueue(link,{'t':'help','share':share['id'],'call':token,'name':name,'at':stamp(now)},now,HELP_MINUTES); out.append({'link':link['id'],'name':title(link),'state':'wait','to':[]})
    return out


def tell_help(store,person,token,now,**fields):
    for link,share in help_links(store,person,now): enqueue(link,{'t':'help_state','call':token,**fields},now,HELP_MINUTES)


def take_help(store,link,message,now):
    """A call from the other home. Returns the call when someone here has to hear of it."""
    share=link['inbox'].get(message.get('share')) if isinstance(message.get('share'),str) else None; token=ident(message.get('call')); at=moment(message.get('at'))
    if not token or at is None: return None
    if share is None or share['kind']!='help' or share['state']!='ok': return None
    # Measured with the clock of this home as well, because the other one may be wrong.
    at=min(max(at-timedelta(seconds=link['info'].get('skew',0)),utc(now)-timedelta(minutes=HELP_MINUTES)),utc(now))
    store['calls']={k:v for k,v in store['calls'].items() if moment(v['at'])>utc(now)-timedelta(days=1)}
    if token in store['calls'] or len(store['calls'])>=50: return None
    call={'id':token,'link':link['id'],'name':share['name'] or clip(message.get('name'),60),'to':[p for x in share['to'] if (p:=person_of(link,x))],'at':stamp(at),'got':stamp(now),'token':secrets.token_hex(12),'coming':'','kind':'','over':False,'again':False}
    store['calls'][token]=call; return call


def call_active(call,now): return not call['over'] and moment(call['at'])>utc(now)-timedelta(minutes=HELP_MINUTES)


def answer_far(store,token,kind,person,name,now):
    """Someone here answers. The first answer counts and goes to the other home."""
    call=next((x for x in store['calls'].values() if secrets.compare_digest(x['token'],token)),None) if isinstance(token,str) and re.fullmatch(r'[0-9a-f]{24}',token) else None
    if call is None or kind not in ANSWERS or person not in call['to'] or not call_active(call,now): return None
    if not call['coming']:
        call.update(coming=clip(name,60),kind=kind)
        link=store['links'].get(call['link'])
        if link: enqueue(link,{'t':'help_answer','call':call['id'],'name':call['coming'],'kind':kind},now,HELP_MINUTES)
    return call


def take_help_state(store,link,message):
    call=store['calls'].get(message.get('call')) if isinstance(message.get('call'),str) else None
    if call is None or call['link']!=link['id']: return None
    if message.get('over') is True: call['over']=True
    if clip(message.get('coming'),60) and not call['coming']: call.update(coming=clip(message['coming'],60),kind='coming' if message.get('kind')!='calling' else 'calling')
    return call


def repeats(store,now):
    """Nobody answered within five minutes: ring once more."""
    out=[]
    for call in store['calls'].values():
        if call_active(call,now) and not call['coming'] and not call['again'] and moment(call['got'])<=utc(now)-timedelta(minutes=HELP_AGAIN): call['again']=True; out.append(dict(call))
    return out


# ---- what a person sees ----------------------------------------------------------------------

def share_view(link,share,names,now): return {**{k:deepcopy(share[k]) for k in ('id','kind','person','to','options','created')},'name':names.get(share['person'],''),'paused':share['paused'] if is_paused(share,now) else '','review':moment(share['reviewed'])<utc(now)-timedelta(days=REVIEW_DAYS)}


def inbox_view(link,row,mid,now,down):
    out={'id':row['id'],'kind':row['kind'],'name':row['name'],'state':row['state'],'at':row['at']}
    if row['state']=='paused' or not row['data']: return {**out,'state':'paused'}
    if row['kind']=='care':
        data=row['data']; changed=moment(row['changed'])
        out.update(day=data['day'],nudge=data['nudge'],nudged=row.get('nudged',''),tell={**TELL,**row['tell'].get(mid,{})},meds=deepcopy(data['meds']),doses=[{**d,'state':dose_state(d,now,down)} for d in data['doses']],plan_changed=bool(changed and utc(now)-changed<timedelta(days=2)))
    else: out.update(deepcopy(row['data']))
    return out


def view(store,link,user_id,person,adults,names,now,online,admin):
    """One connection as this account may see it. Without taking part that is the connection and nothing in it."""
    mid=member_id(link,person); down=last_contact(link,online); active=link['state']=='active'; waiting={x['m']['id'] for x in link['outbox'] if x['m'].get('t') in ('stay','list')}
    return {'id':link['id'],'name':title(link),'own_name':link['name'],'peer_name':link['peer_name'],'state':link['state'],'me_ok':link['me_ok'],'peer_ok':link['peer_ok'],'online':online,'since':stamp(down) if down else '','last':link['last'],
        'skew':abs(link['info'].get('skew',0))>120,'version':link['info'].get('version',''),'peers':[dict(x) for x in link['peers']] if active else [],'joined':bool(mid),
        'members':[{'person':p,'name':names[p],'child':x['child'],'mine':may_decide(p,person,adults),'ends':leaving(link,p,names) if may_decide(p,person,adults) else None} for p,x in link['members'].items() if p in names],
        'shares':[share_view(link,s,names,now) for s in link['shares'].values() if mid and s['owner']==user_id],
        # Everybody may know that something is shared about them, whoever set it up.
        'about':sorted({s['kind'] for s in link['shares'].values() if mid and s['person']==person and s['owner']!=user_id}),
        'inbox':[inbox_view(link,x,mid,now,down) for x in link['inbox'].values() if mid and mid in x['to']],
        'log':[{k:x[k] for k in ('at','kind','what','by','to')}|{'name':names.get(x['person'],'')} for x in reversed(link['log']) if mid and x['owner']==user_id][:50],
        'stays':[stays.view(plan,link['role'],now)|{'waiting':plan['id'] in waiting} for plan in link['stays'].values() if mid and stays.may_see(plan,person)],
        'lists':[link_lists.view(x,link['role'])|{'waiting':x['id'] in waiting} for x in link['lists'].values() if mid and link_lists.may_see(x,person)],
        'calls':[call_view(x,now) for x in store['calls'].values() if mid and x['link']==link['id'] and person in x['to'] and call_active(x,now)],
        **({'number':link['number'][:3]+' '+link['number'][3:],'url':link['url'] if link['role']=='guest' else '','dials':link['role']=='guest','private':link['private']} if admin else {})}


def call_view(call,now): return {'id':call['id'],'token':call['token'],'name':call['name'],'at':call['at'],'coming':call['coming'],'kind':call['kind'],'late':moment(call['got'])-moment(call['at'])>timedelta(minutes=2)}


def shared_about(store,person,now):
    """For the display beside the bed: which homes see something about this person."""
    return sorted({title(link) for link in store['links'].values() for s in given(link,now) if s['person']==person})
