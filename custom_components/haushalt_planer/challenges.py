"""Deterministic household XP, personal profiles and shared weekly challenges."""
from datetime import date,timedelta
from .planner import monday, preferences, completion_day
import re
from math import isqrt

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
    if earned or key in data.get('xp_archive',{}):
        data.setdefault('xp_archive',{})[key]=earned

def xp_basis(row,cfg):
    # Quarter-minutes avoid rounding individual bonuses before daily aggregation.
    if not cfg['xp_weighted']:return 20,False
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

def profile(weeks,person_id,step,growth=0):
    xp=completed=points=0
    history=[]
    for key in sorted(weeks):
        value=weeks[key].get(person_id)
        if not value:continue
        xp+=value['xp']
        completed+=value['completed']
        points+=value.get('earned_points',value['xp'])
        history.append({'week':key,'xp':value['xp'],'tasks':value['completed'],'level':level_progress(xp,step,growth)['level'],
                        'points':value.get('earned_points',value['xp'])})
    return {**level_progress(xp,step,growth),'completed':completed,'earned_points':points,'history':history[-52:]}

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
BADGE_KEYS=tuple('tasks_'+str(n) for n in TASK_MILESTONES)+('full_week','routine','cover','room','project','personal_goal','team_goal','mission')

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
    rooms=[]
    projects=[]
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
        grouped={}
        for row,_ in rows:
            for room in row.get('room_ids') or [row.get('room_id')]:
                if room:grouped.setdefault(room,[]).append(row)
        rooms.extend(group for group in grouped.values() if all(r.get('done') for r in group))
    if data.get('settings',{}).get('projects_enabled',True):
        # A project needs every scheduled task, including unscheduled catalog members.
        groups={}
        for tid,t in known.items():
            if t.get('project'):groups.setdefault(t['project'].casefold(),set()).add(tid)
        active={}
        for week,rows in retained.items():
            for r,_ in rows:
                if r.get('one_time') or week==monday(today).isoformat():active.setdefault(r.get('task'),[]).append(r)
        for group in groups.values():
            if all(active.get(tid) and all(r.get('done') for r in active[tid]) for tid in group):
                projects.append(group)
    done=summary['completed']
    dates=list(filter(None,(stamp(r) for r in own)))
    for week,entries in data.get('xp_archive',{}).items():
        if week in retained or week>monday(today).isoformat():continue
        value=entries.get(person,{})
        for day,count in value.get('completion_days',{}).items():
            if day<=today.isoformat():dates.extend([day]*count)
        for rid in value.get('routines',[]):
            if rid in known and known[rid].get('mode')!='once':runs.setdefault(rid,set()).add(week)
    dates.sort()
    for n,rarity in zip(TASK_MILESTONES,(0,0,1,1,2,3,3,4)):
        add('tasks_'+str(n),'tasks',rarity,done,n,dates[n-1] if len(dates)==done and done>=n else None)
    add('full_week','tasks',2,len(full),day=min(full,default=None))
    add('routine','tasks',2,max(map(len,runs.values()),default=0),4)
    add('cover','family',1,len(covered),day=min(filter(None,map(stamp,covered)),default=None))
    add('room','home',1,len(rooms),shared=True)
    if data.get('settings',{}).get('projects_enabled',True):add('project','home',2,len(projects),shared=True)
    add('personal_goal','tasks',1,int(goals[0]))
    add('team_goal','family',2,int(goals[1]),shared=True)
    add('mission','family',2,sum(m['status']=='completed' and m['shared'] for m in missions),shared=True)
    for mission in missions:
        if mission.get('badge') and mission['status'] in ('active','paused','completed') and re.fullmatch(r'[0-9a-f]{32}',mission['id']):
            add('mission_'+mission['id'],'family' if mission['shared'] else 'tasks',2,mission['current'],mission['target'],shared=mission['shared'])
            catalog[-1]['title']=mission['badge']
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
        personal_profile={'name':member.get('name',''),'badges_enabled':cfg['progress_badges'],**profile(weeks,person_id,step,growth)}
        options=data.get('progress_preferences',{}).get(person_id,{})
        personal_profile['options']={**{k:v for k,v in options.items() if k!='pauses'},'pause_week':current in options.get('pauses',[])}
        pauses=[{'start':week,'end':(date.fromisoformat(week)+timedelta(days=6)).isoformat()} for week in options.get('pauses',[])]
        if cfg['streak_enabled'] and cfg['progress_mode']!='minimal' and options.get('show_series',True):
            personal_profile['series']=weekly_series(weeks,today,options.get('weekly_target') or cfg['streak_target'],person_id,
                [*cfg['vacations'],*member.get('absences',[]),*pauses],options.get('grace',False))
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
        shared=level_progress(sum(v['xp'] for people in weeks.values() for v in people.values()),step,growth)
        if cfg['streak_enabled']:
            shared['series']=weekly_series(weeks,today,cfg['streak_target'],pauses=cfg['vacations'])
            if member:shared['routine_series']=routine_series(data,today,retained,pauses=cfg['vacations'])
    missions=mission_views(data,today,person_id,retained) if member and cfg['progress_missions'] and cfg['progress_mode']!='minimal' else []
    if personal_profile and not personal_profile['options'].get('participating',True):missions=[]
    if personal_profile and options.get('participating',True) and options.get('badges',True) and cfg['progress_badges'] and cfg['progress_mode']!='minimal':
        personal_profile['catalog']=activity_catalog(data,today,person_id,retained,personal_profile,
            (own['goal_met'],household['goal_met']),missions)
    if personal_profile and options.get('participating',True) and cfg['progress_mode']!='minimal':
        personal_profile['receipts']=activity_receipts(retained,person_id,cfg)
        personal_profile['icons']=[k for k,at in PROFILE_ICONS.items() if personal_profile['level']>=at]
    suggestion=None
    if personal_profile and options.get('participating',True) and options.get('seasonal') and cfg['progress_seasons'] and cfg['progress_missions'] and cfg['progress_mode']=='family':
        suggestion=seasonal_suggestion(today,options.get('celebrations',False))
    if shared is not None and member and cfg['progress_badges']:shared['badges']=household_badges(data,today,cfg)
    if signals is not None and shared and cfg['progress_ha']:
        # No personal state is ever published as an entity or event payload.
        for badge in (household_badges(data,today,cfg) if cfg['progress_badges'] else []):
            signals[('household_badge',badge['id'])]={('achievement_unlocked',int(bool(badge['date'])))}
        opts=data.get('progress_preferences',{})
        consent={p['id'] for p in people if opts.get(p['id'],{}).get('automation_events') and
                 opts[p['id']].get('participating',True)}
        for pid in consent:
            xp=sum(entries.get(pid,{}).get('xp',0) for entries in weeks.values())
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
    step=cfg['level_step']; growth=cfg['level_growth']
    cumulative=0
    levels={}
    for key,v in earned.items():
        cumulative+=v['personal_xp'] or 0
        levels[key]=level_progress(cumulative,step,growth)['level'] if personal else None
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
MISSION_MODULES={'shopping':'shopping_enabled','recipes':'recipes_enabled','menu':'meals_enabled','stock':'pantry_enabled','maintenance':'maintenance_enabled'}
MISSION_TYPES=('tasks','substitute','priority',*MISSION_MODULES)

