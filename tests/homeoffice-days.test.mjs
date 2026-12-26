import test from 'node:test';import assert from 'node:assert/strict';
import {canPrefer,homeDays,homeOn,usesHome} from '../custom_components/haushalt_planer/static/homeoffice-days.js';
test('a week that was entered wins over the usual days, also when nobody is at home in it',()=>{
 const x={homeoffice:[1,3],homeoffice_weeks:{'2027-01-18':[4],'2027-01-25':[]}};
 assert.deepEqual([homeDays(x,'2027-01-11'),homeDays(x,'2027-01-18'),homeDays(x,'2027-01-25')],[[1,3],[4],[]]);
 assert.deepEqual(['2027-01-12','2027-01-19','2027-01-22','2027-01-26','2027-01-17'].map(d=>homeOn(x,d)),[true,false,true,false,false]);assert.equal(homeOn(undefined,'2027-01-12'),false);
});
test('with a new choice every week nothing is assumed, and the usual days are kept for later',()=>{
 const x={homeoffice_mode:'weekly',homeoffice:[1],homeoffice_weeks:{'2026-12-28':[4,6]}};
 assert.deepEqual([homeDays(x,'2027-01-11'),homeOn(x,'2027-01-12'),homeOn(x,'2027-01-01'),homeOn(x,'2027-01-03')],[[],false,true,true]);
});
test('who takes part and which tasks can go to whoever is at home',()=>{
 assert.deepEqual([{},{homeoffice:[]},{homeoffice:[2]},{homeoffice_mode:'weekly'},{homeoffice_weeks:{'2027-01-11':[]}}].map(usesHome),[false,false,true,true,true]);
 assert.deepEqual([{},{planned:false},{allocation:'pool'},{assignment_kind:'device',minutes:0},{assignment_kind:'device',minutes:5}].map(canPrefer),[true,false,false,false,true]);
});
