// The element Home Assistant opens. It is small on purpose: it shows a first picture and fetches the rest meanwhile.
import {uiLanguage,loadDictionary,attachTranslator} from './i18n.js?v=0.92.0-beta.11';
import {askEarly} from './early-data.js?v=0.92.0-beta.11';
import {DeviceMemory} from './device-memory.js?v=0.92.0-beta.11';
import {startFrame} from './start-frame.js?v=0.92.0-beta.11';
const memory=new DeviceMemory();
// Load only the requested language; share in-flight imports across hosts.
const loaders={
    de:()=>import('./panel_de.js?v=0.92.0-beta.11'),
    en:()=>import('./panel_en.js?v=0.92.0-beta.11')
};
const pendingModules=new Map();
let parts=null;
const tagFor=locale=>'haushalt-panel-'+locale+'-v049';
function ensureLanguage(locale){
    if(!pendingModules.has(locale)){
        pendingModules.set(locale,Promise.all([loaders[locale](),import('./panel-parts.js?v=0.92.0-beta.11')]).then(([{HaushaltPanel},loaded])=>{
            parts=loaded;
            if(!customElements.get(tagFor(locale))){parts.installParts(HaushaltPanel,locale);customElements.define(tagFor(locale),HaushaltPanel);}
        }).finally(()=>pendingModules.delete(locale)));
    }
    return pendingModules.get(locale);
}
class HouseholdHost extends HTMLElement {
    // Home Assistant passes narrow; with its sidebar docked the panel does not need its own menu button.
    set narrow(v) {this._narrow=v;this.syncHaChrome();}
    get narrow() {return this._narrow;}
    syncHaChrome() {this.innerPanel?.toggleAttribute('data-ha-docked',this._narrow===false&&this._hass?.dockedSidebar!=='always_hidden');}
    set hass(h) {
        const oldHass=this._hass;
        if(!oldHass)askEarly(h?.connection,h?.user?.is_admin);
        const identityChanged=!!oldHass&&(oldHass?.user?.id!==h?.user?.id||oldHass?.user?.is_admin!==h?.user?.is_admin);
        this._hass=h;
        this.syncHaChrome();
        const lang=uiLanguage(h),locale=lang==='de'?'de':'en';
        parts?.setDateLanguage(lang);
        if(!this.innerPanel)this.frame??=startFrame(this,locale);
        // Never keep a previous user's panel visible during an asynchronous import.
        if(identityChanged){
            this.innerPanel=null;
            this.locale=null;
            this.pendingLocale=null;
            this.loadEpoch=(this.loadEpoch||0)+1;
            this.frame=null;this.replaceChildren();
        }
        // Postpone any language change (also between two non-German languages) while something unsaved is open.
        if(!identityChanged&&this.innerPanel&&(this.locale!==locale||this.uiLang!==lang)&&(this.innerPanel.busy||this.innerPanel.activeDialog||this.innerPanel.importProgress!==null||this.innerPanel.rewardDraft||this.innerPanel.privateDraft||this.innerPanel.kitchenProductDraft||this.innerPanel.organizationDraftActive?.()||this.innerPanel.accessWorking||this.innerPanel.accessAdmin||this.innerPanel.accessPersonal||this.innerPanel.recipeCooking||this.innerPanel.demoActive||this.innerPanel.mealDraft||this.innerPanel.maintenanceDraft||this.innerPanel.shoppingDraft?.name||this.innerPanel.pantryDraft?.name||this.innerPanel.recipeEditing||this.innerPanel.settingsDirty?.()||this.innerPanel.hasActiveEditor?.())){this.innerPanel.hass=h;return;}
        // A browser that forgot its settings gets them back before the first page is drawn.
        if(!this.innerPanel&&memory.needed(h)){if(!this.remembering){this.remembering=true;memory.restore(h).then(()=>{this.remembering=false;if(this._hass)this.hass=this._hass});ensureLanguage(locale).catch(()=>{})}return}
        if(this.innerPanel&&!this.innerPanel.demoActive)memory.keep(h);
        if(!customElements.get(tagFor(locale))){
            if(this.pendingLocale!==locale){
                this.pendingLocale=locale;
                const epoch=this.loadEpoch=(this.loadEpoch||0)+1;
                ensureLanguage(locale).then(()=>{
                    if(this.loadEpoch!==epoch)return;
                    this.pendingLocale=null;
                    this.hass=this._hass;
                }).catch(()=>{
                    if(this.loadEpoch!==epoch)return;
                    this.pendingLocale=null;
                    if(!this.innerPanel)this.frame?.failed();
                });
            }
            if(this.innerPanel)this.innerPanel.hass=h;
            return;
        }
        if(this.pendingLocale){
            this.pendingLocale=null;
            this.loadEpoch=(this.loadEpoch||0)+1;
        }
        if(!this.innerPanel||this.locale!==locale||this.uiLang!==lang||identityChanged){
            const old=this.innerPanel;
            const next=document.createElement('haushalt-panel-'+locale+'-v049');
            this.locale=locale;
            // So that this device can fetch the next version before it is needed.
            try{localStorage.setItem('alltagshub-start',JSON.stringify({lang:locale,version:'0.92.0-beta.11'}))}catch{}
            if(old&&!identityChanged){for(const k of ['accessSession','settingsReturnTab','accessGate','accessDeviceState','accessLastTouch','accessError','tab','filter','weekStart','selectedDay','editTab','statsPeriod','conflict','draft','draftBaseline','data','token','unlockUntil','wizard','guideOffered','pendingEdit','demoActive','demoPage','demoWeek','demoDone','demoState','demoCounter','demoBase','templateQuery','templateGroup','templateSelected','kitchenList','kitchenIngredientList','kitchenProductDraft','shoppingSource','shoppingNative','shoppingNativeLoaded','shoppingDraft','pantryDraft','pantryFilter','pantryQuery','recipeDraft','recipeEditing','recipeSelected','recipeQuery','recipeCategory','recipeCategoryList','recipeFavorites','recipeServings','recipeBaseOverride','recipeChecked','recipeCooking','recipeCookStep','importImages','importProgress','importResume','recipeItems','recipeTotal','recipePage','recipeDetail','recipePictures','importReport','importStatus','mealWeek','mealRows','mealEvents','mealDraft','mealQuery','mealRecipes','mealRecipePage','mealRecipeTotal','mealError','mealExternalError','mealPickerOpen','roomFilter','catalogRoom','catalogQuery','catalogStatus','catalogPriority','catalogProject','focusFilter','myTaskFilter','searchQuery','searchKind','openChecklists','templateRoom','ingredientReport','maintenanceDraft','maintenanceCompletion','maintenanceHistory','maintenanceFilter','maintenanceRoom','backupScope','backupPreview','backupSession','backupProgress','backupResume','backupBytes','importBytes','dashboardLayout','dashboardDraft','dashboardLoaded','dashboardInitialized','dashboardError','areaCatalog','areaEntities','areaError','areaLoaded','settingOpen','customPageId'])next[k]=old[k];}
            this.uiLang=lang;this.detachI18n?.();this.detachI18n=null;
            if(lang!=='de'&&lang!=='en'){const epoch=this.loadEpoch;loadDictionary(lang,'0.92.0-beta.11').then(dict=>{if(this.innerPanel===next&&this.loadEpoch===epoch&&next.shadowRoot)this.detachI18n=attachTranslator(next.shadowRoot,dict)}).catch(()=>{});}
            this.innerPanel=next; next.hass=h; this.syncHaChrome();
            this.replaceChildren(next);this.frame?.leave(next);this.frame=null;if(next.data?.access)next.accessPoll();if(next.accessGate)next.accessGateRefresh();if(next.tab==='search'&&!next.demoActive)next.scheduleGlobalSearch();if(next.tab==='rewards'&&!next.demoActive&&next.data)next.rewardLoad();
        }else this.innerPanel.hass=h;
    }
    get hass(){return this._hass;}
    connectedCallback(){this.style.display='block';this.style.inlineSize='100%';this.style.maxInlineSize='100%';this.style.minInlineSize='0';if(this._hass)this.hass=this._hass;}
}
if(!customElements.get('haushalt-planer-panel-v049'))customElements.define('haushalt-planer-panel-v049',HouseholdHost);
