"""Personal to-do lists, for example for work.

They are no household tasks: no points, no plan, no statistics, not on the wall display and not
in the household backup file. A list belongs to one Home Assistant account. Others see it only
when the owner shares it with them, administrators included.
"""
from calendar import monthrange
from copy import deepcopy
from datetime import date,timedelta
import re
from uuid import uuid4

REPEATS=('','daily','workdays','weekly','monthly','yearly')
COLOURS=('sage','blue','violet','amber','rose','grey')
MAX_LISTS=30
MAX_ITEMS=500
DONE_DAYS=90
DONE_KEEP=200
ACTIONS=('read','list_save','list_delete','list_leave','item_save','item_done','item_delete','item_order','clear_done')


def initial(): return {'schema':1,'lists':[]}


def valid(store): return isinstance(store,dict) and store.get('schema')==1 and isinstance(store.get('lists'),list)


def _text(value,limit,required=False):
    if not isinstance(value,str) or len(value.strip())>limit or required and not value.strip(): raise ValueError('Bitte Text prüfen.')
    return value.strip()


def _flag(value):
    if type(value) is not bool: raise ValueError('Ungültige Einstellung.')
    return value


def _day(value):
    if value=='': return ''
    try: return date.fromisoformat(value).isoformat()
    except (TypeError,ValueError): raise ValueError('Ungültiges Datum.') from None


def may_use(row,user_id,person): return row['owner']==user_id or bool(person) and person in row['shared']


def find(store,rid,user_id,person,own=False):
    row=next((x for x in store['lists'] if x['id']==rid),None)
    # The same answer for "not there" and "not yours".
    if row is None or not may_use(row,user_id,person) or own and row['owner']!=user_id: raise ValueError('Liste nicht gefunden.')
    return row


def find_item(row,rid):
    item=next((x for x in row['items'] if x['id']==rid),None)
    if item is None: raise ValueError('Eintrag nicht gefunden.')
    return item


def clean_list(payload,people,own):
    if not isinstance(payload,dict) or set(payload)-{'name','colour','workdays','shared'}: raise ValueError('Ungültige Liste.')
    shared=payload.get('shared',[])
    if payload.get('colour','sage') not in COLOURS: raise ValueError('Ungültige Einstellung.')
    if not isinstance(shared,list) or len(shared)>20 or len(set(shared))!=len(shared) or any(x not in people or x==own for x in shared): raise ValueError('Person nicht gefunden.')
    return {'name':_text(payload.get('name',''),60,True),'colour':payload.get('colour','sage'),'workdays':_flag(payload.get('workdays',False)),'shared':list(shared)}


def clean_item(payload):
    if not isinstance(payload,dict) or set(payload)-{'text','note','due','time','repeat','star','remind'}: raise ValueError('Ungültiger Eintrag.')
    due,time,repeat=_day(payload.get('due','')),payload.get('time',''),payload.get('repeat','')
    if time and (not isinstance(time,str) or not re.fullmatch(r'(?:[01][0-9]|2[0-3]):[0-5][0-9]',time)): raise ValueError('Ungültige Uhrzeit.')
    if repeat not in REPEATS: raise ValueError('Ungültige Wiederholung.')
    if (time or repeat) and not due: raise ValueError('Bitte zuerst ein Datum wählen.')
    remind=_flag(payload.get('remind',False))
    if remind and not time: raise ValueError('Für eine Erinnerung fehlt die Uhrzeit.')
    return {'text':_text(payload.get('text',''),200,True),'note':_text(payload.get('note',''),2000),'due':due,'time':time,'repeat':repeat,'star':_flag(payload.get('star',False)),'remind':remind}


def following(due,repeat,today):
    """The next date after today, so that a to-do left for weeks does not come back as overdue."""
    first=day=date.fromisoformat(due); step=0
    while step==0 or day<=today:
        step+=1
        if repeat=='daily': day=first+timedelta(days=step)
        elif repeat=='weekly': day=first+timedelta(days=7*step)
        elif repeat=='workdays':
            day+=timedelta(days=1)
            while day.weekday()>4: day+=timedelta(days=1)
        else:
            months=first.month-1+step*(12 if repeat=='yearly' else 1); year,month=first.year+months//12,months%12+1
            day=date(year,month,min(first.day,monthrange(year,month)[1]))
    return day.isoformat()


def _prune(row,today):
    floor=(today-timedelta(days=DONE_DAYS)).isoformat()
    done=sorted((x for x in row['items'] if x['done'] and x['done'][:10]>=floor),key=lambda x:x['done'],reverse=True)[:DONE_KEEP]
    keep={x['id'] for x in done}; row['items']=[x for x in row['items'] if not x['done'] or x['id'] in keep]


