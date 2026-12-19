"""Release 0.81.6. All receipts, accounts and equipment here are fictional."""
import base64
from datetime import datetime, date
from copy import deepcopy
from uuid import uuid4
import unittest
from test_planner import planner
from household_test import household_tools as tools, household_ledger as ledger
from household_test import backup, finance, private_hub
from household_test.kitchen_catalog import change_catalog
from household_test.maintenance import change_maintenance
from household_test.organization import change_organization
from household_test.pantry import change_pantry
from household_test.weekly_suggestions import suggest_week

TODAY=date(2026,12,14)
LINE=dict(name='Rice',unit='kg',quantity=2,cents=450)


class Household(unittest.TestCase):
    def setUp(self):
        self.data=planner.initial()
        self.prefs=planner.preferences(self.data)

    def call(self,area,op,user='Alex',**p):
        data=deepcopy(self.data)
        r=tools.shared(data,dict(area=area,op=op,week=TODAY.isoformat(),revision=0,**p),TODAY,user,user,self.prefs)
        self.data=data
        return r

    def buy(self,**params):
        return self.call('shopping','checkout',**dict(dict(date=TODAY.isoformat(),confirmed=True,
                         lines=[LINE],cents=450,stock=True,storage='ambient',location='Shelf'),**params))

    def test_confirm_total_before_writing_and_disable_stock(self):
        for args in [dict(confirmed=False),dict(cents=100),dict(adjustment=1),dict(lines=[{**LINE,'quantity':0}])]:
            with self.assertRaises(ValueError): self.buy(**args)
        self.assertNotIn('shopping_spend',self.data)
        self.prefs['pantry_enabled']=False
        with self.assertRaises(PermissionError): self.buy()
        self.buy(stock=False,cents=430,adjustment=-20)
        self.assertNotIn('pantry',self.data)
        self.assertEqual(self.data['shopping_spend'][0]['cents'],430)

    def test_inventory_complete_or_nothing_and_moving_without_loss(self):
        self.buy()
        self.buy()
        first,second=self.data['pantry']
        counts={first['id']:1}
        with self.assertRaises(ValueError): self.call('pantry','count',counts=counts,location='Shelf',storage='ambient')
        counts[second['id']]=0
        self.call('pantry','count',counts=counts,location='Shelf',storage='ambient')
        self.call('pantry','move',id=first['id'],quantity=.25,storage='freezer',location='Drawer')
        self.assertEqual([x['quantity'] for x in self.data['pantry']],[.75,0,.25])
        self.assertEqual(self.data['pantry'][-1]['frozen_on'],TODAY.isoformat())
        self.call('pantry','move',id=self.data['pantry'][-1]['id'],quantity=.25,storage='fridge',location='Tray')
        self.assertEqual(self.data['pantry'][-1]['frozen_on'],'')
        self.assertEqual(self.data['pantry_history'][-1]['origin'],'Drawer')
        with self.assertRaises(ValueError): self.call('pantry','move',id=first['id'],quantity=1,storage='fridge',location='Tray')

    def test_expiry_crossing_once_and_no_discard(self):
        change_pantry(self.data,dict(action='pantry_add',name='Rice',unit='kg',quantity=2,
            expiry='2026-12-13',minimum=1,target=3,auto_restock=True),True,date(2026,12,13))
        self.assertFalse(self.data.get('shopping'))
        self.assertTrue(tools.expire(self.data,TODAY))
        self.assertFalse(tools.expire(self.data,TODAY))
        self.assertEqual(self.data['shopping'][0]['quantity'],'3 kg')
        self.assertEqual(self.data['pantry'][0]['quantity'],2)
        self.assertEqual([r['kind'] for r in self.data['pantry_history']],['add'])

    def test_price_comparison_and_many_scans(self):
        self.data['shopping_stores']=[dict(id='a',name='A',list_id=''),dict(id='b',name='B',list_id='b')]
        self.data['shopping_lists']=[dict(id='b',name='B')]
        for store,price in [('',125),('b',150)]:
            change_catalog(self.data,dict(action='product_add',name='Rice',quantity='500 g',
                        price_cents=price,list_id=store),TODAY)
        product=self.data['shopping_products'][0]['id']
        self.call('shopping','scan',items=[dict(id=product,count=3)],list_id='')
        self.assertEqual([p['total'] for p in self.call('shopping','view')['prices']],[375,375,450])
        self.buy(store='b',stock=False)
        self.assertEqual(self.call('shopping','view')['prices'][2]['total'],338)
        self.call('shopping','scan',items=[dict(id=product,count=3)],stock=True,storage='ambient',location='',list_id='')
        self.assertEqual(self.data['pantry'][0]['quantity'],1500)
        self.data['shopping'][0]['quantity']='2 bottles'
        self.assertEqual(self.call('shopping','view')['prices'][0]['unknown'],1)

    def test_recipe_batch_voting_packs_and_templates(self):
        drafts=[dict(title=title,link='https://example.org/'+title,ingredients='200 g Rice',instructions='Cook',**{'yield':'2'}) for title in ('A','B')]
        self.call('recipes','import',drafts=drafts)
        with self.assertRaises(ValueError): self.call('recipes','import',drafts=drafts)
        a,b=self.data['recipes']
        self.call('meals','vote',id=b['id'])
        self.call('meals','vote',id=b['id'],user='Sam')
        result=self.call('meals','view')
        self.assertEqual(result['recipes'][1]['votes'],2)
        self.assertNotIn('Sam',str(result))
        self.assertEqual(suggest_week(self.data,TODAY,TODAY,2,allow_shopping=True)['items'][0]['title'],'B')
        for r,day in [(a,14),(b,15)]:
            self.call('meals','schedule',id=r['id'],servings=2,slot='dinner',date=f'2026-12-{day}')
        change_catalog(self.data,dict(action='product_add',name='Rice',quantity='500 g'),TODAY)
        self.assertEqual(self.call('meals','view')['packs'][0]['surplus'],100)
        self.call('meals','template_save',name='Menu')
        self.assertEqual(len(self.data['meal_templates'][0]['rows']),2)
        self.call('meals','vote',id=b['id'])
        self.assertEqual(self.call('meals','view')['recipes'][1]['votes'],1)

    def test_pack_budget_time_and_leftovers_preserved_across_weeks(self):
        from household_test.meals import change_meals
        draft={'title':'Rice','link':'https://example.org/r','ingredients':'200 g Rice','totalTime':'PT25M','yield':'2'}
        self.call('recipes','import',drafts=[draft])
        recipe=self.data['recipes'][0]
        change_catalog(self.data,dict(action='product_add',name='Rice',quantity='500 g',price_cents=200),TODAY)
        def choices(budget,minutes):
            return self.call('meals','shortlist',date='2026-12-15',slot='dinner',servings=2,budget=budget,minutes=minutes)['options']
        self.assertEqual(choices(199,25),[])
        self.assertEqual(choices(200,24),[])
        self.assertEqual(choices(200,25)[0]['cost'],200)
        change_meals(self.data,dict(action='meal_add',recipe_id=recipe['id'],servings=2,batch_extra=2,slot='lunch',date=TODAY.isoformat()),TODAY)
        source=choices(0,5)[0]['source']
        self.call('meals','leftover',id=recipe['id'],servings=2,date='2026-12-15',slot='dinner',source=source)
        self.assertEqual(self.call('meals','view')['leftovers'],[])
        self.call('meals','template_save',name='Rice week')
        for _ in range(2):
            change_catalog(self.data,dict(action='template_apply',id=self.data['meal_templates'][0]['id'],week='2026-12-21'),TODAY)
        self.assertEqual(len(self.data['meals']),4)
        self.assertEqual(self.data['meals'][3]['leftover_source_id'],self.data['meals'][2]['id'])
        self.assertNotEqual(source,self.data['meals'][2]['id'])

    def test_modules_permissions_and_revision(self):
        for area in ('meals','recipes','maintenance','shopping','pantry'):
            self.prefs[area+'_enabled']=False
            with self.assertRaises(PermissionError): self.call(area,'view')
        self.data['revision']=1
        self.prefs['shopping_enabled']=True
        with self.assertRaises(ValueError): self.buy(stock=False)

    def test_device_links_and_restore(self):
        self.buy()
        change_organization(self.data,dict(action='inventory_add',name='Washer',parts=[dict(name='Filter')]),TODAY)
        change_maintenance(self.data,dict(action='maintenance_add',name='Check filter',due='2026-12-14'),TODAY)
        key=self.data['inventory'][0]['id']
        fields=dict(id=key,maintenance=self.data['maintenance'][0]['id'],part='Filter')
        self.call('maintenance','purchase',id=key,cents=35000)
        file=dict(name='Warranty.pdf',mime='application/pdf',data=base64.b64encode(b'%PDF-1.6').decode())
        with self.assertRaises(ValueError): self.call('maintenance','upload',id=key,file={**file,'name':'../fake'})
        self.call('maintenance','upload',id=key,file=file)
        self.call('maintenance','part',quantity=2,list_id='',**fields)
        self.call('maintenance','service',cents=1500,provider='Service',date=TODAY.isoformat(),**fields)
        device=self.call('maintenance','view')['devices'][0]
        self.assertEqual(device['total'],36500)
        self.assertNotIn('data',device['files'][0])
        self.assertEqual(device['events'][0]['shopping_id'],self.data['shopping'][0]['id'])
        self.assertTrue(self.data['maintenance'][0]['completed'])
        self.assertIn('Service',self.data['maintenance'][0]['history'][0]['note'])
        archived=backup.export_data(self.data,'all')
        restored=backup.validated(archived,'all',planner.initial(),TODAY)
        for key in ('device_records','shopping_spend','pantry_history'):
            self.assertEqual(restored[key],self.data[key])


