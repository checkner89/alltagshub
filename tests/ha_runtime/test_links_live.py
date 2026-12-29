"""Two Home Assistants in one process: invitation, line, shares, help, messages, care plan, outage and goodbye."""
import sys,pathlib;sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[2]));sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
import custom_components.haushalt_planer  # the test package brings its own custom_components folder; ours has to be found first
import asyncio
from contextlib import asynccontextmanager
from datetime import timedelta
from unittest.mock import patch
import pytest
from aiohttp import ClientSession,WSMsgType
from aiohttp.test_utils import TestServer
from homeassistant import loader
from homeassistant.auth.models import Credentials
from homeassistant.util import dt as dt_util
from pytest_homeassistant_custom_component.common import async_mock_service,async_test_home_assistant
from custom_components.haushalt_planer import link_crypto,links,link_service
from test_care_live import start

pytestmark=pytest.mark.usefixtures('socket_enabled')
PATH='/api/haushalt_planer/link'


@pytest.fixture
def expected_lingering_timers():
    """Open sockets of the test client keep heartbeat timers for a moment."""
    return True


async def until(check,what='',seconds=5):
    for _ in range(int(seconds*50)):
        value=check()
        if value: return value
        await asyncio.sleep(0.02)
    raise AssertionError('Timed out: '+what)


class Home:
    """One household with an administrator and whoever else is named."""
    def __init__(self,hass): self.hass=hass; self.calls={}; self.pushes={}
    async def setup(self,people,children=()):
        hass=self.hass; await hass.config.async_set_time_zone('UTC'); hass.data.pop(loader.DATA_CUSTOM_COMPONENTS,None); self.users={}; self.sockets=[]
        for i,name in enumerate(people):
            user=self.users[name]=await hass.auth.async_create_user(name.title(),group_ids=['system-admin' if i==0 else 'system-users']); hass.states.async_set('person.'+name,'home',{'user_id':user.id}); self.pushes[name]=async_mock_service(hass,'notify','mobile_app_'+name)
        self.rt,self.entry=await start(hass)
        def seed(d,t):
            from custom_components.haushalt_planer.planner import configure
            base={'days':[0,1,2,3,4,5,6],'budget':0,'absences':[]}
            configure(d,[{**base,'id':n,'name':n.title(),'entity':'person.'+n,'reminder':{'service':'mobile_app_'+n,'language':'de'}} for n in people]+[{**base,'id':n,'name':n.title()} for n in children],[],t)
            d['settings'].update(medicine_enabled=True,messages_enabled=True,connected_enabled=True)
        await self.rt['apply'](seed,'test'); self.service=self.rt['link_service']; self.server=TestServer(hass.http.app); await self.server.start_server(); self.url=str(self.server.make_url('')).rstrip('/'); self.session=ClientSession()
        for name in people: await self.login(name)
        return self
    async def login(self,name):
        user=self.users[name]; refresh=await self.hass.auth.async_create_refresh_token(user,'http://example.test'); ws=await self.session.ws_connect(self.url+'/api/websocket'); await ws.receive_json(); await ws.send_json({'type':'auth','access_token':self.hass.auth.async_create_access_token(refresh)}); assert (await ws.receive_json())['type']=='auth_ok'; count=0; lock=asyncio.Lock()
        async def call(kind,/,**payload):
            nonlocal count
            async with lock:
                count+=1; await ws.send_json({'id':count,'type':'haushalt_planer/'+kind,'payload':payload})
                while (answer:=await ws.receive_json()).get('id')!=count or answer['type']!='result': pass
            return answer
        self.calls[name]=call; self.sockets.append(ws)
    async def do(self,who,kind,/,**payload):
        answer=await self.calls[who](kind,**payload); assert answer['success'],answer; return answer['result']
    async def no(self,who,kind,/,**payload):
        answer=await self.calls[who](kind,**payload); assert not answer['success'],answer; return answer['error']['message']
    async def close(self):
        for ws in self.sockets: await ws.close()
        await self.session.close(); await self.hass.config_entries.async_unload(self.entry.entry_id); await self.server.close()


@asynccontextmanager
async def two_homes():
    async with async_test_home_assistant() as first,async_test_home_assistant() as second:
        berg,tal=Home(first),Home(second)
        # The test servers live on this machine, which the product never allows.
        with patch.object(links,'address_ok',lambda ip,private:private):
            await berg.setup(['alex','kim'],['mia']); await tal.setup(['otto','ria'])
            try: yield berg,tal
            finally:
                for home in (tal,berg):
                    if hasattr(home,'session'): await home.close()
                for hass in (second,first): await hass.async_block_till_done(); await hass.async_stop(force=True)


