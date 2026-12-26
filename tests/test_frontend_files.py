"""The interface files: small on the way, kept only when the address names this version."""
import gzip
import importlib.util
import tempfile
import unittest
from pathlib import Path

PACKAGE=Path(__file__).resolve().parents[1]/'custom_components'/'haushalt_planer'
spec=importlib.util.spec_from_file_location('ah_frontend_files',PACKAGE/'frontend_files.py')
module=importlib.util.module_from_spec(spec); spec.loader.exec_module(module)

class FrontendFilesTests(unittest.TestCase):
    def folder(self):
        tmp=tempfile.TemporaryDirectory(); self.addCleanup(tmp.cleanup); root=Path(tmp.name)
        (root/'static').mkdir(); (root/'secret.py').write_text('no')
        (root/'static'/'a.js').write_text("import {b} from './b.js?v=1.0.0';\nconst later=()=>import('./c.js?v=1.0.0');\n"+'// text\n'*400)
        (root/'static'/'b.js').write_text('export const b=1;'); (root/'static'/'c.js').write_text('export const c=1;')
        return root/'static',module.FrontendFiles(root/'static','1.0.0')

    def test_compressed_and_identical(self):
        folder,files=self.folder(); entry=files.load('a.js'); raw=(folder/'a.js').read_bytes()
        body,encoding=files.body(entry,'gzip, deflate'); self.assertEqual(encoding,'gzip'); self.assertLess(len(body),len(raw)); self.assertEqual(gzip.decompress(body),raw)
        self.assertEqual(files.body(entry,''),(raw,None)); self.assertEqual(files.body(files.load('b.js'),'gzip'),(b'export const b=1;',None))
        self.assertEqual(entry['type'],'text/javascript')

    def test_only_the_named_version_is_kept(self):
        folder,files=self.folder(); entry=files.load('a.js')
        self.assertIn('immutable',files.headers(entry,'1.0.0')['Cache-Control'])
        for other in (None,'','0.9.0'): self.assertEqual(files.headers(entry,other)['Cache-Control'],'no-cache')
        # An update replaces the files before Home Assistant restarts: the old address must not keep new content.
        (folder/'a.js').write_text('export const a=2;'); changed=files.load('a.js')
        self.assertEqual(files.body(changed,'gzip')[0],b'export const a=2;'); self.assertNotEqual(changed['etag'],entry['etag'])
        self.assertEqual(files.headers(changed,'1.0.0')['Cache-Control'],'no-cache')

    def test_nothing_outside_the_folder(self):
        _,files=self.folder()
        self.assertEqual(set(files.files),{'a.js','b.js','c.js'})
        for name in ('../secret.py','/etc/passwd','a.js/../../secret.py',''): self.assertNotIn(name,files.files)

    def test_preload_names_what_is_needed_at_once(self):
        _,files=self.folder(); self.assertEqual(files.imports('a.js','missing.js'),['a.js','b.js'])
        real=module.FrontendFiles(PACKAGE/'static','0'); names=real.imports('panel.js','panel-parts.js','panel_de.js')
        self.assertIn('design-rules.js',names); self.assertNotIn('panel_en.js',names)
        # Pages and lists that the first screen does not need come later.
        for later in ('timetable-ui.js','pets-ui.js','homeoffice-ui.js','grocery-catalog-off.js'): self.assertIn(later,real.files); self.assertNotIn(later,names)
        self.assertEqual(len(names),len(set(names)))

    def test_start_file_names_all_files_of_the_first_page(self):
        import json,re
        real=module.FrontendFiles(PACKAGE/'static','9.9.9'); text=real.body(real.load('start.js'),'')[0].decode()
        files=json.loads(re.search(r'FILES=(\{.*?\})',text)[1])
        self.assertEqual(files['de'][:3],['/haushalt_planer_static/panel.js?v=9.9.9','/haushalt_planer_static/panel-parts.js?v=9.9.9','/haushalt_planer_static/panel_de.js?v=9.9.9'])
        self.assertIn('/haushalt_planer_static/panel_en.js?v=9.9.9',files['en']); self.assertNotIn('/haushalt_planer_static/panel_en.js?v=9.9.9',files['de'])
        self.assertTrue(all(x.split('/')[-1].split('?')[0] in real.files for x in files['de']+files['en']))

if __name__=='__main__': unittest.main()
