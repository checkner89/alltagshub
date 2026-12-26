"""Local household insights; no inferred waste, prices or unmeasured mental load."""
from collections import defaultdict
from datetime import timedelta
from decimal import Decimal
from statistics import median
from .planner import monday, preferences

def _bucket():
    return dict(planned=0,done=0,open=0,recorded=0,actual=0,matched_planned=0,skipped=0)

def _add(bucket,row):
    if row.get('skipped'):
        bucket['skipped']+=1;return
    minutes=row.get('minutes',0)
    bucket['planned']+=minutes
    if row.get('done'):
        bucket['done']+=1
        actual=row.get('actual_minutes')
        if type(actual) is int and actual>=0:
            bucket['actual']+=actual;bucket['matched_planned']+=minutes;bucket['recorded']+=1
    else: bucket['open']+=1

def duration_hints(data,today):
    """Planned tasks that keep taking clearly longer or shorter than entered: the median of what people recorded."""
    if not preferences(data).get('actual_time',True): return []
    since=(today-timedelta(days=180)).isoformat(); recorded=defaultdict(list)
    for rows in data.get('weeks',{}).values():
        for r in rows:
            actual=r.get('actual_minutes')
            if r.get('done') and type(actual) is int and actual>0 and since<=r['date']<=today.isoformat(): recorded[r.get('task')].append((r['date'],actual))
    result=[]
    for t in data.get('tasks',[]):
        rows=sorted(recorded.get(t['id'],[]))[-8:]; planned=t.get('minutes',0)
        if len(rows)<3 or t.get('assignment_kind')=='device' or t.get('mode')=='once': continue
        middle=median(x for _,x in rows); usual=max(1,round(middle) if middle<10 else round(middle/5)*5)
        if abs(usual-planned)<max(5,planned*.25) or data.get('durations_kept',{}).get(t['id'])==usual: continue
        result.append({'task':t['id'],'name':t['name'],'minutes':planned,'usual':usual,'times':len(rows)})
    return sorted(result,key=lambda x:(-abs(x['usual']-x['minutes']),x['name']))

def _week_minutes(rows,person): return sum(r.get('minutes') or 0 for r in rows if r.get('person')==person and not r.get('skipped') and r.get('assignment_kind')!='device')

def heavy_weeks(data,today,preview):
    """Whose week gets too full, seen early enough to change something: this week and the next one.

    Somebody with a weekly budget is measured by that, everybody else by their own usual week."""
    start=monday(today); weeks=data.get('weeks',{}); result=[]
    past=[weeks.get((start-timedelta(weeks=n)).isoformat(),[]) for n in range(1,9)]
    for ahead,rows in ((False,weeks.get(start.isoformat(),[])),(True,preview)):
        rows=[r for r in rows if not r.get('backlog_archived')]; stamp=(start+timedelta(weeks=ahead)).isoformat()
        for p in data.get('people',[]):
            open_rows=[r for r in rows if r.get('person')==p['id'] and not r.get('done') and not r.get('skipped') and r.get('minutes')]
            planned=_week_minutes(rows,p['id']); budget=p.get('budget',0)
            if not open_rows: continue
            if budget: limit,over=budget,planned>budget
            else:
                usual=[x for x in (_week_minutes(w,p['id']) for w in past) if x]
                if len(usual)<3: continue
                limit=round(median(usual)/5)*5; over=planned>=limit*1.5 and planned-limit>=60
            if not over: continue
            days=defaultdict(int)
            for r in open_rows: days[r['date']]+=r['minutes']
            day=max(sorted(days),key=days.get)
            result.append({'person':p['id'],'name':p['name'],'week':stamp,'next':ahead,'planned':planned,'limit':limit,'budget':bool(budget),'day':day,'day_minutes':days[day]})
        pool={t['id'] for t in data.get('tasks',[]) if t.get('allocation')=='pool'}
        lost=[r for r in rows if not r.get('person') and not r.get('done') and not r.get('skipped') and not r.get('manual') and r.get('minutes') and r.get('assignment_kind')!='device' and r.get('task') not in pool and (ahead or r['date']>=today.isoformat())]
        if lost and data.get('people'): result.append({'person':'','name':'','week':stamp,'next':ahead,'tasks':len(lost),'planned':sum(r['minutes'] for r in lost)})
    return result

def _months(today,count=4):
    result=[];cursor=today.replace(day=1)
    for i in range(count):
        result.append((cursor.isoformat()[:7],cursor.isoformat(),(today if i==0 else end).isoformat()))
        end=cursor-timedelta(days=1);cursor=end.replace(day=1)
    return list(reversed(result))

