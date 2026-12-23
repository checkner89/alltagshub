import io,json,unittest,zipfile
from test_planner import planner
from household_test.ingredients import recipe_base
from household_test.recipe_library import import_archive
from household_test.dashboard import clean_studio

def mela(*recipes):
    out=io.BytesIO()
    with zipfile.ZipFile(out,'w') as z:
        for i,r in enumerate(recipes): z.writestr(f'{i}.melarecipe',json.dumps(r))
    return out

PASTA={'id':'mela-1','title':'Tomatennudeln','ingredients':'250 g Nudeln\n400 g Tomaten','instructions':'Kochen.\nServieren.'}

class RecipeImportMatchTests(unittest.TestCase):
    def run_import(self,data,*recipes): return import_archive(data,mela(*recipes),None,False,lambda _:None)

    def test_only_new_recipes_are_added(self):
        data={'recipes':[]}; self.assertEqual(self.run_import(data,PASTA)['added'],1)
        soup={'id':'mela-2','title':'Kürbissuppe','ingredients':'1 Kürbis','instructions':'Pürieren.'}
        report=self.run_import(data,PASTA,soup)
        self.assertEqual((report['added'],report['duplicates']),(1,1))
        self.assertEqual([r['title'] for r in data['recipes']],['Tomatennudeln','Kürbissuppe'])

    def test_same_recipe_with_another_id_is_recognised(self):
        data={'recipes':[]}; self.run_import(data,PASTA)
        spaced={**PASTA,'id':'other','title':'  tomatennudeln ','ingredients':'250 g Nudeln \n\n400 g  Tomaten'}
        report=self.run_import(data,spaced)
        self.assertEqual((report['added'],report['duplicates'],len(data['recipes'])),(0,1,1))
        renamed={**PASTA,'id':'third','title':'Schnelle Nudeln'}
        self.assertEqual(self.run_import(data,renamed)['duplicates'],1)

    def test_same_title_with_other_ingredients_stays(self):
        data={'recipes':[]}; self.run_import(data,PASTA)
        other={**PASTA,'id':'mela-9','ingredients':'500 g Reisnudeln','instructions':'Einweichen.'}
        self.assertEqual(self.run_import(data,other)['added'],1)
        self.assertEqual(len(data['recipes']),2)

    def test_two_copies_inside_one_file_count_once(self):
        data={'recipes':[]}; report=self.run_import(data,PASTA,{**PASTA,'id':'copy'})
        self.assertEqual((report['added'],report['duplicates']),(1,1))

    def test_own_recipe_takes_the_id_and_keeps_its_text(self):
        data={'recipes':[]}; self.run_import(data,PASTA)
        own=data['recipes'][0]; own['mela_id']=own['id']; own['notes']='Mit Basilikum'
        self.run_import(data,PASTA)
        self.assertEqual((own['mela_id'],own['notes'],len(data['recipes'])),('mela-1','Mit Basilikum',1))
        # The next export finds it by its id, even after it was edited here.
        own['title']='Unsere Nudeln'; own['ingredients']='300 g Nudeln'; own['instructions']='Kochen'
        self.assertEqual(self.run_import(data,PASTA)['duplicates'],1)
        self.assertEqual(own['title'],'Unsere Nudeln')

class RecipeBaseTests(unittest.TestCase):
    def test_same_cases_as_the_interface(self):
        with open('tests/fixtures/recipe-yield.json',encoding='utf-8') as f: cases=json.load(f)
        for recipe,expected in cases:
            with self.subTest(recipe=recipe): self.assertEqual(recipe_base(recipe),expected)

if __name__=='__main__': unittest.main()
