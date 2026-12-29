"""Trips and packing lists: what to take, what to do before leaving, and what waits at home afterwards.

The household says where it goes, when and who. The list is suggested from that by the plain rules below, nothing is
sent anywhere. Only looking up an address asks OpenStreetMap, see places.py. Suggested things are stored by key, so that everybody reads them in the own language.
"""
from datetime import date,datetime,timedelta
from math import ceil
from uuid import uuid4
from .kitty import text
from . import kitty,trip_days,trip_entry,trip_pays,trip_purse,trip_rentals,trip_route
from .living import find,flag,listed,moment,stamp,whole
from .places import point
from .push_texts import tx

ACTIONS=('trip_save','trip_delete','trip_item_add','trip_item_edit','trip_item_delete','trip_item_toggle','trip_item_take','trip_shop','trip_template_save','trip_template_delete','trip_skip','trip_stop_save','trip_stop_delete',*trip_rentals.ACTIONS,*trip_pays.ACTIONS,*trip_purse.ACTIONS,*trip_entry.ACTIONS)
CHILD_ACTIONS=('trip_item_add','trip_item_toggle')
KINDS=('beach','city','hike','ski','camping','visit','business','kids','baby')
TRANSPORT=('','car','train','plane','bike')
WEATHER=('warm','cold','rain')
GROUPS=('docs','clothes','wash','health','tech','kids','pets','fun','gear','food','other')
PHASES=('before','pack','leave','back')
REMIND=(0,1,2,3,5,7)
MAX_TRIPS,MAX_ITEMS,MAX_TEMPLATES,KEEP=60,400,30,400

