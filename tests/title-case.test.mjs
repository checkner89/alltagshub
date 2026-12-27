// English headings, buttons and menu entries are in Title Case, everything that says or asks something is a normal sentence (docs/DESIGN-RULES.md, "Capital letters").
import test from 'node:test';
import assert from 'node:assert/strict';
import {readdirSync,readFileSync} from 'node:fs';
import {titleCase} from '../tools/title-case.mjs';

const root=new URL('../',import.meta.url),read=f=>readFileSync(new URL(f,root),'utf8');
// Buttons and headings that are a whole answer or a state of something.
const SENTENCES=new Set(['Access denied','Approval pending','It is not over yet','No, it is over','Yes, still bleeding','This was the last day of the period','The heat is over','The heat has started','I am coming','I am calling','I need help','I paid for everyone','Everything important is set up','All is well','All good again','Good to have you here','This is the order','This is how it looks for you','Diary locked','Deposit paid back','This was found','Not taken over','Appointments of']);
const state=x=>SENTENCES.has(x)||/^(No|Not|Nothing) .*yet$/.test(x);

test('the rule for Title Case',()=>{
 for(const [a,b] of [['Shopping list','Shopping List'],['Save as a table (CSV)','Save as a Table (CSV)'],['Bring in from another app','Bring In from Another App'],['Check-in and check-out','Check-In and Check-Out'],['From a to-do list','From a To-Do List'],['Tomorrow at a glance (from 5 pm)','Tomorrow at a Glance (From 5 pm)'],['Turn on a light','Turn On a Light'],['Shopping list in Home Assistant','Shopping List in Home Assistant'],['Look after the screen','Look After the Screen'],['Work out when to leave','Work Out When to Leave'],['Wi-Fi for guests','Wi-Fi for Guests']])assert.equal(titleCase(a),b);
});
test('headings, buttons and menu entries in the code',()=>{
 const dir='custom_components/haushalt_planer/static/',wrong=[],call=/(?:\b(?:button|btn|menu|section|fold)\(p,|\bel\(p,'(?:h[1-4]|summary|button)',|\.editor\()\s*t\('(?:[^'\\]|\\.)*','((?:[^'\\]|\\.)*)'\)/g;let seen=0;
 for(const f of readdirSync(new URL(dir,root)).filter(f=>f.endsWith('.js')&&!/^(i18n|panel_de)/.test(f)))for(const [,raw] of read(dir+f).matchAll(call)){const x=raw.replace(/\\'/g,"'").trim();seen++;if(/[.?!…,:]$|[.?!] /.test(x)||state(x)||titleCase(x)===x)continue;wrong.push(f+': '+x+' → '+titleCase(x))}
 assert.ok(seen>500,'only '+seen+' found');assert.deepEqual([...new Set(wrong)],[]);
});
test('headings and buttons in the English page itself',()=>{
 const wrong=[];let seen=0;for(const [,plain,said] of read('custom_components/haushalt_planer/static/panel_en.js').matchAll(/>(?:([^<>`$={}'+]*[A-Za-z][^<>`$={}'+]*)|'\+tr\('(?:[^'\\]|\\.)*','((?:[^'\\]|\\.)*)'\)\+')<\/(?:button|h[1-4]|summary)>/g)){const x=(plain||said).trim();seen++;if(/ /.test(x)&&!/[.?!…:]$/.test(x)&&!state(x)&&titleCase(x)!==x)wrong.push(x)}
 assert.ok(seen>60,'only '+seen+' found');assert.deepEqual([...new Set(wrong)],[]);
});
test('headings in the README and the guide',()=>{
 for(const f of ['README.md','docs/USER-GUIDE.en.md']){let code=false;const wrong=[];for(const l of read(f).split('\n')){if(/^\s*```/.test(l))code=!code;const m=!code&&l.match(/^#{1,6} (.+)$/);if(m&&!m[1].endsWith('?')&&titleCase(m[1])!==m[1])wrong.push(m[1])}assert.deepEqual(wrong,[],f)}
});
