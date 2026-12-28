"""A fictional shared flat with a kitty, bookings, polls, a board and one deposit, answered by the real rules.

The browser tests draw the same file (tests/fixtures/flat-example.json). Rewrite it with ALLTAGSHUB_EXAMPLE=1.
"""
from datetime import datetime
from types import SimpleNamespace
from unittest.mock import patch

NOW=datetime(2027,1,12,12,40)  # a Tuesday
PEOPLE={'p':'Alex','m':'Kim','g':'Robin'}


def build(de,kitty,living,moves,planner):
    count=iter(range(1,100000)); fresh=lambda:SimpleNamespace(hex=format(next(count),'x').rjust(8,'0')+'0'*24)
    with patch.object(kitty,'uuid4',fresh),patch.object(living,'uuid4',fresh),patch.object(moves,'uuid4',fresh):
        return _build((lambda a,b:a) if de else (lambda a,b:b),kitty,living,moves,planner)


def _build(tr,kitty,living,moves,planner):
    data=planner.initial(); planner.configure(data,[{'id':k,'name':v,'days':[0,1,2,3,4,5,6],'absences':[]} for k,v in PEOPLE.items()],[],NOW.date())
    def do(rules,action,who='p',now=NOW,**extra): rules(data,{'action':action,**extra},now,'u-'+who,PEOPLE[who],who,PEOPLE,who=='p')
    def spend(who,title,cents,date,category,**extra): do(kitty.change_kitty,'kitty_add',who,title=title,cents=cents,payer=who,date=date,category=category,**{'people':{x:1 for x in PEOPLE},**extra})
    spend('g',tr('Strom','Power'),9600,'2027-01-04','energy')
    spend('m',tr('Pizzaabend','Pizza night'),4350,'2027-01-08','food',note=tr('Mit Trinkgeld','Tip included'))
    spend('p',tr('Putzmittel','Cleaning supplies'),1180,'2027-01-10','household')
    spend('p',tr('Wocheneinkauf','Weekly shop'),6240,'2027-01-12','food',extra={'m':450})
    do(kitty.change_kitty,'kitty_repeat_save','p',title='Internet',cents=3990,payer='p',people={x:1 for x in PEOPLE},category='internet',every='month',next='2027-01-15')
    do(kitty.change_kitty,'kitty_repeat_save','g',title=tr('Miete','Rent'),cents=129000,payer='g',people={'p':4,'m':3,'g':3},category='rent',every='month',next='2027-02-01')
    do(kitty.change_kitty,'kitty_pay','g',text='paypal.me/robin-example')
    book=living.change_bookings
    for name,icon,hours,note in ((tr('Waschmaschine','Washing machine'),'laundry',3,tr('Tür danach bitte offen lassen','Please leave the door open afterwards')),(tr('Parkplatz','Parking space'),'car',0,''),(tr('Wohnzimmer','Living room'),'sofa',0,'')):
        do(book,'booking_place_save',name=name,icon=icon,max_hours=hours,note=note)
    washer,parking,living_room=(x['id'] for x in data['bookings']['places'])
    do(book,'booking_add','m',place=washer,person='m',start='2027-01-12T17:00',end='2027-01-12T19:00'); do(book,'booking_add',place=washer,person='p',start='2027-01-12T19:30',end='2027-01-12T21:00',note=tr('Weiße Wäsche','Whites'),remind=10)
    do(book,'booking_add','g',place=parking,person='g',start='2027-01-12T08:00',end='2027-01-13T12:00'); do(book,'booking_add',place=living_room,person='p',start='2027-01-13T19:00',end='2027-01-13T23:00',weeks=4,note=tr('Spieleabend','Game night'))
    vote=living.change_polls
    do(vote,'poll_add',question=tr('Welches Sofa kaufen wir?','Which sofa do we buy?'),note=tr('Beide passen durch die Tür.','Both fit through the door.'),options=[tr('Das graue','The grey one'),tr('Das grüne','The green one'),tr('Keins von beiden','Neither')],multi=False,secret=False,open=True,kids=True,until='2027-01-14T20:00')
    do(vote,'poll_add','m',question=tr('Wann machen wir den großen Putz?','When is the big clean?'),note='',options=[tr('Samstag','Saturday'),tr('Sonntag','Sunday')],multi=True,secret=True,open=False,kids=False,until='')
    sofa,clean=(next(x for x in data['polls'] if x['multi'] is multi) for multi in (False,True))
    do(vote,'poll_vote','p',id=sofa['id'],options=[sofa['options'][1]['id']]); do(vote,'poll_vote','m',id=sofa['id'],options=[sofa['options'][1]['id']]); do(vote,'poll_vote','g',id=clean['id'],options=[clean['options'][0]['id']])
    board=living.change_board
    do(board,'board_save',kind='rules',title=tr('Ruhe ab 22 Uhr','Quiet after 10 pm'),text=tr('Unter der Woche ab 22 Uhr leise, am Wochenende ab Mitternacht.','Quiet after 10 pm on weekdays, after midnight at the weekend.'),pinned=True,everyone=True)
    do(board,'board_save',kind='wifi',title=tr('Gäste-WLAN','Guest Wi-Fi'),ssid='Example-Guest',password='only-an-example',text='')
    do(board,'board_save',kind='contact',title=tr('Hausverwaltung','Property management'),text=tr('Montag bis Freitag, 9 bis 12 Uhr','Monday to Friday, 9 am to noon'),phone='+49 000 1234567',mail='office@example.org')
    do(board,'board_save','m',kind='info',title=tr('Müllraum','Bin room'),text=tr('Der Schlüssel hängt neben der Wohnungstür.','The key hangs next to the front door.'))
    do(board,'meter_save',name=tr('Strom','Power'),kind='power',unit='kWh',number='1EMH00 000 000',place=tr('Keller links','Basement, on the left'),every=1)
    do(board,'meter_save',name=tr('Kaltwasser','Cold water'),kind='water',unit='m³',number='',place=tr('Bad','Bathroom'),every=12)
    power=data['board']['meters'][0]['id']
    for value,date in (('10234,5','2026-11-30'),('10391,2','2027-01-01')): do(board,'meter_read',id=power,value=value,date=date)
    moves.save_deposit(data,{'person':'m','cents':60000,'paid_on':'2026-03-01','holder':tr('Vermietung','Landlord'),'note':''},NOW.date(),'Kim')
    today=NOW.date(); views=lambda who,admin:{'kitty':kitty.kitty_view(data,today,'u-'+who,who,admin),'bookings':living.bookings_view(data,NOW,'u-'+who,who,admin),
        'polls':living.polls_view(data,NOW,'u-'+who,who,admin),'board':living.board_view(data,today),'moves':moves.moves_view(data,who,admin)}
    return {'people':[{'id':k,'name':v} for k,v in PEOPLE.items()],'admin':views('p',True),'member':views('m',False),
        'child':{'bookings':living.bookings_view(data,NOW,'u-m','m',small=True),'polls':living.polls_view(data,NOW,'','m',child=True),'board':living.board_view(data,today,shared=True)}}
