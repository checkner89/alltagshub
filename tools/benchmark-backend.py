"""Repeatable synthetic read benchmark; run from any working directory.

Not a production HA latency measurement. Measures CPU time for the legacy
copy/ensure/snapshot path vs a warmed, unchanged-state cache hit.
"""
import json,sys,types
from copy import deepcopy
from datetime import date,timedelta
from pathlib import Path
from statistics import median
from time import perf_counter

package=types.ModuleType('household_benchmark')
package.__path__=[str(Path(__file__).resolve().parents[1]/'custom_components'/'haushalt_planer')]
sys.modules[package.__name__]=package
from household_benchmark import planner
from household_benchmark.snapshot import snapshot
from household_benchmark.read_cache import ReadCache

def fixture(n,weeks):
    today=date(2026,11,30)
    d=planner.initial()
    d['people'],d['tasks']=planner.clean(
        [{'id':'a','name':'A','days':list(range(7))},{'id':'b','name':'B','days':list(range(7))}],
        [{'id':f't{i}','name':f'Task {i}','description':'Synthetic task description '*4,'minutes':15,'count':2,'days':list(range(7)),'fixed':''} for i in range(n)],today)
    d['settings']={'challenges_enabled':True}
    for offset in range(weeks-1,-1,-1):
        day=today-timedelta(weeks=offset)
        rows=planner.generate(d,day)
        for i,row in enumerate(rows):
            row['done']=i%2==0
        d['weeks'][day.isoformat()]=rows
    return d,today

def measure(fn,n=40):
    times=[]
    for _ in range(n):
        start=perf_counter(); fn(); times.append((perf_counter()-start)*1000)
    return {'p50_ms':round(median(times),4),'p95_ms':round(sorted(times)[int(n*.95)-1],4)}

for label,n,weeks in [('small',8,4),('large',100,12)]:
    data,today=fixture(n,weeks)
    cache=ReadCache()
    def before():
        state=deepcopy(data); planner.ensure(state,today)
        return snapshot(state,today,None,True,'a')
    def after():
        state,_=cache.prepare(data,today)
        return cache.view(state,today,None,'a',True,True,'a')
    expected=before()
    actual=after()
    assert expected==actual
    print(json.dumps({'scenario':label,'tasks':n,'weeks':weeks,'rows':sum(map(len,data['weeks'].values())),'snapshot_bytes':len(json.dumps(actual,ensure_ascii=False).encode()),'legacy':measure(before),'warm_cache':measure(after)},ensure_ascii=False))

# Exercise the supported maximum recipe-library size with synthetic text.
# These are measurements, not fixed timing assertions on shared CI runners.
from household_benchmark.search import search_household
data,today=fixture(8,4)
data['recipes']=[{'id':str(i),'title':f'Küchenrezept {i:04d}','categories':['Abendessen'],'ingredients':'Pasta, Tomaten','text':'Zubereitung für die Familie. '*150} for i in range(2000)]
for query in ('Küchenrezept','Tomaten','nicht-vorhanden'):
    def search():
        return search_household(data,query,today,'recipes')
    result=search()
    total=sum(group['total'] for group in result['groups'])
    assert total==(0 if query=='nicht-vorhanden' else 2000)
    print(json.dumps({'scenario':'recipe_search_2000','query':query,'matches':total,**measure(search,10)},ensure_ascii=False))
