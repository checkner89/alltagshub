"""Private, local reward shops. Redeemed XP never lowers the earned level."""
from datetime import date
from uuid import uuid4
from .planner import preferences
from .challenges import challenge_summary

MAX_REWARDS=100
MAX_REDEMPTIONS=2000

def clean_title(value):
    if not isinstance(value,str) or not value.strip() or len(value)>120:
        raise ValueError('Ungültige Belohnung.')
    return value.strip()

def clean_cost(value):
    if type(value) is not int or not 1<=value<=100000:
        raise ValueError('Ungültige XP-Kosten.')
    return value

def clean_id(value):
    if not isinstance(value,str) or not value or len(value)>240:
        raise ValueError('Ungültige Belohnungs-ID.')
    return value

def clean_reward_shop(value):
    if not isinstance(value,dict) or len(value)>700: raise ValueError('Ungültige Belohnungsdaten.')
    result={}
    for person,shop in value.items():
        clean_id(person)
        if not isinstance(shop,dict) or set(shop)!={'rewards','redemptions'}: raise ValueError('Ungültige Belohnungsdaten.')
        result[person]={'rewards':[],'redemptions':[]}
        for key,limit in (('rewards',MAX_REWARDS),('redemptions',MAX_REDEMPTIONS)):
            items=shop[key]
            if not isinstance(items,list) or len(items)>limit: raise ValueError('Ungültige Belohnungsdaten.')
            seen=set()
            for row in items:
                if not isinstance(row,dict): raise ValueError('Ungültige Belohnung.')
                rid=clean_id(row.get('id'))
                if rid in seen: raise ValueError('Doppelte Belohnungs-ID.')
                seen.add(rid)
                clean={'id':rid,'title':clean_title(row.get('title')),'cost':clean_cost(row.get('cost'))}
                if key=='redemptions':
                    stamp=row.get('date')
                    if not isinstance(stamp,str) or date.fromisoformat(stamp).isoformat()!=stamp: raise ValueError('Ungültiges Datum.')
                    clean.update(date=stamp,reward_id=clean_id(row.get('reward_id')))
                result[person][key].append(clean)
    return result

def reward_summary(data,today,person):
    prefs=preferences(data)
    if not prefs['challenges_enabled'] or not prefs['rewards_enabled']:
        raise ValueError('Belohnungsshop ist deaktiviert.')
    if not person or not any(p['id']==person for p in data['people']):
        raise ValueError('Keine eindeutige HA-Person verknüpft.')
    profile=challenge_summary(data,today,person)['profile']
    shop=data.get('reward_shop',{}).get(person,{'rewards':[],'redemptions':[]})
    spent=sum(row['cost'] for row in shop['redemptions'])
    return {'earned':profile['xp'],'spent':spent,'available':max(0,profile['xp']-spent),'deficit':max(0,spent-profile['xp']),'rewards':[dict(x) for x in shop['rewards']],'redemptions':[dict(x) for x in reversed(shop['redemptions'])],'revision':data['revision']}

