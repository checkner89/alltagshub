import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const root=new URL('../custom_components/haushalt_planer/static/',import.meta.url);
const file=async name=>(await readFile(new URL(name,root),'utf8'));
const code=(await file('areas.js')).replace(/^import .*$/gm,'const navIconSvg=()=>null;');
const {CLUSTERS,MODULE_INFO,clusterOf,sortGroups}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));

test('every module of the setup has a group, a name and a sentence',async()=>{
 const prefs=[...new Set([...(await file('setup-ui.js')).matchAll(/'([a-z]+)_enabled'/g)].map(x=>x[1]))],keys=CLUSTERS.flatMap(x=>x[3]);
 assert.equal(new Set(keys).size,keys.length);
 const known={gamification:'challenges'};
 for(const key of prefs){const id=known[key]||key;assert.ok(MODULE_INFO[id]?.every(x=>x.length>3),id);assert.ok(keys.includes(id),id)}
});
test('names of groups and modules exist in all languages',async()=>{
 const texts=[...CLUSTERS.map(x=>x[2]),...Object.values(MODULE_INFO).flatMap(x=>[x[1],x[3]]),'switched on','More'];
 for(const list of ['ui','ui2']){const have=new Set((await readFile(new URL('../tools/i18n/'+list+'.tsv',import.meta.url),'utf8')).split('\n').map(x=>x.split('\t')[0]));assert.deepEqual(texts.filter(x=>!have.has(x)),[],list)}
});
test('no text uses a dash as punctuation and German never says Sie',()=>{
 for(const [de,en,a,b] of Object.values(MODULE_INFO)){assert.doesNotMatch([de,en,a,b].join(' '),/[–—]/);assert.doesNotMatch(a,/\bSie\b|\bIhr\b/)}
});
test('sorting keeps every entry, own pages and the administration',()=>{
 const t=(de)=>de,groups=[['home','Alltag','x',[['search','Suche'],['dashboard','Heute'],['somewhere','Neu']]],['family','WG','y',[['trips','Reisen'],['booking','Reservieren'],['family','Familie']]],['mine','Meine Seiten','z',[['mypage:1','A']]],['admin','Verwaltung','z',[['edit-general','Einstellungen']]]];
 const out=sortGroups(groups,t);assert.deepEqual(out.map(x=>x[0]),['home','family','away','living','mine','admin']);
 assert.deepEqual(out[0][3].map(x=>x[0]),['dashboard','search','somewhere']);assert.equal(out[1][1],'WG');
 assert.deepEqual(out.flatMap(x=>x[3].map(y=>y[0])).sort(),groups.flatMap(x=>x[3].map(y=>y[0])).sort());
 assert.equal(clusterOf('vitals')[0],'health');
});
