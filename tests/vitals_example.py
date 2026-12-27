"""Two fictional health diaries, answered by the real rules. The browser tests draw the same file."""
from datetime import datetime,timedelta
from types import SimpleNamespace
from unittest.mock import patch
import math

NOW=datetime(2027,6,24,17,30)
PEOPLE={'p':'Alex','m':'Kim','k':'Mia'}

def build(de,vitals):
    count=iter(range(1,100000)); fresh=lambda:SimpleNamespace(hex='%032x'%(next(count)*0x100000001000000000001)); tr=(lambda a,b:a) if de else (lambda a,b:b); at=lambda days,clock:(NOW-timedelta(days=days)).strftime('%Y-%m-%dT')+clock
    with patch.object(vitals,'uuid4',fresh):
        store=vitals.initial(); start=NOW-timedelta(days=40)
        blood=vitals.save(store,{'profile':{'person':'p','carers':['m'],'bp':True,'phone':'0123 456789','help_bp':tr('Über 180: noch einmal messen, dann in der Praxis anrufen.','Above 180: measure again, then call the practice.'),'steps':[{'kind':'bp','times':['07:30','19:00'],'weekdays':[],'text':tr('Im Sitzen, nach fünf Minuten Ruhe','Sitting, after five minutes of rest')},{'kind':'other','times':['18:00'],'weekdays':[0,3],'text':tr('30 Minuten spazieren gehen','Walk for 30 minutes')}]}},'u-p','p',PEOPLE,start)
        for n in range(34,-1,-1):
            wave=round(4*math.sin(n*1.7)); vitals.add(blood,{'at':at(n,'07:%02d'%(25+n%9)),'s':134+wave-(34-n)//6,'d':84+wave//2-(34-n)//9,'p':66+n%7},'p','Alex',NOW)
            if n: vitals.add(blood,{'at':at(n,'19:%02d'%(n%12)),'s':129-wave-(34-n)//6,'d':80-wave//2-(34-n)//9,'p':70+n%5,**({'note':tr('Nach dem Sport','After sport'),'tag':'sport'} if n==3 else {})},'p','Alex',NOW)
        sugar=vitals.save(store,{'profile':{'person':'k','carers':['p','m'],'glucose':True,'self_entry':True,'sources':{'g':'sensor.mia_glucose'},'help_low':tr('Ein kleines Glas Apfelsaft oder zwei Plättchen Traubenzucker. Nach 15 Minuten neu messen.','A small glass of apple juice or two glucose tablets. Measure again after 15 minutes.'),'help_high':tr('Wasser trinken, Ketone prüfen, uns anrufen.','Drink water, check ketones, call us.'),'phone':'0123 987654','steps':[{'kind':'glucose','times':['07:00','12:30','18:00'],'weekdays':[],'text':tr('Vor dem Essen messen','Measure before the meal')},{'kind':'insulin','times':['18:10'],'weekdays':[],'text':tr('Insulin wie im Plan der Praxis','Insulin as in the plan of the practice'),'missed':30}]}},'u-p','p',PEOPLE,start)
        clock=NOW-timedelta(days=6)
        while clock<=NOW-timedelta(minutes=20):
            hour=clock.hour+clock.minute/60; bump=sum(75*math.exp(-((hour-meal)**2)/1.1) for meal in (8.2,13.4,19.1)); value=round(108+bump+14*math.sin(clock.day*2.1+hour/3)-(46 if clock.day==22 and 16<=hour<16.6 else 0))
            vitals.sensed(sugar,{'g':value},clock,clock); clock+=timedelta(minutes=15)
        vitals.add(sugar,{'at':at(0,'12:28'),'g':118,'tag':'before'},'k','Mia',NOW,'child'); sugar['told']={}
    look=lambda user,person:{'profiles':[vitals.view(x,NOW,user,person,PEOPLE) for x in store['profiles'] if vitals.may_see(x,user,person)],'person':person,'people':['p','m'],'phones':['p','m'],'today':NOW.date().isoformat(),'limits':{k:list(v) for k,v in vitals.LIMITS.items()}}
    child={'profiles':[vitals.child_view(sugar,NOW)],'today':NOW.date().isoformat(),'limits':{k:list(v) for k,v in vitals.LIMITS.items()}}
    return {'alex':look('u-p','p'),'kim':look('u-m','m'),'child':child,'history':{x['id']:{**vitals.history(x,NOW,90),'stats':{str(n):vitals.stats(x,NOW,n) for n in (1,7,30,90)}} for x in store['profiles']}}
