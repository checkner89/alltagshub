from datetime import date,timedelta
from uuid import uuid4
DAYS=list(range(7))
def monday(day): return day-timedelta(days=day.weekday())
def initial(): return {'people':[],'tasks':[],'weeks':{},'revision':0}
def clean(people,tasks):
    if not isinstance(people,list) or not isinstance(tasks,list) or len(people)>30 or len(tasks)>100: raise ValueError('Maximal 30 Personen und 100 Aufgaben.')
    def label(v):
        if not isinstance(v,str) or not v.strip() or len(v.strip())>100: raise ValueError('Bitte gültige Namen eingeben.')
        return v.strip()
    def days(v):
        if not isinstance(v,list) or any(type(d) is not int or d not in DAYS for d in v): raise ValueError('Ungültige Tage.')
        return sorted(set(v))
    def num(v,a,b):
        if type(v) is not int or not a<=v<=b: raise ValueError(f'Wert muss zwischen {a} und {b} liegen.')
        return v
    def ident(x): return label(x.get('id') or uuid4().hex)
    p=[{'id':ident(x),'name':label(x.get('name')),'days':days(x.get('days'))} for x in people]
    ids={x['id'] for x in p}; t=[]
    if len(ids)!=len(p): raise ValueError('Doppelte Personen-ID.')
    for x in tasks:
        allowed=days(x.get('days')); count=num(x.get('count'),1,7); fixed=x.get('fixed') or ''
        if count>len(allowed): raise ValueError('Häufigkeit darf Anzahl erlaubter Tage nicht überschreiten.')
        if fixed and fixed not in ids: raise ValueError('Zuständige Person fehlt.')
        t.append({'id':ident(x),'name':label(x.get('name')),'days':allowed,'count':count,'minutes':num(x.get('minutes'),1,480),'fixed':fixed})
    if len({x['id'] for x in t})!=len(t): raise ValueError('Doppelte Aufgaben-ID.')
    return p,t

def generate(data,week,existing=None,start=None):
    start=start or week; people={p['id']:p for p in data['people']}; load={i:0 for i in people}; history=dict(load); daily={}; used={}; rows=[]
    for key,old in data['weeks'].items():
        if (week-timedelta(weeks=4)).isoformat()<=key<week.isoformat():
            for r in old:
                if r['person'] in history: history[r['person']]+=r['minutes']
    def preserve(r):
        rows.append(dict(r)); day=date.fromisoformat(r['date']).weekday(); used.setdefault(r['task'],set()).add(day); who=r['person']
        if who in load: load[who]+=r['minutes']; daily[who,day]=daily.get((who,day),0)+r['minutes']
    tasks={t['id']:t for t in data['tasks']}
    for r in existing or []:
        if r['done'] or r['date']<start.isoformat(): preserve(r)
    for r in existing or []:
        if r['done'] or r['date']<start.isoformat() or not r.get('manual'): continue
        t=tasks.get(r['task']); day=date.fromisoformat(r['date']).weekday(); who=r['person']; prev=used.setdefault(r['task'],set())
        if not t or day not in t['days'] or day in prev or len(prev)>=t['count'] or (who and who not in people): continue
        row=dict(r,name=t['name'],minutes=t['minutes'],person_name=people[who]['name'] if who else 'Nicht zugeteilt')
        preserve(row)
    for t in sorted(data['tasks'],key=lambda t:(not bool(t['fixed']),len(t['days']),-t['minutes'],t['id'])):
        prev=used.setdefault(t['id'],set())
        for _ in range(max(0,t['count']-len(prev))):
            available=[d for d in t['days'] if d not in prev and week+timedelta(days=d)>=start]
            if not available: break
            candidates=[(d,p) for d in available for p in people.values() if d in p['days'] and (not t['fixed'] or t['fixed']==p['id'])]
            def spacing(d): return min((abs(d-v) for v in prev),default=7)
            if candidates:
                d,p=min(candidates,key=lambda x:(load[x[1]['id']],-spacing(x[0]),daily.get((x[1]['id'],x[0]),0),history[x[1]['id']],x[0],x[1]['id']))
                who=p['id']; name=p['name']; load[who]+=t['minutes']; daily[who,d]=daily.get((who,d),0)+t['minutes']
            else: d=max(available,key=lambda d:(spacing(d),-d)); who=''; name='Nicht zugeteilt'
            prev.add(d); rows.append({'id':f"{t['id']}:{week.isoformat()}:{d}",'task':t['id'],'name':t['name'],'minutes':t['minutes'],'date':(week+timedelta(days=d)).isoformat(),'person':who,'person_name':name,'done':False})
    return sorted(rows,key=lambda x:(x['date'],x['name'],x['id']))
def ensure(data,today):
    week=monday(today); key=week.isoformat()
    if key in data['weeks']: return False
    data['weeks'][key]=generate(data,week)
    for old in list(data['weeks']):
        if old<(week-timedelta(weeks=12)).isoformat() and all(r['done'] for r in data['weeks'][old]): del data['weeks'][old]
    return True
