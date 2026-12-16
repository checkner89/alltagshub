// R5: numeric interpretations must be explicit, not inferred from UI language.
const ambiguous=/\b\d{1,3}(?:[.,]\d{3})+\b/g;
export function ambiguousRecipeNumbers(text){
 const result=new Set();
 for(const line of String(text??'').split(/\r?\n/)){
  const start=line.match(/^\s*(?:[•*-]\s+)?(?:(?:etwa|ca\.?|circa|approx\.?|about)\s+)?(\d{1,3}(?:[.,]\d{3})+)(?=\s|[-–—]|(?:g|kg|ml|cl|dl|l)\b)/i);
  if(start)result.add(start[1]);
  for(const match of line.matchAll(/\((?:ca\.?|circa|approx\.?|about|à)?\s*(\d{1,3}(?:[.,]\d{3})+)\s*(?:g|kg|ml|cl|dl|l)\b/gi))result.add(match[1]);
 }
 return [...result];
}
export function normalizeRecipeNumber(text,token,interpretation){
 if(!ambiguousRecipeNumbers(text).includes(token))return String(text??'');
 if(!['group','decimal'].includes(interpretation))return String(text??'');
 if(interpretation==='decimal'&&(token.match(/[.,]/g)||[]).length!==1)return String(text??'');
 const normalized=interpretation==='group'?token.replace(/[.,]/g,''):String(Number(token.replace(',','.')));
 if(!Number.isFinite(Number(normalized)))return String(text??'');
 return String(text??'').replace(ambiguous,match=>match===token?normalized:match);
}
export function isPackagedIngredient(line){
 return /\b(?:dosen?|packung(?:en)?|pck\.?|packets?|packages?|cans?|tins?|becher|jars?|glas|gläser|flaschen?|bottles?)\b/i.test(String(line??'').split('(')[0]);
}
