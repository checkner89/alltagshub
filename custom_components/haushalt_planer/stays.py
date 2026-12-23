"""Who has the child when: a plan that two connected households keep together.

Both homes hold a full copy. A plan or a swap only counts once the other side agreed, and no side
can agree in the name of the other. The packing list belongs to both and needs no approval.
"h" is the home that waits for the connection, "g" the one that dials. Pure rules, no storage.
"""
from datetime import date,datetime,timedelta
import re
import secrets

SIDES={'host':'h','guest':'g'}
LENGTHS=(7,14,28)
MAX_PLANS=10
MAX_ITEMS=100
MAX_SWAPS=60
MAX_SWAP_DAYS=42
SHOWN_DAYS=28
ACTIONS=('stay_save','stay_answer','stay_withdraw','stay_swap','stay_swap_answer','stay_item','stay_item_done','stay_item_delete','stay_people','stay_delete')


def other(side): return 'g' if side=='h' else 'h'


def _id(value):
    if not isinstance(value,str) or not re.fullmatch(r'[0-9a-f]{16,32}',value): raise ValueError('invalid')
    return value


def _text(value,limit,required=False):
    if not isinstance(value,str) or len(value.strip())>limit or required and not value.strip(): raise ValueError('Bitte Text prüfen.')
    return value.strip()


def _day(value):
    try: return date.fromisoformat(value).isoformat()
    except (TypeError,ValueError): raise ValueError('Ungültiges Datum.') from None


def _count(value):
    if type(value) is not int or not 0<value<2**53: raise ValueError('invalid')
    return value


def _tick(now,old=0): return max(int(now.timestamp()*1000),old+1)


def clean_fields(value):
    """The agreement itself: name, first day of the rhythm, who has which night, and the handover."""
    if not isinstance(value,dict): raise ValueError('Ungültiger Plan.')
    pattern=value.get('pattern'); clock=value.get('time','')
    if not isinstance(pattern,str) or len(pattern) not in LENGTHS or set(pattern)-{'h','g'}: raise ValueError('Ungültiger Rhythmus.')
    if not isinstance(clock,str) or clock and not re.fullmatch(r'(?:[01][0-9]|2[0-3]):[0-5][0-9]',clock): raise ValueError('Ungültige Uhrzeit.')
    return {'child':_text(value.get('child',''),60,True),'start':_day(value.get('start')),'pattern':pattern,'time':clock,'place':_text(value.get('place',''),120)}


def clean_swap(value):
    if not isinstance(value,dict) or value.get('who') not in ('h','g'): raise ValueError('Ungültiger Tausch.')
    first,last=_day(value.get('from')),_day(value.get('to'))
    if not 0<=(date.fromisoformat(last)-date.fromisoformat(first)).days<MAX_SWAP_DAYS: raise ValueError('Ungültiger Zeitraum.')
    return {'from':first,'to':last,'who':value['who'],'note':_text(value.get('note',''),200)}


def flip(pattern): return pattern.translate(str.maketrans('hg','gh'))


def find(plans,rid,person):
    plan=plans.get(rid) if isinstance(rid,str) else None
    if plan is None or not may_see(plan,person): raise ValueError('Plan nicht gefunden.')
    return plan


def may_see(plan,person): return bool(person) and person in plan['mine'] and not plan['gone']


def holder(plan,day):
    base=plan['base']
    if base is None: return ''
    hits=[s for s in plan['swaps'].values() if s['state']=='yes' and s['from']<=day.isoformat()<=s['to']]
    if hits: return max(hits,key=lambda s:s['v'])['who']
    return base['pattern'][(day-date.fromisoformat(base['start'])).days%len(base['pattern'])]


def handovers(plan,first,days):
    out=[]
    if plan['base'] is None: return out
    for n in range(days):
        day=first+timedelta(days=n); who=holder(plan,day)
        if who!=holder(plan,day-timedelta(days=1)): out.append({'date':day.isoformat(),'who':who,'time':plan['base']['time'],'place':plan['base']['place']})
    return out


