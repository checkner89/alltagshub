// The home in front of its garden: one drawing for the greeting and the look back on the year.
// Decoration only. Everything is drawn here, nothing is loaded, and the text beside it always says the same.
import {easterSunday} from './seasonal-greetings.js?v=0.92.1-beta.2';

export const SEASONS=Object.freeze(['winter','spring','easter','summer','autumn','halloween','advent','christmas','newyear']);
const plus=(iso,days)=>{const d=new Date(iso+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+days);return d.toISOString().slice(0,10)};
// The four seasons follow the date, south of the equator half a year later. Holidays only join in where a household wants them.
export function seasonOf(today,holidays=true,south=false){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(today||''))return {base:'summer',season:'summer',candles:0};
 const year=today.slice(0,4),day=today.slice(5),month=Number(day.slice(0,2)),base=['winter','spring','summer','autumn'][(Math.floor(month%12/3)+(south?2:0))%4];
 if(holidays){
  const easter=easterSunday(Number(year)),fourth=plus(year+'-12-25',-(new Date(year+'-12-25T12:00:00Z').getUTCDay()||7));
  if(day>='12-30'||day==='01-01')return {base,season:'newyear',candles:0};
  if(day>='12-24')return {base,season:'christmas',candles:0};
  if(today>=plus(fourth,-21)&&month===12||today>=plus(fourth,-21)&&month===11)return {base,season:'advent',candles:1+Math.min(3,Math.floor((new Date(today+'T12:00:00Z')-new Date(plus(fourth,-21)+'T12:00:00Z'))/6048e5))};
  if(today>=plus(easter,-2)&&today<=plus(easter,1))return {base,season:'easter',candles:0};
  if(day>='10-25'&&day<='10-31')return {base,season:'halloween',candles:0};
 }
 return {base,season:base,candles:0};
}
// Day, evening or night. The sun of Home Assistant knows best, a clock is good enough without it.
export function lightOf(hass,now=new Date()){
 const up=Number(hass?.states?.['sun.sun']?.attributes?.elevation);
 if(Number.isFinite(up)&&hass?.states?.['sun.sun'])return up>8?'day':up>-5?'gold':'night';
 const hour=now.getHours();return hour>=8&&hour<17?'day':hour>=6&&hour<21?'gold':'night';
}
// Four windows, in quarters of the day. The last light only comes on when everything is done.
export function lights(done,total){if(!total)return 0;if(done>=total)return 4;return Math.min(3,Math.max(done>0?1:0,Math.floor(Math.max(0,done)/total*4)))}

const rep=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join(''),fix=n=>Number(n.toFixed(1));
export const at=(x,y,k,s)=>'<g transform="translate('+fix(x)+' '+fix(y)+') scale('+k+')">'+s+'</g>';
const move=(kind,s,style='')=>'<g class="hs-m hs-'+kind+'"'+(style?' style="'+style+'"':'')+'>'+s+'</g>';
export const rect=(x,y,w,h,f,r=0)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'"'+(r?' rx="'+r+'"':'')+' fill="'+f+'"/>';
export const shape=(d,f)=>'<path d="'+d+'" fill="'+f+'"/>';
export const line=(d,f,w=2)=>'<path d="'+d+'" stroke="'+f+'" stroke-width="'+w+'" stroke-linecap="round" fill="none"/>';
export const dot=(x,y,r,f)=>'<circle cx="'+fix(x)+'" cy="'+fix(y)+'" r="'+r+'" fill="'+f+'"/>';
export const oval=(x,y,a,b,f)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+a+'" ry="'+b+'" fill="'+f+'"/>';
const INK='#263942',SNOW='#fff8e6',CAP='var(--hs-snow,#fff8e6)',AMBER='#ffce62',COPPER='#d9753b',RED='#bc4436',WOOD='#754d38';
export const star=(x,y,k,f=AMBER)=>at(x,y,k,shape('M0 -10Q1 -1 8 0Q1 1 0 10Q-1 1 -8 0Q-1 -1 0 -10',f));

