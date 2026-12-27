"""Timetables for school and university: a weekly grid per person with subjects, rotating weeks and changes for
single days, plus exams, homework and deadlines with a study plan, credits and grades.

Everything is part of the household data, so a household backup holds it. Each plan says who may
see it. A child sees its own plan, a shared display only plans that were released for it.

static/timetable-days.js works out a day in the same way. tests/fixtures/timetable-days.json holds
the cases both sides have to agree on.
"""
from copy import deepcopy
from datetime import date,datetime,timedelta
from uuid import uuid4
import re

MAX_PLANS=30
MAX_SLOTS=20
MAX_SUBJECTS=40
MAX_CELLS=600
MAX_CHANGES=300
MAX_WORK=300
MAX_STEPS=60
KEEP_DAYS=60
FREE_DAYS=120
SLOT_KINDS=('lesson','break')
CHANGE_KINDS=('cancelled','changed','free','event')
WHOLE_DAY=('free','event')
COLORS=('sage','ocean','sky','violet','rose','red','orange','amber','lime','teal','brown','slate')
AUDIENCES=('home','people')
TYPES=('school','study')
LESSON_TYPES=('','lecture','exercise','seminar','tutorial','lab','project','other')
WORK_KINDS=('exam','test','oral','talk','homework','deadline','parents','trip','project','other')
# School dates stand beside the lessons. They may last several days, and most of them need no name of their own.
DATES=('parents','trip','project','other')
IN_CALENDAR=('exam','test','oral','talk','deadline',*DATES)
REMIND_WHEN=('always','bring','changes')
SHOW=('times','rooms','teachers','breaks','family')
ACTIONS=('timetable_add','timetable_edit','timetable_delete','timetable_copy','timetable_grid','timetable_subject_save','timetable_subject_delete',
         'timetable_cells','timetable_fill','timetable_import','timetable_change','timetable_change_delete','timetable_work','timetable_work_delete','timetable_work_done','timetable_steps','timetable_family')
# What the family area calls it, and what it is called here.
FROM_FAMILY={'exam':'exam','homework':'homework','parent_meeting':'parents','school_event':'other'}
CHILD_ACTIONS=('timetable_change','timetable_change_delete','timetable_work','timetable_work_delete','timetable_work_done','timetable_steps')
IDENT=re.compile(r'^[A-Za-z0-9_-]{1,64}$')


def text(value,limit,required=False):
    if value is None: value=''
    if not isinstance(value,str) or len(value.strip())>limit or required and not value.strip(): raise ValueError('Bitte Text prüfen.')
    return value.strip()


def day(value,required=True):
    if not value and not required: return ''
    try: found=date.fromisoformat(value)
    except (TypeError,ValueError): raise ValueError('Ungültiges Datum.') from None
    if found.isoformat()!=value or not 2000<=found.year<=2200: raise ValueError('Ungültiges Datum.')
    return value


def clock(value,required=True):
    if not value and not required: return ''
    if not isinstance(value,str) or not re.fullmatch(r'(?:[01]\d|2[0-3]):[0-5]\d',value): raise ValueError('Ungültige Uhrzeit.')
    return value


def flag(value):
    if type(value) is not bool: raise ValueError('Ungültige Auswahl.')
    return value


def number(value,low,high):
    if type(value) is not int or not low<=value<=high: raise ValueError('Ungültige Zahl.')
    return value


def amount(value,high):
    """A grade, a weight or credits. None stands for nothing entered."""
    if value is None or value=='': return None
    if type(value) not in (int,float) or not 0<=value<=high: raise ValueError('Ungültige Zahl.')
    return round(value,2)


def web(value):
    """Only a plain https address may become a link."""
    value=text(value,500)
    if value and not re.fullmatch(r'https://[A-Za-z0-9.-]+(?::\d{1,5})?(?:[/?#][^\s<>"\'\\]*)?',value): raise ValueError('Bitte eine Adresse eingeben, die mit https:// beginnt.')
    return value


def one_of(value,allowed):
    if not isinstance(value,str) or value not in allowed: raise ValueError('Ungültige Auswahl.')
    return value


def rows(value,limit):
    if not isinstance(value,list) or len(value)>limit or any(not isinstance(x,dict) for x in value): raise ValueError('Zu viele Einträge.')
    return value


def ident(value):
    if not isinstance(value,str) or not IDENT.match(value): raise ValueError('Ungültige Kennung.')
    return value


def people_list(value,known=None):
    if not isinstance(value,list) or len(value)>100 or any(not isinstance(x,str) or not x or len(x)>100 for x in value) or len(set(value))!=len(value): raise ValueError('Ungültige Personenauswahl.')
    if known is not None and any(x not in known for x in value): raise ValueError('Person nicht gefunden.')
    return list(value)


def monday(value): return value-timedelta(days=value.weekday())
def plans(data): return data.setdefault('timetables',[])


def find(items,rid,label='Stundenplan'):
    found=next((x for x in items if x['id']==rid),None) if isinstance(rid,str) else None
    if found is None: raise ValueError(label+' nicht gefunden.')
    return found


# ---- checked fields -----------------------------------------------------------------------

def clean_remind(value,known=None):
    value=value if isinstance(value,dict) else {}
    return {'on':flag(value.get('on',False)),'time':clock(value.get('time','18:00')),'when':one_of(value.get('when','always'),REMIND_WHEN),
            'changes':flag(value.get('changes',False)),'work':flag(value.get('work',False)),'learn':flag(value.get('learn',False)),'learn_time':clock(value.get('learn_time','16:00')),'people':people_list(value.get('people',[]),known)}


