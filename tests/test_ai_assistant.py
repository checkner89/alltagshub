"""AI Task request, strict response and no implicit data transfer."""
import importlib.util
import pathlib
import json
import unittest

spec=importlib.util.spec_from_file_location('ai_assistant',pathlib.Path(__file__).resolve().parents[1]/'custom_components/haushalt_planer/ai_assistant.py')
ai=importlib.util.module_from_spec(spec)
spec.loader.exec_module(ai)

class AIAssistantTests(unittest.TestCase):
    def setUp(self):
        self.payload={"mode":"recipe","entity":"ai_task.example","text":"Pasta for 2","language":"en","consent":True}

    def test_weekly_brief_only_accepts_bounded_aggregate_days(self):
        day={"open_tasks":3,"unassigned":1,"planned_minutes":30,"available_members":2,"preview":0}
        counts={"days":[day]*7,"expiring_lots":1}
        p={**self.payload,"mode":"weekly_brief","text":json.dumps(counts)}
        mode,entity,data=ai.request_data(p)
        self.assertEqual(mode,"weekly_brief")
        for bad in ({**counts,"private_note":"secret"},{"days":[day]*6},{"days":[{**day,"name":"Person"}]*7},{"days":[{**day,"preview":True}]*7}):
            with self.assertRaises(ValueError): ai.request_data({**p,"text":json.dumps(bad)})
        with self.assertRaises(ValueError): ai.request_data({**p,"consent":False})
        row={"title":"Review workload","note":"Consider available members"}
        self.assertEqual(ai.parse_result(mode,{"data":{"items":[row]}}),{"items":[row]})
        with self.assertRaises(ValueError): ai.parse_result(mode,{"data":{"items":[{**row,"action":"write"}]}})

    def test_answers_in_the_interface_language(self):
        for code,name in (("pl","Polish"),("sv","Swedish"),("it","Italian")):
            _,_,data=ai.request_data({**self.payload,"language":code})
            self.assertIn("Respond in "+name+".",data["instructions"])
        _,_,data=ai.request_data({**self.payload,"mode":"meal_recipes"})
        self.assertIn("seasonal",data["instructions"])
        self.assertIn("own recipe",data["instructions"])

    def test_request_contains_only_explicit_text_and_fixed_task(self):
        mode,entity,data=ai.request_data(self.payload)
        self.assertEqual(mode,"recipe")
        self.assertEqual(entity,"ai_task.example")
        self.assertEqual(set(data),{"task_name","entity_id","instructions","structure"})
        self.assertIn(json.dumps(self.payload["text"]),data["instructions"])
        self.assertNotIn("conversation_id",data)
        self.assertNotIn("attachments",data)
        for override in ({"consent":False},{"consent":1},{"entity":"conversation.example"},{"mode":"execute"},{"language":"xx"},{"text":""},{"text":"a"*12001},{"attachments":[]},{"llm_api":"assist"}):
            with self.subTest(override=override),self.assertRaises(ValueError):
                ai.request_data({**self.payload,**override})

    def test_recipe_without_invented_servings_and_extra_fields(self):
        recipe={"title":"Pasta","servings":"","ingredients":"200 g pasta","instructions":"Cook","notes":""}
        self.assertEqual(ai.parse_result("recipe",{"data":json.dumps(recipe)}),recipe)
        self.assertEqual(ai.parse_result("recipe",{"data":"\x60\x60\x60json\n"+json.dumps(recipe)+"\n\x60\x60\x60"}),recipe)
        for value in ({**recipe,"service":"light.turn_on"},{**recipe,"servings":2},{**recipe,"title":""},{**recipe,"ingredients":"a"*12001}):
            with self.assertRaises(ValueError): ai.parse_result("recipe",{"data":json.dumps(value)})

    def test_bounded_suggestions(self):
        for mode,key,row in (("meals","suggestions",{"title":"Soup","note":""}),("shopping","items",{"name":"Rice","quantity":""}),("todos","items",{"title":"Sign letter","note":""})):
            self.assertEqual(ai.parse_result(mode,{"data":json.dumps({key:[row]})}),{key:[row]})
            for value in ({key:[]},{key:[row]*21},{key:[{**row,"action":"write"}]},{key:[None]}):
                with self.assertRaises(ValueError): ai.parse_result(mode,{"data":json.dumps(value)})
        with self.assertRaises(ValueError): ai.parse_result("recipe",{"data":"not JSON"})
        with self.assertRaises(ValueError): ai.parse_result("recipe",{"data":{}})

    def test_connection_check_accepts_only_fixed_text_and_exact_status(self):
        p={**self.payload,"mode":"test","text":ai.TEST_TEXT}
        mode,entity,data=ai.request_data(p)
        self.assertEqual(mode,"test")
        self.assertIn(ai.TEST_TEXT,data["instructions"])
        self.assertEqual(ai.parse_result("test",{"data":'{"status":"ok"}'}),{"status":"ok"})
        for value in ("private text","", "Alltagshub connectivity check extra"):
            with self.assertRaises(ValueError): ai.request_data({**p,"text":value})
        for result in ('{"status":"no"}','{"status":"ok","secret":"data"}','{}'):
            with self.assertRaises(ValueError): ai.parse_result("test",{"data":result})

    def test_structured_meal_response_with_optional_metadata_and_normalization(self):
        mode,entity,data=ai.request_data({**self.payload,"mode":"meal_recipes"})
        self.assertIn("suggestions",data["structure"])
        row={"title":"Pasta","servings":2,"ingredients":["200 g pasta","100 g tomatoes"],"instructions":["Cook pasta","Add tomatoes"]}
        result=ai.parse_result(mode,{"data":{"suggestions":[row]}})["suggestions"][0]
        self.assertEqual(result["servings"],"2")
        self.assertEqual(result["ingredients"],"200 g pasta\n100 g tomatoes")
        self.assertEqual(result["categories"],[])
        self.assertEqual(ai.parse_result("test",{"data":{"status":"ok"}}),{"status":"ok"})
        for bad in ({**row,"instructions":[]},{**row,"servings":True},{**row,"action":"write"},{**row,"ingredients":[{"unsafe":"object"}]}):
            with self.assertRaises(ValueError): ai.parse_result(mode,{"data":{"suggestions":[bad]}})

    def test_complete_generated_meals_and_legacy_compatibility(self):
        row={"title":"Pasta","note":"","servings":"2","ingredients":"200 g pasta","instructions":"Cook pasta","description":"Quick dinner","prep_time":"5 min","cook_time":"10 min","categories":["Pasta"]}
        self.assertEqual(ai.parse_result("meal_recipes",{"data":json.dumps({"suggestions":[row]})}),{"suggestions":[row]})
        for bad in ({**row,"servings":"0"},{**row,"ingredients":""},{**row,"instructions":""},{**row,"categories":["a"]*11},{**row,"link":"https://example.org"}):
            with self.assertRaises(ValueError): ai.parse_result("meal_recipes",{"data":json.dumps({"suggestions":[bad]})})
        self.assertEqual(ai.parse_result("meals",{"data":'{"suggestions":[{"title":"Soup","note":""}]}'}),{"suggestions":[{"title":"Soup","note":""}]})


