"""Local dietary matching, shopping previews and explainable workload advice.

No persistent mutations, inferred medical safety or device control.
"""
from collections import defaultdict
from datetime import date
from fractions import Fraction
import re
import unicodedata
from .planner import effective_people, available_on, closed, monday, eligible_for, home_on, prefers_home, presence_status, preferences, on_vacation, dependency_blockers
from .ingredients import ingredient_report

def normalize(text):
    return " ".join(re.findall(r"\w+", unicodedata.normalize("NFKC", text).casefold()))

def dietary_rules(data, ids):
    if not isinstance(ids,list) or len(ids)>30 or any(not isinstance(i,str) for i in ids):
        raise ValueError("Invalid food profile selection")
    people={p["id"]:p for p in data.get("people",[])}
    if not set(ids)<=people.keys():
        raise ValueError("Unknown food profile")
    rules={k:set() for k in ("avoid","dislike","prefer","style")}
    rules["allergen_codes"]=set()
    for pid in set(ids):
        rules["allergen_codes"].update(people[pid].get("food",{}).get("allergen_codes",[]))
        for key in ("avoid","dislike","prefer","style"):
            value=people[pid].get("food",{}).get(key,"")
            rules[key].update(normalize(v) for v in re.split(r"[,;\n]+",value) if normalize(v))
    return rules

def review_recipe(recipe,rules):
    # Substring match also catches compound words; not a complete allergen database.
    text=normalize(" ".join([recipe.get("title",""),recipe.get("ingredients",""),recipe.get("notes",""),recipe.get("instructions",""),recipe.get("text","")]))
    declaration=recipe.get("allergens") or {}
    codes=set(rules.get("allergen_codes",[]))
    declared=set(declaration.get("contains",[]))|set(declaration.get("may_contain",[]))
    match=bool(codes&declared)
    return {"excluded":match or any(v in text for v in rules["avoid"]),
            "disliked":any(v in text for v in rules["dislike"]),
            "preferred":sum(v in text for v in rules["prefer"]),
            "review":bool(rules["avoid"] or rules["style"] or codes), "allergen_conflict":match, "allergen_review":bool(codes)}

def filtered_recipes(data,ids):
    rules=dietary_rules(data,ids)
    reviews={r["id"]:review_recipe(r,rules) for r in data.get("recipes",[])}
    # Keep known exclusions out of candidate ranking without removing existing meal requirements.
    return reviews

def shopping_preview(data,start,today,suggestions):
    # Suggestions are server-generated, never trusted client meal records.
    rows=[r for r in data.get("meals",[]) if r["date"]>=today.isoformat()]
    rows += [{"id":"draft:"+r["date"],"date":r["date"],"slot":r["slot"],
              "recipe_id":r["recipe_id"],"title":r["title"],"servings":r["servings"]}
             for r in suggestions]
    report=ingredient_report({**data,"meals":rows},start)
    return {"items":[r for r in report["items"] if r["missing"]>0 and not r["unit_conflict"]][:100],
            "total":sum(r["missing"]>0 and not r["unit_conflict"] for r in report["items"]),
            "manual":report["manual_count"]+len(report["missing_recipes"])}

