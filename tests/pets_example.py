"""A fictional household with a dog in heat and a cat, answered by the real rules.

The browser tests draw the same file (tests/fixtures/pets-example.json). Rewrite it with ALLTAGSHUB_EXAMPLE=1.
"""
from copy import deepcopy
from datetime import datetime,timedelta
from types import SimpleNamespace
from unittest.mock import patch
from zoneinfo import ZoneInfo

NOW=datetime(2026,12,6,8,30,tzinfo=ZoneInfo('Europe/Berlin'))
PEOPLE={'p':'Alex','m':'Mila','g':'Ruth'}


def build(de,pets):
    count=iter(range(1,100000))
    with patch.object(pets,'uuid4',lambda:SimpleNamespace(hex=format(next(count),'x').rjust(32,'0'))): return _build((lambda a,b:a) if de else (lambda a,b:b),pets)


def _build(tr,pets):
    data={'pets':[],'shopping':[]}; today=NOW.date(); before=lambda n:(today-timedelta(days=n)).isoformat()
    def do(pet,action,now=NOW,who='p',**extra): return pets.change_pets(data,{'action':action,**({'id':pet} if pet else {}),**extra},now,PEOPLE[who],who,PEOPLE,False)
    luna=do('','pet_add',name='Luna',species='dog',sex='female',breed=tr('Labrador-Mischling','Labrador mix'),birthday='2022-04-18',card={
        'about':tr('Zieht am Anfang, danach läuft sie brav. Mag keine Radfahrer.','Pulls at first, then walks nicely. Does not like cyclists.'),'health':tr('Verträgt kein Huhn.','Cannot eat chicken.'),
        'chip':'276 0000 0000 0000','insurance':tr('Haftpflicht, Vertrag 12345','Liability, contract 12345'),'vet':tr('Praxis Am Park','Park Lane Vets'),'vet_phone':'030 000000','contact':'Alex, 0170 0000000','home':tr('Leine im Flur, Futter im Vorratsschrank.','Lead in the hall, food in the pantry.')})
    momo=do('','pet_add',name='Momo',species='cat',sex='male',neutered=True,birthday='2020-09-02')
    do(luna,'pet_vet',vet=tr('Praxis Am Park','Park Lane Vets'),vet_phone='030 000000',address=tr('Musterweg 1\n12345 Musterstadt','1 Sample Lane\nSample Town'),emergency='030 000001',hours=tr('Mo bis Fr 8 bis 18 Uhr','Mon to Fri 8 am to 6 pm'))
    do(luna,'pet_plan',plan=[{'kind':'food','time':'07:30','amount':'180 g'},{'kind':'walk','time':'08:00'},{'kind':'walk','time':'13:00'},{'kind':'food','time':'18:00','amount':'180 g'},{'kind':'walk','time':'21:30','title':tr('Letzte Runde','Last round')}])
    do(momo,'pet_plan',plan=[{'kind':'food','time':'07:00','amount':tr('1 Beutel','1 pouch')},{'kind':'food','time':'18:30','amount':tr('1 Beutel','1 pouch')}])
    slot=lambda pet,i:pets.find(data['pets'],pet)['plan'][i]['id']
    for n in (2,1):
        for i,(hour,minute,who) in enumerate(((7,34,'p'),(8,6,'p'),(13,12,'g'),(18,2,'m'),(21,41,'p'))): do(luna,'pet_log',(NOW-timedelta(days=n)).replace(hour=hour,minute=minute),who,slot=slot(luna,i))
    do(luna,'pet_log',NOW-timedelta(days=1),'g',kind='note',note=tr('Hat eine Zecke am Ohr, ist entfernt.','Had a tick on the ear, it is removed.'))
    do(luna,'pet_log',NOW.replace(hour=7,minute=31),'m',slot=slot(luna,0)); do(momo,'pet_log',NOW.replace(hour=7,minute=2),'m',slot=slot(momo,0))
    for date,grams in ((300,26400),(210,27100),(120,27600),(60,27300),(8,27500)): do(luna,'pet_weight_add',date=before(date),grams=grams)
    do(momo,'pet_weight_add',date=before(30),grams=4900)
    for care,done in (({'kind':'vaccination','title':tr('Tollwut','Rabies'),'every':3,'unit':'years'},before(690)),({'kind':'worming','every':3,'unit':'months'},before(88)),({'kind':'ticks','every':4,'unit':'weeks'},before(31))):
        do(luna,'pet_care_save',care=care); do(luna,'pet_care_done',care_id=pets.find(data['pets'],luna)['care'][-1]['id'],date=done)
    do(luna,'pet_care_save',care={'kind':'vet','title':tr('Jahrescheck','Yearly check-up'),'next':'2027-01-12','time':'16:30','every':1,'unit':'years','ahead':3})
    do(luna,'pet_food_save',food={'name':tr('Trockenfutter','Dry food'),'per_day':360,'pack':12000,'warn':7,'auto':True},stock=2200)
    do(momo,'pet_food_save',food={'name':tr('Nassfutter','Wet food'),'per_day':170,'pack':4080,'warn':7,'auto':False},stock=6100)
    for cost in ({'kind':'insurance','cents':1890,'date':'2025-01-15','every':'month'},{'kind':'food','cents':5499,'date':'2026-11-04','note':tr('12 kg','12 kg')},{'kind':'food','cents':5299,'date':'2026-09-21'},{'kind':'vet','cents':8640,'date':'2026-01-13','note':tr('Impfung und Check','Vaccination and check-up')},{'kind':'gear','cents':3995,'date':'2026-06-02','note':tr('Geschirr','Harness')}): do(luna,'pet_cost_save',cost=cost)
    for start,length in ((612,19),(401,21),(203,20)): do(luna,'pet_heat_start',start=before(start),end=before(start-length+1))
    view=lambda:deepcopy(pets.pets_view(data,today)); plain=view()
    do(luna,'pet_heat_start',start=before(5)); heat=pets.find(data['pets'],luna)['heats'][-1]['id']
    do(luna,'pet_heat_note',heat_id=heat,date=before(4),bleeding='light',signs=['swollen','clingy']); do(luna,'pet_heat_note',heat_id=heat,date=before(1),bleeding='medium',signs=['swollen','restless'],note=tr('Schläft viel','Sleeps a lot'))
    now=view(); child=pets.child_view(data,today,'m'); do(luna,'pet_heat_end',heat_id=heat,end=before(0)); after=view()
    # Five weeks later the household is asked to keep a close eye on her.
    return {'plain':plain,'now':now,'child':child,'after':after,'watch':pets.pets_view(data,today+timedelta(days=35))}
