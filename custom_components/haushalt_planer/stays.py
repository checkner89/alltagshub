"""Who has the child when: a plan that two connected households keep together.

Both homes hold a full copy. A plan or a swap only counts once the other side agreed, and no side
can agree in the name of the other. The packing list belongs to both and needs no approval.
"h" is the home that waits for the connection, "g" the one that dials. Pure rules, no storage.

Every proposal has two answers, and each home only ever writes its own: "p" belongs to the home that
proposed (open, "gone" after taking it back, "ok" once it heard the yes), "a" to the other one ("yes"
or "no"). What counts follows from both alone, see state(). So both homes always come to the same
result, in whatever order things arrive. A yes that meets a withdrawal is a clash: the last common
plan stays, and the homes have to agree anew.
"""
from datetime import date,datetime,timedelta
import re
import secrets
from . import link_items as entries

SIDES={'host':'h','guest':'g'}
LENGTHS=(7,14,28)
MAX_PLANS=10
MAX_ITEMS=100
MAX_KEPT=400
MAX_SWAPS=60
MAX_SWAP_DAYS=42
SHOWN_DAYS=28
ACTIONS=('stay_save','stay_answer','stay_withdraw','stay_swap','stay_swap_answer','stay_item','stay_item_done','stay_item_delete','stay_people','stay_seen','stay_sync','stay_delete')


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


def _mark(value):
    if type(value) is not int or not 0<=value<2**53: raise ValueError('invalid')
    return value


_tick=entries.tick


def close(row,now):
    """The end of a plan or a list. Only the id stays for a while, so that nothing brings it back."""
    row.update(gone=True,v=_tick(now),mine=[],to=[],items={},stuck=False)
    for key,empty in (('name',''),('base',None),('next',None),('swaps',{})):
        if key in row: row[key]=empty


def forgotten(row,now): return row['gone'] and row['v']<int((now-timedelta(days=60)).timestamp()*1000)


# ---- one proposal, two answers ------------------------------------------------------------------

def state(x):
    """asked, said (a yes the other home has not confirmed yet), yes, no, gone or clash."""
    if x['a']=='yes': return {'ok':'yes','gone':'clash'}.get(x['p'],'said')
    if x['p']=='gone': return 'gone'
    return 'no' if x['a']=='no' else 'asked'


def _open(side): return {'by':side,'p':'','pv':0,'a':'','av':0,'seen':False}


def _say(x,side,value,now):
    key='p' if x['by']==side else 'a'; x[key]=value; x[key+'v']=_tick(now,x[key+'v'])


