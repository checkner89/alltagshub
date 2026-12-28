import sys,pathlib;sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[2]))
import custom_components.haushalt_planer  # ours has to be found before the one of the test package
from datetime import date,timedelta
import pytest
from pytest_homeassistant_custom_component.common import MockUser
from homeassistant.core import Context
from homeassistant.exceptions import HomeAssistantError
from homeassistant.setup import async_setup_component
from test_care_live import start,DAY  # a Monday

LIST='todo.alltagshub_packliste'
day=lambda n:(date.fromisoformat(DAY)+timedelta(days=n)).isoformat()


async def test_the_next_trip_in_home_assistant(hass,freezer,hass_ws_client):
    await hass.config.async_set_time_zone('UTC'); assert await async_setup_component(hass,'todo',{}); rt,entry=await start(hass)
    ws=await hass_ws_client(hass); freezer.move_to(DAY+' 08:00:00+00:00')  # signed in before the clock moves
    def seed(d,t):
        from custom_components.haushalt_planer.planner import configure
        configure(d,[{'days':[0,1,2,3,4,5,6],'budget':0,'absences':[],'id':'p1','name':'Alex'}],[],t); d['settings']['trips_enabled']=True
    await rt['apply'](seed,'test'); await hass.async_block_till_done()
    # Nothing appears before somebody plans a trip.
    assert hass.states.get(LIST) is None and hass.states.get('sensor.alltagshub_tage_bis_reise') is None
    with pytest.raises(HomeAssistantError): await hass.services.async_call('haushalt_planer','add_packing_item',{'name':'Hat'},blocking=True)
    await ws.send_json({'id':1,'type':'haushalt_planer/change','payload':{'action':'trip_save','title':'Sea','place':'Beach','start':day(4),'end':day(8),'kinds':['beach'],'people':['p1']}}); answer=await ws.receive_json(); assert answer['success'],answer
    assert answer['result']['trips']['rows'][0]['title']=='Sea'; await hass.async_block_till_done()
    assert hass.states.get('sensor.alltagshub_tage_bis_reise').state=='4'; left=int(hass.states.get('sensor.alltagshub_packliste_offen').state); assert left>20 and int(hass.states.get(LIST).state)==left
    assert hass.states.get('calendar.alltagshub_reisen').attributes['message']=='Sea'
    # Assist and automations use the list like any other.
    await hass.services.async_call('todo','add_item',{'item':'Kite'},target={'entity_id':LIST},blocking=True); rows=(await hass.services.async_call('todo','get_items',{},target={'entity_id':LIST},blocking=True,return_response=True))[LIST]['items']; assert 'Kite' in [x['summary'] for x in rows] and '5 × Socks' in [x['summary'] for x in rows]
    await hass.services.async_call('todo','update_item',{'item':'Kite','status':'completed'},target={'entity_id':LIST},blocking=True); assert int(hass.states.get(LIST).state)==left
    assert (await hass.services.async_call('haushalt_planer','add_packing_item',{'name':'Hat','person':'Alex','trip':'beach'},blocking=True,return_response=True))['trip']=='Sea'
    stranger=MockUser(name='Guest').add_to_hass(hass)
    with pytest.raises(HomeAssistantError): await hass.services.async_call('todo','add_item',{'item':'Bad'},target={'entity_id':LIST},blocking=True,context=Context(user_id=stranger.id+'x'))
    await rt['apply'](lambda d,t:d['settings'].update(trips_enabled=False),'test'); await hass.async_block_till_done(); assert hass.states.get(LIST).state=='unavailable'


async def test_an_address_is_looked_up_for_a_trip(hass,freezer,hass_ws_client,aioclient_mock):
    from custom_components.haushalt_planer import places
    places._known.clear(); assert await async_setup_component(hass,'todo',{}); hass.config.country='DE'; rt,entry=await start(hass); ws=await hass_ws_client(hass); n=iter(range(1,99))
    async def ask(words):
        await ws.send_json({'id':next(n),'type':'haushalt_planer/home','payload':{'action':'place_find','words':words,'lang':'de'}}); return await ws.receive_json()
    aioclient_mock.get('https://nominatim.openstreetmap.org/search',json=[{'lat':'53.5','lon':'11.25','name':'','address':{'road':'Strandweg','house_number':'12','postcode':'01234','town':'Musterhafen','country':'Deutschland','country_code':'de'}}])
    # Nothing leaves the house while the module is off.
    assert not (await ask('Strandweg 12'))['success'] and aioclient_mock.call_count==0
    await rt['apply'](lambda d,t:d['settings'].update(trips_enabled=True),'test'); before=rt['data']['revision']; answer=await ask('Strandweg 12'); assert answer['success'],answer
    assert answer['result']['places']==[{'name':'','address':'Strandweg 12, 01234 Musterhafen','geo':[53.5,11.25]}] and rt['data']['revision']==before
    url,sent=aioclient_mock.mock_calls[0][1],aioclient_mock.mock_calls[0][3]; assert url.query['q']=='Strandweg 12' and 'Alltagshub' in sent['User-Agent'] and hass.config.location_name not in str(url)
    assert not (await ask(''))['success']


