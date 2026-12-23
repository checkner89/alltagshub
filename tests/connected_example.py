"""A fictional household with two connected homes, answered by the real rules.

The browser tests draw the same file (tests/fixtures/connected-example.json), so that the pages are
never tested against answers the server would not give. Rewrite it with ALLTAGSHUB_EXAMPLE=1.
"""
from copy import deepcopy
from datetime import datetime,timedelta
from unittest.mock import patch
from zoneinfo import ZoneInfo
import secrets

BERLIN=ZoneInfo('Europe/Berlin'); NOW=datetime(2026,12,6,8,30,tzinfo=BERLIN)
at=lambda **x:NOW-timedelta(**x)


def build(de,care,c,g,l,m,s):
    tr=lambda a,b:a if de else b
    count=iter(range(1,100000)); ident=lambda n=16:format(next(count),'x').rjust(n*2,'0')
    with patch.object(secrets,'token_hex',ident): return _build(tr,ident,care,c,g,l,m,s)


def _pair(l,here,there,lid,mine,theirs,own,far,names,far_names):
    """Two stores that already trust each other."""
    x=l.add_link(here,'host','',False,'a'*64,lid*64,mine,theirs,at(days=20)); y=l.add_link(there,'guest','https://ha.example',False,'b'*64,lid*64,theirs,mine,at(days=20))
    y['id']=x['id']; there['links']={x['id']:y}
    for link in (x,y): link['number']='271828'; link['me_ok']=link['peer_ok']=True; l.settle(link); link['last']=l.stamp(NOW); link['info']={'caps':list(l.CAPS),'version':'','skew':0}
    for p in own: l.join(x,p,p,list(own),names)
    for p in far: l.join(y,p,p,[p],far_names)
    x['peers']=[{'id':y['members'][p]['id'],'name':far_names[p],'child':False} for p in far]; y['peers']=[{'id':x['members'][p]['id'],'name':names[p],'child':False} for p in own]
    return x,y


