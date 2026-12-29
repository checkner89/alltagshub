"""The check of the finished release file finds what must not reach a household."""
import importlib.util
import json
import tempfile
import unittest
import zipfile
from pathlib import Path

ROOT=Path(__file__).parents[1]
SOURCE=ROOT/'custom_components'/'haushalt_planer'
spec=importlib.util.spec_from_file_location('check_package',ROOT/'tools'/'check-package.py'); tool=importlib.util.module_from_spec(spec); spec.loader.exec_module(tool)
VERSION=json.loads((SOURCE/'manifest.json').read_text(encoding='utf-8'))['version']


class ReleasePackage(unittest.TestCase):
    def setUp(self):
        self.files={p.relative_to(SOURCE).as_posix():p.read_bytes() for p in SOURCE.rglob('*') if p.is_file() and '__pycache__' not in p.parts and 'static/app/' not in p.relative_to(SOURCE).as_posix()}
        self.expected=set(self.files)
        # Building needs a tool that is not part of these tests, so a small stand-in takes the place of the packed interface.
        self.files['static/app/panel.js']=b'1'; self.files['static/app/files.json']=json.dumps({'version':VERSION,'de':[f'app/panel.js?v={VERSION}'],'en':[f'app/panel.js?v={VERSION}']}).encode()

    def problems(self,**changes):
        files=dict(self.files)
        for name,raw in changes.get('files',{}).items():
            if raw is None: files.pop(name)
            else: files[name]=raw
        with tempfile.TemporaryDirectory() as folder:
            path=Path(folder)/'haushalt_planer.zip'
            with zipfile.ZipFile(path,'w') as z:
                for name,raw in files.items(): z.writestr(name,raw)
            return tool.check(path,self.expected)

    def test_this_version_is_complete(self):
        self.assertEqual(self.problems(),[])

    def test_old_missing_and_mixed_files_are_found(self):
        old=self.problems(files={'caldav_edit.py':b'x=1'}); self.assertEqual(old,['Not part of this version: caldav_edit.py'])
        gone=self.problems(files={'trips.py':None}); self.assertIn('Missing: trips.py',gone); self.assertTrue(any('missing module: trips' in x for x in gone))
        self.assertTrue(any('loads a missing file' in x for x in self.problems(files={'static/access-devices.js':None})))
        stale=self.files['static/panel_de.js'].replace(f'?v={VERSION}'.encode(),b'?v=0.1.0'); self.assertIn('static/panel_de.js still points to version 0.1.0',self.problems(files={'static/panel_de.js':stale}))
        wrong=json.dumps({'version':'0.1.0','de':['app/panel.js?v=0.1.0','app/part-A.js'],'en':[]}).encode(); found=self.problems(files={'static/app/files.json':wrong})
        self.assertTrue(any('belongs to 0.1.0' in x for x in found)); self.assertTrue(any('part-A.js' in x for x in found))
        text=json.loads(self.files['translations/fr.json']); text.pop('config'); self.assertTrue(any('fr.json lacks' in x for x in self.problems(files={'translations/fr.json':json.dumps(text).encode()})))
        self.assertTrue(any('leaves the folder' in x for x in self.problems(files={'../evil.py':b''})))
        self.assertTrue(any('cannot be read' in x for x in self.problems(files={'trips.py':b'def (:'})))


if __name__=='__main__': unittest.main()
