"""The lines between connected households, and what happens when something arrives.

One home is reachable from outside and waits. The other one dials out and keeps the line open, so
it needs no open port. Both ends encrypt with their own keys on top of HTTPS. The rules live in
links.py, messages.py, stays.py and link_lists.py; this file only moves data and talks to Home Assistant.
"""
import asyncio
import base64
from contextlib import suppress
from copy import deepcopy
from datetime import datetime,time,timedelta
import io
import json
import logging
import random
import socket
from time import monotonic
from uuid import uuid4

from aiohttp import ClientError,ClientSession,ClientTimeout,DummyCookieJar,TCPConnector,WSMsgType,web
import voluptuous as vol
from homeassistant.auth.permissions.const import POLICY_READ
from homeassistant.components import websocket_api
from homeassistant.components.http import HomeAssistantView
from homeassistant.core import callback
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers.dispatcher import async_dispatcher_connect,async_dispatcher_send
from homeassistant.helpers.event import async_track_state_change_event
from homeassistant.helpers.network import NoURLAvailableError,get_url
from homeassistant.util import dt as dt_util

from . import (DOMAIN,authorize,care_push,care_services,identified_events,linked_person,people_names,person_languages,share_people,
    access_policy as policy,calendar_privacy as privacy,care,link_crypto as crypto,link_lists,links,message_media as media,messages,stays)
from .entity import CARE_SIGNAL
from .planner import clean_reminder,preferences,quiet_at
from .push_texts import tx

_LOGGER=logging.getLogger(__name__)
PATH='/api/haushalt_planer/link'
VERSION='0.91.0-beta.13'
WAITS=(5,15,60,300)
MAX_GUESTS=20
HELLO_SECONDS=10
HEARD_SECONDS=100
PER_MINUTE=400
PAIR_TRIES=20
CALENDAR_SECONDS=900


def qr_png(text):
    import qrcode
    qr=qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_M,box_size=6,border=4); qr.add_data(text); qr.make(fit=True)
    out=io.BytesIO(); qr.make_image(fill_color='black',back_color='white').save(out,format='PNG')
    return base64.b64encode(out.getvalue()).decode('ascii')


def client(private):
    """A session that can only reach allowed addresses, whatever a name or a redirect points to."""
    def guarded(info):
        family,kind,proto,_,address=info
        if not links.address_ok(address[0],private): raise OSError('Address not allowed')
        return socket.socket(family,kind,proto)
    return ClientSession(connector=TCPConnector(socket_factory=guarded,use_dns_cache=False,limit=2),cookie_jar=DummyCookieJar(),trust_env=False,timeout=ClientTimeout(total=20))


