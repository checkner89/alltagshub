import test from 'node:test';
import assert from 'node:assert/strict';
import {seasonOf,lightOf,lights,homeScene,SEASONS} from '../custom_components/haushalt_planer/static/house-scene.js';
import {homeType,homeFits} from '../custom_components/haushalt_planer/static/household-words.js';
import {guesses,reviewPages,reviewSeason,yearScene} from '../custom_components/haushalt_planer/static/year-review.js';

test('the picture follows the seasons and the holidays a household wants',()=>{
 const s=(day,...rest)=>seasonOf(day,...rest).season;
 for(const [day,want] of [['2026-01-02','winter'],['2026-02-28','winter'],['2026-03-01','spring'],['2026-04-03','easter'],['2026-04-06','easter'],['2026-04-07','spring'],['2026-06-01','summer'],['2026-09-01','autumn'],['2026-10-25','halloween'],['2026-11-01','autumn'],['2026-11-28','autumn'],['2026-11-29','advent'],['2026-12-23','advent'],['2026-12-24','christmas'],['2026-12-29','christmas'],['2026-12-30','newyear'],['2027-01-01','newyear']])assert.equal(s(day),want,day);
 for(const day of ['2026-04-05','2026-10-31','2026-12-24','2026-12-31'])assert.ok(['winter','spring','summer','autumn'].includes(s(day,false)),'without holidays '+day);
 assert.deepEqual(['2026-11-29','2026-12-06','2026-12-13','2026-12-20'].map(d=>seasonOf(d).candles),[1,2,3,4]);
 // December 24 can be the fourth Sunday itself, and south of the equator it is summer then.
 assert.equal(seasonOf('2028-12-03').candles,1);assert.equal(seasonOf('2026-12-24',true,true).base,'summer');assert.equal(seasonOf('2026-07-01',true,true).base,'winter');
 for(const bad of ['',undefined,null,'gestern'])assert.equal(seasonOf(bad).season,'summer');
});
test('four windows tell how far the day is, the last one only when everything is done',()=>{
 assert.deepEqual([[0,0],[0,5],[1,9],[4,8],[7,8],[8,8],[1,1],[12,8]].map(([a,b])=>lights(a,b)),[0,0,1,2,3,4,4,4]);
});
test('the light comes from the sun of Home Assistant, or from the clock',()=>{
 const sun=e=>({states:{'sun.sun':{attributes:{elevation:e}}}}),at=h=>new Date(2026,5,1,h);
 assert.deepEqual([30,2,-20].map(e=>lightOf(sun(e),at(12))),['day','gold','night']);assert.deepEqual([12,19,23,3].map(h=>lightOf({},at(h))),['day','gold','night','night']);
 assert.equal(lightOf({states:{'sun.sun':{attributes:{}}}},at(12)),'day');
});
test('every scene is drawn for a house, a flat and without an answer',()=>{
 for(const id of SEASONS)for(const home of ['','house','apartment'])for(const light of ['day','gold','night']){
  const base={winter:'winter',spring:'spring',easter:'spring',summer:'summer',autumn:'autumn',halloween:'autumn',advent:'winter',christmas:'winter',newyear:'winter'}[id],svg=homeScene({season:{base,season:id,candles:id==='advent'?3:0},light,lit:4,home,finale:true});
  assert.doesNotMatch(svg,/undefined|NaN|<script|href=/,id+home+light);assert.equal((svg.match(/<svg/g)||[]).length,(svg.match(/<\/svg>/g)||[]).length);assert.ok((svg.match(/hs-light lit/g)||[]).length>=4,id+home);
 }
 for(const id of ['start','tasks','months','habits','kitchen','shopping','car','care','end'])assert.doesNotMatch(yearScene(id,'apartment',2),/undefined|NaN/,id);
});
test('suggestions fit the home, and without an answer all of them stay',()=>{
 assert.deepEqual([['house',''],['house','house'],['house','apartment'],['apartment','house'],['','apartment']].map(([only,home])=>homeFits(home,only)),[true,true,false,false,true]);assert.equal(homeType({data:{}}),'');
});
test('a guess offers three different numbers and the right one',()=>{
 for(const n of [1,2,3,4,5,7,19,20,53,105,365,1284]){const g=guesses(n);assert.equal(new Set(g).size,3,String(n));assert.ok(g.includes(n)&&g.every(x=>x>0),String(n)+' '+g);assert.deepEqual(g,[...g].sort((a,b)=>a-b))}
 assert.ok(new Set([5,7,19,20,53,105,365].map(n=>guesses(n).indexOf(n))).size>1,'the right one is not always in the same place');
});
const say=de=>de,panel=(people=2,home='')=>({hass:{locale:{language:'de'}},data:{people:Array.from({length:people},(_,i)=>({id:String(i)})),preferences:{home_type:home}},getAttribute:()=>'de'});
test('the look back only tells what happened and never needs a number that is missing',()=>{
 const personal={total:12,months:[0,0,0,0,0,0,0,0,0,0,0,12],detail:[],weekly:0,share:0,best:null,first:'2026-12-01',goals:0,since:'2026-10-05',tasks:[{name:'Bad',count:3}]};
 const pages=reviewPages(panel(1,'apartment'),say,{year:2026,until:'2026-12-20',final:false,ready:true,household:null,personal,kitchen:null,shopping:null,vehicles:null,care:null});
 assert.deepEqual(pages.map(x=>x.id),['start','tasks','habits','end']);assert.equal(pages[0].title,'Bei dir brennt Licht.');assert.match(pages[0].text,/in der Wohnung heller/);assert.match(pages[0].note,/20\. Dezember/);
 assert.equal(pages[1].quiz,null,'no guessing with a handful of tasks');assert.match(pages[2].note,/5\. Oktober/);assert.doesNotMatch(pages.flatMap(x=>[x.title,x.text,x.note,x.more,...(x.facts||[]).flat()]).join(' '),/[{}]|NaN|Invalid/);
 for(const day of ['2026-12-30','2026-12-31'])assert.deepEqual(reviewSeason(day),{year:2026,home:true,stats:true});assert.equal(reviewSeason('2026-12-29').home,false);assert.equal(reviewSeason('2027-01-06').home,true);assert.ok(!reviewSeason('2027-01-07')?.home);assert.ok(!reviewSeason('')?.home);
});
