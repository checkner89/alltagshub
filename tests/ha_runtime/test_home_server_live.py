import sys,pathlib;sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[2]/'custom_components'))
"""Tandoor, Grocy and CalDAV with a running Home Assistant and small stand-ins for the other servers."""
import json
from copy import deepcopy
from datetime import datetime,timedelta,timezone
from types import SimpleNamespace
from unittest.mock import patch
import pytest
from aiohttp import web
from aiohttp.test_utils import TestServer
from pytest_homeassistant_custom_component.common import MockConfigEntry
from homeassistant.setup import async_setup_component

KEY='testkey-0123456789'

class Grocy:
    """Products, units and one stock entry, with the calls Alltagshub uses."""
    def __init__(self): self.rows=[{'id':1,'product_id':1,'stock_id':'a','amount':5,'best_before_date':'2999-12-31','location_id':1}];self.calls=[];self.key='GROCY-API-KEY'
    def app(self):
        app=web.Application();static={'products':[{'id':1,'name':'Milch','qu_id_stock':1,'min_stock_amount':2},{'id':2,'name':'Salz','qu_id_stock':1}],'quantity_units':[{'id':1,'name':'Liter'}],'locations':[{'id':1,'name':'Kühlschrank'}]}
        async def objects(request):
            if request.headers.get(self.key)!=KEY: return web.json_response({},status=401)
            name=request.match_info['name'];return web.json_response(self.rows if name=='stock' else static[name])
        async def consume(request):
            body=await request.json();self.calls.append(('consume',request.match_info['id'],body['amount']));self.rows[0]['amount']-=body['amount'];return web.json_response([{'stock_id':'a'}])
        app.router.add_get('/api/objects/{name}',objects);app.router.add_post('/api/stock/products/{id}/consume',consume);return app

def tandoor():
    app=web.Application();recipe={'id':3,'name':'Kürbissuppe','servings':4,'updated_at':'2026-01-01T00:00:00Z','steps':[{'instruction':'Kochen.','ingredients':[{'food':{'name':'Kürbis'},'unit':{'name':'g'},'amount':500}]}],'keywords':[]}
    app.reads=0
    async def many(request):
        if request.headers.get('Authorization')!='Bearer '+KEY: return web.json_response({},status=403)
        return web.json_response({'results':[{'id':3,'name':'Kürbissuppe','updated_at':recipe['updated_at']}],'next':None})
    async def one(request): app.reads+=1;return web.json_response(recipe)
    app.router.add_get('/api/recipe/',many);app.router.add_get('/api/recipe/3/',one);return app

@pytest.fixture
async def ready(hass,socket_enabled):
    import haushalt_planer as hp
    assert await async_setup_component(hass,'http',{})
    entry=MockConfigEntry(domain='haushalt_planer',data={},title='Alltagshub');entry.add_to_hass(hass)
    with patch('homeassistant.components.panel_custom.async_register_panel'), patch.object(hass.config_entries,'async_forward_entry_setups'):
        assert await hp.async_setup(hass,{})
        assert await hp.async_setup_entry(hass,entry) is not False
    yield hass.data['haushalt_planer']
    await hp.async_unload_entry(hass,entry)

async def test_grocy_connection_over_the_websocket(hass,hass_ws_client,ready):
    rt=ready;fake=Grocy();server=TestServer(fake.app());await server.start_server();url=f'http://127.0.0.1:{server.port}'
    client=await hass_ws_client(hass)
    async def call(**payload):
        await client.send_json_auto_id({'type':'haushalt_planer/import','payload':{'source':'grocy',**payload}});return await client.receive_json()
    try:
        assert (await call(action='status'))['result']['enabled'] is False
        assert (await call(action='preview',url=url,token='wrong-key-000',confirmed=True))['success'] is False
        seen=await call(action='preview',url=url,token=KEY,confirmed=True);assert seen['success'] and seen['result']['found']==1
        done=await call(action='connect',url=url,token=KEY,interval=1,write=True,confirmed=True);assert done['success'] and KEY not in json.dumps(done)
        await hass.async_block_till_done(wait_background_tasks=True)
        milk=rt['data']['pantry'][0];assert (milk['name'],milk['quantity'],milk['minimum'])==('Milch',5,2)
        assert KEY not in json.dumps(rt['data'])
        await rt['apply'](lambda data,today:data['pantry'][0].update(quantity=3),'test')
        await rt['connections'].run('grocy',force=True)
        assert fake.calls==[('consume','1',2.0)] and rt['data']['pantry'][0]['quantity']==3
        revision=rt['data']['revision'];await rt['connections'].run('grocy',force=True);assert rt['data']['revision']==revision and len(fake.calls)==1
        status=(await call(action='status'))['result'];assert status['enabled'] and status['write'] and status['error']==''
        fake.key='X-Changed';await rt['connections'].run('grocy',force=True);assert 'abgelehnt' in (await call(action='status'))['result']['error']
        assert (await call(action='disconnect'))['result']['enabled'] is False and rt['data']['pantry'][0]['quantity']==3
    finally: rt['connections'].stop();await server.close()

async def test_tandoor_connection_reads_changed_recipes_only(hass,hass_ws_client,ready):
    rt=ready;app=tandoor();server=TestServer(app);await server.start_server();client=await hass_ws_client(hass)
    try:
        await client.send_json_auto_id({'type':'haushalt_planer/import','payload':{'source':'tandoor','action':'connect','url':f'http://127.0.0.1:{server.port}','token':KEY,'interval':24,'confirmed':True}})
        assert (await client.receive_json())['success'];await hass.async_block_till_done(wait_background_tasks=True)
        assert [r['title'] for r in rt['data']['recipes']]==['Kürbissuppe'];reads=app.reads
        await rt['connections'].run('tandoor',force=True);assert app.reads==reads and len(rt['data']['recipes'])==1
        await rt['connections'].run('tandoor');assert app.reads==reads
    finally: await server.close()

