import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {quick,rewrite,weight} from '../tools/quick-css.mjs';

test('weights follow the rules of the browser',()=>{
 assert.deepEqual(weight('main .card button'),[0,1,2]);
 assert.deepEqual(weight(':is(.a,#b) i'),[1,0,1]);
 assert.deepEqual(weight('.a:not(#x#y)'),[2,1,0]);
 assert.deepEqual(weight(':where(.a) p'),[0,0,1]);
 assert.deepEqual(weight('[data-a=":is(x)"]::before'),[0,1,1]);
});
test('a list at the end is written out and keeps its weight',()=>{
 const out=quick('main :is(.a,.b)');assert.equal(out.includes(':is('),false);
 for(const part of out.split(','))assert.deepEqual(weight(part),[0,1,1]);
 // The heavier one decides for both, so the lighter one is filled up.
 for(const part of quick('main :is(.a.c,.b)').split(','))assert.deepEqual(weight(part),[0,2,1]);
 // A tag weighs something a class does not have. That cannot be evened out, so it stays.
 assert.equal(quick('main :is(.a,b)'),'main :is(.a,b)');
 assert.equal(quick('main .a'),'main .a');
});
test('the design texts are written so that the browser can sort them',()=>{
 const folder=new URL('../custom_components/haushalt_planer/static/',import.meta.url),left=readdirSync(folder).filter(x=>x.endsWith('.js')&&!x.startsWith('i18n-')).map(x=>[x,rewrite(readFileSync(new URL(x,folder),'utf8')).count]).filter(x=>x[1]);
 assert.deepEqual(left,[],'run node tools/quick-css.mjs');
});
