"""Appointments a household member hides from others. Enforced before an event leaves the server.

A rule belongs to the account that made it. Nobody else is told about it, and every doubt is
resolved by hiding: shared wall displays and accounts without a person never see a hidden event.
"""
from datetime import datetime,timezone
import re
from uuid import uuid4

MAX_RULES=500
EVERYONE,WALL='everyone','wall'

def initial(): return {'schema':1,'rules':[]}

def title_key(value): return ' '.join(value.split()).casefold() if isinstance(value,str) else ''

def clean_hide(value,people):
    """Who must not see it. Hiding from anyone also hides it on the shared wall display."""
    if not isinstance(value,list) or len(value)>101 or any(not isinstance(x,str) for x in value): raise ValueError('Invalid visibility.')
    if not value: return []
    if EVERYONE in value: return [EVERYONE]
    known={x['id'] for x in people}
    if any(x!=WALL and x not in known for x in value): raise ValueError('Invalid visibility.')
    return [WALL,*sorted({x for x in value if x!=WALL})]

def clean_rule(value,owner,people):
    if not isinstance(value,dict): raise ValueError('Invalid visibility.')
    calendar,scope=value.get('calendar'),value.get('scope','event')
    uid,title=value.get('uid',''),value.get('title','')
    if not isinstance(calendar,str) or not re.fullmatch(r'calendar\.[a-z0-9_]{1,200}',calendar): raise ValueError('Invalid calendar.')
    if scope not in ('event','calendar') or not isinstance(uid,str) or len(uid)>1024 or not isinstance(title,str) or len(title)>250: raise ValueError('Invalid visibility.')
    if scope=='calendar': uid=title=''
    elif not uid and not title_key(title): raise ValueError('Invalid visibility.')
    return {'id':uuid4().hex,'owner':owner,'scope':scope,'calendar':calendar,'uid':uid,'title':title.strip(),'hide':clean_hide(value.get('hide'),people)}

def matches(rule,row):
    if rule['calendar']!=row.get('calendar'): return False
    if rule['scope']=='calendar': return True
    same=title_key(rule['title'])==title_key(row.get('summary',''))
    # Without an identity on one side, the name is all there is to compare.
    return row['uid']==rule['uid'] if rule['uid'] and row.get('uid') else same

def hides(rule,viewer,person,wall):
    if wall: return True
    if rule['owner']==viewer: return False
    if not person or EVERYONE in rule['hide']: return True
    return person in rule['hide']

def upsert(state,rule):
    """One rule per account and event. An empty audience removes it."""
    def same(x): return x['owner']==rule['owner'] and x['calendar']==rule['calendar'] and x['scope']==rule['scope'] and (x['uid']==rule['uid'] if x['uid'] and rule['uid'] else title_key(x['title'])==title_key(rule['title']))
    rules=[x for x in state['rules'] if not same(x)]
    if rule['hide']:
        if len(rules)>=MAX_RULES: raise ValueError('Too many hidden events.')
        rules.append(rule)
    return {**state,'rules':rules}

def blocking(state,entity,viewer,person,wall):
    return [r for r in state['rules'] if r['calendar']==entity and hides(r,viewer,person,wall)]

def calendar_hidden(state,entity,viewer,person,wall=False):
    return any(r['scope']=='calendar' for r in blocking(state,entity,viewer,person,wall))

def visible(state,rows,viewer,person,wall=False):
    """Rows this viewer may see. The owner also gets back who the event is hidden from."""
    out=[]
    for row in rows:
        if any(matches(r,row) for r in blocking(state,row.get('calendar'),viewer,person,wall)): continue
        own=next((r for r in state['rules'] if r['owner']==viewer and matches(r,row)),None) if not wall else None
        out.append({**row,'hide':own['hide'],'hide_scope':own['scope']} if own else row)
    return out

def relevant(state,entity,viewer,person,wall=False):
    """Whether reading this calendar needs event identities at all."""
    return any(r['calendar']==entity and (hides(r,viewer,person,wall) or r['owner']==viewer) for r in state['rules'])

def instant(value):
    try:
        if len(value)==10: return value
        return datetime.fromisoformat(value.replace('Z','+00:00')).astimezone(timezone.utc).isoformat()
    except (ValueError,AttributeError): return ''

def project(state,rows,identified,viewer,person,wall):
    """Filter rows without an identity with the help of the same rows read with one."""
    kept={}
    for row in visible(state,identified,viewer,person,wall):
        kept.setdefault((title_key(row['summary']),instant(row['start']),instant(row['end'])),[]).append(row)
    blocked=set()
    for row in identified:
        if any(matches(r,row) for r in blocking(state,row['calendar'],viewer,person,wall)): blocked.add((title_key(row['summary']),instant(row['start']),instant(row['end'])))
    out=[]
    for row in rows:
        key=(title_key(row['summary']),instant(row['start']),instant(row['end']))
        # A row the identified reading does not know cannot be judged, so it stays hidden.
        if key in blocked or key not in kept: continue
        hide=kept[key][0].get('hide'); out.append({**row,'hide':hide} if hide else row)
    return out

def own_rules(state,viewer):
    return [{k:r[k] for k in ('id','scope','calendar','title','hide')} for r in state['rules'] if r['owner']==viewer]

def counts(state,viewer):
    """For administrators: how many rules an account has, never what they hide."""
    out={}
    for r in state['rules']:
        if r['owner']!=viewer: out[r['owner']]=out.get(r['owner'],0)+1
    return out

def follow(state,calendar,before,title):
    """Rules that must survive an edit. Until the new identity is known they match by name."""
    return [{**r,'id':uuid4().hex,'uid':'','title':title} for r in state['rules'] if r['scope']=='event' and matches(r,before)] if before else []

def settle(state,pending,rows,start):
    """Give the rules made for a new or changed event its identity, once the calendar knows it."""
    ids={r['id'] for r in pending}; new={}; keep=[r for r in state['rules'] if r['id'] not in ids]
    for rule in pending:
        found={row['uid'] for row in rows if row.get('uid') and title_key(row['summary'])==title_key(rule['title']) and row['start'][:10]==start}
        if len(found)==1: rule={**rule,'uid':found.pop()}
        # The event kept its identity: only its name in the list has to follow.
        known=next((i for i,x in enumerate(keep) if rule['uid'] and x['owner']==rule['owner'] and x['uid']==rule['uid'] and x['calendar']==rule['calendar']),None)
        if known is None: new[rule['id']]=rule
        else: keep[known]={**keep[known],'title':rule['title']}
    return {**state,'rules':[*keep,*new.values()]}

def tighten(state):
    """After a full reset the people behind a rule are gone. Hide from everyone instead of nobody."""
    return {**state,'rules':[{**r,'hide':[EVERYONE] if r['hide']!=[WALL] else r['hide']} for r in state['rules']]}