class Ledger(unittest.TestCase):
    def setUp(self):
        self.store={}
        self.key=uuid4().hex
        self.spend=dict(id=uuid4().hex,cents=240,date=TODAY.isoformat(),note='Store')
        finance.change_finance(self.store,dict(action='create',id=self.key,name='Home'),'one',{'one'})
        self.book=self.store['books'][self.key]
        self.book['members']=['two']

    def call(self,op,user='one',**p):
        return ledger.perform(self.store,dict(book_id=self.key,op=op,revision=self.book['revision'],
                       year=2026,spend_id=self.spend['id'],confirmed=True,category='Food',**p),user,[self.spend])

    def bank(self):
        rid=uuid4().hex
        finance.change_entry(self.store,dict(action='add',book_id=self.key,id=rid,amount=240,direction='expense',
            date='2026-12-15',category='Food',source='bank',import_key=rid,revision=self.book['revision']),'one')
        return rid

    def test_exact_candidates_require_confirmation(self):
        a,b=self.bank(),self.bank()
        self.assertEqual(len(self.call('view')['receipts'][0]['matches']),2)
        with self.assertRaises(PermissionError): self.call('view',user='guest')
        with self.assertRaises(ValueError): self.call('post')
        with self.assertRaises(ValueError): self.call('match',entry=uuid4().hex)
        self.call('match',entry=b)
        self.assertEqual(self.book['receipts'][self.spend['id']]['entry'],b)
        with self.assertRaises(ValueError): self.call('match',entry=a)

    def test_private_transfer_reconciliation_and_budget(self):
        self.call('post')
        with self.assertRaises(ValueError): self.call('post')
        self.call('project',user='two',name='Renovation',budget=40000)
        key=next(iter(self.book['projects']))
        self.call('assign',entry=next(iter(self.book['entries'])),project=key)
        rid=self.bank()
        self.call('match',entry=rid)
        report=self.call('view',user='two')
        self.assertEqual(report['groups']['Food'],[240,0])
        self.assertEqual(report['projects'][0]['booked'],240)
        self.assertEqual(len(self.book['entries']),1)
        self.assertEqual(report['annual']['booked_expense'],240)
        doc=private_hub.export_record(self.store,'finance','one',self.key)
        new=private_hub.restore_record(self.store,'finance','one',{'one'},doc,datetime.now())
        self.assertEqual(self.store['books'][new]['entries'][rid]['project'],key)
        self.assertEqual(self.store['books'][new]['members'],[])
