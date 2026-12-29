"""The household's year in a few numbers, shown around New Year's Eve. Every year again.

Weeks of tasks are only kept for about twelve weeks. When one is cleared away, a small count stays:
how many tasks were done on which day, by whom, and the names of the recurring ones. Private tasks,
medicine, cycle, messages and finances are never part of it. Nobody is compared with anyone else:
the view holds the household together and the person who asks.
"""
from collections import Counter
from datetime import date,datetime,timedelta

from .planner import credited,preferences

KEEP_YEARS=3
MAX_NAMES=400
MIN_TASKS=10
TOP=3
# From here on a chapter has something to tell. Below that it only appears in a preview.
ENOUGH={'tasks':MIN_TASKS,'kitchen':5,'shopping':3,'ticked':10,'vehicles':2,'care':1,'bookings':3,'trips':1}
# An average per week needs a stretch of time that says something about a week.
WEEKLY_FROM=56
MAX_OPEN=500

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

def _counts(data,today):
    """What cannot be worked out later: ticked items, automatic restocks, and what was cleaned away since."""
    box=data.setdefault('year_counts',{'start':today.isoformat(),'open':{},'years':{}}); years=box['years']
    for year in sorted(years)[:-KEEP_YEARS]: del years[year]
    return box

def _year_counts(box,year): return box['years'].setdefault(year,{'ticked':0,'restocks':{},'care':{},'bookings':0})

def note_ticked(data,item,done,today):
    """One item counts once, however often it is ticked and taken back."""
    box=_counts(data,today); here={x['id'] for x in data.get('shopping',[])}; box['open']=known={k:v for k,v in box['open'].items() if k in here}
    if done and item['id'] not in known and len(known)<MAX_OPEN: known[item['id']]=str(today.year); _year_counts(box,str(today.year))['ticked']+=1
    elif not done and item['id'] in known:
        entry=box['years'].get(known.pop(item['id']))
        if entry: entry['ticked']=max(0,entry['ticked']-1)

def note_restock(data,item,today):
    """A stock that ran low wrote itself on the list. Something that belongs to one person counts without its name."""
    rows=_year_counts(_counts(data,today),str(today.year))['restocks']; name='' if item.get('owner') else str(item['name'])[:200]; key=' '.join(name.casefold().split())
    if key not in rows and len(rows)>=MAX_NAMES: name=key=''
    old=rows.get(key,['',0,''])
    if key and old[2]==today.isoformat(): return
    rows[key]=[name,old[1]+1,today.isoformat()]

def keep_care(data,history,today):
    """Finished maintenance whose entry is deleted or whose history grows too long still belongs to the year."""
    if not history: return
    box=_counts(data,today)
    for row in history:
        rows=_year_counts(box,row['completed_on'][:4])['care']; name=str(row.get('name') or '')[:200]; key=' '.join(name.casefold().split())
        if not key or key not in rows and len(rows)>=MAX_NAMES: continue
        rows[key]=[name,rows.get(key,['',0])[1]+1]
    _counts(data,today)

def keep_bookings(data,rows,today):
    """Bookings that took place are cleared away after a while, their number stays."""
    if not rows: return
    box=_counts(data,today)
    for row in rows: _year_counts(box,row['end'][:4])['bookings']+=1
    _counts(data,today)

