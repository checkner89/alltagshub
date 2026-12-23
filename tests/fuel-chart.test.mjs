import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const root=new URL('../custom_components/haushalt_planer/static/',import.meta.url);
let mod;try{mod=await import(new URL('fuel-chart.js',root))}catch{const source=readFileSync(new URL('fuel-chart.js',root),'utf8').replace(/^import .*$/m,"const displayDate=x=>x;");mod=await import('data:text/javascript,'+encodeURIComponent(source))}
const {fuelSeries,chartTicks}=mod;
const fill=(date,odometer,price_cents,quantity,per_100=null)=>({date,odometer,price_cents,quantity,per_100});

test('consumption leaves out fill ups without a value and sorts by date',()=>{
 const v={fuelings:[fill('2026-06-01',2000,8000,40,6.5),fill('2026-05-01',1000,8000,40),fill('2026-07-01',3000,8000,40,7)]};
 assert.deepEqual(fuelSeries(v,'consumption','2026-08-01'),[{at:'2026-06-01',value:6.5},{at:'2026-07-01',value:7}]);
 assert.equal(fuelSeries(v,'price','2026-08-01')[0].value,2);
});
test('a quiet year falls back to the latest entries',()=>{
 const v={fuelings:[fill('2023-01-01',1,100,1,5),fill('2023-02-01',2,100,1,6)]};
 assert.equal(fuelSeries(v,'consumption','2026-08-01').length,2);
});
test('cost shows twelve months with empty ones as zero and hides incomplete months',()=>{
 const v={fueling_count:2,fuelings:[fill('2026-01-05',1,5000,30),fill('2026-01-25',2,2500,15)]},rows=fuelSeries(v,'cost','2026-02-10');
 assert.equal(rows.length,12);assert.equal(rows.at(-1).at,'2026-02');assert.equal(rows.at(-1).value,0);assert.equal(rows.at(-2).value,75);
 assert.deepEqual(fuelSeries({...v,fueling_count:9},'cost','2026-02-10').map(x=>x.at),['2026-02']);
 assert.deepEqual(fuelSeries({},'cost','2026-02-10'),[]);
});
test('the scale uses round steps and covers all values',()=>{
 for(const [low,high] of [[0,83],[5.9,7.4],[1.69,1.82],[0,0],[6,6]]){const ticks=chartTicks(low,high);assert.ok(ticks.length>=2&&ticks.length<=6);assert.ok(ticks[0]<=low&&ticks.at(-1)>=high,JSON.stringify([low,high,ticks]))}
});
