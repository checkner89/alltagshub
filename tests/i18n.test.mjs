import test from 'node:test';
import assert from 'node:assert/strict';
import {compile,uiLanguage} from '../custom_components/haushalt_planer/static/i18n.js';
import fr from '../custom_components/haushalt_planer/static/i18n-fr.js';
import nl from '../custom_components/haushalt_planer/static/i18n-nl.js';
import pl from '../custom_components/haushalt_planer/static/i18n-pl.js';
import da from '../custom_components/haushalt_planer/static/i18n-da.js';
import es from '../custom_components/haushalt_planer/static/i18n-es.js';
import it from '../custom_components/haushalt_planer/static/i18n-it.js';
import sv from '../custom_components/haushalt_planer/static/i18n-sv.js';
import {readFileSync,readdirSync} from 'node:fs';

test('language detection picks the build and the extra language',()=>{
 assert.equal(uiLanguage({locale:{language:'de-AT'}}),'de');
 assert.equal(uiLanguage({locale:{language:'fr-CA'}}),'fr');
 assert.equal(uiLanguage({language:'nl-BE'}),'nl');
 assert.equal(uiLanguage({locale:{language:'es'}}),'es');
 assert.equal(uiLanguage({locale:{language:'pl-PL'}}),'pl');
 assert.equal(uiLanguage({language:'da'}),'da');
 assert.equal(uiLanguage({locale:{language:'it-CH'}}),'it');
 assert.equal(uiLanguage({locale:{language:'sv-FI'}}),'sv');
 assert.equal(uiLanguage({locale:{language:'ja'}}),'en');
});

test('phrases, separators, numbers and dates are translated',()=>{
 const f=compile(fr),n=compile(nl);
 assert.equal(f.translate('My Tasks'),'Mes tâches');
 assert.equal(f.translate('  Overdue  '),'  En retard  ');
 assert.equal(f.translate('Tasks today · 2'),'Tâches du jour · 2');
 assert.equal(f.translate('Add meal · Friday 11 Dec'),'Ajouter un repas · vendredi 11 déc.');
 assert.equal(f.translate('+ New maintenance'),'+ Nouvel entretien');
 assert.equal(n.translate('2 open'),'2 open');
 assert.equal(n.translate('Name:'),'Naam:');
 assert.equal(n.translate('Shopping List'),'Boodschappenlijst');
 assert.equal(f.translate('Milchreis mit Zimt'),null);
 assert.equal(f.translate('42'),null);
});

test('both dictionaries cover the same phrases and keep placeholders',()=>{
 const rows=readFileSync(new URL('../tools/i18n/ui.tsv',import.meta.url),'utf8').split('\n').filter(Boolean).map(l=>l.split('\t'));
 assert.ok(rows.length>2000);
 for(const r of rows){
  assert.equal(r.length,3,r[0]);
  assert.ok(r[1].trim()&&r[2].trim(),r[0]);
  for(const mark of ['$','?wall=1','RESTORE','generate_data'])if(r[0].includes(mark)){assert.ok(r[1].includes(mark),'fr '+r[0]);assert.ok(r[2].includes(mark),'nl '+r[0])}
 }
 assert.deepEqual(Object.keys(fr.strings).sort(),Object.keys(nl.strings).sort());
});

test('new languages translate phrases, dates and numbers',()=>{
 assert.equal(compile(pl).translate('My Tasks'),'Moje zadania');
 assert.equal(compile(da).translate('Tasks today · 2'),compile(da).translate('Tasks Today')+' · 2');
 assert.equal(compile(es).translate('Add meal · Friday 11 Dec'),compile(es).translate('Add Meal')+' · viernes 11 dic.');
 assert.equal(compile(it).translate('Shopping List'),it.strings['Shopping List']);
 assert.equal(compile(sv).translate('Milchreis mit Zimt'),null);
});

test('second dictionary file has five languages, same keys and placeholders',()=>{
 const keys=readFileSync(new URL('../tools/i18n/ui.tsv',import.meta.url),'utf8').split('\n').filter(Boolean).map(l=>l.split('\t')[0]);
 const rows=readFileSync(new URL('../tools/i18n/ui2.tsv',import.meta.url),'utf8').split('\n').filter(Boolean).map(l=>l.split('\t'));
 assert.deepEqual(rows.map(r=>r[0]),keys);
 for(const r of rows){
  assert.equal(r.length,6,r[0]);
  for(let i=1;i<6;i++){
   assert.ok(r[i].trim(),r[0]);
   for(const mark of ['$','?wall=1','RESTORE','generate_data','Schema.org','HTTPS'])if(r[0].includes(mark))assert.ok(r[i].includes(mark),i+' '+r[0]);
  }
 }
 for(const d of [pl,da,es,it,sv])assert.deepEqual(Object.keys(d.strings).sort(),Object.keys(fr.strings).sort());
});

