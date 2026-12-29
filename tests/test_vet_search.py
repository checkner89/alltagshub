"""The vet nearby that is open now. Services answer with invented practices, no request leaves this test."""
import asyncio, json, sys, types, unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path
from types import SimpleNamespace as N
from unittest.mock import patch
from zoneinfo import ZoneInfo

name="vet_search_test_package"
package=types.ModuleType(name)
package.__path__=[str(Path(__file__).resolve().parents[1]/"custom_components"/"haushalt_planer")]
sys.modules[name]=package
from vet_search_test_package import opening_hours as oh, vet_search as vet

BERLIN=ZoneInfo('Europe/Berlin'); SPOT=[52.12345,9.54321]
def local(text): return datetime.fromisoformat(text).replace(tzinfo=BERLIN)
def is_open(rule,text,country='DE'): return oh.status(rule,local(text),oh.holidays_of(country))
GERMANY=[{'type':'area','id':1,'tags':{'admin_level':'2','ISO3166-1':'DE','boundary':'administrative'}},{'type':'area','id':2,'tags':{'admin_level':'4','ISO3166-2':'DE-NI'}}]
def node(i,north,**tags): return {'type':'node','id':i,'lat':SPOT[0]+north,'lon':SPOT[1],'tags':{'amenity':'veterinary',**{k.replace('_',':') if k.startswith(('addr','contact')) else k:v for k,v in tags.items()}}}
def google(i,north,**more): return {'id':i,'displayName':{'text':'Praxis '+i},'formattedAddress':'Musterstraße '+i+', Musterort','location':{'latitude':SPOT[0]+north,'longitude':SPOT[1]},'nationalPhoneNumber':'0555 '+i*3,'businessStatus':'OPERATIONAL','utcOffsetMinutes':60,**more}


class Hours(unittest.TestCase):
    def test_always_and_lunch_break(self):
        self.assertEqual(is_open('24/7','2026-12-25T03:00'),('open',None))
        rule='Mo-Fr 08:00-12:00,14:00-18:00; Sa 09:00-12:00'
        for at,want in (('2026-12-02T11:59',('open',720)),('2026-12-02T12:00',('closed',None)),('2026-12-02T14:00',('open',1080)),('2026-12-05T10:00',('open',720)),('2026-12-06T10:00',('closed',None))): self.assertEqual(is_open(rule,at),want,at)

    def test_over_midnight(self):
        rule='Fr 20:00-02:00'
        self.assertEqual(is_open(rule,'2026-12-05T01:30'),('open',120))
        self.assertEqual(is_open(rule,'2026-12-05T02:00'),('closed',None))
        self.assertEqual(is_open(rule,'2026-12-04T23:00'),('open',1560))

    def test_public_holidays(self):
        rule='Mo-Fr 08:00-18:00'
        # Nobody knows whether the usual hours count on a holiday, unless the rule says so.
        self.assertEqual(is_open(rule,'2026-12-25T10:00')[0],'unknown')
        self.assertEqual(is_open(rule+'; PH off','2026-12-25T10:00')[0],'closed')
        self.assertEqual(is_open(rule+'; PH 10:00-12:00','2026-12-25T10:00'),('open',720))
        # A holiday of some regions only, and the half days before Christmas and New Year.
        self.assertEqual(is_open(rule+'; PH off','2027-01-06T10:00')[0],'unknown')
        self.assertEqual(is_open(rule,'2026-12-24T10:00')[0],'unknown')
        self.assertEqual(is_open(rule+'; Dec 24 08:00-12:00','2026-12-24T10:00'),('open',720))
        self.assertEqual(is_open('Mo-Fr 08:00-18:00','2027-04-26T10:00','NL')[0],'unknown')
        self.assertTrue(oh.holidays_of('DE')(local('2027-03-29T00:00').date()))

    def test_seasons_and_single_dates(self):
        self.assertEqual(is_open('Nov-Feb: Mo-Sa 10:00-16:00; Mar-Oct: Mo-Sa 08:00-18:00','2027-01-18T09:00')[0],'closed')
        self.assertEqual(is_open('Mo-Fr 08:00-18:00; Dec 28-Jan 02 off','2026-12-30T10:00')[0],'closed')

    def test_what_is_not_understood_stays_unknown(self):
        for rule in ('','by appointment','Mo-Fr 09:00+','SH Mo-Fr 09:00-12:00','Mo[1] 09:00-12:00','sunrise-sunset','week 1-20 Mo 09:00-12:00','Mo-Fr 08.00-12.00','Mo-Fr 09:00-12:00 || "call"','Mo-Fr 09:00-25:99','Mo-Fr','x'*1200,None,'2027 Mo-Fr 08:00-12:00'):
            self.assertEqual(is_open(rule,'2026-12-02T10:00')[0],'unknown',rule)
        self.assertEqual(is_open('Mo-Fr 09:00-12:00 "nach Vereinbarung"','2026-12-02T10:00')[0],'unknown')


