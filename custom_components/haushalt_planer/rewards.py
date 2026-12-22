"""Private, local reward shops. Redeeming points never lowers the earned level."""
from datetime import date
from uuid import uuid4
from .planner import preferences
from .challenges import challenge_summary
from .reward_devices import clean_reward_device,network_names,queue,session_view

MAX_REWARDS=100
MAX_REDEMPTIONS=2000

def clean_title(value):
    if not isinstance(value,str) or not value.strip() or len(value)>120:
        raise ValueError('Ungültige Belohnung.')
    return value.strip()

def clean_cost(value):
    if type(value) is not int or not 1<=value<=100000:
        raise ValueError('Ungültige Punktekosten.')
    return value

def clean_id(value):
    if not isinstance(value,str) or not value or len(value)>240:
        raise ValueError('Ungültige Belohnungs-ID.')
    return value

def reward_terms(value):
    kind=value.get('kind','personal')
    if kind not in ('personal','family','activity','profile','avatar','custom'):
        raise ValueError('Invalid reward type')
    terms={} if kind=='personal' else {'kind':kind}
    cosmetic=value.get('cosmetic','')
    if not isinstance(cosmetic,str):raise ValueError('Invalid cosmetic reward')
    if cosmetic:
        from .challenges import PROFILE_ICONS
        allowed={'icon:'+k for k in PROFILE_ICONS if k!='photo'} if kind=='avatar' else {'frame:aurora'} if kind=='profile' else set()
        if cosmetic not in allowed:raise ValueError('Choose a matching cosmetic reward')
        terms['cosmetic']=cosmetic
    for key in ('valid_from','valid_until'):
        day=value.get(key,'')
        if not isinstance(day,str) or (day and date.fromisoformat(day).isoformat()!=day):
            raise ValueError('Invalid reward date')
        if day:terms[key]=day
    if terms.get('valid_from','')>terms.get('valid_until','9999-12-31'):
        raise ValueError('Invalid reward period')
    return terms

def available_on(row,today):
    return not row.get('archived') and row.get('valid_from','')<=today.isoformat()<=row.get('valid_until','9999-12-31')

def clean_reward_shop(value):
    if not isinstance(value,dict) or len(value)>700: raise ValueError('Ungültige Belohnungsdaten.')
    result={}
    for person,shop in value.items():
        clean_id(person)
        if not isinstance(shop,dict) or set(shop) not in ({'rewards','redemptions'},{'rewards','redemptions','adjustments'}): raise ValueError('Ungültige Belohnungsdaten.')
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
                clean.update(reward_terms(row))
                if key=='rewards' and (device:=clean_reward_device(row.get('device'))):clean['device']=device
                if 'catalog_group' in row:clean['catalog_group']=clean_id(row['catalog_group'])
                if key=='rewards':
                    if row.get('archived') is True:clean['archived']=True
                    if row.get('managed') is True:
                        clean['managed']=True
                        clean['approval_required']=row.get('approval_required') is True
                if key=='redemptions':
                    stamp=row.get('date')
                    if not isinstance(stamp,str) or date.fromisoformat(stamp).isoformat()!=stamp: raise ValueError('Ungültiges Datum.')
                    clean.update(date=stamp,reward_id=clean_id(row.get('reward_id')))
                result[person][key].append(clean)
        if 'adjustments' in shop:
            changes=shop['adjustments']
            if not isinstance(changes,list) or len(changes)>2000:raise ValueError('Invalid corrections')
            result[person]['adjustments']=[]
            seen=set()
            for item in changes:
                if not isinstance(item,dict):raise ValueError('Invalid correction')
                rid=clean_id(item.get('id'))
                amount=item.get('amount')
                if rid in seen or type(amount) is not int or not 1<=abs(amount)<=100000:raise ValueError('Invalid correction')
                seen.add(rid)
                result[person]['adjustments'].append(dict(id=rid,amount=amount,actor=clean_id(item.get('actor')),
                    reason=clean_title(item.get('reason')),date=date.fromisoformat(clean_id(item.get('date'))).isoformat()))
    return result

def shown_reward(row,admin):
    """Only administrators see which device a reward switches; everyone sees for how long."""
    device=row.get('device')
    if not device:return dict(row)
    return {**{k:v for k,v in row.items() if k!='device' or admin},'device_minutes':device['minutes']}