def clean_plan(p,known=None):
    person=text(p.get('person',''),100)
    if known is not None and person and person not in known: raise ValueError('Person nicht gefunden.')
    start,end=day(p.get('start')),day(p.get('end',''),False)
    if end and end<start: raise ValueError('Das Ende liegt vor dem Beginn.')
    days=p.get('days',[0,1,2,3,4])
    if not isinstance(days,list) or not days or any(type(x) is not int or not 0<=x<=6 for x in days) or len(set(days))!=len(days): raise ValueError('Bitte Wochentage wählen.')
    show=p.get('show') if isinstance(p.get('show'),dict) else {}
    return {'type':one_of(p.get('type','school'),TYPES),'person':person,'name':text(p.get('name',''),60),'credits_goal':number(p.get('credits_goal',0),0,1000),'grades_shared':flag(p.get('grades_shared',False)),'start':start,'end':end,'days':sorted(days),
            'rotation':number(p.get('rotation',1),1,4),'anchor':monday(date.fromisoformat(day(p.get('anchor') or start))).isoformat(),
            'pause_school':flag(p.get('pause_school',True)),'pause_public':flag(p.get('pause_public',True)),
            'audience':one_of(p.get('audience','home'),AUDIENCES),'viewers':people_list(p.get('viewers',[]),known),
            # A plan for chosen people never reaches a shared screen or a calendar that every account can open.
            'wall':flag(p.get('wall',True)) and p.get('audience')!='people','calendar':flag(p.get('calendar',False)) and p.get('audience')!='people','self_edit':flag(p.get('self_edit',False)),
            'show':{k:flag(show.get(k,True)) for k in SHOW},'remind':clean_remind(p.get('remind'),known)}


def clean_grid(value):
    out=[]; seen=set()
    for x in rows(value,MAX_SLOTS):
        rid=ident(x.get('id') or uuid4().hex)
        if rid in seen: raise ValueError('Ungültige Kennung.')
        seen.add(rid); start,end=clock(x.get('start')),clock(x.get('end'))
        if end<=start: raise ValueError('Das Ende liegt vor dem Beginn.')
        out.append({'id':rid,'kind':one_of(x.get('kind','lesson'),SLOT_KINDS),'title':text(x.get('title',''),40),'start':start,'end':end})
    if not any(x['kind']=='lesson' for x in out): raise ValueError('Bitte mindestens eine Stunde anlegen.')
    out.sort(key=lambda x:(x['start'],x['end']))
    if any(b['start']<a['end'] for a,b in zip(out,out[1:])): raise ValueError('Die Zeiten überschneiden sich.')
    return out


def clean_subject(x):
    return {'name':text(x.get('name'),60,True),'short':text(x.get('short',''),8),'color':one_of(x.get('color','sage'),COLORS),
            'teacher':text(x.get('teacher',''),80),'room':text(x.get('room',''),40),'bring':text(x.get('bring',''),200),
            'link':web(x.get('link','')),'credits':amount(x.get('credits'),60),'grade':amount(x.get('grade'),100),'passed':flag(x.get('passed',False))}


def clean_step(x):
    return {'id':ident(x.get('id') or uuid4().hex),'date':day(x.get('date')),'text':text(x.get('text',''),120,True),'minutes':number(x.get('minutes',0),0,600),'done':flag(x.get('done',False))}


def clean_steps(value):
    out=[clean_step(x) for x in rows(value,MAX_STEPS)]
    if len({x['id'] for x in out})!=len(out): raise ValueError('Ungültige Kennung.')
    return sorted(out,key=lambda x:x['date'])


def clean_work(plan,x):
    """An exam, homework or a deadline. The study plan is saved on its own, so that ticking a step off cannot be lost."""
    out={'kind':one_of(x.get('kind'),WORK_KINDS),'subject':find(plan['subjects'],x['subject'],'Fach')['id'] if x.get('subject') else '','title':text(x.get('title',''),120),'date':day(x.get('date')),
         'start':clock(x.get('start',''),False),'end':clock(x.get('end',''),False),'room':text(x.get('room',''),40),'note':text(x.get('note',''),1000),'ahead':number(x.get('ahead',3),0,60),
         'grade':amount(x.get('grade'),100),'weight':amount(x.get('weight',1),100) or 1}
    if not out['subject'] and not out['title'] and out['kind'] not in DATES[:3]: raise ValueError('Bitte einen Namen eintragen.')
    out['until']=span_end(out['date'],x.get('until','')) if out['kind'] in DATES else ''
    if out['end'] and not out['until'] and out['end']<=out['start']: raise ValueError('Das Ende liegt vor dem Beginn.')
    return out


def span_end(start,until):
    """The last day of something that takes more than one. Empty for a single day."""
    until=day(until,False)
    if until and (until<start or (date.fromisoformat(until)-date.fromisoformat(start)).days>FREE_DAYS): raise ValueError('Ungültiger Zeitraum.')
    return '' if until==start else until


def last_day(x): return x.get('until') or x['date']


def clean_change(plan,x):
    kind=one_of(x.get('kind'),CHANGE_KINDS); start=day(x.get('date')); until=span_end(start,x.get('until','')) if kind in WHOLE_DAY else ''
    out={'date':start,'until':until,'kind':kind,'slot':'','subject':'','title':text(x.get('title',''),80),'room':text(x.get('room',''),40),
         'teacher':text(x.get('teacher',''),80),'note':text(x.get('note',''),200),'bring':text(x.get('bring',''),200),'start':'','end':''}
    if kind in WHOLE_DAY:
        if kind=='event':
            if not out['title']: raise ValueError('Bitte einen Namen eintragen.')
            out['start'],out['end']=clock(x.get('start',''),False),clock(x.get('end',''),False)
            if out['start'] and out['end'] and out['end']<=out['start']: raise ValueError('Das Ende liegt vor dem Beginn.')
        return out
    slot=find(plan['grid'],x.get('slot'),'Stunde')
    if slot['kind']!='lesson': raise ValueError('Stunde nicht gefunden.')
    out['slot']=slot['id']
    if x.get('subject'): out['subject']=find(plan['subjects'],x['subject'],'Fach')['id']
    if kind=='changed' and not any(out[k] for k in ('subject','title','room','teacher','note','bring')): raise ValueError('Bitte eintragen, was sich ändert.')
    return out


def clean_cell(plan,x):
    """One lesson of the usual week. week -1 means every week."""
    slot=find(plan['grid'],x.get('slot'),'Stunde')
    if slot['kind']!='lesson': raise ValueError('Stunde nicht gefunden.')
    start,end=clock(x.get('start',''),False),clock(x.get('end',''),False)
    if start and start>=(end or slot['end']) or end and end<=(start or slot['start']): raise ValueError('Das Ende liegt vor dem Beginn.')
    return {'week':number(x.get('week',-1),-1,plan['rotation']-1),'day':number(x.get('day'),0,6),'slot':slot['id'],'subject':find(plan['subjects'],x.get('subject'),'Fach')['id'],
            'room':text(x.get('room',''),40),'teacher':text(x.get('teacher',''),80),'note':text(x.get('note',''),200),'start':start,'end':end,'type':one_of(x.get('type',''),LESSON_TYPES)}


