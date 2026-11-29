import {HaushaltPanel as GermanPanel} from './panel_de.js?v=0.2.7';
import {HaushaltPanel as EnglishPanel} from './panel_en.js?v=0.2.7';
if(!customElements.get('haushalt-panel-de-v027'))customElements.define('haushalt-panel-de-v027',GermanPanel);
if(!customElements.get('haushalt-panel-en-v027'))customElements.define('haushalt-panel-en-v027',EnglishPanel);
class HouseholdHost extends HTMLElement {
    set hass(h) {
        this._hass=h;
        const locale=String(h?.locale?.language||h?.language||navigator.language||'en').toLowerCase().startsWith('de')?'de':'en';
        if(!this.innerPanel||this.locale!==locale){
            const old=this.innerPanel;
            const next=document.createElement('haushalt-panel-'+locale+'-v027');
            this.locale=locale;
            if(old){for(const k of ['tab','filter','weekStart','selectedDay','editTab','statsPeriod','conflict','draft','data','token','unlockUntil','wizard','guideOffered','pendingEdit','demoActive','demoPage','demoWeek','demoDone','templateQuery','templateGroup','templateSelected','shoppingSource','shoppingNative','shoppingNativeLoaded','shoppingDraft','pantryDraft','pantryFilter','pantryQuery','recipeDraft','recipeEditing','recipeSelected','recipeQuery','recipeFavorites','recipeServings','importImages','importProgress','recipeItems','recipeTotal','recipePage','recipeDetail','recipePictures','importReport','importStatus','mealWeek','mealRows','mealEvents','mealDraft','mealQuery','mealRecipes','mealRecipePage','mealRecipeTotal','mealError','mealExternalError','mealPickerOpen'])next[k]=old[k];}
            this.innerPanel=next; next.hass=h;
            this.replaceChildren(next);
        }else this.innerPanel.hass=h;
    }
    get hass(){return this._hass;}
    connectedCallback(){this.style.display='block';if(this._hass)this.hass=this._hass;}
}
if(!customElements.get('haushalt-planer-panel-v027'))customElements.define('haushalt-planer-panel-v027',HouseholdHost);
