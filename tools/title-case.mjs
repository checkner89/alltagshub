// English headings, buttons and menu entries in Title Case (docs/DESIGN-RULES.md, "Capital letters").
// `node tools/title-case.mjs "Shopping list"` prints "Shopping List". The tests use the same rule for the pages, the README and the guide.
const SMALL=new Set('a an the and but or nor as at by for from in into of on per to via vs with'.split(' '));
const KEEP=new Set('pm am fl oz kcal km kg g mm cm s ml l h min org iPhone iPad iCloud iCal'.split(' '));
// "Bring In", "Turn On a Light": here the small word belongs to the verb.
const PARTICLE=/\b(?:bring|call|fill|log|sign|moves?|moved|moving|switch|turns?|zoom|check|carry|comes?|join) (in|on)\b(?! (?:home assistant|(?:the )?settings|\d))/gi;
export function titleCase(text){
 const joined=new Set([...text.matchAll(PARTICLE)].map(m=>m.index+m[0].length-m[1].length)),words=[...text.matchAll(/\p{L}[\p{L}\p{N}’']*/gu)],out=[...text].length===text.length?text.split(''):null;if(!out)return text;
 words.forEach((m,n)=>{
  const w=m[0],i=m.index,before=text.slice(0,i).trimEnd(),after=text.slice(i+w.length);if(KEEP.has(w)||!/^\p{Ll}/u.test(w)||/\p{N}$/u.test(text.slice(0,i)))return;
  const first=!before||/[·/(:→“"+!?.]$/.test(before),last=n===words.length-1||/^\s*[)·/:(→]/.test(after),compound=text[i-1]==='-'||after[0]==='-';
  if(SMALL.has(w)&&!compound&&!joined.has(i)&&!first&&!last)return;out[i]=w[0].toUpperCase();
 });
 return out.join('');
}
if(process.argv[1]?.endsWith('title-case.mjs'))console.log(titleCase(process.argv.slice(2).join(' ')));