def reward_summary(data,today,person,admin=False):
    prefs=preferences(data)
    if (not prefs['challenges_enabled'] or not prefs['rewards_enabled'] or prefs['progress_mode']=='minimal'
        or not data.get('progress_preferences',{}).get(person,{}).get('participating',True)):
        raise ValueError('Belohnungswelt ist deaktiviert.')
    if not person or not any(p['id']==person for p in data['people']):
        raise ValueError('Keine eindeutige HA-Person verknüpft.')
    profile=challenge_summary(data,today,person)['profile']
    shop=data.get('reward_shop',{}).get(person,{'rewards':[],'redemptions':[]})
    spent=sum(row['cost'] for row in shop['redemptions'])
    changes=shop.get('adjustments',[])
    balance=profile['earned_points']+sum(x['amount'] for x in changes)-spent
    return {'earned':profile['earned_points'],'spent':spent,'available':max(0,balance),'deficit':max(0,-balance),
            'adjustments':[{k:x[k] for k in ('date','reason','amount')} for x in reversed(changes)],
            'archived':[shown_reward(x,admin) for x in shop['rewards'] if x.get('archived')],
            'sessions':session_view(data,person),**({'networks':network_names(data)} if admin else {}),
            'rewards':[{**shown_reward(x,admin),**({} if available_on(x,today) and (not x.get('cosmetic') or not any(r.get('cosmetic')==x['cosmetic'] for r in shop['redemptions'])) else {'unavailable':True})} for x in shop['rewards'] if not x.get('archived')],
            'redemptions':[dict(x) for x in reversed(shop['redemptions'])],'revision':data['revision']}

def adjust_points(data,payload,today,person,actor):
    # Actor comes from the authenticated HA session, never the request body.
    current=reward_summary(data,today,person)
    if type(payload.get('revision')) is not int or payload['revision']!=data['revision']:raise ValueError('Plan changed')
    if payload.get('confirmation')!='ADJUST_POINTS':raise ValueError('Confirmation required')
    amount=payload.get('amount')
    if type(amount) is not int or not 1<=abs(amount)<=100000 or amount < -current['available']:
        raise ValueError('Invalid adjustment')
    reason=clean_title(payload.get('reason'))
    shop=data.setdefault('reward_shop',{}).setdefault(person,{'rewards':[],'redemptions':[]})
    changes=shop.setdefault('adjustments',[])
    if len(changes)>=2000:raise ValueError('Correction history full')
    changes.append(dict(id=uuid4().hex,actor=clean_id(actor),reason=reason,amount=amount,date=today.isoformat()))

def change_reward(data,payload,today,person,*,manage=False,approved=False,devices=False):
    if payload.get('device') and not devices:raise PermissionError()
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
        rewards.append({'id':uuid4().hex,'title':title,'cost':cost,**reward_terms(payload),
                        **({'managed':True,'approval_required':payload.get('approval_required') is True} if manage else {}),
                        **({'device':device} if (device:=clean_reward_device(payload.get('device'))) else {})})
    else:
        row=next((x for x in rewards if x['id']==payload.get('id')),None)
        if row is None: raise ValueError('Belohnung nicht gefunden.')
        if manage and not row.get('managed'): raise PermissionError()
        if row.get('managed') and not manage and action!='redeem': raise PermissionError()
        if action=='redeem' and row.get('approval_required') and not approved: raise PermissionError()
        # A device stays under the administrator's control, even in a shop its owner may edit.
        if row.get('device') and not devices and not approved and (action!='redeem' or not row.get('managed')): raise PermissionError()
        if row.get('archived') and action!='restore':raise ValueError('Archived reward')
        if action=='archive':row['archived']=True
        elif action=='restore':row.pop('archived',None)
        elif action=='edit':
            title=clean_title(payload.get('title')); cost=clean_cost(payload.get('cost'))
            terms=reward_terms({**row,**payload})
            for k in ('kind','valid_from','valid_until','cosmetic'):row.pop(k,None)
            row.update(title=title,cost=cost,**terms)
            if devices and 'device' in payload:
                row.pop('device',None)
                if device:=clean_reward_device(payload['device']):row['device']=device
            if manage and 'approval_required' in payload:row['approval_required']=payload['approval_required'] is True
        elif action=='delete':
            if payload.get('confirmation')!='DELETE_REWARD': raise ValueError('Löschen muss ausdrücklich bestätigt werden.')
            rewards.remove(row)
        elif action=='redeem':
            if payload.get('confirmation')!='REDEEM_REWARD': raise ValueError('Einlösen muss ausdrücklich bestätigt werden.')
            if not available_on(row,today):raise ValueError('Reward unavailable')
            if current['available']<row['cost']: raise ValueError('Nicht genügend Punkte verfügbar.')
            if row.get('cosmetic') and any(x.get('cosmetic')==row['cosmetic'] for x in history):raise ValueError('Cosmetic already unlocked')
            if len(history)>=MAX_REDEMPTIONS: raise ValueError('Einlösehistorie ist voll.')
            history.append({'id':uuid4().hex,'reward_id':row['id'],'title':row['title'],'cost':row['cost'],'date':today.isoformat(),**reward_terms(row),**({'catalog_group':row['catalog_group']} if row.get('catalog_group') else {})})
            if row.get('device'):queue(data,history[-1]['id'],person,row['title'],row['device'])
        else: raise ValueError('Unbekannte Aktion.')
    data.setdefault('reward_shop',{})[person]=shop


