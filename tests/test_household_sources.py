import asyncio
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import AsyncMock
from test_intelligent_household import START,person,planner
from household_test import household_sources as s
from household_test.household_tools import checkout

class Sources(unittest.TestCase):
    def test_event(self):
        data=planner.initial()
        task=dict(id='a',name='Water',minutes=10,count=1,days=list(range(7)),fixed='A',conditions=dict(event='frost',lead=1))
        data['people'],data['tasks']=planner.clean([person('A')],[task],START)
        planner.ensure(data,START)
        self.assertEqual(data['weeks'][START.isoformat()],[])
        weather={'2026-12-08':dict(templow=-1),'2026-12-09':dict(templow=-2)}
        self.assertEqual(s.events(data,START,weather,planner.device_create),1)
        row=data['weeks'][START.isoformat()][0]
        self.assertEqual(row['person'],'A')
        row['done']=True
        self.assertEqual(s.events(data,START.replace(day=8),weather,planner.device_create),0)

    def test_days_from_hourly_and_day_and_night_forecasts(self):
        from datetime import timedelta,timezone
        self.assertEqual([s.forecast_kind(x) for x in (0,1,2,3,4,6,7,None,'1')],['daily','daily','hourly','daily','twice_daily','twice_daily','daily','daily','daily'])
        zone=timezone(timedelta(hours=1))
        whole=[{'datetime':'2026-12-07','temperature':3}]
        self.assertIs(s.by_day(whole,'daily',zone),whole)
        hours=[{'datetime':f'2026-12-{6+(n+23)//24:02d}T{(n+23)%24:02d}:00:00+00:00','temperature':n%24,'precipitation':.5,'wind_speed':n%5,'condition':'sunny' if 8<=n%24<18 else 'clear-night'} for n in range(48)]
        days=s.by_day(hours,'hourly',zone)
        self.assertEqual([x['datetime'] for x in days],['2026-12-07','2026-12-08'],'the day starts at midnight in the house')
        self.assertEqual((days[0]['temperature'],days[0]['templow'],days[0]['precipitation'],days[0]['wind_speed'],days[0]['condition']),(23,0,12.0,4,'sunny'))
        halves=[{'datetime':'2026-12-07T06:00:00+01:00','is_daytime':True,'temperature':5,'condition':'rainy'},{'datetime':'2026-12-07T18:00:00+01:00','is_daytime':False,'temperature':-2,'condition':'clear-night'}]
        self.assertEqual(s.by_day(halves,'twice_daily',zone),[{'datetime':'2026-12-07','temperature':5,'templow':-2,'condition':'rainy'}])
        self.assertEqual(s.by_day([{'datetime':'2026-12-07T06:00:00Z','temperature':float('nan')}],'hourly',zone),[{'datetime':'2026-12-07'}])

    def test_forecast(self):
        rule=s.rule(dict(min='4',rain='25',gust=55,frost=True,entity='sensor.pv',op='above',value='3'))
        good=dict(templow=5,precipitation_probability=20,wind_gust_speed=50)
        forecast={'2026-12-07':dict(good,templow=-2),'2026-12-08':{},'2026-12-09':good}
        self.assertEqual(s.advice(rule,'2026-12-07',forecast,'4'),dict(sensor=True,weather=False,next='2026-12-09'))
        self.assertEqual(s.advice(rule,'2026-12-08',forecast,None),dict(sensor=None,weather=None))
        self.assertEqual(s.daily([dict(datetime='2026-12-07',temperature=32)],{'temperature_unit':'°F'})['2026-12-07']['temperature'],0)

    def test_feed(self):
        feed=s.parse_feed(b'<rss><channel><item><title>Muesli</title><link>https://www.lebensmittelwarnung.de/1</link><description><![CDATA[<b>Marke:</b> Test]]></description></item></channel></rss>')
        self.assertEqual(len(s.matches({'pantry':[dict(name='Test Müsli')]},feed)),1)
        self.assertFalse(s.matches({'pantry':[dict(name='Kakao')]},feed))

    def test_match(self):
        data=planner.initial()
        data['shopping_products']=[dict(id='p',name='Milch')]
        data['shopping_stores']=[dict(id='m',name='Markt')]
        checkout(data,dict(date=START.isoformat(),confirmed=True,store='m',lines=[dict(name='JA MILCH',product_id='p',unit='piece',quantity=1,cents=150)],cents=150),START,'A',{})
        self.assertEqual(data['shopping_products'][0]['price_history'][0]['list_name'],'Markt')
        self.assertEqual(data['shopping_spend'][0]['lines'][0]['receipt_name'],'JA MILCH')

