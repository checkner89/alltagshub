"""Deterministic household XP, personal profiles and shared weekly challenges."""
from datetime import date,timedelta
from .planner import monday, preferences, completion_day
import re
from math import isqrt
from .points_reset import TEAM,mark,since

XP_PER_LEVEL=100

def scored_rows(items,key):
    end=(date.fromisoformat(key)+timedelta(days=6)).isoformat()
    seen=set()
    for row in items:
        rid=row.get('id'); minutes=row.get('minutes')
        if row.get('progress_paused') or row.get('private') or row.get('visibility') in ('private','confidential') or not rid or rid in seen or row.get('skipped') or not key<=row.get('date','')<=end or type(minutes) is not int or not 1<=minutes<=480:
            continue
        seen.add(rid)
        custom=row.get('reward_points',-1)
        if row.get('done') is True and isinstance(row.get('done_by'),str) and row['done_by']: row={**row,'person':row['done_by']}
        yield row,custom if type(custom) is int and 0<=custom<=1000 else (minutes+4)//5

def earned_by_person(rows):
    result={}
    rows=list(rows)
    credits={r['id']:x for r,x in progress_rows([(r,x) for r,x in rows if r.get('done')],{})}
    for row,xp in rows:
        person=row.get('person')
        if not person or row.get('done') is not True: continue
        value=result.setdefault(person,{'xp':0,'completed':0})
        # Legacy weeks stored gross XP. Never derive XP from the unspent balance.
        points=value.get('earned_points',value['xp'])+xp
        value['xp']+=credits[row['id']]
        if points!=value['xp'] or 'earned_points' in value: value['earned_points']=points
        value['completed']+=1
    return result

def archive_week(data,key):
    """Preserve compact earned XP when planner retention removes a closed week."""
    rows=list(scored_rows(data['weeks'][key],key))
    earned=earned_by_person(rows)
    # Closed retained weeks have no outstanding scored occurrences. Preserve
    # one compact task identity per qualifying scheduled week, not the task name.
    tasks={t['id'] for t in data.get('tasks',[]) if t.get('id') and t.get('mode')!='once' and not t.get('private') and t.get('visibility') not in ('private','confidential')}
    members={p['id']:p for p in data['people']}
    vacation=preferences(data)['vacations']
    routines={}
    for row,_ in rows:
        pid=row.get('person');tid=row.get('task');day=row['date']
        if row.get('done') and pid in earned and row.get('completed_at'):
            completion=completion_day(row).isoformat()
            dates=earned[pid].setdefault('completion_days',{})
            dates[completion]=dates.get(completion,0)+1
        if row.get('one_time') or tid not in tasks or pid not in members:continue
        options=data.get('progress_preferences',{}).get(pid,{})
        if key in options.get('pauses',[]) or any(p['start']<=day<=p['end'] for p in [*vacation,*members[pid].get('absences',[])]):continue
        routines.setdefault(pid,{}).setdefault(tid,[]).append(row.get('done') is True)
    for pid,groups in routines.items():
        qualified=sorted(tid for tid,done in groups.items() if all(done))
        if qualified:earned[pid]['routines']=qualified
    for pid,value in earned.items():
        mine=[r for r,_ in rows if r.get('person')==pid]
        for period in ('morning','evening'):
            by_day={}
            for row in mine:
                if row.get('routine_period')==period:by_day.setdefault(row['date'],[]).append(row)
            dates=[max(completion_day(r).isoformat() for r in group) for group in by_day.values() if all(r.get('done') and r.get('completed_at') for r in group)]
            if dates:value.setdefault('routine_days',{})[period]=sorted(set(dates))
        covered=[completion_day(r).isoformat() for r in mine if r.get('assignment_reason')=='substitute' and r.get('done') and r.get('completed_at')]
        if covered:value['covered_days']=sorted(covered)
        if mine and all(r.get('done') for r in mine):value['full_week']=True
    cfg=preferences(data)
    if cfg['challenges_enabled']:
        cutoff=max([date.fromisoformat(key)+timedelta(days=6),*[completion_day(r) for r,_ in rows if r.get('done') and r.get('completed_at')]])
        retained={k:list(scored_rows(v,k)) for k,v in data.get('weeks',{}).items() if k<=key}
        completed_rooms=room_dates(data,cutoff,{key:rows})
        team_goal=weekly_goal_date(rows,cfg,cutoff)
        sources={'rooms':completed_rooms,'team_goals':{identity('team_goals',key):team_goal} if team_goal else {}}
        if cfg['projects_enabled']:sources['projects']=project_dates(data,cutoff,retained)
        for metric,values in sources.items():
            if not values:continue
            receipts=data.setdefault('progress_activity',{}).setdefault(metric,{})
            for digest,day in values.items():
                if digest in receipts or len(receipts)<15000:receipts[digest]=min(day,receipts.get(digest,day))
        for pid,value in earned.items():
            goal=weekly_goal_date([(r,xp) for r,xp in rows if r.get('person')==pid],cfg,cutoff)
            if goal:value['goal_day']=goal
    if earned or key in data.get('xp_archive',{}):
        data.setdefault('xp_archive',{})[key]=earned

def xp_basis(row,cfg):
    # Quarter-minutes avoid rounding individual bonuses before daily aggregation.
    if not cfg['xp_weighted']:return 20*cfg.get('xp_fixed',1),False
    priority=cfg.get('xp_priority') and row.get('priority')=='high'
    substitute=cfg.get('xp_substitute') and row.get('assignment_reason')=='substitute'
    difficulty=row.get('xp_difficulty',0) if cfg.get('xp_difficulty') else 0
    responsibility=row.get('xp_responsibility',0) if cfg.get('xp_responsibility') else 0
    return row['minutes']*(4+int(bool(priority))+int(bool(substitute))+difficulty+responsibility),cfg.get('xp_pool',False)

