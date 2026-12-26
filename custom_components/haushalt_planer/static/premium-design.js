import {RULES_CSS,SETTINGS_CSS} from './design-rules.js?v=0.91.0-beta.11';
/* Unslop-inspired design audit: Damir Sokolovsky (@heydamir), CC BY 4.0,
   https://heydamir.design/unslop — adapted to Alltagshub, 0.47 series.
   Existing routes, palette values, permission checks and native controls are retained. */
export const UNSLOP_CSS = `
/* 0.47.0 — spacing, neutral chrome, legible type; keep all existing palette definitions. */
:host{--radius-control:8px;--radius-field:8px;--radius-card:16px;--radius-card-mobile:12px;--premium-card-radius:16px;--premium-card-gap:16px;--premium-elevation:none;--premium-duration:140ms;--ah-density:16px;--ah-label:13px;--ah-icon:18px}
:host main h2,:host main h3,:host header .brand h1{font-weight:600;letter-spacing:normal}
:host main h2{line-height:1.3}
:host main h3,:host main strong{line-height:1.4}
:host main .eyebrow:not(_),:host main :is(.workspace-summary-metrics small){text-transform:none;letter-spacing:normal;font-weight:500;font-size:12px}
:host main :is(.metrics b),:host main :is(.private-metric strong),:host main .reward-balance:not(_),:host main .portion-number:not(_),:host main .meal-portion-label:not(_){font-variant-numeric:tabular-nums;letter-spacing:normal;font-weight:600}
:host main .pageintro{background:var(--surface);border-radius:16px;box-shadow:none;padding:16px 20px;margin-block-end:16px}
:host main .pageintro h2{font-weight:600;letter-spacing:normal}
:host main .dashboard-card,:host main .person-editor-card,:host main .task-editor-card,:host main .meal-day{box-shadow:none;border-radius:16px}
:host main button:not(._._):not(.recipe-open-row),:host main input:not([type=checkbox]):not([type=radio]):not(.recipe-open-row),:host main select:not(._._):not(.recipe-open-row),:host main textarea:not(._._):not(.recipe-open-row){font-family:inherit}
:host main button.active{box-shadow:none}
:host main button:focus-visible,:host main input:focus-visible,:host main select:focus-visible,:host main textarea:focus-visible,:host main summary:focus-visible{outline:3px solid var(--premium-focus);outline-offset:3px}
@media(max-width:600px){:host main .pageintro{padding:12px 16px;border-radius:12px}}
/* 0.47.1 — Today: household progress as the visual anchor */

:host main .experience-today-grid[data-card-count],:host main .experience-today-grid>.today-summary-column,:host main .experience-today-grid>.today-primary,:host main .experience-today-grid>.today-secondary{gap:16px}
:host main .experience-today-grid .workspace-greeting,:host main .experience-today-grid .workspace-family,:host main .experience-today-grid .experience-today-tasks,:host main .experience-today-grid .experience-today-quick,:host main .experience-today-grid .experience-agenda,:host main .experience-today-grid .intelligent-today{padding:16px;border-radius:16px;gap:12px}
:host main .workspace-greeting h2{font-weight:600;letter-spacing:normal}
:host main .workspace-greeting-date{font-size:13px}
:host main .workspace-card-heading{gap:8px}
:host main .workspace-card-heading h3{font-size:15px;font-weight:600}
:host main .workspace-icon{width:24px;height:24px;background:transparent;color:var(--muted);border-radius:0}
:host main .workspace-icon svg{width:18px;height:18px}
:host main .workspace-summary-metrics{gap:8px;margin-top:8px}
:host main .workspace-summary-metrics>div{gap:4px}
:host main .workspace-summary-metrics strong{font-size:24px;font-weight:600;letter-spacing:normal;font-variant-numeric:tabular-nums}
:host main .experience-today-counts{gap:0}
:host main .experience-today-counts>div,:host main .experience-today-counts>div+div{background:transparent!important;border-radius:0;padding:8px!important}
:host main .experience-today-counts>div+div{border-inline-start:1px solid var(--line)}
:host main .experience-today-counts>div[data-metric=done]{background:transparent!important;color:var(--ink)}
:host main .experience-today-counts strong{font-weight:600;letter-spacing:normal;font-variant-numeric:tabular-nums}
:host main .premium-metric-icon{display:none}
:host main .workspace-dial{width:144px;height:144px}
:host main .workspace-dial-copy strong{font-weight:600;letter-spacing:normal;font-variant-numeric:tabular-nums}
:host main .experience-today-grid .head button,:host main .workspace-card-heading button{border-radius:8px;background:transparent}
:host main .experience-today-quick .experience-quick button{min-height:56px;padding:8px;display:flex;align-items:center;justify-content:flex-start;gap:8px;border:1px solid var(--line);border-radius:8px;background:var(--surface);font-weight:500}
:host main .experience-today-quick .experience-quick button:first-child{background:var(--surface)}
:host main .experience-today-quick .experience-quick .workspace-icon{width:20px;height:20px;background:none}
:host main :is(.experience-next>div),:host main .experience-agenda-row:not(_),:host main .workspace-family-row:not(_){padding-block:8px;gap:8px}
:host main .workspace-row-copy{gap:4px}
:host main .workspace-week-strip>div{gap:4px}
@media(max-width:600px){:host main .experience-today-grid .workspace-greeting,:host main .experience-today-grid .workspace-family,:host main .experience-today-grid .experience-today-tasks,:host main .experience-today-grid .experience-today-quick,:host main .experience-today-grid .experience-agenda,:host main .experience-today-grid .intelligent-today{padding:12px;border-radius:12px}}

/* 0.47.2 — chores and household: coherent rows, states, editors */

:host main .week-grid,:host main .dashboard-grid,:host main .catalog-filters{gap:16px}
:host main .day-card{padding:16px;box-shadow:none;border-radius:16px}
:host main .day-heading{gap:8px;margin-block-end:8px}
:host main .task,:host main .catalog-row{min-width:0;padding-block:8px;gap:8px;border-color:var(--line)}
:host main .tasktext,:host main .catalog-main{min-width:0;overflow-wrap:anywhere}
:host main :is(.tasktext strong),:host main :is(.catalog-main strong),:host main :is(.taskcheck strong){font-weight:600;letter-spacing:normal}
:host main label.taskcheck{min-height:44px;gap:8px}
:host main label.taskcheck input{accent-color:var(--accent)}
:host main .task-badges{display:flex;flex-wrap:wrap;gap:8px;margin-block:10px 8px;line-height:1.35}
:host main .task-badges .task-priority,:host main .task-badges .room-tag,:host main .task-badges .project-tag{font-size:12px;font-weight:500;background:transparent;border:1px solid var(--line);border-radius:4px;padding:2px 6px}
:host main .task-badges .priority-high{color:var(--danger)}
:host main .task-editor-card{gap:16px;padding:16px}
:host main .task-editor-card .fields{gap:12px}
:host main .task-checklist{box-shadow:none}
:host main :is(.task-options,.focused-row-actions)>summary{background:transparent;box-shadow:none}
@media(max-width:600px){:host main .day-card,:host main .task-editor-card{padding:12px;border-radius:12px}:host main .week-grid,:host main .dashboard-grid,:host main .catalog-filters{gap:12px}}

/* 0.47.3 — shopping, pantry and inventory: consistent list density */

:host main.kitchen-shopping-page .shopping-workspace,:host main.kitchen-shopping-page .shopping-workspace-main,:host main.kitchen-shopping-page .shopping-list-content{gap:12px}
:host main.kitchen-shopping-page .shopping-quick{padding:16px;gap:8px;border-radius:16px;box-shadow:none}
:host main.kitchen-shopping-page .shopping-quick .grocery-autocomplete{margin-block:4px 8px;box-shadow:0 4px 12px var(--shadow)}
:host main.kitchen-shopping-page .shopping-quick .grocery-autocomplete>button.grocery-option{padding:8px 12px;gap:4px}
:host main.kitchen-shopping-page .shopping-group-stack{border-radius:12px;padding-inline:12px}
:host main.kitchen-shopping-page .shopping-category-group>.head{padding:12px 0 4px}
:host main.kitchen-shopping-page .shopping-category-group>.shopping-row{padding-block:4px;gap:4px}
:host main.kitchen-shopping-page .shopping-category-group .taskcheck{gap:8px}
:host main.kitchen-shopping-page .shopping-item-quantity{font-variant-numeric:tabular-nums}
:host main .pantry-workspace{gap:16px}
:host main .pantry-inventory{padding:16px;border-radius:16px;box-shadow:none}
:host main .pantry-core-fields,:host main .pantry-advanced-fields,:host main .pantry-search-toolbar{gap:12px}
:host main .pantry-row{min-width:0;gap:8px;padding-block:8px;border-color:var(--line)}
:host main .pantry-history,:host main .pantry-advanced{border-color:var(--line);box-shadow:none}
:host main .pantry-actions button{min-height:44px}
@container kitchen-page (max-width:600px){:host main.kitchen-shopping-page .shopping-quick{padding:12px;border-radius:12px}:host main.kitchen-shopping-page .shopping-workspace,:host main.kitchen-shopping-page .shopping-workspace-main,:host main.kitchen-shopping-page .shopping-list-content{gap:8px}:host main .pantry-inventory{padding:12px}}

/* 0.47.4 — recipes and meal planning: content over chrome */

:host main .recipe-library-actions,:host main .recipe-filterbar,:host main .recipe-toolbar-actions,:host main .recipe-quick-actions{gap:8px}
:host main .recipe-row{border-color:var(--line);box-shadow:none}
:host main .recipe-row-copy strong{font-weight:600;letter-spacing:normal}
:host main .recipe-thumb{border-radius:8px}
:host main .recipe-hero{border-radius:16px;box-shadow:none}
:host main .recipe-hero-body{gap:12px}
:host main .recipe-tags,:host main .recipe-meta,:host main .recipe-row-categories{gap:4px}
:host main .recipe-portion-box{padding:12px;border-radius:12px;background:var(--surface)}
:host main .recipe-step-list{line-height:1.55}
:host main .recipe-ingredients,:host main .recipe-preparation{min-width:0;overflow-wrap:anywhere}
:host main .meal-workspace{gap:16px}
:host main .meal-grid{gap:12px}
:host main .meal-day{padding:12px;gap:8px;border-radius:12px}
:host main .meal-entry{border-radius:8px;box-shadow:none}
:host main .meal-today{box-shadow:none;border-color:var(--accent)}
:host main .meal-editor-fields,:host main .meal-editor-actions,:host main .meal-picker,:host main .meal-diner-list{gap:12px}
:host main .meal-editor{box-shadow:none;border-radius:16px}
:host main .meal-note-field{min-width:0}
:host main .week-meal-picture{border-radius:8px}

/* 0.47.5 — calendar, people and family: readable days and grouped records */

:host main .calendar{box-shadow:none;border-radius:16px;border-top-width:1px}
:host main .calendar-top,:host main .calendar-header,:host main .calendar-controls,:host main .family-calendar-controls,:host main .week-controls{gap:8px}
:host main .calendar-strip{gap:4px}
:host main .calendar-date{border-radius:8px;box-shadow:none}
:host main .calendar-date b,:host main .calendar-date strong{font-variant-numeric:tabular-nums;letter-spacing:normal}
:host main .calendar-date.chosen{background:var(--accent);color:var(--onaccent)}
:host main .calendar-group-card{padding:12px;border:1px solid var(--line);border-radius:12px;box-shadow:none}
:host main .calendar-event,:host main .calendar-event-list-row,:host main .family-calendar-row,:host main .experience-family-event{gap:12px;padding-block:12px;min-width:0;border-color:var(--line);border-inline-start:0!important;border-left:0!important;box-shadow:none!important}
:host main .calendar-event::before,:host main .calendar-event-list-row::before,:host main .family-calendar-row::before,:host main .experience-family-event::before{content:none!important;display:none!important}
:host main .calendar-event-list-group{display:grid;gap:12px}
:host main :is(.daily-appointments,.calendar-event-list-group) .calendar-event,:host main :is(.daily-appointments,.calendar-event-list-group) .calendar-event-list-row{margin-block:4px;padding-inline:12px}
:host main :is(.calendar-event,.calendar-event-list-row) strong{line-height:1.45}
:host main :is(.calendar-event,.calendar-event-list-row) small{line-height:1.5;margin-block-start:4px}
:host main .person-editor-card{padding:16px;gap:12px}
:host main .person-card-heading{gap:8px;padding-block-end:12px}
:host main .person-card-body,:host main .family-life-fields,:host main .family-progress-grid,:host main .experience-profile-list{gap:12px}
:host main .family-life-section,:host main .experience-family-overview{padding:12px;border-radius:12px;box-shadow:none}
:host main .family-life-day,:host main .family-trip-card{padding:12px;border-radius:8px;background:var(--soft)}
:host main .family-pack-row{padding-block:8px}
@media(max-width:600px){:host main .person-editor-card{padding:12px}:host main .calendar{padding:12px;border-radius:12px}}

/* 0.47.6 — child dashboard and rewards: deliberate age-appropriate character */

:host main.child-dashboard .child-hero,:host main.child-dashboard .child-week-card,:host main.child-dashboard .child-task-card,:host main.child-dashboard .child-shopping{box-shadow:none;border-radius:16px}
:host main.child-dashboard .child-greeting{gap:12px}
:host main.child-dashboard .child-greeting h2{margin-block-end:4px;line-height:1.25}
:host main.child-dashboard .child-progress strong,:host main.child-dashboard .child-week-card>strong{font-variant-numeric:tabular-nums;font-weight:600;letter-spacing:normal}
:host main.child-dashboard .child-task-card{padding:12px;gap:8px}
:host main.child-dashboard[data-child-dashboard="teen"] .child-task-card,:host main.child-dashboard[data-child-dashboard="teen"] .child-hero{border-radius:12px;background:var(--surface)}
:host main .child-reward-panel{padding:12px;border-radius:12px;box-shadow:none}
:host main .child-reward-body,:host main .child-reward-fields,:host main .reward-editor-actions,:host main .reward-actions,:host main .reward-example-options{gap:8px}
:host main .challenge-grid{gap:12px}
:host main .challenge-profile,:host main .challenge-goal,:host main .reward-editor,:host main .reward-summary{border-radius:12px;box-shadow:none}
:host main .reward-balance{font-weight:600;letter-spacing:normal}
:host main .reward-affordability,:host main .challenge-analysis{gap:8px}

/* 0.47.7 — finance, maintenance, projects and statistics: numbers and states first */

:host main .private-metrics{gap:8px}
:host main .private-metric{padding:12px;border-radius:12px;background:var(--surface);box-shadow:none}
:host main :is(.private-metric strong),:host main .private-amount:not(_){font-variant-numeric:tabular-nums;letter-spacing:normal;font-weight:600}
:host main .private-row{gap:8px;padding-block:8px;min-width:0;border-color:var(--line)}
:host main .private-row-main{min-width:0;overflow-wrap:anywhere}
:host main .private-actions,:host main .private-row-actions,:host main .private-filter,:host main .private-form{gap:8px}
:host main .private-chart-row{gap:8px;min-width:0}
:host main .private-chart-track{border-radius:4px;background:var(--soft)}
:host main .private-chart-fill{border-radius:4px;box-shadow:none}
:host main .maintenance-row{padding:12px;gap:8px;border-color:var(--line);border-radius:12px;box-shadow:none}
:host main .maintenance-actions,:host main .maintenance-log,:host main .project-items{gap:8px}
:host main .project-grid{gap:12px}
:host main .project-card{padding:16px;border-radius:16px;box-shadow:none}
:host main .project-item{padding-block:8px;gap:8px;min-width:0}
:host main .project-state{font-weight:500;letter-spacing:normal}
:host main .stat-person{padding-block:12px;border-color:var(--line)}
:host main .stat-person .head{margin-block-end:8px}
@media(max-width:600px){:host main .project-card{padding:12px;border-radius:12px}}

/* 0.47.8 — AI, integrations and setup: quiet explanation and clear actions */

:host main .alltagshub-ai{border-radius:12px;border-color:var(--line);box-shadow:none}
:host main .ai-controls,:host main .ai-result,:host main .ai-local-recipes,:host main .ai-food-profiles,:host main .ai-plan-constraints{gap:12px}
:host main .ai-result{background:var(--surface)}
:host main .ai-context-trigger{border-radius:8px;min-height:44px}
:host main .ai-setup-steps{gap:8px}
:host main .settings-security,:host main .settings-integration,:host main .collection-settings,:host main .appearance-panel{border-radius:12px;box-shadow:none;padding:16px}
:host main .settings-integration-actions,:host main .settings-password-actions,:host main .collection-actions,:host main .settings-notification-grid,:host main .settings-room-grid{gap:12px}
:host main .settings-status,:host main .platform-status,:host main .collection-state{font-size:12px;letter-spacing:normal;font-weight:500;border-radius:4px}
:host main .settings-group{border-radius:12px;box-shadow:none}
:host main .settings-group>summary{min-height:44px;gap:8px}
:host main .settings-content{padding-block:12px;gap:12px}
:host main .settings-category{letter-spacing:normal;text-transform:none;font-weight:600}
:host main .setup-progress{border-radius:12px;box-shadow:none;padding:16px}
:host main .setup-steps,:host main .setup-choices,:host main .setup-presets{gap:8px}
:host main .setup-steps button{min-height:44px;border-radius:8px}
:host main .setup-demo{box-shadow:none;border-radius:12px}
@media(max-width:600px){:host main .settings-security,:host main .settings-integration,:host main .collection-settings,:host main .appearance-panel,:host main .setup-progress{padding:12px}}

/* 0.47.20 — Today focus, icon-only navigation and calendar setup */
:host main .today-more-details{background:var(--surface);border:1px solid var(--line);border-radius:16px;padding:8px 16px;margin-block:16px}
:host main .today-more-details>summary{min-height:44px;font-weight:600;cursor:pointer}
:host main .today-more-details[open]{padding-bottom:16px}
:host main .today-more-details>h3{margin:16px 0 8px}
:host main .workspace-family .family-plan-shortcut{border:0;border-top:1px solid var(--line);border-radius:0;padding:12px 0 0;background:none;margin:0}
:host main .workspace-family .family-plan-shortcut button{font-size:13px;width:100%}
:host main .workspace-family .family-plan-shortcut small{font-size:12px}
:host main .dashboard-calendar-setup{display:grid;gap:12px;min-width:0;padding:12px 0 0;border-top:1px solid var(--line)}
:host main .dashboard-calendar-options{display:grid;gap:4px;max-height:240px;overflow:auto;overscroll-behavior:contain}
:host main .dashboard-calendar-options label{display:flex;align-items:center;gap:12px;min-height:44px;margin:0;overflow-wrap:anywhere}
:host main .dashboard-calendar-options input[type=checkbox]{width:20px;height:20px;flex:0 0 20px;margin:0}
:host main .dashboard-calendar-actions{display:flex;flex-wrap:wrap;gap:8px}
:host main .dashboard-calendar-actions button{flex:1 1 120px;min-height:44px}
:host main .calendar-setup-edit{font-size:12px;min-height:44px;align-self:start}
:host main .experience-today-calendar .regional-holidays{border:0;border-top:1px solid var(--line);border-radius:0;background:none;padding:12px 0 0;margin:0;box-shadow:none}
:host main .experience-today-calendar .regional-holidays h2{font-size:14px}
:host main .experience-today-calendar .regional-holidays a{font-size:11px;color:var(--muted)}
@container ah-workspace (min-width:1100px){
 :host(:not([data-mobile-layout])) main.workspace-main[data-sidebar-compact=true]{padding-inline-start:88px}
 :host(:not([data-mobile-layout])) main[data-sidebar-compact=true] .workspace-sidebar{width:64px;padding:12px 8px}
 :host(:not([data-mobile-layout])) main[data-sidebar-compact=true] .workspace-sidebar button{justify-content:center;min-width:44px;padding:8px;gap:0}
 :host(:not([data-mobile-layout])) main[data-sidebar-compact=true] .workspace-sidebar button>span,:host(:not([data-mobile-layout])) main[data-sidebar-compact=true] .workspace-sidebar-label,:host(:not([data-mobile-layout])) main[data-sidebar-compact=true] .workspace-sidebar-user>span:last-child,:host(:not([data-mobile-layout])) main[data-sidebar-compact=true] .workspace-sidebar details>summary>span{display:none}
 :host(:not([data-mobile-layout])) main[data-sidebar-compact=true] .workspace-sidebar details>summary{justify-content:center;padding:8px}
 :host(:not([data-mobile-layout])) main[data-sidebar-compact=true] .workspace-sidebar-user{justify-content:center;padding:8px 0}
 :host(:not([data-mobile-layout])) .workspace-sidebar .sidebar-compact-toggle{border-bottom:1px solid var(--line);border-radius:0;margin-bottom:8px;font-size:12px}
}
/* 0.47.9 — navigation, responsive density, focus and motion */

:host header:not(.access-header){gap:12px;padding-block:8px;box-shadow:none}
:host header .brand h1{font-size:20px;letter-spacing:normal;font-weight:600}
:host header .brand small{letter-spacing:normal;font-size:12px}
:host header button.quick-create{border-radius:8px}
:host nav.group-nav{gap:4px;margin-block-end:16px}
:host nav.group-nav :is(.nav-group>summary),:host nav.group-nav .nav-single:not(_){font-weight:500;letter-spacing:normal}
:host nav.group-nav :is(.nav-group>summary,.nav-single) .nav-icon{width:18px;height:18px;flex-shrink:0}
:host .workspace-sidebar-label{font-size:12px!important;font-weight:500;letter-spacing:normal;text-transform:none;margin:16px 8px 4px}
:host .workspace-sidebar button{gap:8px;padding:8px;min-height:44px;border-radius:8px}
:host .workspace-sidebar button svg{width:18px;height:18px;flex-basis:18px}
:host .workspace-sidebar button[aria-current=page]{font-weight:600}
:host .workspace-sidebar-user{gap:8px;padding:8px;margin-top:12px}
:host .mobile-dock button[aria-current=page]{border-radius:8px}
:host .mobile-more-list button{gap:8px}
:host .mobile-more-panel{border-radius:16px}
:host .workspace-header-theme{border-radius:8px}
:host main .dashboard-card,:host main .meal-day,:host main .project-card,:host main .person-editor-card,:host main .task-editor-card{transition:none}
@media(prefers-reduced-motion:reduce){:host button,:host input,:host select,:host textarea,:host summary{transition:none!important;animation:none!important}}

/* END UNSLOP STAGES */
`;
/* Original Alltagshub Designstudio surface and layout. */
/* 0.48 — tile language for Home Assistant households: attention first, tinted round icons,
   hairlines instead of shadows, pill actions, calm 4px grid. Own implementation, palettes unchanged. */