class Google(unittest.TestCase):
    now=datetime(2026,12,2,13,32,tzinfo=timezone.utc)
    def test_everything_comes_from_the_open_hit(self):
        doc={'places':[google('1',.01,currentOpeningHours={'openNow':False}),google('2',.02),google('3',.03,currentOpeningHours={'openNow':True,'nextCloseTime':'2026-12-02T17:00:00Z'},attributions=[{'provider':'Beispielquelle','providerUri':'https://example.org/'},{'provider':'x','providerUri':'javascript:1'}],googleMapsUri='https://maps.google.com/?cid=3')]}
        out=vet.answer('google',vet.google_rows(doc,SPOT,self.now),15,self.now); row=next(x for x in out['rows'] if x['state']=='open')
        self.assertEqual((row['id'],row['name'],row['address'],row['phone'],row['geo'],row['km'],row['closes'],row['there'],row['page']),('3','Praxis 3','Musterstraße 3, Musterort','0555 333',[52.15345,9.54321],3.3,'18:00','14:32','https://maps.google.com/?cid=3'))
        self.assertEqual(row['notes'],[{'name':'Beispielquelle','link':'https://example.org/'},{'name':'x','link':''}])
        self.assertEqual(([x['state'] for x in out['rows']],out['closed'],out['found']),(['unknown','open'],1,3))

    def test_closed_for_a_while_beats_the_usual_hours(self):
        rows=vet.google_rows({'places':[google('1',.01,businessStatus='CLOSED_TEMPORARILY',currentOpeningHours={'openNow':True}),google('2',.02,businessStatus='CLOSED_PERMANENTLY'),google('3',.03,currentOpeningHours={'specialDays':[{'date':{'year':2026,'month':12,'day':2}}],'openNow':False,'weekdayDescriptions':['Mittwoch: 08:00–18:00 Uhr']})]},SPOT,self.now)
        self.assertEqual([(x['id'],x['state']) for x in rows],[('1','closed'),('3','closed')])

    def test_twenty_hits_without_a_confirmed_one(self):
        rows=vet.google_rows({'places':[google(str(i),i/100) for i in range(1,24)]},SPOT,self.now); out=vet.answer('google',rows,15,self.now)
        self.assertEqual((len(out['rows']),{x['state'] for x in out['rows']},out['closed']),(20,{'unknown'},0))
        self.assertEqual(vet.google_rows({},SPOT,self.now),[])


