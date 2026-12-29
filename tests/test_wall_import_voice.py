import unittest
from datetime import date
from test_planner import planner
from household_test.wall import PinGuard,check_pin,clean_pin,hash_pin
from household_test.importers import add_recipes,clean_base_url,clean_token,mealie_image_path,mealie_recipe,parse_line,shopping_rows
from household_test import voice
from household_test.access_policy import can_endpoint


TODAY=date(2026,12,10)


def household():
    return {'people':[{'id':'p1','name':'Alex'},{'id':'p2','name':'Mia'}],
            'shopping':[{'id':'s1','name':'Milch','quantity':'2 l','done':False},{'id':'s2','name':'Brot','quantity':'','done':True}],
            'weeks':{'2026-12-07':[{'id':'r1','name':'Müll rausbringen','date':'2026-12-10','person':'p1','person_name':'Alex','done':False},
                                   {'id':'r2','name':'Zimmer aufräumen','date':'2026-12-10','person':'p2','person_name':'Mia','done':False},
                                   {'id':'r3','name':'Staubsaugen','date':'2026-12-10','person':'p1','person_name':'Alex','done':True},
                                   {'id':'r4','name':'Bad putzen','date':'2026-12-12','person':'p2','person_name':'Mia','done':False}]},
            'meals':[{'id':'m1','date':'2026-12-10','slot':'dinner','title':'Pizza'},{'id':'m2','date':'2026-12-10','slot':'lunch','title':'Nudeln'}]}