# key, group, phase, for each person?, how many, and what the trip must have for it. '' fits every trip.
# How many: 0 without a number, 'day' one per day, 'some' one for three days.
CATALOG=(
    ('id_card','docs','pack',True,0,''),('health_card','docs','pack',True,0,''),('passport','docs','pack',True,0,'abroad'),('tickets','docs','pack',False,0,'train plane'),
    ('booking','docs','pack',False,0,'overnight'),('cash','docs','pack',False,0,''),('car_papers','docs','pack',False,0,'car'),('driving_licence','docs','pack',False,0,'rentcar'),('credit_card','docs','pack',False,0,'rentcar'),('pet_passport','docs','pack',False,0,'pets+abroad'),('child_papers','docs','pack',False,0,'kids+abroad baby+abroad'),
    ('underwear','clothes','pack',True,'day','overnight'),('socks','clothes','pack',True,'day','overnight'),('tops','clothes','pack',True,'day','overnight'),('trousers','clothes','pack',True,'some','overnight'),('sweater','clothes','pack',True,'some','overnight'),
    ('pyjamas','clothes','pack',True,0,'overnight'),('shoes','clothes','pack',True,0,'overnight'),('shorts','clothes','pack',True,'some','warm beach'),('sun_hat','clothes','pack',True,0,'warm beach'),('sunglasses','clothes','pack',True,0,'warm beach ski'),
    ('swimwear','clothes','pack',True,0,'beach'),('rain_jacket','clothes','pack',True,0,'rain hike camping'),('warm_jacket','clothes','pack',True,0,'cold ski'),('hat_gloves','clothes','pack',True,0,'cold ski'),('thermals','clothes','pack',True,'some','ski'),
    ('hiking_shoes','clothes','pack',True,0,'hike'),('business_outfit','clothes','pack',True,0,'business'),
    ('toothbrush','wash','pack',True,0,'overnight'),('wash_bag','wash','pack',True,0,'overnight'),('towel','wash','pack',True,0,'beach camping'),('sunscreen','wash','pack',False,0,'warm beach ski hike'),('insect_spray','wash','pack',False,0,'warm bugs+camping bugs+hike'),
    ('travel_detergent','wash','pack',False,0,'laundry'),('liquids_bag','wash','pack',False,0,'plane'),
    ('medicine','health','pack',True,0,''),('first_aid','health','pack',False,0,''),('glasses','health','pack',True,0,'overnight'),
    ('charger','tech','pack',True,0,'overnight'),('powerbank','tech','pack',False,0,''),('headphones','tech','pack',True,0,'plane train'),('adapter','tech','pack',False,0,'abroad'),('laptop','tech','pack',False,0,'business'),('car_charger','tech','pack',False,0,'car'),('camera','tech','pack',False,0,'long'),
    ('cuddly_toy','kids','pack',False,0,'kids baby'),('travel_games','kids','pack',False,0,'kids'),('spare_clothes','kids','pack',False,0,'kids baby'),('child_seat','kids','pack',False,0,'kids+car baby+car'),('diapers','kids','pack',False,0,'baby'),('wipes','kids','pack',False,0,'kids baby'),
    ('baby_food','kids','pack',False,0,'baby'),('buggy','kids','pack',False,0,'baby'),('travel_cot','kids','pack',False,0,'baby+overnight'),('baby_monitor','kids','pack',False,0,'baby+overnight'),('sand_toys','kids','pack',False,0,'kids+beach'),
    ('pet_food','pets','pack',False,0,'pets'),('pet_bowl','pets','pack',False,0,'pets'),('leash','pets','pack',False,0,'pets'),('pet_bed','pets','pack',False,0,'pets+overnight'),('pet_bags','pets','pack',False,0,'pets'),
    ('book','fun','pack',False,0,'overnight'),('card_games','fun','pack',False,0,'overnight'),
    ('beach_umbrella','gear','pack',False,0,'beach'),('beach_bag','gear','pack',False,0,'beach'),('backpack','gear','pack',True,0,'hike city'),('hiking_map','gear','pack',False,0,'hike'),('bike_lock','gear','pack',False,0,'bike'),('repair_kit','gear','pack',False,0,'bike'),('helmet','gear','pack',True,0,'bike ski rentbike'),
    ('ski_gear','gear','pack',True,0,'ski'),('ski_goggles','gear','pack',True,0,'ski'),('ski_pass','gear','pack',True,0,'ski'),('tent','gear','pack',False,0,'camping'),('sleeping_bag','gear','pack',True,0,'camping'),('sleeping_mat','gear','pack',True,0,'camping'),('stove','gear','pack',False,0,'camping'),
    ('camping_dishes','gear','pack',False,0,'camping'),('headlamp','gear','pack',False,0,'camping hike'),('bags','gear','pack',False,0,'overnight'),('gift','gear','pack',False,0,'visit'),
    ('water_bottle','food','pack',True,0,''),('snacks','food','pack',False,0,''),
    ('check_papers','docs','before',False,0,'abroad'),('vignette','docs','before',False,0,'car+abroad'),('car_check','gear','before',False,0,'car+overnight'),('check_in','docs','before',False,0,'plane'),('phone_abroad','tech','before',False,0,'abroad'),('offline_maps','tech','before',False,0,'abroad hike'),
    ('plants','other','before',False,0,'long'),('mail_stop','other','before',False,0,'long'),('neighbours','other','before',False,0,'long'),('empty_fridge','food','before',False,0,'long'),('charge_devices','tech','before',False,0,'overnight'),('pet_care','pets','before',False,0,'nopets+overnight'),
    ('windows','other','leave',False,0,''),('lights','other','leave',False,0,''),('stove_off','other','leave',False,0,''),('taps','other','leave',False,0,'long'),('unplug','other','leave',False,0,'overnight'),('heating','other','leave',False,0,'overnight'),('bins','other','leave',False,0,'overnight'),('lock_doors','other','leave',False,0,''),('keys','other','leave',False,0,''),
    ('unpack','other','back',False,0,'overnight'),('wash_clothes','clothes','back',False,0,'overnight'),('restock','food','back',False,0,'overnight'),('empty_mail','other','back',False,0,'long'),('water_plants','other','back',False,0,'long'),('heating_on','other','back',False,0,'overnight'),
)
KEYS={x[0]:x for x in CATALOG}

def empty(): return {'rows':[],'templates':[]}
def nights(trip): return (date.fromisoformat(trip['end'])-date.fromisoformat(trip['start'])).days
def bugs(trip):
    """Is it the time of year for mosquitoes? May to September, south of the equator November to March, and not where it is cold."""
    if 'cold' in trip['weather'] and 'warm' not in trip['weather']: return False
    months=(11,12,1,2,3) if trip.get('geo') and trip['geo'][0]<0 else (5,6,7,8,9); first,last=date.fromisoformat(trip['start']),date.fromisoformat(trip['end'])
    return any((first+timedelta(days=n)).month in months for n in range((last-first).days+1))
def tags(trip,has_pets=False):
    found={*trip['kinds'],*trip['weather'],trip['transport']}; n=nights(trip)
    found|={k for k,on in (('overnight',n>0),('long',n>=5),('abroad',trip['abroad']),('laundry',trip['laundry']),('pets',bool(trip['pets'])),('nopets',has_pets and not trip['pets']),('bugs',bugs(trip))) if on}; found|={'rent'+x['kind'] for x in trip.get('rentals',[])}
    return found-{''}
def fits(rule,found): return not rule or any(set(part.split('+'))<=found for part in rule.split())
def amount(rule,trip):
    if not rule: return 0
    days=nights(trip)+1
    # Nobody carries three weeks of socks. With a washing machine on the way five days are enough.
    days=min(days,5 if trip['laundry'] else 14)
    return days if rule=='day' else ceil(days/3)

