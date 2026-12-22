// Product trailer (about 45 s, 1920x1080, 30 fps) from fresh fixture captures.
// Usage: ALLTAGSHUB_CAPTURE=1 node --test tests/browser.test.mjs   (fresh screenshots)
//        PLAYWRIGHT_BROWSERS_PATH=... node tools/readme-trailer.mjs [de|en ...]
// Output: build/trailer/alltagshub-trailer-<lang>.mp4 and matching .srt voice-over scripts.
// Voice-over used for 0.82: Chatterbox Multilingual (MIT) for German, Kokoro af_heart (Apache 2.0) for English, original music.
// Real interface only, fictional fixture data. Never use live Home Assistant data here.
import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import {mkdir,writeFile,rename,readFile} from 'node:fs/promises';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {dirname,join} from 'node:path';

const ROOT=join(dirname(fileURLToPath(import.meta.url)),'..');
const SHOTS=join(ROOT,'assets/screenshots');
const OUT=process.env.TRAILER_OUT||join(ROOT,'build/trailer');
const FPS=30,W=1920,H=1080;
const langs=process.argv.slice(2).filter(x=>['de','en'].includes(x));
if(!langs.length)langs.push('de','en');

const COPY={
 de:{
  intro:['Ein Zuhause. Ein Plan.','Der Familien-Hub für Home Assistant.'],
  problem:['Fünf Apps. Zettel am Kühlschrank.','Und wer war eigentlich dran?'],
  today:['Jeder sieht, was heute ansteht.','Aufgaben, Termine und Essen auf einen Blick, auf jedem Handy.'],
  wall:['Fair verteilt. Gut sichtbar.','Das Wandtablet zeigt, wer heute was macht.'],
  kitchen:['Vom Essensplan in den Einkauf.','Was fürs Rezept fehlt, landet auf der gemeinsamen Liste.'],
  progress:['Jede kleine Aufgabe zählt.','Hubits, Wochenziele und Belohnungen. Wenn ihr mögt.'],
  kids:['Kinder suchen sich ihr Design aus.','Kleine Schritte, große Freude.'],
  values:['Privat. Lokal. Kostenlos.',['Home Assistant','9 Sprachen','Open Source']],
  outro:['Kostenlos für Home Assistant','Ein Zuhause. Ein Plan.'],
  voice:['Alltagshub. Ein Zuhause, ein Plan.','Fünf Apps. Zettel am Kühlschrank. Und wer war dran?','Mit Alltagshub sieht jeder, was heute ansteht. Aufgaben, Termine und Essen.','Aufgaben werden fair verteilt, und das Wandtablet zeigt, wer was macht.','Der Essensplan füllt die Einkaufsliste von selbst.','Jede erledigte Aufgabe bringt Hubits. Wenn ihr mögt, mit Belohnungen.','Kinder und Teens bekommen ihre eigene Ansicht.','Privat, lokal und kostenlos.','Alltagshub. Kostenlos für Home Assistant.'],
 },
 en:{
  intro:['One home. One plan.','The family hub for Home Assistant.'],
  problem:['Five apps. Notes on the fridge.','And whose turn was it anyway?'],
  today:['Everyone sees what is due today.','Tasks, appointments and meals at a glance, on every phone.'],
  wall:['Shared fairly. Easy to see.','The wall tablet shows who does what today.'],
  kitchen:['From meal plan to shopping list.','What the recipe needs lands on the shared list.'],
  progress:['Every little task counts.','Hubits, weekly goals and rewards. If you like.'],
  kids:['Kids pick their own design.','Small steps, big smiles.'],
  values:['Private. Local. Free.',['Home Assistant','9 languages','Open source']],
  outro:['Free for Home Assistant','One home. One plan.'],
  voice:['Alltagshub. One home, one plan.','Five apps. Notes on the fridge. And whose turn was it?','With Alltagshub, everyone sees what is due today. Tasks, appointments and meals.','Chores are shared fairly, and the wall tablet shows who does what.','The meal plan fills the shopping list by itself.','Every finished task earns Hubits. With rewards, if you like.','Kids and teens get a view of their own.','Private, local and free.','Alltagshub. Free for Home Assistant.'],
 },
};
// Scene list: [key, seconds, layout, screens]
const SCENES=[
 ['intro',3.5,'card'],
 ['problem',3.5,'card'],
 ['today',6.5,'phone',['today-overview-mobile','calendar-week-phone']],
 ['wall',6.5,'tablet',['wall','wall-calendar']],
 ['kitchen',6.5,'phone',['meal-plan-mobile','shopping-mobile']],
 ['progress',6.5,'laptop+phone',['progress-studio','progress-mobile']],
 ['kids',4,'phones',['child-design-space','child-design-retro']],
 ['values',3.5,'card'],
 ['outro',4.5,'card'],
];

