"""Optional, deterministic Hubits milestone bonuses.

A bonus is a receipt, not a balance. It never credits reward currency. A
calendar week/participant/kind has at most one award, even after retries,
changes of frequency or reopening an occurrence. Existing settings default to
zero. Only documented shared task completions can qualify.
"""
from datetime import date,timedelta
import re


def clean_awards(value):
    if not isinstance(value,dict) or len(value)>700:raise ValueError('Invalid bonus history')
    result={}
    for pid,rows in value.items():
        if not isinstance(pid,str) or not pid or len(pid)>240 or not isinstance(rows,dict) or len(rows)>6000:raise ValueError('Invalid bonus history')
        result[pid]={}
        for key,row in rows.items():
            if not isinstance(row,dict) or not re.fullmatch(r'(weekly|series):\d{4}-\d{2}-\d{2}',key):raise ValueError('Invalid bonus receipt')
            kind,week=key.split(':')
            if date.fromisoformat(week).weekday()!=0:raise ValueError('Invalid bonus week')
            if set(row)!={'day','amount','active','frequency','minimum','every','grace','history'}:raise ValueError('Invalid bonus receipt')
            if date.fromisoformat(row['day']).isoformat()!=row['day'] or date.fromisoformat(row['day'])<date.fromisoformat(week) or date.fromisoformat(row['day'])>date.fromisoformat(week)+timedelta(days=6):raise ValueError('Invalid bonus date')
            if type(row['amount']) is not int or not 1<=row['amount']<=1000 or type(row['active']) is not bool or row['frequency'] not in ('daily','weekly','monthly') or type(row['minimum']) is not int or not 1<=row['minimum']<=100 or type(row['every']) is not int or not 1<=row['every']<=52 or type(row['grace']) is not bool:raise ValueError('Invalid bonus rule')
            history=row['history']
            if not isinstance(history,list) or not 1<=len(history)<=200 or any(not isinstance(event,dict) or set(event)!={'day','active'} or type(event['active']) is not bool or date.fromisoformat(event['day']).isoformat()!=event['day'] for event in history) or history[-1]['active']!=row['active']:raise ValueError('Invalid bonus correction history')
            result[pid][key]={**row,'history':[dict(e) for e in history]}
    return result


def bonus_receipts(data,today,pid=None):
    for person,rows in data.get('progress_awards',{}).items():
        if pid is not None and person!=pid:continue
        for key,row in rows.items():
            if row['day']<=today.isoformat():
                yield person,key,{**row,'kind':key.split(':')[0]}


def settle_awards(data,today):
    """Called under the household lock, before the next durable save."""
    from .planner import preferences,monday,completion_day
    from .challenges import scored_rows,progress_rows,totals,earned_by_person,weekly_series,frequency_series
    cfg=preferences(data)
    if not cfg['challenges_enabled'] or cfg['progress_mode']=='minimal' or cfg['vacation_mode']:return False
    if not (cfg['weekly_bonus'] or cfg['series_bonus'] or data.get('progress_awards')):return False
    stamp=today.isoformat();week=monday(today).isoformat()
    retained={k:list(scored_rows(v,k)) for k,v in data.get('weeks',{}).items() if k<=week}
    weeks={k:v for k,v in data.get('xp_archive',{}).items() if k<week and k not in retained}
    weeks.update({k:earned_by_person(v) for k,v in retained.items()})
    changed=False
    for person in data.get('people',[]):
        pid=person['id'];options=data.get('progress_preferences',{}).get(pid,{})
        if not options.get('participating',True):continue
        pauses=[*cfg['vacations'],*person.get('absences',[]),*[{'start':w,'end':(date.fromisoformat(w)+timedelta(days=6)).isoformat()} for w in options.get('pauses',[])]]
        if any(p['start']<=stamp<=p['end'] for p in pauses):continue
        mine=[(r,p) for r,p in retained.get(week,[]) if r.get('person')==pid]
        completed=[r for r,_ in mine if r.get('done') and r.get('completed_at') and week<=completion_day(r).isoformat()<=stamp]
        own=totals(progress_rows(mine,cfg))
        current=data.get('progress_awards',{}).get(pid,{})
        # Reopening an occurrence can also correct an older, still retained
        # bonus. Never recompute an archived week from partial evidence.
        for key,old in current.items():
            kind,oldweek=key.split(':')
            if oldweek>=week or oldweek not in retained or not old['active']:continue
            cutoff=date.fromisoformat(old['day'])
            oldrows=[(r,p) for r,p in retained[oldweek] if r.get('person')==pid]
            olddone=[r for r,_ in oldrows if r.get('done') and r.get('completed_at') and completion_day(r)<=cutoff]
            if kind=='weekly':
                valid=bool(olddone) and totals(progress_rows(oldrows,cfg))['goal_met']
            elif old['frequency']=='weekly':
                valid=bool(olddone) and len(olddone)>=old['minimum'] and weekly_series(weeks,cutoff,old['minimum'],pid,pauses,old['grace'])['current']>=old['every']
            else:
                valid=bool(olddone) and frequency_series(data,cutoff,retained,old['frequency'],old['minimum'],pid,pauses,old['grace'])['current']>=old['every']
            if not valid:
                old['active']=False
                old['history'].append({'day':stamp,'active':False});del old['history'][:-200]
                changed=True
        for kind,amount in [('weekly',cfg['weekly_bonus']),('series',cfg['series_bonus'])]:
            key=kind+':'+week;old=current.get(key)
            if not old and not amount:continue
            frequency=options.get('series_frequency','inherit')
            if frequency=='inherit':frequency=cfg['streak_frequency']
            rule=old or {'day':stamp,'amount':amount,'active':False,'frequency':frequency,'minimum':options.get('weekly_target') or cfg['streak_target'],'every':cfg['series_bonus_every'],'grace':options.get('grace',False),'history':[]}
            if kind=='weekly':qualifies=bool(completed) and own['goal_met']
            else:
                if not cfg['streak_enabled']:continue
                frequency=rule['frequency']
                limit=rule['minimum']
                # A monthly series threshold may remain true over several weeks;
                # it must not trigger the same milestone again in that month.
                if not old and frequency=='monthly' and any(k.startswith('series:') and r['frequency']=='monthly' and r['day'][:7]==stamp[:7] for k,r in current.items()):continue
                cutoff=date.fromisoformat(old['day']) if old and old['active'] else today
                if frequency=='weekly':
                    series=weekly_series(weeks,cutoff,limit,pid,pauses,rule['grace'])
                    count=sum(completion_day(r)<=cutoff for r in completed)
                else:
                    series=frequency_series(data,cutoff,retained,frequency,limit,pid,pauses,rule['grace'])
                    prefix=cutoff.isoformat() if frequency=='daily' else cutoff.isoformat()[:7]
                    count=sum(1 for rows in retained.values() for r,_ in rows if r.get('person')==pid and r.get('done') and r.get('completed_at') and completion_day(r).isoformat().startswith(prefix) and completion_day(r)<=cutoff)
                qualifies=bool(completed) and count>=limit and series['current']>0 and series['current']%rule['every']==0
            if qualifies==rule['active']:continue
            if old:
                old['active']=qualifies
                if qualifies:old['day']=stamp
                old['history'].append({'day':stamp,'active':qualifies});del old['history'][:-200]
            else:
                data.setdefault('progress_awards',{}).setdefault(pid,{})[key]={**rule,'active':True,'history':[{'day':stamp,'active':True}]}
            changed=True
    return changed
