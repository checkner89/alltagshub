import test from 'node:test';
import assert from 'node:assert/strict';
import {spokenAppointment as said,spokenItems} from '../custom_components/haushalt_planer/static/spoken-words.js';
import {choosePipeline,fillAppointment,canListen} from '../custom_components/haushalt_planer/static/dictation.js';

const FRIDAY='2026-12-25';
test('a spoken appointment gives title, day and time',()=>{
 const check=(text,lang,title,date,start='',end='')=>assert.deepEqual(said(text,FRIDAY,lang),{title,date,start,end},text);
 check('Zahnarzt morgen um 15 Uhr.','de','Zahnarzt','2026-12-26','15:00');
 check('Übermorgen um halb vier Friseur','de','Friseur','2026-12-27','15:30');
 check('Elternabend am Montag von 18 bis 20 Uhr','de','Elternabend','2026-12-28','18:00','20:00');
 check('Fußball am 9. Januar um 10 Uhr 30','de','Fußball','2027-01-09','10:30');
 check('heute Abend Kino um acht Uhr','de','Kino',FRIDAY,'20:00');
 check('Schwimmen Dienstag um 4 bis 6 Uhr','de','Schwimmen','2026-12-29','16:00','18:00');
 check('Flug morgen früh um 6 Uhr','de','Flug','2026-12-26','06:00');
 check('Flight tomorrow at 3 am','en','Flight','2026-12-26','03:00');
 check('Milch kaufen','de','Milch kaufen','');
 check('Dentist tomorrow at 3 pm','en','Dentist','2026-12-26','15:00');
 check('Dentist on Monday at 9:30','en','Dentist','2026-12-28','09:30');
 check('Dentiste demain à 15h30','fr','Dentiste','2026-12-26','15:30');
 check('Tandarts morgen om 15 uur','nl','Tandarts','2026-12-26','15:00');
 check('Dentysta jutro o 15:00','pl','Dentysta','2026-12-26','15:00');
 check('Tandlæge i morgen kl. 15','da','Tandlæge','2026-12-26','15:00');
 check('Dentista mañana a las 15','es','Dentista','2026-12-26','15:00');
 check('Dentista domani alle 15','it','Dentista','2026-12-26','15:00');
 check('Tandläkare i morgon kl 15','sv','Tandläkare','2026-12-26','15:00');
});
test('a spoken list becomes single items without doubles',()=>{
 assert.deepEqual(spokenItems('Milch, eier und brot.','de'),['Milch','Eier','Brot']);
 assert.deepEqual(spokenItems('Milk, eggs, and bread','en'),['Milk','Eggs','Bread']);
 assert.deepEqual(spokenItems('Milch und Milch','de'),['Milch']);assert.deepEqual(spokenItems('  ','de'),[]);
});
test('an open form is filled, a missing time becomes a whole day',()=>{
 const next=d=>d+'+1',draft={start:FRIDAY+'T09:00'};
 assert.deepEqual(fillAppointment('Zahnarzt morgen um 15 Uhr',FRIDAY,'de',draft,next),{summary:'Zahnarzt',allDay:false,start:'2026-12-26T15:00',end:'2026-12-26T16:00'});
 assert.deepEqual(fillAppointment('Oma besuchen morgen',FRIDAY,'de',draft,next),{summary:'Oma besuchen',allDay:true,start:'2026-12-26',end:'2026-12-26+1'});
 assert.deepEqual(fillAppointment('Oma besuchen',FRIDAY,'de',draft,next),{summary:'Oma besuchen'});
 assert.equal(fillAppointment('Party um 23 Uhr',FRIDAY,'de',draft,next).end,FRIDAY+'T23:59');
});
test('the speech recognition in the language of the interface wins',()=>{
 const de={id:'a',stt_engine:'stt.x',stt_language:'de-DE'},en={id:'b',stt_engine:'stt.x',language:'en'},none={id:'c',language:'de'};
 assert.equal(choosePipeline({pipelines:[none,en,de],preferred_pipeline:'c'},'de').id,'a');
 assert.equal(choosePipeline({pipelines:[en,de],preferred_pipeline:'b'},'fr').id,'b');
 assert.equal(choosePipeline({pipelines:[none]},'de'),null);assert.equal(choosePipeline(null,'de'),null);
 assert.equal(canListen({isSecureContext:false}),false);
});
