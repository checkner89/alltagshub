// How the household likes a recipe. Everybody rates for themselves, the page shows the average.
import {displayNumber} from './design-system.js?v=0.91.0-beta.14';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const STAR='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 2.700 5.700 6.300.800-4.600 4.300 1.200 6.200L12 17l-5.600 3 1.200-6.200L3 9.500l6.300-.8z"/></svg>';
/** The average of all votes, or the shared rating while nobody has voted. */
export function stars(r){const v=Object.values(r?.ratings||{});return v.length?Math.round(v.reduce((a,b)=>a+b,0)/v.length*10)/10:Number(r?.rating)||0}
export const starText=r=>{const n=stars(r);return n?'★ '+displayNumber(n):''};
export function starsMarkup(p,r,tr){
 const people=p.data?.people||[],may=new Set(p.accessAllowed?.('recipe_rate')===false?[]:r.rate_for||[]),votes=r.ratings||{},rows=people.filter(x=>may.has(x.id)||votes[x.id]);if(!rows.length||p.demoActive)return '';
 const own=p.data.self_person;rows.sort((a,b)=>(b.id===own)-(a.id===own));
 const row=x=>{const n=votes[x.id]||0,mine=may.has(x.id);return `<div class="star-row"><span class="star-name"><b data-no-i18n>${esc(x.name)}</b></span>${mine?`<span class="star-buttons" role="group" aria-label="${esc(tr('Bewertung','Rating')+': '+x.name)}">${[1,2,3,4,5].map(i=>`<button type="button" data-action="recipe-star" data-id="${esc(x.id+'|'+i)}" class="star${i<=n?' is-on':''}" aria-pressed="${i===n}" aria-label="${i} ${tr('von 5 Sternen','of 5 stars')}" ${p.busy?'disabled':''}>${STAR}</button>`).join('')}</span>`:`<span class="star-buttons is-fixed" role="img" aria-label="${n} ${tr('von 5 Sternen','of 5 stars')}">${[1,2,3,4,5].map(i=>`<i class="${i<=n?'is-on':''}">${STAR}</i>`).join('')}</span>`}</div>`};
 const count=Object.keys(votes).length;
 return `<section class="recipe-stars"><div class="star-head"><h3>${tr('Wie schmeckt es euch?','How do you like it?')}</h3>${count?`<strong class="star-sum" data-no-i18n>${starText(r)}</strong>`:''}</div>${rows.map(row).join('')}</section>`;
}
/** A second tap on the same star takes the rating back. */
export async function rateRecipe(p,key){
 const r=p.recipeCurrent(),at=String(key).lastIndexOf('|'),person=String(key).slice(0,at),n=Number(String(key).slice(at+1));if(!r||!person||!(n>=1&&n<=5))return;
 await p.recipeWrite('recipe_rate',{id:r.id,person,stars:r.ratings?.[person]===n?0:n});
}
