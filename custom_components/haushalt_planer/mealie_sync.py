"""Opt-in, one-way Mealie sync. Local edits and deletions are never overwritten silently."""
import asyncio
import hashlib
import json
from uuid import uuid4
from urllib.parse import quote
from .importers import MAX_MEALIE, clean_base_url, clean_token, mealie_recipe
from .recipes import MAX_LIBRARY

FIELDS=('title','text','yield','prepTime','cookTime','totalTime','ingredients','instructions','notes','nutrition','link','categories','tags','tools','rating')
def fingerprint(row):
    return hashlib.sha256(json.dumps({k:row.get(k,[] if k in ('categories','tags','tools') else 0 if k=='rating' else '') for k in FIELDS},sort_keys=True,ensure_ascii=False).encode()).hexdigest()

def clean_config(payload,owner):
    interval=payload.get('interval',24)
    if type(interval) is not int or interval not in (6,12,24): raise ValueError('Interval must be 6, 12 or 24 hours')
    if payload.get('confirmed') is not True: raise ValueError('Explicit consent required to store Mealie token')
    return {'url':clean_base_url(payload.get('url')),'token':clean_token(payload.get('token')),'owner':owner,'interval':interval}

def public_status(cfg):
    return {'enabled':bool(cfg.get('token')),'interval':cfg.get('interval',24),'last_run':cfg.get('last_run',''),'report':cfg.get('report',{})}

def sync_recipes(data,incoming,baseline):
    rows=data.setdefault('recipes',[]); known={r.get('mela_id'):r for r in rows}
    previous=dict(baseline); result=dict(baseline)
    report={'added':0,'updated':0,'unchanged':0,'conflicts':[],'missing':0,'duplicate_sources':0}
    seen=set()
    def conflict(source,r,reason):
        report['conflicts'].append({'source':source,'title':r.get('title','')[:160],'reason':reason})
    for source,remote in incoming:
        if source in seen:
            report['duplicate_sources']+=1;continue
        seen.add(source)
        # Without content: the source has not changed it since the last run.
        if remote is None: report['unchanged']+=1;continue
        local=known.get(source); remote_hash=fingerprint(remote); base=previous.get(source)
        if local is None:
            if base is not None:
                conflict(source,remote,'local_deleted'); continue
            if len(rows)>=MAX_LIBRARY:
                conflict(source,remote,'library_full');continue
            uid=uuid4().hex; local={'id':uid,'mela_id':source,**remote}
            rows.append(local);known[source]=local;result[source]=remote_hash;report['added']+=1;continue
        local_hash=fingerprint(local)
        if local_hash==remote_hash:
            result[source]=remote_hash;report['unchanged']+=1;continue
        if base is None:
            conflict(source,local,'untracked_difference');continue
        if remote_hash==base:
            report['unchanged']+=1;continue
        if local_hash!=base or local.get('ingredient_rows') or local.get('step_details') or local.get('nutrition_values'):
            conflict(source,local,'local_changes');continue
        for field in FIELDS:
            if field in remote: local[field]=remote[field]
            else: local.pop(field,None)
        result[source]=remote_hash;report['updated']+=1
    report['missing']=sum(source not in seen for source in previous)
    # Missing upstream items are kept locally; no automatic deletion.
    return result,report

async def fetch_recipes(session,cfg):
    from aiohttp import ClientTimeout
    base=cfg['url']; headers={'Authorization':'Bearer '+cfg['token'],'Accept':'application/json'}
    async def fetch(path):
        async with session.get(base+path,headers=headers,timeout=ClientTimeout(total=15),allow_redirects=False) as response:
            if response.status!=200: raise ValueError('Mealie request failed')
            limit=4*1024*1024; raw=bytearray()
            async for chunk in response.content.iter_chunked(16384):
                raw.extend(chunk)
                if len(raw)>limit: raise ValueError('Mealie response too large')
            return await asyncio.to_thread(json.loads,raw)
    slugs=[]
    for page in range(1,21):
        listing=await fetch(f'/api/recipes?page={page}&perPage=50')
        if not isinstance(listing,dict) or not isinstance(listing.get('items'),list): raise ValueError('Invalid Mealie response')
        items=listing['items']; slugs.extend(x['slug'] for x in items if isinstance(x,dict) and isinstance(x.get('slug'),str))
        if not items or page>=int(listing.get('total_pages') or listing.get('totalPages') or 1) or len(slugs)>=MAX_MEALIE: break
    incoming=[]; failed=0
    for slug in list(dict.fromkeys(slugs))[:MAX_MEALIE]:
        try: incoming.append(mealie_recipe(await fetch('/api/recipes/'+quote(slug,safe=''))))
        except (ValueError,TypeError): failed+=1
    return incoming,failed
