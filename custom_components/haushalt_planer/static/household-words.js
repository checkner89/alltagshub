// Words that depend on who lives together. A shared flat is not a family, and two people are not one either.
export const householdType=p=>p?.data?.preferences?.household_type||'family';
/** The heading for everything about the people of this home. */
export const homeName=(p,t)=>({flat:t('WG','Our Flat'),couple:t('Wir zwei','The Two of Us'),single:t('Für mich','For Me')})[householdType(p)]||t('Familie','Family');
/** House or flat. Without an answer nothing is assumed and every suggestion stays. */
export const homeType=p=>p?.data?.preferences?.home_type||'';
export const HOMES=[['apartment','Wohnung','Apartment','M5 21V4h14v17M3 21h18M9 8h.1M15 8h.1M9 12h.1M15 12h.1M10 21v-4h4v4'],['house','Haus','House','M4 11l8-7 8 7M6 9.500V21h12V9.500M10 21v-5h4v5']];
/** What only makes sense with ground or a roof of one's own, or only in a building with neighbours. */
export const homeFits=(home,only)=>!only||!home||only===home;
export const HOUSEHOLD_AREAS=Object.freeze({single:[],family:[],couple:['kitty'],flat:['kitty','booking','polls','board','moves']});
export function householdField(own,t,home=''){
 const list=[['single',t('Allein','On My Own')],['family',t('Familie','Family')],['couple',t('Paar','Couple')],['flat',t('WG','Shared Flat')]];
 return '<label class="settings-field">'+t('So wohnt ihr','How You Live')+'<select data-pref="household_type">'+list.map(([v,n])=>'<option value="'+v+'"'+((own||'family')===v?' selected':'')+'>'+n+'</option>').join('')+'</select><small>'+t('Ändert die Wörter in der App. Bei „Paar“ und „WG“ werden die passenden Bereiche unten eingeschaltet, ausgeschaltet wird nichts.','Changes the words in the app. With "Couple" and "Shared Flat" the matching areas below are switched on, nothing is switched off.')+'</small></label>'
  +'<label class="settings-field">'+t('Ihr wohnt in','Your Home')+'<select data-pref="home_type">'+[['',t('Keine Angabe','Not Specified')],...HOMES.map(x=>[x[0],t(x[1],x[2])])].map(([v,n])=>'<option value="'+v+'"'+((home||'')===v?' selected':'')+'>'+n+'</option>').join('')+'</select><small>'+t('Passt Vorschläge und Wörter an, zum Beispiel Treppenhaus oder Dachrinne.','Adjusts suggestions and words, for example the stairwell or the gutters.')+'</small></label>';
}
/** Called by the settings after a new choice: the matching areas come along, nothing disappears. */
export function applyHousehold(prefs){for(const id of HOUSEHOLD_AREAS[prefs.household_type]||[])prefs[id+'_enabled']=true}
// Whether things can belong to one person: in a flat, with a shared kitty, or once something has an owner.
export const ownerOn=p=>!p.demoActive&&(p.data?.people||[]).length>1&&(householdType(p)!=='family'||p.data?.preferences?.kitty_enabled===true||(p.data?.pantry||[]).some(x=>x.owner)||(p.data?.shopping||[]).some(x=>x.for_person));
