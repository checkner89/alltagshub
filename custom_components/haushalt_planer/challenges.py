"""Deterministic household XP, personal profiles and shared weekly challenges."""
from datetime import date,timedelta
from .planner import monday, preferences

XP_PER_LEVEL=100

def scored_rows(items,key):
    end=(date.fromisoformat(key)+timedelta(days=6)).isoformat()
    seen=set()
    for row in items:
        rid=row.get('id'); minutes=row.get('minutes')
        if not rid or rid in seen or row.get('skipped') or not key<=row.get('date','')<=end or type(minutes) is not int or not 1<=minutes<=480:
            continue
        seen.add(rid)
        yield row,(minutes+4)//5

def earned_by_person(rows):
    result={}
    for row,xp in rows:
        person=row.get('person')
        if not person or row.get('done') is not True: continue
        value=result.setdefault(person,{'xp':0,'completed':0})
        value['xp']+=xp; value['completed']+=1
    return result

def archive_week(data,key):
    """Preserve compact earned XP when planner retention removes a closed week."""
    earned=earned_by_person(scored_rows(data['weeks'][key],key))
    if earned or key in data.get('xp_archive',{}):
        data.setdefault('xp_archive',{})[key]=earned

def totals(items):
    planned=sum(points for row,points in items)
    earned=sum(points for row,points in items if row.get('done') is True)
    completed=sum(1 for row,_ in items if row.get('done') is True)
    target=(planned*4+4)//5
    return {'points':earned,'possible':planned,'target':target,'completed':completed,'goal_met':target>0 and earned>=target}

def profile(data,person_id,today,retained):
    xp=completed=0
    current=monday(today).isoformat()
    for key,people in data.get('xp_archive',{}).items():
        if key in data.get('weeks',{}) or key>current: continue
        value=people.get(person_id,{})
        xp+=value.get('xp',0); completed+=value.get('completed',0)
    for key,rows in retained.items():
        if key>current: continue
        value=earned_by_person(rows).get(person_id,{})
        xp+=value.get('xp',0); completed+=value.get('completed',0)
    return {'xp':xp,'level':1+xp//XP_PER_LEVEL,'level_xp':xp%XP_PER_LEVEL,'next_level_xp':XP_PER_LEVEL,'completed':completed}

def challenge_summary(data, today, person_id=''):
    if not preferences(data)['challenges_enabled']: return None
    start=monday(today); current=start.isoformat()
    retained={key:list(scored_rows(items,key)) for key,items in data.get('weeks',{}).items() if key<=current}
    history=[]
    for offset in range(3,-1,-1):
        key=(start-timedelta(weeks=offset)).isoformat()
        history.append({'week':key,**totals(retained.get(key,[]))})
    rows=retained.get(current,[])
    people=data.get('people',[])
    own=None; personal_profile=None
    member=next((p for p in people if p.get('id')==person_id),None) if person_id else None
    if member:
        own=totals([(row,xp) for row,xp in rows if row.get('person')==person_id])
        own['achievements']=[key for key,condition in (('first',own['completed']>=1),('five',own['completed']>=5),('ten',own['completed']>=10),('goal',own['goal_met'])) if condition]
        personal_profile={'name':member.get('name',''),**profile(data,person_id,today,retained)}
    team=[]
    for p in people:
        personal=totals([(row,xp) for row,xp in rows if row.get('person')==p['id']])
        team.append({'id':p['id'],'name':p.get('name',''),**personal})
    assigned=[p for p in team if p['possible']>0]
    household=history[-1]
    goals=[
        {'id':'xp','current':household['points'],'target':household['target']},
        {'id':'tasks','current':household['completed'],'target':(len(rows)*4+4)//5},
        {'id':'team','current':sum(p['completed']>0 for p in assigned),'target':len(assigned)}
    ]
    for goal in goals:
        goal['complete']=goal['target']>0 and goal['current']>=goal['target']
    return {'household':household,'personal':own,'history':history,'profile':personal_profile,'team':team,'goals':goals}
