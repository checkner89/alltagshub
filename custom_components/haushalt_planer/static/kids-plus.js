// Child dashboards: big picture cards for children who cannot read yet and a
// guided routine mode that shows one step at a time. Both only reuse the
// existing child actions (checklist_toggle, toggle); nothing new is stored on
// the server. The picture setting is kept per device and account.
import {childTaskIcon} from './experience-ui.js?v=0.85.0';
const installed=new WeakSet();
const routines=new WeakMap();

function storageKey(p){return 'alltagshub:kids:v1:'+(p.hass?.user?.id||'')}
export function pictureMode(p,mode){
 let saved=null;try{saved=JSON.parse(p.ownerDocument.defaultView.localStorage.getItem(storageKey(p))||'null')}catch{}
 if(typeof saved?.pictures==='boolean')return saved.pictures;
 return mode==='adventure';
}
function savePictureMode(p,value){try{p.ownerDocument.defaultView.localStorage.setItem(storageKey(p),JSON.stringify({pictures:value}))}catch{}}

function el(p,tag,text,cls){const e=p.ownerDocument.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e}

export function speak(p,text){
 const w=p.ownerDocument.defaultView,synth=w?.speechSynthesis;if(!synth||!w.SpeechSynthesisUtterance||!text)return false;
 const lang=p.getAttribute('lang')==='en'?'en':'de';
 const voice=synth.getVoices().find(v=>v.localService===true&&v.lang.toLowerCase().split('-')[0]===lang);if(!voice)return false;
 synth.cancel();const u=new w.SpeechSynthesisUtterance(text);u.voice=voice;u.lang=voice.lang;u.rate=0.85;synth.speak(u);return true;
}

function routineOverlay(p,t,main,young){
 const state=routines.get(p);main.ownerDocument&&p.shadowRoot.querySelector('.kid-routine')?.remove();
 if(!state)return;
 const task=(p.data?.tasks||[]).find(x=>x.id===state.id);
 if(!task){routines.delete(p);return}
 const steps=Array.isArray(task.checklist)?task.checklist:[],checked=task.checklist_done||[],next=steps.find(x=>!checked.includes(x));
 const shade=el(p,'div',null,'kid-routine');shade.setAttribute('role','dialog');shade.setAttribute('aria-modal','true');shade.setAttribute('aria-label',t('Routine: ','Routine: ')+task.name);
 const card=el(p,'div',null,'kid-routine-card');shade.append(card);
 const close=el(p,'button','✕','kid-routine-close');close.type='button';close.setAttribute('aria-label',t('Routine schließen','Close routine'));
 close.addEventListener('click',e=>{e.stopPropagation();routines.delete(p);shade.remove();p.render()});
 card.append(close,el(p,'small',task.name,'kid-routine-name'));
 const dots=el(p,'div',null,'kid-routine-dots');dots.setAttribute('aria-hidden','true');
 for(const item of steps){const d=el(p,'span',checked.includes(item)?'✓':childTaskIcon(item));d.dataset.done=String(checked.includes(item));if(item===next)d.dataset.current='true';dots.append(d)}
 if(task.done||(!next&&task.review_pending)){
  card.append(el(p,'div','🎉','kid-routine-picture'),el(p,'h2',task.review_pending?t('Super! Jetzt schaut ein Erwachsener drauf.','Great! Now an adult takes a look.'):t('Alles geschafft!','All done!'),'kid-routine-step'),dots);
  const ok=el(p,'button',t('Fertig','Done'),'active kid-routine-main');ok.type='button';ok.addEventListener('click',e=>{e.stopPropagation();routines.delete(p);shade.remove();p.render()});card.append(ok);
 }else if(next){
  const picture=el(p,'button',childTaskIcon(next),'kid-routine-picture');picture.type='button';picture.setAttribute('aria-label',t('Vorlesen: ','Read aloud: ')+next);
  picture.addEventListener('click',e=>{e.stopPropagation();speak(p,next)});
  card.append(el(p,'small',t('Schritt ','Step ')+(checked.length+1)+' / '+steps.length,'kid-routine-count'),picture,el(p,'h2',next,'kid-routine-step'),dots);
  const step=el(p,'button',young?t('Geschafft!','Done!'):t('Schritt erledigt','Step complete'),'active kid-routine-main');step.type='button';step.dataset.action='access-routine-next';step.dataset.id=task.id;
  card.append(step);
  if(checked.length){const undo=el(p,'button',t('Zurück','Back'),'kid-routine-undo');undo.type='button';undo.dataset.action='access-routine-undo';undo.dataset.id=task.id;card.append(undo)}
 }else{
  card.append(el(p,'div','⭐','kid-routine-picture'),el(p,'h2',t('Alle Schritte geschafft!','All steps done!'),'kid-routine-step'),dots);
  const finish=el(p,'button',young?t('Fertig melden','Report done'):t('Aufgabe erledigen','Complete task'),'active kid-routine-main');finish.type='button';finish.dataset.action='access-task-toggle';finish.dataset.id=task.id;card.append(finish);
 }
 (main.isConnected?main:p.shadowRoot).append(shade);
 if(state.focus!==next){state.focus=next;shade.querySelector('.kid-routine-main')?.focus({preventScroll:true})}
}

