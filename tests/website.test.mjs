import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync,readdirSync,rmSync,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {PAGES} from '../tools/site/content.mjs';
import {legal} from '../tools/site/legal.mjs';
const address='Kim Muster\nc/o Musterdienst\nMusterweg 1\n12345 Musterstadt',mail='hallo@example.org';

test('the website has both languages for every page, working links and nothing from other servers',()=>{
 const out=mkdtempSync(join(tmpdir(),'site-'));
 try{
  execFileSync(process.execPath,['tools/build-site.mjs',out],{env:{...process.env,SITE_URL:'https://example.org/hub',SITE_CNAME:'',SITE_ADDRESS:address,SITE_MAIL:mail}});
  const files=readdirSync(out,{recursive:true}).map(String).filter(x=>x.endsWith('index.html'));assert.equal(files.length,(PAGES.length+2)*2);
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
  assert.equal(readFileSync(join(out,'sitemap.xml'),'utf8').match(/<loc>/g).length,PAGES.length*2);assert.match(readFileSync(join(out,'robots.txt'),'utf8'),/OAI-SearchBot[\s\S]*Sitemap: https:\/\/example\.org\/hub\/sitemap\.xml/);
  for(const {de,en} of PAGES)assert.deepEqual([de.parts.length,de.steps?.length,de.faq?.length],[en.parts.length,en.steps?.length,en.faq?.length]);
 }finally{rmSync(out,{recursive:true,force:true})}
});

test('privacy page and legal notice are linked everywhere, stay out of search and show the address only when it is given',()=>{
 const out=mkdtempSync(join(tmpdir(),'site-')),build=x=>execFileSync(process.execPath,['tools/build-site.mjs',out],{env:{...process.env,SITE_URL:'https://example.org',SITE_CNAME:'',SITE_ADDRESS:'',SITE_MAIL:'',...x},stdio:'pipe'}),read=x=>readFileSync(join(out,x,'index.html'),'utf8'),every=()=>readdirSync(out,{recursive:true}).map(String).filter(x=>x.endsWith('.html'));
 try{
  build({SITE_ADDRESS:address,SITE_MAIL:mail});
  for(const name of every()){const s=readFileSync(join(out,name),'utf8'),de=s.includes('<html lang="de">');for(const slug of de?['de/impressum','de/datenschutz']:['legal-notice','privacy'])assert.ok(s.includes(`href="/${slug}/"`),name+' → '+slug)}
  for(const slug of ['de/impressum','legal-notice']){const s=read(slug);assert.match(s,/Kim Muster<br>c\/o Musterdienst<br>Musterweg 1<br>12345 Musterstadt/);assert.match(s,/href="mailto:hallo@example\.org"/);assert.match(s,/name="robots" content="noindex"/)}
  for(const slug of ['de/datenschutz','privacy']){const s=read(slug);assert.match(s,/GitHub, Inc\./);assert.match(s,/Kim Muster/);assert.match(s,/Art\. 21/);assert.match(s,/name="robots" content="noindex"/)}
  assert.doesNotMatch(readFileSync(join(out,'sitemap.xml'),'utf8')+readFileSync(join(out,'llms.txt'),'utf8'),/impressum|legal-notice|Muster/);
  build({});assert.ok(!every().some(x=>/impressum|legal-notice/.test(x)));assert.doesNotMatch(read('de/datenschutz'),/mailto|undefined/);
  assert.throws(()=>build({SITE_ADDRESS:address}));assert.throws(()=>build({SITE_ADDRESS:address,SITE_MAIL:'no address'}));
 }finally{rmSync(out,{recursive:true,force:true})}
 for(const page of legal({address:address.split('\n'),mail}))assert.deepEqual(page.de.parts.map(x=>x[1].length),page.en.parts.map(x=>x[1].length));
});

test('no address or e-mail is written down in the text of the website',()=>{
 for(const name of ['content.mjs','legal.mjs'])assert.doesNotMatch(readFileSync('tools/site/'+name,'utf8'),/[\w.-]+@[\w-]+\.[a-z]{2,}|\b\d{5} [A-ZÄÖÜ][a-zäöü]+/);
});