# ---- the usual week ------------------------------------------------------------------------

def same(a,b): return all(a[k]==b[k] for k in ('subject','room','teacher','note','start','end','type'))


def put_cell(plan,week,weekday,slot,cell):
    """Set or clear a lesson for one of the rotating weeks. Equal weeks are kept as a single entry."""
    here=[x for x in plan['cells'] if x['day']==weekday and x['slot']==slot]; rest=[x for x in plan['cells'] if x not in here]
    weeks={}
    for x in here:
        for n in range(plan['rotation']) if x['week']<0 else (x['week'],): weeks[n]=x
    for n in range(plan['rotation']) if week<0 else (week,):
        if cell: weeks[n]=cell
        else: weeks.pop(n,None)
    weeks={n:x for n,x in weeks.items() if n<plan['rotation']}; found=list(weeks.values())
    if found and len(found)==plan['rotation'] and all(same(found[0],x) for x in found): rest.append({**found[0],'week':-1})
    else: rest+=[{**x,'week':n} for n,x in sorted(weeks.items())]
    if len(rest)>MAX_CELLS: raise ValueError('Zu viele Einträge.')
    plan['cells']=rest


def week_of(plan,stamp): return (monday(stamp)-date.fromisoformat(plan['anchor'])).days//7%plan['rotation']


def free_on(stamp,entries): return next((x for x in entries or () if isinstance(x,dict) and str(x.get('start',''))<=stamp<str(x.get('end',''))),None)


def day_view(plan,when,free=None):
    """What happens on one day. free holds confirmed school holidays and public holidays with an exclusive end."""
    stamp=when.isoformat(); free=free or {}
    out={'date':stamp,'week':week_of(plan,when),'state':'none','title':'','note':'','items':[],'bring':[],'start':'','end':'','changed':False}
    if stamp<plan['start'] or plan['end'] and stamp>plan['end']: return {**out,'state':'outside'}
    whole=next((x for x in plan['changes'] if x['kind'] in WHOLE_DAY and x['date']<=stamp<=(x['until'] or x['date'])),None)
    if whole and whole['kind']=='event':
        return {**out,'state':'event','title':whole['title'],'note':whole['note'],'bring':[whole['bring']] if whole['bring'] else [],'start':whole['start'],'end':whole['end'],'changed':True}
    if whole: return {**out,'state':'free','title':whole['title'],'note':whole['note'],'changed':True}
    for key,rule in (('school','pause_school'),('public','pause_public')):
        found=free_on(stamp,free.get(key)) if plan[rule] else None
        if found: return {**out,'state':'holiday','title':str(found.get('summary',''))}
    subjects={x['id']:x for x in plan['subjects']}; changes={x['slot']:x for x in plan['changes'] if x['kind'] not in WHOLE_DAY and x['date']==stamp}
    cells={x['slot']:x for x in plan['cells'] if x['day']==when.weekday() and x['week'] in (-1,out['week'])} if when.weekday() in plan['days'] else {}
    for slot in plan['grid']:
        cell,change=cells.get(slot['id']),changes.get(slot['id'])
        if slot['kind']!='lesson' or not cell and (not change or change['kind']=='cancelled'): continue
        swapped=change if change and change['kind']=='changed' else None
        subject=subjects.get(swapped['subject'] if swapped and swapped['subject'] else cell['subject'] if cell else '') or {}
        # Who usually teaches here, and who stands in for them on this day.
        regular=cell['teacher'] or (subjects.get(cell['subject']) or {}).get('teacher','') if cell else ''; cover=swapped['teacher'] if swapped and swapped['teacher']!=regular else ''
        usual=cell if cell and not (swapped and swapped['subject'] and swapped['subject']!=cell['subject']) else None
        row={'slot':slot['id'],'start':cell and cell['start'] or slot['start'],'end':cell and cell['end'] or slot['end'],
             'subject':subject.get('id',''),'name':swapped and swapped['title'] or subject.get('name',''),'short':'' if swapped and swapped['title'] else subject.get('short',''),'color':subject.get('color','slate'),
             'room':swapped and swapped['room'] or usual and usual['room'] or subject.get('room',''),'teacher':swapped and swapped['teacher'] or usual and usual['teacher'] or subject.get('teacher',''),'cover':cover,'instead':regular if cover else '',
             'note':change['note'] if change and change['note'] else usual and usual['note'] or '','bring':swapped and swapped['bring'] or subject.get('bring',''),
             'type':usual['type'] if usual else '','link':'' if swapped and swapped['title'] else subject.get('link',''),'state':'cancelled' if change and change['kind']=='cancelled' else 'changed' if swapped else ''}
        out['items'].append(row); out['changed']|=bool(change)
    active=[x for x in out['items'] if x['state']!='cancelled']
    if active: out.update(state='school',start=min(x['start'] for x in active),end=max(x['end'] for x in active),bring=list(dict.fromkeys(x['bring'] for x in active if x['bring'])))
    elif out['items']: out['state']='free'
    return out


# ---- who sees what -------------------------------------------------------------------------

def may_see(plan,person,user=''): return plan['audience']=='home' or bool(user and plan['by']==user) or bool(person and (person==plan['person'] or person in plan['viewers']))


def sees_grades(plan,person,user=''): return plan['grades_shared'] or bool(user and plan['by']==user) or bool(person and person==plan['person'])


def without_grades(row):
    row['subjects']=[{**x,'grade':None,'passed':False} for x in row['subjects']]; row['work']=[{**x,'grade':None} for x in row['work']]; return row


def plan_view(plan,grades=True):
    row={**{k:deepcopy(v) for k,v in plan.items() if k not in ('sent','by')},'grades':grades}
    return row if grades else without_grades(row)


def timetable_view(data,person='',user=''): return [plan_view(x,sees_grades(x,person,user)) for x in data.get('timetables',[]) if may_see(x,person,user)]