const html=(lang,images,logo)=>`<!doctype html><html><head><meta charset="utf-8"><style>
*{box-sizing:border-box}html,body{margin:0;width:${W}px;height:${H}px;overflow:hidden;background:#f2efe8;font-family:Inter,"Segoe UI",system-ui,sans-serif;color:#2b2620}
.scene{position:absolute;inset:0;display:none}
.brand{position:absolute;left:120px;top:110px;display:flex;align-items:center;gap:18px;font-weight:800;font-size:34px;color:#5d4a2c}
.brand img{width:64px;height:64px}
.copy{position:absolute;left:120px;top:300px;width:640px}
.copy h1{margin:0 0 28px;font-size:72px;line-height:1.04;font-weight:800;letter-spacing:-.02em}
.copy p{margin:0;font-size:32px;line-height:1.4;color:#6b6157}
.tablet-scene .copy{width:560px}.tablet-scene .copy h1{font-size:62px}
.stage{position:absolute;inset:0}
.device{position:absolute;background:#24201b;box-shadow:0 40px 90px rgba(60,45,25,.28),0 8px 24px rgba(60,45,25,.18)}
.screen{position:absolute;overflow:hidden;background:#fbf9f4}
.strip{position:absolute;inset:0;display:flex;will-change:transform}
.strip img{flex:none;width:100%;height:100%;object-fit:cover;object-position:top}
.phone{width:440px;height:952px;border-radius:64px}.phone .screen{inset:16px;border-radius:50px}
.tablet{width:1120px;height:720px;border-radius:44px}.tablet .screen{inset:22px;border-radius:24px}
.laptop{width:980px;height:640px;border-radius:26px 26px 8px 8px}.laptop .screen{inset:18px 18px 22px;border-radius:8px}
.laptop:after{content:"";position:absolute;left:-70px;right:-70px;bottom:-26px;height:26px;border-radius:0 0 22px 22px;background:linear-gradient(#d9d2c4,#bfb6a5)}
.card{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}
.card img{width:150px;height:150px;margin-bottom:34px}
.card .name{font-size:46px;font-weight:800;color:#5d4a2c;margin-bottom:18px}
.card h1{margin:0;font-size:96px;line-height:1.05;font-weight:800;letter-spacing:-.02em}
.card p{margin:26px 0 0;font-size:38px;color:#6b6157}
.card .big{font-size:84px}
.chips{display:flex;gap:18px;margin-top:40px}
.chips span{padding:14px 30px;border:2px solid #ddd5c6;border-radius:999px;background:#fbf9f4;color:#7a5a1e;font-size:30px;font-weight:700}
.url{margin-top:30px;font-size:40px;font-weight:700;color:#115e55}
.star{display:inline-block;margin-top:34px;padding:18px 40px;border-radius:999px;background:#115e55;color:#fff;font-size:36px;font-weight:700}
</style></head><body>
${SCENES.map(([key,,layout,screens],i)=>{
 const c=COPY[lang][key];
 if(layout==='card'){
  if(key==='intro')return `<section class="scene" data-i="${i}"><div class="card"><img class="a1" src="${logo}"><div class="name a1">Alltagshub</div><h1 class="a2">${c[0]}</h1><p class="a3">${c[1]}</p></div></section>`;
  if(key==='problem')return `<section class="scene" data-i="${i}"><div class="card"><h1 class="a1 big">${c[0]}</h1><p class="a3" style="font-size:52px;color:#2b2620;font-weight:700;margin-top:40px">${c[1]}</p></div></section>`;
  if(key==='values')return `<section class="scene" data-i="${i}"><div class="card"><h1 class="a1">${c[0]}</h1><div class="chips a3">${c[1].map(x=>`<span>${x}</span>`).join('')}</div></div></section>`;
  return `<section class="scene" data-i="${i}"><div class="card"><img class="a1" src="${logo}"><div class="name a1">Alltagshub</div><h1 class="a2" style="font-size:80px">${c[0]}</h1><p class="a2">${c[1]}</p><div class="url a3">github.com/checkner89/alltagshub</div></div></section>`;
 }
 const strip=list=>`<div class="screen"><div class="strip">${list.map(n=>`<img src="${images[n]}">`).join('')}</div></div>`;
 let devices='';
 if(layout==='phone')devices=`<div class="device phone" style="left:1160px;top:64px">${strip(screens)}</div>`;
 if(layout==='tablet')devices=`<div class="device tablet" style="left:760px;top:180px">${strip(screens)}</div>`;
 if(layout==='laptop+phone')devices=`<div class="device laptop" style="left:780px;top:250px">${strip([screens[0]])}</div><div class="device phone" style="left:1400px;top:150px;transform:scale(.86);transform-origin:top left">${strip([screens[1]])}</div>`;
 if(layout==='phones')devices=`<div class="device phone" style="left:880px;top:90px;transform:rotate(-3deg) scale(.92)">${strip([screens[0]])}</div><div class="device phone" style="left:1340px;top:120px;transform:rotate(3deg) scale(.92)">${strip([screens[1]])}</div>`;
 return `<section class="scene ${layout}-scene" data-i="${i}"><div class="brand a1"><img src="${logo}">Alltagshub</div><div class="copy"><h1 class="a1">${c[0]}</h1><p class="a2">${c[1]}</p></div><div class="stage">${devices}</div></section>`;
}).join('')}
<script>
const ease=t=>t<0?0:t>1?1:t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
const clamp=t=>Math.max(0,Math.min(1,t));
window.frame=(i,t,dur)=>{
 for(const s of document.querySelectorAll('.scene'))s.style.display=+s.dataset.i===i?'block':'none';
 const s=document.querySelector('.scene[data-i="'+i+'"]');
 const out=1-ease(clamp((t-(dur-.4))/.4));
 [['a1',0],['a2',.18],['a3',.36]].forEach(([cls,d])=>s.querySelectorAll('.'+cls).forEach(n=>{const k=ease(clamp((t-d)/.55));n.style.opacity=Math.min(k,out);n.style.transform=(n.style.transform.replace(/translateY\\([^)]*\\)/,'')+' translateY('+((1-k)*24)+'px)').trim()}));
 const stage=s.querySelector('.stage');
 if(stage){const k=ease(clamp((t-.15)/.7));stage.style.opacity=Math.min(k,out);stage.style.transform='translateY('+((1-k)*60)+'px) scale('+(1+.035*clamp(t/dur))+')';stage.style.transformOrigin='70% 50%';
  s.querySelectorAll('.strip').forEach(st=>{const n=st.children.length;if(n<2){st.style.transform='';return}const k=ease(clamp((t-dur*.5)/.7));st.style.transform='translateX('+(-100*k)+'%)'});}
};
</script></body></html>`;

