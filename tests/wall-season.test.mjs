import test from 'node:test';
import assert from 'node:assert/strict';
import {illustration,MOTIFS,SCENE_MS,seasonScene,wallSeason} from '../custom_components/haushalt_planer/static/wall-season.js';

const get=(day,options={})=>wallSeason(day,{enabled:true,...options});
test('the picture of the wall display follows the calendar, up to the edges of every holiday',()=>{
 for(const [day,key] of Object.entries({
  '2026-01-01':'newyear','2026-01-02':'winter','2024-02-29':'winter','2024-03-31':'easter','2024-04-01':'easter',
  '2026-04-04':'spring','2026-04-05':'easter','2026-04-06':'easter','2026-04-07':'spring','2026-06-01':'summer','2026-08-31':'summer',
  '2026-09-01':'autumn','2026-10-31':'halloween','2026-11-01':'autumn','2026-11-28':'autumn','2026-11-29':'advent','2026-12-23':'advent',
  '2026-12-24':'christmas','2026-12-26':'christmas','2026-12-27':'winter','2026-12-31':'newyear','2027-01-01':'newyear','2027-03-28':'easter',
 }))assert.equal(get(day).key,key,day);
 assert.equal(get('2026-12-25',{holidays:false}).key,'winter');
});
test('no picture when it is switched off, on plain displays, behind the lock or for a broken date',()=>{
 for(const options of [{locked:true},{plain:true},{enabled:false}])assert.equal(get('2026-06-01',options),null);
 for(const day of ['2026-02-30','','2026-6-1',null,undefined])assert.equal(get(day),null,String(day));
 assert.equal(get('2026-06-01',{reduce:true}).animate,false);
});
test('every day and night of a year has one of the 18 drawings, and nothing moves at night',()=>{
 const seen=new Set();
 for(let day=0;day<365;day++)for(const night of [true,false]){
  const season=get(new Date(Date.UTC(2026,0,1+day)).toISOString().slice(0,10),{night});
  assert.equal(season.animate,!night);seen.add(season.key+night);
 }
 assert.equal(seen.size,18);assert.equal(MOTIFS.length,9);
 for(const key of MOTIFS)for(const night of [true,false]){
  const svg=illustration(key,night,'x1');assert.match(svg,/viewBox="0 0 760 244"/);assert.match(svg,/aria-hidden="true" focusable="false"/);
  assert.deepEqual([...svg.matchAll(/ id="([^"]+)"/g)].map(x=>x[1]),['x1']);assert.doesNotMatch(svg,/NaN|undefined|https?:(?!\/\/www\.w3\.org)|<script|<image/);
 }
});
const doc={createElement:()=>{const classes=new Set(),props={};return {dataset:{},setAttribute(){},innerHTML:'',classList:{toggle:(name,on)=>on?classes.add(name):classes.delete(name),contains:name=>classes.has(name)},style:{setProperty:(k,v)=>{props[k]=v},removeProperty:k=>{delete props[k]}},props}}};
test('the short movement plays once: redraws continue it, evening, lock and a new start do not repeat it',()=>{
 const s={},winter=get('2026-12-28');
 const first=seasonScene(doc,winter,s,false,1000);assert.ok(first.classList.contains('ah-play'));
 for(const at of [1100,1500,2000,3000,4999]){const again=seasonScene(doc,winter,s,false,at);assert.equal(again,first);assert.ok(again.classList.contains('ah-play'));assert.equal(again.props['--ah-at'],(1000-at)+'ms')}
 assert.equal(seasonScene(doc,winter,s,false,1000+SCENE_MS).classList.contains('ah-play'),false);
 // A real change of the motif may move once more.
 const party=seasonScene(doc,get('2026-12-31'),s,false,9000);assert.notEqual(party,first);assert.ok(party.classList.contains('ah-play'));
 // Hidden page, photo frame, open PIN: over at once, and not again afterwards.
 assert.equal(seasonScene(doc,get('2026-12-31'),s,true,9100).classList.contains('ah-play'),false);assert.equal(seasonScene(doc,get('2026-12-31'),s,false,9200).classList.contains('ah-play'),false);
 const locked={};seasonScene(doc,winter,locked,false,1);assert.equal(seasonScene(doc,null,locked,false,2),null);assert.equal(seasonScene(doc,winter,locked,false,3).classList.contains('ah-play'),false);
 const evening={};seasonScene(doc,get('2026-12-28',{night:true}),evening,false,1);assert.equal(seasonScene(doc,winter,evening,false,5000).classList.contains('ah-play'),false);
});
test('two previews on one page never share an id and stand still',()=>{
 const id=node=>/ id="([^"]+)"/.exec(node.innerHTML)[1],a=seasonScene(doc,get('2026-06-01')),b=seasonScene(doc,get('2026-06-01'));
 assert.notEqual(id(a),id(b));assert.equal(a.classList.contains('ah-play')||b.classList.contains('ah-play'),false);
});
test('the moment after a tick: the day of the household decides, holidays only when wanted',async()=>{
 const {effectKey}=await import('../custom_components/haushalt_planer/static/tick-effects.js'),{cleanDevice}=await import('../custom_components/haushalt_planer/static/device-ui.js');
 const days={'2026-12-23':'advent','2026-12-24':'christmas','2026-12-26':'christmas','2026-12-27':'winter','2026-12-31':'newyear','2027-01-01':'newyear','2027-01-02':'winter','2027-03-28':'easter','2027-03-29':'easter','2027-03-30':'spring','2026-11-28':'autumn','2026-11-29':'advent','2026-10-31':'halloween','2027-07-01':'summer'};
 for(const [day,key] of Object.entries(days))assert.equal(effectKey({tick:'seasonal',tick_days:true},day),key,day);
 for(const [day,key] of [['2026-12-24','winter'],['2027-03-28','spring'],['2026-10-31','autumn']])assert.equal(effectKey({tick:'seasonal',tick_days:false},day),key,day);
 assert.equal(effectKey({tick:'seasonal',tick_days:true},'2027-07-01',true),'winter');assert.equal(effectKey({tick:'seasonal',tick_days:true},'2026-12-24',true),'christmas');
 for(const day of ['','2026-02-30',null,'today'])assert.equal(effectKey({tick:'seasonal',tick_days:true},day),'confetti');
 assert.equal(effectKey({tick:'confetti'},'2026-12-24'),'confetti');
 assert.deepEqual([cleanDevice({}).tick,cleanDevice({tick:'rain'}).tick,cleanDevice({tick:'seasonal'}).tick_days,cleanDevice({tick:'seasonal',tick_days:false}).tick_days],['off','off',true,false]);
});
