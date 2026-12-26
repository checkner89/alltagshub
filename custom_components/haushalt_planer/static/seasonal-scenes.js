// 0.77.0: playful seasonal scenes for Christmas, New Year's Eve, winter, Easter and summer.
// Decoration only: aria-hidden, no pointer events, no images from the network and nothing
// over amounts or calendar numbers. Motion runs only when the device allows it and never
// with reduced motion. Re-renders continue the motion instead of restarting it.
import {devicePresentation} from './device-ui.js?v=0.91.0-beta.14';
import {SEASONAL_PALETTE_KEYS} from './appearance.js?v=0.91.0-beta.14';

export const SCENE_KEYS=Object.freeze([...SEASONAL_PALETTE_KEYS]);
const BURST_MS=2600,COMPACT_PX=560;
const states=new WeakMap();

// Deterministic pseudo random numbers, so every render places particles identically.
function seeded(seed){let a=seed>>>0;return ()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296}}
const fixed=n=>Number(n.toFixed(2));

// Original illustrations, drawn for Alltagshub.
const SANTA=`<g class="scene-santa">
<path d="M30 120C30 86 44 74 60 74S90 86 90 120Z" fill="#c8303c"/>
<path d="M57 76h6v44h-6z" fill="#fff"/>
<rect x="31" y="100" width="58" height="8" fill="#2b2b2b"/><rect x="54" y="98.5" width="12" height="11" rx="2" fill="none" stroke="#f2c94c" stroke-width="2.5"/>
<path d="M36 88C30 96 30 104 34 110" stroke="#c8303c" stroke-width="10" stroke-linecap="round" fill="none"/><circle cx="35" cy="112" r="5.5" fill="#2f6b4f"/>
<g class="scene-wave-arm"><path d="M84 86C94 80 100 70 102 58" stroke="#c8303c" stroke-width="10" stroke-linecap="round" fill="none"/><path d="M97 64l9 3" stroke="#fff" stroke-width="4.5" stroke-linecap="round"/><circle cx="102" cy="55" r="6" fill="#2f6b4f"/></g>
<circle cx="60" cy="52" r="16" fill="#f5cdb0"/>
<path d="M40 58C40 82 50 93 60 93S80 82 80 58C74 64 66 67 60 67S46 64 40 58Z" fill="#fff" stroke="#dfe3e6"/>
<path d="M47 62c5-5 10-3 13-1 3-2 8-4 13 1-6 3-10 2-13 1-3 1-7 2-13-1Z" fill="#fff" stroke="#dfe3e6" stroke-width=".8"/>
<circle cx="60" cy="56" r="3.2" fill="#e8a58c"/>
<g class="scene-eyes"><circle cx="54" cy="49" r="2.1" fill="#2b2b2b"/><circle cx="66" cy="49" r="2.1" fill="#2b2b2b"/></g>
<circle cx="49.5" cy="55" r="3.2" fill="#ef9a9a" opacity=".8"/><circle cx="70.5" cy="55" r="3.2" fill="#ef9a9a" opacity=".8"/>
<path d="M42 42C46 20 66 13 85 24 81 28 78 33 78 40Z" fill="#c8303c"/><rect x="40" y="37" width="41" height="10" rx="5" fill="#fff"/><circle cx="87" cy="25" r="6.5" fill="#fff"/>
</g>`;
const GIFT=`<g class="scene-gift"><rect width="24" height="21" rx="2.5" fill="#2f6b4f"/><rect x="10" width="4" height="21" fill="#f2c94c"/><rect y="8" width="24" height="4" fill="#f2c94c"/><path d="M12 0C7-7 2-2 8 1M12 0c5-7 10-2 4 1" stroke="#f2c94c" stroke-width="2.6" fill="none" stroke-linecap="round"/></g>`;
const TREE=`<g class="scene-tree"><path d="M24 2 40 30H32L46 56H2L16 30H8Z" fill="#2f6b4f"/><rect x="20" y="56" width="8" height="8" fill="#7a4b2a"/><circle cx="18" cy="26" r="2.8" fill="#e0475a"/><circle cx="30" cy="36" r="2.8" fill="#f2c94c"/><circle cx="14" cy="47" r="2.8" fill="#6fb6e8"/><circle cx="33" cy="49" r="2.8" fill="#e0475a"/><path class="scene-star" d="m24-6 2.4 4.8 5.3.8-3.8 3.7.9 5.3L24 6.1l-4.8 2.5.9-5.3-3.8-3.7 5.3-.8Z" fill="#f2c94c"/></g>`;
function burst(cx,cy,r,a,b,cls){let rays='';for(let i=0;i<14;i++){const g=i/14*Math.PI*2,x1=fixed(cx+Math.cos(g)*r*.3),y1=fixed(cy+Math.sin(g)*r*.3),x2=fixed(cx+Math.cos(g)*r*.86),y2=fixed(cy+Math.sin(g)*r*.86),x3=fixed(cx+Math.cos(g)*r),y3=fixed(cy+Math.sin(g)*r);rays+=`<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${i%2?a:b}" stroke-width="2.2" stroke-linecap="round"/><circle cx="${x3}" cy="${y3}" r="${i%2?1.9:1.4}" fill="${i%2?b:a}"/>`}return `<g class="scene-burst ${cls}" style="transform-origin:${cx}px ${cy}px">${rays}<circle cx="${cx}" cy="${cy}" r="3" fill="${a}"/></g>`}
const FIR=(x,s)=>`<g transform="translate(${x} ${fixed(60-60*s)}) scale(${s})"><path d="M20 0 34 24H28L40 46H32L44 66H-4L8 46H0L12 24H6Z" fill="#2f5d50"/><path d="M20 0 26 11C23 13 17 13 14 11ZM8 24C14 28 26 28 32 24L29 21C24 23 16 23 11 21ZM0 46C10 50 30 50 40 46L36 42C28 45 12 45 4 42Z" fill="#fff"/><rect x="17" y="66" width="6" height="6" fill="#6b4a33"/></g>`;
const SNOWMAN=`<g class="scene-snowman"><circle cx="20" cy="50" r="15" fill="#fff" stroke="#c9d7e0"/><circle cx="20" cy="26" r="11" fill="#fff" stroke="#c9d7e0"/><circle cx="16" cy="24" r="1.6" fill="#29323a"/><circle cx="24" cy="24" r="1.6" fill="#29323a"/><path d="M20 27l8 2-8 1Z" fill="#f08a3c"/><path d="M9 34c7 3 15 3 22 0l1 4c-8 3-16 3-24 0Z" fill="#4f86b8"/><path d="M8 16h24v-2c0-4-4-7-12-7S8 10 8 14Z" fill="#29323a"/><circle cx="20" cy="46" r="1.6" fill="#29323a"/><circle cx="20" cy="54" r="1.6" fill="#29323a"/></g>`;
const egg=(x,y,r,fill,pattern,stroke)=>`<g transform="translate(${x} ${y}) rotate(${r})"><ellipse rx="10" ry="13" fill="${fill}"/>${pattern==='zig'?`<path d="M-9.5-2l3.2-3.4 3.2 3.4 3.2-3.4 3.2 3.4 3.2-3.4 2.7 3" fill="none" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>`:pattern==='dots'?`<circle cx="-4" cy="-4" r="1.8" fill="${stroke}"/><circle cx="4" cy="-1" r="1.8" fill="${stroke}"/><circle cx="-2" cy="5" r="1.8" fill="${stroke}"/>`:`<path d="M-10 1h20M-9 5h18" stroke="${stroke}" stroke-width="2"/>`}</g>`;
const BUNNY=`<g class="scene-bunny"><g class="scene-ears"><ellipse cx="44" cy="22" rx="7" ry="20" fill="#f4efe9" stroke="#d9cfc4"/><ellipse cx="44" cy="23" rx="3.2" ry="14" fill="#f3b8c7"/><ellipse cx="62" cy="20" rx="7" ry="20" fill="#f4efe9" stroke="#d9cfc4" transform="rotate(14 62 20)"/><ellipse cx="62" cy="21" rx="3.2" ry="14" fill="#f3b8c7" transform="rotate(14 62 21)"/></g><circle cx="52" cy="54" r="19" fill="#f4efe9" stroke="#d9cfc4"/><g class="scene-eyes"><circle cx="45" cy="50" r="2.4" fill="#3a3330"/><circle cx="59" cy="50" r="2.4" fill="#3a3330"/></g><path d="M50 57h4l-2 2.4Z" fill="#e48aa1"/><path d="M36 58h10M36 62l10-2M58 58h10M58 60l10 2" stroke="#b9ada2" stroke-width="1" stroke-linecap="round"/><circle cx="41" cy="58" r="3" fill="#f3b8c7" opacity=".7"/><circle cx="63" cy="58" r="3" fill="#f3b8c7" opacity=".7"/></g>`;
const TULIP=(x,c)=>`<g transform="translate(${x} 62)"><path d="M6 18v38" stroke="#4f6d27" stroke-width="2.6"/><path d="M6 38c-6-2-9-7-9-11 5 1 8 5 9 9" fill="#6f9a3e"/><path d="M0 4 3 0l3 5 3-5 3 4c1 9-2 14-6 14S-1 13 0 4Z" fill="${c}"/></g>`;
const SUN=`<g class="scene-sun"><g class="scene-rays">${Array.from({length:12},(_,i)=>{const a=i/12*Math.PI*2;return `<path d="M${fixed(40+Math.cos(a)*23)} ${fixed(34+Math.sin(a)*23)}L${fixed(40+Math.cos(a)*31)} ${fixed(34+Math.sin(a)*31)}" stroke="#f2994a" stroke-width="3.4" stroke-linecap="round"/>`}).join('')}</g><circle cx="40" cy="34" r="17" fill="#f6b04d"/><circle cx="34" cy="31" r="2" fill="#7a4317"/><circle cx="46" cy="31" r="2" fill="#7a4317"/><path d="M33 38c4 4 10 4 14 0" stroke="#7a4317" stroke-width="2" fill="none" stroke-linecap="round"/></g>`;
const BOAT=`<g class="scene-boat"><path d="M0 18h40l-6 9H6Z" fill="#c2502d"/><path d="M20 -16v34" stroke="#5b4636" stroke-width="2"/><path d="M22-14 40 14H22Z" fill="#fffdf8" stroke="#e2dccf"/><path d="M18-8 4 14h14Z" fill="#f6b04d"/></g>`;
const GULL=`<path class="scene-gull" d="M0 6c4-6 8-6 11 0 3-6 7-6 11 0" stroke="#3b5059" stroke-width="2" fill="none" stroke-linecap="round"/>`;
const BALL=`<g class="scene-ball"><circle r="10" fill="#fffdf8" stroke="#e2dccf"/><path d="M0-10A10 10 0 0 1 8.7-5L0 0Z" fill="#c2502d"/><path d="M8.7 5A10 10 0 0 1 0 10L0 0Z" fill="#0b6874"/><path d="M-8.7 5A10 10 0 0 1-8.7-5L0 0Z" fill="#f6b04d"/><circle r="2.4" fill="#fffdf8"/></g>`;

