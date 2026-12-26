"""Prevent a release with mismatched frontend, backend or documentation versions."""
import json,re,unittest
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
PACKAGE=ROOT/'custom_components'/'haushalt_planer'

class ReleaseContractTests(unittest.TestCase):
    def test_release_versions_agree(self):
        version=json.loads((PACKAGE/'manifest.json').read_text(encoding='utf-8'))['version']
        self.assertRegex(version,r'^\d+\.\d+\.\d+(?:-beta\.\d+)?$')
        backend=(PACKAGE/'__init__.py').read_text(encoding='utf-8')
        self.assertIn("'version':'"+version+"'",(PACKAGE/'snapshot.py').read_text(encoding='utf-8'))
        self.assertIn("panel.js?v="+version,backend)
        host=(PACKAGE/'static/panel.js').read_text(encoding='utf-8')
        for lang in ('de','en'):
            self.assertIn("panel_"+lang+".js?v="+version,host)
            panel=(PACKAGE/f'static/panel_{lang}.js').read_text(encoding='utf-8')
            self.assertIn("design-system.js?v="+version,panel)
            self.assertIn("${DESIGN_CSS}",panel)
            self.assertIn("Frontend "+version,panel)
            self.assertIn("this.data.version!=='"+version+"'",panel)
        tag=re.search(r"webcomponent_name='([^']+)'",backend).group(1)
        self.assertIn("customElements.define('"+tag+"'",host)
        self.assertIn('Version-'+version.replace('-','--')+'-',(ROOT/'README.md').read_text(encoding='utf-8'))
        self.assertIn('Version-'+version.replace('-','--')+'-',(ROOT/'README.de.md').read_text(encoding='utf-8'))
        self.assertIn('## '+version,(ROOT/'CHANGELOG.md').read_text(encoding='utf-8').splitlines())
        self.assertIn('## '+version,(ROOT/'CHANGELOG.de.md').read_text(encoding='utf-8').splitlines())
        self.assertTrue((ROOT/'CHANGELOG.md').read_text(encoding='utf-8').startswith('# Changelog'))

    def test_all_versioned_frontend_imports_match_manifest(self):
        version=json.loads((PACKAGE/'manifest.json').read_text(encoding='utf-8'))['version']
        for path in (PACKAGE/'static').glob('*.js'):
            for found in re.findall(r"['\"]\./[^'\"]+\.js\?v=(\d+\.\d+\.\d+(?:-beta\.\d+)?)['\"]",path.read_text(encoding='utf-8')):
                self.assertEqual(found,version,path.name)

    def test_all_runtime_local_imports_exist_and_are_cache_versioned(self):
        version=json.loads((PACKAGE/'manifest.json').read_text(encoding='utf-8'))['version']
        static=PACKAGE/'static'
        pattern=re.compile(r"""(?:\bfrom\s*|\bimport\(\s*|\bimport\s*)['"](\./[^'"]+?\.js)(?:\?v=([^'"]+))?['"]""")
        found=0
        for path in static.glob('*.js'):
            for target,cache_version in pattern.findall(path.read_text(encoding='utf-8')):
                with self.subTest(source=path.name,target=target):
                    self.assertTrue((path.parent/target).is_file())
                    self.assertEqual(cache_version,version)
                found+=1
        self.assertGreaterEqual(found,15)

    def test_user_guides_agree_with_manifest(self):
        version=json.loads((PACKAGE/'manifest.json').read_text(encoding='utf-8'))['version']
        for lang in ('de','en'):
            path=ROOT/'docs'/f'USER-GUIDE.{lang}.md'
            content=path.read_text(encoding='utf-8')
            self.assertIn('Version '+version,content)
            self.assertGreaterEqual(len(re.findall(r'^## \d+\.',content,re.M)),14)
            self.assertIn('documentation-assets/assets/screenshots/',content)

    def test_android_prototype_is_not_an_enabled_native_login(self):
        manifest=(ROOT/'android-connect/app/src/main/AndroidManifest.xml').read_text(encoding='utf-8')
        self.assertNotIn('android.permission.INTERNET',manifest)
        from xml.etree import ElementTree as ET
        tree=ET.fromstring(manifest)
        ns='{http://schemas.android.com/apk/res/android}'
        self.assertFalse(any(x.get(ns+'name')=='android.intent.action.VIEW'
                            for x in tree.findall('./application/activity/intent-filter/action')))
        self.assertIn('android:allowBackup="false"',manifest)
        self.assertIn('android:usesCleartextTraffic="false"',manifest)
        activity=(ROOT/'android-connect/app/src/main/java/org/alltagshub/connect/MainActivity.java').read_text(encoding='utf-8')
        self.assertNotIn('new WebView',activity)
        self.assertNotIn('new OAuthAttempt',activity)
        self.assertNotIn('new CredentialVault',activity)

    def test_android_beta_version_and_localization(self):
        from xml.etree import ElementTree as ET
        version=json.loads((PACKAGE/'manifest.json').read_text(encoding='utf-8'))['version']
        root=ROOT/'android-connect'/'app'
        gradle=(root/'build.gradle').read_text(encoding='utf-8')
        android_version=re.search(r"versionName '(\d+\.\d+\.\d+(?:-beta\.\d+)?)-connect-beta'",gradle)
        self.assertIsNotNone(android_version)
        # Runtime and Android client release identifiers are aligned; protocol compatibility stays separate.
        self.assertEqual(android_version.group(1),version)
        self.assertIn('Android '+android_version.group(1),(ROOT/'android-connect/README.md').read_text(encoding='utf-8'))
        self.assertIn('compileSdk 36',gradle)
        self.assertIn('targetSdk 36',gradle)
        major,minor,patch=map(int,version.split('-')[0].split('.'))
        self.assertIn(f'versionCode {major*10000+minor*100+patch}',gradle)
        res=root/'src/main/res'
        en={e.attrib['name'] for e in ET.parse(res/'values/strings.xml').getroot()}
        de={e.attrib['name'] for e in ET.parse(res/'values-de/strings.xml').getroot()}
        self.assertEqual(en,de)
        activity=(root/'src/main/java/org/alltagshub/connect/MainActivity.java').read_text(encoding='utf-8')
        self.assertTrue(set(re.findall(r'(?<!android\.)R\.string\.([a-z_]+)',activity))<=en)
        self.assertNotIn('getSharedPreferences',activity)
        self.assertNotIn('putString(',activity)
        self.assertIn('input.setSaveEnabled(false)',activity)
        workflow=(ROOT/'.github/workflows/android-connect.yml').read_text(encoding='utf-8')
        self.assertIn('apksigner" verify',workflow)
        self.assertIn('connectedDebugAndroidTest',workflow)
        self.assertIn('bundleRelease',workflow)
        self.assertIn('android-connect-development-'+android_version.group(1)+'-debug',workflow)

    def test_android_module_routes_match_both_localizations(self):
        from xml.etree import ElementTree as ET
        root=ROOT/'android-connect'/'app'/'src'/'main'
        java=(root/'java/org/alltagshub/connect/Endpoint.java').read_text(encoding='utf-8')
        routes=re.findall(r'"([a-z-]+)"',java.split('VIEWS =',1)[1].split('));',1)[0])
        js=(PACKAGE/'static/android-route.js').read_text(encoding='utf-8')
        js_routes=re.findall(r"'([a-z-]+)'",js.split('ANDROID_VIEWS=',1)[1].split(']);',1)[0])
        self.assertEqual(routes,js_routes)
        self.assertEqual(len(routes),19)
        self.assertEqual(len(set(routes)),len(routes))
        for lang in ('values','values-de'):
            strings=ET.parse(root/'res'/lang/'strings.xml').getroot()
            self.assertEqual(len(strings.find("string-array[@name='module_names']").findall('item')),len(routes))
        for lang in ('de','en'):
            panel=(PACKAGE/f'static/panel_{lang}.js').read_text(encoding='utf-8')
            groups=panel.split(' navigationGroups(){',1)[1].split(' navigation(demo=',1)[0]
            self.assertEqual(set(re.findall(r"\['([a-z-]+)',(?:tr\(|'Challenges')",groups))-
                             {'home','family','kitchen','household','motivation','admin'},
                             set(routes)-{'family'})
        activity=(root/'java/org/alltagshub/connect/MainActivity.java').read_text(encoding='utf-8')
        self.assertIn('new CustomTabsIntent.Builder()',activity)
        self.assertIn('tab.intent.setPackage(browser)',activity)
        self.assertIn('.setUrlBarHidingEnabled(false)',activity)

    def test_native_tools_keep_public_and_local_boundaries(self):
        from xml.etree import ElementTree as ET
        root=ROOT/'android-connect'/'app'/'src'/'main'
        tree=ET.parse(root/'AndroidManifest.xml').getroot()
        ns='{http://schemas.android.com/apk/res/android}'
        self.assertEqual({x.get(ns+'name') for x in tree.findall('uses-permission')},
                         {'android.permission.POST_NOTIFICATIONS','android.permission.CAMERA'})
        for name in ('.ReminderReceiver','.QuickAccessWidget'):
            receiver=next(x for x in tree.findall('./application/receiver') if x.get(ns+'name')==name)
            self.assertEqual(receiver.get(ns+'exported'),'false')
        reminder=(root/'java/org/alltagshub/connect/LocalReminder.java').read_text(encoding='utf-8')
        self.assertIn('setAndAllowWhileIdle',reminder)
        self.assertNotIn('setExact',reminder)
        self.assertIn('FLAG_IMMUTABLE',reminder)
        widget=(root/'java/org/alltagshub/connect/QuickAccessWidget.java').read_text(encoding='utf-8')
        self.assertIn('Endpoint.VIEWS.contains(route)',widget)
        self.assertNotIn('getSharedPreferences',widget)
        metadata=ET.parse(root/'res/xml/quick_access_widget_info.xml').getroot()
        self.assertEqual(metadata.get(ns+'updatePeriodMillis'),'0')

    def test_native_workspace_security_and_localized_resources(self):
        from xml.etree import ElementTree as ET
        root=ROOT/'android-connect'/'app'/'src'/'main'
        tree=ET.parse(root/'AndroidManifest.xml').getroot()
        ns='{http://schemas.android.com/apk/res/android}'
        activities={x.get(ns+'name'):x for x in tree.findall('./application/activity')}
        self.assertEqual(activities['.NativeToolsActivity'].get(ns+'exported'),'false')
        for name in ('.LiveScanActivity','.CalendarDraftActivity','.ShoppingDraftActivity'):
            self.assertEqual(activities[name].get(ns+'exported'),'false')
        self.assertEqual(activities['.ShareDraftActivity'].get(ns+'exported'),'true')
        self.assertEqual({x.get(ns+'mimeType') for x in activities['.ShareDraftActivity'].findall('./intent-filter/data')},{'text/plain'})
        provider=next(x for x in tree.findall('./application/provider') if x.get(ns+'name')=='.CaptureFileProvider')
        self.assertEqual(provider.get(ns+'exported'),'false')
        self.assertEqual(provider.get(ns+'grantUriPermissions'),'true')
        paths=ET.parse(root/'res/xml/native_capture_paths.xml').getroot()
        self.assertEqual([(x.tag,x.get('path')) for x in paths],[('cache-path','barcode_capture/')])
        src=root/'java/org/alltagshub/connect'
        vault=(src/'DraftVault.java').read_text(encoding='utf-8')
        for token in ('AES/GCM/NoPadding','setUserAuthenticationRequired(true)','getNoBackupFilesDir()','AtomicFile','deleteEntry(ALIAS)'):
            self.assertIn(token,vault)
        native=(src/'NativeToolsActivity.java').read_text(encoding='utf-8')
        for token in ('FLAG_SECURE','draft.setSaveEnabled(false)','ACTION_OPEN_DOCUMENT','ACTION_CREATE_DOCUMENT','ACTION_IMAGE_CAPTURE','createConfirmDeviceCredentialIntent','revokeUriPermission'):
            self.assertIn(token,native)
        for token in ('new WebView','new OAuthAttempt','new CredentialVault','HttpURLConnection','getSharedPreferences'):
            self.assertNotIn(token,native)
        resources={x.attrib['name'] for x in ET.parse(root/'res/values/strings.xml').getroot()}
        for name in ('NativeToolsActivity.java','ShareDraftActivity.java','LocalReminder.java'):
            found=set(re.findall(r'(?<!android\.)R\.string\.([a-z_]+)',(src/name).read_text(encoding='utf-8')))
            self.assertTrue(found<=resources,found-resources)

