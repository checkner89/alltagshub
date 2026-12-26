// Home Assistant loads this small file with its own start. It fetches Alltagshub at the same time instead of
// afterwards. On other pages only devices that use Alltagshub get a new version, once and in the background.
import {askEarly,download,watchVersion} from './early-data.js?v=0.91.0-beta.11';
const FILES={de:[],en:[]}/* filled in by the server, see frontend_files.py */;
const VERSION='0.91.0-beta.11',KEY='alltagshub-start',win=window;
const read=key=>{try{return JSON.parse(win.localStorage.getItem(key))}catch{return null}};
const used=read(KEY),here=/^\/haushalt_planer(\/|$)/.test(win.location.pathname);
const language=String(read('selectedLanguage')||used?.lang||win.navigator.language).toLowerCase().startsWith('de')?'de':'en';
const keep=version=>{try{win.localStorage.setItem(KEY,JSON.stringify({lang:language,version}))}catch{}};
const connected=run=>win.hassConnection?.then?.(({conn})=>run(conn)).catch(()=>{});
if(here){
 for(const href of FILES[language]){const link=document.createElement('link');link.rel='modulepreload';link.href=href;document.head.append(link)}
 connected(askEarly);
}else if(used&&used.version!==VERSION)win.setTimeout(()=>download(FILES[language]).then(done=>{if(done)keep(VERSION)}).catch(()=>{}),5000);
if(here||used)connected(conn=>watchVersion(conn,VERSION,language,keep));
