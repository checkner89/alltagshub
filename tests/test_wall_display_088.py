"""Wall display: own background pictures and the calendar view."""
import base64,io,re,tempfile,unittest
from pathlib import Path
from PIL import Image
from test_planner import planner
from household_test import wall_background as wb, settings_recovery

def picture(size=(800,600),kind='JPEG',**k):
    out=io.BytesIO(); Image.new('RGB',size,(20,90,140)).save(out,kind,**k); return base64.b64encode(out.getvalue()).decode()

class Backgrounds(unittest.TestCase):
    def test_reencodes_without_metadata_and_limits_size(self):
        exif=Image.Exif(); exif[0x010E]='home address'; exif[0x0112]=6
        full,small=wb.encode(picture((4000,3000),exif=exif)); im=Image.open(io.BytesIO(full))
        self.assertEqual(im.format,'JPEG'); self.assertLessEqual(im.width,2560); self.assertLessEqual(im.height,1920); self.assertGreater(im.height,im.width,'rotation is applied'); self.assertFalse(dict(im.getexif())); self.assertNotIn(b'home address',full); self.assertLess(len(small),len(full))
    def test_rejects_other_content(self):
        frames=io.BytesIO(); Image.new('P',(9,9)).save(frames,'GIF',save_all=True,append_images=[Image.new('P',(9,9),1)])
        for bad,code in (('','image_too_large'),(None,'image_too_large'),('x'*(wb.MAX_INPUT+1),'image_too_large'),('@@@','image_invalid'),(base64.b64encode(b'<svg/>').decode(),'image_invalid'),(base64.b64encode(frames.getvalue()).decode(),'image_invalid')):
            with self.assertRaises(wb.BackgroundError) as e: wb.encode(bad)
            self.assertEqual(e.exception.code,code)
    def test_storage(self):
        with tempfile.TemporaryDirectory() as folder:
            store=wb.WallBackgrounds(Path(folder)/'wall'); self.assertEqual(store.refs(),[]); ref=store.add(picture()); self.assertEqual(store.add(picture()),ref); self.assertEqual([x['id'] for x in store.list()],[ref])
            for bad in ('../secret','A'*64,None,ref+'x'):
                with self.assertRaises(wb.BackgroundError): store.file(bad)
            for i in range(wb.MAX_IMAGES-1): store.add(picture((100+i,100)))
            with self.assertRaises(wb.BackgroundError) as e: store.add(picture((300,300)))
            self.assertEqual(e.exception.code,'images_full'); store.remove(ref); self.assertNotIn(ref,store.refs()); store.clear(); self.assertEqual(store.refs(),[])
    def test_settings_and_use(self):
        ref='a'*64; other='b'*64
        self.assertEqual(planner.clean_wall_background({}),{}); self.assertEqual(planner.clean_wall_background({'mode':'calm','dim':9}),{'mode':'calm'}); self.assertEqual(planner.clean_wall_background({'mode':'image','image':ref}),{'mode':'image','image':ref,'dim':30})
        for bad in ({'mode':'x'},{'mode':'image','image':'/etc'},{'mode':'image','image':ref,'dim':81},{'mode':'image','image':ref,'dim':True},{'url':'http://x'},[]):
            with self.assertRaises(ValueError): planner.clean_wall_background(bad)
        self.assertEqual(planner.clean_wall_background({'mode':'scene','scene':'hills'}),{'mode':'scene','scene':'hills','dim':0}); self.assertEqual(planner.clean_wall_background({'mode':'scene','scene':'sea','dim':20,'image':ref}),{'mode':'scene','scene':'sea','dim':20})
        for bad in ({'mode':'scene'},{'mode':'scene','scene':'x'},{'mode':'scene','scene':['hills']},{'mode':'scene','scene':'hills','dim':81},{'mode':'scene','scene':'hills','dim':'1'}):
            with self.assertRaises(ValueError): planner.clean_wall_background(bad)
        shipped=(Path(planner.__file__).parent/'static'/'wall-scenes.js').read_text(encoding='utf-8')
        self.assertEqual(tuple(re.findall(r'^ (\w+):\{name:',shipped,re.M)),planner.WALL_SCENES)
        self.assertEqual(wb.used(planner.clean_preferences({'wall_background':{'mode':'scene','scene':'winter'}})),set())
        prefs=planner.clean_preferences({'wall_background':{'mode':'image','image':ref},'wall_profiles':[{'id':'kids','name':'Kids','background':{'mode':'image','image':other}},{'id':'hall','name':'Hall'}]})
        self.assertEqual(set(wb.used(prefs)),{ref,other}); self.assertNotIn('background',prefs['wall_profiles'][1])

class CalendarView(unittest.TestCase):
    def test_cleaning(self):
        view={'mode':'calendar','range':'day','group':'person','tasks':False,'calendars':{'calendar.family':'','calendar.leo':'leo'}}
        self.assertEqual(planner.clean_wall_calendar(view),view); self.assertEqual(planner.clean_wall_calendar({}),{})
        for bad in ({'mode':'x'},{'range':'year'},{'group':1},{'tasks':1},{'calendars':['calendar.a']},{'calendars':{'light.a':''}},{'calendars':{'calendar.a':None}},{'calendars':{'calendar.c%d'%i:'' for i in range(21)}},{'extra':1},None):
            with self.assertRaises(ValueError): planner.clean_wall_calendar(bad)
    def test_profile_default_and_recovery(self):
        settings={'wall_calendar_view':{'mode':'calendar','range':'month'},'wall_profile_switch':False,'wall_profiles':[{'id':'kids','name':'Kids','calendar_view':{'mode':'cards'}},{'id':'hall','name':'Hall'}]}
        prefs=planner.clean_preferences(settings); self.assertEqual(prefs['wall_profiles'][0]['calendar_view'],{'mode':'cards'}); self.assertNotIn('calendar_view',prefs['wall_profiles'][1]); self.assertIs(planner.clean_preferences({})['wall_profile_switch'],True)
        saved=settings_recovery.select_settings(settings); self.assertEqual(saved['wall_calendar_view'],settings['wall_calendar_view']); self.assertIs(saved['wall_profile_switch'],False)
        with self.assertRaises(ValueError): planner.clean_preferences({'wall_profile_switch':'yes'})

if __name__=='__main__': unittest.main()