class WallPinTests(unittest.TestCase):
    def test_pin_rules_and_hash(self):
        self.assertEqual(clean_pin(''),'')
        self.assertEqual(clean_pin(' 1234 '),'1234')
        for bad in ('123','12a4','123456789',1234):
            with self.assertRaises(ValueError): clean_pin(bad)
        stored=hash_pin('2468')
        self.assertTrue(stored.startswith('pbkdf2$'))
        self.assertNotIn('2468',stored)
        self.assertTrue(check_pin('2468',stored))
        self.assertFalse(check_pin('2469',stored))
        self.assertFalse(check_pin('2468',''))
        self.assertFalse(check_pin('abcd',stored))

    def test_guard_locks_after_five_failures(self):
        now=[100.0]; guard=PinGuard(clock=lambda:now[0])
        for _ in range(4): guard.record('u',False)
        self.assertEqual(guard.blocked_for('u'),0)
        guard.record('u',False)
        self.assertEqual(guard.blocked_for('u'),60)
        now[0]+=61
        self.assertEqual(guard.blocked_for('u'),0)
        guard.record('u',True)
        self.assertNotIn('u',guard.state)

    def test_wall_preferences(self):
        prefs=planner.clean_preferences({'wall_idle':'10','wall_photos':' media-source://media_source/local/fotos ','wall_night':False})
        self.assertEqual((prefs['wall_idle'],prefs['wall_photos'],prefs['wall_night']),(10,'media-source://media_source/local/fotos',False))
        self.assertEqual(planner.preferences({})['wall_idle'],5)
        for bad in ({'wall_idle':7},{'wall_idle':'x'},{'wall_photos':'http://example.com/a.jpg'},{'wall_night':'yes'}):
            with self.assertRaises(ValueError): planner.clean_preferences(bad)

    def test_wall_display_content_and_weather(self):
        defaults=planner.clean_preferences({})
        self.assertTrue(defaults['wall_tasks'])
        self.assertFalse(defaults['wall_season'])
        settings=planner.clean_preferences({'wall_clock':False,'wall_date':False,'wall_season':True})
        self.assertTrue(settings['wall_season'])
        self.assertFalse(settings['wall_clock'] or settings['wall_date'])
        self.assertTrue(defaults['wall_calendar'])
        self.assertFalse(defaults['wall_weather'])
        self.assertFalse(defaults['wall_empty_people'])
        result=planner.clean_preferences({'wall_tasks':False,'wall_calendar':False,
            'wall_meals':False,'wall_shopping':False,'wall_weather':True,
            'wall_weather_entity':'weather.home','wall_empty_people':True})
        self.assertEqual(result['wall_weather_entity'],'weather.home')
        self.assertFalse(result['wall_tasks'])
        self.assertTrue(result['wall_weather'])
        self.assertEqual({**planner.preferences({'settings':result}),'wall_next':{},'wall_new':{}},result)
        for bad in ({'wall_weather':'true'},{'wall_tasks':1},
                    {'wall_weather_entity':'sensor.temperature'},
                    {'wall_weather_entity':'https://example.com'},{'wall_weather_entity':None}):
            with self.assertRaises(ValueError): planner.clean_preferences(bad)

    def test_profile_avatar_is_bounded_and_metadata_free(self):
        import base64,io
        from PIL import Image,PngImagePlugin
        image=Image.new('RGB',(90,150),'orange')
        metadata=PngImagePlugin.PngInfo(); metadata.add_text('private','not retained')
        raw=io.BytesIO(); image.save(raw,'PNG',pnginfo=metadata)
        encoded=base64.b64encode(raw.getvalue()).decode('ascii')
        cleaned=planner.clean_avatar(encoded)
        with Image.open(io.BytesIO(base64.b64decode(cleaned))) as avatar:
            self.assertEqual(avatar.size,(128,128))
            self.assertEqual(avatar.format,'PNG')
            self.assertNotIn('private',avatar.info)
        self.assertEqual(planner.clean_avatar(cleaned),cleaned)
        person={'id':'p','name':'Alex','days':list(range(7)),'avatar':encoded}
        people,_=planner.clean([person],[],TODAY)
        self.assertEqual(people[0]['avatar'],cleaned)
        removed,_=planner.clean([{**person,'avatar':''}],[],TODAY)
        self.assertNotIn('avatar',removed[0])
        from unittest.mock import patch
        data=planner.initial(); data['people']=people
        with patch.object(planner,'clean_avatar',wraps=planner.clean_avatar) as clean_image:
            planner.configure(data,people,[],TODAY)
            planner.configure(data,[{'id':'p','name':'Alex','days':list(range(7))}],[],TODAY)
            clean_image.assert_not_called()
            planner.configure(data,[person],[],TODAY)
            clean_image.assert_called_once_with(encoded)
            with self.assertRaises(ValueError):
                planner.configure(data,[{**person,'avatar':'broken!'}],[],TODAY)
        self.assertEqual(data['people'][0]['avatar'],cleaned)
        planner.configure(data,[{'id':'p','name':'Alex','days':list(range(7)),'avatar':''}],[],TODAY)
        self.assertNotIn('avatar',data['people'][0])
        for bad in ('data:image/svg+xml,<svg/>','broken!',True,'A'*180001):
            with self.assertRaises(ValueError): planner.clean_avatar(bad)

    def test_wall_experience_validation(self):
        exp=planner.clean_wall_experience({'mode':'website','source':'https://photos.example.local/frame','position':'bottom-right','fit':'contain','scale':60,'overlays':['clock','weather'],'actions':[{'id':'qr','title':'Guest Wi-Fi','kind':'wifi','content':'image.guest_wifi'}]})
        self.assertEqual(exp['scale'],60)
        self.assertEqual(exp['actions'][0]['content'],'image.guest_wifi')
        for bad in ({'mode':'website','source':'javascript:alert(1)'},{'mode':'website','source':'https://user:pass@example.org/'},{'mode':'website','source':'https://example.org/?token=x'},{'mode':'camera','source':'sensor.x'},{'scale':101},{'overlays':['clock','clock']},{'actions':[{'id':'q','kind':'wifi','title':'QR','content':'WIFI:P:secret;'}]}):
            with self.assertRaises(ValueError): planner.clean_wall_experience(bad)

    def test_protected_wall_actions_are_not_in_exports(self):
        import json,base64,io
        from PIL import Image
        from household_test.wall_actions import action_key,action_lookup,clean_secret,action_response,prune_secrets,wifi_payload
        from household_test.backup import export_data
        actions=[{'id':'qr','title':'Guest Wi-Fi','kind':'wifi_local','content':''},{'id':'note','title':'Note','kind':'private','content':''}]
        cfg=planner.clean_wall_experience({'actions':actions})
        wifi=clean_secret('wifi_local',{'ssid':'Fixture;Guest','password':'secret-fixture:123','auth':'WPA','hidden':True})
        self.assertIn(r'S:Fixture\;Guest;',wifi_payload(wifi))
        self.assertIn(r'P:secret-fixture\:123;',wifi_payload(wifi))
        qr=action_response('wifi_local',wifi)
        self.assertEqual(set(qr),{'qr'})
        with Image.open(io.BytesIO(base64.b64decode(qr['qr']))) as image:
            self.assertEqual(image.format,'PNG')
            self.assertEqual(image.width,image.height)
        data=planner.initial()
        data['settings']={'wall_experience':cfg,'wall_action_secrets':{action_key('','qr'):{'kind':'wifi_local','value':wifi},action_key('','note'):{'kind':'private','value':'private-fixture'}}}
        self.assertEqual(action_lookup(data,'','qr')['kind'],'wifi_local')
        self.assertIsNone(action_lookup(data,'other','qr'))
        self.assertEqual(action_response('private','private-fixture'),{'text':'private-fixture'})
        for projection in (planner.preferences(data),export_data(data,'all')):
            encoded=json.dumps(projection)
            self.assertNotIn('secret-fixture',encoded)
            self.assertNotIn('private-fixture',encoded)
            self.assertNotIn('wall_action_secrets',encoded)
        self.assertFalse(can_endpoint({'role':'kiosk'},'wall',{'action':'secret_read'}))
        with self.assertRaises(ValueError): planner.clean_wall_experience({'actions':[dict(actions[0],content='secret-fixture')]})
        data['settings']['wall_experience']['actions'].pop(0)
        prune_secrets(data)
        self.assertNotIn(action_key('','qr'),data['settings']['wall_action_secrets'])
        for bad in ({'ssid':'','password':'secret'},{'ssid':'x','password':'','auth':'WPA'},{'ssid':'x','password':'a','auth':'unknown'}):
            with self.assertRaises(ValueError): clean_secret('wifi_local',bad)

    def test_wall_accessibility_options_and_discreet_projection(self):
        from household_test.wall_identity import wall_options,redact_calendar
        prefs=planner.clean_preferences({'wall_accessibility':{'privacy':'discreet','text_scale':145,'eink':True,'opacity':75}})
        self.assertEqual(prefs['wall_accessibility']['privacy'],'discreet')
        self.assertEqual(prefs['wall_accessibility']['text_scale'],145)
        self.assertTrue(prefs['wall_accessibility']['eink'])
        self.assertEqual(wall_options({'settings':prefs},'')['opacity'],75)
        for bad in ({'privacy':'bypass'},{'text_scale':161},{'opacity':69},{'kiosk':1},{'idle_lock':0},{'font':'url(x)'},{'background':'https://example.org'}):
            with self.assertRaises(ValueError): planner.clean_wall_accessibility(bad)
        self.assertEqual(redact_calendar([{'calendar':'calendar.home','start':'2026-12-10','end':'2026-12-11','summary':'private','description':'secret'}]),[{'calendar':'calendar.home','start':'2026-12-10','end':'2026-12-11'}])

    def test_kiosk_leases_are_scoped_revocable_and_audited(self):
        from household_test.wall_identity import WallSessions,append_wall_audit
        from household_test.backup import export_data
        from datetime import datetime
        data=planner.initial();data['people']=[{'id':'p1','name':'Alex'}]
        data['settings']={'wall_accessibility':{'privacy':'locked','kiosk':True,'idle_lock':1},'wall_pin_hash':'wall-hash','wall_kiosk_pins':{'p1':'person-hash'}}
        clock=[100];sessions=WallSessions(clock=lambda:clock[0])
        token=sessions.issue('u','s','','kiosk','p1','person-hash',60)
        self.assertEqual(sessions.valid(token,'u','s','','kiosk',data),'p1')
        self.assertIsNone(sessions.valid(token,'other','s','','kiosk',data))
        self.assertIsNone(sessions.valid(token,'u','different','','kiosk',data))
        self.assertIsNone(sessions.valid(token,'u','s','other','kiosk',data))
        self.assertIsNone(sessions.valid(token,'u','s','','privacy',data))
        sessions.revoke(token,'other','s')
        self.assertEqual(sessions.valid(token,'u','s','','kiosk',data),'p1')
        clock[0]=161;self.assertIsNone(sessions.valid(token,'u','s','','kiosk',data))
        token=sessions.issue('u','s','','privacy','','wall-hash',60)
        self.assertTrue(sessions.valid(token,'u','s','','privacy',data))
        data['settings']['wall_pin_hash']='new-hash'
        self.assertIsNone(sessions.valid(token,'u','s','','privacy',data))
        append_wall_audit(data,'p1','u','task',True,datetime(2026,12,10,10))
        self.assertEqual(data['settings']['wall_kiosk_audit'][0]['person'],'p1')
        self.assertNotIn('wall_kiosk_pins',planner.preferences(data))
        self.assertNotIn('wall_kiosk_audit',export_data(data,'all')['settings'])
        self.assertFalse(can_endpoint({'role':'kiosk'},'wall',{'action':'kiosk_login'}))

    def test_quick_kiosk_switch_only_without_personal_pin(self):
        from household_test.wall_identity import WallSessions
        data=planner.initial();data['people']=[{'id':'p1','name':'Alex'},{'id':'p2','name':'Mia'}]
        data['settings']={'wall_accessibility':{'kiosk':True,'kiosk_quick':True,'idle_lock':1},'wall_kiosk_pins':{'p1':'person-hash'}}
        sessions=WallSessions(clock=lambda:100)
        quick=sessions.issue('u','s','','kiosk','p2','',60)
        self.assertEqual(sessions.valid(quick,'u','s','','kiosk',data),'p2')
        data['settings']['wall_kiosk_pins']['p2']='new-hash'
        self.assertIsNone(sessions.valid(quick,'u','s','','kiosk',data))
        del data['settings']['wall_kiosk_pins']['p2']
        quick=sessions.issue('u','s','','kiosk','p2','',60)
        data['settings']['wall_accessibility']['kiosk_quick']=False
        self.assertIsNone(sessions.valid(quick,'u','s','','kiosk',data))
        # What happens after a tick: only known values, never a reason to refuse the settings.
        self.assertEqual(planner.clean_wall_tick({'tick':'seasonal','tick_days':False}),{'tick':'seasonal','tick_days':False}); self.assertEqual(planner.clean_wall_tick({'tick':'rain'}),{'tick':'off','tick_days':True})
        for wrong in ({},None,'confetti',[]): self.assertEqual(planner.clean_wall_tick(wrong),{})
        saved=planner.clean_preferences({'wall_tick':{'tick':'confetti'},'wall_profiles':[{'id':'flur','name':'Flur','settings':{},'tick':{'tick':'off'}},{'id':'bad','name':'Bad','settings':{}}]}); prefs=planner.preferences({'settings':saved})
        self.assertEqual((prefs['wall_tick']['tick'],prefs['wall_profiles'][0]['tick']['tick'],'tick' in prefs['wall_profiles'][1]),('confetti','off',False))
        # The keyboard of a display follows the same rule and survives going back: it stands outside of the strict options.
        saved=planner.clean_preferences({'wall_keyboard':'own','wall_profiles':[{'id':'flur','name':'Flur','settings':{},'keyboard':'system'},{'id':'bad','name':'Bad','settings':{},'keyboard':'swipe'}]}); prefs=planner.preferences({'settings':saved})
        self.assertEqual((prefs['wall_keyboard'],prefs['wall_profiles'][0]['keyboard'],'keyboard' in prefs['wall_profiles'][1],planner.clean_preferences({'wall_keyboard':['x']})['wall_keyboard']),('own','system',False,''))
        self.assertFalse(planner.clean_wall_accessibility({})['kiosk_quick'])
        with self.assertRaises(ValueError): planner.clean_wall_accessibility({'kiosk_quick':'yes'})

    def test_completion_is_credited_to_the_active_profile(self):
        from household_test.challenges import scored_rows,earned_by_person
        from datetime import datetime
        row={'id':'r1','task':'t','name':'Müll','date':'2026-12-14','person':'p1','person_name':'Alex','minutes':10,'done':False}
        planner.set_done_by(row,'p2','Mia')
        planner.toggle_done(row,True,datetime(2026,12,14,9))
        self.assertEqual(planner.credited(row),'p2')
        earned=earned_by_person(scored_rows([row],'2026-12-14'))
        self.assertIn('p2',earned);self.assertNotIn('p1',earned)
        self.assertEqual(row['person'],'p1')
        planner.toggle_done(row,False,datetime(2026,12,14,10))
        self.assertNotIn('done_by',row);self.assertEqual(planner.credited(row),'p1')
        planner.set_done_by(row,'p1','Alex');self.assertNotIn('done_by',row)

    def test_wall_profiles_are_bounded_and_display_only(self):
        profile={'id':'kitchen','name':' Kitchen ','settings':{'wall_clock':False,'wall_season':True,'wall_date':True,'wall_weather':True,'wall_weather_entity':'weather.home'},
                 'order':['weather','calendar','meals','shopping'],'size':'widgets','people':['p1'],'calendars':['calendar.home']}
        result=planner.clean_preferences({'wall_profiles':[profile]})['wall_profiles']
        self.assertEqual(result,[{**profile,'name':'Kitchen','width_percent':None,'card_sizes':{},'density':'normal'}])
        custom={**profile,'width_percent':40,'card_sizes':{'weather':'large'},'density':'compact'}
        self.assertEqual(planner.clean_preferences({'wall_profiles':[custom]})['wall_profiles'][0]['card_sizes'],{'weather':'large'})
        self.assertEqual(planner.clean_preferences({})['wall_profiles'],[])
        for bad in ([profile,profile],[{**profile,'id':'../bad'}],[{**profile,'settings':{'finance_enabled':True}}],
                    [{**profile,'people':['p1','p1']}],[{**profile,'calendars':['sensor.home']}],
                    [{**profile,'order':['weather']*4}],[{**profile,'size':'huge'}],[{**profile,'width_percent':True}],[{**profile,'width_percent':90}],[{**profile,'card_sizes':{'unknown':'large'}}],[{**profile,'density':'huge'}], [None]):
            with self.assertRaises(ValueError): planner.clean_preferences({'wall_profiles':bad})

    def test_wall_layout_accepts_every_widget_and_stays_backward_compatible(self):
        widgets=list(planner.WALL_WIDGETS)
        for name in ('progress','missions','overdue','unassigned','pantry','maintenance','projects'): self.assertIn(name,widgets)
        defaults=planner.clean_preferences({})
        self.assertEqual(defaults['wall_layout'],{})
        self.assertFalse(any(defaults['wall_'+name] for name in widgets[4:]))
        layout={'order':['progress',*[w for w in widgets if w!='progress']],'zones':{'progress':'main','pantry':'side'},'side':'left','card_sizes':{'progress':'large'},'width_percent':40,'size':'balanced','density':'compact'}
        self.assertEqual(planner.preferences({'settings':planner.clean_preferences({'wall_layout':layout})})['wall_layout'],layout)
        profile=planner.clean_preferences({'wall_profiles':[{'id':'hall','name':'Hall','settings':{'wall_progress':True},**layout}]})['wall_profiles'][0]
        self.assertEqual((profile['zones'],profile['side'],profile['settings']),(layout['zones'],'left',{'wall_progress':True}))
        # Profiles saved before the new widgets existed only list the first four.
        old={'id':'old','name':'Old','settings':{},'order':['weather','calendar','meals','shopping'],'size':'balanced','width_percent':None,'card_sizes':{},'density':'normal','people':None,'calendars':None}
        self.assertEqual(planner.clean_preferences({'wall_profiles':[old]})['wall_profiles'],[old])
        for bad in ({'zones':{'finance':'main'}},{'zones':{'progress':'middle'}},{'side':'top'},{'order':['progress','progress']},{'order':'progress'},{'card_sizes':{'progress':'huge'}},{'width_percent':90},{'html':'<b>'},[]):
            with self.assertRaises(ValueError): planner.clean_preferences({'wall_layout':bad})
        with self.assertRaises(ValueError): planner.clean_preferences({'wall_progress':'yes'})

    def test_restricted_tablet_roles_may_only_check_the_pin(self):
        kiosk={'role':'kiosk','others':False}
        self.assertTrue(can_endpoint(kiosk,'wall',{'action':'verify'}))
        self.assertFalse(can_endpoint(kiosk,'wall',{'action':'set'}))
        self.assertFalse(can_endpoint(kiosk,'import',{'source':'text'}))
        self.assertTrue(can_endpoint({'role':'legacy','others':True},'import',{'source':'text'}))


