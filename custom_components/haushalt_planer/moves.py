"""Moving in and moving out: one step each, so that nothing of somebody who leaves stays behind by accident.

Only administrators may do this. Everybody else sees who came and went and their own deposit.
"""
from copy import deepcopy
from datetime import date
from uuid import uuid4
from . import kitty
from .kitty import MAX_CENTS,cents,day,text
from .living import flag,stamp

ACTIONS=('move_in','move_out','deposit_save','deposit_return','deposit_delete')
MAX_LOG=100

def empty(): return {'deposits':{},'log':[]}

def move_in(data,payload,today,configure):
    """A new member. The plan of this week is made again, so that tasks are shared from now on."""
    name=text(payload.get('name',''),100,True); entity=payload.get('entity','')
    if any(x['name'].casefold()==name.casefold() for x in data['people']): raise ValueError('Diese Person gibt es schon.')
    if entity and any(x.get('entity')==entity for x in data['people']): raise ValueError('Diese Person gibt es schon.')
    person={'id':uuid4().hex,'name':name,'entity':entity,'days':[0,1,2,3,4,5,6],'absences':[]}
    configure(data,[*deepcopy(data['people']),person],deepcopy(data['tasks']),today,True)
    joined=payload.get('repeats',[])
    if not isinstance(joined,list): raise ValueError('Ungültige Eingabe.')
    for x in (data.get('kitty') or {}).get('repeats',[]):
        # Fixed amounts per person need a look by a human, equal parts just get one more part.
        if x['id'] in joined and x['people']: x['people'][person['id']]=1
    moves=data.setdefault('moves',empty()); moves['log'].append({'id':uuid4().hex,'kind':'in','person':person['id'],'name':name,'date':day(payload.get('date',today.isoformat()),today,366)}); del moves['log'][:-MAX_LOG]
    if payload.get('deposit'): save_deposit(data,{'person':person['id'],**payload['deposit']},today,name)
    return person

def save_deposit(data,x,today,name):
    if not isinstance(x,dict): raise ValueError('Ungültige Eingabe.')
    box=data.setdefault('moves',empty())['deposits']; old=box.get(x['person'],{})
    paid=x.get('paid_on',''); box[x['person']]={'name':name,'cents':cents(x.get('cents'),1,MAX_CENTS),'paid_on':day(paid,today) if paid else '','holder':text(x.get('holder',''),100),'note':text(x.get('note',''),300),'returned':old.get('returned',0),'returned_on':old.get('returned_on',''),'returned_note':old.get('returned_note','')}

def give_back(data,x,today):
    row=(data.get('moves') or empty())['deposits'].get(x.get('person'))
    if not row: raise ValueError('Eintrag nicht gefunden.')
    row.update(returned=cents(x.get('cents'),0,row['cents']),returned_on=day(x.get('date',today.isoformat()),today),returned_note=text(x.get('note',''),300))

def owed(data,person): return kitty.balances(data['kitty']).get(person,0) if data.get('kitty') else 0