class BumpToolTests(unittest.TestCase):
    def test_bump_tool_reports_consistent_versions(self):
        import subprocess,sys
        result=subprocess.run([sys.executable,str(ROOT/'tools'/'bump-version.py'),'--check'],capture_output=True,text=True)
        self.assertEqual(result.returncode,0,result.stdout+result.stderr)

    def test_bump_tool_keeps_feature_markers(self):
        import importlib.util
        spec=importlib.util.spec_from_file_location('bump_version',ROOT/'tools'/'bump-version.py');module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module)
        text='Version 1.2.3\nNeu (ab 1.2.3): Beispiel 1.2.3\nnot 11.2.3 or 1.2.34'
        updated,count=module.replace_text(text,'1.2.3','1.2.4',None)
        self.assertEqual(updated,'Version 1.2.4\nNeu (ab 1.2.3): Beispiel 1.2.4\nnot 11.2.3 or 1.2.34')
        self.assertEqual(count,2)
        self.assertEqual(module.version_code('0.81.9'),8109)
        self.assertEqual(module.next_version('0.81.9','minor'),'0.82.0')

    def test_bump_tool_knows_pre_releases(self):
        import importlib.util
        spec=importlib.util.spec_from_file_location('bump_version',ROOT/'tools'/'bump-version.py');module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module)
        self.assertLess(module.order('0.90.5'),module.order('0.91.0-beta.1'))
        self.assertLess(module.order('0.91.0-beta.1'),module.order('0.91.0-beta.2'))
        self.assertLess(module.order('0.91.0-beta.2'),module.order('0.91.0'))
        self.assertEqual(module.next_version('0.90.5','0.91.0-beta.1'),'0.91.0-beta.1')
        self.assertEqual(module.version_code('0.91.0-beta.1'),9100)
        # The number of a beta must not be left behind when the finished version follows.
        updated,_=module.replace_text("import './a.js?v=0.91.0-beta.1'",'0.91.0-beta.1','0.91.0',None)
        self.assertEqual(updated,"import './a.js?v=0.91.0'")
        self.assertEqual(module.shield('0.91.0-beta.1'),'0.91.0--beta.1')
        for wrong in ('0.91.0-beta','0.91.0-beta.0','0.91.0-rc.1','v0.91.0'):
            self.assertIsNone(module.SEMVER.match(wrong),wrong)

    def test_a_beta_never_becomes_the_stable_release(self):
        workflow=(ROOT/'.github'/'workflows'/'quality.yml').read_text(encoding='utf-8')
        self.assertIn('[[ "$version" =~ ^[0-9]+\\.[0-9]+\\.[0-9]+$ ]]',workflow)
