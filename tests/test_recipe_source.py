import sys,types,unittest,json
from pathlib import Path
name='recipe_source_tests_pkg'
p=types.ModuleType(name);p.__path__=[str(Path(__file__).resolve().parents[1]/'custom_components'/'haushalt_planer')]
sys.modules[name]=p
from recipe_source_tests_pkg.recipe_source import clean_url,public_ip,parse_page
from recipe_source_tests_pkg.recipe_library import recipe_page
from recipe_source_tests_pkg.recipes import clean_recipe
class RecipeSourceTests(unittest.TestCase):
    def test_public_only(self):
        for url in ('http://example.com','https://127.0.0.1','https://user@example.com','https://example.com:8443','https://example.com/#test','https://localhost'):
            with self.assertRaises(ValueError): clean_url(url)
        for ip in ('127.0.0.1','10.0.0.1','169.254.169.254','224.0.0.1','192.0.2.1','::1'):
            self.assertFalse(public_ip(ip))
        self.assertTrue(public_ip('8.8.8.8'))
    def test_structured_recipe(self):
        obj={'@graph':[{'@type':'Recipe','name':'Pasta','recipeIngredient':['250 g pasta'],'recipeInstructions':[{'@type':'HowToSection','itemListElement':[{'@type':'HowToStep','text':'Cook &amp; drain'}]}],'recipeCategory':['Dinner'],'totalTime':'PT15M'}]}
        page='<script type="application/ld+json">'+json.dumps(obj)+'</script>'
        r=parse_page(page,'https://example.com/recipe')
        self.assertEqual(r['instructions'],'Cook & drain');self.assertEqual(r['yield'],'');self.assertEqual(r['totalTime'],'15 min');self.assertEqual(r['categories'],['Dinner'])
    def test_category_whole_library(self):
        items=[{'id':str(i),**clean_recipe({'title':f'Recipe {i:03}','categories':['Dinner'] if i==29 else []})} for i in range(30)]
        result=recipe_page(items,None,category='cat:Dinner')
        self.assertEqual(result['total'],1);self.assertEqual(result['items'][0]['id'],'29')
        self.assertEqual(result['uncategorized'],29)
        self.assertEqual(recipe_page(items,None,category='none')['total'],29)