def _workload(data,today,person=None):
    months=_months(today)
    buckets={month:dict(month=month,start=start,end=end,**_bucket()) for month,start,end in months}
    people={p['id']:dict(name=p['name'],**_bucket()) for p in data.get('people',[]) if person is None or person==p['id']}
    seen=set()
    for rows in data.get('weeks',{}).values():
        for r in rows:
            if r.get('id') in seen or person is not None and r.get('person')!=person or not months[0][1]<=r.get('date','')<=today.isoformat(): continue
            seen.add(r.get('id'))
            b=buckets.get(r['date'][:7])
            if b is None: continue
            _add(b,r)
            if r['date'][:7]==months[-1][0]:
                who=r.get('person','')
                if who not in people:people[who]=dict(name=r.get('person_name','') if who else '',**_bucket())
                _add(people[who],r)
    return {'months':list(buckets.values()),'people':[dict(id=k,**v) for k,v in people.items() if v['planned'] or v['done'] or v['open'] or v['skipped']]}

def _kitchen(data,today):
    prefs=preferences(data); result={};start=today.replace(day=1).isoformat();end=today.isoformat()
    if prefs['shopping_enabled']:
        counts=defaultdict(lambda:{'open':0,'checked':0})
        for row in data.get('shopping',[]):counts[row.get('category','other')]['checked' if row.get('done') else 'open']+=1
        result['shopping']=[dict(category=k,**v) for k,v in sorted(counts.items())]
    if prefs['pantry_enabled']:
        units={'g':('g',1),'kg':('g',1000),'ml':('ml',1),'l':('ml',1000),'piece':('piece',1),'pack':('pack',1)}
        totals=defaultdict(lambda:{'consume':Decimal(0),'discard':Decimal(0)})
        for row in data.get('pantry_history',[]):
            unit=units.get(row.get('unit'));kind=row.get('kind')
            if not unit or kind not in ('consume','discard') or not start<=row.get('date','')<=end: continue
            delta=Decimal(str(row['before']))-Decimal(str(row['after']))
            if delta>0:totals[unit[0]][kind]+=delta*unit[1]
        for unit,v in data.get('pantry_monthly',{}).get(today.strftime('%Y-%m'),{}).items():
            for kind in ('consume','discard'): totals[unit][kind]+=Decimal(str(v.get(kind,0)))
        cutoff=(today+timedelta(days=7)).isoformat()
        risk=[x for x in data.get('pantry',[]) if x.get('quantity',0)>0 and x.get('expiry') and x['expiry']<=cutoff]
        result['pantry']={'monthly_flows':[dict(unit=unit,consumed=float(v['consume']),discarded=float(v['discard'])) for unit,v in sorted(totals.items())],
            'history_count':len(data.get('pantry_history',[])),'archived_months':len(data.get('pantry_monthly',{})),'expiry_risk':len(risk),
            'expiry_items':[{'name':x['name'],'date':x['expiry']} for x in sorted(risk,key=lambda x:(x['expiry'],x['name']))[:10]],
            'low_stock':sum(x['quantity']<x['minimum'] for x in data.get('pantry',[]))}
    if prefs['meals_enabled']:
        dates={r['date'] for r in data.get('meals',[]) if start<=r['date']<=end and r.get('slot') in ('lunch','dinner')}
        result['meals']={'planned_days':len(dates),'elapsed_days':today.day}
    return result

def household_insights(data,today,person_id='',preview=()):
    valid=bool(person_id and any(p['id']==person_id for p in data.get('people',[])))
    return {'heavy':[{**x,'mine':x['person']==person_id and valid} for x in heavy_weeks(data,today,preview)],'durations':duration_hints(data,today)[:20],'household':_workload(data,today),'personal':_workload(data,today,person_id) if valid else None,'kitchen':_kitchen(data,today)}

def project_insights(insights,profile):
    if profile.get('role') in ('child','guest','kiosk','display','blocked'):return {}
    # Do not expose household workload breakdown to personal-only members.
    if profile.get('role')!='admin' and profile.get('others') is not True:
        return {'heavy':[x for x in insights.get('heavy',[]) if x['mine']],'personal':insights.get('personal'),'kitchen':insights.get('kitchen',{})}
    return insights if profile.get('role')=='admin' else {k:v for k,v in insights.items() if k!='durations'}
