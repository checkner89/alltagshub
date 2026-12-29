// A short moment when a task is ticked off: confetti or one small picture that fits the day of the household.
// Loaded only once somebody has switched it on. Nothing is requested and nothing runs on its own.
import {MOTIFS,motifOf} from './seasonal-greetings.js?v=0.93.0-beta.2';

const GOLD='#e9a92b',GREEN='#5f8f4e',CORAL='#dc6746',DARK='#193f39',WOOD='#8a5742',ICE='#5f9fc6';
const p=(d,fill,more='')=>'<path d="'+d+'" fill="'+fill+'" '+more+'/>',line=(d,colour,w=2)=>'<path d="'+d+'" fill="none" stroke="'+colour+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round"/>',dot=(x,y,r,fill)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'"/>';
const turn=(n,f)=>Array.from({length:n},(_,i)=>'<g transform="rotate('+360/n*i+')">'+f+'</g>').join('');
const ART={
 crystal:turn(6,line('M0 0V-16M0-10l-4-4M0-10l4-4',ICE,2.2)),
 leafLeft:p('M0 10C-14 8-17-4-14-12-5-11 2-3 0 10Z',GREEN)+line('M0 10C-4 2-8-4-12-9','#dcebcf',1.4),
 leafRight:p('M0 10C14 8 17-4 14-12 5-11-2-3 0 10Z','#7fae62')+line('M0 10C4 2 8-4 12-9','#eef6e4',1.4),
 flower:turn(5,'<ellipse cx="0" cy="-8" rx="5" ry="7.5" fill="#e88ba0"/>')+dot(0,0,4.6,GOLD),
 ears:'<ellipse cx="-6" cy="-15" rx="3.6" ry="10" fill="#b98f73" transform="rotate(-10 -6 -8)"/><ellipse cx="6" cy="-15" rx="3.6" ry="10" fill="#b98f73" transform="rotate(12 6 -8)"/><ellipse cx="-6.4" cy="-14" rx="1.5" ry="6.4" fill="#f0c3bd" transform="rotate(-10 -6 -8)"/><ellipse cx="6.4" cy="-14" rx="1.5" ry="6.4" fill="#f0c3bd" transform="rotate(12 6 -8)"/>',
 egg:p('M0-13C8-13 12-2 12 4A12 12 0 0 1-12 4C-12-2-8-13 0-13Z','#f2c45b')+p('M-11.6 0q4-4 7.7 0t7.7 0 7.8 0q.6 3 .3 5.5-4 4-7.9 0t-7.8 0-8.1 0Q-12.3 3-11.6 0Z',CORAL)+dot(-4,-6,1.7,DARK)+dot(4,-6,1.7,DARK)+dot(-5,10.5,1.6,DARK)+dot(1,12,1.6,DARK)+dot(6.5,9.8,1.6,DARK),
 sun:dot(0,0,10,GOLD)+dot(-3,-3,3.4,'#f7d480'),
 rays:line('M0-14V-20M-12-9l-4.6-4.4M12-9l4.6-4.4',GOLD,2.8),
 oak:p('M0 14C-3 9-9 11-10 6-15 4-11-1-13-4-10-9-6-6-5-11-2-15 2-15 5-11 6-6 10-9 13-4 11-1 15 4 10 6 9 11 3 9 0 14Z','#b9652f')+line('M0 17V-9M0 3l-6-4M0 3l6-4',WOOD,1.4),
 maple:p('M0-16 3-9 8-11 7-4 14-4 10 2 12 5 3 7 0 11-3 7-12 5-10 2-14-4-7-4-8-11-3-9Z',GOLD)+line('M0 16V-6',WOOD,1.5),
 bat:p('M-5-7-3-3h6l2-4 1 7C6 6 3 10 0 10S-6 6-6 0Z','#40375c')+dot(-2,0,1.1,'#f7d480')+dot(2,0,1.1,'#f7d480'),
 wingLeft:p('M-3 0C-9-9-16-9-20-6-17-4-17 0-18 3-14 1-12 3-11 6-9 3-6 4-3 6Z','#574b7d'),
 wingRight:p('M3 0C9-9 16-9 20-6 17-4 17 0 18 3 14 1 12 3 11 6 9 3 6 4 3 6Z','#574b7d'),
 star:turn(8,p('M0-17 4-4H0Z','#f4c659')+p('M0-17-4-4H0Z','#cf8f1d'))+dot(0,0,2.4,'#fbe6ad'),
 santa:p('M-11 14C-11 3-6 0 0 0S11 3 11 14Z',CORAL)+p('M-12 11h24v4h-24Z','#fff')+dot(0,-5,8,'#f2c3a4')+p('M-8-5C-9 5-4 8 0 8S9 5 8-5C5-1-5-1-8-5Z','#fff','stroke="#c9c2b6" stroke-width=".8"')+dot(-3,-6,1.2,DARK)+dot(3,-6,1.2,DARK)+dot(0,-3.6,1.6,'#d98a70'),
 hat:p('M-8-9C-6-18 4-20 11-13 8-14 6-13 8-9Z',CORAL)+p('M-9.5-11.5h19v4h-19Z','#fff','stroke="#c9c2b6" stroke-width=".8"')+dot(11.4,-12,2.8,'#fff'),
 rocket:line('M0 6V18',WOOD,2)+p('M-4-5h8v12h-8Z',CORAL)+p('M-5-5 0-14 5-5Z',DARK)+p('M-4 0h8v2.6h-8Z',GOLD),
 spark:p('M0-6 1.6-1.6 6 0 1.6 1.6 0 6-1.6 1.6-6 0-1.6-1.6Z',GOLD)
};
// One part: picture, size in px, steps of [time 0 to 1, x, y, degrees, size, opacity, width].
const up='cubic-bezier(.2,.7,.3,1)',soft='ease-in-out';
const FX={
 winter:[750,['crystal',26,soft,[0,-4,0,0,.4,0],[.35,-20,-34,60,1,1],[1,-34,6,150,.9,0]],['crystal',18,soft,[0,0,0,0,.4,0],[.4,4,-46,-50,1,1],[1,14,-4,-130,.9,0]],['crystal',22,soft,[0,4,0,0,.4,0],[.3,26,-28,40,1,1],[1,40,10,120,.9,0]]],
 spring:[650,['leafLeft',34,up,[0,0,-6,40,.1,0],[.4,-8,-16,0,1,1],[.8,-8,-16,0,1,1],[1,-8,-18,0,1,0]],['leafRight',34,up,[0,0,-6,-40,.1,0],[.45,8,-16,0,1,1],[.8,8,-16,0,1,1],[1,8,-18,0,1,0]],['flower',30,up,[0,0,-26,-60,0,0],[.3,0,-30,-60,.1,1],[.65,0,-34,0,1,1],[.85,0,-34,0,1,1],[1,0,-36,0,1,0]]],
 easter:[800,['ears',44,up,[0,0,-10,0,.4,0],[.3,0,-20,-4,.9,1],[.5,0,-29,-5,1,1],[.7,0,-29,5,1,1],[.88,0,-29,0,1,1],[1,0,-31,0,1,0]],['egg',44,soft,[0,0,-6,0,.4,0],[.25,0,-26,-12,1,1],[.5,0,-26,10,1,1],[.75,0,-26,-6,1,1],[.88,0,-26,0,1,1],[1,0,-28,0,1,0]]],
 summer:[600,['sun',44,up,[0,0,4,0,.4,0],[.5,0,-28,0,1,1],[.8,0,-28,0,1,1],[1,0,-30,0,1,0]],['rays',54,up,[0,0,-10,0,.2,0],[.4,0,-26,0,.4,0],[.65,0,-28,0,1,1],[.8,0,-28,0,1.05,1],[1,0,-30,0,1.1,0]]],
 autumn:[750,['oak',30,soft,[0,0,0,0,.4,0],[.3,-22,-32,-90,1,1],[.65,-36,-20,-190,1,1],[1,-30,14,-270,.9,0]],['maple',28,soft,[0,0,0,0,.4,0],[.35,20,-40,80,1,1],[.7,36,-22,190,1,1],[1,28,10,280,.9,0]]],
 halloween:[750,...[['wingLeft',48],['wingRight',48],['bat',48]].map(([art,size])=>[art,size,'linear',...[[0,0,0,0,.3,0],[.15,2,-14,0,.8,1],[.3,8,-28,-6,1,1],[.45,16,-32,-8,1,1],[.6,26,-38,-8,1,1],[.75,38,-40,-8,1,1],[.9,52,-46,-8,.95,.7],[1,62,-50,-8,.9,0]].map((s,i)=>art==='bat'?s:[...s,i%2?.45:1])])],
 advent:[650,['star',46,up,[0,0,-8,-90,0,0],[.5,0,-28,0,1,1],[.8,0,-28,8,1,1],[1,0,-30,8,1.04,0]]],
 christmas:[850,['santa',48,soft,[0,0,2,0,.5,0],[.15,0,-6,0,.95,1],[.4,0,-42,0,1,1],[.62,0,-22,0,1,1],[.72,0,-25,0,1,1],[.88,0,-22,0,1,1],[1,0,-20,0,.95,0]],['hat',48,soft,[0,0,2,0,.5,0],[.15,0,-6,0,.95,1],[.4,0,-44,-6,1,1],[.62,0,-22,10,1,1],[.72,0,-25,-7,1,1],[.88,0,-22,0,1,1],[1,0,-20,0,.95,0]]],
 newyear:[950,['rocket',34,'cubic-bezier(.3,.1,.5,1)',[0,0,0,0,.6,0],[.08,0,-6,0,1,1],[.42,0,-70,0,1,1],[.46,0,-72,0,.4,0],[1,0,-72,0,.4,0]],...Array.from({length:8},(_,i)=>{const a=Math.PI/4*i+.2,x=Math.cos(a),y=Math.sin(a);return ['spark',34,'ease-out',[0,0,-70,0,.2,0],[.42,0,-70,0,.3,0],[.46,0,-70,0,.7,1],[.75,x*26,-70+y*24,60,1,1],[1,x*36,-58+y*28,120,.4,0]]})]
};
/** Eight small pieces of paper in two colours. The spread is fixed, so it looks the same every time. */
const paper=()=>[650,...[[-34,-30,1],[-22,-46,0],[-10,-36,1],[2,-54,0],[12,-40,1],[24,-48,0],[36,-28,1],[-4,-22,0]].map(([x,y,warm],i)=>[warm?'<rect x="-4" y="-7" width="8" height="14" rx="1.5" fill="'+GOLD+'"/>':'<rect x="-5" y="-5" width="10" height="10" rx="2" fill="var(--accent,#115e55)"/>',38,'cubic-bezier(.2,.6,.5,1)',[0,0,0,0,.3,0],[.15,x*.45,y*.6,60*(i%2?1:-1),1,1],[.5,x*.9,y,200*(i%2?1:-1),1,1],[1,x*1.1,y+38,380*(i%2?1:-1),.8,0]])];