def suggest(trip,has_pets=False):
    """What this trip needs, as (key, group, phase, person, how many)."""
    found=tags(trip,has_pets); out=[]
    for key,group,phase,each,number,rule in CATALOG:
        if fits(rule,found): out+=[(key,group,phase,who,amount(number,trip)) for who in (trip['people'] if each else [''])]
    return out

def fresh_item(user,key='',words='',group='other',phase='pack',person='',qty=0,private=False):
    return {'id':uuid4().hex[:12],'key':key,'text':words,'group':group,'phase':phase,'person':person,'qty':qty,'private':private,'by':user if private else '','done':'','done_by':''}

def refill(trip,has_pets=False):
    """Bring the suggestions in line with the trip. What somebody ticked, wrote or removed stays as it is."""
    want={(k,p):(g,phase,n) for k,g,phase,p,n in suggest(trip,has_pets)}; gone=set(map(tuple,trip['gone']))
    trip['items']=[x for x in trip['items'] if not x['key'] or x['done'] or x.get('kept') or (x['key'],x['person']) in want]
    have={}
    for x in trip['items']:
        if x['key']: have[(x['key'],x['person'])]=x
        if x['person'] and x['person'] not in trip['people']: x['person']=''
        if x.get('taker') and (x['person'] or x['taker'] not in trip['people']): x['taker']=''
    for (key,who),(group,phase,n) in want.items():
        row=have.get((key,who))
        if row:
            if not row['done'] and not row.get('kept'): row['qty']=n
        elif (key,who) not in gone and len(trip['items'])<MAX_ITEMS: trip['items'].append(fresh_item('',key,'',group,phase,who,n))
    order={x[0]:n for n,x in enumerate(CATALOG)}
    trip['items'].sort(key=lambda x:order.get(x['key'],len(order)))

def _choices(value,allowed):
    if not isinstance(value,list) or any(not isinstance(x,str) or x not in allowed for x in value): raise ValueError('Ungültige Eingabe.')
    return [x for x in allowed if x in value]
def _day(value):
    try: found=date.fromisoformat(value) if isinstance(value,str) and len(value)==10 else None
    except ValueError: found=None
    if not found or not 2000<=found.year<=2200: raise ValueError('Ungültiges Datum.')
    return found
def _clock(value):
    if value in (None,''): return ''
    if not isinstance(value,str) or len(value)!=5 or value[2]!=':' or not (value[:2]+value[3:]).isdecimal() or not value.isascii() or int(value[:2])>23 or int(value[3:])>59: raise ValueError('Ungültige Uhrzeit.')
    return value
def _link(value):
    value=text(value or '',500)
    if value and not value.casefold().startswith(('https://','http://')): value='https://'+value
    if value and (len(value)>500 or any(c.isspace() for c in value)): raise ValueError('Bitte den Link prüfen.')
    return value
def _mail(value):
    value=text(value or '',120)
    if value and (any(c.isspace() or c in '<>,;"' for c in value) or not 0<value.find('@')<len(value)-1 or value.count('@')!=1): raise ValueError('Bitte die E-Mail-Adresse prüfen.')
    return value
def clean_stay(x):
    """Where they stay, how to get there and when. Everything is optional."""
    return {'stay':text(x.get('stay',''),80),'address':' '.join(text(x.get('address',''),200).split()),'geo':point(x.get('geo')),'phone':text(x.get('phone',''),40),'link':_link(x.get('link','')),'booking':text(x.get('booking',''),60),
        'host':text(x.get('host',''),80),'email':_mail(x.get('email','')),'host_address':' '.join(text(x.get('host_address',''),200).split()),'arrive_at':_clock(x.get('arrive_at')),'pause':whole(x.get('pause',-1),-1,240),'drive':flag(x.get('drive',False)),
        'leave_at':_clock(x.get('leave_at')),'checkin':_clock(x.get('checkin')),'checkout':_clock(x.get('checkout'))}
def clean_stop(x):
    start,end=_day(x.get('start')),_day(x.get('end') or x.get('start')); value={k:v for k,v in clean_stay(x).items() if k in trip_route.STAY}
    if end<start: raise ValueError('Das Ende liegt vor dem Beginn.')
    row={'place':text(x.get('place',''),80),'start':start.isoformat(),'end':end.isoformat(),**value}
    if not any(row[k] for k in ('place','stay','address')): raise ValueError('Bitte einen Ort eintragen.')
    return row
