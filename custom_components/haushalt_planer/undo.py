"""Take back the last step. Only what the action changed goes back, and only while nobody touched it since."""
from copy import deepcopy
from datetime import timedelta
from uuid import uuid4

ACTIONS=frozenset(('shopping_delete','shopping_clear','shopping_edit','shopping_card','pantry_delete','pantry_edit','pantry_consume','pantry_discard',
    'meal_delete','meal_edit','reminder_delete','reminder_done','skip','move','swap','reassign'))
LISTS=('shopping','shopping_waiting','shopping_products','pantry','meals','household_reminders')
LIFETIME=timedelta(minutes=10)
LIMIT=500
CHANGED='Inzwischen hat jemand etwas daran geändert. Rückgängig geht hier nicht mehr.'

def _found(rows):
    return {x['id']:(i,x) for i,x in enumerate(rows or []) if x.get('id')}

def _changed(before,after,path,out,only_both=False):
    old,new=_found(before),_found(after)
    for rid in dict.fromkeys((*old,*new)):
        a,b=old.get(rid),new.get(rid)
        if (a and a[1])==(b and b[1]) or only_both and not (a and b): continue
        out.append({'path':path,'id':rid,'at':a[0] if a else 0,'before':deepcopy(a[1]) if a else None,'after':deepcopy(b[1]) if b else None})

def _moved(before,after,path,out):
    """A task on another day gets a new id. The one that vanished and the one that came are the same."""
    old,new=_found(before),_found(after)
    for rid in new.keys()-old.keys():
        row=new[rid][1]; gone=[x for key,x in old.items() if key not in new and x[1].get('task')==row.get('task')]
        if len(gone)==1: out.append({'path':path,'id':rid,'at':gone[0][0],'before':deepcopy(gone[0][1]),'after':deepcopy(row)})

def step(previous,data,action,now):
    """What this action changed, or None when there is nothing to take back."""
    if action not in ACTIONS: return None
    rows=[]
    if action in ('skip','move','swap','reassign'):
        for key,week in data.get('weeks',{}).items():
            _changed(previous.get('weeks',{}).get(key),week,('weeks',key),rows,True)
            if action=='move': _moved(previous.get('weeks',{}).get(key),week,('weeks',key),rows)
        # A task for one day carries the day itself.
        if action=='move' and rows: _changed(previous.get('tasks'),data.get('tasks'),('tasks',),rows,True)
    else:
        for name in LISTS: _changed(previous.get(name),data.get(name),(name,),rows)
        # A consumed amount that is taken back must not count in the statistics either.
        known={x.get('id') for x in previous.get('pantry_history',[])}
        rows+=[{'path':('pantry_history',),'id':x['id'],'at':0,'before':None,'after':deepcopy(x)} for x in data.get('pantry_history',[]) if x.get('id') not in known]
    return {'token':uuid4().hex,'action':action,'at':now,'rows':rows} if rows else None

def take_back(data,saved,token,now):
    """Put the rows back in place. Raises ValueError without touching anything when it no longer fits."""
    if not saved or not isinstance(token,str) or saved['token']!=token or now-saved['at']>LIFETIME: raise ValueError('Rückgängig geht nur kurz danach.')
    def rows(path):
        target=data
        for key in path: target=target.get(key) if target is not None else None
        return target
    for x in saved['rows']:
        target=rows(x['path'])
        if (target is None and (x['after'] or len(x['path'])>1)) or next((r for r in target or [] if r.get('id')==x['id']),None)!=x['after']: raise ValueError(CHANGED)
    for path in {x['path'] for x in saved['rows']}:
        back=sum(1 for x in saved['rows'] if x['path']==path and x['before'] and not x['after'])
        if back and len(rows(path) or [])+back>LIMIT: raise ValueError(CHANGED)
    known={x['id'] for x in data.get('shopping_lists',[])}
    for x in sorted(saved['rows'],key=lambda x:x['at']):
        target=rows(x['path'])
        if target is None: target=data.setdefault(x['path'][0],[])
        at=next((i for i,r in enumerate(target) if r.get('id')==x['id']),None)
        if x['before'] is None: del target[at]; continue
        row=deepcopy(x['before'])
        if row.get('list_id') and row['list_id'] not in known: row['list_id']=''
        if at is None: target.insert(min(x['at'],len(target)),row)
        else: target[at]=row
        if row['id']!=x['id']:
            # Files and links of the task follow its id.
            if x['id'] in data.get('work_files',{}): data['work_files'][row['id']]=data['work_files'].pop(x['id'])
            for link in data.get('work_links',[]):
                if link['id']==x['id']: link['id']=row['id']