async def test_reload_during_a_sync_keeps_the_connection(hass,hass_ws_client,ready):
    # The old instance is still talking to Grocy while Home Assistant already runs the new one.
    rt=ready;fake=Grocy();server=TestServer(fake.app());await server.start_server();client=await hass_ws_client(hass)
    try:
        await client.send_json_auto_id({'type':'haushalt_planer/import','payload':{'source':'grocy','action':'connect','url':f'http://127.0.0.1:{server.port}','token':KEY,'interval':1,'write':True,'confirmed':True}})
        assert (await client.receive_json())['success'];await hass.async_block_till_done(wait_background_tasks=True)
        hub=rt['connections'];before=deepcopy(hub.config);assert before['grocy']['token']==KEY
        hass.data['haushalt_planer']={**rt}
        await hub.run('grocy',force=True)
        await client.send_json_auto_id({'type':'haushalt_planer/import','payload':{'source':'grocy','action':'status'}})
        hass.data['haushalt_planer']=rt
        assert (await client.receive_json())['result']['enabled'] is True and hub.config==before
    finally: rt['connections'].stop();await server.close()

ZONE='BEGIN:VTIMEZONE\r\nTZID:Europe/Berlin\r\nBEGIN:STANDARD\r\nDTSTART:19701025T030000\r\nTZOFFSETFROM:+0200\r\nTZOFFSETTO:+0100\r\nEND:STANDARD\r\nEND:VTIMEZONE\r\n'
def file(body): 
    from icalendar import Calendar
    return Calendar.from_ical('BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Test//DE\r\n'+ZONE+'BEGIN:VEVENT\r\nUID:one\r\nDTSTAMP:20260101T000000Z\r\n'+body+'END:VEVENT\r\nEND:VCALENDAR\r\n')

class Item:
    def __init__(self,data): self.icalendar_instance=data;self.saved=self.deleted=0
    def load(self): return self
    def save(self): self.saved+=1
    def delete(self,if_match=False): self.deleted+=1

def dav(item): return SimpleNamespace(platform=SimpleNamespace(platform_name='caldav'),coordinator=SimpleNamespace(calendar=SimpleNamespace(search=lambda **kw:[item])))

async def test_caldav_event_keeps_everything_that_was_not_edited(hass):
    from zoneinfo import ZoneInfo
    from haushalt_planer import caldav_edit as ce
    berlin=ZoneInfo('Europe/Berlin');start=datetime(2026,12,1,15,tzinfo=berlin);now=datetime(2026,11,1,tzinfo=timezone.utc)
    item=Item(file('DTSTART;TZID=Europe/Berlin:20261201T150000\r\nDURATION:PT1H\r\nSUMMARY:Zahnarzt\r\nX-APPLE-STRUCTURED-LOCATION:geo\r\nBEGIN:VALARM\r\nACTION:DISPLAY\r\nTRIGGER:-PT30M\r\nEND:VALARM\r\n'))
    event={'summary':'Zahnarzt','description':'','location':'Praxis','dtstart':start,'dtend':start+timedelta(hours=1)}
    await ce.async_update(hass,dav(item),'one',start,event,now);text=item.icalendar_instance.to_ical().decode()
    assert item.saved==1 and 'DURATION:PT1H' in text and 'LOCATION:Praxis' in text and 'TRIGGER:-PT30M' in text and 'X-APPLE-STRUCTURED-LOCATION' in text
    later=start+timedelta(days=1);await ce.async_update(hass,dav(item),'one',start,{**event,'dtstart':later,'dtend':later+timedelta(hours=2)},now);text=item.icalendar_instance.to_ical().decode()
    assert 'DTSTART;TZID=Europe/Berlin:20261202T150000' in text and 'DTEND;TZID=Europe/Berlin:20261202T170000' in text and 'DURATION' not in text and text.count('BEGIN:VTIMEZONE')==1
    await ce.async_update(hass,dav(item),'one',later,{**event,'dtstart':later.date(),'dtend':later.date()+timedelta(days=1)},now)
    assert 'DTSTART;VALUE=DATE:20261202' in item.icalendar_instance.to_ical().decode()
    await ce.async_delete(hass,dav(item),'one',later);assert item.deleted==1

async def test_caldav_leaves_series_and_invitations_alone(hass):
    from haushalt_planer import caldav_edit as ce
    start=datetime(2026,12,1,10,tzinfo=timezone.utc);event={'summary':'X','dtstart':start,'dtend':start+timedelta(hours=1)}
    for extra,reason in (('RRULE:FREQ=WEEKLY\r\n','series'),('ATTENDEE:mailto:b@example.org\r\n','people')):
        item=Item(file('DTSTART:20261201T100000Z\r\nDTEND:20261201T110000Z\r\nSUMMARY:X\r\n'+extra))
        for job in (ce.async_update(hass,dav(item),'one',start,event,start),ce.async_delete(hass,dav(item),'one',start)):
            with pytest.raises(ce.CannotEdit) as caught: await job
            assert caught.value.reason==reason and not item.saved and not item.deleted
    with pytest.raises(ce.CannotEdit) as caught: await ce.async_delete(hass,dav(item),'other',start)
    assert caught.value.reason=='gone'
    assert ce.calendar_of(SimpleNamespace(platform=SimpleNamespace(platform_name='google'),coordinator=item)) is None
