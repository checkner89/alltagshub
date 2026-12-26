import {installHouseholdTools} from './household-tools.js?v=0.91.0-beta.11';
import {installHouseholdPlanning} from './household-planning.js?v=0.91.0-beta.11';
import {installGuidedTour} from './guided-tour.js?v=0.91.0-beta.11';
import {installStarHint} from './star-hint.js?v=0.91.0-beta.11';
import {installYearReview} from './year-review.js?v=0.91.0-beta.11';
import {installPrivateBackupUI} from './private-backup-ui.js?v=0.91.0-beta.11';
import {installExperienceUI} from './experience-ui.js?v=0.91.0-beta.11';
import {installAIUI} from './ai-ui.js?v=0.91.0-beta.11';
import {installMobileUI} from './mobile-ui.js?v=0.91.0-beta.11';
import {installFamilyCalendarUI} from './family-calendar-ui.js?v=0.91.0-beta.11';
import {installFinanceUI} from './finance-phase5-ui.js?v=0.91.0-beta.11';
import {installOrganizationUI} from './organization-ui.js?v=0.91.0-beta.11';
import {installCollectionUI} from './collection-ui.js?v=0.91.0-beta.11';
import {installCalendarUI} from './calendar-ui.js?v=0.91.0-beta.11';
import {installDeviceUI} from './device-ui.js?v=0.91.0-beta.11';
import {installSetupUI} from './setup-ui.js?v=0.91.0-beta.11';
import {installWallUI} from './wall-ui.js?v=0.91.0-beta.11';
import {installPagesUI,installPageLayoutUI} from './page-studio.js?v=0.91.0-beta.11';
import {installSeasonalScenes} from './seasonal-scenes.js?v=0.91.0-beta.11';
import {installPhotoProof} from './photo-proof.js?v=0.91.0-beta.11';
import {installKidsPlus} from './kids-plus.js?v=0.91.0-beta.11';
import {installFirstSteps} from './first-steps.js?v=0.91.0-beta.11';
import {installPageHead} from './page-head.js?v=0.91.0-beta.11';
import {installSettingsGuide} from './settings-guide.js?v=0.91.0-beta.11';
import {installMenuUI} from './menu-ui.js?v=0.91.0-beta.11';
import {installVehiclesUI} from './vehicles-ui.js?v=0.91.0-beta.11';
import {installCareUI} from './care-ui.js?v=0.91.0-beta.11';
import {installCycleUI} from './cycle-ui.js?v=0.91.0-beta.11';
import {installLaterPages} from './later-pages.js?v=0.91.0-beta.11';
import {installTodosUI} from './todos-ui.js?v=0.91.0-beta.11';
import {installMessagesUI} from './messages-ui.js?v=0.91.0-beta.11';
import {installConnectedUI} from './connected-ui.js?v=0.91.0-beta.11';
import {installLook} from './look-new.js?v=0.91.0-beta.11';
import {installDictation} from './dictation.js?v=0.91.0-beta.11';
import {installRenderPass} from './render-pass.js?v=0.91.0-beta.11';
import {installHomeDevices} from './home-devices.js?v=0.91.0-beta.11';
import {uiLanguage,loadDictionary,attachTranslator} from './i18n.js?v=0.91.0-beta.11';
import {askEarly} from './early-data.js?v=0.91.0-beta.11';
import {setDateLanguage} from './design-system.js?v=0.91.0-beta.11';
import {DeviceMemory} from './device-memory.js?v=0.91.0-beta.11';
const memory=new DeviceMemory();
// Load only the requested language; share in-flight imports across hosts.
const loaders={
    de:()=>import('./panel_de.js?v=0.91.0-beta.11'),
    en:()=>import('./panel_en.js?v=0.91.0-beta.11')
};
const pendingModules=new Map();
const tagFor=locale=>'haushalt-panel-'+locale+'-v049';
function ensureLanguage(locale){
    if(!pendingModules.has(locale)){
        pendingModules.set(locale,loaders[locale]().then(({HaushaltPanel})=>{
            if(!customElements.get(tagFor(locale))){installDeviceUI(HaushaltPanel,locale);installCalendarUI(HaushaltPanel,locale);installCollectionUI(HaushaltPanel,locale);installOrganizationUI(HaushaltPanel,locale);installPagesUI(HaushaltPanel,locale);installFinanceUI(HaushaltPanel,locale);installMobileUI(HaushaltPanel,locale);installFamilyCalendarUI(HaushaltPanel,locale);installAIUI(HaushaltPanel,locale);installExperienceUI(HaushaltPanel,locale);installPrivateBackupUI(HaushaltPanel,locale);installSetupUI(HaushaltPanel,locale);installWallUI(HaushaltPanel,locale);installVehiclesUI(HaushaltPanel,locale);installCareUI(HaushaltPanel,locale);installCycleUI(HaushaltPanel,locale);installLaterPages(HaushaltPanel,locale);installTodosUI(HaushaltPanel,locale);installMessagesUI(HaushaltPanel,locale);installConnectedUI(HaushaltPanel,locale);installPageLayoutUI(HaushaltPanel,locale);installSeasonalScenes(HaushaltPanel,locale);installGuidedTour(HaushaltPanel,locale);installHouseholdPlanning(HaushaltPanel,locale);installHouseholdTools(HaushaltPanel,locale);installStarHint(HaushaltPanel,locale);installPhotoProof(HaushaltPanel,locale);installKidsPlus(HaushaltPanel,locale);installYearReview(HaushaltPanel,locale);installFirstSteps(HaushaltPanel,locale);installPageHead(HaushaltPanel,locale);installSettingsGuide(HaushaltPanel,locale);installMenuUI(HaushaltPanel,locale);installHomeDevices(HaushaltPanel,locale);installDictation(HaushaltPanel,locale);installLook(HaushaltPanel,locale);installRenderPass(HaushaltPanel,locale);customElements.define(tagFor(locale),HaushaltPanel);}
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
        if(!oldHass)askEarly(h?.connection);
        const identityChanged=!!oldHass&&(oldHass?.user?.id!==h?.user?.id||oldHass?.user?.is_admin!==h?.user?.is_admin);
        this._hass=h;
        this.syncHaChrome();
        const lang=uiLanguage(h),locale=lang==='de'?'de':'en';
        setDateLanguage(lang);
        // Never keep a previous user's panel visible during an asynchronous import.
        if(identityChanged){
            this.innerPanel=null;
            this.locale=null;
            this.pendingLocale=null;
            this.loadEpoch=(this.loadEpoch||0)+1;
            this.replaceChildren();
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
                    if(!this.innerPanel)this.textContent=locale==='de'?'Alltagshub konnte nicht geladen werden.':'Alltagshub could not be loaded.';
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
            try{localStorage.setItem('alltagshub-start',JSON.stringify({lang:locale,version:'0.91.0-beta.11'}))}catch{}
            if(old&&!identityChanged){for(const k of ['accessSession','settingsReturnTab','accessGate','accessDeviceState','accessLastTouch','accessError','tab','filter','weekStart','selectedDay','editTab','statsPeriod','conflict','draft','draftBaseline','data','token','unlockUntil','wizard','guideOffered','pendingEdit','demoActive','demoPage','demoWeek','demoDone','demoState','demoCounter','demoBase','templateQuery','templateGroup','templateSelected','kitchenList','kitchenIngredientList','kitchenProductDraft','shoppingSource','shoppingNative','shoppingNativeLoaded','shoppingDraft','pantryDraft','pantryFilter','pantryQuery','recipeDraft','recipeEditing','recipeSelected','recipeQuery','recipeCategory','recipeCategoryList','recipeFavorites','recipeServings','recipeBaseOverride','recipeChecked','recipeCooking','recipeCookStep','importImages','importProgress','importResume','recipeItems','recipeTotal','recipePage','recipeDetail','recipePictures','importReport','importStatus','mealWeek','mealRows','mealEvents','mealDraft','mealQuery','mealRecipes','mealRecipePage','mealRecipeTotal','mealError','mealExternalError','mealPickerOpen','roomFilter','catalogRoom','catalogQuery','catalogStatus','catalogPriority','catalogProject','focusFilter','myTaskFilter','searchQuery','searchKind','openChecklists','templateRoom','ingredientReport','maintenanceDraft','maintenanceCompletion','maintenanceHistory','maintenanceFilter','maintenanceRoom','backupScope','backupPreview','backupSession','backupProgress','backupResume','backupBytes','importBytes','dashboardLayout','dashboardDraft','dashboardLoaded','dashboardInitialized','dashboardError','areaCatalog','areaEntities','areaError','areaLoaded','settingOpen','customPageId'])next[k]=old[k];}
            this.uiLang=lang;this.detachI18n?.();this.detachI18n=null;
            if(lang!=='de'&&lang!=='en'){const epoch=this.loadEpoch;loadDictionary(lang,'0.91.0-beta.11').then(dict=>{if(this.innerPanel===next&&this.loadEpoch===epoch&&next.shadowRoot)this.detachI18n=attachTranslator(next.shadowRoot,dict)}).catch(()=>{});}
            this.innerPanel=next; next.hass=h; this.syncHaChrome();
            this.replaceChildren(next);if(next.data?.access)next.accessPoll();if(next.accessGate)next.accessGateRefresh();if(next.tab==='search'&&!next.demoActive)next.scheduleGlobalSearch();if(next.tab==='rewards'&&!next.demoActive&&next.data)next.rewardLoad();
        }else this.innerPanel.hass=h;
    }
    get hass(){return this._hass;}
    connectedCallback(){this.style.display='block';this.style.inlineSize='100%';this.style.maxInlineSize='100%';this.style.minInlineSize='0';if(this._hass)this.hass=this._hass;}
}
if(!customElements.get('haushalt-planer-panel-v049'))customElements.define('haushalt-planer-panel-v049',HouseholdHost);
