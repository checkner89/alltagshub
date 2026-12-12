"""Picture of the schema.org recipe on an imported page."""
import base64
import importlib.util
import io
import pathlib
import unittest

spec=importlib.util.spec_from_file_location('recipe_source',pathlib.Path(__file__).resolve().parents[1]/'custom_components/haushalt_planer/recipe_source.py')
source=importlib.util.module_from_spec(spec)
spec.loader.exec_module(source)

PAGE='<html><script type="application/ld+json">{"@context":"https://schema.org","@graph":[{"@type":"WebPage"},{"@type":"Recipe","name":"Soup","image":[{"@type":"ImageObject","url":"/img/soup.jpg"}]}]}</script></html>'

class RecipeImageTests(unittest.TestCase):
    def test_image_url_from_recipe(self):
        self.assertEqual(source.recipe_image_url(PAGE,'https://example.org/recipes/soup'),'https://example.org/img/soup.jpg')
        self.assertEqual(source.recipe_image_url(PAGE.replace('/img/soup.jpg','http://example.org/a.jpg'),'https://example.org/'),'')
        self.assertEqual(source.recipe_image_url(PAGE.replace('/img/soup.jpg','https://10.0.0.1/a.jpg'),'https://example.org/'),'')
        self.assertEqual(source.recipe_image_url('<html></html>','https://example.org/'),'')
        self.assertEqual(source.recipe_image_url(PAGE.replace('"Recipe"','"Thing"'),'https://example.org/'),'')

    def test_normalize_image_reencodes_as_jpeg(self):
        from PIL import Image
        buf=io.BytesIO(); Image.new('RGBA',(3000,1000),(200,10,10,128)).save(buf,'PNG')
        out=base64.b64decode(source.normalize_image(buf.getvalue()))
        with Image.open(io.BytesIO(out)) as im:
            self.assertEqual(im.format,'JPEG'); self.assertEqual(im.size,(1600,533))
        self.assertEqual(source.normalize_image(b'not an image'),'')

if __name__=='__main__': unittest.main()
