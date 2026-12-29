// Designs for the child dashboards: own drawings, no licensed characters, no server data.
// The picked design is kept per device and account next to the picture setting.
// The picture in the header grows with the tasks of the day. It never shrinks, warns or counts streaks.
const light={paper:'#ffffff',card:'#ffffff'};
export const KIDS_THEMES={
 classic:{de:'Bunt',en:'Colourful',for:'young',...light,a:'#c04a08',b:'#c92a6b',c:'#ffd23f',ink:'#2b2340',muted:'#5f5776',bg:['#e8f6ff','#fff6e9'],buddy:'star',item:'balloon'},
 space:{de:'Weltall',en:'Space',for:'young',a:'#3730a3',b:'#6d28d9',c:'#ffd166',ink:'#f4f2ff',muted:'#c6c2ea',card:'#232046',paper:'#2f2b5c',strong:'#ffd166',bg:['#12102b','#1d1a40'],buddy:'alien',item:'planet',dark:true},
 ocean:{de:'Unterwasser',en:'Under the Sea',for:'young',...light,a:'#0369a1',b:'#0f766e',c:'#ffb86b',ink:'#0b2f45',muted:'#47606e',bg:['#dff4fb','#e9fbf5'],buddy:'octopus',item:'fish'},
 jungle:{de:'Dinos & Dschungel',en:'Dinos & Jungle',for:'young',...light,a:'#3f6b1f',b:'#166534',c:'#ffc145',ink:'#24331a',muted:'#55624a',bg:['#eef6dd','#fdf4dc'],buddy:'dino',item:'egg'},
 forest:{de:'Zauberwald',en:'Magic Forest',for:'young',...light,a:'#6b3fa0',b:'#1f6f5c',c:'#ffcf70',ink:'#2d2440',muted:'#5e5570',bg:['#efeaf8','#e8f4ee'],buddy:'fox',item:'mushroom'},
 rainbow:{de:'Wolken & Regenbogen',en:'Clouds & Rainbow',for:'young',...light,a:'#b83280',b:'#5a52d5',c:'#ffe08a',ink:'#3a2450',muted:'#665474',bg:['#fdeef7','#e9f1ff'],buddy:'unicorn',item:'heart'},
 sport:{de:'Sportplatz',en:'Sports Field',for:'young',...light,a:'#166534',b:'#1d4ed8',c:'#fde047',ink:'#14281c',muted:'#4c5f53',bg:['#e6f5e9','#e8effc'],buddy:'bear',item:'ball'},
 calm:{de:'Klassisch',en:'Classic',for:'teen',...light,a:'#5546e0',b:'#9326cc',c:'#ffd166',ink:'#1f1d2b',muted:'#5d5a6b',bg:['#f3f2fb','#f7f7fa']},
 retro:{de:'Retro',en:'Retro',for:'teen',paper:'#fffaf0',card:'#fffaf0',a:'#a83a1d',b:'#8a4b08',c:'#f4c95d',ink:'#33261a',muted:'#6a5744',bg:['#faf0dc','#f6e3c8']},
 night:{de:'Nacht',en:'Night',for:'teen',a:'#4338ca',b:'#0e7490',c:'#7dd3fc',ink:'#eef2ff',muted:'#b4bdd3',card:'#1d2333',paper:'#293147',strong:'#7dd3fc',bg:['#0f1420','#161c2c'],dark:true},
 nature:{de:'Natur',en:'Nature',for:'teen',...light,a:'#3f6b4f',b:'#2f6673',c:'#e7c873',ink:'#233029',muted:'#55625b',bg:['#eef3ea','#e9f0ee']}
};
export function kidsThemes(mode){const group=mode==='teen'?'teen':'young';return Object.keys(KIDS_THEMES).filter(id=>KIDS_THEMES[id].for===group)}
const demo=new Map(),open=new WeakMap();
const key=p=>'alltagshub:kids:v1:'+(p.hass?.user?.id||'');
export function readKids(p){
 if(p.hass?.user?.id==='demo-child')return demo.get('v')||{};
 try{const v=JSON.parse(p.ownerDocument.defaultView.localStorage.getItem(key(p))||'null');return v&&typeof v==='object'?v:{}}catch{return {}}
}
export function writeKids(p,change){
 const next={...readKids(p),...change};
 if(p.hass?.user?.id==='demo-child'){demo.set('v',next);return}
 try{p.ownerDocument.defaultView.localStorage.setItem(key(p),JSON.stringify(next))}catch{}
}
export function kidsTheme(p,mode){const list=kidsThemes(mode),id=readKids(p).design;return list.includes(id)?id:list[0]}