def clean_year_counts(value):
    """Validate the counters from a backup."""
    def ok(good):
        if not good: raise ValueError('Invalid year counts')
    def stamp(v):
        ok(isinstance(v,str) and date.fromisoformat(v).isoformat()==v); return v
    def number(v): ok(type(v) is int and 0<=v<=1000000); return v
    def names(v,size):
        ok(isinstance(v,dict) and len(v)<=MAX_NAMES+1); out={}
        for k,x in v.items(): ok(isinstance(k,str) and len(k)<=240 and isinstance(x,list) and len(x)==size and isinstance(x[0],str) and len(x[0])<=200); out[k]=[x[0],number(x[1]),*([stamp(x[2])] if size==3 else [])]
        return out
    ok(isinstance(value,dict) and set(value)=={'start','open','years'} and isinstance(value['open'],dict) and len(value['open'])<=MAX_OPEN and isinstance(value['years'],dict) and len(value['years'])<=KEEP_YEARS)
    ok(all(isinstance(k,str) and len(k)<=100 and isinstance(v,str) and len(v)==4 and v.isdigit() for k,v in value['open'].items())); years={}
    for year,x in value['years'].items():
        ok(isinstance(year,str) and len(year)==4 and year.isdigit() and isinstance(x,dict) and set(x)=={'ticked','restocks','care','bookings'})
        years[year]={'ticked':number(x['ticked']),'restocks':names(x['restocks'],3),'care':names(x['care'],2),'bookings':number(x['bookings'])}
    return {'start':stamp(value['start']),'open':dict(value['open']),'years':years}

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

def _tasks(data,year,person,until):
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
    # The busiest week, by its Monday. Two weeks that are level are not a story.
    byweek=Counter()
    for day,n in days.items(): byweek[(date.fromisoformat(day)-timedelta(days=date.fromisoformat(day).weekday())).isoformat()]+=n
    front=byweek.most_common(2); week={'start':max(front[0][0],year+'-01-01'),'count':front[0][1]} if len(front)>1 and front[0][1]>front[1][1] and front[0][1]>1 else None
    detail=[]
    for month in range(1,13):
        here={int(d[8:]):n for d,n in days.items() if int(d[5:7])==month and n>0}; peak=max(here.values(),default=0)
        # The best day of a month, all of them when several are level, and how many days saw more than one task.
        detail.append({'peak':peak,'days':sorted(d for d,n in here.items() if n==peak) if peak>1 else [],'several':sum(n>1 for n in here.values())})
    span=(date.fromisoformat(until)-date.fromisoformat(first)).days+1 if first else 0
    ranked=sorted(names.items(),key=lambda x:(-x[1],x[0]))[:TOP]
    goals=sum(1 for m in data.get('missions',[]) if str(m.get('awarded_on') or '')[:4]==year and (person is None or person in m.get('participants',[]))) if preferences(data)['challenges_enabled'] else 0
    return {'total':total,'months':months,'detail':detail,'weekly':round(total*7/span) if span>=WEEKLY_FROM and total*7>=span else 0,'share':round(100*sum(n for _,n in ranked)/total) if total and not since and len(ranked)==TOP else 0,'best':{'date':best[0],'count':best[1]} if best and best[1]>1 else None,'week':week,'first':first,'goals':goals,
            # Names are only known since this day when older weeks had already been cleared away.
            'since':since,'tasks':[{'name':labels[k],'count':n} for k,n in ranked if n>1]}

def _shared(row): return not row.get('private') and row.get('visibility') not in ('private','confidential')

def _kitchen(data,year,until):
    prefs=preferences(data); planned,titles,labels=set(),Counter(),{}
    if prefs['meals_enabled']:
        for meal in data.get('meals',[]):
            if not year<=meal.get('date','')<=until or not _shared(meal): continue
            title=str(meal.get('title') or '').strip(); planned.add(meal['date'])
            if title and meal.get('slot') in ('lunch','dinner'): key=title.casefold(); titles[key]+=1; labels[key]=title
    cooked=Counter(); season=0
    if prefs['recipes_enabled']:
        for recipe in data.get('recipes',[]):
            if not _shared(recipe): continue
            on=[d for d in recipe.get('cooked_dates',[]) if year<=d<=until]; cooked[recipe['title']]+=len(on)
            season+=sum(int(d[5:7]) in (recipe.get('season_months') or ()) for d in on)
    cooked=+cooked; ranking=[(n,name) for name,n in cooked.items()] or [(n,labels[k]) for k,n in titles.items()]
    top=min(ranking,key=lambda x:(-x[0],x[1]),default=(0,''))
    # Two other dishes for the guess. One that is level with the first would make it a trick question.
    others=[name for _,name in sorted(((n,name) for n,name in ranking if n<top[0]),key=lambda x:(-x[0],x[1]))][:2]
    if len(others)<2 and prefs['recipes_enabled']: others+=sorted(x['title'] for x in data.get('recipes',[]) if _shared(x) and x['title'].casefold() not in {y[1].casefold() for y in ranking})[:2-len(others)]
    level=sum(n==top[0] for n,_ in ranking)>1
    return {'planned_days':len(planned),'cooked':sum(cooked.values()),'recipes':len(cooked),'season':season,'top':{'name':top[1],'count':top[0]} if top[0]>1 else None,'others':[] if level else others} if planned or cooked else None

