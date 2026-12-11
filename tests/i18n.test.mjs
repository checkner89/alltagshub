import test from 'node:test';
import assert from 'node:assert/strict';
import {compile,uiLanguage} from '../custom_components/haushalt_planer/static/i18n.js';
import fr from '../custom_components/haushalt_planer/static/i18n-fr.js';
import nl from '../custom_components/haushalt_planer/static/i18n-nl.js';
import {readFileSync} from 'node:fs';

test('language detection picks the build and the extra language',()=>{
 assert.equal(uiLanguage({locale:{language:'de-AT'}}),'de');
 assert.equal(uiLanguage({locale:{language:'fr-CA'}}),'fr');
 assert.equal(uiLanguage({language:'nl-BE'}),'nl');
 assert.equal(uiLanguage({locale:{language:'es'}}),'en');
});

test('phrases, separators, numbers and dates are translated',()=>{
 const f=compile(fr),n=compile(nl);
 assert.equal(f.translate('My tasks'),'Mes tâches');
 assert.equal(f.translate('  Overdue  '),'  En retard  ');
 assert.equal(f.translate('Tasks today · 2'),'Tâches du jour · 2');
 assert.equal(f.translate('Add meal · Friday 11 Dec'),'Ajouter un repas · vendredi 11 déc.');
 assert.equal(f.translate('+ New maintenance'),'+ Nouvel entretien');
 assert.equal(n.translate('2 open'),'2 open');
 assert.equal(n.translate('Name:'),'Naam:');
 assert.equal(n.translate('Shopping list'),'Boodschappenlijst');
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
