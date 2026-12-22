"""Prevent a release with mismatched frontend, backend or documentation versions."""
import json,re,unittest
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
PACKAGE=ROOT/'custom_components'/'haushalt_planer'

class ReleaseContractTests(unittest.TestCase):
    def test_release_versions_agree(self):
        version=json.loads((PACKAGE/'manifest.json').read_text(encoding='utf-8'))['version']
        self.assertRegex(version,r'^\d+\.\d+\.\d+$')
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
        self.assertIn('Version-'+version+'-',(ROOT/'README.md').read_text(encoding='utf-8'))
        self.assertIn('Version-'+version+'-',(ROOT/'README.de.md').read_text(encoding='utf-8'))
        self.assertIn('## '+version,(ROOT/'CHANGELOG.md').read_text(encoding='utf-8').splitlines())
        self.assertIn('## '+version,(ROOT/'CHANGELOG.de.md').read_text(encoding='utf-8').splitlines())
        self.assertTrue((ROOT/'CHANGELOG.md').read_text(encoding='utf-8').startswith('# Changelog'))

    def test_all_versioned_frontend_imports_match_manifest(self):
        version=json.loads((PACKAGE/'manifest.json').read_text(encoding='utf-8'))['version']
        for path in (PACKAGE/'static').glob('*.js'):
            for found in re.findall(r"['\"]\./[^'\"]+\.js\?v=(\d+\.\d+\.\d+)['\"]",path.read_text(encoding='utf-8')):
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

    def android(self,name):
        return (ROOT/'android-connect/app/src/main/java/org/alltagshub/connect'/name).read_text(encoding='utf-8')

    def test_android_connects_only_encrypted_and_never_leaves_a_backup(self):
        manifest=(ROOT/'android-connect/app/src/main/AndroidManifest.xml').read_text(encoding='utf-8')
        from xml.etree import ElementTree as ET
        tree=ET.fromstring(manifest)
        ns='{http://schemas.android.com/apk/res/android}'
        # No link of another app or website can open a page inside the app.
        self.assertFalse(any(x.get(ns+'name')=='android.intent.action.VIEW'
                            for x in tree.findall('./application/activity/intent-filter/action')))
        self.assertIn('android:allowBackup="false"',manifest)
        self.assertIn('android:dataExtractionRules="@xml/data_extraction_rules"',manifest)
        self.assertIn('android:usesCleartextTraffic="false"',manifest)
        self.assertNotIn('networkSecurityConfig',manifest)
        self.assertEqual({x.get(ns+'name') for x in tree.findall('./application/activity') if x.get(ns+'exported')!='false'},
                         {'.MainActivity','.ShareDraftActivity'})
        job=next(x for x in tree.findall('./application/service') if x.get(ns+'name')=='.SyncJob')
        self.assertEqual((job.get(ns+'exported'),job.get(ns+'permission')),('false','android.permission.BIND_JOB_SERVICE'))
        self.assertIn('if (!"https".equalsIgnoreCase(value.getScheme())',self.android('Endpoint.java'))
        auth=self.android('HaAuth.java')
        self.assertIn('followRedirects(false).followSslRedirects(false)',auth)
        source='\n'.join(p.read_text(encoding='utf-8') for p in (ROOT/'android-connect/app/src/main/java').rglob('*.java'))
        for token in ('TrustManager','HostnameVerifier','hostnameVerifier','sslSocketFactory','handler.proceed','addJavascriptInterface','setWebContentsDebuggingEnabled',
                      'setAllowUniversalAccessFromFileURLs','MIXED_CONTENT_ALWAYS_ALLOW','import android.util.Log','System.out','printStackTrace'):
            self.assertNotIn(token,source)

    def test_android_sign_in_keeps_password_code_and_session_apart(self):
        sign=self.android('SignInActivity.java')
        for token in ('new OAuthAttempt(','attempt.authorizeUrl()','Endpoint.client(target)','Endpoint.callback(target)','FLAG_SECURE','attempt.cancel()'):
            self.assertIn(token,sign)
        # The page where people type their password gets no way into the app.
        for token in ('addWebMessageListener','addDocumentStartJavaScript','evaluateJavascript'):
            self.assertNotIn(token,sign)
        self.assertIn('code_challenge_method=S256',self.android('OAuthAttempt.java'))
        store=self.android('LocalFiles.java')
        for token in ('getNoBackupFilesDir()','vault.seal(','vault.open(','vault.clear()'):
            self.assertIn(token,store)
        vault=self.android('CredentialVault.java')
        for token in ('AES/GCM/NoPadding','AndroidKeyStore','deleteEntry(ALIAS)'):
            self.assertIn(token,vault)
        household=self.android('Household.java')
        saved=household.split('store.write(SESSION',1)[1].split(';',1)[0]
        self.assertNotIn('access',saved)
        self.assertIn('auth.revoke(revoke)',household)
        # Plain settings hold choices only.
        prefs=self.android('AppPrefs.java')
        self.assertEqual(set(re.findall(r'put(?:String|Int|Boolean)\("([a-z_]+)"',prefs)),{'start','everyone','overview','overview_shown'})
        allowed={'AppPrefs.java','LocalReminder.java'}
        folder=ROOT/'android-connect/app/src/main/java/org/alltagshub/connect'
        self.assertEqual({p.name for p in folder.glob('*.java') if 'getSharedPreferences' in p.read_text(encoding='utf-8')},allowed)

    def test_android_full_view_only_trusts_alltagshub_on_the_own_server(self):
        panel=self.android('PanelScreen.java')
        self.assertEqual(panel.count('addWebMessageListener(web,'),1)
        self.assertIn('if(main&&view==web&&Endpoint.same(server,source.toString())&&Endpoint.isApp(server,view.getUrl()))',panel)
        self.assertIn('Collections.singleton(server.toASCIIString())',panel)
        # The session goes to the page that asked for it and to nobody else. No script is ever built from text.
        self.assertNotIn('evaluateJavascript(',panel)
        self.assertEqual(panel.count('page.postMessage('),1)
        self.assertIn('if(page!=null&&web!=null&&Endpoint.isApp(server,web.getUrl()))page.postMessage(message)',panel)
        for token in ('setAllowFileAccess(false)','setAllowContentAccess(false)','MIXED_CONTENT_NEVER_ALLOW','handler.cancel()','RESOURCE_VIDEO_CAPTURE'):
            self.assertIn(token,panel)
        link=self.android('BrowserLink.java')
        self.assertIn('asList("https","http","mailto","tel").contains(scheme)',link)

    def test_android_app_is_alltagshub_and_never_leads_to_home_assistant(self):
        from xml.etree import ElementTree as ET
        panel=self.android('PanelScreen.java')
        # The only page the app loads, and the only one it lets a link reach.
        self.assertEqual(panel.count('web.loadUrl('),1)
        self.assertIn('web.loadUrl(Endpoint.app(server,',panel)
        self.assertIn('if(Endpoint.isApp(server,request.getUrl().toString()))return false;',panel)
        self.assertEqual(panel.count('BrowserLink.open('),1)
        self.assertIn('if(Endpoint.outside(server,address.toString()))BrowserLink.open(',panel)
        java='\n'.join(p.read_text(encoding='utf-8') for p in (ROOT/'android-connect/app/src/main/java').rglob('*.java'))
        self.assertNotIn('"/haushalt_planer',java)
        self.assertNotIn('CustomTabs',java)
        backend=(PACKAGE/'__init__.py').read_text(encoding='utf-8')
        page=re.search(r'String APP = "([^"]+)"',self.android('Endpoint.java')).group(1)
        self.assertIn(f"APP_PAGE='{page}'",backend)
        self.assertIn(f"'{page}'",(PACKAGE/'static/android-route.js').read_text(encoding='utf-8'))
        # Home Assistant is only named where people connect the app once.
        for lang in ('values','values-de'):
            named={x.attrib['name'] for x in ET.parse(ROOT/'android-connect/app/src/main/res'/lang/'strings.xml').getroot() if 'Home Assistant' in ''.join(x.itertext())}
            self.assertEqual(named,{'endpoint_label','sign_in_checking','sign_in_unreachable','sign_in_not_ha'})

    def test_app_page_is_empty_and_only_runs_its_own_scripts(self):
        backend=(PACKAGE/'__init__.py').read_text(encoding='utf-8')
        view=backend.split('class AppPageView',1)[1].split('\nclass ',1)[0]
        for token in ("script-src 'self'","object-src 'none'","base-uri 'none'","frame-ancestors 'none'","'Cache-Control':'no-store'"):
            self.assertIn(token,view)
        page=(PACKAGE/'app-page.html').read_text(encoding='utf-8')
        version=json.loads((PACKAGE/'manifest.json').read_text(encoding='utf-8'))['version']
        self.assertEqual(re.findall(r'<script([^>]*)>(.*?)</script>',page,re.S),[(f' type="module" src="/haushalt_planer_static/app-shell.js?v={version}"','')])
        shell=(PACKAGE/'static/app-shell.js').read_text(encoding='utf-8')
        for token in ('localStorage','sessionStorage','document.cookie','innerHTML','eval('):
            self.assertNotIn(token,shell+(PACKAGE/'static/app-connection.js').read_text(encoding='utf-8'))

    def test_android_beta_version_and_localization(self):
        from xml.etree import ElementTree as ET
        version=json.loads((PACKAGE/'manifest.json').read_text(encoding='utf-8'))['version']
        root=ROOT/'android-connect'/'app'
        gradle=(root/'build.gradle').read_text(encoding='utf-8')
        android_version=re.search(r"versionName '(\d+\.\d+\.\d+)-connect-beta'",gradle)
        self.assertIsNotNone(android_version)
        # Runtime and Android client release identifiers are aligned; protocol compatibility stays separate.
        self.assertEqual(android_version.group(1),version)
        self.assertIn('Android '+android_version.group(1),(ROOT/'android-connect/README.md').read_text(encoding='utf-8'))
        self.assertIn('compileSdk 36',gradle)
        self.assertIn('targetSdk 36',gradle)
        major,minor,patch=map(int,version.split('.'))
        self.assertIn(f'versionCode {major*10000+minor*100+patch}',gradle)
        res=root/'src/main/res'
        en={e.attrib['name'] for e in ET.parse(res/'values/strings.xml').getroot()}
        de={e.attrib['name'] for e in ET.parse(res/'values-de/strings.xml').getroot()}
        self.assertEqual(en,de)
        activity=(root/'src/main/java/org/alltagshub/connect/MainActivity.java').read_text(encoding='utf-8')
        self.assertTrue(set(re.findall(r'(?<!android\.)R\.string\.([a-z_]+)',activity))<=en)
        self.assertNotIn('getSharedPreferences',activity)
        # Every text the code uses exists, and nothing is left over.
        used=set()
        for path in (root/'src/main').rglob('*'):
            if path.suffix in ('.java','.xml') and path.name!='strings.xml':
                text=path.read_text(encoding='utf-8')
                used|=set(re.findall(r'(?<!android\.)R\.(?:string|plurals|array)\.([a-z_]+)',text))|set(re.findall(r'@string/([a-z_]+)',text))
        self.assertEqual(used,en)
        for lang in ('values','values-de'):
            for entry in ET.parse(res/lang/'strings.xml').getroot().iter():
                self.assertNotRegex(entry.text or '',r'[\u2013\u2014]')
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

    def test_native_tools_keep_public_and_local_boundaries(self):
        from xml.etree import ElementTree as ET
        root=ROOT/'android-connect'/'app'/'src'/'main'
        tree=ET.parse(root/'AndroidManifest.xml').getroot()
        ns='{http://schemas.android.com/apk/res/android}'
        self.assertEqual({x.get(ns+'name') for x in tree.findall('uses-permission')},
                         {'android.permission.'+x for x in ('INTERNET','ACCESS_NETWORK_STATE','RECEIVE_BOOT_COMPLETED','POST_NOTIFICATIONS','CAMERA')})
        for name in ('.ReminderReceiver','.QuickAccessWidget','.DayWidget'):
            receiver=next(x for x in tree.findall('./application/receiver') if x.get(ns+'name')==name)
            self.assertEqual(receiver.get(ns+'exported'),'false')
        reminder=(root/'java/org/alltagshub/connect/LocalReminder.java').read_text(encoding='utf-8')
        self.assertIn('setAndAllowWhileIdle',reminder)
        self.assertNotIn('setExact',reminder)
        self.assertIn('FLAG_IMMUTABLE',reminder)
        widget=(root/'java/org/alltagshub/connect/QuickAccessWidget.java').read_text(encoding='utf-8')
        self.assertIn('Endpoint.VIEWS.contains(route)',widget)
        self.assertNotIn('getSharedPreferences',widget)
        for name in ('quick_access_widget_info','day_widget_info'):
            self.assertEqual(ET.parse(root/f'res/xml/{name}.xml').getroot().get(ns+'updatePeriodMillis'),'0')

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