def last_handover(plan,now):
    for n in range(0,60):
        day=now.date()-timedelta(days=n)
        if plan['base'] and holder(plan,day)!=holder(plan,day-timedelta(days=1)):
            at=datetime.fromisoformat(day.isoformat()+'T'+(plan['base']['time'] or '00:00')).replace(tzinfo=now.tzinfo)
            if at<=now: return at
    return None


def packed(plan,item,now):
    """A tick holds until the next handover. After that the bag is packed anew."""
    if not item['done']: return False
    last=last_handover(plan,now)
    return last is None or item['done']>int(last.timestamp()*1000)


def change(plans,action,payload,role,person,people,peers,now):
    """One change made in this home. Returns the plan to send, and what the other side should be told."""
    side=SIDES[role]; stamp=_tick(now)
    if action=='stay_save':
        fields=clean_fields({**payload.get('plan',{}),'pattern':flip(payload.get('plan',{}).get('pattern','')) if side=='g' and isinstance(payload.get('plan',{}).get('pattern'),str) else payload.get('plan',{}).get('pattern')}) if isinstance(payload.get('plan'),dict) else clean_fields(None)
        if payload.get('id'): plan=find(plans,payload['id'],person)
        else:
            if sum(not x['gone'] for x in plans.values())>=MAX_PLANS: raise ValueError('Zu viele Pläne.')
            to=payload.get('to')
            if not isinstance(to,list) or not to or any(x not in peers for x in to): raise ValueError('Bitte mindestens eine Person auswählen.')
            plan={'id':secrets.token_hex(12),'base':None,'next':None,'swaps':{},'items':{},'gone':False,'mine':[person],'to':list(dict.fromkeys(to)),'told':''}
            plans[plan['id']]=plan
        if plan['next'] and plan['next']['by']!=side and plan['next']['state']=='asked': raise ValueError('Bitte zuerst den Vorschlag der anderen Seite beantworten.')
        plan['next']={**fields,'v':_tick(now,max((plan['base'] or {}).get('v',0),(plan['next'] or {}).get('v',0))),'by':side,'state':'asked'}; return plan,'plan'
    plan=find(plans,payload.get('id'),person)
    if action=='stay_answer':
        offer=plan['next']
        if not offer or offer['by']==side or offer['state']!='asked' or offer['v']!=payload.get('v'): raise ValueError('Der Vorschlag hat sich geändert. Bitte erneut ansehen.')
        if payload.get('yes') is True: plan['base']={k:offer[k] for k in ('child','start','pattern','time','place','v')}; plan['next']=None; return plan,'plan_yes'
        offer['state']='no'; return plan,'plan_no'
    if action=='stay_withdraw':
        if not plan['next'] or plan['next']['by']!=side: raise ValueError('Plan nicht gefunden.')
        plan['next']['state']='gone'
        if plan['base'] is None: plan['gone']=True
        return plan,''
    if action=='stay_swap':
        if plan['base'] is None: raise ValueError('Der Plan ist noch nicht bestätigt.')
        swap=clean_swap({**payload.get('swap',{}),'who':side if payload.get('swap',{}).get('us') is True else other(side)}) if isinstance(payload.get('swap'),dict) else clean_swap(None)
        if swap['to']<now.date().isoformat(): raise ValueError('Der Zeitraum liegt in der Vergangenheit.')
        if len(plan['swaps'])>=MAX_SWAPS: raise ValueError('Zu viele Vorschläge.')
        plan['swaps'][secrets.token_hex(8)]={**swap,'by':side,'state':'asked','v':stamp}; return plan,'swap'
    if action=='stay_swap_answer':
        swap=plan['swaps'].get(payload.get('swap')) if isinstance(payload.get('swap'),str) else None
        if swap is None or swap['state'] not in ('asked','yes'): raise ValueError('Vorschlag nicht gefunden.')
        answer=payload.get('answer')
        if answer=='gone' and swap['by']==side and swap['state']=='asked': swap['state']='gone'
        elif answer in ('yes','no') and swap['by']!=side and swap['state']=='asked': swap['state']=answer
        else: raise ValueError('Vorschlag nicht gefunden.')
        swap['v']=_tick(now,swap['v']); return plan,{'yes':'swap_yes','no':'swap_no'}.get(answer,'')
    if action=='stay_item':
        if sum(not x['gone'] for x in plan['items'].values())>=MAX_ITEMS: raise ValueError('Zu viele Einträge.')
        plan['items'][secrets.token_hex(8)]={'text':_text(payload.get('text',''),100,True),'done':0,'gone':False,'v':stamp}; return plan,''
    if action in ('stay_item_done','stay_item_delete'):
        item=plan['items'].get(payload.get('item')) if isinstance(payload.get('item'),str) else None
        if item is None or item['gone']: raise ValueError('Eintrag nicht gefunden.')
        item['v']=_tick(now,item['v'])
        if action=='stay_item_delete': item.update(gone=True,text='')
        else:
            if type(payload.get('on')) is not bool: raise ValueError('Ungültige Einstellung.')
            item['done']=item['v'] if payload['on'] else 0
        return plan,''
    if action=='stay_people':
        rows=payload.get('people')
        if not isinstance(rows,list) or person not in rows or any(x not in people for x in rows): raise ValueError('Person nicht gefunden.')
        plan['mine']=list(dict.fromkeys(rows)); return plan,''
    if action=='stay_delete':
        if payload.get('confirmation')!='DELETE_PLAN': raise ValueError('Bestätigung fehlt.')
        plan['gone']=True; return plan,'plan_gone'
    raise ValueError('Ungültige Aktion.')


