"""Fuel log, car maintenance and the Spritmonitor mapping."""
from copy import deepcopy
from datetime import date
from pathlib import Path
import sys, types, unittest

pkg=types.ModuleType('vehicle_tests')
pkg.__path__=[str(Path(__file__).resolve().parents[1]/'custom_components'/'haushalt_planer')]
sys.modules[pkg.__name__]=pkg
from vehicle_tests import vehicles as v, planner, backup


class Vehicles(unittest.TestCase):
    def setUp(self):
        self.today=date(2026,12,20); self.data=planner.initial()
        self.car=v.change_vehicles(self.data,{'action':'vehicle_add','name':'Passat','fuel':'petrol','plate':'K-AB 1'},self.today)
    def fuel(self,day,odo,qty,cents,fill='full'):
        return v.change_vehicles(self.data,{'action':'fuel_add','vehicle':self.car,'date':day,'odometer':odo,'quantity':qty,'price_cents':cents,'fill':fill},self.today,'Christoph')

    def test_full_to_full_consumption_and_costs(self):
        self.fuel('2026-11-01',10000,40,7000,'first')
        self.fuel('2026-11-15',10500,20,3500,'partial')
        self.fuel('2026-12-01',11000,15,2600)
        view=v.vehicles_view(self.data,self.today)[0]
        self.assertEqual(view['odometer'],11000)
        self.assertEqual(view['average_per_100'],3.5)  # 35 l over 1000 km
        self.assertEqual(view['year_cost_cents'],13100)
        self.assertEqual(view['fuelings'][0]['per_100'],3.5)
        self.assertEqual(view['unit'],'l')

    def test_spritmonitor_token_may_be_pasted_with_its_prefix(self):
        from vehicle_tests import spritmonitor
        for text in ('Bearer '+'a'*32,'  bearer   '+'a'*32,'a'*32): self.assertEqual(spritmonitor.clean_config({'token':text,'confirmed':True},'u')['token'],'a'*32)
        with self.assertRaises(ValueError): spritmonitor.clean_config({'token':'Bearer x','confirmed':True},'u')

    def test_validation(self):
        for bad in ({'odometer':-1},{'quantity':0},{'date':'2027-05-01'},{'fill':'half'},{'price_cents':1.5}):
            payload={'action':'fuel_add','vehicle':self.car,'date':'2026-12-01','odometer':1,'quantity':1,'price_cents':100,'fill':'full',**bad}
            with self.assertRaises(ValueError): v.change_vehicles(self.data,payload,self.today)
        with self.assertRaises(ValueError): v.change_vehicles(self.data,{'action':'vehicle_add','name':'X','fuel':'steam'},self.today)
        with self.assertRaises(ValueError): v.change_vehicles(self.data,{'action':'vehicle_add','name':'X','odometer_entity':'light.kitchen'},self.today)

    def test_service_by_date_and_odometer(self):
        self.fuel('2026-12-01',29500,40,7000)
        sid=v.change_vehicles(self.data,{'action':'vehicle_service_add','vehicle':self.car,'title':'Ölwechsel','template':'oil','interval_months':12,'interval_km':15000,'last_date':'2026-01-10','last_odometer':15000},self.today)
        svc=v.vehicles_view(self.data,self.today)[0]['services'][0]
        self.assertEqual((svc['next_date'],svc['next_odometer']),('2027-01-10',30000))
        self.assertEqual(svc['state'],'soon'); self.assertEqual(svc['km_left'],500)
        self.assertEqual(len(v.due_services(self.data,self.today)),1)
        # Soon is shown in advance, the reminder on the phone waits for the day or the distance.
        self.assertEqual(v.services_due(self.data,self.today),[])
        self.assertEqual(len(v.services_due(self.data,date(2027,1,10))),1)
        far=deepcopy(self.data); far['fuelings'][-1]['odometer']=30000
        self.assertTrue(v.services_due(far,self.today)[0].endswith(': Ölwechsel'))
        v.change_vehicles(self.data,{'action':'vehicle_service_done','id':sid,'date':'2026-12-20'},self.today,'Christoph')
        svc=v.vehicles_view(self.data,self.today)[0]['services'][0]
        self.assertEqual((svc['next_date'],svc['next_odometer'],svc['state']),('2027-12-20',44500,'ok'))
        self.assertEqual(v.add_months('2026-01-31',1),'2026-02-28')

    def test_delete_vehicle_needs_confirmation_and_removes_entries(self):
        self.fuel('2026-12-01',1000,10,1000)
        with self.assertRaises(ValueError): v.change_vehicles(self.data,{'action':'vehicle_delete','id':self.car},self.today)
        v.change_vehicles(self.data,{'action':'vehicle_delete','id':self.car,'confirmation':'DELETE'},self.today)
        self.assertEqual((self.data['vehicles'],self.data['fuelings']),([],[]))

    def test_spritmonitor_import_is_idempotent_and_push_params(self):
        rows=[{'id':11,'date':'01.12.2026','odometer':12000,'quantity':'41,5','price':72.3,'type':'full','stationname':'Aral'},
              {'id':12,'date':'15.11.2026','odometer':11500,'quantity':30,'cost':50,'type':'notfull'},
              {'id':13,'date':'10.11.2026','odometer':11000,'quantity':30,'price':50,'type':'invalid'}]
        self.assertEqual(v.import_remote(self.data,self.car,rows,self.today),2)
        self.assertEqual(v.import_remote(self.data,self.car,rows,self.today),0)
        stored=next(f for f in self.data['fuelings'] if f['remote_id']=='11')
        self.assertEqual((stored['date'],stored['quantity'],stored['price_cents'],stored['station']),('2026-12-01',41.5,7230,'Aral'))
        self.assertEqual(next(f for f in self.data['fuelings'] if f['remote_id']=='12')['fill'],'partial')
        fid=self.fuel('2026-12-18',12600,38.2,6599)
        entry=next(f for f in v.pending_push(self.data,self.car) if f['id']==fid)
        params=v.push_params(entry,{'vehicle':1,'tank':1,'fuelsortid':6,'quantityunitid':1,'currencyid':0},12000)
        self.assertEqual(params['date'],'18.12.2026'); self.assertEqual(params['type'],'full'); self.assertEqual(params['price'],'65.99')
        self.assertEqual(params['trip'],'600'); self.assertEqual(len(params['clientid']),32); self.assertEqual(params['fuelsortid'],'6')
        self.assertEqual(v.link_defaults('diesel',[])['fuelsortid'],1)
        self.assertEqual(v.link_defaults('petrol',[{'fuelsortid':7,'quantityunitid':1,'currencyid':0}])['fuelsortid'],7)

    def test_ha_profile_and_attributes(self):
        v.change_vehicles(self.data,dict(action='vehicle_edit',id=self.car,version=1,name='Passat',profile_entity='device_tracker.car',range_entity='sensor.range'),self.today)
        with self.assertRaises(ValueError):
            v.change_vehicles(self.data,dict(action='vehicle_add',name='Car',profile_entity='https://invalid'),self.today)
        options=dict(tires='wintertires',style='normal',extras=['ac','trailer'],streets=['city','land'],country=1,location='Köln',trip=432.5,fuelsortid=6)
        payload=dict(action='fuel_add',vehicle=self.car,date='2026-12-18',odometer=12345,quantity=42,price_cents=7000,details=options)
        with self.assertRaises(ValueError): v.change_vehicles(self.data,{**payload,'details':dict(tires='bad')},self.today)
        v.change_vehicles(self.data,payload,self.today)
        params=v.push_params(self.data['fuelings'][0],{})
        self.assertEqual(params['attributes'],'wintertires,normal,ac,trailer')
        self.assertEqual(params['streets'],'city,land')
        self.assertEqual(v.remote_details(params),options)
        restored=backup.validated(backup.export_data(self.data,'all'),'all',self.data,self.today)
        self.assertEqual(restored['vehicles'][0]['range_entity'],'sensor.range')
        self.assertEqual(restored['fuelings'][0]['details'],options)

    def test_backup_roundtrip(self):
        self.fuel('2026-12-01',1000,10,1000)
        v.change_vehicles(self.data,{'action':'vehicle_service_add','vehicle':self.car,'title':'TÜV','interval_months':24,'last_date':'2026-03-01'},self.today)
        self.data['fuelings'][0]['remote_id']='99'
        exported=backup.export_data(self.data,'all')
        restored=backup.validated(exported,'all',self.data,self.today)
        self.assertEqual(len(restored['vehicles']),1); self.assertEqual(restored['fuelings'][0]['remote_id'],'99')
        self.assertEqual(restored['vehicle_services'][0]['next_date'],'2028-03-01')