class Map(unittest.TestCase):
    now=datetime(2026,12,2,9,32,tzinfo=timezone.utc)
    def rows(self,*elements,land='DE',now=None): return vet.osm_rows({'elements':[*GERMANY,*elements]},SPOT,now or self.now,land,BERLIN if land else None)
    def test_everything_comes_from_the_open_hit(self):
        rows=self.rows(node(3,.03,name='Praxis C',opening_hours='Mo-Fr 08:00-18:00',phone='+49 555 333; +49 555 334',addr_street='Musterstraße',addr_housenumber='3',addr_postcode='00000',addr_city='Musterort'),node(1,.01,name='Praxis A',opening_hours='Mo-Fr 14:00-18:00'),node(2,.02,name='Praxis B',phone='nur abends'))
        self.assertEqual([(x['id'],x['state'],x['phone']) for x in rows],[('node/1','closed',''),('node/2','unknown',''),('node/3','open','+49 555 333')])
        self.assertEqual((rows[2]['name'],rows[2]['address'],rows[2]['km'],rows[2]['closes'],rows[2]['there']),('Praxis C','Musterstraße 3, 00000 Musterort',3.3,'18:00','10:32'))

    def test_an_area_has_its_middle_and_says_so(self):
        way={'type':'way','id':7,'center':{'lat':52.13,'lon':9.5432},'tags':{'amenity':'veterinary','name':'Tierklinik am Park','opening_hours':'24/7'}}
        rows=self.rows(way,node(8,.0066,name='Tierklinik am Park'),{'type':'way','id':9,'tags':{'amenity':'veterinary'}})
        self.assertEqual([(x['id'],x['rough'],x['state'],x['closes']) for x in rows],[('way/7',True,'open','')])

    def test_two_different_answers_for_one_practice_are_no_answer(self):
        rows=self.rows(node(1,.01,name='Praxis A',opening_hours='24/7'),node(2,.0101,name='Praxis A',opening_hours='Mo 08:00-09:00'))
        self.assertEqual([(x['id'],x['state']) for x in rows],[('node/1','unknown')])

    def test_the_clock_of_the_place_counts(self):
        shop=node(1,.01,opening_hours='Mo-Su 09:00-12:00')
        # 09:30 in summer time, 08:30 one day later.
        self.assertEqual(self.rows(shop,now=datetime(2026,10,24,7,30,tzinfo=timezone.utc))[0]['state'],'open')
        self.assertEqual(self.rows(shop,now=datetime(2026,10,25,7,30,tzinfo=timezone.utc))[0]['state'],'closed')
        # Without a certain time zone nothing is claimed, not even 24/7.
        self.assertEqual(self.rows(node(1,.01,opening_hours='24/7'),land='')[0]['state'],'unknown')
        for tags in ({'addr_country':'NL'},{'phone':'+31 555 1234'}): self.assertEqual(self.rows(node(1,.01,opening_hours='24/7',**tags))[0]['state'],'unknown')

    def test_country_and_time_zone_come_with_the_answer(self):
        area=lambda level,**t:{'type':'area','tags':{'admin_level':level,**{k.replace('_','-'):v for k,v in t.items()}}}
        self.assertEqual(vet.land_of(GERMANY),('DE','Europe/Berlin'))
        self.assertEqual(vet.land_of([area('2',ISO3166_1='ES'),area('4',ISO3166_2='ES-CN')]),('ES','Atlantic/Canary'))
        self.assertEqual(vet.land_of([area('2',ISO3166_1='US'),area('4',ISO3166_2='US-NY',timezone='America/New_York')]),('US','America/New_York'))
        self.assertEqual(vet.land_of([area('2',ISO3166_1='US')]),('US',''))
        self.assertEqual(vet.land_of([area('2',ISO3166_1='US')],('US',(52.1,9.5),'America/Chicago'),SPOT),('US','America/Chicago'))
        self.assertEqual(vet.land_of([]),('',''))

    def test_many_hits_are_cut_but_an_open_one_stays(self):
        rows=self.rows(*[node(i,i/1000,name='P'+str(i)) for i in range(1,40)],node(50,.05,name='Z',opening_hours='24/7')); out=vet.answer('osm',rows,15,self.now)
        self.assertEqual((len(out['rows']),out['rows'][-1]['id'],out['left_out']),(20,'node/50',20))


class Answer:
    def __init__(self,status=200,body=b'{}',headers=None): self.status,self.body,self.headers=status,body,headers or {}; self.content=self
    async def read(self,n): out,self.body=self.body[:n],self.body[n:]; return out
    async def __aenter__(self): return self
    async def __aexit__(self,*a): return False
class Session:
    def __init__(self,answer): self.answer,self.calls=answer,[]
    def post(self,url,**options):
        self.calls.append((url,options))
        if isinstance(self.answer,Exception): raise self.answer
        return self.answer

class ClientError(Exception): pass
AIOHTTP=types.ModuleType('aiohttp'); AIOHTTP.ClientError=ClientError; AIOHTTP.ClientTimeout=lambda total:total