class Line:
    """One open connection to one home."""
    def __init__(self,lid,ws,session): self.lid,self.ws,self.session=lid,ws,session; self.lock=asyncio.Lock(); self.shares=''; self.info=''; self.queued=set(); self.introduced=self.greeted=False; self.count=0; self.minute=0; self.parts={}; self.fetching=False; self.flushing=asyncio.Lock()
    async def send(self,message):
        async with self.lock:
            if not self.ws.closed: await self.ws.send_bytes(self.session.seal(message))
    def busy(self):
        now=int(monotonic()//60)
        if now!=self.minute: self.minute,self.count=now,0
        self.count+=1; return self.count>PER_MINUTE


class LinkService:
    def __init__(self,hass,rt):
        self.hass,self.rt=hass,rt; self.lines={}; self.dialers={}; self.wake={}; self.invites=links.Invites(); self.listeners={}; self.guests=0
        self.tries=[]; self.events={}; self.events_at={}; self.errors={}; self.heard={}; self.stop_buttons=None; self.watched=(); self.closed=False; self.open=set(); self.files=None

    # ---- basics --------------------------------------------------------------------------------
    @property
    def store(self): return self.rt['links']
    @property
    def chat(self): return self.rt['messages']
    def enabled(self): return not self.closed and self.hass.data.get(DOMAIN) is self.rt and preferences(self.rt['data'])['connected_enabled']
    def online(self): return {k for k,x in self.lines.items() if x.greeted}
    def fresh(self):
        """Homes that were really heard just now. A line that broke without a word looks open for a while."""
        edge=dt_util.utcnow()-timedelta(seconds=HEARD_SECONDS); return {k for k in self.online() if self.heard.get(k,edge)>edge}
    def contact(self,link):
        """The connection with the moment the other home was last heard, newer than what is written down."""
        heard=self.heard.get(link['id']); return link if heard is None or link['last'] and links.moment(link['last'])>=heard.replace(microsecond=0) else {**link,'last':links.stamp(heard)}
    def names(self): return people_names(self.rt['data'])
    def spawn(self,coro,name):
        task=self.hass.async_create_background_task(coro,name); self.open.add(task); task.add_done_callback(self.open.discard); return task

    def changed(self):
        for fn in list(self.listeners.values()):
            with suppress(Exception): fn()

    async def commit(self,store=None,chat=None):
        """Saves what differs. The caller holds the lock."""
        if store is not None and store!=self.store: await self.rt['links_store'].async_save(store); self.rt['links']=store
        if chat is not None and chat!=self.chat:
            old=messages.files(self.chat)-messages.files(chat); await self.rt['messages_store'].async_save(chat); self.rt['messages']=chat
            # A deleted photo is gone at once, not some time later.
            if old and self.files: await self.hass.async_add_executor_job(self.files.drop,old)
        self.changed()

    def homes(self): return {k:links.title(x) for k,x in self.store['links'].items() if x['state']=='active'}
    def peers(self): return {k:{p['id']:p['name'] for p in x['peers']} for k,x in self.store['links'].items() if x['state']=='active'}
    def link_rooms(self,store=None): return {k:{'members':list(x['members']),'peers':{p['id']:p['name'] for p in x['peers']},'home':x['peer_name'],'self':x['self_name']} for k,x in (store or self.store)['links'].items() if x['state']=='active'} if preferences(self.rt['data'])['connected_enabled'] else {k:{'members':[],'peers':{},'off':True} for k in (store or self.store)['links']}

    async def chat_people(self):
        """Adults with an account, children an adult allowed it for, and people with a display that shows messages."""
        adults=await share_people(self.hass,self.rt); found=set(adults)
        for user in await self.hass.auth.async_get_users():
            if policy.valid_user(user) and (profile:=policy.profile_for(self.rt['policy'],user))['role']=='child' and profile.get('child_messages'):
                person=linked_person(self.hass,self.rt['data'],user)
                if person: found.add(person)
        found|={p for p,room in self.rt['care']['rooms'].items() if room.get('messages')}
        return [p['id'] for p in self.rt['data']['people'] if p['id'] in found]

    def own_address(self):
        """The best guess of how this home is reached from outside."""
        with suppress(Exception):
            from homeassistant.components.cloud import async_remote_ui_url
            return {'url':async_remote_ui_url(self.hass),'kind':'cloud'}
        with suppress(NoURLAvailableError): return {'url':get_url(self.hass,allow_internal=False,allow_ip=True,prefer_external=True),'kind':'external'}
        with suppress(NoURLAvailableError): return {'url':get_url(self.hass,prefer_external=False),'kind':'internal'}
        return {'url':'','kind':''}

    # ---- lifecycle -----------------------------------------------------------------------------
    def start(self):
        self.spawn(self.tidy_ended(),'alltagshub ended links'); self.refresh(); self.watch_buttons()
        async def tidy(): await self.hass.async_add_executor_job((await self.storage()).sweep,messages.files(self.chat))
        if messages.files(self.chat): self.spawn(tidy(),'alltagshub message files')

    async def tidy_ended(self):
        async with self.rt['lock']:
            store=deepcopy(self.store); links.tidy_ended(store,dt_util.now()); await self.commit(store)

    async def storage(self):
        """The folder for photos and voice messages. It only exists once somebody sent one."""
        if self.files is None: self.files=await self.hass.async_add_executor_job(media.Files,self.hass.config.path('alltagshub_media','messages'))
        return self.files

    def refresh(self):
        """Dial where needed, hang up where a connection is gone or the area is switched off."""
        wanted={k for k,x in self.store['links'].items() if x['role']=='guest'} if self.enabled() else set()
        for lid in set(self.dialers)-wanted:
            task=self.dialers.pop(lid); self.wake.pop(lid,None)
            # A line that just heard of its own end finishes by itself.
            if task is not asyncio.current_task(): task.cancel()
        for lid in wanted-set(self.dialers): self.wake[lid]=asyncio.Event(); self.dialers[lid]=self.spawn(self.dial(lid),'alltagshub link')
        if not self.enabled():
            for line in list(self.lines.values()): self.spawn(line.ws.close(),'alltagshub link close')

    async def close(self):
        self.closed=True
        if self.stop_buttons: self.stop_buttons(); self.stop_buttons=None
        for line in list(self.lines.values()):
            with suppress(Exception):
                async with asyncio.timeout(3): await line.ws.close()
        for task in [*self.dialers.values(),*self.open]: task.cancel()
        self.listeners.clear()

    @callback
    def watch_buttons(self):
        """Buttons and sensors that call for help."""
        wanted=tuple(sorted({e for row in care.alarm(self.rt['care'])['buttons'].values() for e in row['entities']}))
        if wanted==self.watched: return
        if self.stop_buttons: self.stop_buttons(); self.stop_buttons=None
        self.watched=wanted
        if not wanted: return
        async def moved(event):
            old,new=event.data.get('old_state'),event.data.get('new_state'); entity=event.data['entity_id']
            if new is None or not care.pressed(entity,old.state if old else None,new.state): return
            for person,row in care.alarm(self.rt['care'])['buttons'].items():
                if entity in row['entities']: await self.call_help(person)
        self.stop_buttons=async_track_state_change_event(self.hass,wanted,moved)

    async def tick(self,now=None):
        """Once a minute: expiry, reminders about what others shared, and a sign of life."""
        if self.hass.data.get(DOMAIN) is not self.rt: return
        clock=dt_util.now(); jobs=[]; again=[]; handover=[]
        async with self.rt['lock']:
            store,chat=deepcopy(self.store),deepcopy(self.chat); prefs=preferences(self.rt['data']); names=self.names(); links.tidy_ended(store,clock)
            if prefs['messages_enabled'] or prefs['connected_enabled']:
                messages.sync(chat,await self.chat_people(),names,self.link_rooms(store))
                for room in chat['rooms'].values(): messages.prune_room(room,clock)
            if prefs['connected_enabled']:
                links.tidy_people(store,names,clock); services=care_services(self.hass,self.rt['data'])
                for link in list(store['links'].values()):
                    link['last']=self.contact(link)['last']
                    for late in links.expire(link,clock):
                        if late['m'].get('t')=='msg': messages.mark(chat,late['m']['id'],'failed',link['id'])
                    for plan in link['stays'].values():
                        found=stays.tomorrow(plan,clock)
                        if found: handover.append((links.title(link),{**plan,'mine':self.here(link,plan['mine'])},found,found['who']==stays.SIDES[link['role']]))
                jobs=links.due_messages(store,clock,self.fresh(),services); again=links.repeats(store,clock)
            # Signs of life alone are written down only every few minutes.
            plain=lambda s:{**s,'links':{k:{**x,'last':''} for k,x in s['links'].items()}}
            if plain(store)!=plain(self.store) or clock.minute%5==0: await self.commit(store,chat)
            else:
                self.rt['links']=store
                if chat!=self.chat: await self.commit(None,chat)
            languages=person_languages(self.hass,self.rt['data'])
        self.refresh()
        for job in jobs:
            title,text=links.wording(job,languages.get(job['to'],'en'),tx); await care_push(self.hass,job['service'],title,text,{'tag':'alltagshub-far-'+(job['share'] or job['link'])+job['type']})
        for call in again: await self.ring_far(call,True)
        for home,plan,found,us in handover:
            for person,service in self.phones(plan['mine']):
                lang=languages.get(person,'en'); await care_push(self.hass,service,tx(lang,'Übergabe morgen','Handover tomorrow'),plan['base']['child']+': '+(tx(lang,'kommt zu euch','comes to you') if us else tx(lang,'geht zu ','goes to ')+home)+(', '+found['time'] if found['time'] else '')+(', '+found['place'] if found['place'] else ''))
        for lid in self.online(): self.spawn(self.pulse(lid),'alltagshub link pulse')
        async_dispatcher_send(self.hass,CARE_SIGNAL)

    async def pulse(self,lid):
        line=self.lines.get(lid)
        if line is None: return
        with suppress(Exception):
            await line.send({'t':'ping'})
            if line.info!=self.info_mark(self.store['links'][lid]): await self.greet(line)
            await self.flush(lid)

    def here(self,link,people):
        """Checked again before every message: only people who take part at this moment."""
        return [p for p in people if p in link['members']]

    def phones(self,people):
        """Each phone once, also when two people share it."""
        services=care_services(self.hass,self.rt['data']); used={}
        for person in people:
            if services.get(person): used.setdefault(services[person],person)
        return [(person,service) for service,person in used.items()]

    def quiet(self,person):
        row=next((p for p in self.rt['data']['people'] if p['id']==person),None)
        return bool(row) and quiet_at(clean_reminder(row.get('reminder',{})),dt_util.now().strftime('%H:%M'))

    # ---- the line ------------------------------------------------------------------------------
    async def dial(self,lid):
        """Keeps one line open. Quick at first, patient after a while."""
        fails=0
        while True:
            link=self.store['links'].get(lid)
            if link is None or not self.enabled(): return
            began=monotonic()
            try: await self.connect(link)
            except asyncio.CancelledError: raise
            except crypto.LinkError as err: self.errors[lid]='unknown' if str(err)=='unknown' else 'refused'
            except (ClientError,OSError,TimeoutError,ValueError) as err: self.errors[lid]='address' if isinstance(err,OSError) and 'not allowed' in str(err) else 'offline'
            except Exception: self.errors[lid]='offline'; _LOGGER.warning('Alltagshub connection to another household failed unexpectedly',exc_info=True)
            if lid not in self.store['links']: return
            fails=0 if monotonic()-began>120 else fails+1
            wait=WAITS[min(fails,len(WAITS))-1] if fails else WAITS[0]; self.changed()
            event=self.wake.get(lid)
            if event is None: return
            event.clear()
            with suppress(TimeoutError):
                async with asyncio.timeout(wait*random.uniform(0.85,1.25)): await event.wait()

    async def connect(self,link):
        hello,ephemeral=crypto.client_hello(link['key'],link['peer'])
        async with client(link['private']) as session:
            async with session.ws_connect(link['url']+PATH,heartbeat=50,max_msg_size=crypto.MAX_FRAME+1024,autoping=True) as ws:
                await ws.send_json(hello)
                async with asyncio.timeout(HELLO_SECONDS): answer=await ws.receive()
                if answer.type is not WSMsgType.TEXT or len(answer.data)>4096: raise crypto.LinkError('invalid')
                welcome=answer.json()
                if isinstance(welcome,dict) and welcome.get('error')=='unknown': raise crypto.LinkError('unknown')
                line=Line(link['id'],ws,crypto.client_session(link['key'],link['peer'],hello,ephemeral,welcome))
                await self.greet(line); await self.listen(line)

    async def serve(self,ws):
        """An incoming line. Until the caller proved its key it gets nothing at all."""
        if self.guests>=MAX_GUESTS: return
        self.guests+=1
        try:
            async with asyncio.timeout(HELLO_SECONDS): first=await ws.receive()
            if first.type is not WSMsgType.TEXT or len(first.data)>4096: return
            hello=first.json(); link=self.store['links'].get(crypto.hello_link(hello))
            if link is None: await ws.send_json({'error':'unknown'}); return
            welcome,session=crypto.server_welcome(link['key'],link['peer'],hello); await ws.send_json(welcome)
        except (ValueError,TimeoutError,TypeError,AttributeError): return
        finally: self.guests-=1
        await self.listen(Line(link['id'],ws,session))

    async def listen(self,line):
        try:
            async for frame in line.ws:
                if frame.type is not WSMsgType.BINARY: break
                message=line.session.open(frame.data); self.heard[line.lid]=dt_util.utcnow()
                if line.busy(): break
                if not line.greeted:
                    # Only a message in the right key proves the other side. Now it may replace an older line.
                    old=self.lines.get(line.lid); self.lines[line.lid]=line; line.greeted=True; self.errors.pop(line.lid,None)
                    if old is not None: self.spawn(old.ws.close(),'alltagshub link close')
                if await self.receive(line,message) is False: break
        except crypto.LinkError: _LOGGER.warning('Alltagshub closed a connection to another household: unreadable message')
        finally:
            if self.lines.get(line.lid) is line: del self.lines[line.lid]
            with suppress(Exception): await line.ws.close()
            self.changed()

    def info_mark(self,link): return links.digest([link['self_name'],link['me_ok'],link['state'],link['members'],[self.names().get(p) for p in link['members']]])

    async def greet(self,line):
        link=self.store['links'].get(line.lid)
        if link is None: return
        if link['state']=='ended': await line.send({'t':'bye'}); return
        names=self.names(); clock=dt_util.now(); line.info=self.info_mark(link)
        await line.send({'t':'info','ok':link['me_ok'],'name':link['self_name'],'version':VERSION,'caps':list(links.CAPS),'now':links.stamp(clock),'zone':str(clock.tzinfo),
            'people':[{'id':x['id'],'name':names[p],'child':x['child']} for p,x in link['members'].items() if p in names] if link['state']=='active' else []})

    async def flush(self,lid,everything=False):
        """Sends what changed: the current picture of all shares, then the waiting messages."""
        line=self.lines.get(lid)
        if line is None or not line.greeted: return
        # One after the other, so that nothing overtakes a picture that was made before it.
        async with line.flushing: await self.flush_now(line,everything)

    async def flush_now(self,line,everything):
        lid=line.lid; link=self.store['links'].get(lid)
        if link is None or link['state']!='active': return
        await self.read_calendars(link)
        async with self.rt['lock']:
            link=self.store['links'].get(lid)
            if link is None or link['state']!='active': return
            rows=links.outgoing(link,self.rt['care'],self.names(),dt_util.now(),self.events,self.help_people()); mark=links.digest(rows); send=None
            if everything or mark!=line.shares:
                store=deepcopy(self.store); mine=store['links'][lid]; mine['sent']=max(mine['sent']+1,int(dt_util.utcnow().timestamp()*1000)); send={'t':'shares','n':mine['sent'],'rows':rows}; await self.commit(store); line.shares=mark
            await self.tell_circles(lid)
            waiting=[]
            if any(x['id'] not in line.queued for x in self.store['links'][lid]['outbox']):
                store=deepcopy(self.store); mine=store['links'][lid]; clock=dt_util.now()
                for x in [x for x in mine['outbox'] if x['id'] not in line.queued]:
                    # Plans and lists are written down as they are now, not as they were when somebody changed them.
                    message=links.render(mine,x['m'],clock); line.queued.add(x['id'])
                    if message is None: links.confirm(mine,[x['id']])
                    else: waiting.append({'id':x['id'],'m':message})
                await self.commit(store)
        if send: await line.send(send)
        for x in waiting: await line.send({'t':'q','id':x['id'],'m':x['m']})
        if self.wanted(lid): self.spawn(self.fetch(lid),'alltagshub message files')

    async def tell_circles(self,lid):
        """Who takes part in a circle kept here. Sent again whenever it changed. The caller holds the lock."""
        if not preferences(self.rt['data'])['messages_enabled']: return
        store,chat=deepcopy(self.store),deepcopy(self.chat); names=self.names(); rooms=self.link_rooms(store); messages.sync(chat,await self.chat_people(),names,rooms)
        for room in list(chat['rooms'].values()):
            if room['kind']!='circle' or room['link'] or lid not in room['told'] and not any(x['link']==lid and x['state']!='out' for x in room['roster'].values()): continue
            message=messages.circle_out(room,lid,rooms,names); mark='gone' if message['gone'] else links.digest(message)
            if room['told'].get(lid)==mark: continue
            room['told'][lid]=mark; links.enqueue(store['links'][lid],message,dt_util.now(),60*24*30)
        await self.commit(store,chat)

    # ---- photos and voice messages -------------------------------------------------------------
    def wanted(self,lid):
        """What was announced by this home but has not arrived yet."""
        edge=messages.stamp(dt_util.now()-timedelta(days=messages.FAIL_DAYS)); out=[]
        if not preferences(self.rt['data'])['messages_enabled']: return out
        for room in self.chat['rooms'].values():
            if room['link']!=lid and not (room['kind']=='circle' and not room['link']): continue
            for x in room['rows']:
                if x.get('media') and not x['media']['have'] and x['at']>edge and (room['link']==lid or room['roster'].get(x['from'][1:],{}).get('link')==lid): out.append(dict(x['media']))
        return out

    async def fetch(self,lid):
        line=self.lines.get(lid)
        if line is None or line.fetching: return
        line.fetching=True; got=[]
        try:
            files=await self.storage()
            for meta in self.wanted(lid):
                raw=b''
                while len(raw)<meta['size']:
                    key=(meta['id'],len(raw)); line.parts[key]=asyncio.get_running_loop().create_future()
                    try:
                        await line.send({'t':'part','id':meta['id'],'off':len(raw)})
                        async with asyncio.timeout(30): piece=await line.parts[key]
                    finally: line.parts.pop(key,None)
                    if not piece: break
                    raw+=piece
                if not raw or not await self.hass.async_add_executor_job(media.fits,meta,raw): continue
                await self.hass.async_add_executor_job(files.save,meta['id'],raw)
                async with self.rt['lock']:
                    chat=deepcopy(self.chat); found=[x for room in chat['rooms'].values() for x in room['rows'] if x.get('media') and x['media']['id']==meta['id']]
                    for x in found: x['media']['have']=True
                    if found: await self.commit(None,chat); got.append(meta['id'])
                    else: await self.hass.async_add_executor_job(files.drop,[meta['id']])
        except (TimeoutError,ClientError,OSError,RuntimeError,ValueError): pass
        finally: line.fetching=False
        # Homes in the same circle can fetch it now.
        if got:
            for other in {k for room in self.chat['rooms'].values() if room['kind']=='circle' and not room['link'] and any(x.get('media') and x['media']['id'] in got for x in room['rows']) for k in messages.circle_links(room,lid)}:
                if other in self.lines:
                    with suppress(ClientError,OSError,RuntimeError,ConnectionError): await self.lines[other].send({'t':'ready'})

    async def give_part(self,line,message):
        """One piece of a file, only to a home that received the message it belongs to."""
        mid=links.ident(message.get('id')); start=message.get('off'); raw=b''
        meta=next((x['media'] for room in self.chat['rooms'].values() if room['link']==line.lid or room['kind']=='circle' and not room['link'] and line.lid in messages.circle_links(room) for x in room['rows'] if x.get('media') and x['media']['id']==mid and x['media']['have']),None) if mid and preferences(self.rt['data'])['messages_enabled'] else None
        if meta and type(start) is int and 0<=start<meta['size']:
            with suppress(ValueError): raw=await self.hass.async_add_executor_job((await self.storage()).read,mid,start,media.PART)
        await line.send({'t':'data','id':mid,'off':start if type(start) is int else 0,'b':base64.b64encode(raw).decode('ascii')})

    def push_out(self,lid): 
        async def run():
            with suppress(ClientError,OSError,RuntimeError,ConnectionError): await self.flush(lid)
        if lid in self.lines: self.spawn(run(),'alltagshub link send')
        elif lid in self.wake: self.wake[lid].set()

    def tell_all(self):
        """People or names changed: introduce this home again."""
        async def run(line):
            with suppress(ClientError,OSError,RuntimeError,ConnectionError): await self.greet(line)
        for line in list(self.lines.values()): self.spawn(run(line),'alltagshub link greet')

    # ---- receiving -----------------------------------------------------------------------------
    async def receive(self,line,message):
        lid=line.lid; kind=message['t']; after=[]; answer=None; drop=False; greet=False; flush=False; clock=dt_util.now()
        if kind=='ping': await line.send({'t':'pong'}); return True
        if kind=='pong': return True
        if kind in ('part','data','ready'):
            if self.store['links'].get(lid,{}).get('state')!='active': return True
            if kind=='part': await self.give_part(line,message)
            elif kind=='ready': self.spawn(self.fetch(lid),'alltagshub message files')
            else:
                waiting=line.parts.get((message.get('id'),message.get('off'))) if isinstance(message.get('id'),str) and type(message.get('off')) is int else None
                if waiting and not waiting.done():
                    try: waiting.set_result(base64.b64decode(message.get('b') or '',validate=True)[:media.PART])
                    except (ValueError,TypeError): waiting.set_result(b'')
            return True
        async with self.rt['lock']:
            store,chat=deepcopy(self.store),deepcopy(self.chat); link=store['links'].get(lid)
            if link is None: return False
            link['last']=links.stamp(clock)
            if kind=='bye':
                links.forget(store,link,clock); messages.drop_link(chat,lid); answer={'t':'bye_ok'}; drop=True
            elif link['state']=='ended':
                if kind=='bye_ok': store['links'].pop(lid); drop=True
                else: answer={'t':'bye'}
            elif kind=='info':
                before=(link['state'],link['peer_ok'],deepcopy(link['peers'])); links.take_info(link,message,clock)
                # The side that waits introduces itself second, the other one again once both agreed.
                greet=not line.introduced and link['role']=='host' or before[0]!=link['state']; line.introduced=True; flush=link['state']=='active'
                messages.sync(chat,await self.chat_people(),self.names(),self.link_rooms(store))
            elif link['state']=='active':
                if kind=='shares':
                    with suppress(ValueError): links.take_shares(link,message,clock)
                elif kind=='got':
                    ids=message.get('ids')
                    for x in links.confirm(link,ids if isinstance(ids,list) else []):
                        links.answered(link,x['m'],True)
                        if x['m'].get('t')=='msg': messages.mark(chat,x['m']['id'],'sent',lid)
                elif kind=='no':
                    # The other home could not take it over. It must not look as if it had arrived.
                    ids=message.get('ids')
                    for x in links.confirm(link,ids if isinstance(ids,list) else []):
                        links.answered(link,x['m'],False)
                        if x['m'].get('t')=='msg': messages.mark(chat,x['m']['id'],'failed',lid)
                elif kind=='q' and links.ident(message.get('id')) and isinstance(message.get('m'),dict):
                    answer={'t':'got','ids':[message['id']]}
                    if message['id'] not in link['seen']:
                        try: after=await self.take(store,chat,link,message['m'],clock); links.first_time(link,message['id'])
                        except (ValueError,TypeError,KeyError,AttributeError):
                            # Said so, and nothing of it stays: confirmed is only what was really taken over.
                            _LOGGER.debug('Alltagshub could not take over a message from a connected household')
                            answer={'t':'no','ids':[message['id']]}; after=[]; store,chat=deepcopy(self.store),deepcopy(self.chat); store['links'][lid]['last']=links.stamp(clock)
            await self.commit(store,chat)
        if answer: await line.send(answer)
        if greet: await self.greet(line)
        if drop: self.refresh(); return False
        for job in after: self.spawn(job,'alltagshub link job')
        if flush: await self.flush(lid,True)
        return True

    async def take(self,store,chat,link,message,clock):
        """One message that must not get lost. Returns what to do once it is saved."""
        kind=message.get('t'); lid=link['id']; names=self.names(); peers={p['id']:p['name'] for p in link['peers']}
        if kind=='nudge':
            found=links.take_nudge(link,message,clock); return [self.push_nudge(found)] if found else []
        if kind=='help':
            call=links.take_help(store,link,message,clock); return [self.ring_far(dict(call))] if call else []
        if kind=='help_state':
            call=links.take_help_state(store,link,message); return [self.quiet_far(dict(call))] if call else []
        if kind in ('help_got','help_answer'):
            token=links.ident(message.get('call')); rows=message.get('names')
            updated=deepcopy(self.rt['care']); home=links.title(link)
            who=care.far_help(updated,token,lid,'got',[links.clip(x,60) for x in rows[:20]] if isinstance(rows,list) else []) if kind=='help_got' else care.far_help(updated,token,lid,coming=(links.clip(message.get('name'),60) or home)+' ('+home+')',kind='calling' if message.get('kind')=='calling' else 'coming')
            if who and updated!=self.rt['care']:
                await self.rt['care_store'].async_save(updated); self.rt['care']=updated; async_dispatcher_send(self.hass,CARE_SIGNAL)
                if kind=='help_answer': 
                    for other,_ in links.help_links(store,who,clock):
                        if other['id']!=lid: links.enqueue(other,{'t':'help_state','call':token,'coming':updated['help'][who]['coming'],'kind':updated['help'][who]['kind']},clock,links.HELP_MINUTES)
            return []
        if kind=='seen': links.take_seen(link,message); return []
        if kind=='stay':
            mine=[p for x in message.get('to',[]) if isinstance(x,str) and (p:=links.person_of(link,x))]; frm=message.get('from')
            told,news,again=stays.merge(link['stays'],message.get('plan'),link['role'],mine,[frm] if frm in peers else [],clock)
            links.reply(link,'stays',message['plan'],again,clock)
            return [self.push_stay(links.title(link),{'id':told['id'],'mine':self.here(link,told['mine'])},news),self.push_links([lid])] if news else [self.push_links([lid])]
        if kind=='list':
            mine=[p for x in message.get('to',[]) if isinstance(x,str) and (p:=links.person_of(link,x))]; frm=message.get('from')
            told,news,again=link_lists.merge(link['lists'],message.get('list'),link['role'],mine,[frm] if frm in peers else [],clock)
            links.reply(link,'lists',message['list'],again,clock)
            return [self.push_list(links.title(link),{'id':told['id'],'name':told['name'],'mine':self.here(link,told['mine'])},news),self.push_links([lid])] if news else [self.push_links([lid])]
        if not preferences(self.rt['data'])['messages_enabled']: return []
        messages.sync(chat,await self.chat_people(),names,self.link_rooms(store))
        if kind=='circle':
            asked=messages.take_circle(chat,lid,message,lambda x:links.person_of(link,x),links.clip,clock)
            return [self.push_circle(asked[0]['name'],links.title(link),asked[1])] if asked[1] else []
        if message.get('room')=='c' or kind=='circle_answer': return await self.take_circle(store,chat,link,message,clock)
        sender=message.get('from')
        if sender not in peers: return []
        def room():
            if message.get('room')=='l': return chat['rooms'].get('l-'+lid)
            person=links.person_of(link,message.get('to'))
            if not person: return None
            return next((x for x in chat['rooms'].values() if x['kind']=='pair' and x['link']==lid and x['peer']==sender and x['members']==[person]),None) or (messages.start(chat,{'link':lid,'peer':sender},person,list(names),self.link_rooms(store)) if kind=='msg' else None)
        place=room()
        if place is None or not place['members']: return []
        return self.apply(store,chat,link,place,message,sender,peers[sender],clock)[0]

    def apply(self,store,chat,link,place,message,sender,name,clock):
        """Puts one message, reaction, deletion or receipt into a conversation. Returns (jobs, whether it counted)."""
        kind=message.get('t')
        if kind=='msg':
            # The same file twice would let one home overwrite what another one sent.
            if isinstance(message.get('media'),dict) and message['media'].get('id') in messages.files(chat): return [],False
            row=messages.receive(place,message,sender,name,link['info'].get('skew',0),clock)
            return ([self.push_message(place['id'],dict(row)),*([self.fetch(link['id'])] if row.get('media') else [])],True) if row else ([],False)
        with suppress(ValueError):
            if kind=='msg_del': messages.delete(place,message.get('id'),'~'+sender)
            elif kind=='msg_re': messages.react(place,message.get('id'),'~'+sender,message.get('emoji'))
            elif kind=='msg_seen': place['peer_seen'][sender]=max(place['peer_seen'].get(sender,''),messages.row_of(place,message.get('id'))['at'])
            return [],True
        return [],False

    async def take_circle(self,store,chat,link,message,clock):
        """Something for a circle: answers and messages for the one kept here, passed on messages for others."""
        room=chat['rooms'].get(message.get('circle')) if isinstance(message.get('circle'),str) else None; lid=link['id']
        if room is None or room['kind']!='circle': return []
        if room['link']==lid:
            key=message.get('key'); who=room['roster'].get(key) if isinstance(key,str) else None
            if who is None or who['person'] or not room['members']: return []
            return self.apply(store,chat,link,room,message,key,who['name'],clock)[0]
        if room['link'] or room['gone']: return []
        peer=message.get('from')
        if message.get('t')=='circle_answer':
            for x in room['roster'].values():
                if x['link']==lid and x['peer']==peer and x['state']!='out': x['state']='in' if message.get('yes') is True else 'out'
            return [self.push_links([*room['told'],lid])]
        key=messages.key_of(room,link=lid,peer=peer)
        if not key: return []
        jobs,good=self.apply(store,chat,link,room,message,key,room['roster'][key]['name'],clock)
        if good:
            passed={k:message[k] for k in ('t','id','text','reply','emoji','media') if k in message}|{'at':next((x['at'] for x in room['rows'] if x['id']==message.get('id')),messages.stamp(clock)),'room':'c','circle':room['id'],'key':key}
            others=messages.circle_links(room,lid)
            for other in others: links.enqueue(store['links'][other],dict(passed),clock,messages.FAIL_DAYS*24*60)
            jobs=[*jobs,self.push_links(others)]
        return jobs

    async def push_links(self,lids):
        for lid in dict.fromkeys(lids): self.push_out(lid)

    def send_far(self,store,room,person,message,clock,minutes=messages.FAIL_DAYS*24*60):
        """Queues something this person wrote for every other home of the conversation. Returns their connections."""
        if room['kind']=='circle' and not room['link']:
            key=messages.key_of(room,person); targets=messages.circle_links(room) if key else []
            for lid in targets: links.enqueue(store['links'][lid],{**message,'room':'c','circle':room['id'],'key':key},clock,minutes)
            return set(targets)
        link=store['links'].get(room['link']) if room['link'] else None
        if link is None: return set()
        links.enqueue(link,{**message,'from':links.member_id(link,person),**({'room':'c','circle':room['id']} if room['kind']=='circle' else {'room':'l'} if room['kind']=='link' else {'room':'p','to':room['peer']})},clock,minutes); return {link['id']}

    def needs(self,store,lids,cap):
        """Older versions on the other side do not know everything."""
        if any(cap not in store['links'][lid]['info'].get('caps',[]) for lid in lids if lid in store['links']): raise ValueError('Der andere Haushalt braucht dafür eine neuere Version von Alltagshub.')

    # ---- help ----------------------------------------------------------------------------------
    def help_people(self): return care.callers(self.rt['care'])

    async def call_help(self,person):
        """The one way a call for help starts: display, real button or automation."""
        clock=dt_util.now()
        async with self.rt['lock']:
            names=self.names()
            if person not in names: raise ValueError('Person nicht gefunden.')
            updated=deepcopy(self.rt['care']); far=self.help_far(clock)
            row=care.ask_help(updated,person,clock,far)
            if row is None: return False
            store=deepcopy(self.store); row['far']=links.send_help(store,person,row['token'],names[person],clock) if self.enabled() else []
            await self.rt['care_store'].async_save(updated); self.rt['care']=updated; await self.commit(store); call=deepcopy(row)
            contacts=care.contacts(updated,person); services=care_services(self.hass,self.rt['data']); languages=person_languages(self.hass,self.rt['data'])
        async_dispatcher_send(self.hass,CARE_SIGNAL); self.hass.bus.async_fire('alltagshub_help_requested',{'person':names[person]})
        for x in call['far']: self.push_out(x['link'])
        self.spawn(self.sound(),'alltagshub help'); reached=[]; done=set()
        for contact in contacts:
            service=services.get(contact)
            if not service or service in done: continue
            done.add(service); lang=languages.get(contact,'en')
            if await care_push(self.hass,service,tx(lang,'Hilfe gebraucht','Help needed'),names[person]+tx(lang,' braucht Hilfe.',' needs help.'),{'tag':'alltagshub-help-'+person,'priority':'high','ttl':0,'channel':'Alltagshub','push':{'interruption-level':'time-sensitive'},'actions':[{'action':care.HELP_ACTION+call['token'],'title':tx(lang,'Ich komme','I am coming')}]}): reached.append(names[contact])
        async with self.rt['lock']:
            row=self.rt['care']['help'].get(person)
            if row and row['token']==call['token']:
                updated=deepcopy(self.rt['care']); updated['help'][person]['sent']=reached; await self.rt['care_store'].async_save(updated); self.rt['care']=updated
        return True

    def help_far(self,clock):
        """People whose call also goes to another home."""
        return {s['person'] for link in self.store['links'].values() for s in links.given(link,clock) if s['kind']=='help'} if self.enabled() else set()

    async def help_told(self,person,token,**fields):
        """Lets the other homes know that somebody answered or that all is well again."""
        if not self.enabled(): return
        async with self.rt['lock']:
            store=deepcopy(self.store); links.tell_help(store,person,token,dt_util.now(),**fields); await self.commit(store); go=[x['id'] for x,_ in links.help_links(store,person,dt_util.now())]
        for lid in go: self.push_out(lid)

    async def sound(self):
        """Doorbell, lights, speaker: whatever this household chose for a call for help."""
        for entity in care.alarm(self.rt['care'])['run']:
            domain=entity.split('.')[0]
            try: await self.hass.services.async_call(domain,'press' if domain in ('button','input_button') else 'turn_on',{'entity_id':entity},blocking=False)
            except Exception: _LOGGER.warning('A device chosen for calls for help could not be switched on')

    async def ring_far(self,call,again=False):
        """Someone in a connected home needs help."""
        names=self.names(); link=self.store['links'].get(call['link'])
        if link is None: return
        home=links.title(link); languages=person_languages(self.hass,self.rt['data']); reached=[]
        minutes=int((dt_util.utcnow()-links.moment(call['at'])).total_seconds()//60)
        if not again:
            async_dispatcher_send(self.hass,CARE_SIGNAL); self.hass.bus.async_fire('alltagshub_help_requested',{'person':call['name'],'household':home,'connected':True})
        self.spawn(self.sound(),'alltagshub help')
        for person,service in self.phones(call['to']):
            lang=languages.get(person,'en'); late=' '+tx(lang,'Der Ruf kam verspätet an, Minuten: ','The call arrived late, minutes: ')+str(minutes) if minutes>=2 and not again else ''
            if await care_push(self.hass,service,tx(lang,'Hilfe gebraucht','Help needed'),call['name']+tx(lang,' braucht Hilfe.',' needs help.')+' ('+home+')'+late,{'tag':'alltagshub-far-help-'+call['id'],'priority':'high','ttl':0,'channel':'Alltagshub','push':{'interruption-level':'time-sensitive'},
                'actions':[{'action':links.HELP_ACTION+call['token']+'_coming','title':tx(lang,'Ich komme','I am coming')},{'action':links.HELP_ACTION+call['token']+'_calling','title':tx(lang,'Ich rufe an','I am calling')}]}): reached.append(names[person])
        # Only a home where somebody really heard it may say so.
        if again or not reached and not care.alarm(self.rt['care'])['run']: return
        async with self.rt['lock']:
            store=deepcopy(self.store); link=store['links'].get(call['link'])
            if link: links.enqueue(link,{'t':'help_got','call':call['id'],'names':reached},dt_util.now(),links.HELP_MINUTES); await self.commit(store)
        self.push_out(call['link'])

    async def quiet_far(self,call):
        async_dispatcher_send(self.hass,CARE_SIGNAL)
        for _,service in self.phones(call['to']): await care_push(self.hass,service,'','clear_notification',{'tag':'alltagshub-far-help-'+call['id']})

    async def answer_far(self,token,kind,person):
        async with self.rt['lock']:
            store=deepcopy(self.store); call=links.answer_far(store,token,kind,person,self.names().get(person,''),dt_util.now())
            if call is None: return False
            await self.commit(store); call=dict(call)
        self.push_out(call['link']); await self.quiet_far(call); return True

    async def phone_answer(self,event):
        """A button inside a push. The account of that phone must belong to someone who was called."""
        action=event.data.get('action'); uid=event.context.user_id
        if not isinstance(action,str) or not action.startswith(links.HELP_ACTION) or not uid or not self.enabled(): return
        token,_,kind=action[len(links.HELP_ACTION):].partition('_'); user=await self.hass.auth.async_get_user(uid)
        if not policy.valid_user(user) or policy.profile_for(self.rt['policy'],user)['role'] in policy.RESTRICTED: return
        await self.answer_far(token,kind,linked_person(self.hass,self.rt['data'],user))

    # ---- pushes --------------------------------------------------------------------------------
    async def push_nudge(self,found):
        languages=person_languages(self.hass,self.rt['data'])
        for person,service in self.phones([found['person']]):
            lang=languages.get(person,'en'); await care_push(self.hass,service,tx(lang,'Kleine Erinnerung','A small reminder'),found['name']+tx(lang,' erinnert dich an dein Medikament.',' reminds you of your medicine.'),{'tag':'alltagshub-nudge-'+person})
        async_dispatcher_send(self.hass,CARE_SIGNAL)

    async def push_message(self,rid,row):
        room=self.chat['rooms'].get(rid)
        if room is None or not preferences(self.rt['data'])['messages_enabled']: return
        names,homes,peers=self.names(),self.homes(),self.peers(); languages=person_languages(self.hass,self.rt['data']); known=set(await self.chat_people())
        sender=peers.get(room['link'],{}).get(row['from'][1:],row['name']) if row['from'].startswith('~') else names.get(row['from'],row['name'])
        for x in messages.push_rows(self.chat,room,row,names,peers,dt_util.now(),{k:v for k,v in care_services(self.hass,self.rt['data']).items() if k in known},self.quiet):
            lang=languages.get(x['to'],'en'); place=room['name'] if room['kind'] in ('group','circle') else homes.get(room['link'],'')
            await care_push(self.hass,x['service'],sender+(' ('+place+')' if place else ''),x['text'] or ({'photo':tx(lang,'Neues Foto','New photo'),'voice':tx(lang,'Neue Sprachnachricht','New voice message')}[row['media']['kind']] if row.get('media') else '') or tx(lang,'Neue Nachricht','New message'),{'tag':'alltagshub-chat-'+rid,'channel':'Alltagshub','url':'/haushalt_planer','clickAction':'/haushalt_planer'})

    async def push_stay(self,home,plan,news):
        texts={'plan':('Neuer Vorschlag für den Betreuungsplan','New proposal for the care plan'),'plan_yes':('Der Betreuungsplan ist bestätigt','The care plan is confirmed'),'plan_no':('Der Vorschlag für den Betreuungsplan wurde abgelehnt','The proposal for the care plan was declined'),
            'swap':('Anfrage für einen Tausch','Request for a swap'),'swap_yes':('Der Tausch ist bestätigt','The swap is confirmed'),'swap_no':('Der Tausch wurde abgelehnt','The swap was declined'),'plan_gone':('Der Betreuungsplan wurde beendet','The care plan was ended'),
            'clash':('Eure Antworten haben sich überschnitten. Es gilt der bisherige Plan, bitte stimmt euch neu ab','Your answers crossed. The previous plan still counts, please agree again')}.get(news)
        if not texts: return
        languages=person_languages(self.hass,self.rt['data'])
        for person,service in self.phones(plan['mine']): await care_push(self.hass,service,home,tx(languages.get(person,'en'),*texts),{'tag':'alltagshub-stay-'+plan['id']})

    async def push_list(self,home,row,news):
        texts={'list':('Neue gemeinsame Liste','New shared list'),'list_for':('Neuer Eintrag für euch','New entry for you'),'list_gone':('Eine gemeinsame Liste wurde beendet','A shared list was ended')}.get(news)
        if not texts: return
        languages=person_languages(self.hass,self.rt['data'])
        for person,service in self.phones(row['mine']):
            if not self.quiet(person): await care_push(self.hass,service,home,tx(languages.get(person,'en'),*texts)+': '+row['name'],{'tag':'alltagshub-list-'+row['id']})

    async def push_circle(self,name,home,people):
        languages=person_languages(self.hass,self.rt['data'])
        for person,service in self.phones(people): await care_push(self.hass,service,home,tx(languages.get(person,'en'),'Einladung in die Gruppe ','Invitation to the group ')+name,{'tag':'alltagshub-circle','url':'/haushalt_planer','clickAction':'/haushalt_planer'})


    # ---- calendars -----------------------------------------------------------------------------
    async def read_calendars(self,link,force=False):
        """Events this account may read. Anything somebody hid from anyone never leaves the house."""
        for share in list(link['shares'].values()):
            if share['kind']!='calendar' or share.get('by') not in link['members'] or not force and monotonic()-self.events_at.get(share['id'],-1e9)<CALENDAR_SECONDS: continue
            self.events_at[share['id']]=monotonic(); opts=share['options']; user=await self.hass.auth.async_get_user(share['owner'])
            if not policy.valid_user(user) or policy.profile_for(self.rt['policy'],user)['role'] in policy.RESTRICTED: self.events.pop(share['id'],None); continue
            zone=dt_util.get_default_time_zone(); start=dt_util.now().date(); end=start+timedelta(days=opts['days']); rows=[]; good=True
            for entity in opts['calendars']:
                if not user.permissions.check_entity(entity,POLICY_READ): good=False; continue
                try:
                    async with asyncio.timeout(12): found=await identified_events(self.hass,entity,start,end,zone)
                except (HomeAssistantError,TimeoutError,ValueError,TypeError,AttributeError,OSError): good=False; continue
                rows+=privacy.visible(self.rt['calendar_privacy'],found,user.id,'',True)
            if not rows and not good: self.events.pop(share['id'],None); continue
            seen=set(); out=[]
            for x in sorted(rows,key=lambda x:x['start']):
                # An event marked private in its own calendar is only a busy time elsewhere.
                plain=not opts['busy'] and x.get('private') is not True; key=(x['start'],x['end'],x['summary'] if plain else '')
                if key in seen: continue
                seen.add(key); out.append({'start':x['start'],'end':x['end'],'title':x['summary'][:200] if plain else '','place':x.get('location','')[:200] if opts['places'] and plain else ''})
            self.events[share['id']]=out[:400]

    # ---- pairing -------------------------------------------------------------------------------
    def pair_allowed(self):
        now=monotonic(); self.tries=[x for x in self.tries if now-x<600]
        if len(self.tries)>=PAIR_TRIES: return False
        self.tries.append(now); return True

    async def pair_request(self,request):
        """Somebody with an invitation knocks. Returns the answer or None."""
        async with self.rt['lock']:
            if not self.enabled() or not self.pair_allowed(): return None
            row=self.invites.match(request,dt_util.utcnow())
            if row is None: self.changed(); return None
            store=deepcopy(self.store)
            try: links.add_link(store,'host','',False,row['private'],request['pub'],row['name'],request['name'],dt_util.now())
            except ValueError: return None
            await self.commit(store); return crypto.join_answer(row['key'],request,row['public'],row['name'])

    async def join(self,payload):
        """This home accepts an invitation and will dial from now on."""
        text=payload.get('invite'); private=payload.get('private') is True; mark=''
        try:
            if isinstance(text,str) and 'AH1.' in text: found=crypto.unpack_invite(text); url,code,mark=found['url'],found['code'],found['mark']
            else: url,code=payload.get('url'),crypto.clean_code(payload.get('code'))
        except crypto.LinkError: raise ValueError('Diese Einladung ist nicht vollständig. Bitte noch einmal kopieren.') from None
        url=links.clean_url(url,private); name=links._text(payload.get('name',''),60,True); key,public=crypto.new_key()
        if len(links.connected(self.store))>=links.MAX_LINKS: raise ValueError('Es sind schon zu viele Haushalte verbunden.')
        secret=await self.hass.async_add_executor_job(crypto.code_key,code); request=crypto.join_request(secret,public,name)
        try:
            async with client(private) as session:
                async with session.post(url+PATH+'/pair',json=request,allow_redirects=False) as response:
                    if response.status==404: raise ValueError('Dort sind Verbundene Haushalte noch nicht eingeschaltet, oder die Adresse stimmt nicht.')
                    if response.status!=200: raise ValueError('Der Code ist falsch oder abgelaufen. Bitte um eine neue Einladung.')
                    raw=await response.content.read(8192); answer=json.loads(raw)
        except OSError as err: raise ValueError('Diese Adresse gehört zu einem privaten Netz. Bestätige das, wenn ihr per VPN verbunden seid.' if 'not allowed' in str(err) else 'Der andere Haushalt ist gerade nicht erreichbar.') from None
        except (ClientError,TimeoutError): raise ValueError('Der andere Haushalt ist gerade nicht erreichbar.') from None
        except (json.JSONDecodeError,UnicodeDecodeError): raise ValueError('Dort antwortet kein Alltagshub.') from None
        try: crypto.check_answer(secret,request,answer,mark)
        except crypto.LinkError: raise ValueError('Die Gegenseite konnte sich nicht ausweisen. Die Verbindung wurde nicht hergestellt.') from None
        async with self.rt['lock']:
            store=deepcopy(self.store); link=links.add_link(store,'guest',url,private,key,answer['pub'],name,answer['name'],dt_util.now()); await self.commit(store)
        self.refresh(); return link['id']


class LinkView(HomeAssistantView):
    """The door for connected households. It knows no Home Assistant accounts and gives no access to them."""
    url=PATH
    name='api:haushalt_planer:link'
    requires_auth=False
    cors_allowed=False
    async def get(self,request):
        service=active(request.app['hass'])
        if service is None: raise web.HTTPNotFound
        ws=web.WebSocketResponse(heartbeat=50,max_msg_size=crypto.MAX_FRAME+1024,timeout=5)
        if not ws.can_prepare(request).ok: raise web.HTTPNotFound
        await ws.prepare(request); await service.serve(ws)
        if not ws.closed: await ws.close()
        return ws


class PairView(HomeAssistantView):
    url=PATH+'/pair'
    name='api:haushalt_planer:link_pair'
    requires_auth=False
    cors_allowed=False
    async def post(self,request):
        service=active(request.app['hass'])
        if service is None: raise web.HTTPNotFound
        if request.content_length is None or request.content_length>4096: raise web.HTTPForbidden
        try: body=await request.json()
        except ValueError: raise web.HTTPForbidden from None
        answer=await service.pair_request(body)
        # The same answer for a wrong code, an old one and none at all.
        if answer is None: raise web.HTTPForbidden
        return self.json(answer)


def active(hass):
    rt=hass.data.get(DOMAIN); service=rt.get('link_service') if rt else None
    return service if service is not None and service.enabled() else None


# ---- what the panel asks for -------------------------------------------------------------------
ADMIN_ACTIONS=('invite','invite_cancel','join','confirm','rename','address','retry','disconnect','note_done')
MEMBER_ACTIONS=('read','member','share_save','share_pause','share_ok','share_end','tell','nudge','answer')


async def connected_view(service,user,person,admin,unlocked):
    hass,rt=service.hass,service.rt; clock=dt_util.now(); names=service.names(); adults=await share_people(hass,rt); store=service.store; data=rt['data']
    mine=[m for m in rt['care']['medicines'] if m['owner']==user.id or person and m['person']==person] if preferences(data)['medicine_enabled'] else []
    out={'links':[links.view(store,service.contact(x),user.id,person,adults,names,clock,x['id'] in service.fresh(),admin)|{'error':service.errors.get(x['id'],'') if x['id'] not in service.online() else ''} for x in store['links'].values() if x['state']!='ended'],
        'person':person,'people':[{'id':p['id'],'name':p['name'],'mine':links.may_decide(p['id'],person,adults)} for p in data['people']],'phones':sorted(care_services(hass,data)),
        'medicines':[{'id':m['id'],'person':m['person'],'name':m['name'],'own':m['owner']==user.id} for m in mine],'callers':sorted(service.help_people()),
        'messages':preferences(data)['messages_enabled'],'now':links.stamp(clock),'admin':admin}
    if admin:
        invite=next(iter(service.invites.live(dt_util.utcnow())),None); out['notes']=[dict(x) for x in store['notes']]; out['unlocked']=unlocked; out['self']={**service.own_address(),'name':next((x['self_name'] for x in reversed(store['links'].values()) if x['self_name']),'') or ('' if hass.config.location_name in ('Home','Zuhause') else hass.config.location_name)}
        if invite and unlocked:
            text=crypto.pack_invite(invite['url'],invite['code'],invite['public'])
            out['invite']={'id':invite['id'],'url':invite['url'],'code':crypto.show_code(invite['code']),'text':text,'until':links.stamp(invite['until']),'qr':await hass.async_add_executor_job(qr_png,text)}
    return out


@websocket_api.websocket_command({'type':'haushalt_planer/connected',vol.Optional('session'):str,'payload':dict})
@websocket_api.async_response
async def ws_connected(hass,connection,msg):
    """Connected households: invitations, people, shares and what the others shared."""
    rt=hass.data.get(DOMAIN); service=rt.get('link_service') if rt else None
    if not service: connection.send_error(msg['id'],'not_ready','Integration nicht eingerichtet.'); return
    payload=msg['payload']; action=payload.get('action'); touched=None; greet=False; extra={}
    async with rt['lock']:
        profile=await authorize(hass,rt,connection,msg,'connected')
        if profile is None: return
        data=rt['data']; user=connection.user; person=linked_person(hass,data,user) or ''; clock=dt_util.now()
        unlocked=rt['access'].allowed(user,payload.get('token'),bool(data.get('settings',{}).get('password_hash')))
    try:
        if not preferences(data)['connected_enabled']: raise ValueError('Verbundene Haushalte sind ausgeschaltet.')
        if action in ADMIN_ACTIONS:
            if not user.is_admin or not unlocked: raise ValueError('Einstellungen sind gesperrt.')
        elif action not in (*MEMBER_ACTIONS,*stays.ACTIONS,*link_lists.ACTIONS): raise ValueError('Ungültige Aktion.')
        if action=='join': extra={'joined':await service.join(payload)}
        elif action=='invite':
            url=links.clean_url(payload.get('url'),payload.get('private') is True); name=links._text(payload.get('name',''),60,True)
            await hass.async_add_executor_job(service.invites.make,dt_util.utcnow(),name,url)
        elif action=='invite_cancel': service.invites.drop(payload.get('id'))
        elif action=='answer':
            if not await service.answer_far(payload.get('call'),payload.get('kind'),person): raise ValueError('Der Ruf ist schon beendet.')
        elif action=='retry':
            for event in service.wake.values(): event.set()
        elif action!='read':
            async with rt['lock']:
                store,chat=deepcopy(service.store),deepcopy(service.chat); names=service.names(); adults=await share_people(hass,rt)
                if action=='note_done': store['notes']=[x for x in store['notes'] if x['id']!=payload.get('id')]
                else:
                    link=links.find(store,payload.get('link')); lid=link['id']; own=names.get(person) or user.name or ''
                    if action=='confirm':
                        if payload.get('yes') is True: link['me_ok']=True; links.settle(link); greet=True
                        else: links.end(store,link,clock); greet=True
                        if payload.get('yes') is True and links.clip(payload.get('name'),60): link['name']=links._text(payload['name'],60)
                    elif action=='rename': link['name']=links._text(payload.get('name',''),60)
                    elif action=='address':
                        if link['role']!='guest': raise ValueError('Verbindung nicht gefunden.')
                        link['private']=payload.get('private') is True; link['url']=links.clean_url(payload.get('url'),link['private'])
                    elif action=='disconnect':
                        if payload.get('confirmation')!='DISCONNECT_HOUSEHOLD': raise ValueError('Bestätigung fehlt.')
                        links.end(store,link,clock); messages.drop_link(chat,lid); greet=True
                    elif action=='member':
                        who=payload.get('person'); greet=True; touched=lid
                        if payload.get('on') is True: links.join(link,who,person,adults,names); messages.sync(chat,await service.chat_people(),names,service.link_rooms(store)); messages.join_link(chat,lid,who,clock)
                        else:
                            if who not in names or not links.may_decide(who,person,adults): raise ValueError('Das entscheidet jede Person selbst.')
                            if payload.get('confirmation')!='LEAVE_HOUSEHOLD': raise ValueError('Bestätigung fehlt.')
                            places=messages.leave_link(chat,lid,who); links.leave(store,link,who,own,clock)
                            link['outbox']=[x for x in link['outbox'] if (x['m'].get('circle'),x['m'].get('key')) not in places]
                    elif action=='share_save':
                        raw=payload.get('share') if isinstance(payload.get('share'),dict) else {}
                        if raw.get('kind') in ('care','help') and not payload.get('id') and not (raw.get('person') in names and links.may_decide(raw['person'],person,adults)): raise ValueError('Das entscheidet jede Person selbst.')
                        if raw.get('kind')=='calendar':
                            entities=raw.get('options',{}).get('calendars',[]) if isinstance(raw.get('options'),dict) else []
                            if not isinstance(entities,list) or any(not isinstance(x,str) or not user.permissions.check_entity(x,POLICY_READ) for x in entities): raise ValueError('Kein Zugriff auf diesen Kalender.')
                        share=links.save_share(link,raw,payload.get('id',''),user.id,person,own,clock); service.events_at.pop(share['id'],None); touched=lid
                    elif action in ('share_pause','share_ok','share_end'):
                        share=links.own_share(link,payload.get('id'),user.id); touched=lid
                        if action=='share_pause': links.pause_share(link,share,payload.get('until'),own,clock)
                        elif action=='share_ok': share['reviewed']=links.stamp(clock)
                        else: links.end_share(link,share,own,clock)
                    elif action=='tell': links.set_tell(link,payload.get('id'),person,payload.get('tell'))
                    elif action=='nudge': links.nudge(link,payload.get('id'),person,own,clock); touched=lid
                    elif action in stays.ACTIONS:
                        if not links.member_id(link,person): raise ValueError('Bitte mach zuerst bei dieser Verbindung mit.')
                        plan,news=stays.change(link['stays'],action,payload,link['role'],person,list(link['members']),[x['id'] for x in link['peers']],clock); touched=lid
                        if action not in ('stay_people','stay_seen'): links.queue(link,'stays',plan['id'],links.member_id(link,person),clock,action=='stay_sync')
                        if action=='stay_save' and not payload.get('id'): extra={'plan':plan['id']}
                    elif action in link_lists.ACTIONS:
                        if not links.member_id(link,person): raise ValueError('Bitte mach zuerst bei dieser Verbindung mit.')
                        service.needs(store,[lid],'list')
                        row,news=link_lists.change(link['lists'],action,payload,link['role'],person,own,list(link['members']),[x['id'] for x in link['peers']],clock); touched=lid
                        if action!='list_people': links.queue(link,'lists',row['id'],links.member_id(link,person),clock,action=='list_sync')
                        if action=='list_save' and not payload.get('id'): extra={'list':row['id']}
                messages.sync(chat,await service.chat_people(),names,service.link_rooms(store)); await service.commit(store,chat)
        if greet: service.tell_all(); service.refresh(); [x.set() for x in service.wake.values()]
        if action=='address':
            line=service.lines.get(payload.get('link'))
            if line: await line.ws.close()
            service.wake.get(payload.get('link'),asyncio.Event()).set()
        if greet or touched:
            for lid in list(service.lines): service.push_out(lid)
        result={**await connected_view(service,user,person,user.is_admin,unlocked),**extra}
    except (ValueError,TypeError) as err: connection.send_error(msg['id'],'invalid_input',str(err)); return
    connection.send_result(msg['id'],result)


@websocket_api.websocket_command({'type':'haushalt_planer/messages',vol.Optional('session'):str,'payload':dict})
@websocket_api.async_response
async def ws_messages(hass,connection,msg):
    """Conversations of the signed-in person. Nobody else can read them, administrators included."""
    rt=hass.data.get(DOMAIN); service=rt.get('link_service') if rt else None
    if not service: connection.send_error(msg['id'],'not_ready','Integration nicht eingerichtet.'); return
    payload=msg['payload']; action=payload.get('action'); after=[]; go=set(); found=raw=meta=None
    if action=='send' and payload.get('media') is not None:
        # Checked and written before anything else waits for it.
        async with rt['lock']:
            if await authorize(hass,rt,connection,msg,'messages') is None: return
        value=payload['media']
        try:
            if not isinstance(value,dict) or value.get('kind') not in ('photo','voice') or not preferences(rt['data'])['messages_enabled']: raise ValueError('Ungültige Eingabe.')
            raw,meta=await hass.async_add_executor_job(*((media.new_photo,value.get('data')) if value['kind']=='photo' else (media.new_voice,value.get('data'),value.get('mime'),value.get('secs')))); await hass.async_add_executor_job((await service.storage()).save,meta['id'],raw)
        except (ValueError,TypeError) as err: connection.send_error(msg['id'],'invalid_input',str(err)); return
        except OSError: connection.send_error(msg['id'],'invalid_input','Der Platz für Fotos und Sprachnachrichten ist voll. Bitte lösche ältere.'); return
    try: done=await _ws_messages(hass,connection,msg,service,payload,action,after,go,meta)
    finally:
        if meta and meta['id'] not in messages.files(service.chat): await hass.async_add_executor_job(service.files.drop,[meta['id']])
    if done is None: return
    result,found=done
    if found:
        try: result['media']={'mime':found['mime'],'data':base64.b64encode(await hass.async_add_executor_job((await service.storage()).read,found['id'])).decode('ascii')}
        except ValueError as err: connection.send_error(msg['id'],'invalid_input',str(err)); return
    for lid in go: service.push_out(lid)
    for rid,row in after: service.spawn(service.push_message(rid,row),'alltagshub message')
    connection.send_result(msg['id'],result)


async def _ws_messages(hass,connection,msg,service,payload,action,after,go,meta):
    rt=service.rt; found=None
    async with rt['lock']:
        profile=await authorize(hass,rt,connection,msg,'messages')
        if profile is None: return None
        data=rt['data']; person=linked_person(hass,data,connection.user) or ''; clock=dt_util.now(); names=service.names()
        try:
            if not preferences(data)['messages_enabled']: raise ValueError('Nachrichten sind ausgeschaltet.')
            if action not in messages.ACTIONS or profile['role']=='child' and action=='keep': raise ValueError('Ungültige Aktion.')
            people=await service.chat_people()
            if person not in people: person=''
            chat,store=deepcopy(service.chat),deepcopy(service.store); messages.sync(chat,people,names,service.link_rooms(store)); homes,peers=service.homes(),service.peers()
            result={}
            if person:
                room=messages.find(chat,payload.get('room'),person,action=='circle_answer') if action not in ('read','start','prefs','search') else None
                def far(message): go.update(service.send_far(store,room,person,message,clock))
                def circle_changed(): 
                    lids={x['link'] for x in room['roster'].values() if x['link'] and x['state']!='out'}; go.update(lids|set(room['told'])); service.needs(store,lids,'circle')
                if action=='start':
                    if profile['role']=='child' and payload.get('far'): raise ValueError('Ungültige Aktion.')
                    room=messages.start(chat,payload,person,people,service.link_rooms(store),names); result['room']=room['id']
                    if room['kind']=='circle': circle_changed()
                elif action=='circle_edit':
                    if profile['role']=='child': raise ValueError('Ungültige Aktion.')
                    messages.edit_circle(room,payload,person,people,service.link_rooms(store),names); circle_changed()
                elif action=='circle_answer':
                    far({'t':'circle_answer','yes':payload.get('yes') is True}); messages.answer_circle(chat,room,person,payload.get('yes'),clock)
                elif action=='again':
                    row=messages.again(room,payload.get('id'),person); far(outgoing_row(row))
                elif action=='media':
                    found=messages.row_of(room,payload.get('id'),person).get('media')
                    if not found or not found['have']: raise ValueError('Diese Datei gibt es nicht mehr.')
                elif action=='prefs': messages.save_prefs(chat,person,payload.get('prefs'))
                elif action=='send':
                    if meta: service.needs(store,[room['link']] if room['link'] else messages.circle_links(room) if room['kind']=='circle' else [],'media')
                    row=messages.send(room,person,names[person],payload.get('text'),payload.get('reply',''),clock,meta); far(outgoing_row(row)); after.append((room['id'],dict(row)))
                elif action=='seen':
                    if messages.seen(room,person,payload.get('id')) and (room['link'] or room['kind']=='circle') and messages.prefs(chat,person)['receipts']:
                        last=next((x['id'] for x in reversed(room['rows']) if x['from'].startswith('~') and x['at']<=room['seen'][person]),'')
                        if last: far({'t':'msg_seen','id':last})
                elif action=='react': messages.react(room,payload.get('id'),person,payload.get('emoji'),person); far({'t':'msg_re','id':payload['id'],'emoji':payload.get('emoji')})
                elif action=='delete': messages.delete(room,payload.get('id'),person); far({'t':'msg_del','id':payload['id']})
                elif action=='clear':
                    for rid in messages.clear(room,person,payload.get('mine') is True): far({'t':'msg_del','id':rid})
                elif action=='keep':
                    if payload.get('days') not in messages.KEEP: raise ValueError('Ungültige Einstellung.')
                    room['keep']=payload['days']; messages.prune_room(room,clock)
                elif action=='mute': messages.set_mute(room,person,payload.get('until'),clock)
                elif action=='leave':
                    if room['kind']=='circle' and room['link']: far({'t':'circle_answer','yes':False})
                    elif room['kind']=='circle': go.update(room['told'])
                    messages.leave(chat,room,person)
                elif action=='search': result['found']=messages.search(chat,person,payload.get('query'),names,homes,peers)
                if action in ('open','send','react','delete','clear','keep') or action in ('start','circle_edit') or action=='circle_answer' and payload.get('yes') is True: result['open']={'id':room['id'],**messages.rows_view(chat,room,person,names,peers,before=payload.get('before','') if isinstance(payload.get('before',''),str) else '')}
            elif action!='read': raise ValueError('Dein Konto ist noch keiner Person im Haushalt zugeordnet.')
            await service.commit(store,chat) if store!=service.store or chat!=service.chat else None
            result.update(person=person,rooms=messages.overview(chat,person,names,homes,peers,clock) if person else [],prefs=messages.prefs(chat,person) if person else messages.PREFS,emoji=list(messages.EMOJI),phone=person in care_services(hass,data),
                people=[{'id':p,'name':names[p]} for p in people if p!=person],far=[{'link':k,'home':homes[k],'people':[{'id':i,'name':n} for i,n in v.items()]} for k,v in peers.items() if person and person in store['links'][k]['members']])
        except (ValueError,TypeError) as err: connection.send_error(msg['id'],'invalid_input',str(err)); return None
    return result,found


@websocket_api.websocket_command({'type':'haushalt_planer/messages_live',vol.Optional('session'):str,vol.Optional('payload'):dict})
@websocket_api.async_response
async def ws_messages_live(hass,connection,msg):
    """Tells an open page that something is new. It never carries any content."""
    rt=hass.data.get(DOMAIN); service=rt.get('link_service') if rt else None
    if not service: connection.send_error(msg['id'],'not_ready','Integration nicht eingerichtet.'); return
    async with rt['lock']:
        if await authorize(hass,rt,connection,{**msg,'payload':{'action':'read'}},'messages') is None: return
    if len(service.listeners)>=256: connection.send_error(msg['id'],'busy','Zu viele Verbindungen.'); return
    key=uuid4().hex; service.listeners[key]=lambda:connection.send_message(websocket_api.event_message(msg['id'],{'refresh':True}))
    connection.subscriptions[msg['id']]=lambda:service.listeners.pop(key,None)
    connection.send_result(msg['id'])


async def room_extra(service,person,result):
    """What the display beside the bed shows from here: messages, a friendly reminder, and who sees something."""
    clock=dt_util.now(); prefs=preferences(service.rt['data'])
    result['nudges']=links.nudges_for(service.store,person,clock) if prefs['connected_enabled'] else []
    result['shared']=links.shared_about(service.store,person,clock) if prefs['connected_enabled'] else []
    room=service.rt['care']['rooms'].get(person,{})
    if prefs['messages_enabled'] and room.get('messages'):
        result['messages']=messages.waiting_for(service.chat,person,clock,service.names(),service.peers(),service.homes()); result['quick']=messages.prefs(service.chat,person)['quick']
    else: result['messages']=[]


async def room_message(service,person,payload,reply):
    """Answer or confirm a message on the display. Everybody in the room may do that for this person."""
    clock=dt_util.now(); go=set()
    if not service.rt['care']['rooms'].get(person,{}).get('messages') or not preferences(service.rt['data'])['messages_enabled']: raise ValueError('Nachrichten sind ausgeschaltet.')
    names=service.names(); chat,store=deepcopy(service.chat),deepcopy(service.store); messages.sync(chat,await service.chat_people(),names,service.link_rooms(store)); room=messages.find(chat,payload.get('room'),person); row=None
    if reply:
        value=messages.text(payload.get('text'))
        if len(value)>120: raise ValueError('Eine Schnellantwort darf höchstens 120 Zeichen haben.')
        row=messages.send(room,person,names[person],value,'',clock); go=service.send_far(store,room,person,outgoing_row(row),clock)
    else: messages.seen(room,person,payload.get('id'))
    await service.commit(store,chat)
    for lid in go: service.push_out(lid)
    if row: service.spawn(service.push_message(room['id'],dict(row)),'alltagshub message')


def outgoing_row(row): return {'t':'msg',**{k:row[k] for k in ('id','at','text','reply')},**({'media':{k:v for k,v in row['media'].items() if k!='have'}} if row.get('media') else {})}


async def room_media(service,person,payload):
    """A photo or a voice message for the display, only from what it shows right now."""
    if not service.rt['care']['rooms'].get(person,{}).get('messages') or not preferences(service.rt['data'])['messages_enabled']: raise ValueError('Nachrichten sind ausgeschaltet.')
    if not any(x['id']==payload.get('id') and x['room']==payload.get('room') for x in messages.waiting_for(service.chat,person,dt_util.now(),service.names(),service.peers(),service.homes())): raise ValueError('Nachricht nicht gefunden.')
    meta=messages.row_of(messages.find(service.chat,payload['room'],person),payload['id'],person).get('media')
    if not meta or not meta['have']: raise ValueError('Diese Datei gibt es nicht mehr.')
    return {'mime':meta['mime'],'data':base64.b64encode(await service.hass.async_add_executor_job((await service.storage()).read,meta['id'])).decode('ascii')}


def register(hass):
    for command in (ws_connected,ws_messages,ws_messages_live): websocket_api.async_register_command(hass,command)
    hass.http.register_view(LinkView()); hass.http.register_view(PairView())


def attach(hass,rt,entry):
    """Starts the service for one loaded entry."""
    from homeassistant.helpers.event import async_track_time_change
    service=rt['link_service']=LinkService(hass,rt)
    entry.async_on_unload(async_track_time_change(hass,service.tick,second=40))
    entry.async_on_unload(hass.bus.async_listen('mobile_app_notification_action',service.phone_answer))
    @callback
    def care_changed():
        service.watch_buttons()
        for lid in list(service.lines): service.push_out(lid)
    entry.async_on_unload(async_dispatcher_connect(hass,CARE_SIGNAL,care_changed))
    service.start(); return service
