// The child view in the new look: one drawn scene, one task that counts right now, the rest below it.
import {KIDS_THEMES} from './kids-themes.js?v=0.91.0-beta.10';
import {litWindows} from './look-pages.js?v=0.91.0-beta.10';
const el=(p,tag,cls,text)=>{const n=p.ownerDocument.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};
// Sky, far hill, near ground, tree and house of each design.
const SCENE={
 classic:['#bfe4ee','#8cc68a','#5fa86a','#2f7d57','#e9824f','#b8472f'],
 space:['#17143a','#3a3570','#2a2658','#5b52b0','#8f86e8','#ffd166'],
 ocean:['#a9e0ee','#6fc3d6','#e7cf9a','#1f8a7d','#f2a65a','#c8553d'],
 jungle:['#dcefc2','#9cc76a','#6d9f45','#3f7a35','#d98e4a','#7f4a23'],
 forest:['#e2d9f1','#a9cdb8','#6fa588','#2f6f5c','#c58fd6','#6b3fa0'],
 rainbow:['#fde3f0','#c9b8f0','#a5d8c0','#d977ab','#fff0c2','#b83280'],
 sport:['#cfeafb','#8fcf98','#4fa765','#2c7d49','#f4c84a','#1d4ed8']
};
export function treehouseSVG(id,done,total){
 const [sky,hill,ground,tree,house,roof]=SCENE[id]||SCENE.classic,{all,lit}=litWindows(done,total),n=all||2,per=Math.ceil(n/2),dark=id==='space';
 let windows='';for(let i=0;i<n;i++){const row=n>4&&i>=per?1:0,inRow=n>4?(row?n-per:per):n,k=row?i-per:i,w=108,x=236+w*(k+.5)/inRow-8;windows+='<rect data-kid-item="'+(i<lit?'done':'open')+'" x="'+x.toFixed(1)+'" y="'+(n>4?132+row*26:142)+'" width="16" height="18" rx="2" fill="'+(i<lit?'#ffe07a':'rgba(30,20,30,.42)')+'"/>'}
 return '<svg viewBox="0 0 390 300" preserveAspectRatio="xMaxYMax meet" overflow="visible" aria-hidden="true" focusable="false"><rect x="-1200" width="1590" height="300" fill="'+sky+'"/>'+(dark?'<g fill="#fff"><circle cx="34" cy="196" r="2"/><circle cx="80" cy="180" r="1.6"/><circle cx="168" cy="96" r="2"/><circle cx="210" cy="40" r="1.6"/><circle cx="360" cy="30" r="2"/><circle cx="130" cy="184" r="1.6"/></g><circle cx="132" cy="214" r="18" fill="#ffd166"/>':'<circle cx="132" cy="226" r="24" fill="#ffd25e"/>')
 +'<g class="look-far" fill="'+tree+'"><path d="M-196 214l34-74 34 74zM-150 220l28-62 28 62zM-520 222l30-66 30 66z"/><path d="M-170 214h16v26h-16zM-498 220h14v24h-14z" fill="#5d3b25"/></g><path d="M-1200 236q160-44 320-14t320 10 320 0 240 10q90-50 200-20t190-18v96H-1200z" fill="'+hill+'"/><path d="M-1200 268q200-26 400 0t400-6 400 8q120-32 230-10t160-6v46H-1200z" fill="'+ground+'"/><path d="M278 282l6-120h20l8 120z" fill="#7a4f33"/>'
 +'<g fill="'+tree+'"><circle cx="232" cy="112" r="42"/><circle cx="350" cy="116" r="44"/><circle cx="292" cy="74" r="54"/></g>'
 +'<rect x="222" y="184" width="136" height="9" fill="#5d3b25"/><rect x="236" y="126" width="108" height="60" fill="'+house+'"/><path d="M222 130l68-46 68 46z" fill="'+roof+'"/>'+windows
 +'<g stroke="#5d3b25" stroke-width="5" stroke-linecap="round"><path d="M234 193l-12 84M254 193l-9 84"/><path d="M232 210h20M230 228h20M227 246h20M224 264h20"/></g></svg>';
}
// Drawings for the tasks children know. Two or three plain shapes each, readable at 32 pixels.
const D={
 '🪥':'<g transform="rotate(-40 24 24)"><rect x="4" y="25" width="40" height="6" rx="3" fill="#e9824f"/><rect x="5" y="16" width="14" height="9" rx="1.5" fill="#fff"/><path d="M4 15q2-5 5-3 3-4 5 0 4-2 5 3z" fill="#5bb7d6"/></g>',
 '🧼':'<rect x="8" y="21" width="32" height="18" rx="8" fill="#e98fb0"/><g fill="#5bb7d6"><circle cx="17" cy="14" r="5"/><circle cx="29" cy="11" r="4"/><circle cx="36" cy="17" r="3"/></g>',
 '🥣':'<path d="M6 22h36a18 18 0 0 1-36 0z" fill="#5bb7d6"/><g fill="#e9a23f"><circle cx="17" cy="19" r="4"/><circle cx="25" cy="17" r="4"/><circle cx="32" cy="20" r="4"/></g>',
 '🪮':'<path d="M8 12h32v9H8z" fill="#a45c9e"/><path d="M11 21v16M17 21v16M23 21v16M29 21v16M35 21v16" stroke="#a45c9e" stroke-width="3.4" stroke-linecap="round"/>',
 '👟':'<path d="M6 16h12l5 8 15 5q5 2 5 7H6z" fill="#d9573f"/><path d="M5 36h39v4H5z" fill="#3b4a57"/>',
 '🧥':'<path d="M15 8h18l10 12-6 6-3-3v18H14V23l-3 3-6-6z" fill="#e9a23f"/><path d="M24 10v31" stroke="#8a5a1a" stroke-width="2.4"/>',
 '🚽':'<rect x="9" y="8" width="13" height="17" rx="3" fill="#8fbfd0"/><path d="M12 24h29q0 12-13 13v5H17v-6q-5-3-5-12z" fill="#5a9db5"/>',
 '🌙':'<path d="M34 34A17 17 0 0 1 21 7a17 17 0 1 0 21 21 14 14 0 0 1-8 6z" fill="#6a6fc4"/>',
 '🥤':'<path d="M12 14h24l-3 28H15z" fill="#e9824f"/><path d="M25 14 30 4" stroke="#5a7d8a" stroke-width="3" stroke-linecap="round"/><path d="M13 22h22l-1 8H14z" fill="#fff"/>',
 '🌷':'<path d="M24 44V22" stroke="#4d9a5b" stroke-width="4" stroke-linecap="round"/><path d="M12 8l6 4 6-6 6 6 6-4v8a12 12 0 0 1-24 0z" fill="#dd5f86"/><path d="M24 38q-10 0-11-9 10 0 11 9z" fill="#4d9a5b"/>',
 '📚':'<rect x="6" y="30" width="36" height="9" rx="2" fill="#4f7ec2"/><rect x="9" y="20" width="31" height="9" rx="2" fill="#d9573f"/><rect x="7" y="10" width="32" height="9" rx="2" fill="#4d9a5b"/>',
 '🧦':'<path d="M17 5h15v20l-3 5-10 11q-6 4-10-1t0-10l8-8z" fill="#4f7ec2"/><path d="M17 5h15v7H17z" fill="#ffd25e"/>',
 '🍳':'<circle cx="19" cy="25" r="15" fill="#4a5560"/><path d="M32 18 45 9" stroke="#4a5560" stroke-width="5" stroke-linecap="round"/><circle cx="19" cy="25" r="9" fill="#fff"/><circle cx="19" cy="25" r="4" fill="#ffc23d"/>',
 '👕':'<path d="M16 8q8 7 16 0l11 8-6 9-4-2v18H15V23l-4 2-6-9z" fill="#4d9a5b"/>',
 '🐾':'<g fill="#a4693e"><ellipse cx="24" cy="32" rx="11" ry="9"/><circle cx="10" cy="22" r="5"/><circle cx="19" cy="13" r="5"/><circle cx="30" cy="13" r="5"/><circle cx="38" cy="22" r="5"/></g>',
 '🛏️':'<path d="M5 10v30M43 26v14" stroke="#7a4f33" stroke-width="4" stroke-linecap="round"/><rect x="7" y="25" width="36" height="9" fill="#4f7ec2"/><rect x="9" y="17" width="13" height="8" rx="3" fill="#ffd25e"/>',
 '🎒':'<path d="M11 19q0-12 13-12t13 12v22H11z" fill="#5bb7d6"/><rect x="16" y="26" width="16" height="11" rx="2.500" fill="#fff"/><path d="M18 9V4h12v5" fill="none" stroke="#2c7d9a" stroke-width="3"/>',
 '🍽️':'<circle cx="24" cy="24" r="14" fill="#ffd25e"/><circle cx="24" cy="24" r="8" fill="#fff"/><path d="M5 9v30M43 9v30" stroke="#8a5a3b" stroke-width="3.400" stroke-linecap="round"/>',
 '🧺':'<path d="M6 20h36l-5 21H11z" fill="#c98f5a"/><path d="M12 20q12-24 24 0" fill="none" stroke="#8a5a3b" stroke-width="3.400"/><path d="M10 28h28M12 35h24" stroke="#8a5a3b" stroke-width="2"/>',
 '🌱':'<path d="M13 30h22l-3 13H16z" fill="#c8553d"/><path d="M24 30V16" stroke="#4d9a5b" stroke-width="3.600"/><path d="M24 20q-13 1-14-11 13 0 14 11zM24 16q0-11 13-11 0 12-13 11z" fill="#4d9a5b"/>',
 '♻️':'<path d="M11 15h26l-3 28H14z" fill="#5a7d8a"/><path d="M8 10h32v5H8zM19 5h10v5H19z" fill="#3f5a66"/><path d="M20 21l1 16M28 21l-1 16" stroke="#dbe8ec" stroke-width="2.600" stroke-linecap="round"/>',
 '⭐':'<path d="M24 5l6 12 13 2-9 9 2 13-12-6-12 6 2-13-9-9 13-2z" fill="#ffc23d"/>',
 '✓':'<circle cx="24" cy="24" r="19" fill="#2f8f57"/><path d="M15 25l6 6 12-14" fill="none" stroke="#fff" stroke-width="4.500" stroke-linecap="round" stroke-linejoin="round"/>'
};
export function taskDrawing(mark){return D[mark]?'<svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">'+D[mark]+'</svg>':''}
export function arrangeKids(p,t,main){
 const hero=main.querySelector('.child-hero');if(!hero)return;
 const id=main.dataset.kidTheme,theme=KIDS_THEMES[id],status=hero.querySelector('.child-progress');
 main.classList.add('look-kids');
 const [done,total]=(status?.querySelector(':scope>strong')?.textContent||'').split('/').map(x=>Number.parseInt(x,10)||0);
 const scene=hero.querySelector('.kid-scene');
 if(theme?.buddy&&scene){scene.innerHTML=treehouseSVG(id,done,total);hero.classList.add('look-scene');hero.prepend(scene)}
 const tools=hero.querySelector('.kid-tools');if(tools){for(const b of tools.querySelectorAll('button'))b.textContent=b.textContent.replace(/^[^\p{L}]+/u,'');main.append(tools)}
 if(status){status.classList.add('look-kid-status')}
 for(const mark of main.querySelectorAll('.child-task-icon,.child-step-icon,.child-step-strip>span')){const art=taskDrawing(mark.textContent.trim());if(art){mark.innerHTML=art;mark.classList.add('look-art')}}
 // The picture and the task that counts now come first. Date, refresh and the room clock wait at the end.
 const tasks=main.querySelector('.child-tasks'),top=(node)=>{let x=node;while(x&&x.parentElement!==main)x=x.parentElement;return x},head=main.querySelector(':scope>.head');
 const area=top(tasks),picture=top(hero);if(picture)main.prepend(picture);if(area&&area!==picture)picture.after(area);if(head)main.append(head);
 const cards=[...main.querySelectorAll('.child-tasks>.child-task-card')],first=cards.find(x=>x.dataset.completed!=='true');
 if(first){first.classList.add('look-now');const box=first.parentElement,head=box.querySelector(':scope>h2');if(head)head.after(first);
  const rest=cards.filter(x=>x!==first);if(rest.length){const label=el(p,'h3','look-then',t('Danach','After that'));first.after(label);let last=label;for(const x of [...rest.filter(x=>x.dataset.completed!=='true'),...rest.filter(x=>x.dataset.completed==='true')]){last.after(x);last=x}}}
}
const K=':host([data-look=new]) .look-kids',W=':not(#a#b#c#d#e#f)';
export const KIDS_LOOK_CSS=`
${K}${W}{background:var(--kid-paper,var(--surface))!important;padding-top:0!important;border-radius:0!important}
${K} button.active${W}{border-radius:16px!important}
${K} :is(.head,.ah-tour-entry-actions,.pet-leash) button:not(.active,.ah-tour-quiet)${W}{border:0!important;border-radius:16px!important;background:color-mix(in srgb,var(--kid-ink) 8%,transparent)!important}
${K} .child-hero${W}{display:block!important;position:relative;background:none!important;border:0!important;border-radius:0!important;box-shadow:none!important;padding:0!important;width:auto!important;max-width:none!important;margin:0 calc(var(--look-g)*-1)!important;overflow:visible}
${K} .child-hero:not(.look-scene)${W}{padding:8px 16px!important}
${K} .look-scene .kid-scene${W}{position:static!important;display:block!important;width:100%!important;height:min(300px,72vw)!important;margin:0!important;opacity:1!important;overflow:hidden;mask:none!important;-webkit-mask:none!important}
${K} .look-scene .kid-scene svg${W}{display:block;width:100%!important;height:100%!important;max-width:none!important;max-height:none!important;margin:0!important;mask-image:none!important;-webkit-mask-image:none!important}
${K} .child-greeting${W}{gap:12px;padding:0!important;margin:0!important}
${K} .look-scene .child-greeting${W}{position:absolute;inset:16px 16px auto;align-items:start}
${K} .look-scene .child-hero-art${W}{display:none!important}
${K} .child-greeting h2${W}{font-size:30px!important;font-weight:850!important;color:var(--kid-ink)!important;line-height:1.1}
${K} .look-scene .child-greeting h2${W}{font-size:26px!important;max-width:200px}
${K} .child-greeting p${W}{max-width:170px;font-size:17px!important;font-weight:650;color:var(--kid-ink)!important;opacity:1!important}
${K} .look-kid-status${W}{padding:14px 16px 0!important;margin:0!important;background:none!important}
${K} .look-kid-status :is(strong,small,p,label,summary)${W}{color:var(--kid-ink)!important}
${K} .look-kid-status>strong${W}{font-size:22px!important}
${K} progress${W}{height:10px!important;background:color-mix(in srgb,var(--kid-ink) 12%,transparent)!important}
${K} progress::-webkit-progress-bar{background:color-mix(in srgb,var(--kid-ink) 12%,transparent)!important}
${K} progress::-webkit-progress-value{background:var(--kid-strong)!important}
${K} :is(.child-week-card,.child-shopping,section:not(.child-hero,.child-tasks))${W}{background:none!important;border:0!important;border-top:2px solid color-mix(in srgb,var(--kid-ink) 12%,transparent)!important;border-radius:0!important;box-shadow:none!important;padding:16px 0!important}
${K} section:not(.child-hero,.child-tasks)${W},${K} .chat-rooms${W}{margin-inline:0!important;width:auto!important}
${K} .child-tasks${W}{margin-inline:0!important;padding-inline:0!important;width:auto!important}
${K} .chat-rooms${W}{background:none!important;padding:0!important}
${K} .child-task-card${W}{background:none!important;border:0!important;border-top:2px solid color-mix(in srgb,var(--kid-ink) 12%,transparent)!important;border-radius:0!important;box-shadow:none!important;padding:12px 0!important}
${K} .child-task-card.look-now${W}{border-top:0!important}
${K} .look-now>span:not(.child-task-icon)${W}{font-size:26px!important;font-weight:850!important;line-height:1.15}
${K} .look-now>.child-task-icon${W}{width:88px!important;height:88px!important}
${K} .child-task-icon${W}{background:color-mix(in srgb,var(--kid-c) 26%,var(--kid-paper,#fff))!important;border-radius:50%!important;box-shadow:none!important}
${K} .look-art svg${W}{display:block;width:78%;height:78%}
${K} .child-step-strip .look-art svg${W}{width:26px;height:26px}
${K} .child-step-icon.look-art${W}{display:grid;place-items:center;width:72px!important;height:72px!important;margin:4px 0}
${K} .child-step-icon.look-art svg${W}{width:64px;height:64px}
${K} .child-task-card:not(.look-now)${W}{grid-template-columns:auto minmax(0,1fr) auto!important;gap:4px 12px!important;align-items:center}
${K} .child-task-card:not(.look-now)>:is(.access-routine-step,small)${W}{grid-column:1/-1!important}
${K} .child-task-card:not(.look-now)>button${W}{width:auto!important;padding:8px 16px!important}
${K} .child-task-card:not(.look-now)>button:not([data-action],.kid-say)${W}{grid-column:2/-1!important;justify-self:start;padding:0!important}
${K} .child-task-card:not(.look-now)>.access-routine-step:has(.kid-routine-start)>:not(.kid-routine-start)${W}{display:none!important}
${K} .child-task-card:not(.look-now) .kid-routine-start${W}{width:auto!important;margin:0!important}
${K} .look-now${W}{padding-top:4px!important;margin-top:0!important}
${K}.child-picture-mode .child-task-card${W}{display:flex!important;flex-direction:column;align-items:center!important;text-align:center;gap:10px!important}
${K}.child-picture-mode .child-task-icon${W}{width:128px!important;height:128px!important}
${K}.child-picture-mode .child-task-card>span:not(.child-task-icon)${W}{font-size:22px!important;font-weight:800!important}
${K}.child-picture-mode .child-task-card>:is(button:not(.kid-say),.access-routine-step)${W}{width:100%!important}
${K} .look-then${W}{margin:14px 0 4px!important;font-size:17px!important;font-weight:800!important;color:var(--kid-muted)!important}
${K} :is(.child-task-card,.access-routine-step) button:not(.kid-say)${W}{border-radius:16px!important;background:var(--kid-a)!important;color:#fff!important;box-shadow:none!important;border:0!important}
${K} .child-task-card[data-completed=true]>button${W}{background:none!important;color:var(--kid-ink)!important}
${K} .look-now>button[data-action="access-task-toggle"]${W}{min-height:60px;font-size:20px!important;grid-column:1/-1;width:100%}
${K} .child-tasks${W}{background:none!important;border:0!important}
${K} .look-now>button:not([data-action],.kid-say)${W}{justify-self:start!important;padding-inline:0!important}
${K} .child-hero:not(.look-scene) .look-kid-status${W}{padding-inline:0!important}
${K} .child-hero:not(.look-scene) .child-greeting p${W}{max-width:none}
${K} .child-task-card[data-completed=true]>button${W}{justify-self:start!important;padding-inline:0!important}
${K} .child-task-card>button:not([data-action],.kid-say)${W}{background:none!important;color:var(--kid-strong)!important;min-height:44px}
${K} .child-task-card:not(.look-now) :is(button)${W}{min-height:44px;font-size:16px!important}
${K} .access-routine-step${W}{background:none!important;border:0!important;padding:8px 0!important}
${K} .kid-tools${W}{display:flex;flex-wrap:wrap;gap:4px 20px;padding:12px 0 20px!important;margin:0!important;border-top:2px solid color-mix(in srgb,var(--kid-ink) 12%,transparent)}
${K} .kid-tools button${W}{padding:0!important;border:0!important;background:none!important;color:var(--kid-strong)!important;font-weight:750!important;min-height:44px;text-decoration:none}
${K} .kid-tools button[aria-pressed=true]${W}{text-decoration:underline!important;text-underline-offset:4px}
${K} .child-task-card:not(.look-now,:has(>.child-task-icon))>button:not([data-action],.kid-say)${W}{grid-column:1/-1!important;justify-self:start!important;padding-inline:0!important}
@media(min-width:740px){${K} .look-scene .kid-scene${W}{height:320px!important;border-radius:0 0 18px 18px}${K} .child-greeting p${W}{max-width:320px}}
`;
