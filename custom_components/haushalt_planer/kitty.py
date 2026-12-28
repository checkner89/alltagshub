"""The shared kitty: who paid what for whom, who owes whom, and what comes back every month.

Every amount is whole cents. An entry holds what somebody paid and how it is split: `extra` is what single
people pay for themselves, the rest goes to `people` by parts. A negative amount is money that came back.
Children, guests and displays never receive any of this.
"""
from calendar import monthrange
from datetime import date,timedelta
from uuid import uuid4

ACTIONS=('kitty_add','kitty_edit','kitty_delete','kitty_restore','kitty_settle','kitty_settle_delete','kitty_repeat_save','kitty_repeat_delete','kitty_pay','kitty_remind')
CATEGORIES=('food','household','rent','energy','internet','fun','travel','other')
EVERY={'week':0,'month':1,'quarter':3,'half':6,'year':12}
MAX_CENTS=100_000_000
MAX_ENTRIES=3000
FOLD=500
MAX_REPEATS=50
SHOWN=60
GONE_DAYS=30

def empty(): return {'entries':[],'settlements':[],'repeats':[],'pay':{},'names':{},'carry':{},'remind':0,'reminded':''}
def text(value,limit,required=False):
    if not isinstance(value,str): raise ValueError('Ungültige Eingabe.')
    value=value.strip()
    if len(value)>limit or required and not value or any(ord(c)<32 and c!='\n' for c in value): raise ValueError('Ungültige Eingabe.')
    return value
def day(value,today,ahead=0):
    try: found=date.fromisoformat(value) if isinstance(value,str) and len(value)==10 else None
    except ValueError: found=None
    if not found or found.year<2000 or found>today+timedelta(days=ahead): raise ValueError('Ungültiges Datum.')
    return found.isoformat()
def cents(value,low,high):
    if type(value) is not int or not low<=value<=high: raise ValueError('Ungültiger Betrag.')
    return value

def clean_split(payload,known):
    """Who shares the amount. `known` are the people somebody may name."""
    total=cents(payload.get('cents'),-MAX_CENTS,MAX_CENTS)
    if not total: raise ValueError('Ungültiger Betrag.')
    payer=payload.get('payer'); parts=payload.get('people',{}); extra=payload.get('extra',{})
    if not isinstance(payer,str) or payer not in known: raise ValueError('Bitte angeben, wer bezahlt hat.')
    if not isinstance(parts,dict) or not isinstance(extra,dict) or len(parts)>50 or len(extra)>50 or any(k not in known for k in (*parts,*extra)): raise ValueError('Person nicht gefunden.')
    parts={k:cents(v,1,100) for k,v in parts.items()}; extra={k:cents(v,1,MAX_CENTS) for k,v in extra.items()}
    rest=abs(total)-sum(extra.values())
    if rest<0: raise ValueError('Die einzelnen Beträge sind zusammen höher als der Gesamtbetrag.')
    if rest and not parts: raise ValueError('Die einzelnen Beträge ergeben nicht den Gesamtbetrag.')
    if not rest and not extra: raise ValueError('Bitte wählen, für wen es war.')
    return {'cents':total,'payer':payer,'people':parts,'extra':extra}

