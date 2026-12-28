// The house on the wall display through the year: nine drawn motifs, each for day and night.
// Everything is generated here from fixed values. Nothing is loaded and no household data is drawn.
import {easterSunday} from './seasonal-greetings.js?v=0.92.1-beta.3';

export const MOTIFS=['winter','spring','easter','summer','autumn','halloween','advent','christmas','newyear'];
/** Which motif belongs to a household day. Null means: draw nothing. UTC only counts whole calendar days here. */
export function wallSeason(today,{enabled=false,holidays=true,night=false,plain=false,locked=false,reduce=false}={}){
 if(!enabled||plain||locked||!/^\d{4}-\d{2}-\d{2}$/.test(today||''))return null;
 const at=Date.parse(today+'T12:00:00Z');if(!Number.isFinite(at)||new Date(at).toISOString().slice(0,10)!==today)return null;
 const year=Number(today.slice(0,4)),month=Number(today.slice(5,7)),day=today.slice(5);
 let key=month<3||month===12?'winter':month<6?'spring':month<9?'summer':'autumn';
 if(holidays){
  // The first Sunday of Advent is three weeks before the last Sunday before Christmas Day.
  const christmas=Date.UTC(year,11,25,12),advent=christmas-((new Date(christmas).getUTCDay()||7)+21)*864e5;
  if(day==='12-31'||day==='01-01')key='newyear';
  else if(day>='12-24'&&day<='12-26')key='christmas';
  else if(at>=advent&&day<'12-24')key='advent';
  else if(day==='10-31')key='halloween';
  else if(month===3||month===4){const since=at-Date.parse(easterSunday(year)+'T12:00:00Z');if(since===0||since===864e5)key='easter'}
 }
 return {key,night,animate:!reduce&&!night};
}

// ---- the drawing ---------------------------------------------------------------------------------------------------
const rep=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
const SNOW='#f5f4e9',DARK='#193f39',GOLD='#ffcf65',WOOD='#69443c',CORAL='#dc6746';
const path=(d,f)=>'<path d="'+d+'" fill="'+f+'"/>',line=(d,f,w=2)=>'<path d="'+d+'" stroke="'+f+'" stroke-width="'+w+'" stroke-linecap="round" fill="none"/>';
const oval=(x,y,w,h,f)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+w+'" ry="'+h+'" fill="'+f+'"/>',dot=(x,y,w,f)=>oval(x,y,w,w,f);
const at=(x,y,s,t)=>'<g transform="translate('+x+' '+y+') scale('+s+')">'+t+'</g>',move=(k,t)=>'<g class="ah-'+k+'">'+t+'</g>';
const pine=(x,y,s,f)=>'<g transform="translate('+x+' '+y+') scale('+s+')" fill="'+f+'"><path d="M-2 0v-62h4V0Z"/>'+rep(8,i=>{const w=5+i*2.85,h=17+i*1.6;return '<path d="M0 '+(-98+i*9)+'Q-'+w*.48+' '+(-98+i*9+h*.62)+' -'+w+' '+(-98+i*9+h)+'l'+w*.64+' -3 -2 4 '+w*.5+' -4 '+w*.36+' 3 -1 -4 '+w*.62+' 4Z"/>'})+'</g>';
const star=(x,y,s)=>at(x,y,s,path('M0 -12L3 -4 12 -3 5 3 7 11 0 7 -7 11 -5 3 -12 -3 -3 -4Z',GOLD));
const tree=(x,y,k,colors)=>at(x,y,k,line('M0 0V-87M0 -20L-35 -65M0 -33L35 -80',WOOD,8)+
 rep(14,i=>dot(Math.sin(2.4*i)*(i%3+31),-87+Math.cos(2.4*i)*32,30-i%4,colors[Math.floor(i/5)]))+
 rep(29,i=>oval(Math.sin(4*i)*((i*13)%55),-89+Math.cos(4*i)*(i*3%52),4,2,colors[(i+2)%3])));