def child_view(data,today,person=''):
    """A child gets its own plans, a shared display those released for it. Nobody's settings, only what is on."""
    out=[]
    for plan in data.get('timetables',[]):
        if person and plan['person']!=person or not person and not plan['wall']: continue
        if plan['end'] and plan['end']<today.isoformat(): continue
        row={k:deepcopy(plan[k]) for k in ('id','type','person','name','start','end','days','rotation','anchor','pause_school','pause_public','show','wall','grid','subjects','cells','changes','work')}
        # A shared screen never carries a grade. The child sees its own.
        if not person: row=without_grades(row)
        out.append({**row,'grades':bool(person),'person_name':next((x['name'] for x in data.get('people',[]) if x['id']==plan['person']),''),**({'self_edit':True} if person and plan['self_edit'] else {})})
    return out


# ---- changes ---------------------------------------------------------------------------------

def prune(plan,today):
    edge=(today-timedelta(days=KEEP_DAYS)).isoformat()
    plan['changes']=[x for x in plan['changes'] if last_day(x)>=edge]
    plan['sent']={k:v for k,v in plan['sent'].items() if v>=edge}
    # What counts for a grade stays for as long as the plan does. Finished homework does not.
    plan['work']=[x for x in plan['work'] if last_day(x)>=edge or x['grade'] is not None or x['kind'] not in ('homework',*DATES)]


def put_change(plan,old,fields,person):
    """A lesson has one state per day, so a new entry takes the place of the earlier one."""
    plan['changes']=[x for x in plan['changes'] if x is not old and not (fields['slot'] and x['slot']==fields['slot'] and x['date']==fields['date'])]
    if len(plan['changes'])>=MAX_CHANGES: raise ValueError('Zu viele Einträge.')
    plan['changes'].append({'id':old['id'] if old else uuid4().hex,'group':'',**fields,'told':not plan['remind']['changes'],'by':person})


def fresh(fields,user): return {'id':uuid4().hex,'version':1,'by':user,**fields,'grid':[],'subjects':[],'cells':[],'changes':[],'work':[],'sent':{}}


def fill(plan,p):
    """Subjects and lessons in one go, by name. Used for pasted tables and lessons from the family area."""
    names={x['name'].casefold():x for x in plan['subjects']}
    for x in rows(p.get('subjects',[]),MAX_SUBJECTS):
        fields=clean_subject(x)
        if fields['name'].casefold() in names: continue
        if len(plan['subjects'])>=MAX_SUBJECTS: raise ValueError('Zu viele Fächer.')
        row={'id':uuid4().hex,**fields}; plan['subjects'].append(row); names[fields['name'].casefold()]=row
    for x in rows(p.get('cells',[]),MAX_CELLS):
        subject=names.get(text(x.get('name'),60,True).casefold())
        if not subject: raise ValueError('Fach nicht gefunden.')
        cell=clean_cell(plan,{**x,'subject':subject['id']}); put_cell(plan,cell['week'],cell['day'],cell['slot'],cell)


def times_for(found):
    """A grid from lessons with times of their own. Overlapping times share a row and keep their own clock time."""
    times=[]
    for start,end in sorted({(x['start'],x['end']) for x in found}):
        if not times or start>=times[-1][1]: times.append((start,end))
    if not times or len(times)>MAX_SLOTS: raise ValueError('Zu viele Einträge.' if times else 'Bitte mindestens eine Stunde anlegen.')
    return [{'id':uuid4().hex,'kind':'lesson','title':'','start':a,'end':b} for a,b in times]


def first_grid():
    """The usual school morning, for a plan that starts without lessons. The page offers the same times."""
    return [{'id':uuid4().hex,'kind':'lesson','title':'','start':a,'end':b} for a,b in (('08:00','08:45'),('08:50','09:35'),('09:55','10:40'),('10:45','11:30'),('11:40','12:25'),('12:30','13:15'))]


def in_grid(grid,x):
    slot=next((s for s in reversed(grid) if s['start']<=x['start']),grid[0]); own={} if (slot['start'],slot['end'])==(x['start'],x['end']) else {'start':x['start'],'end':x['end']}
    return {**{k:x[k] for k in ('name','room','teacher','note','type') if k in x},'week':x.get('week',-1),'day':x['day'],'slot':slot['id'],**own}


def bring_in(plan,p,person,user):
    """Lessons from a calendar file. They take the place of the usual week, subjects that exist already are kept."""
    found=rows(p.get('events'),MAX_CELLS)
    for x in found:
        if clock(x.get('end'))<=clock(x.get('start')): raise ValueError('Das Ende liegt vor dem Beginn.')
        text(x.get('name'),60,True); number(x.get('day'),0,6)
    if found:
        plan['rotation']=number(p.get('rotation',1),1,4); plan['anchor']=monday(date.fromisoformat(day(p.get('anchor') or plan['anchor']))).isoformat()
        plan['grid']=times_for(found); plan['cells']=[]; plan['changes']=[x for x in plan['changes'] if x['kind'] in WHOLE_DAY]; plan['days']=sorted({*plan['days'],*(x['day'] for x in found)})
    fill(plan,{'subjects':p.get('subjects',[]),'cells':[in_grid(plan['grid'],x) for x in found]})
    names={x['name'].casefold():x['id'] for x in plan['subjects']}
    for x in rows(p.get('work',[]),MAX_WORK):
        fields=clean_work(plan,{**x,'subject':names.get(str(x.get('subject') or '').casefold(),''),'grade':None})
        if any((y['date'],y['title'],y['subject'])==(fields['date'],fields['title'],fields['subject']) for y in plan['work']): continue
        if len(plan['work'])>=MAX_WORK: raise ValueError('Zu viele Einträge.')
        plan['work'].append({'id':uuid4().hex,**fields,'done':False,'steps':[]})