def clean_rental(x):
    start,end=_day(x.get('start')),_day(x.get('end') or x.get('start')); kind=x.get('kind','car'); first,last=_clock(x.get('start_at')),_clock(x.get('end_at')); name=text(x.get('name',''),60)
    if kind not in trip_rentals.KINDS: raise ValueError('Ungültige Eingabe.')
    if kind=='other' and not name: raise ValueError('Bitte einen Namen eintragen.')
    if end<start or end==start and first and last and last<first: raise ValueError('Die Rückgabe liegt vor der Abholung.')
    if (end-start).days>trip_route.MAX_DAYS: raise ValueError('Ungültiger Zeitraum.')
    stay=clean_stay(x)
    return {'kind':kind,'name':name,'start':start.isoformat(),'end':end.isoformat(),'start_at':first,'end_at':last,'back_address':' '.join(text(x.get('back_address',''),200).split()),'note':text(x.get('note',''),300),**{k:stay[k] for k in ('address','geo','phone','link','booking','host','email')}}
def places_of(trip): return {trip_route.MAIN,*(x['id'] for k in ('stops','rentals') for x in trip.get(k,[]))}
def clean_trip(x,people,pets):
    start,end=_day(x.get('start')),_day(x.get('end') or x.get('start'))
    if end<start: raise ValueError('Das Ende liegt vor dem Beginn.')
    if (end-start).days>366: raise ValueError('Ungültiger Zeitraum.')
    transport=x.get('transport',''); weather=x.get('forecast','')
    if transport not in TRANSPORT: raise ValueError('Ungültige Eingabe.')
    if not isinstance(weather,str) or weather and (not weather.startswith('weather.') or len(weather)>200): raise ValueError('Ungültige Wetterquelle.')
    remind=whole(x.get('remind',2),0,7)
    if remind not in REMIND: raise ValueError('Ungültige Eingabe.')
    return {'title':text(x.get('title',''),80,True),'place':text(x.get('place',''),80),'start':start.isoformat(),'end':end.isoformat(),'kinds':_choices(x.get('kinds',[]),KINDS),'transport':transport,'weather':_choices(x.get('weather',[]),WEATHER),
        'people':_choices(x.get('people',[]),list(people)),'pets':_choices(x.get('pets',[]),list(pets)),'laundry':flag(x.get('laundry',False)),'abroad':flag(x.get('abroad',False)),'note':text(x.get('note',''),1000),'remind':remind,'forecast':weather,'away':flag(x.get('away',False)),**clean_stay(x)}
def clean_item(x,trip,user):
    group,phase,person=x.get('group','other'),x.get('phase','pack'),x.get('person','')
    if group not in GROUPS or phase not in PHASES: raise ValueError('Ungültige Eingabe.')
    if person and person not in trip['people']: raise ValueError('Person nicht gefunden.')
    return {'group':group,'phase':phase,'person':person,'qty':whole(x.get('qty',0),0,999),'private':(private:=flag(x.get('private',False))),'by':user if private else ''}
def seen(item,user): return not item['private'] or bool(user) and item['by']==user

def _tidy(box,today):
    # Old trips stay for a while, because their list is the best start for the next one.
    edge=(today-timedelta(days=KEEP)).isoformat(); box['rows']=[x for x in box['rows'] if x['end']>=edge]