class Asking(unittest.TestCase):
    now=datetime(2026,12,2,9,32,tzinfo=timezone.utc)
    def setUp(self): vet._pause.clear()
    def ask(self,session,provider='osm',spot=SPOT,km=15):
        async def zone(name): return ZoneInfo(name)
        cfg={**vet.initial(),'provider':provider,'key':'k'*39 if provider=='google' else ''}
        with patch.dict(sys.modules,{'aiohttp':AIOHTTP}): return asyncio.run(vet.search(session,cfg,spot,km,self.now,None,zone))
    def test_only_the_rounded_point_goes_out(self):
        s=Session(Answer(body=json.dumps({'elements':[*GERMANY,node(1,.01,opening_hours='24/7')]}).encode())); out=self.ask(s)
        (url,o),=s.calls
        self.assertEqual((url,out['rows'][0]['state'],o['allow_redirects'],o['timeout']),(vet.OVERPASS,'open',False,12))
        self.assertEqual(o['data']['data'],'[out:json][timeout:8];nwr["amenity"="veterinary"](around:15000,52.123,9.543);out center tags;is_in(52.123,9.543)->.a;area.a["boundary"="administrative"]["admin_level"~"^[24]$"];out tags;')
        s=Session(Answer()); out=self.ask(s,'google',km=30); (url,o),=s.calls
        self.assertEqual((url,out['found'],o['headers']['X-Goog-Api-Key']),(vet.GOOGLE,0,'k'*39))
        self.assertEqual(o['json'],{'includedTypes':['veterinary_care'],'rankPreference':'DISTANCE','maxResultCount':20,'locationRestriction':{'circle':{'center':{'latitude':52.123,'longitude':9.543},'radius':30000.0}}})
        self.assertNotIn('k'*39,json.dumps(out))
    def test_failures_have_a_sentence_and_ask_nobody_else(self):
        for provider,answer,text in (('google',Answer(400),vet.KEY),('google',Answer(403),vet.KEY),('google',Answer(500),vet.DOWN),('osm',Answer(504),vet.DOWN),('osm',asyncio.TimeoutError(),vet.DOWN),('google',ClientError('key in the text'),vet.DOWN),('osm',Answer(body=b'<html>'),vet.DOWN),('osm',Answer(body=b'{"elements":[],"remark":"runtime error: Query timed out"}'),vet.DOWN),('osm',Answer(body=b'[]'),vet.DOWN),('osm',Answer(body=b' '*(vet.MAX_BYTES+5)),vet.DOWN)):
            s=Session(answer)
            with self.assertRaises(ValueError) as e: self.ask(s,provider)
            self.assertEqual((str(e.exception),len(s.calls)),(text,1))
    def test_too_many_requests_pause_this_service(self):
        for provider,text in (('google',vet.QUOTA),('osm',vet.WAIT)):
            s=Session(Answer(429,headers={'Retry-After':'120'}))
            with self.assertRaises(ValueError) as e: self.ask(s,provider)
            self.assertEqual(str(e.exception),text)
            with self.assertRaises(ValueError) as e: self.ask(s,provider)
            self.assertEqual((str(e.exception),len(s.calls)),(vet.WAIT,1))
    def test_off_or_nonsense_asks_nobody(self):
        for provider,spot,km in (('off',SPOT,15),('osm',None,15),('osm',['a',1],15),('osm',[91,1],15),('osm',SPOT,500)):
            s=Session(Answer())
            with self.assertRaises(ValueError): self.ask(s,provider,spot,km)
            self.assertEqual(s.calls,[])


class Settings(unittest.TestCase):
    def test_off_by_default_and_the_key_stays_here(self):
        self.assertEqual(vet.stored(None)['provider'],'off'); self.assertEqual(vet.stored({'provider':'google'})['provider'],'off')
        with self.assertRaises(ValueError): vet.configure(vet.initial(),{'provider':'osm'})
        with self.assertRaises(ValueError): vet.configure(vet.initial(),{'provider':'google','confirmed':True})
        cfg=vet.configure(vet.initial(),{'provider':'google','confirmed':True,'key':'A'*39,'region':'Musterland','phone':'0555 11','link':'https://example.org/notdienst'})
        self.assertEqual(vet.public(cfg),{'provider':'google','region':'Musterland','phone':'0555 11','link':'https://example.org/notdienst','has_key':True})
        self.assertEqual(vet.configure(cfg,{'provider':'google','region':'x'})['key'],'A'*39)
        self.assertEqual(vet.configure(cfg,{'provider':'osm','confirmed':True})['key'],'')
        for bad in ({'link':'http://example.org'},{'link':'javascript:alert(1)'},{'phone':'ruf mich an'},{'key':'zu kurz'}):
            with self.assertRaises(ValueError): vet.configure(cfg,{'provider':'google',**bad})

    def test_only_the_own_position_with_its_age(self):
        now=datetime(2026,12,2,9,0,tzinfo=timezone.utc); place={'latitude':52.1,'longitude':9.5}
        states={'person.kim':N(attributes={**place,'user_id':'u1','source':'device_tracker.kim'},last_updated=now),'device_tracker.kim':N(attributes=place,last_updated=now-timedelta(hours=5)),'person.robin':N(attributes={'user_id':'u2'},last_updated=now)}
        self.assertEqual(vet.position(states.get,'person.kim','u1',now),{'geo':[52.1,9.5],'minutes':300})
        for entity,user in (('person.kim','u2'),('person.robin','u2'),('person.gone','u1'),('device_tracker.kim','u1')): self.assertIsNone(vet.position(states.get,entity,user,now))


if __name__=='__main__': unittest.main()
