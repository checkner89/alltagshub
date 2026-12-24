"""The household's year in a few numbers, shown around New Year's Eve. Every year again.

Weeks of tasks are only kept for about twelve weeks. When one is cleared away, a small count stays:
how many tasks were done on which day, by whom, and the names of the recurring ones. Private tasks,
medicine, cycle, messages and finances are never part of it. Nobody is compared with anyone else:
the view holds the household together and the person who asks.
"""
from collections import Counter
from datetime import date,timedelta

from .planner import credited,preferences

KEEP_YEARS=3
MAX_NAMES=400
MIN_TASKS=10
TOP=3

def review_year(today):
    """In January the year that has just ended, otherwise the running one."""
    return today.year-1 if today.month==1 else today.year

def _counted(rows):
    seen=set()
    for row in rows:
        rid=row.get('id')
        if row.get('done') is not True or row.get('skipped') or row.get('private') or row.get('visibility') in ('private','confidential') or rid in seen: continue
        seen.add(rid)
        stamp=str(row.get('completed_at') or row.get('date') or '')[:10]
        try: day=date.fromisoformat(stamp).isoformat()
        except ValueError: continue
        yield row,day

def _add(years,row,day):
    year=years.setdefault(day[:4],{'days':{},'people':{}}); year['days'][day]=year['days'].get(day,0)+1
    person=year['people'].setdefault(str(credited(row) or ''),{'days':{},'tasks':{}}); person['days'][day]=person['days'].get(day,0)+1
    # A one-time task says nothing about a habit and would fill the list with single names.
    if row.get('one_time') or not row.get('task') or not str(row.get('name') or '').strip(): return
    name,count=person['tasks'].get(row['task'],('',0)); person['tasks'][row['task']]=[str(row['name'])[:200],count+1]

def archive_year(data,key):
    """Called once for a week, right before the planner clears it away."""
    tally=data.setdefault('year_tally',{'weeks':[],'years':{}})
    if key in tally['weeks']: return
    tally['weeks'].append(key)
    for row,day in _counted(data['weeks'].get(key,[])): _add(tally['years'],row,day)
    for year in sorted(tally['years'])[:-KEEP_YEARS]: del tally['years'][year]
    oldest=min(tally['years'],default=key[:4]); tally['weeks']=[w for w in sorted(tally['weeks']) if (date.fromisoformat(w)+timedelta(days=6)).isoformat()[:4]>=oldest]
    for year in tally['years'].values():
        for person in year['people'].values():
            if len(person['tasks'])>MAX_NAMES: person['tasks']=dict(sorted(person['tasks'].items(),key=lambda x:-x[1][1])[:MAX_NAMES])

def clean_year_tally(value):
    """Validate a tally from a backup."""
    def ok(good):
        if not good: raise ValueError('Invalid year tally')
    def stamp(v):
        ok(isinstance(v,str) and date.fromisoformat(v).isoformat()==v); return v
    def days(v,year):
        ok(isinstance(v,dict) and len(v)<=366)
        for d,n in v.items(): ok(stamp(d)[:4]==year and type(n) is int and 1<=n<=10000)
        return dict(v)
    ok(isinstance(value,dict) and set(value)=={'weeks','years'} and isinstance(value['weeks'],list) and len(value['weeks'])<=60*KEEP_YEARS and isinstance(value['years'],dict) and len(value['years'])<=KEEP_YEARS)
    weeks=[stamp(w) for w in value['weeks']]; ok(len(set(weeks))==len(weeks)); years={}
    for year,entry in value['years'].items():
        ok(isinstance(year,str) and len(year)==4 and year.isdigit() and isinstance(entry,dict) and set(entry)=={'days','people'} and isinstance(entry['people'],dict) and len(entry['people'])<=700)
        people={}
        for pid,person in entry['people'].items():
            ok(isinstance(pid,str) and len(pid)<=240 and isinstance(person,dict) and set(person)=={'days','tasks'} and isinstance(person['tasks'],dict) and len(person['tasks'])<=MAX_NAMES)
            tasks={}
            for tid,item in person['tasks'].items():
                ok(isinstance(tid,str) and 0<len(tid)<=240 and isinstance(item,list) and len(item)==2 and isinstance(item[0],str) and 0<len(item[0])<=200 and type(item[1]) is int and 1<=item[1]<=100000)
                tasks[tid]=list(item)
            people[pid]={'days':days(person['days'],year),'tasks':tasks}
        years[year]={'days':days(entry['days'],year),'people':people}
    return {'weeks':weeks,'years':years}

def _older_weeks(data,year,known):
    """Weeks cleared away before the tally existed: only counts per person are left of them."""
    for key,people in data.get('xp_archive',{}).items():
        last=(date.fromisoformat(key)+timedelta(days=6)).isoformat()
        if key in known or not key[:4]<=year<=last[:4]: continue
        for pid,value in people.items():
            dated=value.get('completion_days',{})
            for day,n in dated.items(): yield key,pid,day,n,True
            # Without a day, the week itself is precise enough for the month.
            rest=value.get('completed',0)-sum(dated.values())
            if rest>0: yield key,pid,key,rest,False