async def test_when_to_leave_and_who_is_away(hass,freezer,hass_ws_client):
    """The Waze integration of Home Assistant is made up here. Nobody is asked without a yes, and one answer serves everybody for a while."""
    from homeassistant.core import SupportsResponse
    assert await async_setup_component(hass,'todo',{}); hass.config.country='DE'; hass.config.latitude,hass.config.longitude=53.5,10.0; rt,entry=await start(hass); ws=await hass_ws_client(hass); freezer.move_to(DAY+' 08:00:00+00:00'); n=iter(range(1,99)); asked=[]
    def seed(d,t):
        from custom_components.haushalt_planer.planner import configure
        configure(d,[{'days':[0,1,2,3,4,5,6],'budget':0,'absences':[],'id':k,'name':v} for k,v in (('p1','Alex'),('p2','Kim'))],[],t); d['settings']['trips_enabled']=True
    await rt['apply'](seed,'test'); await hass.async_block_till_done()
    async def send(kind,**payload): await ws.send_json({'id':next(n),'type':'haushalt_planer/'+kind,'payload':payload}); return await ws.receive_json()
    change=lambda **x:send('change',**x)
    async def ride(**x): return await send('home',action='trip_drive',id=trip,**{'way':'main',**x})
    away=lambda:[[y['start'] for y in p['absences']] for p in rt['data']['people']]
    answer=await change(action='trip_save',title='Sea',place='Beach',address='Strandweg 12',start=day(4),end=day(8),people=['p1','p2'],transport='car',checkin='16:00',checkout='10:00',away=True); assert answer['success'],answer
    trip=answer['result']['trips']['rows'][0]['id']; assert away()==[[day(4)],[day(4)]] and answer['result']['trips']['rows'][0]['missing']==[]
    # Without the switch and without the integration nothing is worked out.
    assert not (await ride())['success']; await change(action='trip_save',id=trip,drive=True); assert not (await ride())['success']
    async def waze(call): asked.append(dict(call.data)); return {'routes':[{'duration':180.0,'distance':236.0,'name':'A1','street_names':['A1']}]}
    hass.services.async_register('waze_travel_time','get_travel_times',waze,supports_response=SupportsResponse.ONLY)
    answer=await ride(); assert answer['success'],answer; found=answer['result']['drive']; assert found['arrive']=='16:00' and found['minutes']==180 and found['leave']<'13:00' and found['km']==236
    assert asked and all(x['origin']=='53.50000,10.00000' and x['destination']=='Strandweg 12' and x['region']=='eu' for x in asked),asked; assert not any('Sea' in str(x) or 'Alex' in str(x) for x in asked)
    count=len(asked); await ride(); await ride(again=True); assert len(asked)==count; freezer.tick(90); await ride(again=True); assert len(asked)>count
    # Another arrival is another question. The dates move the days away with them.
    count=len(asked); await change(action='trip_save',id=trip,arrive_at='18:00',start=day(3)); assert (await ride())['result']['drive']['arrive']=='18:00' and len(asked)>count; assert away()==[[day(3)],[day(3)]]
    back=(await ride(way='back'))['result']['drive']; assert back['leave']=='10:00' and back['arrive']>'13:00'
    # By train, with the module off or with a strange request there is no answer.
    assert not (await ride(way='up'))['success']; await change(action='trip_save',id=trip,transport='train'); assert not (await ride())['success']; await change(action='trip_save',id=trip,transport='car')
    async def broken(call): raise HomeAssistantError('secret detail')
    hass.services.async_register('waze_travel_time','get_travel_times',broken,supports_response=SupportsResponse.ONLY); freezer.tick(90); answer=await ride(again=True); assert 'secret' not in str(answer)
    await rt['apply'](lambda d,t:d['settings'].update(trips_enabled=False),'test'); assert not (await ride())['success']; await rt['apply'](lambda d,t:d['settings'].update(trips_enabled=True),'test')
    await change(action='trip_delete',id=trip); assert away()==[[],[]]
    answer=await change(action='time_off_set',people=['p1'],new={'kind':'away','start':day(20),'end':day(25)}); assert answer['result']['trips']['offers']==[{'start':day(20),'end':day(25),'people':['p1']}]