class ImportTests(unittest.TestCase):
    def test_lines_become_shopping_items(self):
        self.assertEqual(parse_line('2 l Milch'),('Milch','2 l'))
        self.assertEqual(parse_line('- [ ] Brot'),('Brot',''))
        self.assertEqual(parse_line('Eier (10 Stück)'),('Eier','10 Stück'))
        self.assertEqual(parse_line('3x Joghurt'),('Joghurt','3x'))
        self.assertEqual(parse_line('7Up'),('7Up',''))
        rows=shopping_rows(['Milch','milch','','• Äpfel',' 500 g Mehl'],'l1')
        self.assertEqual(rows,[{'name':'Milch','quantity':'','list_id':'l1'},{'name':'Äpfel','quantity':'','list_id':'l1'},{'name':'Mehl','quantity':'500 g','list_id':'l1'}])
        with self.assertRaises(ValueError): shopping_rows(['',' '])

    def test_mealie_recipe_mapping_and_duplicates(self):
        raw={'id':'abc','slug':'linsen','name':'Linsensuppe','description':'Warm.','recipeYield':'4 Portionen','prepTime':'15 min','performTime':'30 min',
             'recipeIngredient':[{'display':'200 g Linsen'},{'quantity':2.0,'unit':{'name':'Stück'},'food':{'name':'Karotten'}},{'note':'Salz'}],
             'recipeInstructions':[{'title':'','text':'Gemüse schneiden.'},{'title':'Kochen','text':'30 Minuten köcheln.'}],
             'notes':[{'title':'Tipp','text':'Mit Essig.'}],'orgURL':'https://example.org/linsen','recipeCategory':[{'name':'Suppe'}],'tags':[{'name':'Vegan'},{'name':'Suppe'}]}
        source,recipe=mealie_recipe(raw)
        self.assertEqual(source,'mealie:abc')
        self.assertEqual(recipe['ingredients'],'200 g Linsen\n2 Stück Karotten\nSalz')
        self.assertEqual(recipe['instructions'],'Gemüse schneiden.\n\nKochen\n30 Minuten köcheln.')
        self.assertEqual(recipe['cookTime'],'30 min')
        self.assertEqual(recipe['categories'],['Suppe'])
        self.assertEqual(recipe['tags'],['Vegan','Suppe'])
        self.assertEqual(recipe['notes'],'Tipp: Mit Essig.')
        data={'recipes':[]}; ids=iter(['n1','n2'])
        self.assertEqual(add_recipes(data,[(source,recipe)],lambda:next(ids)),{'added':1,'duplicates':0})
        self.assertEqual(add_recipes(data,[(source,recipe)],lambda:next(ids)),{'added':0,'duplicates':1})
        with self.assertRaises(ValueError): mealie_recipe({'name':'ohne id'})

    def test_mealie_photos_restore_only_missing_and_preserve_local_content(self):
        class Media:
            def save(self,encoded):
                if encoded=='bad': raise ValueError('Invalid image')
                return 'media:'+encoded
        raw={'id':'abc','name':'Soup','rating':4.5,'nutrition':{'calories':'200 kcal'},'lastMade':'2026-12-14T12:00:00Z'}
        source,row=mealie_recipe(raw)
        self.assertEqual(row['rating'],5)
        self.assertEqual(row['nutrition'],'calories: 200 kcal')
        self.assertEqual(row['cooked_dates'],['2026-12-14'])
        self.assertEqual(mealie_image_path(raw),'/api/media/recipes/abc/images/original.webp')
        for bad in ('../secret','a/b','a?token=1','https://host','%2e%2e'):
            self.assertEqual(mealie_image_path({'id':bad}),'')
        data={'recipes':[{'id':'local','mela_id':source,'title':'My edited soup','images':[]}]}
        report=add_recipes(data,[(source,row)],lambda:'new',Media(),{source:'cover'})
        self.assertEqual(report['images_restored'],1)
        self.assertEqual(data['recipes'][0]['title'],'My edited soup')
        self.assertEqual(data['recipes'][0]['images'],['media:cover'])
        report=add_recipes(data,[(source,row)],lambda:'new',Media(),{source:'other'})
        self.assertEqual(report['images_restored'],0)
        self.assertEqual(data['recipes'][0]['images'],['media:cover'])
        source2,row2=mealie_recipe({'id':'new-recipe','name':'Cake'})
        report=add_recipes(data,[(source2,row2)],lambda:'cake',Media(),{source2:'bad'})
        self.assertEqual(report['images_skipped'],1)
        self.assertEqual(data['recipes'][-1]['images'],[])

    def test_mealie_connection_values(self):
        self.assertEqual(clean_base_url(' http://mealie.local:9000/ '),'http://mealie.local:9000')
        for bad in ('ftp://x','mealie.local','http://user:pw@x','http://x/?a=1'):
            with self.assertRaises(ValueError): clean_base_url(bad)
        self.assertEqual(clean_token(' abcdefgh12 '),'abcdefgh12')
        for bad in ('short','with space token'):
            with self.assertRaises(ValueError): clean_token(bad)