const pumpkin=(x,y,s,lit)=>at(x,y,s,line('M0 -19q-4 -9 3 -10',WOOD,4)+oval(-10,-11,10,12,'#cd5626')+oval(10,-11,10,12,'#e07728')+oval(0,-11,11,13,'#f59631')+(lit?move('glimmer',path('M-13 -12L-9 -18L-5 -12ZM5 -12L9 -18L13 -12ZM-9 -8Q0 3 9 -8L4 -6L1 -8L-3 -5Z','#fff2a1')):''));
const firework=(x,y,k,f)=>at(x,y,k,move('bloom',rep(14,i=>'<g transform="rotate('+i*360/14+')">'+line('M0 -10V-22',f,2.4)+dot(0,-28-i%2*4,2,f)+'</g>')));
function cottage(cold,night){
 const wall=night?'#904b39':'#a4583e',side=night?'#573432':'#723e31',pane=night?'#ffdb8d':'#add1cd',roof=cold?SNOW:'#364e49';
 return path('M295 146l58-51 63 48v64H295Z',wall)+path('M408 146h91v59h-91Z',side)+path('M280 153l73-66h97l65 66H407l-54-51-59 51Z','#273f3e')+path('M455 118V76h17v63Z','#ae6445')+
  path('M274 151l78-70h97l70 69-110-3-56-50-68 59Z'+(cold?'M451 73h25v7h-25Z':''),roof)+(cold?'<g opacity=".6">'+line('M463 65q3-10-11-10t-13-12','#f8f2d9',4)+'</g>':'')+
  path('M342 206v-40h22v40Z',DARK)+dot(358,188,1.8,'#ffdb8d')+dot(353,133,9,'#ffdb8d')+
  [308,377,423,468].map(x=>at(x,163,1,'<rect width="19" height="23" fill="'+pane+'" stroke="#4b372a" stroke-width="3"/>'+'<path stroke="#724430" stroke-width="2" d="M9 0v23M0 11h19"/><path stroke="'+SNOW+'" stroke-width="4" d="M-3 24h25"/>')).join('');
}
const SKY={winter:'#87b1be',spring:'#a6d6d5',easter:'#b4dce6',summer:'#74c1d9',autumn:'#efbc7c',halloween:'#b57973',advent:'#799dac',christmas:'#669a9e',newyear:'#546682'};
/** One motif as inline SVG. The id names the clip path of this one picture, so two displays on a page never share it. */
export function illustration(key,night=false,id='wallSky'){
 if(!MOTIFS.includes(key)||!/^[a-zA-Z][\w-]*$/.test(id))throw Error('Invalid scene');
 const cold=['winter','advent','christmas','newyear'].includes(key),spooky=key==='halloween',fall=key==='autumn'||spooky,party=key==='newyear',summer=key==='summer',pick=(day,dark)=>night?dark:day;
 const sky=night?(spooky?'#34243e':party?'#17233e':'#19354a'):SKY[key],grass=cold?pick('#e5ece6','#a0b7c8'):fall?pick('#d99c4b','#92553c'):pick('#a2bf68','#41685a');
 let scene='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 244" aria-hidden="true" focusable="false"><defs><clipPath id="'+id+'"><path d="M42 244Q115 187 163 156C261 77 310 25 390 25S517 95 570 133Q661 213 732 244Z"/></clipPath></defs><g clip-path="url(#'+id+')">'+path('M0 0H760V244H0Z',sky);
 if(night||party)scene+=rep(46,i=>dot(125+i*97%510,24+i*i*13%135,i%4*.39+.65,SNOW));
 if(!party)scene+=night?path('M417 38A23 23 0 1 0 439 69Q406 70 417 38',SNOW):dot(420,72,29,spooky?'#ffb56a':'#ffe6a4');
 scene+=path('M60 196L262 101 350 155 490 99 627 168 700 244H40Z',night?'#355064':fall?'#ae6547':'#668884')+path('M53 236L280 164 343 174 490 136 700 231V244H50Z',night?'#41636c':fall?'#d48949':'#9ab2a9')+rep(26,i=>pine(94+23*i,205+Math.sin(i)*10,.31+i*31%39/100,night?'#244455':fall?'#955039':'#50736c'))+'</g>';
 if(party)scene+=firework(305,68,.93,GOLD)+firework(397,52,.71,SNOW)+firework(504,81,1.08,'#ff9871');
 scene+=path('M20 244Q226 153 413 196Q573 158 745 244Z',night?'#5e7881':cold?'#cdded8':fall?'#b97a3b':'#759756');
 const leaves=fall?pick(['#af4325','#dd692c','#f3a544'],['#773933','#a04a2b','#bf6928']):summer?pick(['#2b6847','#589341','#83aa46'],['#184e47','#236557','#438556']):pick(['#c76b78','#e7959d','#ffc4bf'],['#713e5b','#9c5874','#c77c91']);
 if(cold)scene+=pine(205,211,1.22,'#477167')+pine(243,212,.81,DARK)+pine(554,202,1.08,'#477167')+pine(591,213,1.49,DARK)+pine(639,228,.85,'#41645d');
 else scene+=tree(184,223,1.04,leaves)+tree(590,213,.93,leaves)+pine(647,228,.77,DARK);
 scene+=cottage(cold,night)+path('M12 244Q159 191 359 207Q548 180 748 244Z',grass)+path('M357 205Q447 213 356 229Q312 236 370 244H255Q228 228 328 223Q402 216 345 205Z',night?'#7e8d92':cold?'#aec8c0':'#e6c286');
 if(cold)scene+=pine(143,231,1.04,DARK)+pine(175,233,.73,'#315a50')+pine(524,216,.83,DARK)+pine(549,221,.55,'#315a50');
 scene+='<g stroke="#795747" stroke-linecap="round" stroke-width="4"><path d="M408 216l95 9m-95-2 95 9"/>'+rep(6,i=>'<path d="M'+(411+18*i)+' '+(210+i*1.7)+'v18"/>')+'</g>';
 if(!cold&&!fall)scene+=rep(24,i=>at((i%2?108:509)+i*17%148,233-i*7%14,.8,line('M0 0L-3 -17',DARK)+dot(-3,-17,5,i%3?SNOW:CORAL)+dot(-3,-17,2,GOLD)));
 if(key==='spring')scene+=move('drift',rep(16,i=>oval(167+i*77%460,97+i*23%89,4,2.7,'#ffd3cf')))+at(257,128,1,move('fly',oval(-6,0,6,9,GOLD)+oval(6,0,6,9,CORAL)+oval(0,1,2,8,WOOD)));
 if(key==='easter')scene+=at(246,219,1.05,oval(0,-14,16,19,SNOW)+dot(-15,-8,6,SNOW)+move('hop',oval(-6,-45,5,16,SNOW)+oval(6,-45,5,16,SNOW)+oval(6,-45,2,11,'#eb9391')+dot(0,-29,13,SNOW)+dot(-5,-29,2,DARK)+dot(5,-29,2,DARK)+dot(0,-24,2,CORAL)))+
  rep(5,i=>at(i<3?146+i*25:465+i*26,228-i%2*4,1,oval(0,-13,11,15,['#9476b5','#ffe171','#e67f68','#f09488','#7f92d5'][i])+line('M-9 -14l5 4 5 -4 5 4 4 -4',SNOW,3)));
 if(summer){
  scene+=line('M180 144Q243 165 296 143',WOOD,2)+rep(3,i=>at(206+i*34,151+(i%2)*3,1,move('wind',path('M-9 0H9L17 9L11 14L9 12V30H-9V12L-11 14L-17 9Z',[SNOW,'#ed8651','#5d94be'][i]))+line('M-6 -3V4',WOOD,3)))+
   rep(4,i=>at(544+21*i,230,1,line('M0 0V-39',DARK,3)+dot(0,-37+i%2*10,11,GOLD)+dot(0,-37+i%2*10,6,WOOD)));
  if(night)scene+=move('glimmer',rep(10,i=>dot(137+i*57,165+i*19%50,2.5,GOLD)));
 }
 if(fall)scene+=pumpkin(212,224,1.38,spooky)+pumpkin(172,228,.87,false)+pumpkin(534,229,.93,spooky)+move('drift',rep(12,i=>oval(155+i*91%463,100+i*29%97,5,3,i%2?GOLD:CORAL)));
 if(spooky)scene+=move('fly',rep(3,i=>at(245+i*57,93-i*16,1-i*.11,path('M-20 -5Q-10 -9 -3 -1L-3 -6L0 -3L3 -6L3 -1Q10 -9 20 -5Q10 -1 13 6Q5 1 0 10Q-6 1 -13 6Q-10 0 -20 -5','#241b2b'))));
 if(cold&&!party)scene+=move('drift',rep(31,i=>dot(140+i*79%514,53+i*47%144,1.35+i%3*.55,SNOW)));
 if(key==='advent'||key==='christmas')scene+=move('glimmer',rep(24,i=>dot(285+i*9.6,i<8?155-i*7.7:i<14?94+(i-8)*10:157+Math.sin((i-14)*.7)*4,3.3,i%3?GOLD:SNOW)));
 if(key==='advent')scene+=at(246,223,1,rep(4,i=>at(i*15,0,1,path('M-5 0V-28H5V0Z','#ad3f33')+move('glimmer',oval(0,-35,4,7,GOLD)+dot(0,-33,2,SNOW))))+oval(22,0,45,7,DARK));
 if(key==='christmas')scene+=at(199,226,1,pine(0,0,1.76,'#194f43')+star(0,-172,1.3)+move('glimmer',rep(26,i=>dot(Math.sin(i*2.39)*(10+i*.91),-134+i*4.7,3.4,[GOLD,'#f77f63',SNOW][i%3])))+rep(3,i=>at(33+i*20,0,1,path('M-9 0V-18H9V0Z',i===1?GOLD:CORAL)+line('M0 -18V0',SNOW,3))));
 if(key==='winter')scene+=at(251,222,1,dot(0,-16,19,SNOW)+dot(0,-43,14,SNOW)+dot(-4,-45,2,DARK)+dot(4,-45,2,DARK)+path('M0 -42l15 3H0Z',CORAL)+line('M-13 -32H13L16 -19',CORAL,6)+path('M-18 -53H18V-57H10V-71H-10V-57H-18Z',DARK));
 return (scene+'</svg>').replace(/-?\d+\.\d{3,}/g,v=>String(+Number(v).toFixed(2)));
}

