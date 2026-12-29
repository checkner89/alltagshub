"""Request-local recipe media reuse and large-library filters."""
import unittest
from test_planner import planner
from household_test.recipe_library import recipe_page,recipe_card_previews
from household_test.recipes import clean_recipe

class FakeMedia:
    def __init__(self): self.calls=[]
    def read(self,ref,thumb):
        self.calls.append((ref,thumb))
        if ref.endswith('b'*64): raise OSError('Unavailable')
        return 'preview'

def item(i,ref,category='Lunch'):
    return {'id':str(i),**clean_recipe({'title':f'Recipe {i:03d}','ingredients':'Pasta','categories':[category],'images':[]}), 'images':[ref]}

class RecipeLibraryQualityTests(unittest.TestCase):
    def test_duplicate_and_missing_thumbnails_are_read_once_per_request(self):
        a,b='media:'+'a'*64,'media:'+'b'*64
        items=[item(0,a),item(1,a),item(2,b),item(3,b),item(4,'invalid')]
        media=FakeMedia()
        page=recipe_page(items,media)
        self.assertEqual([x['images'] for x in page['items']],[['preview'],['preview'],[],[],[]])
        self.assertEqual(media.calls,[(a,True),(b,True)])
        media.calls.clear()
        cards=recipe_card_previews(items,media,[str(i) for i in range(5)])
        self.assertEqual([x['image'] for x in cards['items']],['preview','preview','','',''])
        self.assertEqual(media.calls,[(a,True),(b,True)])
        media.calls.clear()
        recipe_page(items,media,thumbnails=False)
        self.assertFalse(media.calls)

    def test_case_accent_equivalent_selected_category_survives_cap(self):
        items=[item(i,'',f'Category {i:03d}') for i in range(110)]
        items.append(item(111,'','Überraschung'))
        result=recipe_page(items,None,category='UBERRASCHUNG',thumbnails=False)
        self.assertEqual(result['total'],1)
        self.assertEqual(len(result['categories']),100)
        self.assertIn('Überraschung',result['categories'])
        self.assertEqual(result['items'][0]['id'],'111')
        self.assertEqual(recipe_page(items,None,query='Pasta',thumbnails=False)['total'],111)

    def test_season_is_kept_everywhere_and_sorts_before_the_page_is_cut(self):
        import json
        from household_test.recipe_library import save_recipe
        for wrong in ([0],[13],[True],['5'],'5',5,None,[1.0]):
            with self.assertRaises(ValueError): clean_recipe({'title':'X','season_months':wrong})
        self.assertEqual(clean_recipe({'title':'X','season_months':[6,4,5,4]})['season_months'],[4,5,6]); self.assertNotIn('season_months',clean_recipe({'title':'Kürbissuppe'}))
        items=[item(i,'') for i in range(60)]; items[55]['season_months']=[4,5]; items[0]['season_months']=[10]
        first=recipe_page(items,None,thumbnails=False,day='2027-05-01'); self.assertEqual((first['items'][0]['id'],first['items'][0]['in_season'],first['items'][1]['id'],first['total']),('55',True,'1',60))
        self.assertEqual(recipe_page(items,None,thumbnails=False,page=2,day='2027-05-01')['items'][-1]['id'],'0'); self.assertEqual(recipe_page(items,None,thumbnails=False)['items'][0]['id'],'0')
        with self.assertRaises(ValueError): recipe_page(items,None,thumbnails=False,day='2027-13-01')
        # Edit, clear, an edit from an older screen without the field, export and import again.
        data={'recipes':[]}; save_recipe(data,{'action':'recipe_add','title':'Suppe','ingredients':'1 kg Kürbis','season_months':[10,9]},None); r=data['recipes'][0]; self.assertEqual(r['season_months'],[9,10])
        save_recipe(data,{'action':'recipe_edit','id':r['id'],'title':'Suppe neu','ingredients':'1 kg Kürbis'},None); self.assertEqual(data['recipes'][0]['season_months'],[9,10])
        exported=json.loads(json.dumps(data['recipes'][0]))
        save_recipe(data,{'action':'recipe_edit','id':r['id'],'title':'Suppe neu','ingredients':'1 kg Kürbis','season_months':[]},None); self.assertEqual(data['recipes'][0]['season_months'],[])
        from household_test.recipe_import_formats import document_recipes,map_recipe
        self.assertEqual(clean_recipe(map_recipe(document_recipes(exported)[0]))['season_months'],[9,10])
