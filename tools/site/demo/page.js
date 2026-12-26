// The page around the demo: starts the backend in the background, then opens the real interface with an invented household.
const root=document.documentElement,{language}=root.dataset,[base,app]=[root.dataset.base,root.dataset.app].map(x=>new URL(x,location.href).href),de=language==='de',t=(a,b)=>de?a:b,$=id=>document.getElementById(id);
// The interface remembers its view on the device. In the demo that ends with the tab.
for(const name of ['localStorage','sessionStorage'])try{const kept=new Map();Object.defineProperty(window,name,{configurable:true,value:{getItem:k=>kept.has(String(k))?kept.get(String(k)):null,setItem:(k,v)=>{kept.set(String(k),String(v))},removeItem:k=>{kept.delete(String(k))},clear:()=>kept.clear(),key:i=>[...kept.keys()][i]??null,get length(){return kept.size}}})}catch{}

const worker=new Worker(`${base}worker.js?base=${encodeURIComponent(base)}&language=${language}`,{type:'module'}),waiting=new Map();let count=0,states={},person='alex',host;
const names={alex:['Alex',true],mia:['Mia',false]},stored=new Map();
const send=(message,user=person)=>new Promise((yes,no)=>{const id=++count;waiting.set(id,{yes,no});worker.postMessage({id,user,message})});
async function answer(message){
 const type=String(message?.type||'');
 if(type.startsWith('haushalt_planer/'))return send(message);
 if(type==='frontend/get_user_data')return {value:stored.get(message.key)??null};
 if(type==='frontend/set_user_data'){stored.set(message.key,message.value);return null}
 throw {code:'demo',message:t('Das geht erst mit deinem eigenen Home Assistant.','This needs your own Home Assistant.')};
}
const connection={connected:true,sendMessagePromise:answer,sendMessage(){},subscribeMessage:async()=>()=>{},subscribeEvents:async()=>()=>{},addEventListener(){},removeEventListener(){}};
const dark=matchMedia('(prefers-color-scheme:dark)');
function home(){
 const [name,admin]=names[person];
 return {connection,callWS:answer,callService:(domain,service,service_data,target)=>send({type:'call_service',domain,service,service_data,target}),callApi:async()=>{throw {code:'demo'}},states,services:{notify:{demo_phone:{}},light:{turn_on:{},turn_off:{},toggle:{}},switch:{toggle:{}}},
  user:{id:person,name,is_admin:admin,is_owner:admin,credentials:[],mfa_modules:[]},language,selectedLanguage:language,locale:{language,number_format:'language',time_format:'language',date_format:'language',first_weekday:'language',time_zone:'local'},
  config:{time_zone:Intl.DateTimeFormat().resolvedOptions().timeZone,currency:'EUR',country:'DE',unit_system:{length:'km',temperature:'°C',volume:'L',mass:'g'},components:[],state:'RUNNING',version:'demo'},
  themes:{darkMode:dark.matches,themes:{}},entities:{},devices:{},areas:{},panels:{},dockedSidebar:'always_hidden',localize:()=>''};
}
const refresh=()=>{if(host)host.hass=home()};
dark.addEventListener('change',refresh);

let hint;function note(text){const box=$('note');box.textContent=text;box.hidden=false;clearTimeout(hint);hint=setTimeout(()=>{box.hidden=true},6000)}
const elsewhere=t('Hier würde sich Home Assistant öffnen. In der Demo gibt es das nicht.','This would open Home Assistant. The demo has none.');
// Ways into Home Assistant itself lead nowhere here, so they explain themselves instead.
const outside=url=>{try{const x=new URL(url,location.href);return x.origin===location.origin&&!x.pathname.startsWith(new URL(base,location.href).pathname)&&x.pathname!==location.pathname}catch{return false}};
for(const name of ['pushState','replaceState']){const real=history[name].bind(history);history[name]=(state,title,url)=>{if(url!=null&&outside(url)){note(elsewhere);return}real(state,title,url)}}
$('app').addEventListener('click',event=>{const link=event.composedPath().find(x=>x.localName==='a'&&x.hasAttribute('href'));if(link&&outside(link.getAttribute('href'))){event.preventDefault();note(elsewhere)}},true);

worker.onmessage=async({data})=>{
 if(data.states){states={...states,...data.states};if(data.id)queueMicrotask(refresh)}
 if(data.id){const row=waiting.get(data.id);waiting.delete(data.id);if(data.error)row?.no(data.error);else row?.yes(data.result);return}
 if(data.loaded!==undefined){$('bar').value=data.loaded*.8;return}
 if(data.step){$('bar').value=.85;$('step').textContent=t('Die Familie zieht ein …','The family is moving in …');return}
 if(data.failed){fail(data.failed);return}
 if(data.ready){
  states=data.ready;$('bar').value=1;
  try{await import(app)}catch(error){fail(String(error?.message||error));return}
  host=document.createElement('haushalt-planer-panel-v049');host.narrow=false;host.hass=home();$('app').append(host);$('load').remove();root.dataset.open='';
 }
};
worker.onerror=event=>fail(event.message||'');
function fail(reason){const box=$('load');if(!box)return;console.error(reason);$('bar').remove();$('step').textContent=t('Die Demo lässt sich in diesem Browser gerade nicht öffnen. Ein aktueller Browser hilft meistens.','The demo cannot be opened in this browser right now. An up-to-date browser usually helps.');$('again').hidden=false}
$('again').addEventListener('click',()=>location.reload());$('reset').addEventListener('click',()=>location.reload());
$('who').addEventListener('change',event=>{person=event.target.value;refresh()});