def outgoing(plan): return {'id':plan['id'],'gone':plan['gone'],**({} if plan['gone'] else {k:plan[k] for k in ('base','next','swaps','items')})}


def _incoming(raw):
    """Everything from the other home is checked like something a person typed."""
    if not isinstance(raw,dict): raise ValueError('invalid')
    out={'id':_id(raw.get('id')),'gone':raw.get('gone') is True,'base':None,'next':None,'swaps':{},'items':{}}
    if raw.get('base'): out['base']={**clean_fields(raw['base']),'v':_count(raw['base'].get('v'))}
    if raw.get('next'):
        offer=raw['next']
        if offer.get('by') not in ('h','g') or offer.get('state') not in ('asked','no','gone'): raise ValueError('invalid')
        out['next']={**clean_fields(offer),'v':_count(offer.get('v')),'by':offer['by'],'state':offer['state']}
    for key,limit in (('swaps',MAX_SWAPS),('items',400)):
        rows=raw.get(key,{})
        if not isinstance(rows,dict) or len(rows)>limit: raise ValueError('invalid')
        for rid,row in rows.items():
            if key=='swaps':
                if row.get('by') not in ('h','g') or row.get('state') not in ('asked','yes','no','gone'): raise ValueError('invalid')
                out[key][_id(rid)]={**clean_swap(row),'by':row['by'],'state':row['state'],'v':_count(row.get('v'))}
            else:
                done=row.get('done'); gone=row.get('gone') is True
                if type(done) is not int or not 0<=done<2**53: raise ValueError('invalid')
                out[key][_id(rid)]={'text':'' if gone else _text(row.get('text',''),100,True),'done':done,'gone':gone,'v':_count(row.get('v'))}
    return out


def _same(one,two): return all(one[k]==two[k] for k in ('child','start','pattern','time','place'))