// Hero art per theme and decoration level. Width is the SVG viewBox width.
const LEAF=(x,y,r,color)=>'<g transform="translate('+x+' '+y+') rotate('+r+')"><path d="M0 0C-15-16-2-33 20-40 29-19 20 1 0 0Z" fill="'+color+'"/><path d="M-5 8 14-30M4-10-4-18M10-20 19-16" fill="none" stroke="#fff4d8" stroke-width="1.8" stroke-linecap="round"/></g>';
const PUMPKIN='<g class="scene-pumpkin"><path d="M50 24Q43 10 60 7" stroke="#78915a" stroke-width="7" stroke-linecap="round" fill="none"/><ellipse cx="50" cy="62" rx="43" ry="34" fill="#d97823"/><ellipse cx="50" cy="62" rx="29" ry="34" fill="#f3a043"/><ellipse cx="50" cy="62" rx="15" ry="34" fill="#ed8a30"/><path d="M23 56l10-13 9 13ZM58 56l9-13 10 13ZM26 69l10 4 7-5 7 8 7-8 7 5 10-4-8 16H34Z" fill="#38272b"/></g>';
const BAT='<path d="M0 18Q10 1 21 13L27 6l5 8 5-8 6 7Q54 1 64 18 47 15 32 30 17 15 0 18Z" fill="#665071"/>';
function art(key,level){
 const playful=level==='playful',subtle=level==='subtle';
 if(key==='christmas'){
  if(subtle)return {w:120,svg:SANTA};
  return playful?{w:190,svg:`<g transform="translate(0 52)">${TREE}</g><g transform="translate(46 0)">${SANTA}</g><g transform="translate(160 99)">${GIFT}</g>`}:{w:150,svg:`${SANTA}<g transform="translate(118 99)">${GIFT}</g>`};
 }
 if(key==='newyear'){
  const a='var(--scene-spark-a)',b='var(--scene-spark-b)';
  if(subtle)return {w:110,svg:burst(55,56,40,a,b,'scene-burst-a')};
  return {w:playful?200:160,svg:burst(58,52,42,a,b,'scene-burst-a')+burst(playful?150:124,74,playful?34:28,b,a,'scene-burst-b')+(playful?burst(108,26,18,a,b,'scene-burst-c'):'')};
 }
 if(key==='winter'){
  if(subtle)return {w:110,svg:FIR(10,.9)+FIR(56,1.1)};
  return playful?{w:210,svg:FIR(0,.8)+FIR(38,1.15)+FIR(86,.95)+`<g transform="translate(150 50)">${SNOWMAN}</g>`}:{w:150,svg:FIR(0,.85)+FIR(40,1.15)+FIR(92,.95)};
 }
 if(key==='easter'){
  const eggs=egg(26,100,-12,'#dcb8e8','zig','#fff')+egg(52,103,8,'#f7e7a1','dots','#4f6d27')+egg(78,100,-4,'#9ad3b0','lines','#fff');
  if(subtle)return {w:110,svg:eggs};
  return playful?{w:210,svg:`<g transform="translate(96 30)">${BUNNY}</g>${TULIP(10,'#e48aa1')}${TULIP(186,'#f6b04d')}${eggs}${egg(166,102,12,'#f3b8c7','zig','#fff')}`}:{w:170,svg:`<g transform="translate(84 30)">${BUNNY}</g>${eggs}`};
 }
 if(key==='autumn'){
  return subtle?{w:95,svg:LEAF(35,90,12,'#b66b29')}:{w:playful?175:130,svg:LEAF(35,100,-25,'#b66b29')+LEAF(85,77,20,'#ca9441')+(playful?LEAF(139,105,-15,'#974d39'):'')};
 }
 if(key==='halloween'){
  return subtle?{w:110,svg:PUMPKIN}:{w:playful?180:125,svg:'<g transform="translate(0 17)">'+PUMPKIN+'</g>'+(playful?'<g transform="translate(105 13)">'+BAT+'</g><g transform="translate(120 72) scale(.7)">'+PUMPKIN+'</g>':'')};
 }
 if(key==='summer'){
  if(subtle)return {w:110,svg:`<g transform="translate(16 14)">${SUN}</g>`};
  return playful?{w:210,svg:`<g transform="translate(112 8)">${SUN}</g><g transform="translate(18 16)">${GULL}</g><g transform="translate(46 30)">${GULL}</g><g transform="translate(52 84)">${BOAT}</g><g transform="translate(178 101)">${BALL}</g>`}:{w:170,svg:`<g transform="translate(96 8)">${SUN}</g><g transform="translate(30 84)">${BOAT}</g>`};
 }
 return null;
}