async def pair(berg,tal):
    seen=await berg.do('alex','connected',action='invite',url=berg.url,private=True,name='Berg'); text=seen['invite']['text']; assert seen['invite']['qr']
    joined=await tal.do('otto','connected',action='join',invite=text,private=True,name='Tal'); lid=joined['joined']
    number=joined['links'][0]['number']; mine=(await berg.do('alex','connected',action='read'))['links'][0]; assert mine['number']==number and mine['state']=='pending'
    await berg.do('alex','connected',action='confirm',link=lid,yes=True); assert berg.rt['links']['links'][lid]['state']=='pending'
    await tal.do('otto','connected',action='confirm',link=lid,yes=True)
    for home in (berg,tal): await until(lambda:home.rt['links']['links'][lid]['state']=='active' and lid in home.service.online(),'active')
    await berg.do('alex','connected',action='member',link=lid,person='alex',on=True); await tal.do('otto','connected',action='member',link=lid,person='otto',on=True)
    for home in (berg,tal): await until(lambda:home.rt['links']['links'][lid]['peers'],'introduced')
    return lid


def peer(home,lid): return home.rt['links']['links'][lid]['peers'][0]['id']


async def test_medicines_help_and_goodbye():
    async with two_homes() as (berg,tal):
        lid=await pair(berg,tal); saved=await tal.do('otto','care',action='save',medicine={'person':'otto','name':'Ramipril','dose':'5 mg','times':['00:00']}); mid=saved['medicines'][0]['id']; tal.rt['care']['medicines'][0]['since']='2020-01-01T00:00'
        # Nothing leaves on its own.
        assert (await berg.do('alex','connected',action='read'))['links'][0]['inbox']==[]
        assert 'Ramipril' not in str(berg.rt['links'])
        await tal.no('ria','connected',action='share_save',link=lid,share={'kind':'care','person':'otto','to':[peer(tal,lid)],'options':{}})
        await tal.do('otto','connected',action='share_save',link=lid,share={'kind':'care','person':'otto','to':[peer(tal,lid)],'options':{'stock':True}})
        await until(lambda:'Ramipril' in str(berg.rt['links']),'medicine arrived')
        row=(await berg.do('alex','connected',action='read'))['links'][0]['inbox'][0]; assert row['name']=='Otto'
        assert (await berg.do('kim','connected',action='read'))['links'][0]['inbox']==[]
        await berg.do('alex','connected',action='nudge',link=lid,id=row['id']); await until(lambda:tal.pushes['otto'],'nudge'); assert 'Ramipril' not in str(tal.pushes['otto'][0].data)
        # A dose taken there shows up here by itself.
        await tal.do('otto','care',action='take',id=mid,slot=dt_util.now().strftime('%Y-%m-%dT00:00'))
        await until(lambda:'taken' in str(berg.rt['links']['links'][lid]['inbox']),'taken arrived')
        # A real button there rings the bell here.
        bell=async_mock_service(berg.hass,'script','turn_on'); events=[]; berg.hass.bus.async_listen('alltagshub_help_requested',lambda e:events.append(e.data))
        await berg.do('alex','care',action='alarm_save',alarm={'run':['script.bell'],'buttons':{}})
        await tal.do('otto','connected',action='share_save',link=lid,share={'kind':'help','person':'otto','to':[peer(tal,lid)]})
        tal.hass.states.async_set('event.bed','2026-01-01T00:00:00'); await tal.do('otto','care',action='alarm_save',alarm={'run':[],'buttons':{'otto':{'entities':['event.bed'],'contacts':[]}}})
        await until(lambda:any(x['kind']=='help' for x in berg.rt['links']['links'][lid]['inbox'].values()),'help share')
        tal.hass.states.async_set('event.bed','2026-01-01T00:00:01'); await until(lambda:bell and berg.pushes['alex'] and events,'bell'); assert events==[{'person':'Otto','household':'Tal','connected':True}]
        assert bell[0].data['entity_id']==['script.bell'] or bell[0].data['entity_id']=='script.bell'
        await until(lambda:tal.rt['care']['help']['otto']['far'][0]['state']=='got','confirmed'); assert tal.rt['care']['help']['otto']['far'][0]['to']==['Alex']
        await until(lambda:berg.hass.states.get('binary_sensor.alltagshub_help_call') and berg.hass.states.get('binary_sensor.alltagshub_help_call').state=='on','sensor')
        call=(await berg.do('alex','connected',action='read'))['links'][0]['calls'][0]; assert 'Berg' not in str(berg.pushes['alex'][0].data['title'])
        await berg.no('kim','connected',action='answer',call=call['token'],kind='coming'); await berg.do('alex','connected',action='answer',call=call['token'],kind='calling')
        await until(lambda:tal.rt['care']['help']['otto']['coming'],'answer'); assert tal.rt['care']['help']['otto']['coming']=='Alex (Berg)'
        # Pausing empties the picture, disconnecting removes everything on both sides.
        share=next(k for k,x in tal.rt['links']['links'][lid]['shares'].items() if x['kind']=='care'); await tal.do('otto','connected',action='share_pause',link=lid,id=share,until='open'); await until(lambda:'Ramipril' not in str(berg.rt['links']),'pause')
        await tal.no('ria','connected',action='disconnect',link=lid,confirmation='DISCONNECT_HOUSEHOLD'); await berg.do('alex','connected',action='disconnect',link=lid,confirmation='DISCONNECT_HOUSEHOLD')
        await until(lambda:not tal.rt['links']['links'] and not berg.rt['links']['links'],'gone'); assert tal.rt['links']['notes'][0]['name']=='Berg' and 'l-'+lid not in tal.rt['messages']['rooms']