def shares(entry):
    """What each person bears. The cents that cannot be divided go round, so that nobody always pays them."""
    total=abs(entry['cents']); out=dict(entry['extra']); rest=total-sum(out.values()); parts=entry['people']; weight=sum(parts.values())
    if rest and weight:
        order=sorted(parts); turn=sum(map(ord,entry['id']))%len(order); order=order[turn:]+order[:turn]
        given={k:rest*parts[k]//weight for k in order}
        for k in order[:rest-sum(given.values())]: given[k]+=1
        for k,v in given.items(): out[k]=out.get(k,0)+v
    sign=1 if entry['cents']>0 else -1
    return {k:v*sign for k,v in out.items() if v}

def add_to(balance,entry):
    if entry.get('gone'): return
    balance[entry['payer']]=balance.get(entry['payer'],0)+entry['cents']
    for k,v in shares(entry).items(): balance[k]=balance.get(k,0)-v
def settle_in(balance,row):
    if row.get('gone'): return
    balance[row['from']]=balance.get(row['from'],0)+row['cents']; balance[row['to']]=balance.get(row['to'],0)-row['cents']

def balances(kitty):
    """Above zero: this person gets money. Below: this person owes money. Together always zero."""
    out=dict(kitty.get('carry',{}))
    for x in kitty['entries']: add_to(out,x)
    for x in kitty['settlements']: settle_in(out,x)
    return {k:v for k,v in out.items() if v}

def transfers(balance):
    """As few payments as possible, always from the largest debt to the largest credit."""
    owe=[[-v,k] for k,v in balance.items() if v<0]; get=[[v,k] for k,v in balance.items() if v>0]; out=[]
    # Somebody who owes exactly what somebody else gets is done with one payment.
    for a in list(owe):
        same=next((b for b in get if b[0]==a[0]),None)
        if same: out.append({'from':a[1],'to':same[1],'cents':a[0]}); owe.remove(a); get.remove(same)
    while owe and get:
        owe.sort(key=lambda x:(-x[0],x[1])); get.sort(key=lambda x:(-x[0],x[1])); amount=min(owe[0][0],get[0][0])
        out.append({'from':owe[0][1],'to':get[0][1],'cents':amount}); owe[0][0]-=amount; get[0][0]-=amount
        owe=[x for x in owe if x[0]]; get=[x for x in get if x[0]]
    return sorted(out,key=lambda x:(-x['cents'],x['from'],x['to']))

def fold(kitty):
    """Very old entries become a carried amount per person. What everybody owes stays exactly the same."""
    if len(kitty['entries'])<=MAX_ENTRIES: return
    kitty['entries'].sort(key=lambda x:(x['date'],x['id'])); carry=kitty.setdefault('carry',{})
    for x in kitty['entries'][:FOLD]: add_to(carry,x)
    del kitty['entries'][:FOLD]

def sweep(kitty,today):
    limit=(today-timedelta(days=GONE_DAYS)).isoformat()
    for key in ('entries','settlements'): kitty[key]=[x for x in kitty[key] if not x.get('gone') or x['gone']['at'][:10]>=limit]

def following(repeat,at):
    if repeat['every']=='week': return at+timedelta(days=7)
    month=at.month-1+EVERY[repeat['every']]; year=at.year+month//12; month=month%12+1
    return date(year,month,min(repeat['day'],monthrange(year,month)[1]))

def run_due(data,today):
    """Books what is due by now. Returns True when something changed."""
    kitty=data.get('kitty')
    if not kitty: return False
    changed=False; known={x['id'] for x in data.get('people',[])}
    for x in kitty['repeats']:
        if x['paused'] or x['payer'] not in known: continue
        for _ in range(60):
            at=date.fromisoformat(x['next'])
            if at>today or x['until'] and x['next']>x['until']: break
            kitty['entries'].append({'id':uuid4().hex,'title':x['title'],'category':x['category'],'note':x['note'],'cents':x['cents'],'payer':x['payer'],'people':dict(x['people']),'extra':dict(x['extra']),'date':x['next'],'by':x['by'],'actor':x['actor'],'created':today.isoformat()+'T00:00','repeat':x['id']})
            x['next']=following(x,at).isoformat(); changed=True
    if changed: fold(kitty)
    return changed

def head(payload,today):
    category=payload.get('category','other')
    if category not in CATEGORIES: raise ValueError('Ungültige Eingabe.')
    return {'title':text(payload.get('title',''),80,True),'category':category,'note':text(payload.get('note',''),300)}

def add(data,payload,now,user,actor,names):
    kitty=data.setdefault('kitty',empty()); today=now.date()
    row={'id':uuid4().hex,**head(payload,today),**clean_split(payload,names),'date':day(payload.get('date',today.isoformat()),today),'by':user,'actor':str(actor)[:100],'created':now.strftime('%Y-%m-%dT%H:%M')}
    if isinstance(payload.get('spend'),str): row['spend']=payload['spend'][:64]
    kitty['entries'].append(row); fold(kitty); return row

def from_receipt(lines,owners,total,payer,people):
    """Every line belongs to one person or to everybody. Discounts and deposits count for everybody."""
    extra={}
    for row,owner in zip(lines,owners):
        if owner: extra[owner]=extra.get(owner,0)+row['cents']
    over=sum(extra.values())-total
    # A discount can be larger than what is left for everybody. Then it lowers the single amounts, the largest first.
    for k in sorted(extra,key=lambda k:(-extra[k],k)):
        if over<=0: break
        cut=min(over,extra[k]); extra[k]-=cut; over-=cut
    if not isinstance(people,list) or any(not isinstance(x,str) for x in people): raise ValueError('Bitte wählen, für wen es war.')
    extra={k:v for k,v in extra.items() if v}
    return {'cents':total,'payer':payer,'people':{k:1 for k in people} if total>sum(extra.values()) else {},'extra':extra}

def change_kitty(data,payload,now,user,actor,person,names,admin=False):
    """One validated change. The caller holds the lock and has checked that this account may see the kitty."""
    action=payload.get('action'); kitty=data.setdefault('kitty',empty()); today=now.date(); stamp=now.strftime('%Y-%m-%dT%H:%M'); sweep(kitty,today)
    # People who have moved out keep their name, so that old entries stay readable.
    kitty['names']={**{k:v for k,v in kitty.get('names',{}).items()},**names}
    def find(key,rid):
        row=next((x for x in kitty[key] if x['id']==rid),None)
        if row is None: raise ValueError('Eintrag nicht gefunden.')
        return row
    def mine(row,*people):
        if not (admin or row['by']==user or person and person in people): raise ValueError('Das darf nur, wer es eingetragen hat.')
        return row
    if action=='kitty_add': add(data,payload,now,user,actor,names)
    elif action=='kitty_edit':
        row=mine(find('entries',payload.get('id')))
        if row.get('gone'): raise ValueError('Eintrag nicht gefunden.')
        known={**names,**{k:kitty['names'].get(k,'') for k in (row['payer'],*row['people'],*row['extra'])}}
        row.update(**head(payload,today),**clean_split(payload,known),date=day(payload.get('date',row['date']),today),changed={'actor':str(actor)[:100],'at':stamp})
    elif action=='kitty_delete': mine(find('entries',payload.get('id')))['gone']={'actor':str(actor)[:100],'at':stamp}
    elif action=='kitty_restore':
        row=next((x for key in ('entries','settlements') for x in kitty[key] if x['id']==payload.get('id')),None)
        if row is None: raise ValueError('Eintrag nicht gefunden.')
        mine(row,row.get('from'),row.get('to')).pop('gone',None)
    elif action=='kitty_settle':
        known={*names,*balances(kitty)}; a,b=payload.get('from'),payload.get('to')
        if not isinstance(a,str) or not isinstance(b,str) or a==b or a not in known or b not in known: raise ValueError('Person nicht gefunden.')
        kitty['settlements'].append({'id':uuid4().hex,'from':a,'to':b,'cents':cents(payload.get('cents'),1,MAX_CENTS),'date':day(payload.get('date',today.isoformat()),today),'by':user,'actor':str(actor)[:100],'created':stamp,'told':False,'by_person':person})
        for x in kitty['settlements'][:-MAX_ENTRIES]: settle_in(kitty.setdefault('carry',{}),x)
        del kitty['settlements'][:-MAX_ENTRIES]
    elif action=='kitty_settle_delete':
        row=find('settlements',payload.get('id')); mine(row,row['from'],row['to'])['gone']={'actor':str(actor)[:100],'at':stamp}
    elif action=='kitty_repeat_save':
        every=payload.get('every','month'); start=day(payload.get('next',today.isoformat()),today,800); until=payload.get('until','')
        if every not in EVERY or type(payload.get('paused',False)) is not bool or start<(today-timedelta(days=366)).isoformat(): raise ValueError('Ungültige Eingabe.')
        if until: until=day(until,today,20000)
        row={**head(payload,today),**clean_split(payload,names),'every':every,'next':start,'day':int(start[8:]),'until':until,'paused':payload.get('paused',False)}
        if payload.get('id'):
            old=find('repeats',payload['id']); mine(old)
            # The 31st stays the 31st, even after a month that is shorter.
            if old['next']==start: row['day']=old['day']
            old.update(row)
        else:
            if len(kitty['repeats'])>=MAX_REPEATS: raise ValueError('Mehr feste Kosten sind nicht möglich.')
            kitty['repeats'].append({'id':uuid4().hex,**row,'by':user,'actor':str(actor)[:100]})
        run_due(data,today)
    elif action=='kitty_repeat_delete': kitty['repeats'].remove(mine(find('repeats',payload.get('id'))))
    elif action=='kitty_pay':
        if not person: raise ValueError('Dein Konto ist mit keiner Person verknüpft.')
        value=text(payload.get('text',''),120)
        if value: kitty['pay'][person]=value
        else: kitty['pay'].pop(person,None)
    elif action=='kitty_remind': kitty['remind']=cents(payload.get('day'),0,28)
    else: raise ValueError('Unbekannte Aktion.')

def public(row,user,person,admin):
    """Whose account it was stays on the server. The page only needs to know whether this person may change it."""
    may=admin or row['by']==user or bool(person) and person in (row.get('from'),row.get('to'))
    return {**{k:v for k,v in row.items() if k not in ('by','told','by_person','created')},'mine':may}

def kitty_view(data,today,user='',person='',admin=False):
    kitty=data.get('kitty') or empty(); balance=balances(kitty); months={}
    for x in kitty['entries']:
        if x.get('gone'): continue
        month=months.setdefault(x['date'][:7],{'cents':0,'mine':0,'categories':{}}); own=shares(x).get(person,0)
        month['cents']+=x['cents']; month['mine']+=own; month['categories'][x['category']]=month['categories'].get(x['category'],0)+x['cents']
    entries=sorted(kitty['entries'],key=lambda x:(x['date'],x.get('created',''),x['id']),reverse=True)
    settled=sorted(kitty['settlements'],key=lambda x:(x['date'],x.get('created',''),x['id']),reverse=True)
    names={x['id']:x['name'] for x in data.get('people',[])}
    # Names of people who no longer live here, but only while something still mentions them.
    seen={*balance,*(k for x in entries[:SHOWN] for k in (x['payer'],*x['people'],*x['extra'])),*(k for x in settled[:SHOWN] for k in (x['from'],x['to']))}
    return {'entries':[{**public(x,user,person,admin),'shares':shares(x)} for x in entries[:SHOWN]],'count':len(entries),'settlements':[public(x,user,person,admin) for x in settled[:SHOWN]],
            'repeats':[public(x,user,person,admin) for x in sorted(kitty['repeats'],key=lambda x:(x['next'],x['title']))],'balances':balance,'transfers':transfers(balance),
            'pay':{k:v for k,v in kitty['pay'].items() if k in names},'former':{k:v for k,v in kitty.get('names',{}).items() if k in seen and k not in names},'months':dict(sorted(months.items(),reverse=True)[:13]),'remind':kitty.get('remind',0)}

def period(data,first,last,user='',person='',admin=False):
    """Everything between two days, for older months and for the file somebody saves."""
    today=date.max; first,last=day(first,today),day(last,today)
    if last<first: raise ValueError('Ungültiges Datum.')
    kitty=data.get('kitty') or empty(); inside=lambda rows:sorted((x for x in rows if first<=x['date']<=last),key=lambda x:(x['date'],x.get('created',''),x['id']),reverse=True)
    names={**kitty.get('names',{}),**{x['id']:x['name'] for x in data.get('people',[])}}
    return {'entries':[{**public(x,user,person,admin),'shares':shares(x)} for x in inside(kitty['entries'])],'settlements':[public(x,user,person,admin) for x in inside(kitty['settlements'])],'names':names}

def notices(data,now,services):
    """Somebody says that they have paid, and once a month what is still open. Marks what was sent."""
    kitty=data.get('kitty'); jobs=[]
    if not kitty: return jobs
    for x in kitty['settlements']:
        if x.get('told',True): continue
        x['told']=True
        if not x.get('gone'):
            for to in (x['to'],x['from']):
                if to!=x.get('by_person') and services.get(to): jobs.append({'service':services[to],'to':to,'type':'settled','from':x['from'],'person':x['to'],'cents':x['cents']}); break
    month=now.strftime('%Y-%m')
    if kitty.get('remind') and now.day==kitty['remind'] and '18:00'<=now.strftime('%H:%M')<'22:00' and kitty.get('reminded')!=month:
        kitty['reminded']=month
        jobs+=[{'service':services[x['from']],'to':x['from'],'type':'open','from':x['from'],'person':x['to'],'cents':x['cents']} for x in transfers(balances(kitty)) if services.get(x['from'])]
    return jobs

def message(job,lang,tx,money,names):
    amount=money(job['cents'])
    if job['type']=='settled':
        if job['to']==job['person']: return tx(lang,'Gemeinsame Kasse','Shared kitty'),tx(lang,'{a} hat dir {m} gegeben.','{a} gave you {m}.').format(a=names.get(job['from'],''),m=amount)
        return tx(lang,'Gemeinsame Kasse','Shared kitty'),tx(lang,'Eingetragen: Du hast {b} {m} gegeben.','Recorded: You gave {b} {m}.').format(b=names.get(job['person'],''),m=amount)
    return tx(lang,'Gemeinsame Kasse','Shared kitty'),tx(lang,'Du schuldest {b} noch {m}.','You still owe {b} {m}.').format(b=names.get(job['person'],''),m=amount)

def leave(kitty,person,name):
    """Somebody moves out: no longer part of the fixed costs. What is still open stays visible under their name."""
    kitty.setdefault('names',{})[person]=name; kitty['pay'].pop(person,None)
    for x in kitty['repeats']:
        x['people'].pop(person,None); x['extra'].pop(person,None)
        if x['payer']==person or not x['people'] and sum(x['extra'].values())!=abs(x['cents']): x['paused']=True

def restore(value,known):
    """Rebuild from a backup. Anything that does not add up is refused as a whole."""
    if not isinstance(value,dict): raise ValueError('Ungültige Eingabe.')
    out=empty(); far=date(2200,12,31); ids=set()
    names={text(k,64,True):text(v,100) for k,v in value.get('names',{}).items()}
    known={*known,*names,*(k for k in value.get('carry',{}))}
    def own(x):
        rid=text(x.get('id'),64,True)
        if rid in ids: raise ValueError('Ungültige Eingabe.')
        ids.add(rid); return {'id':rid,'by':text(x.get('by',''),64),'actor':text(x.get('actor',''),100)}
    def rows(key,limit):
        found=value.get(key,[])
        if not isinstance(found,list) or len(found)>limit or any(not isinstance(x,dict) for x in found): raise ValueError('Ungültige Eingabe.')
        return found
    def marks(x): return {k:{'actor':text(x[k].get('actor',''),100),'at':text(x[k].get('at',''),16,True)} for k in ('changed','gone') if isinstance(x.get(k),dict)}
    for x in rows('entries',MAX_ENTRIES): out['entries'].append({**own(x),**head(x,far),**clean_split(x,known),'date':day(x.get('date'),far),'created':text(x.get('created',''),16),**marks(x),**{k:text(x[k],64) for k in ('repeat','spend') if k in x}})
    for x in rows('settlements',MAX_ENTRIES):
        if x.get('from') not in known or x.get('to') not in known or x['from']==x['to']: raise ValueError('Ungültige Eingabe.')
        out['settlements'].append({**own(x),'from':x['from'],'to':x['to'],'cents':cents(x.get('cents'),1,MAX_CENTS),'date':day(x.get('date'),far),'created':text(x.get('created',''),16),'told':True,**marks(x)})
    for x in rows('repeats',MAX_REPEATS):
        if x.get('every') not in EVERY or type(x.get('paused')) is not bool: raise ValueError('Ungültige Eingabe.')
        # Somebody who has moved out may leave a fixed cost behind that is paused and shared by nobody.
        try: split=clean_split(x,known)
        except ValueError:
            if not x['paused'] or x.get('payer') not in known: raise
            split={'cents':cents(x.get('cents'),-MAX_CENTS,MAX_CENTS),'payer':x['payer'],'people':{},'extra':{}}
        out['repeats'].append({**own(x),**head(x,far),**split,'every':x['every'],'next':day(x.get('next'),far),'day':cents(x.get('day'),1,31),'until':day(x['until'],far) if x.get('until') else '','paused':x['paused']})
    out['names']=names; out['pay']={k:text(v,120,True) for k,v in value.get('pay',{}).items() if k in known}
    out['carry']={text(k,64,True):cents(v,-10**12,10**12) for k,v in value.get('carry',{}).items()}
    if sum(out['carry'].values()): raise ValueError('Ungültige Eingabe.')
    out['remind']=cents(value.get('remind',0),0,28); out['reminded']=text(value.get('reminded',''),7); return out