// Small particles behind the hero content: snow, sparks, petals or bubbles.
function particles(key,level){
 const count={subtle:0,festive:10,playful:22}[level]||0;if(!count)return '';
 const random=seeded(key.length*977+count),kind={christmas:'flake',winter:'flake',newyear:'spark',easter:'petal',summer:'bubble',autumn:'leaf',halloween:'ember'}[key];let html='';
 for(let i=0;i<count;i++){
  const x=fixed(random()*96+2),y=fixed(random()*86+4),size=fixed(kind==='spark'?6+random()*7:kind==='petal'?6+random()*5:3+random()*5),dur=fixed(kind==='spark'?2.6+random()*2.6:9+random()*9),delay=fixed(-random()*18),drift=fixed((random()-.5)*36);
  html+=`<i class="scene-particle scene-${kind}" style="--x:${x}%;--y:${y}%;--s:${size}px;--dur:${dur}s;--d:${delay}s;--drift:${drift}px"></i>`;
 }
 return `<div class="scene-particles">${html}</div>`;
}

// Christmas light chain along the top edge of the greeting.
function lights(level){
 const count=level==='playful'?18:level==='festive'?12:0;if(!count)return '';
 const colors=['#e0475a','#f2c94c','#3f9b6e','#5aa9e6'];let bulbs='';
 for(let i=0;i<count;i++){const x=(i+.5)/count*100,seg=(x%(100/3))/(100/3),y=fixed(4+Math.sin(seg*Math.PI)*12);bulbs+=`<i class="scene-bulb" style="left:${fixed(x)}%;top:${y}px;--c:${colors[i%4]};--d:${fixed(-(i*.37)%2.4)}s"></i>`}
 return `<div class="scene-lights"><svg viewBox="0 0 300 24" preserveAspectRatio="none" aria-hidden="true"><path d="M0 4Q50 28 100 4Q150 28 200 4Q250 28 300 4" fill="none" stroke="var(--scene-wire)" stroke-width="1.6" vector-effect="non-scaling-stroke"/></svg>${bulbs}</div>`;
}

