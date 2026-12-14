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
    def test_normalization_and_empty_layout(self):
        self.assertEqual(dashboard.clean_studio({'mobile':[{'id':'tasks','extra':1}]}),
                         {'mobile':[{'id':'tasks','size':'m'}]})
        self.assertEqual(dashboard.clean_studio({'mobile':[]}),{'mobile':[]})
