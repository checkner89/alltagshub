import {HaushaltPanel as GermanPanel} from './panel_de.js?v=0.6.1';
import {HaushaltPanel as EnglishPanel} from './panel_en.js?v=0.6.1';
if(!customElements.get('haushalt-panel-de-v049'))customElements.define('haushalt-panel-de-v049',GermanPanel);
if(!customElements.get('haushalt-panel-en-v049'))customElements.define('haushalt-panel-en-v049',EnglishPanel);
class HouseholdHost extends HTMLElement {
    set hass(h) {
        const oldHass=this._hass;
        const identityChanged=!!this.innerPanel&&(oldHass?.user?.id!==h?.user?.id||oldHass?.user?.is_admin!==h?.user?.is_admin);
        this._hass=h;
        const locale=String(h?.locale?.language||h?.language||navigator.language||'en').toLowerCase().startsWith('de')?'de':'en';
        if(!identityChanged&&this.innerPanel&&this.locale!==locale&&(this.innerPanel.busy||this.innerPanel.activeDialog||this.innerPanel.importProgress!==null||this.innerPanel.rewardDraft)){this.innerPanel.hass=h;return;}
        if(!this.innerPanel||this.locale!==locale||identityChanged){
            const old=this.innerPanel;
            const next=document.createElement('haushalt-panel-'+locale+'-v049');
            this.locale=locale;
            if(old&&!identityChanged){for(const k of ['tab','filter','weekStart','selectedDay','editTab','statsPeriod','conflict','draft','draftBaseline','data','token','unlockUntil','wizard','guideOffered','pendingEdit','demoActive','demoPage','demoWeek','demoDone','demoState','demoCounter','demoBase','templateQuery','templateGroup','templateSelected','shoppingSource','shoppingNative','shoppingNativeLoaded','shoppingDraft','pantryDraft','pantryFilter','pantryQuery','recipeDraft','recipeEditing','recipeSelected','recipeQuery','recipeFavorites','recipeServings','recipeBaseOverride','recipeChecked','recipeCooking','recipeCookStep','importImages','importProgress','importResume','recipeItems','recipeTotal','recipePage','recipeDetail','recipePictures','importReport','importStatus','mealWeek','mealRows','mealEvents','mealDraft','mealQuery','mealRecipes','mealRecipePage','mealRecipeTotal','mealError','mealExternalError','mealPickerOpen','roomFilter','catalogRoom','catalogQuery','catalogStatus','catalogPriority','catalogProject','focusFilter','myTaskFilter','searchQuery','searchKind','openChecklists','templateRoom','ingredientReport','maintenanceDraft','maintenanceCompletion','maintenanceHistory','maintenanceFilter','maintenanceRoom','backupScope','backupPreview','backupSession','backupProgress','backupResume','backupBytes','importBytes','dashboardLayout','dashboardDraft','dashboardLoaded','dashboardInitialized','dashboardError','areaCatalog','areaEntities','areaError','areaLoaded','settingOpen'])next[k]=old[k];}
            this.innerPanel=next; next.hass=h;
            this.replaceChildren(next);if(next.tab==='search'&&!next.demoActive)next.scheduleGlobalSearch();if(next.tab==='rewards'&&!next.demoActive&&next.data)next.rewardLoad();
        }else this.innerPanel.hass=h;
    }
    get hass(){return this._hass;}
    connectedCallback(){this.style.display='block';if(this._hass)this.hass=this._hass;}
}
if(!customElements.get('haushalt-planer-panel-v049'))customElements.define('haushalt-planer-panel-v049',HouseholdHost);