export function fir(x,y,k,{lit=false,snow=true}={}){return at(x,y,k,rect(-4,-13,8,15,WOOD)+shape('M0 -95L-21 -52L-13 -54L-30 -26L-20 -29L-36 -3Q0 6 36 -3L20 -29L30 -26L13 -54L21 -52Z','var(--hs-fir)')+shape('M0 -95L-19 -58L-6 -65L1 -61L9 -68L17 -59Z M-12 -52L-26 -31L-8 -39L1 -34L13 -43L25 -32L12 -52L2 -45Z',snow?'#d9ece7':'#4e8567')+(lit?star(0,-94,1.3)+rep(12,i=>dot((i%4-1.5)*(6+3*Math.floor(i/4)),-54+Math.floor(i/4)*20+i%3*3,2.6,i%2?AMBER:'#ff9470')):''))}
const leaf=(x,y,k,f)=>at(x,y,k,shape('M-7 4Q-4 -9 8 -5Q7 6 -7 4',f)+line('M-8 5L4 -2',WOOD,.8));
export function tree(x,y,k,base){
 const tones=base==='autumn'?['#a64431','#cf612d','#f0983c','#eeb557']:base==='summer'?['#29644e','#478054','#79a451','#abc660']:['#ab6e75','#d88387','#f7a6a4','#ffd4ba'];
 return at(x,y,k,rect(-5,-87,10,89,WOOD,3)+line('M0 -18Q-1 -65 -29 -77M0 -26Q4 -55 32 -72M0 -66L9 -110',WOOD,5)+move('breeze',rep(17,i=>dot(Math.sin(i*3.8)*32,-80+Math.cos(i*2.7)*25,17+i%8,tones[Math.floor(i/5)]))+rep(20,i=>leaf(Math.sin(i*3.8)*39,-80+Math.cos(i*2.7)*33,.45,tones[(i+2)%4]))));
}
const pumpkin=(x,y,k,face)=>at(x,y,k,line('M0 -18q-3 -8 4 -11','#475832',4)+oval(-8,-10,9,11,'#cc5b24')+oval(8,-10,9,11,'#e4772f')+oval(0,-10,9,12,'#fc9938')+(face?move('glow',shape('M-11 -10L-7 -16L-4 -10ZM4 -10L7 -16L11 -10ZM-8 -7Q0 2 8 -7L2 -5L0 -7L-3 -4Z','#fff89a')):''));
export function pet(x,y,bunny){const f=bunny?SNOW:'#36353d';return at(x,y,.86,oval(0,0,13,3,'#151c242c')+(bunny?'':move('tiny',line('M4 -2Q23 3 19 -15Q18 -19 16 -17',f,5)))+oval(0,-9,9,11,f)+move('tiny',(bunny?oval(-5,-29,3.8,11,f)+oval(5,-29,3.8,11,f)+oval(5,-30,1.5,7,'#ed9390'):shape('M-9 -18L-9 -29L-2 -23H3L10 -29L9 -18Z',f))+oval(0,-18,10,8,f)+move('blink',dot(-4,-18,1.5,bunny?INK:AMBER)+dot(4,-18,1.5,bunny?INK:AMBER))+shape('M-2 -15H2L0 -13Z','#ec9785')))}
export function pane(x,y,lit,snow){return at(x,y,1,rect(-3,-3,29,34,'var(--hs-trim)',1)+rect(0,0,23,28,'#324e57')+'<g class="hs-light'+(lit?' lit':'')+'">'+dot(11,14,28,'url(#hs-shine)')+rect(0,0,23,28,'#ffde81')+shape('M0 0H23V28Z','#fff2ab')+'</g>'+rect(10,0,2.6,28,WOOD)+rect(0,12,23,2.5,WOOD)+rect(-5,28,33,4,snow?SNOW:WOOD,1))}
const door=(festive,y=0)=>'<g transform="translate(0 '+y+')">'+rect(-15,-52,30,51,'var(--hs-trim)',12)+rect(-12,-49,24,49,'var(--hs-door)',10)+dot(7,-17,2,AMBER)+rect(-19,-3,38,5,'#aa8d71',1)+(festive?dot(0,-34,9,'#34724c')+dot(0,-34,5,'var(--hs-door)')+dot(-4,-27,3,RED)+dot(3,-27,3,RED):dot(0,-35,5,'var(--hs-trim)'))+'</g>';
const bulb=(x,y,i)=>at(x,y,1,line('M0 -5V1',WOOD,1)+dot(0,2,6,'#ffd85d39')+dot(0,2,2.7,i%3?'#fff6b8':'#ff9671'));
const chimney=(x,y,snow)=>rect(x,y,18,42,WOOD)+rect(x-3,y-2,24,7,'var(--hs-roof)',2)+(snow?rect(x-4,y-5,26,5,CAP,2)+rep(3,i=>move('puff',dot(x+9,y-8,5+i*1.6,'#fff9e3'),'--d:-'+fix(i*1.6)+'s')):'');

