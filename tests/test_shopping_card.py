import base64,io,json,unittest
from copy import deepcopy
from datetime import date,datetime,timedelta,timezone
from PIL import Image
from test_planner import planner
from household_test import item_pictures,undo
from household_test.backup import export_data,validated
from household_test.kitchen_catalog import change_catalog
from household_test.planner import ensure
from household_test.shopping import change_shopping,wake_items
from household_test.shopping_card import change_card
from household_test.snapshot import snapshot

TODAY=date(2026,11,30)
def photo(colour,size=(600,400),kind='JPEG',**extra):
    out=io.BytesIO(); Image.new('RGB',size,colour).save(out,format=kind,**extra); return base64.b64encode(out.getvalue()).decode()

class ShoppingCardTest(unittest.TestCase):
    def setUp(self):
        self.data=planner.initial(); self.data['shopping']=[]
    def shop(self,action,today=TODAY,**p): change_shopping(self.data,{'action':'shopping_'+action,**p},today)
    def add(self,name,**p):
        self.shop('add',name=name,**p); return self.data['shopping'][-1]
    def card(self,**p):
        staged=deepcopy(self.data); change_card(staged,{'action':'shopping_card',**p},TODAY); self.data=staged
    def names(self): return [(x['name'],x['done']) for x in self.data['shopping']]

    def test_one_time_staple_and_recurring(self):
        for name,extra in (('Bulbs',{}),('Milk',{'repeat':'staple'}),('Coffee',{'repeat':'recurring','repeat_days':14})): self.add(name,**extra)
        for x in list(self.data['shopping']): self.shop('toggle',id=x['id'],done=True)
        before=[x['id'] for x in self.data['shopping']]
        self.shop('clear',confirmation='CLEAR_COMPLETED')
        self.assertEqual(self.names(),[('Milk',False)]); self.assertNotIn(self.data['shopping'][0]['id'],before)
        self.assertEqual(self.data['shopping_waiting'][0]['due'],'2026-12-14')
        self.assertFalse(wake_items(self.data,date(2026,12,13)))
        self.assertTrue(wake_items(self.data,date(2026,12,14)))
        self.assertEqual(self.names(),[('Milk',False),('Coffee',False)]); self.assertEqual(self.data['shopping_waiting'],[])
        self.assertEqual(self.data['shopping'][1]['repeat_days'],14); self.assertNotIn('due',self.data['shopping'][1])

    def test_recurring_counts_from_the_day_it_was_bought(self):
        x=self.add('Coffee',repeat='recurring',repeat_days=3); self.shop('toggle',id=x['id'],done=True)
        self.shop('clear',TODAY+timedelta(days=2),confirmation='CLEAR_COMPLETED'); self.assertEqual(self.data['shopping_waiting'][0]['due'],'2026-12-03')
        self.shop('wake',id=self.data['shopping_waiting'][0]['id']); x=self.data['shopping'][0]
        self.shop('toggle',id=x['id'],done=True); self.shop('toggle',id=x['id'],done=False); self.assertNotIn('repeat_from',self.data['shopping'][0])
        # Nobody clears the cart: the item opens by itself, also on the daily check of the household.
        self.shop('toggle',id=x['id'],done=True); self.assertTrue(ensure(self.data,TODAY+timedelta(days=3))); self.assertEqual(self.names(),[('Coffee',False)])
        # Cleared long after its day, it is simply open again.
        self.shop('toggle',id=self.data['shopping'][0]['id'],done=True); self.shop('clear',TODAY+timedelta(days=9),confirmation='CLEAR_COMPLETED'); self.assertEqual(self.names(),[('Coffee',False)])

    def test_no_second_entry_when_somebody_wrote_it_down_meanwhile(self):
        x=self.add('Milk',repeat='staple'); self.shop('toggle',id=x['id'],done=True); own=self.add(' milk ')
        self.shop('clear',confirmation='CLEAR_COMPLETED')
        self.assertEqual([y['id'] for y in self.data['shopping']],[own['id']]); self.assertEqual(self.data['shopping'][0]['repeat'],'staple')

    def test_other_lists_stay_and_older_clients_keep_the_rhythm(self):
        change_catalog(self.data,{'action':'list_add','name':'Party'},TODAY); rid=self.data['shopping_lists'][0]['id']
        x=self.add('Cola',list_id=rid,repeat='staple'); self.shop('toggle',id=x['id'],done=True); self.shop('clear',confirmation='CLEAR_COMPLETED',list_id=''); self.assertEqual(self.names(),[('Cola',True)])
        self.shop('edit',id=x['id'],name='Cola',quantity='2 l'); self.assertEqual(self.data['shopping'][0]['repeat'],'staple')
        self.shop('edit',id=x['id'],name='Cola',repeat=''); self.assertNotIn('repeat',self.data['shopping'][0])
        for bad in ({'repeat':'daily'},{'repeat':'recurring','repeat_days':0},{'repeat':'recurring','repeat_days':366},{'repeat':'recurring','repeat_days':True},{'repeat':'recurring','repeat_days':'7'}):
            with self.subTest(bad),self.assertRaises(ValueError): self.shop('add',name='X',**bad)

    def test_waiting_items_can_be_edited_and_deleted(self):
        x=self.add('Coffee',repeat='recurring',repeat_days=10); self.shop('toggle',id=x['id'],done=True); self.shop('clear',confirmation='CLEAR_COMPLETED')
        rid=self.data['shopping_waiting'][0]['id']; self.shop('edit',id=rid,name='Coffee beans',repeat='recurring',repeat_days=20); self.assertEqual((self.data['shopping_waiting'][0]['name'],self.data['shopping_waiting'][0]['due']),('Coffee beans','2026-12-20'))
        kept=deepcopy(self.data); self.shop('edit',id=rid,name='Coffee beans',repeat=''); self.assertEqual((self.names(),self.data['shopping_waiting']),([('Coffee beans',False)],[]))
        self.data=kept; self.shop('delete',id=rid); self.assertEqual(self.data['shopping_waiting'],[])
        with self.assertRaises(ValueError): self.shop('wake',id=rid)

    def test_clear_can_be_taken_back(self):
        for name,extra in (('Bulbs',{}),('Milk',{'repeat':'staple'}),('Coffee',{'repeat':'recurring','repeat_days':14})): self.add(name,**extra)
        for x in list(self.data['shopping']): self.shop('toggle',id=x['id'],done=True)
        before=deepcopy(self.data); self.shop('clear',confirmation='CLEAR_COMPLETED'); now=datetime(2026,11,30,12,tzinfo=timezone.utc)
        saved=undo.step(before,self.data,'shopping_clear',now); undo.take_back(self.data,saved,saved['token'],now)
        self.assertEqual(sorted(self.data['shopping'],key=lambda x:x['name']),sorted(before['shopping'],key=lambda x:x['name'])); self.assertEqual(self.data['shopping_waiting'],[])

    def test_card_saves_item_and_product_together(self):
        x=self.add('Milk',quantity='2 l')
        self.card(kind='item',id=x['id'],name='Milk',quantity='2 l',category='dairy',note='',supermarket='Lidl',favorite=False,barcode='',price_cents=0,repeat='')
        self.assertEqual(self.data.get('shopping_products',[]),[],'nothing to remember, no product')
        self.card(kind='item',id=x['id'],name='Oat milk',quantity='2 l',category='dairy',note='',supermarket='Lidl',favorite=True,barcode='3017620422003',price_cents=129,repeat='staple',image=photo('red'))
        product=self.data['shopping_products'][0]; self.assertEqual((product['name'],product['favorite'],product['price_cents'],product['quantity'],product['repeat']),('Oat milk',True,129,'2 l','staple'))
        self.assertEqual(list(item_pictures.view(self.data)),['oat milk'])
        # The amount on the list is not the pack the price belongs to.
        self.card(kind='item',id=x['id'],name='Oat drink',quantity='6 l',category='dairy',note='',favorite=False,repeat='')
        product=self.data['shopping_products'][0]; self.assertEqual((product['name'],product['favorite'],product['quantity'],product['price_cents']),('Oat drink',False,'2 l',129)); self.assertNotIn('repeat',product)
        self.assertEqual(list(item_pictures.view(self.data)),['oat drink'],'the picture follows the new name')

    def test_card_is_all_or_nothing(self):
        change_catalog(self.data,{'action':'product_add','name':'Rice','barcode':'3017620422003'},TODAY); x=self.add('Milk'); before=deepcopy(self.data)
        for bad in ({'price_cents':-1},{'barcode':'123'},{'favorite':'yes'},{'image':'x'},{'supermarket':'Nowhere'}):
            with self.subTest(bad),self.assertRaises(ValueError): self.card(**{'kind':'item','id':x['id'],'name':'Changed','favorite':True,**bad})
            self.assertEqual(self.data,before)
        with self.assertRaises(ValueError): self.card(kind='item',id='gone',name='X')
        with self.assertRaises(ValueError): self.card(kind='other',id=x['id'],name='X')

    def test_product_card(self):
        self.card(kind='product',id='',name='Coffee',quantity='1 kg',category='pantry',favorite=True,barcode='',price_cents=899,repeat='recurring',repeat_days=30,image=photo('brown'))
        product=self.data['shopping_products'][0]; change_catalog(self.data,{'action':'product_shop','id':product['id']},TODAY); self.assertEqual(self.data['shopping'][0]['repeat_days'],30)
        self.card(kind='product',id=product['id'],name='Coffee',quantity='500 g',category='pantry',favorite=False,barcode='',price_cents=499,repeat='')
        self.assertNotIn('repeat',self.data['shopping'][0]); self.assertEqual(self.data['shopping_products'][0]['quantity'],'500 g'); self.assertEqual(len(self.data['shopping_products'][0]['price_history']),2)

    def test_pictures_are_small_plain_and_read_on_their_own(self):
        exif=Image.Exif(); exif[0x010e]='secret place'; exif[0x0112]=6
        item_pictures.set_picture(self.data,' Milk ',photo('red',(900,600),exif=exif)); raw=base64.b64decode(self.data['item_pictures']['milk']['image'])
        with Image.open(io.BytesIO(raw)) as im: self.assertEqual((im.format,im.size),('JPEG',(213,320))); self.assertFalse(im.getexif())
        self.assertNotIn(b'secret',raw); seen=snapshot(self.data,TODAY); self.assertNotIn(self.data['item_pictures']['milk']['image'],json.dumps(seen,default=str)); self.assertEqual(list(seen['item_pictures']),['milk'])
        self.assertEqual(list(item_pictures.read(self.data,['milk','none'])),['milk'])
        for bad in ('','x','A'*700001,photo('red',(1200,1200)),photo('red',(4,4)),None,7):
            with self.subTest(str(bad)[:9]),self.assertRaises(ValueError): item_pictures.clean_photo(bad)
        item_pictures.set_picture(self.data,'MILK',''); self.assertNotIn('item_pictures',self.data)

    def test_a_full_shelf_only_drops_what_nobody_uses(self):
        self.data['item_pictures']={f'x{i}':{'image':'a','tag':'b'} for i in range(item_pictures.LIMIT)}; self.data['shopping']=[{'name':'x0'}]
        item_pictures.set_picture(self.data,'New',photo('blue')); self.assertIn('x0',self.data['item_pictures']); self.assertNotIn('x1',self.data['item_pictures']); self.assertEqual(len(self.data['item_pictures']),item_pictures.LIMIT)
        self.data['shopping']=[{'name':k} for k in self.data['item_pictures']]
        with self.assertRaises(ValueError): item_pictures.set_picture(self.data,'Other',photo('blue'))

    def test_backup_brings_everything_back(self):
        for name,days in (('Coffee',14),('Tea',9)): self.add(name,repeat='recurring',repeat_days=days)
        self.shop('toggle',id=self.data['shopping'][0]['id'],done=True); self.shop('clear',confirmation='CLEAR_COMPLETED'); self.shop('toggle',id=self.data['shopping'][0]['id'],done=True)
        item_pictures.set_picture(self.data,'Coffee',photo('brown'))
        saved=json.loads(json.dumps(export_data(self.data,'shopping'))); out=validated(saved,'shopping',planner.initial(),TODAY)
        for key in ('shopping','shopping_waiting'): self.assertEqual(out[key],self.data[key],key)
        self.assertEqual(set(out['item_pictures']),{'coffee'})
        for spoil in (lambda x:x['shopping_waiting'][0].update(due='tomorrow'),lambda x:x['shopping_waiting'][0].update(repeat='staple'),lambda x:x['item_pictures'].update({'Coffee ':x['item_pictures']['coffee']}),lambda x:x['item_pictures']['coffee'].update(image='AAAA')):
            bad=deepcopy(saved); spoil(bad.get('data',bad))
            with self.assertRaises(ValueError): validated(bad,'shopping',planner.initial(),TODAY)

if __name__=='__main__': unittest.main()