const ROOM=84,layers=new WeakMap();
/** Draws one moment at a point of the window. "place" says which page it belongs to, another page takes it away. */
export function playTick(host,x,y,key,place=''){
 const doc=host.ownerDocument,win=doc.defaultView;
 let layer=layers.get(host);
 if(!layer?.isConnected){
  layer=doc.createElement('div');layer.className='tick-layer';layer.setAttribute('aria-hidden','true');layer.style.cssText='position:fixed;inset:0;overflow:hidden;pointer-events:none;z-index:2147483000;contain:strict';layers.set(host,layer);
  if(host.firstElementChild?.tagName==='STYLE')host.firstElementChild.after(layer);else host.append(layer);
 }
 layer.tickPlace=place;while(layer.childElementCount>1)layer.firstElementChild.remove();
 const box=layer.getBoundingClientRect(),[time,...parts]=FX[key]||paper(),one=doc.createElement('div');
 const px=Math.min(Math.max(x-box.left,44),Math.max(44,box.width-68)),py=Math.min(Math.max(y-box.top,ROOM),Math.max(ROOM,box.height-20));
 one.dataset.tickEffect=key;one.style.cssText='position:absolute;left:'+px+'px;top:'+py+'px;width:0;height:0';
 for(const [art,size,easing,...steps] of parts){
  const n=doc.createElement('span');n.style.cssText='position:absolute;left:'+-size/2+'px;top:'+-size/2+'px;width:'+size+'px;height:'+size+'px;opacity:0;will-change:transform';
  n.innerHTML='<svg viewBox="-20 -20 40 40" width="'+size+'" height="'+size+'" style="display:block;overflow:visible" focusable="false">'+(ART[art]||art)+'</svg>';
  one.append(n);n.animate(steps.map(([offset,dx,dy,deg,scale,opacity,wide=1])=>({offset,opacity,easing,transform:'translate('+dx.toFixed(1)+'px,'+dy.toFixed(1)+'px) rotate('+deg+'deg) scale('+[scale*wide,scale]+')'})),{duration:time,fill:'both'});
 }
 layer.append(one);
 const end=()=>{one.remove();if(!layer.childElementCount)layer.remove()};win.setTimeout(end,time+60);return end;
}
export function stopTicks(host){layers.get(host)?.remove();layers.delete(host)}
/** Which picture belongs to a choice on a day. An unknown day gets plain confetti. */
export const effectKey=(choice,today,south=false)=>choice.tick==='seasonal'?motifOf(today,choice.tick_days,south)||'confetti':'confetti';