function gable(lit,snow,festive){
 return oval(0,1,86,8,'#12242133')+shape('M-65 0V-97L0 -156L65 -97V0Z','var(--hs-wall)')+rep(8,i=>rect(-64,-94+12*i,128,1,'#77331e26'))+rect(-66,-6,132,6,WOOD)+chimney(39,-150,snow)+
 shape('M-79 -94L0 -166L79 -94L66 -90L0 -146L-66 -90Z','var(--hs-roof)')+line('M-77 -97L0 -165L77 -97',snow?CAP:'var(--hs-roof)',9)+line('M-66 -94L0 -151L66 -94','var(--hs-trim)',3)+
 dot(0,-113,14,'var(--hs-trim)')+dot(0,-113,11,INK)+dot(0,-113,8,AMBER)+line('M0 -123V-103M-10 -113H10',WOOD,2)+
 [[-48,-84],[25,-84],[-48,-40],[25,-40]].map(([x,y],i)=>pane(x,y,i<lit,snow)).join('')+door(festive)+(festive?rep(15,i=>bulb((i-7)*10,-151+Math.abs(i-7)*8.6,i)):'');
}
// A block of flats: your own flat shows the lights, with a balcony, neighbours above and a shared front door.
function block(lit,snow,festive){
 const railing=(x,y)=>rect(x,y,56,3,'var(--hs-roof)',1)+rep(7,i=>rect(x+2+i*8.4,y,1.6,15,'var(--hs-roof)'))+rect(x-2,y+14,60,4,WOOD,1);
 const small=(x,y,on)=>rect(x-2,y-2,20,21,'var(--hs-trim)',1)+rect(x,y,16,17,on?'#e9c987':'#324e57')+rect(x+7,y,2,17,WOOD);
 return oval(0,1,92,8,'#12242133')+rect(-72,-150,144,150,'var(--hs-wall)',2)+rep(11,i=>rect(-72,-142+12*i,144,1,'#77331e26'))+rect(-73,-6,146,6,WOOD)+chimney(38,-182,snow)+
 rect(-79,-158,158,10,'var(--hs-roof)',2)+(snow?rect(-81,-163,162,7,CAP,3):'')+rect(-72,-148,144,3,'var(--hs-trim)')+line('M-40 -158V-180M-49 -176H-31M-46 -170H-34',WOOD,2)+
 small(-56,-137,true)+small(-24,-137,false)+small(8,-137,false)+small(40,-137,true)+
 [[-62,-106],[-28,-106],[6,-106],[40,-106]].map(([x,y],i)=>pane(x,y,i<lit,snow)).join('')+railing(-66,-76)+railing(8,-76)+dot(-50,-79,5,'#4e8567')+dot(-42,-80,4,'#d88387')+dot(26,-79,5,'#4e8567')+
 small(-56,-41,false)+small(40,-41,false)+door(festive)+(festive?rep(15,i=>bulb((i-7)*10.6,-150,i)):'');
}
export const building=(home,lit,snow,festive)=>home==='apartment'?block(lit,snow,festive):gable(lit,snow,festive);