async def test_messages_plan_and_outage():
    async with two_homes() as (berg,tal):
        lid=await pair(berg,tal); room='l-'+lid
        sent=await berg.do('alex','messages',action='send',room=room,text='Hallo Otto'); await until(lambda:tal.rt['messages']['rooms'][room]['rows'],'message'); await until(lambda:tal.pushes['otto'],'push')
        assert 'Hallo' not in str(tal.pushes['otto'][0].data) and tal.pushes['otto'][0].data['title'].startswith('Alex')
        rid=sent['open']['rows'][0]['id']; await until(lambda:berg.rt['messages']['rooms'][room]['rows'][0]['state']=='sent','sent')
        await tal.do('otto','messages',action='react',room=room,id=rid,emoji='👍'); await until(lambda:berg.rt['messages']['rooms'][room]['rows'][0]['re'],'reaction')
        # Not even administrators read along, and nothing appears in household data.
        await berg.no('kim','messages',action='open',room=room); await tal.no('ria','messages',action='open',room=room); assert 'Hallo Otto' not in str(berg.rt['data'])
        await berg.do('alex','messages',action='start',link=lid,peer=peer(berg,lid)); pair_room=next(x for x in berg.rt['messages']['rooms'].values() if x['kind']=='pair'); await berg.do('alex','messages',action='send',room=pair_room['id'],text='Unter uns')
        await until(lambda:any(x['kind']=='pair' and x['rows'] for x in tal.rt['messages']['rooms'].values()),'pair')
        # Care plan: proposed here, agreed there.
        plan=(await berg.do('alex','connected',action='stay_save',link=lid,plan={'child':'Mia','start':dt_util.now().date().isoformat(),'pattern':'h'*7+'g'*7,'time':'17:00','place':''},to=[peer(berg,lid)]))['plan']
        await until(lambda:plan in tal.rt['links']['links'][lid]['stays'],'plan'); there=tal.rt['links']['links'][lid]['stays'][plan]; assert not there['base']
        await tal.do('otto','connected',action='stay_answer',link=lid,id=plan,v=there['next']['v'],yes=True); await until(lambda:berg.rt['links']['links'][lid]['stays'][plan]['base'],'agreed')
        # The line breaks. What is written meanwhile arrives afterwards.
        with patch.object(link_service.LinkService,'serve',lambda self,ws:asyncio.sleep(0)):
            await berg.service.lines[lid].ws.close(); await until(lambda:not berg.service.online() and not tal.service.online(),'down')
            await tal.do('otto','messages',action='send',room=room,text='Später'); assert tal.rt['messages']['rooms'][room]['rows'][-1]['state']=='wait'; assert (await tal.do('otto','connected',action='read'))['links'][0]['online'] is False
        await tal.do('otto','connected',action='retry'); await until(lambda:'Später' in str(berg.rt['messages']),'catch up',12); await until(lambda:tal.rt['messages']['rooms'][room]['rows'][-1]['state']=='sent','late sent')
        await berg.do('alex','messages',action='clear',room=room,mine=True); await until(lambda:'Hallo Otto' not in str(tal.rt['messages']),'cleared there')
        # One minute of housekeeping changes nothing it should not.
        await berg.service.tick(); await tal.service.tick(); assert len(berg.rt['links']['links'])==1


async def test_the_door_is_closed_for_strangers():
    async with two_homes() as (berg,tal):
        lid=await pair(berg,tal); key,public=link_crypto.new_key(); mine=berg.rt['links']['links'][lid]
        async with ClientSession() as web:
            async def status(method,path,**kwargs):
                async with web.request(method,berg.url+path,**kwargs) as response: return response.status
            for body in ({},{'pub':public,'name':'X','nonce':'0'*64,'mac':'0'*64}): assert await status('POST',PATH+'/pair',json=body)==403
            assert await status('POST',PATH+'/pair',data=b'x'*5000)==403
            async def knock(first):
                async with web.ws_connect(berg.url+PATH) as ws: await ws.send_json(first); return await ws.receive(timeout=5)
            assert (await knock({'link':'0'*32})).json()=={'error':'unknown'}
            hello,_=link_crypto.client_hello(key,link_crypto.public_of(mine['key'])); assert (await knock({**hello,'link':lid})).type is not WSMsgType.TEXT
            # Replaying a whole greeting gets a welcome but never a line, and the real line stays.
            real=berg.service.lines[lid]; hello,_=link_crypto.client_hello(tal.rt['links']['links'][lid]['key'],tal.rt['links']['links'][lid]['peer'])
            async with web.ws_connect(berg.url+PATH) as ws: await ws.send_json(hello); await ws.receive(timeout=5); await ws.send_bytes(b'0'*64); assert (await ws.receive(timeout=5)).type is not WSMsgType.BINARY
            assert berg.service.lines[lid] is real
            for _ in range(link_service.PAIR_TRIES+2): await status('POST',PATH+'/pair',json={})
            await berg.do('alex','connected',action='invite',url=berg.url,private=True,name='Berg'); assert await status('POST',PATH+'/pair',json={})==403
            # Switched off means there is no door at all, and the line is gone.
            await berg.rt['apply'](lambda d,t:d['settings'].update(connected_enabled=False),'test'); berg.service.refresh(); assert await status('GET',PATH)==404 and await status('POST',PATH+'/pair',json={})==404
            await until(lambda:not berg.service.lines,'line closed'); await berg.no('alex','connected',action='read')
        for text in ('AH1.x','','AH1.'+'A'*400): await tal.no('otto','connected',action='join',invite=text,name='Tal')
        await tal.no('ria','connected',action='invite',url=tal.url,private=True,name='Tal')