def _since(box,year): return box['start'] if box.get('start','')[:4]==year and box['start'][5:]!='01-01' else ''

def _shopping(data,year,end):
    prefs=preferences(data)
    if not prefs['shopping_enabled']: return None
    from .shopping_stats import shopping_stats
    stats=shopping_stats(data,end,12); box=data.get('year_counts') or {}; entry=box.get('years',{}).get(year,{}); restocks=entry.get('restocks',{}) if prefs['pantry_enabled'] else {}
    ticked=entry.get('ticked',0); again=max((x for x in restocks.values() if x[0]),key=lambda x:(x[1],x[0]),default=None)
    if not stats['count'] and not ticked and not restocks: return None
    store=max((x for x in stats['stores'] if x['name']),key=lambda x:x['count'],default=None); item=max(stats['items'],key=lambda x:x['count'],default=None)
    return {'count':stats['count'],'cents':stats['spent_cents'],'store':{'name':store['name'],'count':store['count']} if store and store['count']>1 else None,
            'item':{'name':item['name'],'count':item['count']} if item and item['count']>1 else None,
            # Items are not purchases, and both counters only know what happened since they exist.
            'ticked':ticked,'restocks':sum(x[1] for x in restocks.values()),'restock':{'name':again[0],'count':again[1]} if again and again[1]>1 else None,'since':_since(box,year) if ticked or restocks else ''}

def _vehicles(data,year,until):
    """Every car on its own. The distance is only what lies between two readings of this very year."""
    if not preferences(data)['vehicles_enabled']: return None
    names={v['id']:v.get('name','') for v in data.get('vehicles',[])}; by={}
    points={v['id']:[(x['date'],x['odometer']) for x in v.get('readings',[]) if year<=x['date']<=until] for v in data.get('vehicles',[])}
    for f in sorted(data.get('fuelings',[]),key=lambda f:(f['date'],f['odometer'])):
        if year<=f['date']<=until: by.setdefault(f['vehicle'],[]).append(f)
    if not by: return None
    cars=[]
    for k,rows in by.items():
        seen=sorted([(f['date'],f['odometer']) for f in rows]+points.get(k,[]))
        cars.append({'name':names.get(k,''),'stops':len(rows),'cents':sum(f['price_cents'] for f in rows),'km':max(0,seen[-1][1]-seen[0][1]),'from':seen[0][0],'to':seen[-1][0]})
    cars.sort(key=lambda x:(-x['km'],-x['stops'],x['name']))
    services=sum(1 for s in data.get('vehicle_services',[]) if year<=str(s.get('last_date') or '')[:10]<=until)
    return {'stops':sum(c['stops'] for c in cars),'cents':sum(c['cents'] for c in cars),'km':sum(c['km'] for c in cars),'cars':cars[:6],'services':services}

def _care(data,year,until,clock):
    """Maintenance that was finished and bookings that took place. Nothing is guessed about what they saved."""
    prefs=preferences(data); box=data.get('year_counts') or {}; entry=box.get('years',{}).get(year,{}); rows={}; bookings=0
    if prefs['maintenance_enabled']:
        for name,n in entry.get('care',{}).values(): rows[' '.join(name.casefold().split())]=[name,n]
        for item in data.get('maintenance',[]):
            for done in item.get('history',[]):
                if not year<=done['completed_on']<=until: continue
                key=' '.join(done['name'].casefold().split()); rows[key]=[done['name'],rows.get(key,['',0])[1]+1]
    if prefs['booking_enabled']: bookings=entry.get('bookings',0)+sum(1 for x in (data.get('bookings') or {}).get('rows',[]) if x['end'][:4]==year and x['end']<=clock)
    if not rows and not bookings: return None
    top=sorted(rows.values(),key=lambda x:(-x[1],x[0].casefold()))
    return {'done':sum(n for _,n in top),'items':[{'name':name,'count':n} for name,n in top[:4]],'bookings':bookings}

