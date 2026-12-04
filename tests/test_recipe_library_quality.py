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