export function sceneMarkup(key,level){
 if(!SCENE_KEYS.includes(key))return '';
 const a=art(key,level);
 const sea=(cls,y,color)=>{let d='M0 '+y;for(let x=0;x<2400;x+=60)d+='q15 -7 30 0t30 0';return `<svg class="${cls}" viewBox="0 0 2400 24" preserveAspectRatio="none" aria-hidden="true"><path d="${d}V24H0Z" fill="${color}"/></svg>`};
 const edge=key==='winter'?'<div class="scene-snow-edge"></div>':key==='easter'?'<div class="scene-meadow"></div>':key==='summer'?`<div class="scene-sea">${sea('scene-wave-back',10,'#7fd6df')}${sea('scene-wave-front',15,'#0b6874')}</div>`:'';
 return `${particles(key,level)}${key==='christmas'?lights(level):''}${edge}${a?`<svg class="scene-art" viewBox="0 0 ${a.w} 120" style="--scene-w:${a.w}" aria-hidden="true" focusable="false">${a.svg}</svg>`:''}`;
}

export const SEASONAL_SCENE_CSS=String.raw`
:host{--scene-snow:#a9c6d8;--scene-wire:#5b6b5f;--scene-spark-a:#b8862a;--scene-spark-b:#6a63b5}
:host([data-theme=dark]){--scene-snow:#f4f9ff;--scene-wire:#c9d3cc;--scene-spark-a:#f1cd83;--scene-spark-b:#c3c6ed}
@media(prefers-color-scheme:dark){:host(:not([data-theme])){--scene-snow:#f4f9ff;--scene-wire:#c9d3cc;--scene-spark-a:#f1cd83;--scene-spark-b:#c3c6ed}}
/* The artwork has its own reserved column on the right, so greeting and actions never run under it (0.79.1). */
:host main .dashboard-hero[data-season-stage]:not(#x){--art-h:124px;--art-w:calc(var(--art-h) * var(--scene-w,120) / 120);position:relative;isolation:isolate;overflow:hidden;align-items:center;gap:12px 16px;padding:30px calc(var(--art-w) + 36px) 20px 24px!important;min-height:156px;border:1px solid var(--line)!important;border-radius:var(--card-radius,20px)!important;background:linear-gradient(115deg,var(--surface) 42%,var(--hero))!important;box-shadow:none!important}
:host main .dashboard-hero[data-season-stage]>:not(.season-scene):not(.season-art){position:relative;z-index:2}
/* Greeting on top, all actions together in one row below it, at every width. */
:host main .dashboard-hero[data-season-stage]:not(#x){display:flex;flex-wrap:wrap;justify-content:flex-start;align-items:center;column-gap:10px;row-gap:14px}
:host main .dashboard-hero[data-season-stage]>.season-scene+div:not(#x){flex:1 0 100%;min-width:0}
:host main .dashboard-hero[data-season-stage]>button:not(#x){margin:0!important;flex:0 0 auto;font-size:14px;font-weight:650}
:host main .dashboard-hero[data-season-stage]>.page-actions:not(#x#y#z){flex:1 1 100%;justify-content:flex-start;margin:0}
/* A phone on its side has little height: smaller artwork, so the actions stay in one row. */
:host([data-mobile-layout=landscape]) main .dashboard-hero[data-season-stage]:not([data-season-compact]):not(#x#y){--art-h:88px;min-height:0;padding:32px calc(var(--art-w) + 32px) 14px 20px!important;row-gap:10px}
:host main .dashboard-hero[data-season-stage] h2{color:var(--seasonal-detail,var(--ink))}
:host main .season-scene{position:absolute;inset:0;z-index:0;pointer-events:none;container-type:size;overflow:hidden}
:host main .season-art{position:absolute;right:20px;bottom:0;z-index:1;display:block;height:var(--art-h);width:var(--art-w);margin:0;pointer-events:none}
:host main .season-art .scene-art{display:block;width:100%;height:100%;overflow:visible}
:host main .dashboard-hero[data-season-level=subtle]:not(#x){--art-h:96px}
/* Narrow greeting, whatever the window: a small motif top right, actions use the full width. */
:host main .dashboard-hero[data-season-compact]:not(#x){--art-h:clamp(60px,17vw,84px);padding:34px 16px 16px!important;min-height:0}
:host main .dashboard-hero[data-season-compact]>.season-scene+div{padding-inline-end:calc(var(--art-w) + 10px)}
:host main .dashboard-hero[data-season-compact] .season-art{top:12px;right:10px;bottom:auto;max-width:46%}
:host main .scene-particle{position:absolute;left:var(--x);top:var(--y);width:var(--s);height:var(--s);opacity:.75}
:host main .scene-flake{border-radius:50%;background:var(--scene-snow);box-shadow:0 0 2px var(--scene-snow)}
:host main .scene-spark{background:var(--scene-spark-a);clip-path:polygon(50% 0,62% 38%,100% 50%,62% 62%,50% 100%,38% 62%,0 50%,38% 38%)}
:host main .scene-spark:nth-child(3n){background:var(--scene-spark-b)}
:host main .scene-leaf{background:#b66b29;border-radius:70% 0 70% 0;transform:rotate(25deg)}
:host main .scene-leaf:nth-child(3n){background:#ca9441}
:host main .scene-ember{background:#ec9a48;border-radius:50%;opacity:.55}
:host main .scene-petal{width:calc(var(--s) * .7);border-radius:60% 0 60% 0;background:#e9b6d3;opacity:.8}
:host main .scene-petal:nth-child(3n){background:#f7e7a1}:host main .scene-petal:nth-child(3n+1){background:#b9dfa0}
:host main .scene-bubble{border-radius:50%;border:1.5px solid color-mix(in srgb,var(--accent) 55%,transparent);background:color-mix(in srgb,#fff 40%,transparent);opacity:.7}
:host main .scene-lights{position:absolute;inset:0 0 auto;height:30px}
:host main .scene-lights svg{position:absolute;inset:0;width:100%;height:24px}
:host main .scene-bulb{position:absolute;width:8px;height:12px;margin-left:-4px;border-radius:50% 50% 45% 45%;background:var(--c);box-shadow:0 0 6px var(--c);transform-origin:50% 0}
:host main .scene-bulb::before{content:"";position:absolute;left:2px;top:-3px;width:4px;height:4px;border-radius:1px;background:var(--scene-wire)}
:host main .scene-meadow{position:absolute;inset:auto 0 0;height:22px;background:linear-gradient(135deg,transparent 50%,#6f9a3e 50%) 0 0/14px 10px repeat-x,linear-gradient(225deg,transparent 50%,#6f9a3e 50%) 0 0/14px 10px repeat-x,linear-gradient(#6f9a3e,#5b8532) 0 10px/100% 12px no-repeat}
:host main .scene-sea{position:absolute;inset:auto -40px 0;height:26px}
:host main .scene-sea svg{position:absolute;inset:0;width:100%;height:100%}
:host main .scene-snow-edge{position:absolute;inset:auto 0 0;height:16px;background:radial-gradient(circle at 12px 18px,#fff 12px,transparent 12.5px) 0 0/24px 16px repeat-x;filter:drop-shadow(0 -1px 0 color-mix(in srgb,var(--scene-snow) 70%,transparent))}
:host([data-theme=dark]) main .scene-snow-edge{filter:none;opacity:.9}
.season-strip{position:absolute;inset:auto 0 0;height:5px;pointer-events:none;z-index:0;opacity:.75}
:host header{position:relative}
:host([data-device-accent=christmas]) .season-strip{background:radial-gradient(circle,#e0475a 0 2.5px,transparent 3px) 0 0/48px 6px,radial-gradient(circle,#f2c94c 0 2.5px,transparent 3px) 12px 0/48px 6px,radial-gradient(circle,#3f9b6e 0 2.5px,transparent 3px) 24px 0/48px 6px,radial-gradient(circle,#5aa9e6 0 2.5px,transparent 3px) 36px 0/48px 6px}
:host([data-device-accent=newyear]) .season-strip{background:radial-gradient(circle,var(--scene-spark-a) 0 1.6px,transparent 2px) 0 0/22px 6px,radial-gradient(circle,var(--scene-spark-b) 0 1.4px,transparent 2px) 11px 3px/22px 6px}
:host([data-device-accent=winter]) .season-strip{height:8px;background:radial-gradient(circle at 8px 10px,var(--scene-snow) 7px,transparent 7.5px) 0 0/16px 8px repeat-x}
:host([data-device-accent=easter]) .season-strip{background:radial-gradient(ellipse 3px 4px,#dcb8e8 90%,transparent) 0 0/36px 6px,radial-gradient(ellipse 3px 4px,#f7e7a1 90%,transparent) 12px 0/36px 6px,radial-gradient(ellipse 3px 4px,#9ad3b0 90%,transparent) 24px 0/36px 6px}
:host([data-device-accent=autumn]) .season-strip{background:repeating-linear-gradient(110deg,#b66b29 0 12px,#ca9441 12px 24px,transparent 24px 36px)}
:host([data-device-accent=halloween]) .season-strip{background:repeating-linear-gradient(90deg,#ea8d30 0 12px,#665071 12px 24px,transparent 24px 36px)}
:host([data-device-accent=summer]) .season-strip{height:8px;background:radial-gradient(circle at 10px -4px,transparent 9px,#7fd6df 9.5px 11px,transparent 11.5px) 0 0/20px 8px repeat-x}
/* Motion, only when allowed. Negative delays from a shared clock keep re-renders seamless. */
@media(prefers-reduced-motion:no-preference){
 :host([data-scene-motion=on]) main .scene-flake{animation:scene-fall var(--dur) linear infinite;animation-delay:calc(var(--scene-clock,0s) + var(--d))}
 :host([data-scene-motion=on]) main .scene-petal,:host([data-scene-motion=on]) main .scene-leaf,:host([data-scene-motion=on]) main .scene-ember{animation:scene-fall var(--dur) ease-in-out infinite;animation-delay:calc(var(--scene-clock,0s) + var(--d))}
 :host([data-scene-motion=on]) main .scene-bubble{animation:scene-rise var(--dur) ease-in-out infinite;animation-delay:calc(var(--scene-clock,0s) + var(--d))}
 :host([data-scene-motion=on]) main .scene-spark{animation:scene-twinkle var(--dur) ease-in-out infinite;animation-delay:calc(var(--scene-clock,0s) + var(--d))}
 :host([data-scene-motion=on]) main .scene-bulb{animation:scene-glow 2.4s ease-in-out infinite;animation-delay:calc(var(--scene-clock,0s) + var(--d))}
 :host([data-scene-motion=on]) main .scene-wave-arm{transform-origin:84px 86px;animation:scene-hello 2.8s ease-in-out infinite;animation-delay:var(--scene-clock,0s)}
 :host([data-scene-motion=on]) main .scene-eyes{transform-box:fill-box;transform-origin:center;animation:scene-blink 5s infinite;animation-delay:var(--scene-clock,0s)}
 :host([data-scene-motion=on]) main .scene-star{transform-box:fill-box;transform-origin:center;animation:scene-twinkle 3.2s ease-in-out infinite;animation-delay:var(--scene-clock,0s)}
 :host([data-scene-motion=on]) main .scene-rays{transform-origin:40px 34px;animation:scene-spin 24s linear infinite;animation-delay:var(--scene-clock,0s)}
 :host([data-scene-motion=on]) main .scene-sea .scene-wave-front{animation:scene-sway 6s ease-in-out infinite;animation-delay:var(--scene-clock,0s)}
 :host([data-scene-motion=on]) main .scene-sea .scene-wave-back{animation:scene-sway 8s ease-in-out infinite reverse;animation-delay:var(--scene-clock,0s)}
 :host([data-scene-motion=on]) main .scene-boat,:host([data-scene-motion=on]) main .scene-gull,:host([data-scene-motion=on]) main .scene-ball{transform-box:fill-box;transform-origin:center;animation:scene-bob 4s ease-in-out infinite;animation-delay:var(--scene-clock,0s)}
 :host([data-scene-motion=on]) main .scene-ears{transform-box:fill-box;transform-origin:50% 100%;animation:scene-hop 4.5s ease-in-out infinite;animation-delay:var(--scene-clock,0s)}
 :host([data-scene-motion=on]) main .dashboard-hero[data-season-burst] .scene-burst{animation:scene-burst ${BURST_MS}ms cubic-bezier(.2,.8,.3,1) both;animation-delay:calc(var(--burst-clock,0ms) + var(--burst-offset,0ms))}
 :host([data-scene-motion=on]) main .dashboard-hero[data-season-burst] .scene-burst-b{--burst-offset:420ms}
 :host([data-scene-motion=on]) main .dashboard-hero[data-season-burst] .scene-burst-c{--burst-offset:820ms}
}
@keyframes scene-fall{from{transform:translate3d(0,calc(-1 * var(--y) - 14px),0) rotate(0)}to{transform:translate3d(var(--drift),calc(100cqh - var(--y) + 14px),0) rotate(220deg)}}
@keyframes scene-rise{from{transform:translate3d(0,calc(100cqh - var(--y) + 12px),0)}to{transform:translate3d(var(--drift),calc(-1 * var(--y) - 14px),0)}}
@keyframes scene-twinkle{0%,100%{opacity:.25;transform:scale(.7)}50%{opacity:1;transform:scale(1)}}
@keyframes scene-glow{0%,100%{opacity:.55;filter:saturate(.8)}50%{opacity:1;filter:saturate(1.2)}}
@keyframes scene-hello{0%,55%,100%{transform:rotate(0)}65%{transform:rotate(-14deg)}75%{transform:rotate(10deg)}85%{transform:rotate(-8deg)}}
@keyframes scene-blink{0%,93%,100%{transform:scaleY(1)}96%{transform:scaleY(.12)}}
@keyframes scene-spin{to{transform:rotate(360deg)}}
@keyframes scene-sway{0%,100%{transform:translateX(0)}50%{transform:translateX(-14px)}}
@keyframes scene-bob{0%,100%{transform:translateY(0) rotate(-3deg)}50%{transform:translateY(-3px) rotate(3deg)}}
@keyframes scene-hop{0%,72%,100%{transform:translateY(0)}80%{transform:translateY(-6px) rotate(-4deg)}88%{transform:translateY(0)}}
@keyframes scene-burst{0%{transform:scale(.12);opacity:0}22%{opacity:1}68%{transform:scale(1.06);opacity:1}100%{transform:scale(1);opacity:.95}}
@media(forced-colors:active){:host main .season-scene,:host main .season-art,.season-strip{display:none}}
@media print{:host main .season-scene,:host main .season-art,.season-strip{display:none}}
`;

