// How many servings a recipe is written for. The same rules as recipe_base() in ingredients.py.
const EXACT=/^(?:(?:für|for|serves)\s+)?(\d{1,3})\s*(?:Portion(?:en)?|Person(?:en)?|servings?|people|persons?)?$/i;
const RANGE=/\d+\s*(?:[-–—]|bis|to)\s*\d+/gi;
const ABOUT='(?:(?:ca\\.?|circa|etwa|about|approx\\.?)\\s+)?',PEOPLE='(?:portion(?:en)?|person(?:en)?|servings?|people|persons?)(?![a-zäöüß])';
const NAMED=new RegExp('(?:(?<![a-zäöüß])(?:für|for|serves|ergibt|makes)\\s+'+ABOUT+'(\\d{1,3})\\s+'+PEOPLE+'|(?<![a-zäöüß])serves\\s+'+ABOUT+'(\\d{1,3})(?!\\d)|(?<![a-zäöüß])(?:portionen|personen|servings|serves)\\s*:\\s*'+ABOUT+'(\\d{1,3})(?!\\d))','gi');
const LOOSE=new RegExp('(?<![\\d.,/])(\\d{1,3})\\s+'+PEOPLE,'gi');
const valid=n=>Number.isInteger(n)&&n>=1&&n<=100?n:0;
const single=(text,...patterns)=>{const clean=String(text||'').replace(RANGE,' '),found=new Set();for(const p of patterns)for(const m of clean.matchAll(p))found.add(Number(m.slice(1).find(Boolean)));return found.size===1?valid([...found][0]):0};

export function servingsOf(recipe){
 const text=String(recipe?.yield??'').trim(),exact=text.match(EXACT);
 if(exact)return valid(Number(exact[1]));
 if(text)return single(text,NAMED,LOOSE);
 // Without a statement of its own, only one clear mention in the recipe counts. Two different numbers stay open.
 return single([recipe?.title,recipe?.text,recipe?.ingredients,recipe?.notes].filter(Boolean).join('\n'),NAMED);
}
