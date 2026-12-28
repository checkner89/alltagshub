// The first answers of a start are asked for while the interface is still loading, instead of afterwards.
// An answer belongs to the connection that asked, is used at most once and only while it is fresh.
const FIRST=[{type:'haushalt_planer/get'},{type:'haushalt_planer/dashboard',payload:{action:'get'}}];
const FRESH=20000;
// A child, a guest and a wall screen have no layout of their own. Asking for one would only be refused, so the device remembers that.
// Until it knows, only an administrator is asked for early. Everybody else waits for the first answer, which says who they are.
const NO_LAYOUT='alltagshub:no-layout:v1',OWN_LAYOUT='alltagshub:own-layout:v1';let admin=false;
const first=()=>{try{return globalThis.localStorage?.getItem(NO_LAYOUT)||!admin&&!globalThis.localStorage?.getItem(OWN_LAYOUT)?FIRST.slice(0,1):FIRST}catch{return FIRST.slice(0,1)}};
export function rememberLayout(own){try{const s=globalThis.localStorage;s?.removeItem(own?NO_LAYOUT:OWN_LAYOUT);s?.setItem(own?OWN_LAYOUT:NO_LAYOUT,'1')}catch{}}
const asked=new Map();
const usable=(entry,conn)=>!!entry&&entry.conn===conn&&conn?.connected!==false&&Date.now()-entry.at<FRESH;
export function askEarly(conn,isAdmin=false){
 admin=isAdmin===true;
 if(typeof conn?.sendMessagePromise!=='function'||earlyAsked(conn))return;
 for(const message of first()){
  const entry={conn,at:Date.now()};
  entry.answer=conn.sendMessagePromise({...message}).then(value=>({value}),()=>null);
  asked.set(JSON.stringify(message),entry);
 }
 globalThis.setTimeout?.(()=>{for(const [key,entry] of asked)if(entry.conn===conn&&Date.now()-entry.at>=FRESH)asked.delete(key)},FRESH+50)?.unref?.();
}
/** True while the first answers are on their way or waiting. An empty page is then not worth drawing. */
export function earlyAsked(conn){return first().every(message=>usable(asked.get(JSON.stringify(message)),conn))}
/** Resolves when the first answers are here or cannot be had, at the latest after the given time. */
export function earlyAnswers(conn,limit){
 const open=[...asked.values()].filter(entry=>usable(entry,conn)).map(entry=>entry.answer);
 return Promise.race([Promise.all(open),new Promise(yes=>{globalThis.setTimeout(yes,limit)})]);
}
/** Puts files on the device without using them. Only Alltagshub's own versioned files, one after the other. */
export async function download(files,get=globalThis.fetch){
 if(globalThis.navigator?.connection?.saveData||!files?.length||!files.every(x=>/^\/haushalt_planer_static\/(?:[\w.-]+\.js\?v=\d[\w.-]*|app\/panel\.js\?v=\d[\w.-]*|app\/part-[A-Z0-9]{8}\.js)$/.test(x)))return false;
 for(const file of files){const answer=await get(file,{priority:'low'});await answer.arrayBuffer();if(!answer.ok)return false}
 return true;
}
let prepared='';
/**
 * After an update of Alltagshub the server restarts and the connection comes back. That is the moment to fetch
 * the new version in the background, so that the next start finds it on the device. The open page stays as it is.
 */
export async function fetchNext(version,language,get=globalThis.fetch){
 const text=await get('/haushalt_planer_static/start.js',{cache:'no-cache'}).then(r=>r.ok?r.text():'');
 const next=/VERSION='(\d[\w.-]*)'/.exec(text)?.[1],files=/FILES=(\{.*?\})/.exec(text)?.[1];
 if(!next||!files||next===version||next===prepared||!await download(JSON.parse(files)[language],get))return '';
 return prepared=next;
}
/** Home Assistant answers before all of its parts are ready, hence the second look. */
export function watchVersion(conn,version,language,done=()=>{}){
 let timers=[];
 conn?.addEventListener?.('ready',()=>{
  timers.forEach(globalThis.clearTimeout);
  timers=[20000,90000].map(wait=>globalThis.setTimeout(()=>fetchNext(version,language).then(next=>{if(next)done(next)}).catch(()=>{}),wait));
 });
}
/** Any other request, for example with an unlocked session, and any failed answer goes the normal way. */
export async function sendFirst(conn,message,send){
 const key=JSON.stringify(message),entry=asked.get(key);
 if(!entry)return send(message);
 asked.delete(key);
 const early=usable(entry,conn)?await entry.answer:null;
 return early?early.value:send(message);
}