class Remote(unittest.IsolatedAsyncioTestCase):
    async def test_cleanup(self):
        with tempfile.TemporaryDirectory() as folder:
            hass=SimpleNamespace(config=SimpleNamespace(media_dirs={'local':folder}),async_add_executor_job=asyncio.to_thread,services=SimpleNamespace(async_call=AsyncMock(side_effect=TimeoutError)))
            with self.assertRaises(TimeoutError):await s.ai_receipt(hass,'ai_task.ai',b'\xff\xd8\xff',None)
            self.assertFalse(list(Path(folder).iterdir()))

    async def test_redirect(self):
        from unittest.mock import MagicMock
        async def chunks(n):
            yield b'{"product":{"product_name":"Shampoo","quantity":"1 l"}}'
        for target in ['world.openbeautyfacts.org','world.openbeautyfacts.org.evil.test']:
            client=MagicMock()
            def get(url,**kwargs):
                response=MagicMock()
                response.__aenter__.return_value=SimpleNamespace(status=302 if 'foodfacts' in url else 200,headers={'Location':'https://'+target+'/test'},content=SimpleNamespace(iter_chunked=chunks))
                return response
            client.get.side_effect=get
            if target.endswith('test'):
                with self.assertRaises(ValueError):await s.lookup(client,'12345678','de','test')
                self.assertEqual(client.get.call_count,1)
            else:
                found=await s.lookup(client,'12345678','de','test')
                self.assertEqual((found['source'],found['category']),('Open Beauty Facts','household'))

    async def test_name_in_the_language_of_the_person_and_shelf(self):
        import json
        from unittest.mock import MagicMock
        body=json.dumps(dict(product=dict(product_name='Oat Drink',product_name_fr="Boisson à l'avoine",quantity='1 l',categories_tags=['en:plant-based-foods-and-beverages','en:beverages','en:milk-substitutes']))).encode()
        async def chunks(n): yield body
        client=MagicMock(); client.get.return_value.__aenter__.return_value=SimpleNamespace(status=200,headers={},content=SimpleNamespace(iter_chunked=chunks))
        self.assertEqual((await s.lookup(client,'12345678','fr','test'))['name'],"Boisson à l'avoine")
        found=await s.lookup(client,'12345678','../x','test')
        self.assertEqual((found['name'],found['category']),('Oat Drink','dairy'))
        self.assertNotIn('../x',client.get.call_args[0][0])

    def test_shelves(self):
        for tags,shelf in ((['en:frozen-foods','en:frozen-pizzas'],'frozen'),(['en:beverages','en:waters'],'drinks'),(['en:breads'],'bakery'),(['en:fresh-fruits'],'produce'),(['en:meats','en:sausages'],'meat'),
                (['en:canned-foods','en:canned-fishes'],'pantry'),(['en:pastas'],'pantry'),([],'other'),(None,'other'),([5,'x'],'pantry')):
            self.assertEqual(s.shelf(tags),shelf,tags)
        self.assertEqual(s.shelf([],'world.openpetfoodfacts.org'),'pets')

