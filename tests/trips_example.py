"""Two fictional trips of a family, answered by the real rules. The browser tests draw the same file."""
import asyncio
from datetime import datetime
from importlib import import_module
from zoneinfo import ZoneInfo
from types import SimpleNamespace
from unittest.mock import patch

NOW=datetime(2027,6,24,17,30)  # a Thursday
PEOPLE={'p':'Alex','m':'Kim','k':'Mia'}

def build(de,trips,planner):
    count=iter(range(1,100000)); fresh=lambda:SimpleNamespace(hex=format(next(count),'x').rjust(12,'0')+'0'*20); tr=(lambda a,b:a) if de else (lambda a,b:b)
    with patch.object(trips,'uuid4',fresh),patch.object(trips.trip_pays,'uuid4',fresh),patch.object(trips.trip_rentals,'uuid4',fresh),patch.object(trips.trip_purse,'uuid4',fresh):
        data=planner.initial(); planner.configure(data,[{'id':k,'name':v,'days':[0,1,2,3,4,5,6],'absences':[]} for k,v in PEOPLE.items()],[],NOW.date()); data['settings']={**data.get('settings',{}),'trips_enabled':True}; planner.set_time_off(data,{'people':['m','k'],'new':{'kind':'away','start':'2027-10-16','end':'2027-10-23'}},NOW.date(),'p',True); data['meals']=[{'id':'soup','date':'2027-06-28','slot':'dinner','title':tr('Linsensuppe','Lentil soup'),'diners':[]}]; data['pantry']=[{'id':'milk','name':tr('Milch','Milk'),'quantity':1,'expiry':'2027-06-30'}]; data['pets']=[{'id':'luna','name':'Luna','archived':False}]
        do=lambda action,who='p',**extra: trips.change_trips(data,{'action':action,**extra},NOW,'u-'+who,PEOPLE[who],who,PEOPLE,admin=who=='p')
        sea=do('trip_save',away=True,title=tr('Ostsee','Baltic Sea'),place='Boltenhagen',start='2027-06-26',end='2027-07-03',kinds=['beach','kids'],transport='car',weather=['warm','rain'],people=['p','m','k'],pets=['luna'],laundry=True,note=tr('Der Schlüssel liegt im Kasten am Haus.','The key is in the box at the house.'),remind=3,
            stay=tr('Ferienhaus Seestern','Starfish cottage'),address='Strandweg 12, 23946 Boltenhagen',geo=[53.98858,11.20168],leave_at='09:00',checkin='16:00',checkout='10:00',phone='030 23125 000',booking='FH-4821',host=tr('Familie Muster','The Miller family'),email='seestern@example.com',drive=True)
        do('trip_item_add',id=sea['id'],words=[tr('Drachen','Kite'),tr('Muschelglas','Jar for shells')],person='k',group='fun'); do('trip_item_add','m',id=sea['id'],words=[tr('Geburtstagsgeschenk für Alex','Birthday present for Alex')],private=True)
        pick=lambda keys,who=None:[x['id'] for x in sea['items'] if x['key'] in keys and (who is None or x['person']==who)]
        do('trip_item_toggle',id=sea['id'],items=pick(('booking','car_check','vignette','sunscreen','cash','first_aid','underwear','tops','child_papers')),done=True)
        do('trip_item_toggle','m',id=sea['id'],items=pick(('swimwear','sun_hat','id_card','health_card','socks'),'m'),done=True)
        do('trip_template_save',id=sea['id'],name=tr('Strandurlaub','Beach holiday'))
        do('trip_pay_save',id=sea['id'],kind='deposit',cents=21000,due='2027-02-01',place='main'); do('trip_pay_done',id=sea['id'],pay=sea['pays'][0]['id'],done=True); do('trip_pay_save',id=sea['id'],kind='rest',cents=84000,due='2027-06-25',place='main',method='transfer',to=tr('Familie Muster','The Miller family'),iban='DE89 3704 0044 0532 0130 00',ref='FH-4821',stored={'id':'a'*24,'mime':'application/pdf','size':48210,'name':tr('Rechnung Seestern.pdf','Invoice Starfish.pdf')}); do('trip_pay_save',id=sea['id'],kind='security',cents=15000,place='main')
        do('trip_entry_save',id=sea['id'],place='main',where=tr('Schlüsselbox am Eingang','Key box at the entrance'),code='00815K'); do('trip_item_add',id=sea['id'],words=[tr('Grillkohle','Charcoal')],group='food',taker='m'); do('trip_item_take',id=sea['id'],items=pick(('snacks','card_games')),taker='p')
        do('trip_rental_save',id=sea['id'],kind='bike',host=tr('Radverleih am Hafen','Harbour bike rental'),address='Hafenweg 3, 23946 Boltenhagen',phone='030 23125 001',start='2027-06-28',start_at='10:00',end='2027-06-30',end_at='17:00')
        do('trip_save',title=tr('Wochenende in Hamburg','Weekend in Hamburg'),place='Hamburg',start='2027-08-13',end='2027-08-15',kinds=['city'],transport='train',people=['p','m'])
        tour=do('trip_save',away=True,title=tr('Rundreise Schweden','Tour of Sweden'),place='Smögen',start='2027-09-04',end='2027-09-14',kinds=['hike'],transport='car',people=['p','m','k'],abroad=True,remind=5,stay=tr('Hütte am Fjord','Cabin by the fjord'),address='Hamnvägen 8, Smögen',geo=[58.35345,11.22535],checkin='15:00',checkout='10:00',drive=True)
        do('trip_stop_save',id=tour['id'],stay=tr('Gasthof Zur Linde','Linden Inn'),place='Flensburg',address='Lindenallee 4, Flensburg',geo=[54.78431,9.43961],start='2027-09-03',end='2027-09-04',checkin='17:00',checkout='09:00',phone='030 23125 002')
        do('trip_stop_save',id=tour['id'],place='Malmö',start='2027-09-14',end='2027-09-15',checkin='18:00')
        do('trip_pay_save',id=tour['id'],kind='deposit',cents=30000,due='2027-06-20',place='main'); do('trip_pay_save',id=tour['id'],kind='rest',cents=90000,due='2027-08-06',place='main',method='debit')
        do('trip_purse_set',id=tour['id'],on=True,guests=[{'name':'Tom'},{'name':'Eva'}]); tom,eva=[x['id'] for x in tour['purse']['guests']]; all_={x:1 for x in ('p','m','k',tom,eva)}
        do('trip_spend_save',id=tour['id'],title=tr('Fähre','Ferry'),cents=24000,payer='p',people=all_,date='2027-06-10'); do('trip_spend_save',id=tour['id'],title=tr('Kanu reserviert','Canoe booking'),cents=9000,payer=tom,people={tom:1,eva:1,'p':1},date='2027-06-18')
    today=NOW.date(); drive=import_module(trips.__package__+'.drive'); free={'school':[{'start':'2027-06-24','end':'2027-08-04'}]}
    async def road(delta,live): return (205 if live else 190),236
    ways={when:{way:{**asyncio.run(rule(road,sea,clock.replace(tzinfo=ZoneInfo('Europe/Berlin')),free)),'at':clock.strftime('%H:%M')} for way,rule in (('main',drive.there),('back',drive.home))} for when,clock in (('ahead',NOW),('day',datetime(2027,6,26,8,40)))}
    roads=iter(((385,512),(275,371),(210,302),(395,528))); ways['tour']={}
    for leg in trips.trip_route.legs(tour): rule,facts=drive.rule_of(tour,leg['id']); way=next(roads); far=lambda delta,live,way=way: asyncio.sleep(0,way); ways['tour'][leg['id']]={**asyncio.run(rule(far,facts,NOW.replace(tzinfo=ZoneInfo('Europe/Berlin')),free)),'at':NOW.strftime('%H:%M')}
    return {'trips':trips.trips_view(data,today,'u-p','p',adults=('p','m')),'kim':trips.trips_view(data,today,'u-m','m',adults=('p','m')),'child':trips.small_view(data,today,'k',True),'wall':trips.small_view(data,today),'drive':ways}
