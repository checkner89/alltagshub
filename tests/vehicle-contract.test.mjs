import test from 'node:test';
import assert from 'node:assert/strict';
import {allowance,contractView,endAfter,monthsBetween,readings} from '../custom_components/haushalt_planer/static/vehicle-contract.js';

const lease={kind:'lease',start:'2025-01-01',end:'2027-12-31',start_odometer:10,km:15000,km_per:'year',tolerance:2500,extra_cents:12.5,credit_cents:6,rate_cents:29900,remind_days:90,checks:[]};
const car=(over={},rest={})=>({contract:{...lease,...over},fuelings:[],readings:[],...rest});

test('term and months fit together, also at the end of a month',()=>{
 assert.equal(endAfter('2025-03-15',36),'2028-03-14');assert.equal(endAfter('2025-01-01',36),'2027-12-31');assert.equal(endAfter('2025-08-31',6),'2026-02-28');
 for(const [a,n] of [['2025-03-15',36],['2025-01-01',48],['2025-08-31',6],['2024-02-29',12],['2025-01-31',1]])assert.equal(monthsBetween(a,endAfter(a,n)),n,a);
 assert.equal(endAfter('',36),'');assert.equal(endAfter('2025-01-01',0),'');assert.equal(monthsBetween('2025-02-01','2025-01-01'),0);
});
test('the limit per year or for the whole contract',()=>{
 assert.equal(allowance(lease),45000);assert.equal(allowance({...lease,km_per:'total',km:40000}),40000);assert.equal(allowance({...lease,km:null}),null);
 assert.equal(allowance({...lease,start:'2025-03-15',end:'2027-09-14'}),37500,'30 months');
});
test('the forecast follows the pace since the start and charges only what is above the free distance',()=>{
 const view=contractView(car({},{readings:[{date:'2026-07-02',odometer:27010}]}),'2026-07-02');
 assert.equal(view.state,'running');assert.equal(view.driven,27000);assert.equal(view.allowed,Math.round(45000*547/1095));
 assert.equal(view.end,Math.round(27000+27000/547*547));assert.equal(view.over,9000);assert.equal(view.charged,6500);assert.equal(view.extra_cents,81250);assert.equal(view.verdict,'over');
 assert.equal(view.rates_left,17);assert.equal(view.open_cents,17*29900);
 const near=contractView(car({},{readings:[{date:'2026-07-02',odometer:23010}]}),'2026-07-02');assert.equal(near.verdict,'close');assert.equal(near.extra_cents,undefined);
 const less=contractView(car({},{readings:[{date:'2026-07-02',odometer:15010}]}),'2026-07-02');assert.equal(less.over,-15000);assert.equal(less.credit_cents,75000);assert.equal(less.verdict,'ok');
});
test('an old reading is not taken for today, a live sensor is',()=>{
 const v=car({},{readings:[{date:'2025-12-31',odometer:15010}]});
 const old=contractView(v,'2026-12-31');assert.equal(old.on,'2025-12-31');assert.equal(old.stale,true);assert.ok(Math.abs(old.end-45062)<60,'half the year without a number is not a year without driving: '+old.end);
 const live=contractView(v,'2026-12-31',20010);assert.equal(live.on,'2026-12-31');assert.equal(live.stale,false);assert.ok(Math.abs(live.end-30021)<60);
});
test('the first month says nothing yet, and nothing is claimed without a reading',()=>{
 const early=contractView(car({},{readings:[{date:'2025-01-10',odometer:900}]}),'2025-01-10');assert.equal(early.driven,890);assert.equal(early.end,undefined);
 const none=contractView(car(),'2026-01-10');assert.equal(none.driven,undefined);assert.equal(none.limit,45000);
 assert.equal(contractView(car({},{readings:[{date:'2024-12-01',odometer:5}]}),'2026-01-10').driven,undefined,'a reading before the contract does not count');
});
test('recent months on their own',()=>{
 const v=car({},{readings:[{date:'2025-12-31',odometer:15010},{date:'2026-09-01',odometer:21010}],fuelings:[{date:'2026-12-01',odometer:27010}]});
 const view=contractView(v,'2026-12-01');assert.ok(Math.abs(view.recent_month-2007)<5,String(view.recent_month));assert.ok(view.recent_end>view.end);
});
test('before, after, the reminder and a loan without a limit',()=>{
 assert.equal(contractView(car(),'2024-12-01').state,'before');assert.equal(contractView(car(),'2024-12-01').rates_left,36);
 const done=contractView(car({},{readings:[{date:'2027-12-30',odometer:45010}]}),'2028-01-05');assert.equal(done.state,'ended');assert.equal(done.end,45000);assert.equal(done.open_cents,0);
 assert.equal(contractView(car(),'2027-10-02').remind,true);assert.equal(contractView(car(),'2027-10-01').remind,false);assert.equal(contractView(car({checks:['noted']}),'2027-11-02').noted,true);
 const loan=contractView(car({kind:'finance',km:null,start_odometer:null,final_cents:800000}),'2026-01-01');assert.equal(loan.limit,null);assert.equal(loan.rates_left,24);assert.equal(loan.open_cents,24*29900+800000);
 assert.equal(contractView({contract:{kind:'owned'}},'2026-01-01'),null);assert.equal(contractView({},'2026-01-01'),null);
 assert.equal(contractView(car({rate_cents:undefined}),'2026-01-01').open_cents,undefined,'hidden amounts stay hidden');
});
test('readings come from fuel ups, own entries and the sensor',()=>{
 assert.deepEqual(readings({fuelings:[{date:'2026-02-01',odometer:20}],readings:[{date:'2026-01-01',odometer:10},{date:'2027-01-01',odometer:99}],reported_on:'2026-01-15',reported_odometer:15},'2026-02-02',21).map(x=>x.km),[10,15,20,21]);
});