def distribute_reward(data,payload,today,targets):
    """Atomically publish a single catalog offer to selected linked members.

    Each recipient gets the existing managed offer and spends only their own
    balance. There is no shared mutable wallet or duplicated debit.
    Caller has already verified the administrator and all account links.
    """
    from copy import deepcopy
    if type(payload.get('revision')) is not int or payload['revision']!=data['revision']:raise ValueError('Plan changed')
    if not 2<=len(targets)<=30 or len({pid for pid,_ in targets})!=len(targets):raise ValueError('Choose distinct household members')
    if payload.get('kind') not in ('family','activity','custom','profile','avatar','personal'):raise ValueError('Invalid offer')
    staged={**data,'reward_shop':deepcopy(data.get('reward_shop',{}))}
    group=uuid4().hex
    for pid,child in targets:
        change_reward(staged,{**payload,'action':'add','approval_required':child or payload.get('approval_required',True) is True},today,pid,manage=True,devices=True)
        staged['reward_shop'][pid]['rewards'][-1]['catalog_group']=group
    data['reward_shop']=staged['reward_shop']
    return group


# Account and current linked person are both required; approval debits the existing ledger atomically.
CHILD_REQUEST_LIMIT=2000

def clean_reward_requests(value):
    if not isinstance(value,dict) or len(value)>700:raise ValueError('Invalid reward request profiles')
    result={}
    seen=set()
    for account,rows in value.items():
        clean_id(account)
        if not isinstance(rows,list) or len(rows)>CHILD_REQUEST_LIMIT:raise ValueError('Invalid reward request history')
        result[account]=[]
        for row in rows:
            if not isinstance(row,dict):raise ValueError('Invalid reward request')
            rid=clean_id(row.get('id'));status=row.get('status')
            if rid in seen or status not in ('pending','approved','rejected','cancelled'):raise ValueError('Invalid request status')
            seen.add(rid)
            clean={'id':rid,'person':clean_id(row.get('person')),'reward_id':clean_id(row.get('reward_id')),
                   'title':clean_title(row.get('title')),'cost':clean_cost(row.get('cost')),
                   'date':date.fromisoformat(clean_id(row.get('date'))).isoformat(),'status':status}
            if row.get('adult') is True:clean['adult']=True
            if 'resolved_by' in row:clean['resolved_by']=clean_id(row['resolved_by'])
            if 'resolved_on' in row:clean['resolved_on']=date.fromisoformat(clean_id(row['resolved_on'])).isoformat()
            result[account].append(clean)
    return result

def restore_reward_requests(imported,current,today):
    # Never re-open a previously approved request or debit a restored balance
    # automatically. Imported pending requests are cancelled, not reactivated.
    incoming=clean_reward_requests(imported);local=clean_reward_requests(current)
    for account,rows in local.items():
        if account not in incoming and len(incoming)>=700:continue
        merged={r['id']:r for r in incoming.get(account,[])}
        for row in rows:
            if row['status']!='pending' or row['id'] not in merged:merged[row['id']]=row
        incoming[account]=list(merged.values())[-CHILD_REQUEST_LIMIT:]
    for rows in incoming.values():
        for row in rows:
            if row['status']=='pending':row.update(status='cancelled',resolved_on=today.isoformat())
    return clean_reward_requests(incoming)