export const TILE_CSS = `
:host{--tile-radius:20px;--tile-radius-inner:14px;--tile-hairline:color-mix(in srgb,var(--line) 80%,transparent);--tile-bubble:36px;--tile-pill:999px}
:host main :is(.pageintro,.experience-today-grid :is(.workspace-greeting,.workspace-family,.experience-today-tasks,.experience-today-quick,.experience-agenda),.today-card-settings,.dashboard-card,.meal-day,.shopping-workspace-side>section){border:1px solid var(--tile-hairline);box-shadow:none}
:host main .experience-today-grid .workspace-greeting,:host main .experience-today-grid .workspace-family,:host main .experience-today-grid .experience-today-tasks,:host main .experience-today-grid .experience-today-quick,:host main .experience-today-grid .experience-agenda{border-radius:var(--tile-radius)}
:host main .workspace-card-heading .workspace-icon,:host main .experience-today .head>h3 .workspace-icon{width:var(--tile-bubble);height:var(--tile-bubble);min-width:var(--tile-bubble);display:inline-grid;place-items:center;border-radius:50%;background:var(--accent-soft);color:var(--accent)}
:host main .workspace-card-heading .workspace-icon svg{width:18px;height:18px}
:host main .workspace-card-heading>button,:host main .experience-today .head>button{border-radius:var(--tile-pill)}
/* Attention first: shown only while something needs a look. */
:host main .today-attention{min-width:0;margin-block:0 16px}
:host main .today-attention .intelligent-today{display:flex;flex-wrap:wrap;gap:8px;padding:0;margin:0;background:transparent;border:0;box-shadow:none}
:host main .today-attention .intelligent-today>h3{flex:1 1 100%;margin:0 4px;font-size:13px;font-weight:600;color:var(--muted)}
:host main .today-attention .intelligent-row{flex:1 1 100%;display:flex;align-items:center;justify-content:space-between;gap:12px;min-width:0;min-height:64px;padding:12px 12px 12px 16px;border:1px solid var(--tile-hairline);border-radius:var(--tile-radius-inner);background:var(--surface)}
:host main .today-attention .intelligent-row::before{content:"";flex:0 0 10px;width:10px;height:10px;border-radius:50%;background:var(--accent)}
:host main .today-attention .intelligent-row strong{flex:1 1 auto;min-width:0;overflow-wrap:anywhere;font-size:14px;font-weight:600}
:host main .today-attention .intelligent-row button{flex:none;min-height:44px;padding-inline:16px;border-radius:var(--tile-pill);background:var(--accent-soft);color:var(--ink);border:0;white-space:normal;max-width:50%}
/* Quick add as tiles with round icons. */
:host main .experience-today-quick .experience-quick{gap:8px}
:host main .experience-today-quick .experience-quick button{min-height:64px;padding:12px;gap:12px;border:0;border-radius:var(--tile-radius-inner);background:var(--soft);color:var(--ink);font-weight:600}
:host main .experience-today-quick .experience-quick button:first-child{background:var(--soft)}
:host main .experience-today-quick .experience-quick .workspace-icon{width:var(--tile-bubble);height:var(--tile-bubble);min-width:var(--tile-bubble);display:inline-grid;place-items:center;border-radius:50%;background:var(--surface);color:var(--accent)}
:host main .experience-today-quick .experience-quick .workspace-icon svg{width:18px;height:18px}
:host main .experience-today-quick .experience-quick button:hover{background:var(--accent-soft)}
/* Status numbers as tiles. */
:host main .experience-today-counts{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px!important}
:host main .experience-today-counts>div,:host main .experience-today-counts>div+div{background:var(--soft)!important;border:0!important;border-radius:var(--tile-radius-inner)!important;padding:12px!important}
:host main .experience-today-counts>div[data-metric=done]{background:var(--soft)!important}
:host main .experience-today-counts>div[data-metric=overdue][data-positive=true]{background:color-mix(in srgb,var(--danger,#b3261e) 12%,var(--surface))!important}
/* Meals: round plate icon, featured dish as a tile. */
:host main .today-meal-card{border-radius:var(--tile-radius-inner);background:var(--soft);padding:12px;gap:12px;align-items:center}
:host main .today-meal-picture{border-radius:50%;width:48px;height:48px;min-width:48px;aspect-ratio:1;display:grid;place-items:center;background:var(--surface)}
:host main .experience-today-meals :is(.today-meal-actions button),:host main .experience-today-meals .today-meal-ingredient:not(_){min-height:44px;padding-inline:16px;border-radius:var(--tile-pill);background:var(--surface);border:1px solid var(--tile-hairline)}
:host main .today-meal-external .today-meal-copy>small{color:var(--accent);font-weight:600}
/* Calendar days, chips and secondary actions as pills. */
:host main .workspace-week-strip>div{border-radius:var(--tile-radius-inner)}
:host main :is(.week-controls,.experience-quick.family-quick-actions,.dashboard-calendar-actions) button{border-radius:var(--tile-pill)}
:host main .experience-wall-tile{border-radius:var(--tile-radius);border:1px solid var(--tile-hairline);box-shadow:none}
/* Navigation: the open area gets a tinted pill and an accent icon. */
:host main .workspace-sidebar button{border-radius:12px}
:host main .workspace-sidebar button[aria-current=page]{background:var(--accent-soft);color:var(--ink)}
:host main .workspace-sidebar button[aria-current=page] svg{color:var(--accent)}
@media(max-width:600px){
 :host main .today-attention .intelligent-row button{max-width:60%}
 :host main .experience-today-grid .workspace-greeting,:host main .experience-today-grid .workspace-family,:host main .experience-today-grid .experience-today-tasks,:host main .experience-today-grid .experience-today-quick,:host main .experience-today-grid .experience-agenda{border-radius:16px}
}
@media (forced-colors:active){:host main .today-attention .intelligent-row::before{background:CanvasText}}

/* 0.60.0 — the tile language on every page. */
/* Large titles on the canvas instead of a header card. */
:host main .pageintro{background:transparent!important;border:0!important;box-shadow:none!important;padding:8px 4px 4px!important;margin-block-end:12px}
:host main .pageintro .eyebrow{display:none}
:host main .pageintro h2{font-size:30px;line-height:1.15;font-weight:700;letter-spacing:-.01em;margin:0}
:host main .pageintro p,:host main .pageintro small{color:var(--muted)}
:host main .pageintro p{font-size:15px;margin-block:4px 0}
/* Filters as pills; on phones they share one row instead of three. */
:host main input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=color]):not([type=file]),:host main select:not(._._._._._),:host main textarea:not(._._._._._){border-radius:12px}
:host main :is(.pageintro,.catalog-filters,.org-notification-filter,.search-controls,.recipe-category-filter,.recipe-filterbar) select{border-radius:var(--tile-pill);background-color:var(--soft)!important;border:1px solid transparent!important;min-height:44px;padding-inline-start:16px;font-weight:600}
:host main .pageintro:has(>select){display:flex;flex-wrap:wrap;align-items:center;gap:8px}
:host main .pageintro:has(>select)>:not(select){flex:1 1 100%}
:host main .pageintro:has(>select)>select{flex:1 1 140px;min-width:0;width:auto;max-width:100%;text-overflow:ellipsis}
/* Actions as pills: soft secondary, accent primary. */
:host main :is(.pageintro,.head,.org-actions,.pantry-actions,.task-workspace-actions,.week-controls,.calendar-header,.calendar-foot,.info-panel,.household-advice-actions,.kitchen-actions,.recipe-library-actions,.experience-journey,.settings-integration-actions,.settings-password-actions,.savebar,.module-empty,.shopping-workflow-toolbar,.shopping-add-line,.experience-shopping-tools,.template-picker,.meal-editor-actions,.kitchen-followup)>button,:host main .experience-journey button,:host main .kitchen-followup button{border-radius:var(--tile-pill);padding-inline:16px}
:host main :is(.pageintro,.head,.org-actions,.pantry-actions,.task-workspace-actions,.calendar-header,.calendar-foot,.info-panel,.household-advice-actions,.kitchen-actions,.experience-journey,.settings-integration-actions,.settings-password-actions,.module-empty,.shopping-workflow-toolbar,.experience-shopping-tools,.template-picker,.kitchen-followup)>button:not(.active):not(.primary):not(.danger):not([disabled]),:host main :is(.experience-journey,.kitchen-followup) button:not(.active){background:var(--soft);border-color:transparent;color:var(--ink)}
:host main button:is(.danger,[data-action$="delete"]):not(.active){color:var(--danger,#b3261e)}
@supports (hyphenate-limit-chars:auto){:host main button,:host main summary{hyphens:auto;hyphenate-limit-chars:6 3 3}}
/* Row actions sit side by side instead of stacking. */
:host main .catalog-row:has(>.pantry-actions){flex-wrap:wrap;align-items:flex-start}
:host main .catalog-row:has(>.pantry-actions)>.catalog-main{flex:1 1 220px;min-width:0}
:host main .pantry-actions{flex:0 1 auto;flex-direction:row;flex-wrap:wrap;justify-content:flex-end;max-width:100%;gap:6px}
:host main .pantry-actions button{flex:0 1 auto;font-size:13px;padding-inline:12px}
:host main .org-actions{gap:8px}
:host main .org-actions{display:flex;flex-wrap:wrap}
:host main .org-actions>button{flex:0 1 auto!important;width:auto!important;min-width:0;border-radius:var(--tile-pill)!important;padding-inline:16px}
:host main .org-actions>button:not(.active):not(.danger):not([data-action$=delete]){background:var(--soft)!important;border-color:transparent!important}
:host main .pageintro select{background-color:var(--surface)!important;border-color:var(--tile-hairline)!important}
:host main .org-related button:not(.active):not(.primary):not([disabled]){background:var(--soft);border-color:transparent;color:var(--ink);border-radius:var(--tile-pill);padding-inline:16px}
:host main .pageintro button:not(.active):not(.primary):not([disabled]){background:var(--surface);border:1px solid var(--tile-hairline);border-color:transparent;color:var(--ink);border-radius:var(--tile-pill);padding-inline:16px}
:host main button:not(:is(.setup-steps button,.appearance-choice,.recipe-open-row,.experience-wall-tile,.today-meal-card,.calendar-strip button,.experience-quick button,.workspace-sidebar button,.segmented button,.catalog-row,.meal-entry button,[role=tab],[role=switch])){border-radius:var(--tile-pill)}
:host main .pageintro button:not(.active):not(.primary):not([disabled]),:host main .pageintro .head button:not(.active):not([disabled]){background:var(--surface)!important;border:1px solid var(--line)!important;color:var(--ink)}
/* Segmented controls as pills. */
:host main .appearance-modes button{border-radius:var(--tile-pill)}
:host main .segmented{border:0;border-radius:var(--tile-radius-inner);padding:4px;gap:4px}
:host main .segmented button{border-radius:var(--tile-pill)}
:host main .segmented button.active{background:var(--surface);border-color:transparent;box-shadow:0 1px 2px color-mix(in srgb,var(--ink) 12%,transparent)}
/* Switches show their state through the accent track. */
:host :is(main,dialog) label.setting-switch:not(.day):not(.recipe-favorite-filter)>input[type=checkbox][role=switch]:checked{background:var(--accent);border-color:var(--accent)}
:host :is(main,dialog) label.setting-switch:not(.day):not(.recipe-favorite-filter)>input[type=checkbox][role=switch]:checked::after{background:var(--onaccent);border-color:transparent}
/* Empty states as calm dashed tiles with a round icon. */
:host main .module-empty{border:1.5px dashed var(--tile-hairline);border-radius:var(--tile-radius);background:transparent;padding:32px 16px}
:host main .module-empty .empty-mark{width:48px;height:48px;border-radius:50%;display:inline-grid;place-items:center;background:var(--accent-soft);color:var(--accent)}
/* Cards across modules share radius and hairline. */
:host main.workspace-main>*,:host main .kitchen-followup,:host main .experience-journey{min-width:0;max-width:100%}
:host main.workspace-main>section:not(.experience-today),:host main .organization-view>section,:host main .kitchen-followup,:host main .info-panel{border-radius:var(--tile-radius);border:1px solid var(--tile-hairline);box-shadow:none}
/* Phone tab bar floats above the content. */
:host([data-mobile-dock=on][data-mobile-layout]) .mobile-dock{border:0;border-top:1px solid var(--tile-hairline);border-radius:20px 20px 0 0;background:color-mix(in srgb,var(--surface) 90%,transparent);-webkit-backdrop-filter:saturate(1.4) blur(16px);backdrop-filter:saturate(1.4) blur(16px);box-shadow:0 -4px 20px color-mix(in srgb,var(--ink) 8%,transparent)}
:host([data-mobile-dock=on][data-mobile-layout]) .mobile-dock button{border-radius:18px}
/* 0.49 — order and rhythm. */
/* Row checkboxes sit centred in their 44 px target; text follows at a normal distance. */
:host main .workspace-row-check{display:grid;place-items:center start;width:24px;min-width:24px;min-height:44px;margin:0}
:host main .experience-agenda-row:not(._):has(>.workspace-row-check),:host main .workspace-task-row:not(._):has(>.workspace-row-check),:host main :is(.experience-today-tasks .workspace-row):has(>.workspace-row-check){display:grid;grid-template-columns:24px minmax(0,1fr) auto;column-gap:12px;align-items:center}
:host main .workspace-row-check>input{margin:0}
/* Today: the customisation panel is reached from the page header. */
:host main .today-card-settings{scroll-margin-top:72px;margin-block:0 16px}
:host main .today-card-settings:not([open]){display:none}
:host main .today-card-more{grid-column:1/-1;display:grid;gap:8px;margin-top:12px;padding-top:12px;border-top:1px solid var(--tile-hairline)}
:host main .today-card-more small{color:var(--muted)}
:host main .today-card-more{grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr))}
:host main .today-card-more>small{grid-column:1/-1}
:host main .today-layout-field{display:grid!important;grid-template-columns:minmax(0,1fr)!important;gap:6px;font-weight:600;font-size:14px}
:host main .today-layout-field select{min-height:44px;background-color:var(--soft);border:1px solid transparent}
:host main .dashboard-editor~.dashboard-grid:has(.module-empty){display:none}
/* Calendar: compact empty days, the week reads as a list. */
:host main .week-grid{align-items:start}
:host main .week-grid>.day-card.day-card-empty{padding:12px 16px!important;min-height:0!important}
:host main .week-grid>.day-card.day-card-empty>:not(.day-heading){display:none}
:host main .week-grid>.day-card.day-card-empty .day-heading h2,:host main .week-grid>.day-card.day-card-empty .day-heading h3,:host main .week-grid>.day-card.day-card-empty .day-heading strong,:host main .week-grid>.day-card.day-card-empty .day-heading b{font-size:16px;line-height:1.3}
:host main .week-grid>.day-card.day-card-empty .day-heading{margin:0}
:host main .agenda-head{margin-block:24px 8px}
:host main section.calendar+section.info-panel{margin-top:16px}
/* Meal plan: the week first, the generator folded below it. */
:host main .weekly-suggestions-disclosure{margin-top:16px;border:1px solid var(--tile-hairline);border-radius:var(--tile-radius);background:var(--surface)}
:host main .weekly-suggestions-disclosure>summary{min-height:56px;display:flex;align-items:center;gap:8px;padding:0 16px;font-weight:600;cursor:pointer}
:host main .weekly-suggestions-disclosure>section.weekly-suggestions{border:0;box-shadow:none;margin:0;border-radius:0 0 var(--tile-radius) var(--tile-radius)}
/* Demo: one line on what to try on the current page. */
:host .demo-banner .demo-hint{display:block;margin-top:2px;font-size:13px;color:var(--muted);font-weight:400}
/* Pantry: list first; on wide screens the list takes the larger column. */
@container kitchen-page (min-width:760px){:host main .pantry-workspace.pantry-list-first{grid-template-columns:minmax(0,1.5fr) minmax(280px,1fr)}}
/* Filter fields on the page canvas need their own surface. */
:host main :is(.catalog-filters,.org-notification-filter,.search-controls) select,:host main :is(.catalog-filters,.org-notification-filter,.search-controls) input{background-color:var(--surface)!important;border:1px solid var(--line)!important}
/* Consistent section headings outside cards. */
:host main .meal-workspace-title{margin-block:24px 8px;padding-inline:4px}
@media(max-width:600px){
 :host main .pageintro h2{font-size:26px}
 :host main .experience-today-grid{display:flex!important;flex-direction:column;gap:16px;grid-template-columns:none!important}
 :host main .experience-today-grid>.today-primary,:host main .experience-today-grid>.today-summary-column,:host main .experience-today-grid>.today-secondary{display:contents}
 :host main .experience-today-grid .experience-today-calendar,:host main .experience-today-grid .experience-today-tasks,:host main .experience-today-grid .experience-today-meals,:host main .experience-today-grid .experience-today-shopping,:host main .experience-today-grid .workspace-family,:host main .experience-today-grid .experience-today-quick{width:100%!important;max-width:none!important;align-self:stretch;box-sizing:border-box;margin:0}
 :host main .experience-today-grid .experience-today-calendar{order:1}
 :host main .experience-today-grid .experience-today-tasks{order:2}
 :host main .experience-today-grid .experience-today-meals{order:3}
 :host main .experience-today-grid .experience-today-shopping{order:4}
 :host main .experience-today-grid .workspace-family{order:5}
 :host main .experience-today-grid .experience-today-quick{order:6}
 :host main .experience-today-tasks .premium-today-progress{display:grid}
 :host main .dashboard-hero{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:8px}
 :host main .dashboard-hero>button{min-height:44px;padding-inline:14px;font-size:14px}
}
 /* 0.51 calendar: one calm card, dots instead of counters, holidays inline, management at the end. */
 :host main .calendar-pageintro{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:12px}
 :host main .calendar-pageintro>div:first-child{flex:1 1 100%}
 :host main .calendar-filters{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;width:100%;max-width:520px;min-width:0;padding:1px}
 :host main .calendar-filters::-webkit-scrollbar{display:none}
 :host main .calendar-filters select{width:100%!important;min-width:0!important;min-height:40px;padding:0 22px 0 10px!important;border-radius:999px;font-size:13px;font-weight:600;text-overflow:ellipsis;white-space:nowrap;overflow:hidden;background-color:var(--surface);background-position:right 6px center;border:1px solid var(--tile-hairline)}
 :host main section.calendar{padding:16px;border-radius:20px}
 :host main section.calendar .calendar-top{display:flex;flex-wrap:nowrap;align-items:center;justify-content:space-between;gap:8px}
 :host main section.calendar .calendar-top>div:first-child{min-width:0}
 :host main section.calendar .calendar-top h2{font-size:20px;line-height:1.2;margin:0}
 :host main .calendar-week-label{display:block;font-size:13px;color:var(--muted);margin-top:2px}
 :host main section.calendar .week-controls{display:flex;flex:none;gap:4px}
 :host main section.calendar .week-controls button{min-height:40px;min-width:40px;padding:0 12px;border-radius:999px;font-size:15px}
 :host main .calendar-connect{flex:none;min-height:40px;padding:0 14px;border-radius:999px;font-size:14px}
 :host main section.calendar .calendar-top:has(.calendar-connect){flex-wrap:wrap}
 :host main section.calendar .calendar-strip{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:2px;margin:14px 0 0}
 :host main section.calendar .calendar-date{display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:3px;min-height:68px;padding:8px 0 6px;border:0!important;border-radius:14px;background:transparent;box-shadow:none;color:var(--ink)}
 :host main section.calendar .calendar-date>span:first-child{font-size:11px;font-weight:600;letter-spacing:.03em;text-transform:uppercase;color:var(--muted)}
 :host main section.calendar .calendar-date b{font-size:19px;line-height:1.2;font-weight:700}
 :host main section.calendar .calendar-date.is-today{background:var(--accent-soft)}
 :host main section.calendar .calendar-date.is-today b{color:var(--accent)}
 :host main section.calendar .calendar-date.has-break:not(.chosen){background:color-mix(in srgb,#2f855a 13%,transparent)}
 :host main section.calendar .calendar-date.has-holiday:not(.chosen){background:color-mix(in srgb,#c05621 15%,transparent)}
 :host main section.calendar .calendar-date.chosen{background:var(--accent)!important;color:var(--onaccent)}
 :host main section.calendar .calendar-date.chosen span,:host main section.calendar .calendar-date.chosen b{color:var(--onaccent)!important}
 :host main section.calendar .calendar-date:not(.chosen):hover{background:var(--accent-soft)}
 :host main .date-marks{display:flex;justify-content:center;gap:3px;min-height:6px;font-size:0;line-height:0}
 :host main .date-mark{display:block;width:6px;height:6px;border-radius:50%;background:var(--accent)}
 :host main .date-mark.is-done{background:var(--muted);opacity:.45}
 :host main .date-mark.is-event{background:#4470a9}
 :host main .calendar-date.chosen .date-mark{background:var(--onaccent);opacity:1}
 :host main section.calendar .calendar-foot{display:flex;justify-content:flex-end;margin:8px 0 0;padding:0;border:0}
 :host main section.calendar .calendar-foot button{min-height:40px;padding:0 14px;border-radius:999px;font-size:14px}
 :host main section.calendar .regional-holidays{display:grid;gap:6px;margin:12px 0 0;padding:0;border:0;background:none;box-shadow:none}
 :host main .regional-holiday-row{display:flex;align-items:baseline;gap:8px;min-width:0;padding:8px 12px;border-radius:12px;font-size:14px;background:color-mix(in srgb,#2f855a 11%,transparent)}
 :host main .regional-holiday-row[data-kind=holiday]{background:color-mix(in srgb,#c05621 12%,transparent)}
 :host main .regional-holiday-row b{flex:none;font-weight:700}
 :host main .regional-holiday-row span{flex:1 1 auto;min-width:0;overflow-wrap:anywhere}
 :host main .regional-holiday-row small{flex:none;color:var(--muted);font-size:13px}
 :host main .regional-holiday-next{background:var(--soft)!important}
 :host main .calendar-status{margin:10px 0 0;font-size:13px;color:var(--muted)}
 :host main .calendar-conflicts{margin-top:10px;font-size:14px}
 :host main .calendar-conflicts>summary{min-height:40px;display:flex;align-items:center;cursor:pointer;color:var(--accent);font-weight:600}
 :host main .calendar-conflict-row{display:grid;gap:2px;padding:6px 0;border-top:1px solid var(--tile-hairline)}
 :host main .week-grid{gap:8px}
 :host main .week-grid>.day-card{padding:14px 16px;border-radius:16px}
 :host main .week-grid .day-heading{margin:0 0 10px;align-items:center}
 :host main .week-grid .day-heading>div{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 8px;min-width:0}
 :host main .week-grid .day-heading h2{font-size:17px;font-weight:700;margin:0;line-height:1.3}
 :host main .week-grid .day-heading small{font-size:14px;color:var(--muted)}
 :host main .week-grid .day-card.current-day .day-heading h2{color:var(--accent)}
 :host main .week-grid>.day-card.day-card-empty .day-heading h2,:host main .week-grid>.day-card.day-card-empty .day-heading h3,:host main .week-grid>.day-card.day-card-empty .day-heading strong,:host main .week-grid>.day-card.day-card-empty .day-heading b{font-size:15px;font-weight:600;color:var(--muted)}
 :host main .week-grid>.day-card.day-card-empty .day-heading small{font-size:13px}
 :host main .daily-appointments,:host main .daily-meals,:host main .calendar-special-days{display:grid;gap:6px;margin:0 0 8px}
 :host main .week-grid .calendar-event,:host main .week-grid .agenda-meal{display:grid;grid-template-columns:84px minmax(0,1fr);align-items:start;gap:8px;margin:0;padding:10px 12px;border:0;border-radius:12px;background:var(--soft);box-shadow:none}
 :host main .event-time{font-size:13px;font-weight:600;line-height:1.5;color:var(--muted);font-variant-numeric:tabular-nums;overflow-wrap:normal;hyphens:none;word-break:keep-all}
 :host main .event-copy{display:grid;gap:6px;min-width:0}
 :host main .event-copy strong{font-size:15px;font-weight:600;line-height:1.35;overflow-wrap:anywhere}
 :host main .event-copy small{font-size:12px;color:var(--muted)}
 :host main .calendar-special-days>div{display:flex;align-items:baseline;gap:6px;padding:7px 12px;border-radius:10px;font-size:14px;background:color-mix(in srgb,#2f855a 11%,transparent)}
 :host main .calendar-special-days>div[data-kind=holiday],:host main .calendar-special-days>div[data-kind=birthday]{background:color-mix(in srgb,#c05621 12%,transparent)}
 :host main .calendar-special-days>div[data-kind=absence]{background:var(--soft)}
 :host main .calendar-special-days b{flex:none}
 :host main .calendar-special-days span{min-width:0;overflow-wrap:anywhere}
 :host main .calendar-more{margin-top:8px;min-height:44px;border-radius:999px}
 :host main .calendar-metrics{margin-top:16px}
 :host main .calendar-manage{margin:16px 0 0;padding:0;border:0;background:none;box-shadow:none}
 :host main .calendar-manage>details{padding:0 16px;border:1px solid var(--tile-hairline);border-radius:16px;background:var(--surface)}
 :host main .calendar-manage>details[open]{padding-bottom:12px}
 :host main .calendar-manage summary{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:52px;font-weight:600;cursor:pointer;list-style:none;color:var(--ink)}
 :host main .calendar-manage summary::-webkit-details-marker{display:none}
 :host main .calendar-manage summary .count{margin-left:auto}
 :host main .calendar-manage summary>span:first-child{flex:1}
 :host main .calendar-options{display:grid}
 :host main .calendar-option{display:flex;align-items:center;gap:10px;min-height:52px;border-top:1px solid var(--tile-hairline)}
 :host main .calendar-option label{display:flex;flex:1 1 auto;align-items:center;gap:12px;min-width:0;margin:0;font-weight:500;overflow-wrap:anywhere}
 :host main .calendar-option input{flex:none;width:20px;height:20px;margin:0;accent-color:var(--accent)}
 :host main .calendar-option select{flex:none;width:auto;max-width:45%;min-height:40px;font-size:14px}
 :host main .calendar-manage .calendar-dashboard-switch{display:flex;align-items:center;justify-content:space-between;min-height:52px;margin:0;border-top:1px solid var(--tile-hairline)}
 :host main .calendar-regional-setup{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:56px;border-top:1px solid var(--tile-hairline)}
 :host main .calendar-regional-setup>div{display:grid;gap:2px;min-width:0}
 :host main .calendar-regional-setup small{color:var(--muted);font-size:13px}
 :host main .calendar-regional-setup button{flex:none;min-height:40px;border-radius:999px}
 :host main .calendar-manage [data-calendar-load]{width:100%;min-height:44px;margin-top:8px;border-radius:999px}
 :host main .regional-source{display:inline-block;margin-top:8px;font-size:12px;color:var(--muted)}
 :host main small:empty,:host main p:empty{display:none!important}
 /* 0.51 settings: one scrollable tab row, list-style switches, compact themes. */
 :host main .settings-tabs{display:flex!important;flex-wrap:wrap!important;gap:6px;grid-template-columns:none!important;padding:0;background:none;border:0}
 :host main .settings-tabs>button{flex:0 1 auto;width:auto;min-width:0;min-height:44px;padding:0 16px;border-radius:999px;font-size:14px;white-space:normal}
 :host main .settings-category{margin:20px 0 8px;font-size:13px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:var(--muted)}
 :host main .settings-content label.setting-switch>input{order:2!important;margin:0 0 0 auto!important}
 :host main .settings-content label.setting-switch>span{order:1!important}
 :host main .settings-content label.setting-switch{display:flex!important;align-items:center;justify-content:space-between;flex-direction:row!important;gap:12px;min-height:52px;margin:0;padding:0;border:0;border-top:1px solid var(--tile-hairline);background:none;font-weight:500}
 :host main .settings-content label.setting-switch>span{flex:1 1 auto;min-width:0;overflow-wrap:anywhere}
 :host main .settings-content label.setting-switch:first-of-type{border-top:0}
 :host main .module-settings>h3{margin:20px 0 4px;font-size:15px}
 :host main .module-settings-grid{display:grid!important;grid-template-columns:minmax(0,1fr)!important;gap:0!important}
 :host main .module-settings-item{padding:0!important;border:0!important;border-top:1px solid var(--tile-hairline)!important;border-radius:0!important;background:none!important;box-shadow:none!important;min-height:0!important}
 :host main .module-settings-item label.setting-switch{border-top:0}
 :host main .module-settings-item .reminders{padding:0;margin:0;border:0;background:none}
 :host main .holiday-settings{display:grid;gap:4px;padding:0;margin:0;border:0;background:none}
 :host main .holiday-settings .settings-field{display:grid;gap:6px;margin:0 0 8px;font-weight:600}
 :host main .holiday-settings label.setting-switch:first-of-type{border-top:1px solid var(--tile-hairline)}
 :host main .holiday-settings label.setting-switch:has(input:disabled){opacity:.5}
 :host main .module-calendar-settings{margin-top:16px}
 :host main .appearance-options{grid-template-columns:repeat(4,minmax(0,1fr))!important;gap:6px!important}
 :host main .appearance-choice{justify-items:center!important;text-align:center!important;padding:8px 4px!important;gap:4px!important}
 :host main .appearance-choice[aria-pressed="true"]{padding:7px 3px!important}
 :host main .appearance-samples{display:none!important}
 :host main .appearance-logo{width:30px!important;height:30px!important}
 :host main .appearance-choice span{font-size:13px}
 :host main .experience-today-calendar .experience-agenda-row{display:grid;grid-template-columns:64px minmax(0,1fr);gap:8px;align-items:start;padding:10px 12px;margin:0 0 6px;border:0;border-radius:12px;background:var(--soft)}
 :host main .experience-today-calendar .experience-agenda-row .event-copy strong{font-size:15px}
 :host main .today-calendar-more{min-height:40px;border-radius:999px;font-size:14px}
 :host main .workspace-week-strip{display:none}
 :host main .actual-button.icon-button{flex:none;display:inline-grid;place-items:center;width:40px;min-width:40px;height:40px;min-height:40px;padding:0!important;border-radius:999px;color:var(--muted);background:transparent;border:1px solid var(--tile-hairline)}
 :host main .actual-button.icon-button:hover{color:var(--accent);border-color:var(--accent)}
 :host main .meal-day .head h2{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 8px;font-size:17px;font-weight:700;margin:0}
 :host main .meal-day .head h2 small{font-size:14px;font-weight:400;color:var(--muted)}
 :host main .meal-day.meal-today .head h2{color:var(--accent)}
 :host main .meal-day.meal-day-empty{padding-block:8px!important;min-height:0!important}
 :host main .meal-day.meal-day-empty .head{margin:0}
 :host main .meal-day.meal-day-empty .head h2{font-size:15px;font-weight:600;color:var(--muted)}
 :host main .meal-day.meal-day-empty .head button{min-height:40px;min-width:40px}
 :host main .family-progress-item.is-link{display:grid;gap:4px;align-content:start;justify-items:start;text-align:left;width:100%;min-height:0;padding:14px 16px;border-radius:14px;font:inherit;color:inherit;cursor:pointer}
 :host main .family-progress-item.is-link>span{font-size:14px;font-weight:600;color:var(--muted)}
 :host main .family-progress-item.is-link>strong{font-size:24px;line-height:1.2}
 :host main .family-progress-item.is-link>progress{width:100%}

/* 0.55: page-level disclosures look like cards */
:host main.workspace-main>details.experience-disclosure{background:var(--surface);border:1px solid var(--tile-hairline,var(--line));border-radius:var(--tile-radius,20px);padding:4px 16px;margin:12px 0}
:host main.workspace-main>details.experience-disclosure[open]{padding-bottom:16px}
:host main.workspace-main>details.experience-disclosure>section{margin:0;padding:0;border:0;background:none;box-shadow:none}
/* 0.55: task filters as one segmented control */
:host main .my-task-filters{display:flex;flex-wrap:nowrap;gap:2px;padding:3px;margin:12px 0;border-radius:14px;background:var(--soft);overflow-x:auto;scrollbar-width:none}
:host main .my-task-filters::-webkit-scrollbar{display:none}
:host main .my-task-filters button{flex:1 0 auto;min-height:44px;min-width:0;margin:0;padding:0 12px;border:0;border-radius:11px;background:transparent;color:var(--muted);font-size:14px;font-weight:600;box-shadow:none;white-space:nowrap}
:host main .my-task-filters button.active,:host main .my-task-filters button[aria-pressed=true]{background:var(--surface);color:var(--ink);box-shadow:0 1px 3px color-mix(in srgb,var(--ink) 14%,transparent)}
/* 0.55: floating tab bar */
:host([data-mobile-dock=on][data-mobile-layout]) .mobile-dock{left:calc(var(--mobile-left,0px) + 12px);right:calc(var(--mobile-right,0px) + 12px);bottom:max(10px,var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px)));gap:0;padding:6px;border:1px solid var(--tile-hairline,var(--line));border-radius:28px;background:color-mix(in srgb,var(--surface) 84%,transparent);-webkit-backdrop-filter:saturate(1.6) blur(20px);backdrop-filter:saturate(1.6) blur(20px);box-shadow:0 12px 32px -10px color-mix(in srgb,var(--ink) 30%,transparent),0 1px 2px color-mix(in srgb,var(--ink) 8%,transparent)}
:host([data-mobile-dock=on][data-mobile-layout]) .mobile-dock button{min-height:54px;grid-template-rows:30px auto;gap:2px;padding:4px 0;border-radius:22px;background:transparent;color:var(--muted);font-size:11px;font-weight:600;letter-spacing:.01em}
:host([data-mobile-dock=on][data-mobile-layout]) .mobile-dock button svg{width:22px;height:22px;padding:4px 16px;box-sizing:content-box;border-radius:999px;transition:background-color .2s,color .2s}
:host([data-mobile-dock=on][data-mobile-layout]) .mobile-dock button[aria-current=page]{background:transparent;color:var(--accent);font-weight:700}
:host([data-mobile-dock=on][data-mobile-layout]) .mobile-dock button span{font-size:clamp(9.5px,2.6vw,11px);letter-spacing:-.01em;padding:0 1px}
:host([data-mobile-dock=on][data-mobile-layout]) .mobile-dock button[aria-current=page] svg{background:var(--accent-soft)}
:host([data-mobile-dock=on][data-mobile-layout]) main{padding-bottom:calc(var(--mobile-bar-height) + max(10px,var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px))) + 40px)}
:host([data-mobile-dock=on][data-mobile-layout=landscape]) .mobile-dock button{min-height:44px;padding:0}
:host([data-mobile-dock=on][data-mobile-layout=landscape]) .mobile-dock button svg{padding:3px 8px}

/* 0.55: compact task rows on phones */
:host([data-mobile-layout]) main .task .draghandle{display:none}
:host([data-mobile-layout]) main .task{gap:8px}
:host([data-mobile-layout]) main .task .claim-button{min-height:36px;padding:0 12px;border-radius:999px;font-size:13px;font-weight:600;background:var(--soft);border:0;color:var(--ink);align-self:center}
:host([data-mobile-layout]) main .task .task-options>summary{min-width:40px;min-height:40px;border:0;background:var(--soft);border-radius:999px;display:grid;place-items:center}
:host{min-height:100dvh}

:host main .recipe-import-card>summary{white-space:nowrap;hyphens:manual;-webkit-hyphens:manual}.support-block p{margin:0 0 12px;color:var(--ink)}.support-block small{display:block;margin-top:10px;color:var(--muted)}.support-actions{display:flex;flex-wrap:wrap;gap:8px}.support-action{display:inline-flex;align-items:center;min-height:44px;padding:0 16px;border:1px solid var(--line);border-radius:12px;color:var(--ink);background:var(--surface,transparent);font-weight:600;text-decoration:none}.support-action:hover{border-color:var(--accent);color:var(--accent)}:host main .metrics section,:host main .metrics section:first-child,:host main .metrics section:nth-child(2),:host main .metrics section:nth-child(3){background:var(--surface)}:host main .metrics section b,:host main .metrics section:first-child b,:host main .metrics section:nth-child(2) b{color:var(--ink)}:host main .segmented:not(:has(> :nth-child(4))) button{flex:1 1 0;min-width:0;padding-inline:8px}:host main label>input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=color]),:host main label>select:not(._._._._),:host main label>textarea:not(._._._._){margin-top:6px;margin-bottom:0}:host main :is(button,summary,a,.button){hyphens:manual;-webkit-hyphens:manual}:host main :is(.shopping-editor,section,form,details)>label:has(>:is(select,input:not([type=checkbox]):not([type=radio]),textarea))+:is(label,.fields,.module-empty){margin-top:12px}:host main .shopping-editor>.fields+:is(label,.fields){margin-top:12px}:host main :not(.module-empty)+.module-empty{margin-top:var(--space-3)}:host main .task-editor-actions{flex-wrap:wrap}:host main .task-editor-actions>button{flex:1 1 max-content}:host main .single-task-editor details>summary{font-size:15px}@media (max-width:600px){:host main .catalog-row{flex-wrap:wrap}:host main .catalog-row>.catalog-main{flex:1 1 calc(100% - 50px);min-width:0}:host main .catalog-row>.catalog-edit-action{order:3;margin-left:50px;min-height:40px}}
`;