async def test_calendars_stay_filtered_and_automations_can_call():
    async with two_homes() as (berg,tal):
        lid=await pair(berg,tal); day=dt_util.now().date()
        def event(title,offset,**extra): return {'start':(day+timedelta(days=offset)).isoformat(),'end':(day+timedelta(days=offset+1)).isoformat(),'summary':title,**extra}
        found=[event('Zahnarzt',1,location='Praxis'),event('Überraschung',2),event('Beratung',3,private=True)]
        async def read(hass,entity,start,end,zone): return [dict(x) for x in found]
        berg.hass.states.async_set('calendar.family','off'); target=[peer(berg,lid)]
        with patch.object(link_service,'identified_events',read),patch.object(link_service.privacy,'visible',lambda store,rows,*rest:[x for x in rows if x['summary']!='Überraschung']):
            await berg.no('alex','connected',action='share_save',link=lid,share={'kind':'calendar','to':target,'options':{'calendars':['light.family']}})
            await berg.do('alex','connected',action='share_save',link=lid,share={'kind':'calendar','to':target,'options':{'calendars':['calendar.family'],'places':False}})
            await until(lambda:'Zahnarzt' in str(tal.rt['links']),'events'); assert 'Beratung' not in str(tal.rt['links']) and 'Überraschung' not in str(tal.rt['links'])+str(berg.rt['links']) and 'Praxis' not in str(tal.rt['links'])
            share=next(iter(berg.rt['links']['links'][lid]['shares'])); await berg.do('alex','connected',action='share_save',link=lid,id=share,share={'to':target,'options':{'calendars':['calendar.family'],'busy':True}})
            await until(lambda:'Zahnarzt' not in str(tal.rt['links']),'busy only')
        # Any automation can call, here for somebody without a display.
        await tal.do('otto','connected',action='share_save',link=lid,share={'kind':'help','person':'otto','to':[peer(tal,lid)]})
        await tal.do('otto','care',action='alarm_save',alarm={'run':[],'buttons':{'otto':{'entities':['event.bed'],'contacts':['ria']}}})
        await tal.hass.services.async_call('haushalt_planer','call_help',{'person':'person.otto'},blocking=True)
        await until(lambda:tal.pushes['ria'] and berg.pushes['alex'],'both'); await until(lambda:tal.rt['care']['help']['otto']['far'][0]['state']=='got','got')
        with pytest.raises(Exception): await tal.hass.services.async_call('haushalt_planer','call_help',{'person':'Nobody'},blocking=True)


@asynccontextmanager
async def three_homes():
    async with async_test_home_assistant() as first,async_test_home_assistant() as second,async_test_home_assistant() as third:
        rows=[Home(first),Home(second),Home(third)]
        with patch.object(links,'address_ok',lambda ip,private:private):
            for home,people in zip(rows,(['alex','kim'],['otto','ria'],['tina','uwe'])): await home.setup(people)
            try: yield rows
            finally:
                for home in reversed(rows):
                    if hasattr(home,'session'): await home.close()
                for hass in (third,second,first): await hass.async_block_till_done(); await hass.async_stop(force=True)


def picture(size=(1800,1200)):
    import base64,io,random
    from PIL import Image
    noise=random.Random(4); small=Image.new('RGB',(120,80)); small.putdata([(noise.randrange(256),noise.randrange(256),noise.randrange(256)) for _ in range(9600)]); im=small.resize(size); exif=Image.Exif(); exif[0x010e]='Geheimer Ort'; out=io.BytesIO(); im.save(out,'JPEG',exif=exif,quality=95); return base64.b64encode(out.getvalue()).decode()


