"""Pure helpers that map Alltagshub data onto native Home Assistant concepts:
to-do lists, calendars, actions and events. No HA imports, so they stay testable."""
from datetime import date, timedelta
from .planner import edit_occurrence

SLOT_ORDER=('breakfast','lunch','dinner','snack')
SLOT_NAMES={'breakfast':('Frühstück','Breakfast'),'lunch':('Mittagessen','Lunch'),'dinner':('Abendessen','Dinner'),'snack':('Snack','Snack')}


def norm(value):
    return ' '.join(str(value or '').casefold().split())


def shopping_todo_items(data):
    """Every shopping item as a to-do entry; quantity stays visible in the summary."""
    lists={x.get('id'):x.get('name','') for x in data.get('shopping_lists',[]) if isinstance(x,dict)}
    out=[]
    for item in data.get('shopping',[]):
        if not isinstance(item,dict) or not item.get('id'): continue
        summary=item.get('name','')
        if item.get('quantity'): summary=f"{summary} ({item['quantity']})"
        parts=[x for x in (lists.get(item.get('list_id','')),item.get('note','')) if x]
        out.append({'uid':item['id'],'summary':summary,'done':bool(item.get('done')),'description':' · '.join(parts) or None})
    return out


def split_summary(summary):
    """'Milch (2 Liter)' -> ('Milch','2 Liter'); plain text stays a name."""
    text=str(summary or '').strip()
    if text.endswith(')') and ' (' in text:
        name,_,rest=text.rpartition(' (')
        if name.strip() and rest[:-1].strip(): return name.strip()[:120],rest[:-1].strip()[:60]
    return text[:120],''


def week_rows(data,today):
    """Rows of the current week that still count: not skipped."""
    key=(today-timedelta(days=today.weekday())).isoformat()
    return [r for r in data.get('weeks',{}).get(key,[]) if isinstance(r,dict) and not r.get('skipped') and not r.get('backlog_archived')]


def task_todo_items(data,today):
    """All rows of the current week; completed rows stay checked."""
    rows=list(week_rows(data,today))
    rows.sort(key=lambda r:(r.get('date',''),norm(r.get('name'))))
    out=[]
    for r in rows:
        person=r.get('person_name') or ''
        out.append({'uid':r['id'],'summary':r.get('name',''),'done':bool(r.get('done')),'due':r.get('date'),'description':person or None})
    return out


def move_todo_item(data,today,row,due):
    """Another day for one occurrence, within the rest of this week. The rhythm of the task stays."""
    if due==date.fromisoformat(row['date']): return
    week=today-timedelta(days=today.weekday())
    if not today<=due<week+timedelta(days=7): raise ValueError('Choose a day from today to Sunday. Set other dates in Alltagshub.')
    if row not in data.get('weeks',{}).get(week.isoformat(),[]): raise ValueError('Task not found.')
    try: edit_occurrence(data,week,today,{'action':'move','id':row['id'],'date':due.isoformat(),'single_occurrence':True})
    except ValueError as err: raise ValueError('This day does not work: the person is away or the task is already planned or done.') from err


def find_task_id(data, task_id):
    """Match an exact occurrence across retained weeks, including completed rows."""
    return next((r for rows in data.get('weeks', {}).values() for r in rows
                 if isinstance(r, dict) and r.get('id') == task_id and not r.get('skipped') and not r.get('backlog_archived')), None)


def find_open_row(data,today,task,person='',due_date=None,strict=False):
    """Exact ID first; strict titles match one open occurrence on the given day.
    Legacy title searches prefer today, then earlier, then later this week.
    """
    exact=find_task_id(data,task)
    if exact is not None:
        if exact.get('done') or (due_date and exact.get('date')!=due_date): return None
        if person and norm(exact.get('person_name'))!=norm(person) and exact.get('person')!=person: return None
        return exact
    wanted=norm(task)
    if not wanted: return None
    iso=today.isoformat()
    target=due_date or (iso if strict else None)
    source=week_rows(data,date.fromisoformat(target)) if target else week_rows(data,today)
    candidates=[r for r in source if norm(r.get('name'))==wanted and (strict or due_date or not r.get('done'))]
    if target:
        candidates=[r for r in candidates if r.get('date')==target]
    if person:
        who=norm(person)
        candidates=[r for r in candidates if norm(r.get('person_name'))==who or r.get('person')==person]
    if strict or due_date:
        return candidates[0] if len(candidates)==1 and not candidates[0].get('done') else None
    order=lambda r:(0 if r.get('date')==iso else 1 if r.get('date','')<iso else 2,r.get('date',''))
    return min(candidates,key=order) if candidates else None


def plan_events(data,start,end):
    """Household tasks as all-day events between start (inclusive) and end (exclusive)."""
    out=[]
    for rows in data.get('weeks',{}).values():
        for r in rows:
            if not isinstance(r,dict) or r.get('skipped') or r.get('backlog_archived'): continue
            try: day=date.fromisoformat(r.get('date',''))
            except (TypeError,ValueError): continue
            if not start<=day<end: continue
            who=r.get('person_name') or ''
            out.append({'uid':'task-'+r['id'],'start':day,'end':day+timedelta(days=1),'summary':r.get('name','')+(f' · {who}' if who else ''),'description':'✓' if r.get('done') else None})
    out.sort(key=lambda e:(e['start'],e['summary']))
    return out


def meal_events(data,start,end,german=True):
    out=[]
    for m in data.get('meals',[]):
        if not isinstance(m,dict): continue
        try: day=date.fromisoformat(m.get('date',''))
        except (TypeError,ValueError): continue
        if not start<=day<end: continue
        slot=SLOT_NAMES.get(m.get('slot'),('',''))[0 if german else 1]
        title=m.get('title') or m.get('recipe_title') or ''
        out.append({'uid':'meal-'+str(m.get('id','')),'start':day,'end':day+timedelta(days=1),'summary':(f'{slot}: ' if slot else '')+title,'order':SLOT_ORDER.index(m.get('slot')) if m.get('slot') in SLOT_ORDER else 9})
    out.sort(key=lambda e:(e['start'],e['order']))
    for e in out: e.pop('order',None)
    return out


def newly_completed(before,after):
    """Rows that turned done between two data snapshots, for HA events."""
    was={r['id'] for rows in before.get('weeks',{}).values() for r in rows if isinstance(r,dict) and r.get('done')}
    return [r for rows in after.get('weeks',{}).values() for r in rows if isinstance(r,dict) and r.get('done') and r.get('id') not in was]
