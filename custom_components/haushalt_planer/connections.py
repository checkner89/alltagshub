"""Lasting connections to Tandoor and Grocy: private configuration, regular sync and its report.

Address and key live in a private Home Assistant store. They are never part of the household data, of a backup or of
an answer to the interface."""
import asyncio
import logging
from copy import deepcopy
from . import grocy_import,mealie_sync,tandoor_sync
from .home_server import MESSAGES,ServerError,clean_address,clean_key

_LOGGER=logging.getLogger(__name__)
INTERVALS={'tandoor':(6,12,24),'grocy':(1,6,24)}
MODULES={'tandoor':'recipes_enabled','grocy':'pantry_enabled'}
PHOTO_LIMIT=6*1024*1024
PHOTOS_PER_RUN=60*1024*1024
AFTER_CHANGE=30

def clean_config(source,payload,owner):
    if payload.get('confirmed') is not True: raise ValueError('Bestätigung fehlt.')
    return {'url':clean_address(payload.get('url')),'token':clean_key(payload.get('token')),'owner':owner,**clean_options(source,payload)}

def clean_options(source,payload):
    interval=payload.get('interval',INTERVALS[source][-1])
    if type(interval) is not int or interval not in INTERVALS[source]: raise ValueError('Ungültige Auswahl.')
    write=payload.get('write',False)
    if type(write) is not bool: raise ValueError('Ungültige Auswahl.')
    return {'interval':interval,**({'write':write} if source=='grocy' else {})}

def public_status(source,cfg,busy=False):
    on=bool(cfg.get('token'))
    return {'enabled':on,'busy':busy,**({'address':cfg['url'],'interval':cfg['interval'],'last_run':cfg.get('last_run',''),'last_attempt':cfg.get('last_attempt',0),'report':cfg.get('report',{}),'error':cfg.get('error',''),**({'write':cfg.get('write',False)} if source=='grocy' else {})} if on else {})}