def _hear(x,new,mine):
    """Takes over the answer of the other home, never the own one."""
    key='a' if x['by']==mine else 'p'
    if new[key+'v']<=x[key+'v']: return False
    x[key],x[key+'v']=new[key],new[key+'v']; x['seen']=False; return True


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
    hits=[(s['av'],rid,s['who']) for rid,s in plan['swaps'].items() if state(s)=='yes' and s['from']<=day.isoformat()<=s['to']]
    if hits: return max(hits)[2]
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
    side=SIDES[role]; mark=_tick(now)
    if action=='stay_save':
        fields=clean_fields({**payload.get('plan',{}),'pattern':flip(payload.get('plan',{}).get('pattern','')) if side=='g' and isinstance(payload.get('plan',{}).get('pattern'),str) else payload.get('plan',{}).get('pattern')}) if isinstance(payload.get('plan'),dict) else clean_fields(None)
        if payload.get('id'): plan=find(plans,payload['id'],person)
        else:
            if sum(not x['gone'] for x in plans.values())>=MAX_PLANS: raise ValueError('Zu viele Pläne.')
            to=payload.get('to')
            if not isinstance(to,list) or not to or any(x not in peers for x in to): raise ValueError('Bitte mindestens eine Person auswählen.')
            plan={'id':secrets.token_hex(12),'base':None,'next':None,'swaps':{},'items':{},'gone':False,'mine':[person],'to':list(dict.fromkeys(to)),'told':'',**entries.MARKS}
            plans[plan['id']]=plan
        if plan['next'] and plan['next']['by']!=side and state(plan['next'])=='asked': raise ValueError('Bitte zuerst den Vorschlag der anderen Seite beantworten.')
        if plan['next'] and state(plan['next'])=='said': raise ValueError('Eure Zusage ist noch nicht drüben angekommen. Bitte warte, bis die Verbindung wieder da ist.')
        plan['next']={**fields,'v':_tick(now,max((plan['base'] or {}).get('v',0),(plan['next'] or {}).get('v',0))),**_open(side)}; return plan,'plan'
    plan=find(plans,payload.get('id'),person); offer=plan['next']
    if action=='stay_answer':
        if not offer or offer['by']==side or state(offer)!='asked' or offer['v']!=payload.get('v'): raise ValueError('Der Vorschlag hat sich geändert. Bitte erneut ansehen.')
        # It only counts once the other home confirmed that it still stands by its proposal.
        _say(offer,side,'yes' if payload.get('yes') is True else 'no',now); return plan,''
    if action=='stay_withdraw':
        if not offer or offer['by']!=side: raise ValueError('Plan nicht gefunden.')
        if state(offer)=='asked': _say(offer,side,'gone',now)
        offer['seen']=True
        if plan['base'] is None: close(plan,now)
        return plan,''
    if action=='stay_seen':
        row=plan['swaps'].get(payload['swap']) if isinstance(payload.get('swap'),str) else offer
        if not row or state(row) not in ('no','clash'): raise ValueError('Vorschlag nicht gefunden.')
        row['seen']=True; return plan,''
    if action=='stay_swap':
        if plan['base'] is None: raise ValueError('Der Plan ist noch nicht bestätigt.')
        swap=clean_swap({**payload.get('swap',{}),'who':side if payload.get('swap',{}).get('us') is True else other(side)}) if isinstance(payload.get('swap'),dict) else clean_swap(None)
        if swap['to']<now.date().isoformat(): raise ValueError('Der Zeitraum liegt in der Vergangenheit.')
        if sum(x['by']==side for x in plan['swaps'].values())>=MAX_SWAPS: raise ValueError('Zu viele Vorschläge.')
        old=plan['swaps'].get(payload.get('again')) if isinstance(payload.get('again'),str) else None
        if old and state(old) in ('no','clash'): old['seen']=True
        plan['swaps'][secrets.token_hex(8)]={**swap,'v':mark,**_open(side)}; return plan,'swap'
    if action=='stay_swap_answer':
        swap=plan['swaps'].get(payload.get('swap')) if isinstance(payload.get('swap'),str) else None; answer=payload.get('answer')
        if swap is None or state(swap)!='asked' or answer not in (('gone',) if swap['by']==side else ('yes','no')): raise ValueError('Vorschlag nicht gefunden.')
        _say(swap,side,answer,now); return plan,''
    if action=='stay_item':
        if sum(not x['gone'] for x in plan['items'].values())>=MAX_ITEMS: raise ValueError('Zu viele Einträge.')
        plan['items'][secrets.token_hex(8)]={'text':_text(payload.get('text',''),100,True),'done':0,'gone':False,'v':mark,'n':0}; return plan,''
    if action in ('stay_item_done','stay_item_delete'):
        item=plan['items'].get(payload.get('item')) if isinstance(payload.get('item'),str) else None
        if item is None or item['gone']: raise ValueError('Eintrag nicht gefunden.')
        if action=='stay_item_delete': entries.remove(plan['items'],payload['item'],now)
        else:
            if type(payload.get('on')) is not bool: raise ValueError('Ungültige Einstellung.')
            item['v']=_tick(now,item['v']); item['done']=item['v'] if payload['on'] else 0; entries.touch(item)
        return plan,''
    if action=='stay_people':
        rows=payload.get('people')
        if not isinstance(rows,list) or person not in rows or any(x not in people for x in rows): raise ValueError('Person nicht gefunden.')
        plan['mine']=list(dict.fromkeys(rows)); return plan,''
    if action=='stay_sync': return plan,''
    if action=='stay_delete':
        if payload.get('confirmation')!='DELETE_PLAN': raise ValueError('Bestätigung fehlt.')
        close(plan,now); return plan,'plan_gone'
    raise ValueError('Ungültige Aktion.')


ANSWERS=('by','p','pv','a','av')


def outgoing(plan,now,full=False):
    """The picture for the other home. Changes the plan, so it is made when it is sent and not before."""
    if plan['gone']: return {'id':plan['id'],'gone':True}
    bare=lambda x:{k:v for k,v in x.items() if k!='seen'}
    return {'id':plan['id'],'gone':False,'base':plan['base'],'next':bare(plan['next']) if plan['next'] else None,'swaps':{k:bare(x) for k,x in plan['swaps'].items()},**entries.picture(plan,now,full)}