function decorate(p,t){
 const main=p.shadowRoot?.querySelector('main.child-dashboard');
 if(!main){p.shadowRoot?.querySelector('.kid-routine')?.remove();return}
 const mode=main.dataset.childDashboard,young=mode==='adventure',playful=mode!=='teen';
 if(!playful){routineOverlay(p,t,main,false);return}
 const pictures=pictureMode(p,mode);
 main.classList.toggle('child-picture-mode',pictures);
 const hero=main.querySelector('.child-hero');
 if(hero&&!hero.querySelector('[data-kid-pictures]')){
  const toggle=el(p,'button',t('🖼️ Große Bilder','🖼️ Big pictures'),'kid-picture-toggle');
  toggle.type='button';toggle.dataset.kidPictures='';toggle.setAttribute('aria-pressed',String(pictures));
  toggle.addEventListener('click',e=>{e.stopPropagation();savePictureMode(p,!pictures);p.render()});
  hero.append(toggle);
 }
 const tasks=p.data?.tasks||[];
 for(const card of main.querySelectorAll('.child-task-card')){
  const index=[...card.parentElement.querySelectorAll(':scope > .child-task-card')].indexOf(card),task=tasks[index];if(!task)continue;
  const icon=card.querySelector('.child-task-icon');
  if(pictures&&icon&&!task.done&&!card.querySelector('.kid-say')){
   const say=el(p,'button',icon.textContent,'child-task-icon kid-say');say.type='button';say.setAttribute('aria-label',t('Vorlesen: ','Read aloud: ')+task.name);
   say.addEventListener('click',e=>{e.stopPropagation();speak(p,task.name)});icon.replaceWith(say);
  }
  if(!task.done&&!task.review_pending&&Array.isArray(task.checklist)&&task.checklist.length>1&&!card.querySelector('[data-kid-routine]')){
   const start=el(p,'button',young?t('▶ Los geht’s','▶ Let’s go'):t('▶ Routine starten','▶ Start routine'),'kid-routine-start');
   start.type='button';start.dataset.kidRoutine=task.id;start.setAttribute('aria-label',t('Routine starten: ','Start routine: ')+task.name);
   start.addEventListener('click',e=>{e.stopPropagation();routines.set(p,{id:task.id});routineOverlay(p,t,main,young)});
   (card.querySelector('.access-routine-step')||card).append(start);
  }
 }
 if(!p.shadowRoot.querySelector('style[data-kids-plus]')){const s=el(p,'style',KIDS_PLUS_CSS);s.dataset.kidsPlus='';p.shadowRoot.append(s)}
 routineOverlay(p,t,main,young);
}

