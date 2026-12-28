"""The invented household of the demo on the website. Every entry goes through the same actions the app uses.

All names, places and amounts are made up. Dates move along with the day of the visit.
"""
import math
import random
from datetime import datetime,time,timedelta
from uuid import UUID
import home

USERS={'alex':('Alex',True),'sam':('Sam',True),'mia':('Mia',False)}
ON=('challenges','vehicles','rewards','family','finance','shopping','recipes','meals','pantry','inventory','maintenance','pets','timetable','medicine','todos','cycle','kitty','booking','polls','board','trips','vitals')

def states(hass,de):
    tr=lambda a,b:a if de else b; put=hass.states.put
    for key,(name,_) in USERS.items(): put('person.'+key,'home' if key!='sam' else 'not_home',{'friendly_name':name,'user_id':key})
    put('weather.home','partlycloudy',{'friendly_name':tr('Zuhause','Home'),'temperature':14,'temperature_unit':'°C','humidity':62,'wind_speed':11,'wind_speed_unit':'km/h','supported_features':3})
    put('light.living_room','on',{'friendly_name':tr('Wohnzimmer','Living room'),'brightness':180,'supported_color_modes':['brightness'],'color_mode':'brightness'})
    put('light.kitchen','off',{'friendly_name':tr('Küche','Kitchen'),'supported_color_modes':['brightness']})
    put('switch.coffee','off',{'friendly_name':tr('Kaffeemaschine','Coffee machine')})
    put('sensor.outdoor','13.6',{'friendly_name':tr('Draußen','Outside'),'unit_of_measurement':'°C','device_class':'temperature','state_class':'measurement'})
    put('sensor.washer','42',{'friendly_name':tr('Waschmaschine Restzeit','Washer time left'),'unit_of_measurement':'min'})
    put('sun.sun','above_horizon',{'friendly_name':'Sun'})
    days=('partlycloudy','sunny','rainy','cloudy','sunny','partlycloudy','rainy')
    def forecast(kind):
        start=home.start_of_local_day()
        if kind=='hourly': return [{'datetime':(home.now().replace(minute=0,second=0,microsecond=0)+timedelta(hours=i)).isoformat(),'condition':days[(i//6)%7],'temperature':14-abs(6-i%24)*.5,'precipitation_probability':10*(i%5)} for i in range(24)]
        return [{'datetime':(start+timedelta(days=i)).isoformat(),'condition':days[i],'temperature':[15,18,12,14,19,17,11][i],'templow':[7,8,6,5,9,8,4][i],'precipitation':[0,0,6,1,0,0,8][i],'precipitation_probability':[10,0,80,30,0,10,90][i]} for i in range(7)]
    hass.forecast=forecast

def calendars(hass,de):
    tr=lambda a,b:a if de else b; today=home.now().date(); zone=home.Clock.zone; count=[0]
    def at(day,hour,minutes,title,place='',rule='',text=''):
        count[0]+=1; start=datetime.combine(today+timedelta(days=day),time(*(hour if isinstance(hour,tuple) else (hour,0))),zone)
        return {'uid':f'demo-{count[0]}','start':start,'end':start+timedelta(minutes=minutes),'summary':title,'location':place,'description':text,'rrule':rule}
    def whole(day,length,title):
        count[0]+=1; return {'uid':f'demo-{count[0]}','start':today+timedelta(days=day),'end':today+timedelta(days=day+length),'summary':title,'location':'','description':'','rrule':''}
    week=today.weekday()
    family=[at(0,(18,30),60,tr('Abendessen mit Oma','Dinner with Grandma')),at(1,(16,0),45,tr('Zahnarzt Mia','Dentist Mia'),tr('Praxis Am Park','Park Lane Practice')),whole(4,3,tr('Wochenende an der See','Weekend by the sea')),
        at(2,(19,0),90,tr('Elternabend','Parents’ evening'),tr('Grundschule','Primary school')),at(9,(11,0),180,tr('Geburtstag von Opa','Grandpa’s birthday')),at(-2,(15,0),120,tr('Spielplatz mit Freunden','Playground with friends')),at(6,(10,0),60,tr('Schornsteinfeger','Chimney sweep')),at(13,(17,0),60,tr('Autowerkstatt','Car workshop'))]
    alex=[at(-week,(9,0),60,tr('Teamrunde','Team meeting'),'','FREQ=WEEKLY'),at(1-week,(18,0),90,tr('Lauftreff','Running group'),tr('Stadtpark','City park'),'FREQ=WEEKLY'),at(3,(13,0),60,tr('Friseur','Hairdresser'))]
    kids=[at(2-week,(16,0),60,tr('Turnen Mia','Gymnastics Mia'),tr('Sporthalle','Sports hall'),'FREQ=WEEKLY'),at(3-week,(15,30),45,tr('Gitarre Leo','Guitar Leo'),tr('Musikschule','Music school'),'FREQ=WEEKLY'),at(5,(14,0),180,tr('Kindergeburtstag bei Finn','Birthday party at Finn’s'))]
    found=home.Calendars()
    for key,name,rows in (('calendar.family',tr('Familie','Family'),family),('calendar.alex','Alex',alex),('calendar.kids',tr('Kinder','Kids'),kids)):
        found[key]=home.Calendar(key,name,rows); hass.states.put(key,'off',{'friendly_name':name,'supported_features':7})
    hass.data['calendars']=found

BEFORE=14; SPENT={11:8450,7:5210,3:6935,1:3995}
async def fill(hass,de,users,problems,moment):
    """`moment` is today. The clock has to stand on the Monday two weeks before when this starts."""
    tr=lambda a,b:a if de else b; today=moment.date(); d=lambda n:(today+timedelta(days=n)).isoformat(); week=today.weekday()
    async def ask(kind,payload=None,who='alex',**more):
        answer=await home.call(hass,users[who],{'type':'haushalt_planer/'+kind,**({'payload':payload} if payload is not None else {}),**more})
        if 'error' in answer: problems.append((kind,(payload or {}).get('action'),answer['error']['message'])); return {}
        return answer['result'] or {}
    do=lambda action,who='alex',**p:ask('change',{'action':action,**p},who)
    all_days=[0,1,2,3,4,5,6]; g=await ask('get')
    people=[dict(id='alex',name='Alex',days=all_days,budget=300,entity='person.alex',homeoffice=[2,4]),dict(id='sam',name='Sam',days=all_days,budget=300,entity='person.sam'),
        dict(id='mia',name='Mia',days=all_days,budget=90,entity='person.mia'),dict(id='leo',name='Leo',days=[0,2,4,5,6],budget=60)]
    rooms=[dict(id='kitchen',name=tr('Küche','Kitchen')),dict(id='bath',name=tr('Bad','Bathroom')),dict(id='living',name=tr('Wohnzimmer','Living room')),dict(id='kids',name=tr('Kinderzimmer','Kids’ room')),dict(id='garden',name=tr('Garten','Garden'))]
    def task(key,name,**k): return {'id':key,'name':name,'planned':True,'days':all_days,'count':1,'minutes':15,'mode':'weekly',**k}
    tasks=[task('dishes',tr('Spülmaschine ausräumen','Empty the dishwasher'),mode='daily',minutes=8,room_ids=['kitchen']),
        task('table',tr('Tisch decken','Set the table'),mode='daily',minutes=5,room_ids=['kitchen'],fixed='mia',routine_period='evening',reward_points=5),
        task('teeth',tr('Zimmer aufräumen','Tidy the room'),count=3,days=[0,2,4,5],minutes=10,room_ids=['kids'],fixed='leo',reward_points=8),
        task('bath',tr('Bad putzen','Clean the bathroom'),minutes=30,days=[week,(week+3)%7],room_ids=['bath'],checklist=[tr('Waschbecken','Sink'),tr('Dusche','Shower'),tr('Spiegel','Mirror')]),
        task('laundry',tr('Wäsche waschen','Do the laundry'),count=2,minutes=20),task('vacuum',tr('Staubsaugen','Vacuum'),count=2,minutes=25,room_ids=['living','kids']),
        task('bins',tr('Müll rausbringen','Take out the bins'),minutes=5,priority='high',days=[(week+1)%7]),task('plants',tr('Pflanzen gießen','Water the plants'),count=2,minutes=10,room_ids=['living'],fixed='mia',reward_points=6),
        task('beds',tr('Betten beziehen','Change the beds'),minutes=20,every=2),task('windows',tr('Fenster putzen','Clean the windows'),mode='monthly',minutes=60),
        task('shed',tr('Hochbeet vorbereiten','Prepare the raised bed'),mode='once',due_date=d(2),minutes=60,project=tr('Garten','Garden'),room_ids=['garden'],fixed='sam'),
        task('seeds',tr('Samen aussuchen','Choose the seeds'),mode='once',due_date=d(1),minutes=15,project=tr('Garten','Garden'),fixed='alex'),
        task('fence',tr('Zaun streichen','Paint the fence'),mode='once',due_date=d(8),minutes=120,project=tr('Garten','Garden')),task('gift',tr('Geschenk für Opa besorgen','Get a present for Grandpa'),mode='once',due_date=d(5),minutes=30,fixed='alex'),
        dict(id='attic',name=tr('Dachboden ausmisten','Clear out the attic'),planned=False),dict(id='photos',name=tr('Fotos sortieren','Sort the photos'),planned=False)]
    prefs={**g.get('preferences',{}),**{x+'_enabled':True for x in ON},'guide_done':True,'ai_enabled':False,'forecast_entity':'weather.home','holiday_region':'DE-NW','holiday_school':False,'holiday_public':False}
    # The family has been at it for two weeks: every day some chores get done, by whoever they belong to.
    chance=random.Random(7); by={'alex':'alex','sam':'sam','mia':'mia','leo':'alex'}
    for back in range(week+BEFORE,-1,-1):
        home.Clock.fixed=moment-timedelta(days=back)
        if back==week+BEFORE: await do('configure',revision=(await ask('get')).get('revision',0),preferences=prefs,people=people,rooms=rooms,tasks=tasks)
        for x in (await ask('get')).get('rows',[]):
            if x['date']==d(-back) and not x.get('done') and (x['task']=='dishes' if not back else chance.random()<.9): await do('toggle',by.get(x['person'],'alex'),id=x['id'],done=True)
        if back in SPENT: await do('shopping_spend_add',cents=SPENT[back])
    # ---- shopping, pantry, recipes, meals ----
    item=lambda n,q,c:dict(name=n,quantity=q,category=c)
    await do('shopping_add_many',items=[item(tr('Äpfel','Apples'),'1 kg','produce'),item(tr('Kürbis','Pumpkin'),'1','produce'),item(tr('Petersilie','Parsley'),tr('1 Bund','1 bunch'),'produce'),item(tr('Milch','Milk'),'2 l','dairy'),item(tr('Butter','Butter'),'250 g','dairy'),item(tr('Brot','Bread'),'1','bakery'),item(tr('Nudeln','Pasta'),'500 g','pantry'),item(tr('Spülmittel','Washing-up liquid'),'1','household'),item(tr('Erbsen','Peas'),'450 g','frozen')])
    g=await ask('get')
    for x in g.get('shopping',[])[4:6]: await do('shopping_toggle',id=x['id'],done=True)
    await do('shopping_budget_set',monthly_cents=65000)
    for name,amount,least,unit,category,place,days in ((tr('Reis','Rice'),1500,500,'g','pantry',tr('Küche','Kitchen'),200),(tr('Haferflocken','Oats'),400,500,'g','pantry',tr('Küche','Kitchen'),120),(tr('Joghurt','Yoghurt'),3,2,'piece','dairy',tr('Kühlschrank','Fridge'),2),(tr('Spinat','Spinach'),450,0,'g','frozen',tr('Tiefkühler','Freezer'),90),
            (tr('Tomaten in der Dose','Tinned tomatoes'),6,2,'piece','pantry',tr('Keller','Basement'),400),(tr('Eier','Eggs'),8,6,'piece','dairy',tr('Kühlschrank','Fridge'),9),(tr('Mehl','Flour'),2000,500,'g','pantry',tr('Küche','Kitchen'),180),(tr('Kaffee','Coffee'),250,250,'g','drinks',tr('Küche','Kitchen'),150)):
        await do('pantry_add',name=name,quantity=amount,minimum=least,unit=unit,category=category,location=place,expiry=d(days),note='')
    recipes=[(tr('Kürbissuppe','Pumpkin soup'),'35 min',tr('1 kg Kürbis\n2 Kartoffeln\n1 Zwiebel\n800 ml Gemüsebrühe\n100 ml Sahne\n1 Stück Ingwer','1 kg pumpkin\n2 potatoes\n1 onion\n800 ml vegetable stock\n100 ml cream\n1 piece ginger'),tr('Kürbis, Kartoffeln und Zwiebel würfeln.\nZwiebel 3 Minuten anschwitzen, Rest dazugeben.\nMit Brühe 20 Minuten kochen.\nPürieren, Sahne einrühren und abschmecken.','Dice pumpkin, potatoes and onion.\nFry the onion for 3 minutes, then add the rest.\nCook in the stock for 20 minutes.\nBlend, stir in the cream and season.'),True),
        (tr('Nudeln mit Tomatensauce','Pasta with tomato sauce'),'25 min',tr('500 g Nudeln\n2 Dosen Tomaten\n2 Knoblauchzehen\n3 EL Olivenöl\nBasilikum','500 g pasta\n2 tins tomatoes\n2 garlic cloves\n3 tbsp olive oil\nBasil'),tr('Knoblauch in Öl 1 Minute anbraten.\nTomaten dazugeben und 15 Minuten köcheln lassen.\nNudeln kochen und mit der Sauce mischen.','Fry the garlic in oil for 1 minute.\nAdd the tomatoes and simmer for 15 minutes.\nCook the pasta and mix with the sauce.'),True),
        (tr('Pfannkuchen','Pancakes'),'20 min',tr('250 g Mehl\n3 Eier\n500 ml Milch\n1 Prise Salz\nButter zum Braten','250 g flour\n3 eggs\n500 ml milk\n1 pinch salt\nButter for frying'),tr('Alles zu einem glatten Teig verrühren.\nTeig 10 Minuten ruhen lassen.\nPortionsweise von beiden Seiten goldbraun braten.','Whisk everything into a smooth batter.\nLeave to rest for 10 minutes.\nFry in batches until golden on both sides.'),False),
        (tr('Ofengemüse mit Feta','Roast vegetables with feta'),'45 min',tr('4 Möhren\n2 Paprika\n500 g Kartoffeln\n200 g Feta\n4 EL Olivenöl','4 carrots\n2 peppers\n500 g potatoes\n200 g feta\n4 tbsp olive oil'),tr('Gemüse in Stücke schneiden und mit Öl mischen.\nBei 200 °C 30 Minuten backen.\nFeta darüberbröseln und 5 Minuten weiterbacken.','Cut the vegetables and toss in oil.\nBake at 200 °C for 30 minutes.\nCrumble the feta on top and bake for another 5 minutes.'),False),
        (tr('Linsencurry','Lentil curry'),'30 min',tr('250 g rote Linsen\n400 ml Kokosmilch\n1 Zwiebel\n2 EL Currypaste\n300 g Reis','250 g red lentils\n400 ml coconut milk\n1 onion\n2 tbsp curry paste\n300 g rice'),tr('Zwiebel und Currypaste anbraten.\nLinsen, Kokosmilch und 300 ml Wasser dazugeben.\n15 Minuten köcheln, mit Reis servieren.','Fry onion and curry paste.\nAdd lentils, coconut milk and 300 ml water.\nSimmer for 15 minutes and serve with rice.'),False)]
    for title,took,ingredients,steps,best in recipes: await do('recipe_add',title=title,ingredients=ingredients,instructions=steps,categories=[tr('Hauptgericht','Main course')],totalTime=took,favorite=best,**{'yield':'4'})
    found=(await ask('recipe_read',{'action':'list'})).get('items') or []; recipe={x['title']:x['id'] for x in found}
    planned=set()
    for day,slot,number in ((0,'dinner',0),(1,'dinner',1),(2,'dinner',4),(3,'lunch',2),(3,'dinner',3),(-1,'dinner',3),(-2,'dinner',1),(7-week,'dinner',4),(8-week,'dinner',0)):
        if (day,slot) in planned: continue
        planned.add((day,slot))
        await do('meal_add',date=d(day),slot=slot,servings=4,recipe_id=recipe.get(recipes[number][0],''),base_servings=4,diners=['alex','sam','mia','leo'])
    await do('meal_add',date=d(0),slot='lunch',servings=2,title=tr('Reste von gestern','Leftovers')); await do('meal_add',date=d(5),slot='dinner',servings=4,title=tr('Pizza bestellen','Order pizza'))
    # ---- house, car, dog ----
    for title,months,due,kind in ((tr('Heizung warten','Service the heating'),12,14,'heating'),(tr('Rauchmelder testen','Test the smoke alarms'),6,80,'safety'),(tr('Wasserfilter wechseln','Change the water filter'),3,3,'filter')):
        await do('maintenance_add',name=title,category=kind,interval=months,unit='months',due=d(due))
    for name,category,room in ((tr('Waschmaschine','Washing machine'),'appliance','bath'),(tr('Fahrrad Mia','Mia’s bike'),'other',''),(tr('Bohrmaschine','Drill'),'tools','')): await do('inventory_add',name=name,category=category,room_id=room,location='',serial='',purchase_date=d(-400),warranty_until=d(330),notes='')
    car=(await do('vehicle_add',name=tr('Familienkombi','Family estate'),fuel='petrol',plate='AB-CD 123')).get('vehicles') or []
    if car:
        odometer=42100
        for day,litres,cents in ((-62,41.2,6880),(-47,38.6,6562),(-31,42.9,7250),(-16,39.8,6805),(-3,40.5,6845)):
            odometer+=610; await do('fuel_add',vehicle=car[-1]['id'],date=d(day),odometer=odometer,quantity=litres,price_cents=cents,fill='full',station=tr('Tankstelle Nord','North Station'),note='')
        await do('vehicle_service_add',vehicle=car[-1]['id'],title=tr('Ölwechsel','Oil change'),interval_months=12,interval_km=15000,last_date=d(-200),last_odometer=38000,next_date='',next_odometer=None)
    dog=(await do('pet_add',name='Luna',species='dog',sex='female',breed=tr('Labrador-Mischling','Labrador mix'),birthday=d(-1500))).get('pets') or []
    if dog:
        pid=dog[0]['id']; await do('pet_plan',id=pid,plan=[{'time':'07:30','kind':'food','amount':'180 g'},{'time':'08:00','kind':'walk'},{'time':'18:00','kind':'food','amount':'180 g'},{'time':'21:30','kind':'walk'}])
        await do('pet_care_save',id=pid,care={'kind':'vaccination','title':tr('Tollwut','Rabies'),'every':3,'unit':'years','next':d(12),'time':'','ahead':7,'note':''})
        for day,grams in ((-90,26500),(-40,27100),(-2,27500)): await do('pet_weight_add',id=pid,grams=grams,date=d(day))
        await do('pet_food_save',id=pid,food={'name':tr('Trockenfutter','Dry food'),'per_day':360,'pack':12000,'warn':7,'auto':False},stock=3200)
    # ---- living together ----
    for title,cents,day,payer in ((tr('Wocheneinkauf','Weekly shop'),8640,0,'alex'),(tr('Geschenk für Oma','Present for Grandma'),3500,-4,'sam'),(tr('Eintritt ins Museum','Museum tickets'),2400,-9,'sam')):
        await do('kitty_add',title=title,cents=cents,payer=payer,people={'alex':1,'sam':1},extra={},category='other' if day else 'food',note='',date=d(day))
    places={}
    for name,icon in ((tr('Waschmaschine','Washing machine'),'laundry'),(tr('Bad','Bathroom'),'bath'),(tr('Auto','Car'),'car')):
        for x in ((await do('booking_place_save',name=name,icon=icon,max_hours=0,note='')).get('bookings') or {}).get('places',[]): places[x['icon']]=x['id']
    for icon,who,day,start,end in (('laundry','sam',1,'17:00','19:00'),('car','alex',2,'08:00','16:30'),('bath','sam',1,'06:30','07:00')):
        if icon in places: await do('booking_add',who,place=places[icon],person=who,start=d(day)+'T'+start,end=d(day)+'T'+end,note='',remind=0)
    await do('poll_add',question=tr('Was machen wir am Samstag?','What shall we do on Saturday?'),note='',options=[tr('Zoo','Zoo'),tr('Schwimmbad','Swimming pool'),tr('Spiele zu Hause','Games at home')],multi=False,secret=False,open=True,kids=True,until='')
    vote=(await ask('get')).get('polls') or []
    if vote:
        for who,n in (('sam',0),('mia',1)): await do('poll_vote',who,id=vote[0]['id'],options=[vote[0]['options'][n]['id']])
    note=lambda **k: {'kind':'info','title':'','text':'','phone':'','mail':'','link':'','ssid':'','password':'','pinned':False,'everyone':True,**k}
    await do('board_save',**note(kind='rules',title=tr('Schuhe ins Regal','Shoes go on the shelf'),text=tr('Direkt nach dem Reinkommen.','Right after coming in.'),pinned=True))
    await do('board_save',**note(kind='contact',title=tr('Hausverwaltung','Property management'),text=tr('Montag bis Freitag, 9 bis 12 Uhr','Monday to Friday, 9 am to noon'),phone='+49 000 1234567'))
    # ---- school ----
    slots=[('08:00','08:45'),('08:50','09:35'),('09:55','10:40'),('10:45','11:30'),('11:50','12:35')]; grid=[dict(id=f's{i}',kind='lesson',title='',start=a,end=b) for i,(a,b) in enumerate(slots)]
    names=[(tr('Mathe','Maths'),'ocean','Ma',''),(tr('Deutsch','German') if de else 'English','red','De' if de else 'En',''),(tr('Englisch','French'),'amber','En' if de else 'Fr',''),(tr('Sport','PE'),'orange','Sp',tr('Sportbeutel','PE bag')),(tr('Kunst','Art'),'rose','Ku' if de else 'Ar',tr('Malkasten','Paint box')),(tr('Musik','Music'),'violet','Mu','')]
    subjects=[dict(name=n,color=c,short=s,room='104',teacher='',bring=b) for n,c,s,b in names]; table=((0,0,1,2,5),(1,4,4,0),(2,1,0,3,3),(0,1,5,2),(1,2,3,3))
    cells=[dict(name=names[k][0],day=day,slot=f's{i}',week=-1) for day,row in enumerate(table) for i,k in enumerate(row)]
    plan=(await do('timetable_add',person='mia',name=tr('Klasse 4a','Year 4'),start=d(-120),end=d(200),days=[0,1,2,3,4],grid=grid,subjects=subjects,cells=cells)).get('timetables') or []
    if plan:
        pid=plan[-1]['id']; subject=lambda i:next((x['id'] for x in plan[-1]['subjects'] if x['name']==names[i][0]),''); monday=7-week
        await do('timetable_work',id=pid,work=dict(kind='exam',subject=subject(0),title=tr('Bruchrechnung','Fractions'),date=d(monday+3),start='08:00',end='08:45',room='104',ahead=3))
        await do('timetable_work',id=pid,work=dict(kind='homework',subject=subject(1),title=tr('Buch Seite 42, Nr. 3','Book page 42, no. 3'),date=d(monday)))
        await do('timetable_change',id=pid,change=dict(date=d(monday+1),kind='event',title=tr('Wandertag','Hiking day'),start='08:15',end='13:00',bring=tr('Rucksack, Regenjacke','Backpack, rain jacket')))
    # ---- rewards ----
    await ask('access',{'action':'set_profile','user_id':'mia','role':'child','managed':False,'child_dashboard':'explorer','revision':(await ask('access',{'action':'admin_list'})).get('revision'),'actions':[],'shopping_list':''})
    for title,cost in ((tr('Kinoabend aussuchen','Choose the film night'),60),(tr('Eine Stunde länger aufbleiben','Stay up an hour longer'),40),(tr('Ausflug ins Schwimmbad','Trip to the pool'),150)): await ask('reward',{'action':'child_admin_add','revision':(await ask('get')).get('revision'),'title':title,'cost':cost,'user_id':'mia'})
    for title,cost in ((tr('Ausschlafen am Sonntag','Sleep in on Sunday'),50),(tr('Abend nur für mich','An evening to myself'),120)): await ask('reward',{'action':'add','revision':(await ask('get')).get('revision'),'title':title,'cost':cost})
    # ---- family ----
    async def plan(action,**p): await ask('platform',{'action':action,'revision':(await ask('platform',{'action':'family_plan_read'})).get('revision'),**p})
    await plan('family_goal_add',title=tr('Gemeinsam 20 Bücher lesen','Read 20 books together'),target=20,unit='count',reward=tr('Ausflug in den Zoo','Trip to the zoo'))
    await plan('family_activity_add',title=tr('Spieleabend','Games night'),date=d(6),kind='home')
    await plan('family_notice_add',title=tr('Oma kommt am Abend','Grandma is coming tonight'),message=tr('Wir essen um halb sieben.','Dinner is at half past six.'),expires=d(1),pinned=True,child_visible=True)
    # ---- the next trip ----
    trip=((await do('trip_save',title=tr('Woche an der See','A week by the sea'),place=tr('Boltenhagen','Boltenhagen'),start=d(4),end=d(10),kinds=['beach','kids'],transport='car',weather=['warm','rain'],people=['alex','sam','mia','leo'],pets=[],note=tr('Schlüssel liegt im Kasten am Haus.','The key is in the box at the house.'),remind=3)).get('trips') or {}).get('rows') or []
    if trip:
        done=[x['id'] for x in trip[0]['items'] if x['key'] in ('booking','car_check','sunscreen','cash','first_aid','underwear','socks')]
        await do('trip_item_add',id=trip[0]['id'],words=[tr('Drachen','Kite')],person='mia',group='fun')
        if done: await do('trip_item_toggle',id=trip[0]['id'],items=done,done=True)
    # ---- personal ----
    diary=(await ask('vitals',{'action':'save','profile':{'person':'alex','carers':[],'bp':True,'steps':[{'kind':'bp','times':['07:30','19:00'],'weekdays':[],'text':tr('Im Sitzen, nach fünf Minuten Ruhe','Sitting, after five minutes of rest')}]}})).get('id')
    if diary:
        for back in range(24,0,-1):
            swing=round(4*math.sin(back*1.7))
            for clock,up,down,beat in (('07:%02d'%(25+back%9),130+swing+back//6,81+swing//2+back//8,64+back%7),('19:%02d'%(back%12),125-swing+back//6,77-swing//2+back//8,69+back%5)):
                await ask('vitals',{'action':'add','id':diary,'at':d(-back)+'T'+clock,'s':up,'d':down,'p':beat})
    await ask('care',{'action':'save','medicine':dict(name=tr('Vitamin D','Vitamin D'),person='alex',kind='daily',dose=tr('1 Tablette','1 tablet'),times=['08:00'],stock=40)})
    work=(await ask('todos',{'action':'list_save','list':{'name':tr('Arbeit','Work'),'colour':'sage'}})).get('id')
    for text,due in ((tr('Angebot durchlesen','Read the offer'),0),(tr('Urlaub eintragen','Enter holidays'),3),(tr('Rückmeldung an Kim','Reply to Kim'),1)): await ask('todos',{'action':'item_save','list':work,'item':{'text':text,'due':d(due)}})
    book=UUID(int=chance.getrandbits(128)).hex; await ask('private',{'module':'finance','action':'create','id':book,'name':tr('Haushaltskasse','Household money')})
    for n,(day,cents,way,category,note) in enumerate(((-20,320000,'income',tr('Gehalt','Salary'),''),(-19,98000,'expense',tr('Wohnen','Housing'),tr('Miete','Rent')),(-15,8900,'expense',tr('Strom','Electricity'),''),(-8,4200,'expense',tr('Freizeit','Leisure'),tr('Schwimmbad','Pool')),(-3,6845,'expense',tr('Auto','Car'),tr('Tanken','Fuel')))):
        books=await ask('private',{'module':'finance','action':'list'}); revision=next((b['revision'] for b in books if b['id']==book),1)
        await ask('private',{'module':'finance','area':'entry','action':'add','book_id':book,'id':UUID(int=chance.getrandbits(128)).hex,'revision':revision,'amount':cents,'direction':way,'status':'booked','date':d(day),'category':category,'note':note})
    # ---- start page and calendar ----
    layout=await ask('dashboard',{'action':'get'})
    if layout: await ask('dashboard',{'action':'save','layout':{**layout,'calendars':{'ids':['calendar.family','calendar.alex','calendar.kids'],'kinds':{},'dashboard':True,'people':{'alex':['calendar.alex'],'mia':['calendar.kids'],'leo':['calendar.kids']}}}})
