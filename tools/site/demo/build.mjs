// Adds the demo to the built website: the real interface and the real backend, both running in the visitor's browser.
// Python comes as WebAssembly from the npm package "pyodide". Everything is served from the website itself.
import {cp,mkdir,readdir,readFile,rm,writeFile,copyFile,mkdtemp} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {gunzipSync,gzipSync} from 'node:zlib';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
const run=promisify(execFile),esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
const TEXT={
 de:{title:'Alltagshub Demo',what:'Demo mit einer erfundenen Familie',who:'Ansicht',alex:'Alex',mia:'Mia (Kind)',reset:'Neu starten',install:'Installieren',back:'Zur Website',load:'Die Demo wird geladen',step:'Beim ersten Mal sind das etwa 8 MB.',calm:'Alles läuft nur in deinem Browser. Nichts wird gesendet, und beim Schließen ist alles wieder weg.',again:'Erneut versuchen',description:'Alltagshub im Browser ausprobieren: die echte App mit einer erfundenen Familie, ohne Installation und ohne Anmeldung.'},
 en:{title:'Alltagshub demo',what:'Demo with an invented family',who:'View',alex:'Alex',mia:'Mia (child)',reset:'Start over',install:'Install',back:'Back to the website',load:'Loading the demo',step:'The first time this is about 8 MB.',calm:'Everything runs in your browser only. Nothing is sent, and closing the page clears it all.',again:'Try again',description:'Try Alltagshub in the browser: the real app with an invented family, without installing anything and without an account.'}
};
const CSS=`:root{--paper:#f2efe8;--card:#fbf9f4;--ink:#2b2620;--muted:#625849;--line:#ddd5c6;--sage:#115e55;--on:#fff;color-scheme:light dark}
@media(prefers-color-scheme:dark){:root{--paper:#1b1915;--card:#26231e;--ink:#f1ece2;--muted:#b9af9f;--line:#3d382f;--sage:#7cc7b6;--on:#10302b}}
*{box-sizing:border-box}body{margin:0;background:var(--paper);color:var(--ink);font:400 16px/1.5 Inter,"Segoe UI",system-ui,-apple-system,sans-serif;-webkit-text-size-adjust:100%}
[hidden]{display:none!important}:focus-visible{outline:3px solid var(--sage);outline-offset:2px}
.demo-bar{display:flex;align-items:center;gap:8px 12px;padding:8px max(16px,env(safe-area-inset-right)) 8px max(16px,env(safe-area-inset-left));background:var(--card);border-bottom:1px solid var(--line)}
.demo-bar a.home{display:inline-flex;align-items:center;gap:10px;min-height:44px;color:inherit;font-weight:600;text-decoration:none;margin-inline-end:auto;min-width:0}.demo-bar img{width:32px;height:32px;flex:none}.demo-bar .home span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.demo-bar select,.demo-bar button,.demo-bar .go,#again{min-height:44px;border:1px solid var(--line);border-radius:12px;background:var(--paper);color:inherit;font:inherit;padding:0 14px;cursor:pointer}.demo-bar button{display:inline-flex;align-items:center;gap:8px;white-space:nowrap}
.demo-bar .go,#again{display:inline-flex;align-items:center;background:var(--sage);border-color:var(--sage);color:var(--on);font-weight:600;text-decoration:none}
.demo-bar .word{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}.demo-bar svg{display:block;width:20px;height:20px}
#load{display:grid;justify-items:center;align-content:center;gap:14px;min-height:calc(100dvh - 61px);padding:32px 24px;text-align:center}#load img{width:72px;height:72px}#load h1{font-size:clamp(26px,5vw,34px);line-height:1.2;margin:0;text-wrap:balance}#load p{margin:0;max-width:34em;color:var(--muted)}
progress{appearance:none;width:min(320px,80vw);height:10px;border:0;border-radius:99px;overflow:hidden;background:var(--line)}progress::-webkit-progress-bar{background:var(--line)}progress::-webkit-progress-value{background:var(--sage);transition:width .3s}progress::-moz-progress-bar{background:var(--sage)}
#note{position:fixed;z-index:3000;inset:auto 16px calc(96px + env(safe-area-inset-bottom));width:fit-content;max-width:min(480px,calc(100% - 32px));margin:auto;padding:12px 18px;border-radius:14px;background:var(--ink);color:var(--paper)}
@media(max-width:700px){.demo-bar{gap:8px;padding-block:6px}.demo-bar .home span,.demo-bar button .text{display:none}.demo-bar button{padding:0 12px}.demo-bar label{flex:1;min-width:0}.demo-bar select{width:100%;text-overflow:ellipsis}.demo-bar a.home{margin:0;flex:none}#load{min-height:calc(100dvh - 57px)}}
`;
function page(lang,{site,install,home}){
 const x=TEXT[lang];
 return `<!doctype html>
<html lang="${lang}" data-language="${lang}" data-base="${site}demo/app/" data-app="${site}demo/app/static/app/panel.js"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${x.title}</title><meta name="description" content="${esc(x.description)}"><meta name="robots" content="noindex">
<link rel="icon" href="${site}logo.svg" type="image/svg+xml"><link rel="stylesheet" href="${site}demo/app/page.css"></head>
<body><div class="demo-bar"><a class="home" href="${home}" title="${x.back}"><img src="${site}logo.svg" width="32" height="32" alt="${x.back}"><span>${x.what}</span></a>
<label><span class="word">${x.who}</span><select id="who"><option value="alex">${x.alex}</option><option value="mia">${x.mia}</option></select></label>
<button type="button" id="reset" title="${x.reset}" aria-label="${x.reset}"><span class="text">${x.reset}</span><svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.6-5.9M4 4v5h5"/></svg></button>
<a class="go" href="${install}">${x.install}</a></div>
<main id="load"><img src="${site}logo.svg" width="72" height="72" alt=""><h1>${x.load}</h1><progress id="bar" max="1" value="0" aria-labelledby="step"></progress><p id="step" role="status">${x.step}</p><p>${x.calm}</p><button type="button" id="again" hidden>${x.again}</button></main>
<div id="app"></div><div id="note" role="status" hidden></div>
<script type="module" src="${site}demo/app/page.js"></script></body></html>
`;
}
/** @param out folder of the website, site: its base path, pages: {de:{start,install,home}, en:{…}} as paths. */
export async function buildDemo({root,out,site,pages,pyodide,esbuild,python='python3'}){
 const to=join(out,'demo/app'),here=join(root,'tools/site/demo'),integration=join(root,'custom_components/haushalt_planer');
 await mkdir(join(to,'py'),{recursive:true});
 // The interface as it is in the release: packed into a few files.
 const work=await mkdtemp(join(tmpdir(),'alltagshub-demo-'));
 try{
  await cp(integration,join(work,'i'),{recursive:true,filter:x=>!x.includes('__pycache__')});
  await run(process.execPath,[join(root,'tools/build-app.mjs'),join(work,'i'),...(esbuild?[esbuild]:[])]);
  await cp(join(work,'i/static'),join(to,'static'),{recursive:true,filter:x=>!/\.(?:gz|br)$/.test(x)||x.includes('/ocr/')});
  // The release keeps only the compressed files. A plain web server compresses by itself and needs the readable ones.
  for(const name of await readdir(join(work,'i/static/app')))if(name.endsWith('.gz'))await writeFile(join(to,'static/app',name.slice(0,-3)),gunzipSync(await readFile(join(work,'i/static/app',name))));
 }finally{await rm(work,{recursive:true,force:true})}
 const sizes={};
 for(const name of ['pyodide.asm.wasm','python_stdlib.zip']){const packed=gzipSync(await readFile(join(pyodide,name)),{level:9});sizes[name]=packed.length;await writeFile(join(to,'py',name+'.gz'),packed)}
 for(const name of ['pyodide.mjs','pyodide.asm.mjs','pyodide-lock.json'])await copyFile(join(pyodide,name),join(to,'py',name));
 await writeFile(join(to,'py/sizes.json'),JSON.stringify(sizes));
 await writeFile(join(to,'py/README.txt'),`Pyodide ${JSON.parse(await readFile(join(pyodide,'package.json'),'utf8')).version}, unchanged, two files only compressed. License: Mozilla Public License 2.0, https://www.mozilla.org/MPL/2.0/\nSource: https://github.com/pyodide/pyodide\n`);
 await Promise.all(['de','en'].map(lang=>run(python,[join(here,'build.py'),join(to,'data'),lang])));
 await run(python,[join(here,'build.py'),to,'backend']);
 for(const name of ['page.js','worker.js'])await copyFile(join(here,name),join(to,name));
 await writeFile(join(to,'page.css'),CSS);
 for(const lang of ['de','en']){const {start,install,home}=pages[lang];await mkdir(join(out,start),{recursive:true});await writeFile(join(out,start,'index.html'),page(lang,{site,install:site+install,home:site+home}))}
}
