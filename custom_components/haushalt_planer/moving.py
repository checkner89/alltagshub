"""Bring people, tasks, rewards, points and recipes over from another household app.

Pure helpers without HA imports. An administrator chooses the files in the browser; the storage of
another integration is never opened. Ids are derived from the app, so importing twice never creates
anything twice.
"""
import hashlib
import json
from calendar import monthrange
from copy import deepcopy
from datetime import date,datetime,timedelta

from .importers import add_recipes
from .planner import MAX_PEOPLE,MAX_TASKS,configure,preferences
from .recipes import clean_recipe
from .rewards import MAX_REWARDS

MAX_FILES=8
HUB=('chores','rewards','settings','recipes')
APPS={'kidschores':'KidsChores','choreops':'ChoreOps','family_hub':'Family Hub'}
WEEKDAYS=('mon','tue','wed','thu','fri','sat','sun')
EVERY_DAY=[0,1,2,3,4,5,6]
PARTS=('tasks','rewards','points','recipes')


def _app(name):
    """What a file name, a storage key or an integration's domain says about the origin."""
    name=str(name or '').lower()
    if 'family_hub' in name: return 'family_hub',next((k for k in HUB if 'family_hub_'+k in name),'')
    return next((x for x in ('kidschores','choreops') if x in name),''),''


def _content(file):
    """The entries of one chosen file: a copy of the app's own file or its downloaded diagnostics."""
    if not isinstance(file,dict): raise ValueError('Ungültige Auswahl.')
    value=file.get('data'); app,part=_app(file.get('key'))
    if not app: app,part=_app(file.get('name'))
    for _ in range(4):
        if not isinstance(value,dict): break
        if isinstance(value.get('chores'),dict) and any(isinstance(value.get(k),dict) for k in ('kids','users','parents')):
            return ('kidschores' if app=='kidschores' or app!='choreops' and 'users' not in value else 'choreops'),'data',value
        if isinstance(value.get('localPeople'),list): return 'family_hub','settings',value
        if isinstance(value.get('balances'),dict) or isinstance(value.get('catalog'),list): return 'family_hub','rewards',value
        if isinstance(value.get('recipes'),list) and 'tasks' not in value: return 'family_hub','recipes',value
        rows=[x for x in value.values() if isinstance(x,dict)]
        if app in ('','family_hub') and part in ('','chores') and rows and len(rows)==len(value) and all('title' in x for x in rows): return 'family_hub','chores',value
        if not isinstance(value.get('data'),dict): break
        value=value['data']
    # An empty list of the right app is fine, everything else is not one of these files.
    if app=='family_hub' and part and isinstance(value,dict): return app,part,value
    raise ValueError('In dieser Datei stehen keine Daten aus KidsChores, ChoreOps oder Family Hub.')


def read(files,names,tz,today):
    """The files an administrator chose in the import dialog. Nothing is opened on the server."""
    if not isinstance(files,list) or not files or len(files)>MAX_FILES: raise ValueError('Ungültige Auswahl.')
    raw={}; apps=set()
    for file in files:
        app,part,value=_content(file); apps.add(app)
        if len(apps)>1 or part in raw: raise ValueError('Bitte wähle nur Dateien aus einer App und einem Haushalt.')
        raw[part]=value
    app=apps.pop()
    result=family_hub({**raw,'data':raw.get('chores')},names,tz,today) if app=='family_hub' else chores_app(raw['data'],app,names,tz,today)
    result.update(id=app,app=APPS[app])
    result['stamp']=hashlib.sha256(json.dumps(result,sort_keys=True,default=str).encode()).hexdigest()
    return result


# Reading values

def _dict(value): return value if isinstance(value,dict) else {}
def _list(value): return value if isinstance(value,list) else []
def _rows(value): return [(str(k),v) for k,v in _dict(value).items() if isinstance(v,dict)]
def _text(value,limit): return ' '.join(value.split())[:limit].strip() if isinstance(value,str) else ''
def _long(value,limit): return value.strip()[:limit].strip() if isinstance(value,str) else ''

def _whole(value,low,high):
    if type(value) not in (int,float) or value!=value or abs(value)>1e9: return low
    return max(low,min(high,int(value+.5) if value>=0 else -int(.5-value)))

def _day(value,tz):
    if not isinstance(value,str) or not value: return None
    try:
        moment=datetime.fromisoformat(value.replace('Z','+00:00'))
        return (moment.astimezone(tz) if moment.tzinfo and tz else moment).date()
    except (ValueError,OverflowError): return None