def change_trips(data,payload,now,user,actor,person,names,admin=False,child=False,shopping=None,pool=None):
    """shopping(name): puts something on the shopping list. pool(payment, payload): puts what was paid into the shared kitty."""
    action=payload.get('action'); box=data.setdefault('trips',empty()); rows=box['rows']; today=now.date(); clock=stamp(now); trip_entry.tidy(data,today)
    pets={x['id'] for x in data.get('pets',[]) if not x.get('archived')}
    if action=='trip_save':
        old=find(rows,payload['id'],'Reise nicht gefunden.') if payload.get('id') else None
        value=clean_trip({**(old or {}),**payload},names,pets)
        # A new address without a new pin: the old pin would point to the wrong house.
        if old and 'geo' not in payload and value['address']!=old.get('address',''): value['geo']=None
        if old:
            if old.get('stops') and (value['start'],value['end'])!=(old['start'],old['end']):
                value['stops']=trip_route.carried(old,value['start'],value['end']); trip_route.check({**old,**value})
            # The whole trip moved: what they rent there moves along.
            shift=trip_route.apart(old['start'],value['start'])
            if shift and old.get('rentals') and shift==trip_route.apart(old['end'],value['end']):
                for x in old['rentals']: x.update(start=trip_route.moved(x['start'],shift),end=trip_route.moved(x['end'],shift),told=[])
            if value['start']!=old['start'] or value['remind']!=old['remind']: old['told']=[]
            old.update(value); trip=old
        else:
            _tidy(box,today); rows=box['rows']
            if len(rows)>=MAX_TRIPS: raise ValueError('Mehr Einträge sind nicht möglich.')
            if value['end']<today.isoformat(): raise ValueError('Diese Reise ist schon vorbei.')
            trip={'id':uuid4().hex,**value,'items':[],'gone':[],'told':[],'stops':[],'rentals':[],'pays':[],'purse':trip_purse.empty(),'by':user,'actor':str(actor)[:100],'created':clock}
            source=None
            if payload.get('template'): source=find(box['templates'],payload['template'],'Vorlage nicht gefunden.')['items']
            elif payload.get('copy'):
                last=find(rows,payload['copy'],'Reise nicht gefunden.'); source=[x for x in last['items'] if seen(x,user)]
                if last.get('stops') and flag(payload.get('copy_stops',False)):
                    trip['stops']=[{**x,'id':uuid4().hex[:12],'booking':'','grew':[0,0]} for x in trip_route.carried(last,value['start'],value['end'])]; trip_route.check(trip)
                if flag(payload.get('copy_stops',False)) and last.get('purse'): trip['purse']=trip_purse.carried(last['purse'])
                if flag(payload.get('copy_stops',False)): trip['rentals']=trip_rentals.carried(last.get('rentals',[]),trip_route.apart(last['start'],value['start']))
            for x in source or []: trip['items'].append({**fresh_item(user,x['key'],x['text'],x['group'],x['phase'],x['person'] if x['person'] in trip['people'] else '',x['qty'],x.get('private',False)),**({'kept':True} if x['key'] else {})})
            for x in listed_words(payload.get('words',[])): trip['items'].append(fresh_item(user,'',x))
            rows.append(trip)
        if flag(payload.get('suggest',True)): refill(trip,bool(pets))
        rows.sort(key=lambda x:(x['start'],x['id'])); trip_days.follow(data,trip,today,person,admin,again=flag(payload.get('mark',False))); return trip
    if action=='trip_template_delete': box['templates'].remove(find(box['templates'],payload.get('id'),'Vorlage nicht gefunden.')); return
    if action=='trip_skip': return trip_days.skip(data,payload)
    trip=find(rows,payload.get('id'),'Reise nicht gefunden.')
    if child and person not in trip['people']: raise ValueError('Reise nicht gefunden.')
    def own(rid):
        row=find(trip['items'],rid)
        if not seen(row,user) or child and row['person'] not in ('',person): raise ValueError('Eintrag nicht gefunden.')
        return row
    if action in ('trip_stop_save','trip_stop_delete'):
        stops=trip.setdefault('stops',[]); old=find(stops,payload['stop'],'Zwischenstopp nicht gefunden.') if payload.get('stop') or action=='trip_stop_delete' else None
        if action=='trip_stop_delete':
            value=trip_route.without(trip,old); trip_entry.drop(data,trip,old['id'])
            for x in trip.get('pays',[]): x['place']='' if x['place']==old['id'] else x['place']
        else:
            fresh={'id':old['id'] if old else uuid4().hex[:12],**clean_stop({**(old or {}),**{k:v for k,v in payload.items() if k!='id'}})}
            if old and 'geo' not in payload and fresh['address']!=old['address']: fresh['geo']=None
            value=trip_route.put(trip,fresh,old)
            if 'drive' in payload: value['drive']=flag(payload['drive'])
        if value['start']!=trip['start']: trip['told']=[]
        moved=(value['start'],value['end'])!=(trip['start'],trip['end']); trip.update(value)
        if moved: refill(trip,bool(pets)); rows.sort(key=lambda x:(x['start'],x['id'])); trip_days.follow(data,trip,today,person,admin)
    elif action in trip_rentals.ACTIONS: trip_rentals.change(trip,payload,clean_rental); refill(trip,bool(pets))
    elif action in trip_purse.ACTIONS: trip_purse.change(trip,payload,now,user,actor,person,names)
    elif action in trip_pays.ACTIONS:
        # With a purse of its own the trip needs no other one.
        own_=trip['purse'] if (trip.get('purse') or {}).get('on') else None
        def purse(pay,call):
            payer=call.get('payer') or person; trip_purse.spend(trip,{'title':call.get('title') or trip['title'],'cents':pay['cents'],'date':call.get('when') or None,'payer':payer,'people':{x:1 for x in trip_purse.everybody(trip,names)}},now,user,actor,names)
        trip_pays.change(trip,payload,now,actor,places_of(trip),purse if own_ else pool,{**names,**trip_purse.everybody(trip,names)})
    elif action in trip_entry.ACTIONS: trip_entry.change(data,trip,payload,{trip_route.MAIN,*(x['id'] for x in trip.get('stops',[]))},trip_entry.may(trip,person,admin))
    elif action=='trip_delete': rows.remove(trip); trip_entry.tidy(data,today); trip_days.follow(data,trip,today,person,admin,gone=True)
    elif action=='trip_item_add':
        value=clean_item(payload,trip,user); key=payload.get('key') or ''
        # One thing for several people is one thing for each of them, so that everybody ticks the own one.
        everyone=_choices(payload.get('people') or [],trip['people']) or [value['person']]
        taker='' if child or value['private'] else _taker(payload,trip)
        if child: value.update(private=False,by='',phase='pack'); everyone=[person]
        if key and key not in KEYS: raise ValueError('Ungültige Eingabe.')
        words=[''] if key else listed_words(payload.get('words'),True)
        if len(trip['items'])+len(words)*len(everyone)>MAX_ITEMS: raise ValueError('Mehr Einträge sind nicht möglich.')
        have={(x['key'] or x['text'].casefold(),x['person']) for x in trip['items'] if seen(x,user)}
        for who in everyone:
            if key: trip['gone']=[x for x in trip['gone'] if x!=[key,who]]
            trip['items'].extend({**fresh_item(user,key,x),**value,'person':who,**({'taker':taker} if taker and not who else {}),**({'kept':True} if key else {})} for x in words if (key or x.casefold(),who) not in have)
    elif action=='trip_item_edit':
        row=own(payload.get('item')); value=clean_item({**row,**payload},trip,row['by'] or user); words=text(payload.get('text',row['text']),120)
        if words!=row['text'] or not row['key']:
            if not words: raise ValueError('Bitte einen Namen eintragen.')
            # A renamed suggestion is an own thing from now on, and the suggestion does not come back.
            if row['key']: trip['gone'].append([row['key'],row['person']]); row['key']=''
        if row['key'] and value['person']!=row['person']: trip['gone'].append([row['key'],row['person']])
        row.update(value,text=words)
        if row['key']: row['kept']=True
        # Who takes care of it only matters for what belongs to everybody.
        if row['person'] or row['private']: row['taker']=''
        elif 'taker' in payload: row['taker']=_taker(payload,trip)
    elif action=='trip_item_delete':
        for rid in _some(payload.get('items')):
            row=own(rid); trip['items'].remove(row)
            if row['key']: trip['gone'].append([row['key'],row['person']])
        trip['gone']=trip['gone'][-MAX_ITEMS:]
    elif action=='trip_item_toggle':
        done=flag(payload.get('done'))
        for rid in _some(payload.get('items')): own(rid).update(done=clock if done else '',done_by=str(actor)[:60] if done else '')
    elif action=='trip_item_take':
        for rid in _some(payload.get('items')):
            row=own(rid)
            if row['person'] or row['private']: raise ValueError('Ungültige Eingabe.')
            row['taker']=_taker(payload,trip)
    elif action=='trip_shop':
        if shopping is None: raise ValueError('Einkaufsliste ist deaktiviert.')
        for x in listed_words(payload.get('words'),True): shopping(x)
    elif action=='trip_template_save':
        name=text(payload.get('name',''),60,True); same=next((x for x in box['templates'] if x['name'].casefold()==name.casefold()),None)
        if not same and len(box['templates'])>=MAX_TEMPLATES: raise ValueError('Mehr Einträge sind nicht möglich.')
        # A present that somebody hides must not show up in a template either.
        items=[{k:x[k] for k in ('key','text','group','phase','person','qty')} for x in trip['items'] if not x['private']]
        if same: same['items']=items
        else: box['templates'].append({'id':uuid4().hex,'name':name,'items':items})
    else: raise ValueError('Unbekannte Aktion.')
    return trip