def evidence_days(data,today,cfg):
    """Only shared, dated records. Never return names, IDs or quantities."""
    def visible(row):
        return not row.get('private') and row.get('visibility') not in ('private','confidential')
    stamp=today.isoformat()
    result={}
    if cfg['shopping_enabled']:
        result['shopping']=sorted({r['date'] for r in data.get('shopping_completed_lists',[]) if r['date']<=stamp})
    if cfg['recipes_enabled']:
        result['recipes']=[min(days) for r in data.get('recipes',[]) if visible(r)
            and (days:=[d for d in r.get('cooked_dates',[]) if d<=stamp])]
    if cfg['meals_enabled']:
        result['menu']=sorted({m['date'] for m in data.get('meals',[]) if visible(m) and m.get('date') and m['date']<=stamp})
    if cfg['pantry_enabled']:
        result['stock']=sorted({m['date'] for m in data.get('pantry_history',[]) if visible(m) and m.get('kind')=='consume' and m.get('date') and m['date']<=stamp})
    if cfg['maintenance_enabled']:
        result['maintenance']=[h['completed_on'] for m in data.get('maintenance',[]) if visible(m)
            for h in m.get('history',[]) if visible(h) and h.get('completed_on') and h['completed_on']<=stamp]
    return result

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
        if (rid in seen or not 0<=(end-start).days<=62 or type(target) is not int or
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
        if (not isinstance(pauses,list) or len(pauses)>63 or
            any(not isinstance(day,str) or not start<=date.fromisoformat(day)<=end for day in pauses)):
            raise ValueError('Invalid mission pause')
        archived=item.get('archived',0)
        if type(archived) is not int or not 0<=archived<=7000: raise ValueError('Invalid mission history')
        metric=item.get('metric','tasks')
        if metric not in MISSION_TYPES or (metric in MISSION_MODULES and (text('room',240) or archived)):
            raise ValueError('Invalid goal type')
        result.append(dict(metric=metric,badge=text('badge',60),id=rid,title=text('title',80,True),start=start.isoformat(),end=end.isoformat(),
                           room=text('room',240),reward=text('reward'),participants=list(participants),
                           status=status,target=target,accepted=list(accepted),pauses=list(pauses),archived=archived))
    return result

def mission_count(mission,rows,until=None):
    metric=mission.get('metric','tasks')
    if metric in MISSION_MODULES:return 0
    people=set(mission['participants'])
    room=mission['room']
    return sum(1 for row,_ in rows if row.get('person') in people and row.get('done') is True
               and (metric!='substitute' or row.get('assignment_reason')=='substitute')
               and (metric!='priority' or row.get('priority')=='high')
               and (day:=completion_day(row).isoformat())>=mission['start'] and day<=mission['end'] and (not until or day<=until) and day not in mission['pauses']
               and (not room or row.get('room_id')==room or room in (row.get('room_ids') or [])))

def mission_views(data,today,person,retained,only=None):
    views=[]
    evidence=None
    for item in ([only] if only else data.get('missions',[])):
        if person not in item['participants']:continue
        count=item['archived']+sum(mission_count(item,rows,today.isoformat()) for rows in retained.values())
        metric=item.get('metric','tasks')
        if metric in MISSION_MODULES:
            if evidence is None:evidence=evidence_days(data,today,preferences(data))
            if metric not in evidence:continue
            count=sum(item['start']<=d<=item['end'] and d not in item['pauses'] for d in evidence[metric])
        status=item['status']
        if status in ('declined','cancelled'):count=0
        if status=='proposed':
            count=0
            if person in item['accepted']:status='waiting'
        if status in ('active','paused') and count>=item['target']:status='completed'
        elif (status in MISSION_TRANSITIONS or status=='waiting') and today.isoformat()>item['end']:status='ended'
        views.append({k:item[k] for k in ('id','title','start','end','target','reward')}|
                     {'status':status,'current':count,'shared':len(item['participants'])>1,
                      'badge':item.get('badge',''),'metric':metric})
    return views

def weekly_suggestion(data,today,member,rows,missions,cfg,options):
    """Offer one achievable personal target, with no writes, network or AI."""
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
                             ('priority',[r for r in eligible if r.get('priority')=='high']),('tasks',eligible)]:
        if not selected or metric in busy:continue
        matched=[r for r,_ in rows if r.get('person')==member['id'] and r.get('done') and r['date']>=today.isoformat()
                 and (metric!='substitute' or r.get('assignment_reason')=='substitute')
                 and (metric!='priority' or r.get('priority')=='high')]
        return {'metric':metric,'start':today.isoformat(),'end':end,'target':min(1000,len(matched)+min(cap,len(selected)))}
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
        proposal=clean_missions([{**{k:payload.get(k,'') for k in ('title','start','end','room','target','reward')},
            'metric':payload.get('metric','tasks'),'badge':payload.get('badge',''),
            'id':uuid4().hex,'status':'active' if members==[person] else 'proposed','participants':members,'accepted':[person]}])[0]
        if person not in members or not set(members)<=known or (len(members)>1 and not admin): raise PermissionError()
        module=MISSION_MODULES.get(proposal['metric'])
        if module and not cfg[module]:raise PermissionError()
        if proposal['room'] and not any(r['id']==proposal['room'] for r in data.get('rooms',[])):raise ValueError('Unknown room')
        if proposal['start']<today.isoformat():raise ValueError('Invalid start')
        replace=payload.get('replace')
        if replace:
            previous=next((m for m in missions if m['id']==replace),None)
            if not previous or previous['participants']!=[person] or members!=[person]:raise PermissionError()
            rows={key:list(scored_rows(items,key)) for key,items in data.get('weeks',{}).items() if key<=monday(today).isoformat()}
            view=mission_views(data,today,person,rows,only=previous)
            if not view or view[0]['status'] not in ('active','paused'):raise ValueError('Mission not replaceable')
            previous['status']='cancelled'
        missions.append(proposal)
    else:
        item=next((m for m in missions if m['id']==payload.get('id')),None)
        if not item or person not in item['participants'] or (len(item['participants'])>1 and not admin and action not in ('accept','decline','cancel')):
            raise PermissionError()
        if action=='accept' and not data.get('progress_preferences',{}).get(person,{}).get('participating',True):raise PermissionError()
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
        out['weekly_target']=row.get('weekly_target',0)
        if type(out['weekly_target']) is not int or not 0<=out['weekly_target']<=100:raise ValueError('Invalid weekly target')
        for key in ('seasonal','celebrations','compare','grace','feedback','weekly_only','automation_events','suggestions','feedback_quiet'):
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
        if color not in ('none','sage','blue','gold','berry'):raise ValueError('Invalid frame')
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
    value={**current.get(person,{}),**{key:payload[key] for key in ('participating','badges','picture','show_series','frame','seasonal','celebrations','compare','grace','weekly_target','feedback','weekly_only','automation_events','suggestions','featured','icon','feedback_quiet','feedback_start','feedback_end') if key in payload}}
    week=monday(today).isoformat()
    if 'pause_week' in payload:
        if type(payload['pause_week']) is not bool:raise ValueError('Invalid pause')
        value['pauses']=[key for key in current.get(person,{}).get('pauses',[]) if key!=week]
        if payload['pause_week']:value['pauses'].append(week)
    checked=clean_progress_preferences({**current,person:value})
    if checked[person]['icon']!=current.get(person,{}).get('icon','photo') and checked[person]['icon']!='photo':
        summary=challenge_summary(data,today,person)
        if checked[person]['icon'] not in summary['profile'].get('icons',[]):raise PermissionError()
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
    if cfg['meals_enabled']:
        meals=[m for m in data.get('meals',[]) if m.get('date') and not m.get('private') and m.get('visibility') not in ('private','confidential')]
        planned={}
        for meal in meals:
            day=date.fromisoformat(meal['date'])
            planned.setdefault(monday(day),set()).add(day)
        full=[max(days).isoformat() for days in planned.values() if len(days)==7]
        record('menu',full)
        record('menus',full,4)
        record('leftover_plan',[m['date'] for m in meals if m.get('leftover_source_id')])
    if cfg['pantry_enabled']:
        record('pantry',evidence['stock'])
        record('pantry_week',evidence['stock'],7)
    if cfg['maintenance_enabled']:
        record('maintenance',evidence['maintenance'])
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
