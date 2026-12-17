from datetime import date
from copy import deepcopy
import unittest
from test_planner import planner
from household_test.intelligent_household import filtered_recipes, shopping_preview, task_advice, device_signals
from household_test.weekly_suggestions import suggest_week

START=date(2026,12,7)
def recipe(rid,ingredients):
    return {"id":rid,"title":rid,"ingredients":ingredients,"yield":"2"}
def person(pid,**kw):
    return {"id":pid,"name":pid,"days":[0,1,2,3,4,5,6],"budget":100,"absences":[],**kw}
def row(rid,day,who,minutes,**kw):
    return {"id":rid,"task":rid,"name":rid,"date":day,"person":who,"person_name":who,"minutes":minutes,"done":False,**kw}
class IntelligentHouseholdTests(unittest.TestCase):
    def test_explicit_diet_selection_and_local_matching(self):
        data={"people":[person("p",food={"avoid":"Erdnüsse; Milch","dislike":"Reis","prefer":"Tomate","style":"vegan"})],
              "recipes":[recipe("A","100 g Erdnüsse"),recipe("B","100 g Reis"),recipe("C","100 g Tomate")],
              "pantry":[{"name":n,"quantity":100,"unit":"g","category":"other"} for n in ("Erdnüsse","Reis","Tomate")]}
        before=deepcopy(data)
        reviews=filtered_recipes(data,["p"])
        self.assertTrue(reviews["A"]["excluded"])
        self.assertTrue(reviews["B"]["disliked"])
        self.assertTrue(reviews["C"]["review"])
        self.assertEqual(reviews["C"]["preferred"],1)
        result=suggest_week(data,START,START,2,reviews=reviews)
        self.assertEqual([r["recipe_id"] for r in result["items"]],["C","B"])
        self.assertEqual(data,before)
        self.assertFalse(filtered_recipes(data,[])["A"]["excluded"])
        with self.assertRaises(ValueError): filtered_recipes(data,["unknown"])
    def test_shopping_preview_is_read_only(self):
        data={"recipes":[recipe("A","200 g Reis\n1 piece Ei")],"pantry":[{"name":"Reis","quantity":100,"unit":"g","category":"other"}],"shopping":[]}
        before=deepcopy(data)
        result=shopping_preview(data,START,START,[{"date":START.isoformat(),"recipe_id":"A","title":"A","slot":"dinner","servings":2}])
        self.assertEqual(result["total"],2)
        self.assertEqual(next(r for r in result["items"] if r["name"]=="Reis")["missing"],100)
        self.assertEqual(data,before)
    def test_task_priority_budget_and_manual_assignments(self):
        data={"people":[person("A"),person("B"),person("C",absences=[{"start":"2026-12-07","end":"2026-12-13"}])],
              "tasks":[{"id":"a","priority":"high"},{"id":"b","priority":"low"},{"id":"c","priority":"normal","fixed":"A"}],
              "weeks":{START.isoformat():[row("a","2026-12-07","A",40),row("b","2026-12-07","A",40,manual=True),row("c","2026-12-08","A",20)]}}
        before=deepcopy(data)
        result=task_advice(data,START)
        self.assertEqual([r["id"] for r in result],["a","b","c"])
        self.assertEqual(result[0]["suggested"]["id"],"B")
        self.assertEqual(result[0]["suggested"]["after"],40)
        self.assertIsNone(result[1]["suggested"])
        self.assertIsNone(result[2]["suggested"])
        self.assertEqual(data,before)
    def test_only_permitted_opt_in_device_state(self):
        data={"tasks":[{"name":"A","device":{"entity":"sensor.a","to":"on"}},{"name":"B","device":{"entity":"sensor.b","to":"on"}}]}
        seen=[]
        def read(entity):
            seen.append(entity)
            return "on"
        self.assertEqual(device_signals(data,read,lambda entity:entity=="sensor.a"),[{"title":"A","entity":"sensor.a","status":"matches"}])
        self.assertEqual(seen,["sensor.a"])

    def test_avoidance_checks_instructions_and_description(self):
        data = {"people": [person("p", food={"avoid": "Erdnuss", "prefer": "Tomate"})],
                "recipes": [{**recipe("A", "100 g Reis"), "instructions": "Erdnussöl verwenden"},
                            {**recipe("B", "100 g Reis"), "text": "Mit Erdnuss servieren"},
                            recipe("C", "100 g Tomate")], "pantry": []}
        reviews = filtered_recipes(data, ["p"])
        self.assertTrue(reviews["A"]["excluded"])
        self.assertTrue(reviews["B"]["excluded"])
        self.assertFalse(reviews["C"]["excluded"])
        result = suggest_week(data, START, START, 2, reviews=reviews, allow_shopping=True)
        self.assertEqual([r["recipe_id"] for r in result["items"]], ["C"])
        self.assertEqual(result["items"][0]["preference_matches"], 1)

    def test_assignment_avoids_worsening_relative_imbalance(self):
        data = {"people": [person("A"), person("B")],
                "tasks": [{"id": "a", "priority": "high"}, {"id": "b"}],
                "weeks": {START.isoformat(): [row("a", START.isoformat(), "A", 60),
                                             row("b", START.isoformat(), "A", 20)]}}
        result = task_advice(data, START)
        suggestion = result[0]["suggested"]
        self.assertEqual((suggestion["source_before"], suggestion["source_after"]), (80, 20))
        self.assertEqual((suggestion["day_before"], suggestion["day_after"]), (0, 60))
        data["weeks"][START.isoformat()].append(row("c", START.isoformat(), "B", 25))
        self.assertIsNone(task_advice(data, START)[0]["suggested"])

    def test_new_meal_impact_is_read_only(self):
        from household_test.ingredients import meal_change_preview
        data={"revision":1,"recipes":[recipe("A","100 g Reis")],"pantry":[],"shopping":[],"meals":[]}
        before=deepcopy(data)
        result=meal_change_preview(data,START,START,{"action":"meal_add","date":START.isoformat(),"slot":"dinner","recipe_id":"A","title":"A","servings":2})
        self.assertIsNone(result["before"])
        self.assertEqual(result["after"]["title"],"A")
        self.assertEqual(result["ingredients"][0]["after"],100)
        self.assertEqual(data,before)

    def test_rotation_pool_and_substitution(self):
        from datetime import timedelta
        people=[person("A",skills=["cleaning"]),person("B",skills=["cleaning"]),person("C",skills=[])]
        base={"id":"rotate","name":"Clean","minutes":20,"count":3,"days":list(range(7)),"fixed":"","allocation":"rotation","required_skills":["Cleaning"]}
        data=planner.initial()
        data["people"],data["tasks"]=planner.clean(people,[base],START)
        rows=planner.generate(data,START)
        self.assertEqual(len(rows),3)
        self.assertEqual({r["person"] for r in rows},{"A","B"})
        self.assertTrue(all(r["assignment_reason"]=="rotation" for r in rows))
        data["weeks"][START.isoformat()]=rows
        next_rows=planner.generate(data,START+timedelta(weeks=1))
        totals={p:sum(r["person"]==p for r in rows+next_rows) for p in ("A","B")}
        self.assertEqual(totals,{"A":3,"B":3})
        data["people"],data["tasks"]=planner.clean(people,[{**base,"allocation":"pool","count":1}],START)
        pooled=planner.generate(data,START)
        self.assertEqual(pooled[0]["person"],"")
        self.assertEqual(pooled[0]["assignment_reason"],"pool")
        data["weeks"]={START.isoformat():pooled}
        with self.assertRaises(ValueError): planner.self_assign(data,pooled[0]["id"],"C",False,START)
        planner.self_assign(data,pooled[0]["id"],"A",False,START)
        self.assertEqual(pooled[0]["person"],"A")
        people[0]["absences"]=[{"start":START.isoformat(),"end":"2026-12-13"}]
        data["people"],data["tasks"]=planner.clean(people,[{**base,"allocation":"fair","fixed":"A","substitutes":["B"],"count":1}],START)
        assigned=planner.generate(data,START)
        self.assertEqual(assigned[0]["person"],"B")
        self.assertEqual(assigned[0]["assignment_reason"],"substitute")
        with self.assertRaises(ValueError): planner.clean(people,[{**base,"allocation":"pool","fixed":"A"}],START)

    def test_presence_advice_only_for_today_and_never_manual(self):
        data={"people":[person("A",entity="person.a",presence_planning=True),person("B",entity="person.b",presence_planning=True)],
              "tasks":[{"id":"a","priority":"high"},{"id":"b"}],
              "weeks":{START.isoformat():[row("a",START.isoformat(),"A",20),row("b",START.isoformat(),"A",20,manual=True)]}}
        before=deepcopy(data)
        result=task_advice(data,START,presence={"person.a":"not_home","person.b":"home"})
        self.assertEqual(result[0]["suggested"]["reason"],"presence")
        self.assertIsNone(result[1]["suggested"])
        self.assertIsNone(task_advice(data,START,presence={"person.a":"not_home","person.b":"unavailable"})[0]["suggested"])
        self.assertEqual(data,before)

    def test_fairness_summary_separates_actual_effort(self):
        from household_test.intelligent_household import fairness_summary
        data={"people":[person("A")],"weeks":{"2026-11-30":[row("old","2026-12-01","A",20,done=True,actual_minutes=30)],START.isoformat():[row("new",START.isoformat(),"A",15)]}}
        result=fairness_summary(data,START)[0]
        self.assertEqual((result["planned"],result["history_planned"],result["history_completed"],result["actual"],result["actual_recorded"]),(15,20,20,30,1))

    def test_dependency_guard_and_cycle_rejection(self):
        from datetime import datetime
        people=[person("A")]
        base={"id":"a","name":"First","minutes":10,"count":1,"days":[0],"fixed":"A"}
        follow={**base,"id":"b","name":"Second","depends_on":["a"]}
        data=planner.initial()
        data["people"],data["tasks"]=planner.clean(people,[base,follow],START)
        planner.ensure(data,START)
        rows=data["weeks"][START.isoformat()]
        a=next(r for r in rows if r["task"]=="a")
        b=next(r for r in rows if r["task"]=="b")
        self.assertEqual(planner.dependency_blockers(data,b),["First"])
        with self.assertRaises(ValueError): planner.complete_checked(data,b,True,datetime(2026,12,7,10))
        self.assertFalse(b["done"])
        planner.complete_checked(data,a,True,datetime(2026,12,7,10))
        self.assertEqual(planner.dependency_blockers(data,b),[])
        planner.complete_checked(data,b,True,datetime(2026,12,7,11))
        self.assertTrue(b["done"])
        with self.assertRaises(ValueError): planner.clean(people,[{**base,"depends_on":["b"]},follow],START)
        with self.assertRaises(ValueError): planner.clean(people,[follow],START)

    def test_event_only_template_is_deduplicated_and_not_scheduled(self):
        from datetime import datetime,timedelta
        people=[person("A")]
        rule={"entity":"binary_sensor.filter","from":"off","to":"on"}
        task={"id":"a","name":"Filter","minutes":10,"count":1,"days":list(range(7)),"fixed":"A","event_only":True,"create_trigger":rule}
        data=planner.initial()
        data["people"],data["tasks"]=planner.clean(people,[task],START)
        planner.ensure(data,START)
        self.assertEqual(data["weeks"][START.isoformat()],[])
        self.assertEqual(planner.device_create(data,rule["entity"],"unknown","on",START),0)
        self.assertEqual(planner.device_create(data,rule["entity"],"off","on",START),1)
        self.assertEqual(planner.device_create(data,rule["entity"],"off","on",START),0)
        row=data["weeks"][START.isoformat()][0]
        self.assertTrue(row["event_created"])
        self.assertEqual(row["person"],"A")
        self.assertEqual(planner.generate(data,START,data["weeks"][START.isoformat()],START),[row])
        tomorrow=START+timedelta(days=1)
        self.assertEqual(planner.device_create(data,rule["entity"],"off","on",tomorrow),0)
        planner.complete_checked(data,row,True,datetime(2026,12,7,11))
        self.assertEqual(planner.device_create(data,rule["entity"],"off","on",START),0)
        self.assertEqual(planner.device_create(data,rule["entity"],"off","on",tomorrow),1)

    def test_escalation_is_opt_in_and_deduplicated(self):
        cfg={"enabled":True,"service":"mobile_app_fixture","escalation_days":2,"escalation_time":"20:00"}
        data=planner.initial()
        data["people"]=[person("A",reminder=cfg)]
        data["weeks"]={"2026-11-30":[row("old","2026-12-04","A",10)]}
        jobs=planner.reminder_jobs(data,START,"20:00")
        self.assertEqual(len(jobs),1)
        self.assertEqual(jobs[0]["key"],"A:escalation")
        self.assertNotIn("old",jobs[0]["message"])
        data["reminder_sent"]={"A:escalation":START.isoformat()}
        self.assertEqual(planner.reminder_jobs(data,START,"20:00"),[])
        data["reminder_sent"]={}
        data["people"][0]["reminder"]={**cfg,"quiet":True,"quiet_start":"19:00","quiet_end":"07:00"}
        self.assertEqual(planner.reminder_jobs(data,START,"20:00"),[])
