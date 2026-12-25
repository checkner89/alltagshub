"""Wall display of 0.91: new cards and options, and the way back to 0.90."""
import base64,unittest
from test_planner import planner
from household_test import settings_recovery,wall_actions,wall_identity

SETTINGS={'wall_note':True,'wall_options':{'note':'Schlüssel liegt bei Mia','night_from':'21:30','devices':['light.flur','sensor.wohnzimmer_temperatur']},
 'wall_layout':{'order':['note','calendar','meals'],'zones':{'note':'main','meals':'main'},'card_sizes':{'waste':'compact'}},
 'wall_profiles':[{'id':'kitchen','name':'Küche','settings':{'wall_timetable':True,'wall_meals':False},'order':['timetable','calendar'],'card_sizes':{'timetable':'large','calendar':'compact'},'options':{'idle':3,'countdowns':[{'title':'Urlaub','date':'2027-07-01'}]}},{'id':'hall','name':'Flur'}]}

class Options(unittest.TestCase):
    def test_values(self):
        good={'night':True,'night_from':'20:15','night_to':'07:00','night_dim':40,'photo_seconds':45,'clock_size':130,'idle':0,'done_tasks':'line','photos':' media-source://media_source/local/a ','rest_first':True,
         'waste':'calendar.abfall','note_title':'Heute','note':'Oma kommt\num vier','countdowns':[{'title':'Urlaub','date':'2027-07-01','yearly':False},{'title':'Leo','date':'2027-03-02','yearly':True}],
         'devices':['light.flur','climate.bad'],'devices_tap':False,'timetable_range':'week','home_only':True,'burn_in':True,'motion':['binary_sensor.flur'],'motion_dark':10,'home_cards':{'shopping':['person.alex','person.mila']},'parts':{'morning':{'from':'06:00','to':'09:00','cards':['timetable','tasks','weather']}}}
        clean=planner.clean_wall_options(good)
        self.assertEqual(clean['photos'],'media-source://media_source/local/a'); self.assertEqual(clean['countdowns'][0],{'title':'Urlaub','date':'2027-07-01'}); self.assertEqual(clean['countdowns'][1]['yearly'],True)
        self.assertEqual({k:v for k,v in clean.items() if k not in ('photos','countdowns')},{k:v for k,v in good.items() if k not in ('photos','countdowns')})
        for bad in ([],{'x':1},{'night':'yes'},{'night_from':'24:00'},{'night_to':'7:00'},{'night_to':'07:00\n'},{'night_dim':91},{'photo_seconds':4},{'photo_seconds':True},{'clock_size':'100'},{'idle':-1},{'done_tasks':'x'},{'timetable_range':['day']},{'photos':'https://example.com/a.jpg'},{'waste':'light.a'},{'note':'x'*501},{'note':'a\x00'},{'note_title':None},
         {'countdowns':[{'title':'','date':'2027-01-01'}]},{'countdowns':[{'title':'A','date':'01.01.2027'}]},{'countdowns':[{'title':'A','date':'2027-01-01','url':'x'}]},{'countdowns':[{'title':'A','date':'2027-01-01'}]*7},
         {'motion':['light.a']},{'motion':['binary_sensor.a']*2},{'motion':['binary_sensor.s%d'%i for i in range(5)]},{'motion_dark':-1},{'motion_dark':True},{'home_only':1},{'burn_in':'yes'},{'home_cards':[]},{'home_cards':{'x':[]}},{'home_cards':{'tasks':['light.a']}},{'home_cards':{'tasks':['person.a','person.a']}},{'home_cards':{'tasks':'person.a'}},
         {'devices':['person.mia']},{'devices':['light.a','light.a']},{'devices':['light.a\n']},{'devices':'light.a'},{'devices':['light.l%d'%i for i in range(17)]},
         {'parts':{'night':{}}},{'parts':{'morning':{'from':'06:00','to':'06:00','cards':[]}}},{'parts':{'morning':{'from':'06:00','to':'09:00'}}},{'parts':{'morning':{'from':'06:00','to':'09:00','cards':['x']}}},{'parts':{'evening':{'from':'18:00','to':'22:00','cards':['tasks','tasks']}}}):
            with self.subTest(bad=bad),self.assertRaises(ValueError): planner.clean_wall_options(bad)
    def test_a_card_without_people_has_no_rule(self):
        self.assertEqual(planner.clean_wall_options({'home_cards':{'tasks':[],'meals':['person.a']}}),{'home_cards':{'meals':['person.a']}})
    def test_defaults(self):
        prefs=planner.preferences({}); self.assertEqual(prefs['wall_options'],{}); self.assertFalse(any(prefs[k] for k in planner.WALL_NEW_SWITCHES)); self.assertNotIn('wall_next',prefs)
        with self.assertRaises(ValueError): planner.clean_preferences({'wall_options':{'x':1}})
        with self.assertRaises(ValueError): planner.clean_preferences({'wall_profiles':[{'id':'a','name':'A','options':{'x':1}}]})

