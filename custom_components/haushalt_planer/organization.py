"""Shared household inventory and explicit reminders. No private finance records."""
from datetime import date, datetime, timedelta, timezone
from uuid import uuid4
import re
from .maintenance import change_maintenance

MAX_INVENTORY=300
MAX_REMINDERS=300
TEMPLATES={'filter':('filter','months',3),'descale':('appliance','months',3),'annual':('appliance','years',1),'battery':('safety','months',6)}
CATEGORIES=('appliance','electronics','furniture','tools','vehicle','pet','other')
ACTIONS=('inventory_add','inventory_edit','inventory_delete','inventory_maintenance','reminder_add','reminder_edit','reminder_delete','reminder_done','reminder_snooze','timer_start','timer_plan','timer_cancel','timer_ack')
SECRET_IN_LINK=re.compile(r'(?i)[?&#](?:access_token|token|authsig|api[_-]?key|key|password|sig|signature)=')

def doc_reference(value):
    """Plain location text or a link; links carrying sign-in tokens are refused so they never end up in backups."""
    ref=txt(value,500)
    if SECRET_IN_LINK.search(ref): raise ValueError('Document links must not contain access tokens')
    return ref

def txt(v,n,required=False):
    if not isinstance(v,str) or len(v)>n or required and not v.strip(): raise ValueError('Invalid household organization text')
    return v.strip()
def day(v,required=False):
    v=txt(v,10,required)
    if not v: return ''
    d=date.fromisoformat(v)
    if d.isoformat()!=v or not 1900<=d.year<=2200: raise ValueError('Invalid date')
    return v
def flag(v):
    if type(v) is not bool: raise ValueError('Invalid flag')
    return v
def version(v):
    if type(v) is not int or not 1<=v<=10**9: raise ValueError('Invalid version')
    return v
def clean_inventory(data,p):
    category=p.get('category','other')
    if category not in CATEGORIES: raise ValueError('Invalid inventory category')
    room=txt(p.get('room_id',''),100)
    if room and room not in {x['id'] for x in data.get('rooms',[])}: raise ValueError('Invalid room')
    bought=day(p.get('purchase_date','')); warranty=day(p.get('warranty_until',''))
    if bought and warranty and warranty<bought: raise ValueError('Warranty before purchase')
    docs=p.get('documents',[])
    if not isinstance(docs,list) or len(docs)>10 or not all(isinstance(x,dict) for x in docs): raise ValueError('Invalid document references')
    entity=txt(p.get('entity',''),255)
    if entity and not re.fullmatch(r'[a-z0-9_]+\.[a-z0-9_]+',entity): raise ValueError('Invalid entity')
    parts=p.get('parts',[])
    if not isinstance(parts,list) or len(parts)>30 or not all(isinstance(x,dict) for x in parts): raise ValueError('Invalid parts')
    clean_parts=[]
    for part in parts:
        quantity=part.get('quantity',0)
        minimum=part.get('minimum',0)
        if type(quantity) is not int or type(minimum) is not int or not 0<=quantity<=100000 or not 0<=minimum<=100000: raise ValueError('Invalid stock')
        clean_parts.append({'name':txt(part.get('name'),120,True),'quantity':quantity,'minimum':minimum})
    care=p.get('care',[])
    if not isinstance(care,list) or len(care)>200 or not all(isinstance(x,dict) for x in care): raise ValueError('Invalid care history')
    if care and category!='pet': raise ValueError('Care records require a pet profile')
    clean_care=[]
    for x in care:
        kind=x.get('kind')
        if kind not in ('feeding','walk','vet','vaccination','medication','handover'): raise ValueError('Invalid care type')
        clean_care.append({'kind':kind,'date':day(x.get('date'),True),'note':txt(x.get('note',''),500),'caregiver':txt(x.get('caregiver',''),100)})
    tag=txt(p.get('tag',''),80)
    if tag and not re.fullmatch(r'[A-Za-z0-9_-]+',tag): raise ValueError('Invalid tag reference')
    return {'tag':tag,'care':clean_care,'entity':entity,'parts':clean_parts,'name':txt(p.get('name'),120,True),'category':category,'room_id':room,'brand':txt(p.get('brand',''),100),'model':txt(p.get('model',''),100),'serial':txt(p.get('serial',''),120),'purchase_date':bought,'warranty_until':warranty,'note':txt(p.get('note',''),1500),'documents':[{'name':txt(x.get('name'),120,True),'reference':doc_reference(x.get('reference',''))} for x in docs]}
