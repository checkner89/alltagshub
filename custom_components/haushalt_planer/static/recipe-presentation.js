// Presentation only; original text remains unchanged.
export function ingredientParts(raw){
 const line=String(raw??'').trim();
 const m=line.match(/^((?:(?:etwa|ca\.?|circa|approx\.?|about)\s+)?(?:\d+\s+\d+\/\d+|\d+\/\d+|\d*\s*[¼½¾⅓⅔⅛⅜⅝⅞⅕⅖⅗⅘⅙⅚]|\d+(?:[.,]\d+)?)(?:\s*[–—-]\s*\d+(?:[.,]\d+)?)?(?:\s*(?:kg|g|mg|ml|cl|dl|l|EL|TL|tbsp|tsp|Stück|Stk\.?|pieces?|cups?|Prise[n]?|pinch(?:es)?|Bund|bunch(?:es)?|Dose[n]?|cans?|Päckchen|packets?)(?=\s|$))?)\s+(.+)$/i);
 return m?{amount:m[1],name:m[2]}:{amount:'',name:line};
}
export function recipeSteps(text){return String(text??'').split(/\r?\n/).map(x=>x.trim()).filter(Boolean).map(x=>x.replace(/^(?:(?:Schritt|Step)\s+)?\d{1,3}[.)\]:]\s+/i,'')).filter(Boolean)}
