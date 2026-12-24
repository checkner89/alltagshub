// Medicines, display in a room, cycle diary and to-do lists: the parts that need no page. All data is fictional.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const at=name=>import('../custom_components/haushalt_planer/static/'+name+'.js'),en=(de,text)=>text,minutes=x=>{const [h,m]=x.split(':');return h*60+Number(m)};

test('the clock in the room knows night, nearly morning, up, day and evening',async()=>{
 const {roomPhase}=await at('room-ui'),view={sleep:'19:30',wake_today:'06:45',wake_tomorrow:'07:30',winddown:30},phase=x=>roomPhase(view,minutes(x)).phase;
 assert.equal(phase('02:00'),'sleep');assert.equal(phase('06:40'),'soon');assert.equal(phase('06:45'),'up');assert.equal(phase('14:00'),'day');assert.equal(phase('19:05'),'evening');assert.equal(phase('19:30'),'sleep');
 // After bedtime the time of the next morning counts.
 assert.deepEqual(roomPhase(view,minutes('23:30')),{phase:'sleep',left:480,at:'07:30'});assert.equal(roomPhase({...view,winddown:0},minutes('19:05')).phase,'day');
});
test('a medicine is only saved with everything a reminder needs',async()=>{
 const {draftError}=await at('care-ui'),d={name:'Vitamin',kind:'daily',times:['08:00'],weekdays:[],start:'',end:''},error=x=>draftError({...d,...x},en);
 assert.equal(error({}),'');assert.match(error({name:'  '}),/name/);assert.match(error({times:[]}),/time/);assert.match(error({times:['08:00','']}),/time/);assert.equal(error({kind:'needed',times:[]}),'');
 assert.match(error({kind:'weekdays'}),/weekday/);assert.match(error({kind:'interval'}),/start date/);assert.match(error({start:'2026-12-05',end:'2026-12-01'}),/before the start/);
});
test('"Today" collects due, overdue and important entries and leaves work lists out at the weekend',async()=>{
 const {todayItems,openItems}=await at('todos-ui'),item=(id,x={})=>({id,done:false,star:false,due:'',time:'',...x});
 const work={id:'w',workdays:true,items:[item('a',{due:'2026-12-04'}),item('b',{due:'2026-12-07',time:'14:00'}),item('c',{due:'2026-12-09'}),item('d',{due:'2026-12-07',done:true})]},own={id:'o',workdays:false,items:[item('e'),item('f',{star:true}),item('g',{due:'2026-12-07',time:'09:00'})]};
 assert.deepEqual(todayItems([work,own],'2026-12-07').map(x=>x.item.id),['a','g','b','f']);
 assert.deepEqual(todayItems([work,own],'2026-12-06').map(x=>x.item.id),['f'],'Sunday');assert.deepEqual(openItems(own).map(x=>x.id),['f','e','g']);
});
test('the diary as a table opens safely in a spreadsheet',async()=>{
 const {cycleCsv}=await at('cycle-ui'),text=cycleCsv({'2026-12-02':{feel:4,flow:2,body:{cramps:2},note:'=1+1; "so"'},'2026-12-01':{feel:2}},en),rows=text.slice(1).trimEnd().split('\r\n');
 assert.equal(text[0],'\ufeff');assert.equal(rows.length,3);assert.match(rows[0],/^Date;Bleeding;/);assert.match(rows[1],/^2026-12-01;/);assert.match(rows[2],/Cramps \(moderate\)/);assert.ok(rows[2].includes(`"'=1+1; ""so"""`),rows[2]);
});
test('widgets count tasks per room, meals of the week and minutes per person',async()=>{
 const {roomRows,weekMeals,balanceRows}=await at('module-widgets'),row=(id,x)=>({id,date:'2026-12-06',...x}),data={today:'2026-12-06',people:[{id:'a'},{id:'b'}],
  rows:[row('1',{room_ids:['k','b'],room_names:['Kitchen','Bath']}),row('2',{room_id:'k',room_name:'Kitchen'}),row('3',{room_id:'b',room_name:'Bath',done:true}),row('4',{room_id:'b',room_name:'Bath',date:'2026-12-08'})],overdue:[row('1',{room_id:'k',room_name:'Kitchen'})],
  calendar_meals:[{date:'2026-12-13',slot:'lunch'},{date:'2026-12-07',slot:'dinner'},{date:'2026-12-07',slot:'lunch'},{date:'2026-12-05',slot:'lunch'}],statistics:[0,0,0,0,{people:[{id:'a',planned:60,organisation:30},{id:'b',planned:30},{id:'gone',planned:500}]}]};
 assert.deepEqual(roomRows(data).map(x=>[x.name,x.tasks.length]),[['Kitchen',2],['Bath',1]]);assert.deepEqual(weekMeals(data).map(x=>x.date+x.slot),['2026-12-07lunch','2026-12-07dinner']);
 assert.deepEqual(balanceRows(data).rows.map(x=>[x.id,x.minutes,x.share]),[['a',90,75],['b',30,25]]);assert.equal(balanceRows({today:'2026-12-06'}).total,0);
});
// "invalid" only answers another household, no person ever reads it. The two English ones answer the Home Assistant action.
test('every message of these areas is known in English',async()=>{
 const {SERVER_MESSAGES,serverMessage}=await at('server-messages'),quiet=new Set(['too_early','locked','invalid','fed_recently','Pet not found. Use its name as in Alltagshub.','Person not found.']),missing=[];
 for(const file of ['care','cycle','pets','todos','moving','links','stays','link_lists','messages','message_media','link_service'])for(const [,text] of (await readFile(new URL('../custom_components/haushalt_planer/'+file+'.py',import.meta.url),'utf8')).matchAll(/raise (?:ValueError|PermissionError)\('([^']+)'\)/g))if(!text.startsWith('Ungültig')&&!quiet.has(text)&&!SERVER_MESSAGES[text])missing.push(file+': '+text);
 assert.deepEqual(missing,[]);const say=(language,text)=>serverMessage({hass:{locale:{language}}},Error(text));
 assert.equal(say('de','Liste nicht gefunden.'),'Liste nicht gefunden.');assert.equal(say('fr','Liste nicht gefunden.'),'List not found.');assert.equal(say('en','Ungültiger Tag.'),'Please check your input.');assert.equal(say('en','Something else'),'Something else');
});
test('an iPhone records voice messages as MP4, and nothing is offered without a recorder or https',async()=>{
 const {canRecord,record}=await at('message-media');let stopped=0;
 class Recorder{static isTypeSupported(x){return x==='audio/mp4'}constructor(stream,options){this.mimeType=options.mimeType;this.state='inactive'}start(){this.state='recording'}stop(){this.state='inactive';this.ondataavailable({data:new Blob(['sound'])});this.onstop()}}
 class Reader{readAsDataURL(blob){blob.arrayBuffer().then(b=>{this.result='data:'+blob.type+';base64,'+Buffer.from(b).toString('base64');this.onload()})}}
 const w={isSecureContext:true,navigator:{mediaDevices:{getUserMedia:async()=>({getTracks:()=>[{stop:()=>stopped++}]})}},MediaRecorder:Recorder,Blob,FileReader:Reader,URL:{createObjectURL:()=>'blob:x'},setInterval:()=>0,clearInterval(){}},p=x=>({ownerDocument:{defaultView:{...w,...x}}});
 assert.equal(canRecord(p()),true);assert.equal(canRecord(p({MediaRecorder:undefined})),false);assert.equal(canRecord(p({isSecureContext:false})),false);assert.equal(canRecord(p({navigator:{}})),false);
 const run=await record(p(),()=>{});await new Promise(r=>setTimeout(r,600));run.done();const voice=await run.result;
 assert.deepEqual([voice.kind,voice.mime,Buffer.from(voice.data,'base64').toString(),stopped],['voice','audio/mp4','sound',1]);assert.ok(voice.secs>=.5);
});
