import {HaushaltPanel as GermanPanel} from './panel_de.js?v=0.2.6-support1';
import {HaushaltPanel as EnglishPanel} from './panel_en.js?v=0.2.6-support1';
if(!customElements.get('haushalt-panel-de-v026s1'))customElements.define('haushalt-panel-de-v026s1',GermanPanel);
if(!customElements.get('haushalt-panel-en-v026s1'))customElements.define('haushalt-panel-en-v026s1',EnglishPanel);
class HouseholdHost extends HTMLElement {
    set hass(h) {
        this._hass=h;
        const locale=String(h?.locale?.language||h?.language||navigator.language||'en').toLowerCase().startsWith('de')?'de':'en';
        if(!this.innerPanel||this.locale!==locale){
            const old=this.innerPanel;
            const next=document.createElement('haushalt-panel-'+locale+'-v026s1');
            this.locale=locale;
            if(old){for(const k of ['tab','filter','weekStart','selectedDay','editTab','statsPeriod','conflict','draft','data','token','unlockUntil','wizard','guideOffered','pendingEdit','demoActive','demoPage','demoWeek','demoDone','templateQuery','templateGroup','templateSelected','shoppingSource','shoppingNative','shoppingNativeLoaded','shoppingDraft','pantryDraft','pantryFilter','pantryQuery','recipeDraft','recipeEditing','recipeSelected','recipeQuery','recipeFavorites','recipeServings'])next[k]=old[k];}
            this.innerPanel=next; next.hass=h;
            this.replaceChildren(next);
        }else this.innerPanel.hass=h;
    }
    get hass(){return this._hass;}
    connectedCallback(){this.style.display='block';if(this._hass)this.hass=this._hass;}
}
if(!customElements.get('haushalt-planer-panel-v026s1'))customElements.define('haushalt-planer-panel-v026s1',HouseholdHost);