def move_out(data,payload,now,configure):
    """Hands everything over and removes the person from the household. The history keeps the name."""
    today=now.date(); pid=payload.get('person'); person=next((x for x in data['people'] if x['id']==pid),None)
    if person is None: raise ValueError('Person nicht gefunden.')
    if payload.get('confirmation')!='MOVE_OUT': raise ValueError('Der Auszug muss ausdrücklich bestätigt werden.')
    if len(data['people'])<2: raise ValueError('Es muss noch jemand hier wohnen.')
    if owed(data,pid) and flag(payload.get('open_balance',False)) is not True: raise ValueError('In der gemeinsamen Kasse ist noch etwas offen.')
    rest=[deepcopy(x) for x in data['people'] if x['id']!=pid]; known={x['id'] for x in rest}; hand=payload.get('tasks',{}); stock=payload.get('stock','share')
    if not isinstance(hand,dict) or any(v and v not in known for v in hand.values()) or stock not in ('share','delete'): raise ValueError('Ungültige Eingabe.')
    tasks=deepcopy(data['tasks'])
    for t in tasks:
        if t.get('fixed')==pid: t['fixed']=hand.get(t['id'],'')
        if t.get('reviewer')==pid: t['reviewer']='@admin'
        if pid in t.get('substitutes',[]): t['substitutes']=[x for x in t['substitutes'] if x!=pid and x!=t.get('fixed')]
        elif t.get('fixed') in t.get('substitutes',[]): t['substitutes']=[x for x in t['substitutes'] if x!=t['fixed']]
    configure(data,rest,tasks,today,True)
    if stock=='delete': data['pantry']=[x for x in data.get('pantry',[]) if x.get('owner')!=pid]
    for x in data.get('pantry',[]):
        if x.get('owner')==pid: x.pop('owner')
    data['shopping']=[x for x in data.get('shopping',[]) if x.get('for_person')!=pid or x.get('done')]
    if data.get('shopping_waiting'): data['shopping_waiting']=[x for x in data['shopping_waiting'] if x.get('for_person')!=pid]
    for x in data['shopping']:
        if x.get('for_person')==pid: x.pop('for_person')
    if data.get('bookings'): data['bookings']['rows']=[x for x in data['bookings']['rows'] if x['person']!=pid or x['end']<=stamp(now)]
    # Open polls count the people who live here.
    for x in data.get('polls',[]):
        if not x['closed'] and not (x['until'] and x['until']<=stamp(now)): x['votes'].pop(pid,None)
    for x in (data.get('trips') or {}).get('rows',[]):
        if pid in x['people'] and x['end']>=today.isoformat(): x['people'].remove(pid); x['items']=[i for i in x['items'] if i['person']!=pid]
    if data.get('kitty'): kitty.leave(data['kitty'],pid,person['name'])
    moves=data.setdefault('moves',empty()); moves['log'].append({'id':uuid4().hex,'kind':'out','person':pid,'name':person['name'],'date':day(payload.get('date',today.isoformat()),today,366)}); del moves['log'][:-MAX_LOG]
    if payload.get('deposit') and pid in moves['deposits']: give_back(data,{**payload['deposit'],'person':pid},today)
    return person

def change_moves(data,payload,now,configure):
    action=payload.get('action'); today=now.date()
    if action=='move_in': move_in(data,payload,today,configure)
    elif action=='move_out': move_out(data,payload,now,configure)
    elif action=='deposit_save':
        pid=payload.get('person'); name=next((x['name'] for x in data['people'] if x['id']==pid),'') or (data.get('moves') or empty())['deposits'].get(pid,{}).get('name','')
        if not name: raise ValueError('Person nicht gefunden.')
        save_deposit(data,payload,today,name)
    elif action=='deposit_return': give_back(data,payload,today)
    elif action=='deposit_delete':
        if (data.get('moves') or empty())['deposits'].pop(payload.get('person'),None) is None: raise ValueError('Eintrag nicht gefunden.')
    else: raise ValueError('Unbekannte Aktion.')

def moves_view(data,person='',admin=False):
    box=data.get('moves') or empty()
    return {'log':box['log'][::-1][:30],'deposits':[{'person':k,**v} for k,v in box['deposits'].items() if admin or k==person]}

def restore(value):
    if not isinstance(value,dict): raise ValueError('Ungültige Eingabe.')
    out=empty(); far=date(2200,12,31); deposits,log=value.get('deposits',{}),value.get('log',[])
    if not isinstance(deposits,dict) or len(deposits)>200 or not isinstance(log,list) or len(log)>MAX_LOG: raise ValueError('Ungültige Eingabe.')
    for k,x in deposits.items():
        holder={}; holder['moves']=out; save_deposit(holder,{**x,'person':text(k,64,True)},far,text(x.get('name',''),100,True)); row=out['deposits'][k]
        row.update(returned=cents(x.get('returned',0),0,row['cents']),returned_on=day(x['returned_on'],far) if x.get('returned_on') else '',returned_note=text(x.get('returned_note',''),300))
    for x in log:
        if x.get('kind') not in ('in','out'): raise ValueError('Ungültige Eingabe.')
        out['log'].append({'id':text(x.get('id'),64,True),'kind':x['kind'],'person':text(x.get('person',''),64),'name':text(x.get('name',''),100,True),'date':day(x.get('date'),far)})
    return out
