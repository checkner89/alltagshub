// Run from the repository root: node tools/build-translations.mjs
import {readFileSync,writeFileSync} from 'node:fs';
const root=new URL('../',import.meta.url);
const file=name=>new URL(name,root);
let de=readFileSync(file('custom_components/haushalt_planer/static/panel_de.js'),'utf8');
const blocks=[];
de=de.replace(/\/\* BEGIN LOCALIZED TEMPLATE (?:DATA|METHODS) \*\/[\s\S]*?\/\* END LOCALIZED TEMPLATE (?:DATA|METHODS) \*\//g,m=>{blocks.push(m);return '__LOCALIZED_BLOCK_'+(blocks.length-1)+'__';});
const map=JSON.parse(readFileSync(file('tools/translations-en.json'),'utf8'));
const errors=JSON.parse(readFileSync(file('tools/errors-en.json'),'utf8'));
const re=new RegExp(Object.keys(map).sort((a,b)=>b.length-a.length).map(s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|'),'gu');
let en=de.replace(re,(m,offset,whole)=>{
 const left=whole[offset-1]||'',right=whole[offset+m.length]||'';
 if(/^[\p{L}\p{N}_]/u.test(m)&&/[\p{L}\p{N}_]/u.test(left))return m;
 if(/[\p{L}\p{N}_]$/u.test(m)&&/[\p{L}\p{N}_]/u.test(right))return m;
 return map[m];
}).replace("const WD=['Mo','Di','Mi','Do','Fr','Sa','So'];","const WD=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];");
// Keep the import declarations first, then the localized error helpers.
const prelude="const errors="+JSON.stringify(errors)+";\nconst errorText=e=>{const m=e.message||String(e);return errors[m]||m.replace(/^Wert muss zwischen (\\d+) und (\\d+) liegen\\.$/,'Value must be between $1 and $2.');};\n";
en=en.replaceAll("e.message||String(e)","errorText(e)");
const importEnd=en.match(/^(?:import [^\n]*\n)*/)[0].length;
en=en.slice(0,importEnd)+prelude+en.slice(importEnd);
en=en.replace(/__LOCALIZED_BLOCK_(\d+)__/g,(_,n)=>blocks[Number(n)].replace("templateLanguage='de'","templateLanguage='en'"));
writeFileSync(file('custom_components/haushalt_planer/static/panel_en.js'),en);