REPEAT_DAYS={'none':0,'daily':1,'weekly':7,'fortnightly':14}
def clean_reminder(p):
    clock=txt(p.get('time',''),5)
    if clock and not re.fullmatch(r'(?:[01][0-9]|2[0-3]):[0-5][0-9]',clock): raise ValueError('Invalid reminder time')
    repeat=p.get('repeat','none')
    if not isinstance(repeat,str) or repeat not in REPEAT_DAYS: raise ValueError('Invalid reminder repetition')
    scheduled=day(p.get('date'),True)
    snooze=day(p.get('snooze_date',''))
    if snooze and snooze<scheduled: raise ValueError('Snooze before scheduled date')
    done=flag(p.get('done',False))
    return {'title':txt(p.get('title'),120,True),'date':scheduled,'time':clock,'note':txt(p.get('note',''),1000),'done':done,'repeat':repeat,'snooze_date':'' if done else snooze}

def reminder_date(row):
    """Effective date; the recurrence anchor is never moved by postponement."""
    return max(row['date'],row.get('snooze_date',''))
def change_organization(data,p,today,actor='',now=None,person=''):
    action=p.get('action')
    if action not in ACTIONS: raise ValueError('Invalid organization action')
    if action.startswith('timer_'): return change_timer(data,p,now or datetime.now(timezone.utc),person)
    inv=action.startswith('inventory_'); group='inventory' if inv else 'household_reminders'
    rows=data.setdefault(group,[]); maximum=MAX_INVENTORY if inv else MAX_REMINDERS
    clean=(lambda x:clean_inventory(data,x)) if inv else clean_reminder
    if action.endswith('_add'):
        if len(rows)>=maximum: raise ValueError('Household organization limit')
        rows.append({'id':uuid4().hex,**clean(p),'version':1});return
    row=next((x for x in rows if x['id']==p.get('id')),None)
    if not row or version(p.get('version'))!=row['version']: raise ValueError('Record changed; refresh first')
    if action.endswith('_delete'):
        if p.get('confirmation')!='DELETE': raise ValueError('Confirmation required')
        if inv: data.get('device_records',{}).pop(row['id'],None)
        rows.remove(row);return
    if action.endswith('_edit'):
        merged={**row,**p}
        if not inv and merged['date']!=row['date']: merged['snooze_date']=''
        value=clean(merged)
        row.update(value)
    elif action=='reminder_snooze':
        if row['done'] or reminder_date(row)>today.isoformat(): raise ValueError('Reminder not due')
        row['snooze_date']=(today+timedelta(days=1)).isoformat()
    elif action=='reminder_done':
        done=flag(p.get('done'))
        interval=REPEAT_DAYS.get(row.get('repeat','none'),0)
        if done and interval and not row['done']:
            scheduled=date.fromisoformat(row['date'])
            if reminder_date(row)>today.isoformat(): raise ValueError('Recurring reminder not due')
            steps=max(1,(today-scheduled).days//interval+1)
            next_date=scheduled+timedelta(days=steps*interval)
            row['date']=day(next_date.isoformat(),True)
            row['done']=False
        else: row['done']=done
        row['snooze_date']=''
    elif action=='inventory_maintenance':
        key=p.get('template')
        if key not in TEMPLATES: raise ValueError('Invalid maintenance template')
        category,unit,interval=TEMPLATES[key]
        title=txt(p.get('title'),120,True)
        due=day(p.get('due'),True)
        if any(not x['archived'] and not x['completed'] and x['name']==title and x['room_id']==row['room_id'] for x in data.get('maintenance',[])): raise ValueError('Maintenance already exists')
        change_maintenance(data,{'action':'maintenance_add','name':title,'category':category,'unit':unit,'interval':interval,'due':due,'room_id':row['room_id'],'note':row['name'],'entity':row.get('entity','')},today,actor)
    row['version']+=1
def inventory_view(data):
    rooms={x['id']:x['name'] for x in data.get('rooms',[])}
    return [{**x,'room_name':rooms.get(x['room_id'],'')} for x in data.get('inventory',[])]
def unlink_inventory_rooms(data,rooms):
    ids={r['id'] for r in rooms}
    for item in data.get('inventory',[]):
        if item['room_id'] and item['room_id'] not in ids:
            item['room_id']='';item['version']+=1

def timer_now(now):
    if not isinstance(now,datetime) or now.tzinfo is None or now.utcoffset() is None: raise ValueError('Invalid timer clock')
    return now.astimezone(timezone.utc)

def plan_timers(rows,p,now,person):
    """One timer per dish, so that everything is ready together. A new plan replaces the old one of the same person."""
    items=p.get('items')
    if not isinstance(items,list) or not 1<=len(items)<=8: raise ValueError('Invalid cooking plan')
    fresh=[]
    for x in items:
        seconds=x.get('seconds') if isinstance(x,dict) else None
        if type(seconds) is not int or not 1<=seconds<=86400: raise ValueError('Timer duration must be 1–86400 seconds')
        fresh.append({'id':uuid4().hex,'title':txt(x.get('title'),80,True),'seconds':seconds,'deadline':(now+timedelta(seconds=seconds)).isoformat(),'status':'running','version':1,'kind':'cook','person':person})
    kept=[x for x in rows if x.get('kind')!='cook' or x.get('person')!=person]
    if sum(x['status'] in ('running','elapsed') for x in kept)+len(fresh)>10: raise ValueError('Active or unacknowledged timer limit')
    rows[:]=[*kept,*fresh]

def change_timer(data,p,now,person=''):
    now=timer_now(now); action=p.get('action')
    rows=data.setdefault('household_timers',[])
    if action=='timer_plan': return plan_timers(rows,p,now,person)
    if action=='timer_start':
        seconds=p.get('seconds')
        if type(seconds) is not int or not 1<=seconds<=86400: raise ValueError('Timer duration must be 1–86400 seconds')
        title=txt(p.get('title'),80,True)
        if sum(x['status'] in ('running','elapsed') for x in rows)>=10: raise ValueError('Active or unacknowledged timer limit')
        history=[x for x in rows if x['status'] in ('cancelled','acknowledged')][-20:]
        rows[:]=[x for x in rows if x['status'] in ('running','elapsed')]+history
        rows.append({'id':uuid4().hex,'title':title,'seconds':seconds,'deadline':(now+timedelta(seconds=seconds)).isoformat(),'status':'running','version':1})
        return
    row=next((x for x in rows if x['id']==p.get('id')),None)
    if row is None or version(p.get('version'))!=row['version']: raise ValueError('Timer changed; refresh first')
    if action=='timer_cancel' and row['status']=='running':
        if datetime.fromisoformat(row['deadline'])<=now: raise ValueError('Timer already due; refresh first')
        row['status']='cancelled'
    elif action=='timer_ack' and row['status']=='elapsed': row['status']='acknowledged'
    else: raise ValueError('Invalid timer transition')
    row['version']+=1

def elapsed_timers(data,now):
    """Mark each expiry once before the caller persists and emits an HA event."""
    now=timer_now(now); due=[]
    for row in data.get('household_timers',[]):
        if row['status']=='running' and datetime.fromisoformat(row['deadline'])<=now:
            row['status']='elapsed';row['version']+=1;due.append(row['id'])
    return due