async def test_photos_voice_and_a_shared_list(tmp_path):
    import base64,pathlib
    async with two_homes() as (berg,tal):
        berg.hass.config.config_dir,tal.hass.config.config_dir=str(tmp_path/'berg'),str(tmp_path/'tal'); lid=await pair(berg,tal); room='l-'+lid
        sent=await berg.do('alex','messages',action='send',room=room,text='Schau mal',media={'kind':'photo','data':picture()}); row=sent['open']['rows'][0]; assert row['media']['kind']=='photo' and row['media']['w']==1600
        there=await until(lambda:next((x for x in tal.rt['messages']['rooms'][room]['rows'] if x['media']['have']),None),'photo'); mine=(await berg.do('alex','messages',action='media',room=room,id=row['id']))['media']; theirs=(await tal.do('otto','messages',action='media',room=room,id=row['id']))['media']
        assert mine==theirs and mine['mime']=='image/jpeg' and len(mine['data'])>350000 and b'Geheimer' not in base64.b64decode(theirs['data']); assert 'data' not in str(there)
        await tal.no('ria','messages',action='media',room=room,id=row['id'])
        # Deleted for everyone also means the file is gone on both sides.
        files=lambda home:list(pathlib.Path(home.hass.config.path('alltagshub_media','messages')).glob('*')); assert len(files(berg))==len(files(tal))==1
        await berg.do('alex','messages',action='delete',room=room,id=row['id']); await until(lambda:not files(berg) and not files(tal),'files gone')
        # Recorded while the line is down: it follows later.
        voice={'kind':'voice','data':base64.b64encode(b'\x1a\x45\xdf\xa3'+bytes(range(256))*2000).decode(),'mime':'audio/webm;codecs=opus','secs':7.2}
        with patch.object(link_service.LinkService,'serve',lambda self,ws:asyncio.sleep(0)):
            await berg.service.lines[lid].ws.close(); await until(lambda:not berg.service.online() and not tal.service.online(),'down'); await tal.do('otto','messages',action='send',room=room,text='',media=voice)
        await tal.do('otto','connected',action='retry'); await until(lambda:any(x.get('media',{}).get('have') for x in berg.rt['messages']['rooms'][room]['rows']),'voice',12); assert berg.rt['messages']['rooms'][room]['rows'][-1]['media']['secs']==7
        for bad in ({'kind':'photo','data':'aGFsbG8='},{'kind':'file','data':'x'},'x',{'kind':'voice','data':voice['data'],'mime':'text/html','secs':3}): await berg.no('alex','messages',action='send',room=room,text='x',media=bad)
        assert len(files(berg))==1
        # A list of their own. The household shopping list stays out of it.
        made=(await berg.do('alex','connected',action='list_save',link=lid,name='Weihnachten',kind='shopping',to=[peer(berg,lid)]))['list']; await berg.do('alex','connected',action='list_item',link=lid,id=made,item={'text':'Gans','who':'them'})
        await until(lambda:'Gans' in str(tal.rt['links']),'list'); view=(await tal.do('otto','connected',action='read'))['links'][0]['lists'][0]; assert (view['name'],view['items'][0]['who'])==('Weihnachten','us'); assert (await tal.do('ria','connected',action='read'))['links'][0]['lists']==[]
        await tal.do('otto','connected',action='list_done',link=lid,id=made,item=view['items'][0]['id'],on=True); await until(lambda:next(iter(berg.rt['links']['links'][lid]['lists'][made]['items'].values()))['done'],'ticked'); assert 'Gans' not in str(berg.rt['data'])+str(tal.rt['data'])
        assert not any('Gans' in str(x.data) for x in tal.pushes['otto'])
        await berg.no('kim','connected',action='list_done',link=lid,id=made,item=view['items'][0]['id'],on=False)
        # An older version over there does not know lists or photos yet.
        berg.rt['links']['links'][lid]['info']['caps']=['chat']; assert 'neuere Version' in await berg.no('alex','messages',action='send',room=room,text='',media=voice); assert 'neuere Version' in await berg.no('alex','connected',action='list_save',link=lid,name='x',kind='tasks',to=[peer(berg,lid)]); await berg.do('alex','messages',action='send',room=room,text='Text geht')