def _incoming(raw):
    """Everything from the other home is checked like something a person typed."""
    if not isinstance(raw,dict): raise ValueError('invalid')
    out={'id':_id(raw.get('id')),'gone':raw.get('gone') is True,'base':None,'next':None,'swaps':{},'items':{}}
    if out['gone']: return out
    out.update(n=_count(raw.get('n')),seen=_mark(raw.get('seen')),full=raw.get('full') is True)
    def answers(row):
        if row.get('by') not in ('h','g') or row.get('p') not in ('','ok','gone') or row.get('a') not in ('','yes','no'): raise ValueError('invalid')
        return {'v':_count(row.get('v')),'by':row['by'],'p':row['p'],'pv':_mark(row.get('pv')),'a':row['a'],'av':_mark(row.get('av')),'seen':False}
    if raw.get('base'): out['base']={**clean_fields(raw['base']),'v':_count(raw['base'].get('v'))}
    if raw.get('next'): out['next']={**clean_fields(raw['next']),**answers(raw['next'])}
    for key,limit in (('swaps',MAX_SWAPS*2),('items',MAX_KEPT)):
        rows=raw.get(key,{})
        if not isinstance(rows,dict) or len(rows)>limit: raise ValueError('invalid')
        for rid,row in rows.items():
            if key=='swaps': out[key][_id(rid)]={**clean_swap(row),**answers(row)}
            else:
                done=row.get('done'); gone=row.get('gone') is True
                if type(done) is not int or not 0<=done<2**53: raise ValueError('invalid')
                out[key][_id(rid)]={'text':'' if gone else _text(row.get('text',''),100,True),'done':done,'gone':gone,'v':_count(row.get('v'))}
    return out


def _same(one,two): return all(one[k]==two[k] for k in ('child','start','pattern','time','place'))


def _settle(plan,offer): plan['base']={k:offer[k] for k in ('child','start','pattern','time','place','v')}; plan['next']=None


def _merge_plan(plan,new,mine,now):
    """The agreement itself. Returns (what happened, whether this home has to answer)."""
    theirs=other(mine); news=''; own=plan['next']; since=(plan['base'] or {'v':0})['v']; base=new['base']; offer=new['next']; again=False
    if base and base['v']>since:
        # They confirmed what both agreed on. A proposal of this home only stands there after a yes.
        if own and own['v']==base['v'] and _same(own,base) and state(own)==('said' if own['by']==theirs else 'asked'): news='plan_yes' if own['by']==mine else ''; _settle(plan,own); own=None; since=base['v']
        # Never agreed here, for example after an old backup came back: ask instead of accepting.
        elif not offer: offer={**base,**_open(theirs)}
    if offer and own and (offer['v'],offer['by'])==(own['v'],own['by']):
        if _hear(own,offer,mine):
            now_is=state(own)
            if own['by']==mine and now_is=='said': _settle(plan,own); return 'plan_yes',True
            news=news or {'no':'plan_no' if own['by']==mine else '','clash':'clash'}.get(now_is,'')
            # The other home cannot know about a clash before it hears the yes.
            again=now_is=='clash'
    elif offer and offer['by']==theirs and offer['v']>since and (own is None or (offer['v'],offer['by'])>(own['v'],own['by'])):
        plan['next']={**offer,'a':'','av':0}; news=news or ('plan' if state(plan['next'])=='asked' else '')
    # A yes to something that already counts here: tell them once more.
    elif offer and offer['by']==mine and offer['a']=='yes' and offer['v']==since: again=True
    elif own and own['by']==theirs and not own['p'] and own['v']>since: own['p'],own['pv']='gone',own['pv']+1; news=news or ('clash' if state(own)=='clash' else '')
    return news,again


def _merge_swaps(plan,new,mine,now):
    theirs=other(mine); news=''; again=False; today=now.date().isoformat()
    for rid,row in new['swaps'].items():
        old=plan['swaps'].get(rid)
        if old is None:
            if row['by']!=theirs or len(plan['swaps'])>=MAX_SWAPS*2: continue
            # A new wish is always open here, whatever the other side claims.
            plan['swaps'][rid]={**row,'a':'','av':0}; news=news or ('swap' if state(plan['swaps'][rid])=='asked' and row['to']>=today else '')
        elif _hear(old,row,mine):
            if old['by']==mine and state(old)=='said': _say(old,mine,'ok',now); news=news or 'swap_yes'; again=True
            elif state(old)=='clash': news=news or 'clash'; again=True
            elif old['by']==mine and state(old)=='no': news=news or 'swap_no'
    # They lost it, for example with an old backup. Nobody waits for it any longer.
    for rid,old in plan['swaps'].items():
        if old['by']==theirs and not old['p'] and rid not in new['swaps']: old['p'],old['pv']='gone',old['pv']+1
    return news,again


