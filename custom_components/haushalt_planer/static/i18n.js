// Additional interface languages (French, Dutch, Polish, Danish, Spanish, Italian, Swedish) on top of the English build.
// The panel renders in English; this layer replaces every known English text in the
// shadow DOM (text nodes and placeholder/title/aria-label) with the target language,
// including texts that are added later by modules. Dictionaries live in i18n-<lang>.js.
// User content stays untouched unless it is exactly a known interface phrase.

import {priced,unpriced} from './money.js?v=0.92.0-beta.11';
export const EXTRA_LANGUAGES=['fr','nl','pl','da','es','it','sv'];

export function uiLanguage(hass){
 const l=String(hass?.locale?.language||hass?.language||globalThis.navigator?.language||'en').toLowerCase();
 if(l.startsWith('de'))return 'de';
 for(const x of EXTRA_LANGUAGES)if(l.startsWith(x))return x;
 return 'en';
}

const loaded=new Map();
export function loadDictionary(lang,version=''){
 if(!EXTRA_LANGUAGES.includes(lang))return Promise.resolve(null);
 if(!loaded.has(lang))loaded.set(lang,import('./i18n-'+lang+'.js'+(version?'?v='+version:'')).then(m=>compile(m.default)));
 return loaded.get(lang);
}

const SPLIT=/(\s+·\s+|\s+\/\s+|\s+–\s+|\s+—\s+|:\s+|\s+\(|\)\s*|\n+)/;
const NUMBER=/([+\-−]?\d+(?:[.,:]\d+)*\s*%?)/;
const SKIP=new Set(['STYLE','SCRIPT','TEXTAREA','CODE','PRE']);
const ATTRS=['placeholder','title','aria-label'];

