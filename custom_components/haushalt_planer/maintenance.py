"""Maintenance reminders with explicit completion and retained history."""
from calendar import monthrange
from statistics import median_low
from datetime import date,timedelta
from uuid import uuid4
import re

CATEGORIES=('appliance','heating','safety','filter','garden','warranty','other')
INTERVALS=('once','days','weeks','months','years')
MAX_ITEMS=200
MAX_HISTORY=200

def txt(v,n,required=False):
    if not isinstance(v,str) or len(v)>n or (required and not v.strip()): raise ValueError('Ungültiger Wartungseintrag.')
    return v.strip()

def day(v):
    if not isinstance(v,str): raise ValueError('Ungültiges Wartungsdatum.')
    d=date.fromisoformat(v)
    if d.isoformat()!=v or not 1900<=d.year<=2200: raise ValueError('Ungültiges Wartungsdatum.')
    return d

def next_due(d,unit,interval):
    if unit=='once': return ''
    if unit=='days': result=d+timedelta(days=interval)
    elif unit=='weeks': result=d+timedelta(weeks=interval)
    else:
        offset=interval*(12 if unit=='years' else 1)
        year,month=divmod(d.year*12+d.month-1+offset,12)
        result=date(year,month+1,min(d.day,monthrange(year,month+1)[1]))
    return day(result.isoformat()).isoformat()

def clean_entry(data,payload):
    name=txt(payload.get('name',''),120,True)
    category=payload.get('category','other')
    unit=payload.get('unit','once')
    interval=payload.get('interval',1)
    if category not in CATEGORIES or unit not in INTERVALS or type(interval) is not int or not 1<=interval<=365: raise ValueError('Ungültiges Wartungsintervall.')
    if unit=='years' and interval>50: raise ValueError('Ungültiges Wartungsintervall.')
    if unit=='months' and interval>120: raise ValueError('Ungültiges Wartungsintervall.')
    due=day(payload.get('due')).isoformat()
    if unit!='once': next_due(day(due),unit,interval)
    room=txt(payload.get('room_id',''),100)
    rooms={r['id']:r['name'] for r in data.get('rooms',[])}
    if room and room not in rooms: raise ValueError('Wartungsraum nicht gefunden.')
    entity=txt(payload.get('entity',''),255)
    if entity and not re.fullmatch(r'[a-z0-9_]+\.[a-z0-9_]+',entity): raise ValueError('Ungültige Geräteverknüpfung.')
    every=payload.get('counter_every',0)
    if isinstance(every,bool) or not isinstance(every,(int,float)) or not 0<=every<=1000000: raise ValueError('Ungültiger Zählerwert.')
    if every and not entity: raise ValueError('Für die Zählerwartung bitte eine Entität wählen.')
    mode=payload.get('threshold_mode','none')
    if mode not in ('none','above','below'): raise ValueError('Invalid sensor threshold mode')
    threshold=counter_number(payload.get('threshold_value',0))
    sensor_unit=txt(payload.get('threshold_unit',''),40)
    if mode!='none' and (not entity or threshold is None or every): raise ValueError('Invalid sensor threshold')
    return {'threshold_mode':mode,'threshold_value':threshold if mode!='none' else 0,'threshold_unit':sensor_unit if mode!='none' else '','name':name,'category':category,'unit':unit,'interval':interval,'due':due,'room_id':room,'room_name':rooms.get(room,''),'entity':entity,'note':txt(payload.get('note',''),1000),'counter_every':every}

def counter_number(value):
    if isinstance(value,bool): return None
    try: number=float(value)
    except (TypeError,ValueError): return None
    return number if number==number and abs(number)<1e12 else None

def counter_update(data,entity,state,today,sensor_unit=None):
    """Counter-based maintenance (operating hours, cycles): due once per threshold.

    The first reading becomes the baseline. A lower reading counts as a reset and becomes the
    new baseline. Unknown or non-numeric states change nothing. Returns True if anything changed."""
    value=counter_number(state); changed=False
    if value is None: return False
    for item in data.get('maintenance',[]):
        if item.get('entity')!=entity or item.get('archived') or item.get('completed'): continue
        mode=item.get('threshold_mode','none')
        if mode!='none':
            if sensor_unit is None or sensor_unit!=item.get('threshold_unit',''): continue
            limit=item['threshold_value']
            reached=value>=limit if mode=='above' else value<=limit
            if not reached:
                if item.pop('threshold_triggered',False): changed=True
            elif not item.get('threshold_triggered'):
                item['threshold_triggered']=True
                if item['due']>today.isoformat():
                    item['due']=today.isoformat()
                    item['version']+=1
                changed=True
            continue
        if not item.get('counter_every'): continue
        last=item.get('counter_last')
        if last is None or value<last:
            item['counter_last']=value; item.pop('counter_triggered',None); changed=True; continue
        if value-last>=item['counter_every'] and item.get('counter_triggered')!=last:
            item['counter_triggered']=last
            if item['due']>today.isoformat():
                item['due']=today.isoformat()
                item['version']+=1
            changed=True
    return changed

