// R5: numeric interpretations must be explicit, not inferred from UI language.
const leading=/^(\s*(?:[•*-]\s+)?(?:(?:etwa|ca\.?|circa|approx\.?|about)\s+)?)(\d{1,3}(?:[.,]\d{3})+)(?=\s|[-–—]|(?:g|kg|ml|cl|dl|l)\b)/i;
const range=/^(\s*(?:[•*-]\s+)?(?:(?:etwa|ca\.?|circa|approx\.?|about)\s+)?\d+(?:[.,]\d+)*\s*[-–—]\s*)(\d{1,3}(?:[.,]\d{3})+)(?=\s|(?:g|kg|ml|cl|dl|l)\b)/i;
const parenthesis=/(\((?:ca\.?|circa|approx\.?|about|à|each)?\s*)(\d{1,3}(?:[.,]\d{3})+)(?=\s*(?:g|kg|ml|cl|dl|l)\b)/gi;
function mapQuantities(text,transform){
 return String(text??'').split('\n').map(line=>line.replace(leading,(m,p,n)=>p+transform(n)).replace(range,(m,p,n)=>p+transform(n)).replace(parenthesis,(m,p,n)=>p+transform(n))).join('\n');
}
export function ambiguousRecipeNumbers(text){
 const result=new Set();mapQuantities(text,token=>{result.add(token);return token});return [...result];
}
export function normalizeRecipeNumber(text,token,interpretation){
 if(!ambiguousRecipeNumbers(text).includes(token))return String(text??'');
 if(!['group','decimal'].includes(interpretation))return String(text??'');
 if(interpretation==='decimal'&&(token.match(/[.,]/g)||[]).length!==1)return String(text??'');
 let normalized=interpretation==='group'?token.replace(/[.,]/g,''):String(Number(token.replace(',','.')));
 if(!Number.isFinite(Number(normalized)))return String(text??'');
 // A trailing zero makes an exact three-decimal value syntactically unambiguous.
 if(/^\d{1,3}[.,]\d{3}$/.test(normalized))normalized+='0';
 return mapQuantities(text,n=>n===token?normalized:n);
}
export function isPackagedIngredient(line){
 return /\b(?:dosen?|packung(?:en)?|pck\.?|packets?|packages?|cans?|tins?|becher|jars?|glas|gläser|flaschen?|bottles?)\b/i.test(String(line??'').split('(')[0]);
}