def change_timetables(data,p,now,*,user='',person='',people=(),child=False):
    """One validated change. The caller holds the storage lock."""
    action=p.get('action'); today=now.date()
    if child and action not in CHILD_ACTIONS: raise ValueError('Ungültige Aktion.')
    def room():
        if len(plans(data))>=MAX_PLANS: raise ValueError('Zu viele Stundenpläne.')
    if action=='timetable_add':
        room(); plan=fresh(clean_plan(p,people),user); plan['grid']=clean_grid(p.get('grid')); fill(plan,p); plans(data).append(plan); return plan['id']
    plan=find(plans(data),p.get('id'))
    if not may_see(plan,person,user) or child and (not person or plan['person']!=person or not plan['self_edit'] and action!='timetable_work_done'): raise ValueError('Stundenplan nicht gefunden.')
    # A restored plan has no owner. For a child the first adult who works on it looks after its grades again.
    if not plan['by'] and not child and (plan['type']=='school' or not plan['person']): plan['by']=user
    grades=sees_grades(plan,person,user)
    if action=='timetable_edit':
        if p.get('version')!=plan['version']: raise ValueError('Der Stundenplan wurde geändert. Bitte neu laden.')
        # People who left the household may still be listed. Only a new choice has to exist.
        known={*people,plan['person'],*plan['viewers'],*plan['remind']['people']}
        fields=clean_plan({**plan,**{k:v for k,v in p.items() if k in plan}},known)
        if fields['grades_shared'] and not grades: raise ValueError('Ungültige Auswahl.')
        plan.update(fields)
        plan['cells']=[x for x in plan['cells'] if x['week']<plan['rotation']]
        for weekday,slot in {(x['day'],x['slot']) for x in plan['cells']}: put_cell(plan,0,weekday,slot,next((x for x in plan['cells'] if x['day']==weekday and x['slot']==slot and x['week'] in (-1,0)),None))
    elif action=='timetable_delete':
        if p.get('confirmation')!='DELETE_TIMETABLE': raise ValueError('Bestätigung fehlt.')
        data['timetables']=[x for x in plans(data) if x is not plan]; return plan['id']
    elif action=='timetable_copy':
        room(); fields=clean_plan({**plan,**{k:p[k] for k in ('person','name','start','end','anchor') if k in p},'grades_shared':False},{*people,plan['person'],*plan['viewers'],*plan['remind']['people']})
        copy={**fresh(fields,user),**{k:deepcopy(plan[k]) for k in ('grid','subjects','cells')}}; copy['subjects']=[{**x,'grade':None,'passed':False} for x in copy['subjects']]; plans(data).append(copy); return copy['id']
    elif action=='timetable_grid':
        plan['grid']=clean_grid(p.get('grid')); keep={x['id'] for x in plan['grid'] if x['kind']=='lesson'}
        plan['cells']=[x for x in plan['cells'] if x['slot'] in keep]; plan['changes']=[x for x in plan['changes'] if x['kind'] in WHOLE_DAY or x['slot'] in keep]
        for x in plan['cells']:
            slot=find(plan['grid'],x['slot'])
            if x['start'] and x['start']>=(x['end'] or slot['end']) or x['end'] and x['end']<=(x['start'] or slot['start']): x['start']=x['end']=''
    elif action=='timetable_subject_save':
        fields=clean_subject(p.get('subject') if isinstance(p.get('subject'),dict) else {}); rid=p.get('subject_id')
        if any(x['name'].casefold()==fields['name'].casefold() and x['id']!=rid for x in plan['subjects']): raise ValueError('Dieses Fach gibt es schon.')
        if rid:
            old=find(plan['subjects'],rid,'Fach')
            if not grades: fields.update({k:old[k] for k in ('grade','passed')})
            old.update(fields)
        elif len(plan['subjects'])>=MAX_SUBJECTS: raise ValueError('Zu viele Fächer.')
        else: plan['subjects'].append({'id':uuid4().hex,**fields})
    elif action=='timetable_subject_delete':
        old=find(plan['subjects'],p.get('subject_id'),'Fach'); gone,name=old['id'],old['name']; plan['subjects']=[x for x in plan['subjects'] if x['id']!=gone]
        plan['cells']=[x for x in plan['cells'] if x['subject']!=gone]; plan['changes']=[x for x in plan['changes'] if x['subject']!=gone]
        for x in plan['work']:
            if x['subject']==gone: x.update(subject='',title=x['title'] or name)
    elif action=='timetable_cells':
        for x in rows(p.get('cells'),MAX_CELLS):
            if x.get('clear') is True: put_cell(plan,number(x.get('week',-1),-1,plan['rotation']-1),number(x.get('day'),0,6),find(plan['grid'],x.get('slot'),'Stunde')['id'],None)
            else: cell=clean_cell(plan,x); put_cell(plan,cell['week'],cell['day'],cell['slot'],cell)
    elif action=='timetable_fill':
        if p.get('replace') is True: plan['cells']=[]
        fill(plan,p)
    elif action=='timetable_change':
        fields=clean_change(plan,p.get('change') if isinstance(p.get('change'),dict) else {}); rid=p.get('change_id')
        if last_day(fields)<(today-timedelta(days=KEEP_DAYS)).isoformat(): raise ValueError('Das Datum liegt zu weit zurück.')
        old=find(plan['changes'],rid,'Eintrag') if rid else None
        if not child and fields['kind'] in WHOLE_DAY and p.get('plans') is not None:
            # One day off for several children: every plan gets its own entry, a common mark keeps them together.
            chosen=people_list(p['plans'],{x['id'] for x in plans(data) if may_see(x,person,user)}); group=old and old.get('group') or uuid4().hex
            if plan['id'] not in chosen: raise ValueError('Ungültige Auswahl.')
            fields['group']=group if len(chosen)>1 else ''
            for other in plans(data):
                if other is plan or not may_see(other,person,user): continue
                known=next((x for x in other['changes'] if x.get('group')==group),None)
                if other['id'] in chosen: put_change(other,known,fields,person)
                elif known: other['changes'].remove(known)
                else: continue
                other['version']+=1; prune(other,today)
        put_change(plan,old,fields,person)
    elif action=='timetable_import': bring_in(plan,p,person,user)
    elif action=='timetable_work':
        fields=clean_work(plan,p.get('work') if isinstance(p.get('work'),dict) else {}); rid=p.get('work_id'); old=find(plan['work'],rid,'Eintrag') if rid else None
        if child or not grades: fields.update({k:old[k] for k in ('grade','weight')} if old else {'grade':None,'weight':1})
        if old: old.update(fields)
        elif len(plan['work'])>=MAX_WORK: raise ValueError('Zu viele Einträge.')
        else: plan['work'].append({'id':uuid4().hex,**fields,'done':False,'steps':[]})
    elif action=='timetable_work_delete':
        entry=find(plan['work'],p.get('work_id'),'Eintrag')
        if child and entry['grade'] is not None: raise ValueError('Ungültige Aktion.')
        plan['work'].remove(entry)
    elif action=='timetable_work_done':
        entry=find(plan['work'],p.get('work_id'),'Eintrag'); (find(entry['steps'],p['step_id'],'Eintrag') if p.get('step_id') else entry)['done']=flag(p.get('done'))
    elif action=='timetable_steps':
        entry=find(plan['work'],p.get('work_id'),'Eintrag'); steps=clean_steps(p.get('steps')); known={x['id']:x['done'] for x in entry['steps']}
        # Somebody may have ticked a step off while the plan was open elsewhere.
        entry['steps']=[{**x,'done':known.get(x['id'],x['done'])} for x in steps]
    elif action=='timetable_change_delete':
        entry=find(plan['changes'],p.get('change_id'),'Eintrag'); plan['changes'].remove(entry)
        if not child and p.get('all') is True and entry.get('group'):
            for other in plans(data):
                if other is plan or not may_see(other,person,user) or not any(x.get('group')==entry['group'] for x in other['changes']): continue
                other['changes']=[x for x in other['changes'] if x.get('group')!=entry['group']]; other['version']+=1
    else: raise ValueError('Ungültige Aktion.')
    plan['version']+=1; prune(plan,today); return plan['id']