def counter_baselines(data,lookup):
    """Set a missing counter baseline from the current entity state (AH-037).

    lookup(entity) returns the current state string or None. Without a numeric state nothing
    changes; the first later reading then becomes the baseline as before. Returns True if set."""
    changed=False
    for item in data.get('maintenance',[]):
        if not item.get('counter_every') or not item.get('entity') or item.get('counter_last') is not None or item.get('archived') or item.get('completed'): continue
        value=counter_number(lookup(item['entity']))
        if value is not None: item['counter_last']=value; changed=True
    return changed

def item_by_id(data,rid):
    item=next((x for x in data.get('maintenance',[]) if x['id']==rid),None)
    if item is None: raise ValueError('Wartung nicht gefunden.')
    return item

def change_maintenance(data,payload,today,actor=''):
    items=data.setdefault('maintenance',[])
    action=payload.get('action')
    if action=='maintenance_add':
        value=clean_entry(data,payload)
        if len(items)>=MAX_ITEMS: raise ValueError('Maximal 200 Wartungen möglich.')
        items.append({'id':uuid4().hex,**value,'archived':False,'completed':False,'history':[],'history_count':0,'version':1})
        return
    item=item_by_id(data,payload.get('id'))
    if type(payload.get('version')) is not int or payload['version']!=item['version']: raise ValueError('Wartung wurde geändert. Bitte neu laden.')
    if action=='maintenance_edit':
        if item['archived'] or item['completed']: raise ValueError('Wartung ist abgeschlossen oder archiviert.')
        value=clean_entry(data,payload)
        if value['entity']!=item.get('entity') or not value['counter_every']:
            item.pop('counter_last',None); item.pop('counter_triggered',None)
        elif value['counter_every']!=item.get('counter_every',0):
            item.pop('counter_triggered',None)
        if any(value[k]!=item.get(k,default) for k,default in (('entity',''),('threshold_mode','none'),('threshold_value',0),('threshold_unit',''))):
            item.pop('threshold_triggered',None)
        item.update(value)
    elif action=='maintenance_complete':
        if item['archived'] or item['completed']: raise ValueError('Wartung ist abgeschlossen oder archiviert.')
        done=day(payload.get('completed_on',today.isoformat()))
        if done>today or (item['history'] and done<day(item['history'][-1]['completed_on'])): raise ValueError('Ungültiges Abschlussdatum.')
        note=txt(payload.get('completion_note',''),1000)
        due=next_due(done,item['unit'],item['interval'])
        rooms={r['id']:r['name'] for r in data.get('rooms',[])}
        history={'completed_on':done.isoformat(),'scheduled_due':item['due'],'name':item['name'],'room_name':rooms.get(item['room_id'],''),'entity':item['entity'],'note':note,'actor':txt(actor,200)}
        if item.get('counter_every'):
            reading=counter_number(payload.get('counter_value'))
            if reading is not None: item['counter_last']=reading; history['counter']=reading
            else: item.pop('counter_last',None)
            item.pop('counter_triggered',None)
        from .year_review import keep_care
        keep_care(data,(item['history']+[history])[:-MAX_HISTORY],today)
        item['history']=(item['history']+[history])[-MAX_HISTORY:]
        item['history_count']+=1
        from .progress_evidence import record_activity
        record_activity(data,'maintenance',item['id']+':'+history['scheduled_due']+':'+done.isoformat(),done,row=item)
        if due: item['due']=due
        else: item['completed']=True
    elif action=='maintenance_delete':
        if payload.get('confirmation')!='DELETE': raise ValueError('Löschen muss ausdrücklich bestätigt werden.')
        from .year_review import keep_care
        keep_care(data,item['history'],today)
        items.remove(item)
        return
    elif action=='maintenance_archive':
        if type(payload.get('archived')) is not bool: raise ValueError('Ungültiger Wartungsstatus.')
        item['archived']=payload['archived']
    else: raise ValueError('Unbekannte Aktion.')
    item['version']+=1

def suggested_interval(item):
    """Conservative optional suggestion from the last three positive service gaps."""
    if item.get('unit') not in ('days','weeks','months','years') or not item.get('counter_every'):
        return None
    history=item.get('history',[])
    if len(history)<4: return None
    dates=[day(x['completed_on']) for x in history[-4:]]
    gaps=[(b-a).days for a,b in zip(dates,dates[1:])]
    if any(n<=0 for n in gaps): return None
    result=median_low(gaps)
    return result if 1<=result<=365 else None

def maintenance_summary(data,today):
    rooms={r['id']:r['name'] for r in data.get('rooms',[])}
    result=[]
    for item in data.get('maintenance',[]):
        row={k:v for k,v in item.items() if k!='history'}
        row['room_name']=rooms.get(row['room_id'],'')
        row['suggested_interval_days']=suggested_interval(item)
        row['last_completed']=item['history'][-1]['completed_on'] if item['history'] else ''
        row['status']='archived' if item['archived'] else 'completed' if item['completed'] else 'overdue' if day(item['due'])<today else 'soon' if day(item['due'])<=today+timedelta(days=30) else 'planned'
        result.append(row)
    return sorted(result,key=lambda r:(r['archived'],r['completed'],r['due'],r['name'].casefold()))

def unlink_rooms(data,rooms):
    ids={r['id'] for r in rooms}
    for item in data.get('maintenance',[]):
        if item['room_id'] and item['room_id'] not in ids:
            item['room_id']=''; item['room_name']=''; item['version']+=1