async def test_a_circle_across_three_homes(tmp_path):
    async with three_homes() as (berg,tal,see):
        for home,name in ((berg,'berg'),(tal,'tal'),(see,'see')): home.hass.config.config_dir=str(tmp_path/name)
        one=await pair(berg,tal)
        invite=(await berg.do('alex','connected',action='invite',url=berg.url,private=True,name='Berg'))['invite']['text']; two=(await see.do('tina','connected',action='join',invite=invite,private=True,name='See'))['joined']
        await berg.do('alex','connected',action='confirm',link=two,yes=True); await see.do('tina','connected',action='confirm',link=two,yes=True); await until(lambda:two in berg.service.online() and berg.rt['links']['links'][two]['state']=='active' and see.rt['links']['links'][two]['state']=='active','second line')
        await see.do('tina','connected',action='member',link=two,person='tina',on=True); await until(lambda:berg.rt['links']['links'][two]['peers'],'tina')
        far=[{'link':one,'peer':peer(berg,one)},{'link':two,'peer':peer(berg,two)}]
        await berg.no('alex','messages',action='start',far=far,name='Fest'); await berg.do('alex','connected',action='member',link=two,person='alex',on=True)
        rid=(await berg.do('alex','messages',action='start',people=['kim'],far=far,name='Fest'))['room']
        for home,who in ((tal,'otto'),(see,'tina')):
            await until(lambda:rid in home.rt['messages']['rooms'],'asked'); shown=next(x for x in (await home.do(who,'messages',action='read'))['rooms'] if x['id']==rid); assert shown['asked'] and {x['name'] for x in shown['circle']}=={'Alex','Kim','Otto','Tina'}
            await home.no(who,'messages',action='open',room=rid); await home.no(who,'messages',action='send',room=rid,text='x')
        await tal.no('ria','messages',action='circle_answer',room=rid,yes=True)
        # Before anybody agreed, nothing leaves the house.
        await berg.do('alex','messages',action='send',room=rid,text='Nur bei uns'); assert berg.rt['messages']['rooms'][rid]['rows'][0]['state']==''
        await tal.do('otto','messages',action='circle_answer',room=rid,yes=True); await see.do('tina','messages',action='circle_answer',room=rid,yes=True)
        await until(lambda:[x['state'] for x in berg.rt['messages']['rooms'][rid]['roster'].values()]==['in']*4,'all in'); await until(lambda:[x['state'] for x in tal.rt['messages']['rooms'][rid]['roster'].values()].count('in')==4,'told')
        # Tal and See do not know each other. Berg passes on, with the right name and the photo.
        sent=await tal.do('otto','messages',action='send',room=rid,text='Ich bringe Kuchen',media={'kind':'photo','data':picture((900,600))}); mid=sent['open']['rows'][-1]['id']
        there=await until(lambda:next((x for x in see.rt['messages']['rooms'][rid]['rows'] if x['id']==mid and x['media']['have']),None),'passed on',10); assert there; row=(await see.do('tina','messages',action='open',room=rid))['open']['rows'][-1]; assert (row['name'],row['text'])==('Otto','Ich bringe Kuchen')
        assert 'Nur bei uns' not in str(see.rt['messages'])+str(tal.rt['messages']); assert see.pushes['tina'] and 'Fest' in str(see.pushes['tina'][-1].data['title'])
        assert (await see.do('tina','messages',action='media',room=rid,id=mid))['media']==(await tal.do('otto','messages',action='media',room=rid,id=mid))['media']
        await see.do('tina','messages',action='react',room=rid,id=mid,emoji='👍'); await until(lambda:tal.rt['messages']['rooms'][rid]['rows'][-1]['re'],'reaction'); assert (await tal.do('otto','messages',action='open',room=rid))['open']['rows'][-1]['re'][0]['name']=='Tina'
        await berg.do('alex','messages',action='send',room=rid,text='Super'); await until(lambda:berg.rt['messages']['rooms'][rid]['rows'][-1]['state']=='sent','both have it')
        await tal.do('otto','messages',action='delete',room=rid,id=mid); await until(lambda:'Kuchen' not in str(see.rt['messages'])+str(berg.rt['messages']),'deleted everywhere')
        # Tina leaves, Otto is taken out, and only the keeper may do that.
        await see.no('tina','messages',action='circle_edit',room=rid,name='Anders'); await see.do('tina','messages',action='leave',room=rid); assert rid not in see.rt['messages']['rooms']; await until(lambda:len(messages_in(berg,rid))==3,'left')
        await berg.do('alex','messages',action='send',room=rid,text='Ohne Tina'); await until(lambda:'Ohne Tina' in str(tal.rt['messages']),'still works'); assert 'Ohne Tina' not in str(see.rt['messages'])
        key=next(k for k,x in berg.rt['messages']['rooms'][rid]['roster'].items() if x['name']=='Otto'); await berg.do('alex','messages',action='circle_edit',room=rid,name='Familie',remove=[key]); await until(lambda:tal.rt['messages']['rooms'][rid].get('closed'),'taken out'); await tal.no('otto','messages',action='send',room=rid,text='Noch da?')


def messages_in(home,rid): return [x for x in home.rt['messages']['rooms'][rid]['roster'].values() if x['state']=='in']


@asynccontextmanager
async def away(berg,tal,lid):
    """The line is down for a while. Afterwards both find each other again."""
    with patch.object(link_service.LinkService,'serve',lambda self,ws:asyncio.sleep(0)):
        await berg.service.lines[lid].ws.close(); await until(lambda:not berg.service.online() and not tal.service.online(),'down'); yield
    for event in tal.service.wake.values(): event.set()
    await until(lambda:lid in berg.service.online() and lid in tal.service.online(),'back',12)


def row_of(home,lid,part,rid): return home.rt['links']['links'][lid][part][rid]