export const KIDS_PLUS_CSS=String.raw`
.kid-picture-toggle,.kid-routine-start{min-height:44px;padding:8px 16px;border-radius:999px;border:1px solid var(--btn-line,var(--line));background:var(--surface);color:var(--kid-ink,var(--ink));font:inherit;font-weight:650;cursor:pointer}
:host .kid-routine-start:not(#x):not(#y):not(#z){margin-top:8px;background:linear-gradient(135deg,var(--kid-a,var(--accent)),var(--kid-b,var(--accent)));border-color:transparent;color:#fff}
.child-hero .kid-picture-toggle{justify-self:start;align-self:start;grid-column:1/-1}
:host .kid-picture-toggle[aria-pressed="true"]:not(#x):not(#y):not(#z){background:var(--kid-ink,var(--ink));border-color:transparent;color:#fff}
.child-picture-mode .child-tasks{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,220px),1fr));gap:12px}
.child-picture-mode .child-tasks>h2{grid-column:1/-1}
.child-picture-mode .child-task-card:not(#x){grid-template-columns:1fr!important;justify-items:center;text-align:center}
.child-picture-mode .child-task-card .child-task-icon:not(#x){width:112px;height:112px;border-radius:28px;font-size:64px;border:0;cursor:pointer}
.child-picture-mode .child-task-card>span:not(.child-task-icon):not(#x){font-size:15px;font-weight:600}
.child-picture-mode .child-task-card>button:not(.kid-say){width:100%}
.kid-routine{position:fixed;inset:0;z-index:900;display:grid;place-items:center;padding:16px;background:color-mix(in srgb,var(--kid-c,#115e55) 30%,rgba(0,0,0,.55))}
.kid-routine-card{position:relative;display:grid;justify-items:center;gap:14px;width:min(520px,100%);max-height:100%;overflow:auto;padding:28px 24px;border-radius:28px;background:var(--surface,#fff);color:var(--kid-ink,var(--ink,#2b2620));text-align:center;box-shadow:0 24px 60px rgba(0,0,0,.3)}
:host .kid-routine-close:not(#x):not(#y):not(#z){position:absolute;inset-block-start:12px;inset-inline-end:12px;display:grid;place-items:center;width:44px!important;height:44px!important;min-height:44px;padding:0!important;border-radius:50%!important;border:1px solid var(--btn-line,var(--line))!important;background:transparent!important;color:inherit;font-size:18px;line-height:1;cursor:pointer}
.kid-routine-name,.kid-routine-count{color:var(--muted);font-size:15px}
:host .kid-routine-picture:not(#x):not(#y):not(#z){display:grid;place-items:center;width:min(220px,60vw);aspect-ratio:1;border-radius:40px;border:0;background:color-mix(in srgb,var(--kid-c,#f7c948) 30%,#fff);font-size:min(120px,30vw);line-height:1;cursor:pointer}
.kid-routine-step{margin:0;font-size:28px;line-height:1.2}
.kid-routine-dots{display:flex;flex-wrap:wrap;justify-content:center;gap:8px}
.kid-routine-dots span{display:grid;place-items:center;width:40px;height:40px;border-radius:50%;background:var(--soft,#eee);font-size:20px}
.kid-routine-dots span[data-done="true"]{background:#2ecc71;color:#fff;font-weight:800}
.kid-routine-dots span[data-current="true"]{outline:3px solid var(--kid-c,var(--accent));outline-offset:2px}
:host .kid-routine-main:not(#x):not(#y):not(#z){min-height:56px;min-width:min(280px,100%);padding:12px 28px;border-radius:999px!important;border:0!important;background:linear-gradient(135deg,var(--kid-a,var(--accent)),var(--kid-b,var(--accent)))!important;color:#fff!important;font:inherit;font-size:20px!important;font-weight:750;cursor:pointer}
:host .kid-routine-undo:not(#x):not(#y):not(#z){min-height:44px;padding:8px 18px;border-radius:999px;border:1px solid var(--btn-line,var(--line));background:transparent;color:inherit;font:inherit;font-weight:600;cursor:pointer}
@media (prefers-reduced-motion:no-preference){:host .kid-routine-picture:not(#x):not(#y):not(#z){animation:kid-pop .35s ease-out}@keyframes kid-pop{from{transform:scale(.85);opacity:.4}to{transform:scale(1);opacity:1}}}
`;

export function installKidsPlus(Panel,lang){
 if(installed.has(Panel))return;installed.add(Panel);
 const t=(de,en)=>lang==='de'?de:en;
 const render=Panel.prototype.render;
 Panel.prototype.render=function(...args){const out=render.apply(this,args);try{decorate(this,t)}catch(err){console.warn('Alltagshub kids view',err)}return out};
}
