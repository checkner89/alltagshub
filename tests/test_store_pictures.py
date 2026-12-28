"""A household's own pictures for its supermarkets. All pictures here are drawn, none is a real logo."""
import base64,io,json,unittest
from datetime import date
from PIL import Image,ImageDraw
from test_planner import planner
from household_test import store_pictures
from household_test.access_policy import can_change,restricted_snapshot
from household_test.backup import export_data,validated
from household_test.kitchen_catalog import change_catalog
from household_test.snapshot import snapshot

TODAY=date(2026,12,28)

def packed(image,kind='PNG',**extra):
    out=io.BytesIO(); image.save(out,format=kind,**extra); return base64.b64encode(out.getvalue()).decode('ascii')
def sign(size=(400,300),ground='#ffffff',mark='#4c7a34',box=(150,120,250,180)):
    image=Image.new('RGB',size,ground); ImageDraw.Draw(image).rectangle(box,fill=mark); return image
def opened(value):
    return Image.open(io.BytesIO(base64.b64decode(value)))

class StorePictureTests(unittest.TestCase):
    def setUp(self): self.data=planner.initial()
    def act(self,action,**kw): change_catalog(self.data,{'action':action,**kw},TODAY)

    def test_the_whole_mark_stays_and_empty_edges_go(self):
        image=opened(store_pictures.clean_picture(packed(sign()))).convert('RGB'); self.assertEqual(image.size,store_pictures.SIZE)
        self.assertEqual(image.getpixel((1,1)),(255,255,255))
        dark=[x for x in range(image.width) if image.getpixel((x,57))[0]<140]; self.assertGreater(len(dark),150,'the small mark now fills the badge')
        # A coloured ground carries on to the edge, so no white frame appears around it.
        self.assertEqual(max(abs(a-b) for a,b in zip(opened(store_pictures.clean_picture(packed(sign(ground='#1c5f7a',mark='#ffffff')))).convert('RGB').getpixel((1,1)),(0x1c,0x5f,0x7a)))<=3,True)
        # A sign with rounded corners fills the badge with its own colour, a round one keeps its shape.
        icon=Image.new('RGBA',(300,300),(0,0,0,0)); draw=ImageDraw.Draw(icon); draw.rounded_rectangle((0,0,299,299),60,fill='#1c5f7a'); draw.rectangle((110,110,190,190),fill='#ffffff')
        icon=opened(store_pictures.clean_picture(packed(icon))).convert('RGB'); self.assertTrue(all(abs(a-b)<=3 for x in (1,20,190) for y in (1,57,112) for a,b in zip(icon.getpixel((x,y)),(0x1c,0x5f,0x7a)))); self.assertEqual(icon.getpixel((96,57)),(255,255,255))
        # What is see-through becomes white, a photo fills the badge.
        clear=Image.new('RGBA',(200,200),(0,0,0,0)); ImageDraw.Draw(clear).ellipse((50,50,150,150),fill='#c2571a')
        self.assertEqual(opened(store_pictures.clean_picture(packed(clear))).convert('RGB').getpixel((1,1)),(255,255,255))
        photo=Image.linear_gradient('L').resize((320,200)).convert('RGB'); photo.putpixel((0,0),(255,0,0))
        self.assertLess(sum(opened(store_pictures.clean_picture(packed(photo))).convert('RGB').getpixel((1,1))),60)

    def test_nothing_of_the_upload_is_kept(self):
        exif=Image.Exif(); exif[0x010e]='secret place'
        result=base64.b64decode(store_pictures.clean_picture(packed(sign(),'JPEG',exif=exif)))
        self.assertNotIn(b'secret',result); self.assertTrue(result.startswith(b'\x89PNG')); self.assertLess(len(result),30000)
        for bad in (None,'','no picture',packed(sign((700,700))),packed(sign((6,6))),packed(sign(),'GIF'),base64.b64encode(b'<svg onload="x"/>').decode(),'A'*400001,5):
            with self.assertRaises(ValueError): store_pictures.clean_picture(bad)

    def test_a_picture_belongs_to_the_name_and_moves_along(self):
        self.act('store_add',name='Hofladen'); store=self.data['shopping_stores'][0]
        self.act('store_picture',name='Hofladen',image=packed(sign())); self.act('store_picture',name='rewe',image=packed(sign(mark='#1c5f7a')))
        self.assertEqual(set(store_pictures.view(self.data)),{'hofladen','rewe'})
        self.act('store_edit',**{**store,'name':'Großer Markt'}); self.assertEqual(set(store_pictures.view(self.data)),{'großer markt','rewe'})
        # A picture the new name already has is not replaced.
        kept=store_pictures.view(self.data)['rewe']; self.act('store_edit',**{**self.data['shopping_stores'][0],'name':'REWE'})
        self.assertEqual(store_pictures.view(self.data),{'rewe':kept})
        # Deleting the order of a known chain keeps its picture, deleting a store of your own takes it along.
        self.act('store_delete',id=store['id'],confirmation='DELETE'); self.assertEqual(set(store_pictures.view(self.data)),{'rewe'})
        self.act('store_add',name='Kiosk'); self.act('store_picture',name='Kiosk',image=packed(sign())); self.act('store_delete',id=self.data['shopping_stores'][0]['id'],confirmation='DELETE')
        self.assertEqual(set(store_pictures.view(self.data)),{'rewe'})
        self.act('store_picture',name='REWE',image=''); self.assertNotIn('store_pictures',self.data)

    def test_limits(self):
        image=packed(sign())
        for name in ('','   ','x'*61,'a\nb',None):
            with self.assertRaises(ValueError): self.act('store_picture',name=name,image=image)
        self.data['store_pictures']={f's{i}':{'name':f's{i}','image':'x','tag':'t'} for i in range(store_pictures.LIMIT)}
        with self.assertRaises(ValueError): self.act('store_picture',name='one more',image=image)
        self.act('store_picture',name='s1',image=image)
        for names in (None,'rewe',[1],['a']*61):
            with self.assertRaises(ValueError): store_pictures.read(self.data,names)

    def test_the_household_data_stays_small(self):
        self.act('store_picture',name='REWE',image=packed(sign())); planner.ensure(self.data,TODAY)
        seen=snapshot(self.data,TODAY); self.assertEqual(seen['store_pictures'],store_pictures.view(self.data)); self.assertNotIn(self.data['store_pictures']['rewe']['image'],json.dumps(seen,default=str))
        self.assertEqual(set(store_pictures.read(self.data,['rewe','unknown'])),{'rewe'})
        self.data.setdefault('settings',{})['shopping_enabled']=False; self.assertEqual(snapshot(self.data,TODAY)['store_pictures'],{})
        self.assertNotIn('store_pictures',restricted_snapshot(self.data,TODAY,{'role':'child','others':False,'managed':False},''))
        for role in ('child','guest','kiosk','display'): self.assertFalse(can_change({'role':role,'others':False,'managed':False},'store_picture'))

    def test_backup_brings_the_pictures_back(self):
        self.act('store_picture',name='REWE',image=packed(sign())); planner.ensure(self.data,TODAY)
        for scope in ('all','shopping'):
            doc=json.loads(json.dumps(export_data(self.data,scope))); out=validated(doc,scope,planner.initial(),TODAY)
            self.assertEqual(opened(out['store_pictures']['rewe']['image']).convert('RGB').tobytes(),opened(self.data['store_pictures']['rewe']['image']).convert('RGB').tobytes())
            for bad in ({'aldi':doc['store_pictures']['rewe']},{'rewe':{'name':'REWE','image':'x'}},{'rewe':{'name':'REWE','image':packed(sign())}},[],{'rewe':'x'}):
                with self.assertRaises(ValueError): validated({**doc,'store_pictures':bad},scope,planner.initial(),TODAY)
        self.act('store_picture',name='REWE',image=''); self.assertNotIn('store_pictures',export_data(self.data,'all'))

if __name__=='__main__': unittest.main()