def merge(plans,raw,role,people,peers,now):
    """Takes over what the other home sent.

    Returns (what to tell people about, what happened, whether this home has to send its picture).
    """
    new=_incoming(raw); mine=SIDES[role]; plan=plans.get(new['id'])
    if new['gone']:
        if plan is None or plan['gone']: return None,'',False
        told=dict(plan); close(plan,now); return told,'plan_gone',False
    if plan is None:
        # Said out loud, so that the other home does not believe the plan has arrived.
        if not people or sum(not x['gone'] for x in plans.values())>=MAX_PLANS*2: raise ValueError('invalid')
        plan=plans[new['id']]={'id':new['id'],'base':None,'next':None,'swaps':{},'items':{},'gone':False,'mine':people,'to':peers,'told':'',**entries.MARKS}
    if plan['gone']: return None,'',True
    # An older picture that comes late never replaces a newer one.
    if new['n']<=plan['seen']: return None,'',False
    plan['seen']=new['n']; news,first=_merge_plan(plan,new,mine,now); more,second=_merge_swaps(plan,new,mine,now); third=entries.merge(plan,new['items'],new['seen'],new['full'],MAX_KEPT)
    prune(plan,now); return plan,news or more,first or second or third


def prune(plan,now):
    edge=(now.date()-timedelta(days=30)).isoformat(); plan['swaps']={k:v for k,v in plan['swaps'].items() if v['to']>=edge}


def view(plan,role,now):
    side=SIDES[role]; today=now.date(); first=today-timedelta(days=today.weekday())
    show=lambda row:{k:row[k] for k in ('child','start','time','place')}|{'pattern':row['pattern'] if side=='h' else flip(row['pattern'])}
    offer=plan['next']; now_is=state(offer) if offer and not offer['seen'] else ''
    # "said" is only shown where the yes was given, "no" only where it was asked.
    if now_is in ('gone','') or now_is=='said' and offer['by']==side or now_is=='no' and offer['by']!=side: offer=None
    def shown(x): return not x['seen'] and x['to']>=today.isoformat() and (state(x) in ('asked','clash') or state(x)=='no' and x['by']==side or state(x)=='said' and x['by']!=side)
    return {'id':plan['id'],'child':(plan['base'] or plan['next'] or {'child':''})['child'],'people':list(plan['mine']),'plan':show(plan['base']) if plan['base'] else None,'stuck':plan['stuck'],
        'offer':{**show(offer),'v':offer['v'],'mine':offer['by']==side,'state':now_is} if offer else None,
        'days':[{'date':(day:=first+timedelta(days=n)).isoformat(),'us':holder(plan,day)==side,'swapped':any(state(s)=='yes' and s['from']<=day.isoformat()<=s['to'] for s in plan['swaps'].values())} for n in range(SHOWN_DAYS)] if plan['base'] else [],
        'today':holder(plan,today)==side if plan['base'] else None,'handovers':[{**{k:x[k] for k in ('date','time','place')},'us':x['who']==side} for x in handovers(plan,today,SHOWN_DAYS)][:4],
        'swaps':[{'id':k,'from':s['from'],'to':s['to'],'note':s['note'],'us':s['who']==side,'mine':s['by']==side,'state':state(s)} for k,s in sorted(plan['swaps'].items(),key=lambda x:x[1]['from']) if shown(s)],
        'items':[{'id':k,'text':x['text'],'done':packed(plan,x,now)} for k,x in sorted(plan['items'].items(),key=lambda x:(x[1]['text'].casefold(),x[0])) if not x['gone']]}


def tomorrow(plan,now):
    """The handover of tomorrow, once, in the evening before."""
    day=(now.date()+timedelta(days=1)).isoformat()
    if plan['gone'] or plan['base'] is None or now.hour<18 or plan['told']==day: return None
    found=next((x for x in handovers(plan,now.date()+timedelta(days=1),1)),None)
    if found: plan['told']=day
    return found