const enc=(file)=>spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate',String(FPS),'-c:v','mjpeg','-i','-','-c:v','libx264','-preset','veryfast','-crf','18','-pix_fmt','yuv420p','-r',String(FPS),'-movflags','+faststart',file],{stdio:['pipe','inherit','inherit']});
const srtTime=s=>{const ms=Math.round(s*1000),h=Math.floor(ms/3.6e6),m=Math.floor(ms/6e4)%60,sec=Math.floor(ms/1000)%60;return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(sec).padStart(2,'0')},${String(ms%1000).padStart(3,'0')}`};

await mkdir(OUT,{recursive:true});
const browser=await chromium.launch();
for(const lang of langs){
 const images={};
 for(const [, , ,screens=[]] of SCENES)for(const n of screens){const buf=await readFile(join(SHOTS,`${lang}-${n}.png`));images[n]='data:image/png;base64,'+buf.toString('base64')}
 const logo='data:image/svg+xml;base64,'+(await readFile(join(ROOT,'assets/alltagshub.svg'))).toString('base64');
 const page=await browser.newPage({viewport:{width:W,height:H},deviceScaleFactor:1});
 await page.setContent(html(lang,images,logo),{waitUntil:'load'});
 await page.evaluate(()=>document.fonts.ready);
 if(process.env.TRAILER_PREVIEW){
  for(const [i,[key,dur]] of SCENES.entries())for(const t of [dur*.35,dur*.62]){await page.evaluate(([i,t,d])=>window.frame(i,t,d),[i,t,dur]);await page.screenshot({path:join(OUT,`preview-${lang}-${i}-${key}-${t.toFixed(1)}.jpg`),type:'jpeg',quality:80})}
  await page.close();continue;
 }
 const parts=[];
 for(const [i,[key,dur]] of SCENES.entries()){
  const tmp=join(OUT,`.${lang}-${i}-${key}.part.mp4`),fin=join(OUT,`${lang}-${i}-${key}.mp4`);
  const ff=enc(tmp),done=new Promise((ok,bad)=>ff.on('close',c=>c===0?ok():bad(new Error('ffmpeg '+c))));
  const frames=Math.round(dur*FPS);
  for(let f=0;f<frames;f++){
   await page.evaluate(([i,t,d])=>window.frame(i,t,d),[i,f/FPS,dur]);
   const jpg=await page.screenshot({type:'jpeg',quality:92});
   if(!ff.stdin.write(jpg))await new Promise(r=>ff.stdin.once('drain',r));
  }
  ff.stdin.end();await done;await rename(tmp,fin);parts.push(fin);
  console.log('scene',lang,key);
 }
 await page.close();
 const list=join(OUT,`${lang}-list.txt`);await writeFile(list,parts.map(p=>`file '${p}'`).join('\n'));
 const tmp=join(OUT,`.alltagshub-trailer-${lang}.part.mp4`),fin=join(OUT,`alltagshub-trailer-${lang}.mp4`);
 await new Promise((ok,bad)=>spawn('ffmpeg',['-y','-loglevel','error','-f','concat','-safe','0','-i',list,'-c','copy','-movflags','+faststart',tmp],{stdio:'inherit'}).on('close',c=>c===0?ok():bad(new Error('concat '+c))));
 await rename(tmp,fin);
 // Voice-over script as subtitles, one line per scene.
 let t=0;const srt=SCENES.map(([,dur],i)=>{const a=t+.3,b=t+dur-.3;t+=dur;return `${i+1}\n${srtTime(a)} --> ${srtTime(b)}\n${COPY[lang].voice[i]}\n`}).join('\n');
 await writeFile(join(OUT,`alltagshub-trailer-${lang}.srt`),srt);
 console.log('trailer',fin);
}
await browser.close();
