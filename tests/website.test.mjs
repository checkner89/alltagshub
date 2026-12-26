import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync,readdirSync,rmSync,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {PAGES} from '../tools/site/content.mjs';

test('the website has both languages for every page, working links and nothing from other servers',()=>{
 const out=mkdtempSync(join(tmpdir(),'site-'));
 try{
  execFileSync(process.execPath,['tools/build-site.mjs',out],{env:{...process.env,SITE_URL:'https://example.org/hub',SITE_CNAME:''}});
  const files=readdirSync(out,{recursive:true}).map(String).filter(x=>x.endsWith('index.html'));assert.equal(files.length,PAGES.length*2);
  const titles=new Set(),descriptions=new Set();
  for(const name of files){
   const s=readFileSync(join(out,name),'utf8'),get=re=>s.match(re)?.[1];
   assert.equal(s.match(/<h1>/g).length,1,name);titles.add(get(/<title>(.*?)<\/title>/));descriptions.add(get(/name="description" content="(.*?)"/));
   assert.ok(get(/name="description" content="(.*?)"/).length<=165,name+' description is too long');
   for(const url of [...s.matchAll(/(?:href|src|content)="https:\/\/example\.org\/hub\/([^"#]*)"|(?:href|src)="\/hub\/([^"#]*)"/g)].map(x=>x[1]??x[2]))assert.ok(existsSync(join(out,url)),name+' → '+url);
   assert.doesNotMatch(s,/<(?:img|link|script)[^>]+(?:src|href)="https?:\/\/(?!example\.org)[^"]*"[^>]*(?:stylesheet|>)/,name);
   for(const [,json] of s.matchAll(/ld\+json">(.*?)<\/script>/g))assert.ok(JSON.parse(json)['@context']);
   assert.doesNotMatch(s.replace(/<(script|style)[\s\S]*?<\/\1>/g,'').replace(/<[^>]+>/g,' '),/[–—]/,name+' has a dash');
  }
  assert.equal(titles.size,files.length);assert.equal(descriptions.size,files.length);
  assert.equal(readFileSync(join(out,'sitemap.xml'),'utf8').match(/<loc>/g).length,files.length);assert.match(readFileSync(join(out,'robots.txt'),'utf8'),/OAI-SearchBot[\s\S]*Sitemap: https:\/\/example\.org\/hub\/sitemap\.xml/);
  for(const {de,en} of PAGES)assert.deepEqual([de.parts.length,de.steps?.length,de.faq?.length],[en.parts.length,en.steps?.length,en.faq?.length]);
 }finally{rmSync(out,{recursive:true,force:true})}
});