def merge(plans,raw,role,people,peers,now):
    """Takes over what the other home sent. Returns (plan, what happened)."""
    new=_incoming(raw); mine=SIDES[role]; theirs=other(mine); plan=plans.get(new['id']); news=''
    if plan is None:
        if new['gone'] or not people or len(plans)>=MAX_PLANS*3: return None,''
        plan=plans[new['id']]={'id':new['id'],'base':None,'next':None,'swaps':{},'items':{},'gone':False,'mine':people,'to':peers,'told':''}
    if plan['gone']: return plan,'send'
    if new['gone']: plan['gone']=True; return plan,'plan_gone'
    # They agreed to what this home proposed.
    if new['base'] and new['base']['v']>(plan['base'] or {'v':0})['v']:
        offer=plan['next']
        if offer and offer['by']==mine and offer['v']==new['base']['v'] and _same(offer,new['base']): plan['base']=new['base']; plan['next']=None; news='plan_yes'
        # Never agreed here, for example after an old backup came back: ask instead of accepting.
        elif not new['next']: new['next']={**new['base'],'by':theirs,'state':'asked'}
    offer,own=new['next'],plan['next']
    if offer and offer['by']==theirs and offer['v']>max((plan['base'] or {'v':0})['v'],own['v'] if own else 0): plan['next']=offer; news=news or ('plan' if offer['state']=='asked' else '')
    elif offer and own and offer['v']==own['v'] and offer['by']==own['by']:
        if own['by']==mine and offer['state']=='no' and own['state']=='asked': own['state']='no'; news='plan_no'
        elif own['by']==theirs and offer['state']=='gone': own['state']='gone'
    for rid,row in new['swaps'].items():
        old=plan['swaps'].get(rid)
        if old is None:
            if row['by']!=theirs or len(plan['swaps'])>=MAX_SWAPS*2: continue
            # A new wish is always open here, whatever the other side claims.
            plan['swaps'][rid]={**row,'state':'gone' if row['state']=='gone' else 'asked'}; news=news or ('swap' if row['state']=='asked' else '')
        elif row['v']>old['v'] and old['state']=='asked':
            if old['by']==mine and row['state'] in ('yes','no'): old.update(state=row['state'],v=row['v']); news=news or ('swap_yes' if row['state']=='yes' else 'swap_no')
            elif old['by']==theirs and row['state']=='gone': old.update(state='gone',v=row['v'])
    for rid,row in new['items'].items():
        old=plan['items'].get(rid)
        if old is None and len(plan['items'])<400 or old is not None and row['v']>old['v']: plan['items'][rid]=row
    prune(plan,now); return plan,news


def prune(plan,now):
    edge=(now.date()-timedelta(days=30)).isoformat(); old=int((now-timedelta(days=60)).timestamp()*1000)
    plan['swaps']={k:v for k,v in plan['swaps'].items() if v['to']>=edge}
    plan['items']={k:v for k,v in plan['items'].items() if not v['gone'] or v['v']>=old}


def view(plan,role,now):
    side=SIDES[role]; today=now.date(); first=today-timedelta(days=today.weekday())
    show=lambda row:{k:row[k] for k in ('child','start','time','place')}|{'pattern':row['pattern'] if side=='h' else flip(row['pattern'])}
    offer=plan['next'] if plan['next'] and plan['next']['state'] in ('asked','no') else None
    return {'id':plan['id'],'child':(plan['base'] or plan['next'] or {'child':''})['child'],'people':list(plan['mine']),'plan':show(plan['base']) if plan['base'] else None,
        'offer':{**show(offer),'v':offer['v'],'mine':offer['by']==side,'state':offer['state']} if offer and (offer['state']=='asked' or offer['by']==side) else None,
        'days':[{'date':(day:=first+timedelta(days=n)).isoformat(),'us':holder(plan,day)==side,'swapped':any(s['state']=='yes' and s['from']<=day.isoformat()<=s['to'] for s in plan['swaps'].values())} for n in range(SHOWN_DAYS)] if plan['base'] else [],
        'today':holder(plan,today)==side if plan['base'] else None,'handovers':[{**{k:x[k] for k in ('date','time','place')},'us':x['who']==side} for x in handovers(plan,today,SHOWN_DAYS)][:4],
        'swaps':[{'id':k,'from':s['from'],'to':s['to'],'note':s['note'],'us':s['who']==side,'mine':s['by']==side,'state':s['state']} for k,s in sorted(plan['swaps'].items(),key=lambda x:x[1]['from']) if s['state'] in ('asked','no') and s['to']>=today.isoformat() and (s['state']=='asked' or s['by']==side)],
        'items':[{'id':k,'text':x['text'],'done':packed(plan,x,now)} for k,x in sorted(plan['items'].items(),key=lambda x:(x[1]['text'].casefold(),x[0])) if not x['gone']]}


def tomorrow(plan,now):
    """The handover of tomorrow, once, in the evening before."""
    day=(now.date()+timedelta(days=1)).isoformat()
    if plan['gone'] or plan['base'] is None or now.hour<18 or plan['told']==day: return None
    found=next((x for x in handovers(plan,now.date()+timedelta(days=1),1)),None)
    if found: plan['told']=day
    return found
