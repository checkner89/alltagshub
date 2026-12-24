// Bringing cycle data in from other apps. Every file here is made up for the test.
import test from 'node:test';
import assert from 'node:assert/strict';
import {deflateRawSync} from 'node:zlib';
import {Found,readFile,readJson,readTable,readText,daysIn} from '../custom_components/haushalt_planer/static/cycle-import.js';
const TODAY='2026-12-06',fresh=()=>new Found(TODAY),keys=x=>Object.keys(x.days);

/** A small ZIP like the ones phones write. flag 1 marks a password. */
function zip(files,flag=0){
 const parts=[],dir=[];let at=0;
 for(const [name,text] of Object.entries(files)){const raw=Buffer.from(text),data=deflateRawSync(raw),n=Buffer.from(name),head=Buffer.alloc(30),row=Buffer.alloc(46);
  head.writeUInt32LE(0x04034b50,0);head.writeUInt16LE(flag,6);head.writeUInt16LE(8,8);head.writeUInt32LE(data.length,18);head.writeUInt32LE(raw.length,22);head.writeUInt16LE(n.length,26);
  row.writeUInt32LE(0x02014b50,0);row.writeUInt16LE(flag,8);row.writeUInt16LE(8,10);row.writeUInt32LE(data.length,20);row.writeUInt32LE(raw.length,24);row.writeUInt16LE(n.length,28);row.writeUInt32LE(at,42);
  parts.push(head,n,data);dir.push(row,n);at+=30+n.length+data.length}
 const d=Buffer.concat(dir),end=Buffer.alloc(22);end.writeUInt32LE(0x06054b50,0);end.writeUInt16LE(dir.length/2,8);end.writeUInt16LE(dir.length/2,10);end.writeUInt32LE(d.length,12);end.writeUInt32LE(at,16);
 return Buffer.concat([...parts,d,end]);
}
const file=(name,...parts)=>new File(parts,name);