class SpritmonitorConfig(unittest.TestCase):
    def test_config_requires_token_and_consent(self):
        from vehicle_tests import spritmonitor as sm
        with self.assertRaises(ValueError): sm.clean_config({'token':'x','confirmed':True},'u')
        self.assertTrue(sm.app_id(sm.clean_config({'token':'t'*40,'confirmed':True},'u')))
        with self.assertRaises(ValueError): sm.clean_config({'token':'t'*40,'app_id':'a','confirmed':False},'u')
        cfg=sm.clean_config({'token':'t'*40,'app_id':'app','confirmed':True},'u')
        self.assertEqual(sm.public_status(cfg)['enabled'],True); self.assertNotIn('token',sm.public_status(cfg))
        with self.assertRaises(sm.SpritmonitorError): sm.check({'errors':1,'errormessages':{'quantity':{}}})





class FakeResponse:
    def __init__(self,status,body): self.status=status; self.body=body
    async def __aenter__(self): return self
    async def __aexit__(self,*a): return False
    async def json(self,content_type=None): return self.body

class FakeSession:
    def __init__(self,answers): self.answers=answers; self.calls=[]
    def get(self,url,params=None,headers=None):
        self.calls.append((url,params,headers)); return FakeResponse(*self.answers.pop(0))

class SpritmonitorClient(unittest.TestCase):
    def test_paging_headers_and_rejection(self):
        import asyncio
        from vehicle_tests import spritmonitor as sm
        cfg={'token':'t'*40,'app_id':'app'}
        session=FakeSession([(200,[{'id':i,'tankid':1} for i in range(50)]),(200,[{'id':99,'tankid':2},{'id':100,'tankid':1}])])
        rows=asyncio.run(sm.remote_fuelings(session,cfg,5,1))
        self.assertEqual(len(rows),51)
        self.assertEqual(session.calls[0][2]['Authorization'],'Bearer '+'t'*40); self.assertEqual(session.calls[0][2]['Application-ID'],sm.ALLTAGSHUB_APP_ID)
        self.assertEqual(session.calls[1][1],{'limit':50,'offset':50})
        with self.assertRaises(sm.SpritmonitorError): asyncio.run(sm.add_fueling(FakeSession([(200,{'errors':1,'errormessages':{'quantity':{}}})]),cfg,5,1,{}))
        self.assertEqual(asyncio.run(sm.add_fueling(FakeSession([(200,{'id':68820966})]),cfg,5,1,{})),'68820966')
        with self.assertRaises(sm.SpritmonitorError): asyncio.run(sm.remote_vehicles(FakeSession([(401,{})]),cfg))

