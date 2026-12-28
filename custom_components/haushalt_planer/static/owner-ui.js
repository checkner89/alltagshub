// "This is mine": a stock item or a line on the shopping list can belong to one person. Everything without a name is
// shared. The choice only shows where it helps: in a flat, with a shared kitty, or once something has an owner.
import {householdType} from './household-words.js?v=0.92.0-beta.11';
const list=p=>p.data?.people||[];
export const ownerOn=p=>!p.demoActive&&list(p).length>1&&(householdType(p)!=='family'||p.data?.preferences?.kitty_enabled===true||(p.data?.pantry||[]).some(x=>x.owner)||(p.data?.shopping||[]).some(x=>x.for_person));
export const ownerName=(p,id)=>list(p).find(x=>x.id===id)?.name||p.data?.kitty?.former?.[id]||'';
/** "Gehört dir" or "Gehört Leo", as escaped markup. Empty for shared things. */
export function ownerLine(p,id,t,esc,shopping=false){
 if(!id)return '';const me=id===p.data?.self_person,name=ownerName(p,id);if(!me&&!name)return '';
 return '<small class="owner-line" data-owner="'+esc(id)+'">'+(me?shopping?t('Nur für dich','Just for you'):t('Gehört dir','Yours'):'<span>'+(shopping?t('Nur für','Just for'):t('Gehört','Belongs to'))+'</span> <span data-no-i18n>'+esc(name)+'</span>')+'</small>';
}
export function ownerField(p,value,t,esc,attribute,shopping=false){
 if(!ownerOn(p)&&!value)return '';
 return '<label>'+(shopping?t('Für wen?','For whom?'):t('Wem gehört es?','Who does it belong to?'))+'<select '+attribute+'><option value="">'+t('Allen','Everyone')+'</option>'+list(p).map(x=>'<option data-no-i18n value="'+esc(x.id)+'"'+(value===x.id?' selected':'')+'>'+esc(x.name)+'</option>').join('')+'</select></label>';
}
/** Two more chips for the pantry, only when there is something to tell apart. */
export function ownerFilters(p,items,t){const me=p.data?.self_person,mine=items.filter(x=>me&&x.owner===me).length;return items.some(x=>x.owner)?[['shared',t('Gemeinsam','Shared'),items.filter(x=>!x.owner).length],...(mine?[['mine',t('Meins','Mine'),mine]]:[])]:[]}
export const ownerMatches=(p,filter,x)=>filter==='shared'?!x.owner:filter==='mine'&&!!x.owner&&x.owner===p.data?.self_person;
