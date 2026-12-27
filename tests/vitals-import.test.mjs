import test from 'node:test';import assert from 'node:assert/strict';
import {readValues,readStamp,batches} from '../custom_components/haushalt_planer/static/vitals-import.js';
const rows=text=>readValues(text).rows;
test('glucose exports: German and English headers, both units, a line about the file first',()=>{
 const de=readValues('Glukose-Werte,Erstellt am,24-06-2027 09:00 UTC\nGerät,Seriennummer,Gerätezeitstempel,Aufzeichnungstyp,Glukosewert-Verlauf mg/dL,Glukose-Scan mg/dL,Schnellwirkendes Insulin (Einheiten)\nF,1,24-06-2027 07:25,0,104,,\nF,1,24-06-2027 07:30,1,,99,\nF,1,24-06-2027 07:31,4,,,5\n');
 assert.deepEqual([de.rows,de.unit,de.skipped],[[{at:'2027-06-24T07:25',g:104},{at:'2027-06-24T07:30',g:99}],'mg',1]);
 const en=readValues('Glucose Data,Generated on,06-24-2027 09:00 AM UTC\nDevice,Serial Number,Device Timestamp,Record Type,Historic Glucose mmol/L\nF,1,06-24-2027 07:25 PM,0,5.8\nF,1,06-24-2027 12:05 AM,0,6.1\n');
 assert.deepEqual([en.rows,en.unit],[[{at:'2027-06-24T00:05',g:6.1},{at:'2027-06-24T19:25',g:5.8}],'mmol']);
});
test('a sensor that only writes Low or High still counts as too low or too high',()=>{
 assert.deepEqual(rows('Timestamp (YYYY-MM-DDThh:mm:ss),Glucose Value (mg/dL)\n2027-06-24T07:25:10,Low\n2027-06-24T07:30:10,High\n').map(x=>x.g),[39,401]);
});
test('blood pressure exports in both languages',()=>{
 const want={at:'2027-06-24T07:25',s:128,d:82,p:66};
 assert.deepEqual(rows('"Datum";"Zeit";"Systolisch (mmHg)";"Diastolisch (mmHg)";"Puls (bpm)"\n"24.06.2027";"07:25";"128";"82";"66"\n'),[want]);
 assert.deepEqual(rows('Date,Time,Systolic (mmHg),Diastolic (mmHg),Pulse (bpm)\n"Jun 24, 2027",07:25,128,82,66\n'),[want]);
 assert.deepEqual(rows('Date,"Heart rate","Systolic","Diastolic",Comments\n"2027-06-24 07:25:00",66,128,82,\n'),[want]);
});
test('dates that do not exist and tables without values are turned down',()=>{
 assert.equal(readStamp('31.02.2027 08:00'),'');assert.equal(readStamp('03/04/2027 08:00',false),'2027-03-04T08:00');assert.equal(readStamp('03/04/2027 08:00',true),'2027-04-03T08:00');
 assert.equal(readValues('a,b\n1,2'),null);assert.equal(readValues(''),null);
});
test('long sensor files go to the server in parts that never split a day',()=>{
 const list=[];for(let d=1;d<=20;d++)for(let m=0;m<1440;m+=5)list.push({at:new Date(Date.UTC(2027,5,d,0,m)).toISOString().slice(0,16),g:110});
 const parts=batches({rows:list,sensor:true},500),days=parts.map(x=>[...new Set(x.map(y=>y.at.slice(0,10)))]);
 assert.equal(parts.flat().length,20*96);assert.equal(new Set(days.flat()).size,days.flat().length);
});