class Connections:
    def __init__(self,hass,rt,store,config,allowed,enabled,now,active=lambda:True):
        self.hass=hass;self.rt=rt;self.store=store;self.config=config if isinstance(config,dict) else {}
        self.allowed=allowed;self.enabled=enabled;self.now=now;self.active=active
        self.locks={x:asyncio.Lock() for x in INTERVALS};self.timer=None

    def status(self,source): return public_status(source,self.config.get(source,{}),self.locks[source].locked())

    async def save(self,source,cfg):
        updated={k:v for k,v in self.config.items() if k!=source}
        if cfg: updated[source]=cfg
        await self.store.async_save(updated);self.config=updated

    async def connect(self,source,cfg):
        async with self.locks[source]:
            old=self.config.get(source,{})
            if source=='grocy': await self.rt['apply'](lambda data,today:grocy_import.forget_amounts(data),'grocy')
            await self.save(source,{**cfg,**({k:old[k] for k in ('photos',) if k in old} if old.get('url')==cfg['url'] else {})})

    async def configure(self,source,options):
        async with self.locks[source]:
            cfg=self.config.get(source)
            if not cfg: raise ValueError('Verbindung nicht gefunden.')
            if options.get('write') and not cfg.get('write'): await self.rt['apply'](lambda data,today:grocy_import.start_connection(data,today),'grocy')
            await self.save(source,{**cfg,**options})

    async def disconnect(self,source):
        async with self.locks[source]:
            if source=='grocy' and self.config.get(source): await self.rt['apply'](lambda data,today:grocy_import.forget_amounts(data),'grocy')
            await self.save(source,None)

    async def tick(self,now):
        for source in INTERVALS: await self.run(source)

    def pantry_changed(self):
        """A change in the pantry goes to Grocy shortly afterwards, several changes in a row together."""
        from homeassistant.helpers.event import async_call_later
        if not self.config.get('grocy',{}).get('write'): return
        self.stop()
        async def go(now): self.timer=None; await self.run('grocy',force=True)
        self.timer=async_call_later(self.hass,AFTER_CHANGE,go)

    def stop(self):
        if self.timer: self.timer();self.timer=None

    async def run(self,source,force=False):
        if self.locks[source].locked(): return
        async with self.locks[source]:
            cfg=self.config.get(source,{})
            # After a reload of Alltagshub a new instance looks after the connections. This one must not write any more.
            if not cfg.get('token') or not self.active() or not self.enabled(source): return
            stamp=self.now().timestamp()
            # A little slack, because the clock tick never comes at exactly the same second.
            if not force and stamp-cfg.get('last_attempt',0)<cfg['interval']*3600-300: return
            if not await self.allowed(cfg['owner']):
                await self.save(source,None); return
            result={**cfg,'last_attempt':stamp,'error':''}
            try:
                async with asyncio.timeout(600): result.update(await (self.tandoor if source=='tandoor' else self.grocy)(cfg))
                result['last_run']=self.now().isoformat(timespec='seconds')
            except ServerError as err: result['error']=str(err)
            except TimeoutError: result['error']=MESSAGES['unreachable']
            except Exception:
                if not self.active(): return
                _LOGGER.exception('Alltagshub sync with %s failed',source); result['error']='Der Abgleich hat nicht geklappt. Mehr steht im Protokoll von Home Assistant.'
            if self.active(): await self.save(source,result)

    def session(self):
        from homeassistant.helpers.aiohttp_client import async_get_clientsession
        return async_get_clientsession(self.hass)

    async def apply_if_changed(self,mutate,keys,source,**options):
        """Nothing new means no new revision: other devices do not reload for a sync without a result."""
        trial=deepcopy(self.rt['data']);today=self.now().date()
        result=await self.hass.async_add_executor_job(mutate,trial,today)
        if all(trial.get(k)==self.rt['data'].get(k) for k in keys): return result
        return await self.rt['apply'](mutate,source,in_executor=True,**options)

    async def tandoor(self,cfg):
        session=self.session();known=cfg.get('stamps',{})
        found=await tandoor_sync.fetch_recipes(session,cfg['url'],cfg['token'],known)
        incoming=found['incoming']
        def mutate(data,today):
            baseline=tandoor_sync.adopt(data,data.get('tandoor_baseline',{}),incoming)
            data['tandoor_baseline'],report=mealie_sync.sync_recipes(data,incoming,baseline)
            return report
        report=await self.apply_if_changed(mutate,('recipes','tandoor_baseline'),'import')
        # What stays different here is looked at again next time, so the hint does not vanish by itself.
        titles={x['source'] for x in report['conflicts']}
        stamps={k:v for k,v in found['stamps'].items() if k not in titles}
        tried=set(cfg.get('photos',[]));photos=await self.photos(session,cfg,found['photos'],tried)
        return {'stamps':stamps,'photos':sorted(tried),'report':{**{k:v for k,v in report.items() if k!='conflicts'},'conflicts':[{'title':x['title'],'reason':x['reason']} for x in report['conflicts'][:50]],'failed':found['failed'],'found':len(incoming),'photos':photos}}

    async def photos(self,session,cfg,paths,tried):
        from .recipe_source import normalize_image
        rows=[(r['mela_id'],paths[r['mela_id']]) for r in self.rt['data'].get('recipes',[]) if r.get('mela_id') in paths and not r.get('images') and r['mela_id'] not in tried]
        ready={};size=0
        for source,path in rows:
            if size>PHOTOS_PER_RUN: break
            raw=await tandoor_sync.fetch_photo(session,cfg['url'],cfg['token'],path,PHOTO_LIMIT);tried.add(source)
            if not raw: continue
            size+=len(raw)
            if picture:=await self.hass.async_add_executor_job(normalize_image,raw): ready[source]=picture
        if not ready: return 0
        media=self.rt['media']
        def mutate(data,today):
            count=0
            for row in data.get('recipes',[]):
                if row.get('images') or row.get('mela_id') not in ready: continue
                try: row['images']=[media.save(ready[row['mela_id']])];count+=1
                except (ValueError,OSError): continue
            return count
        return await self.rt['apply'](mutate,'import',with_media=True,in_executor=True)

    async def grocy(self,cfg):
        session=self.session();write=cfg.get('write') is True
        stock=await grocy_import.read_stock(session,cfg['url'],cfg['token'])
        sent=0;open_ops=[];blocked=[];added=[]
        if write:
            def plan(data,today): return grocy_import.plan_writes(data,stock)
            ops,blocked=await self.hass.async_add_executor_job(plan,deepcopy(self.rt['data']),None)
            if ops:
                ops,blocked=await self.rt['apply'](plan,'grocy',in_executor=True)
                sent,open_ops,added=await grocy_import.write_stock(session,cfg['url'],cfg['token'],ops)
                if open_ops: await self.rt['apply'](lambda data,today:grocy_import.take_back(data,open_ops),'grocy')
                stock=await grocy_import.read_stock(session,cfg['url'],cfg['token'])
        from .planner import preferences
        def merge(data,today):
            report=grocy_import.merge_stock(data,stock,today,write,preferences(data)['shopping_enabled'],added)
            if 'grocy_local' not in data: grocy_import.start_connection(data,today)
            return report
        report=await self.apply_if_changed(merge,('pantry','grocy_imports','grocy_local','shopping'),'grocy')
        conflicts=[*report['conflicts'],*blocked,*({'title':x['title'],'reason':'refused'} for x in open_ops)]
        return {'report':{**{k:v for k,v in report.items() if k!='conflicts'},'conflicts':conflicts[:50],'failed':stock['failed'],'found':len(stock['lots']),'sent':sent}}