class VoiceTests(unittest.TestCase):
    def test_meal_diners(self):
        data=dict(people=[dict(id='a',name='Anna'),dict(id='b',name='Ben')],
                  meals=[dict(date=TODAY.isoformat(),slot='lunch',title=title,diners=[who])
                         for who,title in [('a','Pasta'),('b','Pizza')]])
        answer=voice.meals_answer(data,TODAY)
        self.assertIn('Anna: Pasta',answer)
        self.assertIn('Ben: Pizza',answer)

    def test_answers(self):
        d=household()
        self.assertEqual(voice.meals_answer(d,TODAY),'Heute gibt es Mittagessen: Nudeln und Abendessen: Pizza.')
        self.assertEqual(voice.meals_answer(d,date(2026,12,11),german=False),'Nothing is planned to eat today yet.')
        self.assertEqual(voice.tasks_answer(d,TODAY),'Heute offen: Müll rausbringen (Alex) und Zimmer aufräumen (Mia).')
        self.assertEqual(voice.person_answer(d,TODAY,'mia'),'Mia hat heute noch: Zimmer aufräumen.')
        self.assertEqual(voice.person_answer(d,TODAY,'Tom'),'Ich kenne niemanden namens Tom.')
        self.assertEqual(voice.shopping_answer(d,german=False),'There is 1 item on the shopping list: Milch (2 l).')

    def test_spoken_task_matching(self):
        d=household()
        self.assertEqual(voice.find_task(d,TODAY,'den Müll rausbringen')['id'],'r1')
        self.assertEqual(voice.find_task(d,TODAY,'bad')['id'],'r4')
        self.assertIsNone(voice.find_task(d,TODAY,'staubsaugen'))
        self.assertEqual(voice.completed_answer(None,'Fenster'),'Ich habe keine offene Aufgabe „Fenster“ gefunden.')
        self.assertEqual(voice.completed_answer(d['weeks']['2026-12-07'][0],'müll',german=False),'Done: Müll rausbringen for Alex.')

    def test_answers_in_all_languages(self):
        d=household()
        self.assertEqual(voice.meals_answer(d,TODAY,'fr-FR'),"Aujourd'hui : Déjeuner: Nudeln et Dîner: Pizza.")
        self.assertEqual(voice.tasks_answer(d,TODAY,'nl'),'Vandaag nog te doen: Müll rausbringen (Alex) en Zimmer aufräumen (Mia).')
        self.assertEqual(voice.person_answer(d,TODAY,'mia','pl'),'Mia ma jeszcze: Zimmer aufräumen.')
        self.assertEqual(voice.shopping_answer(d,'da'),'Der er 1 vare på indkøbslisten: Milch (2 l).')
        self.assertEqual(voice.shopping_answer({'shopping':[]},'es'),'La lista de la compra está vacía.')
        self.assertEqual(voice.completed_answer(None,'finestre','it'),'Non ho trovato nessuna attività aperta «finestre».')
        self.assertEqual(voice.completed_answer(d['weeks']['2026-12-07'][0],'x','sv'),'Klart: Müll rausbringen av Alex.')
        self.assertEqual(voice.language('ja'),'en')
        for lang in voice.LANGUAGES: self.assertEqual(set(voice.TEXT[lang]),set(voice.TEXT['en']),lang)

    def test_sentences_have_no_punctuation(self):
        for rows in voice.SENTENCES.values():
            for sentence in rows: self.assertNotRegex(sentence,r"[.,!?]")


if __name__=='__main__': unittest.main()


class ConnectedVoiceTests(unittest.TestCase):
    def test_confirm_and_overview_sentences_in_all_languages(self):
        self.assertEqual(set(voice.CONNECTED_TEXT),set(voice.LANGUAGES))
        self.assertIn('alltagshub confirm task',voice.SENTENCES['confirm'])
        self.assertIn('3 open tasks',voice.connected_answer('overview','en',n=3))
