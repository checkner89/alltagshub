"""Start again at zero with earned Hubits and reward points, and nothing else.

Finished tasks, statistics, badges and rewards stay as they are. Only a mark is stored: what had
been collected up to now no longer counts. Taking the mark away brings everything back.
"""
from .planner import preferences

TEAM=''
KEYS=('xp','earned','adjusted','spent')

def mark(data,person):
    return data.get('points_reset',{}).get(person,{})

def since(value,data,person,key):
    """What has been collected since the mark. Unticking an older task never leads below zero."""
    return max(0,value-mark(data,person).get(key,0))

def balance(data,person,earned):
    """The reward account since the last reset. earned already starts at the mark."""
    shop=data.get('reward_shop',{}).get(person,{}); old=mark(data,person)
    spent=sum(x['cost'] for x in shop.get('redemptions',[]))-old.get('spent',0)
    adjusted=sum(x['amount'] for x in shop.get('adjustments',[]))-old.get('adjusted',0)
    return spent,earned+adjusted-spent

def clean_points_reset(value):
    if not isinstance(value,dict) or len(value)>700: raise ValueError('Ungültige Punkte.')
    result={}
    for person,row in value.items():
        if not isinstance(person,str) or len(person)>240 or not isinstance(row,dict) or set(row)!={*KEYS,'date'}: raise ValueError('Ungültige Punkte.')
        if any(type(row[k]) is not int or not (-10**9 if k=='adjusted' else 0)<=row[k]<=10**9 for k in KEYS): raise ValueError('Ungültige Punkte.')
        from datetime import date
        if not isinstance(row['date'],str) or date.fromisoformat(row['date']).isoformat()!=row['date']: raise ValueError('Ungültige Punkte.')
        result[person]=dict(row)
    return result

def _raw(data,today):
    """Everything ever collected, without any mark."""
    from .challenges import monday,progress_history,scored_rows
    current=monday(today).isoformat()
    weeks=progress_history(data,today,{k:list(scored_rows(v,k)) for k,v in data.get('weeks',{}).items() if k<=current})
    result={TEAM:[0,0],**{p['id']:[0,0] for p in data['people']}}
    for people in weeks.values():
        for person,value in people.items():
            result[TEAM][0]+=value['xp']
            if person in result and person!=TEAM: result[person][0]+=value['xp']; result[person][1]+=value.get('earned_points',value['xp'])
    return result

def points_view(data,today):
    cfg=preferences(data); raw=_raw(data,today)
    def row(person,name):
        xp,earned=raw[person]
        return {'id':person,'name':name,'xp':since(xp,data,person,'xp'),'points':max(0,balance(data,person,since(earned,data,person,'earned'))[1]) if person else 0,'reset':mark(data,person).get('date','')}
    return {'people':[row(p['id'],p['name']) for p in data['people']],'team':row(TEAM,'') if cfg['progress_mode']=='family' else None,
            'rewards':cfg['rewards_enabled'] is True,'revision':data['revision']}

def change_points(data,payload,today):
    if type(payload.get('revision')) is not int or payload['revision']!=data['revision']: raise ValueError('Plan wurde geändert. Bitte neu laden.')
    ids=payload.get('ids'); known={TEAM,*(p['id'] for p in data['people'])}
    if not isinstance(ids,list) or not ids or not all(isinstance(x,str) for x in ids) or len(set(ids))!=len(ids) or not set(ids)<=known: raise ValueError('Bitte mindestens eine Person auswählen.')
    marks={k:v for k,v in data.get('points_reset',{}).items() if k in known}
    if payload['action']=='points_restore':
        for person in ids: marks.pop(person,None)
    else:
        if payload.get('confirmation')!='RESET_POINTS': raise ValueError('Löschen muss ausdrücklich bestätigt werden.')
        what=payload.get('what',['xp','points'])
        if not isinstance(what,list) or not what or not all(x in ('xp','points') for x in what): raise ValueError('Bitte wählen, was auf null gesetzt wird.')
        raw=_raw(data,today)
        for person in ids:
            shop=data.get('reward_shop',{}).get(person,{}); new={**dict.fromkeys(KEYS,0),**marks.get(person,{}),'date':today.isoformat()}
            if 'xp' in what: new['xp']=raw[person][0]
            if 'points' in what: new.update(earned=raw[person][1],adjusted=sum(x['amount'] for x in shop.get('adjustments',[])),spent=sum(x['cost'] for x in shop.get('redemptions',[])))
            marks[person]=new
    data['points_reset']=marks