async def test_leaving_ends_shares_and_joining_again_starts_from_nothing():
    async with two_homes() as (berg,tal):
        lid=await pair(berg,tal); room='l-'+lid; await tal.do('otto','care',action='save',medicine={'person':'otto','name':'Ramipril','dose':'5 mg','times':['00:00','23:59']}); tal.rt['care']['medicines'][0]['since']='2020-01-01T00:00'
        for kind in ('care','help'): await tal.do('otto','connected',action='share_save',link=lid,share={'kind':kind,'person':'otto','to':[peer(tal,lid)]})
        rid=(await tal.do('otto','connected',action='list_save',link=lid,name='Einkauf Otto',kind='shopping',to=[peer(tal,lid)]))['list']; await tal.do('otto','connected',action='list_item',link=lid,id=rid,item={'text':'Birnen'}); await tal.do('otto','messages',action='send',room=room,text='Hallo Berg')
        await until(lambda:'Birnen' in str(berg.rt['links']) and 'Ramipril' in str(berg.rt['links']) and 'Hallo Berg' in str(berg.rt['messages']),'everything arrived')
        me=next(x for x in (await tal.do('otto','connected',action='read'))['links'][0]['members'] if x['person']=='otto'); assert [x['kind'] for x in me['ends']['shares']]==['care','help'] and me['ends']['lists']==['Einkauf Otto']
        assert 'Bestätigung' in await tal.no('otto','connected',action='member',link=lid,person='otto',on=False); await tal.no('ria','connected',action='member',link=lid,person='otto',on=False,confirmation='LEAVE_HOUSEHOLD')
        link=(await tal.do('otto','connected',action='member',link=lid,person='otto',on=False,confirmation='LEAVE_HOUSEHOLD'))['links'][0]; assert (link['joined'],link['shares'],link['lists'],link['stays'],link['inbox'],link['about'],link['log'])==(False,[],[],[],[],[],[])
        await until(lambda:not any(x in str(berg.rt['links']) for x in ('Birnen','Ramipril','Otto')),'gone over there'); assert 'Birnen' not in str(tal.rt['links']); await tal.no('otto','messages',action='open',room=room); assert 'Hallo Berg' not in str(tal.rt['messages'])
        # Nothing more is accepted, sent or pushed for somebody who left.
        for action,extra in (('list_item',{'id':rid,'item':{'text':'x'}}),('share_save',{'share':{'kind':'care','person':'otto','to':[]}})): assert 'zuerst' in await tal.no('otto','connected',action=action,link=lid,**extra)
        before=len(tal.pushes['otto']); await tal.do('otto','care',action='take',id=tal.rt['care']['medicines'][0]['id'],slot=dt_util.now().strftime('%Y-%m-%dT00:00')); await berg.do('alex','messages',action='send',room=room,text='Noch da?'); await asyncio.sleep(.2); assert 'Ramipril' not in str(berg.rt['links']) and len(tal.pushes['otto'])==before
        await tal.do('otto','care',action='alarm_save',alarm={'run':[],'buttons':{'otto':{'entities':['event.bed'],'contacts':['ria']}}}); await tal.hass.services.async_call('haushalt_planer','call_help',{'person':'person.otto'},blocking=True); assert tal.rt['care']['help']['otto']['far']==[]
        link=(await tal.do('otto','connected',action='member',link=lid,person='otto',on=True))['links'][0]; assert link['joined'] and (link['shares'],link['lists'],link['inbox'])==([],[],[]); await until(lambda:berg.rt['links']['links'][lid]['peers'],'introduced again'); assert (await tal.do('otto','messages',action='open',room=room))['open']['rows']==[]
        await asyncio.sleep(.2); assert 'Ramipril' not in str(berg.rt['links'])


async def test_answers_that_cross_end_the_same_in_both_homes():
    async with two_homes() as (berg,tal):
        lid=await pair(berg,tal); today=dt_util.now().date()
        plan=(await berg.do('alex','connected',action='stay_save',link=lid,plan={'child':'Mia','start':today.isoformat(),'pattern':'h'*7+'g'*7,'time':'17:00','place':''},to=[peer(berg,lid)]))['plan']; await until(lambda:plan in tal.rt['links']['links'][lid]['stays'],'plan')
        await tal.do('otto','connected',action='stay_answer',link=lid,id=plan,v=row_of(tal,lid,'stays',plan)['next']['v'],yes=True); await until(lambda:row_of(berg,lid,'stays',plan)['base'] and row_of(tal,lid,'stays',plan)['base'],'counts in both')
        swap={'from':(today+timedelta(days=1)).isoformat(),'to':(today+timedelta(days=2)).isoformat(),'us':True}; await tal.do('otto','connected',action='stay_swap',link=lid,id=plan,swap=swap); sid=next(iter(row_of(tal,lid,'stays',plan)['swaps'])); await until(lambda:sid in row_of(berg,lid,'stays',plan)['swaps'],'swap')
        async def seen(home,who): return (await home.do(who,'connected',action='read'))['links'][0]['stays'][0]
        usual=[x['us'] for x in (await seen(berg,'alex'))['days']]
        async with away(berg,tal,lid):
            await tal.do('otto','connected',action='stay_swap_answer',link=lid,id=plan,swap=sid,answer='gone'); mine=(await berg.do('alex','connected',action='stay_swap_answer',link=lid,id=plan,swap=sid,answer='yes'))['links'][0]['stays'][0]
            assert mine['swaps'][0]['state']=='said' and mine['waiting'] and [x['us'] for x in mine['days']]==usual
        async def both(): return await seen(berg,'alex'),await seen(tal,'otto')
        await until(lambda:not berg.rt['links']['links'][lid]['outbox'] and not tal.rt['links']['links'][lid]['outbox'] and link_service.stays.state(row_of(berg,lid,'stays',plan)['swaps'][sid])=='clash','settled')
        one,two=await both(); assert [x['swaps'][0]['state'] for x in (one,two)]==['clash','clash']; assert [x['us'] for x in one['days']]==usual==[not x['us'] for x in two['days']]; assert [(x['date'],x['us']) for x in one['handovers']]==[(x['date'],not x['us']) for x in two['handovers']]
        await until(lambda:any('überschnitten' in str(x.data) for x in berg.pushes['alex']) and any('überschnitten' in str(x.data) for x in tal.pushes['otto']),'told')
        # Agreed anew.
        await berg.do('alex','connected',action='stay_swap',link=lid,id=plan,swap={**swap,'us':False},again=sid); fresh=next(k for k in row_of(berg,lid,'stays',plan)['swaps'] if k!=sid); await until(lambda:fresh in row_of(tal,lid,'stays',plan)['swaps'],'again')
        await tal.do('otto','connected',action='stay_swap_answer',link=lid,id=plan,swap=fresh,answer='yes'); await until(lambda:all(link_service.stays.state(row_of(h,lid,'stays',plan)['swaps'][fresh])=='yes' for h in (berg,tal)),'yes'); one,two=await both(); assert [x['us'] for x in one['days']]==[not x['us'] for x in two['days']]!=usual


