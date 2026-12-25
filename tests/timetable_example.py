"""A fictional household with a school timetable and a semester, answered by the real rules.

The browser tests draw the same file (tests/fixtures/timetable-example.json). Rewrite it with ALLTAGSHUB_EXAMPLE=1.
"""
from datetime import datetime
from types import SimpleNamespace
from unittest.mock import patch
from zoneinfo import ZoneInfo

NOW=datetime(2027,1,12,7,30,tzinfo=ZoneInfo('Europe/Berlin'))  # a Tuesday
PEOPLE={'p':'Alex','m':'Mila','g':'Ruth'}


def build(de,rules,raw=False):
    count=iter(range(1,100000))
    with patch.object(rules,'uuid4',lambda:SimpleNamespace(hex=format(next(count),'x').rjust(32,'0'))): return _build((lambda a,b:a) if de else (lambda a,b:b),rules,raw)


def _grid(times,breaks=()):
    return [{'id':f's{i}','kind':'lesson','title':'','start':a,'end':b} for i,(a,b) in enumerate(times)]+[{'id':f'b{i}','kind':'break','title':name,'start':a,'end':b} for i,(name,a,b) in enumerate(breaks)]


def _build(tr,rules,raw=False):
    data={'timetables':[]}
    def do(action,plan=None,**extra):
        rules.change_timetables(data,{'action':action,**({'id':plan} if plan else {}),**extra},NOW,user='u-p',person='p',people=set(PEOPLE),child=False)
        return data['timetables'][-1]
    maths,german,english,sport,art,music,science=tr('Mathe','Maths'),tr('Deutsch','German'),tr('Englisch','English'),tr('Sport','PE'),tr('Kunst','Art'),tr('Musik','Music'),tr('Sachkunde','Science')
    subjects=[{'name':maths,'color':'ocean','room':'104','teacher':'Frau Sommer'},{'name':german,'color':'red','room':'104','teacher':'Herr Winter'},{'name':english,'color':'amber','room':'201','teacher':'Frau Berg'},
        {'name':sport,'color':'orange','room':tr('Turnhalle','Gym'),'bring':tr('Sportbeutel','Sports bag')},{'name':art,'color':'rose','room':'012','bring':tr('Malkasten','Paint box')},{'name':music,'color':'violet'},{'name':science,'color':'teal','room':'104'}]
    week=((maths,maths,german,english,music),(german,science,maths,sport,sport),(english,german,art,art),(maths,german,science,english,music),(german,maths))
    cells=[{'name':name,'day':day,'slot':f's{i}'} for day,names in enumerate(week) for i,name in enumerate(names)]
    cells+=[{'name':sport,'day':4,'slot':'s2','week':0},{'name':music,'day':4,'slot':'s2','week':1}]
    school=do('timetable_add',person='m',name=tr('Klasse 4a','Class 4a'),start='2026-08-31',end='2027-06-30',days=[0,1,2,3,4],rotation=2,anchor='2027-01-11',subjects=subjects,cells=cells,
        grid=_grid((('08:00','08:45'),('08:50','09:35'),('09:55','10:40'),('10:45','11:30'),('11:45','12:30')),((tr('Große Pause','Long break'),'09:35','09:55'),)),
        remind={'on':True,'time':'18:30','when':'always','changes':True,'people':['p']})
    mila=school['id']; find=lambda plan,name:next(x['id'] for x in plan['subjects'] if x['name']==name)
    do('timetable_change',mila,change={'date':'2027-01-12','kind':'cancelled','slot':'s4','note':tr('Schulschluss um 11:30','School ends at 11:30')})
    do('timetable_change',mila,change={'date':'2027-01-14','kind':'event','title':tr('Wandertag','Hiking day'),'start':'08:15','end':'13:00','bring':tr('Rucksack, Regenjacke','Backpack, rain jacket')})
    do('timetable_change',mila,change={'date':'2027-01-13','kind':'changed','slot':'s1','teacher':'Frau Vogel'})
    def work(plan,steps=(),**entry):
        found=next(x for x in data['timetables'] if x['id']==plan); do('timetable_work',plan,work=entry); made=found['work'][-1]['id']
        if steps: do('timetable_steps',plan,work_id=made,steps=[{'id':f'st{i}','date':day,'text':text,'minutes':minutes,'done':done} for i,(day,text,minutes,done) in enumerate(steps)])
    work(mila,[('2027-01-11',tr('Brüche kürzen','Simplify fractions'),30,True),('2027-01-12',tr('Brüche addieren','Add fractions'),30,False),('2027-01-17',tr('Alles wiederholen','Go over everything'),30,False)],
        kind='exam',subject=find(school,maths),title=tr('Bruchrechnung','Fractions'),date='2027-01-18',start='08:00',end='08:45',room='104',ahead=3)
    work(mila,kind='homework',subject=find(school,german),title=tr('Buch S. 42, Nr. 3','Book p. 42, no. 3'),date='2027-01-13')
    work(mila,kind='exam',subject=find(school,english),title='Unit 2',date='2026-12-10',grade=2,weight=2)
    work(mila,kind='test',subject=find(school,english),title=tr('Vokabeln','Vocabulary'),date='2026-12-15',grade=1.3)
    work(mila,kind='parents',title='',date='2027-01-21',start='19:00',end='20:30',room=tr('Aula','Main hall'),note=tr('Wahl der Elternvertretung','Electing the parent reps'),ahead=2)
    work(mila,kind='project',title=tr('Zirkus','Circus'),date='2027-02-02',until='2027-02-04',ahead=7)
    stats,micro,code=tr('Statistik II','Statistics II'),tr('Mikroökonomie','Microeconomics'),tr('Programmieren','Programming')
    study=do('timetable_add',type='study',person='p',name=tr('3. Semester','3rd semester'),credits_goal=180,start='2026-10-12',end='2027-02-12',pause_school=False,days=[0,1,2,3,4],
        grid=_grid((('08:15','09:45'),('10:15','11:45'),('12:15','13:45'),('14:15','15:45'))),
        subjects=[{'name':stats,'color':'ocean','room':'HS 3','teacher':'Prof. Linde','credits':6,'link':'https://meet.example.org/statistics'},{'name':micro,'color':'teal','room':'HS 1','credits':6,'grade':2.3,'passed':True},{'name':code,'color':'violet','room':'Pool 2','credits':9}],
        cells=[{'name':stats,'day':0,'slot':'s1','type':'lecture'},{'name':stats,'day':1,'slot':'s2','type':'exercise','room':'S 04'},{'name':micro,'day':1,'slot':'s1','type':'lecture'},{'name':code,'day':3,'slot':'s0','type':'lab'},{'name':code,'day':3,'slot':'s1','type':'lab'}])
    alex=study['id']
    work(alex,[('2027-01-14',tr('Kapitel 1 bis 3','Chapters 1 to 3'),90,False),('2027-01-25',tr('Übungsblätter 1 bis 5','Exercise sheets 1 to 5'),120,False)],kind='exam',subject=find(study,stats),title='',date='2027-02-15',start='09:00',end='11:00',room='Aula',ahead=14)
    work(alex,kind='deadline',subject=find(study,code),title=tr('Projektarbeit','Project'),date='2027-01-22',ahead=7)
    if raw: return data
    return {'timetables':rules.timetable_view(data,'p','u-p'),'child':rules.child_view(data,NOW.date(),'m')}
