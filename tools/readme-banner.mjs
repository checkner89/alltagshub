// Builds the README header banner in the style of the showcase images.
// Input: fixture screenshots from `ALLTAGSHUB_CAPTURE=1 node --test tests/browser.test.mjs`
// (fictional data only). Output: assets/readme/banner-<lang>.png, 1280×640, which also fits
// the GitHub social preview size.
// Usage: PLAYWRIGHT_BROWSERS_PATH=... node tools/readme-banner.mjs
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';

const root=new URL('../',import.meta.url);
const shots=new URL('assets/screenshots/',root);
const out=new URL('assets/readme/',root);
const img=async name=>'data:image/png;base64,'+(await readFile(new URL(name,shots))).toString('base64');
const logo=(await readFile(new URL('assets/alltagshub.svg',root),'utf8')).replace('width="120" height="120"','width="80" height="80"');

// Slogan and wording follow the brand guide: slogan exactly "One home. One plan." / "Ein Zuhause. Ein Plan."
const COPY={
 de:{slogan:'Ein Zuhause. Ein Plan.',text:'Aufgaben, Essen, Einkauf und Familienkalender an einem Ort, direkt in Home Assistant.',chips:['Privat & lokal','Faire Aufgabenverteilung','Kostenlos, ohne Abo']},
 en:{slogan:'One home. One plan.',text:'Chores, meals, shopping and the family calendar in one place, built into Home Assistant.',chips:['Private & local','Fair chore sharing','Free, no subscription']},
};

const CSS=`
*{box-sizing:border-box;margin:0}
body{width:1280px;height:640px;overflow:hidden;font-family:Inter,"Segoe UI",system-ui,sans-serif;background:#f2efe8;color:#2b2620}
.banner{position:relative;width:1280px;height:640px}
.copy{position:absolute;left:72px;top:0;bottom:0;width:600px;display:flex;flex-direction:column;justify-content:center;gap:18px}
.logo{display:block;width:80px;height:80px;margin-bottom:6px}
h1{font-size:76px;line-height:1;letter-spacing:-.025em;font-weight:800}
.slogan{font-size:38px;line-height:1.1;letter-spacing:-.015em;font-weight:800;color:#115e55}
p{font-size:23px;line-height:1.42;color:#6b6157;max-width:540px}
.chips{display:flex;flex-wrap:wrap;gap:10px;margin-top:6px}
.chips span{padding:9px 18px;border-radius:999px;border:1.5px solid #ddd5c6;background:#fbf9f4;color:#7a5a1e;font-weight:700;font-size:18px}
.phone{position:absolute;width:258px;height:540px;border-radius:40px;background:#fbf9f4;padding:9px;box-shadow:0 30px 60px -20px rgba(60,45,20,.35),0 0 0 1px rgba(0,0,0,.06)}
.phone>div{width:100%;height:100%;border-radius:32px;overflow:hidden;background:#fff}
.phone img{width:100%;display:block}
`;
const phone=(src,x,y,scale=1,z=1)=>`<div class="phone" style="left:${x}px;top:${y}px;z-index:${z};transform:scale(${scale});transform-origin:50% 50%"><div><img src="${src}"></div></div>`;

const browser=await chromium.launch();
const page=await browser.newPage({viewport:{width:1280,height:640},deviceScaleFactor:1});
for(const lang of ['de','en']){
 const c=COPY[lang];
 const phones=phone(await img(lang+'-shopping-mobile.png'),722,62,.9,1)+phone(await img(lang+'-calendar-polish-mobile.png'),980,62,.9,1)+phone(await img(lang+'-today-overview-mobile.png'),850,50,1.04,2);
 const html=`<!doctype html><meta charset="utf-8"><style>${CSS}</style><div class="banner"><div class="copy"><div class="logo">${logo}</div><h1>Alltagshub</h1><div class="slogan">${c.slogan}</div><p>${c.text}</p><div class="chips">${c.chips.map(t=>`<span>${t}</span>`).join('')}</div></div>${phones}</div>`;
 await page.setContent(html,{waitUntil:'load'});
 await page.screenshot({path:new URL(`banner-${lang}.png`,out).pathname,type:'png'});
 console.log('banner',lang);
}
await browser.close();