async def test_a_round_trip_with_rentals_payments_and_a_kitty(hass,freezer,hass_ws_client,hass_admin_user):
    """One night on the way, a car to collect, a deposit to pay and friends without an account."""
    from homeassistant.core import SupportsResponse
    from homeassistant.util import dt as dt_util
    from pytest_homeassistant_custom_component.common import async_mock_service
    await hass.config.async_set_time_zone('UTC'); assert await async_setup_component(hass,'todo',{}); hass.config.country='DE'; hass.config.latitude,hass.config.longitude=53.5,10.0; pushes=async_mock_service(hass,'notify','mobile_app_alex')
    hass.states.async_set('person.alex','home',{'user_id':hass_admin_user.id}); rt,entry=await start(hass); ws=await hass_ws_client(hass); freezer.move_to(DAY+' 08:00:00+00:00'); n=iter(range(1,99)); asked=[]
    def seed(d,t):
        from custom_components.haushalt_planer.planner import configure
        base={'days':[0,1,2,3,4,5,6],'budget':0,'absences':[]}
        configure(d,[{**base,'id':'p1','name':'Alex','entity':'person.alex','reminder':{'service':'mobile_app_alex','language':'en'}},{**base,'id':'p2','name':'Kim'}],[],t); d['settings']['trips_enabled']=True
    await rt['apply'](seed,'test'); await hass.async_block_till_done()
    async def send(command,/,**payload): await ws.send_json({'id':next(n),'type':'haushalt_planer/'+command,'payload':payload}); return await ws.receive_json()
    async def change(**x):
        answer=await send('change',**x); assert answer['success'],answer; return answer['result']['trips']['rows'][0]
    row=await change(action='trip_save',title='Fjord',place='Fjordby',address='Hamnveien 8',start=day(4),end=day(8),people=['p1','p2'],transport='car',checkin='15:00',checkout='10:00',drive=True,suggest=False,remind=0); trip=row['id']
    row=await change(action='trip_stop_save',id=trip,stay='Linden Inn',address='Lindenallee 4',start=day(3),end=day(4),checkin='18:00',checkout='09:00'); assert (row['start'],row['end'],[y['to'] is None for y in row['legs']])==(day(3),day(8),[False,False,True]); stop=next(y['id'] for y in row['stations'] if y['stop'])
    async def waze(call): asked.append(dict(call.data)); return {'routes':[{'duration':120.0,'distance':150.0,'name':'A1','street_names':['A1']}]}
    hass.services.async_register('waze_travel_time','get_travel_times',waze,supports_response=SupportsResponse.ONLY)
    for way,origin,goal in ((stop,None,'Lindenallee 4'),('main','Lindenallee 4','Hamnveien 8'),('back','Hamnveien 8',None)):
        answer=await send('home',action='trip_drive',id=trip,way=way); assert answer['success'],answer; assert answer['result']['drive']['minutes']==120; sent=asked[-1]
        if origin: assert origin in sent['origin']
        if goal: assert goal in sent['destination']
    # What has to be paid and collected is announced the evening before, once.
    await change(action='trip_pay_save',id=trip,kind='deposit',cents=20000,due=day(1),place='main'); row=await change(action='trip_rental_save',id=trip,kind='bike',host='Bike shop',start=day(4),start_at='10:00',end=day(6),end_at='17:00')
    assert any(x['key']=='helmet' for x in row['items'])
    freezer.move_to(DAY+' 19:00:20+00:00'); await rt['personal_tick'](dt_util.now()); await rt['personal_tick'](dt_util.now()); await hass.async_block_till_done(); assert len(pushes)==1 and pushes[0].data['title']=='Fjord' and 'Down payment' in pushes[0].data['message'] and '200' in pushes[0].data['message'] and 'Due tomorrow.' in pushes[0].data['message'],[x.data for x in pushes]
    freezer.move_to(day(3)+' 19:00:20+00:00'); await rt['personal_tick'](dt_util.now()); await hass.async_block_till_done(); assert 'Collect tomorrow: Rental bikes' in pushes[-1].data['message'],[x.data for x in pushes]
    events=(await hass.services.async_call('calendar','get_events',{'start_date_time':day(0)+' 00:00:00','end_date_time':day(9)+' 00:00:00'},target={'entity_id':'calendar.alltagshub_reisen'},blocking=True,return_response=True))['calendar.alltagshub_reisen']['events']; words=' | '.join(x['summary'] for x in events); assert 'Collect: Rental bikes' in words and 'Bring back: Rental bikes' in words,words; assert '200' not in str(events)
    # The deposit was paid by a friend: it lands in the kitty of the trip, and the kitty of the household stays empty.
    row=await change(action='trip_purse_set',id=trip,on=True,guests=[{'name':'Tom'}]); tom=row['purse']['guests'][0]['id']; row=await change(action='trip_pay_done',id=trip,pay=row['pays'][0]['id'],done=True,kitty=True,payer=tom,title='Deposit'); purse=row['purse']; owed=purse['transfers']; assert purse['total']==20000 and purse['one'] and len(owed)==1 and (owed[0]['from'],owed[0]['to'])==('@home',tom) and abs(owed[0]['cents']-13333)<=1,purse; assert not (rt['data'].get('kitty') or {}).get('entries')
    row=await change(action='trip_settle',id=trip,**{'from':'@home','to':tom,'cents':purse['transfers'][0]['cents']}); assert row['purse']['transfers']==[]
    # Everything is still there after a restart.
    assert await hass.config_entries.async_reload(entry.entry_id); await hass.async_block_till_done(); saved=hass.data['haushalt_planer']['data']['trips']['rows'][0]; assert [x['stay'] for x in saved['stops']]==['Linden Inn'] and len(saved['rentals'])==1 and saved['pays'][0]['paid'] and saved['purse']['guests'][0]['name']=='Tom'