async def test_a_busy_list_a_refusal_and_a_silent_line():
    async with two_homes() as (berg,tal):
        lid=await pair(berg,tal); rid=(await berg.do('alex','connected',action='list_save',link=lid,name='Woche',kind='shopping',to=[peer(berg,lid)]))['list']; there=lambda:sorted(x['text'] for x in row_of(tal,lid,'lists',rid)['items'].values() if not x['gone'])
        for i in range(25):
            await berg.do('alex','connected',action='list_item',link=lid,id=rid,item={'text':'Nr %d'%i}); key=next(k for k,x in row_of(berg,lid,'lists',rid)['items'].items() if x['text']=='Nr %d'%i); await until(lambda:'Nr %d'%i in there(),'there'); await berg.do('alex','connected',action='list_remove',link=lid,id=rid,item=key)
        await until(lambda:row_of(berg,lid,'lists',rid)['items']=={}==row_of(tal,lid,'lists',rid)['items'],'nothing left to remember')
        # The other home cannot take it over: it does not count as delivered, and starting afresh repairs it.
        with patch.object(link_service.link_lists,'merge',side_effect=ValueError('invalid')): await berg.do('alex','connected',action='list_item',link=lid,id=rid,item={'text':'Milch'}); await until(lambda:row_of(berg,lid,'lists',rid)['stuck'],'refused')
        assert (await berg.do('alex','connected',action='read'))['links'][0]['lists'][0]['stuck'] and there()==[]; await berg.do('alex','connected',action='list_sync',link=lid,id=rid); await until(lambda:there()==['Milch'] and not row_of(berg,lid,'lists',rid)['stuck'],'afresh')
        # A line that broke without a word looks open, but nobody was heard.
        assert (await berg.do('alex','connected',action='read'))['links'][0]['online']; quiet=dt_util.utcnow()-timedelta(minutes=2); berg.service.heard[lid]=quiet; berg.rt['links']['links'][lid]['last']=links.stamp(quiet); view=(await berg.do('alex','connected',action='read'))['links'][0]; assert not view['online'] and view['since']==links.stamp(quiet)


async def test_disconnecting_while_the_other_home_is_away_keeps_no_texts():
    async with two_homes() as (berg,tal):
        lid=await pair(berg,tal); rid=(await berg.do('alex','connected',action='list_save',link=lid,name='Woche',kind='shopping',to=[peer(berg,lid)]))['list']; await until(lambda:rid in tal.rt['links']['links'][lid]['lists'],'list')
        with patch.object(link_service.LinkService,'serve',lambda self,ws:asyncio.sleep(0)):
            await berg.service.lines[lid].ws.close(); await until(lambda:not berg.service.online(),'down'); await berg.do('alex','connected',action='list_item',link=lid,id=rid,item={'text':'Probe'}); await berg.do('alex','connected',action='disconnect',link=lid,confirmation='DISCONNECT_HOUSEHOLD')
            saved=await berg.rt['links_store'].async_load(); assert saved['links'][lid]['state']=='ended' and not any(x in str(saved) for x in ('Probe','Woche','Otto','Tal'))
            # What an earlier version left behind goes at the next start, even with the area switched off.
            old=berg.rt['links']['links'][lid]; old['lists']={rid:{'name':'Probe'}}; await berg.rt['apply'](lambda d,t:d['settings'].update(connected_enabled=False),'test'); await berg.service.tidy_ended(); assert 'Probe' not in str(berg.rt['links'])+str(await berg.rt['links_store'].async_load()); await berg.rt['apply'](lambda d,t:d['settings'].update(connected_enabled=True),'test')
        for event in tal.service.wake.values(): event.set()
        await until(lambda:not tal.rt['links']['links'] and not berg.rt['links']['links'],'goodbye heard',12)