class WayBack(unittest.TestCase):
    """What 0.90 reads must be free of everything it refuses."""
    def old(self,saved):
        self.assertTrue(set(saved['wall_layout'].get('order',[]))<=set(planner.WALL_WIDGETS_090))
        for row in (saved['wall_layout'],*saved['wall_profiles']):
            for key in ('order','card_sizes','zones'): self.assertTrue(set(row.get(key,()))<=set(planner.WALL_WIDGETS_090),key)
        for row in saved['wall_profiles']: self.assertNotIn('options',row); self.assertFalse(set(row['settings'])&set(planner.WALL_NEW_SWITCHES))
    def test_round_trip(self):
        saved=planner.clean_preferences(SETTINGS); self.old(saved); prefs=planner.preferences({'settings':saved}); self.assertNotIn('wall_next',prefs)
        self.assertEqual(prefs['wall_layout'],SETTINGS['wall_layout']); kitchen,hall=prefs['wall_profiles']; self.assertEqual((kitchen['order'],kitchen['settings'],kitchen['card_sizes'],kitchen['options']),(['timetable','calendar'],{'wall_timetable':True,'wall_meals':False},{'timetable':'large','calendar':'compact'},SETTINGS['wall_profiles'][0]['options'])); self.assertNotIn('options',hall)
        self.assertEqual(planner.clean_preferences(prefs),saved); self.assertEqual(planner.clean_preferences(saved),saved)
    def test_changed_by_the_old_version(self):
        saved=planner.clean_preferences(SETTINGS); saved['wall_profiles'][0]['order']=['meals','calendar']; saved['wall_profiles'].pop(1); saved['wall_profiles'].append({'id':'new','name':'Neu','settings':{},'order':['calendar']})
        prefs=planner.preferences({'settings':saved}); self.assertEqual(prefs['wall_profiles'][0]['order'],['meals','calendar']); self.assertTrue(prefs['wall_profiles'][0]['settings']['wall_timetable']); self.assertEqual(prefs['wall_profiles'][1]['order'],['calendar'])
        saved['wall_profiles'].pop(0); self.assertNotIn('kitchen',planner.clean_preferences(planner.preferences({'settings':saved}))['wall_next'].get('profiles',{}))
    def test_damaged_part_is_ignored(self):
        for bad in ([],'x',{'layout':3},{'profiles':[1]},{'layout':{'order':5}}): self.assertEqual(planner.preferences({'settings':{'wall_next':bad,'wall_layout':{'order':['calendar']}}})['wall_layout']['order'],['calendar'])
    def test_settings_history_stays_readable(self):
        saved=planner.clean_preferences(SETTINGS); picked=settings_recovery.select_settings(saved); self.old(picked); self.assertFalse(set(picked)&{'wall_next','wall_options','wall_note'})
        again=settings_recovery.restored(saved,{**(row:={'schema':1,'id':'a'*32,'created':'2026-12-25T10:00:00+00:00','settings':picked}),'checksum':settings_recovery.digest(row)}); self.assertEqual(planner.preferences({'settings':again})['wall_profiles'][0]['options']['idle'],3)
    def test_lock_and_actions_read_the_profile(self):
        self.assertEqual(wall_identity.wall_options({'settings':planner.clean_preferences(SETTINGS)},'kitchen')['privacy'],'off')

class Address(unittest.TestCase):
    def test_qr(self):
        self.assertTrue(base64.b64decode(wall_actions.address_qr('https://ha.example/haushaltsplaner?wall=1&wall_profile=kitchen')).startswith(b'\x89PNG'))
        for bad in (None,'','javascript:alert(1)','ftp://a.b','https://a:b@c.d','https:// a.b','https://a.b/'+'x'*500):
            with self.subTest(bad=bad),self.assertRaises(ValueError): wall_actions.address_qr(bad)

if __name__=='__main__': unittest.main()
