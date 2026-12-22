"""Rewards that switch a device on for a while. Pure helpers; the caller owns the I/O and the lock."""
from datetime import datetime,timedelta
import re

DOMAINS=('switch','light','media_player','input_boolean','fan')
# A device that stays unreachable is not chased forever.
GIVE_UP=timedelta(hours=12)

def clean_reward_device(value):
    """An entity and how long it stays on. Empty means: this reward switches nothing."""
    if value in (None,'',{}): return {}
    if not isinstance(value,dict) or set(value)-{'entity','minutes'}: raise ValueError('Invalid reward device')
    entity,minutes=value.get('entity',''),value.get('minutes')
    if not entity: return {}
    if not isinstance(entity,str) or len(entity)>150 or not re.fullmatch('(?:'+'|'.join(DOMAINS)+r')\.[a-z0-9_]+',entity): raise ValueError('Invalid reward device')
    if type(minutes) is not int or not 1<=minutes<=720: raise ValueError('Invalid reward duration')
    return {'entity':entity,'minutes':minutes}

def open_sessions(data): return data.get('reward_sessions',[])

def queue(data,rid,person,title,device):
    data['reward_sessions']=[*open_sessions(data),{'id':rid,'person':person,'title':title,**device,'until':''}]

def waiting(data): return [x for x in open_sessions(data) if not x['until']]

def begin(data,rid,now):
    """Start the clock. A second reward for a device that is already on adds its time to the end."""
    rows=[dict(x) for x in open_sessions(data)]
    row=next(x for x in rows if x['id']==rid)
    running=[datetime.fromisoformat(x['until']) for x in rows if x['entity']==row['entity'] and x['until']]
    row['until']=(max([now,*running])+timedelta(minutes=row['minutes'])).isoformat(timespec='seconds')
    data['reward_sessions']=rows
    return row

def due(data,now):
    """Finished sessions, and which entities must go off because nothing else keeps them on."""
    over=[x for x in open_sessions(data) if x['until'] and datetime.fromisoformat(x['until'])<=now]
    busy={x['entity'] for x in open_sessions(data) if x not in over}
    return over,[e for e in dict.fromkeys(x['entity'] for x in over) if e not in busy]

def abandoned(row,now): return now-datetime.fromisoformat(row['until'])>GIVE_UP

def stop(data,rid):
    """End a running reward early, including time that was added behind it."""
    row=next((x for x in open_sessions(data) if x['id']==rid),None)
    if row is None: raise ValueError('Reward is not running')
    data['reward_sessions']=[x for x in open_sessions(data) if x['entity']!=row['entity']]
    return row

def session_view(data,person):
    return [{k:x[k] for k in ('id','title','until','minutes')} for x in open_sessions(data) if x['person']==person and x['until']]