def _build(tr,ident,care,c,g,l,m,s):
    names={'p':'Alex','k':'Kim','m':'Mila'}; one,ruth,robin=l.initial(),l.initial(),l.initial(); there={'r':'Ruth','o':'Robin'}
    x,rx=_pair(l,one,ruth,'1',tr('Familie Berg','Berg family'),tr('Oma Ruth','Grandma Ruth'),['p','k'],['r'],names,there)
    y,ry=_pair(l,one,robin,'2',tr('Familie Berg','Berg family'),tr('Robins Zuhause','Robin’s home'),['p'],['o'],names,there)
    alex,alex2=x['members']['p']['id'],y['members']['p']['id']
    # What Ruth shares: medicines with everything, and her button.
    store=care.initial()
    for name,dose,times,stock in ((tr('Blutdrucktablette','Blood pressure tablet'),tr('1 Tablette','1 tablet'),['08:00','20:00'],9),(tr('Augentropfen','Eye drops'),tr('2 Tropfen','2 drops'),['07:30'],None)): care.save(store,{'medicine':{'person':'r','name':name,'dose':dose,'times':times,**({'stock':stock,'refill_days':7} if stock else {})}},'user-r','r',['r'],at(days=3))['id']=ident(16)
    for row in store['medicines']:
        for time in row['times']: care.take(store,row['id'],{'slot':'2026-12-05T'+time},'user-r','r','Ruth',datetime.fromisoformat('2026-12-05T'+time).replace(tzinfo=BERLIN)+timedelta(minutes=5))
    care.take(store,store['medicines'][0]['id'],{'slot':'2026-12-06T08:00'},'user-r','r','Ruth',at(minutes=24))
    l.save_share(rx,{'kind':'care','person':'r','to':[alex],'options':{'stock':True}},'','user-r','r','Ruth',at(days=20)); l.save_share(rx,{'kind':'help','person':'r','to':[alex],'options':{}},'','user-r','r','Ruth',at(days=20))
    l.take_shares(x,{'rows':l.outgoing(rx,store,there,NOW,None,('r',)),'n':1},NOW)
    events=[{'start':'2026-12-11T17:00:00+01:00','end':'2026-12-11T18:30:00+01:00','title':tr('Weihnachtsfeier Turnen','Gym Christmas party'),'place':tr('Sporthalle','Sports hall')},{'start':'2026-12-19','end':'2026-12-20','title':tr('Plätzchen backen','Baking cookies')}]
    share=l.save_share(ry,{'kind':'calendar','to':[alex2],'options':{'calendars':['calendar.robin'],'places':True,'days':28}},'','user-o','o','Robin',at(days=20)); l.take_shares(y,{'rows':l.outgoing(ry,store,there,NOW,{share['id']:events}),'n':1},NOW)
    # What Alex shares, one of them for so long that the page asks whether it is still right.
    l.save_share(y,{'kind':'calendar','to':[y['peers'][0]['id']],'options':{'calendars':['calendar.family'],'busy':True,'days':14}},'','care-admin','p','Alex',at(days=19))
    # Where Mila is, agreed on both sides, with one swap to decide.
    plan,_=s.change(ry['stays'],'stay_save',{'plan':{'child':'Mila','start':'2026-11-30','pattern':'g'*7+'h'*7,'time':'17:00','place':tr('Schule','School')},'to':[alex2]},'guest','o',['o'],[alex2],at(days=10)); send=lambda now:s.merge(y['stays'],deepcopy(s.outgoing(ry['stays'][plan['id']],now)),'host',['p'],[y['peers'][0]['id']],now)
    send(at(days=10)); mine=y['stays'][plan['id']]; s.change(y['stays'],'stay_answer',{'id':plan['id'],'v':mine['next']['v'],'yes':True},'host','p',['p'],[y['peers'][0]['id']],at(days=9)); s.merge(ry['stays'],deepcopy(s.outgoing(mine,at(days=9))),'guest',['o'],[alex2],at(days=9)); send(at(days=9))
    for text in (tr('Kuscheltier','Cuddly toy'),tr('Turnbeutel','Gym bag')): s.change(ry['stays'],'stay_item',{'id':plan['id'],'text':text},'guest','o',['o'],[alex2],at(days=8))
    s.change(ry['stays'],'stay_swap',{'id':plan['id'],'swap':{'from':'2026-12-24','to':'2026-12-25','us':True,'note':tr('Heiligabend bei den Großeltern?','Christmas Eve at the grandparents?')}},'guest','o',['o'],[alex2],at(hours=3)); send(at(hours=3))
    # A list of both homes.
    lst,_=g.change(y['lists'],'list_save',{'name':tr('Weihnachten','Christmas'),'kind':'tasks','to':[y['peers'][0]['id']]},'host','p','Alex',['p'],[y['peers'][0]['id']],at(days=4))
    for text,who,due in ((tr('Baum besorgen','Get the tree'),'us','2026-12-12'),(tr('Geschenk für Oma','Present for grandma'),'them','2026-12-18'),(tr('Zugtickets buchen','Book train tickets'),'','')): g.change(y['lists'],'list_item',{'id':lst['id'],'item':{'text':text,'who':who,'due':due}},'host','p','Alex',['p'],[y['peers'][0]['id']],at(days=4))
    g.change(y['lists'],'list_done',{'id':lst['id'],'item':list(lst['items'])[2],'on':True},'host','p','Alex',['p'],[y['peers'][0]['id']],at(days=1))
    shop,_=g.change(x['lists'],'list_save',{'name':tr('Für Sonntag','For Sunday'),'kind':'shopping','to':[x['peers'][0]['id']]},'host','p','Alex',['p','k'],[x['peers'][0]['id']],at(days=1))
    for text in (tr('Sahne','Cream'),tr('Kerzen','Candles')): g.change(x['lists'],'list_item',{'id':shop['id'],'item':{'text':text}},'host','p','Alex',['p','k'],[x['peers'][0]['id']],at(days=1))
    # Conversations.
    chat=m.initial(); links={k:{'members':list(v['members']),'peers':{q['id']:q['name'] for q in v['peers']},'home':v['peer_name'],'self':v['self_name']} for k,v in one['links'].items()}; people=['p','k','m']; m.sync(chat,people,names,links)
    ruthid,robinid=x['peers'][0]['id'],y['peers'][0]['id']; clock=lambda minutes:at(minutes=minutes); home=chat['rooms']['home']; far=chat['rooms']['l-'+x['id']]
    m.send(home,'k','Kim',tr('Wer kann heute den Kuchen abholen?','Who can pick up the cake today?'),'',clock(95)); row=m.send(home,'p','Alex',tr('Mache ich auf dem Rückweg.','I will do it on my way back.'),'',clock(90)); m.react(home,row['id'],'m','❤️')
    get=lambda room,who,name,text,now,media=None:m.receive(room,{'id':ident(12),'at':m.stamp(now),'text':text,**({'media':media} if media else {})},who,name,0,now)
    get(far,ruthid,'Ruth',tr('Guten Morgen! Ich habe gestern gebacken.','Good morning! I baked yesterday.'),clock(80)); photo=get(far,ruthid,'Ruth','',clock(79),{'id':ident(12),'kind':'photo','mime':'image/jpeg','size':2048,'sum':'0'*64,'w':1600,'h':1067}); photo['media']['have']=True
    mine=m.send(far,'p','Alex',tr('Die sehen toll aus. Wir kommen um drei, passt das?','They look great. We will be there at three, is that all right?'),photo['id'],clock(70)); m.mark(chat,mine['id'],'sent',x['id']); far['peer_seen'][ruthid]=mine['at']
    voice=get(far,ruthid,'Ruth','',clock(12),{'id':ident(12),'kind':'voice','mime':'audio/webm','size':2048,'sum':'0'*64,'w':0,'h':0,'secs':7}); voice['media']['have']=True
    late=m.send(far,'k','Kim',tr('Ich bringe die Kerzen mit.','I will bring the candles.'),'',clock(8)); late['state']='wait'
    circle=m.start(chat,{'people':['k'],'far':[{'link':x['id'],'peer':ruthid},{'link':y['id'],'peer':robinid}],'name':tr('Heiligabend','Christmas Eve')},'p',people,links,names)
    for who in circle['roster'].values():
        if who['name']=='Ruth': who['state']='in'
    get(circle,m.key_of(circle,link=x['id'],peer=ruthid),'Ruth',tr('Ich mache die Klöße!','I will make the dumplings!'),clock(5))
    m.seen(home,'p',home['rows'][-1]['id'])
    homes={k:l.title(v) for k,v in one['links'].items()}; peers={k:v['peers'] for k,v in links.items()}
    view=lambda rid:{'id':rid,**m.rows_view(chat,chat['rooms'][rid],'p',names,peers)}
    messages={'person':'p','rooms':m.overview(chat,'p',names,homes,peers,NOW),'prefs':m.prefs(chat,'p'),'emoji':list(m.EMOJI),'phone':True,'people':[{'id':'k','name':'Kim'},{'id':'m','name':'Mila'}],'far':[{'link':k,'home':homes[k],'people':[{'id':i,'name':n} for i,n in v.items()]} for k,v in peers.items()]}
    connected={'links':[l.view(one,v,'care-admin','p',['p','k'],names,NOW,True,True) for v in one['links'].values()],'person':'p','people':[{'id':'p','name':'Alex','child':False,'mine':True},{'id':'k','name':'Kim','child':False,'mine':False},{'id':'m','name':'Mila','child':True,'mine':True}],
        'phones':['p'],'medicines':[{'id':'a1','name':tr('Allergietablette','Allergy tablet'),'person':'p'}],'callers':[],'messages':True,'now':l.stamp(NOW),'admin':True,'notes':[],'unlocked':True,'self':{'name':tr('Familie Berg','Berg family'),'url':'https://berg.example','kind':'external'},'invite':None}
    waiting=m.waiting_for(chat,'k',NOW,names,peers,homes)
    return {'connected':connected,'messages':messages,'open':{rid:view(rid) for rid in chat['rooms'] if 'p' in chat['rooms'][rid]['members']},'waiting':waiting}