export const PREMIUM_VISUAL_CSS = `
/* 0.41.9 approved Designstudio implementation; original CSS and native controls. */
:host{--premium-visual-version:3;--premium-canvas:var(--bg);--premium-tile:var(--soft);--premium-card-radius:17px;--premium-card-gap:15px;--premium-depth:none;background:var(--bg);container:ah-workspace / inline-size}
:host header:not(.access-header){background:var(--bg);border-bottom-color:var(--line)}
:host header .brand h1{font-size:20px;font-weight:650;letter-spacing:-.04em}
:host header button.quick-create{background:var(--accent-soft);color:var(--accent);border:0;border-radius:12px}
:host main{background:transparent}
:host nav.group-nav{background:transparent;border:0;border-bottom:1px solid var(--line);border-radius:0;box-shadow:none;padding:0;gap:4px;margin-block-end:18px}
:host nav.group-nav .nav-group>summary,:host nav.group-nav .nav-single{border-radius:8px 8px 0 0;border:0;border-bottom:2px solid transparent;background:transparent;color:var(--muted);box-shadow:none}
:host nav.group-nav .active>summary,:host nav.group-nav .nav-single.active,:host nav.group-nav details[open]>summary{background:transparent;color:var(--accent);border-bottom-color:var(--accent);font-weight:650}
:host nav.group-nav:has(.nav-group[open]) .nav-group.active:not([open])>summary,:host nav.group-nav:has(.nav-group[open]) .nav-single.active{border-bottom-color:transparent;color:var(--muted)}
:host main .pageintro{background:var(--surface);border:1px solid var(--line);border-radius:17px;box-shadow:none;padding:16px 20px;margin-block-end:16px}
:host main .pageintro h2{font-size:clamp(23px,3vw,30px);font-weight:650;letter-spacing:-.04em;line-height:1.2}
:host main .pageintro .eyebrow{font-size:10px;color:var(--muted)}
:host main>section,:host main .dashboard-card,:host main .person-editor-card,:host main .task-editor-card,:host main .meal-day{border-radius:17px;box-shadow:none;border-color:var(--line)}
:host main .settings-group,:host main .recipe-import-card,:host main .appearance-panel,:host main .food-profile{border-radius:12px;border-color:var(--line)}
:host main .dashboard-card{padding:15px;gap:10px}
:host main .dashboard-card-head>b{font-size:26px}
:host main .dashboard-icon,:host main .tile-icon{background:var(--accent-soft);color:var(--accent);border-radius:50%}
/* Wide sidebar is made from the real, permission-filtered navigation groups.
   The original group nav and mobile dock remain the routing source of truth. */
.workspace-sidebar{display:none}
@container ah-workspace (min-width:1100px){
 :host(:not([data-mobile-layout])) main.workspace-main{position:relative;box-sizing:border-box;width:100%;max-width:none;margin:0;min-height:calc(100dvh - 68px);padding-inline-start:264px;padding-inline-end:24px;padding-top:24px}
 :host(:not([data-mobile-layout])) .workspace-sidebar{display:block;position:absolute;inset-block:0;inset-inline-start:0;box-sizing:border-box;width:240px;background:var(--surface);border-inline-end:1px solid var(--line);padding:16px 12px}
 :host(:not([data-mobile-layout])) .workspace-sidebar .workspace-sidebar-inner{position:sticky;top:76px;display:grid;gap:2px;max-height:calc(100dvh - 100px);overflow-y:auto;scrollbar-width:thin}
 :host(:not([data-mobile-layout])) header:not(.access-header){box-sizing:border-box;width:100%;max-width:none;margin:0;padding-inline:24px;gap:12px;justify-content:flex-start}
 :host(:not([data-mobile-layout])) header:not(.access-header) .brand{flex:1 1 auto;min-width:0}
 :host(:not([data-mobile-layout])) header:not(.access-header)>button,:host(:not([data-mobile-layout])) header:not(.access-header)>.header-more{flex:none}
 :host(:not([data-mobile-layout])) main.workspace-main[data-workspace-complete=true] nav.group-nav{display:none}
 :host(:not([data-mobile-layout])) main.workspace-main:not([data-workspace-complete=true]) nav.group-nav{margin-bottom:20px}
}
 .workspace-sidebar-label{font-size:11px!important;letter-spacing:.07em;text-transform:uppercase;font-weight:650;color:var(--muted);margin:12px 10px 4px}
.workspace-sidebar button{display:flex;align-items:center;text-align:start;gap:10px;width:100%;min-height:44px;padding:8px 10px;margin:0;border:0;background:transparent;color:var(--ink);border-radius:7px;box-shadow:none;font-size:14px;font-weight:500;white-space:normal;overflow-wrap:anywhere}
.workspace-sidebar button svg{width:20px;height:20px;flex:0 0 20px;color:var(--muted)}
.workspace-sidebar button[aria-current=page]{background:var(--accent-soft);color:var(--ink);font-weight:650;box-shadow:none}
.workspace-greeting-next{margin:0;line-height:1.45;overflow-wrap:anywhere}
:host main .calendar-setup-action{margin-top:4px;min-height:44px}
.workspace-sidebar button[aria-current=page] svg{color:var(--accent)}
.workspace-sidebar button:focus-visible{outline-offset:-3px}
.workspace-sidebar details{margin:0;border:0;padding:0;background:none}
.workspace-sidebar details>summary{min-height:44px;display:flex;align-items:center;gap:6px;padding:6px 10px;color:var(--muted);font-size:12px;cursor:pointer}
.workspace-sidebar details>summary::before{content:'›';font-size:20px}
.workspace-sidebar details[open]>summary::before{transform:rotate(90deg)}
.workspace-sidebar-user{display:flex;gap:10px;align-items:center;margin-top:12px;padding:10px;border-top:1px solid var(--line);overflow-wrap:anywhere}
.workspace-sidebar-user>span:last-child{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:14px}
.workspace-sidebar-user .workspace-avatar{width:34px;height:34px;display:grid;place-items:center;flex:none;border-radius:50%;background:var(--accent-soft);color:var(--accent);font-weight:650}
.workspace-header-theme{width:44px;height:44px;flex:none;display:grid;place-items:center;border:0;border-radius:50%;background:transparent;color:var(--ink)}
.workspace-header-theme svg{width:20px;height:20px}


:host main .workspace-card-heading button svg{width:18px;height:18px;display:block;margin:auto}
/* Today matches the approved screenshot's three actual card stacks. */
:host main .experience-today{background:transparent;border:0;box-shadow:none;padding:0;margin-block:0 16px;container:today-overview / inline-size}
:host main .experience-today-grid[data-card-count]{display:grid;grid-template-columns:minmax(0,1fr);gap:15px;align-items:start}
:host main .experience-today-grid>.today-summary-column,:host main .experience-today-grid>.today-primary,:host main .experience-today-grid>.today-secondary{display:grid;gap:15px;align-content:start;min-width:0;margin:0;padding:0!important;border:0!important;background:none}
:host main .experience-today-grid>.today-secondary[hidden]{display:none!important}
:host main .experience-today-grid .workspace-greeting,:host main .experience-today-grid .workspace-family,:host main .experience-today-grid .experience-today-tasks,:host main .experience-today-grid .experience-today-quick,:host main .experience-today-grid .experience-agenda,:host main .experience-today-grid .intelligent-today{
 display:grid;align-content:start;min-width:0;gap:12px;background:var(--surface);border:1px solid var(--line);border-radius:17px;box-shadow:none;padding:15px;margin:0;
}
:host main .workspace-greeting h2{font-size:21px;font-weight:650;letter-spacing:-.04em;margin:0}
:host main .workspace-greeting-date{font-size:12px;color:var(--muted)}
:host main .workspace-summary-metrics{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:3px}
:host main .workspace-summary-metrics>div{min-width:0;display:grid;gap:3px}
:host main .workspace-summary-metrics small{font-size:10px;line-height:1.3;letter-spacing:.055em;text-transform:uppercase;font-weight:600;overflow-wrap:anywhere}
:host main .workspace-summary-metrics strong{font-size:25px;line-height:1.15;letter-spacing:-.05em;font-weight:650}
:host main .workspace-icon{width:36px;height:36px;flex:none;border-radius:50%;background:var(--accent-soft);color:var(--accent);display:grid;place-items:center}
:host main .workspace-icon svg{width:19px;height:19px}
:host main .workspace-card-heading{display:flex;align-items:center;gap:10px;min-width:0;margin:0}
:host main .workspace-card-heading h3{margin:0!important;font-size:14px;font-weight:650;line-height:1.3}
:host main .workspace-card-heading>div{flex:1;min-width:0}
:host main .workspace-card-heading small{font-size:12px}
:host main .workspace-card-heading button{flex:none}
:host main .experience-today-grid .head{margin:0;gap:8px;align-items:center}
:host main .experience-today-grid h3{font-size:14px;line-height:1.35;letter-spacing:-.015em}
:host main .experience-today-heading{padding:0;margin:0;border:0;box-shadow:none;background:transparent}
:host main .experience-today-grid .head button,:host main .workspace-card-heading button{background:var(--soft);border:0;color:var(--ink);border-radius:999px;font-size:12px;padding:8px 12px;min-height:44px;white-space:normal}
:host main .experience-today-counts{gap:6px;margin-block:0;grid-template-columns:repeat(3,minmax(0,1fr))}
:host main .experience-today-counts>div,:host main .experience-today-counts>div+div{background:var(--soft)!important;border:0;border-radius:12px;padding:8px!important;display:grid;align-content:start;gap:4px;min-width:0}
:host main .experience-today-counts>div[data-metric=done]{background:var(--accent-soft)!important;color:var(--accent)}
:host main .experience-today-counts>div[data-metric=overdue][data-positive=true]{color:var(--danger)}
:host main .premium-metric-icon{width:18px;height:18px;color:inherit;display:block}
:host main .experience-today-counts strong{font-size:22px;line-height:1.1;letter-spacing:-.035em}
:host main .experience-today-counts small{font-size:11px;line-height:1.3;color:var(--muted);overflow-wrap:anywhere}
:host main .premium-today-progress{display:grid;gap:6px;padding:4px 0 8px;min-width:0}
:host main .premium-today-progress progress{position:static;width:100%;height:8px;clip-path:none;accent-color:var(--accent)}
:host main .premium-today-progress .premium-progress-label{display:flex;justify-content:space-between;align-items:center;gap:8px}
:host main .workspace-dial{position:relative;display:grid;place-items:center;width:148px;height:148px;max-width:100%}
:host main .workspace-dial>svg{width:100%;height:100%;transform:rotate(-90deg);fill:none}
:host main .workspace-dial-copy{position:absolute;text-align:center;max-width:90%}
:host main .workspace-dial-copy strong{display:block;font-size:32px;line-height:1.1;letter-spacing:-.055em;font-weight:650}
:host main .workspace-dial-copy small{font-size:11px}
:host main .experience-next>div,:host main .experience-agenda-row,:host main .workspace-family-row{display:flex;align-items:center;gap:10px;border-bottom:1px solid var(--line);padding-block:10px;min-width:0}
:host main .experience-next>div:last-child,:host main .experience-agenda-row:last-child,:host main .workspace-family-row:last-child{border-bottom:0}
:host main .workspace-row-copy{display:grid;gap:3px;flex:1;min-width:0}
:host main .workspace-row-copy strong{font-size:13px;overflow-wrap:anywhere}
:host main .workspace-row-copy small{font-size:12px;overflow-wrap:anywhere;text-align:start;white-space:normal}
:host main .workspace-row-check{display:grid;place-items:center;flex:none;width:44px;height:44px;margin:0}
:host main .workspace-row-check input{width:21px;height:21px;margin:0;accent-color:var(--accent)}
:host main .workspace-avatar{display:grid;place-items:center;flex:none;width:34px;height:34px;border-radius:50%;background:var(--accent-soft);color:var(--accent);font-weight:650;font-size:12px}
:host main .workspace-add{width:100%;min-height:44px;background:var(--soft);border:0;border-radius:9px;color:var(--ink);font-weight:600}
:host main .experience-today-quick .experience-quick{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
:host main .experience-today-quick .experience-quick button{margin:0;min-width:0;background:var(--soft);color:var(--ink);border:0;border-radius:11px;text-align:start;white-space:normal;overflow-wrap:anywhere;min-height:80px;padding:10px;display:grid;justify-items:start;gap:7px;align-content:space-between;font-size:13px;font-weight:600}
:host main .experience-today-quick .experience-quick button:first-child{background:var(--accent-soft)}
:host main .experience-today-quick .experience-quick .workspace-icon{width:30px;height:30px;background:var(--surface)}
:host main .experience-today-quick .experience-quick .workspace-icon svg{width:16px;height:16px}
:host main .experience-today-quick details{display:none}
:host main .experience-today-quick .today-quick-title{display:flex}
:host main .experience-today-quick details:not([open])+.experience-quick{display:grid}
:host main .workspace-week-strip{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px}
:host main .workspace-week-strip>div{display:grid;justify-items:center;gap:5px;background:var(--soft);border-radius:8px;padding:8px 2px;min-width:0}
:host main .workspace-week-strip>div[aria-current=date]{background:var(--accent);color:var(--onaccent)}
:host main .workspace-week-strip>div[aria-current=date] small{color:var(--onaccent)}
:host main .workspace-week-strip small{font-size:10px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
:host main .workspace-week-strip strong{font-size:14px}
:host main .today-meal-card{display:grid;gap:10px;grid-template-columns:minmax(0,1fr);background:transparent;border:0;border-radius:0;padding:0}
:host main .today-meal-picture{width:100%;height:auto;min-height:0;aspect-ratio:2.5/1;background:var(--accent-soft);border-radius:11px;overflow:hidden}
:host main .today-meal-picture img{width:100%;height:100%;object-fit:cover}
:host main .today-meal-actions button{background:var(--soft);border:0;min-height:44px}
:host main .shopping-quick,:host main .recipe-portion-box,:host main .private-metric{background:var(--soft);border-radius:12px}
:host main .shopping-row,:host main .catalog-row,:host main .private-row{border-color:var(--line)}
:host main .recipe-thumb{border-radius:10px}
:host .mobile-dock{background:var(--surface);box-shadow:none}
:host .mobile-dock button[aria-current=page]{background:var(--soft);color:var(--accent);border-radius:10px}
@container today-overview (min-width:680px){
 :host main .experience-today-grid[data-card-count]{grid-template-columns:repeat(2,minmax(0,1fr))}
 :host main .experience-today-grid>.today-secondary{grid-column:1/-1;grid-template-columns:repeat(2,minmax(0,1fr))}
}
@container today-overview (min-width:1000px){
 :host main .experience-today-grid[data-card-count]{grid-template-columns:repeat(3,minmax(0,1fr))}
 :host main .experience-today-grid>.today-secondary{grid-column:auto;grid-template-columns:minmax(0,1fr)}
}
@media(max-width:600px){
 :host main .pageintro{padding:14px}
 :host main .pageintro h2{font-size:clamp(22px,6.6vw,27px)}
 :host main .experience-today-grid[data-card-count],:host main .experience-today-grid>.today-summary-column,:host main .experience-today-grid>.today-primary,:host main .experience-today-grid>.today-secondary{gap:11px}
 :host main .experience-today-grid .workspace-greeting,:host main .experience-today-grid .workspace-family,:host main .experience-today-grid .experience-today-tasks,:host main .experience-today-grid .experience-today-quick,:host main .experience-today-grid .experience-agenda,:host main .experience-today-grid .intelligent-today{padding:14px;border-radius:15px}
 :host main .dashboard-card{padding:14px}
}
@media(forced-colors:active){
 :host main .experience-today-counts>div{border:1px solid CanvasText}
 :host nav.group-nav .active>summary,:host nav.group-nav .nav-single.active{outline:2px solid Highlight}
}
/* 0.39.0 – shared spacing and typography, layered after the existing visual rules. */
:host{--ah-ui-gap:12px;--ah-ui-gap-lg:16px;--ah-ui-inset:16px;--ah-ui-card:17px;--ah-ui-action:44px;--ah-ui-caption:12px}
:host main .pageintro>div,:host main .head>div{min-inline-size:0}
:host main .pageintro h2,:host main .head h2,:host main .head h3{overflow-wrap:anywhere}
:host main :is(.pageintro,.head) p,:host main :is(.pageintro,.head) small{overflow-wrap:anywhere;line-height:1.45}
:host main .pageintro{gap:var(--ah-ui-gap)}
/* 0.39.1 – desktop spacing based on the HA host, not the physical screen. */
@container ah-workspace (min-width:1100px){
 :host(:not([data-mobile-layout])) main.workspace-main{padding-inline-start:264px;padding-inline-end:clamp(20px,2vw,32px)}
 :host(:not([data-mobile-layout])) .workspace-sidebar button{gap:10px;padding-inline:12px}
 :host(:not([data-mobile-layout])) .workspace-sidebar .workspace-sidebar-inner{overscroll-behavior:contain}
 :host main .pageintro{padding:18px 20px}
}
@container ah-workspace (min-width:1500px){
 :host(:not([data-mobile-layout])) main.workspace-main{padding-inline-start:284px}
 :host(:not([data-mobile-layout])) .workspace-sidebar{width:260px}
}
/* 0.39.2 – adaptive content; preserve the measured mobile dock and shopping density. */
@container ah-workspace (max-width:600px){
 :host main{--ah-ui-gap:10px;--ah-ui-gap-lg:12px;--ah-ui-inset:14px;--ah-ui-card:15px}
 :host main .pageintro{align-items:flex-start}
 :host main .pageintro>div{max-inline-size:100%}
 :host main .settings-tabs,:host main .recipe-toolbar-actions,:host main .family-quick-actions{max-inline-size:100%}
 :host main .settings-tabs button{min-inline-size:0;white-space:normal;overflow-wrap:anywhere}
}
@container ah-workspace (max-width:380px){
 :host main .pageintro:not(.shopping-pageintro){gap:8px}
 :host main .pageintro h2{font-size:clamp(21px,6.6vw,25px)}
}
/* 0.39.3 – actionable controls, excluding intentionally compact calendar/day cells and checkbox inputs. */
:host main .head,:host main .reward-actions,:host main .recipe-toolbar-actions,:host main .family-quick-actions,:host main .settings-password-actions,:host main .settings-integration-actions{gap:var(--ah-ui-gap);flex-wrap:wrap}
:host main :is(.head,.reward-actions,.recipe-toolbar-actions,.family-quick-actions,.settings-password-actions,.settings-integration-actions)>button{min-block-size:var(--ah-ui-action);max-inline-size:100%;white-space:normal;overflow-wrap:anywhere}
:host main :is(.fields,.settings-content,.person-card-body) label,:host main :is(.fields,.settings-content,.person-card-body) input,:host main :is(.fields,.settings-content,.person-card-body) select,:host main :is(.fields,.settings-content,.person-card-body) textarea{min-inline-size:0;max-inline-size:100%}
:host main :is(.fields,.settings-content,.person-card-body) label{overflow-wrap:anywhere}
:host main :is(.fields,.settings-content) textarea{resize:vertical}
:host main :is(.head,.settings-content,.person-card-body) button:focus-visible,:host main :is(.head,.settings-content,.person-card-body) input:focus-visible,:host main :is(.head,.settings-content,.person-card-body) select:focus-visible,:host main :is(.head,.settings-content,.person-card-body) textarea:focus-visible,:host main :is(.head,.settings-content,.person-card-body) summary:focus-visible{outline:3px solid var(--accent);outline-offset:2px}
:host dialog.app-dialog .dialog-actions{flex-wrap:wrap;gap:var(--ah-ui-gap)}
:host dialog.app-dialog .dialog-actions button{min-block-size:var(--ah-ui-action);max-inline-size:100%;white-space:normal;overflow-wrap:anywhere}
/* 0.39.4 – consistent card boundaries and readable rows; no blanket section rules. */
:host main .dashboard-card,:host main .meal-day,:host main .person-editor-card,:host main .task-editor-card,:host main .settings-group{border-radius:var(--ah-ui-card);min-inline-size:0;max-inline-size:100%}
:host main .catalog-main,:host main .private-row-main,:host main .tasktext,:host main .recipe-row-copy{min-inline-size:0;overflow-wrap:anywhere}
:host main .catalog-row,:host main .private-row,:host main .shopping-row{min-inline-size:0}
:host main .module-empty strong,:host main .module-empty p,:host main .module-empty small{max-inline-size:100%;overflow-wrap:anywhere}
:host main .module-empty strong{line-height:1.35}
/* 0.39.5 – calendar and Today: readable labels, aligned action groups. */
:host main .calendar-top{gap:var(--ah-ui-gap);align-items:center}
:host main .week-controls{flex-wrap:wrap;max-inline-size:100%}
:host main .calendar-foot{flex-wrap:wrap}
:host main .workspace-card-heading>div{overflow-wrap:anywhere}
:host main .workspace-card-heading h3{line-height:1.4}
:host main .experience-agenda-row{min-inline-size:0}
:host main .experience-agenda-row>div{min-inline-size:0;overflow-wrap:anywhere}
/* 0.39.6 – kitchen: retain shopping-specific compact layout and intrinsic recipe images. */
:host main .recipe-toolbar-actions{min-inline-size:0}
:host main .recipe-row-copy strong,:host main .recipe-row-copy small{overflow-wrap:anywhere}
:host main .meal-day .head h2{overflow-wrap:anywhere}
:host main .meal-actions{gap:8px;flex-wrap:wrap}
:host main .meal-actions button{max-inline-size:100%;white-space:normal;overflow-wrap:anywhere}
:host main .shopping-add-line>*{min-inline-size:0}
:host main .shopping-row strong,:host main .shopping-row small{overflow-wrap:anywhere}
/* 0.39.7 – person and reward boundaries. */
:host main .person-editor-card{margin-block-end:var(--ah-ui-gap-lg);padding:var(--ah-ui-inset)}
:host main .person-card-heading{gap:var(--ah-ui-gap);flex-wrap:wrap;min-inline-size:0}
:host main .person-card-heading h2,:host main .person-card-heading h3,:host main .person-card-heading strong{overflow-wrap:anywhere}
:host main .person-card-body{min-inline-size:0}
:host main .reward-summary{border-radius:var(--ah-ui-card);min-inline-size:0}
:host main .reward-affordability{overflow-wrap:anywhere}
:host main .family-progress-grid{gap:var(--ah-ui-gap)}
/* 0.39.8 – settings and existing setup controls. No setup state or permission changes. */
:host main .settings-content{min-inline-size:0;max-inline-size:100%}
:host main .settings-group>summary{min-block-size:var(--ah-ui-action);gap:var(--ah-ui-gap);overflow-wrap:anywhere}
:host main .settings-category{min-inline-size:0}
:host main .module-settings-grid{grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr))}
:host main .module-settings-item,:host main .settings-integration-info{min-inline-size:0;overflow-wrap:anywhere}
:host main .setup-progress{display:grid;gap:12px;padding:var(--ah-ui-inset);border-radius:var(--ah-ui-card);min-inline-size:0}
:host main .setup-progress h2,:host main .setup-progress p,:host main .setup-progress small{margin:0;overflow-wrap:anywhere}
:host main .setup-steps{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,136px),1fr));gap:8px;min-inline-size:0}
:host main .setup-steps button{min-block-size:44px;min-inline-size:0;white-space:normal;overflow-wrap:anywhere}
:host main .setup-demo{min-inline-size:0;border-radius:var(--ah-ui-card)}
@container ah-workspace (max-width:600px){
 :host main .setup-steps{grid-template-columns:repeat(2,minmax(0,1fr))}
 :host main .settings-tabs{flex-wrap:wrap}
 :host main .settings-tabs button{flex:1 1 120px}
}
:host main .secure{max-inline-size:min(100%,500px)}
:host main .secure input,:host main .secure select,:host main .secure textarea{max-inline-size:100%}
@media(prefers-reduced-motion:reduce){
 :host main button,:host main summary,:host main input,:host main select,:host main textarea{transition:none!important;animation:none!important}
}

${UNSLOP_CSS}

${TILE_CSS}
${RULES_CSS}
${SETTINGS_CSS}
`;

