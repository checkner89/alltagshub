"""Optional Spritmonitor link: list vehicles, read fuel ups and send new ones.

Requests carry the personal bearer token and the application id. Spritmonitor
answers HTTP 200 even when it rejects an entry, so every answer is checked.
"""
import asyncio
import re

API='https://api.spritmonitor.de/v1'
ALLTAGSHUB_APP_ID='54c5c41eab2c89353fdc3fd7e47cff31'
USER_AGENT='Alltagshub (+https://github.com/checkner89/alltagshub)'
TIMEOUT=30


class SpritmonitorError(Exception):
    """A request failed or Spritmonitor rejected it."""


def app_id(cfg):
    return ALLTAGSHUB_APP_ID or (cfg.get('app_id') or '')


def public_status(cfg):
    return {'enabled':bool(cfg.get('token')),'app_id_builtin':bool(ALLTAGSHUB_APP_ID),'app_id_set':bool(app_id(cfg)),
            'last_run':cfg.get('last_run',''),'report':cfg.get('report',{})}


def clean_config(payload,owner):
    token=payload.get('token'); custom=payload.get('app_id','')
    if isinstance(token,str): token=re.sub(r'^\s*bearer\s+','',token,flags=re.I)  # copied together with the prefix
    if not isinstance(token,str) or not 20<=len(token.strip())<=500: raise ValueError('Bitte den persönlichen Spritmonitor-Token eintragen.')
    if not isinstance(custom,str) or len(custom)>200: raise ValueError('Ungültige App-ID.')
    if not ALLTAGSHUB_APP_ID and not custom.strip(): raise ValueError('Bitte die Spritmonitor-App-ID eintragen.')
    if payload.get('confirmed') is not True: raise ValueError('Bestätige, dass der Token in Home Assistant gespeichert wird.')
    return {'token':token.strip(),'app_id':custom.strip(),'owner':owner}


def check(result):
    if isinstance(result,dict) and result.get('errors'):
        fields=', '.join(sorted((result.get('errormessages') or {}).keys()))[:200]
        raise SpritmonitorError('Spritmonitor hat den Eintrag abgelehnt'+(': '+fields if fields else '.'))
    return result


async def call(session,cfg,path,params=None):
    headers={'Authorization':'Bearer '+cfg['token'],'Application-ID':app_id(cfg),'User-Agent':USER_AGENT}
    if not headers['Application-ID']: raise SpritmonitorError('Spritmonitor-App-ID fehlt.')
    last=None
    for attempt in range(3):
        try:
            async with asyncio.timeout(TIMEOUT):
                async with session.get(API+path,params=params,headers=headers) as response:
                    if response.status in (401,403): raise SpritmonitorError('Spritmonitor hat den Zugang abgelehnt. Token und App-ID prüfen.')
                    if response.status>=500 and attempt<2: last=SpritmonitorError('Spritmonitor antwortet nicht.'); continue
                    if response.status!=200: raise SpritmonitorError(f'Spritmonitor-Fehler {response.status}.')
                    return check(await response.json(content_type=None))
        except (asyncio.TimeoutError,OSError) as err:
            last=SpritmonitorError('Spritmonitor ist nicht erreichbar.')
            if attempt==2: raise last from err
    raise last or SpritmonitorError('Spritmonitor ist nicht erreichbar.')


async def remote_vehicles(session,cfg):
    rows=await call(session,cfg,'/vehicles.json')
    out=[]
    for v in rows if isinstance(rows,list) else []:
        if not isinstance(v,dict) or v.get('id') is None: continue
        tanks=await call(session,cfg,f"/vehicle/{int(v['id'])}/tanks.json")
        out.append({'id':int(v['id']),'name':' '.join(str(v.get(k) or '') for k in ('make','model')).strip() or str(v.get('id')),
                    'tanks':[{'id':int(t['id']),'name':str(t.get('name') or t.get('fuelsorttype') or t.get('id'))} for t in (tanks if isinstance(tanks,list) else []) if isinstance(t,dict) and t.get('id') is not None]})
    return out


async def remote_fuelings(session,cfg,vehicle,tank=None,limit=500):
    rows=[];offset=0
    while offset<limit:
        page=await call(session,cfg,f'/vehicle/{int(vehicle)}/fuelings.json',{'limit':50,'offset':offset})
        if not isinstance(page,list) or not page: break
        rows+=[r for r in page if isinstance(r,dict) and (tank is None or r.get('tankid') in (None,tank,str(tank)))]
        if len(page)<50: break
        offset+=50
    return rows


async def add_fueling(session,cfg,vehicle,tank,params):
    result=await call(session,cfg,f'/vehicle/{int(vehicle)}/tank/{int(tank)}/fueling.json',params)
    if not isinstance(result,dict) or result.get('id') in (None,''): raise SpritmonitorError('Spritmonitor hat keine Eintragsnummer gemeldet.')
    return str(result['id'])
