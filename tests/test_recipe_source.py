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

class _Resp:
    def __init__(self,status,location=None,body=b'',ctype='text/html'):
        self.status=status; self.headers={'Location':location} if location else {}; self.content_type=ctype; self.content_length=len(body); self._b=body
        class C:
            def __init__(s,b): s.b=b
            async def iter_chunked(s,n):
                yield s.b
        self.content=C(body)
    async def __aenter__(self): return self
    async def __aexit__(self,*a): return False

class _Client:
    def __init__(self,routes): self.routes=routes; self.seen=[]
    def get(self,url,**kw): self.seen.append(url); return self.routes[url]

class RedirectTests(unittest.TestCase):
    def run_get(self,routes,url):
        import asyncio
        client=_Client(routes)
        return asyncio.run(source._get(client,url,'text/html',1000,('text/html',),final=True)),client.seen

    def test_follows_public_https_redirects(self):
        (body,final),seen=self.run_get({'https://share.example.org/r':_Resp(301,'https://www.example.org/recipe#top'),'https://www.example.org/recipe':_Resp(200,body=b'ok')},'https://share.example.org/r')
        self.assertEqual((body,final),(b'ok','https://www.example.org/recipe'))
        self.assertEqual(len(seen),2)

    def test_rejects_unsafe_or_endless_redirects(self):
        with self.assertRaises(ValueError): self.run_get({'https://a.example.org/':_Resp(302,'http://a.example.org/x')},'https://a.example.org/')
        with self.assertRaises(ValueError): self.run_get({'https://a.example.org/':_Resp(302,'https://intranet.local/x')},'https://a.example.org/')
        loop={'https://a.example.org/':_Resp(302,'https://b.example.org/'),'https://b.example.org/':_Resp(302,'https://a.example.org/')}
        with self.assertRaises(ValueError): self.run_get(loop,'https://a.example.org/')

if __name__=='__main__': unittest.main()