// Original Alltagshub visual layer; no external theme dependency.
// Presentation only: preserve existing layout, permission and interaction contracts.
export const PREMIUM_CSS = `
/* 0.36.0 — shared visual tokens */
:host{
 --premium-border:var(--line);
 --premium-elevation:0 2px 8px var(--shadow);
 --premium-radius:20px;
 --premium-inset:12px;
 --premium-duration:140ms;
 --premium-focus:var(--accent);
 --premium-icon-bg:var(--accent-soft);
 --premium-icon-fg:var(--accent);
 --premium-surface:var(--surface);
}
@supports(color:color-mix(in srgb,black,white)){
 :host{--premium-border:color-mix(in srgb,var(--line) 82%,var(--surface))}
}

/* 0.36.1 — type hierarchy and icon surfaces; keep palette text contrasts */
main h2,main h3,header h1{letter-spacing:-.025em;font-weight:680}
main h2{line-height:1.28}
main h3:not(._),main :is(.dashboard-card-head strong){line-height:1.35}
main .eyebrow{letter-spacing:.065em;font-weight:650}
main :is(.metrics b),main :is(.private-metric strong),main .reward-balance:not(_){font-variant-numeric:tabular-nums;letter-spacing:-.035em}
main .dashboard-icon,main .tile-icon{background:var(--premium-icon-bg);color:var(--premium-icon-fg);border-radius:12px}
main small:not(._),main :is(.recipe-row-copy small){line-height:1.45}

/* 0.36.2 — cards, control surfaces and fields */
main section,main .person-editor-card,main .task-editor-card{border-color:var(--premium-border)}
main>section,main .dashboard-card,main .person-editor-card,main .task-editor-card{box-shadow:var(--premium-elevation)}
main .dashboard-card,main .meal-day,main .settings-group,main .person-editor-card,main .task-editor-card{border-radius:var(--radius-card)}
main button:not(.active):not(:disabled):not(.recipe-open-row){border-radius:var(--radius-control)}
main input:not([type=checkbox]):not([type=radio]),main select:not(._._),main textarea:not(._._){border-radius:var(--radius-field);background-color:var(--surface);color:var(--ink)}
main button:focus-visible,main input:focus-visible,main select:focus-visible,main textarea:focus-visible{outline:3px solid var(--premium-focus);outline-offset:3px}
main button.active{box-shadow:0 1px 3px var(--shadow)}

/* 0.36.3 — Today and navigation; no change to route visibility or order */
header{border-bottom-color:var(--premium-border)}
main .pageintro{background:var(--surface);border-color:var(--premium-border);box-shadow:var(--premium-elevation)}
main .pageintro h2{letter-spacing:-.04em}
main .dashboard-grid{gap:var(--space-4)}
main .dashboard-card{padding:var(--space-4)}
main .dashboard-card-head{gap:var(--space-2)}
main .dashboard-card-content{min-width:0}
main .dashboard-row{border-color:var(--premium-border)}
nav.group-nav{border-color:var(--premium-border);border-radius:var(--radius-card)}
nav.group-nav .nav-icon{color:inherit}
nav.group-nav button:focus-visible,nav.group-nav summary:focus-visible{outline-offset:1px}
@media(max-width:600px){main .dashboard-grid{gap:var(--space-3)}main .dashboard-card{padding:var(--space-3)}}

/* 0.36.4 — chores and weekly planning */
main .week-grid{gap:var(--space-4)}
main .task{padding-block:var(--space-3);border-top-color:var(--premium-border)}
main .tasktext{min-width:0;overflow-wrap:anywhere}
main .task-badges{gap:var(--space-1)}
main .task-editor-card{gap:var(--space-4)}
main .calendar-date{border-color:var(--premium-border);border-radius:var(--radius-control)}
main .calendar-date b{font-variant-numeric:tabular-nums}
main .metrics section{border-color:var(--premium-border)}
@media(max-width:600px){main .week-grid{gap:var(--space-3)}}

/* 0.36.5 — kitchen workflow */
main .meal-day{border-color:var(--premium-border)}
main .meal-entry{border-radius:var(--radius-control)}
main .meal-today{box-shadow:inset 0 0 0 1px var(--accent)}
main .recipe-hero{border-radius:var(--radius-card)}
main .recipe-thumb{border-radius:12px;background:var(--soft)}
main .recipe-row-copy strong{line-height:1.35}
main .recipe-portion-box{border-color:var(--premium-border);border-radius:var(--radius-control)}
main .recipe-step-list{line-height:1.55}
main .shopping-row{border-top-color:var(--premium-border)}
main .shopping-add-line{gap:var(--space-2)}
main .recipe-import-card,main .kitchen-starters{border-color:var(--premium-border)}
/* Never apply aspect-ratio or percentage heights to recipe list rows. */

/* 0.36.6 — family, people and calendar */
main .person-editor-card{border-color:var(--premium-border)}
main .person-card-heading{border-bottom-color:var(--premium-border)}
main .person-card-body .food-profile{border-radius:var(--radius-control)}
main .family-quick-actions button{border-color:var(--control);border-radius:var(--radius-control)}
main .family-calendar-row{border-color:var(--premium-border)}
main .private-row{border-bottom-color:var(--premium-border)}
main .private-row-main{min-width:0;overflow-wrap:anywhere}
main .calendar-strip{gap:var(--space-2)}
@media(max-width:600px){main .calendar-strip{gap:var(--space-1)}}

/* 0.36.7 — finance, rewards and reporting */
main .private-metrics{gap:var(--space-3)}
main .private-metric{background:var(--soft);border-color:var(--premium-border);border-radius:var(--radius-control)}
main .private-chart-track{border-radius:999px;overflow:hidden}
main .private-chart-fill{border-radius:999px}
main .private-amount,main .reward-balance{font-variant-numeric:tabular-nums}
main .reward-summary{border-color:var(--premium-border)}
main .reward-actions{gap:var(--space-2)}
/* Optional task allocation assistant: no permanent oversized card above the calendar. */
:host main details.household-advice{margin-block:16px 0;padding:0 12px;border:1px solid var(--line);border-radius:var(--radius-control);background:var(--surface);min-width:0}
:host main details.household-advice>summary{display:flex;align-items:center;gap:8px;min-height:44px;font-size:14px;font-weight:600;cursor:pointer;list-style:none;color:var(--accent)}
:host main details.household-advice>summary::before{content:'›';font-size:20px;line-height:1}
:host main details.household-advice[open]>summary::before{transform:rotate(90deg)}
:host main details.household-advice summary::-webkit-details-marker{display:none}
:host main .household-advice-body{display:grid;gap:12px;padding:4px 0 14px}
:host main .household-advice:not([open])>.household-advice-body{display:none}
:host main .household-advice-body p{margin:0;line-height:1.5}
:host main .household-advice-options{border-top:1px solid var(--line);padding-top:4px}
:host main .household-advice-options>summary{min-height:44px;display:flex;align-items:center;cursor:pointer;gap:8px}
:host main .household-advice-options>summary::before{content:'›';font-size:18px}
:host main .household-advice-options[open]>summary::before{transform:rotate(90deg)}
:host main .household-advice-options .checkline{margin:4px 0}
:host main .household-advice-actions{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:8px}
:host main .household-advice-actions>button{margin:0;min-height:44px;min-width:0;max-width:100%;white-space:normal}

/* Consistent form footer: independent of heading layout, shared across editors. */
:host main .form-action-row{display:flex;flex-wrap:wrap;justify-content:flex-end;align-items:stretch;gap:12px;margin-block:16px 0;padding-block-start:12px;border-block-start:1px solid var(--line);min-inline-size:0}
:host main .form-action-row>button{margin:0;min-block-size:44px;min-inline-size:112px;max-inline-size:100%;padding:10px 16px;white-space:normal;overflow-wrap:anywhere}
:host main .reward-editor{padding:16px}
:host main .reward-editor>h2{margin-block:0 12px}
:host main .reward-editor>.fields{gap:12px;margin:0}
:host main .reward-editor>.fields>label{margin:0;min-inline-size:0}
:host main .reward-editor .reward-examples-picker{margin-block:0 16px;padding:12px;min-inline-size:0}
:host main .reward-editor .reward-examples-picker>label{margin-block:12px 0}
:host main .reward-editor .reward-example-options{gap:8px;margin-block-start:12px}
:host main .reward-editor .reward-example-options>button{margin:0;min-block-size:44px;padding:10px 12px;font-size:var(--font-label,14px);line-height:1.4;text-align:start}
@container ah-workspace (max-width:600px){
 :host main .form-action-row{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
 :host main .form-action-row>button{min-inline-size:0;width:100%}
}

main .stat-person{border-top-color:var(--premium-border)}

/* 0.36.8 — settings and existing instant palette preview */
main .settings-group{border-color:var(--premium-border);border-radius:var(--radius-card)}
main .settings-group summary{min-height:44px}
main .settings-content{min-width:0}
main .appearance-panel{border-color:var(--premium-border);border-radius:var(--radius-card)}
main .appearance-choice{border-radius:var(--radius-control)}
main .appearance-choice[aria-pressed=true]{border-color:var(--accent);box-shadow:0 0 0 1px var(--accent)}
main .settings-category{border-color:var(--premium-border)}
main .settings-security,main .settings-integration{border-color:var(--premium-border)}

/* 0.36.9 — dialogs and restrained interactions */
dialog.app-dialog{border-color:var(--premium-border);border-radius:var(--radius-card);box-shadow:0 16px 48px rgba(0,0,0,.18)}
dialog.app-dialog::backdrop{background:rgba(13,25,22,.48)}
dialog.app-dialog .dialog-actions{gap:var(--space-2)}
dialog.app-dialog .dialog-actions button{min-height:44px}
@media (hover:hover) and (pointer:fine){
 main button:not(:disabled),main .appearance-choice{transition:background-color var(--premium-duration),border-color var(--premium-duration),box-shadow var(--premium-duration)}
 main button:not(.active):not(:disabled):hover{box-shadow:0 1px 5px var(--shadow)}
}
@media(prefers-reduced-motion:reduce){
 main button,main .appearance-choice,dialog.app-dialog{animation:none!important;transition:none!important}
}

/* 0.36.11 — responsive polish without altering measured dock/recipe geometry */
main .dashboard-card,main .meal-day,main .private-row,main .person-editor-card,main .task-editor-card{min-inline-size:0;max-inline-size:100%}
main :is(.pageintro,.recipe-row-copy,.tasktext,.private-row-main) strong,main :is(.pageintro,.recipe-row-copy,.tasktext,.private-row-main) h2,main :is(.pageintro,.recipe-row-copy,.tasktext,.private-row-main) h3{overflow-wrap:anywhere}
main .experience-today-grid .experience-today-tasks,main .experience-today-grid .experience-today-quick,main .experience-today-grid .experience-agenda,main .experience-today-grid .intelligent-today{border-color:var(--premium-border);box-shadow:var(--premium-elevation)}
main .experience-today-grid :is(.experience-today-tasks,.experience-today-quick,.experience-agenda,.intelligent-today) h3{letter-spacing:-.02em}
@media(max-width:600px){
 main .dashboard-card,main .meal-day,main .person-editor-card,main .task-editor-card{border-radius:var(--radius-card-mobile)}
 main .dashboard-grid,main .week-grid{gap:var(--space-3)}
 main .pageintro{border-radius:var(--radius-card-mobile)}
 main :is(.private-actions,.private-row-actions,.family-quick-actions) button{min-width:0;max-width:100%}
}

/* 0.36.12 — accessible interaction and high-contrast fallback */
main button:focus-visible,main input:focus-visible,main select:focus-visible,main textarea:focus-visible,main summary:focus-visible{outline:3px solid var(--premium-focus);outline-offset:3px}
main :is(.family-quick-actions,.experience-quick,.dialog-actions) button{min-block-size:44px}
@media (forced-colors:active){
 main button:focus-visible,main input:focus-visible,main select:focus-visible,main textarea:focus-visible,main summary:focus-visible{outline-color:Highlight}
 main .appearance-choice[aria-pressed=true],main .meal-today[aria-pressed=true]{border:2px solid Highlight;forced-color-adjust:auto}
}

${PREMIUM_VISUAL_CSS}

/* 0.42 compact day selection and accessible briefing. */
.weekly-suggestions .weekly-days{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,160px),1fr));gap:4px 12px;min-width:0;margin-block:12px;padding:8px 12px}
.weekly-suggestions .weekly-days .checkline{min-height:44px;min-width:0;overflow-wrap:anywhere;align-items:center}
.weekly-suggestions .weekly-days input{flex:none}
.ai-daily-brief{min-width:0;overflow-wrap:anywhere}
.ai-daily-brief summary{min-height:44px;display:flex;align-items:center;cursor:pointer;font-weight:650}
.ai-daily-brief details>p,.ai-daily-brief details>small,.ai-daily-brief details>strong{display:block;margin-block:8px}
.ai-daily-brief button{min-height:44px;max-width:100%;margin-block:8px}
@media(max-width:480px){.weekly-suggestions .weekly-days{grid-template-columns:repeat(2,minmax(0,1fr));padding-inline:8px;gap:4px}.ai-daily-brief button{width:100%}}
@media(max-width:340px){.weekly-suggestions .weekly-days{grid-template-columns:minmax(0,1fr)}}

/* 0.43 smart notification rules and overlap rows. */
.notification-smart-rules{min-width:0;margin-block:8px;padding:8px 12px;border:1px solid var(--line);border-radius:var(--radius-control)}
.notification-smart-rules summary{cursor:pointer;min-height:44px;display:flex;align-items:center;font-weight:650;overflow-wrap:anywhere}
.notification-smart-rules .checkline{min-height:44px;overflow-wrap:anywhere;align-items:center}
.calendar-conflict-row{display:grid;grid-template-columns:minmax(0,1fr);gap:4px;padding-block:10px;border-top:1px solid var(--line);overflow-wrap:anywhere}

/* 0.44: public regional calendars and responsive insight cards */
.regional-holidays,.household-insights,.insights-dashboard{min-width:0;overflow-wrap:anywhere;display:grid;gap:12px}
.regional-holidays details label,.household-insights details label{display:flex;align-items:center;gap:8px;min-height:44px;flex-wrap:wrap}
.regional-holidays details select{width:100%;min-height:44px}
.regional-holidays details summary,.household-insights details summary{min-height:44px;display:flex;align-items:center;cursor:pointer}
.regional-holiday-row{display:flex;gap:12px;flex-wrap:wrap;justify-content:space-between;padding-block:6px;border-top:1px solid var(--line)}
.insight-card{min-width:0;padding:12px;border:1px solid var(--line);border-radius:var(--radius-control);display:grid;gap:8px}
.insight-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,140px),1fr));gap:8px}
.insight-kpis>div{background:var(--soft);padding:10px;border-radius:var(--radius-control);display:grid;gap:4px}
.insight-kpis strong{font-size:1.35rem}
.insight-options{display:flex;flex-wrap:wrap;gap:8px}
.insight-row{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr) auto;gap:8px;align-items:center;min-width:0}
.insight-row progress{width:100%;max-width:100%;min-width:0}
.insight-row button,.insight-options button,.insight-card button{min-height:44px;white-space:normal;max-width:100%}
@media(max-width:600px){.insight-row{grid-template-columns:minmax(0,1fr)}.regional-holiday-row{display:grid;gap:4px}}

/* 0.45 family life */
.family-life-section{min-width:0;display:grid;gap:12px;padding:12px;border:1px solid var(--line);border-radius:var(--radius-control);overflow-wrap:anywhere}
.family-life-section h3{margin:0}
.family-life-fields{min-width:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,160px),1fr));align-items:end;gap:8px}
.family-life-fields>*{min-width:0;max-width:100%}
.family-life-fields input,.family-life-fields select,.family-life-fields button{min-height:44px;width:100%;max-width:100%}
.family-life-section button,.family-trip-card button{min-height:44px;white-space:normal;max-width:100%}
.family-life-day,.family-trip-card{display:grid;gap:8px;min-width:0;padding:10px;border-radius:var(--radius-control);background:var(--soft)}
.family-trip-card progress{width:100%;max-width:100%}
.family-trip-card summary{min-height:44px;display:flex;align-items:center;cursor:pointer}
.family-pack-row{display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;align-items:center;padding-block:6px;border-top:1px solid var(--line)}
.family-pack-row label{display:flex;align-items:center;gap:8px;min-height:44px;min-width:0;flex:1}
.family-pack-row label input{flex:none}
@media(max-width:480px){.family-life-fields{grid-template-columns:minmax(0,1fr)}.family-life-section{padding:10px}.family-pack-row label{flex:1 1 100%}}

/* Regional school-break status remains readable, not color-only. */
.school-break-notice{display:flex;flex-wrap:wrap;align-items:center;gap:8px;min-width:0;padding:10px;border:1px solid var(--line);border-radius:var(--radius-control);overflow-wrap:anywhere}
.school-break-notice small{flex:1 1 200px;min-width:0}
.school-break-notice button{min-height:44px;max-width:100%;white-space:normal}
.experience-family-event[data-school-break-status="paused"]{border:1px dashed var(--line);border-radius:var(--radius-control);padding:8px;overflow-wrap:anywhere}
.experience-family-event[data-school-break-status="paused"] strong{text-decoration:line-through}
.school-break-label,.experience-family-event[data-school-break-status] small:last-child{font-weight:600;white-space:normal}
${UNSLOP_CSS}

/* Single-task workspace, compact catalog, and responsive pagination. */
:host main .single-task-editor{display:grid;gap:12px;width:100%;max-width:760px;margin:0 auto}
:host main .single-task-editor .task-library-card{margin:0;min-width:0}
:host main .task-editor-actions{display:flex;justify-content:flex-end;flex-wrap:wrap;gap:10px;margin:0;padding:12px;background:var(--surface);border:1px solid var(--line);border-radius:14px}
:host main .task-editor-actions button,:host main .task-workspace-actions button,:host main .catalog-edit-action,:host main .catalog-pagination button{min-height:44px;white-space:normal;max-width:100%}
:host main .catalog-pagination{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;padding:12px 0}
:host main .catalog-row .catalog-main{min-width:0;overflow-wrap:anywhere}
:host main .catalog-row .catalog-edit-action{flex:none}
:host main .catalog-row .description{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
@container ah-workspace (max-width:480px){
 :host main .task-editor-actions button{flex:1 1 120px}
 :host main .catalog-row{flex-wrap:wrap}
 :host main .catalog-row .catalog-edit-action{margin-inline-start:auto}
}


/* Product quality: adaptive Today cards, predictable control sizes and long labels. */
:host main .today-card-settings{padding:8px 16px;margin-block:16px;border:1px solid var(--line);border-radius:16px;background:var(--surface);min-width:0}
:host main .today-card-settings>summary{min-height:44px;font-weight:600;cursor:pointer}
:host main .today-card-settings[open]{padding-bottom:16px}
:host main .today-card-settings p{font-size:14px;color:var(--muted);overflow-wrap:anywhere}
:host main .today-card-options{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,160px),1fr));gap:4px 12px;margin-block:8px}
:host main .today-card-options label{display:flex;align-items:center;gap:10px;min-height:44px;min-width:0;overflow-wrap:anywhere;margin:0}
:host main .today-card-options input{flex:0 0 20px;width:20px;height:20px;margin:0;accent-color:var(--accent)}
:host main .today-card-settings button{min-height:44px;max-width:100%;white-space:normal}
:host main .experience-today-grid>.today-summary-column[hidden]{display:none!important}
:host main .workspace-card-heading button{inline-size:44px;min-inline-size:44px;block-size:44px;padding:0}
:host main :is(.dashboard-calendar-actions,.family-life-fields,.today-card-options) button,:host main :is(.dashboard-calendar-actions,.family-life-fields,.today-card-options) label{overflow-wrap:anywhere;min-inline-size:0}
:host main .experience-agenda-row .workspace-row-copy{min-width:0;max-width:100%}
:host main .experience-today-calendar .workspace-row-copy strong{overflow-wrap:anywhere}
@container today-overview (min-width:680px){
 :host main .experience-today-grid[data-active-columns="1"]{grid-template-columns:minmax(0,1fr)}
 :host main .experience-today-grid[data-active-columns="2"]{grid-template-columns:repeat(2,minmax(0,1fr))}
 :host main .experience-today-grid[data-active-columns="2"]>.today-secondary{grid-column:auto;grid-template-columns:minmax(0,1fr)}
}
@container ah-workspace (min-width:1100px){
 :host(:not([data-mobile-layout])) main.workspace-main[data-sidebar-compact=true]{padding-inline-start:88px}
 :host(:not([data-mobile-layout])) main[data-sidebar-compact=true] .workspace-sidebar{width:64px}
 :host(:not([data-mobile-layout])) main[data-sidebar-compact=true] .workspace-sidebar button{padding-inline:8px}
}
@container ah-workspace (max-width:480px){
 :host main .today-card-settings{padding-inline:12px}
 :host main .dashboard-hero>button{max-width:100%;white-space:normal}
 :host main .experience-today-grid .workspace-card-heading,:host main .experience-today-grid .workspace-row-copy{overflow-wrap:anywhere}
}


/* Keep the theme control available on phones without crowding the brand. */
@media(max-width:600px){
 :host header:not(.access-header):not(#x){gap:6px;padding-inline:max(8px,var(--safe-area-inset-left,env(safe-area-inset-left,0px))) max(8px,var(--safe-area-inset-right,env(safe-area-inset-right,0px)))}
 :host header:not(.access-header)>.brand{flex:1 1 0;min-width:0;gap:6px}
 :host header:not(.access-header)>.brand>div{min-width:0}
 :host header:not(.access-header)>.brand svg{width:28px;height:28px;flex:none}
 :host header:not(.access-header)>.brand h1{font-size:clamp(15px,4vw,20px);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
 :host header:not(.access-header)>button[data-action=menu],:host header:not(.access-header)>button.quick-create,:host header:not(.access-header)>button.workspace-header-theme{display:grid;place-items:center;flex:0 0 44px;width:44px;min-width:44px;height:44px;min-height:44px;padding:0}
 :host header:not(.access-header)>.header-more{flex:0 0 44px;min-width:0;margin:0}
 :host header:not(.access-header)>.header-more>summary{width:44px;min-height:44px;padding:0}
}
@media(max-width:350px){:host header:not(.access-header):not(#x){gap:3px;padding-inline:6px}:host header:not(.access-header)>.brand{gap:4px}:host header:not(.access-header)>.brand h1{font-size:14px}}
`;
