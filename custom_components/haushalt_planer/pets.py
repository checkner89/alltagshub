"""Pets: daily care, health, food stock, costs and the heat of a dog.

Everything is part of the household data, so the whole household sees it and a household
backup holds it. A child or a wall display receives only what is needed to look after the
animal today.

Alltagshub counts days and shows averages. It gives no veterinary advice, and its estimate
is not suitable for preventing a litter.
"""
from datetime import date,datetime,timedelta
from statistics import median
from uuid import uuid4
import calendar as months
import re

SPECIES=('dog','cat','rabbit','rodent','bird','fish','reptile','horse','other')
SEXES=('','female','male')
DUTIES=('food','walk','medicine','other')
LOG_KINDS=(*DUTIES,'note')
CARE_KINDS=('vaccination','worming','ticks','medicine','vet','grooming','other')
UNITS=('days','weeks','months','years')
COST_KINDS=('food','vet','insurance','care','gear','other')
COST_EVERY=('','month','quarter','year')
BLEEDING=('','none','light','medium','strong','pale')
SIGNS=('swollen','restless','clingy','tired','appetite','accepts')
AHEAD=(0,1,3,7,14,30)
LATE=(0,30,60,120)
MAX_PETS=20
MAX_PLAN=16
MAX_LOG=600
LOG_DAYS=120
MAX_CARE=60
MAX_HISTORY=60
MAX_WEIGHTS=400
MAX_HEATS=60
MAX_FOODS=6
MAX_COSTS=600
MAX_TRIGGERS=10
# Merck: both phases last about nine days on average, a season comes about every seven months, four to thirteen are possible.
PRE_DAYS=9
STAND_DAYS=9
SEASON_DAYS=PRE_DAYS+STAND_DAYS
SEASON_MOST=42
INTERVAL_MONTHS=7
INTERVAL_LOW,INTERVAL_HIGH=60,396
# PDSA: an infection of the womb is most common four to eight weeks after a season.
AFTER_FROM,AFTER_UNTIL=28,56
AGAIN_HOURS=3
TRIGGER_MINUTES=20
ACTIONS=('pet_add','pet_edit','pet_delete','pet_plan','pet_log','pet_log_delete','pet_care_save','pet_care_done','pet_care_undo','pet_care_delete',
         'pet_weight_add','pet_weight_delete','pet_heat_start','pet_heat_end','pet_heat_edit','pet_heat_note','pet_heat_ok','pet_heat_delete',
         'pet_food_save','pet_food_refill','pet_food_shop','pet_food_delete','pet_cost_save','pet_cost_delete','pet_remind','pet_triggers','pet_import','pet_vet')
CHILD_ACTIONS=('pet_log','pet_log_delete')
TRIGGER=re.compile(r'^(?:button|input_button|event|binary_sensor|input_boolean|switch)\.[a-z0-9_]{1,200}$')
CARD=('about','health','chip','insurance','vet','vet_phone','contact','home')
# Kept next to the card and not in it: an earlier version refuses a card with fields it does not know.
PRACTICE={'address':200,'emergency':60,'hours':300}


def text(value,limit,required=False):
    if value is None: value=''
    if not isinstance(value,str) or len(value.strip())>limit or required and not value.strip(): raise ValueError('Bitte Text prüfen.')
    return value.strip()


def day(value,today=None,required=True):
    if value in (None,'') and not required: return ''
    try: found=date.fromisoformat(value)
    except (TypeError,ValueError): raise ValueError('Ungültiges Datum.') from None
    if found.isoformat()!=value or not 1980<=found.year<=2200: raise ValueError('Ungültiges Datum.')
    if today is not None and found>today: raise ValueError('Das Datum liegt in der Zukunft.')
    return value


def clock(value,required=True):
    if value in (None,'') and not required: return ''
    if not isinstance(value,str) or not re.fullmatch(r'(?:[01][0-9]|2[0-3]):[0-5][0-9]',value): raise ValueError('Ungültige Uhrzeit.')
    return value


def flag(value):
    if type(value) is not bool: raise ValueError('Ungültige Einstellung.')
    return value


def number(value,low,high):
    if type(value) is not int or not low<=value<=high: raise ValueError('Ungültige Zahl.')
    return value


def one_of(value,allowed):
    if type(value) not in (str,int) or value not in allowed: raise ValueError('Ungültige Auswahl.')
    return value


def rows(value,limit):
    if not isinstance(value,list) or len(value)>limit or any(not isinstance(x,dict) for x in value): raise ValueError('Ungültige Liste.')
    return value


def pets(data): return data.setdefault('pets',[])


def find(items,ident,label='Haustier'):
    item=next((x for x in items if x['id']==ident),None) if isinstance(ident,str) else None
    if item is None: raise ValueError(label+' nicht gefunden.')
    return item


def clean_pet(p):
    from .planner import clean_avatar
    card=p.get('card',{})
    if not isinstance(card,dict) or set(card)-set(CARD): raise ValueError('Ungültige Angaben.')
    return {'name':text(p.get('name'),60,True),'species':one_of(p.get('species','dog'),SPECIES),'breed':text(p.get('breed',''),80),
            'sex':one_of(p.get('sex',''),SEXES),'neutered':flag(p.get('neutered',False)),'birthday':day(p.get('birthday',''),required=False),
            'photo':clean_avatar(p.get('photo','')),'archived':flag(p.get('archived',False)),'interval_months':number(p.get('interval_months',INTERVAL_MONTHS),4,13),
            'card':{k:text(card.get(k,''),1000 if k in ('about','health','home') else 160) for k in CARD}}