test('Polish count forms follow the number',()=>{
 const t=compile(pl);
 assert.equal(t.translate('1 open items'),'1 pozycja do kupienia');
 assert.equal(t.translate('3 open items'),'3 pozycje do kupienia');
 assert.equal(t.translate('5 open items'),'5 pozycji do kupienia');
 assert.equal(t.translate('12 tasks'),'12 zadań');
 assert.equal(t.translate('22 tasks'),'22 zadania');
 for(const [k,v] of Object.entries(pl.plurals)){assert.ok(k in pl.strings,k);assert.equal(v.length,3,k)}
});


import {eligibleTourSteps,TOUR_GROUPS} from '../custom_components/haushalt_planer/static/guided-tour.js';
import {tourText,tourCopyKeys} from '../custom_components/haushalt_planer/static/guided-tour-copy.js';
test('guided tours filter disabled modules and isolate child profiles',()=>{
 const allowed=new Set(['dashboard','my-tasks','catalog','people-view','week','shopping','recipes','meals','challenges','rewards','pantry','maintenance','inventory','projects','notifications','family','finance','edit-ai']);
 assert.deepEqual(eligibleTourSteps('core',allowed),TOUR_GROUPS.core);
 assert.deepEqual(eligibleTourSteps('core',new Set(['dashboard'])),['welcome','today','personalize']);
 assert.deepEqual(eligibleTourSteps('finance',allowed,{finance:false}),[]);
 assert.deepEqual(eligibleTourSteps('family',new Set(['family']),{family:false}),[]);
 assert.deepEqual(eligibleTourSteps('ai',allowed,{ai:false}),[]);
 assert.deepEqual(eligibleTourSteps('ai',allowed,{ai:true}),['ai']);
 assert.deepEqual(eligibleTourSteps('wall',allowed,{wall:false}),[]);
 assert.deepEqual(eligibleTourSteps('child',allowed),[]);
 for(const group of Object.keys(TOUR_GROUPS))assert.deepEqual(eligibleTourSteps(group,allowed,{child:true}),group==='child'?TOUR_GROUPS.child:[]);
});
test('guided tour copy covers nine languages and every extra key',()=>{
 assert.ok(tourCopyKeys.length>=100);
 assert.equal(tourText('de-DE','Weiter','Next'),'Weiter');
 assert.equal(tourText('en-GB','Weiter','Next'),'Next');
 for(const lang of ['fr','nl','pl','da','es','it','sv']){
  assert.notEqual(tourText(lang,'Deine erste Aufgabe','Your First Task'),'Your First Task');
  for(const key of tourCopyKeys)assert.ok(tourText(lang,'',key).trim(),lang+' '+key);
 }
});

test('names and dates behind a known start stay, only the start is translated',()=>{
 for(const [lang,dict] of Object.entries({fr,nl,pl,da,es,it,sv})){
  const d=compile(dict);
  for(const text of ['Done by Alex','Switch profile, active: Alex','Start routine: Zähne putzen','Linked to vehicle 12345','Done today? Ölwechsel','Suggested Tue 5 Jan','Move to Tue 5 Jan','from 5 Jan','until 5 Jan','Task completed. Next due on Tue 5 Jan.','Task created. Today with you.','Task created. Tue 5 Jan with Robin.','Task created. Tomorrow.','Expenses compared with November 2026: +5 €']){
   const out=d.translate(text);assert.ok(out&&!/Done|Switch|routine: Z.*Start|Linked|Suggested|Move to|Next due|Expenses|Task completed|Task created|Today|Tomorrow| with /.test(out),lang+': '+text+' → '+out);
   for(const keep of ['Alex','Zähne putzen','12345','Ölwechsel'])if(text.includes(keep))assert.ok(out.endsWith(keep),lang+': '+out);
  }
  for(const own of ['Move to storage','In the garden','from Oma','until we meet again','Suggested by Oma'])assert.equal(d.translate(own),null,lang+': '+own);
 }
});

test('spans of days and of times use the right word in every language',()=>{
 const day={fr:'jeu. 24 déc. au ven. 25 déc.',nl:'do 24 dec tot vr 25 dec',pl:'do',da:'til',es:'al',it:'al',sv:'till'},time={fr:'à',nl:'tot',pl:'do',da:'til',es:'a',it:'alle',sv:'till'};
 for(const [lang,raw] of Object.entries({fr,nl,pl,da,es,it,sv})){const d=compile(raw),span=d.translate('Thu 24 Dec to Fri 25 Dec')||'';assert.doesNotMatch(span,/ to /,lang+': '+span);assert.ok(day[lang].includes(' ')?span===day[lang]:span.includes(' '+day[lang]+' '),lang+': '+span);
  assert.equal(d.translate('17:00 to 18:30'),'17:00 '+time[lang]+' 18:30');assert.equal(d.translate('Alex to Kim'),null)}
});