def _taker(payload,trip):
    who=payload.get('taker') or ''
    if not isinstance(who,str) or who and who not in trip['people']: raise ValueError('Person nicht gefunden.')
    return who
def book(data,payload,now,user,actor,person,names,pay,_=None):
    """What was paid for the trip, split between those who come along."""
    trip=find(data['trips']['rows'],payload.get('id'),'Reise nicht gefunden.'); payer=payload.get('payer') or person
    kitty.add(data,{'title':text(payload.get('title') or trip['title'],80,True),'category':'travel','cents':pay['cents'],**({'date':payload['when']} if payload.get('when') else {}),'payer':payer,'people':{x:1 for x in trip['people'] or [payer] if x in names}},now,user,actor,names)

def listed_words(value,required=False):
    if not isinstance(value,list) or len(value)>200 or required and not value: raise ValueError('Ungültige Eingabe.')
    return [text(x,120,True) for x in value]
def _some(value):
    if not isinstance(value,list) or not 1<=len(value)<=MAX_ITEMS or any(not isinstance(x,str) for x in value): raise ValueError('Ungültige Eingabe.')
    return list(dict.fromkeys(value))

def trips_view(data,today,user='',person='',admin=False,adults=()):
    box=data.get('trips') or empty()
    rows=[{**{k:v for k,v in x.items() if k not in ('by','gone','told','items','booked','stops','rentals','pays','purse')},'entry':trip_entry.view(data,x,trip_entry.may(x,person,admin),today),'purse':trip_purse.view(x,person),'rentals':trip_rentals.view(x),'stations':[y if y['stop'] else {k:v for k,v in y.items() if k not in trip_route.STAY} for y in trip_route.stations(x)],'legs':trip_route.legs(x),'pays':trip_pays.view(x),'yours':trip_pays.mine(x,person,adults),'nights':nights(x),'missing':trip_days.missing(data,x,today),'meanwhile':trip_days.meanwhile(data,x,today),'items':[{k:v for k,v in i.items() if k!='by'} for i in x['items'] if seen(i,user)]} for x in box['rows']]
    return {'rows':rows,'offers':trip_days.offers(data,today),'templates':[{'id':x['id'],'name':x['name'],'count':len(x['items'])} for x in box['templates']]}