LEASE={'kind':'lease','start':'2025-03-01','end':'2028-02-29','km':15000,'km_per':'year','start_odometer':12,'tolerance':2500,'extra_cents':12.5,'credit_cents':6.0,'rate_cents':29900,'number':'L-77','partner':'Autohaus Muster','remind_days':90}
class Contracts(unittest.TestCase):
    def setUp(self):
        self.today=date(2026,12,20); self.data=planner.initial()
        self.car=v.change_vehicles(self.data,{'action':'vehicle_add','name':'Passat','fuel':'petrol'},self.today)
    def do(self,action,**rest): return v.change_vehicles(self.data,{'action':action,'vehicle':self.car,**rest},self.today,'Kim')
    def contract(self,**over): return self.do('vehicle_contract',version=self.data['vehicles'][0]['version'],contract={**LEASE,**over})
    def test_contract_is_checked_and_kept_when_the_vehicle_changes(self):
        for bad in ({'kind':'rented'},{'end':'2025-03-01'},{'start':''},{'end':'2045-01-01'},{'km':None},{'km_per':'week'},{'rate_cents':1.5},{'extra_cents':-1},{'remind_days':400},{'share_costs':'yes'}):
            with self.assertRaises(ValueError,msg=bad): self.contract(**bad)
        self.contract(); car=self.data['vehicles'][0]
        self.assertEqual((car['contract']['km'],car['contract']['extra_cents'],car['contract']['checks']),(15000,12.5,[]))
        v.change_vehicles(self.data,{'action':'vehicle_edit','id':self.car,'version':car['version'],'name':'Passat Variant','fuel':'petrol'},self.today)
        self.assertEqual(self.data['vehicles'][0]['contract']['number'],'L-77')
        with self.assertRaises(ValueError): self.do('vehicle_contract',version=1,contract=LEASE)
        self.contract(kind='finance',km=None,start_odometer=None,final_cents=800000); self.assertIsNone(self.data['vehicles'][0]['contract']['start_odometer'])
        self.contract(kind='owned'); self.assertEqual(self.data['vehicles'][0]['contract'],{'kind':'owned'})
    def test_the_setup_notes_how_a_car_is_held_and_the_dates_follow_later(self):
        for held,stored in (('owned',{'kind':'owned'}),('lease',{'kind':'lease','open':True}),('finance',{'kind':'finance','open':True})):
            car=v.change_vehicles(self.data,{'action':'vehicle_add','name':held,'fuel':'petrol','held':held},self.today); self.assertEqual(next(x for x in self.data['vehicles'] if x['id']==car)['contract'],stored)
        with self.assertRaises(ValueError): v.change_vehicles(self.data,{'action':'vehicle_add','name':'X','fuel':'petrol','held':'rented'},self.today)
        self.assertNotIn('contract',self.data['vehicles'][0],'nothing is noted without an answer')
        back=backup.validated(backup.export_data(self.data,'all'),'all',self.data,self.today)['vehicles']; self.assertEqual([x.get('contract') for x in back],[None,{'kind':'owned'},{'kind':'lease','open':True},{'kind':'finance','open':True}])
        # An open contract counts as nothing yet: readings are accepted, and the real dates replace it.
        self.car=self.data['vehicles'][2]['id']; self.do('vehicle_odometer',date='2026-12-01',odometer=100); self.assertTrue(v.without_costs(v.vehicles_view(self.data,self.today))[2]['contract']['open'])
        self.do('vehicle_contract',version=self.data['vehicles'][2]['version'],contract=LEASE); self.assertNotIn('open',self.data['vehicles'][2]['contract']); self.assertEqual(self.data['vehicles'][2]['contract']['end'],'2028-02-29')
    def test_ticks_belong_to_one_return(self):
        with self.assertRaises(ValueError): self.do('vehicle_contract_check',key='keys',done=True)
        self.contract(); self.do('vehicle_contract_check',key='keys',done=True); self.do('vehicle_contract_check',key='noted',done=True)
        self.contract(rate_cents=30000); self.assertEqual(self.data['vehicles'][0]['contract']['checks'],['keys','noted'])
        self.do('vehicle_contract_check',key='keys',done=False); self.assertEqual(self.data['vehicles'][0]['contract']['checks'],['noted'])
        self.contract(end='2028-08-31'); self.assertEqual(self.data['vehicles'][0]['contract']['checks'],[])
        with self.assertRaises(ValueError): self.do('vehicle_contract_check',key='party',done=True)
    def test_readings_count_and_a_slip_is_refused(self):
        self.contract(); self.do('vehicle_odometer',date='2026-06-01',odometer=20000); first=self.do('vehicle_odometer',date='2026-12-01',odometer=29000)
        view=v.vehicles_view(self.data,self.today)[0]; self.assertEqual((view['odometer'],[r['odometer'] for r in view['readings']]),(29000,[20000,29000]))
        for day,odo in (('2026-12-10',2900),('2026-07-01',290000),('2025-04-01',5),('2027-02-01',30000)):
            with self.assertRaises(ValueError,msg=day): self.do('vehicle_odometer',date=day,odometer=odo)
        self.do('vehicle_odometer',date='2026-12-01',odometer=28900); self.assertEqual(len(self.data['vehicles'][0]['readings']),2)
        with self.assertRaises(ValueError): self.do('vehicle_odometer_delete',id=first)
        self.do('vehicle_odometer_delete',id=self.data['vehicles'][0]['readings'][-1]['id']); self.assertEqual(v.known_odometer(self.data,self.car),20000)
    def test_amounts_are_for_admins_unless_shared(self):
        self.contract(); rows=v.vehicles_view(self.data,self.today); hidden=v.without_costs(rows)[0]['contract']
        self.assertFalse({*v.AMOUNTS,'number'}&set(hidden)); self.assertTrue(hidden['costs_hidden']); self.assertEqual(hidden['km'],15000)
        self.assertEqual(rows[0]['contract']['rate_cents'],29900,'the shared view stays as it is')
        self.contract(share_costs=True); self.assertEqual(v.without_costs(v.vehicles_view(self.data,self.today))[0]['contract']['rate_cents'],29900)
    def test_backup_keeps_contract_and_readings(self):
        self.contract(); self.do('vehicle_odometer',date='2026-12-01',odometer=29000); self.do('vehicle_contract_check',key='papers',done=True)
        car=self.data['vehicles'][0]; back=backup.validated(backup.export_data(self.data,'all'),'all',self.data,self.today)['vehicles'][0]
        self.assertEqual(back['contract'],car['contract']); self.assertEqual([(r['id'],r['odometer']) for r in back['readings']],[(car['readings'][0]['id'],29000)])
        for bad in ({'contract':{**car['contract'],'km':-1}},{'readings':'x'},{'readings':[car['readings'][0]]*2}):
            with self.assertRaises(ValueError): v.restore_extra(bad)

if __name__=='__main__': unittest.main()
