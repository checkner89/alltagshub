// Words that depend on who lives together. A shared flat is not a family, and two people are not one either.
export const householdType=p=>p?.data?.preferences?.household_type||'family';
/** The heading for everything about the people of this home. */
export const homeName=(p,t)=>({flat:t('WG','Our Flat'),couple:t('Wir zwei','The Two of Us'),single:t('Für mich','For Me')})[householdType(p)]||t('Familie','Family');
export const HOUSEHOLD_AREAS=Object.freeze({single:[],family:[],couple:['kitty'],flat:['kitty','booking','polls','board','moves']});
export function householdField(own,t){
 const list=[['single',t('Allein','On My Own')],['family',t('Familie','Family')],['couple',t('Paar','Couple')],['flat',t('WG','Shared Flat')]];
 return '<label class="settings-field">'+t('So wohnt ihr','How You Live')+'<select data-pref="household_type">'+list.map(([v,n])=>'<option value="'+v+'"'+((own||'family')===v?' selected':'')+'>'+n+'</option>').join('')+'</select><small>'+t('Ändert die Wörter in der App. Bei „Paar“ und „WG“ werden die passenden Bereiche unten eingeschaltet, ausgeschaltet wird nichts.','Changes the words in the app. With "Couple" and "Shared Flat" the matching areas below are switched on, nothing is switched off.')+'</small></label>';
}
/** Called by the settings after a new choice: the matching areas come along, nothing disappears. */
export function applyHousehold(prefs){for(const id of HOUSEHOLD_AREAS[prefs.household_type]||[])prefs[id+'_enabled']=true}
