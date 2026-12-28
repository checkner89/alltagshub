import test from 'node:test';
import assert from 'node:assert/strict';
import {receiptSuspects,receiptFarOff} from '../custom_components/haushalt_planer/static/household-tools.js';
const lines=(...cents)=>cents.map(x=>({cents:x}));

test('a misread digit is named together with the price that fits',()=>{
 assert.deepEqual(receiptSuspects(lines(185,1249,350),0,784),[{i:1,fits:249}],'one digit too many');
 assert.deepEqual(receiptSuspects(lines(185,24,350),0,784),[{i:1,fits:249}],'one digit lost');
 assert.deepEqual(receiptSuspects(lines(185,749,350),0,784),[{i:1,fits:249}],'one digit wrong');
 assert.deepEqual(receiptSuspects(lines(199,49),0,448),[],'two prices could be the one');
});
test('nothing is claimed that is not sure',()=>{
 assert.deepEqual(receiptSuspects(lines(199,350),0,549),[],'the sum is right');
 assert.deepEqual(receiptSuspects(lines(500,300),0,1000),[],'a line is missing, no price is to blame');
 assert.deepEqual(receiptSuspects(lines(500,300),0,null),[]);assert.deepEqual(receiptSuspects([],0,500),[]);
});
test('an item never costs more than everything together, unless something was taken off',()=>{
 assert.deepEqual(receiptSuspects(lines(19900,350),0,1200).map(x=>x.i),[0]);assert.deepEqual(receiptSuspects(lines(1500,100),-500,1200),[],'a voucher makes a high price possible');
});
test('the total alone is offered first only when much was misread',()=>{
 assert.deepEqual([[10,230],[199,300],[201,300],[-900,2000],[500,10000]].map(([rest,total])=>receiptFarOff(rest,total)),[false,false,true,true,false]);
});