def task_advice(data,today,limit=20,presence=None):
    if type(limit) is not int or not 1<=limit<=30: raise ValueError("Invalid limit")
    rows=data.get("weeks",{}).get(monday(today).isoformat(),[])
    people={p["id"]:p for p in effective_people(data)}
    tasks={t["id"]:t for t in data.get("tasks",[])}
    loads=defaultdict(int)
    daily=defaultdict(int)
    for r in rows:
        if not r.get("skipped"):
            loads[r.get("person","")]+=r["minutes"]
            daily[r.get("person",""),r["date"]]+=r["minutes"]
    budgets=[p["budget"] for p in people.values() if p.get("budget")]
    default=Fraction(sum(budgets),len(budgets)) if budgets else Fraction(1)
    def score(p,minutes): return Fraction(minutes)/(p.get("budget") or default)
    result=[]
    for r in rows:
        t=tasks.get(r["task"],{})
        if closed(r) or not t or dependency_blockers(data,r): continue
        due=date.fromisoformat(r["date"])
        priority=t.get("priority","normal")
        rank=(0 if due<today else 1 if due==today else 2, {"high":0,"normal":1,"low":2}.get(priority,1),due,r["id"])
        choices=[]
        current=people.get(r.get("person"))
        # Never suggest changing completed, historical, manual or fixed assignments.
        if due>=today and not r.get("manual") and t.get('allocation')!='pool' and t.get('assignment_kind')!='device' and (not t.get('fixed') or t.get('substitutes')) and not on_vacation(data,due):
            for pid,p in people.items():
                if pid==r.get('person') or not eligible_for(t,p,due,True): continue
                if due==today and p.get('presence_planning') and presence_status(p,presence)!='home': continue
                if t.get('fixed') and current and eligible_for(t,current,due) and not (due==today and current.get('presence_planning') and presence_status(current,presence)=='away'): continue
                # A task that belongs to somebody at home is not moved away for a fairer sum.
                if prefers_home(t) and current and home_on(current,due) and not home_on(p,due) and available_on(current,due): continue
                after=loads[pid]+r["minutes"]
                if p.get("budget") and after>p["budget"]: continue
                target_score=score(p,after)
                current_unavailable=current and (not available_on(current,due) or due==today and current.get('presence_planning') and presence_status(current,presence)=='away')
                if current and not current_unavailable:
                    before_gap=abs(score(current,loads[current["id"]])-score(p,loads[pid]))
                    after_gap=abs(score(current,loads[current["id"]]-r["minutes"])-target_score)
                    if target_score>=score(current,loads[current["id"]]) or after_gap>=before_gap: continue
                choices.append((target_score,daily[pid,r["date"]],pid,after))
        choice=min(choices,default=None)
        entry={"id":r["id"],"title":r["name"],"date":r["date"],"minutes":r["minutes"],
               "priority":priority,"timing":("overdue" if due<today else "today" if due==today else "upcoming"),
               "current_person":r.get("person_name",""),"suggested":None}
        if choice:
            _,day_load,pid,after=choice
            entry["suggested"]={"id":pid,"name":people[pid]["name"],"before":loads[pid],
                                "after":after,"budget":people[pid].get("budget",0),
                                "day_before":day_load,"day_after":day_load+r["minutes"],
                                "source_before":loads[current["id"]] if current else None,
                                "source_after":loads[current["id"]]-r["minutes"] if current else None,
                                "reason":"substitute" if t.get('fixed') and pid!=t['fixed'] else "presence" if current and due==today and current.get('presence_planning') and presence_status(current,presence)=='away' else "fair"}
        result.append((rank,entry))
    return [entry for _,entry in sorted(result,key=lambda x:x[0])[:limit]]

def fairness_summary(data,today):
    """Separate scheduled and completed effort; do not infer actual work."""
    week=monday(today)
    people={p['id']:{'id':p['id'],'name':p['name'],'budget':p.get('budget',0),'planned':0,'history_planned':0,'history_completed':0,'actual':0,'actual_recorded':0} for p in effective_people(data)}
    from datetime import timedelta
    for key,rows in data['weeks'].items():
        if not (week-timedelta(weeks=4)).isoformat()<=key<=week.isoformat(): continue
        for r in rows:
            member=people.get(r.get('person'))
            if not member or r.get('skipped'): continue
            if key==week.isoformat(): member['planned']+=r['minutes']
            else:
                member['history_planned']+=r['minutes']
                if r.get('done'):
                    member['history_completed']+=r['minutes']
                    if type(r.get('actual_minutes')) is int:
                        member['actual']+=r['actual_minutes'];member['actual_recorded']+=1
    return list(people.values())

def device_signals(data,read_state,allowed):
    result=[]
    for task in data.get("tasks",[]):
        device=task.get("device") or {}
        entity=device.get("entity")
        if not entity or not allowed(entity): continue
        state=read_state(entity)
        status="unavailable" if state in (None,"unknown","unavailable") else "matches" if state==device.get("to") else "other"
        result.append({"title":task["name"],"entity":entity,"status":status})
    return result[:100]