def change(store,action,payload,user_id,person,name,people,now):
    today=now.date()
    if action=='list_save':
        rid=payload.get('id','')
        row=find(store,rid,user_id,person,True) if rid else None
        fields=clean_list(payload.get('list'),[*people,*(row['shared'] if row else ())],person)
        if row: row.update(fields); return row
        if sum(x['owner']==user_id for x in store['lists'])>=MAX_LISTS: raise ValueError('Zu viele Listen.')
        row={'id':uuid4().hex,'owner':user_id,'person':person or '','owner_name':_text(name or '',80),**fields,'items':[]}
        store['lists'].append(row); return row
    row=find(store,payload.get('list'),user_id,person,action=='list_delete')
    if action=='list_delete':
        if payload.get('confirmation')!='DELETE_LIST': raise ValueError('Bestätigung fehlt.')
        store['lists'].remove(row); return None
    if action=='list_leave':
        if row['owner']==user_id: raise ValueError('Liste nicht gefunden.')
        row['shared'].remove(person); return None
    if action=='item_save':
        fields=clean_item(payload.get('item')); rid=payload.get('id','')
        if rid:
            item=find_item(row,rid)
            if (item['due'],item['time'])!=(fields['due'],fields['time']): item['sent']=False
            item.update(fields)
            target=payload.get('to')
            if target and target!=row['id']:
                other=find(store,target,user_id,person)
                if len(other['items'])>=MAX_ITEMS: raise ValueError('Zu viele Einträge.')
                row['items'].remove(item); other['items'].append(item)
            return row
        if len(row['items'])>=MAX_ITEMS: raise ValueError('Zu viele Einträge.')
        row['items'].append({'id':uuid4().hex,**fields,'done':'','by':'','sent':False})
    elif action=='item_done':
        item=find_item(row,payload.get('id')); on=_flag(payload.get('on'))
        if on==bool(item['done']): return row
        if on:
            if item['repeat']:
                # The done one stays in the history, a fresh one takes its place.
                again={**deepcopy(item),'id':uuid4().hex,'due':following(item['due'],item['repeat'],today),'sent':False}
                row['items'].insert(row['items'].index(item)+1,again); item['next']=again['id']
            item['done']=now.isoformat(timespec='seconds'); item['by']=_text(name or '',80)
        else:
            follow=item.pop('next',None)
            if follow: row['items']=[x for x in row['items'] if x['id']!=follow or x['done']]
            item['done']=''; item['by']=''
        _prune(row,today)
    elif action=='item_delete': row['items'].remove(find_item(row,payload.get('id')))
    elif action=='clear_done': row['items']=[x for x in row['items'] if not x['done']]
    elif action=='item_order':
        order=payload.get('order'); open_ids=[x['id'] for x in row['items'] if not x['done']]
        if not isinstance(order,list) or sorted(map(str,order))!=sorted(open_ids): raise ValueError('Die Liste hat sich geändert. Bitte erneut versuchen.')
        by={x['id']:x for x in row['items']}; row['items']=[by[x] for x in order]+[x for x in row['items'] if x['done']]
    else: raise ValueError('Ungültige Aktion.')
    return row


def view(store,user_id,person,names):
    out=[]
    for row in store['lists']:
        if not may_use(row,user_id,person): continue
        mine=row['owner']==user_id
        out.append({'id':row['id'],'name':row['name'],'colour':row['colour'],'workdays':row['workdays'],'mine':mine,'owner_name':names.get(row['person'],'') or row['owner_name'],
                    'shared':[x for x in row['shared'] if x in names] if mine else [],'shared_names':[names[x] for x in row['shared'] if x in names],
                    'items':[{k:v for k,v in x.items() if k not in ('sent','next')} for x in row['items']]})
    return sorted(out,key=lambda x:not x['mine'])


def notices(store,now,services):
    """Reminders due this minute. One phone rings once, also when a list is shared."""
    jobs=[]; today=now.date().isoformat(); minute=now.hour*60+now.minute
    for row in store['lists']:
        for item in row['items']:
            if item['done'] or item['sent'] or not item['remind'] or item['due']!=today: continue
            hour,part=map(int,item['time'].split(':'))
            if not 0<=minute-(hour*60+part)<120: continue
            # Without a phone nothing counts as sent. It still rings when one comes back in time.
            if not any(services.get(x) for x in (row['person'],*row['shared'])): continue
            item['sent']=True; done=set()
            for person in (row['person'],*row['shared']):
                service=services.get(person)
                if service and service not in done: done.add(service); jobs.append({'to':person,'service':service,'title':row['name'],'text':item['text']})
    return jobs