def from_family(data,record,now,*,user,person,people,zone):
    """A plan made from the school entries of one private child profile: lessons that repeat, and tests, homework and
    school dates that are still ahead. The private entries stay as they are, and notes and grades stay private."""
    lessons=[x for x in record.get('events',{}).values() if x.get('kind')=='lesson' and x.get('repeat') in ('daily','weekly','biweekly')]
    ahead=[]
    for x in record.get('events',{}).values():
        kind=FROM_FAMILY.get(x.get('kind'))
        if not kind or x.get('done') or x.get('repeat') not in (None,'','none'): continue
        begin=datetime.fromisoformat(x['start']).astimezone(zone); stop=datetime.fromisoformat(x['end']).astimezone(zone) if x.get('end') else None
        if begin.date()>=now.date(): ahead.append((x,kind,begin,stop))
    found=[]
    for x in lessons:
        begin,stop=datetime.fromisoformat(x['start']).astimezone(zone),datetime.fromisoformat(x['end']).astimezone(zone)
        if stop.date()!=begin.date() or stop<=begin: continue
        found.append((x,begin,stop))
    if not found and not ahead: raise ValueError('Dort steht nichts, was hierher passt.')
    grid=times_for([{'start':b.strftime('%H:%M'),'end':e.strftime('%H:%M')} for _,b,e in found]) if found else first_grid()
    rotation=2 if any(x['repeat']=='biweekly' for x,_,_ in found) else 1; anchor=monday(now.date()); subjects={}; cells=[]
    for x,begin,stop in found:
        name=(x.get('subject') or x.get('title') or '').strip()[:60]; start,end=begin.strftime('%H:%M'),stop.strftime('%H:%M')
        if not name: continue
        subjects.setdefault(name.casefold(),{'name':name,'color':COLORS[len(subjects)%len(COLORS)]})
        week=(monday(begin.date())-anchor).days//7%2 if x['repeat']=='biweekly' else -1
        for weekday in range(5) if x['repeat']=='daily' else (begin.weekday(),): cells.append(in_grid(grid,{'name':name,'week':week,'day':weekday,'start':start,'end':end}))
    for x,*_ in ahead:
        name=(x.get('subject') or '').strip()[:60]
        if name: subjects.setdefault(name.casefold(),{'name':name,'color':COLORS[len(subjects)%len(COLORS)]})
    if len(subjects)>MAX_SUBJECTS: raise ValueError('Zu viele Fächer.')
    member=record.get('person') if record.get('person') in people else ''
    pause=any(x.get('school_break_pause') for x in lessons)
    made=change_timetables(data,{'action':'timetable_add','person':member,'name':str(record.get('name',''))[:60],'start':now.date().isoformat(),'rotation':rotation,'anchor':anchor.isoformat(),
        'days':sorted({*range(5),*(c['day'] for c in cells)}),'pause_school':pause,'grid':grid,'subjects':list(subjects.values()),'cells':cells},now,user=user,person=person,people=people)
    plan=find(plans(data),made); ids={x['name'].casefold():x['id'] for x in plan['subjects']}
    for x,kind,begin,stop in sorted(ahead,key=lambda y:y[2])[:MAX_WORK]:
        start,end=begin.strftime('%H:%M'),stop.strftime('%H:%M') if stop and stop.date()==begin.date() and stop>begin else ''
        # Homework has a day, not a time. An entry without one starts at midnight.
        if kind=='homework' or start=='00:00': start=end=''
        subject=ids.get((x.get('subject') or '').strip()[:60].casefold(),''); title=(x.get('title') or '').strip()[:120]
        if title.casefold()==(x.get('subject') or '').strip().casefold(): title=''
        if not subject and not title and kind not in DATES[:3]: continue
        plan['work'].append({'id':uuid4().hex,**clean_work(plan,{'kind':kind,'subject':subject,'title':title,'date':begin.date().isoformat(),'start':start,'end':end}),'done':False,'steps':[]})
    return made


# ---- messages --------------------------------------------------------------------------------

def together(jobs):
    """A day off for several children is one message for each phone, not one for each child."""
    out=[]; seen={}
    for x in jobs:
        key=(x['service'],x.get('group')); first=seen.get(key) if x.get('group') else None
        if first: first['name']=', '.join(y for y in (first['name'],x['name']) if y)
        else: seen[key]=x; out.append(x)
    return out


