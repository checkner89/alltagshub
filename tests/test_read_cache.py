"""Read cache regression checks without Home Assistant runtime."""
import unittest
from copy import deepcopy
from datetime import date,timedelta
from test_planner import planner
from household_test.read_cache import ReadCache
from household_test.snapshot import snapshot

class ReadCacheTests(unittest.TestCase):
    def setUp(self):
        self.today=date(2026,11,30)
        self.data=planner.initial()
        self.data['people'],self.data['tasks']=planner.clean(
            [{'id':'a','name':'A','days':list(range(7))},{'id':'b','name':'B','days':list(range(7))}],
            [{'id':'t','name':'Clean','minutes':20,'count':2,'days':list(range(7)),'fixed':''}],self.today)
        self.data['settings']={'challenges_enabled':True,'password_hash':'test'}
        planner.ensure(self.data,self.today)
        self.cache=ReadCache(2)

    def test_equivalent_and_read_only(self):
        original=deepcopy(self.data)
        state,changed=self.cache.prepare(self.data,self.today)
        self.assertIs(state,self.data); self.assertFalse(changed)
        expected=snapshot(deepcopy(state),self.today,None,True,'a')
        value=self.cache.view(state,self.today,None,'user-a',True,True,'a')
        self.assertEqual(value,expected)
        self.assertIs(self.cache.view(state,self.today,None,'user-a',True,True,'a'),value)
        self.assertEqual(state,original)

    def test_identity_permissions_and_person_isolation(self):
        a=self.cache.view(self.data,self.today,None,'user-a',True,True,'a')
        b=self.cache.view(self.data,self.today,None,'user-b',False,False,'b')
        self.assertIsNot(a,b)
        self.assertEqual(b['self_person'],'b')
        self.assertFalse(b['settings_unlocked'])
        self.assertNotIn('reminder',b['people'][0])
        locked=self.cache.view(self.data,self.today,None,'user-a',True,False,'a')
        self.assertFalse(locked['settings_unlocked'])
        self.assertIsNot(a,locked)
        self.assertEqual(len(self.cache.views),2)
        replacement=deepcopy(self.data)
        replacement['people'][0]['name']='Changed'
        new=self.cache.view(replacement,self.today,None,'user-a',True,True,'a')
        self.assertEqual(new['people'][0]['name'],'Changed')
        self.assertEqual(len(self.cache.views),1)

    def test_rollover_and_failed_save(self):
        future=self.today+timedelta(days=7)
        candidate,changed=self.cache.prepare(self.data,future)
        self.assertTrue(changed)
        self.assertIsNot(candidate,self.data)
        self.assertNotIn(future.isoformat(),self.data['weeks'])
        retry,changed=self.cache.prepare(self.data,future)
        self.assertTrue(changed)
        self.assertEqual(candidate,retry)
        retry['revision']+=1
        self.assertEqual(self.cache.prepare(retry,future),(retry,False))
        v=self.cache.view(retry,future,None,'a',True,True,'a')
        self.assertEqual(v['today'],future.isoformat())
        next_day=future+timedelta(days=1)
        v2=self.cache.view(retry,next_day,None,'a',True,True,'a')
        self.assertEqual(v2['today'],next_day.isoformat())

    def test_invalid_calendar_not_cached(self):
        with self.assertRaises(ValueError):
            self.cache.view(self.data,self.today,'invalid','a',True,True,'a')
        self.assertFalse(self.cache.views)

    def test_calendar_meals_projection_week_and_disabled(self):
        from household_test.meals import change_meals
        change_meals(self.data,{'action':'meal_add','date':self.today.isoformat(),'slot':'dinner','title':'Tonight','servings':2,'note':'Private sample note'},self.today)
        next_week=self.today+timedelta(days=7)
        change_meals(self.data,{'action':'meal_add','date':next_week.isoformat(),'slot':'lunch','title':'Next week','servings':1},self.today)
        original=deepcopy(self.data)
        current=snapshot(self.data,self.today)
        self.assertEqual([x['title'] for x in current['calendar_meals']],['Tonight'])
        self.assertEqual(set(current['calendar_meals'][0]),{'id','date','title','slot'})
        future=snapshot(self.data,self.today,next_week.isoformat())
        self.assertEqual([x['title'] for x in future['calendar_meals']],['Next week'])
        self.assertEqual(original,self.data)
        self.data['settings']['meals_enabled']=False
        self.assertEqual(snapshot(self.data,self.today)['calendar_meals'],[])

    def test_lru_hits_refresh_recency_and_bound_size(self):
        a=self.cache.view(self.data,self.today,None,'a',True,True,'a')
        b=self.cache.view(self.data,self.today,None,'b',False,False,'b')
        self.assertIs(self.cache.view(self.data,self.today,None,'a',True,True,'a'),a)
        self.cache.view(self.data,self.today,None,'c',False,False,'a')
        self.assertEqual(len(self.cache.views),2)
        self.assertIs(self.cache.view(self.data,self.today,None,'a',True,True,'a'),a)
        self.assertIsNot(self.cache.view(self.data,self.today,None,'b',False,False,'b'),b)

    def test_same_account_person_and_week_changes_isolate_projections(self):
        a=self.cache.view(self.data,self.today,None,'account',True,True,'a')
        b=self.cache.view(self.data,self.today,None,'account',True,True,'b')
        self.assertIsNot(a,b)
        self.assertEqual((a['self_person'],b['self_person']),('a','b'))
        week=(self.today+timedelta(days=7)).isoformat()
        next_view=self.cache.view(self.data,self.today,week,'account',True,True,'b')
        self.assertIsNot(next_view,b)
        self.assertEqual(next_view,snapshot(self.data,self.today,week,True,'b'))
        self.assertLessEqual(len(self.cache.views),2)

    def test_account_revocation_discards_only_affected_cached_views(self):
        a=self.cache.view(self.data,self.today,None,'a',True,True,'a')
        b=self.cache.view(self.data,self.today,None,'b',False,False,'b')
        self.cache.invalidate_user('a')
        self.assertEqual(len(self.cache.views),1)
        self.assertIs(self.cache.view(self.data,self.today,None,'b',False,False,'b'),b)
        self.assertIsNot(self.cache.view(self.data,self.today,None,'a',True,True,'a'),a)
        self.cache.invalidate_views()
        self.assertFalse(self.cache.views)
        self.assertIsNone(self.cache.source)
        self.assertIsNone(self.cache.day)

    def test_prepare_drops_obsolete_cached_state_before_next_view(self):
        self.cache.view(self.data,self.today,None,'a',True,True,'a')
        replacement=deepcopy(self.data)
        replacement['people'][0]['name']='Updated'
        self.cache.prepare(replacement,self.today)
        self.assertFalse(self.cache.views)
        self.assertIsNone(self.cache.source)
        v=self.cache.view(replacement,self.today,None,'a',True,True,'a')
        self.assertEqual(v['people'][0]['name'],'Updated')
        self.cache.prepare(replacement,self.today+timedelta(days=7))
        self.assertFalse(self.cache.views)
        self.assertIsNone(self.cache.source)
