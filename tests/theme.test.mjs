import test from 'node:test';
import assert from 'node:assert/strict';
import {PALETTES,PALETTE_KEYS,PALETTE_CSS,SEASONAL_PALETTE_KEYS,SEASONAL_CSS} from '../custom_components/haushalt_planer/static/appearance.js';
import {cleanDevice} from '../custom_components/haushalt_planer/static/device-ui.js';
const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);
const luminance=hex=>rgb(hex).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);
const ratio=(a,b)=>{const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
test('fifteen curated palettes are validated; unsupported stored values fall back',()=>{assert.equal(PALETTE_KEYS.length,15);for(const key of PALETTE_KEYS)assert.equal(cleanDevice({accent:key}).accent,key);assert.equal(cleanDevice({accent:'<script>'}).accent,'linen');assert.match(PALETTE_CSS,/prefers-color-scheme:dark/);});
test('theme contrast for normal and accented text in light and dark mode',()=>{for(const [key,p] of Object.entries(PALETTES))for(const variant of ['light','dark']){const c=p[variant];if(!c)continue;for(const [a,b] of [[3,0],[3,1],[4,0],[4,1],[7,8],[7,0],[7,1],[7,9],[3,9]])assert.ok(ratio(c[a],c[b])>=4.5,key+' '+variant+' '+a+'/'+b+' = '+ratio(c[a],c[b]));assert.ok(ratio(c[6],c[1])>=3,key+' '+variant+' control border')}});

import {DESIGN_CSS,parseUserDate,parseAppointmentText} from '../custom_components/haushalt_planer/static/design-system.js';
import {PREMIUM_CSS, PREMIUM_VISUAL_CSS, UNSLOP_CSS} from '../custom_components/haushalt_planer/static/premium-design.js';
test('default linen palette keeps WCAG normal text and accent contrast',()=>{
 for(const colors of [['#30291c','#6c624e','#eeebe3','#fffefa','#7f6029','#ffffff'],['#f1ede2','#cbc5b7','#222421','#2e302c','#d3b575','#2c2415']]){
  const [ink,muted,bg,surface,accent,onaccent]=colors;
  for(const [a,b] of [[ink,bg],[ink,surface],[muted,bg],[muted,surface],[accent,onaccent]])assert.ok(ratio(a,b)>=4.5,a+' on '+b);
 }
});
test('premium layer uses active theme tokens, visible focus, and reduced motion',()=>{
 assert.ok(DESIGN_CSS.includes(PREMIUM_CSS));
 assert.match(PREMIUM_CSS,/--premium-focus:var\(--accent\)/);
 assert.match(PREMIUM_CSS,/outline:3px solid var\(--premium-focus\)/);
 assert.match(PREMIUM_CSS,/prefers-reduced-motion:reduce/);
 assert.match(PREMIUM_CSS,/forced-colors:active/);
 assert.match(PREMIUM_CSS,/transition:none!important/);
});

test('0.47 design stages are shared by base and experience styles',()=>{
 for(let stage=0;stage<10;stage++)assert.ok(UNSLOP_CSS.includes('0.47.'+stage+' —'));
 assert.ok(PREMIUM_CSS.includes(UNSLOP_CSS));assert.ok(PREMIUM_VISUAL_CSS.includes(UNSLOP_CSS));
 assert.match(UNSLOP_CSS,/--radius-control:8px/);assert.match(UNSLOP_CSS,/--radius-field:8px/);
 assert.match(UNSLOP_CSS,/min-height:44px/);assert.match(UNSLOP_CSS,/prefers-reduced-motion:reduce/);
});

test('typed dates accept local and ISO forms and reject impossible days',()=>{
 assert.equal(parseUserDate('12.06.2027'),'2027-06-12');
 assert.equal(parseUserDate('29.02.2028'),'2028-02-29');
 assert.equal(parseUserDate('31.02.2027'),'');
 assert.equal(parseUserDate('2027-06-12'),'2027-06-12');
 assert.equal(parseUserDate('1/2/2027'),'2027-02-01');
 assert.equal(parseUserDate('morgen'),'');
});

test('appointment text import reads title, date and time locally',()=>{
 const t='2026-12-13';
 assert.deepEqual(parseAppointmentText('Elternabend Klasse 3b\nam Donnerstag, 15.01.2027 um 19:30 Uhr in Raum 12',t),{title:'Elternabend Klasse 3b',date:'2027-01-15',start:'19:30',end:'',ambiguous:[]});
 assert.deepEqual(parseAppointmentText('Sommerfest am 12. Juni von 15–18 Uhr',t),{title:'Sommerfest',date:'2027-06-12',start:'15:00',end:'18:00',ambiguous:[]});
 assert.equal(parseAppointmentText('Parent evening\nJanuary 22, 2027 at 6:30 pm',t).start,'18:30');
 assert.deepEqual(parseAppointmentText('Zahnarzt 3.2. 9 Uhr, alternativ 10.2.',t).ambiguous,['2027-02-10']);
 assert.equal(parseAppointmentText('Kein Termin hier',t).date,'');
});

test('seasonal palettes are optional, distinct, bilingual and support all appearance modes',()=>{
 assert.deepEqual(SEASONAL_PALETTE_KEYS,['christmas','newyear','winter','easter','summer','autumn','halloween']);
 for(const key of SEASONAL_PALETTE_KEYS){const p=PALETTES[key];assert.equal(p.label.length,2);assert.equal(p.description.length,2);assert.equal(p.light.length,11);assert.equal(p.dark.length,11);assert.equal(cleanDevice({accent:key,theme:'system'}).theme,'system');assert.ok(SEASONAL_CSS.includes('data-device-accent="'+key+'"'));for(const [i,mode] of ['light','dark'].entries())for(const bg of [1,10])assert.ok(ratio(p.detail[i],p[mode][bg])>=4.5);}
 assert.equal(new Set(SEASONAL_PALETTE_KEYS.map(key=>PALETTES[key].light[7])).size,7);
 assert.doesNotMatch(SEASONAL_CSS,/animation:|@keyframes|url\(/);
});

import {sceneMarkup} from '../custom_components/haushalt_planer/static/seasonal-scenes.js';
test('R5 autumn and Halloween scenes honor decoration levels',()=>{for(const key of ['autumn','halloween']){assert.match(sceneMarkup(key,'subtle'),/scene-art/);assert.doesNotMatch(sceneMarkup(key,'subtle'),/scene-particle/);assert.match(sceneMarkup(key,'playful'),/scene-particle/);}assert.match(sceneMarkup('halloween','festive'),/scene-pumpkin/);});

test('supermarket badges stay readable and never rely on the badge alone',async()=>{
 const {STORE_BADGES,storeBadgeHTML}=await import('../custom_components/haushalt_planer/static/store-badges.js');
 const entries=Object.entries(STORE_BADGES);assert.ok(entries.length>=20);
 for(const [name,badge] of entries){const colors=JSON.stringify(badge).match(/#[0-9a-f]{6}/gi);assert.ok(colors?.length>=2,name);assert.ok(ratio(colors[0],colors[1])>=4.5,name+' '+ratio(colors[0],colors[1]).toFixed(2))}
 assert.doesNotMatch(storeBadgeHTML('<img src=x onerror=alert(1)>'),/<img/);
});
test('every rule of the new look asks for the new look, so the sheet may stay attached',async()=>{
 const {LOOK_CSS}=await import('../custom_components/haushalt_planer/static/look-new.js');
 const flat=LOOK_CSS.replace(/\/\*[\s\S]*?\*\//g,'').replace(/@(?:media|container)[^{]+\{/g,'').replace(/@keyframes[^{]+\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g,'');
 // The picture of the home (.hs) also stands in the year in review. Its rules never leave its own box.
 const own=x=>x.split(',').every(part=>/^\.hs(?:[-.:\[ ]|$)/.test(part.trim()));
 const loose=[...flat.matchAll(/([^{}]+)\{[^{}]*\}/g)].map(x=>x[1].trim()).filter(x=>x&&!x.includes('data-look')&&!/^\.(look|kid)-/.test(x)&&!own(x));
 assert.deepEqual(loose,[]);
});