const NAMES={winter:['Winter: Schneekristalle','Winter: Snow Crystals'],spring:['Frühling: Blüte','Spring: Blossom'],easter:['Ostern: buntes Ei','Easter: Painted Egg'],summer:['Sommer: Sonne','Summer: Sun'],autumn:['Herbst: Blätter','Autumn: Leaves'],halloween:['Halloween: Fledermaus','Halloween: Bat'],advent:['Advent: Papierstern','Advent: Paper Star'],christmas:['Weihnachten: Weihnachtsmann','Christmas: Santa'],newyear:['Silvester und Neujahr: Rakete','New Year: Rocket']};
/** The choice with a sample task. Only "Save" keeps anything. The sample changes no task, no points and tells nobody. */
export function tickDialog(panel,t,{value,today,south=false,still=false,save,wall=false}){
 if(panel.activeDialog||panel.busy)return;
 const doc=panel.ownerDocument,el=(tag,text,cls)=>{const n=doc.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n},dialog=el('dialog','','store-sheet tick-sheet');if(typeof dialog.showModal!=='function')return;
 const now={...value},before=panel.shadowRoot.activeElement,again=before?.dataset?.tickSettings!==undefined;
 const head=el('div','','store-sheet-head'),title=el('h2',t('Beim Abhaken','When Ticking Off')),close=el('button','','store-sheet-close'),body=el('div','','tick-sheet-body');title.id='tick-sheet-title';title.tabIndex=-1;title.autofocus=true;dialog.setAttribute('aria-labelledby',title.id);
 close.type='button';close.setAttribute('aria-label',t('Schließen','Close'));close.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="m6 6 12 12M18 6 6 18"/></svg>';
 const group=el('div','','tick-choices'),buttons=[];group.setAttribute('role','radiogroup');group.setAttribute('aria-labelledby',title.id);
 const days=el('label','','checkline setting-switch'),dayBox=el('input'),dayText=el('span',t('Feiertage einbeziehen','Include Holidays'));dayBox.type='checkbox';dayBox.setAttribute('role','switch');dayBox.checked=now.tick_days;dayText.append(el('small',t('Zum Beispiel ein Ei an Ostern und eine Rakete an Silvester','For example an egg at Easter and a rocket on New Year’s Eve')));days.append(dayBox,dayText);
 const trial=el('section','','tick-trial'),motif=el('label',t('Motiv ausprobieren','Try a Picture'),'settings-field'),pick=el('select'),row=el('label','','tick-sample'),tick=el('input'),note=el('small','','tick-note');
 for(const [key,name] of [['',t('Passend zu heute','To Match Today')],...MOTIFS.map(k=>[k,t(...NAMES[k])])]){const o=el('option',name);o.value=key;pick.append(o)}motif.append(pick);
 tick.type='checkbox';tick.dataset.tickSample='';row.append(tick,el('span',t('Tisch decken','Set the Table')));note.setAttribute('role','status');
 trial.append(el('h3',t('Vorschau','Preview')),motif,row,note);
 const draw=()=>{for(const b of buttons){const on=b.dataset.tickChoice===now.tick;b.setAttribute('aria-checked',String(on));b.tabIndex=on?0:-1}days.hidden=motif.hidden=now.tick!=='seasonal';tick.checked=false;note.textContent=now.tick==='off'?t('Der Haken erscheint wie gewohnt.','The tick appears as usual.'):still?t('Auf diesem Gerät ist Bewegung gerade ausgeschaltet. Dann bleibt es beim Haken.','Motion is switched off on this device right now. Then it stays with the tick.'):t('Tippe auf die Aufgabe. Es wird nichts gespeichert.','Tap the task. Nothing is saved.')};
 for(const [key,name,text] of [['off',t('Aus','Off'),t('Nur der Haken','Only the tick')],['confetti',t('Konfetti','Confetti'),t('Ein paar Papierschnipsel','A few pieces of paper')],['seasonal',t('Passend zur Jahreszeit','To Match the Season'),t('Schneekristalle im Winter, Blätter im Herbst','Snow crystals in winter, leaves in autumn')]]){
  const b=el('button','','store-choice tick-choice'),copy=el('span');b.type='button';b.dataset.tickChoice=key;b.setAttribute('role','radio');copy.append(el('strong',name),el('small',text));b.append(copy);b.onclick=()=>{now.tick=key;draw()};buttons.push(b);group.append(b);
 }
 group.addEventListener('keydown',e=>{const step={ArrowDown:1,ArrowRight:1,ArrowUp:-1,ArrowLeft:-1}[e.key];if(!step)return;e.preventDefault();const next=buttons[(buttons.findIndex(b=>b.dataset.tickChoice===now.tick)+step+3)%3];next.click();next.focus()});
 dayBox.onchange=()=>{now.tick_days=dayBox.checked;draw()};pick.onchange=()=>{tick.checked=false};
 tick.onchange=()=>{if(!tick.checked||now.tick==='off'||still)return;const r=tick.getBoundingClientRect();doc.defaultView.requestAnimationFrame(()=>playTick(dialog,r.left+r.width/2,r.top+r.height/2,now.tick==='seasonal'&&pick.value||effectKey(now,today,south)))};
 const foot=el('div','','tick-sheet-foot'),cancel=el('button',t('Abbrechen','Cancel')),keep=el('button',wall?t('Übernehmen','Apply'):t('Speichern','Save'),'active');cancel.type=keep.type='button';foot.append(cancel,keep);
 let done=false;const finish=saved=>{if(done)return;done=true;stopTicks(dialog);if(panel.activeDialog?.element===dialog)panel.activeDialog=null;try{dialog.close()}catch{}dialog.remove();if(saved)save({tick:now.tick,tick_days:now.tick_days});else if(panel.dialogRenderPending&&panel.isConnected){panel.dialogRenderPending=false;panel.renderInPlace()}(before?.isConnected?before:again?panel.shadowRoot.querySelector('[data-tick-settings]'):null)?.focus({preventScroll:true})};
 panel.activeDialog={element:dialog,finish:()=>finish(false)};for(const event of ['click','input','change','keydown'])dialog.addEventListener(event,e=>e.stopPropagation());
 dialog.addEventListener('click',e=>{if(e.target===dialog)finish(false)});dialog.addEventListener('cancel',e=>{e.preventDefault();finish(false)});dialog.addEventListener('close',()=>finish(false));close.onclick=cancel.onclick=()=>finish(false);keep.onclick=()=>finish(true);
 draw();body.append(group,days,trial);head.append(title,close);dialog.append(head,body,foot);panel.shadowRoot.append(dialog);try{dialog.showModal()}catch{finish(false)}
}