def child_reward_summary(data,today,account,person,admin=False):
    shop=reward_summary(data,today,person,admin)
    if not admin:
        shop['rewards']=[r for r in shop['rewards'] if available_on(r,today)]
        shop.pop('archived',None)
    shop.pop('adjustments',None)
    rows=data.get('child_reward_requests',{}).get(account,[])
    return {**shop,'requests':[{k:v for k,v in x.items() if k!='resolved_by'} for x in reversed(rows) if x['person']==person and not x.get('adult')]}

def adult_reward_summary(data,today,account,person,admin=False):
    shop=reward_summary(data,today,person,admin)
    requests=[{k:v for k,v in x.items() if k!='resolved_by'} for x in reversed(data.get('child_reward_requests',{}).get(account,[]))
              if x['person']==person and x.get('adult') is True]
    if not admin:return {**shop,'requests':requests}
    # Approvers see only the offers they manage and the specific requests,
    # never the person's unrelated shop, points balance or point history.
    return {'rewards':[x for x in shop['rewards'] if x.get('managed')],
            'archived':[x for x in shop['archived'] if x.get('managed')],
            'sessions':shop['sessions'],'networks':shop['networks'],
            'requests':[{**x,'can_approve':x['cost']<=shop['available']} for x in requests],
            'revision':shop['revision']}

def change_child_reward(data,payload,today,account,person,admin=False,*,adult=False,actor=None):
    current=adult_reward_summary(data,today,account,person,admin) if adult else child_reward_summary(data,today,account,person,admin)
    available=reward_summary(data,today,person)['available'] if adult else current['available']
    if type(payload.get('revision')) is not int or payload['revision']!=data['revision']:
        raise ValueError('Plan changed; reload')
    action=payload.get('action')
    requests=data.setdefault('child_reward_requests',{})
    if account not in requests and len(requests)>=700: raise ValueError('Request profile limit')
    rows=requests.setdefault(account,[])
    if admin and action in ('child_admin_add','child_admin_edit','child_admin_delete','child_admin_archive','child_admin_restore'):
        operation=action.removeprefix('child_admin_')
        managed=adult or any(r['id']==payload.get('id') and r.get('managed') for r in data.get('reward_shop',{}).get(person,{}).get('rewards',[]))
        if managed and not adult:payload={**payload,'approval_required':True}
        change_reward(data,{**payload,'action':operation},today,person,manage=managed,devices=True)
        return
    if not admin and action=='child_request':
        reward=next((x for x in current['rewards'] if x['id']==payload.get('id')),None)
        if not reward or reward.get('unavailable') or reward['cost']>available or adult and not reward.get('approval_required'): raise ValueError('Reward unavailable')
        if any(x['person']==person and x['reward_id']==reward['id'] and x['status']=='pending' for x in rows): raise ValueError('Request already pending')
        if sum(x['status']=='pending' for x in rows)>=20: raise ValueError('Pending request limit')
        if len(rows)>=CHILD_REQUEST_LIMIT:
            closed=next((x for x in rows if x['status']!='pending'),None)
            if closed is None: raise ValueError('Request history limit')
            rows.remove(closed)
        rows.append({'id':uuid4().hex,'person':person,'reward_id':reward['id'],'title':reward['title'],'cost':reward['cost'],'date':today.isoformat(),'status':'pending',**({'adult':True} if adult else {})})
        return
    if not ((admin and action in ('child_admin_approve','child_admin_reject')) or (not admin and action=='child_cancel')):
        raise PermissionError()
    row=next((x for x in rows if x['id']==payload.get('id') and x['person']==person and x['status']=='pending' and bool(x.get('adult'))==adult),None)
    if row is None: raise ValueError('Request unavailable')
    if action=='child_admin_approve':
        if payload.get('confirmation')!='APPROVE_CHILD_REWARD': raise ValueError('Confirmation required')
        reward=next((x for x in current['rewards'] if x['id']==row['reward_id']),None)
        if not reward or reward.get('unavailable') or (reward['title'],reward['cost'])!=(row['title'],row['cost']): raise ValueError('Reward changed; reject request and ask again')
        change_reward(data,{'action':'redeem','id':reward['id'],'revision':data['revision'],'confirmation':'REDEEM_REWARD'},today,person,approved=True)
        row['status']='approved'
    else:
        row['status']='rejected' if admin else 'cancelled'
    row['resolved_on']=today.isoformat()
    if actor:row['resolved_by']=clean_id(actor)
