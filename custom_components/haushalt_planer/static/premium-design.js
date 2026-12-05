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
main :is(h3,.dashboard-card-head strong){line-height:1.35}
main .eyebrow{letter-spacing:.065em;font-weight:650}
main :is(.metrics b,.private-metric strong,.reward-balance){font-variant-numeric:tabular-nums;letter-spacing:-.035em}
main :is(.dashboard-icon,.tile-icon){background:var(--premium-icon-bg);color:var(--premium-icon-fg);border-radius:12px}
main :is(small,.recipe-row-copy small){line-height:1.45}

/* 0.36.2 — cards, control surfaces and fields */
main section,main .person-editor-card,main .task-editor-card{border-color:var(--premium-border)}
main>section,main .dashboard-card,main .person-editor-card,main .task-editor-card{box-shadow:var(--premium-elevation)}
main :is(.dashboard-card,.meal-day,.settings-group,.person-editor-card,.task-editor-card){border-radius:var(--radius-card)}
main button:not(.active):not(:disabled):not(.recipe-open-row){border-radius:var(--radius-control)}
main :is(input:not([type=checkbox]):not([type=radio]),select,textarea){border-radius:var(--radius-field);background-color:var(--surface);color:var(--ink)}
main :is(button,input,select,textarea):focus-visible{outline:3px solid var(--premium-focus);outline-offset:3px}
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
nav.group-nav :is(button,summary):focus-visible{outline-offset:1px}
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
main :is(.private-amount,.reward-balance){font-variant-numeric:tabular-nums}
main .reward-summary{border-color:var(--premium-border)}
main .reward-actions{gap:var(--space-2)}
main .stat-person{border-top-color:var(--premium-border)}

/* 0.36.8 — settings and existing instant palette preview */
main .settings-group{border-color:var(--premium-border);border-radius:var(--radius-card)}
main .settings-group summary{min-height:44px}
main .settings-content{min-width:0}
main .appearance-panel{border-color:var(--premium-border);border-radius:var(--radius-card)}
main .appearance-choice{border-radius:var(--radius-control)}
main .appearance-choice[aria-pressed=true]{border-color:var(--accent);box-shadow:0 0 0 1px var(--accent)}
main .settings-category{border-color:var(--premium-border)}
main :is(.settings-security,.settings-integration){border-color:var(--premium-border)}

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
main :is(.dashboard-card,.meal-day,.private-row,.person-editor-card,.task-editor-card){min-inline-size:0;max-inline-size:100%}
main :is(.pageintro,.recipe-row-copy,.tasktext,.private-row-main) :is(strong,h2,h3){overflow-wrap:anywhere}
main .experience-today-grid :is(.experience-today-tasks,.experience-today-quick,.experience-agenda,.intelligent-today){border-color:var(--premium-border);box-shadow:var(--premium-elevation)}
main .experience-today-grid :is(.experience-today-tasks,.experience-today-quick,.experience-agenda,.intelligent-today) h3{letter-spacing:-.02em}
@media(max-width:600px){
 main :is(.dashboard-card,.meal-day,.person-editor-card,.task-editor-card){border-radius:var(--radius-card-mobile)}
 main .dashboard-grid,main .week-grid{gap:var(--space-3)}
 main .pageintro{border-radius:var(--radius-card-mobile)}
 main :is(.private-actions,.private-row-actions,.family-quick-actions) button{min-width:0;max-width:100%}
}

/* 0.36.12 — accessible interaction and high-contrast fallback */
main :is(button,input,select,textarea,summary):focus-visible{outline:3px solid var(--premium-focus);outline-offset:3px}
main :is(.family-quick-actions,.experience-quick,.dialog-actions) button{min-block-size:44px}
@media (forced-colors:active){
 main :is(button,input,select,textarea,summary):focus-visible{outline-color:Highlight}
 main :is(.appearance-choice,.meal-today)[aria-pressed=true]{border:2px solid Highlight;forced-color-adjust:auto}
}
`;