def _tasks(data,year,person):
    """Counts and habits of the year for the household (person None) or one person."""
    tally=data.get('year_tally',{}); weeks=data.get('weeks',{}); years={}
    for rows in weeks.values():
        for row,day in _counted(rows):
            if day[:4]==year: _add(years,row,day)
    sources=[x for x in (tally.get('years',{}).get(year),years.get(year)) if x]
    days,names,labels=Counter(),Counter(),{}
    for source in sources:
        for pid,entry in source['people'].items():
            if person is not None and pid!=person: continue
            days.update(entry['days'])
            for name,count in entry['tasks'].values():
                key=' '.join(name.casefold().split()); names[key]+=count; labels[key]=name
    months=[0]*12
    for day,n in days.items(): months[int(day[5:7])-1]+=n
    total=sum(days.values()); since=''; first=min(days,default='')
    for key,pid,day,n,exact in _older_weeks(data,year,{*tally.get('weeks',[]),*weeks}):
        if day[:4]!=year: continue
        since=max(since,(date.fromisoformat(key)+timedelta(days=7)).isoformat()); first=min(first or day,day)
        if person is not None and pid!=person: continue
        total+=n; months[int(day[5:7])-1]+=n
        if exact: days[day]+=n
    best=max(days.items(),key=lambda x:(x[1],x[0]),default=None)
    goals=sum(1 for m in data.get('missions',[]) if str(m.get('awarded_on') or '')[:4]==year and (person is None or person in m.get('participants',[]))) if preferences(data)['challenges_enabled'] else 0
    return {'total':total,'months':months,'best':{'date':best[0],'count':best[1]} if best and best[1]>1 else None,'first':first,'goals':goals,
            # Names are only known since this day when older weeks had already been cleared away.
            'since':since,'tasks':[{'name':labels[k],'count':n} for k,n in sorted(names.items(),key=lambda x:(-x[1],x[0]))[:TOP] if n>1]}

def _shared(row): return not row.get('private') and row.get('visibility') not in ('private','confidential')

def _kitchen(data,year,until):
    prefs=preferences(data); planned,titles,labels=set(),Counter(),{}
    if prefs['meals_enabled']:
        for meal in data.get('meals',[]):
            if not year<=meal.get('date','')<=until or not _shared(meal): continue
            title=str(meal.get('title') or '').strip(); planned.add(meal['date'])
            if title and meal.get('slot') in ('lunch','dinner'): key=title.casefold(); titles[key]+=1; labels[key]=title
    cooked=Counter()
    if prefs['recipes_enabled']:
        for recipe in data.get('recipes',[]):
            if _shared(recipe): cooked[recipe['title']]+=sum(year<=d<=until for d in recipe.get('cooked_dates',[]))
    cooked=+cooked; ranking=[(n,name) for name,n in cooked.items()] or [(n,labels[k]) for k,n in titles.items()]
    top=min(ranking,key=lambda x:(-x[0],x[1]),default=(0,''))
    return {'planned_days':len(planned),'cooked':sum(cooked.values()),'recipes':len(cooked),'top':{'name':top[1],'count':top[0]} if top[0]>1 else None} if planned or cooked else None

def _shopping(data,end):
    if not preferences(data)['shopping_enabled']: return None
    from .shopping_stats import shopping_stats
    stats=shopping_stats(data,end,12)
    if not stats['count']: return None
    store=max((x for x in stats['stores'] if x['name']),key=lambda x:x['count'],default=None); item=max(stats['items'],key=lambda x:x['count'],default=None)
    return {'count':stats['count'],'cents':stats['spent_cents'],'store':{'name':store['name'],'count':store['count']} if store and store['count']>1 else None,
            'item':{'name':item['name'],'count':item['count']} if item and item['count']>1 else None}

def _vehicles(data,year,until):
    if not preferences(data)['vehicles_enabled']: return None
    stops=cost=km=0; by={}
    for f in sorted(data.get('fuelings',[]),key=lambda f:(f['date'],f['odometer'])):
        if f['date']>until: continue
        before=by.get(f['vehicle'])
        if f['date']>=year:
            stops+=1; cost+=f['price_cents']
            if before is not None: km+=max(0,f['odometer']-before)
        by[f['vehicle']]=f['odometer']
    return {'stops':stops,'cents':cost,'km':km} if stops else None

def year_review(data,today,person='',*,household=False,shared=True):
    """`household` adds everybody's tasks together, `shared` adds kitchen, shopping and car."""
    number=review_year(today); year=str(number); end=min(today,date(number,12,31)); until=end.isoformat()
    known=bool(person) and any(p['id']==person for p in data.get('people',[]))
    result={'year':number,'until':until,'final':until==year+'-12-31','household':_tasks(data,year,None) if household else None,'personal':_tasks(data,year,person) if known else None,
            'kitchen':_kitchen(data,year,until) if shared else None,'shopping':_shopping(data,end) if shared else None,'vehicles':_vehicles(data,year,until) if shared else None}
    main=result['household'] or result['personal']
    # A handful of tasks is no year to look back on.
    result['ready']=bool(main and main['total']>=MIN_TASKS)
    return result