def clean_practice(value):
    if not isinstance(value,dict): raise ValueError('Ungültige Angaben.')
    return {k:text(value.get(k,''),limit) for k,limit in PRACTICE.items()}


def clean_plan(value,known=()):
    """The fixed times of a day. An entry keeps its id, so that what is ticked off stays ticked off."""
    out=[]; seen=set()
    for x in rows(value,MAX_PLAN):
        rid=x.get('id') if x.get('id') in known and x.get('id') not in seen else uuid4().hex
        seen.add(rid)
        out.append({'id':rid,'kind':one_of(x.get('kind'),DUTIES),'time':clock(x.get('time')),'title':text(x.get('title',''),60),'amount':text(x.get('amount',''),60),'until':day(x.get('until',''),required=False)})
    return sorted(out,key=lambda x:x['time'])


def clean_care(p):
    every=number(p.get('every',0),0,365)
    return {'kind':one_of(p.get('kind'),CARE_KINDS),'title':text(p.get('title',''),80),'every':every,'unit':one_of(p.get('unit','months'),UNITS),
            'next':day(p.get('next',''),required=False),'time':clock(p.get('time',''),False),'ahead':one_of(p.get('ahead',7),AHEAD),'note':text(p.get('note',''),500)}


def clean_food(p):
    return {'name':text(p.get('name'),80,True),'per_day':number(p.get('per_day',0),0,20000),'pack':number(p.get('pack',0),0,100000),
            'warn':number(p.get('warn',7),1,60),'auto':flag(p.get('auto',False))}


def clean_cost(p):
    every=one_of(p.get('every',''),COST_EVERY); start=day(p.get('date')); end=day(p.get('end',''),required=False) if every else ''
    if end and end<start: raise ValueError('Das Ende liegt vor dem Beginn.')
    return {'kind':one_of(p.get('kind','other'),COST_KINDS),'cents':number(p.get('cents'),1,10**8),'date':start,'every':every,'end':end,'note':text(p.get('note',''),120)}


def clean_remind(p,people=None):
    who=p.get('people',[])
    if not isinstance(who,list) or len(who)>20 or any(not isinstance(x,str) for x in who) or people is not None and any(x not in people for x in who): raise ValueError('Person nicht gefunden.')
    return {'people':list(dict.fromkeys(who)),'late':one_of(p.get('late',0),LATE),'care':flag(p.get('care',True)),'heat':flag(p.get('heat',True)),'food':flag(p.get('food',True))}


def clean_triggers(value):
    out=[]
    for x in rows(value,MAX_TRIGGERS):
        entity=x.get('entity')
        if not isinstance(entity,str) or not TRIGGER.match(entity): raise ValueError('Ungültiges Gerät.')
        row={'entity':entity,'kind':one_of(x.get('kind'),('food','walk','other'))}
        if row not in out: out.append(row)
    return out


def clean_signs(value):
    if not isinstance(value,list) or len(value)>len(SIGNS) or any(x not in SIGNS for x in value): raise ValueError('Ungültige Auswahl.')
    return [x for x in SIGNS if x in value]


def shift(value,count,unit):
    start=date.fromisoformat(value) if isinstance(value,str) else value
    if unit in ('days','weeks'): return start+timedelta(days=count*(7 if unit=='weeks' else 1))
    total=start.year*12+start.month-1+count*(12 if unit=='years' else 1); year,month=divmod(total,12)
    return date(year,month+1,min(start.day,months.monthrange(year,month+1)[1]))


def fresh(fields):
    return {'id':uuid4().hex,'version':1,**fields,'plan':[],'log':[],'care':[],'weights':[],'heats':[],'foods':[],'costs':[],'remind':clean_remind({}),'triggers':[],'sent':{},'source':'','practice':clean_practice({})}


# ---- what is due ------------------------------------------------------------------------

def can_season(pet): return pet['species']=='dog' and pet['sex']=='female' and not pet['neutered']


def plan_on(pet,stamp): return [x for x in pet['plan'] if not x['until'] or stamp<=x['until']]


def duties(pet,stamp):
    done={x['slot']:x for x in pet['log'] if x['slot'] and x['date']==stamp}
    out=[]
    for x in plan_on(pet,stamp):
        entry=done.get(x['id'])
        out.append({'id':x['id'],'kind':x['kind'],'time':x['time'],'title':x['title'],'amount':x['amount'],**({'entry':entry['id'],'at':entry['at'],'by':entry['by']} if entry else {})})
    return out