function state(p){let s=states.get(p);if(!s){s={bursts:new Map()};states.set(p,s)}return s}
export function installSeasonalScenes(Panel){
 const original=Panel.prototype.render;
 Panel.prototype.render=function(){
  original.call(this);if(this.activeDialog)return;
  const root=this.shadowRoot,pref=devicePresentation(this),key=pref?.accent;
  root.querySelector('header .season-strip')?.remove();
  if(!pref||!SCENE_KEYS.includes(key)||this.demoActive)return;
  const level=pref.decor||'festive',doc=this.ownerDocument,now=doc.defaultView?.performance?.now?.()??Date.now();
  const style=doc.createElement('style');style.textContent=SEASONAL_SCENE_CSS;root.append(style);
  const header=root.querySelector('header');if(header&&level==='playful'){const strip=doc.createElement('div');strip.className='season-strip';strip.setAttribute('aria-hidden','true');header.append(strip)}
  const hero=root.querySelector('main .dashboard-hero');if(!hero)return;
  hero.dataset.seasonStage=key;hero.dataset.seasonLevel=level;
  // Shared clock: every infinite animation continues where it was before this render.
  hero.style.setProperty('--scene-clock',(-((now/1000)%3600)).toFixed(2)+'s');
  // The short New Year's burst plays once per theme and session, never on data updates.
  if(key==='newyear'){const s=state(this);if(!s.bursts.has(key))s.bursts.set(key,now);const elapsed=now-s.bursts.get(key);if(elapsed<BURST_MS+900){hero.dataset.seasonBurst='true';hero.style.setProperty('--burst-clock',(-Math.round(elapsed))+'ms')}}
  const scene=doc.createElement('div');scene.className='season-scene';scene.setAttribute('aria-hidden','true');
  const markup=sceneMarkup(key,level),template=doc.createElement('template');template.innerHTML=markup;
  const artwork=template.content.querySelector('.scene-art');
  scene.append(...[...template.content.childNodes].filter(n=>n!==artwork));hero.prepend(scene);
  if(artwork){const holder=doc.createElement('div');holder.className='season-art';holder.setAttribute('aria-hidden','true');holder.append(artwork);hero.style.setProperty('--scene-w',artwork.style.getPropertyValue('--scene-w'));hero.append(holder)}
  // Compact layout follows the width of the greeting itself (sidebar, split views, phones).
  const s=state(this),compact=width=>{const narrow=width<COMPACT_PX;if(narrow===(hero.dataset.seasonCompact==='true'))return;if(narrow)hero.dataset.seasonCompact='true';else delete hero.dataset.seasonCompact};
  // Measuring here would lay out the whole page twice. At the same panel width the greeting is as wide as last time; the observer corrects the rest.
  const room=Math.round(this.renderPass?.width||0)+'|'+(this.dataset.look||'');if(!room.startsWith('0|')&&s.room===room)compact(s.width);else{s.room=room;s.width=hero.getBoundingClientRect().width;compact(s.width)}
  s.observer?.disconnect();
  const Observer=doc.defaultView?.ResizeObserver;if(Observer){const view=doc.defaultView;s.observer=new Observer(entries=>{const width=entries.at(-1).borderBoxSize?.[0]?.inlineSize??entries.at(-1).target.getBoundingClientRect().width;view.requestAnimationFrame(()=>{if(hero.isConnected){s.width=width;compact(width)}})});s.observer.observe(hero,{box:'border-box'})}
 };
}
