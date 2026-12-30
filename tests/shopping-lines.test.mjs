import test from 'node:test';
import assert from 'node:assert/strict';
import {itemLine,itemLines} from '../custom_components/haushalt_planer/static/shopping-compact.js';

test('a line gives name and amount, however it was written',()=>{
 for(const [line,name,quantity] of [
  ['Milk 2 l','Milk','2 l'],['Milch 1,5 l','Milch','1,5 l'],['Eggs 10','Eggs','10'],['3x Crisps','Crisps','3'],['3 × Chips','Chips','3'],['500 g Hackfleisch','Hackfleisch','500 g'],['2 Bananen','Bananen','2'],
  ['Bread','Bread',''],['- Bread','Bread',''],['• Olive oil','Olive oil',''],['[ ] Rice','Rice',''],['[x] Rice 1 kg','Rice','1 kg'],['1. Butter','Butter',''],['Cheese: 200 g','Cheese','200 g'],['Milk | 2 l','Milk','2 l'],['  Red   wine  ','Red wine','']
 ])assert.deepEqual(itemLine(line),{name,quantity},line);
 for(const line of ['','   ',' | 2 l',null,undefined])assert.equal(itemLine(line),null);
});

test('a known name with a number in it stays whole',()=>{
 assert.deepEqual(itemLine('Cola 7',x=>x==='Cola 7'),{name:'Cola 7',quantity:''});
});

test('several lines take category and store from the products, a choice of your own wins',()=>{
 const p={data:{shopping:[],shopping_products:[{name:'Oat Milk',category:'dairy',supermarket:'Lidl'}]},kitchenListId:()=>'default'},t=(de,en)=>en;
 const items=itemLines(p,t,'oat milk 2 l\r\nOat milk 2 l\n\nZzgurk',{});
 assert.deepEqual(items.map(x=>[x.name,x.quantity,x.category,x.supermarket,x.list_id]),[['oat milk','2 l','dairy','Lidl','default'],['Zzgurk','','other','','default']]);
 assert.deepEqual(itemLines(p,t,'Oat Milk',{category:'drinks',supermarket:'dm'}).map(x=>[x.category,x.supermarket]),[['drinks','dm']]);
 assert.throws(()=>itemLines(p,t,'\n \n'),/count/);
 assert.throws(()=>itemLines(p,t,Array.from({length:101},(_,i)=>'Thing number '+i+'a').join('\n')),/count/);
 assert.throws(()=>itemLines(p,t,'x'.repeat(121)),/long/);
});
