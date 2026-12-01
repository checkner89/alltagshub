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

    def test_request_contains_only_explicit_text_and_fixed_task(self):
        mode,entity,data=ai.request_data(self.payload)
        self.assertEqual(mode,"recipe")
        self.assertEqual(entity,"ai_task.example")
        self.assertEqual(set(data),{"task_name","entity_id","instructions"})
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