// The companion: one soft body, small details per design. mood 0 = waiting, 1 = on the way, 2 = everything done.
const BUDDY={
 star:['#ffc928','#fff0b3','<path d="M50 6 62 34l31 3-23 21 7 31-27-16-27 16 7-31L7 37l31-3z" fill="#ffc928" stroke="#d98e04" stroke-width="3" stroke-linejoin="round"/>',''],
 alien:['#7ddc8a','#d3f7d8','<path d="M36 30 28 10M64 30l8-20" stroke="#3f9d52" stroke-width="4" stroke-linecap="round"/><circle cx="28" cy="10" r="6" fill="#ffd166"/><circle cx="72" cy="10" r="6" fill="#ffd166"/>',''],
 octopus:['#c79bf2','#eadcfb','<g fill="#c79bf2" stroke="#8a56c2" stroke-width="3"><circle cx="24" cy="82" r="11"/><circle cx="42" cy="87" r="11"/><circle cx="60" cy="87" r="11"/><circle cx="77" cy="82" r="11"/></g>',''],
 dino:['#8fce63','#e3f5cf','<g fill="#ffb03b" stroke="#c77a10" stroke-width="2.5" stroke-linejoin="round"><path d="M30 26 34 8l13 13z"/><path d="M45 20 52 3l10 17z"/><path d="M60 21 74 11l1 18z"/></g><path d="M78 74q18 2 18-16-2 26-20 27z" fill="#8fce63" stroke="#528a2c" stroke-width="3"/>',''],
 fox:['#f28b45','#ffffff','<path d="M22 40 20 10l24 14zM78 40l2-30-24 14z" fill="#f28b45" stroke="#b3561b" stroke-width="3" stroke-linejoin="round"/><path d="M25 28l1-9 9 7zM75 28l-1-9-9 7z" fill="#5b2d14"/>',''],
 unicorn:['#ffffff','#fbe4f2','<path d="M44 24 50 0l7 24z" fill="#ffd166" stroke="#c99a1e" stroke-width="2.5" stroke-linejoin="round"/><path d="M28 34 24 14l16 10zM72 34l4-20-16 10z" fill="#fff" stroke="#b890c9" stroke-width="3" stroke-linejoin="round"/>','<path d="M20 48q-8-20 14-26 10 6 4 16-10-2-18 10z" fill="#f59ccb"/><path d="M80 48q8-20-14-26-10 6-4 16 10-2 18 10z" fill="#9fb4ff"/>'],
 bear:['#c98f5a','#f3dcc2','<g fill="#c98f5a" stroke="#8a5a2d" stroke-width="3"><circle cx="25" cy="28" r="13"/><circle cx="75" cy="28" r="13"/></g>','<path d="M18 42q32-13 64 0" stroke="#e5484d" stroke-width="7" fill="none" stroke-linecap="round"/>']
};
export function buddySVG(name,mood=1){
 const [body,belly,back,front]=BUDDY[name]||BUDDY.star,star=name==='star',line='#2b2340';
 const eyes=mood===2?'<path d="M34 54q5-7 10 0M56 54q5-7 10 0" fill="none" stroke="'+line+'" stroke-width="3.5" stroke-linecap="round"/>':'<circle cx="39" cy="53" r="4.5" fill="'+line+'"/><circle cx="61" cy="53" r="4.5" fill="'+line+'"/><circle cx="40.5" cy="51.5" r="1.5" fill="#fff"/><circle cx="62.5" cy="51.5" r="1.5" fill="#fff"/>';
 const mouth=mood===2?'<path d="M41 62q9 13 18 0z" fill="#b3304f" stroke="'+line+'" stroke-width="2.5" stroke-linejoin="round"/>':mood===1?'<path d="M42 63q8 8 16 0" fill="none" stroke="'+line+'" stroke-width="3" stroke-linecap="round"/>':'<path d="M44 65h12" stroke="'+line+'" stroke-width="3" stroke-linecap="round"/>';
 return '<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">'+back+(star?'':'<path d="M50 18c24 0 36 16 36 38S72 94 50 94 14 78 14 56s12-38 36-38z" fill="'+body+'" stroke="rgba(0,0,0,.35)" stroke-width="3"/><ellipse cx="50" cy="70" rx="23" ry="19" fill="'+belly+'"/>')+front+eyes+'<circle cx="30" cy="62" r="4.5" fill="#ff8fa3" opacity=".7"/><circle cx="70" cy="62" r="4.5" fill="#ff8fa3" opacity=".7"/>'+mouth+'</svg>';
}
// One item per task of the day. Open tasks are an outline, finished ones appear in colour.
const ITEM={
 balloon:['<path d="M0 12v14" stroke="#fff" stroke-width="1.5" opacity=".8"/>','M0 12C-9 8-11-2-8-8a10 10 0 0 1 16 0c3 6 1 16-8 20z',['#ffd23f','#7be0ff','#b8f28a','#ffb0d0']],
 planet:['','M-10 0a10 10 0 1 0 20 0a10 10 0 1 0-20 0z',['#ffd166','#ff9f80','#8fd8ff','#c7f0a4'],'<ellipse rx="17" ry="4.5" fill="none" stroke="#fff" stroke-width="2" opacity=".85" transform="rotate(-18)"/>'],
 fish:['','M-13 0C-8-11 6-11 11 0l8-8v16l-8-8C6 11-8 11-13 0z',['#ffb86b','#ffe082','#ff9aa8','#c9f2ff'],'<circle cx="-6" cy="-2" r="1.8" fill="#0b2f45"/>'],
 egg:['','M0-13c7 0 11 10 11 16A11 11 0 0 1-11 3c0-6 4-16 11-16z',['#fff3c4','#ffd9a0','#d5f0b0','#ffc7b8'],'<path d="M-6 2l3-3 3 3 3-3 3 3" fill="none" stroke="#8a5a2d" stroke-width="2" stroke-linejoin="round"/>'],
 mushroom:['<path d="M-4 0h8l1 12h-10z" fill="#fff4dc"/>','M-14 2C-13-15 13-15 14 2z',['#ff8a80','#ffcf70','#d9b3ff','#ff9fc4'],'<circle cx="-5" cy="-5" r="2.2" fill="#fff"/><circle cx="4" cy="-6" r="2.6" fill="#fff"/>'],
 heart:['','M0 11C-16 0-12-11-5-11q4 0 5 5 1-5 5-5C12-11 16 0 0 11z',['#ffe08a','#ffb3d9','#b9d4ff','#c8f5d0']],
 ball:['','M-11 0a11 11 0 1 0 22 0a11 11 0 1 0-22 0z',['#ffffff','#ffe066','#ffb385','#bfe3ff'],'<path d="M-11 0q11 7 22 0M0-11q-7 11 0 22" fill="none" stroke="#14281c" stroke-width="1.8"/>']
};
const SCENE={
 classic:'<path d="M0 72q50-26 100 0t100 0 120-4v32H0z" fill="#fff" opacity=".16"/>',
 space:'<g fill="#fff"><circle cx="24" cy="16" r="1.6"/><circle cx="78" cy="30" r="1.1"/><circle cx="131" cy="12" r="1.5"/><circle cx="196" cy="24" r="1.2"/><circle cx="246" cy="10" r="1.7"/><circle cx="301" cy="28" r="1.3"/></g><path d="M0 84q80-22 160-6t160-4v26H0z" fill="#fff" opacity=".14"/>',
 ocean:'<path d="M0 88q60-14 160-4t160-2v18H0z" fill="#ffe3b0" opacity=".45"/><g fill="none" stroke="#a7f3d0" stroke-width="5" stroke-linecap="round" opacity=".55"><path d="M18 92q-8-18 2-30t-2-26M302 92q8-16-2-28t2-22"/></g><g fill="none" stroke="#fff" stroke-width="1.6" opacity=".6"><circle cx="48" cy="26" r="4"/><circle cx="270" cy="20" r="5"/><circle cx="160" cy="12" r="3"/></g>',
 jungle:'<path d="M0 100 46 44l34 40 30-26 46 42z" fill="#fff" opacity=".12"/><g fill="#c5e88c" opacity=".55"><path d="M0 40q34-14 48 16Q22 50 0 62zM320 34q-34-12-50 18 28-8 50 6z"/></g><path d="M0 90q80-12 160-2t160-4v16H0z" fill="#ffe7b3" opacity=".3"/>',
 forest:'<g fill="#fff" opacity=".13"><path d="m22 90 20-52 20 52zM250 92l24-64 24 64zM84 92l14-36 14 36z"/></g><g fill="#ffe9a8"><circle cx="70" cy="28" r="2.4"/><circle cx="150" cy="18" r="2"/><circle cx="226" cy="32" r="2.4"/></g><path d="M0 90q80-12 160-2t160-4v16H0z" fill="#c9f0d6" opacity=".28"/>',
 rainbow:'<g fill="none" stroke-width="7" opacity=".55"><path d="M60 100a100 84 0 0 1 200 0" stroke="#ff9aa8"/><path d="M68 100a92 76 0 0 1 184 0" stroke="#ffe08a"/><path d="M76 100a84 68 0 0 1 168 0" stroke="#a5f3c0"/><path d="M84 100a76 60 0 0 1 152 0" stroke="#a9c8ff"/></g><g fill="#fff" opacity=".45"><path d="M12 98a14 14 0 0 1 12-22 18 18 0 0 1 34 4 12 12 0 0 1 4 18zM250 98a14 14 0 0 1 10-20 18 18 0 0 1 34 2 12 12 0 0 1 8 18z"/></g>',
 sport:'<path d="M0 78h320v22H0z" fill="#fff" opacity=".12"/><g fill="none" stroke="#fff" stroke-width="2.5" opacity=".6"><path d="M0 78h320M160 78v22M8 78V46h44v32M312 78V46h-44v32"/><path d="M8 57h44M8 68h44M22 46v32M37 46v32M268 57h44M268 68h44M283 46v32M298 46v32" stroke-width="1" /></g>'
};
export function sceneSVG(id,done,total){
 const theme=KIDS_THEMES[id];if(!SCENE[id])return '';
 const n=Math.min(8,Math.max(0,total)),full=total>8?Math.round(done/total*8):Math.min(done,n),[back,path,colors,front='']=ITEM[theme.item];
 let items='';for(let i=0;i<n;i++){const x=320*(i+.5)/n,y=i%2?58:44,on=i<full;
  items+='<g transform="translate('+x.toFixed(1)+' '+y+')" data-kid-item="'+(on?'done':'open')+'">'+(on?back+'<path d="'+path+'" fill="'+colors[i%colors.length]+'" stroke="rgba(0,0,0,.28)" stroke-width="1.5"/>'+front:'<path d="'+path+'" fill="rgba(255,255,255,.1)" stroke="#fff" stroke-width="1.8" stroke-dasharray="3 3" opacity=".8"/>')+'</g>'}
 return '<svg viewBox="0 0 320 100" aria-hidden="true" focusable="false">'+SCENE[id]+items+'</svg>';
}
function el(p,tag,text,cls){const e=p.ownerDocument.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e}
export function applyKidsTheme(p,t,main,model){
 const {mode,done,total}=model,id=kidsTheme(p,mode),theme=KIDS_THEMES[id],hero=main.querySelector('.child-hero');if(!hero)return;
 main.dataset.kidTheme=id;main.dataset.kidScheme=theme.dark?'dark':'light';
 for(const [name,value] of Object.entries({a:theme.a,b:theme.b,c:theme.c,ink:theme.ink,muted:theme.muted,card:theme.card,paper:theme.paper,strong:theme.strong||theme.b,onstrong:theme.dark?'#1b1935':'#ffffff',bg:'linear-gradient(180deg,'+theme.bg[0]+' 0%,'+theme.bg[1]+' 100%)'}))main.style.setProperty('--kid-'+name,value);
 if(theme.buddy){
  const mood=total>0&&done>=total?2:done>0?1:0,art=hero.querySelector('.child-hero-art');
  if(art){art.innerHTML=buddySVG(theme.buddy,mood);art.classList.add('kid-buddy');art.dataset.mood=String(mood)}
  const scene=el(p,'div',null,'kid-scene');scene.setAttribute('aria-hidden','true');scene.innerHTML=sceneSVG(id,done,total);hero.querySelector('.child-star-trail')?.remove();hero.append(scene);
 }
 const row=el(p,'div',null,'kid-tools'),toggle=el(p,'button','🎨 '+t('Design','Design'),'kid-picture-toggle');
 toggle.type='button';toggle.dataset.kidDesign='';toggle.setAttribute('aria-expanded',String(!!open.get(p)));
 toggle.addEventListener('click',e=>{e.stopPropagation();open.set(p,!open.get(p));p.render();p.shadowRoot.querySelector('[data-kid-design]')?.focus({preventScroll:true})});
 const cheer=el(p,'button','✨ '+t('Beim Abhaken','When Ticking Off'),'kid-picture-toggle');cheer.type='button';cheer.dataset.tickSettings='';
 row.append(toggle,cheer);hero.append(row);
 if(!open.get(p))return;
 const box=el(p,'section',null,'kid-designs');box.setAttribute('role','group');box.setAttribute('aria-label',t('Design wählen','Choose a Design'));
 for(const key of kidsThemes(mode)){
  const item=KIDS_THEMES[key],b=el(p,'button',null,'kid-design');b.type='button';b.dataset.kidDesignId=key;b.setAttribute('aria-pressed',String(key===id));
  const pic=el(p,'span',null,'kid-design-picture');pic.setAttribute('aria-hidden','true');pic.style.background='linear-gradient(135deg,'+item.a+','+item.b+')';
  if(item.buddy)pic.innerHTML=buddySVG(item.buddy,1);else for(const c of [item.c,item.card,item.bg[0]]){const dot=el(p,'i');dot.style.background=c;pic.append(dot)}
  b.append(pic,el(p,'span',t(item.de,item.en)));
  b.addEventListener('click',e=>{e.stopPropagation();writeKids(p,{design:key});p.render();p.shadowRoot.querySelector('[data-kid-design-id="'+key+'"]')?.focus({preventScroll:true})});
  box.append(b);
 }
 hero.append(box);
}
export const KIDS_THEME_CSS=String.raw`
:host .child-dashboard[data-kid-theme]{--ink:var(--kid-ink);--muted:var(--kid-muted);--surface:var(--kid-card);--soft:var(--kid-paper);--tonal:var(--kid-paper);--line:color-mix(in srgb,var(--kid-ink) 16%,transparent);--btn-line:color-mix(in srgb,var(--kid-ink) 45%,transparent);--accent:var(--kid-strong);--onaccent:var(--kid-onstrong);--on-accent:var(--kid-onstrong);color:var(--kid-ink);background:var(--kid-bg)}
:host .child-dashboard[data-kid-theme] small{color:var(--kid-muted)}
:host .child-dashboard[data-kid-theme] .child-hero small,:host .child-dashboard[data-kid-theme] .child-hero p,:host .child-dashboard[data-kid-theme] .child-hero strong,:host .child-dashboard[data-kid-theme] .child-hero label{color:#fff}
:host .child-dashboard[data-kid-theme] .child-hero{position:relative;overflow:hidden}
:host .child-dashboard[data-kid-theme] .child-task-icon{background:color-mix(in srgb,var(--kid-c) 35%,var(--kid-paper))}
:host .child-dashboard[data-kid-theme] .child-task-card[data-completed="true"]{background:color-mix(in srgb,#2ecc71 16%,var(--kid-card))}
:host .child-dashboard[data-kid-theme] .child-task-card[data-completed="true"]>span:not(.child-task-icon){opacity:1;color:var(--kid-muted)}
:host .child-dashboard[data-kid-theme] .child-task-card[data-completed="true"]>button:not(#x){background:var(--kid-paper);color:var(--kid-ink);box-shadow:inset 0 0 0 2px #2ecc71}
:host .child-dashboard[data-kid-theme] .child-task-card[data-completed="true"] .child-task-icon{background:#146c3a;color:#fff}
:host .child-dashboard[data-kid-theme] .access-routine-step{background:color-mix(in srgb,var(--kid-c) 20%,var(--kid-paper))}
:host .child-dashboard[data-kid-theme] .child-week-card>strong{color:var(--kid-strong)}
:host .child-dashboard[data-kid-theme] :is(.child-week-card,.access-routine-step) progress:not(#x){background:color-mix(in srgb,var(--kid-ink) 14%,var(--kid-paper))}
:host .child-dashboard[data-kid-scheme="dark"] .child-step-strip span{background:rgba(255,255,255,.14)}
:host .child-dashboard[data-kid-scheme="dark"] .child-step-strip span[data-done="true"]{background:#ffd166;color:#2b2340}
:host .kid-buddy{overflow:visible}
:host .child-dashboard .kid-buddy svg{width:88%;height:88%;display:block}
:host .kid-scene{grid-column:1/-1;margin:0 -8px}
:host .kid-scene svg{display:block;width:min(100%,480px);max-height:150px;margin:auto;-webkit-mask-image:linear-gradient(90deg,transparent,#000 6%,#000 94%,transparent);mask-image:linear-gradient(90deg,transparent,#000 6%,#000 94%,transparent)}
:host .kid-tools{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:8px}
:host .kid-designs{grid-column:1/-1;display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:10px;padding:14px;border-radius:24px;background:var(--kid-card)}
:host .kid-design:not(#x):not(#y):not(#z){display:grid;justify-items:center;align-content:start;gap:8px;min-width:0;min-height:112px;height:auto;padding:10px 6px!important;border:2px solid var(--line)!important;border-radius:20px!important;background:transparent!important;color:var(--kid-ink)!important;font:inherit;font-size:14px;font-weight:650;line-height:1.2;white-space:normal;cursor:pointer;box-shadow:none}
:host .kid-design[aria-pressed="true"]:not(#x):not(#y):not(#z){border:3px solid var(--kid-strong)!important;background:var(--kid-paper)!important}
:host .kid-design-picture{display:flex;align-items:center;justify-content:center;gap:5px;width:64px;height:64px;border-radius:18px}
:host .kid-design-picture svg{width:52px;height:52px}
:host .kid-design-picture i{width:12px;height:12px;border-radius:50%;box-shadow:0 0 0 1px rgba(0,0,0,.2)}
:host main .child-dashboard button:not(.kid-design):not(#x),:host main.child-dashboard button:not(.kid-design):not(#x){border-radius:999px!important}
:host .kid-tools .kid-picture-toggle:not(#x):not(#y):not(#z){min-height:44px;padding:8px 14px;border-radius:999px!important;font-size:14px;background:var(--kid-card);color:var(--kid-ink)}
:host .kid-tools .kid-picture-toggle[data-kid-pictures][aria-pressed="true"]:not(#x):not(#y):not(#z){background:var(--kid-c);color:#2b2340}
@media (prefers-reduced-motion:no-preference){:host .kid-buddy[data-mood="2"] svg{animation:kid-hop .7s ease-out 2}@keyframes kid-hop{0%,100%{transform:none}40%{transform:translateY(-8px)}}}
`;
