import unittest
from test_planner import package
from household_test import dashboard

class DashboardStudioTests(unittest.TestCase):
    def test_roundtrip_and_account_isolation(self):
        layout=dashboard.default_layout()
        layout['studio']={'desktop':[{'id':'family','size':'xl'},{'id':'tasks','size':'s'}],
                          'mobile':[{'id':'tasks','size':'m'}],'tablet':[]}
        clean=dashboard.clean_layout(layout,[])
        self.assertEqual(clean['studio'],layout['studio'])
        self.assertEqual(dashboard.user_layout({'a':clean},'a',[]),clean)
        self.assertNotIn('studio',dashboard.user_layout({'a':clean},'b',[]))
        self.assertNotIn('studio',dashboard.clean_layout(dashboard.default_layout(),[]))
    def test_widgets_for_medicines_lists_cycle_and_more_areas(self):
        ids=('medicine','cycle','todos','reminders','approvals','balance','meal-week','recipe-idea','rooms','inventory','vehicles')
        self.assertEqual([x['id'] for x in dashboard.clean_studio({'desktop':[{'id':x,'size':'m'} for x in ids]})['desktop']],list(ids))
        # One widget per list, so to-dos can be added more than once.
        two=[{'id':'todos','size':'m','settings':{'list':'abc','limit':dashboard.STUDIO_LIMITS[0]}},{'id':'todos','size':'s','key':'todos-2'}]
        self.assertEqual(dashboard.clean_studio({'mobile':two})['mobile'],two)
        for bad in ({'list':3},{'list':'x'*65},{'person':'p'}):
            with self.assertRaises(ValueError): dashboard.clean_studio({'mobile':[{'id':'todos','size':'m','settings':bad}]})
        # Cycle shows the diary of whoever is signed in and offers nothing to choose.
        with self.assertRaises(ValueError): dashboard.clean_studio({'mobile':[{'id':'cycle','size':'m','settings':{'person':'p'}}]})

    def test_every_widget_that_can_repeat_is_accepted_by_the_server(self):
        import pathlib,re
        source=(pathlib.Path(dashboard.__file__).parent/'static'/'dashboard-studio.js').read_text(encoding='utf-8')
        repeat=set(re.findall(r"^ '?([a-z-]+)'?:\{group:[^\n]*?multi:true",source,re.M))-{'section'}
        self.assertIn('todos',repeat); self.assertEqual(repeat,set(dashboard.STUDIO_MULTI))

    def test_invalid_layouts(self):
        for value in (None, [], {'watch':[]}, {'mobile':None},
                      {'mobile':[{'id':'unknown'}]},
                      {'mobile':[{'id':'tasks','size':'huge'}]},
                      {'mobile':[{'id':'tasks','size':[]}]},
                      {'mobile':[{'id':'tasks'},{'id':'tasks'}]}):
            with self.subTest(value=value), self.assertRaises(ValueError):
                dashboard.clean_studio(value)
    def test_instances_options_and_retired_ids(self):
        value={'desktop':[{'id':'tasks','size':'l','settings':{'person':'all','range':'week','limit':8}},
                          {'id':'tasks','key':'tasks-2','size':'s','settings':{'person':'p1'}},
                          {'id':'today','size':'m'},{'id':'pantry','size':'m'}]}
        clean=dashboard.clean_studio(value)
        self.assertEqual([x.get('key',x['id']) for x in clean['desktop']],['tasks','tasks-2','pantry'])
        self.assertEqual(clean['desktop'][0]['settings'],{'person':'all','range':'week','limit':8})
        for bad in ({'desktop':[{'id':'calendar','key':'calendar-2'}]},
                    {'desktop':[{'id':'tasks','key':'shopping-2'}]},
                    {'desktop':[{'id':'tasks','settings':{'limit':7}}]},
                    {'desktop':[{'id':'tasks','settings':{'limit':True}}]},
                    {'desktop':[{'id':'calendar','settings':{'person':'x'}}]},
                    {'desktop':[{'id':'shopping','size':'m'}]*25}):
            with self.subTest(bad=bad), self.assertRaises(ValueError):
                dashboard.clean_studio(bad)
    def test_new_widgets_and_options(self):
        clean=dashboard.clean_studio({'desktop':[{'id':'weather','size':'s','settings':{'entity':'weather.home'}},{'id':'waste','size':'s','settings':{'entity':'calendar.abfall'}},{'id':'budget','size':'m'},{'id':'notes','size':'m','settings':{'text':'Hallo'}},{'id':'notes','key':'notes-2','size':'s'}]})
        self.assertEqual(len(clean['desktop']),5)
        for bad in ({'desktop':[{'id':'weather','settings':{'entity':'calendar.x'}}]},{'desktop':[{'id':'waste','settings':{'entity':'weather.x'}}]},{'desktop':[{'id':'notes','settings':{'text':'x'*501}}]},{'desktop':[{'id':'budget','key':'budget-2'}]}):
            with self.subTest(bad=bad), self.assertRaises(ValueError):
                dashboard.clean_studio(bad)
    def test_home_assistant_link_widget_183(self):
        clean=dashboard.clean_studio({'kiosk':[{'id':'ha-link','size':'s','settings':{'path':'/lovelace'}},{'id':'ha-link','key':'ha-link-2','size':'m','settings':{'path':'/dashboard-wall/kitchen'}},{'id':'ha-link','key':'ha-link-3','size':'s','settings':{'path':''}}]})
        self.assertEqual([x['settings']['path'] for x in clean['kiosk']],['/lovelace','/dashboard-wall/kitchen',''])
        for path in ('https://example.com','//evil.example','/lovelace?x=1','/a b','javascript:alert(1)','/../config','/A','/a/b/c/d/e'):
            with self.subTest(path=path), self.assertRaises(ValueError):
                dashboard.clean_studio({'kiosk':[{'id':'ha-link','settings':{'path':path}}]})
    def test_normalization_and_empty_layout(self):
        self.assertEqual(dashboard.clean_studio({'mobile':[{'id':'tasks','extra':1}]}),
                         {'mobile':[{'id':'tasks','size':'m'}]})
        self.assertEqual(dashboard.clean_studio({'mobile':[]}),{'mobile':[]})
    def test_page_layouts_and_custom_pages_077(self):
        layout=dashboard.default_layout()
        layout['pages']={'shopping':{'mobile':[{'id':'section','key':'section-ab12','size':'xl','settings':{'hidden':True}},{'id':'notes','key':'notes-2','size':'m','settings':{'text':'Markt'}},{'id':'section','key':'section-cd34','size':'xl'}]}}
        layout['pages']['vehicles']={'desktop':[{'id':'section','key':'section-log','size':'xl','settings':{'hidden':True}}]}
        self.assertEqual(dashboard.clean_layout(layout,[])['pages']['vehicles'],layout['pages']['vehicles'])
        layout['custom_pages']=[{'id':'garten01','title':' Garten ','icon':'sun','studio':{'desktop':[{'id':'tasks','size':'l'},{'id':'weather','size':'s'}]}}]
        clean=dashboard.clean_layout(layout,[])
        self.assertEqual(clean['pages']['shopping']['mobile'][0],{'id':'section','key':'section-ab12','size':'xl','settings':{'hidden':True}})
        self.assertEqual(clean['pages']['shopping']['mobile'][2],{'id':'section','key':'section-cd34','size':'xl'})
        self.assertEqual(clean['custom_pages'][0]['title'],'Garten')
        self.assertEqual(dashboard.user_layout({'a':clean},'a',[]),clean)
        for bad in ({'dashboard':{}},{'shopping':{'mobile':[{'id':'section','key':'other-1'}]}},
                    {'shopping':{'mobile':[{'id':'section','key':'section-a','settings':{'hidden':'yes'}}]}},
                    {'shopping':{'mobile':[{'id':'section','key':'section-a','settings':{'person':'x'}}]}},
                    {'shopping':{'mobile':[{'id':'section','key':'section-a'}]*2}}):
            with self.subTest(bad=bad), self.assertRaises(ValueError):
                dashboard.clean_page_layouts(bad)
        # Sections are only valid on module pages, never on the start page or own pages.
        with self.assertRaises(ValueError): dashboard.clean_studio({'mobile':[{'id':'section','key':'section-a'}]})
        for bad in ('x',[{'id':'AB','title':'x'}],[{'id':'abcd','title':''}],[{'id':'abcd','title':'x'*41}],
                    [{'id':'abcd','title':'x','icon':'rocket'}],[{'id':'abcd','title':'x'},{'id':'abcd','title':'y'}],
                    [{'id':'abcd','title':'x','owner':'me'}],[{'id':'abcd'+str(i),'title':'x'} for i in range(13)]):
            with self.subTest(bad=bad), self.assertRaises(ValueError):
                dashboard.clean_custom_pages(bad)

    def test_optional_ai_brief_widget_roundtrip(self):
        layout=dashboard.default_layout()
        layout['studio']={'mobile':[{'id':'ai-brief','size':'m'}]}
        self.assertEqual(dashboard.clean_layout(layout,[])['studio'],layout['studio'])
        self.assertNotIn('studio',dashboard.default_layout())
