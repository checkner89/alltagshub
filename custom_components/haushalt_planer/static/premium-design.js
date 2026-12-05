/* 0.36.14 — visible redesign, not merely border adjustments.
   Apply the same surface system after extension styles; no geometry changes to
   the measured navigation dock, recipe images or responsive grid tracks. */
export const PREMIUM_VISUAL_CSS = `
:host{
 --premium-visual-version:2;
 --premium-canvas:var(--bg);
 --premium-tile:var(--soft);
 --premium-depth:0 6px 24px rgba(23,46,41,.07);
 --premium-card-radius:24px;
 --premium-card-gap:16px;
 background:var(--premium-canvas);
}
:host(:not([data-device-accent])),:host([data-device-accent="green"]){
 --premium-canvas:#eef1f4;
}
:host([data-theme=dark]:not([data-device-accent])),:host([data-theme=dark][data-device-accent="green"]){
 --premium-canvas:#121619;--premium-depth:0 6px 24px rgba(0,0,0,.24);
}
@media(prefers-color-scheme:dark){
 :host(:not([data-theme]):not([data-device-accent])),:host(:not([data-theme])[data-device-accent="green"]){
  --premium-canvas:#121619;--premium-depth:0 6px 24px rgba(0,0,0,.24);
 }
}
:host([data-theme=dark]){--premium-depth:0 6px 24px rgba(0,0,0,.24)}
:host header:not(.access-header){background:var(--surface);border-bottom-color:var(--line)}
:host header .brand h1{font-size:clamp(20px,2.4vw,25px);font-weight:750;letter-spacing:-.045em}
:host header button.quick-create{background:var(--accent);color:var(--onaccent);border:0;border-radius:14px}
:host main{background:transparent}
:host nav.group-nav{background:var(--surface);border:1px solid var(--premium-border);box-shadow:var(--premium-depth);padding:6px;gap:4px;border-radius:20px}
:host nav.group-nav .nav-group>summary,:host nav.group-nav .nav-single{border-radius:14px}
:host nav.group-nav .active>summary,:host nav.group-nav .nav-single.active,:host nav.group-nav details[open]>summary{background:var(--accent);color:var(--onaccent)}
:host nav.group-nav:has(.nav-group[open]) .nav-group.active:not([open])>summary,:host nav.group-nav:has(.nav-group[open]) .nav-single.active{background:transparent;color:var(--muted)}
:host nav.group-nav .nav-icon{stroke-width:1.9}
:host main .pageintro{background:var(--hero);border:1px solid var(--line);border-inline-start:4px solid var(--accent);border-radius:var(--premium-card-radius);box-shadow:var(--premium-depth);padding:20px 24px;margin-block-end:20px}
:host main .pageintro h2{font-size:clamp(26px,3.8vw,40px);font-weight:750;letter-spacing:-.045em;line-height:1.16}
:host main .pageintro .eyebrow{font-size:11px;color:var(--accent)}
:host main .pageintro p{line-height:1.5}
:host main>section,:host main .dashboard-card,:host main .person-editor-card,:host main .task-editor-card,:host main .meal-day{border-radius:var(--premium-card-radius);box-shadow:var(--premium-depth)}
:host main :is(.settings-group,.recipe-import-card,.appearance-panel,.food-profile){border-radius:18px;border-color:var(--premium-border)}
:host main .dashboard-card{padding:20px;gap:12px}
:host main .dashboard-card-head>b{font-size:34px}
:host main .dashboard-icon,:host main .tile-icon{background:var(--accent-soft);color:var(--accent);border-radius:14px}
:host main .experience-today{background:transparent;border:0;box-shadow:none;padding:0;margin-block:0 20px}
:host main .experience-today-heading{background:var(--surface);border:1px solid var(--premium-border);border-radius:20px;padding:16px 20px;margin-block:0 16px;box-shadow:var(--premium-depth)}
:host main .experience-today-heading h2{font-size:clamp(22px,3vw,30px);letter-spacing:-.04em;margin-block:0 4px}
:host main .experience-today-heading>button{background:var(--accent);color:var(--onaccent);border-color:var(--accent)}
:host main .experience-today-grid .today-primary>.experience-today-tasks,
:host main .experience-today-grid .today-primary>.experience-today-quick,
:host main .experience-today-grid .today-secondary>.experience-agenda,
:host main .experience-today-grid .today-secondary>.intelligent-today{
 background:var(--surface);border:1px solid var(--premium-border);border-radius:var(--premium-card-radius);box-shadow:var(--premium-depth);padding:20px;margin:0;
}
:host main .experience-today-grid h3{font-size:18px;line-height:1.3}
:host main .experience-today-counts{gap:8px;margin-block:16px}
:host main .experience-today-counts>div,
:host main .experience-today-counts>div+div{background:var(--premium-tile)!important;border:0;border-radius:16px;padding:12px 10px;display:grid;align-content:start;gap:4px;min-width:0}
:host main .experience-today-counts>div[data-metric="done"]{background:var(--accent-soft)!important;color:var(--accent)}
:host main .experience-today-counts>div[data-metric="overdue"][data-positive="true"]{color:var(--danger)}
:host main .experience-today-counts .premium-metric-icon{width:24px;height:24px;color:inherit;display:block}
:host main .experience-today-counts strong{font-size:clamp(24px,5vw,36px);line-height:1.05;letter-spacing:-.05em}
:host main .experience-today-counts small{font-size:12px;line-height:1.25;color:var(--muted);overflow-wrap:anywhere}
:host main .premium-today-progress{display:grid;gap:8px;padding:12px 0 16px}
:host main .premium-today-progress .premium-progress-label{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}
:host main .premium-today-progress progress{width:100%;height:8px;accent-color:var(--accent)}
:host main .experience-next>div,:host main .experience-agenda-row{border-bottom-color:var(--premium-border);padding-block:12px}
:host main .experience-today-grid .head button{background:var(--accent-soft);border-color:transparent;color:var(--accent);border-radius:14px}
:host main .experience-today-quick .experience-quick button{background:var(--accent-soft);color:var(--accent);border-radius:14px}
:host main .shopping-quick,:host main .recipe-portion-box,:host main .private-metric{background:var(--soft);border-radius:18px}
:host main .shopping-row,:host main .catalog-row,:host main .private-row{border-color:var(--premium-border)}
:host main .recipe-thumb{border-radius:14px}
:host .mobile-dock{background:var(--surface);box-shadow:0 -4px 24px var(--shadow)}
:host .mobile-dock button[aria-current="page"]{background:var(--accent-soft);color:var(--accent);border-radius:12px}
@media(max-width:600px){
 :host{--premium-card-radius:20px}
 :host main .pageintro{padding:16px 14px;margin-block-end:16px}
 :host main .pageintro h2{font-size:clamp(25px,7vw,32px)}
 :host main .experience-today-heading{padding:14px}
 :host main .experience-today-grid .today-primary>.experience-today-tasks,
 :host main .experience-today-grid .today-primary>.experience-today-quick,
 :host main .experience-today-grid .today-secondary>.experience-agenda,
 :host main .experience-today-grid .today-secondary>.intelligent-today{padding:14px}
 :host main .dashboard-card{padding:14px}
 :host main .experience-today-counts>div,:host main .experience-today-counts>div+div{padding:10px 6px;gap:5px}
}
@media(forced-colors:active){
 :host main .experience-today-counts>div{border:1px solid CanvasText}
 :host nav.group-nav .active>summary,:host nav.group-nav .nav-single.active{outline:2px solid Highlight}
}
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

${PREMIUM_VISUAL_CSS}
`;