def food_left(food,today):
    """Days the food lasts, from the last known stock and the daily amount. None when an amount is missing."""
    if food.get('stock') is None or not food['per_day']: return None
    return max(0,food['stock']//food['per_day']-(today-date.fromisoformat(food['since'])).days)


def seasons(pet): return sorted(pet['heats'],key=lambda x:x['start'])


def usual_gap(pet):
    """Median distance between the last seasons. A gap of more than thirteen months hints at a season nobody wrote down."""
    starts=[date.fromisoformat(x['start']) for x in seasons(pet)]
    gaps=[(b-a).days for a,b in zip(starts,starts[1:])]
    good=[x for x in gaps if INTERVAL_LOW<=x<=INTERVAL_HIGH][-4:]
    return (round(median(good)),good) if good else (None,[])


def usual_length(pet):
    found=[(date.fromisoformat(x['end'])-date.fromisoformat(x['start'])).days+1 for x in seasons(pet) if x['end']]
    good=[x for x in found if 5<=x<=SEASON_MOST][-4:]
    return round(median(good)) if good else None


def heat_view(pet,today):
    """The current season, the next one and the weeks after the last one."""
    if not can_season(pet): return None
    found=seasons(pet); last=found[-1] if found else None; stamp=today.isoformat()
    gap,gaps=usual_gap(pet); length=usual_length(pet)
    out={'now':None,'next':None,'after':None,'gap':gap,'length':length,'count':len(gaps)}
    if last is None: return out
    start=date.fromisoformat(last['start']); number_=(today-start).days+1
    if not last['end']:
        ready=next((x['date'] for x in sorted(last['notes'],key=lambda x:x['date']) if 'accepts' in x['signs'] and x['date']<=stamp),'')
        stand=(date.fromisoformat(ready)-start).days+1 if ready else PRE_DAYS+1
        phase='pre' if number_<stand else 'stand' if number_<stand+STAND_DAYS else 'late'
        out['now']={'id':last['id'],'day':number_,'phase':phase,'seen':bool(ready),'stand_from':(start+timedelta(days=stand-1)).isoformat(),'stand_until':(start+timedelta(days=stand+STAND_DAYS-2)).isoformat(),
                    'end':(start+timedelta(days=(length or SEASON_DAYS)-1)).isoformat(),'ask':number_>max(SEASON_DAYS+10,(length or 0)+7),'leash':number_<=SEASON_MOST}
        return out
    if gap:
        spread=max(14,round((max(gaps)-min(gaps))/2)) if len(gaps)>1 else 30
        middle=start+timedelta(days=gap)
    else: middle,spread=shift(start,pet['interval_months'],'months'),45
    out['next']={'date':middle.isoformat(),'from':(middle-timedelta(days=spread)).isoformat(),'until':(middle+timedelta(days=spread)).isoformat(),'own':bool(gap),'days':(middle-today).days}
    ended=date.fromisoformat(last['end']); since=(today-ended).days
    if since<=AFTER_UNTIL and not last['ok']:
        out['after']={'id':last['id'],'from':(ended+timedelta(days=AFTER_FROM)).isoformat(),'until':(ended+timedelta(days=AFTER_UNTIL)).isoformat(),'active':since>=AFTER_FROM}
    return out


def care_state(item,today):
    if not item['next']: return {'state':'none','days':None}
    left=(date.fromisoformat(item['next'])-today).days
    return {'state':'overdue' if left<0 else 'soon' if left<=max(item['ahead'],1) else 'ok','days':left}


def occurrences(cost,until):
    """Every date a cost was or will be due up to one day."""
    if not cost['every']: return [cost['date']] if cost['date']<=until else []
    step={'month':1,'quarter':3,'year':12}[cost['every']]; end=min(until,cost['end'] or until); out=[]
    for i in range(0,1200):
        value=shift(cost['date'],i*step,'months').isoformat()
        if value>end: break
        out.append(value)
    return out


def costs_view(pet,today):
    first=date(today.year,1,1).isoformat(); stamp=today.isoformat(); before=str(today.year-1); by={}; total=last=0
    for x in pet['costs']:
        for due in occurrences(x,stamp):
            if due>=first: total+=x['cents']; by[x['kind']]=by.get(x['kind'],0)+x['cents']
            elif due[:4]==before: last+=x['cents']
    return {'year':today.year,'total':total,'last':last,'kinds':[{'kind':k,'cents':by[k]} for k in sorted(by,key=lambda k:-by[k])]}


def recent(pet,kind): return next((x for x in sorted(pet['log'],key=lambda x:x['at'],reverse=True) if x['kind']==kind),None)


def pet_view(pet,today):
    stamp=today.isoformat(); base={k:v for k,v in pet.items() if k not in ('log','sent','triggers','care','foods')}
    care=sorted(({**x,**care_state(x,today)} for x in pet['care']),key=lambda x:x['next'] or '9999')
    foods=[{**x,'left':food_left(x,today)} for x in pet['foods']]
    return {**base,'today':duties(pet,stamp),'log':sorted(pet['log'],key=lambda x:x['at'],reverse=True)[:80],
            'care':care,'foods':[{**x,'low':x['left'] is not None and x['left']<=x['warn'],'ends':(today+timedelta(days=x['left'])).isoformat() if x['left'] is not None else ''} for x in foods],
            'heat':heat_view(pet,today),'spent':costs_view(pet,today),'triggers':pet['triggers']}


def pets_view(data,today): return [pet_view(x,today) for x in data.get('pets',[])]


def child_view(data,today,person=''):
    """For children, kiosks and displays: today's duties and the note to keep the dog on the lead. Nothing else."""
    out=[]; stamp=today.isoformat()
    for pet in data.get('pets',[]):
        if pet['archived']: continue
        heat=heat_view(pet,today)
        out.append({**{k:pet[k] for k in ('id','name','species','photo')},'leash':bool(heat and heat['now'] and heat['now']['leash']),
                    'today':[{**{k:v for k,v in x.items() if k!='entry'},**({'mine':True,'entry':x['entry']} if person and x.get('entry') and any(y['id']==x['entry'] and y['person']==person for y in pet['log']) else {})} for x in duties(pet,stamp)]})
    return out


def prune(pet,today):
    """Old meals and walks go, notes stay as long as there is room."""
    floor=(today-timedelta(days=LOG_DAYS)).isoformat()
    kept=sorted((x for x in pet['log'] if x['kind']=='note' or x['date']>=floor),key=lambda x:x['at'])
    pet['log']=kept[-MAX_LOG:]


# ---- changes ----------------------------------------------------------------------------

def add_log(pet,kind,now,by='',person='',slot='',note='',at=None,stamp='',confirm=False,again=True):
    """Write down a meal or a walk. Returns None when the same fixed time is ticked off already."""
    at=at or now; stamp=stamp or at.date().isoformat()
    if slot:
        planned=next((x for x in plan_on(pet,stamp) if x['id']==slot),None)
        if planned is None: raise ValueError('Diese Uhrzeit gibt es nicht mehr.')
        kind=planned['kind']
        # Two people may tap at the same moment. The first one counts.
        if any(x['slot']==slot and x['date']==stamp for x in pet['log']): return None
    if kind=='food' and again and not confirm:
        close=next((x for x in pet['log'] if x['kind']=='food' and abs((datetime.fromisoformat(x['at'])-at).total_seconds())<AGAIN_HOURS*3600),None)
        if close: raise ValueError('fed_recently')
    row={'id':uuid4().hex,'kind':kind,'slot':slot,'date':stamp,'at':at.isoformat(timespec='minutes'),'by':text(by,80),'person':person,'note':text(note,500)}
    pet['log'].append(row); prune(pet,now.date())
    return row


def press(pet,kind,now,by=''):
    """A button or a sensor in the home. It ticks off the nearest open time and never writes the same thing twice in a row."""
    last=recent(pet,kind)
    if last and (now-datetime.fromisoformat(last['at'])).total_seconds()<TRIGGER_MINUTES*60: return None
    stamp=now.date().isoformat(); clock_=now.hour*60+now.minute
    def away(x): return abs(int(x['time'][:2])*60+int(x['time'][3:])-clock_)
    openings=sorted((x for x in duties(pet,stamp) if x['kind']==kind and 'entry' not in x and away(x)<=180),key=away)
    return add_log(pet,kind,now,by,slot=openings[0]['id'] if openings else '',again=False)


def log_action(data,call,now,people):
    """The Home Assistant action. The same rule as for a button: nothing is written twice within twenty minutes."""
    wanted=call['pet'].strip(); found=[x for x in data.get('pets',[]) if x['id']==wanted or x['name'].casefold()==wanted.casefold()]
    if len(found)!=1: raise ValueError('Pet not found. Use its name as in Alltagshub.')
    who=(call.get('person') or '').strip(); key=next((k for k,v in people.items() if k==who or v.casefold()==who.casefold()),'') if who else ''
    if who and not key: raise ValueError('Person not found.')
    entry=press(found[0],call['kind'],now,people.get(key,''))
    if entry: entry.update(person=key,note=text(call.get('note',''),500))
    return {'pet':found[0]['name'],'kind':call['kind'],'logged':entry is not None}


def low_foods(data,today,shopping):
    """Food that runs out goes on the shopping list once, if the household wants that."""
    changed=False
    for pet in data.get('pets',[]):
        if pet['archived']: continue
        for food in pet['foods']:
            left=food_left(food,today)
            if left is None or left>food['warn']:
                if food['listed']: food['listed']=False; changed=True
            elif food['auto'] and not food['listed'] and shopping: put_on_list(data,food,today); changed=True
    return changed


def put_on_list(data,food,today):
    from .shopping import change_shopping
    change_shopping(data,{'action':'shopping_add_many','items':[{'name':food['name'],'quantity':amount(food['pack'])}]},today)
    food['listed']=True


def amount(grams):
    if not grams: return ''
    return f'{grams/1000:g} kg'.replace('.',',') if grams>=1000 else f'{grams} g'


def change_pets(data,p,now,by='',person='',people=(),shopping=False,child=False):
    """One validated change. The caller holds the storage lock."""
    action=p.get('action'); today=now.date()
    if child and action not in CHILD_ACTIONS: raise ValueError('Ungültige Aktion.')
    if action=='pet_add':
        if len(pets(data))>=MAX_PETS: raise ValueError('Zu viele Haustiere.')
        pet=fresh(clean_pet(p))
        if person: pet['remind']['people']=[person]
        pets(data).append(pet); return pet['id']
    pet=find(pets(data),p.get('id'))
    if action=='pet_edit':
        if p.get('version')!=pet['version']: raise ValueError('Das Profil wurde geändert. Bitte neu laden.')
        pet.update(clean_pet({**{k:pet[k] for k in ('photo','archived','interval_months')},**p})); pet['version']+=1
    elif action=='pet_vet':
        pet['card']={**pet['card'],'vet':text(p.get('vet',''),160),'vet_phone':text(p.get('vet_phone',''),160)}; pet['practice']=clean_practice(p); pet['version']+=1
    elif action=='pet_delete':
        if p.get('confirmation')!='DELETE_PET': raise ValueError('Bestätigung fehlt.')
        data['pets']=[x for x in pets(data) if x is not pet]
    elif action=='pet_plan': pet['plan']=clean_plan(p.get('plan'),{x['id'] for x in pet['plan']})
    elif action=='pet_log':
        at=now
        if p.get('time') and not child:
            moment=clock(p['time']); stamp=day(p.get('date') or today.isoformat(),today)
            if (today-date.fromisoformat(stamp)).days>31: raise ValueError('Das Datum liegt zu weit zurück.')
            at=datetime.combine(date.fromisoformat(stamp),datetime.min.time(),now.tzinfo).replace(hour=int(moment[:2]),minute=int(moment[3:]))
            if at>now: raise ValueError('Die Uhrzeit liegt in der Zukunft.')
        kind=one_of(p.get('kind','note'),LOG_KINDS); slot=text(p.get('slot',''),40)
        if child and not slot: raise ValueError('Ungültige Aktion.')
        if kind=='note' and not slot: text(p.get('note',''),500,True)
        who=p.get('person') if not child else None
        if who:
            if who not in people: raise ValueError('Person nicht gefunden.')
            by,person=people[who],who
        elif who=='' and not child: by,person='',''
        # The day a fixed time belongs to may be yesterday when somebody ticks it off after midnight.
        stamp=day(p.get('date') or at.date().isoformat(),today)
        if (today-date.fromisoformat(stamp)).days>31 or child and stamp!=today.isoformat(): raise ValueError('Das Datum liegt zu weit zurück.')
        add_log(pet,kind,now,by,person,slot,'' if child else p.get('note',''),at,stamp,p.get('confirm') is True)
    elif action=='pet_log_delete':
        row=find(pet['log'],p.get('entry'),'Eintrag')
        if child and (not person or row['person']!=person or row['date']!=today.isoformat()): raise ValueError('Eintrag nicht gefunden.')
        pet['log'].remove(row)
    elif action=='pet_care_save':
        fields=clean_care(p.get('care') if isinstance(p.get('care'),dict) else {})
        if p.get('care_id'): find(pet['care'],p['care_id'],'Eintrag').update(fields)
        elif len(pet['care'])>=MAX_CARE: raise ValueError('Zu viele Einträge.')
        else: pet['care'].append({'id':uuid4().hex,**fields,'history':[]})
    elif action=='pet_care_done':
        item=find(pet['care'],p.get('care_id'),'Eintrag'); done=day(p.get('date') or today.isoformat(),today)
        item['history'].append({'id':uuid4().hex,'date':done,'by':text(by,80),'note':text(p.get('note',''),200),'before':item['next']}); item['history']=item['history'][-MAX_HISTORY:]
        item['next']=shift(done,item['every'],item['unit']).isoformat() if item['every'] else ''
        if p.get('cents'): add_cost(pet,{'kind':'vet','cents':p['cents'],'date':done,'note':item['title']})
    elif action=='pet_care_undo':
        item=find(pet['care'],p.get('care_id'),'Eintrag')
        if not item['history'] or item['history'][-1]['id']!=p.get('entry'): raise ValueError('Eintrag nicht gefunden.')
        item['next']=item['history'].pop()['before']
    elif action=='pet_care_delete': pet['care'].remove(find(pet['care'],p.get('care_id'),'Eintrag'))
    elif action=='pet_weight_add':
        stamp=day(p.get('date') or today.isoformat(),today); grams=number(p.get('grams'),1,2000000)
        pet['weights']=sorted([*(x for x in pet['weights'] if x['date']!=stamp),{'date':stamp,'grams':grams}],key=lambda x:x['date'])[-MAX_WEIGHTS:]
    elif action=='pet_weight_delete':
        if not any(x['date']==p.get('date') for x in pet['weights']): raise ValueError('Eintrag nicht gefunden.')
        pet['weights']=[x for x in pet['weights'] if x['date']!=p['date']]
    elif action.startswith('pet_heat_'): change_heat(pet,action,p,today)
    elif action=='pet_food_save':
        fields=clean_food(p.get('food') if isinstance(p.get('food'),dict) else {}); stock=p.get('stock')
        if stock is not None: number(stock,0,1000000)
        if p.get('food_id'):
            food=find(pet['foods'],p['food_id'],'Futter')
            left=food_left(food,today)
            # A new daily amount counts from today, what was eaten so far stays eaten.
            if stock is None and left is not None and fields['per_day']!=food['per_day']: stock=stock_now(food,today)
            food.update(fields)
        elif len(pet['foods'])>=MAX_FOODS: raise ValueError('Zu viele Einträge.')
        else: food={'id':uuid4().hex,**fields,'stock':None,'since':today.isoformat(),'listed':False}; pet['foods'].append(food)
        if stock is not None: food.update(stock=stock,since=today.isoformat())
        low_foods(data,today,shopping)
    elif action=='pet_food_refill':
        food=find(pet['foods'],p.get('food_id'),'Futter'); grams=number(p.get('grams',food['pack']),1,1000000)
        food.update(stock=min(1000000,(stock_now(food,today) or 0)+grams),since=today.isoformat(),listed=False)
        if p.get('cents'): add_cost(pet,{'kind':'food','cents':p['cents'],'date':today.isoformat(),'note':food['name']})
        low_foods(data,today,False)
    elif action=='pet_food_shop':
        if not shopping: raise ValueError('Einkaufsliste ist deaktiviert.')
        put_on_list(data,find(pet['foods'],p.get('food_id'),'Futter'),today)
    elif action=='pet_food_delete': pet['foods'].remove(find(pet['foods'],p.get('food_id'),'Futter'))
    elif action=='pet_cost_save':
        fields=p.get('cost') if isinstance(p.get('cost'),dict) else {}
        if p.get('cost_id'): find(pet['costs'],p['cost_id'],'Eintrag').update(clean_cost(fields))
        else: add_cost(pet,fields)
    elif action=='pet_cost_delete': pet['costs'].remove(find(pet['costs'],p.get('cost_id'),'Eintrag'))
    elif action=='pet_remind': pet['remind']=clean_remind(p.get('remind') if isinstance(p.get('remind'),dict) else {},people)
    elif action=='pet_triggers': pet['triggers']=clean_triggers(p.get('triggers'))
    else: raise ValueError('Ungültige Aktion.')
    return pet['id']


def stock_now(food,today):
    if food.get('stock') is None: return None
    return max(0,food['stock']-food['per_day']*(today-date.fromisoformat(food['since'])).days)


def add_cost(pet,fields):
    if len(pet['costs'])>=MAX_COSTS: raise ValueError('Zu viele Einträge.')
    pet['costs'].append({'id':uuid4().hex,**clean_cost(fields)})


def change_heat(pet,action,p,today):
    if action!='pet_heat_delete' and not can_season(pet): raise ValueError('Läufigkeit gibt es nur bei einer Hündin, die nicht kastriert ist.')
    def free(start,end,skip=None):
        for x in pet['heats']:
            if x is skip: continue
            other=x['end'] or today.isoformat()
            if start<=other and x['start']<=(end or today.isoformat()): raise ValueError('In dieser Zeit ist schon eine Läufigkeit eingetragen.')
    def dates():
        start=day(p.get('start') or today.isoformat(),today); end=day(p.get('end',''),today,False)
        if end and end<start: raise ValueError('Das Ende liegt vor dem Beginn.')
        return start,end
    if action=='pet_heat_start':
        if len(pet['heats'])>=MAX_HEATS: raise ValueError('Zu viele Einträge.')
        start,end=dates()
        if not end and any(not x['end'] for x in pet['heats']): raise ValueError('Es läuft schon eine Läufigkeit.')
        if not end and any(x['start']>start for x in pet['heats']): raise ValueError('Bitte auch den letzten Tag angeben.')
        free(start,end); pet['heats'].append({'id':uuid4().hex,'start':start,'end':end,'notes':[],'ok':False}); return
    heat=find(pet['heats'],p.get('heat_id'),'Läufigkeit')
    if action=='pet_heat_delete': pet['heats'].remove(heat)
    elif action=='pet_heat_end':
        end=day(p.get('end') or today.isoformat(),today)
        if end<heat['start']: raise ValueError('Das Ende liegt vor dem Beginn.')
        free(heat['start'],end,heat); heat['end']=end
    elif action=='pet_heat_edit':
        start,end=dates()
        if not end and any(x is not heat and (not x['end'] or x['start']>start) for x in pet['heats']): raise ValueError('Bitte auch den letzten Tag angeben.')
        free(start,end,heat); heat.update(start=start,end=end); heat['notes']=[x for x in heat['notes'] if start<=x['date'] and (not end or x['date']<=end)]
    elif action=='pet_heat_note':
        stamp=day(p.get('date') or today.isoformat(),today)
        if stamp<heat['start'] or heat['end'] and stamp>heat['end']: raise ValueError('Der Tag liegt außerhalb der Läufigkeit.')
        row={'date':stamp,'bleeding':one_of(p.get('bleeding',''),BLEEDING),'signs':clean_signs(p.get('signs',[])),'note':text(p.get('note',''),500)}
        heat['notes']=sorted([*(x for x in heat['notes'] if x['date']!=stamp),*([row] if row['bleeding'] or row['signs'] or row['note'] else [])],key=lambda x:x['date'])
    elif action=='pet_heat_ok': heat['ok']=True
    else: raise ValueError('Ungültige Aktion.')


# ---- bring earlier entries along --------------------------------------------------------

CARE_NAMES={'vet':'vet','vaccination':'vaccination','medication':'medicine'}


def _past(pet,kind,stamp,note,by):
    item=next((x for x in pet['care'] if x['kind']==kind and not x['title']),None)
    if item is None:
        if len(pet['care'])>=MAX_CARE: return
        item={'id':uuid4().hex,**clean_care({'kind':kind}),'history':[]}; pet['care'].append(item)
    item['history']=sorted([*item['history'],{'id':uuid4().hex,'date':stamp,'by':by[:80],'note':note[:200],'before':''}],key=lambda x:x['date'])[-MAX_HISTORY:]


def _entry(pet,kind,at,by,note): pet['log'].append({'id':uuid4().hex,'kind':kind,'slot':'','date':at.date().isoformat(),'at':at.isoformat(timespec='minutes'),'by':by[:80],'person':'','note':note[:500]})


def bring(data,source,record,now,target=''):
    """Copy an animal from the inventory or from a family area. The original stays as it is."""
    today=now.date(); mark=source+':'+record['id']
    if any(x['source']==mark for x in pets(data)): raise ValueError('Dieses Tier ist schon übernommen.')
    if target: pet=find(pets(data),target); pet['source']=pet['source'] or mark
    elif len(pets(data))>=MAX_PETS: raise ValueError('Zu viele Haustiere.')
    else:
        birthday=record.get('birth','') if source=='family' else ''
        try: day(birthday,today,False)
        except ValueError: birthday=''
        pet=fresh(clean_pet({'name':record['name'][:60],'species':'other','birthday':birthday})); pet['source']=mark; pets(data).append(pet)
    if source=='inventory':
        for x in record.get('care',[]):
            note=x.get('note',''); by=x.get('caregiver',''); at=datetime.combine(date.fromisoformat(x['date']),datetime.min.time(),now.tzinfo).replace(hour=12)
            if x['kind'] in ('feeding','walk'): _entry(pet,'food' if x['kind']=='feeding' else 'walk',at,by,note)
            elif x['kind'] in CARE_NAMES and x['date']<=today.isoformat(): _past(pet,CARE_NAMES[x['kind']],x['date'],note,by)
            elif x['kind'] in CARE_NAMES: pet['care'].append({'id':uuid4().hex,**clean_care({'kind':CARE_NAMES[x['kind']],'next':x['date'],'note':note}),'history':[]})
            elif note: _entry(pet,'note',at,by,note)
    else:
        for x in sorted(record.get('events',{}).values(),key=lambda x:x['start']):
            at=datetime.fromisoformat(x['start']).astimezone(now.tzinfo); stamp=at.date().isoformat(); note=x.get('note','') or ''; words=' '.join(y for y in (x.get('title',''),note) if y)
            if x['kind'] in ('feeding','walk') and at<=now: _entry(pet,'food' if x['kind']=='feeding' else 'walk',at,'',note)
            elif x['kind']=='weight' and x.get('amount') and at<=now: pet['weights']=[y for y in pet['weights'] if y['date']!=stamp]+[{'date':stamp,'grams':x['amount']}]
            elif x['kind']=='care_appointment' and at<=now: _past(pet,'vet',stamp,words,'')
            elif x['kind']=='care_appointment' and len(pet['care'])<MAX_CARE: pet['care'].append({'id':uuid4().hex,**clean_care({'kind':'vet','title':x.get('title','')[:80],'next':stamp,'time':at.strftime('%H:%M'),'note':note[:500]}),'history':[]})
            elif x['kind']=='note' and note and at<=now: _entry(pet,'note',at,'',note)
        pet['weights']=sorted(pet['weights'],key=lambda x:x['date'])[-MAX_WEIGHTS:]
    prune(pet,today)
    return pet['id']


# ---- messages ---------------------------------------------------------------------------

def notices(data,now,services):
    """Messages due this minute. Changes the data passed in and returns the jobs. Every message goes out once."""
    jobs=[]; today=now.date(); stamp=today.isoformat(); minute=now.hour*60+now.minute
    for pet in data.get('pets',[]):
        if pet['archived']: continue
        remind=pet['remind']; to={}
        for person in remind['people']:
            if services.get(person): to.setdefault(services[person],person)
        if not to: continue
        def ring(key,type_,/,**extra):
            if key in pet['sent']: return
            edge=(today-timedelta(days=60)).isoformat(); pet['sent']={**{k:v for k,v in pet['sent'].items() if v>=edge},key:stamp}
            jobs.extend({'service':k,'to':v,'type':type_,'pet':pet['id'],'name':pet['name'],**extra} for k,v in to.items())
        if remind['late']:
            for x in duties(pet,stamp):
                age=minute-int(x['time'][:2])*60-int(x['time'][3:])
                if 'entry' not in x and remind['late']<=age<remind['late']+120: ring('late:'+x['id']+':'+stamp,'late',kind=x['kind'],title=x['title'],time=x['time'])
        # Everything with a date rings once during the day, not in the middle of the night.
        if not 9<=now.hour<20: continue
        if remind['care']:
            for x in pet['care']:
                if not x['next']: continue
                left=(date.fromisoformat(x['next'])-today).days
                extra=dict(kind=x['kind'],title=x['title'],date=x['next'],time=x['time'],days=left)
                if left==0: ring('care:'+x['id']+':'+x['next']+':day','care',**extra)
                elif 0<left<=x['ahead']: ring('care:'+x['id']+':'+x['next']+':ahead','care',**extra)
                elif -3>=left>=-14: ring('care:'+x['id']+':'+x['next']+':late','care',**extra)
        heat=heat_view(pet,today)
        if remind['heat'] and heat:
            if heat['now'] and heat['now']['ask'] and heat['now']['leash']: ring('ask:'+heat['now']['id'],'ask',days=heat['now']['day'])
            if heat['after'] and heat['after']['active']: ring('after:'+heat['after']['id'],'after')
            if heat['next'] and heat['next']['own'] and 0<=heat['next']['days']<=14: ring('next:'+seasons(pet)[-1]['id'],'next',date=heat['next']['date'])
        if remind['food']:
            for x in pet['foods']:
                left=food_left(x,today)
                if left is not None and left<=x['warn']: ring('food:'+x['id']+':'+x['since'],'food',title=x['name'],days=left,listed=x['listed'])
    return jobs


DUTY={'food':('Futter','Feeding'),'walk':('Gassi','Walk'),'medicine':('Tablette','Pill'),'other':('Aufgabe','Duty')}
CARE={'vaccination':('Impfung','Vaccination'),'worming':('Wurmkur','Worming'),'ticks':('Zeckenschutz','Tick protection'),'medicine':('Medikament','Medicine'),'vet':('Tierarzt','Vet'),'grooming':('Fellpflege','Grooming'),'other':('Termin','Appointment')}


def message(job,lang,tx,fmt):
    """Title and text of one push. fmt writes a date the way the household does."""
    name=job['name']; kind=job['type']
    if kind=='late': return tx(lang,'Noch offen für ','Still open for ')+name,(job['title'] or tx(lang,*DUTY[job['kind']]))+', '+job['time']
    if kind=='care':
        what=job['title'] or tx(lang,*CARE[job['kind']]); when=fmt(job['date'])+(', '+job['time'] if job['time'] else '')
        return name+': '+what,tx(lang,'Heute fällig','Due today')+(', '+job['time'] if job['time'] else '') if job['days']==0 else tx(lang,'War fällig am ','Was due on ')+fmt(job['date']) if job['days']<0 else tx(lang,'Fällig am ','Due on ')+when
    if kind=='ask': return name+': '+tx(lang,'Läufigkeit','Heat cycle'),tx(lang,'Ist sie vorbei? Trag bitte den letzten Tag ein.','Is it over? Please enter the last day.')
    if kind=='after': return name+': '+tx(lang,'bitte gut beobachten','please keep an eye on her'),tx(lang,'Einige Wochen nach der Läufigkeit kann sich die Gebärmutter entzünden. Trinkt sie viel, frisst schlecht oder hat Ausfluss, dann gleich zum Tierarzt.','Some weeks after the heat the womb can get infected. If she drinks a lot, eats badly or has discharge, take her to the vet right away.')
    if kind=='next': return name+': '+tx(lang,'Läufigkeit','Heat cycle'),tx(lang,'Sie könnte bald beginnen, geschätzt um den ','It may start soon, estimated around ')+fmt(job['date'])
    return name+': '+job['title'],tx(lang,'Reicht noch für Tage: ','Days left: ')+str(job['days'])+('. '+tx(lang,'Steht auf der Einkaufsliste.','It is on the shopping list.') if job['listed'] else '')


# ---- household backup -------------------------------------------------------------------

def restore(value):
    """The same checks as for every change, so that a backup file cannot bring in anything else."""
    out=[]; seen=set()
    def ident(x):
        rid=x.get('id')
        if not isinstance(rid,str) or not re.fullmatch(r'[A-Za-z0-9_-]{1,64}',rid) or rid in seen: raise ValueError('Ungültige Kennung.')
        seen.add(rid); return rid
    for x in rows(value,MAX_PETS):
        pet={**fresh(clean_pet(x)),'id':ident(x),'version':number(x.get('version',1),1,10**9),'source':text(x.get('source',''),100),'practice':clean_practice(x.get('practice',{}))}
        plan=rows(x.get('plan',[]),MAX_PLAN); pet['plan']=clean_plan(plan,{ident(y) for y in plan})
        for y in rows(x.get('log',[]),MAX_LOG):
            at=datetime.fromisoformat(y['at'])
            if at.tzinfo is None: raise ValueError('Ungültige Uhrzeit.')
            pet['log'].append({'id':ident(y),'kind':one_of(y.get('kind'),LOG_KINDS),'slot':text(y.get('slot',''),64),'date':day(y.get('date')),'at':at.isoformat(timespec='minutes'),'by':text(y.get('by',''),80),'person':text(y.get('person',''),100),'note':text(y.get('note',''),500)})
        for y in rows(x.get('care',[]),MAX_CARE):
            pet['care'].append({'id':ident(y),**clean_care(y),'history':[{'id':ident(z),'date':day(z.get('date')),'by':text(z.get('by',''),80),'note':text(z.get('note',''),200),'before':day(z.get('before',''),required=False)} for z in rows(y.get('history',[]),MAX_HISTORY)]})
        pet['weights']=[{'date':day(y.get('date')),'grams':number(y.get('grams'),1,2000000)} for y in rows(x.get('weights',[]),MAX_WEIGHTS)]
        for y in rows(x.get('heats',[]),MAX_HEATS):
            start,end=day(y.get('start')),day(y.get('end',''),required=False)
            if end and end<start: raise ValueError('Ungültiges Datum.')
            pet['heats'].append({'id':ident(y),'start':start,'end':end,'ok':flag(y.get('ok',False)),'notes':[{'date':day(z.get('date')),'bleeding':one_of(z.get('bleeding',''),BLEEDING),'signs':clean_signs(z.get('signs',[])),'note':text(z.get('note',''),500)} for z in rows(y.get('notes',[]),400)]})
        for y in rows(x.get('foods',[]),MAX_FOODS):
            pet['foods'].append({'id':ident(y),**clean_food(y),'stock':None if y.get('stock') is None else number(y['stock'],0,1000000),'since':day(y.get('since')),'listed':flag(y.get('listed',False))})
        pet['costs']=[{'id':ident(y),**clean_cost(y)} for y in rows(x.get('costs',[]),MAX_COSTS)]
        pet['remind']=clean_remind(x.get('remind',{}))
        # Devices belong to one Home Assistant and are not carried to another one.
        out.append(pet)
    return out
