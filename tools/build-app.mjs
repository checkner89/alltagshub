// Puts the interface into a few small files, so that a phone does not have to fetch more than a hundred.
// Usage: node tools/build-app.mjs <integration folder> [folder with node_modules/esbuild]
// The result belongs into the release package only (static/app). The repository keeps the readable files, and
// Alltagshub uses those whenever static/app is missing or belongs to another version.
import {readFileSync,writeFileSync,rmSync,mkdirSync,readdirSync} from 'node:fs';
import {basename,join,resolve} from 'node:path';
import {createRequire} from 'node:module';
import {gzipSync,brotliCompressSync,constants} from 'node:zlib';
const folder=resolve(process.argv[2]||'custom_components/haushalt_planer'),{build}=createRequire(join(resolve(process.argv[3]||process.env.ALLTAGSHUB_ESBUILD||'.'),'x.js'))('esbuild');
const source=join(folder,'static'),out=join(source,'app'),version=JSON.parse(readFileSync(join(folder,'manifest.json'),'utf8')).version,query='?v='+version;
// Shared with start.js, which runs before, or large and only for one language: these stay files of their own.
const OWN=/^\.\/(early-data|i18n-[a-z]+)\.js/;
// An address put together at run time stays as it is (joined, so that the bundler does not guess files for it).
const change=(name,text)=>{
 const swap=(from,to)=>{if(!text.includes(from))throw Error(name+': '+from+' not found');text=text.replaceAll(from,to)};
 if(name==='i18n.js')swap("import('./i18n-'+lang+'.js'+(version?'?v='+version:''))","import(['../i18n-',lang,'.js',version?'?v='+version:''].join(''))");
 if(name==='photo-text.js')swap("new URL('./ocr/',import.meta.url)","new URL('../ocr/',import.meta.url)");
 // Many browsers remember a failed address for good. The second try therefore takes the readable file.
 if(name==='later-pages.js'||name==='shopping-view.js')text=text.replace(/import\('\.\/([\w-]+\.js)(\?v=[\w.-]+)'\+again\)/g,(_,file,v)=>`(again?import(['../${file}${v}',again].join('')):import('./${file}${v}'))`);
 if(name==='experience-ui.js')text=text.replace(/import\('\.\/(grocery-catalog-off\.js)(\?v=[\w.-]+)'\+\(groceriesFailed\?'&again='\+groceriesFailed:''\)\)/,(_,file,v)=>`(groceriesFailed?import(['../${file}${v}&again=',groceriesFailed].join('')):import('./${file}${v}'))`);
 if(/import\('[^']*'\+/.test(text))throw Error(name+': an import with a computed address needs a rule in tools/build-app.mjs');
 return text;
};
const fromSource={name:'alltagshub',setup(b){
 b.onResolve({filter:/^\.\.?\//},a=>{
  if(a.path.startsWith('../')||OWN.test(a.path))return {path:a.path.replace(/^\.\//,'../'),external:true};
  const [name,v]=a.path.slice(2).split('?');if(a.kind!=='entry-point'&&'?'+v!==query)throw Error(a.importer+': '+a.path+' names another version');
  return {path:join(source,name)};
 });
 b.onLoad({filter:/\.js$/},a=>({contents:change(a.path.slice(source.length+1),readFileSync(a.path,'utf8')),loader:'js'}));
}};
rmSync(out,{recursive:true,force:true});mkdirSync(out);
const result=await build({entryPoints:{panel:join(source,'panel.js')},outdir:out,bundle:true,splitting:true,format:'esm',minify:true,charset:'utf8',target:['es2022'],metafile:true,write:false,chunkNames:'part-[hash]',plugins:[fromSource],logLevel:'warning'});
const parts={};for(const [path,info] of Object.entries(result.metafile.outputs))parts[basename(path)]=info;
const needs=names=>{const found=[];for(const queue=[...names];queue.length;){const name=queue.shift();if(found.includes(name)||!parts[name])continue;found.push(name);queue.push(...parts[name].imports.filter(x=>x.kind==='import-statement').map(x=>basename(x.path)))}return found};
const part=file=>Object.keys(parts).find(name=>parts[name].entryPoint?.endsWith('/'+file))||(()=>{throw Error(file+' is missing')})();
const files=lang=>[...needs(['panel.js',part('panel-parts.js'),part(`panel_${lang}.js`)]).map(x=>'app/'+x+(x==='panel.js'?query:'')),'early-data.js'+query];
let small=0;
for(const {path,contents} of result.outputFiles){
 const name=basename(path),gz=gzipSync(contents,{level:9});
 writeFileSync(join(out,name+'.gz'),gz);writeFileSync(join(out,name+'.br'),brotliCompressSync(contents,{params:{[constants.BROTLI_PARAM_QUALITY]:11,[constants.BROTLI_PARAM_SIZE_HINT]:contents.length}}));
 if(files('de').some(x=>x.startsWith('app/'+name)))small+=gz.length;
}
writeFileSync(join(out,'files.json'),JSON.stringify({version,de:files('de'),en:files('en')}));
if(process.env.SIZES)console.log(Object.values(parts).flatMap(x=>Object.entries(x.inputs)).map(([k,v])=>[v.bytesInOutput,k.split('/').at(-1)]).sort((a,b)=>b[0]-a[0]).slice(0,60).map(x=>x.join(' ')).join('\n'));
console.log(`${readdirSync(out).length} files in static/app, first page: ${files('de').length} files, ${Math.round(small/1024)} KB`);