test('every German and English pair in the interface is known in the other languages',()=>{
 // Suggestions that become the household's own text (starter tasks, reward ideas, vehicle dates, AI prompts) are
 // saved as they are and not covered here. The tour brings its own texts.
 const root=new URL('../custom_components/haushalt_planer/static/',import.meta.url),known=compile(fr),draft=/^(Create a|Suggest (a|five|three|shopping)) /,fixed=new Set(['ArrowUp']),missing=[];
 for(const file of readdirSync(root).filter(f=>f.endsWith('.js')&&!/^(i18n|guided-tour|star-hint|server-messages|grocery-catalog|seasonal-greetings)/.test(f))){
  for(const [,de,raw] of readFileSync(new URL(file,root),'utf8').replace(/const (?:FAMILY_REWARD_EXAMPLES|STARTERS|TEMPLATES)=[^;]*?\]\)?;/g,'').matchAll(/'((?:[^'\\\n]|\\.){3,})',(?= ?'((?:[^'\\\n]|\\.){3,})'\s*[\],)])/g)){
   const en=raw.replace(/\\'/g,"'").trim();if(!/^[A-ZÄÖÜ+]/.test(de)||!/^[A-Z+]/.test(en)||!/[a-z]{3}/.test(en)||/[äöüß<>{}=]|(?<!\p{L})(und|der|die|das|dem|den|oder|mit|für|nach|ist|auf|nur|dich|legt|alle|Welche|Kurze|Nur|Wer|Zum|wem)(?!\p{L})/u.test(en)||de===raw||draft.test(en)||fixed.has(en)||/\.b\+$/.test(en))continue;
   if(known.translate(en)===null&&known.translate(en+' 5')===null)missing.push(file+': '+en);
  }
  // Calls inside a longer markup text can escape the search above, so tr('..','..') and t('..','..') are looked up once more.
  // Parts of a sentence start or end with a space and are translated together with the rest.
  for(const [,de,raw] of readFileSync(new URL(file,root),'utf8').replace(/const (?:FAMILY_REWARD_EXAMPLES|STARTERS|TEMPLATES)=[^;]*?\]\)?;/g,'').matchAll(/\bt[r]?\('((?:[^'\\\n]|\\.)+)','((?:[^'\\\n]|\\.)+)'\)/g)){
   const en=raw.replace(/\\'/g,"'").trim();if(!/^[A-Z+]/.test(en)||!/[a-z]{2}/.test(en)||/[<>{}=]/.test(en)||/^\s|\s$/.test(raw)||de===raw||draft.test(en)||fixed.has(en))continue;
   if(known.translate(en)===null&&known.translate(en+' 5')===null)missing.push(file+': '+en);
  }
 }
 assert.deepEqual([...new Set(missing)],[]);
});
test('whole sentences with gaps exist in every language and keep their gaps',()=>{
 // Such a sentence is put together after the translation, so a missing one would show up in English in the middle of a story.
 const root=new URL('../custom_components/haushalt_planer/static/',import.meta.url),gaps=x=>[...x.matchAll(/\{\w+\}/g)].map(m=>m[0]).sort().join(),missing=[];let seen=0;
 for(const file of readdirSync(root).filter(f=>f.endsWith('.js')))for(const [,de,raw] of readFileSync(new URL(file,root),'utf8').matchAll(/\bsay\('((?:[^'\\\n]|\\.)+)','((?:[^'\\\n]|\\.)+)'\)/g)){
  const en=raw.replace(/\\'/g,"'");seen++;assert.equal(gaps(de),gaps(en),file+': '+en);
  for(const [lang,d] of Object.entries({fr,nl,pl,da,es,it,sv})){const known=compile(d).translate(en);if(known===null||gaps(known)!==gaps(en))missing.push(lang+' '+file+': '+en)}
 }
 assert.ok(seen>80,String(seen));assert.deepEqual([...new Set(missing)],[]);
});
test('one English word never stands for two German meanings',()=>{
 // The other languages are translated from English, so "Light" for bright and for a light flow would come out the same.
 const root=new URL('../custom_components/haushalt_planer/static/',import.meta.url),read=f=>readFileSync(new URL(f,root),'utf8');
 for(const [file,pair] of [['cycle-ui.js',"'Leicht','Light'"],['vehicles-ui.js',"'Stromart','Current'"],['vehicles-ui.js',"'Reichweite','Range'"],['dashboard-studio.js',"'Klar','Clear'"],['home-devices.js',"'Noch','Left'"],['timetable-ui.js',"'Pausen','Breaks'"],['trip-drive.js',"'Pausen','Breaks'"],['experience-ui.js',"'Urlaub','Holiday'"]])assert.ok(!read(file).includes(pair),file+': '+pair);
 const french=compile(fr);assert.equal(french.translate('Petrol'),'Essence');assert.equal(french.translate('Light flow'),'Léger');assert.equal(french.translate('Light'),'Clair');
 assert.equal(french.translate('Leo · Parents / relatives'),'Leo · Parents / proches');
});
