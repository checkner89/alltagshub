import {test} from 'node:test';
import assert from 'node:assert/strict';
import {eventsOn,busyEvening,nextDay,hourIn} from '../custom_components/haushalt_planer/static/tomorrow-ui.js';
import {slowDevice,cleanDevice} from '../custom_components/haushalt_planer/static/device-ui.js';
import {deviceChoices,numericDevice,buildDeviceTask} from '../custom_components/haushalt_planer/static/home-devices.js';

const zone='Europe/Berlin';
test('tomorrow follows the calendar and the time zone of the home',()=>{
 assert.equal(nextDay('2026-12-31'),'2027-01-01');assert.equal(nextDay('2028-02-28'),'2028-02-29');
 assert.equal(hourIn(zone,new Date('2026-12-07T16:00:00Z')),17);assert.equal(hourIn(zone,new Date('2026-07-07T15:00:00Z')),17);assert.equal(hourIn(zone,new Date('2026-12-07T23:10:00Z')),0);
});
test('events of a day include long ones and leave out neighbours',()=>{
 const rows=eventsOn([
  {summary:'Football',start:'2026-12-08T17:00:00+01:00',end:'2026-12-08T18:30:00+01:00'},
  {summary:'Trip',start:'2026-12-07',end:'2026-12-09'},
  {summary:'Yesterday',start:'2026-12-07',end:'2026-12-08'},
  {summary:'Until midnight',start:'2026-12-07T20:00:00+01:00',end:'2026-12-08T00:00:00+01:00'},
  {summary:'Night shift',start:'2026-12-07T22:00:00+01:00',end:'2026-12-08T06:00:00+01:00'},
  {summary:'UTC',start:'2026-12-07T23:30:00Z',end:'2026-12-08T00:30:00Z'},
  {summary:'Broken'},null],'2026-12-08',zone);
 assert.deepEqual(rows.map(x=>x.title),['Trip','Night shift','UTC','Football']);
 assert.deepEqual(rows.map(x=>[x.from,x.to]),[['',''],['','06:00'],['00:30','01:30'],['17:00','18:30']]);
});
test('only the time around dinner asks for a quick dish',()=>{
 const at=(from,to,allDay=false)=>busyEvening([{from,to,allDay}]);
 assert.equal(at('17:00','18:00'),true);assert.equal(at('16:00','16:30'),false);assert.equal(at('19:30','21:00'),false);assert.equal(at('08:00',''),true);assert.equal(at('','',true),false);assert.equal(busyEvening([]),false);
});
test('a device counts as slow only after enough slow redraws',()=>{
 assert.equal(slowDevice([900,900,900,900]),false);assert.equal(slowDevice([300,300,300,300,300]),true);assert.equal(slowDevice([20,20,2000,20,20]),false);assert.equal(slowDevice([240,240,240,240,240]),false);
 assert.equal(cleanDevice({effects:'light'}).effects,'light');assert.equal(cleanDevice({effects:'turbo'}).effects,'auto');
});
test('matching devices come first and unavailable ones last',()=>{
 const states={'light.washer':{state:'on',attributes:{}},'sensor.outside':{state:'4',attributes:{friendly_name:'Outside'}},'sensor.washer_gone':{state:'unavailable',attributes:{friendly_name:'Washer old'}},'sensor.washer_state':{state:'idle',attributes:{friendly_name:'Washer state'}}};
 assert.deepEqual(deviceChoices(states,/washer/i).map(x=>x.id),['sensor.washer_state','sensor.washer_gone','sensor.outside']);
 assert.deepEqual(deviceChoices(states,/washer/i,'outs').map(x=>x.id),['sensor.outside']);assert.deepEqual(deviceChoices(null,null),[]);
 assert.equal(numericDevice({state:'3.5',attributes:{unit_of_measurement:'W'}}),true);assert.equal(numericDevice({state:'finished',attributes:{}}),false);assert.equal(numericDevice(undefined),false);
});
test('the dialog builds a complete task and keeps what it does not show',()=>{
 const value={mode:'state',entity:'sensor.w',from:'',to:' finished ',name:' Hang up the laundry ',minutes:'10',who:'@home',notify:true,repeat:false};
 const made=buildDeviceTask(null,value);
 assert.deepEqual([made.name,made.minutes,made.allocation,made.fixed,made.event_only,made.event_notify,made.event_repeat],['Hang up the laundry',10,'home','',true,true,undefined]);
 assert.deepEqual(made.create_trigger,{entity:'sensor.w',from:'',to:'finished'});
 const changed=buildDeviceTask({...made,id:'x',room:'r',create_trigger:{entity:'sensor.w',from:'run',to:'finished'}},{...value,mode:'below',below:'5',hold:'3',who:'a',notify:false,repeat:true});
 assert.deepEqual(changed.create_trigger,{kind:'below',entity:'sensor.w',below:5,hold:3});
 assert.deepEqual([changed.id,changed.room,changed.fixed,changed.allocation,changed.event_notify,changed.event_repeat],['x','r','a','fair',undefined,true]);
});