def small_view(data,today,person='',child=False):
    """For children and displays. A child gets the own case and the things for everybody, a display only what is still open for all."""
    stamp_=today.isoformat(); out=[]
    for x in (data.get('trips') or empty())['rows']:
        if x['end']<stamp_ or child and person not in x['people']: continue
        items=[{**{k:i[k] for k in ('id','key','text','group','phase','person','qty','done')},**({'taker':i['taker']} if i.get('taker') else {})} for i in x['items'] if not i['private'] and i['phase'] in (('pack',) if child else ('before','pack','leave')) and (not child or i['person'] in ('',person))]
        out.append({**{k:x[k] for k in ('id','title','place','start','end','people')},'nights':nights(x),'items':items})
    return {'rows':out[:5]}

def where(trip): return ', '.join(x for x in (trip.get('stay',''),trip.get('address','')) if x) if trip.get('address') else trip['place']
def upcoming(data,today): return next((x for x in (data.get('trips') or empty())['rows'] if x['end']>=today.isoformat()),None)
def open_items(trip,person=None,today=None):
    """Still to do before leaving, without what somebody keeps to themselves."""
    return [x for x in trip['items'] if not x['done'] and not x['private'] and x['phase']!='back' and (person is None or x['person']==person or not x['person'] and x.get('taker','') in ('',person))]
def progress(trip): rows=[x for x in trip['items'] if not x['private'] and x['phase']!='back']; return len(rows),sum(bool(x['done']) for x in rows)
def trip_events(data,start,end,lang='de',zone=None):
    rows=[x for x in (data.get('trips') or empty())['rows'] if x['start']<=end.isoformat() and x['end']>=start.isoformat()]
    out=[{'uid':'trip-'+x['id'],'start':date.fromisoformat(x['start']),'end':date.fromisoformat(x['end'])+timedelta(days=1),'summary':x['title'],'location':where(x) or None,'description':x['note'] or None} for x in rows]
    # A stopover is an entry of its own, so that the calendar knows where they are that night.
    out+=[{'uid':'trip-'+x['id']+'-'+y['id'],'start':date.fromisoformat(y['start']),'end':date.fromisoformat(y['end'])+timedelta(days=y['end']==y['start']),'summary':x['title']+': '+(y['stay'] or y['place'] or y['address']),'location':', '.join(filter(None,(y['stay'],y['address'] or y['place']))) or None,'description':None}
        for x in rows for y in x.get('stops',[]) if y['start']<=end.isoformat() and y['end']>=start.isoformat()]
    first=lambda x:x['start'].date() if isinstance(x['start'],datetime) else x['start']
    out+=[y for x in rows for y in trip_rentals.events(x,lang,tx,zone) if start<=first(y)<=end]
    return sorted(out,key=lambda x:(first(x),isinstance(x['start'],datetime),str(x['start']),-(x['end']-x['start']).days))

