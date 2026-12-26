// Browsers sort rules by the class or tag at the end of a selector and only try those that can match.
// ":is(.a, .b)" at the end cannot be sorted, so it is tried on every element of the page. This tool writes
// such rules out as ".a, .b" with exactly the same meaning and weight. ":not(._)" only keeps the weight.
//   node tools/quick-css.mjs          rewrites the design in static/*.js
//   node tools/quick-css.mjs --check  only reports, used by the tests
import {readFileSync,readdirSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {closing,split,writeOut} from '../custom_components/haushalt_planer/static/quick-rules.js';

const heavier=(a,b)=>b[0]-a[0]||b[1]-a[1]||b[2]-a[2],heaviest=list=>[...list].sort(heavier)[0];
const NAME=/^[-\w\u0080-\uffff]+/;
/** Weight of one selector as [ids, classes, tags], or null when it holds something unknown. */
export function weight(text){
 const sum=[0,0,0],add=x=>x.forEach((n,i)=>{sum[i]+=n});let i=0;
 while(i<text.length){
  const c=text[i];
  if(/[\s>+~*]/.test(c)){i++;continue}
  if(c==='['){let quote='';for(i++;i<text.length&&(quote||text[i]!==']');i++){if(quote){if(text[i]===quote)quote=''}else if(text[i]==='"'||text[i]==="'")quote=text[i]}i++;sum[1]++;continue}
  const element=text.startsWith('::',i),start=i+(element?2:/[#.:]/.test(c)?1:0),name=NAME.exec(text.slice(start,start+80))?.[0];if(!name)return null;
  i=start+name.length;let inside=null;
  if(c===':'&&text[i]==='('){const end=closing(text,i);if(end<0)return null;inside=text.slice(i+1,end);i=end+1}
  if(c==='#')sum[0]++;else if(c==='.')sum[1]++;else if(c!==':')sum[2]++;
  else if(element){if(inside!==null)return null;sum[2]++}
  else if(name==='where');
  else if(['is','not','has'].includes(name)){const all=split(inside).map(weight);if(all.includes(null))return null;add(heaviest(all))}
  else if(name.startsWith('nth-')){if(/ of /.test(inside))return null;sum[1]++}
  else{sum[1]++;if(name==='host'&&inside!==null){const x=weight(inside);if(!x)return null;add(x)}}
 }
 return sum;
}
function filler(target,own){
 const [a,b,c]=target.map((n,i)=>n-own[i]);if(a<0||b<0||c<0)return null;
 return (a?':not('+'#_'.repeat(a)+')':'')+(b?':not('+'._'.repeat(b)+')':'')+':not(_)'.repeat(c);
}
function sameWeight(items,item){
 const all=items.map(weight),own=weight(item);if(!own||all.includes(null))return null;
 return filler(heaviest(all),own);
}
/** A selector list with the same meaning that the browser can sort. */
export const quick=selectors=>{const all=split(selectors),out=all.flatMap(x=>writeOut(x,sameWeight));return out.length>all.length?out.join(','):selectors};

/** Rewrites the selectors inside the design texts of one source file. */
export function rewrite(source){
 let count=0;
 const text=source.replace(/[^{}`;\\@]*:(?:is|where)\([^{}`;\\@]*(?=\{)/g,all=>{
  // What a comment or a line break leaves in front stays as it is.
  const from=Math.max(0,all.lastIndexOf('*/')+2)*(all.includes('*/')?1:0),lead=all.slice(0,from)+/^\s*/.exec(all.slice(from))[0],selectors=all.slice(lead.length).trimEnd();
  if(/\/\*|=>|\$|'/.test(selectors)||selectors.length>20000)return all;
  const next=quick(selectors);if(next===selectors)return all;
  count++;return lead+next;
 });
 return {text,count};
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const folder=new URL('../custom_components/haushalt_planer/static/',import.meta.url),check=process.argv.includes('--check');let total=0;
 for(const name of readdirSync(folder).filter(x=>x.endsWith('.js')&&!x.startsWith('i18n-'))){
  const url=new URL(name,folder),{text,count}=rewrite(readFileSync(url,'utf8'));if(!count)continue;
  total+=count;console.log(name+': '+count);if(!check)writeFileSync(url,text);
 }
 if(check&&total){console.error('Run node tools/quick-css.mjs.');process.exit(1)}
}