def progress_rows(rows,cfg):
    # Assign the marginal XP of a daily pool to each occurrence. Pending rows
    # never change earned XP. Legacy completed rows keep their recorded value.
    pools={}
    result=[]
    for row,points in sorted(rows,key=lambda pair:(not pair[0].get('done'),pair[0]['id'])):
        if 'progress_units' in row:
            units,pool=row['progress_units'],True
        elif row.get('done') or 'progress_xp' in row:
            result.append((row,row.get('progress_xp',points)))
            continue
        else:units,pool=xp_basis(row,cfg)
        key=(row.get('person'),row['date'])
        before=pools.get(key,0) if pool else 0
        if pool:pools[key]=before+units
        result.append((row,(before+units+19)//20-(before+19)//20))
    return result

def totals(items):
    planned=sum(points for row,points in items)
    earned=sum(points for row,points in items if row.get('done') is True)
    completed=sum(1 for row,_ in items if row.get('done') is True)
    target=(planned*4+4)//5
    return {'points':earned,'possible':planned,'target':target,'completed':completed,'goal_met':target>0 and earned>=target}

def level_progress(xp,step,growth=0):
    # Cost of level n is step + (n-1)*growth. Invert the triangular
    # progression in constant time, including arbitrarily large archives.
    if growth:
        b=2*step-growth
        passed=max(0,(isqrt(b*b+8*growth*xp)-b)//(2*growth))
    else:passed=xp//step
    spent=passed*step+growth*passed*(passed-1)//2
    return {'xp':xp,'level':1+passed,'level_xp':xp-spent,'next_level_xp':step+passed*growth}

def progress_history(data,today,retained):
    current=monday(today).isoformat()
    weeks={k:v for k,v in data.get('xp_archive',{}).items() if k<=current and k not in retained}
    weeks.update({key:earned_by_person(rows) for key,rows in retained.items() if key<=current})
    # Bonuses are separate receipts keyed by the unique mission. A common
    # bonus is divided, not multiplied by the number of participants.
    for mission in data.get('missions',[]):
        stamp=mission.get('awarded_on')
        if not stamp or stamp>today.isoformat():continue
        people=sorted(mission['participants'])
        if not people:continue
        xp,points=mission.get('bonus_xp',0),mission.get('bonus_points',0)
        if not xp and not points:continue
        key=monday(date.fromisoformat(stamp)).isoformat()
        week=weeks.setdefault(key,{})
        # Archive dictionaries are shared with stored data. Never modify them
        # on a read, even when adding a virtual mission credit.
        week=weeks[key]=dict(week)
        for i,pid in enumerate(people):
            credit=xp//len(people)+int(i<xp%len(people))
            reward=points//len(people)+int(i<points%len(people))
            value=week[pid]=dict(week.get(pid,{'xp':0,'completed':0}))
            value['earned_points']=value.get('earned_points',value['xp'])+reward
            value['xp']+=credit
    from .progress_awards import bonus_receipts
    for pid,key,receipt in bonus_receipts(data,today):
        if not receipt['active']:continue
        week=key.split(':')[1]
        entries=weeks[week]=dict(weeks.get(week,{}))
        row=entries[pid]=dict(entries.get(pid,{'xp':0,'completed':0}))
        row['earned_points']=row.get('earned_points',row['xp'])
        row['xp']+=receipt['amount']
    return weeks

def weekly_series(weeks,today,minimum,person=None,pauses=(),grace=False):
    """Skip fully protected weeks and allow the unfinished current week."""
    current=monday(today)
    active=best=since_grace=0
    if not weeks:return {'current':0,'best':0,'target':minimum}
    start=date.fromisoformat(min(weeks))
    periods=[(x['start'],x['end']) for x in pauses if 'start' in x and 'end' in x]
    while start<=current:
        key=start.isoformat()
        values=weeks.get(key,{})
        count=sum(v['completed'] for pid,v in values.items() if not person or pid==person)
        if count>=minimum:
            active+=1
            since_grace+=1
            best=max(best,active)
        elif start<current and not any(a<=key and b>=(start+timedelta(days=6)).isoformat() for a,b in periods):
            if grace and since_grace>=4:
                since_grace=0
            else:
                active=since_grace=0
        start+=timedelta(weeks=1)
    return {'current':active,'best':best,'target':minimum}

def frequency_series(data,today,retained,frequency,minimum,person=None,pauses=(),grace=False):
    """Count recorded activity, not app visits; unplanned and protected periods are neutral."""
    members={p['id']:p for p in data['people']}
    stamp=today.isoformat()
    def eligible(pid,day):
        return pid in members and (not person or person==pid) and not any(
            x['start']<=day<=x['end'] for x in [*pauses,*members[pid].get('absences',[])])
    def period(day):return day if frequency=='daily' else day[:7]
    counts={}; scheduled=set()
    for week,rows in retained.items():
        for row,_ in rows:
            pid=row.get('person');day=row['date']
            if day<=stamp and eligible(pid,day):scheduled.add(period(day))
            if row.get('done') and row.get('completed_at'):
                day=completion_day(row).isoformat()
                if day<=stamp and eligible(pid,day):
                    key=period(day);counts[key]=counts.get(key,0)+1
    for week,values in data.get('xp_archive',{}).items():
        if week in retained:continue
        for pid,value in values.items():
            for day,count in value.get('completion_days',{}).items():
                if day<=stamp and eligible(pid,day):
                    key=period(day);counts[key]=counts.get(key,0)+count
    active=best=since_grace=0
    current=period(stamp)
    for key in sorted(scheduled|counts.keys()):
        if counts.get(key,0)>=minimum:
            active+=1;since_grace+=1;best=max(best,active)
        elif key!=current:
            if grace and since_grace>=4:since_grace=0
            else:active=since_grace=0
    return {'current':active,'best':best,'target':minimum,'frequency':frequency}


def routine_series(data,today,retained,person=None,pauses=()):
    """Count successful scheduled weeks for recurring tasks, never app visits.

    Unscheduled and protected weeks are neutral. Archived routine identities
    preserve observed successes; legacy archives without them remain neutral.
    """
    current=monday(today).isoformat()
    tasks={t['id']:t['name'] for t in data.get('tasks',[]) if t.get('id') and t.get('name') and t.get('mode')!='once'
           and not t.get('private') and t.get('visibility') not in ('private','confidential')}
    members={p['id']:p for p in data['people']}
    periods=[(p['start'],p['end']) for p in pauses]
    states={}
    archive=data.get('xp_archive',{})
    for week in sorted(set(retained)|set(archive)):
        if week>current:continue
        grouped={}
        if week not in retained:
            for pid,value in archive[week].items():
                if pid not in members or person and pid!=person:continue
                for tid in value.get('routines',[]):
                    if tid in tasks:grouped[tid]=[True]
        for row,_ in retained.get(week,[]):
            pid=row.get('person');tid=row.get('task');day=row['date']
            if tid not in tasks or not pid or pid not in members or person and pid!=person or row.get('one_time'):continue
            if week in data.get('progress_preferences',{}).get(pid,{}).get('pauses',[]) or any(a<=day<=b for a,b in periods) or any(p['start']<=day<=p['end'] for p in members[pid].get('absences',[])):continue
            grouped.setdefault(tid,[]).append(row.get('done') is True)
        for tid,done in grouped.items():
            state=states.setdefault(tid,{'current':0,'best':0,'recorded':0})
            if week<current or all(done):
                state['recorded']+=1
                state['current']=state['current']+1 if all(done) else 0
                state['best']=max(state['best'],state['current'])
    return [{'id':tid,'title':tasks[tid],**state} for tid,state in sorted(states.items(),key=lambda x:(-x[1]['current'],tasks[x[0]].casefold())) if state['recorded']]

def profile(weeks,person_id,step,growth=0,start=None):
    # Weeks before a reset keep the level they had.
    start=start or {}; base=start.get('xp',0); since_week=start.get('date','') and monday(date.fromisoformat(start['date'])).isoformat()
    xp=completed=points=0
    history=[]
    for key in sorted(weeks):
        value=weeks[key].get(person_id)
        if not value:continue
        xp+=value['xp']
        completed+=value['completed']
        points+=value.get('earned_points',value['xp'])
        history.append({'week':key,'xp':value['xp'],'tasks':value['completed'],'level':level_progress(max(0,xp-base) if key>=since_week else xp,step,growth)['level'],
                        'points':value.get('earned_points',value['xp'])})
    return {**level_progress(max(0,xp-base),step,growth),'completed':completed,'earned_points':max(0,points-start.get('earned',0)),'history':history[-52:]}

PROFILE_ICONS={'photo':1,'house':1,'leaf':2,'mountain':5,'star':10,'crown':20,'compass':50}

def activity_receipts(retained,person,cfg):
    """Only the linked person's shared tasks. Show the actual credited amount, even for pooled time."""
    receipts=[]
    for week in sorted(retained,reverse=True):
        done=[(r,p) for r,p in retained[week] if r.get('person')==person and r.get('done')]
        points={r['id']:value for r,value in done}
        credits=progress_rows(done,cfg)
        for r,amount in sorted(credits,key=lambda item:item[0].get('completed_at') or item[0]['date'],reverse=True):
            receipts.append({'day':(r.get('completed_at') or r['date'])[:10],'name':r.get('name',''),
                'xp':amount,'points':points[r['id']],'pooled':'progress_units' in r,'legacy':'progress_xp' not in r})
            if len(receipts)>=100:return receipts
    return receipts

TASK_MILESTONES=(1,5,10,50,100,250,500,1000)
BADGE_KEYS=tuple('tasks_'+str(n) for n in TASK_MILESTONES)+('full_week','routine','morning','evening','cover','room','project','personal_goal','team_goal','mission')

def activity_catalog(data,today,person,retained,summary,goals,missions):
    """Use only the authorized weekly projection. Never infer completion dates from due dates."""
    catalog=[]
    def add(key,category,rarity,current,target=1,day=None,shared=False):
        catalog.append(dict(id=key,category=category,rarity=rarity,current=current,target=target,
                            unlocked=current>=target,date=day if current>=target else None,shared=shared))
    def stamp(row):
        value=row.get('completed_at','')[:10]
        return value if value and value<=today.isoformat() else None
    own=[]
    full=[]
    covered=[]
    runs={}
    known={t['id']:t for t in data.get('tasks',[]) if t.get('id') and not t.get('private') and t.get('visibility') not in ('private','confidential')}
    for week,rows in retained.items():
        mine=[r for r,_ in rows if r.get('person')==person]
        if mine and week<monday(today).isoformat() and all(r.get('done') for r in mine):
            full.append((date.fromisoformat(week)+timedelta(days=6)).isoformat())
        for row in mine:
            if not row.get('done'):continue
            own.append(row)
            if row.get('assignment_reason')=='substitute':covered.append(row)
            rid=row.get('task')
            if rid in known and known[rid].get('mode')!='once' and not row.get('one_time'):
                runs.setdefault(rid,set()).add(week)
    done=summary['completed']
    dates=list(filter(None,(stamp(r) for r in own)))
    archived_cover=[]
    for week,entries in data.get('xp_archive',{}).items():
        if week in retained or week>monday(today).isoformat():continue
        value=entries.get(person,{})
        if value.get('full_week'):full.append((date.fromisoformat(week)+timedelta(days=6)).isoformat())
        archived_cover.extend(day for day in value.get('covered_days',[]) if day<=today.isoformat())
        for day,count in value.get('completion_days',{}).items():
            if day<=today.isoformat():dates.extend([day]*count)
        for rid in value.get('routines',[]):
            if rid in known and known[rid].get('mode')!='once':runs.setdefault(rid,set()).add(week)
    dates.sort()
    for n,rarity in zip(TASK_MILESTONES,(0,0,1,1,2,3,3,4)):
        add('tasks_'+str(n),'tasks',rarity,done,n,dates[n-1] if len(dates)==done and done>=n else None)
    add('full_week','tasks',2,len(full),day=min(full,default=None))
    add('routine','tasks',2,max(map(len,runs.values()),default=0),4)
    for period in ('morning','evening'):
        groups={}
        for week,rows in retained.items():
            for row,_ in rows:
                if row.get('person')==person and row.get('routine_period')==period:
                    groups.setdefault(row['date'],[]).append(row)
        verified=[max(stamp(r) for r in group) for group in groups.values() if all(r.get('done') and stamp(r) for r in group)]
        # Archived verified day receipts are retained separately in the XP archive.
        for week,entries in data.get('xp_archive',{}).items():
            if week not in retained:verified.extend(entries.get(person,{}).get('routine_days',{}).get(period,[]))
        add(period,'tasks',1,len(set(verified)),day=min(verified,default=None))
    add('cover','family',1,len(covered)+len(archived_cover),day=min([*archived_cover,*filter(None,map(stamp,covered))],default=None))
    cfg=preferences(data)
    evidence=evidence_days(data,today,cfg)
    rooms=evidence.get('rooms',[])
    add('room','home',1,len(rooms),day=min(rooms,default=None),shared=True)
    if cfg['projects_enabled']:
        projects=evidence.get('projects',[])
        add('project','home',2,len(projects),day=min(projects,default=None),shared=True)
    personal_goals=[d for rows in retained.values() if (d:=weekly_goal_date([(r,x) for r,x in rows if r.get('person')==person],cfg,today))]
    personal_goals.extend(v[person]['goal_day'] for w,v in data.get('xp_archive',{}).items() if w not in retained and person in v and v[person].get('goal_day') and v[person]['goal_day']<=today.isoformat())
    team_goals=evidence.get('team_goals',[])
    add('personal_goal','tasks',1,max(len(personal_goals),int(goals[0])),day=min(personal_goals,default=None))
    add('team_goal','family',2,max(len(team_goals),int(goals[1])),day=min(team_goals,default=None),shared=True)
    add('mission','family',2,sum(m['status']=='completed' and m['shared'] for m in missions),shared=True)
    for mission in missions:
        if not mission.get('organizer_only') and mission.get('badge') and mission['status'] in ('active','paused','completed') and re.fullmatch(r'[0-9a-f]{32}',mission['id']):
            if mission.get('hidden') and mission['status']!='completed':continue
            add('mission_'+mission['id'],'family' if mission['shared'] else 'tasks',mission.get('rarity',2),mission['current'],mission['target'],day=mission.get('completed_on'),shared=mission['shared'])
            catalog[-1].update(title=mission['badge'],description=mission.get('description',''))
    return catalog

def challenge_summary(data, today, person_id='',signals=None):
    cfg=preferences(data)
    if not cfg['challenges_enabled']: return None
    start=monday(today); current=start.isoformat()
    retained={key:list(scored_rows(items,key)) for key,items in data.get('weeks',{}).items() if key<=current}
    weeks=progress_history(data,today,retained)
    step=cfg['level_step']; growth=cfg['level_growth']
    history=[]
    for offset in range(3,-1,-1):
        key=(start-timedelta(weeks=offset)).isoformat()
        history.append({'week':key,**totals(progress_rows(retained.get(key,[]),cfg))})
    rows=progress_rows(retained.get(current,[]),cfg)
    people=data.get('people',[])
    own=None; personal_profile=None
    member=next((p for p in people if p.get('id')==person_id),None) if person_id else None
    if member:
        own=totals([(row,xp) for row,xp in rows if row.get('person')==person_id])
        own['achievements']=[key for key,condition in (('first',own['completed']>=1),('five',own['completed']>=5),('ten',own['completed']>=10),('goal',own['goal_met'])) if condition] if cfg['progress_badges'] else []
        personal_profile={'name':member.get('name',''),'badges_enabled':cfg['progress_badges'],**profile(weeks,person_id,step,growth,mark(data,person_id))}
        options=data.get('progress_preferences',{}).get(person_id,{})
        personal_profile['title']=next(t[1:] for t in reversed(cfg['level_titles']) if t[0]<=personal_profile['level'])
        personal_profile['options']={**{k:v for k,v in options.items() if k!='pauses'},'pause_week':current in options.get('pauses',[])}
        pauses=[{'start':week,'end':(date.fromisoformat(week)+timedelta(days=6)).isoformat()} for week in options.get('pauses',[])]
        if cfg['streak_enabled'] and cfg['progress_mode']!='minimal' and options.get('show_series',True):
            personal_profile['series']=weekly_series(weeks,today,options.get('weekly_target') or cfg['streak_target'],person_id,
                [*cfg['vacations'],*member.get('absences',[]),*pauses],options.get('grace',False))
            frequency=options.get('series_frequency','inherit')
            if frequency=='inherit':frequency=cfg['streak_frequency']
            if frequency!='weekly':
                personal_profile['series']=frequency_series(data,today,retained,frequency,options.get('weekly_target') or cfg['streak_target'],person_id,[*cfg['vacations'],*pauses],options.get('grace',False))
            personal_profile['routine_series']=routine_series(data,today,retained,person_id,[*cfg['vacations'],*member.get('absences',[]),*pauses])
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
    shared=None
    if cfg['progress_mode']=='family':
        shared=level_progress(since(sum(v['xp'] for people in weeks.values() for v in people.values()),data,TEAM,'xp'),step,growth)
        if cfg['streak_enabled']:
            shared['series']=weekly_series(weeks,today,cfg['streak_target'],pauses=cfg['vacations'])
            if cfg['streak_frequency']!='weekly':shared['series']=frequency_series(data,today,retained,cfg['streak_frequency'],cfg['streak_target'],pauses=cfg['vacations'])
            if member:shared['routine_series']=routine_series(data,today,retained,pauses=cfg['vacations'])
    missions=mission_views(data,today,person_id,retained) if member and cfg['progress_missions'] and cfg['progress_mode']!='minimal' else []
    if personal_profile and not personal_profile['options'].get('participating',True):missions=[]
    if personal_profile and options.get('participating',True) and options.get('badges',True) and cfg['progress_badges'] and cfg['progress_mode']!='minimal':
        personal_profile['catalog']=activity_catalog(data,today,person_id,retained,personal_profile,
            (own['goal_met'],household['goal_met']),missions)
    if personal_profile and options.get('participating',True) and cfg['progress_mode']!='minimal':
        personal_profile['receipts']=activity_receipts(retained,person_id,cfg)
        from .progress_awards import bonus_receipts
        personal_profile['bonuses']=[r for _,_,r in sorted(bonus_receipts(data,today,person_id),key=lambda x:x[2]['day'],reverse=True)[:100]]
        cosmetics={r.get('cosmetic') for r in data.get('reward_shop',{}).get(person_id,{}).get('redemptions',[])}
        personal_profile['icons']=[k for k,at in PROFILE_ICONS.items() if personal_profile['level']>=at or 'icon:'+k in cosmetics]
        personal_profile['frames']=['none','sage','blue','gold','berry']+(['aurora'] if 'frame:aurora' in cosmetics or any(m.get('period')=='seasonal' and m.get('completed_on') for m in missions) else [])
    suggestion=None
    if personal_profile and options.get('participating',True) and options.get('seasonal') and cfg['progress_seasons'] and cfg['progress_missions'] and cfg['progress_mode']=='family':
        suggestion=seasonal_suggestion(today,options.get('celebrations',False))
        if suggestion and suggestion['id'] not in cfg['season_ids']:suggestion=None
    if shared is not None and member and cfg['progress_badges']:shared['badges']=household_badges(data,today,cfg)
    if shared is not None and cfg['progress_ha']:
        # Only aggregate counts of shared missions with explicit participant
        # automation consent are exposed through the existing HA entity.
        consent={p['id'] for p in people if data.get('progress_preferences',{}).get(p['id'],{}).get('automation_events') and data.get('progress_preferences',{}).get(p['id'],{}).get('participating',True)}
        public_missions=[v for item in data.get('missions',[]) if cfg['progress_missions'] and len(item['participants'])>1 and set(item['participants'])<=consent for v in mission_views(data,today,item['participants'][0],retained,only=item)]
        shared['automation']={'active_missions':sum(v['status'] in ('active','paused') for v in public_missions),'completed_missions':sum(v['status']=='completed' for v in public_missions)}
    if signals is not None and shared and cfg['progress_ha']:
        # No personal state is ever published as an entity or event payload.
        for badge in (household_badges(data,today,cfg) if cfg['progress_badges'] else []):
            signals[('household_badge',badge['id'])]={('achievement_unlocked',int(bool(badge['date'])))}
        opts=data.get('progress_preferences',{})
        consent={p['id'] for p in people if opts.get(p['id'],{}).get('automation_events') and
                 opts[p['id']].get('participating',True)}
        for pid in consent:
            xp=since(sum(entries.get(pid,{}).get('xp',0) for entries in weeks.values()),data,pid,'xp')
            tasks=sum(entries.get(pid,{}).get('completed',0) for entries in weeks.values())
            markers={('level_up',level_progress(xp,step,growth)['level'])}
            if cfg['progress_badges']:markers.add(('achievement_unlocked',sum(tasks>=n for n in TASK_MILESTONES)))
            if cfg['rewards_enabled']:
                redeemed=data.get('reward_shop',{}).get(pid,{}).get('redemptions',[])
                if redeemed:markers.add(('reward_redeemed',redeemed[-1]['id']))
                # New requests are appended to the account-bound approval ledger.
                requested=[row for rows in data.get('child_reward_requests',{}).values() for row in rows if row['person']==pid]
                if requested:markers.add(('reward_requested',requested[-1]['id']))
            signals[('person',pid,step,growth,cfg['rewards_enabled'])]=markers
        for item in (data.get('missions',[]) if cfg['progress_missions'] else []):
            if item['status'] not in ('active','paused') or not set(item['participants'])<=consent:continue
            key=('mission',item['id'])
            views=mission_views(data,today,item['participants'][0],retained,only=item)
            if views:signals[key]={('challenge_completed',1)} if views[0]['status']=='completed' else set()
    goals_available=[key for key,setting in MISSION_MODULES.items() if cfg[setting]] if member and cfg['progress_missions'] and cfg['progress_mode']!='minimal' else []
    proposed=weekly_suggestion(data,today,member,rows,missions,cfg,options) if member and cfg['progress_missions'] and cfg['progress_mode']!='minimal' else None
    return {'features':{k:cfg['progress_'+k] for k in ('missions','badges','seasons','compare')},'suggestion':proposed,'goal_types':goals_available,'seasonal':suggestion,'missions':missions,'mode':cfg['progress_mode'],'shared':shared,'household':household,'personal':own,'history':history,'profile':personal_profile,'team':team,'goals':goals}

def challenge_analytics(data,today,person_id=''):
    """Bounded week/month views; archived XP retains earned points, not historical targets."""
    current=monday(today)
    current_key=current.isoformat()
    weeks=data.get('weeks',{})
    archive=data.get('xp_archive',{})
    personal=bool(person_id and any(p['id']==person_id for p in data.get('people',[])))
    earned={}
    cfg=preferences(data)
    for key in sorted(set(weeks)|set(archive)):
        if key>current_key: continue
        if key in weeks:
            rows=progress_rows(scored_rows(weeks[key],key),cfg)
            total=totals(rows)
            own=totals([(row,xp) for row,xp in rows if row.get('person')==person_id]) if personal else None
            earned[key]={'team_xp':total['points'],'team_tasks':total['completed'],'goal':total['goal_met'] if total['target'] else None,'personal_xp':own['points'] if own is not None else None,'personal_tasks':own['completed'] if own is not None else None}
        else:
            values=archive[key]
            own=values.get(person_id,{})
            earned[key]={'team_xp':sum(v['xp'] for v in values.values()),'team_tasks':sum(v['completed'] for v in values.values()),'goal':None,'personal_xp':own.get('xp',0) if personal else None,'personal_tasks':own.get('completed',0) if personal else None}
    merged=progress_history(data,today,{key:list(scored_rows(rows,key)) for key,rows in weeks.items() if key<=current_key})
    for key,values in merged.items():
        entry=earned.setdefault(key,{'team_tasks':0,'goal':None,'personal_tasks':0 if personal else None})
        entry.update(team_xp=sum(v['xp'] for v in values.values()),personal_xp=values.get(person_id,{}).get('xp',0) if personal else None)
    earned=dict(sorted(earned.items()))
    step=cfg['level_step']; growth=cfg['level_growth']
    cumulative=0
    levels={}
    start=mark(data,person_id); since_week=start.get('date','') and monday(date.fromisoformat(start['date'])).isoformat()
    for key,v in earned.items():
        cumulative+=v['personal_xp'] or 0
        levels[key]=level_progress(max(0,cumulative-start.get('xp',0)) if key>=since_week else cumulative,step,growth)['level'] if personal else None
    def aggregate(keys):
        rows=[earned[k] for k in keys if k in earned]
        return {'recorded':len(rows),'team_xp':sum(v['team_xp'] for v in rows),'team_tasks':sum(v['team_tasks'] for v in rows),'goals_met':sum(v['goal'] is True for v in rows),'goals_recorded':sum(v['goal'] is not None for v in rows),'personal_xp':sum(v['personal_xp'] for v in rows) if personal else None,'personal_tasks':sum(v['personal_tasks'] for v in rows) if personal else None}
    recent=[]
    for offset in range(11,-1,-1):
        key=(current-timedelta(weeks=offset)).isoformat()
        recent.append({'period':key,**aggregate([key]),'level':levels.get(key)})
    months=[]
    y,m=today.year,today.month
    for offset in range(2,-1,-1):
        n=y*12+m-1-offset; month=f'{n//12:04d}-{n%12+1:02d}'
        months.append({'period':month,**aggregate([k for k in earned if k.startswith(month)])})
    years=[{'period':str(year),**aggregate([k for k in earned if k.startswith(str(year)+'-')])}
           for year in range(today.year-2,today.year+1)]
    return {'weeks':recent,'months':months,'years':years,'personal':personal}

# Custom task missions share the scheduler's occurrence IDs. No separate tally
# of checkmarks, remote activity feed or dependency on an AI provider.
MISSION_TRANSITIONS={
    'proposed':{'accept':'active','decline':'declined','cancel':'cancelled'},
    'active':{'pause':'paused','cancel':'cancelled'},
    'paused':{'resume':'active','cancel':'cancelled'},
}
from .progress_evidence import MODULES as MISSION_MODULES, identity, recorded, shared as shared_row, record_activity
MISSION_TYPES=('tasks','substitute','priority','morning','evening',*MISSION_MODULES)
MISSION_PERIODS=('daily','weekly','monthly','seasonal','custom')

def project_dates(data,today,retained):
    # Every current catalog member of a project must have an actual completed
    # occurrence. Never count a project containing private tasks.
    groups={}
    for task in data.get('tasks',[]):
        if task.get('project'):
            groups.setdefault(task['project'].casefold(),[]).append(task)
    result={}
    for tasks in groups.values():
        if not all(shared_row(t) for t in tasks):continue
        one_time={t['id'] for t in tasks if t.get('mode')=='once'}
        recurring={t['id'] for t in tasks}-one_time
        one_rows={}
        for rows in retained.values():
            for row,_ in rows:
                if row.get('task') in one_time:one_rows.setdefault(row['task'],[]).append(row)
        def completed(rows):
            return bool(rows) and all(r.get('done') and r.get('completed_at') and completion_day(r)<=today for r in rows)
        if not all(completed(one_rows.get(t,[])) for t in one_time):continue
        base=[completion_day(r).isoformat() for rows in one_rows.values() for r in rows]
        candidates=[]
        if recurring:
            for rows in retained.values():
                by_task={}
                for row,_ in rows:
                    if row.get('task') in recurring:by_task.setdefault(row['task'],[]).append(row)
                if all(completed(by_task.get(t,[])) for t in recurring):
                    candidates.append(max(base+[completion_day(r).isoformat() for group in by_task.values() for r in group]))
        elif base:candidates.append(max(base))
        if candidates:result[identity('projects','|'.join(sorted(t['id'] for t in tasks)))]=min(candidates)
    return result

def weekly_goal_date(rows,cfg,today):
    """Date of the actual credited completion that reaches the scheduled goal."""
    scores=progress_rows(rows,cfg)
    target=totals(scores)['target']
    if not target:return None
    earned=0
    dated=sorted((completion_day(r),amount) for r,amount in scores if r.get('done') and r.get('completed_at') and completion_day(r)<=today)
    for day,amount in dated:
        earned+=amount
        if earned>=target:return day.isoformat()
    return None

def room_dates(data,today,retained):
    """Only rooms with all scheduled shared occurrences actually completed."""
    result={}
    for week,rows in retained.items():
        by_room={}
        for row,_ in rows:
            for room in row.get('room_ids') or [row.get('room_id')]:
                if room:by_room.setdefault(room,[]).append(row)
        # Exclude a room containing any private occurrence rather than
        # deriving a shared success from the visible subset.
        excluded={room for row in data.get('weeks',{}).get(week,[]) if not shared_row(row) for room in row.get('room_ids') or [row.get('room_id')] if room}
        for room,group in by_room.items():
            if room in excluded or not all(r.get('done') and r.get('completed_at') and completion_day(r)<=today for r in group):continue
            result[identity('rooms',room+':'+week)]=max(completion_day(r).isoformat() for r in group)
    return result

def evidence_days(data,today,cfg):
    """Merge durable shared receipts with legacy dated domain records."""
    stamp=today.isoformat()
    result={}
    for metric,setting in MISSION_MODULES.items():
        if cfg[setting]:result[metric]=recorded(data,metric,today)
    def merge(metric,key,day):
        if metric not in result or not day or day>stamp:return
        key=identity(metric,key)
        result[metric][key]=min(day,result[metric].get(key,day))
    for row in data.get('shopping_completed_lists',[]):
        merge('shopping',row['date'],row['date'])
    for index,row in enumerate(data.get('recipes',[])):
        if not shared_row(row):continue
        rid=row.get('id') or 'legacy:'+str(index)
        dates=[d for d in row.get('cooked_dates',[]) if d<=stamp]
        if dates:merge('recipes',rid,min(dates))
        for day in dates:merge('cooking',rid+':'+day,day)
    for row in data.get('meals',[]):
        if shared_row(row) and row.get('date'):
            merge('menu',row['date'],row['date'])
            if row.get('leftover_source_id'):merge('leftovers',row['date'],row['date'])
    for row in data.get('pantry_history',[]):
        if shared_row(row) and row.get('kind')=='consume' and row.get('date'):
            merge('stock',row['date'],row['date'])
    for index,item in enumerate(data.get('maintenance',[])):
        if not shared_row(item):continue
        for row in item.get('history',[]):
            if shared_row(row) and row.get('completed_on'):
                merge('maintenance',(item.get('id') or 'legacy:'+str(index))+':'+row.get('scheduled_due','')+':'+row['completed_on'],row['completed_on'])
    if any(metric in result for metric in ('rooms','projects','team_goals')):
        retained={k:list(scored_rows(v,k)) for k,v in data.get('weeks',{}).items() if k<=monday(today).isoformat()}
        for metric,values in [('rooms',room_dates(data,today,retained)),('projects',project_dates(data,today,retained) if 'projects' in result else {}),('team_goals',{identity('team_goals',week):day for week,rows in retained.items() if (day:=weekly_goal_date(rows,cfg,today))})]:
            if metric in result:
                for key,day in values.items():result[metric][key]=min(day,result[metric].get(key,day))
    return {k:sorted(set(v.values()) if k in ('shopping','menu','leftovers','leftover_use','stock','inventory') else v.values())
            for k,v in result.items()}

def clean_missions(items):
    if not isinstance(items,list) or len(items)>500: raise ValueError('Mission limit')
    seen=set()
    result=[]
    for item in items:
        if not isinstance(item,dict): raise ValueError('Invalid mission')
        def text(key,limit=120,required=False):
            value=item.get(key,'')
            if not isinstance(value,str) or len(value)>limit or (required and not value.strip()):
                raise ValueError('Invalid mission field')
            return value.strip()
        rid=text('id',64,True)
        start=date.fromisoformat(text('start',10,True))
        end=date.fromisoformat(text('end',10,True))
        status=text('status')
        target=item.get('target')
        participants=item.get('participants')
        if (rid in seen or not 0<=(end-start).days<=365 or type(target) is not int or
            not 1<=target<=1000 or status not in (*MISSION_TRANSITIONS,'declined','cancelled') or
            not isinstance(participants,list) or not 1<=len(participants)<=30 or
            any(not isinstance(x,str) or not x or len(x)>240 for x in participants) or
            len(set(participants))!=len(participants)):raise ValueError('Invalid mission')
        seen.add(rid)
        accepted=item.get('accepted',[])
        if not isinstance(accepted,list) or len(accepted)>30 or any(x not in participants for x in accepted) or len(set(accepted))!=len(accepted):
            raise ValueError('Invalid participants')
        if status in ('active','paused') and set(accepted)!=set(participants):
            raise ValueError('Missing consent')
        pauses=item.get('pauses',[])
        if (not isinstance(pauses,list) or len(pauses)>366 or
            any(not isinstance(day,str) or not start<=date.fromisoformat(day)<=end for day in pauses)):
            raise ValueError('Invalid mission pause')
        archived=item.get('archived',0)
        if type(archived) is not int or not 0<=archived<=7000: raise ValueError('Invalid mission history')
        metric=item.get('metric','tasks')
        period=item.get('period','custom')
        if period not in MISSION_PERIODS:raise ValueError('Invalid goal period')
        if period=='daily' and start!=end or period=='weekly' and (end-start).days>6 or period=='monthly' and (end-start).days>30:
            raise ValueError('Invalid goal period')
        rarity=item.get('rarity',2)
        hidden=item.get('hidden',False)
        repeatable=item.get('repeatable',False)
        repeated_from=text('repeated_from',64)
        if type(repeatable) is not bool or repeated_from==rid:raise ValueError('Invalid repeat rule')
        bonus_xp,bonus_points=item.get('bonus_xp',0),item.get('bonus_points',0)
        if type(rarity) is not int or not 0<=rarity<=4 or type(hidden) is not bool:raise ValueError('Invalid achievement')
        if any(type(n) is not int or not 0<=n<=1000 for n in (bonus_xp,bonus_points)):raise ValueError('Invalid mission bonus')
        awarded=text('awarded_on',10)
        if awarded and (status not in ('active','paused') or date.fromisoformat(awarded).isoformat()!=awarded or awarded<start.isoformat()):
            raise ValueError('Invalid mission award')
        award_history=item.get('award_history',[])
        if not isinstance(award_history,list) or len(award_history)>200:raise ValueError('Invalid mission history')
        for event in award_history:
            if not isinstance(event,dict) or set(event)!={'date','earned'} or type(event['earned']) is not bool or date.fromisoformat(event['date']).isoformat()!=event['date']:
                raise ValueError('Invalid mission history')
        if metric not in MISSION_TYPES or (metric in MISSION_MODULES and (text('room',240) or archived)):
            raise ValueError('Invalid goal type')
        result.append(dict(metric=metric,period=period,rarity=rarity,hidden=hidden,repeatable=repeatable,repeated_from=repeated_from,badge=text('badge',60),description=text('description',250),id=rid,title=text('title',80,True),start=start.isoformat(),end=end.isoformat(),
                           room=text('room',240),reward=text('reward'),participants=list(participants),
                           status=status,target=target,accepted=list(accepted),pauses=list(pauses),archived=archived,
                           bonus_xp=bonus_xp,bonus_points=bonus_points,awarded_on=awarded,award_history=list(award_history),created_by=text('created_by',240)))
    parents={row['id']:row for row in result}
    origins=[row['repeated_from'] for row in result if row['repeated_from']]
    if len(origins)!=len(set(origins)) or any(origin not in parents or not parents[origin]['repeatable'] for origin in origins):raise ValueError('Invalid repeat history')
    for row in result:
        if row['repeated_from'] and parents[row['repeated_from']]['end']>=row['start']:raise ValueError('Overlapping mission repeats')
    return result

def mission_count(mission,rows,until=None):
    metric=mission.get('metric','tasks')
    if metric in MISSION_MODULES:return 0
    people=set(mission['participants'])
    room=mission['room']
    return sum(1 for row,_ in rows if row.get('person') in people and row.get('done') is True
               and (metric!='substitute' or row.get('assignment_reason')=='substitute')
               and (metric!='priority' or row.get('priority')=='high')
               and (metric not in ('morning','evening') or row.get('routine_period')==metric)
               and (day:=completion_day(row).isoformat())>=mission['start'] and day<=mission['end'] and (not until or day<=until) and day not in mission['pauses']
               and (not room or row.get('room_id')==room or room in (row.get('room_ids') or [])))

def mission_views(data,today,person,retained,only=None):
    views=[]
    evidence=None
    for item in ([only] if only else data.get('missions',[])):
        organizer=person not in item['participants'] and person==item.get('created_by')
        if person not in item['participants'] and not organizer:continue
        count=item['archived']+sum(mission_count(item,rows,today.isoformat()) for rows in retained.values())
        metric=item.get('metric','tasks')
        if metric in MISSION_MODULES:
            if evidence is None:evidence=evidence_days(data,today,preferences(data))
            if metric not in evidence:
                if not item.get('awarded_on'):continue
                count=item['target']
            else:count=sum(item['start']<=d<=item['end'] and d not in item['pauses'] for d in evidence[metric])
        if metric in MISSION_MODULES and item.get('awarded_on') and today.isoformat()>item['end']:count=max(count,item['target'])
        status=item['status']
        if status in ('declined','cancelled'):count=0
        if status=='proposed':
            count=0
            if person in item['accepted'] or organizer:status='waiting'
        if status in ('active','paused') and count>=item['target']:status='completed'
        elif (status in MISSION_TRANSITIONS or status=='waiting') and today.isoformat()>item['end']:status='ended'
        views.append({k:item[k] for k in ('id','title','start','end','target','reward')}|
                     {'status':status,'current':count,'shared':len(item['participants'])>1,
                      'badge':item.get('badge',''),'metric':metric,'period':item.get('period','custom'),'rarity':item.get('rarity',2),
                      'hidden':item.get('hidden',False),'description':item.get('description',''),
                      'repeatable':item.get('repeatable',False),'repeated':any(m.get('repeated_from')==item['id'] for m in data.get('missions',[])),
                      'bonus_xp':item.get('bonus_xp',0),'bonus_points':item.get('bonus_points',0),'completed_on':item.get('awarded_on') or None,
                      'award_history':item.get('award_history',[]),'organizer_only':organizer})
    return views

def reconcile_missions(data,today):
    '''Settle verified mission awards once, with reversible receipts.

    Called while the existing store lock is held, before the next save.
    Retention is safe because task mission counts and shared activity receipts
    survive archive. A correction before completion ends removes the credit.
    '''
    from .progress_awards import settle_awards
    changed=settle_awards(data,today)
    cfg=preferences(data)
    if not cfg['challenges_enabled'] or not cfg['progress_missions'] or cfg['progress_mode']=='minimal':return changed
    missions=data.get('missions',[])
    if not missions:return changed
    retained={k:list(scored_rows(v,k)) for k,v in data.get('weeks',{}).items() if k<=monday(today).isoformat()}
    for mission in missions:
        if mission['status'] not in ('active','paused'):continue
        module=MISSION_MODULES.get(mission.get('metric'))
        if module and not cfg[module]:continue
        if not all(data.get('progress_preferences',{}).get(pid,{}).get('participating',True) for pid in mission['participants']):continue
        view=mission_views(data,today,mission['participants'][0],retained,only=mission)
        earned=bool(view and view[0]['status']=='completed')
        previous=bool(mission.get('awarded_on'))
        if earned==previous:continue
        # Domain source retention must not erase a finished shared activity
        # award. Task counts retain archived evidence, so a genuine task
        # reopening can still correct a past task mission.
        if previous and module and today.isoformat()>mission['end']:continue
        mission['awarded_on']=today.isoformat() if earned else ''
        history=mission.setdefault('award_history',[])
        history.append({'date':today.isoformat(),'earned':earned})
        del history[:-200]
        changed=True
    return changed

def weekly_suggestion(data,today,member,rows,missions,cfg,options):
    """Offer one feasible personal or shared activity target, without AI or writes."""
    if not options.get('suggestions') or not options.get('participating',True) or cfg['vacation_mode']:return None
    periods=[*cfg['vacations'],*member.get('absences',[])]
    def free(day):
        return not any(x['start']<=day<=x['end'] for x in periods)
    if not free(today.isoformat()):return None
    end=(monday(today)+timedelta(days=6)).isoformat()
    busy={m['metric'] for m in missions if m['end']>=today.isoformat() and m['status']!='cancelled'}
    eligible=[r for r,_ in rows if r.get('person')==member['id'] and not r.get('done')
              and not r.get('review_pending') and not r.get('backlog_archived') and
              today.isoformat()<=r['date']<=end and free(r['date'])]
    cap=options.get('weekly_target') or 5
    for metric,selected in [('substitute',[r for r in eligible if r.get('assignment_reason')=='substitute']),
                             ('priority',[r for r in eligible if r.get('priority')=='high']),('morning',[r for r in eligible if r.get('routine_period')=='morning']),('evening',[r for r in eligible if r.get('routine_period')=='evening']),('tasks',eligible)]:
        if not selected or metric in busy:continue
        matched=[r for r,_ in rows if r.get('person')==member['id'] and r.get('done') and r['date']>=today.isoformat()
                 and (metric!='substitute' or r.get('assignment_reason')=='substitute')
                 and (metric!='priority' or r.get('priority')=='high') and (metric not in ('morning','evening') or r.get('routine_period')==metric)]
        return {'metric':metric,'start':today.isoformat(),'end':end,'target':min(1000,len(matched)+min(cap,len(selected)))}
    # Shared records only. Use existing module evidence rather than inferring
    # completion from available stock, a recipe or a planned activity.
    # A proposal is not an award or an automatically accepted mission.
    week=monday(today).isoformat()
    def open_shopping():
        return any(shared_row(r) and not r.get('done') for r in data.get('shopping',[]))
    def stock_review():
        return any(shared_row(r) for r in data.get('pantry',[]))
    def new_recipe():
        return any(shared_row(r) and not r.get('cooked_dates') for r in data.get('recipes',[]))
    def meal_plan():
        days={r.get('date') for r in data.get('meals',[]) if shared_row(r) and week<=(r.get('date') or '')<=end}
        return 0<len(days)<7
    def due_maintenance():
        return any(shared_row(r) and not r.get('archived') and not r.get('completed') and r.get('due') and r['due']<=end for r in data.get('maintenance',[]))
    evidence=None
    for metric,needed in [('shopping',open_shopping),('maintenance',due_maintenance),('weekly_menu',meal_plan),('inventory',stock_review),('recipes',new_recipe)]:
        if metric in busy or not cfg[MISSION_MODULES[metric]] or not needed():continue
        if evidence is None:evidence=evidence_days(data,today,cfg)
        if any(week<=day<=today.isoformat() for day in evidence.get(metric,[])):continue
        return {'metric':metric,'start':today.isoformat(),'end':end,'target':1,'scope':'household'}
    return None

def change_mission(data,payload,today,person,admin=False):
    from uuid import uuid4
    cfg=preferences(data)
    if not cfg['challenges_enabled'] or not cfg['progress_missions'] or cfg['progress_mode']=='minimal':raise PermissionError()
    known={p['id'] for p in data['people']}
    if not person or person not in known:raise PermissionError()
    if type(payload.get('revision')) is not int or payload['revision']!=data['revision']:
        raise ValueError('Plan changed')
    missions=clean_missions(data.get('missions',[]))
    action=payload.get('op')
    if action=='create':
        if not data.get('progress_preferences',{}).get(person,{}).get('participating',True):raise PermissionError()
        members=payload.get('participants',[person])
        if (payload.get('bonus_xp',0) or payload.get('bonus_points',0)) and not admin:raise PermissionError()
        if payload.get('bonus_points',0) and not cfg['rewards_enabled']:raise PermissionError()
        proposal=clean_missions([{**{k:payload.get(k,'') for k in ('title','start','end','room','target','reward')},
            'metric':payload.get('metric','tasks'),'badge':payload.get('badge',''),'period':payload.get('period','custom'),
            'rarity':payload.get('rarity',2),'hidden':payload.get('hidden',False),'repeatable':payload.get('repeatable',False),'description':payload.get('description',''),
            'bonus_xp':payload.get('bonus_xp',0),'bonus_points':payload.get('bonus_points',0),
            'created_by':person,'id':uuid4().hex,'status':'active' if members==[person] else 'proposed','participants':members,'accepted':[person] if person in members else []}])[0]
        if not set(members)<=known or (members!=[person] and not admin): raise PermissionError()
        module=MISSION_MODULES.get(proposal['metric'])
        if module and not cfg[module]:raise PermissionError()
        if module and (proposal['bonus_xp'] or proposal['bonus_points']) and len(members)<2:raise ValueError('Module bonuses require a shared mission')
        if proposal['room'] and not any(r['id']==proposal['room'] for r in data.get('rooms',[])):raise ValueError('Unknown room')
        if proposal['start']<today.isoformat():raise ValueError('Invalid start')
        replace=payload.get('replace')
        if replace:
            previous=next((m for m in missions if m['id']==replace),None)
            if not previous or previous.get('awarded_on') or previous['participants']!=[person] or members!=[person]:raise PermissionError()
            rows={key:list(scored_rows(items,key)) for key,items in data.get('weeks',{}).items() if key<=monday(today).isoformat()}
            view=mission_views(data,today,person,rows,only=previous)
            if not view or view[0]['status'] not in ('active','paused'):raise ValueError('Mission not replaceable')
            previous['status']='cancelled'
        missions.append(proposal)
    elif action=='repeat':
        item=next((m for m in missions if m['id']==payload.get('id')),None)
        if not item or (person not in item['participants'] and person!=item['created_by']) or not data.get('progress_preferences',{}).get(person,{}).get('participating',True):raise PermissionError()
        if (len(item['participants'])>1 or item['bonus_xp'] or item['bonus_points'] or person not in item['participants']) and not admin:raise PermissionError()
        if not item['repeatable'] or not item['awarded_on'] or any(m['repeated_from']==item['id'] for m in missions):raise ValueError('Mission is not repeatable')
        if not set(item['participants'])<=known or item['bonus_points'] and not cfg['rewards_enabled']:raise PermissionError()
        module=MISSION_MODULES.get(item['metric'])
        if module and not cfg[module]:raise PermissionError()
        if item['room'] and not any(r['id']==item['room'] for r in data.get('rooms',[])):raise ValueError('Unknown room')
        start=max(today,date.fromisoformat(item['end'])+timedelta(days=1))
        end=start+(date.fromisoformat(item['end'])-date.fromisoformat(item['start']))
        members=item['participants']
        missions.append({**item,'id':uuid4().hex,'repeated_from':item['id'],'created_by':person,'start':start.isoformat(),'end':end.isoformat(),
                         'status':'active' if members==[person] else 'proposed','accepted':[person] if person in members else [],
                         'pauses':[],'archived':0,'awarded_on':'','award_history':[]})
    else:
        item=next((m for m in missions if m['id']==payload.get('id')),None)
        if not item or (person not in item['participants'] and not (admin and item.get('created_by')==person and action in ('pause','resume','cancel'))) or (len(item['participants'])>1 and not admin and action not in ('accept','decline','cancel')):
            raise PermissionError()
        if action=='accept' and not data.get('progress_preferences',{}).get(person,{}).get('participating',True):raise PermissionError()
        if item.get('awarded_on'):raise ValueError('Mission already completed')
        status=MISSION_TRANSITIONS.get(item['status'],{}).get(action)
        if not status or today.isoformat()>item['end']:raise ValueError('Invalid transition')
        if action=='accept':
            if person in item['accepted']:raise ValueError('Already accepted')
            item['accepted'].append(person)
            if set(item['accepted'])!=set(item['participants']):status='proposed'
            else:item['start']=max(item['start'],today.isoformat())
        if action=='pause':
            item['pauses']=[d for d in item['pauses'] if d<today.isoformat()]
            start=max(today,date.fromisoformat(item['start']))
            item['pauses']+=[(start+timedelta(days=n)).isoformat() for n in range((date.fromisoformat(item['end'])-start).days+1)]
        if action=='resume':item['pauses']=[d for d in item['pauses'] if d<today.isoformat()]
        item['status']=status
    data['missions']=clean_missions(missions)

def clean_progress_preferences(values):
    if not isinstance(values,dict) or len(values)>700:raise ValueError('Invalid progress profiles')
    result={}
    for person,row in values.items():
        if not isinstance(person,str) or not person or len(person)>240 or not isinstance(row,dict):
            raise ValueError('Invalid progress profile')
        out={}
        for key in ('participating','badges','picture','show_series'):
            value=row.get(key,True)
            if type(value) is not bool:raise ValueError('Invalid progress preference')
            out[key]=value
        out['series_frequency']=row.get('series_frequency','inherit')
        if out['series_frequency'] not in ('inherit','daily','weekly','monthly'):raise ValueError('Invalid streak frequency')
        out['weekly_target']=row.get('weekly_target',0)
        if type(out['weekly_target']) is not int or not 0<=out['weekly_target']<=100:raise ValueError('Invalid weekly target')
        for key in ('seasonal','celebrations','compare','grace','feedback','weekly_only','automation_events','suggestions','feedback_quiet','success_push'):
            out[key]=row.get(key,False)
            if type(out[key]) is not bool:raise ValueError('Invalid event option')
        for key,default in (('feedback_start','22:00'),('feedback_end','07:00')):
            value=row.get(key,default)
            if not isinstance(value,str) or not re.fullmatch(r'(?:[01][0-9]|2[0-3]):[0-5][0-9]',value):raise ValueError('Invalid quiet hours')
            out[key]=value
        if out['feedback_quiet'] and out['feedback_start']==out['feedback_end']:raise ValueError('Quiet hours need different times')
        icon=row.get('icon','photo')
        if not isinstance(icon,str) or icon not in PROFILE_ICONS:raise ValueError('Unknown profile icon')
        out['icon']=icon
        featured=row.get('featured','')
        if not isinstance(featured,str) or (featured and featured not in BADGE_KEYS and not re.fullmatch(r'mission_[0-9a-f]{32}',featured)):raise ValueError('Unknown badge')
        out['featured']=featured
        color=row.get('frame','none')
        if color not in ('none','sage','blue','gold','berry','aurora'):raise ValueError('Invalid frame')
        out['frame']=color
        pauses=row.get('pauses',[])
        if not isinstance(pauses,list) or len(pauses)>520:raise ValueError('Invalid pauses')
        out['pauses']=[]
        for key in pauses:
            if not isinstance(key,str) or date.fromisoformat(key).weekday()!=0:raise ValueError('Invalid week')
            out['pauses'].append(date.fromisoformat(key).isoformat())
        result[person]=out
    return result

def update_progress_preferences(data,payload,today,person):
    if not person or not any(p['id']==person for p in data['people']) or not preferences(data)['challenges_enabled']:
        raise PermissionError()
    if type(payload.get('revision')) is not int or payload['revision']!=data['revision']:
        raise ValueError('Plan changed')
    current=data.get('progress_preferences',{})
    value={**current.get(person,{}),**{key:payload[key] for key in ('participating','badges','picture','show_series','frame','seasonal','celebrations','compare','grace','weekly_target','feedback','weekly_only','automation_events','suggestions','featured','icon','feedback_quiet','feedback_start','feedback_end','series_frequency','success_push') if key in payload}}
    week=monday(today).isoformat()
    if 'pause_week' in payload:
        if type(payload['pause_week']) is not bool:raise ValueError('Invalid pause')
        value['pauses']=[key for key in current.get(person,{}).get('pauses',[]) if key!=week]
        if payload['pause_week']:value['pauses'].append(week)
    checked=clean_progress_preferences({**current,person:value})
    if checked[person]['icon']!=current.get(person,{}).get('icon','photo') and checked[person]['icon']!='photo':
        summary=challenge_summary(data,today,person)
        if checked[person]['icon'] not in summary['profile'].get('icons',[]):raise PermissionError()
    if checked[person]['frame']=='aurora' and current.get(person,{}).get('frame')!='aurora':
        summary=challenge_summary(data,today,person)
        if 'aurora' not in summary['profile'].get('frames',[]):raise PermissionError()
    featured=checked[person]['featured']
    if featured and featured!=current.get(person,{}).get('featured',''):
        summary=challenge_summary(data,today,person)
        if not any(b['id']==featured and b['unlocked'] for b in summary['profile'].get('catalog',[])):raise PermissionError()
    data['progress_preferences']=checked

def household_badges(data,today,cfg):
    """Only dated, shared evidence. Never read a private book or journal."""
    stamp=today.isoformat()
    result=[]
    def record(code,dates,threshold=1):
        ordered=sorted(d for d in dates if isinstance(d,str) and d and d<=stamp)
        result.append({'id':code,'current':len(ordered),'target':threshold,
                       'date':ordered[threshold-1] if len(ordered)>=threshold else None})
    evidence=evidence_days(data,today,cfg)
    if cfg['shopping_enabled']:
        record('shopping_list',evidence['shopping'])
        record('shopping_routine',evidence['shopping'],5)
    if cfg['recipes_enabled']:
        cooked=evidence['recipes']
        record('cook',cooked)
        record('variety',cooked,3)
        record('cooking_routine',evidence['cooking'],5)
    if cfg['meals_enabled']:
        meals=[m for m in data.get('meals',[]) if m.get('date') and not m.get('private') and m.get('visibility') not in ('private','confidential')]
        planned={}
        for meal in meals:
            day=date.fromisoformat(meal['date'])
            planned.setdefault(monday(day),set()).add(day)
        planned_receipts=recorded(data,'weekly_menu',today)
        full=[max(days).isoformat() for week,days in planned.items() if len(days)==7 and identity('weekly_menu',week.isoformat()) not in planned_receipts]
        # Keep legacy weekly plans while avoiding duplicate credit for a recorded plan.
        observed=[*planned_receipts.values(),*full]
        record('menu',observed)
        record('menus',observed,4)
        record('leftover_plan',evidence['leftovers'])
        record('leftover_use',evidence['leftover_use'])
    if cfg['pantry_enabled']:
        record('pantry',evidence['stock'])
        record('pantry_week',evidence['stock'],7)
        record('inventory',evidence['inventory'])
        record('inventory_routine',evidence['inventory'],4)
    if cfg['maintenance_enabled']:
        record('maintenance',evidence['maintenance'])
    if cfg['projects_enabled']:record('projects',evidence['projects'])
    record('rooms',evidence['rooms'])
    record('team_goals',evidence['team_goals'])
    return result

def seasonal_suggestion(today,celebrations=False):
    """Offer a local template. Accepting it still requires creating a mission."""
    from calendar import monthrange
    month,day=today.month,today.day
    code={1:'newyear',3:'spring',4:'spring',6:'summer',7:'summer',8:'summer',9:'autumn',10:'autumn',12:'yearend'}.get(month)
    if celebrations:
        if month==10 and day>=24:code='halloween'
        if month==12 and day<=23:code='advent'
        if month==12 and 24<=day<=26:code='christmas'
        if month in (3,4):
            # Gregorian Easter Sunday, Meeus/Jones/Butcher algorithm.
            y=today.year
            a=y%19
            b,c=divmod(y,100)
            d,e=divmod(b,4)
            f=(b+8)//25
            h=(19*a+b-d-(b-f+1)//3+15)%30
            i,k=divmod(c,4)
            n=(32+2*e+2*i-h-k)%7
            m=(a+11*h+22*n)//451
            mm,dd=divmod(h+n-7*m+114,31)
            easter=date(y,mm,dd+1)
            if easter-timedelta(days=6)<=today<=easter+timedelta(days=1):
                return {'id':'easter','end':(easter+timedelta(days=1)).isoformat()}
    if not code:return None
    last={'advent':23,'christmas':26}.get(code,monthrange(today.year,month)[1])
    return {'id':code,'end':today.replace(day=last).isoformat()}