def _trips(data,year,until):
    """Journeys that are over: their names and nights. Never the place, the money or who slept where."""
    if not preferences(data)['trips_enabled']: return None
    rows=[{'name':str(x.get('title') or ''),'nights':(date.fromisoformat(x['end'])-date.fromisoformat(x['start'])).days,'start':x['start']} for x in (data.get('trips') or {}).get('rows',[]) if x['end'][:4]==year and x['end']<=until]
    if not rows: return None
    rows.sort(key=lambda x:x['start']); return {'count':len(rows),'nights':sum(x['nights'] for x in rows),'items':[{'name':x['name'],'nights':x['nights']} for x in rows[:4]]}

def _strong(result):
    """The chapters that have enough to tell, each one for itself. A home that only cooks has a year as well."""
    main=result['household'] or result['personal'] or {}; k,s,v,c,j=(result[x] or {} for x in ('kitchen','shopping','vehicles','care','trips')); out=[]
    if main.get('total',0)>=ENOUGH['tasks']: out.append('tasks')
    if max(k.get('planned_days',0),k.get('cooked',0))>=ENOUGH['kitchen']: out.append('kitchen')
    if s.get('count',0)>=ENOUGH['shopping'] or s.get('ticked',0)>=ENOUGH['ticked']: out.append('shopping')
    if v.get('stops',0)>=ENOUGH['vehicles']: out.append('vehicles')
    if c.get('done',0)>=ENOUGH['care'] or c.get('bookings',0)>=ENOUGH['bookings']: out.append('care')
    if j.get('count',0)>=ENOUGH['trips']: out.append('trips')
    return out

def _view(data,number,today,person,household,shared,clock):
    year=str(number); end=min(today,date(number,12,31)); until=end.isoformat(); known=bool(person) and any(p['id']==person for p in data.get('people',[]))
    result={'year':number,'until':until,'final':today.year>number,'household':_tasks(data,year,None,until) if household else None,'personal':_tasks(data,year,person,until) if known else None,
            'kitchen':_kitchen(data,year,until) if shared else None,'shopping':_shopping(data,year,end) if shared else None,'vehicles':_vehicles(data,year,until) if shared else None,'care':_care(data,year,until,clock) if shared else None,'trips':_trips(data,year,until) if shared else None}
    result['ready']=bool(_strong(result)); main=result['household'] or result['personal'] or {}
    result['preview']=not result['ready'] and bool(main.get('total') or any(result[k] for k in ('kitchen','shopping','vehicles','care','trips')))
    return result

def year_review(data,today,person='',*,household=False,shared=True,year=None,now=None):
    """`household` adds everybody's tasks together, `shared` adds kitchen, shopping, car and upkeep.

    The year stays "so far" until it is really over, also on the last day. Older years stay readable as long as something is known about them."""
    newest=review_year(today)
    if year is not None and (type(year) is not int or not newest-KEEP_YEARS<year<=newest): raise ValueError('Ungültiges Jahr.')
    clock=(now or datetime(today.year,today.month,today.day,23,59)).strftime('%Y-%m-%dT%H:%M'); ask=lambda n:_view(data,n,today,person,household,shared,clock)
    # From February to November the last finished year is the one to look back on.
    result=ask(year or (newest if today.month in (1,12) else today.year-1))
    # The running year is only offered from December on, a finished one for as long as it is known.
    result['years']=[n for n in range(newest,newest-KEEP_YEARS,-1) if (n<today.year or today.month==12) and (result if n==result['year'] else ask(n))['ready']]
    return result