def _weekdays(value):
    out=set()
    for x in _list(value):
        if type(x) is int and 0<=x<=6: out.add(x)
        elif isinstance(x,str) and x[:3].lower() in WEEKDAYS: out.add(WEEKDAYS.index(x[:3].lower()))
    return sorted(out)


# Rhythms. Everything becomes fields of an Alltagshub task.

def once(due,today): return {'planned':True,'mode':'once','due_date':max(due,today).isoformat()} if due else {'planned':False}
def daily(days): return {'planned':True,'mode':'daily','days':days or EVERY_DAY,'every':1}
def weekly(days,every,start): return {'planned':True,'mode':'weekly','days':days,'count':len(days),'every':max(1,min(52,every)),'start_date':start.isoformat()}

def monthly(day,every,unit='months'):
    return {'planned':True,'mode':'monthly','days':EVERY_DAY,'every':max(1,min(52,every)),'monthly_unit':unit,'monthday':31 if day.day==monthrange(day.year,day.month)[1] and day.day>=30 else day.day,'start_date':day.isoformat()}

def after(every,unit,start): return {'planned':True,'mode':'after','days':EVERY_DAY,'after_every':max(1,min(365,every)),'after_unit':unit,'start_date':start.isoformat()}

def interval(every,unit,due,days,today):
    """Every n days, weeks or months counted from a fixed date."""
    unit=str(unit or 'days').rstrip('s'); every=every if type(every) is int and every>0 else 1; due=due or today
    if unit in ('hour','minute'): return daily(days)
    if unit=='week': return weekly([due.weekday()],every,due)
    if unit in ('month','quarter','year'): return monthly(due,every,unit+'s')
    if every==1: return daily(days)
    if every%7==0 and every<=364: return weekly([due.weekday()],every//7,due)
    return {'planned':True,'mode':'daily','days':EVERY_DAY,'every':every,'start_date':max(due,today).isoformat()} if every<=52 else after(every,'days',max(due,today))


def chores_app(data,app,names,tz,today):
    """KidsChores and its successor ChoreOps share one structure; newer files renamed some keys."""
    data=_dict(data); people=[]; left={'done':0}; about=[]
    children=_rows(data.get('users')) or _rows(data.get('kids'))
    grown=[(k,v) for k,v in _rows(data.get('parents')) if k not in dict(children)]
    for key,row in children+grown:
        name=_text(row.get('name'),100)
        if name: people.append({'id':key,'name':name,'user':row.get('ha_user_id') if isinstance(row.get('ha_user_id'),str) else '',
            'points':_whole(row.get('points'),0,100000),'adult':(key,row) in grown or row.get('can_be_assigned') is False})
    known={x['id'] for x in people}; by_name={x['name'].casefold():x['id'] for x in reversed(people)}
    who=lambda row:list(dict.fromkeys(x if x in known else by_name[x.casefold()] for x in (_list(row.get('assigned_user_ids')) or _list(row.get('assigned_assignees')) or _list(row.get('assigned_kids'))) if isinstance(x,str) and (x in known or x.casefold() in by_name)))
    def rhythm(row,due,days):
        kind=row.get('recurring_frequency') or 'none'; start=due or today
        if kind=='none': return once(due,today)
        # Several times a day or every few hours becomes once a day.
        if kind=='daily_multi' or kind=='custom' and str(row.get('custom_interval_unit')).startswith('hour'): about.append(True)
        if kind in ('daily','daily_multi'): return daily(days)
        if kind in ('weekly','biweekly','custom_1_week'):
            day=start.weekday(); return weekly([day if not days or day in days else days[0]],2 if kind=='biweekly' else 1,start)
        if kind in ('monthly','custom_1_month'): return monthly(start,1)
        if kind in ('quarterly','custom_1_quarter'): return monthly(start,1,'quarters')
        if kind in ('yearly','custom_1_year'): return monthly(start,1,'years')
        if kind.startswith('custom_from_complete'):
            unit=str(row.get('custom_interval_unit') or 'days').rstrip('s'); every=row.get('custom_interval')
            return after(every if type(every) is int and every>0 else 1,unit+'s' if unit in ('day','week','month','quarter','year') else 'days',max(start,today))
        if kind=='custom': return interval(row.get('custom_interval'),row.get('custom_interval_unit'),due,days,today)
        about.append(True); return once(due,today)
    tasks=[]
    for key,row in _rows(data.get('chores')):
        name=_text(row.get('name'),100)
        if not name: continue
        if row.get('recurring_frequency') in (None,'','none') and row.get('state')=='approved': left['done']+=1; continue
        ids=who(row); criteria=str(row.get('completion_criteria') or ''); base={'name':name,'description':_long(row.get('description'),4000),
            'points':_whole(row.get('default_points'),0,1000),'review':row.get('auto_approve') is not True,'priority':'normal','minutes':0}
        share='rotation' if criteria.startswith('rotation') else 'pool' if criteria=='shared_first' else 'each'
        dues=_dict(row.get('per_assignee_due_dates')) or _dict(row.get('per_kid_due_dates')); own=_dict(row.get('per_assignee_applicable_days')) or _dict(row.get('per_kid_applicable_days'))
        if share!='each' and len(ids)>1:
            tasks.append({**base,'id':key,'people':ids,'share':share,'rhythm':rhythm(row,_day(row.get('due_date'),tz) or min((x for x in map(lambda v:_day(v,tz),dues.values()) if x),default=None),_weekdays(row.get('applicable_days')))}); continue
        if not ids: tasks.append({**base,'id':key,'people':[],'share':'pool','rhythm':rhythm(row,_day(row.get('due_date'),tz),_weekdays(row.get('applicable_days')))})
        for person in ids:
            tasks.append({**base,'id':key+':'+person,'people':[person],'share':'one','rhythm':rhythm(row,_day(dues.get(person),tz) or _day(row.get('due_date'),tz),_weekdays(own.get(person)) or _weekdays(row.get('applicable_days')))})
    rewards=[{'id':key,'title':_text(row.get('name'),120),'cost':_whole(row.get('cost'),1,100000),'people':[x for x in _list(row.get('assigned_user_ids')) if x in known]} for key,row in _rows(data.get('rewards')) if _text(row.get('name'),120)]
    return {'people':people,'tasks':tasks,'rewards':rewards,'recipes':[],'done':left['done'],'about':len(about)}


def family_hub(raw,names,tz,today):
    chores=[(k,v) for k,v in _rows(raw.get('data')) if not v.get('star_request')]; rewards=_dict(raw.get('rewards')); settings=_dict(raw.get('settings'))
    balances=_dict(rewards.get('balances')); locals_={x.get('id'):_text(x.get('name'),100) for x in _list(settings.get('localPeople')) if isinstance(x,dict)}
    ids=list(dict.fromkeys(x for x in [*locals_,*(v.get('assigned_to') for _,v in chores),*(p for _,v in chores for p in _list(v.get('rotation_group'))),*balances] if isinstance(x,str) and x and x!='chore_bin'))
    people=[{'id':x,'name':locals_.get(x) or _text(names.get(x),100),'user':'' if x in locals_ else x,'points':_whole(balances.get(x),0,100000),'adult':False} for x in ids if locals_.get(x) or _text(names.get(x),100)]
    known={x['id'] for x in people}; tasks=[]; done=about=0
    for key,row in chores:
        name=_text(row.get('title'),100); kind=row.get('recur_type')
        if not name: continue
        if not kind and row.get('status') in ('approved','expired'): done+=1; continue
        due=_day(row.get('due_date'),tz) or _day(row.get('available_at'),tz) if kind else _day(row.get('due_date'),tz)
        start=due or _day(row.get('recur_next_due'),tz) or today; days=_weekdays(row.get('recur_weekdays'))
        if kind=='weekdays' and days: rhythm=weekly(days,1,start)
        elif kind=='interval': rhythm=interval(row.get('recur_interval_days'),row.get('recur_interval_unit'),start,[],today)
        # "The second Tuesday" has no counterpart: the date of the next one is kept.
        elif kind=='monthly_nth': rhythm={**monthly(start,1),'monthly_flexible':True}; about+=1
        else: rhythm=once(due,today)
        mode=row.get('assignment_mode'); group=list(dict.fromkeys(x for x in _list(row.get('rotation_group')) if x in known)); person=row.get('assigned_to') if row.get('assigned_to') in known else ''
        if mode=='auto_rotation' and len(group)>1: who,share=group,'rotation'
        elif person and mode not in ('chore_bin','first_come_first_served'): who,share=[person],'one'
        else: who,share=group if len(group)>1 else [],'pool'
        tasks.append({'id':key,'name':name,'description':_long(row.get('notes'),4000),'points':_whole(row.get('star_value'),0,1000),'review':row.get('no_approval_required') is not True,
            'priority':'high' if row.get('important') is True else 'normal','minutes':_whole(row.get('estimate_minutes'),0,480),'people':who,'share':share,'rhythm':rhythm})
    offers=[{'id':str(x['id']),'title':_text(x.get('title'),120),'cost':_whole(x.get('cost_stars'),1,100000),'people':[y for y in _list(x.get('for_users')) if y in known]} for x in _list(rewards.get('catalog')) if isinstance(x,dict) and x.get('id') and _text(x.get('title'),120)]
    recipes=[]
    for x in _list(_dict(raw.get('recipes')).get('recipes')):
        if not isinstance(x,dict) or not _text(x.get('name'),160): continue
        link=_long(x.get('link'),2000); source=x.get('uid') or x.get('id') or x['name']
        try: recipes.append(['family_hub:'+str(source)[:200],clean_recipe({'title':_text(x['name'],160),'text':_long(x.get('description'),4000),'link':link if link.lower().startswith(('http://','https://')) else '','categories':[c for c in [_text(x.get('category'),100)] if c],'favorite':x.get('rating')=='up'})])
        except ValueError: continue
    return {'people':people,'tasks':tasks,'rewards':offers,'recipes':recipes,'done':done,'about':about}


# Matching with the household

def _id(source,*parts): return hashlib.sha256('\n'.join([source.split(':')[0],*parts]).encode()).hexdigest()[:32]
def _same(value): return ' '.join(str(value).split()).casefold()


def suggest(data,source,entities):
    """For everyone in the other app: the same person here, 'new' or 'skip'."""
    out={}; taken=set()
    for row in source['people']:
        entity=entities.get(row['user'],'')
        match=next((p for p in data['people'] if p['id'] not in taken and (p['id']==_id(source['id'],'person',row['id']) or entity and p.get('entity')==entity)),None) or next((p for p in data['people'] if p['id'] not in taken and _same(p['name'])==_same(row['name'])),None)
        if match: taken.add(match['id'])
        out[row['id']]=match['id'] if match else 'skip' if row['adult'] else 'new'
    return out


def _resolve(data,source,choices,entities):
    """Checked people choices as {id in the other app: id here}, plus the new people."""
    if not isinstance(choices,dict): raise ValueError('Ungültige Auswahl.')
    here={p['id'] for p in data['people']}; used={p.get('entity') for p in data['people']}; mapped={}; new=[]
    for row in source['people']:
        choice=choices.get(row['id'],'skip')
        if choice=='skip': continue
        if choice=='new':
            choice=_id(source['id'],'person',row['id'])
            if choice not in here:
                entity=entities.get(row['user'],''); entity='' if entity in used else entity; used.add(entity)
                new.append({'id':choice,'name':row['name'],'days':list(EVERY_DAY),'budget':0,'absences':[],'entity':entity})
        elif choice not in here: raise ValueError('Ungültige Auswahl.')
        if choice in mapped.values(): raise ValueError('Bitte jede Person nur einmal zuordnen.')
        mapped[row['id']]=choice
    return mapped,new


def _task(source,row,mapped,everyone):
    people=[mapped[x] for x in row['people'] if x in mapped]
    if row['people'] and not people: return None
    task={'id':_id(source['id'],'task',row['id']),'name':row['name'],'description':row['description'],'priority':row['priority'],'reward_points':row['points'],**row['rhythm']}
    if not task['planned']: return task
    task['minutes']=row['minutes'] or 10
    if row['review']: task['reviewer']='@admin'
    if len(people)==1: task['fixed']=people[0]
    else:
        task['allocation']=row['share'] if row['share']=='rotation' else 'pool'
        # A fixed group takes turns or picks: a shared skill keeps everyone else out.
        if people and set(people)!=everyone: task['group']=people
    return task


def _targets(source,row,mapped):
    """Who gets a reward: the people named in the other app, otherwise every child."""
    adults={x['id'] for x in source['people'] if x['adult']}
    return [mapped[x] for x in (row['people'] or [k for k in mapped if k not in adults]) if x in mapped]


def preview(data,source,entities):
    """What would come over, for the assistant. Nothing is changed."""
    names={x['id']:x['name'] for x in source['people']}; mapped=suggest(data,source,entities)
    ids={t['id'] for t in data['tasks']}; known={_same(t['name']) for t in data['tasks']}
    shop=data.get('reward_shop',{}); points={a['id'] for s in shop.values() for a in s.get('adjustments',[])}; prefs=preferences(data)
    recipes={r.get('mela_id') for r in data.get('recipes',[])}
    here={k:v for k,v in mapped.items() if v!='skip'}
    def has(person,row): return any(_same(x['title'])==_same(row['title']) for x in shop.get(person,{}).get('rewards',[]))
    return {'id':source['id'],'app':source['app'],'stamp':source['stamp'],'done':source['done'],'about':source['about'],
        'people':[{k:row[k] for k in ('id','name','points','adult')}|{'choice':mapped[row['id']],'moved':_id(source['id'],'points',row['id']) in points} for row in source['people']],
        'tasks':[{'id':row['id'],'name':row['name'],'who':row['people'],'people':[names[x] for x in row['people']],'share':row['share'],'points':row['points'],'task':row['rhythm'],
            'state':'moved' if _id(source['id'],'task',row['id']) in ids else 'known' if _same(row['name']) in known else 'new'} for row in source['tasks']],
        'rewards':[{'id':row['id'],'title':row['title'],'cost':row['cost'],'new':any(not has(person,row) for person in _targets(source,row,here))} for row in source['rewards']],
        'recipes':len(source['recipes']),'recipes_new':sum(x[0] not in recipes for x in source['recipes']),
        'switch_on':[k for k in ('challenges_enabled','rewards_enabled','recipes_enabled') if not prefs[k]]+(['progress_mode'] if prefs['progress_mode']=='minimal' else [])}


def move(data,source,payload,entities,today,actor,new_id,language='en'):
    """Apply a confirmed choice in one step. Existing entries are never changed or replaced."""
    if payload.get('stamp')!=source['stamp']: raise ValueError('Die andere App hat ihre Daten geändert. Bitte noch einmal prüfen.')
    parts=payload.get('parts'); skip=payload.get('skip_tasks',[])
    if not isinstance(parts,list) or any(x not in PARTS for x in parts) or not isinstance(skip,list) or any(not isinstance(x,str) for x in skip): raise ValueError('Ungültige Auswahl.')
    mapped,new=_resolve(data,source,payload.get('people'),entities); people=deepcopy(data['people'])+new
    if len(people)>MAX_PEOPLE: raise ValueError('Zu viele Personen.')
    report={'people':len(new),'tasks':0,'rewards':0,'points':0,'recipes':0}; tasks=[]
    if 'tasks' in parts:
        have={t['id'] for t in data['tasks']}
        for row in source['tasks']:
            if row['id'] in skip: continue
            task=_task(source,row,mapped,{p['id'] for p in people})
            if task is None or task['id'] in have: continue
            group=task.pop('group',None)
            if group:
                names=[p['name'] for p in people if p['id'] in group]; tag=('Gruppe ' if language=='de' else 'Group ')+', '.join(names); tag=tag.casefold()[:40].strip()
                members=[p for p in people if p['id'] in group]
                if all(tag in p.get('skills',[]) or len(p.get('skills',[]))<20 for p in members):
                    for p in members: p['skills']=sorted({*p.get('skills',[]),tag})
                    task['required_skills']=[tag]
            tasks.append(task)
    if len(data['tasks'])+len(tasks)>MAX_TASKS: raise ValueError('Zu viele Aufgaben.')
    if new or tasks: configure(data,people,data['tasks']+tasks,today)
    report['tasks']=len(tasks); settings=data.setdefault('settings',{}); shops=data.setdefault('reward_shop',{})
    if 'rewards' in parts:
        for row in source['rewards']:
            targets=_targets(source,row,mapped); group=_id(source['id'],'offer',row['id']); count=0
            for person in targets:
                shop=shops.setdefault(person,{'rewards':[],'redemptions':[]}); key=_id(source['id'],'reward',row['id'],person)
                if any(x['id']==key or _same(x['title'])==_same(row['title']) for x in shop['rewards']): continue
                if len(shop['rewards'])>=MAX_REWARDS: raise ValueError('Maximal 100 Belohnungen möglich.')
                shop['rewards'].append({'id':key,'title':row['title'],'cost':row['cost'],'managed':True,'approval_required':True,**({'catalog_group':group} if len(targets)>1 else {})}); count=1
            report['rewards']+=count
    if 'points' in parts:
        for row in source['people']:
            if row['id'] not in mapped or not row['points']: continue
            changes=shops.setdefault(mapped[row['id']],{'rewards':[],'redemptions':[]}).setdefault('adjustments',[]); key=_id(source['id'],'points',row['id'])
            if any(x['id']==key for x in changes) or len(changes)>=2000: continue
            changes.append({'id':key,'actor':actor,'reason':('Übernommen aus ' if language=='de' else 'Taken over from ')+source['app'],'amount':row['points'],'date':today.isoformat()}); report['points']+=1
    if report['rewards'] or report['points']:
        settings.update(challenges_enabled=True,rewards_enabled=True)
        if settings.get('progress_mode')=='minimal': settings['progress_mode']='motivation'
    if 'recipes' in parts and source['recipes']:
        report['recipes']=add_recipes(data,[tuple(x) for x in source['recipes']],new_id)['added']
        if report['recipes']: settings['recipes_enabled']=True
    return report