// ---- on the display ------------------------------------------------------------------------------------------------
export const SCENE_MS=4000;
let pictures=0;
/**
 * The place of the drawing, or null. `s` is what a running display remembers between redraws: the finished drawing is
 * reused and its one short movement goes on where it was instead of starting again. Previews pass nothing and stand still.
 */
export function seasonScene(doc,season,s=null,still=false,now=Date.now()){
 // Locked or switched off: the movement is over, and it does not start again when the picture comes back.
 if(!season){if(s?.scene)s.scene.start=-Infinity;return null}
 let scene=s?.scene;
 if(!scene||scene.key!==season.key||scene.night!==season.night){
  // Nightfall changes the light, not the motif, so nothing moves again because of it.
  const start=scene?.key===season.key?scene.start:now,node=doc.createElement('div');
  node.className='wall-season';node.setAttribute('aria-hidden','true');node.dataset.wallMotif=season.key;node.dataset.wallLight=season.night?'night':'day';
  node.innerHTML=illustration(season.key,season.night,s?'wallLiveSky':'wallPreviewSky'+(++pictures));scene={key:season.key,night:season.night,start,node};if(s)s.scene=scene;
 }
 if(still)scene.start=-Infinity;
 const spent=now-scene.start,plays=!!s&&season.animate&&!still&&spent>=0&&spent<SCENE_MS;
 scene.node.classList.toggle('ah-play',plays);if(plays)scene.node.style.setProperty('--ah-at',-spent+'ms');else scene.node.style.removeProperty('--ah-at');
 return scene.node;
}
