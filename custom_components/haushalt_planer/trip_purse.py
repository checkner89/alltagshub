"""The purse of one trip: who paid what on the way, split between everybody who comes along.

Friends and relatives without an account take part by name only. Amounts, shares and transfers are those of the shared
kitty. The own household can settle as one, so that nobody has to transfer money to their partner. Children, displays
and calendars never see any of this.
"""
from uuid import uuid4
from . import kitty
from .kitty import cents,day,text

ACTIONS=('trip_purse_set','trip_spend_save','trip_spend_delete','trip_settle','trip_settle_delete')
HOME='@home'
MAX_GUESTS,MAX_SPENDS=30,500

def empty(): return {'on':False,'together':True,'guests':[],'entries':[],'settlements':[],'names':{}}
def involved(row): return {row['payer'],*row['people'],*row['extra']} if 'payer' in row else {row['from'],row['to']}
def everybody(trip,names):
    """Who may be named: those of the household who come along, and the guests."""
    return {**{x:names[x] for x in trip['people'] if x in names},**{x['id']:x['name'] for x in (trip.get('purse') or empty())['guests']}}

def _guests(value,old):
    if not isinstance(value,list) or len(value)>MAX_GUESTS or any(not isinstance(x,dict) for x in value): raise ValueError('Ungültige Eingabe.')
    known={x['id'] for x in old}; out=[]
    for x in value:
        rid=x.get('id') or ''
        if rid and rid not in known: raise ValueError('Person nicht gefunden.')
        out.append({'id':rid or 'g'+uuid4().hex[:12],'name':text(x.get('name'),60,True)})
    if len({x['id'] for x in out})!=len(out): raise ValueError('Ungültige Eingabe.')
    return out

def change(trip,payload,now,user,actor,person,names):
    purse=trip.get('purse') or empty(); action=payload['action']; today=now.date()
    if action=='trip_purse_set':
        for key in ('on','together'):
            if key in payload:
                if type(payload[key]) is not bool: raise ValueError('Ungültige Eingabe.')
                purse={**purse,key:payload[key]}
        if 'guests' in payload:
            guests=_guests(payload['guests'],purse['guests']); left={x['id'] for x in guests}; used=set().union(*map(involved,[*purse['entries'],*purse['settlements']]))
            gone=[x['name'] for x in purse['guests'] if x['id'] not in left and x['id'] in used]
            if gone: raise ValueError('Diese Person steht noch in einer Ausgabe.')
            purse={**purse,'guests':guests}
        trip['purse']=purse; return
    if not purse['on']: raise ValueError('Die Reisekasse ist ausgeschaltet.')
    known=everybody({**trip,'purse':purse},names)
    if action=='trip_spend_save': spend(trip,payload,now,user,actor,names)
    elif action=='trip_settle':
        # The household settles as one: whoever enters it stands for it.
        own=person if person in known else next((x for x in trip['people'] if x in known),''); a,b=[own if payload.get(k)==HOME else payload.get(k) for k in ('from','to')]
        if a not in known or b not in known or a==b: raise ValueError('Person nicht gefunden.')
        if len(purse['settlements'])>=MAX_SPENDS: raise ValueError('Mehr Einträge sind nicht möglich.')
        purse['settlements'].append({'id':uuid4().hex[:12],'from':a,'to':b,'cents':cents(payload.get('cents'),1,kitty.MAX_CENTS),'date':today.isoformat(),'actor':str(actor)[:60]}); _remember(purse,(a,b),names)
    else:
        rows=purse['entries' if action=='trip_spend_delete' else 'settlements']; row=next((x for x in rows if x['id']==payload.get('row')),None)
        if row is None: raise ValueError('Eintrag nicht gefunden.')
        rows.remove(row)
def _remember(purse,ids,names): purse['names'].update({x:names[x] for x in ids if x in names})

def spend(trip,payload,now,user,actor,names):
    purse=trip.get('purse') or empty(); rows=purse['entries']; row=next((x for x in rows if x['id']==payload.get('spend')),None); today=now.date()
    if not purse['on']: raise ValueError('Die Reisekasse ist ausgeschaltet.')
    if row is None and payload.get('spend'): raise ValueError('Eintrag nicht gefunden.')
    if row is None and len(rows)>=MAX_SPENDS: raise ValueError('Mehr Einträge sind nicht möglich.')
    # Somebody who no longer comes along may stay in an entry that is only corrected.
    known={**everybody(trip,names),**({x:'' for x in involved(row)} if row else {})}
    value={'title':text(payload.get('title',''),80,True),**kitty.clean_split(payload,known),'date':day(payload.get('date') or today.isoformat(),today)}
    if row: row.update(value)
    else: row={'id':uuid4().hex[:12],**value,'by':user,'actor':str(actor)[:60]}; rows.append(row)
    rows.sort(key=lambda x:(x['date'],x['id'])); _remember(purse,involved(row),names); return row

def view(trip,person=''):
    purse=trip.get('purse')
    if not purse or not purse['on']: return {'on':False,'guests':(purse or empty())['guests']}
    guests={x['id'] for x in purse['guests']}; balance={}; mine=0; one=purse['together'] and bool(guests)
    for k,v in kitty.balances(purse).items(): k=k if k in guests or not one else HOME; balance[k]=balance.get(k,0)+v
    balance={k:v for k,v in balance.items() if v}
    for x in purse['entries']: mine+=sum(v for k,v in kitty.shares(x).items() if (k not in guests if one else k==person))
    return {'on':True,'together':purse['together'],'guests':purse['guests'],'entries':[{k:v for k,v in x.items() if k!='by'} for x in reversed(purse['entries'])],'settlements':list(reversed(purse['settlements'])),'names':purse['names'],'one':one,
        'balance':balance,'transfers':kitty.transfers(balance),'total':sum(x['cents'] for x in purse['entries']),'mine':mine}

def carried(purse): return {**empty(),'on':purse['on'],'together':purse['together'],'guests':[dict(x) for x in purse['guests']]}
def restore(value):
    if value in (None,{}): return empty()
    if not isinstance(value,dict): raise ValueError('Ungültige Eingabe.')
    out=empty(); rows=lambda key,limit:[x for x in value.get(key,[]) if isinstance(x,dict)][:limit]
    if type(value.get('on',False)) is not bool or type(value.get('together',True)) is not bool: raise ValueError('Ungültige Eingabe.')
    out.update(on=value.get('on',False),together=value.get('together',True),guests=[{'id':text(x.get('id'),64,True),'name':text(x.get('name'),60,True)} for x in rows('guests',MAX_GUESTS)],names={text(k,64,True):text(v,100) for k,v in list(value.get('names',{}).items())[:200]})
    far=kitty.date(2200,1,1)
    for x in rows('entries',MAX_SPENDS): out['entries'].append({'id':text(x.get('id'),64,True),'title':text(x.get('title'),80,True),**kitty.clean_split(x,{k for k in involved(x) if isinstance(k,str) and 0<len(k)<=64}),'date':day(x.get('date'),far),'by':text(x.get('by',''),64),'actor':text(x.get('actor',''),60)})
    for x in rows('settlements',MAX_SPENDS): out['settlements'].append({'id':text(x.get('id'),64,True),'from':text(x.get('from'),64,True),'to':text(x.get('to'),64,True),'cents':cents(x.get('cents'),1,kitty.MAX_CENTS),'date':day(x.get('date'),far),'actor':text(x.get('actor',''),60)})
    for key in ('guests','entries','settlements'):
        if len({x['id'] for x in out[key]})!=len(out[key]): raise ValueError('Ungültige Eingabe.')
    return out
