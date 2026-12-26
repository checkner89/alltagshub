// Builds the product website from tools/site/content.mjs and the pictures in assets/readme.
// Plain files without cookies or anything from other servers. Only the demo runs scripts. No packages needed without it.
// Usage: node tools/build-site.mjs [folder]            default folder: site-build
// SITE_URL=https://example.org node tools/build-site.mjs   address the site will have, default is GitHub Pages of this repository.
// DEMO_PYODIDE=<folder of the npm package pyodide> node tools/build-site.mjs   also builds the demo people can click through.
// SITE_ADDRESS=<name and postal address, one line each or separated by |> SITE_MAIL=<address>   for the legal notice and the privacy page.
// SITE_CNAME=1 also writes the CNAME file GitHub Pages needs for a domain of your own.
import {mkdir,rm,writeFile,copyFile,readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {COMMUNITY,FLOW,GUIDE,MARKETPLACE,PAGES,REPO,UI} from './site/content.mjs';
import {legal} from './site/legal.mjs';

const root=fileURLToPath(new URL('../',import.meta.url)),out=process.argv[2]||join(root,'site-build');
const SITE=(process.env.SITE_URL||'https://checkner89.github.io/alltagshub').replace(/\/+$/,''),base=new URL(SITE+'/').pathname;
const version=JSON.parse(await readFile(join(root,'custom_components/haushalt_planer/manifest.json'),'utf8')).version;
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const mail=(process.env.SITE_MAIL||'').trim(),address=(process.env.SITE_ADDRESS||'').split(/\r?\n|\|/).map(x=>x.trim()).filter(Boolean);
if(!mail!==!address.length)throw Error('SITE_ADDRESS and SITE_MAIL belong together');
if(mail&&!/^[^\s@<>()"]+@[^\s@<>()"]+\.[^\s@<>()"]+$/.test(mail))throw Error('SITE_MAIL is not an e-mail address');
const LEGAL=legal({address,mail}),ALL=[...PAGES,...LEGAL];
const path=(page,lang)=>(lang==='de'?'de/':'')+(page[lang].slug?page[lang].slug+'/':''),href=(page,lang)=>base+path(page,lang),url=(page,lang)=>SITE+'/'+path(page,lang);
const by=key=>{const page=ALL.find(x=>x.key===key);if(!page)throw Error('Unknown page '+key);return page};
const picture=(page,lang)=>`img/${page.image}-${lang}.jpg`;
// JSON inside a script element: only "<" could end it early.
const data=x=>`<script type="application/ld+json">${JSON.stringify(x).replace(/</g,'\\u003c')}</script>`;

const CSS=`
:root{--paper:#f2efe8;--card:#fbf9f4;--ink:#2b2620;--muted:#625849;--line:#ddd5c6;--sage:#115e55;--on:#fff;color-scheme:light dark}
@media(prefers-color-scheme:dark){:root{--paper:#1b1915;--card:#26231e;--ink:#f1ece2;--muted:#b9af9f;--line:#3d382f;--sage:#7cc7b6;--on:#10302b}}
*{box-sizing:border-box}html{scroll-padding-top:24px;-webkit-text-size-adjust:100%}
body{margin:0;background:var(--paper);color:var(--ink);font:400 18px/1.6 Inter,"Segoe UI",system-ui,-apple-system,sans-serif}
.wrap{width:min(1120px,100% - 40px);margin-inline:auto}
a{color:var(--sage);text-underline-offset:3px}a:focus-visible{outline:3px solid var(--sage);outline-offset:3px;border-radius:4px}
.skip{position:absolute;left:-999px}.skip:focus{left:16px;top:12px;background:var(--card);padding:12px;z-index:2}
header .wrap{display:flex;align-items:center;gap:8px 24px;flex-wrap:wrap;padding:16px 0}
.brand{display:flex;align-items:center;gap:12px;font-weight:700;font-size:20px;color:inherit;text-decoration:none;margin-inline-end:auto;min-height:44px}
.brand img{width:40px;height:40px}
header nav{display:flex;flex-wrap:wrap;gap:4px 20px}header nav a{color:inherit;text-decoration:none;min-height:44px;display:inline-flex;align-items:center;font-size:16px}header nav a:hover,header nav a[aria-current]{text-decoration:underline}
h1{font-size:clamp(38px,6.2vw,68px);line-height:1.04;letter-spacing:-.025em;margin:0 0 20px;text-wrap:balance;font-weight:800;overflow-wrap:break-word;hyphens:manual}
h2{font-size:clamp(24px,3vw,30px);line-height:1.2;letter-spacing:-.012em;margin:0 0 10px;text-wrap:balance}
.lead{font-size:clamp(19px,2.2vw,23px);line-height:1.5;color:var(--muted);margin:0 0 28px;max-width:34em}
.hero{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:32px 48px;align-items:center;padding:24px 0 56px}
/* The pictures carry a headline on their left side. The site has its own, so only the right part is shown. */
.shot{display:block;width:100%;height:auto;aspect-ratio:53/50;object-fit:cover;object-position:right;border-radius:24px}
@media(prefers-color-scheme:dark){.shot{filter:brightness(.92)}}
.go{display:flex;flex-wrap:wrap;gap:12px}
.button{display:inline-flex;align-items:center;min-height:52px;padding:0 24px;border-radius:14px;text-decoration:none;font-weight:700;border:1.5px solid var(--line);color:inherit;background:var(--card)}
.button.main{background:var(--sage);border-color:var(--sage);color:var(--on)}
.parts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:40px 64px;padding:48px 0;border-top:1px solid var(--line)}
.parts p,.parts ul{margin:0;max-width:36em}ul,ol{padding-inline-start:1.2em}li+li{margin-top:8px}
.steps{padding:48px 0 0;border-top:1px solid var(--line)}.steps ol{display:grid;gap:24px;margin:0;padding:0;counter-reset:n;list-style:none}.steps li{margin:0;display:grid;grid-template-columns:48px minmax(0,1fr);counter-increment:n}.steps li:before{content:counter(n);font-weight:800;font-size:28px;line-height:1.2;color:var(--sage)}.steps p{margin:0;max-width:38em;overflow-wrap:anywhere}.steps+.parts{border:0}
.faq{padding:40px 0 56px;border-top:1px solid var(--line);display:grid;gap:32px;max-width:44em}.faq h2{font-size:22px}.faq p{margin:0}
.areas{padding:48px 0;border-top:1px solid var(--line)}.areas ul{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:0 40px}.areas li{margin:0;border-bottom:1px solid var(--line)}.areas a{display:flex;align-items:center;min-height:56px;color:inherit;text-decoration:none;font-weight:600}.areas a:hover{text-decoration:underline}
/* Text pages: one column that is easy to read. */
.plain{padding:24px 0 56px;max-width:44em}.plain h1{font-size:clamp(34px,5vw,52px)}.plain section{margin-top:36px}.plain h2{font-size:22px}.plain p{margin:0 0 12px;overflow-wrap:break-word}.plain .lead{margin-bottom:0}.plain .muted{color:var(--muted);margin-top:36px}
footer{border-top:1px solid var(--line);padding:32px 0 48px;color:var(--muted);font-size:16px}footer nav{display:flex;flex-wrap:wrap;gap:0 24px;margin-bottom:12px}footer nav a{min-height:44px;display:inline-flex;align-items:center}footer p{margin:4px 0}
@media(max-width:820px){.hero,.parts{grid-template-columns:minmax(0,1fr)}.hero{padding-top:8px}.parts{gap:32px}header nav{width:100%}header .code{display:none}}
`;

const block=([title,body])=>`<section><h2>${esc(title)}</h2>${Array.isArray(body)?'<ul>'+body.map(x=>`<li>${esc(x)}</li>`).join('')+'</ul>':`<p>${esc(body)}</p>`}</section>`;
const link=(key,lang,current)=>{const page=by(key);return `<a href="${href(page,lang)}"${page===current?' aria-current="page"':''}>${esc(page[lang].nav)}</a>`};
// Text pages: paragraphs with [words](address) as links and line breaks kept.
const prose=s=>esc(s).replace(/\[([^\]]+)\]\(([^)\s]+)\)/g,(_,text,url)=>`<a href="${url}">${text}</a>`).replace(/\n/g,'<br>');
const plain=c=>`<div class="plain"><h1>${esc(c.h1)}</h1><p class="lead">${esc(c.lead)}</p>${c.parts.map(([title,body])=>`<section><h2>${esc(title)}</h2>${body.map(x=>`<p>${prose(x)}</p>`).join('')}</section>`).join('')}${c.stand?`<p class="muted">${esc(c.stand)}</p>`:''}</div>`;
function structured(page,lang){
 const c=page[lang],home=by('home'),out=[],id=SITE+'/#app';
 if(page.key==='home')out.push({'@context':'https://schema.org','@type':'SoftwareApplication','@id':id,name:'Alltagshub',alternateName:UI[lang].tagline.replace(/\.$/,''),description:c.description,url:url(page,lang),image:SITE+'/img/banner-'+lang+'.png',applicationCategory:'LifestyleApplication',operatingSystem:'Home Assistant',softwareVersion:version,license:'https://www.apache.org/licenses/LICENSE-2.0',isAccessibleForFree:true,inLanguage:['de','en','fr','nl','pl','da','es','it','sv'],offers:{'@type':'Offer',price:'0',priceCurrency:'EUR'},downloadUrl:REPO+'/releases',softwareHelp:GUIDE[lang],sameAs:[REPO,COMMUNITY]});
 else out.push({'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'Alltagshub',item:url(home,lang)},{'@type':'ListItem',position:2,name:c.nav,item:url(page,lang)}]});
 if(c.faq)out.push({'@context':'https://schema.org','@type':'FAQPage',inLanguage:lang,about:{'@id':id},mainEntity:c.faq.map(([q,a])=>({'@type':'Question',name:q,acceptedAnswer:{'@type':'Answer',text:a}}))});
 return out.map(data).join('');
}
// The demo needs more than Node, so a build without DEMO_PYODIDE leaves its buttons out.
const demo=!!process.env.DEMO_PYODIDE,start=lang=>path(by('demo'),lang)+'start/';
function buttons(page,lang){
 const u=UI[lang],to=(text,url,main)=>`<a class="button${main?' main':''}" href="${esc(url)}">${esc(text)}</a>`,install=main=>to(u.install,href(by('install'),lang),main);
 if(page.key==='install')return to('Home Assistant Marketplace',MARKETPLACE,true)+to(lang==='de'?'Integration hinzufügen':'Add integration',FLOW);
 if(!demo)return install(true)+to(u.guide,GUIDE[lang]);
 return page.key==='demo'?to(u.start,base+start(lang),true)+install():install(true)+to(u.start,base+start(lang));
}
function html(page,lang){
 const c=page[lang],u=UI[lang],other=lang==='de'?'en':'de',image=page.plain?`img/banner-${lang}.png`:picture(page,lang),home=page.key==='home',areas=home?PAGES.filter(x=>x!==page).map(x=>x.key):page.more;
 return `<!doctype html>
<html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(c.title)}</title><meta name="description" content="${esc(c.description)}">
${page.plain?'<meta name="robots" content="noindex">':''}<link rel="canonical" href="${url(page,lang)}"><link rel="alternate" hreflang="de" href="${url(page,'de')}"><link rel="alternate" hreflang="en" href="${url(page,'en')}"><link rel="alternate" hreflang="x-default" href="${url(page,'en')}">
<meta property="og:type" content="website"><meta property="og:site_name" content="Alltagshub"><meta property="og:title" content="${esc(c.title)}"><meta property="og:description" content="${esc(c.description)}"><meta property="og:url" content="${url(page,lang)}"><meta property="og:locale" content="${lang==='de'?'de_DE':'en_GB'}"><meta property="og:image" content="${SITE}/${home?'img/banner-'+lang+'.png':image}"><meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#f2efe8" media="(prefers-color-scheme:light)"><meta name="theme-color" content="#1b1915" media="(prefers-color-scheme:dark)">
<link rel="icon" href="${base}logo.svg" type="image/svg+xml"><link rel="stylesheet" href="${base}style.css">${structured(page,lang)}</head>
<body><a class="skip" href="#main">${u.skip}</a>
<header><div class="wrap"><a class="brand" href="${href(by('home'),lang)}"><img src="${base}logo.svg" width="40" height="40" alt="">Alltagshub</a><nav aria-label="${u.menu}">${['demo','install','faq'].map(k=>link(k,lang,page)).join('')}<a class="code" href="${REPO}">GitHub</a><a href="${href(page,other)}" lang="${other}" hreflang="${other}">${u.other}</a></nav></div></header>
<main id="main" class="wrap">${page.plain?plain(c):`<div class="hero"><div><h1>${esc(c.h1)}</h1><p class="lead">${esc(c.lead)}</p><div class="go">${buttons(page,lang)}</div></div><img class="shot" src="${base}${image}" width="2560" height="1440" alt="${esc(c.nav)}: ${lang==='de'?'Alltagshub mit Beispieldaten':'Alltagshub with sample data'}" fetchpriority="high"></div>
${c.steps?`<div class="steps"><ol>${c.steps.map(([a,b])=>`<li><div><h2>${esc(a)}</h2><p>${esc(b)}</p></div></li>`).join('')}</ol></div>`:''}${c.parts.length?`<div class="parts">${c.parts.map(block).join('')}</div>`:''}${c.faq?`<div class="faq">${c.faq.map(block).join('')}</div>`:''}
<nav class="areas" aria-labelledby="areas"><h2 id="areas">${home?u.areas:u.more}</h2><ul>${areas.map(k=>`<li>${link(k,lang)}</li>`).join('')}</ul></nav>`}</main>
<footer><div class="wrap"><nav aria-label="Links"><a href="${REPO}">GitHub</a><a href="${COMMUNITY}">${u.community}</a><a href="${GUIDE[lang]}">${u.guide}</a><a href="${REPO}/releases">${u.releases}</a>${LEGAL.map(x=>link(x.key,lang,page)).join('')}</nav><p>${u.foot}</p><p>${u.privacy}</p></div></footer>
</body></html>
`;
}

await rm(out,{recursive:true,force:true});await mkdir(join(out,'img'),{recursive:true});
await writeFile(join(out,'style.css'),CSS.trim()+'\n');await copyFile(join(root,'assets/alltagshub.svg'),join(out,'logo.svg'));
for(const lang of ['de','en']){
 await copyFile(join(root,`assets/readme/banner-${lang}.png`),join(out,`img/banner-${lang}.png`));
 for(const page of ALL){if(!page.plain)await copyFile(join(root,`assets/readme/showcase-${page.image}-${lang}.jpg`),join(out,picture(page,lang)));const folder=join(out,path(page,lang));await mkdir(folder,{recursive:true});await writeFile(join(folder,'index.html'),html(page,lang))}
}
await writeFile(join(out,'sitemap.xml'),`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${PAGES.flatMap(page=>['en','de'].map(lang=>`<url><loc>${url(page,lang)}</loc>${['de','en'].map(l=>`<xhtml:link rel="alternate" hreflang="${l}" href="${url(page,l)}"/>`).join('')}</url>`)).join('\n')}\n</urlset>\n`);
// Search engines and the search robots of AI assistants are all welcome. The file only counts at the root of a domain.
await writeFile(join(out,'robots.txt'),`User-agent: *\nAllow: /\n\nUser-agent: OAI-SearchBot\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
await writeFile(join(out,'llms.txt'),`# Alltagshub\n\n> ${by('home').en.description}\n\nAlltagshub is a free, open source integration for Home Assistant (domain haushalt_planer). It needs Home Assistant 2026.11 or newer.\n\n## Pages\n\n${PAGES.map(x=>`- [${x.en.nav}](${url(x,'en')}): ${x.en.description}`).join('\n')}\n\n## Deutsch\n\n${PAGES.map(x=>`- [${x.de.nav}](${url(x,'de')}): ${x.de.description}`).join('\n')}\n\n## More\n\n- [Source code](${REPO})\n- [User guide](${GUIDE.en})\n- [Bedienungsanleitung](${GUIDE.de})\n- [Community thread](${COMMUNITY})\n`);
await writeFile(join(out,'404.html'),html(by('home'),'en').replace(/<link rel="canonical"[^>]*>/,'<meta name="robots" content="noindex">').replace(/<link rel="alternate"[^>]*>/g,'').replace(/<script type="application\/ld\+json">.*?<\/script>/g,''));
await writeFile(join(out,'.nojekyll'),'');if(process.env.SITE_CNAME)await writeFile(join(out,'CNAME'),new URL(SITE).hostname+'\n');
console.log(`${ALL.length*2} pages for ${SITE} in ${out}`);
if(demo){
 const {buildDemo}=await import('./site/demo/build.mjs');
 await buildDemo({root,out,site:base,pyodide:process.env.DEMO_PYODIDE,esbuild:process.env.ALLTAGSHUB_ESBUILD,python:process.env.PYTHON||'python3',pages:Object.fromEntries(['de','en'].map(lang=>[lang,{start:start(lang),install:path(by('install'),lang),home:path(by('demo'),lang)}]))});
}