def notices(data,now,services,free=None):
    """Messages due this minute. Marks them as sent in the data passed in and returns the jobs."""
    jobs=[]; clocked=now.strftime('%H:%M'); tomorrow=now.date()+timedelta(days=1); names={x['id']:x['name'] for x in data.get('people',[])}
    for plan in data.get('timetables',[]):
        remind=plan['remind']; name=names.get(plan['person']) or plan['name']; to={}
        for x in remind['people']:
            # Who may no longer see the plan gets no message about it either.
            if services.get(x) and may_see(plan,x): to.setdefault(services[x],x)
        for change in plan['changes']:
            if change['told']: continue
            change['told']=True
            if remind['changes'] and last_day(change)>=now.date().isoformat():
                slot=next((s for s in plan['grid'] if s['id']==change['slot']),None); subject=next((s['name'] for s in plan['subjects'] if s['id']==change['subject']),'')
                if slot and not subject: subject=next((x['name'] for x in day_view(plan,date.fromisoformat(change['date']),free)['items'] if x['slot']==slot['id']),'')
                seen=next((x for x in day_view(plan,date.fromisoformat(change['date']),free)['items'] if slot and x['slot']==slot['id']),{})
                jobs+=[{'service':k,'to':v,'type':'change','group':change.get('group',''),'cover':seen.get('cover',''),'instead':seen.get('instead',''),'name':name,'study':plan['type']=='study','kind':change['kind'],'date':change['date'],'until':change['until'],'subject':subject,'title':change['title'],'time':slot['start'] if slot else change['start'],'room':change['room'],'note':change['note']} for k,v in to.items() if v!=change.get('by')]
        today=now.date().isoformat(); base={'name':name,'study':plan['type']=='study'}; label={s['id']:s['name'] for s in plan['subjects']}
        def called(x): return {'kind':x['kind'],'subject':label.get(x['subject'],''),'title':x['title'],'date':x['date'],'until':x.get('until',''),'time':x['start'],'room':x['room'],'note':x['note'] if x['kind'] in DATES else ''}
        if remind['learn'] and to and 'learn:'+today not in plan['sent'] and remind['learn_time']<=clocked<'23:00':
            plan['sent']={**plan['sent'],'learn:'+today:today}; steps=[{'subject':label.get(x['subject'],'') or x['title'],'text':s['text'],'minutes':s['minutes']} for x in plan['work'] if not x['done'] and x['date']>=today for s in x['steps'] if s['date']<=today and not s['done']]
            if steps: jobs+=[{'service':k,'to':v,'type':'learn',**base,'steps':steps} for k,v in to.items()]
        if remind['work'] and to and 'work:'+today not in plan['sent'] and remind['time']<=clocked<'23:00':
            plan['sent']={**plan['sent'],'work:'+today:today}
            for x in plan['work']:
                left=(date.fromisoformat(x['date'])-now.date()).days
                # The day before is always worth a word, everything earlier as chosen for the entry.
                if not x['done'] and left>0 and left in (1,x['ahead']) and not (left==1 and remind['on'] and remind['when']=='always' and day_view(plan,tomorrow,free)['state'] in ('school','event')): jobs+=[{'service':k,'to':v,'type':'work',**base,**called(x),'left':left} for k,v in to.items()]
        key='day:'+tomorrow.isoformat()
        # A restart at the wrong moment must not swallow the message, a late one at night helps nobody.
        if not remind['on'] or not to or key in plan['sent'] or not remind['time']<=clocked or clocked>='23:00': continue
        plan['sent']={**plan['sent'],key:now.date().isoformat()}; view=day_view(plan,tomorrow,free)
        if view['state'] not in ('school','event') and not view['changed']: continue
        if remind['when']=='bring' and not view['bring'] or remind['when']=='changes' and not view['changed']: continue
        jobs+=[{'service':k,'to':v,'type':'day',**base,'due':[called(x) for x in plan['work'] if x['date']<=tomorrow.isoformat()<=last_day(x) and not x['done']],**{x:view[x] for x in ('state','title','start','end','bring')},'off':[x['name'] for x in view['items'] if x['state']=='cancelled']} for k,v in to.items()]
    return together(jobs)


WORK_NAMES={'exam':('Prüfung','Exam'),'test':('Test','Test'),'oral':('Mündliche Prüfung','Oral exam'),'talk':('Referat','Presentation'),'homework':('Hausaufgabe','Homework'),'deadline':('Abgabe','Deadline'),'parents':('Elternabend','Parents’ evening'),'trip':('Ausflug','School trip'),'project':('Projekt','Project'),'other':('Termin','Date')}


def stand_in(x,lang,tx):
    if not x.get('cover'): return ''
    return tx(lang,'Vertretung: {name} für {usual}','Substitute: {name} for {usual}').format(name=x['cover'],usual=x['instead']) if x.get('instead') else tx(lang,'Vertretung: {name}','Substitute: {name}').format(name=x['cover'])


def message(job,lang,tx,fmt):
    """Title and text of one push. fmt writes a date the way the household does."""
    name=job['name']; study=job.get('study'); none=tx(lang,'Keine Veranstaltungen','No classes') if study else tx(lang,'Kein Unterricht','No school')
    def entry(x):
        kind=tx(lang,*WORK_NAMES[x['kind']]); called=' · '.join(y for y in (x['subject'],x['title']) if y); return kind+(': '+called if called else '')
    if job['type']=='learn': return (name+': ' if name else '')+tx(lang,'Heute lernen','To study today'),'. '.join((x['subject']+': ' if x['subject'] else '')+x['text']+(f" ({x['minutes']} min)" if x['minutes'] else '') for x in job['steps'][:6])
    if job['type']=='work':
        head=tx(lang,'Morgen','Tomorrow') if job['left']==1 else tx(lang,'In {n} Tagen','In {n} days').format(n=job['left'])
        return (name+': ' if name else '')+head,'. '.join(x for x in (entry(job),fmt(job['date'])+(' – '+fmt(job['until']) if job['until'] else '')+(', '+job['time'] if job['time'] else ''),job['room'],job['note']) if x)
    if job['type']=='day':
        lines=[]
        if job['state']=='free': lines.append(job['title'] or none)
        elif job['title']: lines.append(job['title'])
        if job['start']: lines.append(job['start']+(' – '+job['end'] if job['end'] else ''))
        if job['bring']: lines.append(tx(lang,'Mitnehmen: ','Take along: ')+', '.join(job['bring']))
        if job['off'] and job['state']!='free': lines.append(tx(lang,'Entfällt: ','Cancelled: ')+', '.join(dict.fromkeys(job['off'])))
        lines+=[entry(x) for x in job.get('due',())]
        return (name+': ' if name else '')+(tx(lang,'Uni morgen','University tomorrow') if study else tx(lang,'Schule morgen','School tomorrow')),'. '.join(lines)
    when=fmt(job['date'])+(' – '+fmt(job['until']) if job['until'] else '')+(', '+job['time'] if job['time'] else '')
    what={'cancelled':tx(lang,'Entfällt: ','Cancelled: ')+job['subject'],'free':job['title'] or none,'event':job['title']}.get(job['kind']) or tx(lang,'Geändert: ','Changed: ')+(job['title'] or job['subject'])
    return (name+': ' if name else '')+tx(lang,'Stundenplan geändert','Timetable changed'),'. '.join(x for x in (when,what,stand_in(job,lang,tx),job['room'],job['note']) if x)


