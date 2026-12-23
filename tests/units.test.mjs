import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fuelFormat,fuelSeries,fuelSummary} from '../custom_components/haushalt_planer/static/fuel-chart.js';
import {parseFuelReceipt} from '../custom_components/haushalt_planer/static/vehicles-ui.js';

// The same address as in the app, otherwise the chart would talk to a second copy of the module.
const u=await import('../custom_components/haushalt_planer/static/units.js?v='+JSON.parse(readFileSync(new URL('../custom_components/haushalt_planer/manifest.json',import.meta.url))).version);
const use=(t,system)=>{u.setUnits(system);t.after(()=>u.setUnits('metric'))};

test('the own choice wins, else the units of Home Assistant',()=>{
 assert.equal(u.unitsFor('uk',{unit_system:{length:'km'}}),'uk');
 assert.equal(u.unitsFor('',{unit_system:{length:'mi'},country:'US'}),'us');
 assert.equal(u.unitsFor('',{unit_system:{length:'mi'},country:'GB'}),'uk');
 assert.equal(u.unitsFor('',{unit_system:{length:'km'}}),'metric');
 assert.equal(u.unitsFor('x',undefined),'metric');
});
test('kilometres and litres stay as they are',()=>{
 assert.equal(u.distance(12345),12345);assert.equal(u.storedDistance('12345'),12345);assert.equal(u.quantity(40.123,'l'),40.123);
 assert.equal(u.storedQuantity(40.123,'l'),40.123);assert.equal(u.economy(6.4,'l'),6.4);assert.equal(u.economyUnit('kWh'),'kWh/100 km');
});
for(const system of ['us','uk'])test('opening and saving an entry changes nothing: '+system,t=>{
 use(t,system);
 for(let km=0;km<3000;km++)assert.equal(u.storedDistance(String(u.distance(km)),km),km);
 for(let l=1;l<3000;l++)assert.equal(u.storedQuantity(u.quantity(l/100,'l'),'l',l/100),l/100);
 // What somebody types is what they see again.
 for(let mi=0;mi<200000;mi+=7)assert.equal(u.distance(u.storedDistance(String(mi))),mi);
 for(let g=1;g<3000;g++)assert.equal(u.quantity(u.storedQuantity(g/100,'l'),'l'),g/100);
 assert.equal(u.storedDistance(''),null);
});
test('miles per gallon for both gallons, electric cars by kWh',t=>{
 use(t,'us');assert.equal(u.economy(8,'l').toFixed(1),'29.4');assert.equal(u.economyUnit('l'),'mpg');
 assert.equal(u.economy(18,'kWh').toFixed(2),'3.45');assert.equal(u.economyUnit('kWh'),'mi/kWh');assert.equal(u.economy(0,'l'),null);
 assert.equal(u.interval(15000),10000);assert.equal(u.interval(0),0);assert.equal(u.volumeUnit('l'),'gal');
 u.setUnits('uk');assert.equal(u.economy(8,'l').toFixed(1),'35.3');assert.equal(u.volumeUnit('l'),'l');
});
test('the chart shows gallons, price per gallon and the true average',t=>{
 use(t,'us');
 const car={unit:'l',fuelings:[{date:'2026-11-01',odometer:1000,quantity:37.85411784,price_cents:4000,per_100:8},{date:'2026-12-01',odometer:1500,quantity:37.85411784,price_cents:4200,per_100:4}]},p={getAttribute:()=>'en'};
 const used=fuelSeries(car,'consumption','2026-12-22');
 assert.equal(fuelFormat(p,car,'consumption').value(used[0].value),'29.4 mpg');
 // 8 and 4 litres are 6 on average, which is 39.2 mpg and not the mean of 29.4 and 58.8.
 assert.equal(fuelSummary(car,'consumption',used).toFixed(1),'39.2');
 assert.equal(fuelSeries(car,'price','2026-12-22')[0].value.toFixed(2),'4.00');
 assert.match(fuelFormat(p,car,'price').value(4),/4\.00\/gal$/);
});
test('sensors count in their own unit',()=>{assert.equal(u.sensorKm(1000,'mi'),1609);assert.equal(u.sensorKm(1000.4,'km'),1000)});
test('receipts in gallons and litres fill the shown unit, US dates put the month first',t=>{
 assert.equal(parseFuelReceipt('38 L\n12/11/2026').date,'2026-11-12');assert.equal(parseFuelReceipt('10 gal').quantity,'37.854');
 use(t,'us');
 const read=parseFuelReceipt('Shell\n12/11/2026\n10.250 GAL\nTotal $35.88\nOdometer: 45678');
 assert.deepEqual(read,{station:'Shell',date:'2026-12-11',quantity:'10.250',price:'35.88',odometer:'45678'});
 assert.equal(parseFuelReceipt('37.854 L').quantity,'10');
});
test('the choice names all three systems',()=>{const html=u.unitsField('us',{},(de,en)=>en);assert.match(html,/value="us" selected/);assert.match(html,/>Home Assistant \(km\)</)});
