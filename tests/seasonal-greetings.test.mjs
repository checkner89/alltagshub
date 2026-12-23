import test from 'node:test';
import assert from 'node:assert/strict';
import {easterSunday,seasonalGreeting} from '../custom_components/haushalt_planer/static/seasonal-greetings.js';
import {compile} from '../custom_components/haushalt_planer/static/i18n.js';

const de=day=>seasonalGreeting(day,a=>a),en=day=>seasonalGreeting(day,(a,b)=>b);
test('Easter falls on the right Sunday',()=>{
 for(const day of ['2024-03-31','2025-04-20','2026-04-05','2027-03-28','2028-04-16','2038-04-25','2285-03-22'])assert.equal(easterSunday(Number(day.slice(0,4))),day);
});
test('every special day has its greeting, all other days none',()=>{
 const days={'2027-01-01':'Frohes neues Jahr','2026-02-14':'Schönen Valentinstag','2026-04-05':'Frohe Ostern','2026-04-06':'Frohe Ostern','2026-05-24':'Frohe Pfingsten','2026-05-25':'Frohe Pfingsten','2026-10-31':'Fröhliches Halloween','2026-11-29':'Schönen 1. Advent','2026-12-06':'Schönen Nikolaustag','2026-12-13':'Schönen 3. Advent','2026-12-20':'Schönen 4. Advent','2026-12-24':'Frohe Weihnachten','2026-12-25':'Frohe Weihnachten','2026-12-26':'Frohe Weihnachten','2026-12-31':'Guten Rutsch'};
 for(let d=new Date('2026-01-02T12:00:00Z');d<new Date('2027-01-02T12:00:00Z');d.setUTCDate(d.getUTCDate()+1)){const day=d.toISOString().slice(0,10);assert.equal(de(day),days[day]||'',day)}
 // Christmas Day on a Sunday, and Christmas Eve as the fourth Sunday of Advent.
 assert.equal(de('2022-12-18'),'Schönen 4. Advent');assert.equal(de('2022-11-27'),'Schönen 1. Advent');
 assert.equal(de('2023-12-24'),'Frohe Weihnachten');assert.equal(de('2023-12-03'),'Schönen 1. Advent');assert.equal(de('2023-12-10'),'Schönen 2. Advent');
 for(const bad of ['',undefined,'today'])assert.equal(de(bad),'');
});
test('all languages know every greeting and keep the name',async()=>{
 const days=['2027-01-01','2026-02-14','2026-04-05','2026-05-24','2026-10-31','2026-11-29','2026-12-06','2023-12-10','2026-12-13','2026-12-20','2026-12-24','2026-12-31'];
 for(const lang of ['fr','nl','pl','da','es','it','sv']){
  const d=compile((await import(`../custom_components/haushalt_planer/static/i18n-${lang}.js`)).default);
  for(const day of days){const text=d.translate(en(day)+', Easter May');assert.ok(text&&text.endsWith(', Easter May'),lang+' '+text);assert.ok(!text.startsWith(en(day)),lang+' '+text)}
 }
 assert.equal(compile((await import('../custom_components/haushalt_planer/static/i18n-fr.js')).default).translate('Merry Christmas, Alex'),'Joyeux Noël, Alex');
});