test('days are read in the usual spellings and impossible ones are left out',()=>{
 assert.deepEqual(daysIn('2026-10-01 bis 5.10.2026, 31.2.2026'),['2026-10-01','2026-10-05']);
 assert.deepEqual([daysIn('03/04/2026',true)[0],daysIn('03/04/2026',false)[0],daysIn('10/25/2026',true)[0]],['2026-04-03','2026-03-04','2026-10-25']);
});
test('pasted lines become periods; without a last day the usual length counts',()=>{
 const f=fresh();readText('01.10.2026, 05.10.2026\n03.09.2026\nEisprung am 15.09.2026\nPeriod: 2026-11-02 - 2026-11-04\n04.12.2026',f);const x=f.result(5);
 assert.equal(x.periods,4);assert.equal(x.days['2026-10-05'].flow,3);assert.equal(x.days['2026-10-06'],undefined);assert.equal(x.days['2026-09-07'].flow,3);assert.equal(x.days['2026-09-15'],undefined);assert.equal(x.days['2026-11-05'],undefined);
 // Nothing is ever entered for days to come.
 assert.equal(x.to,TODAY);
});
test('one entry per day and kind, as a JSON list',()=>{
 const f=fresh();readJson([{date:'2026-10-01',type:'period',value:{option:'heavy'}},{date:'2026-10-02',type:'period',value:{option:'light'}},{date:'2026-10-03',type:'spotting',value:{option:'red'}},{date:'2026-10-01',type:'pain',value:[{option:'period_cramps'},{option:'headache'}]},{date:'2026-10-09',type:'feelings',value:[{option:'happy'},{option:'mood_swings'}]},{date:'2026-10-10',type:'sex_life',value:[{option:'protected'}]},{date:'2027-01-10',type:'period',value:{option:'medium'}}],f);
 assert.deepEqual(f.result().days,{'2026-10-01':{flow:4,body:{cramps:2,headache:2}},'2026-10-02':{flow:2},'2026-10-03':{flow:1},'2026-10-09':{moods:['happy','sensitive']}});
});
test('periods with a first and a last day, as nested JSON',()=>{
 const f=fresh();readJson({user:{name:'Alex',birth_date:'1990-01-01'},operationalData:{cycles:[{period_start_date:'2026-09-03 00:00:00',period_end_date:'2026-09-06 00:00:00'},{period_start_date:'2026-10-01',period_end_date:null}]}},f);const x=f.result(4);
 assert.equal(x.periods,2);assert.deepEqual(keys(x).slice(0,4),['2026-09-03','2026-09-04','2026-09-05','2026-09-06']);assert.equal(x.to,'2026-10-04');
});
test('a table with bleeding from 0 to 3, temperature and symptoms',()=>{
 const f=fresh();assert.equal(readTable('date,temperature.value,bleeding.value,bleeding.exclude,note.value,pain.cramps,pain.value\n2026-10-03,36.55,3,false,"gut, müde",true,\n2026-10-04,,0,false,,,\n2026-10-20,,1,true,,false,\n',f),true);
 assert.deepEqual(f.result().days,{'2026-10-03':{flow:4,temp:36.55,note:'gut, müde',body:{cramps:2}},'2026-10-04':{flow:1},'2026-10-20':{flow:1}});
 const g=fresh();readTable('Start;Ende\n01.10.2026;05.10.2026\n',g);assert.equal(keys(g.result()).length,5);
});
test('Apple Health: only cycle and symptoms are read, also inside the ZIP file',async()=>{
 const row=(type,day,value)=>'<Record type="HKCategoryTypeIdentifier'+type+'" sourceName="Test" startDate="'+day+' 00:00:00 +0200" endDate="'+day+' 23:59:00 +0200" value="'+value+'">\n<MetadataEntry key="HKMenstrualCycleStart" value="1"/></Record>\n';
 const xml='<?xml version="1.0"?>\n<HealthData locale="de_DE">\n'+'<Record type="HKQuantityTypeIdentifierStepCount" startDate="2026-10-01 08:00:00 +0200" value="120"/>\n'.repeat(3000)+row('MenstrualFlow','2026-10-01','HKCategoryValueVaginalBleedingHeavy')+row('MenstrualFlow','2026-10-02','HKCategoryValueMenstrualFlowUnspecified')+row('IntermenstrualBleeding','2026-10-15','HKCategoryValueNotApplicable')+row('AbdominalCramps','2026-10-01','HKCategoryValueSeveritySevere')+row('Headache','2026-10-02','HKCategoryValueSeverityNotPresent')+'</HealthData>';
 const want={'2026-10-01':{flow:4,body:{cramps:3}},'2026-10-02':{flow:3},'2026-10-15':{flow:1}};
 for(const f of [file('export.xml',xml),file('export.zip',zip({'apple_health_export/export.xml':xml,'apple_health_export/export_cda.xml':'<ClinicalDocument/>'}))]){const found=fresh();await readFile(f,found);assert.deepEqual(found.result().days,want)}
});
test('files that do not fit say why',async()=>{
 const code=async f=>{try{await readFile(f,fresh())}catch(e){return e.code}return ''};
 assert.equal(await code(file('x.zip',zip({'data.json':'{}'},1))),'locked');assert.equal(await code(file('x.zip',zip({'photo.png':'x'}))),'format');assert.equal(await code(file('x.json','{broken')),'format');
 assert.equal(await code(file('x.xml','<other>'+'<a></a>'.repeat(2000)+'</other>')),'format');const f=fresh();await readFile(file('x.csv','Name;Wert\nA;1\n'),f);assert.equal(f.result().from,'');
});
test('the own table comes back in as it was saved',async()=>{
 const map=o=>new Map(Object.entries(o)),own={head:{date:['datum'],flow:['blutung'],feel:['befinden'],energy:['energie'],sleep:['schlaf'],temp:['aufwachtemperatur'],note:['notiz']},flow:map({'stark':4}),feel:map({'gut':4}),energy:map({'wenig':2}),sleep:map({}),level:map({'mittel':2}),words:map({'krämpfe':['body','cramps'],'fröhlich':['moods','happy']})};
 const found=fresh();await readFile(file('zyklus.csv','\ufeffDatum;Blutung;Befinden;Stimmung;Beschwerden;Energie;Notiz\n2026-10-01;Stark;Gut;Fröhlich;Krämpfe (mittel);Wenig;"Tee; Decke"\n'),found,{own});
 assert.deepEqual(found.result().days,{'2026-10-01':{flow:4,feel:4,energy:2,note:'Tee; Decke',moods:['happy'],body:{cramps:2}}});
});
