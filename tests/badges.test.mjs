import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {badgeArt,badgeReason,badgeRarity,badgeTitle,earnedBadges,nextBadges,TASK_COUNTS} from '../custom_components/haushalt_planer/static/badges.js';

const python=readFileSync(new URL('../custom_components/haushalt_planer/challenges.py',import.meta.url),'utf8');
const words=text=>[...text.matchAll(/'([a-z_]+)'/g)].map(x=>x[1]);
const personal=words(python.match(/BADGE_KEYS=.*\+\((.*)\)/)[1]),shared=[...python.matchAll(/\brecord\('([a-z_]+)'/g)].map(x=>x[1]);
const ids=[...new Set([...TASK_COUNTS.map(n=>'tasks_'+n),...personal,...shared])],de=(a,b)=>a,en=(a,b)=>b;

test('every badge the server knows has a picture of its own, a name and a reason in both languages',()=>{
 assert.deepEqual(TASK_COUNTS,python.match(/TASK_MILESTONES=\(([\d,]+)\)/)[1].split(',').map(Number));assert.ok(ids.length>=34,ids.length);
 const seen=new Map(),plain=badgeArt({id:'something_new',date:'2026-12-01'});
 for(const id of ids){const art=badgeArt({id,rarity:0,date:'2026-12-01'});if(id!=='personal_goal')assert.notEqual(art,plain,id);
  assert.equal(seen.has(art),false,id+' looks like '+seen.get(art));seen.set(art,id);assert.doesNotMatch(art,/undefined|NaN/,id);
  for(const t of [de,en]){assert.ok(badgeTitle({id},t).trim(),id);assert.ok(badgeTitle({id},t).length<=20,badgeTitle({id},t));if(!id.startsWith('tasks_'))assert.ok(badgeReason({id},t).trim(),id)}}
 for(const t of [de,en])assert.equal(new Set(ids.map(id=>badgeTitle({id},t))).size,ids.length);
});
test('a badge that is not earned yet is a drawing with its progress, and odd data never breaks it',()=>{
 assert.match(badgeArt({id:'menus',current:3,target:4}),/data-earned="false"[\s\S]*stroke-dasharray="75 100"/);assert.match(badgeArt({id:'menus',current:0,target:4}),/data-earned="false"/);assert.doesNotMatch(badgeArt({id:'menus',current:0,target:4}),/hub-badge-way/);
 for(const b of [{},null,{id:'mission_"><img>'},{id:'x',rarity:99,current:-3,target:0},{id:'constructor'},{id:'tasks_7'}]){const art=badgeArt(b);assert.match(art,/^<svg[\s\S]*<\/svg>$/);assert.doesNotMatch(art,/<img|undefined|NaN/)}
 assert.equal(badgeRarity({id:'tasks_1000'}),4);assert.equal(badgeRarity({id:'tasks_1000',rarity:1}),1);
 assert.equal(badgeTitle({id:'mission_1',title:'Spring clean'},de),'Spring clean');
});
test('the latest badges come first, and only one task count is offered as the next one',()=>{
 const list=[{id:'tasks_5',current:5,target:5,unlocked:true,date:'2026-01-01'},{id:'cook',current:1,target:1,date:'2026-03-01'},{id:'tasks_100',current:90,target:100,unlocked:false},{id:'tasks_250',current:90,target:250,unlocked:false},{id:'menus',current:1,target:4},{id:'rooms',current:0,target:1}];
 assert.deepEqual(earnedBadges(list).map(b=>b.id),['cook','tasks_5']);assert.deepEqual(nextBadges(list).map(b=>b.id),['tasks_100','menus']);assert.deepEqual([earnedBadges(),nextBadges(null)],[[],[]]);
});