async def test_invoices_are_read_kept_and_only_for_adults(hass,freezer,hass_ws_client,hass_admin_user,hass_read_only_user,hass_read_only_access_token):
    """A PDF and a photo with a payment: suggested, stored, opened, gone with the trip. Fictional invoice."""
    import base64,io
    from pathlib import Path
    from PIL import Image
    hass.config.currency='EUR'; hass.states.async_set('person.alex','home',{'user_id':hass_admin_user.id}); rt,entry=await start(hass); ws=await hass_ws_client(hass); other=await hass_ws_client(hass,hass_read_only_access_token); freezer.move_to(DAY+' 08:00:00+00:00'); n=iter(range(1,99))
    def seed(d,t):
        from custom_components.haushalt_planer.planner import configure
        configure(d,[{'days':[0,1,2,3,4,5,6],'budget':0,'absences':[],'id':'p1','name':'Alex','entity':'person.alex'}],[],t); d['settings']['trips_enabled']=True
    await rt['apply'](seed,'test'); await hass.async_block_till_done()
    async def send(command,/,**payload): await ws.send_json({'id':next(n),'type':'haushalt_planer/'+command,'payload':payload}); return await ws.receive_json()
    async def change(**x):
        answer=await send('change',**x); assert answer['success'],answer; rows=answer['result']['trips']['rows']; return rows[0] if rows else None
    def pdf(line):
        parts=[b'<</Type/Catalog/Pages 2 0 R>>',b'<</Type/Pages/Kids[3 0 R]/Count 1>>',b'<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>',None,b'<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>']
        text=b'BT /F1 12 Tf 50 780 Td 16 TL '+b' '.join(b'('+x.encode()+b") '" for x in line)+b' ET'; parts[3]=b'<</Length %d>>stream\n'%len(text)+text+b'\nendstream'
        out=b'%PDF-1.4\n'; at=[]
        for i,x in enumerate(parts,1): at.append(len(out)); out+=b'%d 0 obj\n'%i+x+b'\nendobj\n'
        start=len(out); return out+b'xref\n0 6\n0000000000 65535 f \n'+b''.join(b'%010d 00000 n \n'%x for x in at)+b'trailer<</Size 6/Root 1 0 R>>\nstartxref\n%d\n%%%%EOF'%start
    raw=pdf(['Beach house','Deposit EUR 200.00 due '+day(5),'Balance due EUR 600.00 due '+day(9),'IBAN DE89 3704 0044 0532 0130 00']); bill=base64.b64encode(raw).decode()
    found=(await send('home',action='trip_invoice',file=bill))['result']; assert [(x['kind'],x['cents'],x['due']) for x in found['rows']]==[('deposit',20000,day(5)),('rest',60000,day(9))] and found['iban']=='DE89370400440532013000',found
    assert (await send('home',action='trip_invoice',file=base64.b64encode(b'%PDF-1.4 broken').decode()))['result']['rows']==[]
    row=await change(action='trip_save',title='Sea',place='Beach',start=day(20),end=day(24),people=['p1']); trip=row['id']; folder=Path(hass.config.path('alltagshub_media','trips'))
    # A wrong amount keeps nothing behind.
    wrong=await send('change',action='trip_pay_save',id=trip,kind='deposit',cents=0,upload={'mime':'application/pdf','name':'a.pdf','data':bill}); assert not wrong['success'] and not list(folder.glob('*.bin'))
    # The description comes from the server only.
    forged=await change(action='trip_pay_save',id=trip,kind='site',cents=100,stored={'id':'b'*24,'mime':'application/pdf','size':9,'name':'x'}); assert forged['pays'][0]['files']==[]
    row=await change(action='trip_pay_save',id=trip,kind='deposit',cents=20000,due=day(5),method='transfer',to='Beach house',iban=found['iban'],ref='B 7',upload={'mime':'application/pdf','name':'Bill.pdf','data':bill}); pay=next(x for x in row['pays'] if x['kind']=='deposit'); assert [x['name'] for x in pay['files']]==['Bill.pdf']
    got=(await send('home',action='trip_file',id=trip,pay=pay['id'],file=pay['files'][0]['id']))['result']; assert base64.b64decode(got['data'])==raw
    code=(await send('home',action='trip_transfer',id=trip,pay=pay['id']))['result']['qr']; assert Image.open(io.BytesIO(base64.b64decode(code))).width>100
    picture=io.BytesIO(); Image.new('RGB',(80,60),'white').save(picture,'JPEG'); row=await change(action='trip_file_add',id=trip,pay=pay['id'],upload={'mime':'image/jpeg','name':'Photo.jpg','data':base64.b64encode(picture.getvalue()).decode()}); assert len(list(folder.glob('*.bin')))==2
    # What nobody knows any more is gone after a restart, the rest stays.
    (folder/('c'*24+'.bin')).write_bytes(b'x'); assert await hass.config_entries.async_reload(entry.entry_id); await hass.async_block_till_done(); assert len(list(folder.glob('*.bin')))==2
    pay=next(x for x in row['pays'] if x['kind']=='deposit'); row=await change(action='trip_file_delete',id=trip,pay=pay['id'],file=pay['files'][1]['id']); assert len(list(folder.glob('*.bin')))==1
    # Neither a child nor a display gets a file, an amount or an account number.
    rt=hass.data['haushalt_planer']; mine=dict(id=trip,pay=pay['id'],file=pay['files'][0]['id'])
    m=iter(range(1,99))
    async def as_other(command,/,**payload): await other.send_json({'id':next(m),'type':'haushalt_planer/'+command,'payload':payload}); return await other.receive_json()
    for role in ('child','display','guest','kiosk'):
        rt['policy']={**rt['policy'],'profiles':{**rt['policy'].get('profiles',{}),hass_read_only_user.id:{'role':role,'managed':True}}}
        for ask in (dict(action='trip_file',**mine),dict(action='trip_transfer',**mine),dict(action='trip_invoice',text='Total 5.00 EUR')):
            answer=await as_other('home',**ask); assert not answer['success'] and answer['error']['code']=='unauthorized',(role,answer)
        assert not (await as_other('change',action='trip_file_add',id=trip,pay=pay['id'],upload={'mime':'application/pdf','name':'a.pdf','data':bill}))['success']
    rt['policy']={**rt['policy'],'profiles':{**rt['policy']['profiles'],hass_read_only_user.id:{'role':'member'}}}; assert (await as_other('home',action='trip_file',**mine))['success']
    await change(action='trip_delete',id=trip); assert not list(folder.glob('*.bin'))