def notices(data,now,services):
    """Reminders in the evening: some days before as chosen, and the evening before leaving."""
    jobs=[]
    # Without a device nothing counts as sent. Right after an import the devices are off until somebody turns them on.
    if not 18<=now.hour<22 or not services: return jobs
    today=now.date()
    for x in (data.get('trips') or empty())['rows']:
        left=(date.fromisoformat(x['start'])-today).days
        if not x['remind'] or left<1: continue
        mark='start' if left==1 else 'early' if left<=x['remind'] else ''
        if not mark or mark in x['told'] or mark=='early' and 'start' in x['told']: continue
        x['told'].append(mark); phones={}
        for who in x['people'] or services:
            n=len(open_items(x,who))
            if services.get(who) and n: phones.setdefault(services[who],(who,n))
        jobs+=[{'service':k,'to':who,'title':x['title'],'days':left,'open':n,'leave':x.get('leave_at','')} for k,(who,n) in phones.items()]
    return jobs
def message(job,lang,tx):
    when=tx(lang,'Morgen geht es los.','You leave tomorrow.') if job['days']==1 else tx(lang,'In {n} Tagen geht es los.','You leave in {n} days.').format(n=job['days'])
    if job['days']==1 and job.get('leave'): when+=' '+tx(lang,'Abfahrt um {time}.','Leaving at {time}.').format(time=job['leave'])
    return job['title'],when+' '+tx(lang,'Noch offen auf deiner Packliste: {n}','Still open on your packing list: {n}').format(n=job['open'])

def add_action(data,call,now,names,person=''):
    """An automation or a voice assistant adds something. Without a name of the trip the next one is meant."""
    rows=[x for x in (data.get('trips') or empty())['rows'] if x['end']>=now.date().isoformat()]; wish=(call.get('trip') or '').strip().casefold()
    trip=next((x for x in rows if not wish or x['title'].casefold()==wish or x['place'].casefold()==wish),None)
    if trip is None: raise ValueError('No such trip is planned.' if wish else 'No trip is planned.')
    if person and person not in trip['people']: raise ValueError('This person does not come along.')
    change_trips(data,{'action':'trip_item_add','id':trip['id'],'words':[call['name']],'person':person},now,'','Home Assistant','',names)
    return {'trip':trip['title'],'item':call['name'],'open':len(open_items(trip))}

def _item(x):
    key=x.get('key','')
    if key and key not in KEYS: raise ValueError('Ungültige Eingabe.')
    if x.get('group') not in GROUPS or x.get('phase') not in PHASES: raise ValueError('Ungültige Eingabe.')
    return {'key':key,'text':text(x.get('text',''),120,not key),'group':x['group'],'phase':x['phase'],'person':text(x.get('person',''),64),'qty':whole(x.get('qty',0),0,999)}
def restore(value):
    out=empty(); known=lambda ids:{x:x for x in ids if isinstance(x,str)} if isinstance(ids,list) else {}
    for x in listed(value.get('rows',[]),MAX_TRIPS*5):
        row={'id':x['id'],**clean_trip(x,known(x.get('people')),known(x.get('pets'))),'by':text(x.get('by',''),64),'actor':text(x.get('actor',''),100),'created':stamp(moment(x.get('created'))),'told':[],'booked':[[text(a,64),_day(b).isoformat(),_day(c).isoformat()] for a,b,c in x.get('booked',[])][:200],
            'gone':[[text(a,40),text(b,64)] for a,b in x.get('gone',[])][:MAX_ITEMS]}
        row['stops']=trip_route.in_order([{'id':y['id'],**clean_stop(y),'grew':[whole(n,0,trip_route.MAX_DAYS) for n in (y.get('grew') or [0,0])][:2]} for y in listed(x.get('stops',[]),trip_route.MAX_STOPS)]); trip_route.check(row)
        row['rentals']=[{'id':y['id'],**clean_rental(y),'told':[]} for y in listed(x.get('rentals',[]),trip_rentals.MAX_RENTALS)]
        row['purse']=trip_purse.restore(x.get('purse'))
        row['pays']=trip_pays.restore(x.get('pays',[]),places_of(row))
        row['items']=[{'id':i['id'],**_item(i),'private':flag(i.get('private',False)),'by':text(i.get('by',''),64),'done':stamp(moment(i['done'])) if i.get('done') else '','done_by':text(i.get('done_by',''),60),**({'kept':True} if i.get('kept') is True else {}),**({'taker':i['taker']} if not i.get('person') and i.get('taker') in row['people'] else {})} for i in listed(x.get('items',[]),MAX_ITEMS)]
        out['rows'].append(row)
    out['skipped']=[text(x,20) for x in value.get('skipped',[])][-trip_days.MAX_SKIPPED:]
    out['templates']=[{'id':x['id'],'name':text(x.get('name',''),60,True),'items':[_item(i) for i in x.get('items',[])][:MAX_ITEMS]} for x in listed(value.get('templates',[]),MAX_TEMPLATES)]
    return out