class Integration(unittest.TestCase):
    def test_backup_sources(self):
        from household_test.kitchen_catalog import change_catalog
        from household_test.backup import export_data,validated
        data=planner.initial()
        for source in s.FACTS.values():
            change_catalog(data,dict(action='product_add',name='Sample',source=source),START)
        copied=validated(export_data(data,'shopping'),'shopping',planner.initial(),START)
        self.assertEqual(copied['shopping_products'],data['shopping_products'])

    def test_preferences(self):
        cfg=planner.clean_preferences(dict(recall_region='bayern',warning_entities=['sensor.dwd'],forecast_entity='weather.home'))
        self.assertEqual(cfg['forecast_entity'],'weather.home')
        self.assertFalse(cfg['recalls_enabled'])
        for bad in [dict(recall_region='url'),dict(warning_entities=['light.bed']),dict(forecast_entity='binary_sensor.bad')]:
            with self.assertRaises(ValueError):planner.clean_preferences(bad)

    def test_receipt_structure(self):
        result=s.receipt_result({'data':dict(store='Market',date=START.isoformat(),total='175',lines=[dict(name='Apple',unit='kg',quantity='1.5',cents='200')])})
        self.assertEqual(result['total'],175)
        self.assertEqual(result['lines'][0]['quantity'],1.5)
        self.assertEqual(result['lines'][0]['cents'],200)

    def test_receipt_answers_of_different_models(self):
        rows=[dict(name='Milch',unit='Stück',quantity='2',cents='2,38'),dict(name='Käse',unit='KG',quantity='0,25 kg',cents=199.0),
              dict(name='Brot',unit=None,quantity=None,cents='249'),dict(name='Rabatt',unit='piece',quantity='1',cents='-50'),
              dict(name='',unit='piece',quantity='1',cents='10'),dict(name='Unklar',unit='piece',quantity='1',cents='zwei'),'kein Artikel']
        result=s.receipt_result({'data':dict(store=None,date='gestern',total='6.36 EUR',lines=rows)})
        self.assertEqual([(x['name'],x['unit'],x['quantity'],x['cents']) for x in result['lines']],
                         [('Milch','piece',2,238),('Käse','kg',.25,199),('Brot','piece',1,249)])
        self.assertEqual((result['total'],result['store'],'date' in result),(636,'',False))
        self.assertEqual(s.receipt_result({'data':dict(lines=rows[:1])})['total'],238)
        for bad in ([],[dict(name='X',cents='?')]):
            with self.assertRaises(ValueError):s.receipt_result({'data':dict(total='1',lines=bad)})

    def test_receipt_answer_in_euros(self):
        rows=[dict(name='Milch',cents=1.29),dict(name='Brot',cents=2.0),dict(name='Käse',cents=3),dict(name='Apfel',cents='2,19')]
        result=s.receipt_result({'data':dict(lines=rows,total=8.48)})
        self.assertEqual([x['cents'] for x in result['lines']],[129,200,300,219])
        self.assertEqual(result['total'],848)
        self.assertEqual(s.receipt_result({'data':dict(lines=[dict(name='Milch',cents=129.0)],total=129)})['total'],129)
        for bad in (float('nan'),float('inf'),-1.5):
            result=s.receipt_result({'data':dict(lines=[dict(name='Milch',cents=1.29),dict(name='X',cents=bad)],total=1.29)})
            self.assertEqual([x['cents'] for x in result['lines']],[129])

    def test_weather_late_reminder(self):
        data=planner.initial()
        data['people']=[person('A',reminder=dict(enabled=True,service='mobile_app_example',time='07:00',quiet=True))]
        data['tasks']=[dict(id='storm',conditions=dict(event='storm'))]
        data['weeks'][START.isoformat()]=[dict(task='storm',id='event',person='A',done=False,event_created=True,weather_late=True,date=START.isoformat())]
        self.assertFalse(planner.reminder_jobs(data,START,'23:00'))
        jobs=planner.reminder_jobs(data,START,'09:00')
        self.assertEqual(len(jobs),1)
        data['reminder_sent']={jobs[0]['key']:START.isoformat()}
        self.assertFalse(planner.reminder_jobs(data,START,'09:01'))
