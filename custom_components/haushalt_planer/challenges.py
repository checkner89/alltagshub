"""Read-only, deterministic weekly household achievements."""
from datetime import timedelta
from .planner import monday, preferences

def challenge_summary(data, today, person_id=''):
    if not preferences(data)['challenges_enabled']:
        return None
    start=monday(today)
    history=[]
    own=None
    for offset in range(3,-1,-1):
        week=start-timedelta(weeks=offset)
        key=week.isoformat()
        end=(week+timedelta(days=6)).isoformat()
        rows=[]
        seen=set()
        for row in data.get('weeks',{}).get(key,[]):
            rid=row.get('id')
            minutes=row.get('minutes')
            if not rid or rid in seen or row.get('skipped') or not key<=row.get('date','')<=end or type(minutes) is not int or not 1<=minutes<=480:
                continue
            seen.add(rid)
            rows.append((row,(minutes+4)//5))
        def totals(items):
            planned=sum(points for row,points in items)
            earned=sum(points for row,points in items if row.get('done') is True)
            completed=sum(1 for row,_ in items if row.get('done') is True)
            target=(planned*4+4)//5
            return {'points':earned,'possible':planned,'target':target,'completed':completed,'goal_met':target>0 and earned>=target}
        history.append({'week':key,**totals(rows)})
        if offset==0 and person_id and any(p.get('id')==person_id for p in data.get('people',[])):
            own=totals([(row,points) for row,points in rows if row.get('person')==person_id])
            own['achievements']=[key for key,condition in (('first',own['completed']>=1),('five',own['completed']>=5),('ten',own['completed']>=10),('goal',own['goal_met'])) if condition]
    return {'household':history[-1],'personal':own,'history':history}