export function compile(raw){
 const strings=new Map(Object.entries(raw.strings||{}));
 // "Label: value" is split at the colon, so the label alone has to be known as well.
 for(const [k,v] of [...strings]){const m=k.match(/^(.*[^\s:]):\s*$/);if(m&&!strings.has(m[1]))strings.set(m[1],v.replace(/\s*:\s*$/,''))}
 // Headings and buttons are in Title Case ("Shopping List"). Inside a longer text the same words stand as "Shopping list" or "shopping list".
 const loose=new Map([...strings].filter(([k])=>/\s\S*\p{Lu}/u.test(k)).map(([k,v])=>[k.toLowerCase(),v]));
 const find=k=>{const v=strings.get(k);if(v!==undefined||!k.includes(' '))return v;const x=loose.get(k.toLowerCase());return x===undefined?x:/^\p{Ll}/u.test(k)?x.charAt(0).toLowerCase()+x.slice(1):x};
 const start=k=>strings.get(k+' ')??(strings.has(k)?strings.get(k)+' ':null);
 const words=raw.words||{};
 const plurals=raw.plurals||{};
 // Polish: 1 → one, 2-4 (not 12-14) → few, else many.
 const form=n=>n===1?0:(n%10>=2&&n%10<=4&&(n%100<12||n%100>14))?1:2;
 const wordRe=Object.keys(words).length?new RegExp('\\b('+Object.keys(words).sort((a,b)=>b.length-a.length).map(w=>w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')(?![\\p{L}])','gu'):null;
 const exact=core=>{
  const known=find(core);if(known!==undefined)return known;
  const plus=core.match(/^([+\-−]\s*)(.+)$/);if(plus&&find(plus[2])!==undefined)return plus[1]+find(plus[2]);
  const tick=core.match(/^(✓\s+)(.+)$/);if(tick){const v=exact(tick[2])??piece(tick[2],true);if(v!=null)return tick[1]+v}
  // "Help for tasks", "Type of entry": a fixed start with a known word behind it.
  const lead=core.match(/^(Help for|Type of|Hidden from) (.+)$/);if(lead&&strings.has(lead[1]))return strings.get(lead[1])+' '+(exact(lead[2])??lead[2]);
  // "Week A", "Only in week B": the letter of a week that takes turns.
  const turn=core.match(/^(Week|Only in week) ([A-D])$/);if(turn){const head=start(turn[1])??(words[turn[1]]?words[turn[1]]+' ':null);if(head!==null)return head+turn[2]}
  // "Done by Alex": the name stays as it is. "Move to Tue 5 Jan": only in front of a date, never in front of other words.
  const who=core.match(/^(Done by|Linked to vehicle|Done today\?) (.+)$/);if(who&&start(who[1])!==null)return start(who[1])+who[2];
  const when=core.match(/^(until|from|Through|Cancel by|Suggested|Move to|Expenses compared with|Due on|Overdue since|Unchanged since|Next heat around|Last|Recorded\. The last day was) ((?:\p{L}{2,12}\.?,? )?\d.{0,24})$/u)||core.match(/^(Expenses compared with) (\p{L}{3,12}\.? \d{4})$/u);if(when&&start(when[1])!==null)return start(when[1])+(piece(when[2],true)??when[2]);
  const next=core.match(/^(.+\.) Next due on (.+)\.$/);if(next&&start('Next due on')!==null)return (exact(next[1])??next[1])+' '+start('Next due on')+(piece(next[2],true)??next[2])+(next[2].endsWith('.')?'':'.');
  // "Task created. Today with Alex.": who has a new task and when. The name stays as it is.
  const made=core.match(/^(Task created\.) (.+?)(?: with (.+))?\.$/);if(made&&strings.has('with a person'))return (exact(made[1])??made[1])+' '+(exact(made[2])??piece(made[2],true)??made[2])+(!made[3]?'':made[3]==='you'?' '+strings.get('with you'):' '+strings.get('with a person')+' '+made[3])+'.';
  // "Thu 24 Dec to Fri 25 Dec" and "17:00 to 18:30": days and times need different words in some languages.
  const days=core.match(/^((?:\p{L}{2,12}\.?,? )?\d{1,2} \p{L}{3,12}\.?(?: \d{4})?) to ((?:\p{L}{2,12}\.?,? )?\d{1,2} \p{L}{3,12}\.?(?: \d{4})?)$/u);if(days&&strings.has('to a day'))return (piece(days[1],true)??days[1])+' '+strings.get('to a day')+' '+(piece(days[2],true)??days[2]);
  const hours=core.match(/^(\d{1,2}[:.]\d{2}(?:\s?[AP]M)?) to (\d{1,2}[:.]\d{2}(?:\s?[AP]M)?)$/i);if(hours&&strings.has('to a time'))return hours[1]+' '+strings.get('to a time')+' '+hours[2];
  // Greeting with a name: only the greeting is ours.
  const hello=core.match(/^(Good (?:morning|afternoon|evening|night)|Hello|Hi|(?:Merry|Happy) [^,]+), (.+)$/);if(hello&&strings.has(hello[1]))return strings.get(hello[1])+', '+hello[2];
  const stripped=core.replace(/[\s:·…]+$/,'');if(stripped!==core&&strings.has(stripped))return strings.get(stripped)+core.slice(stripped.length);
  const lower=core.charAt(0).toLowerCase()+core.slice(1),upper=core.charAt(0).toUpperCase()+core.slice(1);
  if(lower!==core&&strings.has(lower)){const v=strings.get(lower);return v.charAt(0).toUpperCase()+v.slice(1)}
  if(upper!==core&&strings.has(upper)){const v=strings.get(upper);return v.charAt(0).toLowerCase()+v.slice(1)}
  // Connected households: "Photo from Ruth", "Tonight with us", "Mila is calling you." The name stays as it is.
  const far=core.match(/^(Photo from|Message from|New entry for|Appointments of|New proposal from|React with|Tonight|goes to|still open at|Valid until|Paused until|Started over on|No connection since|No connection, last seen|written at|next at) (.+)$/)||core.match(/^(last) (\d.*|yesterday.*)$/i)||core.match(/^(with) (\p{Lu}.{0,60})$/u);if(far&&start(far[1])!==null)return start(far[1])+(exact(far[2])??far[2]);
  // Shared flat: "You get €20", "Paid by Alex", "Taken until 20:00", "Used 12 kWh". What follows is a name, a day or a number.
  const flat=core.match(/^(You get|You owe|you owe|Money back to|Changed by|Paid by|Welcome,|held by|by|Option|For) ((?:\p{Lu}|\d|[€$£])[^·]*)$/u)||core.match(/^(Next time|Moved in on|Moved out on|Paid on|Taken until|taken until|Free until|Until|your share|per day|Used) ((?:\p{L}{2,12}\.?,? )?[€$£]?\d[^·]*)$/u);if(flat&&start(flat[1])!==null){const used=flat[1]==='Used'&&flat[2].match(/^(.+), (per day .+)$/);return start(flat[1])+(used?used[1]+', '+(exact(used[2])??used[2]):piece(flat[2],true)??flat[2])}
  const over=core.match(/^((?:\p{L}{2,12}\.?,? )?(?:\d{1,2} \p{L}+\.? )?\d{1,2}[:.]\d{2}) to ((?:tomorrow |\p{L}{2,12}\.?,? )?(?:\d{1,2} \p{L}+\.? )?\d{1,2}[:.]\d{2})$/u);if(over&&strings.has('to a time'))return (piece(over[1],true)??over[1])+' '+strings.get('to a time')+' '+(piece(over[2],true)??over[2]);
  const limit=core.match(/^(Here at most) (\d+) (hours? at a time\.)$/);if(limit&&start(limit[1])!==null&&strings.has(limit[3]))return start(limit[1])+limit[2]+' '+strings.get(limit[3]);
  const owes=core.match(/^(.{1,60}?) (still gets|still owes) ([^ ].*)$/);if(owes&&start(owes[2])!==null&&/\d/.test(owes[3]))return owes[1]+' '+start(owes[2])+owes[3];
  const does=core.match(/^(.{1,60}?) (is (?:calling you|calling|on the way|coming to you)\.|cannot be reached right now\.|kindly reminds you of your medicines\.)$/);if(does&&strings.has(does[2]))return does[1]+' '+strings.get(does[2]);
  const euro=unpriced(core);if(euro!==core&&strings.has(euro))return priced(strings.get(euro));
  return undefined;
 };
 const piece=(text,loose)=>{
  const core=text.trim();if(!core)return null;
  const at=text.indexOf(core),wrap=v=>text.slice(0,at)+v+text.slice(at+core.length);
  const hit=exact(core);if(hit!==undefined)return wrap(hit);
  if(!loose)return null;
  if(/\d/.test(core)){
   let changed=false;
   let last=null;const out=core.split(NUMBER).map(p=>{const t=p.trim();if(!t)return p;if(/^[+\-−]?\d/.test(t)){last=/^\d+$/.test(t)?Number(t):null;return p}const n=last;last=null;if(n!==null&&plurals[t]){changed=true;return p.replace(t,plurals[t][form(n)])}const v=exact(t);if(v!==undefined){changed=true;return p.replace(t,v)}if(wordRe){const w=p.replace(wordRe,m=>words[m]);if(w!==p){changed=true;return w}}return p});
   if(changed)return wrap(out.join(''));
  }
  if(words[core])return wrap(words[core]);
  return null;
 };
 const translate=text=>{
  if(typeof text!=='string'||!/[A-Za-z]/.test(text))return null;
  const whole=piece(text,false);if(whole!==null)return whole;
  if(SPLIT.test(text)){
   let changed=false;
   const out=text.split(SPLIT).map((p,i)=>{if(i%2===1||!p)return p;const v=piece(p,true);if(v!==null){changed=true;return v}return p});
   if(changed)return out.join('');
  }
  return piece(text,true);
 };
 return {translate,size:strings.size};
}

function skipped(node){
 for(let el=node.nodeType===1?node:node.parentElement;el;el=el.parentElement){
  if(SKIP.has(el.tagName)||el.isContentEditable||el.hasAttribute?.('data-no-i18n'))return true;
 }
 return false;
}

export function attachTranslator(root,dict){
 if(!root||!dict)return ()=>{};
 const set=new WeakMap();
 // "Open" is a state in a list and an action on a button. Other languages have two words for it.
 const act=(el,v)=>{if(!/^\s*Open(?=\s*$|: (?!\d)| · )/.test(v)||!/^(BUTTON|A)$/.test(el?.tagName||'')||el.hasAttribute('aria-pressed')||el.hasAttribute('aria-selected'))return null;const word=dict.translate('Open (button)'),rest=v.replace(/^\s*Open/,'');return word&&v.match(/^\s*/)[0]+word+(rest.trim()?dict.translate(rest)??rest:rest)};
 const text=node=>{
  const v=node.nodeValue;if(!v||set.get(node)===v||skipped(node))return;
  const t=act(node.parentElement,v)??dict.translate(v);if(t!==null&&t!==v){set.set(node,t);node.nodeValue=t}
 };
 const attrs=el=>{
  for(const a of ATTRS){const v=el.getAttribute?.(a);if(!v)continue;if(el.__i18n?.[a]===v)continue;const t=act(el,v)??dict.translate(v);if(t!==null&&t!==v){(el.__i18n||(el.__i18n={}))[a]=t;el.setAttribute(a,t)}}
 };
 const walk=start=>{
  if(start.nodeType===3){text(start);return}
  if(start.nodeType!==1&&start.nodeType!==11)return;
  if(start.nodeType===1){if(SKIP.has(start.tagName)){if(start.tagName==='TEXTAREA')attrs(start);return}attrs(start)}
  const w=document.createTreeWalker(start,NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT,{acceptNode:n=>{if(n.nodeType===1&&SKIP.has(n.tagName)){if(n.tagName==='TEXTAREA')attrs(n);return NodeFilter.FILTER_REJECT}return NodeFilter.FILTER_ACCEPT}});
  for(let n=w.nextNode();n;n=w.nextNode()){if(n.nodeType===3)text(n);else attrs(n)}
 };
 const obs=new MutationObserver(list=>{
  for(const m of list){
   if(m.type==='characterData')text(m.target);
   else if(m.type==='attributes')attrs(m.target);
   else for(const n of m.addedNodes)walk(n);
  }
 });
 walk(root);
 obs.observe(root,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:ATTRS});
 return ()=>obs.disconnect();
}