# ---- Home Assistant calendar -------------------------------------------------------------------

def events(plan,start,end,free=None):
    """Lessons from start until before end, for the optional calendar entity. Cancelled lessons are left out."""
    names={x['id']:x['name'] for x in plan['subjects']}; first,stop=start.isoformat(),end.isoformat()
    def entry(x): return {'date':date.fromisoformat(x['date']),'start':x['start'],'end':x['end'],'summary':' · '.join(y for y in (names.get(x['subject'],''),x['title']) if y),'work':x['kind'],'description':x['note'],'location':x['room'],'key':x['id']}
    # What lasts several days is one entry, and so is a time without school.
    out=[{**entry(x),'start':'','end':'','until':date.fromisoformat(x['until']),'description':', '.join(y for y in (' – '.join(z for z in (x['start'],x['end']) if z),x['note']) if y)} for x in plan['work'] if x.get('until') and x['kind'] in IN_CALENDAR and x['date']<stop and x['until']>=first]
    out+=[{'date':date.fromisoformat(x['date']),'until':date.fromisoformat(last_day(x)),'start':'','end':'','summary':x['title'],'off':True,'description':x['note'],'location':'','key':x['id']} for x in plan['changes'] if x['kind']=='free' and x['date']<stop and last_day(x)>=first]
    when=start
    while when<end:
        out+=[entry(x) for x in plan['work'] if x['date']==when.isoformat() and x['kind'] in IN_CALENDAR and not x.get('until')]
        view=day_view(plan,when,free)
        if view['state']=='event': out.append({'date':when,'start':view['start'],'end':view['end'],'summary':view['title'],'description':view['note'],'location':'','key':'event'})
        out+=[{'date':when,'start':x['start'],'end':x['end'],'summary':x['name'],'description':', '.join(y for y in (x['teacher'],x['note']) if y),'location':x['room'],'key':x['slot']} for x in view['items'] if x['state']!='cancelled']
        when+=timedelta(days=1)
    return sorted(out,key=lambda x:x['date'])


# ---- free days ------------------------------------------------------------------------------------

def clean_free(value):
    """School and public holidays of one region as they were last confirmed. Anything odd counts as nothing known."""
    out={'region':'','school':[],'public':[]}
    if not isinstance(value,dict) or not isinstance(value.get('region'),str): return out
    for key in ('school','public'):
        for x in (value.get(key) if isinstance(value.get(key),list) else [])[:200]:
            if isinstance(x,dict) and all(isinstance(x.get(k),str) and re.fullmatch(r'\d{4}-\d\d-\d\d',x[k]) for k in ('start','end')): out[key].append({'start':x['start'],'end':x['end'],'summary':str(x.get('summary',''))[:250]})
    return {**out,'region':value['region'][:10]}


def free_of(data):
    """The confirmed free days of the region chosen in the settings. Nothing known means nothing pauses."""
    settings=data.get('settings',{}); free=data.get('free_days') or {}
    same=bool(settings.get('holiday_region')) and free.get('region')==settings['holiday_region']
    return {k:free.get(k,[]) if same and settings.get('holiday_'+k) is True else [] for k in ('school','public')}


def free_view(data,today):
    edge=(today-timedelta(days=KEEP_DAYS)).isoformat()
    return {k:[dict(x) for x in v if x['end']>edge] for k,v in free_of(data).items()}


def wants_free(data,today):
    """Which kinds of free days have to be loaded: the module is on, a region is chosen and a plan pauses."""
    settings=data.get('settings',{})
    if not settings.get('holiday_region'): return []
    kinds=[k for k in ('school','public') if settings.get('holiday_'+k) is True]
    # A suggested time to leave leaves more room when the holidays begin or end.
    if settings.get('trips_enabled') is True and any(x.get('drive') and x['end']>=today.isoformat() for x in (data.get('trips') or {}).get('rows',[])): return kinds
    if settings.get('timetable_enabled') is not True: return []
    live=[x for x in data.get('timetables',[]) if not x['end'] or x['end']>=today.isoformat()]
    return [k for k in kinds if any(x['pause_'+k] for x in live)]


def learn_free(free,region,kind,entries):
    base=free if free.get('region')==region else {'region':region,'school':[],'public':[]}
    return clean_free({**base,kind:entries})


# ---- household backup ------------------------------------------------------------------------------

def restore(value):
    """The same checks as for every change, so that a backup file cannot bring in anything else."""
    out=[]; seen=set()
    def own(x,known=seen):
        rid=ident(x.get('id'))
        if rid in known: raise ValueError('Ungültige Kennung.')
        known.add(rid); return rid
    for x in rows(value,MAX_PLANS):
        plan={**fresh(clean_plan(x),''),'id':own(x),'version':number(x.get('version',1),1,10**9),'grid':clean_grid(x.get('grid'))}
        # Without a known owner nobody could open a plan that is meant for chosen people only and lists none.
        names=set(); plan['subjects']=[{'id':own(y,names),**clean_subject(y)} for y in rows(x.get('subjects',[]),MAX_SUBJECTS)]
        for y in rows(x.get('cells',[]),MAX_CELLS): cell=clean_cell(plan,y); put_cell(plan,cell['week'],cell['day'],cell['slot'],cell)
        marks=set(); plan['changes']=[{'id':own(y,marks),'group':ident(y['group']) if y.get('group') else '',**clean_change(plan,y),'told':True,'by':''} for y in rows(x.get('changes',[]),MAX_CHANGES)]
        marks=set()
        for y in rows(x.get('work',[]),MAX_WORK): plan['work'].append({'id':own(y,marks),**clean_work(plan,y),'done':flag(y.get('done',False)),'steps':clean_steps(y.get('steps',[]))})
        if plan['audience']=='people' and not plan['viewers'] and not plan['person']: plan['audience']='home'
        out.append(plan)
    return out