class AIImageTests(unittest.TestCase):
    def test_explicit_image_request_and_local_url(self):
        p={"mode":"recipe_image","entity":"ai_task.example","text":"Pasta","language":"de","consent":True}
        mode,entity,data=ai.request_data(p)
        self.assertEqual(mode,"recipe_image")
        self.assertIn('"Pasta"',data["instructions"])
        self.assertEqual(ai.parse_result(mode,{"url":"/api/media_source_proxy/local/food.png?authSig=abc","mime_type":"image/png"})["mime_type"],"image/png")
        for url in ("https://example.com/image.png","//example.com/image.png","/api/\\evil","/api/image#fragment"):
            with self.assertRaises(ValueError): ai.parse_result(mode,{"url":url,"mime_type":"image/png"})
        for bad in ({"consent":False},{"text":"a"*161}):
            with self.assertRaises(ValueError): ai.request_data({**p,**bad})


class DailyBriefTests(unittest.TestCase):
    def test_only_aggregate_counts_and_at_most_three_suggestions(self):
        p={"mode":"daily_brief","entity":"ai_task.example","text":'{"open_tasks":2}',"language":"de","consent":True}
        mode,entity,args=ai.request_data(p)
        self.assertEqual(mode,"daily_brief")
        self.assertIn("items",args["structure"])
        for bad in ('{"names":["private"]}','{"open_tasks":true}','{"open_tasks":-1}','[]','{}'):
            with self.assertRaises(ValueError): ai.request_data({**p,"text":bad})
        row={"title":"Plan","note":"Review open tasks"}
        self.assertEqual(ai.parse_result(mode,{"data":{"items":[row]}}),{"items":[row]})
        with self.assertRaises(ValueError): ai.parse_result(mode,{"data":{"items":[row]*4}})
