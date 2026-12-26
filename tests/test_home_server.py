"""Lasting connections to services at home: addresses, keys and the two-way sync with Grocy."""
from datetime import date
import unittest
from test_planner import package
from household_test import grocy_import as grocy
from household_test import home_server,tandoor_sync
from household_test.connections import clean_config,public_status
from household_test.home_server import ServerError

TODAY=date(2026,12,1)
SPACE='space'

def lot(rid,name,amount,product='1',unit='piece',expiry='',minimum=0,tare=False,stock_id=None):
    key=grocy.ingredient_key(name)
    return {'source':f'grocy:{SPACE}:{rid}','value':grocy.clean_stock({'name':name,'quantity':amount,'unit':unit,'expiry':expiry,'location':'','note':'','minimum':0}),
            'product':product,'minimum':minimum,'tare':tare,'raw':{'id':rid,'stock_id':stock_id or 's'+str(rid),'amount':amount},'key':key}

def stock(*lots,products=None,seen=None):
    return {'namespace':SPACE,'lots':list(lots),'seen':seen if seen is not None else {x['source'] for x in lots},
            'products':products or {(x['value']['ingredient_key'],x['value']['unit']):x['product'] for x in lots},'failed':0}

def row(data,name): return next(x for x in data['pantry'] if x['name']==name)

class AddressTests(unittest.TestCase):
    def code(self,value):
        with self.assertRaises(ServerError) as caught: home_server.clean_address(value)
        return caught.exception.code
    def test_http_only_inside_the_home_network(self):
        for good in ('http://homeassistant.local:9192','http://192.168.1.4','http://10.0.0.2:80/grocy/','http://grocy','http://[fd00::1]:80','https://rezepte.example.org'):
            self.assertEqual(home_server.clean_address(' '+good+' '),good.rstrip('/'))
        for bad in ('http://example.org','http://8.8.8.8','http://homeassistant.local.example.org'): self.assertEqual(self.code(bad),'https')
        for bad in ('','ftp://nas.local','homeassistant.local','http://a:b@nas.local','http://nas.local/?key=1','http://nas.local:99999',None,'http://'+'a'*400): self.assertEqual(self.code(bad),'address')
    def test_key_never_leaves_the_server(self):
        payload={'url':'http://nas.local','token':'abcdefgh-secret','interval':24,'write':True,'confirmed':True}
        cfg=clean_config('grocy',payload,'owner');shown=public_status('grocy',cfg)
        self.assertNotIn('abcdefgh-secret',str(shown));self.assertEqual((shown['enabled'],shown['write'],shown['interval']),(True,True,24))
        self.assertNotIn('write',clean_config('tandoor',payload,'owner'))
        for change in ({'confirmed':False},{'interval':5},{'write':'yes'},{'url':'http://example.org'},{'token':'kurz'}):
            with self.assertRaises(ValueError): clean_config('grocy',{**payload,**change},'owner')
        self.assertEqual(public_status('grocy',{}),{'enabled':False,'busy':False})