def change_reward(data,payload,today,person):
    current=reward_summary(data,today,person)
    if type(payload.get('revision')) is not int or payload['revision']!=data['revision']:
        raise ValueError('Plan wurde geändert. Bitte neu laden.')
    action=payload.get('action')
    shops=data.get('reward_shop',{})
    shop=shops.get(person,{'rewards':[],'redemptions':[]})
    rewards=shop['rewards']; history=shop['redemptions']
    if action=='add':
        title=clean_title(payload.get('title')); cost=clean_cost(payload.get('cost'))
        if len(rewards)>=MAX_REWARDS: raise ValueError('Maximal 100 Belohnungen möglich.')
        if person not in shops and len(shops)>=700: raise ValueError('Zu viele Belohnungsprofile.')
        rewards.append({'id':uuid4().hex,'title':title,'cost':cost})
    else:
        row=next((x for x in rewards if x['id']==payload.get('id')),None)
        if row is None: raise ValueError('Belohnung nicht gefunden.')
        if action=='edit':
            title=clean_title(payload.get('title')); cost=clean_cost(payload.get('cost'))
            row.update(title=title,cost=cost)
        elif action=='delete':
            if payload.get('confirmation')!='DELETE_REWARD': raise ValueError('Löschen muss ausdrücklich bestätigt werden.')
            rewards.remove(row)
        elif action=='redeem':
            if payload.get('confirmation')!='REDEEM_REWARD': raise ValueError('Einlösen muss ausdrücklich bestätigt werden.')
            if current['available']<row['cost']: raise ValueError('Nicht genügend XP verfügbar.')
            if len(history)>=MAX_REDEMPTIONS: raise ValueError('Einlösehistorie ist voll.')
            history.append({'id':uuid4().hex,'reward_id':row['id'],'title':row['title'],'cost':row['cost'],'date':today.isoformat()})
        else: raise ValueError('Unbekannte Aktion.')
    data.setdefault('reward_shop',{})[person]=shop


# Requests are operational household state, not exported with the ordinary reward shop.
# Account and current linked person are both required; approval debits the existing ledger atomically.
CHILD_REQUEST_LIMIT=100
def child_reward_summary(data,today,account,person):
    shop=reward_summary(data,today,person)
    rows=data.get('child_reward_requests',{}).get(account,[])
    return {**shop,'requests':[dict(x) for x in reversed(rows) if x['person']==person]}

def change_child_reward(data,payload,today,account,person,admin=False):
    current=child_reward_summary(data,today,account,person)
    if type(payload.get('revision')) is not int or payload['revision']!=data['revision']:
        raise ValueError('Plan changed; reload')
    action=payload.get('action')
    requests=data.setdefault('child_reward_requests',{})
    if account not in requests and len(requests)>=700: raise ValueError('Request profile limit')
    rows=requests.setdefault(account,[])
    if admin and action in ('child_admin_add','child_admin_edit','child_admin_delete'):
        operation=action.removeprefix('child_admin_')
        change_reward(data,{'action':operation,'id':payload.get('id'),'title':payload.get('title'),'cost':payload.get('cost'),'revision':data['revision'],'confirmation':payload.get('confirmation')},today,person)
        return
    if not admin and action=='child_request':
        reward=next((x for x in current['rewards'] if x['id']==payload.get('id')),None)
        if not reward or reward['cost']>current['available']: raise ValueError('Reward unavailable')
        if any(x['person']==person and x['reward_id']==reward['id'] and x['status']=='pending' for x in rows): raise ValueError('Request already pending')
        if sum(x['status']=='pending' for x in rows)>=20: raise ValueError('Pending request limit')
        if len(rows)>=CHILD_REQUEST_LIMIT:
            closed=next((x for x in rows if x['status']!='pending'),None)
            if closed is None: raise ValueError('Request history limit')
            rows.remove(closed)
        rows.append({'id':uuid4().hex,'person':person,'reward_id':reward['id'],'title':reward['title'],'cost':reward['cost'],'date':today.isoformat(),'status':'pending'})
        return
    if not ((admin and action in ('child_admin_approve','child_admin_reject')) or (not admin and action=='child_cancel')):
        raise PermissionError()
    row=next((x for x in rows if x['id']==payload.get('id') and x['person']==person and x['status']=='pending'),None)
    if row is None: raise ValueError('Request unavailable')
    if action=='child_admin_approve':
        if payload.get('confirmation')!='APPROVE_CHILD_REWARD': raise ValueError('Confirmation required')
        reward=next((x for x in current['rewards'] if x['id']==row['reward_id']),None)
        if not reward or (reward['title'],reward['cost'])!=(row['title'],row['cost']): raise ValueError('Reward changed; reject request and ask again')
        change_reward(data,{'action':'redeem','id':reward['id'],'revision':data['revision'],'confirmation':'REDEEM_REWARD'},today,person)
        row['status']='approved'
    else:
        row['status']='rejected' if admin else 'cancelled'