function garden({base,season,candles},compact,evening){
 const snow=base==='winter',holiday=season==='christmas',near=compact?-96:-113;
 let back=snow?fir(near,0,compact?1.05:1.32,{lit:holiday})+(compact?'':fir(-155,2,.75)+fir(103,2,.85)):holiday?fir(near,0,compact?1.05:1.3,{lit:true,snow:false}):tree(near,0,compact?.68:.96,base);
 if(base==='summer'&&!holiday)back+=line('M'+(compact?-140:-170)+' -42Q-108 -22 -65 -47',WOOD)+rep(compact?2:3,i=>at((compact?-122:-147)+i*29,-36+i%2*3,.85,move('flag',shape('M-9 0H9L16 9L11 14L8 10V25H-8V10L-12 15L-16 9Z',[SNOW,'#eb8861','#579eaf'][i])+rect(-6,-3,3,7,WOOD))));
 let front=pet(86,9,season==='easter');
 if(base==='autumn')front+=pumpkin(-79,6,1.22,season==='halloween')+pumpkin(-101,9,.78,false)+rep(compact?8:12,i=>leaf(-121+i*10,8+Math.sin(i*3)*6,.62,i%2?AMBER:COPPER));
 if(base==='spring'||base==='summer')front+=rep(compact?9:14,i=>at((compact?-138:-180)+i*(compact?9:9.6),4+Math.sin(i*5)*5,.75,line('M0 0L-3 -13','#457248')+dot(-3,-13,5,i%2?'#ffad75':SNOW)+dot(-3,-13,2,'#eeaa36')));
 if(season==='easter')front+=rep(3,i=>at(-112+i*15,6+i%2*5,1,oval(0,-9,7,10,['#9e7bc9','#f99278','#77cacc'][i])+line('M-6 -9l3 2 3 -2 3 2 3 -2',SNOW)));
 if(season==='spring')front+=at(near+10,-120,1,move('flight',oval(-5,0,5,8,AMBER)+oval(5,0,5,8,COPPER)+oval(0,2,1.5,6,INK)));
 if(season==='halloween')front+=rep(2,i=>at(-97+i*30,-140-i*18,.8,move('flight',shape('M-18 -6Q-8 -7 -3 -1L-3 -6L0 -4L3 -6L3 -1Q10 -7 18 -6Q11 -2 12 4Q5 1 0 9Q-6 1 -12 4Q-11 -3 -18 -6','var(--hs-bat)'))));
 if(season==='advent')front+=rep(4,i=>at((compact?-122:-128)+12*i,9,1,rect(-4,-22,9,23,RED,2)+(i<candles?move('glow',oval(0,-27,3,6,AMBER)+dot(0,-26,2,SNOW)):'')));
 if(base==='summer'&&evening)front+=rep(8,i=>at(-140+i*29,-14-i%4*11,1,move('bob',move('glow',dot(0,0,6,'#fffa8044')+dot(0,0,2,'#ffff94'),'--d:-'+fix(i*.6)+'s'))));
 return {back,front};
}
const BAND='preserveAspectRatio="none" viewBox="0 0 400 60"';
/** The whole picture for a box of any size: the sky and the ground stretch, the home keeps its shape at the right edge. */
export function homeScene({season,light='day',lit=0,home='',mode='garden',finale=false}){
 const snow=season.base==='winter',festive=season.season==='advent'||season.season==='christmas',evening=light!=='day',full=mode==='garden';
 const defs='<defs><radialGradient id="hs-shine"><stop stop-color="#ffe595"/><stop offset="1" stop-color="#ffbb39" stop-opacity="0"/></radialGradient></defs>';
 const party=finale?(season.season==='newyear'?rep(2,j=>at(j?70:-88,j?-168:-150,1,move('burst',rep(16,i=>'<g transform="rotate('+i*22.5+')">'+line('M0 -17V-30',i%2?AMBER:SNOW,3)+'</g>'),'--d:'+(j*.25)+'s'))):rep(5,i=>at((i-2)*28,-160+Math.abs(i-2)*15,1,move('spark',star(0,0,1.35),'--d:'+fix(i*.09)+'s')))):'';
 const place=compact=>{const g=full?garden(season,compact,evening):{back:'',front:''};return '<svg class="hs-place '+(compact?'hs-near':'hs-far')+'" width="1" height="1" focusable="false">'+defs+(full?shape('M-14 2Q-8 12 -51 60H19Q21 17 14 2','var(--hs-path)'):'')+'<g class="hs-garden">'+g.back+'</g>'+building(home,lit,snow,festive)+'<g class="hs-garden">'+g.front+'</g>'+party+'</svg>'};
 const fall=full&&season.season!=='newyear'&&['winter','spring','autumn'].includes(season.base)?'<svg class="hs-air" focusable="false">'+rep(snow?18:8,i=>'<svg x="'+(46+(i*13%27)*2)+'%" overflow="visible">'+move('fall',snow?dot(0,0,1.2+i%3*.65,SNOW):leaf(0,0,season.base==='autumn'?.68:.4,season.base==='autumn'?(i%2?AMBER:COPPER):'#ffb6bc'),'--t:'+(8+i%6)+'s;--d:-'+fix(i*2.7%9)+'s;--y:'+(12+i*47%130)+'px')+'</svg>')+'</svg>':'';
 const heaven=full?'<svg class="hs-sun" viewBox="-34 -34 68 68" focusable="false">'+dot(0,0,32,'#fff6c92b')+(light==='night'?shape('M7 -18A19 19 0 1 0 19 7Q-5 9 7 -18',SNOW):dot(0,0,20,'#fff4bf'))+'</svg>'+(light==='night'?'<svg class="hs-air" focusable="false">'+rep(15,i=>'<svg x="'+(48+(i*7%17)*3)+'%" y="'+(5+(i*37%53))+'%" overflow="visible">'+star(0,0,fix(.22+i%4*.09),SNOW)+'</svg>')+'</svg>':''):'';
 const ground=full?'<svg class="hs-hills" '+BAND+' focusable="false">'+oval(330,62,250,46,'var(--hs-hill)')+oval(60,66,400,34,'var(--hs-land)')+oval(340,62,220,30,'var(--hs-land)')+'</svg>':'';
 return heaven+ground+place(false)+place(true)+fall;
}
export const RUN_MS=8000;
export const HOUSE_SCENE_CSS=`
.hs{--hs-wall:#e8995c;--hs-roof:color-mix(in srgb,var(--accent) 78%,#5b2a1c);--hs-door:color-mix(in srgb,var(--accent) 72%,#10231f);--hs-trim:#ffe5bc;--hs-fir:#246052;--hs-bat:#263942;--hs-path:#f2cd96;--hs-land:#a9c569;--hs-hill:#69996a;--hs-top:#bde5f0;--hs-bottom:#fff7dd;--hs-text:#1f3430;position:absolute;inset:0;overflow:hidden;border-radius:inherit;pointer-events:none;container:home-scene/inline-size;background:linear-gradient(165deg,color-mix(in srgb,var(--hs-top) 93%,var(--accent)),var(--hs-bottom))}
.hs[data-base=winter]{--hs-top:#bedde8;--hs-land:#fffaf0;--hs-hill:#95b8bf;--hs-path:#c3d0d8}.hs[data-base=autumn]{--hs-land:#dea34c;--hs-hill:#ae7248}
.hs[data-light=gold]{--hs-top:#f8c298;--hs-bottom:#fff0c5}
.hs[data-light=night]{--hs-wall:#b26648;--hs-roof:color-mix(in srgb,var(--accent) 34%,#3a2836);--hs-door:color-mix(in srgb,var(--accent) 30%,#10231f);--hs-trim:#f3d5a4;--hs-fir:#12373a;--hs-bat:#0d1118;--hs-path:#d8b88a;--hs-land:#42645a;--hs-hill:#294354;--hs-top:#12273e;--hs-bottom:#485981;--hs-text:#fff8e6}
.hs[data-light=night][data-base=winter]{--hs-land:#a1bcc9;--hs-path:#8aa4b7}.hs[data-light=night][data-base=autumn]{--hs-land:#926048}.hs[data-light=night][data-season=halloween]{--hs-top:#231a38;--hs-bottom:#975064}
.hs[data-mode=house]{background:none;--hs-text:var(--ink);--hs-snow:#b9d2dc}
.hs svg{display:block}.hs-place{position:absolute;right:196px;bottom:22px;overflow:visible!important;transform:scale(1.02);transform-origin:0 0}.hs-near{display:none!important}
.hs-hills{position:absolute;inset:auto 0 0;width:100%;height:66px}.hs-air{position:absolute;inset:0;width:100%;height:100%;overflow:visible}.hs-sun{position:absolute;right:62px;top:14px;width:62px;height:62px}
.hs-light{opacity:0;transition:opacity .45s}.hs-light.lit{opacity:1}.hs-burst,.hs-spark{opacity:0}
@container home-scene (max-width:640px){.hs-far{display:none!important}.hs-near{display:block!important;right:94px;bottom:20px;transform:scale(.8)}.hs-hills{height:46px}.hs-sun{width:46px;height:46px;right:10px;top:8px}}
@container home-scene (max-width:350px){.hs-near{right:76px;transform:scale(.72)}.hs-near .hs-garden:first-of-type{display:none}}
.hs .hs-m{animation-play-state:paused;animation-delay:calc(var(--d,0s) - var(--ran,0s))}.hs .hs-burst,.hs .hs-spark{animation-delay:calc(var(--d,0s) - var(--party,0s))}.hs.run .hs-m{animation-play-state:running}
/* Without motion, snow and leaves hang in the air instead of sticking to the top edge. */
.hs-fall{transform:translateY(var(--y,40px))}
@media(prefers-reduced-motion:no-preference){
.hs-fall{animation:hs-fall var(--t) linear infinite}.hs-glow{animation:hs-glow 3.2s ease-in-out infinite alternate}.hs-breeze{animation:hs-breeze 5s ease-in-out infinite alternate;transform-origin:50% 100%;transform-box:fill-box}.hs-bob{animation:hs-bob 4.2s ease-in-out infinite alternate}.hs-flight{animation:hs-flight 9s ease-in-out infinite alternate}.hs-blink{animation:hs-blink 7s infinite;transform-origin:center;transform-box:fill-box}.hs-flag{animation:hs-flag 3.3s ease-in-out infinite alternate;transform-origin:50% 0;transform-box:fill-box}.hs-puff{animation:hs-puff 5s ease-out infinite}.hs-tiny{animation:hs-tiny 3s ease-in-out infinite alternate;transform-origin:50% 100%;transform-box:fill-box}.hs-burst{animation:hs-burst 1.65s both;transform-origin:center;transform-box:fill-box}.hs-spark{animation:hs-spark 1.9s both;transform-origin:center;transform-box:fill-box}
}
@keyframes hs-fall{0%{transform:translate(0,-35px) rotate(0)}40%{transform:translate(14px,80px) rotate(65deg)}100%{transform:translate(-8px,286px) rotate(150deg)}}@keyframes hs-glow{from{opacity:.6}to{opacity:1}}@keyframes hs-breeze{from{transform:rotate(-2deg)}to{transform:rotate(3deg)}}@keyframes hs-bob{to{transform:translate(5px,-6px)}}@keyframes hs-flight{0%{transform:translate(-16px,5px) rotate(-8deg)}50%{transform:translate(12px,-12px)}to{transform:translate(30px,3px) rotate(8deg)}}@keyframes hs-flag{to{transform:skewX(-7deg)}}@keyframes hs-blink{0%,44%,48%,100%{transform:scaleY(1)}46%{transform:scaleY(.08)}}@keyframes hs-burst{0%{transform:scale(.06);opacity:0}20%{opacity:1}90%,100%{transform:scale(1.15);opacity:0}}@keyframes hs-spark{0%{transform:translateY(6px) scale(.25);opacity:0}25%{opacity:1}100%{transform:translateY(-28px) scale(1.3);opacity:0}}@keyframes hs-puff{from{transform:translate(0,0);opacity:.6}to{transform:translate(20px,-34px);opacity:0}}@keyframes hs-tiny{to{transform:rotate(9deg)}}
@media(forced-colors:active){.hs{display:none}}
`;