class GrocySyncTests(unittest.TestCase):
    def linked(self,write=True,**kw):
        data={'pantry':[],'shopping':[]};first=stock(lot(1,'Milch',5,**kw))
        grocy.merge_stock(data,first,TODAY,write);grocy.start_connection(data,TODAY);return data
    def test_changes_on_both_sides_count_once(self):
        data=self.linked();row(data,'Milch')['quantity']=4
        # Meanwhile somebody took two out in Grocy.
        ops,blocked=grocy.plan_writes(data,stock(lot(1,'Milch',3)));self.assertEqual(blocked,[])
        self.assertEqual([(x['kind'],x['amount'],x['entry'],x['spoiled']) for x in ops],[('consume',1.0,'s1',False)])
        report=grocy.merge_stock(data,stock(lot(1,'Milch',2)),TODAY,True)
        self.assertEqual((row(data,'Milch')['quantity'],report['updated'],report['conflicts']),(2,1,[]))
        self.assertEqual(grocy.plan_writes(data,stock(lot(1,'Milch',2))),([],[]))
    def test_refused_booking_stays_open(self):
        data=self.linked();row(data,'Milch')['quantity']=4;now=stock(lot(1,'Milch',5))
        ops,_=grocy.plan_writes(data,now);self.assertEqual(grocy.plan_writes(data,now)[0],[])
        grocy.take_back(data,ops);grocy.merge_stock(data,now,TODAY,True)
        self.assertEqual(row(data,'Milch')['quantity'],4);self.assertEqual(len(grocy.plan_writes(data,now)[0]),1)
    def test_reading_only_never_books(self):
        data={'pantry':[],'shopping':[]};grocy.merge_stock(data,stock(lot(1,'Milch',5)),TODAY)
        row(data,'Milch')['quantity']=4;self.assertEqual(grocy.plan_writes(data,stock(lot(1,'Milch',5))),([],[]))
        grocy.merge_stock(data,stock(lot(1,'Milch',5)),TODAY);self.assertEqual(row(data,'Milch')['quantity'],4)
        grocy.merge_stock(data,stock(lot(1,'Milch',3)),TODAY);self.assertEqual(row(data,'Milch')['quantity'],3)
    def test_container_weight_is_left_to_grocy(self):
        data=self.linked(tare=True);row(data,'Milch')['quantity']=4
        ops,blocked=grocy.plan_writes(data,stock(lot(1,'Milch',5,tare=True)));self.assertEqual((ops,blocked),([],[{'title':'Milch','reason':'tare'}]))
    def test_new_items_go_over_but_older_ones_stay_local(self):
        data={'pantry':[{'id':'old','name':'Reis','ingredient_key':grocy.ingredient_key('Reis'),'quantity':1,'unit':'piece','minimum':0}],'shopping':[]}
        grocy.merge_stock(data,stock(lot(1,'Milch',5)),TODAY,True);grocy.start_connection(data,TODAY)
        data['pantry'].append({'id':'new','name':'Butter','ingredient_key':grocy.ingredient_key('Butter'),'quantity':2,'unit':'piece','minimum':0,'expiry':''})
        products={(grocy.ingredient_key(n),'piece'):p for n,p in (('Milch','1'),('Reis','2'),('Butter','3'))}
        ops,_=grocy.plan_writes(data,stock(lot(1,'Milch',5),products=products))
        self.assertEqual([(x['kind'],x['product'],x['amount']) for x in ops],[('add','3',2)])
    def test_deleted_here_stays_deleted_and_used_up_there_disappears(self):
        data=self.linked();data['pantry'].clear();report=grocy.merge_stock(data,stock(lot(1,'Milch',5)),TODAY,True)
        self.assertEqual((data['pantry'],report['kept_out']),([],1))
        data=self.linked();report=grocy.merge_stock(data,stock(lot(2,'Salz',1,product='2')),TODAY,True)
        self.assertEqual([x['name'] for x in data['pantry']],['Salz']);self.assertEqual(report['removed'],1)
        # Somebody watches the minimum: the row stays with nothing in it.
        data=self.linked(minimum=2);grocy.merge_stock(data,stock(lot(2,'Salz',1,product='2')),TODAY,True)
        self.assertEqual(row(data,'Milch')['quantity'],0)
    def test_an_empty_answer_changes_nothing(self):
        data={'pantry':[],'shopping':[]};grocy.merge_stock(data,stock(*(lot(i,'Artikel '+str(i),1,product=str(i)) for i in range(1,6))),TODAY)
        with self.assertRaises(ServerError) as caught: grocy.merge_stock(data,stock(),TODAY)
        self.assertEqual((caught.exception.code,len(data['pantry'])),('empty',5))
    def test_restored_backup_books_nothing_and_missing_items_come_back(self):
        data=self.linked();grocy.merge_stock(data,stock(lot(1,'Milch',5),lot(2,'Salz',3,product='2')),TODAY,True)
        before={x['id'] for x in data['pantry']};data['pantry']=[{**row(data,'Milch'),'quantity':9}]
        grocy.forget_amounts(data,before);now=stock(lot(1,'Milch',5),lot(2,'Salz',3,product='2'))
        self.assertEqual(grocy.plan_writes(data,now),([],[]));grocy.merge_stock(data,now,TODAY,True)
        self.assertEqual({x['name']:x['quantity'] for x in data['pantry']},{'Milch':5,'Salz':3})
    def test_disconnect_keeps_what_was_deleted_on_purpose(self):
        data=self.linked();data['pantry'].clear();grocy.forget_amounts(data);grocy.merge_stock(data,stock(lot(1,'Milch',5)),TODAY)
        self.assertEqual(data['pantry'],[])

class TandoorTests(unittest.TestCase):
    def test_same_server_under_another_address_keeps_its_recipes(self):
        data={'recipes':[{'id':'r','mela_id':'tandoor:aaaa:7','title':'Suppe'}]}
        base=tandoor_sync.adopt(data,{'tandoor:aaaa:7':'hash'},[('tandoor:bbbb:7',{'title':'Suppe'}),('tandoor:bbbb:8',{'title':'Brot'}),('tandoor:bbbb:9',None)])
        self.assertEqual((data['recipes'][0]['mela_id'],base),('tandoor:bbbb:7',{'tandoor:bbbb:7':'hash'}))
    def test_another_recipe_with_the_same_number_is_not_adopted(self):
        data={'recipes':[{'id':'r','mela_id':'tandoor:aaaa:7','title':'Suppe'}]}
        self.assertEqual(tandoor_sync.adopt(data,{'tandoor:aaaa:7':'hash'},[('tandoor:bbbb:7',{'title':'Kuchen'})]),{'tandoor:aaaa:7':'hash'})
