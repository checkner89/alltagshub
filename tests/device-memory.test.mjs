import test from 'node:test';
import assert from 'node:assert/strict';
import {DeviceMemory,belongs,deviceName,snapshot} from '../custom_components/haushalt_planer/static/device-memory.js';

const agent={iphone:'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X)',mac:'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)'};
function windowOf(values={},{userAgent=agent.iphone,touch=5,screen={width:390,height:844}}={}){
 const map=new Map(Object.entries(values));
 return {map,screen,navigator:{userAgent,maxTouchPoints:touch},setTimeout:(run,ms)=>{const x=setTimeout(run,ms);x.unref?.();return x},localStorage:{get length(){return map.size},key:i=>[...map.keys()][i],getItem:k=>map.has(k)?map.get(k):null,setItem:(k,v)=>map.set(k,String(v))}};
}
function home(user='u1'){const data=new Map(),calls=[];return {data,calls,user:{id:user},callWS:async m=>{calls.push(m);if(m.type==='frontend/set_user_data'){data.set(m.key,m.value);return null}return {value:data.get(m.key)??null}}}}

test('only display choices of this person are kept',()=>{
 for(const key of ['alltagshub:device:v1:u1','alltagshub:look:v1','alltagshub:timetable-view','alltagshub:year-review:v1:2026:u1','alltagshub:family-calendars:v1:u1'])assert.equal(belongs(key,'u1'),true,key);
 for(const key of ['alltagshub:device:v1:u2','alltagshub:shopping:v1:u1','alltagshub:access:u1','haushalt-planer-access-u1','hassTokens','alltagshub-start','alltagshub:speed:v1','alltagshub:leash:u1','alltagshub:saved:v1:u1'])assert.equal(belongs(key,'u1'),false,key);
});
test('a device keeps its name, whichever way it is held',()=>{
 assert.equal(deviceName(windowOf()),'alltagshub_iphone_390x844');
 assert.equal(deviceName(windowOf({},{screen:{width:844,height:390}})),'alltagshub_iphone_390x844');
 assert.equal(deviceName(windowOf({},{userAgent:agent.mac,screen:{width:1024,height:1366}})),'alltagshub_ipad_1024x1366');
 assert.equal(deviceName(windowOf({},{userAgent:agent.mac,touch:0,screen:{width:1440,height:900}})),'alltagshub_mac_900x1440');
 assert.equal(deviceName(windowOf({},{userAgent:agent.iphone+' Home Assistant/2026.12'})),'alltagshub_iphone_app_390x844');
});
test('settings come back after the browser forgot them',async()=>{
 const hass=home(),win=windowOf({'alltagshub:look:v1':'new','alltagshub:device:v1:u1':'{"theme":"dark"}','alltagshub:shopping:v1:u1':'secret'}),memory=new DeviceMemory(win);
 assert.equal(memory.needed(hass),false);await memory.keep(hass,10000);
 assert.deepEqual(hass.calls.map(x=>x.type),['frontend/set_user_data']);assert.equal(JSON.stringify([...hass.data.values()]).includes('secret'),false);
 // Unchanged settings are not written again, a change is.
 assert.equal(memory.keep(hass,20000),null);win.localStorage.setItem('alltagshub:look:v1','classic');assert.equal(memory.keep(hass,21000),null);await memory.keep(hass,30000);assert.equal(hass.calls.length,2);
 win.map.clear();const again=new DeviceMemory(win);assert.equal(again.needed(hass),true);await again.restore(hass);
 assert.deepEqual(snapshot(win.localStorage,'u1'),{'alltagshub:device:v1:u1':'{"theme":"dark"}','alltagshub:look:v1':'classic'});
 assert.equal(again.needed(hass),false);assert.equal(again.keep(hass,90000),null);
 // Another person or another device starts fresh.
 const other=new DeviceMemory(windowOf());const guest={...hass,user:{id:'u2'}};await other.restore(guest);assert.equal(other.win.map.get('alltagshub:device:v1:u1'),undefined);
 const wide=new DeviceMemory(windowOf({},{screen:{width:800,height:1280}}));await wide.restore(hass);assert.equal(wide.win.map.get('alltagshub:look:v1'),undefined);
});
test('foreign or oversized values are left out and errors never stop the start',async()=>{
 const win=windowOf(),hass=home();hass.data.set(deviceName(win),{settings:{hassTokens:'x','alltagshub:look:v1':5,'alltagshub:device:v1:u1':'x'.repeat(20001),'alltagshub:mobile:v1:u1':'{}'}});
 await new DeviceMemory(win).restore(hass);assert.deepEqual(Object.keys(snapshot(win.localStorage,'u1')),['alltagshub:mobile:v1:u1']);assert.equal(win.map.has('hassTokens'),false);
 const broken={user:{id:'u1'},callWS:async()=>{throw Error('unknown_command')}},memory=new DeviceMemory(windowOf());await memory.restore(broken);assert.equal(memory.needed(broken),false);
 const blocked=new DeviceMemory({navigator:{},get localStorage(){throw Error('blocked')}});assert.equal(blocked.needed(hass),false);assert.equal(blocked.keep(hass,10000),null);
});
