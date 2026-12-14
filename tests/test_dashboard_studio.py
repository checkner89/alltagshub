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
    def test_normalization_and_empty_layout(self):
        self.assertEqual(dashboard.clean_studio({'mobile':[{'id':'tasks','extra':1}]}),
                         {'mobile':[{'id':'tasks','size':'m'}]})
        self.assertEqual(dashboard.clean_studio({'mobile':[]}),{'mobile':[]})
