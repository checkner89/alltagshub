"""Search regression and bounded normalization tests, no live household data."""
from copy import deepcopy
from datetime import date
import unittest
from unittest.mock import patch
from test_planner import planner
from household_test import search

class SearchPerformanceTests(unittest.TestCase):
    def setUp(self):
        self.today=date(2026,12,4)
        self.data=planner.initial()
        self.body="Zubereitung für die ganze Familie. "*150
        self.data["recipes"]=[
            {"id":f"{i:04d}","title":f"Küchenrezept {i:04d}","categories":["Abendessen"],"text":self.body,"ingredients":"Pasta, Tomaten"}
            for i in reversed(range(2000))
        ]

    def test_title_hits_skip_long_body_normalization(self):
        before=deepcopy(self.data)
        original=search.norm
        with patch.object(search,"norm",wraps=original) as spy:
            result=search.search_household(self.data,"KUCHENREZEPT",self.today,"recipes")
        group=result["groups"][0]
        self.assertEqual(group["total"],2000)
        self.assertEqual([row["id"] for row in group["items"]],[f"{i:04d}" for i in range(12)])
        self.assertEqual(spy.call_count,2001)
        self.assertTrue(all(len(str(call.args[0]))<100 for call in spy.call_args_list))
        self.assertEqual(self.data,before)

    def test_ranking_and_content_fallback_match_legacy_semantics(self):
        self.data["recipes"]=[
            {"id":"d","title":"Andere Pasta","categories":["Küche"],"text":"Tomaten","ingredients":""},
            {"id":"c","title":"Frische Küche Pasta","categories":[],"text":"","ingredients":""},
            {"id":"b","title":"Küche Pasta heute","categories":[],"text":"","ingredients":""},
            {"id":"a","title":"Küche Pasta","categories":[],"text":"","ingredients":""},
            {"id":"e","title":"Nur Gemüse","categories":[],"text":"Küche","ingredients":"Pasta"},
        ]
        for q in ["KUCHE PASTA","pasta","Tomaten","Küche","unbekannt"]:
            query=search.norm(q).strip(); terms=query.split(); matches=[]
            for row in self.data["recipes"]:
                title=row["title"];detail=", ".join(row["categories"]);extra=" ".join([row["text"],row["ingredients"]])
                if not all(t in search.norm(" ".join([title,detail,extra])) for t in terms): continue
                title_key=search.norm(title)
                rank=(0 if title_key==query else 1 if title_key.startswith(query) else 2 if all(t in title_key for t in terms) else 3,title_key,row["id"])
                matches.append((rank,row["id"]))
            expected=[i for _,i in sorted(matches)[:12]]
            groups=search.search_household(self.data,q,self.today,"recipes")["groups"]
            actual=[x["id"] for x in groups[0]["items"]] if groups else []
            self.assertEqual(actual,expected,q)
            self.assertEqual(groups[0]["total"] if groups else 0,len(matches))

class ScaleTests(unittest.TestCase):
    """Roadmap 0.59: a large household (500 tasks, 30 people, 2,000 recipes) stays fast on a server."""
    def test_large_household_snapshot_and_search(self):
        import time
        from household_test.snapshot import snapshot
        today=date(2026,12,4)
        data=planner.initial()
        people=[{'id':f'p{i}','name':f'Person {i}','days':list(range(7)),'budget':600} for i in range(30)]
        tasks=[{'id':f't{i}','name':f'Task {i}','minutes':5+i%60,'count':1+i%3,'days':list(range(7)),'fixed':''} for i in range(500)]
        data['people'],data['tasks']=planner.clean(people,tasks,today)
        data['recipes']=[{"id":f"{i:04d}","title":f"Rezept {i:04d}","categories":["Abendessen"],"ingredients":"200 g Pasta\n2 Tomaten","text":"Kochen."} for i in range(2000)]
        start=time.perf_counter();planner.ensure(data,today);ensure_s=time.perf_counter()-start
        start=time.perf_counter();view=snapshot(data,today);snap_s=time.perf_counter()-start
        start=time.perf_counter();search.search_household(data,"task 4",today,"tasks");search_s=time.perf_counter()-start
        self.assertEqual(len(view['tasks']),500)
        # Generous limits for slow CI machines; a regression to quadratic behaviour fails clearly.
        self.assertLess(ensure_s,5.0);self.assertLess(snap_s,3.0);self.assertLess(search_s,1.0)
