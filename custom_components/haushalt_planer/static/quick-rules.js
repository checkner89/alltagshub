// Browsers sort rules by the class or tag at the end of a selector and only try those that can match.
// ":is(.a, .b)" at the end cannot be sorted and is tried on every element. Written out as two selectors it can.
// The fixed design texts are written out once by tools/quick-css.mjs, the new look when its sheet is built.
/** Splits at a character that stands outside of brackets and quotes. */
export function split(text,at=','){
 const out=[];let depth=0,quote='',from=0;
 for(let i=0;i<text.length;i++){
  const c=text[i];
  if(quote){if(c==='\\')i++;else if(c===quote)quote=''}
  else if(c==='\\')i++;else if(c==='"'||c==="'")quote=c;
  else if(c==='('||c==='[')depth++;else if(c===')'||c===']')depth--;
  else if(!depth&&c===at){out.push(text.slice(from,i));from=i+1}
 }
 return [...out,text.slice(from)].map(x=>x.trim());
}
export function closing(text,open){
 let depth=0,quote='';
 for(let i=open;i<text.length;i++){
  const c=text[i];
  if(quote){if(c==='\\')i++;else if(c===quote)quote=''}
  else if(c==='"'||c==="'")quote=c;else if(c==='(')depth++;else if(c===')'&&!--depth)return i;
 }
 return -1;
}
/** Where the last part of "main .card button" begins. */
export function lastPart(text){
 let depth=0,quote='',at=0;
 for(let i=0;i<text.length;i++){
  const c=text[i];
  if(quote){if(c==='\\')i++;else if(c===quote)quote=''}
  else if(c==='\\')i++;else if(c==='"'||c==="'")quote=c;
  else if(c==='('||c==='[')depth++;else if(c===')'||c===']')depth--;
  else if(!depth&&/[\s>+~]/.test(c))at=i+1;
 }
 return at;
}
/** The first :is( or :where( of a part, outside of other brackets. */
export function group(part){
 let depth=0,quote='';
 for(let i=0;i<part.length;i++){
  const c=part[i];
  if(quote){if(c==='\\')i++;else if(c===quote)quote='';continue}
  if(c==='"'||c==="'")quote=c;else if(c==='('||c==='[')depth++;else if(c===')'||c===']')depth--;
  else if(!depth&&c===':'){
   if(part[i+1]===':')return null;
   for(const kind of ['is','where'])if(part.startsWith(':'+kind+'(',i)){const open=i+kind.length+1,end=closing(part,open);return end<0?null:{kind,before:part.slice(0,i),items:split(part.slice(open+1,end)),after:part.slice(end+1)}}
  }
 }
 return null;
}
/** One selector as several that the browser can sort. "fill" keeps the weight, without it none is needed. */
export function writeOut(selector,fill){
 const at=lastPart(selector),head=selector.slice(0,at),g=group(selector.slice(at));if(!g||g.items.some(x=>x.includes('::')))return [selector];
 const own=g.kind==='where'?null:fill,items=g.items.flatMap(x=>writeOut(x,own));if(items.length<2&&items[0]===g.items[0])return [selector];
 const out=[];
 for(const item of items){
  const rest=own?own(g.items,item):'';if(rest===null)return [selector];
  // Only a single part can stand on its own. "main .a" means something else outside of the brackets.
  const plain=g.kind==='is'&&lastPart(item)===0&&(!g.before||/^[.#:[]/.test(item));
  out.push(head+g.before+(plain?item:':'+g.kind+'('+item+')')+rest+g.after);
 }
 return out.flatMap(x=>writeOut(x,fill));
}
/** For selectors that stand inside of :where( and so weigh nothing. */
export const weightless=selectors=>split(selectors).flatMap(x=>writeOut(x));
