// Alltagshub design rules (0.62.1). One place for type, buttons, fields, surfaces and progress.
// Loaded last, so these rules win over older layers. See docs/DESIGN-RULES.md.

export const RULES_CSS = String.raw`
:host main .shopping-category-group .market-category{font-size:13px;font-weight:600;color:var(--muted);margin:10px 0 2px;overflow-wrap:anywhere}
:host main .shopping-row .market-grip:not(#x){width:44px;min-width:44px;height:44px;flex:none;padding:0;border:0;box-shadow:none;cursor:grab;font-size:20px;color:var(--muted);background:transparent}
:host main [data-market] .market-grip{touch-action:none}
:host main .market-picker{width:100%;margin-block:8px}
:host main .shopping-category-group.market-target{background:var(--soft);border-radius:12px}
:host main .shopping-row.market-moving{opacity:.55}
:host main .shopping-quick .grocery-stepper:not(#x):not(#y) > input,:host main .shopping-quick .grocery-stepper:not(#x):not(#y) > button{border:0!important;border-radius:0!important;box-shadow:none!important;background:transparent!important;box-sizing:border-box;padding:0!important}
:host main .shopping-quick .grocery-stepper:not(#x):not(#y) > input{border-inline:1px solid var(--line)!important}
:host main .shopping-row .focused-row-actions[open]:not(#x){display:flex;align-items:center;gap:4px}
:host main .shopping-row .focused-row-actions[open]::details-content{display:contents}
:host main .shopping-row .focused-row-menu:not(#x){padding:0}
:host main .meal-list .meal-day .meal-entry:not(#x):not(#y){display:grid;grid-template-columns:minmax(0,1fr);align-content:start;align-items:start;padding:8px;gap:6px}
:host main .meal-list .meal-day .meal-entry:has(.week-meal-picture):not(#x):not(#y){grid-template-columns:40px minmax(0,1fr)}
:host main .meal-list .meal-day .meal-actions:not(#x):not(#y){grid-column:1/-1;display:flex;flex-wrap:wrap;gap:4px;max-width:100%;justify-content:flex-start}
:host main .meal-list .meal-entry .meal-entry-main:not(#x):not(#y){width:100%;min-width:0;box-sizing:border-box}

:host .progress-settings{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,210px),1fr));align-items:center;gap:12px;padding:12px 0;border:none;min-width:0}
:host .progress-settings label{min-width:0;overflow-wrap:anywhere}
:host .progress-settings select:not(._),:host .progress-settings input[type=number]{width:100%;min-height:44px;box-sizing:border-box}
:host .progress-photo{border-radius:50%;object-fit:cover;outline:3px solid transparent;outline-offset:2px;margin:6px}
:host .progress-photo[data-frame=sage]{outline-color:#468578}
:host .progress-photo[data-frame=gold]{outline-color:#bc8a26}
:host .progress-photo[data-frame=blue]{outline-color:#4980b0}
:host .progress-photo[data-frame=berry]{outline-color:#ac5480}
:host .progress-photo[data-frame=aurora]{outline-color:var(--accent);box-shadow:0 0 0 6px color-mix(in srgb,var(--accent) 18%,transparent)}
:host .progress-feedback{position:fixed;inset:auto 12px calc(88px + var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px)));width:fit-content;max-width:calc(100% - 24px);margin:auto;padding:10px 16px;box-sizing:border-box;background:var(--ink);color:var(--surface);border-radius:12px;z-index:20;pointer-events:none}
:host .progress-detail{display:grid;gap:8px;min-width:0;overflow-wrap:anywhere}
:host .progress-detail progress{width:100%;max-width:100%}
:host .progress-detail summary{cursor:pointer;min-height:44px;line-height:44px}

:host main .task-core-fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,180px),1fr));gap:12px;min-width:0}
:host main .task-detail-section{border-top:1px solid var(--line);padding-block:4px;min-width:0}
:host main .task-detail-section>summary{min-height:44px;display:flex;align-items:center;font-weight:600;cursor:pointer;overflow-wrap:anywhere;list-style:none}
:host main .task-detail-section>summary::before{content:'›';margin-inline-end:8px;color:var(--accent);font-size:20px}
:host main .task-detail-section[open]>summary::before{transform:rotate(90deg)}
:host main .task-detail-section[open]>:not(summary){margin-block:8px}

:host{
 --fs-display:28px;--fs-headline:20px;--fs-title:17px;--fs-body:15px;--fs-label:13px;--fs-caption:13px;--fs-micro:12px;--fs-input:16px;
 --btn-h:44px;--btn-radius:999px;--field-radius:12px;--card-radius:20px;
 --tonal:color-mix(in srgb,var(--ink) 6%,var(--surface));
 --tonal-strong:color-mix(in srgb,var(--ink) 11%,var(--surface));
 --line-strong:color-mix(in srgb,var(--ink) 20%,transparent);
 --danger-soft:color-mix(in srgb,var(--danger) 10%,var(--surface));
 --elev-1:0 1px 2px color-mix(in srgb,var(--ink) 5%,transparent),0 8px 24px -12px color-mix(in srgb,var(--ink) 18%,transparent);
}
/* Type scale */
:host :is(main,dialog) :is(h1,.workspace-title,.page-title){font-size:var(--fs-display);line-height:1.15;font-weight:720;letter-spacing:-.02em}
:host :is(main,dialog) h2{font-size:var(--fs-headline);line-height:1.25;font-weight:680;letter-spacing:-.01em}
:host :is(main,dialog) h3{font-size:var(--fs-title);line-height:1.3;font-weight:650;letter-spacing:-.005em}
:host :is(main,dialog) label{font-size:var(--fs-label);line-height:1.35;font-weight:600;color:var(--ink)}
:host :is(main,dialog) label:has(>input[type=checkbox],>input[type=radio]){font-size:var(--fs-body);font-weight:500}
:host :is(main,dialog) :is(small,.hint,.meta){font-size:var(--fs-caption);line-height:1.4}
:host :is(main,dialog) button,:host :is(main,dialog) summary,:host :is(main,dialog) a,:host :is(main,dialog) label,:host :is(main,dialog) h1,:host :is(main,dialog) h2,:host :is(main,dialog) h3{hyphens:manual;-webkit-hyphens:manual}

/* Buttons: tonal by default, filled accent for the one main action, no outlines */
:host :is(main,dialog) button:not([class]),:host :is(main,dialog) button[class=""],:host :is(main,dialog) button.active,:host :is(main,dialog) button.secondary{min-height:var(--btn-h);border-radius:var(--btn-radius);padding:10px 18px;font-size:var(--fs-body);font-weight:600;line-height:1.25;letter-spacing:0;border:1px solid transparent;background:var(--tonal);color:var(--ink);box-shadow:none;text-wrap:balance;transition:background-color .14s ease,transform .14s ease,box-shadow .14s ease}
:host :is(main,dialog) button:not([class]):hover:not([disabled]),:host :is(main,dialog) button[class=""]:hover:not([disabled]),:host :is(main,dialog) button.secondary:hover:not([disabled]){background:var(--tonal-strong)}
:host :is(main,dialog) button.active{background:var(--accent);color:var(--onaccent);box-shadow:0 1px 2px color-mix(in srgb,var(--accent) 30%,transparent)}
:host :is(main,dialog) button.active:hover:not([disabled]){background:color-mix(in srgb,var(--accent) 88%,var(--ink))}
:host :is(main,dialog) button:not([class]):active:not([disabled]),:host :is(main,dialog) button[class=""]:active:not([disabled]),:host :is(main,dialog) button.active:active:not([disabled]),:host :is(main,dialog) button.secondary:active:not([disabled]){transform:scale(.98)}
:host :is(main,dialog) button:not([class])[disabled],:host :is(main,dialog) button[class=""][disabled],:host :is(main,dialog) button.active[disabled],:host :is(main,dialog) button.secondary[disabled]{opacity:.45;cursor:not-allowed}
:host :is(main,dialog,nav,aside,header) :is(button,a,summary,input,select,textarea,[tabindex]):focus-visible{outline:3px solid var(--accent);outline-offset:2px;box-shadow:none}
/* Nobody who taps needs the frame. data-touch comes from drawPage and goes with the first key that moves the focus. */
:host([data-touch]) :is(button,a,summary,select,[tabindex]:not(input,textarea,[data-wall-item]),input:is([type=checkbox],[type=radio],[type=range],[type=file],[type=color])):focus-visible,:host([data-touch]) .recipe-favorite-filter>input:focus-visible+span{outline:none!important}
:host([data-touch]) :is(main,dialog) input:not([type=checkbox],[type=radio],[type=range],[type=file],[type=color]):not(.recipe-search-field>input):focus-visible,:host([data-touch]) :is(main,dialog) textarea:not(._):not(.recipe-search-field>input):focus-visible{outline-width:2px!important;outline-offset:-1px!important}
:host .recipe-search-field:focus-within{outline:3px solid var(--accent);outline-offset:2px}
/* The frame around icon and field shows the focus. A second ring inside it would be one too many. */
:host main .recipe-search-field>input:not(#x#y):focus,:host main .recipe-search-field>input:not(#x#y):focus-visible{outline:none!important;box-shadow:none!important}
@media (prefers-reduced-motion:reduce){:host *{animation-duration:.01ms!important;transition-duration:.01ms!important}}
:host :is(main,dialog) button[data-action*="delete"],:host :is(main,dialog) button[data-action*="remove"],:host :is(main,dialog) button.danger{color:var(--danger)}
:host :is(main,dialog) button[data-action*="delete"]:not([class]):not(#x),:host :is(main,dialog) button[data-action*="delete"][class=""]:not(#x),:host :is(main,dialog) button[data-action*="delete"].danger:not(#x),:host :is(main,dialog) button[data-action*="remove"]:not([class]):not(#x),:host :is(main,dialog) button[data-action*="remove"][class=""]:not(#x),:host :is(main,dialog) button[data-action*="remove"].danger:not(#x),:host :is(main,dialog) button.danger:not([class]):not(#x),:host :is(main,dialog) button.danger[class=""]:not(#x),:host :is(main,dialog) button.danger.danger:not(#x){background:var(--danger-soft)!important;border-color:transparent!important;color:var(--danger)}

:host :is(main,dialog) button:not([class]):not(:is(.workspace-sidebar,.nav-dropdown,.mobile-dock,.segmented,.my-task-filters,[role=tablist],.calendar-strip,.experience-quick,.child-dashboard) *),:host :is(main,dialog) button[class=""]:not(:is(.workspace-sidebar,.nav-dropdown,.mobile-dock,.segmented,.my-task-filters,[role=tablist],.calendar-strip,.experience-quick,.child-dashboard) *),:host :is(main,dialog) button.active:not(:is(.workspace-sidebar,.nav-dropdown,.mobile-dock,.segmented,.my-task-filters,[role=tablist],.calendar-strip,.experience-quick,.child-dashboard) *),:host :is(main,dialog) button.secondary:not(:is(.workspace-sidebar,.nav-dropdown,.mobile-dock,.segmented,.my-task-filters,[role=tablist],.calendar-strip,.experience-quick,.child-dashboard) *),:host :is(main,dialog) button.danger:not(:is(.workspace-sidebar,.nav-dropdown,.mobile-dock,.segmented,.my-task-filters,[role=tablist],.calendar-strip,.experience-quick,.child-dashboard) *),:host :is(main,dialog) .workspace-add:not(_):not(:is(.workspace-sidebar,.nav-dropdown,.mobile-dock,.segmented,.my-task-filters,[role=tablist],.calendar-strip,.experience-quick,.child-dashboard) *),:host :is(main,dialog) .experience-shopping-mode:not(_):not(:is(.workspace-sidebar,.nav-dropdown,.mobile-dock,.segmented,.my-task-filters,[role=tablist],.calendar-strip,.experience-quick,.child-dashboard) *),:host :is(main,dialog) .catalog-edit-action:not(_):not(:is(.workspace-sidebar,.nav-dropdown,.mobile-dock,.segmented,.my-task-filters,[role=tablist],.calendar-strip,.experience-quick,.child-dashboard) *){border-radius:var(--btn-radius)!important}
:host :is(main,dialog) button:not([class]):not([data-action*="delete"]):not([data-action*="remove"]):not(:is(.workspace-sidebar,.nav-dropdown,.mobile-dock,.segmented,.my-task-filters,[role=tablist],.calendar-strip,.experience-quick,.child-dashboard) *),:host :is(main,dialog) button[class=""]:not([data-action*="delete"]):not([data-action*="remove"]):not(:is(.workspace-sidebar,.nav-dropdown,.mobile-dock,.segmented,.my-task-filters,[role=tablist],.calendar-strip,.experience-quick,.child-dashboard) *),:host :is(main,dialog) button.secondary:not([data-action*="delete"]):not([data-action*="remove"]):not(:is(.workspace-sidebar,.nav-dropdown,.mobile-dock,.segmented,.my-task-filters,[role=tablist],.calendar-strip,.experience-quick,.child-dashboard) *),:host :is(main,dialog) .workspace-add:not(_):not([data-action*="delete"]):not([data-action*="remove"]):not(:is(.workspace-sidebar,.nav-dropdown,.mobile-dock,.segmented,.my-task-filters,[role=tablist],.calendar-strip,.experience-quick,.child-dashboard) *),:host :is(main,dialog) .experience-shopping-mode:not(_):not([data-action*="delete"]):not([data-action*="remove"]):not(:is(.workspace-sidebar,.nav-dropdown,.mobile-dock,.segmented,.my-task-filters,[role=tablist],.calendar-strip,.experience-quick,.child-dashboard) *),:host :is(main,dialog) .catalog-edit-action:not(_):not([data-action*="delete"]):not([data-action*="remove"]):not(:is(.workspace-sidebar,.nav-dropdown,.mobile-dock,.segmented,.my-task-filters,[role=tablist],.calendar-strip,.experience-quick,.child-dashboard) *){background:var(--tonal)!important;border-color:transparent!important;color:var(--ink)}
:host :is(main,dialog) button:not([class]):not([disabled]):not(:is(.workspace-sidebar,.nav-dropdown,.mobile-dock,.segmented,.my-task-filters,[role=tablist],.calendar-strip,.experience-quick,.child-dashboard) *):hover,:host :is(main,dialog) button[class=""]:not([disabled]):not(:is(.workspace-sidebar,.nav-dropdown,.mobile-dock,.segmented,.my-task-filters,[role=tablist],.calendar-strip,.experience-quick,.child-dashboard) *):hover,:host :is(main,dialog) button.secondary:not([disabled]):not(:is(.workspace-sidebar,.nav-dropdown,.mobile-dock,.segmented,.my-task-filters,[role=tablist],.calendar-strip,.experience-quick,.child-dashboard) *):hover,:host :is(main,dialog) .workspace-add:not(_):not([disabled]):not(:is(.workspace-sidebar,.nav-dropdown,.mobile-dock,.segmented,.my-task-filters,[role=tablist],.calendar-strip,.experience-quick,.child-dashboard) *):hover,:host :is(main,dialog) .experience-shopping-mode:not(_):not([disabled]):not(:is(.workspace-sidebar,.nav-dropdown,.mobile-dock,.segmented,.my-task-filters,[role=tablist],.calendar-strip,.experience-quick,.child-dashboard) *):hover,:host :is(main,dialog) .catalog-edit-action:not(_):not([disabled]):not(:is(.workspace-sidebar,.nav-dropdown,.mobile-dock,.segmented,.my-task-filters,[role=tablist],.calendar-strip,.experience-quick,.child-dashboard) *):hover{background:var(--tonal-strong)!important}
:host :is(main,dialog) button.danger{background:var(--danger-soft)!important;border-color:transparent!important;color:var(--danger)}
/* Older controls follow the same pills (0.62.0) */
:host :is(main,dialog) .calendar-setup-edit:not(._):not(#x),:host :is(main,dialog) .claim-button:not(._):not(#x),:host :is(main,dialog) .recipe-shop-button:not(._):not(#x),:host :is(main,dialog) .ai-reset:not(._):not(#x),:host :is(main,dialog) .actual-button:not(.icon-button):not(#x),:host :is(main,dialog) .org-related-link:not(._):not(#x){min-height:var(--btn-h);border-radius:var(--btn-radius)!important;padding:10px 18px;font-size:var(--fs-body);font-weight:600;line-height:1.25;border:1px solid transparent!important;background:var(--tonal)!important;color:var(--ink);box-shadow:none}
:host :is(main,dialog) .calendar-setup-edit:not([disabled]):not(#x):hover,:host :is(main,dialog) .claim-button:not([disabled]):not(#x):hover,:host :is(main,dialog) .recipe-shop-button:not([disabled]):not(#x):hover,:host :is(main,dialog) .ai-reset:not([disabled]):not(#x):hover,:host :is(main,dialog) .actual-button:not([disabled]):not(#x):hover,:host :is(main,dialog) .org-related-link:not([disabled]):not(#x):hover{background:var(--tonal-strong)!important}
:host :is(main,dialog) .actual-button.icon-button:not(#x){min-width:44px;min-height:44px;border-radius:999px!important;border:0!important;background:var(--tonal)!important;color:var(--ink)}
:host :is(main,dialog) :is(.task-options,.focused-row-actions)>summary:not(#x){min-width:44px;min-height:44px;display:inline-grid;place-items:center;padding:0 12px;border-radius:999px;border:0!important;background:var(--tonal);color:var(--ink);list-style:none;cursor:pointer;font-weight:700}
:host :is(main,dialog) :is(.task-options,.focused-row-actions)>summary::-webkit-details-marker{display:none}
:host :is(main,dialog) button.danger:not(#x),:host :is(main,dialog) button.danger-button:not(#x),:host :is(main,dialog) .dialog-danger:not(_):not(#x){border-radius:var(--btn-radius)!important;min-height:var(--btn-h);padding:10px 18px;font-size:var(--fs-body);font-weight:600}
:host :is(main,dialog) .maintenance-actions>button:not(#x){white-space:nowrap}
:host :is(main,dialog) button.danger-button:not(#x){background:var(--danger-soft)!important;border-color:transparent!important;color:var(--danger)}
:host :is(main,dialog) .organization-view a:not([class]){color:var(--ink);font-weight:600;text-decoration:underline;text-underline-offset:3px;min-height:44px;display:inline-flex;align-items:center}
:host :is(main,dialog) .search-hit{outline:3px solid var(--accent);outline-offset:4px;border-radius:12px;transition:outline-color .6s ease}
:host main.experience-shopping-focus [data-action="shopping-clear"]{display:none}
:host main .family-progress-item:not(#x){display:flex;flex-direction:column;align-items:stretch;gap:6px;padding:12px 14px;border:0!important;border-radius:16px!important;background:var(--tonal)!important;box-shadow:none;color:var(--ink);text-align:left;font:inherit;min-height:auto}
:host main .family-progress-item>:first-child:not(#x){margin:0;font-size:var(--fs-body);font-weight:650;color:var(--ink)}
:host main .family-progress-item>strong:not(#x){font-size:var(--fs-headline);font-weight:700}
:host main .family-progress-item.is-link:hover:not(#x){background:var(--tonal-strong)!important}
/* 0.62.0: no double separators */
:host main .workspace-family .workspace-family-row:has(+ .family-plan-shortcut):not(#x),:host main .workspace-family .workspace-family-row:last-of-type:not(#x){border-bottom:0}
:host main .shopping-quick .shopping-more-details:not(#x){border-top:0}
:host main :is(.challenge-analysis) .challenge-goal:not(#x){border-bottom:1px solid var(--line);padding-bottom:10px}
:host main .challenge-analysis .challenge-goal:last-child:not(#x){border-bottom:0}
:host main .challenge-analysis .challenge-goal progress:not(#x){margin:6px 0 2px}
/* 0.62.0: meal plan as one row per day with fixed lunch and dinner places */
:host main .meal-grid.meal-list:not(#x){display:flex;flex-direction:column;gap:8px;grid-template-columns:none}
:host main .meal-list .meal-day:not(#x){display:grid;grid-template-columns:120px minmax(0,1fr);gap:12px;align-items:start;padding:12px 14px;border-radius:16px;min-height:0;grid-column:auto}
:host main .meal-list .meal-day-date:not(#x){display:flex;flex-direction:column;gap:2px;padding-top:8px;min-width:0}
:host main .meal-list .meal-day-date strong:not(#x){font-size:var(--fs-body);font-weight:650;color:var(--ink)}
:host main .meal-list .meal-day-date span:not(#x){font-size:var(--fs-caption);color:var(--muted)}
:host main .meal-list .meal-day-date small:not(#x){font-size:var(--fs-micro);font-weight:650;color:var(--accent)}
:host main .meal-list .meal-today .meal-day-date strong:not(#x){color:var(--accent)}
:host main .meal-list .meal-day-past:not(#x){opacity:.72}
:host main .meal-list .meal-day-slots:not(#x){display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;min-width:0}
:host main .meal-list .meal-slot-add:not(#x){min-height:56px;width:100%;justify-content:flex-start;text-align:left;padding:8px 14px;border:1px dashed var(--line-strong)!important;border-radius:12px!important;background:transparent!important;color:var(--muted);font-size:var(--fs-label);font-weight:600}
:host main .meal-list .meal-slot-add:hover:not(#x){background:var(--tonal)!important;color:var(--ink)}
:host main .meal-list .meal-entry:not(#x){display:flex;align-items:center;gap:6px;min-height:56px;padding:4px 6px 4px 0;border:0;border-radius:12px;background:var(--tonal);min-width:0}
:host main .meal-list .meal-entry-main:not(#x){flex:1 1 auto;min-width:0;min-height:48px;display:flex;flex-direction:column;align-items:flex-start;justify-content:center;gap:1px;padding:6px 12px!important;border:0!important;border-radius:12px!important;background:transparent!important;color:var(--ink);text-align:left;font-weight:400}
:host main .meal-list .meal-entry-main strong:not(#x){font-size:var(--fs-body);font-weight:650;overflow-wrap:anywhere}
:host main .meal-list .meal-entry-main small:not(#x){font-size:var(--fs-micro);color:var(--muted);font-weight:400}
:host main .meal-list .meal-entry-main .meal-slot-name:not(#x){font-weight:650}
:host main .meal-list .meal-actions:not(#x){display:flex;gap:4px;flex:none;align-items:center}
:host main .meal-list .meal-entry:not(#x),:host main .meal-list .meal-actions:not(#x){flex-wrap:nowrap}
:host main .meal-list .week-meal-picture:not(#x){width:40px;height:40px;flex:0 0 40px;margin-left:8px;font-size:18px;border-radius:10px;overflow:hidden}
:host main .meal-list .week-meal-picture img:not(#x){width:100%;height:100%;object-fit:cover}
@media (max-width:1100px) and (min-width:601px){:host main .meal-list .meal-recipe-link span:not(#x){display:none}:host main .meal-list .meal-recipe-link:not(#x){width:40px;padding:0!important;justify-content:center}}
:host main .meal-list .meal-recipe-link:not(#x){min-height:40px;padding:6px 12px!important;display:inline-flex;align-items:center;gap:6px;border:0!important;border-radius:999px!important;background:var(--surface)!important;color:var(--ink);font-size:var(--fs-label);font-weight:600}
:host main .meal-list .meal-delete:not(#x){width:40px;height:40px;min-width:40px;min-height:40px;padding:0!important;display:grid;place-items:center;border:0!important;border-radius:999px!important;background:var(--danger-soft)!important;color:var(--danger)}
:host main .meal-list .action-icon:not(#x),:host main .week-controls .action-icon:not(#x){width:20px;height:20px}
:host main .week-controls>button:not(#x){min-width:44px;min-height:44px}
:host main .meal-templates .private-row:not(#x){border:0;padding:0;background:transparent;box-shadow:none}
:host main .alltagshub-ai:has(.meal-suggest-mode) .ai-main>summary:not(#x){display:none}
@media(max-width:900px){:host main .meal-list .meal-entry:not(#x){flex-wrap:wrap;align-items:flex-start}:host main .meal-list .meal-entry-main:not(#x){flex:1 1 100%;width:100%;box-sizing:border-box}:host main .meal-list .meal-actions:not(#x){flex:1 1 100%;flex-wrap:wrap;min-width:0;padding:0 6px 6px;box-sizing:border-box}:host main .meal-list .meal-actions button:not(#x){max-width:100%;white-space:normal;overflow-wrap:anywhere}}
@media (max-width:600px){:host main .meal-list .meal-day:not(#x){grid-template-columns:minmax(0,1fr);gap:8px}:host main .meal-list .meal-day-date:not(#x){flex-direction:row;align-items:baseline;gap:8px;padding:0}:host main .meal-list .meal-entry:not(#x){grid-column:1/-1}:host main .meal-list .meal-slot-add:not(#x){min-height:44px}}
:host main .meal-impact-preview:not(#x){border:0;padding:0;margin-block:8px}
:host main .meal-editor-actions:not(#x){justify-content:flex-start;border-top:0;padding-top:0}
/* 0.62.0: one look for disclosures inside cards */
:host main :is(section,.settings-group,.shopping-quick,.pantry-workspace,.alltagshub-ai) details:not(.nav-group,.header-more,.task-options,.focused-row-actions,.recipe-tools,.ai-main)>summary:not(#x){color:var(--ink);font-size:var(--fs-label);font-weight:600}
/* 0.62.0: smaller layout fixes from the second live audit */
:host main .shopping-editor label:has(>select:is([data-pantry-field="category"],[data-pantry-field="owner"])):not(#x){grid-column:1/-1}:host main .shopping-editor select[data-pantry-field="category"]:not(#x){width:100%}
:host main .pantry-actions:not(#x){display:flex;flex-wrap:wrap;gap:6px}
:host main .pantry-actions>button:not(#x){padding-inline:14px}
:host main .maintenance-row:not(#x){display:flex;flex-wrap:wrap;align-items:flex-start;justify-content:space-between;gap:12px}
:host main .maintenance-row .maintenance-actions:not(#x){display:flex;flex-direction:row;flex-wrap:wrap;justify-content:flex-end;gap:6px;max-width:100%}
:host main .maintenance-row .catalog-main:not(#x){flex:1 1 260px;min-width:0}
:host main .family-quick-actions>button:not(#x){display:inline-flex;flex-direction:row;align-items:center;justify-content:center;gap:6px}
:host main .org-shared-timers .org-fields>button:not(#x){align-self:end;height:auto;min-height:44px}
:host main p.empty:not(#x),:host main .private-row~p.empty:not(#x){margin:4px 0;padding:0;text-align:left;color:var(--muted);font-size:var(--fs-caption)}
:host main .org-card .org-detail:not(#x){margin:2px 0;font-size:var(--fs-caption);color:var(--muted)}
:host main .bank-preview:not(#x){display:grid;gap:8px;margin:8px 0;padding:12px 14px;border-radius:12px;background:var(--tonal)}
:host main .bank-preview p:not(#x){margin:0}
:host main .bank-setup ol:not(#x){margin:8px 0;padding-left:20px;display:grid;gap:6px}
:host main .bank-setup code:not(#x){word-break:break-all;font-size:var(--fs-caption)}
/* 0.62.0: hints on Today as one compact card */
:host main .today-attention .intelligent-today:not(#x){display:block;padding:4px 16px;background:var(--surface);border:1px solid var(--tile-hairline,var(--line));border-radius:16px}
:host main .today-attention .intelligent-today>h3:not(#x){margin:10px 0 2px;font-size:var(--fs-caption);font-weight:600;color:var(--muted)}
:host main .today-attention .intelligent-row:not(#x){min-height:52px;padding:8px 0;border:0;border-bottom:1px solid var(--line);border-radius:0;background:transparent}
:host main .today-attention .intelligent-row:last-child:not(#x){border-bottom:0}
:host main .today-attention .intelligent-row strong:not(#x){font-size:var(--fs-body)}
@media (max-width:600px){:host main .today-attention .intelligent-row button:not(#x){font-size:0;width:44px;min-width:44px;max-width:44px;padding:0}:host main .today-attention .intelligent-row button:not(#x)::after{content:"›";font-size:22px;line-height:1}}
:host :is(main,dialog) p.field-label{font-size:var(--fs-label);font-weight:600;color:var(--ink);margin:12px 0 6px}
:host :is(main,dialog) .appearance-modes>button[aria-pressed="true"]:not(#x){background:var(--surface)!important;color:var(--ink);font-weight:700;box-shadow:inset 0 0 0 2px var(--accent)}
:host :is(main,dialog) fieldset.weekly-food:not(#x),:host :is(main,dialog) fieldset.meal-diners:not(#x){border:1px solid var(--line);border-radius:var(--field-radius);padding:12px 14px;margin:12px 0;min-width:0}
:host :is(main,dialog) fieldset>legend:not(#x){font-size:var(--fs-label);font-weight:600;color:var(--ink);padding:0 6px}
:host :is(main,dialog) .shopping-budget :is(label,.fields)+button{margin-top:12px}
:host :is(main,dialog) .segmented,:host :is(main,dialog) .my-task-filters,:host :is(main,dialog) [role=tablist]{background:var(--tonal);border:0;border-radius:999px;padding:4px;gap:4px;box-shadow:none}
:host :is(main,dialog) :is(.segmented,.my-task-filters,[role=tablist])>button:not(#x){min-height:44px;border-radius:999px!important;background:transparent!important;border:0!important;color:var(--muted);font-size:14px;font-weight:600;padding:6px 12px;box-shadow:none;white-space:nowrap}
:host :is(main,dialog) :is(.segmented,.my-task-filters,[role=tablist])>button.active:not(#x),:host :is(main,dialog) :is(.segmented,.my-task-filters,[role=tablist])>button[aria-selected="true"]:not(#x),:host :is(main,dialog) :is(.segmented,.my-task-filters,[role=tablist])>button[aria-pressed="true"]:not(#x){background:var(--surface)!important;color:var(--ink)!important;box-shadow:0 1px 2px color-mix(in srgb,var(--ink) 12%,transparent),0 2px 8px -4px color-mix(in srgb,var(--ink) 25%,transparent)}
:host :is(main,dialog) .settings-tabs:not(#x){display:flex;flex-wrap:wrap;border-radius:20px}
:host :is(main,dialog) .settings-tabs>button:not(#x){flex:1 1 auto}
:host :is(main,dialog) .my-task-filters:not(#x){display:grid;grid-template-columns:repeat(5,minmax(0,1fr));overflow:visible}
:host :is(main,dialog) .my-task-filters>button:not(#x){padding:6px 4px;font-size:13px;min-width:0;overflow:hidden;text-overflow:ellipsis}
@media (max-width:600px){:host :is(main,dialog) .my-task-filters:not(#x){display:flex;flex-wrap:wrap;overflow:visible;border-radius:20px;max-width:100%;box-sizing:border-box}:host :is(main,dialog) .my-task-filters>button:not(#x){flex:1 1 auto;padding:6px clamp(4px,1.6vw,10px);overflow:visible;text-overflow:clip}}
:host main .workspace-sidebar button:not(#x){background:transparent!important;border:0!important;border-radius:10px!important;min-height:40px;padding:8px 12px;font-size:14px;font-weight:500;color:var(--ink);box-shadow:none}
:host main .workspace-sidebar button:not(#x):hover{background:var(--tonal)!important}
:host main .workspace-sidebar button[aria-current=page]:not(#x){background:var(--accent-soft)!important;color:var(--ink);font-weight:650}
:host main .workspace-sidebar .workspace-sidebar-label{font-size:12px;font-weight:600;color:var(--muted);letter-spacing:.02em;margin:14px 12px 4px}
:host main .workspace-sidebar .sidebar-compact-toggle:not(#x){color:var(--muted);font-size:13px;border-bottom:1px solid var(--line)!important;border-radius:0!important;margin-bottom:6px}
:host main .workspace-sidebar button.sidebar-compact-toggle[aria-expanded]::after{display:none!important}:host main .workspace-sidebar .sidebar-compact-toggle>span{white-space:nowrap}
:host main .experience-shopping-mode:not(#x){background:var(--accent)!important;color:var(--onaccent)!important;gap:8px;min-height:var(--btn-h);align-self:center}
:host :is(main,dialog) .head{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
:host :is(main,dialog) .head>h2,:host :is(main,dialog) .head>h3,:host :is(main,dialog) .head>strong{flex:1 1 auto;min-width:0}
:host :is(main,dialog) .head>button:not(#x){flex:0 0 auto;white-space:nowrap;min-width:max-content}
:host :is(main,dialog) .fields>div:has(>label>[data-field="mode"]){grid-column:1/-1;order:3;display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px}
@media (max-width:600px){:host :is(main,dialog) .catalog-filters select:not(#x),:host :is(main,dialog) .catalog-filters input:not(#x){min-height:40px;font-size:15px;padding-top:8px;padding-bottom:8px}}
/* Fields */
:host :is(main,dialog) input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=color]):not([type=file]):not([type=hidden]),:host :is(main,dialog) select:not(._._._._._._),:host :is(main,dialog) textarea:not(._._._._._._){min-height:var(--btn-h);border-radius:var(--field-radius);border:1px solid var(--line-strong);background:var(--surface);color:var(--ink);font-size:var(--fs-input);line-height:1.35;padding:10px 12px;box-sizing:border-box;max-width:100%}
:host :is(main,dialog) textarea{min-height:96px;resize:vertical}
:host :is(main,dialog) select:not([multiple]):not(#x){-webkit-appearance:none;appearance:none;padding-right:36px;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23888' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 12px center;background-size:16px;text-overflow:ellipsis}
:host :is(main,dialog) input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=color]):not([type=file]):not([type=hidden]),:host :is(main,dialog) select:not(._._._._._._),:host :is(main,dialog) textarea:not(._._._._._._){background-color:var(--surface)!important;border:1px solid var(--line-strong)!important}
:host :is(main,dialog) [class*="search-field"] input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=color]):not([type=file]):not([type=hidden]):not(#x){border:0!important;box-shadow:none!important;min-height:40px}
:host :is(main,dialog) .calendar-filters select:not([multiple]):not(#x){font-size:14px;padding:8px 26px 8px 10px;min-height:40px;background-position:right 8px center;background-size:14px}
:host :is(main,dialog) .recipe-import-card>summary{white-space:nowrap;justify-content:center;gap:8px}
:host :is(main,dialog) .recipe-import-card>summary::before,:host :is(main,dialog) .recipe-import-card>summary::after{display:none!important}
:host :is(main,dialog) input:focus,:host :is(main,dialog) select:focus,:host :is(main,dialog) textarea:focus{border-color:var(--accent)}
:host :is(main,dialog) ::placeholder{color:color-mix(in srgb,var(--muted) 80%,transparent)}
:host :is(main,dialog) label>input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=color]),:host :is(main,dialog) label>select:not(._._._._),:host :is(main,dialog) label>textarea:not(._._._._){display:block;width:100%;margin-top:6px;margin-bottom:0}
@supports (-webkit-touch-callout:none){:host :is(main,dialog) label>input[type=date]:not([hidden]):not(._._._._._._),:host :is(main,dialog) label>input[type=time]:not([hidden]):not(._._._._._._),:host :is(main,dialog) label>input[type=datetime-local]:not([hidden]):not(._._._._._._){display:flex;align-items:center}}

/* Surfaces */
:host :is(main,dialog) section:not(._),:host :is(main,dialog) .card:not(_),:host :is(main,dialog) details.experience-disclosure{border-radius:var(--card-radius)}
@media (max-width:600px){:host :is(main,dialog) section:not(._),:host :is(main,dialog) .card:not(_),:host :is(main,dialog) details.experience-disclosure{border-radius:16px}}

/* Progress */
:host :is(main,dialog) progress{-webkit-appearance:none;appearance:none;width:100%;height:8px;border:0;border-radius:999px;background:var(--tonal);overflow:hidden;accent-color:var(--accent)}
:host :is(main,dialog) progress::-webkit-progress-bar{background:var(--tonal);border-radius:999px}
:host :is(main,dialog) progress::-webkit-progress-value{background:var(--accent);border-radius:999px;transition:width .3s ease}
:host :is(main,dialog) progress::-moz-progress-bar{background:var(--accent);border-radius:999px}
:host main[data-meal-suggest="ai"] section.weekly-suggestions{display:none!important}
:host main[data-meal-suggest="local"] section.alltagshub-ai:not(.ai-locked){display:none!important}
:host section.weekly-suggestions>.head{flex-wrap:wrap;gap:var(--space-2,8px)}
:host .meal-suggest-mode{margin:0 0 var(--space-3,12px)}
:host .meal-suggest-mode button[disabled]{opacity:.5}
:host section.weekly-suggestions .ai-locked{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:12px;color:var(--muted);font-size:var(--fs-small,13px)}
:host section.weekly-suggestions .ai-locked p{margin:0;flex:1 1 220px}
:host main .offline-queue{margin:0 0 12px;padding:10px 14px;border-radius:12px;background:var(--tonal);color:var(--ink);font-size:var(--fs-small,13px)}
:host .automation-yaml{white-space:pre-wrap;overflow-wrap:anywhere;overflow:auto;max-width:100%;padding:12px;border-radius:12px;background:var(--tonal);font:13px/1.5 ui-monospace,SFMono-Regular,Menlo,monospace}
:host .automation-facts{display:grid;grid-template-columns:max-content 1fr;gap:4px 12px;margin:12px 0;font-size:var(--fs-small,13px)}
:host .automation-facts dt{font-weight:600}
:host .automation-facts dd{margin:0;color:var(--muted)}
:host main .shopping-budget{background:var(--surface);border:1px solid var(--line);border-radius:16px;padding:12px 16px;margin-top:12px;display:grid;gap:10px}
:host main .shopping-budget>summary{font-weight:600;min-height:44px;display:flex;align-items:center;cursor:pointer}
:host main .shopping-budget .advice-row{display:flex;align-items:center;gap:12px;padding:6px 0;border-top:1px solid var(--line)}
:host main .shopping-budget .advice-row small{flex:1}
:host main .shopping-budget .advice-row button{flex:none;margin-left:auto}
/* 0.62.1: the brand sits on top of the sidebar column, one surface from top to bottom */
@container ah-workspace (min-width:1100px){
:host(:not([data-mobile-layout])) header:has(+main.workspace-main):not(#x){padding-block:0;padding-inline-start:0;min-height:64px}
:host(:not([data-mobile-layout])) header:has(+main.workspace-main)>.brand:not(#x){order:-1;flex:0 0 240px;box-sizing:border-box;align-self:stretch;margin-block-end:-1px;padding-inline:20px 12px;background:var(--surface);border-inline-end:1px solid var(--line);transition:flex-basis .15s ease}
:host(:not([data-mobile-layout])) header:has(+main.workspace-main[data-sidebar-compact=true])>.brand:not(#x){flex-basis:64px;padding-inline:0;justify-content:center}
:host(:not([data-mobile-layout])) header:has(+main.workspace-main[data-sidebar-compact=true])>.brand>div{display:none}
:host([data-ha-docked]:not([data-mobile-layout])) header:has(+main.workspace-main)>button[data-action=menu]{display:none}
:host(:not([data-mobile-layout])) header:has(+main.workspace-main)>.brand+*{margin-inline-start:auto}
}
/* The side bar gets wider on a wide screen (premium-design.js), so the brand above it does as well. */
@container ah-workspace (min-width:1500px){:host(:not([data-mobile-layout])) header:has(+main.workspace-main:not([data-sidebar-compact=true]))>.brand:not(#x){flex-basis:260px}}
:host main .workspace-sidebar .sidebar-compact-toggle:not(#x){border-bottom:0!important;border-top:1px solid var(--line)!important;margin:8px 0 0;padding-top:12px}
/* 0.67.0 finance category rules */
:host main .bank-rules:not(#x){margin-top:12px;padding:4px 12px 12px;border:0;border-radius:14px;background:var(--soft)}
:host main .bank-rules>summary:not(#x){font-weight:600;min-height:44px;align-content:center;cursor:pointer}
:host main .bank-rules .private-row:not(#x){display:flex;flex-direction:row;align-items:center;gap:8px;border:0;padding:6px 0;background:transparent}
:host main .bank-rules .private-row-actions:not(#x){flex:none;width:auto;margin:0}
:host main .bank-rules .private-row-actions button:not(#x){width:auto;min-height:36px;padding:0 12px}
:host main .bank-rules .private-actions:not(#x){display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}
:host main .bank-rules .private-actions button:not(#x){flex:1 1 220px;white-space:normal}
:host .bank-rule-form{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,160px),1fr));gap:8px;margin-top:8px}
:host .bank-rule-form label{display:grid;gap:4px;font-size:var(--fs-label,13px);font-weight:600}
:host .bank-rule-form input,:host .bank-rule-form select{width:100%;box-sizing:border-box}
:host .finance-compare{display:block;margin-top:8px;color:var(--muted);font-size:var(--fs-caption,13px)}
/* 0.68.0 audit fixes */
:host [data-ai-test]:not(#x),:host [data-ai-save-activation]:not(#x){margin:4px 8px 4px 0}
:host .portion-shortcuts button:not(#x){white-space:nowrap;font-size:var(--fs-label,13px);padding-inline:10px}
/* My tasks: the date groups move as one block in page customizing. */
:host main .my-task-groups{display:grid;gap:var(--space-4,16px);min-width:0}
:host main .my-task-groups:empty{display:none}
:host main .my-task-groups>section{margin:0;min-width:0;border-radius:var(--tile-radius,17px);border:1px solid var(--tile-hairline,var(--line));box-shadow:none}
/* Buttons keep one line: rows wrap whole buttons instead of breaking their labels. */
:host main .meal-week>button[data-action=meal-toggle-extras],:host main .meal-week>button[data-action=meal-month-open]{display:inline-flex!important;align-items:center;width:auto!important;max-width:100%;margin:8px 8px 0 0!important;min-height:40px;white-space:nowrap}
:host main .ai-controls{display:flex;flex-wrap:wrap;gap:8px}
:host main .ai-controls>button{flex:1 1 auto;min-width:0;white-space:nowrap}
:host main .catalog-row .actual-button{white-space:nowrap;flex:none}
:host :is(main,dialog) .appearance-surfaces:not(#x){display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,150px),1fr));gap:8px;margin:8px 0 14px}
:host :is(main,dialog) .appearance-surfaces>button:not(#x){display:flex;align-items:center;gap:12px;min-width:0;min-height:76px;margin:0;padding:10px 12px;border:1px solid var(--line);border-radius:12px;background:none;box-shadow:none;color:var(--ink);text-align:start}
:host :is(main,dialog) .appearance-surfaces>button[aria-pressed="true"]:not(#x){border-color:var(--accent);background:var(--accent-soft)}
:host :is(main,dialog) .appearance-surfaces svg{flex:none;width:64px;height:52px;border-radius:6px;box-shadow:0 0 0 1px var(--line)}
:host :is(main,dialog) .appearance-surfaces span{display:grid;gap:2px;min-width:0}
:host :is(main,dialog) .appearance-surfaces strong{font-size:15px;font-weight:650}
:host :is(main,dialog) .appearance-surfaces small{font-size:13px;line-height:1.35;color:var(--muted);white-space:normal}
:host main .appearance-decor:not(#x){display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
:host main .appearance-decor>button:not(#x){min-width:0;width:100%;white-space:nowrap;padding-inline:4px;font-size:var(--fs-label,13px);overflow:hidden;text-overflow:ellipsis}
/* Support Alltagshub: star invitation first, further options below. */
:host main .support-block h3{margin:0 0 6px;font-size:var(--fs-title,17px)}
:host main .support-block h3:not(:first-child){margin-top:24px}
:host main .support-block .support-action{border-radius:999px;white-space:nowrap}
:host main .support-block .support-action.support-star{background:var(--accent);border-color:transparent;color:var(--onaccent,#fff)}
:host main .support-block .support-action.support-star:hover{background:color-mix(in srgb,var(--accent) 88%,var(--ink));color:var(--onaccent,#fff)}
/* Loose disclosures between cards get the same card surface as their neighbours. */
:host main details.org-family-timers:not(._):not(section *):not(#x),:host main details.progress-detail[data-progress-settings]:not(section *):not(#x){display:block;margin:0 0 var(--space-4,16px);padding:0 16px;border:1px solid var(--tile-hairline,var(--line));border-radius:var(--tile-radius,17px);background:var(--surface)}
:host main :is(details.org-family-timers,details.progress-detail[data-progress-settings]):not(section *)>summary:not(#x){min-height:52px;display:flex;align-items:center}
:host main details.org-family-timers:not(._)[open]:not(section *):not(#x),:host main details.progress-detail[data-progress-settings][open]:not(section *):not(#x){padding-bottom:16px}
/* Secondary actions: outline instead of a grey fill. One filled primary per area stays as it is. */
:host{--btn-line:color-mix(in srgb,var(--ink) 24%,var(--surface))}
:host :is(main,dialog) button:not([class]):not(.active,.danger-button,.hp-close,[aria-pressed="true"],[role=tab],[disabled]):not(.hp-body .hp-primary):not(:is(.segmented,.my-task-filters,[role=tablist],.mobile-dock,.nav-dropdown,.workspace-sidebar,.calendar-event-views,.calendar-week-strip,.calendar-more-list,.hp-tabs,.shopping-row) *):not(#x):not(#y),:host :is(main,dialog) button[class=""]:not(.active,.danger-button,.hp-close,[aria-pressed="true"],[role=tab],[disabled]):not(.hp-body .hp-primary):not(:is(.segmented,.my-task-filters,[role=tablist],.mobile-dock,.nav-dropdown,.workspace-sidebar,.calendar-event-views,.calendar-week-strip,.calendar-more-list,.hp-tabs,.shopping-row) *):not(#x):not(#y),:host :is(main,dialog) button.secondary:not(.active,.danger-button,.hp-close,[aria-pressed="true"],[role=tab],[disabled]):not(.hp-body .hp-primary):not(:is(.segmented,.my-task-filters,[role=tablist],.mobile-dock,.nav-dropdown,.workspace-sidebar,.calendar-event-views,.calendar-week-strip,.calendar-more-list,.hp-tabs,.shopping-row) *):not(#x):not(#y),:host :is(main,dialog) .calendar-setup-edit:not(_):not(.active,.danger-button,.hp-close,[aria-pressed="true"],[role=tab],[disabled]):not(.hp-body .hp-primary):not(:is(.segmented,.my-task-filters,[role=tablist],.mobile-dock,.nav-dropdown,.workspace-sidebar,.calendar-event-views,.calendar-week-strip,.calendar-more-list,.hp-tabs,.shopping-row) *):not(#x):not(#y),:host :is(main,dialog) .claim-button:not(_):not(.active,.danger-button,.hp-close,[aria-pressed="true"],[role=tab],[disabled]):not(.hp-body .hp-primary):not(:is(.segmented,.my-task-filters,[role=tablist],.mobile-dock,.nav-dropdown,.workspace-sidebar,.calendar-event-views,.calendar-week-strip,.calendar-more-list,.hp-tabs,.shopping-row) *):not(#x):not(#y),:host :is(main,dialog) .recipe-shop-button:not(_):not(.active,.danger-button,.hp-close,[aria-pressed="true"],[role=tab],[disabled]):not(.hp-body .hp-primary):not(:is(.segmented,.my-task-filters,[role=tablist],.mobile-dock,.nav-dropdown,.workspace-sidebar,.calendar-event-views,.calendar-week-strip,.calendar-more-list,.hp-tabs,.shopping-row) *):not(#x):not(#y),:host :is(main,dialog) .ai-reset:not(_):not(.active,.danger-button,.hp-close,[aria-pressed="true"],[role=tab],[disabled]):not(.hp-body .hp-primary):not(:is(.segmented,.my-task-filters,[role=tablist],.mobile-dock,.nav-dropdown,.workspace-sidebar,.calendar-event-views,.calendar-week-strip,.calendar-more-list,.hp-tabs,.shopping-row) *):not(#x):not(#y),:host :is(main,dialog) .actual-button:not(_):not(.active,.danger-button,.hp-close,[aria-pressed="true"],[role=tab],[disabled]):not(.hp-body .hp-primary):not(:is(.segmented,.my-task-filters,[role=tablist],.mobile-dock,.nav-dropdown,.workspace-sidebar,.calendar-event-views,.calendar-week-strip,.calendar-more-list,.hp-tabs,.shopping-row) *):not(#x):not(#y),:host :is(main,dialog) .org-related-link:not(_):not(.active,.danger-button,.hp-close,[aria-pressed="true"],[role=tab],[disabled]):not(.hp-body .hp-primary):not(:is(.segmented,.my-task-filters,[role=tablist],.mobile-dock,.nav-dropdown,.workspace-sidebar,.calendar-event-views,.calendar-week-strip,.calendar-more-list,.hp-tabs,.shopping-row) *):not(#x):not(#y),:host :is(main,dialog) .workspace-add:not(_):not(.active,.danger-button,.hp-close,[aria-pressed="true"],[role=tab],[disabled]):not(.hp-body .hp-primary):not(:is(.segmented,.my-task-filters,[role=tablist],.mobile-dock,.nav-dropdown,.workspace-sidebar,.calendar-event-views,.calendar-week-strip,.calendar-more-list,.hp-tabs,.shopping-row) *):not(#x):not(#y),:host :is(main,dialog) .catalog-edit-action:not(_):not(.active,.danger-button,.hp-close,[aria-pressed="true"],[role=tab],[disabled]):not(.hp-body .hp-primary):not(:is(.segmented,.my-task-filters,[role=tablist],.mobile-dock,.nav-dropdown,.workspace-sidebar,.calendar-event-views,.calendar-week-strip,.calendar-more-list,.hp-tabs,.shopping-row) *):not(#x):not(#y),:host :is(main,dialog) :is(.hp-dialog button):not(.active,.danger-button,.hp-close,[aria-pressed="true"],[role=tab],[disabled]):not(.hp-body .hp-primary):not(:is(.segmented,.my-task-filters,[role=tablist],.mobile-dock,.nav-dropdown,.workspace-sidebar,.calendar-event-views,.calendar-week-strip,.calendar-more-list,.hp-tabs,.shopping-row) *):not(#x):not(#y),:host :is(main,dialog) :is(.hp-entry button):not(.active,.danger-button,.hp-close,[aria-pressed="true"],[role=tab],[disabled]):not(.hp-body .hp-primary):not(:is(.segmented,.my-task-filters,[role=tablist],.mobile-dock,.nav-dropdown,.workspace-sidebar,.calendar-event-views,.calendar-week-strip,.calendar-more-list,.hp-tabs,.shopping-row) *):not(#x):not(#y),:host :is(main,dialog) :is(.calendar-planner-actions button):not(.active,.danger-button,.hp-close,[aria-pressed="true"],[role=tab],[disabled]):not(.hp-body .hp-primary):not(:is(.segmented,.my-task-filters,[role=tablist],.mobile-dock,.nav-dropdown,.workspace-sidebar,.calendar-event-views,.calendar-week-strip,.calendar-more-list,.hp-tabs,.shopping-row) *):not(#x):not(#y),:host :is(main,dialog) :is(.calendar-more-row button):not(.active,.danger-button,.hp-close,[aria-pressed="true"],[role=tab],[disabled]):not(.hp-body .hp-primary):not(:is(.segmented,.my-task-filters,[role=tablist],.mobile-dock,.nav-dropdown,.workspace-sidebar,.calendar-event-views,.calendar-week-strip,.calendar-more-list,.hp-tabs,.shopping-row) *):not(#x):not(#y),:host :is(main,dialog) :is(.calendar-filter-actions button):not(.active,.danger-button,.hp-close,[aria-pressed="true"],[role=tab],[disabled]):not(.hp-body .hp-primary):not(:is(.segmented,.my-task-filters,[role=tablist],.mobile-dock,.nav-dropdown,.workspace-sidebar,.calendar-event-views,.calendar-week-strip,.calendar-more-list,.hp-tabs,.shopping-row) *):not(#x):not(#y){background:transparent!important;border:1px solid var(--btn-line)!important;box-shadow:none!important;color:var(--ink)}
:host :is(main,dialog) button:not([class]):not(.active,.danger-button,[aria-pressed="true"],[disabled]):hover:not(#x):not(#y),:host :is(main,dialog) button[class=""]:not(.active,.danger-button,[aria-pressed="true"],[disabled]):hover:not(#x):not(#y),:host :is(main,dialog) button.secondary:not(.active,.danger-button,[aria-pressed="true"],[disabled]):hover:not(#x):not(#y),:host :is(main,dialog) .actual-button:not(_):not(.active,.danger-button,[aria-pressed="true"],[disabled]):hover:not(#x):not(#y),:host :is(main,dialog) :is(.hp-dialog button):not(.active,.danger-button,[aria-pressed="true"],[disabled]):hover:not(#x):not(#y),:host :is(main,dialog) :is(.hp-entry button):not(.active,.danger-button,[aria-pressed="true"],[disabled]):hover:not(#x):not(#y),:host :is(main,dialog) :is(.calendar-planner-actions button):not(.active,.danger-button,[aria-pressed="true"],[disabled]):hover:not(#x):not(#y),:host :is(main,dialog) :is(.calendar-more-row button):not(.active,.danger-button,[aria-pressed="true"],[disabled]):hover:not(#x):not(#y),:host :is(main,dialog) :is(.calendar-filter-actions button):not(.active,.danger-button,[aria-pressed="true"],[disabled]):hover:not(#x):not(#y){background:var(--tonal)!important}
:host :is(main,dialog) :is(.task-options,.focused-row-actions)>summary:not(#x):not(#y){background:transparent!important;border:1px solid var(--btn-line)!important}
:host :is(main,dialog) :is(.task-options,.focused-row-actions)>summary:hover:not(#x):not(#y){background:var(--tonal)!important}
/* Overdue tasks: a small "Catch up" action instead of a large label. */
:host :is(main,dialog) .task-options.task-overdue>summary:not(#x):not(#y){min-width:0;min-height:36px;padding:0 12px;font-size:var(--fs-label,13px);font-weight:600;line-height:1.2;white-space:nowrap;width:auto}
:host :is(main,dialog) .task-options.task-overdue[open]>summary:not(#x):not(#y){width:auto;margin-inline-start:0}
/* Tasks pages: one action row, secondary actions left, primary last. */
/* Progress settings inside Modules: a titled block, no browser fieldset frame. */
:host main fieldset.progress-settings:not(#x){min-width:0;margin:12px 0 0;padding:16px 0 0;border:0;border-top:1px solid var(--line);display:grid;gap:12px}
:host main fieldset.progress-settings>legend:not(#x){float:left;width:100%;margin:0 0 4px;padding:0;font-size:var(--fs-title,17px);font-weight:650;color:var(--ink)}
:host main fieldset.progress-settings>legend+*{clear:both}
:host main fieldset.progress-settings>small:not(#x){margin-top:-4px;color:var(--muted)}
:host main fieldset.progress-settings>details:not(#x){padding:0;border:0}
/* Milestones & history: compact head, two stat tiles, disclosures as a list. */
:host main .progress-detail .pd-head:not(#x){display:flex;align-items:center;gap:12px;margin:0 0 12px}
:host main .progress-detail .pd-head>.progress-photo:not(#x){width:44px;height:44px;margin:0;flex:none}
:host main .progress-detail .pd-head>h2:not(#x){margin:0;min-width:0}
:host main .progress-milestones .pd-stats:not(#x){display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px;margin:0 0 12px}
:host main .progress-milestones .pd-stat:not(#x){display:grid;gap:2px;padding:12px 14px;border:1px solid var(--line);border-radius:14px;background:var(--surface)}
:host main .progress-milestones .pd-stat>.pd-value:not(#x){font-size:var(--fs-headline,20px);font-weight:700;line-height:1.2;color:var(--ink)}
:host main .progress-milestones .pd-stat>small:not(#x){color:var(--muted);font-size:var(--fs-caption,13px)}
:host main .progress-milestones .pd-chips:not(#x){display:flex;flex-wrap:wrap;gap:6px;margin:0 0 8px}
:host main .progress-milestones .pd-list:not(#x){display:grid;margin-top:4px;border-top:1px solid var(--line)}
:host main .progress-milestones .pd-list>strong:not(#x){display:block;padding:12px 0 0}
:host main .progress-milestones .pd-list>details:not(#x){margin:0;padding:0;border:0;border-bottom:1px solid var(--line);border-radius:0;background:transparent}
:host main .progress-milestones .pd-list>details>summary:not(#x){display:flex;align-items:center;min-height:52px;padding:0;font-size:var(--fs-body,15px);font-weight:600;color:var(--ink)}
:host main .progress-milestones .pd-list>details[open]:not(#x){padding-bottom:12px}
:host main .progress-milestones .pd-list>details>p:not(#x),:host main .progress-milestones .pd-list>details>h3:not(#x){margin:0;padding:10px 0;border-top:1px solid color-mix(in srgb,var(--line) 70%,transparent);font-size:var(--fs-body,15px);line-height:1.4}
:host main .progress-milestones .pd-list>details>p:first-of-type:not(#x){border-top:0;padding-top:0;color:var(--muted);font-size:var(--fs-caption,13px)}
:host main .progress-milestones .pd-list>details>h3:not(#x){padding-top:16px;border-top:0;font-size:var(--fs-label,13px);font-weight:700;color:var(--muted);text-transform:none}
:host main .progress-milestones .pd-list>details>p small:not(#x){color:var(--muted);font-size:var(--fs-caption,13px)}
/* Calendar: views switcher, header menu, more views in the filter, compact holidays. */
:host main .calendar-more-menu:not(#x){position:relative}
:host main .calendar-more-menu>summary:not(#x){list-style:none;display:grid;place-items:center;width:44px;height:44px;border:1px solid var(--btn-line);border-radius:999px;background:transparent;color:var(--ink);cursor:pointer}
:host main .calendar-more-menu>summary::-webkit-details-marker{display:none}
:host main .calendar-more-menu>summary::before,:host main .calendar-more-menu>summary::after{content:none!important;display:none!important}
:host main .calendar-more-menu>summary svg{width:20px;height:20px}
:host main .calendar-more-menu>summary:focus-visible{outline:3px solid var(--accent);outline-offset:2px}
:host main .calendar-more-views:not(#x){display:grid;gap:8px;margin:4px 0 12px;padding:0 0 12px;border-bottom:1px solid var(--line)}
:host main .calendar-more-views>strong:not(#x){font-size:var(--fs-label,13px);font-weight:600;color:var(--muted)}
:host main .calendar-more-row:not(#x){display:flex;flex-wrap:wrap;gap:8px}
:host main .calendar-more-row :is(button):not(#x):not(#y){width:auto;min-height:40px;padding:8px 14px;font-size:var(--fs-label,13px);white-space:nowrap}
:host main .calendar-more-row>.hp-entry{display:contents}
:host main .regional-holiday-next:not(#x):not(#y){display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 8px;padding:2px 0!important;margin:0;border:0;border-radius:0;background:transparent!important;font-size:var(--fs-caption,13px)}
:host main .regional-holiday-next>b:not(#x){flex:none;font-size:var(--fs-caption,13px);font-weight:600;color:var(--muted)}
:host main .regional-holiday-next>span:not(#x){flex:0 1 auto;font-size:var(--fs-caption,13px);color:var(--ink)}
:host main .regional-note:not(#x){display:flex;flex-wrap:wrap;align-items:center;gap:4px 12px;margin:0;font-size:var(--fs-caption,13px);color:var(--muted)}
:host main .regional-note>button:not(#x){width:auto;min-height:44px;padding:4px 12px;font-size:var(--fs-caption,13px)}
:host main .regional-holiday-next>small:not(#x){font-size:var(--fs-caption,13px);color:var(--muted)}
`;


// Child dashboards: playful, colourful and big for young kids, calmer for teens.
export const KIDS_CSS = String.raw`
:host .child-dashboard{--kid-a:#ff8a3d;--kid-b:#ff5d8f;--kid-c:#ffd23f;--kid-ink:#2b2340;--kid-card:#ffffff;--kid-bg:linear-gradient(180deg,#e8f6ff 0%,#fff6e9 100%);font-family:ui-rounded,"SF Pro Rounded","Nunito","Segoe UI",system-ui,sans-serif;color:var(--kid-ink);background:var(--kid-bg);border-radius:28px}
:host .child-dashboard[data-child-dashboard="explorer"]{--kid-a:#2bb3a3;--kid-b:#5b6cff;--kid-c:#ffc94d;--kid-bg:linear-gradient(180deg,#e9f7f4 0%,#eef0ff 100%)}
:host .child-dashboard[data-child-dashboard="teen"]{--kid-a:#6d5efc;--kid-b:#c04dff;--kid-c:#ffd166;--kid-ink:#1f1d2b;--kid-bg:linear-gradient(180deg,#f3f2fb 0%,#f7f7fa 100%);font-family:inherit}
:host .child-dashboard .child-hero{background:linear-gradient(135deg,var(--kid-a),var(--kid-b));color:#fff;border:0;border-radius:28px;box-shadow:0 18px 40px -18px color-mix(in srgb,var(--kid-b) 70%,transparent);grid-template-columns:minmax(0,1fr)}
:host .child-dashboard .child-hero h2,:host .child-dashboard .child-hero p,:host .child-dashboard .child-hero small,:host .child-dashboard .child-hero strong{color:#fff}
:host .child-dashboard .child-hero-art{background:rgba(255,255,255,.22);width:72px;height:72px;border-radius:24px;font-size:40px;box-shadow:inset 0 0 0 2px rgba(255,255,255,.35)}
:host .child-dashboard .child-greeting h2{font-size:clamp(26px,6vw,34px);font-weight:800;letter-spacing:-.01em}
:host .child-dashboard .child-greeting p{font-size:16px;opacity:.95}
:host .child-dashboard .child-progress strong{font-size:40px;font-weight:800;color:#fff}
:host .child-dashboard progress{height:16px;background:rgba(255,255,255,.3);accent-color:var(--kid-c)}
:host .child-dashboard progress::-webkit-progress-bar{background:rgba(255,255,255,.3);border-radius:999px}
:host .child-dashboard progress::-webkit-progress-value{background:var(--kid-c);border-radius:999px}
:host .child-dashboard progress::-moz-progress-bar{background:var(--kid-c);border-radius:999px}
:host .child-dashboard .child-star-trail{color:var(--kid-c);font-size:32px;gap:6px;text-shadow:0 2px 0 rgba(0,0,0,.12)}
:host .child-dashboard .child-all-done{margin:4px 0 0;padding:10px 14px;border-radius:16px;background:rgba(255,255,255,.22);font-weight:800;font-size:18px}
:host .child-dashboard .child-tasks{background:transparent;border:0;box-shadow:none;padding:0}
:host .child-dashboard .child-tasks>h2,:host .child-dashboard .child-week-card>h2,:host .child-dashboard .child-week-card>h3{font-size:22px;font-weight:800;color:var(--kid-ink)}
:host .child-dashboard .child-task-card{background:var(--kid-card);border:0;border-radius:24px;padding:16px;box-shadow:0 10px 28px -16px color-mix(in srgb,var(--kid-ink) 45%,transparent)}
:host .child-dashboard .child-task-card>span:not(.child-task-icon){font-size:19px;font-weight:750;color:var(--kid-ink)}
:host .child-dashboard .child-task-icon{width:56px;height:56px;border-radius:18px;font-size:30px;background:color-mix(in srgb,var(--kid-c) 35%,#fff)}
:host .child-dashboard .child-task-card[data-completed="true"]{background:color-mix(in srgb,#2ecc71 14%,#fff);border:0}
:host .child-dashboard .child-task-card[data-completed="true"] .child-task-icon{background:#2ecc71;color:#fff;font-weight:800}
:host .child-dashboard .child-task-card[data-completed="true"]>span:not(.child-task-icon){text-decoration:line-through;text-decoration-thickness:2px;opacity:.7}
:host .child-dashboard :is(.child-task-card,.access-routine-step) button{min-height:52px;border-radius:999px;border:0;font-size:17px;font-weight:800;background:linear-gradient(135deg,var(--kid-a),var(--kid-b));color:#fff;box-shadow:0 8px 18px -10px var(--kid-b);transition:transform .12s ease}
:host .child-dashboard :is(.child-task-card,.access-routine-step) button:active{transform:scale(.96)}
:host .child-dashboard .child-task-card[data-completed="true"]>button{background:#fff;color:#1f8f50;box-shadow:inset 0 0 0 2px #2ecc71}
:host .child-dashboard .access-routine-step{background:color-mix(in srgb,var(--kid-c) 22%,#fff);border-radius:20px}
:host .child-dashboard .access-routine-step progress{background:rgba(0,0,0,.08)}
:host .child-dashboard .access-routine-step progress::-webkit-progress-bar{background:rgba(0,0,0,.08)}
:host .child-dashboard .access-routine-step progress::-webkit-progress-value{background:linear-gradient(90deg,var(--kid-a),var(--kid-b))}
:host .child-dashboard .child-week-card{background:var(--kid-card);border:0;border-radius:24px;padding:18px;box-shadow:0 10px 28px -16px color-mix(in srgb,var(--kid-ink) 45%,transparent)}
:host .child-dashboard .child-week-card>strong{color:var(--kid-b);font-size:36px;font-weight:800}
:host .child-dashboard .child-week-card progress{background:color-mix(in srgb,var(--kid-ink) 8%,#fff)}
:host .child-dashboard .child-week-card progress::-webkit-progress-bar{background:color-mix(in srgb,var(--kid-ink) 8%,#fff)}
:host .child-dashboard .child-week-card progress::-webkit-progress-value{background:linear-gradient(90deg,var(--kid-a),var(--kid-b))}
:host .child-dashboard .child-week-card progress::-moz-progress-bar{background:var(--kid-b)}
:host .child-dashboard .child-shopping{background:var(--kid-card);border:0;border-radius:22px;box-shadow:0 10px 28px -16px color-mix(in srgb,var(--kid-ink) 45%,transparent)}
:host main.child-dashboard[data-child-dashboard="teen"] .child-hero.child-hero{border-radius:22px;background:linear-gradient(135deg,var(--kid-a),var(--kid-b));color:#fff}
:host .child-dashboard[data-child-dashboard="teen"] :is(.child-task-card,.access-routine-step) button{font-size:15px;font-weight:700;min-height:44px}
:host .child-dashboard[data-child-dashboard="teen"] .child-task-card{border-radius:18px}
@media (prefers-reduced-motion:reduce){:host .child-dashboard *{transition:none!important}}
:host .child-dashboard .child-step-icon{display:block;font-size:56px;line-height:1.1;text-align:center;margin:8px 0}
:host .child-dashboard .child-step-strip{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin-top:10px;font-size:22px}
:host .child-dashboard .child-step-strip span{min-width:36px;min-height:36px;display:grid;place-items:center;border-radius:999px;background:rgba(255,255,255,.7)}
:host .child-dashboard .child-step-strip span[data-done="true"]{background:#fde68a;font-weight:700}
`;

// One "Suggest week" card with two sources: own recipes (local, always available) and AI (only when set up).
export function suggestModeSwitch(p,t,current,aiReady){
 const d=p.ownerDocument||document,wrap=d.createElement('div');wrap.className='segmented meal-suggest-mode';wrap.setAttribute('role','group');wrap.setAttribute('aria-label',t('Vorschläge aus','Suggestions from'));
 for(const [key,de,en] of [['local','Meine Rezepte','My Recipes'],['ai','Mit KI','With AI']]){
  const b=d.createElement('button');b.type='button';b.textContent=t(de,en);b.dataset.mealSuggestMode=key;b.setAttribute('aria-pressed',String(current===key));if(current===key)b.classList.add('active');
  if(key==='ai'&&!aiReady){b.disabled=true;b.setAttribute('aria-disabled','true')}
  b.addEventListener('click',e=>{e.stopPropagation();if(b.disabled||current===key)return;p.mealSuggestMode=key;if(key==='ai')p.mealSuggestOpenAI=true;p.render()});wrap.append(b)
 }
 return wrap
}

// Dashboard Studio (0.63.0) uses the shared theme tokens and the panel's available width.
// Normal mode stays calm: cards only. Edit controls exist only while editing.
export const STUDIO_CSS = String.raw`
:host .studio-customize:not(#x){display:inline-flex;align-items:center;gap:6px;min-height:var(--btn-h,44px);padding:0 16px;border:0;border-radius:var(--btn-radius,999px);background:var(--soft);color:var(--ink);font-weight:600;font-size:var(--fs-label,13px);cursor:pointer}
:host .studio-customize .studio-icon{width:16px;height:16px}
:host .studio-icon{width:18px;height:18px;flex:none}
:host .studio-live{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
:host .studio-toolbar[hidden]{display:block!important;height:0;margin:0;overflow:hidden}
:host .studio-toolbar[data-studio-editing=true]:not(#x){position:sticky;top:calc(var(--page-top) + 4px);z-index:6;display:grid;gap:8px;margin:0 0 16px;padding:12px 14px;border:1px solid var(--line);border-radius:var(--card-radius,20px);background:color-mix(in srgb,var(--bg) 88%,transparent);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);box-shadow:0 8px 24px rgba(0,0,0,.06)}
:host .studio-toolbar[data-studio-editing=true]:has(.studio-panel):not(#x){position:relative;top:auto}
:host .studio-editbar{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;min-width:0}
:host .studio-editbar-title{display:flex;align-items:center;gap:8px;min-width:0}
:host .studio-editbar-title strong{font-size:var(--fs-title,17px)}
:host .studio-device-chip{padding:3px 10px;border-radius:999px;background:var(--accent-soft);color:var(--ink);font-size:var(--fs-micro,12px);font-weight:600}
:host .studio-editbar-tools{display:flex;flex-wrap:wrap;gap:6px}
:host .studio-tool:not(#x){display:inline-flex;align-items:center;gap:6px;min-height:40px;padding:0 12px;border:1px solid var(--line);border-radius:var(--btn-radius,999px);background:var(--surface);color:var(--ink);font-size:var(--fs-label,13px);font-weight:600}
:host .studio-tool[aria-pressed=true]:not(#x){background:var(--accent-soft);border-color:transparent}
:host .studio-tool:disabled{opacity:.45}
:host .studio-icon-undo{transform:scaleX(-1)}
:host .studio-editbar-finish{display:flex;gap:8px;margin-inline-start:auto}
:host .studio-editbar-finish button{min-height:40px}
:host .studio-editbar-note{color:var(--muted);font-size:var(--fs-micro,12px)}
:host .studio-panel{display:grid;gap:10px;padding:14px;border-radius:16px;background:var(--surface);border:1px solid var(--line);max-height:min(60vh,560px);overflow:auto;overscroll-behavior:contain}
:host .studio-panel>p{margin:0;color:var(--muted);font-size:var(--fs-caption,13px)}
:host .studio-panel-head{display:flex;align-items:center;justify-content:space-between;gap:8px}
:host .studio-panel-head h3{margin:0;font-size:var(--fs-title,17px)}
:host .studio-panel-close:not(#x){width:40px;min-width:40px;height:40px;padding:0;border-radius:50%;background:var(--soft);border:0;font-size:20px}
:host .studio-panel input[type=search]{width:100%;box-sizing:border-box}
:host .studio-library-list{display:grid;gap:14px}
:host .studio-library-group h4{margin:0 0 6px;color:var(--muted);font-size:var(--fs-micro,12px);font-weight:600;text-transform:uppercase;letter-spacing:.04em}
:host .studio-library-group{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,260px),1fr));gap:8px}
:host .studio-library-group h4{grid-column:1/-1}
:host .studio-library-item{display:flex;align-items:center;gap:10px;padding:10px;border-radius:14px;background:var(--soft);min-width:0}
:host .studio-library-item>div{display:grid;gap:2px;min-width:0;flex:1}
:host .studio-library-item small{color:var(--muted);font-size:var(--fs-micro,12px)}
:host .studio-library-item>button{flex:none;min-height:40px}
:host .studio-library-icon{display:grid;place-items:center;width:36px;height:36px;border-radius:12px;background:var(--surface);color:var(--accent)}
:host .studio-preset-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,170px),1fr));gap:8px}
:host .studio-preset:not(#x){display:flex;flex-direction:column;align-items:flex-start;gap:4px;min-width:0;padding:10px;border:1px solid var(--line);border-radius:14px;background:var(--surface);color:var(--ink);text-align:start;white-space:normal}
:host .studio-preset small{color:var(--muted);font-weight:400;font-size:var(--fs-micro,12px)}
:host .studio-preset-preview{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:3px;width:100%;height:56px;margin-bottom:4px;padding:5px;box-sizing:border-box;border-radius:9px;background:var(--soft);align-content:start}
:host .studio-preset-preview i{grid-column:span 2;height:14px;background:var(--accent-soft);border-radius:3px}
:host .studio-preset-preview i[data-size=s]{grid-column:span 1}
:host .studio-preset-preview i[data-size=l]{grid-column:span 3}
:host .studio-preset-preview i[data-size=xl]{grid-column:1/-1}
:host .studio-transfer-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;min-width:0}
:host .studio-transfer-row select{flex:1 1 180px;min-width:0}
:host .studio-transfer-file{position:absolute;width:1px;height:1px;opacity:0;clip-path:inset(50%);overflow:hidden;pointer-events:none}
:host .studio-file-trigger:not(#x){font-size:var(--fs-body,15px);display:inline-flex;align-items:center;justify-content:center;min-height:var(--btn-h,44px);padding:0 16px;box-sizing:border-box;border-radius:var(--btn-radius,999px);background:var(--soft);color:var(--ink);cursor:pointer;font-weight:600}
:host .studio-transfer-row:has(.studio-transfer-file:focus-visible) .studio-file-trigger{outline:2px solid var(--accent);outline-offset:3px}
/* Grid: 12 columns on desktop, 6 on tablets and wall tablets, 2 on phones. */
:host .studio-grid:not(#x){display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:16px;align-items:stretch;min-width:0;margin:0}
:host .studio-widget{grid-column:span 6;min-width:0}
:host .studio-widget[data-studio-size=s]{grid-column:span 3}
:host .studio-widget[data-studio-size=l]{grid-column:span 9}
:host .studio-widget[data-studio-size=xl]{grid-column:1/-1}
:host .studio-grid[data-studio-device=tablet]:not(#x),:host .studio-grid[data-studio-device=kiosk]:not(#x){grid-template-columns:repeat(6,minmax(0,1fr))}
:host .studio-toolbar~*,:host .dashboard-hero{scroll-margin-top:80px}
:host :is(.studio-grid[data-studio-device=tablet],.studio-grid[data-studio-device=kiosk]) .studio-widget{grid-column:span 3}
:host :is(.studio-grid[data-studio-device=tablet],.studio-grid[data-studio-device=kiosk]) .studio-widget[data-studio-size=s]{grid-column:span 2}
:host :is(.studio-grid[data-studio-device=tablet],.studio-grid[data-studio-device=kiosk]) .studio-widget[data-studio-size=l]{grid-column:span 4}
:host :is(.studio-grid[data-studio-device=tablet],.studio-grid[data-studio-device=kiosk]) .studio-widget[data-studio-size=xl]{grid-column:1/-1}
:host .studio-grid[data-studio-device=mobile]:not(#x){grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
:host .studio-grid[data-studio-device=mobile] .studio-widget{grid-column:1/-1}
:host .studio-grid[data-studio-device=mobile] .studio-widget[data-studio-size=s]{grid-column:span 1}
:host .studio-grid[data-studio-device=mobile] .studio-widget[data-studio-size=s]:not([data-studio-phone-pair=true]){grid-column:1/-1}
@container ah-workspace (max-width:340px){:host .studio-grid .studio-widget:not(#x):not(#y){grid-column:1/-1}}
/* Cards */
:host .studio-widget:not(#x){position:relative;display:flex;flex-direction:column;gap:12px;box-sizing:border-box;padding:16px;border-radius:var(--card-radius,20px);background:var(--surface);border:1px solid var(--line);overflow-wrap:anywhere;min-height:132px}
:host .studio-widget-head{display:flex;align-items:center;gap:10px;min-width:0}
:host .studio-widget-head h3:not(#x){flex:1;margin:0;font-size:var(--fs-body,15px);font-weight:650;line-height:1.3;min-width:0}
:host .studio-widget-icon{display:grid;place-items:center;width:32px;height:32px;flex:none;border-radius:11px;background:var(--accent-soft);color:var(--ink)}
:host .studio-widget-icon .studio-icon{width:17px;height:17px}
:host .studio-open:not(#x){display:grid;place-items:center;width:44px;min-width:44px;height:44px;min-height:44px;padding:0;border:1px solid var(--btn-line,var(--line));border-radius:50%;background:transparent;color:var(--ink)}
:host .studio-open .studio-icon{width:16px;height:16px}
:host .studio-widget-body{display:flex;flex-direction:column;gap:10px;min-width:0;flex:1}
:host .studio-metric{display:grid;gap:2px}
:host .studio-metric strong{font-size:34px;line-height:1.05;font-weight:700;letter-spacing:-.02em}
:host .studio-metric small{color:var(--muted);font-size:var(--fs-caption,13px)}
:host .studio-metric-text strong{font-size:var(--fs-title,17px);line-height:1.3;letter-spacing:0}
:host .studio-meta{margin:0;color:var(--muted);font-size:var(--fs-caption,13px)}
:host .studio-next{display:grid;gap:2px;margin:auto 0 0;padding:10px 12px;border-radius:12px;background:var(--soft)}
:host .studio-next small{color:var(--muted);font-size:var(--fs-micro,12px)}
:host .studio-list{display:grid;gap:4px;margin:0;padding:0;list-style:none}
:host .studio-widget[data-studio-size=xl] .studio-list:not(.studio-people){grid-template-columns:repeat(2,minmax(0,1fr));column-gap:20px}
:host .studio-grid[data-studio-device=mobile] .studio-widget .studio-list:not(#x){grid-template-columns:1fr}
:host .studio-row{display:flex;align-items:center;gap:10px;min-width:0;min-height:44px;padding:4px 0;flex-wrap:wrap}
:host .studio-row .workspace-row-check{flex:none}
:host .studio-row-copy{display:grid;gap:1px;min-width:0;flex:1}
/* A small card needs its width for the title, not for the symbol. */
:host .studio-widget[data-studio-size=s] .studio-widget-head .studio-widget-icon{display:none}
:host .studio-widget[data-studio-size=s] .studio-widget-head h3{overflow-wrap:break-word;word-break:normal;hyphens:auto}
:host .studio-widget[data-studio-size=s] .studio-widget-head .studio-open:not(#x){margin-inline-end:-10px;border-color:transparent}
:host .studio-row-action:not(#x){flex:none;min-height:44px;padding:0 14px;border:1px solid var(--btn-line,var(--line));border-radius:999px;background:transparent;color:var(--ink);font-size:var(--fs-label,13px)}
:host .studio-row-actions{display:flex;flex-wrap:wrap;gap:8px}
:host .studio-share .studio-progress{width:100%;margin-top:4px}
:host .studio-row-copy strong{font-size:var(--fs-body,15px);font-weight:600;line-height:1.3}
:host .studio-row-copy small{color:var(--muted);font-size:var(--fs-caption,13px)}
:host .trip-due-row:not(#x){display:flex;flex-wrap:wrap;align-items:center;gap:4px 12px;min-width:0}
:host .trip-due-copy:not(#x):not(#y){display:grid;gap:1px;flex:1 1 190px;min-width:0;min-height:44px;align-content:center;margin:0;padding:4px 0;border:0;background:none;box-shadow:none;color:var(--ink);text-align:start;white-space:normal;cursor:pointer}
:host .trip-due-copy>*{overflow-wrap:anywhere}
:host .trip-due-copy strong{font-size:var(--fs-body,15px);font-weight:600;line-height:1.3}
:host .trip-due-copy>small:not(#x):not(#y){justify-self:start;margin:0;text-align:start;color:var(--muted);font-size:var(--fs-caption,13px);font-weight:400;white-space:normal}
:host .trip-due-pay:not(#x):not(#y){flex:0 1 auto;width:auto;min-height:44px;margin:0;padding:4px 16px;border:1px solid color-mix(in srgb,var(--ink) 28%,transparent);border-radius:12px;background:none;color:var(--ink);font-size:14px;font-weight:600;white-space:normal}
:host .studio-task.done .studio-row-copy strong{color:var(--muted);text-decoration:line-through}
:host .studio-time{flex:none;min-width:56px;padding:4px 8px;border-radius:8px;background:var(--soft);font-size:var(--fs-caption,13px);font-weight:600;text-align:center}
:host .studio-widget-body>.studio-progress{flex:0 0 6px;max-height:6px;min-height:6px}
:host .studio-progress{flex-basis:100%;width:100%;height:6px;border:0;border-radius:999px;overflow:hidden;background:var(--soft);accent-color:var(--accent)}
:host .studio-progress::-webkit-progress-bar{background:var(--soft);border-radius:999px}
:host .studio-progress::-webkit-progress-value{background:var(--accent);border-radius:999px}
:host .studio-avatar{display:grid;place-items:center;width:32px;height:32px;flex:none;border-radius:50%;background:var(--accent-soft);font-weight:700;font-size:var(--fs-caption,13px)}
:host .studio-widget:not([data-studio-size=m]) .studio-people{grid-template-columns:repeat(auto-fill,minmax(min(100%,180px),1fr));column-gap:16px}
:host .studio-week{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px}
:host .studio-day{display:grid;justify-items:center;gap:2px;padding:6px 0;border-radius:12px}
:host .studio-day small{color:var(--muted);font-size:var(--fs-micro,12px)}
:host .studio-day strong{font-size:var(--fs-body,15px)}
:host .studio-day.today{background:var(--accent);color:var(--onaccent,#fff)}
:host .studio-day.today small{color:inherit;opacity:.85}
:host .studio-empty-text{margin:0;color:var(--muted);font-size:var(--fs-caption,13px)}
:host .studio-more:not(#x),:host .studio-action:not(#x){align-self:flex-start;min-height:44px;padding:0 16px;border:1px solid var(--btn-line,var(--line));border-radius:999px;background:transparent;color:var(--ink);font-size:var(--fs-label,13px);font-weight:600}
:host .studio-quick{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:8px}
:host .studio-quick-action:not(#x){display:grid;justify-items:center;gap:6px;min-height:76px;padding:10px 6px;border:0;border-radius:14px;background:var(--soft);color:var(--ink);font-size:var(--fs-label,13px);font-weight:600}
:host .studio-hints{display:grid;gap:2px}
:host .studio-note{margin:0;white-space:pre-wrap;font-size:var(--fs-body,15px);line-height:1.45}
:host .studio-options-wide .studio-option:has(textarea){grid-column:1/-1}
:host .studio-option textarea{width:100%;box-sizing:border-box;min-height:88px;resize:vertical;font:inherit}
:host main .studio-hints .intelligent-row:not(#x){border:0;padding-inline:0}
:host .studio-empty{grid-column:1/-1;margin:0;padding:24px;border:1px dashed var(--line);border-radius:var(--card-radius,20px);color:var(--muted);text-align:center}
/* Edit mode */
:host .studio-widget.studio-editing:not(#x){border:1.5px dashed color-mix(in srgb,var(--accent) 45%,var(--line));padding-top:10px;transition:transform .15s ease,opacity .15s ease}
:host .studio-editing .studio-widget-body,:host .studio-editing .studio-widget-head{opacity:.72}
:host .studio-controls{display:flex;align-items:center;gap:6px;min-width:0;flex-wrap:wrap}
:host .studio-grip:not(#x){display:grid;place-items:center;width:40px;min-width:40px;height:40px;padding:0;border:0;border-radius:12px;background:var(--soft);color:var(--muted);cursor:grab;touch-action:none;user-select:none;-webkit-user-select:none;letter-spacing:-2px;font-weight:700}
:host .studio-sizes{display:inline-flex;padding:3px;border-radius:999px;background:var(--soft);gap:2px}
:host .studio-size:not(#x){min-width:36px;min-height:34px;padding:0 8px;border:0;border-radius:999px;background:transparent;color:var(--muted);font-size:var(--fs-micro,12px);font-weight:700}
:host .studio-size[aria-pressed=true]:not(#x){background:var(--surface);color:var(--ink);box-shadow:0 1px 3px rgba(0,0,0,.12)}
:host .studio-size-select{display:none}
:host .studio-gear:not(#x),:host .studio-remove:not(#x){display:grid;place-items:center;width:40px;min-width:40px;height:40px;padding:0;border:0;border-radius:50%;background:var(--soft);color:var(--ink)}
:host .studio-gear[aria-pressed=true]:not(#x){background:var(--accent-soft)}
:host .studio-remove:not(#x){margin-inline-start:auto;font-size:20px}
:host .studio-gear{margin-inline-start:auto}
:host .studio-gear+.studio-remove:not(#x){margin-inline-start:0}
:host .studio-options{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,150px),1fr));gap:8px;padding:10px;border-radius:14px;background:var(--soft)}
:host .studio-option{display:grid;gap:4px;font-size:var(--fs-label,13px);font-weight:600}
:host .studio-option select{width:100%;min-width:0}
:host .studio-options small{grid-column:1/-1;color:var(--muted);font-size:var(--fs-micro,12px)}
:host .studio-widget.studio-drop-target:not(#x){outline:2px solid var(--accent);outline-offset:3px}
:host .studio-widget.studio-dragging:not(#x){opacity:.55;transform:scale(.98)}
:host .studio-resize{position:absolute;inset-inline-end:6px;inset-block-end:6px;width:18px;height:18px;border-inline-end:3px solid color-mix(in srgb,var(--accent) 55%,transparent);border-block-end:3px solid color-mix(in srgb,var(--accent) 55%,transparent);border-end-end-radius:6px;cursor:ew-resize;touch-action:none}
:host .studio-widget.studio-resizing:not(#x){outline:2px dashed var(--accent);outline-offset:3px}
:host .studio-grid[data-studio-device=mobile] .studio-sizes{display:none}
:host .studio-grid[data-studio-device=mobile] .studio-size-select{display:block;width:auto;min-width:72px;min-height:40px}
:host .studio-grid[data-studio-device=mobile] .studio-widget.studio-editing:not(#x){grid-column:1/-1}
:host .studio-toolbar button:focus-visible,:host .studio-toolbar select:focus-visible,:host .studio-toolbar input:focus-visible,:host .studio-toolbar summary:focus-visible,:host .studio-toolbar label:focus-visible,:host .studio-widget button:focus-visible,:host .studio-widget select:focus-visible{outline:2px solid var(--accent);outline-offset:3px}
/* Wall tablet */
:host main .studio-wall-header{display:flex!important;flex-wrap:wrap;align-items:center;gap:12px;margin:12px 0;padding:16px;box-sizing:border-box;background:var(--surface);border:1px solid var(--line);border-radius:var(--card-radius,20px)}
:host .studio-wall-header h2{flex:1 1 200px;margin:0}
:host .studio-wall-header .experience-quick{flex-basis:100%}
:host .studio-grid[data-studio-device=kiosk] .studio-metric strong{font-size:44px}
:host .studio-grid[data-studio-device=kiosk] .studio-row-copy strong{font-size:var(--fs-title,17px)}
:host .studio-grid[data-studio-device=kiosk] button,:host .studio-grid[data-studio-device=kiosk] select{min-height:52px}
:host .today-card-options label[hidden],:host [data-today-card-reset][hidden]{display:none!important}
@media (max-width:600px){
 :host .studio-toolbar[data-studio-editing=true]:not(#x){top:56px;padding:10px;border-radius:16px}
 :host .studio-editbar-tools{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));width:100%;gap:6px}
 :host .studio-tool:not(#x){flex-direction:column;justify-content:center;gap:3px;min-height:56px;padding:6px 2px;border-radius:14px;font-size:var(--fs-micro,12px)}
 :host .studio-editbar-finish{width:100%}
 :host .studio-editbar-finish button{flex:1}
 :host .studio-editbar-title strong{font-size:var(--fs-body,15px)}
}
@media (prefers-reduced-motion:reduce){:host .studio-widget:not(#x){transition:none}}
`;

// Fullscreen wall display: maintain keyboard visibility and usable PIN controls on small screens.
export const WALL_ACCESS_CSS=String.raw`
@media(max-width:600px){:host .wall:not([data-wall-layout-view]) .wall-season{display:none}}
/* A phone held sideways is only as high as one hand: time, date, display and person share one line. */
@media(orientation:landscape) and (max-height:520px){
 :host .wall:not(.is-room,[data-wall-layout-view]){gap:10px;padding:10px max(16px,var(--safe-area-inset-right,env(safe-area-inset-right,0px))) 0 max(16px,var(--safe-area-inset-left,env(safe-area-inset-left,0px)))}
 :host .wall:not(.is-room,[data-wall-layout-view])>.wall-top{flex-wrap:nowrap;align-items:center;gap:12px}
 :host .wall:not(.is-room,[data-wall-layout-view])>.wall-top>.wall-when{display:grid;gap:0;flex:none;padding:0;background:none}
 :host .wall:not(.is-room,[data-wall-layout-view])>.wall-top .wall-clock:not(#x#y#z){font-size:28px;line-height:1.1}
 :host .wall:not(.is-room,[data-wall-layout-view])>.wall-top .wall-date{font-size:13px;line-height:1.2;white-space:nowrap}
 :host .wall:not(.is-room,[data-wall-layout-view])>.wall-top>.wall-season{display:none}
 :host .wall:not(.is-room,[data-wall-layout-view])>.wall-top>.wall-alerts{flex:1 1 0;min-width:0;max-height:60px;margin:0;font-size:14px;line-height:1.25}
 :host .wall:not(.is-room,[data-wall-layout-view])>.wall-top>.wall-alerts>*{padding:6px 12px;border-radius:14px}
 :host .wall:not(.is-room,[data-wall-layout-view])>.wall-top .wall-profile-hint{display:none}
 :host .wall:not(.is-room,[data-wall-layout-view])>.wall-top .wall-profile-name{max-width:150px;overflow:hidden;text-overflow:ellipsis}
 :host .wall:not(.is-room,[data-wall-layout-view])>.wall-top .wall-display-choice:not(#x#y#z){min-height:44px;max-inline-size:200px;gap:8px;padding:0 12px}
 :host .wall:not(.is-room,[data-wall-layout-view])>.wall-top .wall-display-caption{position:absolute;inline-size:1px;block-size:1px;overflow:hidden;clip-path:inset(50%)}
 :host .wall:not(.is-room,[data-wall-layout-view])>.wall-top .wall-exit:not(#x#y),:host .wall:not(.is-room,[data-wall-layout-view])>.wall-top .wall-profile-switch:not(#x#y){height:44px;min-height:44px}
 :host .wall:not(.is-room,[data-wall-layout-view])>.wall-top .wall-exit:not(#x#y){width:44px;flex:none}
 :host .wall:not(.is-room,[data-wall-layout-view])>.wall-top .wall-profile-switch .wall-avatar{width:34px;height:34px}
 :host .wall:not(.is-room,[data-wall-layout-view]) .wall-main,:host .wall:not(.is-room,[data-wall-layout-view]) .wall-side{padding-bottom:max(10px,var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px)))}
 :host .wall:not(.is-room,[data-wall-layout-view]) .wall-person,:host .wall:not(.is-room,[data-wall-layout-view]) .wall-card{border-radius:18px;padding:12px 14px}
 :host .wall:not(.is-room,[data-wall-layout-view]) .wall-person-head .wall-avatar{width:38px;height:38px}
 :host .wall:not(.is-room,[data-wall-layout-view]) .wall-task{min-height:52px;padding:6px 12px;border-radius:14px}
 :host .wall:not(.is-room,[data-wall-layout-view]) .wall-check{width:28px;height:28px}
 :host .wall .wall-cal-bar{flex-wrap:nowrap;gap:12px}
 :host .wall .wall-cal-bar h2:not(#x#y#z){flex:0 1 auto;font-size:16px;white-space:nowrap}
 :host .wall .wall-cal-bar .segmented:not(#x#y#z){margin-inline-start:auto}
}
@media(max-width:600px),(orientation:landscape) and (max-height:520px){:host .wall .wall-cal-people{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;scroll-snap-type:x proximity}:host .wall .wall-cal-people>*{flex:none;scroll-snap-align:start}}

:host .wall :is(button,[tabindex="0"]):focus-visible{outline:3px solid var(--accent,#3563d8);outline-offset:3px}
:host .wall-avatar,:host .member-avatar-photo{position:relative;overflow:hidden;border-radius:50%}
:host .member-avatar-controls{display:flex;align-items:end;flex-wrap:wrap;gap:8px;margin-block:12px}
:host .member-avatar-controls label{flex:1 1 200px;min-width:0}
:host .member-avatar-controls input{max-width:100%;min-width:0}
:host .member-avatar-controls small{flex:1 0 100%;overflow-wrap:anywhere}
:host .wall-avatar-photo{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;border-radius:inherit}
:host .wall-body[data-wall-density=compact] .wall-card,:host .wall-body[data-wall-density=compact] .wall-person{padding:12px;gap:8px}
:host .wall-body[data-wall-density=spacious] .wall-card,:host .wall-body[data-wall-density=spacious] .wall-person{padding:24px;gap:16px}
:host .wall-card[data-wall-card-size=compact]{padding:12px}
:host .wall-card[data-wall-card-size=large]{min-height:180px;padding:24px}
:host .wall-body[data-wall-size=stacked]{overflow:auto;align-content:start}
:host .wall-body[data-wall-size=stacked] .wall-main,:host .wall-body[data-wall-size=stacked] .wall-side{overflow:visible}
:host .wall-forecast{display:grid;grid-template-columns:repeat(auto-fit,minmax(56px,1fr));gap:8px;margin-top:12px;padding-top:12px;border-top:1px solid var(--line)}
:host .wall-forecast-day{display:grid;align-content:start;gap:4px;text-align:center;min-width:0;font-size:var(--fs-caption,13px)}
:host .wall-forecast-day strong{font-size:var(--fs-title,17px)}
:host .wall-forecast-day small{overflow-wrap:anywhere;color:var(--muted)}
:host .wall-profile-editor{display:grid;gap:12px;padding:16px;border:1px solid var(--line);border-radius:var(--radius-control,12px);min-width:0}
:host .wall-profile-editor input:not([type=checkbox]){width:100%;min-width:0;box-sizing:border-box}
:host .wall-profile-order{display:grid;grid-template-columns:minmax(0,1fr) minmax(64px,100px) auto auto;gap:8px;align-items:center}
:host .wall-profile-order select{min-width:0;width:100%}
@media(max-width:420px){:host .wall-profile-order{grid-template-columns:minmax(0,1fr) auto auto}:host .wall-profile-order select{grid-row:2;grid-column:1/-1;max-width:100%}}

:host .wall-profile-order button{min-width:44px}
@media(max-width:820px) and (orientation:portrait),(max-width:560px){:host .wall-body:not(.wall-single)[data-wall-size]{grid-template-columns:minmax(0,1fr);overflow:auto}}
 :host .wall-alerts{display:grid;gap:8px;max-height:24vh;overflow:auto;overflow-wrap:anywhere;min-width:0}
:host .wall-saver .wall-alerts{position:absolute;inset:16px 16px auto;z-index:3;background:var(--surface);color:var(--text);padding:12px;border-radius:16px}
:host main [data-sources] select[multiple]{min-height:132px;width:100%}
:host .hp-dialog button[hidden]{display:none!important}
:host .wall-top .wall-quick-actions{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:8px;align-items:center;margin-left:auto;max-width:60%}
:host .wall-action-button{min-height:44px;padding:8px 16px;border:1px solid var(--line);border-radius:999px;background:var(--surface);color:var(--ink);font:inherit;white-space:normal;overflow-wrap:anywhere;cursor:pointer}
:host .wall-action-overlay{position:absolute;inset:0;z-index:3;background:rgba(0,0,0,.5);display:grid;place-items:center;padding:16px;overflow:auto}
:host .wall-action-panel{display:grid;gap:16px;width:min(100%,520px);box-sizing:border-box;max-height:100%;overflow:auto;background:var(--surface);color:var(--ink);padding:24px;border-radius:20px}
:host .wall-action-panel h2{margin:0;font-size:var(--fs-headline,20px)}
:host .wall-action-text{white-space:pre-wrap;overflow-wrap:anywhere;margin:0}
:host .wall-qr-image{width:min(100%,300px);max-height:45vh;object-fit:contain;justify-self:center;background:white;padding:12px;box-sizing:border-box}
:host .wall-saver .wall-saver-media{position:absolute;inset:0;margin:auto;width:var(--wall-media-size,100%);height:var(--wall-media-size,100%);object-fit:cover;border:0;pointer-events:none}
:host .wall-saver[data-fit=contain] .wall-saver-media{object-fit:contain}
:host .wall-saver-fallback{position:absolute;inset:0;display:grid;place-items:center;text-align:center;padding:24px;color:#ddd;pointer-events:none}
:host .wall-saver-web-hint{position:absolute;bottom:8px;left:8px;right:8px;text-align:center;color:#fff;background:#0009;padding:4px;pointer-events:none}
:host .wall-saver[data-position] .wall-saver-info{left:auto;right:auto;top:auto;bottom:auto;max-width:90%;padding:12px;border-radius:16px;background:#0006;transform:none;pointer-events:none}
:host .wall-saver[data-position^=top] .wall-saver-info{top:clamp(16px,4vw,48px)}
:host .wall-saver[data-position^=bottom] .wall-saver-info{bottom:clamp(16px,4vw,48px)}
:host .wall-saver[data-position$=left] .wall-saver-info{left:clamp(16px,4vw,48px)}
:host .wall-saver[data-position$=right] .wall-saver-info{right:clamp(16px,4vw,48px)}
:host .wall-saver[data-position^=center] .wall-saver-info{top:50%;transform:translateY(-50%)}
:host .wall-saver[data-position$=-center] .wall-saver-info{left:50%;transform:translateX(-50%);text-align:center}
:host .wall-saver[data-position=center] .wall-saver-info{top:50%;left:50%;transform:translate(-50%,-50%);text-align:center}
:host .wall-saver-overlay{font-size:clamp(16px,2vw,24px);overflow-wrap:anywhere}
@media(max-width:600px){:host .wall-top{flex-wrap:wrap}:host .wall-top .wall-quick-actions{max-width:100%;order:3;justify-content:flex-start;margin-left:0}:host .wall-action-panel{padding:16px}}
:host .wall-experience-editor{border:1px solid var(--line);border-radius:var(--radius-control,12px);padding:0 12px;min-width:0}
:host .wall-experience-editor[open]{padding-bottom:12px}
:host .wall-profiles-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:8px}
:host .wall-profiles-head h3{margin:0}
:host .wall-profiles-head button{flex:none;white-space:nowrap}
:host .wall-experience-editor>summary{cursor:pointer;min-height:44px;display:flex;align-items:center;font-weight:600}
:host .wall-experience-fields,:host .wall-quick-editor{display:grid;gap:12px;min-width:0}
:host .wall-quick-editor{padding:12px;border:1px solid var(--line);border-radius:var(--radius-control,12px)}
:host .wall-experience-fields input:not([type=checkbox]),:host .wall-experience-fields select:not(._),:host .wall-experience-fields textarea:not(._){min-width:0;max-width:100%;width:100%;box-sizing:border-box}
:host .wall-position-grid{display:grid;grid-template-columns:repeat(3,minmax(44px,1fr));gap:4px;max-width:240px;padding:8px;background:var(--bg);border:1px solid var(--line);border-radius:12px}
:host .wall-position-grid button{height:44px;min-width:44px;border-radius:8px;border:1px dashed var(--line);background:var(--surface)}
:host .wall-position-grid button[aria-pressed=true]{background:var(--accent);border:1px solid var(--accent)}
:host .wall-secret-fields{display:grid;gap:12px;padding:12px;border:1px solid var(--line);border-radius:var(--radius-control,12px);min-width:0}
:host .wall-action-panel input{min-height:44px;width:100%;box-sizing:border-box;font-size:16px}
:host .wall-camera-live{overflow:hidden}
:host .wall-camera-live video{width:100%;height:100%;object-fit:contain}
:host .wall-identity-lock{grid-column:1/-1;grid-row:1/-1;display:grid;place-items:center;overflow:auto;min-width:0}
:host .wall-identity-panel{display:grid;gap:14px;width:min(100%,520px);box-sizing:border-box;padding:24px;text-align:center;border-radius:20px;background:var(--surface);border:1px solid var(--line)}
:host .wall-identity-panel .wall-clock{font-size:clamp(42px,8vw,82px);font-weight:700;line-height:1}
:host .wall-identity-panel input{min-height:44px;width:100%;box-sizing:border-box;font-size:18px;text-align:center}
:host .wall-identity-people{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,100px),1fr));gap:8px}
:host .wall-identity-person{display:grid;justify-items:center;gap:8px;min-height:80px;padding:12px;border:2px solid var(--line);border-radius:16px;background:var(--bg);color:var(--ink);font:inherit;overflow-wrap:anywhere;cursor:pointer}
:host .wall-identity-person[aria-pressed=true]{border-color:var(--accent);outline:2px solid var(--accent)}
:host .wall-kiosk-audit{max-height:300px;overflow:auto;overflow-wrap:anywhere}
:host .wall[data-wall-background=calm]{background:color-mix(in srgb,var(--bg) 80%,var(--accent) 20%)}
:host .wall[data-wall-background=gradient]{background:linear-gradient(145deg,var(--bg),color-mix(in srgb,var(--bg) 75%,var(--accent) 25%))}
:host .wall[data-wall-background=plain]{background:var(--surface)}
:host .wall[data-wall-picture=true]{background:linear-gradient(color-mix(in srgb,var(--bg) var(--wall-picture-dim,30%),transparent) 0 0),var(--wall-picture) center/cover no-repeat,var(--bg)}
:host .wall[data-wall-picture=true]>.wall-top>.wall-when{padding:16px 20px;border-radius:24px;background:color-mix(in srgb,var(--surface) 92%,transparent)}
:host .wall[data-wall-picture=true] .wall-empty{padding:16px 20px;border-radius:24px;background:color-mix(in srgb,var(--surface) 92%,transparent)}
:host .wall .wall-card,:host .wall .wall-person{background:color-mix(in srgb,var(--surface) var(--wall-card-opacity,100%),transparent)}
:host .wall[data-wall-font=sans]{font-family:Arial,Verdana,sans-serif}
:host .wall[data-wall-font=serif]{font-family:Georgia,serif}
:host .wall[data-wall-font=mono]{font-family:ui-monospace,monospace}
:host .wall .wall-task-name{font-size:calc(clamp(18px,1.6vw,22px)*var(--wall-text-scale,1))}
:host .wall .wall-person-name{font-size:calc(clamp(20px,1.8vw,26px)*var(--wall-text-scale,1))}
:host .wall .wall-row{font-size:calc(clamp(17px,1.4vw,20px)*var(--wall-text-scale,1));overflow-wrap:anywhere;min-width:0}
:host .wall .wall-card-title,:host .wall .wall-person-count,:host .wall .wall-task-minutes,:host .wall .wall-action-button,:host .wall .wall-empty{font-size:calc(15px*var(--wall-text-scale,1))}
:host .wall[data-wall-targets=true] button,:host .wall[data-wall-targets=true] input{min-height:56px}
:host .wall button:focus-visible,:host .wall input:focus-visible{outline:3px solid var(--accent);outline-offset:3px}
:host .wall[data-wall-contrast=true],:host .wall[data-wall-eink=true]{--bg:#fff;--surface:#fff;--ink:#000;--muted:#111;--line:#000;--accent:#000;--tile-hairline:#000;--success:#000;background:#fff!important;color:#000!important;filter:none}
:host .wall[data-wall-eink=true] .wall-card,:host .wall[data-wall-eink=true] .wall-person,:host .wall[data-wall-eink=true] .wall-task,:host .wall[data-wall-eink=true] .wall-avatar{box-shadow:none;background:#fff;color:#000;border-color:#000}
:host .wall[data-wall-eink=true] .wall-avatar-photo{filter:grayscale(1)}
:host .wall[data-wall-motion=true],:host .wall[data-wall-motion=true] *{animation:none!important;transition:none!important;scroll-behavior:auto!important}
:host .wall[data-wall-eink=true] .wall-saver{background:#fff;color:#000}
:host .wall[data-wall-eink=true] .wall-saver-info{background:#fff;color:#000;text-shadow:none;border:1px solid #000}
:host .wall[data-wall-eink=true] .wall-saver-info *{color:#000!important;text-shadow:none}
:host .wall[data-wall-eink=true] .wall-saver-media{filter:grayscale(1)}
:host .wall-event-marker{flex:0 0 16px;width:16px;height:16px;margin-top:3px;border-radius:50%;background:var(--wall-event-color,#555);border:1px solid currentColor}
:host .wall[data-wall-patterns=true] .wall-person{border-left:6px solid currentColor}
:host .wall[data-wall-patterns=true] [data-wall-pattern="1"]{border-left-style:dashed}
:host .wall[data-wall-patterns=true] [data-wall-pattern="2"]{border-left-style:double}
:host .wall[data-wall-patterns=true] [data-wall-pattern="3"]{border-left-style:dotted}
:host .wall[data-wall-patterns=true] [data-wall-pattern="4"] .wall-avatar{border:3px double currentColor;border-radius:8px}
:host .wall[data-wall-patterns=true] [data-wall-pattern="5"] .wall-avatar{border:2px dashed currentColor}
:host .wall[data-wall-patterns=true] [data-wall-pattern="1"] .wall-event-marker{border-radius:0}
:host .wall[data-wall-patterns=true] [data-wall-pattern="2"] .wall-event-marker{transform:rotate(45deg);border-radius:2px}
:host .wall[data-wall-patterns=true] [data-wall-pattern="3"] .wall-event-marker{background:repeating-linear-gradient(45deg,var(--wall-event-color) 0 3px,white 3px 6px)}
:host .wall[data-wall-patterns=true] [data-wall-pattern="4"] .wall-event-marker{background:white;border:3px double var(--wall-event-color)}
:host .wall[data-wall-patterns=true] [data-wall-pattern="5"] .wall-event-marker{background:white;border:2px dashed var(--wall-event-color)}
:host .wall-pin{overflow:auto;box-sizing:border-box;overscroll-behavior:contain}
:host .wall-pin-panel{box-sizing:border-box;max-width:100%;margin:auto}
:host .wall-pin-status{margin:0;text-align:center;overflow-wrap:anywhere;line-height:1.45}
:host .wall-pin-panel>.wall-key{width:100%;white-space:normal;overflow-wrap:anywhere}
:host .wall-pin-keys{min-width:0}
:host .wall-key:disabled{opacity:.55;cursor:default}
@media (max-height:520px){:host .wall-pin-panel{padding:12px;gap:8px}:host .wall-pin-keys{gap:6px}:host .wall-key{min-height:44px;font-size:20px}:host .wall-pin-dots{gap:8px}}
@media(prefers-reduced-motion:reduce){:host .wall,:host .wall-saver-photo{transition:none;animation:none}}
`;

// Native calendar view filters are deliberately independent of saved calendar connections.
export const CALENDAR_FILTER_CSS=String.raw`
:host .calendar-event-filter{min-width:0;margin:12px 0 0;padding:0 12px 8px;border:1px solid var(--line);border-radius:var(--radius-control);background:var(--surface)}
:host .calendar-event-filter>summary{min-height:44px;display:flex;align-items:center;cursor:pointer;font-weight:650;overflow-wrap:anywhere}
:host .calendar-filter-fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,180px),1fr));gap:12px}
:host .calendar-filter-fields label{display:grid;gap:6px;min-width:0;font-weight:600;font-size:13px}
:host .calendar-filter-fields input,:host .calendar-filter-fields select{min-width:0;max-width:100%;width:100%;min-height:44px;box-sizing:border-box;font-size:16px}
:host .calendar-filter-fields>label:has(input[type=search]){grid-column:1/-1}
:host .calendar-filter-actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:12px 0}
:host .calendar-filter-actions button{min-height:44px;min-width:0;white-space:nowrap;padding-inline:12px}
:host .calendar-filter-actions [data-calendar-filter-apply]{grid-column:1/-1}
@media(min-width:600px){:host .calendar-filter-actions{display:flex;justify-content:flex-end;flex-wrap:wrap}:host .calendar-filter-actions [data-calendar-filter-apply]{order:3}:host .calendar-filter-actions [data-calendar-filter-reset]{order:1;margin-inline-end:auto}:host .calendar-filter-actions [data-calendar-filter-cancel]{order:2}}
:host .calendar-event-filter>small{display:block;overflow-wrap:anywhere;margin-block:6px}
:host .calendar-event-views:not(#x){display:flex;gap:3px;margin-block:12px;padding:3px;min-width:0;border-radius:999px;background:var(--soft)}
:host .calendar-event-views button:not(#x){flex:1 1 0;min-width:0;min-height:40px;padding:0 8px;border:0;border-radius:999px;background:transparent;color:var(--muted);font-size:var(--fs-label,13px);font-weight:600;white-space:nowrap;hyphens:none;overflow:hidden;text-overflow:ellipsis}
:host .calendar-event-views button[aria-pressed=true]:not(#x){background:var(--surface);color:var(--ink);box-shadow:0 1px 3px rgba(0,0,0,.12)}
:host .calendar-event-list{display:grid;gap:12px;padding:12px;border:1px solid var(--line);border-radius:var(--radius-control);background:var(--surface);min-width:0}
:host .calendar-event-list-group{display:grid;gap:6px;min-width:0;margin:0;padding:0;border:0;background:transparent}
:host .calendar-event-list-group h3{margin:4px 0;font-size:15px;overflow-wrap:anywhere}
:host .calendar-event-list-row{display:grid;grid-template-columns:minmax(0,100px) minmax(0,1fr);align-items:start;gap:10px;padding:10px 12px;border-inline-start:3px solid var(--calendar-source);border-radius:8px;background:var(--soft);min-width:0}
:host :is(.calendar-event-list-row,.calendar-task-list-row) strong,:host :is(.calendar-event-list-row,.calendar-task-list-row) small{display:block;overflow-wrap:anywhere}
:host .calendar-list-time{font-variant-numeric:tabular-nums;font-size:13px;color:var(--muted);overflow-wrap:anywhere}
:host .calendar-event-list>button{min-height:44px;justify-self:start}
@media(max-width:360px){:host .calendar-event-list-row{grid-template-columns:1fr;gap:4px}}


:host main .calendar-view-toolbar:not(#x){display:flex;align-items:flex-start;flex-wrap:wrap;gap:8px;margin-block:8px}
:host main .calendar-view-toolbar>.calendar-planner-tabs.calendar-event-views:not(#x){display:flex;flex:1 1 490px;flex-wrap:wrap;gap:4px;min-width:0;margin:0;border:0;background:transparent;padding:0}
:host main .calendar-view-toolbar>.calendar-planner-tabs.calendar-event-views>button:not(#x){min-height:44px;flex:1 1 90px;white-space:normal;overflow-wrap:anywhere}
:host main .calendar-view-toolbar .calendar-event-filter[open]{flex:1 1 100%;min-width:0}
:host main .calendar-view-toolbar .calendar-filter-fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,160px),1fr));gap:8px}
:host main .calendar-filter-fields label{min-width:0;display:grid;gap:4px}
:host main .calendar-filter-fields input,:host main .calendar-filter-fields select{max-width:100%;width:100%;min-width:0;box-sizing:border-box}
`;

// Audit 0.76.0: retain labels at narrow widths.
export const AUDIT070_CSS=`#today-card-settings[open]>summary{display:none}@media(max-width:420px){.calendar-filters{display:grid;grid-template-columns:1fr!important}.studio-device-chip{white-space:normal}}`;
export const TASK_WORKSPACE_CSS=`.project-toolbar{display:grid;gap:12px}.project-toolbar label{display:grid;gap:6px;min-width:0}.project-filters,.project-card-actions,.project-preview-controls{display:flex;flex-wrap:wrap;gap:8px}.project-toolbar select{max-inline-size:100%;min-inline-size:0}.project-preview-controls button{max-inline-size:100%}.project-preview-controls small{flex:1 0 auto}.project-deadline-summary{display:flex;flex-wrap:wrap;gap:6px}.project-deadline{display:inline-flex;align-items:center;font-size:.8rem;border:1px solid currentColor;border-radius:999px;padding:2px 8px;white-space:normal;overflow-wrap:anywhere}.project-deadline.overdue{font-weight:700}.project-deadline.today{font-weight:600}.project-card .project-item{display:flex;align-items:center;justify-content:space-between;gap:12px}.project-card .project-item>div{display:grid;min-width:0;gap:4px}.project-card .project-item strong,.project-card h3{overflow-wrap:anywhere}.project-card .project-item button{flex-shrink:0}.quick-task-editor .task-editor-card{display:grid;gap:12px}.quick-task-context{color:var(--muted);overflow-wrap:anywhere}.quick-task-date{display:grid;gap:6px;min-width:0}.quick-task-date-actions{display:flex;flex-wrap:wrap;gap:8px}.quick-task-date-actions button{min-height:44px;max-inline-size:100%}@media(max-width:420px){.project-card-actions{display:grid;grid-template-columns:1fr}.project-card .project-item{flex-wrap:wrap}.quick-task-editor .task-editor-actions{display:flex;flex-wrap:wrap;gap:8px}}`;

// 0.77.0: page studio on every page, own pages and field errors next to the field.
export const RELEASE077_CSS=String.raw`
:host main .quick-task-assignee{display:grid;gap:6px;min-width:0}
:host main .quick-task-assignee select{width:100%;min-width:0;min-height:44px}
:host main .task-workspace-actions>button{min-width:0}
:host main:has(.experience-today) details>summary:not(#x){min-height:44px;box-sizing:border-box}

:host main .experience-today details>summary:not(#x){min-height:44px;box-sizing:border-box}

:host main .field-error{display:block;margin-top:6px;color:var(--danger);font-size:var(--fs-caption,13px);font-weight:600;line-height:1.35;overflow-wrap:anywhere}
:host main input[aria-invalid=true]:not(#x),:host main select[aria-invalid=true]:not(#x),:host main textarea[aria-invalid=true]:not(#x){border-color:var(--danger);box-shadow:0 0 0 1px var(--danger)}
:host main .pageintro{scroll-margin-top:80px}
:host main .pageintro:has(>.page-studio-actions){display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 16px}
:host main .page-studio-actions{display:flex;flex-wrap:wrap;gap:8px;margin-inline-start:auto}
:host main .studio-section-card:not(#x){border-style:dashed;background:var(--surface)}
:host main .studio-section-card[data-studio-hidden=true]:not(#x){opacity:.62}
:host main .studio-section-card .studio-controls{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
:host .studio-eye:not(#x),:host .studio-step:not(#x){display:grid;place-items:center;width:40px;min-width:40px;height:40px;padding:0;border:1px solid var(--line);border-radius:50%;background:var(--surface);color:var(--ink)}
:host .studio-eye[aria-pressed=false]:not(#x){background:var(--soft);color:var(--muted)}
:host .studio-eye .studio-icon{width:18px;height:18px}
:host main .page-studio-widgets{margin-block:0 var(--space-3,16px)}
:host main .studio-panel h4{margin:16px 0 8px;font-size:var(--fs-label,13px);font-weight:650;color:var(--muted)}
:host main .studio-page-settings,:host main .studio-start-options{display:grid;gap:10px;margin-bottom:8px}
:host main :is(.studio-page-settings,.studio-start-options) label{display:grid;gap:6px;min-width:0}
:host :is(main,dialog) .appearance-decor>button[aria-pressed="true"]:not(#x){background:var(--surface)!important;color:var(--ink);font-weight:700;box-shadow:inset 0 0 0 2px var(--accent)}
:host main .quick-task-back:not(#x){display:block;width:fit-content;max-width:100%;margin:0 0 12px;min-height:44px}
:host main .finance-start{display:grid;gap:8px;justify-items:start}
:host main .finance-start p{margin:0;color:var(--muted)}
@media(max-width:600px){:host main .pageintro:has(>.page-studio-actions){align-items:flex-start}:host main .page-studio-customize span{font-size:13px}}

/* R5 compact headers, settings, shared metrics and project controls */
:host main .page-studio-customize:not(#x){display:grid;place-items:center;min-width:44px;width:44px;min-height:44px;height:44px;padding:0!important;flex:none}
:host main .page-studio-customize .studio-icon{width:22px;height:22px}
:host main .pageintro:has(>.page-studio-actions)>div:first-child{min-width:0;flex:1}
:host .r5-settings-nav{container-type:inline-size;min-width:0}
:host .r5-settings-switcher{display:none;margin:0 0 12px}
:host .r5-settings-switcher summary{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:44px;padding:10px 14px;border:1px solid var(--line);border-radius:14px;background:var(--surface);font-weight:650;cursor:pointer;list-style:none}
:host .r5-settings-switcher summary::after{content:"";flex:none;width:8px;height:8px;margin:-4px 4px 0 0;border-right:2px solid currentColor;border-bottom:2px solid currentColor;transform:rotate(45deg);font-size:0}
:host .r5-settings-switcher[open] summary::after{transform:rotate(-135deg);margin-top:4px}
:host .r5-settings-choices{display:grid;gap:4px;padding:6px;margin-top:6px;background:var(--surface);border:1px solid var(--line);border-radius:14px}
:host .r5-settings-choices>button:not(#x){min-height:44px;width:100%;text-align:start;white-space:normal;overflow-wrap:normal;word-break:normal}
:host .r5-settings-choices>button[aria-pressed=true]:not(#x){background:var(--accent-soft);color:var(--ink);font-weight:700}
@container(max-width:680px){:host .r5-settings-nav>.settings-tabs:not(#x){display:none!important}:host .r5-settings-switcher{display:block}}
@media(max-width:680px){:host .r5-settings-nav>.settings-tabs:not(#x){display:none!important}:host .r5-settings-switcher{display:block}}
:host main .project-toolbar{grid-template-columns:repeat(2,minmax(0,1fr))}
:host main .project-toolbar>label:first-child,:host main .project-toolbar>small,:host main .project-toolbar>button{grid-column:1/-1}
:host main .project-toolbar>label{min-width:0}
:host main .project-toolbar select{width:100%;min-height:44px}
:host main .quick-task-custom-date{display:grid;gap:6px;min-width:0}
:host main .quick-task-custom-date input{width:100%;min-height:44px}
:host main .metrics:not(#x){grid-auto-rows:auto;align-items:stretch}
:host main .metrics>section{min-width:0}
:host main .metrics>section>small{overflow-wrap:normal;word-break:normal}
:host main .metrics>section>b{white-space:normal;overflow-wrap:normal;word-break:normal}
:host main .settings-pageintro+form,:host main .r5-settings-nav+form{max-inline-size:100%}
:host main .r5-settings-nav+form section:not(.people-settings)>.checkline{max-inline-size:720px}
@media(max-width:680px){
 :host main .pageintro:has(>.page-studio-actions){display:grid!important;grid-template-columns:minmax(0,1fr) auto;align-items:start;gap:8px 10px}
 :host main .pageintro:has(>.page-studio-actions)>:first-child{grid-row:1;grid-column:1;min-width:0}
 :host main .pageintro>.page-studio-actions{grid-row:1;grid-column:2;align-self:start;margin:0}
 :host main .pageintro:has(>.page-studio-actions)>:not(:first-child):not(.page-studio-actions){grid-column:1/-1}
 :host main .task-workspace-actions:not(#x){display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);width:100%;margin:0;gap:8px}
 :host main .task-workspace-actions>button:not(#x){min-width:0;min-height:44px;white-space:normal;overflow-wrap:normal;font-size:13px;padding:8px}
 :host main .task.r5-task .draghandle{display:none}
 :host main .task.r5-task .task-options summary{min-width:44px;min-height:44px;display:grid;place-items:center}
 :host main .task.r5-task .task-options[open] summary{width:44px;margin-inline-start:auto}
}

@media(max-width:350px){:host main .project-toolbar{grid-template-columns:1fr}}

:host main .r5-calendar-filter{min-width:0;max-width:100%;margin:0}
:host main .r5-calendar-filter summary{display:flex;align-items:center;gap:12px;min-height:44px;padding:8px 14px;border:1px solid var(--line);border-radius:12px;cursor:pointer;list-style:none;background:var(--surface)}
:host main .r5-calendar-filter[open]{flex-basis:100%}
:host main .r5-calendar-filter .calendar-filters{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(150px,100%),1fr));gap:8px;padding:8px 0}
:host main .r5-calendar-filter select{min-width:0;min-height:44px;width:100%}
:host main .r5-filter-actions{display:flex;gap:8px;grid-column:1/-1}
:host main .r5-filter-actions button{flex:1;min-height:44px}
:host main .calendar-event-views{display:flex;gap:4px;padding:4px;border:1px solid var(--line);border-radius:14px;background:var(--surface)}
:host main .calendar-event-views button:not(#x){flex:1;min-width:0;min-height:44px;white-space:normal;overflow:visible;text-overflow:clip;overflow-wrap:normal;word-break:normal;font-size:13px}
:host main .calendar-event-views button[aria-pressed=true]:not(#x){box-shadow:inset 0 0 0 2px var(--accent);font-weight:700}
:host .appearance-choice span{overflow-wrap:normal;word-break:normal;hyphens:auto;hyphenate-limit-chars:9 4 4}
:host .appearance-options[data-seasonal]{grid-template-columns:repeat(auto-fit,minmax(min(158px,100%),1fr))}

/* 0.81.1: fit native month inputs and show integration imports without nested cards. */
:host main [data-page-section=finance-overview] .head>label:not(#x){min-width:0;max-width:100%;box-sizing:border-box}
:host main [data-private-filter=month]:not(#x){min-width:0;max-width:100%;width:100%;box-sizing:border-box}
@media(max-width:600px){:host main [data-page-section=finance-overview] .head:not(#x){display:grid;grid-template-columns:minmax(0,1fr);align-items:start;gap:8px}:host main [data-page-section=finance-overview] .head>label:not(#x){width:100%}:host .studio-grid[data-studio-device=mobile] .studio-widget:not(.studio-editing):not(#x){min-height:0;align-content:start}:host .studio-grid[data-studio-device=mobile] .studio-widget-body:not(#x){flex:0 1 auto;justify-content:flex-start}:host .studio-grid[data-studio-device=mobile] .studio-list:not(#x){align-content:start}}
/* 0.79.1: one layout per metric row, one disclosure indicator, and quiet calendar controls. */
:host main:not(.kitchen-shopping-page) .metrics.three:not(#x){display:grid;grid-template-columns:repeat(3,minmax(0,1fr));align-items:stretch;gap:6px}
:host main:not(.kitchen-shopping-page) .metrics.three>section:not(#x),:host main .family-progress-grid>.family-progress-item:not(#x){display:grid;grid-row:span 3;grid-template-rows:subgrid;align-content:stretch;align-items:start;row-gap:5px;min-width:0;margin:0}
:host main:not(.kitchen-shopping-page) .metrics.three>section>small:first-child,:host main .family-progress-grid>.family-progress-item>:first-child{grid-row:1;align-self:start;min-width:0;line-height:1.35;overflow-wrap:normal;word-break:normal}
:host main:not(.kitchen-shopping-page) .metrics.three>section>b,:host main .family-progress-grid>.family-progress-item>strong{grid-row:2;align-self:start;line-height:1.2}
:host main:not(.kitchen-shopping-page) .metrics.three>section>progress,:host main:not(.kitchen-shopping-page) .metrics.three>section>b+small,:host main .family-progress-grid>.family-progress-item>progress{grid-row:3;align-self:end;margin:0}
:host main .family-progress-grid{align-items:stretch}
:host main:not(.kitchen-shopping-page) .metrics.three>section>progress{height:6px}
:host main .calendar-pageintro>.r5-calendar-filter{justify-self:start;align-self:start;width:auto;max-width:100%}
:host main .calendar-pageintro>.r5-calendar-filter[open]{width:100%}
:host main :is(.r5-calendar-filter,.calendar-event-filter)>summary:not(#x){display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:44px;padding:8px 12px;border:0;border-radius:12px;background:var(--soft);color:var(--ink);font-weight:600;list-style:none}
:host main :is(.r5-calendar-filter,.calendar-event-filter)>summary::before{content:none!important;display:none!important}
:host main :is(.r5-calendar-filter,.calendar-event-filter)>summary::-webkit-details-marker{display:none}
:host main :is(.r5-calendar-filter,.calendar-event-filter)>summary::after{content:'';display:block;width:8px;height:8px;border-right:1.6px solid currentColor;border-bottom:1.6px solid currentColor;transform:rotate(45deg);margin:0 3px 4px;flex:none}
:host main :is(.r5-calendar-filter,.calendar-event-filter)[open]>summary::after{transform:rotate(225deg);margin-block:4px 0}
:host main .calendar-event-filter:not(#x){padding:0;margin:8px 0 0;border:0;background:transparent;box-shadow:none}
:host main .calendar-event-filter:not([open]){width:max-content;max-width:100%}
:host main .calendar-event-filter[open]{width:100%}
:host main .calendar-event-filter>form{padding-block:8px}
:host main .calendar-event-views:not(#x){display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:2px;margin:12px 0 0;padding:3px;border:0;border-radius:12px;background:var(--soft);box-shadow:none}
:host main .calendar-event-views>button:not(#x){min-height:44px;padding:6px 4px;border:0;border-radius:9px;white-space:normal;line-height:1.2;box-shadow:none}
:host main .calendar-event-views>button[aria-pressed=true]:not(#x){background:var(--surface);color:var(--ink);box-shadow:0 1px 3px rgba(0,0,0,.1);font-weight:650}
:host main .meal-week [data-action=meal-toggle-past]:not(#x){display:inline-flex;align-items:center;gap:8px;min-height:44px;margin:10px 0 0;padding:6px 10px;border:0;background:transparent;color:var(--muted);font-size:13px;font-weight:600;box-shadow:none}
:host main .meal-week [data-action=meal-toggle-past]::before{content:'';width:8px;height:8px;border-right:1.6px solid currentColor;border-bottom:1.6px solid currentColor;transform:rotate(45deg);margin:0 2px 4px;flex:none}
:host main .meal-week [data-action=meal-toggle-past][aria-pressed=true]::before{transform:rotate(225deg);margin-block:4px 0}
@media(max-width:600px){
 :host main:not(.kitchen-shopping-page) .metrics.three>section:not(#x){padding:10px 8px;min-width:0}
 :host main:not(.kitchen-shopping-page) .metrics.three>section>b{font-size:clamp(20px,5vw,25px)}
 :host main .family-progress-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
 :host main .family-progress-grid>.family-progress-item:not(#x){padding:12px 10px}
}
`;

export const KITCHEN081_CSS = `
:host .kitchen-recipe-metadata fieldset{min-width:0;border:1px solid var(--line);border-radius:12px;padding:12px;margin:12px 0}
:host .kitchen-recipe-metadata fieldset legend{font-weight:600;padding:0 6px}
:host .kitchen-recipe-metadata .checkline{min-width:0;overflow-wrap:anywhere;align-items:center}
:host .experience-cook-timer .experience-quick{flex-wrap:wrap;min-width:0}
:host .experience-cook-timer .experience-quick small{flex:1 0 100%}
:host main .allocation-fields{min-width:0;margin-block:12px;padding:12px;border:1px solid var(--line);border-radius:12px;background:var(--surface)}
:host main .allocation-fields>summary{cursor:pointer;min-height:44px;display:flex;align-items:center;font-weight:600}
:host main .allocation-grid{display:grid;gap:12px;min-width:0}
:host main .allocation-grid input:not([type=checkbox]),:host main .allocation-grid select:not(._){width:100%;min-width:0;max-width:100%;box-sizing:border-box}
:host main .allocation-grid small{overflow-wrap:anywhere;color:var(--muted)}
:host main .kitchen-ingredient-editor{display:grid;gap:8px;min-width:0;padding:12px;border:1px solid var(--line);border-radius:12px;background:var(--surface)}
:host main .kitchen-structured-editor,:host main .kitchen-recipe-metadata,:host main .kitchen-recipe-filters,:host main .kitchen-week-rules{display:grid;gap:12px;min-width:0;margin-block:12px}
:host main :is(.kitchen-structured-editor,.kitchen-recipe-metadata,.kitchen-recipe-filters,.kitchen-week-rules) .fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,150px),1fr));gap:10px}
:host main :is(.kitchen-structured-editor,.kitchen-recipe-metadata,.kitchen-recipe-filters,.kitchen-week-rules) input,:host main :is(.kitchen-structured-editor,.kitchen-recipe-metadata,.kitchen-recipe-filters,.kitchen-week-rules) select{max-width:100%;min-width:0}
:host main :is(.kitchen-structured-editor,.kitchen-recipe-metadata,.kitchen-recipe-filters,.kitchen-week-rules) summary{cursor:pointer;min-height:44px;padding-block:10px}
:host main .kitchen-ingredient-group{margin:12px 0 4px;color:var(--muted)}
:host main .ingredient-checkline>span>small{display:block;color:var(--muted);overflow-wrap:anywhere}
:host main .kitchen-recipe-metadata-view dl{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:6px 12px}
:host main .kitchen-recipe-metadata-view dd{margin:0;text-align:end;font-variant-numeric:tabular-nums}
:host main .kitchen-step-ingredients ul{padding-inline-start:20px;margin-block:8px}
:host main .meal-actions{flex-wrap:wrap}
:host main .meal-copy{min-height:44px;max-width:100%;white-space:normal}
:host main .meal-entry[draggable=true]{cursor:grab}
:host main .kitchen-extra-timer{display:grid;gap:8px;margin-block:8px;padding:12px;border:1px solid var(--line);border-radius:12px}
:host main .kitchen-extra-timer .experience-quick>*{min-width:0}
:host main .kitchen-recipe-collections{min-width:0;margin-block:12px;padding:12px;border:1px solid var(--line);border-radius:12px}
:host main .kitchen-recipe-collections>summary{cursor:pointer;min-height:44px;display:flex;align-items:center}
:host main .recipe-row:has([data-kitchen-select]){grid-template-columns:auto minmax(0,1fr) auto;gap:8px}
:host main .kitchen-recipe-collections input,:host main .kitchen-recipe-collections select,:host main .kitchen-recipe-collections button{min-width:0;max-width:100%}

:host .ah-faq,:host .ah-faq label,:host .ah-faq-results{display:grid;gap:8px;min-width:0}
:host .ah-faq input,:host .ah-faq select{box-sizing:border-box;width:100%;min-width:0;min-height:var(--btn-h);font-size:var(--fs-input);border:1px solid var(--line);border-radius:var(--field-radius);background:var(--surface);color:var(--ink);padding:8px 12px}
:host .ah-faq details{border:1px solid var(--line);border-radius:var(--field-radius);padding:0 12px;min-width:0}
:host .ah-faq summary{cursor:pointer;min-height:var(--btn-h);padding-block:10px;box-sizing:border-box;overflow-wrap:anywhere;font-weight:650}
:host .ah-faq details p{padding:0 0 12px;line-height:1.5}
:host .ah-faq :focus-visible{outline:2px solid var(--accent);outline-offset:2px}

:host .kitchen-statistics{min-width:0;margin-block:12px;padding:12px;border:1px solid var(--line);border-radius:var(--field-radius)}
:host .kitchen-statistics summary{min-height:var(--btn-h);padding-block:10px;cursor:pointer;font-weight:650;box-sizing:border-box}
:host .kitchen-stats-metrics{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,140px),1fr));gap:8px;margin-block:8px}
:host .kitchen-stats-metrics>div{background:var(--soft);border-radius:var(--field-radius);padding:12px;min-width:0}
:host .kitchen-stats-metrics dd{margin:4px 0 0;font-size:var(--fs-headline);font-weight:680}
:host .kitchen-stats-row{display:flex;justify-content:space-between;align-items:flex-start;gap:8px;flex-wrap:wrap;padding-block:8px;border-block-start:1px solid var(--line);overflow-wrap:anywhere}

/* Kitchen controls follow the same 44px target contract as the rest of the app. */
:host main :is(.kitchen-food-catalog,.kitchen-step-editor,.kitchen-statistics,.kitchen-recipe-filters,.kitchen-recipe-collections,.kitchen-week-rules,.kitchen-recipe-metadata,.kitchen-structured-editor) summary:not(#x){display:flex;align-items:center;min-height:44px;box-sizing:border-box;cursor:pointer;overflow-wrap:anywhere;padding-block:10px}
:host main .meal-month{min-width:0}
:host main .meal-month .head,:host main .meal-month .week-controls{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
:host main .meal-month-grid,:host main .meal-month-weekdays{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px;min-width:0}
:host main .meal-month-weekdays span{text-align:center;color:var(--muted);font-size:var(--fs-caption)}
:host main .meal-month-day{display:grid;align-content:start;gap:4px;min-width:0;padding:6px;border:1px solid var(--line);border-radius:var(--field-radius)}
:host main .meal-month-today{border-color:var(--accent);border-width:2px}
:host main .meal-month-day>button:not(#x){min-height:44px;width:100%;padding:6px;font-size:var(--fs-body);text-align:start}
:host main .meal-month-date-long{display:none}
:host main .meal-month-entry{display:grid;gap:2px;padding:4px;border-radius:6px;background:var(--soft);overflow-wrap:anywhere;min-width:0;font-size:var(--fs-caption)}
:host main .meal-month-entry small{color:var(--muted)}
@media(max-width:700px){:host main .meal-month-grid{grid-template-columns:minmax(0,1fr)}:host main .meal-month-weekdays,:host main .meal-month-blank,:host main .meal-month-date-short{display:none}:host main .meal-month-date-long{display:inline}:host main .meal-month-day{padding:10px}:host main .meal-month-entry{padding:8px;font-size:var(--fs-body)}}

:host main .weekly-draft-row{display:grid;gap:4px;padding-block:8px;border-block-start:1px solid var(--line);min-width:0}
:host main .weekly-draft-row .meal-choice{width:100%;min-width:0;text-align:start}
:host main .weekly-lock{min-height:44px;display:flex;align-items:center;gap:8px;overflow-wrap:anywhere}

:host :is(main,dialog) [data-import-mealie-photos]:not(#x){width:20px!important;height:20px!important;min-height:20px!important;min-width:20px!important;max-width:20px!important;flex:0 0 20px;align-self:center}
:host main .kitchen-voice{display:grid;gap:8px;margin-top:12px;min-width:0}
:host main .kitchen-voice button{min-height:44px}

:host main .kitchen-journal{display:grid;gap:8px;min-width:0}
:host main .kitchen-journal-entry{border:1px solid var(--line);border-radius:var(--field-radius);padding:12px;min-width:0}
:host main .kitchen-journal-entry p{white-space:pre-wrap;overflow-wrap:anywhere}
:host main .kitchen-journal .head{display:flex;flex-wrap:wrap;gap:8px}
@media print{.kitchen-journal{display:none!important}}

:host main .kitchen-consumption{display:grid;gap:8px;min-width:0}
:host main .kitchen-consumption-row{display:flex;align-items:center;gap:12px;min-height:44px;overflow-wrap:anywhere}
:host main .kitchen-consumption-row>input[type=checkbox]:not(#x){width:20px!important;height:20px!important;min-height:20px!important;flex:0 0 20px}

:host main .meal-editor .fields .meal-batch-fields:not(#x):not(#y){display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,270px),1fr));gap:8px;grid-column:1/-1!important;flex:1 0 100%;width:100%;min-width:0}
:host main .meal-batch-fields label[hidden]{display:none!important}
:host main .meal-batch-fields input,:host main .meal-batch-fields select{width:100%;min-width:0;box-sizing:border-box}
:host main .meal-slot-group{display:grid;align-content:start;gap:8px;min-width:0}

:host main .kitchen-ha,:host main .kitchen-store{min-width:0;overflow-wrap:anywhere}
:host main :is(.kitchen-ha,.kitchen-store)>summary{min-height:44px;display:flex;align-items:center;cursor:pointer}
:host main .kitchen-ha .fields{display:grid;gap:8px;grid-template-columns:repeat(auto-fit,minmax(min(100%,180px),1fr))}
:host main .kitchen-ha select{max-width:100%;min-width:0}
:host main .kitchen-ha button{min-height:44px;margin-block:4px}
:host main .kitchen-store .kitchen-actions{display:flex;flex-wrap:wrap;gap:6px}
:host main .kitchen-store .kitchen-actions button{min-width:44px;min-height:44px}

/* 0.80.13: one compact calendar toolbar, expandable filters keep their own row. */
:host main .calendar-view-toolbar:not(#x){display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:start;gap:8px;margin-block:12px;min-width:0}
:host main .calendar-view-toolbar>.calendar-event-views:not(#x){margin:0;min-width:0}
:host main .calendar-view-toolbar>.calendar-event-filter:not(#x){margin:0;min-width:0}
:host main .calendar-view-toolbar>.calendar-event-filter:not([open])>summary:not(#x){min-height:50px;padding-inline:10px;white-space:nowrap;gap:6px}
:host main .calendar-view-toolbar>.calendar-event-filter[open]{grid-column:1/-1;width:100%}
:host main .calendar-view-toolbar:has(>.calendar-event-filter[open])>.calendar-event-views{grid-column:1/-1}
:host main .calendar-view-toolbar>.calendar-event-filter:not([open])>small{display:none}
:host main .calendar-view-toolbar .calendar-event-views>button:not(#x){overflow-wrap:anywhere}
@media(max-width:360px){:host main .calendar-view-toolbar:not(#x){gap:4px}:host main .calendar-view-toolbar>.calendar-event-filter:not([open])>summary:not(#x){padding-inline:6px;font-size:12px}:host main .calendar-view-toolbar .calendar-event-views>button:not(#x){font-size:12px;padding-inline:2px}}

/* Recipe discovery first, administration below the results. */
:host main .recipe-library-management{display:grid;gap:8px;min-width:0;margin-block-start:24px;padding-block-start:16px;border-block-start:1px solid var(--line)}
:host main .recipe-library-management>h3{margin:0;font-size:var(--fs-title,17px)}
:host main .recipe-library-management>details:not(#x){margin:0;min-width:0;border:0;border-block-end:1px solid var(--line);border-radius:0;padding:0 0 4px;background:transparent;box-shadow:none}
:host main .recipe-library-management>details>summary:not(#x){min-height:44px;padding-block:8px;overflow-wrap:anywhere;box-sizing:border-box}

/* Briefing: one primary request, optional weekly disclosure, compact suggestion list. */
:host main .ai-weekly-brief>summary:not(#x),:host main .ai-daily-brief details>summary:not(#x){min-height:44px;display:flex;align-items:center;cursor:pointer;overflow-wrap:anywhere}
:host main .ai-weekly-brief{min-width:0;border-block-start:1px solid var(--line);margin-block-start:8px;padding-block-start:4px}
:host main .ai-weekly-brief[open]>:not(summary){margin-block:8px}
:host main .ai-brief-results{list-style:none;padding:0;margin:8px 0;display:grid;gap:8px;min-width:0}
:host main .ai-brief-results>li{padding-block:8px;border-block-start:1px solid var(--line);overflow-wrap:anywhere}
:host main .ai-brief-results p{margin:4px 0 0;line-height:1.45}

/* Settings are a flat directory of existing disclosures, ordered by user intent. */
:host main [data-settings-hierarchy]>.settings-category{margin:24px 0 8px;font-size:var(--fs-title);font-weight:650}
:host main [data-settings-hierarchy]>.settings-category:first-of-type{margin-block-start:12px}
:host main [data-settings-hierarchy]>.settings-group:not(#x){margin:0 0 8px;min-width:0}
:host main [data-settings-hierarchy]>.settings-group>summary:not(#x){min-height:44px;box-sizing:border-box;overflow-wrap:anywhere}

/* Accessible FAQ answers and import disclosures. */
:host .ah-faq-answer{padding-block-end:12px;min-width:0}
:host .ah-faq-answer ol{padding-inline-start:24px;margin:8px 0;line-height:1.55}
:host .ah-faq-answer li+li{margin-block-start:6px}
:host .ah-faq-answer button{min-height:44px;max-width:100%;white-space:normal}
:host main .recipe-import-card details>summary:not(#x),:host main .recipe-library-management details>summary:not(#x),:host dialog.experience-import-dialog details>summary:not(#x){min-height:44px;box-sizing:border-box;display:flex;align-items:center;overflow-wrap:anywhere;cursor:pointer}

/* Finance: booked balance has priority, filters are a single disclosure. */
:host main .finance-filter-disclosure{min-width:0;margin-block:8px 12px;border-block-end:1px solid var(--line);padding-block-end:4px}
:host main .finance-filter-disclosure>summary:not(#x){display:flex;align-items:center;min-height:44px;box-sizing:border-box;cursor:pointer;overflow-wrap:anywhere}
:host main .finance-filter-disclosure[open]>.private-filter{margin-block:8px}
:host main .finance-month-metrics>.finance-booked-balance{border:1px solid var(--accent);background:var(--tonal)}
:host main .finance-month-metrics>.finance-planned-balance{background:transparent;border:1px solid var(--line)}
:host main .finance-month-metrics strong{font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
:host main .finance-secondary-add:not(#x){min-height:44px}
@media(max-width:420px){:host main .finance-filter-disclosure .private-filter{display:grid;grid-template-columns:minmax(0,1fr);gap:8px}}

/* 0.81.1: compact everyday shopping, meal rows, and goal values. */
:host main .shopping-store-choice{min-width:0;max-width:100%;flex:1 1 160px}
:host main .shopping-store-choice label{margin:0}
:host main .shopping-store-choice select{width:100%;min-width:0;max-width:100%}
:host main .shopping-profile-settings:not(#x){width:100%;min-height:44px;margin-top:8px;white-space:normal;text-align:start}
:host main .store-management{display:grid;gap:8px;min-width:0}
:host main .store-management label{margin:0}
:host main .store-management button,:host main .store-management select{min-height:44px;max-width:100%;white-space:normal}
:host main .store-management .kitchen-order{min-width:0;gap:6px}
:host main .family-progress-grid>.family-progress-item:not(#x){grid-row:span 4;grid-template-rows:subgrid;row-gap:4px}
:host main .family-progress-grid>.family-progress-item>strong:not(#x){font-size:clamp(20px,5vw,25px)}
:host main .family-progress-grid>.family-progress-item>.family-goal-status{grid-row:3;color:var(--muted);font-size:var(--fs-caption,13px);line-height:1.2}
:host main .family-progress-grid>.family-progress-item>progress{grid-row:4;height:6px}
:host main .meal-week [data-action=meal-toggle-past]:not(#x),:host main .meal-week [data-action=meal-toggle-extras]:not(#x),:host main .meal-week [data-action=meal-month-open]:not(#x){min-height:44px;font-size:var(--fs-caption,13px);white-space:normal;padding:6px 12px;margin:6px 4px 0 0}
:host main .meal-list .meal-day-past:not(#x){opacity:1}
:host main .meal-list .meal-day-past .meal-day-date{color:var(--muted)}
:host main .meal-list .meal-actions .meal-copy:not(#x){border:0!important;border-radius:999px!important;background:var(--surface)!important;color:var(--ink);font-size:var(--fs-label);padding:6px 12px!important;min-height:44px}
@media(max-width:600px){
 :host main .meal-list .meal-entry:not(#x){display:grid;grid-template-columns: minmax(0,1fr);align-items:start;padding:8px;gap:6px}
 :host main .meal-list .meal-entry:has(.week-meal-picture):not(#x){grid-template-columns:40px minmax(0,1fr)}
 :host main .meal-list .week-meal-picture:not(#x){margin:0}
 :host main .meal-list .meal-entry-main:not(#x){padding:4px!important;width:100%;min-width:0}
 :host main .meal-list .meal-actions:not(#x){grid-column:1/-1;width:100%;padding:0;justify-content:flex-end}
 :host main .meal-list .meal-actions button:not(#x){min-height:44px;min-width:44px}
 :host main .family-progress-grid>.family-progress-item>:first-child:not(#x){font-size:var(--fs-label,13px)}
}

/* Personal calendar sources use existing settings; only everyday actions remain in the calendar. */
 :host main .calendar-quick-tools{display:flex;flex-wrap:nowrap;align-items:center;gap:8px;margin-block:8px}
:host main .calendar-quick-tools .calendar-refresh-icon:not(#x){width:44px;min-width:44px;height:44px;padding:10px;display:grid;place-items:center}
:host main .calendar-refresh-icon svg{width:24px;height:24px}
:host main.kitchen-shopping-page .shopping-workflow-toolbar:not(#x){align-items:start;gap:12px;margin-bottom:16px}
:host main .shopping-workflow-toolbar>.experience-shopping-source[open]:not(#x){padding-bottom:14px}
:host main .shopping-workflow-toolbar>.experience-shopping-mode:not(#x){align-self:start;margin:0}
:host main.experience-shopping-focus>.shopping-quick:not(#x){margin-top:16px}
/* The shopping mode only moves up and down, never sideways. At every width on purpose: Safari 26.0 keeps the
   old page margins when this switches on or off while a tablet turns. */
:host main.experience-shopping-focus{overflow-x:clip}
/* What follows the add field in shopping mode lies above the cover that hides rows below it. */
:host main.experience-shopping-focus>.shopping-quick~section:not(.notice,.error),:host main.experience-shopping-focus>.shopping-quick~details:not(.notice,.error),:host main.experience-shopping-focus>.shopping-quick~div:not(.notice,.error){position:relative;z-index:4}
:host main .shopping-budget:not(#x){margin-bottom:14px}
:host main .vehicle-avatar{width:88px;height:88px;object-fit:cover;border-radius:20px}
:host main .vehicle-profile{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
:host main .vehicle-editor details{margin-block:12px;min-width:0}
:host main .vehicle-editor input[type=file]{width:100%;min-width:0;box-sizing:border-box}
:host main .hp-entry{display:flex;gap:8px;flex-wrap:wrap}
:host main .shopping-workflow-toolbar .shopping-store-choice{margin:8px 0;min-width:0}
:host main .shopping-workflow-toolbar .shopping-profile-settings{width:100%;margin-top:8px}
:host main .experience-shopping-batch .alltagshub-ai{margin:12px 0 0;padding:8px;border:0;border-top:1px solid var(--line);border-radius:0}
:host([data-settings-scroll]){overflow-anchor:none}
:host main .savebar[data-settings-savebar][data-wizard="false"]:not([hidden]){display:grid;grid-template-columns:auto minmax(0,1fr);gap:8px}
:host main:has(.savebar[data-settings-savebar]:not([hidden])){padding-bottom:120px}
@media(max-width:379px){:host main .savebar[data-settings-savebar][data-wizard="false"]:not([hidden]){grid-template-columns:minmax(0,1fr)}}
:host main .savebar[data-settings-savebar][data-wizard="false"]>small,:host main .savebar[data-settings-savebar][data-wizard="false"]>[data-action="reload-draft"]{grid-column:1/-1}
:host main .savebar[data-settings-savebar][data-wizard="false"]>button{width:100%;min-width:0;min-height:44px;margin:0;white-space:normal;text-wrap:balance}

:host main .calendar-quick-tools button:not(#x){min-height:44px;white-space:normal;flex:0 1 auto}
:host main [data-calendar-source-settings] .calendar-settings:not(#x),:host main .device-settings .calendar-settings:not(#x){margin:12px 0 0;padding:0;border:0;background:transparent;box-shadow:none}
:host main .calendar-settings .calendar-option{min-width:0;gap:8px}
:host main .calendar-settings .calendar-option label{min-width:0;overflow-wrap:anywhere}
:host main .calendar-settings .calendar-option select{min-width:0;max-width:100%;min-height:44px}
@media(max-width:600px){:host main .calendar-settings .calendar-option:not(#x){flex-wrap:wrap;align-items:start}:host main .calendar-settings .calendar-option select:not(#x){flex:1 1 100%;width:100%}}

/* Mobile task and configuration refinements */
:host main .task-primary-plan,:host main .task-recurrence-fields{display:grid;min-width:0;gap:14px}
:host main .task-primary-plan label,:host main .task-recurrence-fields label{margin:0}
:host main .task-primary-plan .fields{gap:14px}
:host main .task-room-field{border:0;padding:0;margin:0;min-width:0}
:host main .task-room-field legend{font-size:var(--fs-label);font-weight:600;margin-bottom:8px;padding:0}
:host main .task-room-picker{border:1px solid var(--line-strong);background:var(--surface);border-radius:var(--field-radius);margin:0;padding:0;min-width:0}
:host main .task-room-picker>summary{display:flex;align-items:center;gap:8px;min-height:44px;padding:10px 12px;cursor:pointer;list-style:none;font-size:var(--fs-input);overflow-wrap:anywhere}
:host main .task-room-picker>summary::before{content:none!important;display:none!important}
:host main .task-room-picker>summary::after{content:'';margin-inline-start:auto;width:8px;height:8px;margin-top:-4px;border-right:2px solid var(--ink);border-bottom:2px solid var(--ink);transform:rotate(45deg)}
:host main .task-room-picker[open]>summary::after{transform:rotate(-135deg);margin-top:4px}
:host main .task-room-options{border-top:1px solid var(--line);padding:4px 12px;display:grid;gap:0;max-height:300px;overflow:auto}
:host main .task-room-options label.checkline{display:flex;align-items:center;gap:10px;min-height:44px;margin:0;padding:6px 0;overflow-wrap:anywhere}
:host main .task-room-options input[type=checkbox]{flex:none;width:20px;height:20px;margin:0;accent-color:var(--accent)}
:host main .task-room-picker>summary span{min-width:0}
:host main .task:has(+.task-checklist,+.task-why+.task-checklist):not(#x){padding-block-end:0}
/* The checklist belongs to the task above it: no frame, no line, and it starts where the name of the task starts. */
:host main .task-checklist:not(#x){padding:0!important;margin-block:0 8px;margin-inline-start:28px!important;border:0;border-radius:0;background:none;min-width:0}
:host main .task-checklist:last-child:not(#x){margin-bottom:0}
:host main .task.done+.task-checklist>summary:not(#x){color:var(--muted)}
/* A late task on the phone: box, name, one line of facts, one line of buttons. */
:host main .task.late-row:not(#x#y){display:grid;grid-template-columns:28px minmax(0,1fr) auto;align-items:start;gap:0;padding-block:4px}
:host main .late-row>.taskcheck:not(#x#y){grid-column:1;width:44px;min-height:44px;margin:0 -12px 0 -8px;padding:12px 8px;box-sizing:border-box;display:block}
:host main .late-row>.taskcheck>input:not(#x#y){margin:0;display:block}
:host main .late-copy{grid-column:2;min-width:0;display:block}
:host main .late-row>.task-options:not(#x#y){grid-column:3;align-self:start}
:host main .late-name:not(#x#y#z){display:block;width:100%;min-height:44px;padding:11px 0;border:0;background:none;box-shadow:none;text-align:start;font:inherit;color:var(--ink);cursor:pointer}
:host main .late-name>strong{display:block;font-size:inherit;overflow-wrap:anywhere;hyphens:manual}
:host main .late-name:not(#x#y#z#w)::after{content:none!important}
:host main .late-name+*{margin-top:-8px}
:host main .late-more{padding:4px 0 0;font-size:var(--fs-caption,13px)}
:host main .late-more[hidden]{display:none}
:host main .late-more .description:not(#x){display:block;margin:0 0 4px;-webkit-line-clamp:none;max-height:none}
:host main .late-who{margin:0;color:var(--muted)}
:host main .late-actions{grid-column:2/-1;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;column-gap:12px;min-width:0}
:host main .late-check:not(#x#y#z),:host main .late-actions>.task-overdue>summary:not(#x#y#z#w#v){display:inline-flex;align-items:center;gap:8px;min-height:44px;width:auto;padding:0;border:0!important;background:none!important;box-shadow:none;color:var(--ink);font-size:var(--fs-label,13px);font-weight:600;white-space:nowrap}
:host main .late-actions>.task-overdue>summary:not(#x#y#z#w#v){color:var(--accent)}
:host main .late-actions>.task-overdue>summary:not(#x#y#z#w#v)::after,:host main .late-check:not(#x#y#z)::after{content:'';flex:none;width:7px;height:7px;border:solid currentColor;border-width:0 2px 2px 0;transform:rotate(45deg) translate(-2px,-2px)}
:host main .late-check:not(#x#y#z)::after{color:var(--accent);transform:rotate(-45deg)}
:host main .late-check[aria-expanded=true]:not(#x#y#z)::after,:host main .late-actions>.task-overdue[open]>summary:not(#x#y#z#w#v)::after{transform:rotate(225deg) translate(-2px,-2px)}
:host main .late-actions>.task-overdue:not(#x#y){margin-inline-start:auto;margin-inline-end:2px}
:host main .late-actions>.task-checklist:not(#x#y){flex:0 0 100%;margin:0!important}
:host main .late-actions>.task-checklist:not([open]){display:none}
:host([data-look="new"]) :where(main .late-actions>.task-overdue>summary):not(#a#b#c#d#e#f#g#h){background:none!important;padding:0!important;border:0!important}
:host([data-look="new"]) :where(main .late-actions>.task-overdue):not(#a#b#c#d#e#f#g#h){margin-block:0!important}
:host([data-look="new"]) :where(main .late-name+.task-badges):not(#a#b#c#d#e#f#g#h),:host([data-look="new"]) :where(main .late-name+small):not(#a#b#c#d#e#f#g#h){margin-block:-10px 0!important}
:host main .late-actions>.task-checklist>summary:not(#x#y){display:none}
/* Groups on the tasks page that stay closed until somebody opens them. */
:host main .my-task-fold>details>summary:not(#x#y){display:flex;align-items:center;gap:12px;min-height:44px;padding:0;margin:0;list-style:none;cursor:pointer}
:host main .my-task-fold>details>summary::-webkit-details-marker{display:none}
:host main .my-task-fold>details>summary>h2:not(#x#y){flex:1;margin:0}
:host main .shopping-full:not(#x#y){margin:8px 0 0;font-size:13px;line-height:1.45;color:var(--ink)}
:host main .my-task-hint:not(#x#y){margin:0 0 4px;font-size:13px;line-height:1.4;color:var(--muted)}
:host main .my-task-more:not(#x#y){margin-top:12px}
/* The page header stays below the clock of the phone. Everything that stays in place on scrolling starts under it. */
:host{--page-top:calc(var(--safe-area-inset-top,env(safe-area-inset-top,0px)) + 61px)}
:host(:not([data-look])) header:not(.access-header):not(#x){top:var(--safe-area-inset-top,env(safe-area-inset-top,0px));box-shadow:0 calc(var(--safe-area-inset-top,env(safe-area-inset-top,0px))*-1) 0 0 var(--surface)}
/* Room names behind a task in a week that is still a preview. */
:host main .task.readonly .tasktext:not(#x){display:flex;flex-wrap:wrap;align-items:center;gap:6px;min-width:0}
:host main .task.readonly .tasktext>strong{flex:0 1 auto;margin-inline-end:4px}
:host main .task.readonly .tasktext>small:not(#x){margin:0}
:host main .task.readonly .tasktext>small:not(.room-tag):not(#x){flex:1 0 100%}
:host main .week-grid .event-copy:not(#x){gap:0}
:host main .week-grid .event-copy>small:not(#x){margin:0}
/* Integrations: one row for every service, with a symbol on the left and its state at the edge. */
:host main .integrations-intro:not(#x){margin:0;color:var(--muted);font-size:14px;line-height:1.45}
:host main .integration-group{display:grid;gap:0;min-width:0}
:host main .integration-group>.settings-category:not(#x#y){margin:20px 0 4px}
:host main .integration-group>*+.settings-group:not(#x),:host main .integration-group>.integration-row+.integration-row{border-top:1px solid var(--line)}
:host main .integration-group>.settings-group>summary:not(#x#y#z){display:flex;align-items:center;gap:12px;min-height:60px;padding-block:10px}
:host main .integration-group>.settings-group>summary>span:first-of-type:not(#x#y){display:grid;grid-template-columns:minmax(0,1fr) auto;align-content:center;gap:2px 12px;flex:1 1 auto;min-width:0;font-size:16px;font-weight:600;line-height:1.35}
:host main .integration-group>.settings-group>summary>span:first-of-type>small:not(#x#y){font-size:13px;font-weight:400;color:var(--muted);line-height:1.4}
:host main .integration-icon:not(#x#y){display:grid;place-items:center;flex:none;width:36px;height:36px;border-radius:10px;background:var(--soft);color:var(--ink)}
:host main .integration-icon svg{width:20px;height:20px}
:host main .integration-state:not(#x#y){flex:none;max-width:40%;padding:4px 10px;border-radius:999px;background:var(--soft);color:var(--muted);font-size:12px;font-weight:600;line-height:1.3;text-align:center;overflow-wrap:anywhere}
:host main .integration-group .integration-title{grid-column:1;min-width:0;overflow-wrap:break-word}
:host main .integration-group>.settings-group>summary>span:first-of-type>small{grid-column:1;grid-row:2}
:host main .integration-group .integration-state:not(#x#y){grid-column:2;grid-row:1/span 2;align-self:center;max-width:none}
@media(max-width:600px){:host main .integration-group .integration-state:not(#x#y){grid-column:1;grid-row:3;justify-self:start;margin-top:4px}}
:host main .integration-state.is-on:not(#x#y){background:var(--accent-soft);color:var(--accent)}
:host main .integration-link:not(#x#y#z#a#b#c#d#e){display:flex;align-items:center;justify-content:flex-start;gap:12px;box-sizing:border-box;width:100%;max-width:none;min-height:60px;margin:0;padding:10px 0;border:0;border-radius:0;background:none;box-shadow:none;color:var(--ink);text-align:start}
:host main .integration-link>span:last-child{display:grid;gap:2px;flex:1 1 auto;min-width:0}
:host main .integration-link strong{font-size:16px;font-weight:600;line-height:1.35}
:host main .integration-link small{font-size:13px;font-weight:400;color:var(--muted);line-height:1.4}
:host main .integration-link:not(#x)::after{content:"";flex:none;width:8px;height:8px;margin-inline-end:4px;border:solid currentColor;border-width:2px 2px 0 0;transform:rotate(45deg)}
/* Connecting a calendar: one closed row per way, steps inside. */
:host main .connect-guide:not(#x#y){display:grid;gap:12px;min-width:0}
:host main .connect-guide>h3:not(#x),:host main .connect-guide>p:not(#x){margin:0}
:host main .connect-guide-way:not(#x#y){margin:0;padding:0;border:0;border-top:1px solid var(--line);border-radius:0;background:none;box-shadow:none}
:host main .connect-guide-way>summary:not(#x#y){display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:48px;margin:0;padding:0;border:0;background:none;font-size:16px;font-weight:600;cursor:pointer;list-style:none}
:host main .connect-guide-way>summary::-webkit-details-marker{display:none}
:host main .connect-guide-way>button:not(#x){min-height:44px;margin:12px 0 16px}
:host main .connect-guide .step-help{overflow-wrap:anywhere}
:host main .connect-guide-choose:not(#x){display:flex;flex-wrap:wrap;gap:8px}
:host main .connect-guide-choose>button:not(#x){min-height:44px;margin:0}
@media(max-width:600px){:host main .connect-guide :is(.connect-guide-way,.connect-guide-choose)>button:not(#x){width:100%}}
/* Events in the week and in the list open on tap. */
:host main .is-openable{cursor:pointer}
@media(hover:hover){:host main .is-openable:hover strong{text-decoration:underline;text-underline-offset:3px}}
:host main .is-openable:focus-visible{outline:2px solid var(--accent);outline-offset:2px}

/* A lasting connection to a service at home: steps, fields, then its state as a short list of facts. */
:host main .server-connection:not(#x#y){display:grid;gap:16px;min-width:0;max-width:640px;margin:0;padding:4px 0 16px;border:0;border-radius:0;background:none;box-shadow:none}
:host main .server-connection>p:not(#x),:host main .server-connection>small:not(#x){margin:0;line-height:1.45;overflow-wrap:anywhere}
:host main .server-connection>p:not(.server-error,.server-good){font-size:14px;color:var(--muted)}
:host main .server-connection>.server-good:not(#x){color:var(--accent);font-weight:600}
:host main .server-connection>.server-error:not(#x){color:var(--danger-ink,var(--danger));font-weight:600}
:host main .server-field:not(#x#y){display:grid;gap:6px;margin:0;min-width:0;font-size:14px;font-weight:600}
:host main .server-field>small{font-weight:400;color:var(--muted)}
:host main .server-field input:not(#x),:host main .server-field select:not(#x){width:100%;min-width:0;height:44px;box-sizing:border-box;margin:0}
:host main .server-facts:not(#x){display:grid;grid-template-columns:auto minmax(0,1fr);gap:10px 24px;margin:0}
:host main .server-facts>dt:not(#x){color:var(--muted);font-size:14px;margin:0}
:host main .server-facts>dd:not(#x){margin:0;font-weight:600;overflow-wrap:anywhere;font-variant-numeric:tabular-nums}
@media(max-width:600px){:host main .server-facts>dd:not(#x){text-align:end}}
:host main .server-actions:not(#x){display:flex;flex-wrap:wrap;gap:8px;margin:4px 0 0}
:host main .server-actions>button:not(#x){min-height:44px;margin:0}
@media(max-width:600px){:host main .server-actions:not(#x){display:grid;grid-template-columns:minmax(0,1fr)}:host main .server-actions>button:not(#x){width:100%}}
:host main .server-conflicts>summary:not(#x){min-height:44px;display:flex;align-items:center;cursor:pointer;font-weight:600}
:host main .server-conflicts ul:not(#x){display:grid;gap:0;margin:0;padding:0;list-style:none}
:host main .server-conflicts li:not(#x){display:grid;gap:2px;padding:10px 0;border-top:1px solid var(--line);overflow-wrap:anywhere}
:host main .server-conflicts li>small{color:var(--muted)}
/* How often a task comes back: choice, the few fields that belong to it, one sentence with the next dates. */
:host main .task-recurrence-fields>small:not(#x){margin:-4px 0 0}
:host main .repeat-choice,:host main .repeat-days{display:grid;gap:8px;min-width:0}
:host main :is(.repeat-choice,.repeat-days)>.field-label:not(#x){margin:0;font-size:var(--fs-label,13px);font-weight:600;color:var(--ink)}
:host main :is(.repeat-choice,.repeat-days) small:not(#x){margin:0}
:host main .repeat-choice>.care-chips>button:not(#x#y){min-height:44px;margin:0;padding-block:8px}
@media(max-width:600px){:host main .repeat-choice>.care-chips{display:grid;grid-template-columns:repeat(3,minmax(0,1fr))}:host main .repeat-choice>.care-chips>button:not(#x#y#z){min-width:0;padding:6px 2px;font-size:14px;line-height:1.25;white-space:normal;overflow-wrap:break-word;hyphens:auto}}
:host main .repeat-days>.days:not(#x){display:grid;grid-template-columns:repeat(7,minmax(0,48px));gap:8px;margin:0}
:host main .repeat-days .day>span:not(#x){min-width:0;min-height:44px}
@media(max-width:350px){:host main .repeat-days>.days:not(#x){grid-template-columns:repeat(4,minmax(0,1fr))}:host main .repeat-choice>.care-chips>button:not(#x#y#z){font-size:12.5px}}
:host main .recipe-season{margin-block:16px}
:host main .recipe-season>.season-months{display:grid;grid-template-columns:repeat(auto-fill,minmax(58px,1fr));gap:8px;max-width:560px}
:host main .recipe-season>.season-months>button:not(#x#y#z){min-width:0;padding-inline:4px}
@media(max-width:600px){:host main .recipe-season>.season-quick:not(#x){grid-template-columns:repeat(2,minmax(0,1fr))}:host main .recipe-season>.season-months:not(#x){grid-template-columns:repeat(4,minmax(0,1fr))}}
:host main .meal-choice .season-now{display:block;color:var(--accent)}
:host main .repeat-row{display:grid;grid-template-columns:minmax(0,1fr);gap:12px;align-items:end;min-width:0}
@media(min-width:601px){:host main .repeat-row{grid-template-columns:repeat(auto-fill,minmax(200px,1fr))}}
:host main .repeat-row>label:not(#x){margin:0;min-width:0}
:host main .repeat-row input:not(#x),:host main .repeat-row select:not(#x){width:100%;min-width:0;height:44px;box-sizing:border-box;margin:0}
:host main .segmented.repeat-style:not(#x#y){display:grid;grid-template-columns:1fr 1fr;width:100%;max-width:360px;margin:0;box-sizing:border-box}
:host main .task-rhythm{display:grid;gap:2px;min-width:0;box-sizing:border-box;padding:12px 14px;border-radius:12px;background:var(--accent-soft);line-height:1.5;overflow-wrap:anywhere}
:host main .task-rhythm strong{font-weight:600;color:var(--ink)}
:host main .task-rhythm small:not(#x){margin:0;color:var(--ink)}
:host main .task-rhythm .repeat-date{white-space:nowrap}
:host main .task-who-fields:not(#x){margin-top:16px}
:host main .task-who-fields:empty{display:none}
:host main .task-more-rules:not(#x){margin:0;padding:0;border:0;border-top:1px solid var(--line);background:none;border-radius:0}
:host main .task-more-rules>summary:not(#x){display:flex;align-items:center;gap:8px;min-height:44px;margin:0;padding:0;font-weight:600;cursor:pointer;list-style:none}
:host main .task-more-rules>summary::before{content:none!important}
:host main .task-more-rules>summary>small:not(#x){margin:0;color:var(--muted);font-weight:400}
:host main .task-more-rules>summary::after{content:'';flex:none;margin-inline-start:auto;margin-inline-end:4px;width:8px;height:8px;border-right:2px solid currentColor;border-bottom:2px solid currentColor;transform:rotate(-45deg)}
:host main .task-more-rules[open]>summary::after{transform:rotate(45deg)}
:host main .task-links:not(#x){display:grid;gap:10px;margin:0;padding:14px 0 16px;border:0;border-top:1px solid var(--line);background:none;border-radius:0;box-shadow:none;min-width:0}
:host main .task-links[hidden]:not(#x){display:none}
:host main .task-links>h4:not(#x){margin:0;font-size:16px;font-weight:600}
:host main .task-links>p:not(#x),:host main .task-links>label:not(#x){margin:0}
:host main .task-links-hint:not(#x){color:var(--muted);font-size:14px;line-height:1.5}
:host main .task-links-warning:not(#x){color:var(--danger,#9d2f1f);font-weight:600}
:host main .task-link{display:grid;grid-template-columns:minmax(0,1fr) 44px;gap:4px 8px;align-items:center;padding:12px 6px 12px 14px;border-radius:12px;background:var(--accent-soft);min-width:0}
:host main .task-link>strong{overflow-wrap:anywhere;font-weight:600}
:host main .task-link>select:not(#x){grid-column:1/-1;width:calc(100% - 8px);min-width:0;height:44px;margin:0;box-sizing:border-box}
:host main .task-link>.task-link-off:not(#x){grid-row:1;grid-column:2;width:44px;min-width:44px;height:44px;min-height:44px;margin:0;padding:0;border:0;background:none;color:var(--muted);font-size:20px;box-shadow:none}
@media(min-width:601px){:host main .task-link{grid-template-columns:minmax(0,1fr) minmax(220px,1.2fr) 44px}:host main .task-link>select:not(#x){grid-column:2;grid-row:1;width:100%}:host main .task-link>.task-link-off:not(#x){grid-column:3}}
:host main .task-link-offer{display:flex;align-items:center;justify-content:space-between;gap:8px 12px;padding:4px 14px;min-width:0}
:host main .task-link-offer>span{display:grid;gap:1px;min-width:0;overflow-wrap:anywhere;line-height:1.4}
:host main .task-link-offer small:not(#x){margin:0;color:var(--muted)}
:host main .task-link-offer strong{font-weight:600}
:host main .task-link-offer>button:not(#x){flex:none;min-height:44px;margin:0}
:host main .task-more-content{display:grid;gap:14px;padding-block:4px 12px;min-width:0}
:host main .task-more-content>label:not(#x),:host main .task-more-content>small:not(#x),:host main .task-more-content>p:not(#x){margin:0}
:host main .task-plan-off>button{margin:0}
:host main .task-plan-on{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px}
:host main .task-plan-on>p{margin:0;flex:1 1 220px;color:var(--muted)}
:host main .task-checklist>summary:not(#x){display:flex;align-items:center;gap:8px;min-height:44px;padding:0!important;margin:0;font-size:var(--fs-label);line-height:1.35;list-style:none;cursor:pointer}
:host main .task-checklist>summary::before{flex:none;margin:0!important;color:var(--accent)}
:host main .task-checklist-label{min-width:0;flex:0 1 auto}
:host main .task-checklist-count{font-variant-numeric:tabular-nums;flex:none;color:var(--muted);font-weight:600}
:host main .task-checklist-items:not(#x){padding:0;margin:0}
:host main .task-checklist-items>label:not(#x){display:flex;align-items:center;gap:10px;min-height:44px;padding:6px 0;margin:0;overflow-wrap:anywhere}
:host main .task-checklist-items .checklist-recent:not(#x){display:block;margin:2px 0 0;font-size:13px;color:var(--muted)}
:host main .task-checklist-items>label>input{flex:none;width:20px;height:20px;margin:0;accent-color:var(--accent)}
:host main .task-workspace-actions>button[data-action=catalog]:not(#x){border:1px solid var(--accent);background:var(--surface);color:var(--accent);font-weight:650}
:host .r5-settings-switcher>summary::before{content:none!important;display:none!important}
:host .r5-settings-switcher>summary{justify-content:space-between;text-align:start}
:host main .calendar-settings-inline>p{margin:0 0 12px;color:var(--muted);font-size:var(--fs-caption);line-height:1.5}
:host main .calendar-settings-inline .calendar-options{gap:4px}
:host main .calendar-settings-inline .calendar-option{padding:8px 0;align-items:center}
:host main .calendar-settings-inline .calendar-option label{min-height:44px}
@media(max-width:600px){:host main .single-task-editor input,:host main .single-task-editor textarea,:host main .single-task-editor select,:host main .single-task-editor summary{scroll-margin-bottom:170px;scroll-margin-top:12px}}

/* One-calendar period picker and consistent household member field spacing. */
:host main .person-extra-fields{display:grid;gap:12px;min-width:0}
:host main .person-extra-fields>label{margin:0}
:host main .family-absence-settings{display:grid;gap:12px;min-width:0;margin:12px 0}
:host main .absence-periods{display:grid;gap:8px;min-width:0}
:host main .absence-periods p{margin:0;color:var(--muted)}
:host main .absence-period{display:grid;grid-template-columns:minmax(0,1fr) 44px;gap:8px;align-items:center}
:host main .absence-period-date:not(#x){border:1px solid var(--line);border-radius:12px;background:var(--surface);text-align:start;white-space:normal;min-height:44px}
`;

// Native calendar planning: month grid, person columns and confirmed drafts.
export const CALENDAR_PLANNER_CSS=String.raw`
.calendar-planner-tabs,.calendar-planner-actions{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-block:8px;min-width:0}
.calendar-planner-tabs button,.calendar-planner-actions button,.calendar-plan-day button,.calendar-plan-person button,.calendar-plan-import button,.calendar-plan-assign button{min-height:44px;min-width:44px;white-space:normal}
.calendar-planner-tabs button[aria-pressed="true"]{font-weight:700;outline:2px solid currentColor;outline-offset:-2px}
.calendar-planner-content{display:grid;gap:12px;min-width:0;container-type:inline-size}
.calendar-planner-content h2,.calendar-planner-content h3{margin:0;overflow-wrap:anywhere}
.calendar-planner-content label{display:grid;gap:4px;min-width:0;overflow-wrap:anywhere}
.calendar-planner-content input:not([type="checkbox"]),.calendar-planner-content select,.calendar-planner-content textarea{width:100%;max-width:100%;min-width:0;box-sizing:border-box;min-height:44px}
.calendar-planner-content label:has(input[type="checkbox"]){display:flex;align-items:center;min-height:44px;gap:8px}
.calendar-planner-month{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;min-width:0}
.calendar-plan-weekday{text-align:center;font-weight:600;padding:4px;min-width:0;overflow-wrap:anywhere}
.calendar-plan-day,.calendar-plan-person,.calendar-planner-editor,.calendar-plan-availability,.calendar-plan-import,.calendar-plan-assign,.calendar-plan-transport{border:1px solid var(--line);border-radius:8px;padding:8px;min-width:0;display:grid;gap:6px;align-content:start}
.calendar-plan-day{min-height:120px;margin-block:0}.calendar-plan-person{margin-block:0}
.calendar-plan-day.outside-month{opacity:.68}
.calendar-plan-day.is-today{outline:2px solid var(--accent,#115e55);outline-offset:-2px}
.calendar-plan-day>button:first-child{text-align:left;font-weight:600;font-size:12px}
.calendar-plan-event{display:grid;gap:2px;text-align:left;width:100%;overflow-wrap:anywhere;min-width:0;padding:6px}
.calendar-plan-event small{font-size:12px;overflow-wrap:anywhere}.calendar-plan-event strong{font-size:13px;overflow-wrap:anywhere}
.calendar-plan-people{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,180px),1fr));gap:8px;min-width:0;align-items:start}
.calendar-planner-fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.calendar-plan-assign fieldset{min-width:0;border:1px solid var(--line);border-radius:8px}
.calendar-plan-assign summary{min-height:44px;cursor:pointer}
.calendar-plan-assign:not([open])>*:not(summary){display:none}
.calendar-plan-import-row{display:flex;flex-wrap:wrap;align-items:center;gap:8px;border-block-start:1px solid var(--divider-color,#d7d2ca);padding-block:8px}
.calendar-plan-import form{display:grid;gap:8px}
.calendar-planner-content [disabled]{cursor:not-allowed}
.calendar-planner-content button:focus-visible,.calendar-planner-tabs button:focus-visible{outline:3px solid currentColor;outline-offset:2px}
.week-grid[hidden],.calendar [hidden]{display:none!important}
:host main .calendar .calendar-view-toolbar:not(#x){display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin:6px 0}
:host main .calendar .calendar-view-toolbar>.calendar-planner-tabs:not(#x){display:flex;align-items:center;flex:1 1 220px;gap:0;flex-wrap:wrap}
:host main .calendar .calendar-view-toolbar>.calendar-planner-tabs>button:not(#x){display:flex;align-items:center;justify-content:center;gap:6px;flex:0 1 auto;padding:0 12px;min-height:44px;background:transparent;color:var(--ink);border-radius:0;border-bottom:3px solid transparent;box-shadow:none;outline:none}
:host main .calendar .calendar-view-toolbar>.calendar-planner-tabs>button[aria-pressed=true]:not(#x){border-color:var(--accent);background:var(--soft);border-radius:8px 8px 0 0}
:host main .calendar .calendar-view-toolbar>.calendar-planner-tabs>button:focus-visible:not(#x){outline:2px solid currentColor;outline-offset:-3px}
:host main .calendar .calendar-planner-tabs>button svg{width:20px;height:20px;flex:none}
:host main .calendar .calendar-view-toolbar>.calendar-event-filter:not([open])>summary:not(#x){min-height:44px}
:host main .calendar .calendar-event-list:not(#x),:host main .calendar .calendar-event-list-group:not(#x){background:none;border:0;box-shadow:none;border-radius:0;padding:0;margin:0}
:host main .calendar .calendar-event-list-group:not(#x),:host main .calendar .calendar-task-list-group:not(#x){border-top:1px solid var(--line);padding-top:10px}
:host main .calendar .calendar-event-list-row:not(#x),:host main .calendar .calendar-task-list-row:not(#x){border:0;display:grid;align-items:start;gap:10px;min-width:0;background:transparent;padding:8px 0;grid-template-columns:minmax(0,30%) minmax(0,1fr)}
:host main .calendar:has([data-calendar-event-view][aria-pressed=true]) .calendar-dates,:host main .calendar:has([data-calendar-event-view][aria-pressed=true]) .calendar-strip,:host main .calendar:has([data-calendar-event-view][aria-pressed=true]) .calendar-week-strip,:host main .calendar:has([data-calendar-event-view][aria-pressed=true]) .day-strip{display:none}
:host main .calendar .calendar-planner-actions{margin:0;gap:6px}
:host main .calendar .calendar-planner-actions h2{font-size:18px}
:host main .calendar .calendar-planner-month{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:0;align-items:stretch}
:host main .calendar .calendar-plan-weekday{display:block;color:var(--muted);font-size:13px;font-weight:600}
:host main .calendar .calendar-plan-day:not(#x){display:flex;flex-direction:column;align-items:stretch;gap:2px;min-width:0;min-height:76px;padding:3px;border:0;border-top:1px solid var(--line);border-radius:0;box-shadow:none;background:none;outline:none;margin:0;opacity:1}
:host main .calendar .calendar-plan-day>button:first-child:not(#x){display:grid;place-items:center;align-self:center;position:relative;width:min(100%,44px);min-width:0;min-height:40px;padding:0;background:none;color:var(--ink);font-size:14px;border:1px solid transparent;border-radius:12px;box-shadow:none}
:host main .calendar .outside-month>button:first-child:not(#x){color:var(--muted);font-weight:400}
:host main .calendar .is-today>button:first-child:not(#x){border-color:var(--accent)}
:host main .calendar .calendar-plan-day>button:first-child[aria-pressed=true]:not(#x){background:var(--accent);color:var(--on-accent,#fff)}
:host main .calendar .calendar-plan-day>.calendar-plan-event:not(#x){display:block;background:var(--soft);color:var(--ink);min-height:34px;min-width:0;border:0;padding:5px 7px;text-align:left;border-radius:6px}
:host main .calendar .calendar-plan-day>.calendar-plan-event strong{display:block;text-overflow:ellipsis;white-space:nowrap;overflow:hidden}
:host main .calendar .calendar-plan-day>.calendar-plan-event small:not(:first-child){display:none}
:host main .calendar .calendar-planner-month{--bar:26px;--bar-gap:3px;--bar-top:47px;position:relative}
:host main .calendar .calendar-plan-space{flex:none;block-size:calc(var(--bars)*(var(--bar) + var(--bar-gap)))}
:host main .calendar .calendar-planner-month>.calendar-plan-bar:not(#x){position:relative;z-index:1;align-self:start;display:flex;align-items:center;gap:6px;box-sizing:border-box;width:auto;min-width:0;min-height:0;block-size:var(--bar);margin:calc(var(--bar-top) + var(--lane)*(var(--bar) + var(--bar-gap))) 3px 0;padding:0 8px;border:0;border-radius:6px;background:color-mix(in srgb,var(--accent) 16%,var(--surface));color:var(--ink);text-align:start;overflow:hidden;white-space:nowrap}
:host main .calendar .calendar-planner-month>.calendar-plan-bar.goes-on:not(#x){margin-inline-end:0;border-start-end-radius:0;border-end-end-radius:0}
:host main .calendar .calendar-planner-month>.calendar-plan-bar.came-before:not(#x){margin-inline-start:0;border-start-start-radius:0;border-end-start-radius:0}
:host main .calendar .calendar-plan-bar strong{overflow:hidden;text-overflow:ellipsis;min-width:0}
:host main .calendar .calendar-plan-bar small{display:none}
:host main .calendar .calendar-plan-until{color:var(--muted);font-size:12px;overflow:hidden;text-overflow:ellipsis;min-width:0;flex:0 9 auto}
:host main .calendar .calendar-plan-day>.calendar-plan-event:not(#x){position:relative}
:host main .calendar .calendar-plan-grow{position:absolute;inset-block:0;inset-inline-end:0;inline-size:18px;cursor:ew-resize;touch-action:none}
:host main .calendar .calendar-plan-grow::after{content:"";position:absolute;inset-block:25%;inset-inline-end:5px;inline-size:3px;border-radius:3px;background:currentColor;opacity:.4}
:host main .calendar .calendar-plan-event:is(:hover,:focus-visible) .calendar-plan-grow::after{opacity:.9}
:host main .calendar .calendar-plan-day.is-planned:not(#x){background:color-mix(in srgb,var(--accent) 12%,transparent)}
:host main .calendar .month-agenda{border-top:1px solid var(--line);padding-block:12px;display:grid;gap:8px}
:host main .calendar .month-agenda-heading h3{font-size:16px}
:host main .calendar .calendar-planner-content>p:empty{display:none}
@container(max-width:760px){
 :host main .calendar .calendar-plan-day:not(#x){min-height:44px;padding:2px 0}
 :host main .calendar .calendar-plan-day>.calendar-plan-event:not(#x),:host main .calendar .calendar-plan-day>.month-more:not(#x){display:none}
 /* On phones a bar only shows how long something takes. The day below names it. */
 :host main .calendar .calendar-planner-month{--bar:6px;--bar-gap:2px;--bar-top:45px}
 :host main .calendar .calendar-planner-month>.calendar-plan-bar:not(#x){pointer-events:none;padding:0;border-radius:3px;background:var(--accent)}
 :host main .calendar .calendar-planner-month>.calendar-plan-bar>*{display:none}
 :host main .calendar .calendar-plan-day>button[data-has-events]::after{content:'';position:absolute;bottom:3px;width:5px;height:5px;border-radius:50%;background:currentColor}
 :host main .calendar .calendar-planner-fields,:host main .calendar .calendar-plan-people{grid-template-columns:minmax(0,1fr)}
}
@media(max-width:760px){
 :host main .calendar .calendar-view-toolbar>.calendar-planner-tabs>button:not(#x){flex:1 1 0;min-width:38px;padding:0 3px}
 :host main .calendar .calendar-planner-tabs>button span{display:none}

 :host main .calendar .calendar-view-toolbar>.calendar-planner-tabs:not(#x){flex-basis:190px}
 :host main .calendar .calendar-view-toolbar>.calendar-event-filter:not([open])>summary:not(#x){padding-inline:6px}
 :host main .calendar .calendar-planner-actions h2{font-size:16px}
}
/* Keep calendar controls distinct from the global pill button rules. */
:host main .calendar .calendar-view-toolbar .calendar-event-views>button:not(#x){background:transparent!important;border-radius:8px!important;flex:0 1 auto!important;box-shadow:none!important;border:0!important}
:host main .calendar .calendar-view-toolbar .calendar-event-views>button[aria-pressed=true]:not(#x),
:host main .calendar .calendar-plan-day>button:first-child[aria-pressed=true]:not(#x){background:var(--ink)!important;color:var(--surface)!important}
:host main .calendar .calendar-plan-day>button:first-child[aria-pressed=false]:not(#x){background:none!important}
:host main .calendar .calendar-plan-day>button[aria-current=date]:not(#x){box-shadow:inset 0 0 0 2px var(--accent)!important}
@media(max-width:760px){
 :host main .calendar .calendar-view-toolbar:not(#x){display:flex!important;gap:4px!important;align-items:center!important}
 :host main .calendar .calendar-view-toolbar>.calendar-event-views:not(#x){flex:1 1 184px!important;gap:0!important;align-items:center!important}
 :host main .calendar .calendar-view-toolbar .calendar-event-views>button:not(#x){flex:1 1 0!important;min-width:34px!important;padding:0!important}
 :host main .calendar .calendar-view-toolbar>.calendar-event-filter:not([open]){flex:0 0 auto!important}
 :host main .calendar .calendar-view-toolbar>.calendar-event-filter:not([open])>summary:not(#x){padding:0 5px!important;min-height:44px!important}
 :host main .calendar .calendar-view-toolbar>.calendar-event-filter:not([open])>summary::after{display:none!important}
 :host main .calendar .calendar-plan-day>button:first-child:not(#x){min-width:0!important;padding:0!important;max-width:100%!important}
}
:host main .calendar .month-action svg{width:20px;height:20px;flex:none}
:host main .calendar .month-action{display:inline-flex;align-items:center;gap:6px;justify-content:center}
:host main .calendar .month-task{border-top:1px solid var(--line);padding:10px 0;overflow-wrap:anywhere}
:host main .calendar .month-task-count{font-size:12px;text-align:center;color:var(--muted)}
@container(max-width:760px){
 :host main .calendar .month-task-count{display:none}
 :host main .calendar .month-action:not(.active) span{display:none}
}
@media(max-width:760px){
}
:host main .calendar-title-actions{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
:host main .calendar-title-actions .hp-entry{margin:0;padding:0}
:host main .calendar-title-actions .hp-entry .hp-primary{min-height:44px;background:transparent!important;color:var(--ink)!important;font-size:13px;border:0!important;padding:0 6px}
:host main .calendar .month-tools{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-inline-start:auto}
:host main .calendar .month-tools .month-action{padding:0 12px}
:host main .calendar .month-tools .calendar-quick-tools [hidden]{display:none!important}
@container(max-width:760px){
 :host main .calendar .month-tools{grid-column:1/-1;justify-content:flex-end;gap:6px}
 :host main .calendar .month-tools .month-action{padding:0!important;width:44px}
 :host main .calendar .month-tools .month-action.active{width:auto;padding-inline:12px!important}
 :host main .calendar .month-tools .month-action.active span{display:inline}
}

:host main .calendar .calendar-label-short{display:none}
@media(max-width:760px){
 :host main .calendar .calendar-view-toolbar .calendar-event-views>button:not(#x){
  flex-direction:column!important;justify-content:center!important;align-items:center!important;gap:3px!important;min-height:48px!important;
 }
 :host main .calendar .calendar-view-toolbar .calendar-event-views>button:not(#x){min-width:40px!important}
 :host main .calendar .calendar-view-toolbar .calendar-event-views>button .calendar-label-full{display:none!important}
 :host main .calendar .calendar-view-toolbar .calendar-event-views>button .calendar-label-short{
  display:block!important;font-size:10px!important;line-height:1.15!important;white-space:nowrap;color:inherit
 }
 :host main .calendar .calendar-view-toolbar>.calendar-event-views:not(#x){flex-basis:204px!important}
 :host main .calendar .calendar-view-toolbar>.calendar-event-filter:not([open])>summary:not(#x){min-height:48px!important}
}
/* One calendar heading, one date row, one content surface. */
:host main .calendar-with-title-tools .calendar-title-actions:not(#x){display:flex;align-items:center;gap:4px;justify-content:space-between;flex-wrap:wrap;width:100%}
:host main .calendar-with-title-tools .calendar-title-actions h2:not(#x){margin:0;flex:1 1 auto}
:host main .calendar-title-tools{display:flex;align-items:center;justify-content:flex-end;gap:4px;flex-wrap:wrap;margin-inline-start:auto}
:host main .calendar-title-tools .calendar-quick-tools:not(#x){display:flex!important;flex-wrap:nowrap!important;align-items:center!important;margin:0!important;gap:4px!important}
:host main .calendar-title-tools .calendar-quick-tools .calendar-refresh-icon:not(#x){display:grid!important;place-items:center!important;width:44px!important;height:44px!important;min-width:44px!important;padding:0!important;color:var(--ink)!important}
:host main .calendar-title-tools .calendar-quick-tools .calendar-refresh-icon svg{display:block!important;width:22px!important;height:22px!important;visibility:visible!important}
:host main .calendar-title-tools .month-action{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:44px}
:host main .calendar-title-tools .month-action svg{width:20px;height:20px;flex:none}
:host main .calendar-title-tools [hidden],:host main .calendar-title-tools .calendar-quick-tools .calendar-refresh-icon[hidden]:not(#x){display:none!important}
@media(max-width:760px){
 :host main:has(.calendar-with-title-tools) section.calendar:not(#x){padding:10px!important}
 :host main .calendar-with-title-tools:not(#x){margin-bottom:8px!important;gap:4px!important}
 :host main .calendar-with-title-tools .calendar-title-actions:not(#x){gap:4px}
 :host main .calendar-title-tools .month-action:not(.active):not(#x){width:44px;min-width:44px;min-height:44px;padding:0!important}
 :host main .calendar-title-tools .month-action:not(.active) span{display:none}
 :host main .calendar-with-title-tools .calendar-title-actions .hp-entry{order:2}
 :host main .calendar .calendar-view-toolbar:not(#x){margin-block:0 6px!important}
 /* Empty dates are orientation, not a row of equally prominent content cards.
    Keep their day labels and drop targets, and emphasize today's date and entries. */
 :host main .week-grid>.day-card.day-card-empty:not(.current-day):not(#x){padding:6px 16px!important;box-shadow:none!important}
 :host main .calendar .calendar-view-toolbar>.calendar-event-filter:not([open]):not(#x){margin:0!important;padding-block:0!important}
}

:host main .calendar .calendar-view-toolbar:not(#x){align-items:flex-start!important}
`;

export const DASHBOARD_CARD_CSS = String.raw`
:host{display:block;min-width:0;color:var(--primary-text-color,inherit);font:400 15px/1.45 var(--ha-font-family-body,system-ui,sans-serif);overflow-wrap:anywhere}
*{box-sizing:border-box;min-width:0}
:host>div{height:100%}
ha-card{display:block;height:100%;background:var(--ha-card-background,var(--card-background-color,transparent));border-radius:var(--ha-card-border-radius,20px)}
section{padding:16px;display:flex;flex-direction:column;height:100%;gap:12px}
section.compact{gap:8px;padding:12px}
h2{display:flex;align-items:center;gap:10px;font-size:20px;line-height:1.25;font-weight:680;letter-spacing:-.01em;margin:0}
ha-icon{color:var(--primary-color);flex:none}
ul{list-style:none;padding:0;margin:0}
li{display:grid;gap:3px;padding:10px 0}
li+li{border-top:1px solid var(--divider-color,color-mix(in srgb,currentColor 14%,transparent))}
li:first-child{padding-top:0}li:last-child{padding-bottom:0}
.compact li{padding-block:5px}
small,p{font-size:13px;font-weight:400;color:var(--secondary-text-color,inherit);margin:0}
:host [data-color=sage]{--tt:#2f7d6b}:host [data-color=ocean]{--tt:#2f6fb3}:host [data-color=sky]{--tt:#3fa0c8}:host [data-color=violet]{--tt:#7a5cc0}:host [data-color=rose]{--tt:#cc5c92}:host [data-color=red]{--tt:#c4493d}:host [data-color=orange]{--tt:#d9772b}:host [data-color=amber]{--tt:#c9a01e}:host [data-color=lime]{--tt:#7fa32c}:host [data-color=teal]{--tt:#1f9494}:host [data-color=brown]{--tt:#8a6242}
h3{margin:0;font-size:15px;font-weight:600}
.plan{display:grid;gap:8px}.plan+.plan{padding-top:12px;border-top:1px solid var(--divider-color,color-mix(in srgb,currentColor 14%,transparent))}
li.lesson{grid-template-columns:48px minmax(0,1fr);gap:10px;padding-block:7px}
li.lesson>time{font-weight:600;font-variant-numeric:tabular-nums}
li.lesson>time.none::before{content:'';display:block;width:12px;height:12px;margin-top:5px;border-radius:4px;background:var(--tt,#6b7280)}
li.lesson>span{display:grid;gap:2px}li.lesson strong{font-size:13px;font-weight:600}
li.lesson.off>span>span{text-decoration:line-through}
.scroll{overflow-x:auto;container-type:inline-size}
table{width:100%;border-collapse:separate;border-spacing:3px;table-layout:fixed;font-size:13px}
th,td{padding:0;text-align:start;vertical-align:top;height:1px}
thead th{padding:2px;font-weight:500;text-align:center;color:var(--secondary-text-color,inherit)}thead th small{display:block;font-size:15px;font-weight:600;color:var(--primary-text-color,inherit)}
tbody th,thead td{width:46px}tbody th{padding-top:6px;font-size:12px;font-weight:500;color:var(--secondary-text-color,inherit);font-variant-numeric:tabular-nums}
.cell{display:grid;align-content:start;gap:1px;height:100%;min-height:36px;padding:6px;border:1px solid var(--divider-color,color-mix(in srgb,currentColor 14%,transparent));border-radius:8px;line-height:1.25;hyphens:auto}
.cell+.cell{margin-top:3px}
.cell.lesson{border-color:transparent;background:color-mix(in srgb,var(--tt) 18%,transparent);font-weight:600}
.cell.lesson small{font-size:12px;color:inherit;opacity:.8}
.cell.new{border-color:var(--tt)}.cell.off{background:none;border:1px dashed currentColor;text-decoration:line-through}
.cell.whole{align-content:center;text-align:center;color:var(--secondary-text-color,inherit)}
@container (max-width:360px){tbody th,thead td{width:36px}.cell{padding:6px 3px;hyphens:none}.cell.lesson{text-align:center}.cell.lesson small{display:none}.cell.whole{writing-mode:vertical-rl;place-content:center}}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
progress{width:100%;height:10px;accent-color:var(--primary-color)}
a{display:flex;align-items:center;min-height:44px;margin-top:auto;color:var(--primary-color);font-weight:600;text-underline-offset:3px}
label,legend{display:grid;gap:6px;min-height:44px;font-size:13px;font-weight:600;margin-block:8px}
input,select{width:100%;min-height:44px;font:inherit;font-size:16px;font-weight:400;padding:8px 12px;color:inherit;background:var(--card-background-color,transparent);border:1px solid var(--secondary-text-color,currentColor);border-radius:12px}
.check{display:flex;align-items:center;justify-content:space-between;cursor:pointer;margin:0}
input[type=checkbox]{width:20px;height:20px;min-height:0;flex:none;accent-color:var(--primary-color)}
fieldset{padding:8px 12px;max-height:300px;overflow:auto;border:1px solid var(--divider-color,currentColor);border-radius:12px}
legend{min-height:0}
:focus-visible{outline:2px solid var(--primary-color,currentColor);outline-offset:2px}
`;

export const HOUSEHOLD_PLANNING_CSS=String.raw`
.hp-proof{display:block;max-width:min(320px,100%);max-height:240px;margin:8px 0;border-radius:12px;object-fit:cover}
.hp-entry{display:flex;flex-wrap:wrap;gap:8px;margin-block:8px;align-items:center}
.hp-dialog{box-sizing:border-box;width:min(760px,calc(100vw - 24px));max-width:100%;max-height:90dvh;overflow:hidden;padding:18px;border:1px solid var(--line);border-radius:20px;background:var(--surface);color:var(--ink);font:inherit;box-shadow:0 12px 50px #0003}
.hp-dialog[open]{display:flex;flex-direction:column;gap:12px}
.hp-dialog::backdrop{background:rgba(15,26,30,.46)}
.hp-dialog .hp-body{display:flex;flex-direction:column;gap:12px;min-height:0;overflow:auto;overscroll-behavior:contain;padding:4px;overflow-wrap:anywhere}
.hp-dialog .hp-body>*{flex-shrink:0}
.hp-dialog *{box-sizing:border-box;min-width:0;max-width:100%}
.hp-dialog .hp-bar{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.hp-dialog>.hp-bar{justify-content:space-between;flex-wrap:nowrap}
.hp-dialog>.hp-bar>h2,.hp-dialog>.hp-bar>h3{flex:1 1 auto}
.hp-dialog>.hp-bar>button{flex:none;white-space:nowrap;overflow-wrap:normal}
.hp-dialog .hp-receipt-numbers{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);align-items:end;gap:8px}
.hp-dialog .hp-receipt-numbers label{margin:0}
.hp-dialog .hp-kitty:not([hidden]){display:grid;gap:12px;margin:0 0 12px;padding:14px;border:1px solid var(--line);border-radius:16px}
.hp-dialog .hp-kitty label{margin:0}
.hp-dialog .hp-kitty fieldset{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(150px,100%),1fr));gap:0 12px;min-width:0;margin:0;padding:0;border:0}
.hp-dialog .hp-kitty legend:not(#x#y){padding:0 0 4px;font-size:14px;font-weight:600}
.hp-dialog .hp-kitty small{margin:0}
.hp-dialog .hp-receipt-gap:not([hidden]){display:grid;gap:8px;margin:0 0 12px;padding:14px;border:1px solid var(--danger);border-radius:16px}
.hp-dialog .hp-receipt-gap>*{margin:0}
.hp-dialog .hp-receipt-gap>strong{font-size:15px;line-height:1.4;font-variant-numeric:tabular-nums}
.hp-dialog .hp-receipt-gap>button{justify-self:start;border-color:transparent;background:none;color:var(--muted)}
.hp-dialog .hp-receipt-choices{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(150px,100%),1fr));gap:8px}
.hp-dialog .hp-receipt-choices>button{margin:0;width:100%}
.hp-dialog .hp-receipt-items{border:1px solid var(--line);border-radius:16px}
.hp-dialog .hp-receipt-items:empty{display:none}
.hp-dialog .hp-receipt-items>article{position:relative;display:block;border:0;border-radius:0;padding:0}
.hp-dialog .hp-receipt-items>article+article{border-top:1px solid var(--line)}
.hp-dialog .hp-receipt-item{display:block}
.hp-dialog .hp-receipt-item>:not(summary){margin:12px 12px 0}
.hp-dialog .hp-receipt-item>input,.hp-dialog .hp-receipt-item>select,.hp-dialog .hp-receipt-item>button{width:calc(100% - 24px)}
.hp-dialog .hp-receipt-item[open]{padding-bottom:12px}
.hp-dialog .hp-receipt-item>summary{display:flex;align-items:center;gap:12px;min-height:54px;padding:8px 12px;list-style:none;border-radius:16px}
.hp-dialog .hp-receipt-item>summary::-webkit-details-marker{display:none}
.hp-dialog .hp-receipt-item>summary::before{content:none!important;display:none!important}
.hp-dialog .hp-receipt-item>summary::after{content:'';flex:none;width:8px;height:8px;margin:-4px 2px 0 0;border-right:1.6px solid var(--muted);border-bottom:1.6px solid var(--muted);transform:rotate(45deg)}
.hp-dialog .hp-receipt-item[open]>summary::after{transform:rotate(-135deg);margin-top:4px}
.hp-dialog .hp-receipt-name{flex:1 1 auto;line-height:1.35}
.hp-dialog .hp-receipt-name small{line-height:1.4}
.hp-dialog .hp-receipt-doubt:not([hidden]){display:block;margin-top:2px;font-size:13px;line-height:1.4;font-style:normal;font-weight:600;color:var(--danger)}
.hp-dialog .hp-receipt-gap>p{font-size:14px;line-height:1.45}
.hp-dialog .hp-receipt-item>summary>.hp-receipt-name{margin-inline-end:104px}
.hp-dialog .hp-receipt-items>article{margin:0!important}
.hp-dialog .hp-receipt-items>article>.hp-receipt-cost{position:absolute;top:5px;inset-inline-end:38px;width:96px;margin:0;font-size:0;line-height:0}
.hp-dialog .hp-receipt-cost>input{width:100%;min-height:44px;margin:0;padding:8px 10px;font-size:16px;line-height:1.3;text-align:end;font-variant-numeric:tabular-nums;-moz-appearance:textfield;appearance:textfield}
.hp-dialog .hp-receipt-cost>input::-webkit-inner-spin-button{display:none}
.hp-dialog .hp-incomplete>.hp-receipt-cost>input:placeholder-shown,.hp-dialog .hp-doubtful>.hp-receipt-cost>input{border-color:var(--danger)}
.hp-dialog .hp-receipt-fix:not([hidden]){display:block;margin:0 12px 10px}
.hp-dialog .hp-draft{display:grid;gap:12px}
.hp-dialog .hp-draft>button{justify-self:start}
.hp-dialog .hp-draft>:empty,.hp-dialog .hp-draft>[hidden]{display:none}
.hp-dialog .hp-bulk{display:grid;gap:12px}
.hp-dialog .hp-bulk .hp-pair{display:grid;grid-template-columns:minmax(0,1fr) minmax(160px,30%);align-items:end;gap:12px}
.hp-dialog .hp-bulk .hp-pair label{margin:0}
@media(max-width:540px){.hp-dialog .hp-bulk .hp-pair{grid-template-columns:minmax(0,1fr);gap:8px}}
.hp-dialog h2,.hp-dialog h3,.hp-dialog p{margin:0;white-space:pre-wrap}
.hp-dialog h2{font-size:20px;font-weight:680}
.hp-dialog h3{font-size:17px;font-weight:650}
.hp-dialog article,.hp-dialog details{display:grid;gap:8px;border:1px solid var(--line);border-radius:16px;padding:12px}
.hp-dialog article details{border:none;padding:0}
.hp-dialog details>*+*{margin-top:8px}
.hp-dialog label,.hp-dialog small{display:block;font-size:13px;font-weight:600;line-height:1.45}
.hp-dialog small,.hp-task-state{color:var(--muted);font-size:13px;font-weight:400}
.hp-dialog input:not([type=checkbox]),.hp-dialog textarea:not(._),.hp-dialog select:not(._){display:block;width:100%;font-size:16px;background:var(--surface);color:var(--ink);border:1px solid var(--line-strong);min-height:44px;padding:10px;border-radius:12px;margin-top:4px}
.hp-dialog textarea{min-height:90px;resize:vertical}
.hp-dialog .hp-bar label{flex:1 1 155px}
.hp-dialog .hp-draft>.hp-bar{align-items:end}
.hp-dialog .hp-check{display:flex;align-items:center;gap:12px;font-size:15px;min-height:44px}
.hp-dialog .hp-check input{order:-1;width:22px;height:22px;min-height:0;flex:none;accent-color:var(--accent)}
.hp-dialog button,.hp-entry button,.hp-dialog summary,.org-family-timers>summary{min-height:44px;cursor:pointer;font-size:15px;font-weight:600;white-space:normal;overflow-wrap:anywhere}
.hp-dialog summary,.org-family-timers>summary{padding-block:10px}
.hp-dialog button,.hp-entry button{border:1px solid var(--line);border-radius:24px;padding:10px 15px;background:var(--tonal);color:var(--ink)}
.hp-dialog .hp-primary,.hp-entry .hp-primary{color:var(--ink);border-color:var(--accent);background:color-mix(in srgb,var(--accent) 15%,var(--surface))}
.hp-dialog .hp-status:empty{display:none}
.hp-dialog :focus-visible,.hp-entry button:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.hp-dialog .hp-body:fullscreen{background:var(--surface);color:var(--ink);padding:clamp(16px,5vw,60px);align-items:stretch}
.hp-dialog .hp-body:fullscreen button{min-height:60px;font-size:20px}
.hp-dialog .hp-face{background:#203656;color:#fff4d5;padding:20px;text-align:center;border-radius:20px}
.hp-dialog .hp-face.day{background:#ffe5a1;color:#453119}
.hp-dialog .hp-face strong{font-size:clamp(48px,12vw,96px);font-variant-numeric:tabular-nums}
.hp-dialog .hp-face p{font-size:17px;color:inherit}
@media(max-width:500px){.hp-dialog{padding:10px}.hp-dialog .hp-bar>button{flex:1 1 auto}.hp-dialog .hp-body{gap:8px}}
/* Extra tools sit under the page title as a calm tonal action, never above it. */
.hp-dialog .hp-tabs{display:flex!important;flex-wrap:nowrap!important;overflow-x:auto;scrollbar-width:none;gap:4px;padding:4px;border-radius:999px;background:var(--tonal);flex-shrink:0}
.hp-dialog .hp-tabs::-webkit-scrollbar{display:none}
.hp-dialog .hp-tabs>button{flex:0 0 auto!important;width:auto!important;max-width:none!important;min-height:40px;padding:8px 14px!important;border:0!important;border-radius:999px!important;background:transparent!important;color:var(--muted)!important;font-size:13px!important;white-space:nowrap!important;overflow-wrap:normal!important}
.hp-dialog .hp-tabs>button[aria-pressed=true]{background:var(--surface)!important;color:var(--ink)!important;box-shadow:0 1px 3px rgba(0,0,0,.12)!important}
.hp-dialog .hp-close{flex:0 0 44px!important;display:grid!important;place-items:center;width:44px!important;height:44px;min-height:44px;padding:0!important;border:1px solid var(--btn-line,var(--line))!important;border-radius:999px!important;background:transparent!important;color:var(--ink)}
.hp-dialog .hp-close:hover{background:var(--tonal)!important}
.hp-dialog>.hp-bar{flex-wrap:nowrap!important}
.hp-dialog>.hp-bar>h2{flex:1 1 auto;min-width:0}
.hp-dialog .hp-body .hp-primary:not(.hp-tabs *){background:var(--accent)!important;border-color:transparent!important;color:var(--onaccent,#fff)!important}
`;

/* 0.93.0-beta.7 live audit: header rows, task menus, quick task fields, secondary buttons. */
export const AUDIT083_CSS=String.raw`
:host nav.group-nav .nav-label:not(#x):not(#y){display:inline-flex;align-items:center;gap:3px;min-width:0;text-align:center}
:host nav.group-nav .nav-label>.nav-chevron{flex:none}
@media(min-width:601px){:host nav.group-nav>.nav-group:not(#x),:host nav.group-nav>.nav-single:not(#x){flex:1 1 auto}:host nav.group-nav .nav-label:not(#x):not(#y){white-space:nowrap;overflow-wrap:normal;word-break:normal}}
@media(min-width:601px) and (max-width:759px){:host nav.group-nav>:is(.nav-group,.nav-single)>summary>.nav-icon:not(#x),:host nav.group-nav>.nav-single>.nav-icon:not(#x){display:none}}
:host main .organization-view>:is(.pageintro,.hp-entry,.studio-toolbar)+.org-grid{margin-top:16px}
:host main .finance-secondary-add:not(#x):not(#y){background:transparent!important;border:1px solid var(--btn-line,var(--line))!important;color:var(--ink)!important}
:host main .task:has(.task-options[open]):not(#x){flex-wrap:nowrap}
:host :is(main,dialog) .task-options:not(#x):not(#y){position:relative;width:auto!important;padding:0!important;border:0!important;margin-inline-start:auto}
:host :is(main,dialog) .task-options[open]>summary:not(#x):not(#y){margin-inline-start:0;background:var(--tonal)!important}
:host :is(main,dialog) .task-options>.task-menu{position:absolute;inset-inline-end:0;top:calc(100% + 6px);z-index:30;display:grid;gap:8px;width:max-content;min-width:240px;max-width:min(320px,calc(100vw - 32px));padding:12px;border:1px solid var(--line);border-radius:16px;background:var(--surface);color:var(--ink);box-shadow:0 12px 32px rgba(0,0,0,.16)}
:host :is(main,dialog) .task-options>.task-menu label{display:grid;gap:6px;margin:0;font-size:var(--fs-label,13px);font-weight:600}
:host :is(main,dialog) .task-options>.task-menu button{width:100%;min-height:44px}
:host main .task-editor-card fieldset:has(>.task-room-picker)>legend:not(#x){padding:0;margin:0 0 6px;font-size:var(--fs-label,13px);font-weight:600;color:var(--ink)}
:host main .quick-task-date>span{font-size:var(--fs-label,13px);font-weight:600;color:var(--ink)}
:host main .task-room-picker>summary span:not(#x),:host main .task-room-picker>summary b:not(#x),:host main .task-room-picker>summary strong:not(#x){font-weight:400;color:var(--ink)}
:host main .task-room-picker>summary:not(#x):not(#y){font-weight:400;color:var(--ink)}
:host main .task-room-picker>summary::after{width:7px!important;height:7px!important;border-right-width:1.5px!important;border-bottom-width:1.5px!important;border-color:var(--muted)!important}
:host main .challenge-team-rule{color:var(--muted);font-size:var(--fs-caption,13px)}
:host nav.group-nav .nav-dropdown{display:grid;gap:2px}
:host nav.group-nav .nav-dropdown button:not(#x):not(#y){background:transparent!important;border:0!important;border-radius:10px!important;box-shadow:none!important;color:var(--ink)}
:host nav.group-nav .nav-dropdown button:hover:not(#x):not(#y){background:var(--tonal)!important}
:host nav.group-nav .nav-dropdown button.selected:not(#x):not(#y),:host nav.group-nav .nav-dropdown button[aria-current=page]:not(#x):not(#y){background:var(--accent-soft)!important;color:var(--accent)!important}
:host :is(main,dialog) .task-options.task-overdue>summary:not(#x):not(#y){min-height:44px;padding:0 16px}
:host main .task.r5-task>.task-options,:host main .task.r5-task>.draghandle,:host main .task.r5-task>.actual-button,:host main .task.r5-task>.claim-button{align-self:flex-start}
@media(hover:hover) and (pointer:fine){:host main .task.r5-task .draghandle:not(#x){display:grid;place-items:center;width:28px;height:44px;line-height:1;color:var(--muted);cursor:grab}}
:host .studio-controls .studio-grip:not(#x):not(#y),:host .studio-controls .studio-gear:not(#x):not(#y),:host .studio-controls .studio-remove:not(#x):not(#y){display:grid!important;place-items:center;flex:none;width:44px!important;min-width:44px!important;max-width:44px;height:44px!important;min-height:44px!important;max-height:44px;padding:0!important;line-height:1!important;aspect-ratio:1}
:host .studio-controls .studio-gear:not(#x):not(#y),:host .studio-controls .studio-remove:not(#x):not(#y){border-radius:50%!important}
:host .studio-controls .studio-remove:not(#x):not(#y){font-size:18px}
:host .studio-controls .studio-grip>span{display:block;line-height:1;letter-spacing:-2px;margin-inline-start:-2px}
:host main .member-avatar-controls:not(#x){align-items:flex-end}
:host main .member-avatar-controls input[type=file]:not(#x){box-sizing:border-box;min-height:44px;height:44px;padding-block:0;display:flex;align-items:center}
:host main .member-avatar-controls>button:not(#x){min-height:44px;height:44px;margin:0}
:host main .person-editor-card :is(label+label,label+.head,.food-profile+label):not(.checkline):not(.day):not(#x){margin-top:12px}
:host main .person-name-row:not(#x):not(#y){display:flex!important;align-items:flex-end;gap:8px;flex-wrap:nowrap}
:host main .person-name-row>label:not(#x){flex:1 1 auto;min-width:0;margin:0}
:host main .person-name-row>label input,:host main .person-name-row>label select{box-sizing:border-box;height:44px;min-height:44px}
:host main .person-name-row>button[data-action=delete-person]:not(#x):not(#y){flex:none;display:grid;place-items:center;width:44px;height:44px;min-height:44px;padding:0;margin:0;border-radius:50%;line-height:1}
:host main .progress-settings-group fieldset.progress-settings>legend,:host main [data-settings-group=progress] fieldset.progress-settings>legend{display:none}
:host main [data-settings-group=progress] fieldset.progress-settings:not(#x):not(#y){display:grid!important;grid-template-columns:minmax(0,1fr)!important;gap:12px;margin:0;padding:0;border:0;max-inline-size:720px}
:host main [data-settings-group=progress] fieldset.progress-settings>label:not(#x),:host main [data-settings-group=progress] fieldset.progress-settings>details:not(#x),:host main [data-settings-group=progress] fieldset.progress-settings>small:not(#x){grid-column:1/-1;margin:0}
:host main [data-settings-group=progress] fieldset.progress-settings>label:not(.checkline):not(#x){display:grid;gap:6px}
:host main [data-settings-group=progress] fieldset.progress-settings>small:not(#x){margin-top:-6px;color:var(--muted)}
:host main .mealie-sync-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}
:host main [data-settings-group=calendar] .module-calendar-settings:not(#x):not(#y){display:block;margin-top:12px;padding:0;border:0;background:transparent}
:host main [data-settings-group=calendar] .module-calendar-settings label:not(#x){display:grid;gap:6px}
:host main [data-settings-group=calendar] .module-calendar-settings select:not(#x){width:100%}
:host main .wall-settings .wall-pin-row:not(#x):not(#y){align-items:flex-end}
:host main .wall-settings .wall-pin-row>button:not(#x){min-height:44px;height:44px;margin:0}
:host main .wall-settings .wall-pin-row input:not(#x){box-sizing:border-box;height:44px;min-height:44px}
:host main .wall-content-settings>label.setting-switch:not(#x){display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:48px;margin:0;border-top:1px solid var(--line)}
:host main .wall-content-settings>label.setting-switch>input:not(#x){order:2;margin:0 0 0 auto}
`;
export const SETTINGS_CSS = String.raw`
/* Settings: local presentation, inline help and date ranges. */
:host main .local-appearance:not(#x){margin:0 0 16px}
:host main .setting-info:not(#x){padding:0;margin:0;border:0;background:none;box-shadow:none}
:host main .setting-info>button:not(#x):not(#y){display:grid;place-items:center;padding:0;width:44px;height:44px;min-height:44px;min-width:44px;color:var(--accent);font-size:15px;cursor:pointer}
:host main .settings-group:has(>.settings-content>.setting-info),:host main form>section:has(>.setting-info),:host main .device-mode-help{position:relative}
:host main .settings-group:has(>.settings-content>.setting-info)>summary:not(#x){padding-inline-end:52px}
:host main .settings-content>.setting-info>button:not(#x){position:absolute;inset:0 4px auto auto}
:host main .device-mode-help .setting-info>button:not(#x){position:absolute;inset:0 0 auto auto}
:host main .device-mode-help:not(#x){display:grid;align-content:center;min-height:44px;padding-right:52px}
:host main .device-mode-help>p:not(#x){margin:0}
:host main .setting-info>button[aria-expanded]:not(#x)::after{content:none!important;display:none!important}
:host main .setting-info>button:not(#x):not(#y){border:0!important;box-shadow:none!important;background:radial-gradient(circle,transparent 10px,currentColor 10px 11px,transparent 12px)!important}
:host main .settings-group,:host main .device-settings{scroll-margin-top:76px}
:host main .device-settings-heading:not(#x){top:64px}
:host main form>section>.setting-info>button:not(#x){float:right;margin-left:8px}
:host main form>section>.setting-info>p{clear:both}
:host main form>section>.setting-info+h2:not(#x){display:flex;align-items:center;min-height:44px}
:host main form>section>.setting-info~.task-editor-card{clear:both}
:host main .people-settings>.setting-info:not(#x){display:contents}
:host main .people-settings>.setting-info>button:not(#x){position:absolute;top:16px;right:16px}
:host main .people-settings>.head:not(#x){padding-right:52px}
:host main .people-settings>.setting-info>p:not(#x){margin-right:52px}
:host main .setting-info>p:not(#x){margin:0 0 12px;padding:12px;background:var(--accent-soft);border-radius:12px;line-height:1.5}
:host main .absence-editor,:host main .vacation-period:not(#x),:host main .period-actions,:host main .period-dates,:host main .absence-add{display:grid;grid-template-columns:minmax(0,1fr);gap:12px;min-width:0}
:host main .absence-editor>button{justify-self:start}
:host main .vacation-period:not(#x){padding:16px;border:1px solid var(--line);border-radius:12px}
:host main .absence-editor label:not(#x),:host main .absence-editor input:not(#x),:host main .absence-editor select:not(#x),:host main .absence-editor h4:not(#x),:host main .absence-editor p:not(#x),:host main .absence-editor button:not(#x){margin:0;min-width:0}
:host main .absence-editor input:not(#x),:host main .absence-editor select:not(#x),:host main .absence-editor button:not(#x){box-sizing:border-box;min-height:var(--touch-target,44px)}
:host main .period-heading{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;overflow-wrap:anywhere}
:host main .absence-editor .period-dates,:host main .absence-editor .absence-add{align-items:end}
:host main .period-actions{align-items:start}
:host main .period-actions>[role=group]{grid-column:1/-1;order:3;max-width:480px;width:100%;margin:auto}
:host main .period-actions>[role=group]>.fields:not(#x){display:grid;grid-template-columns:auto 1fr auto;align-items:center;text-align:center}
:host main .absence-preview:not(#x):not(#y){display:grid;gap:8px;margin:0;padding:0;background:none;border:0;box-shadow:none}
:host main .period-actions button:not(#x){width:100%;white-space:normal}
:host main .experience-device-settings>.device-display-title,:host main .experience-device-settings>.device-nav-title{margin:24px 0 12px}
:host main .device-settings>.device-tools:not(#x){display:flex;gap:12px;flex-wrap:wrap;margin:16px 0 0}
:host main .device-settings>.device-tools>button:not(#x){flex:1 1 160px}
@media(min-width:760px){
 :host main .absence-editor .period-dates,:host main .absence-editor .period-actions,:host main .absence-editor .absence-add{grid-template-columns:repeat(2,minmax(0,1fr))}
 :host main .period-actions [data-action=absence-range-open]:not(#x),:host main .period-actions [data-action=absence-preview-load]:not(#x){min-height:var(--touch-target,48px)}
}

/* Wall session controls stay together even when quick actions wrap. */
:host .wall-top{flex-wrap:wrap}
:host .wall-session{display:flex;align-items:center;gap:12px;margin-inline-start:auto;max-width:100%;min-width:0}
:host .wall-session .wall-exit{box-sizing:border-box;flex:0 0 52px}
:host .wall-session .wall-profile-switch{flex:0 1 auto;min-width:0}
:host .wall-session .wall-profile-name{overflow:hidden;text-overflow:ellipsis}
:host .wall-session .wall-avatar{aspect-ratio:1;border-radius:50%;box-sizing:border-box}
:host main .wall-settings.editing-wall-profile>:not([data-wall-profiles]),:host main .wall-profile-editor [hidden]{display:none!important}
:host main .wall-settings [data-wall-profiles]:not(#x){padding:0 0 12px;border-top:0}
:host main .wall-settings .wall-profiles-head:not(#x){display:flex;align-items:end;gap:12px;margin:0}
:host main .wall-settings .wall-profiles-head label:not(#x){flex:1;min-width:0}
:host main .wall-settings :is(.wall-profiles-head,.wall-pin-row,.wall-profile-editor) input:not(#x):not(#y),:host main .wall-settings :is(.wall-profiles-head,.wall-pin-row,.wall-profile-editor) label:not(#x):not(#y),:host main .wall-settings :is(.wall-profiles-head,.wall-pin-row,.wall-profile-editor) select:not(#x):not(#y),:host main .wall-settings :is(.wall-profiles-head,.wall-pin-row,.wall-profile-editor) button:not(#x):not(#y){margin:0}
:host main .wall-settings .wall-pin-row:not(#x):not(#y){display:flex;align-items:end;gap:12px;padding:12px 0}
:host main .wall-settings .wall-experience-editor:not(#x){margin:12px 0}
:host main .wall-profile-editor:not(#x){display:grid;grid-template-columns:minmax(0,1fr);padding:0;border:0;gap:16px;margin-top:8px}
:host main .wall-profile-tabs{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,160px),1fr));gap:8px}
:host main .wall-profile-tabs button[aria-pressed=true]:not(#x):not(#y){background:var(--accent)!important;color:var(--onaccent)!important}
:host main .wall-profile-tabs button:not(#x){white-space:normal;overflow-wrap:anywhere;line-height:1.25}
:host main .wall-profile-content,:host main .wall-profile-layout{display:grid;gap:12px;min-width:0}
:host main .wall-profile-switches,:host main .wall-profile-fields,:host main .wall-profile-filters{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:8px 24px}
:host main .wall-profile-switches .setting-switch:not(#x):not(#y){display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:48px;border-bottom:1px solid var(--line);padding:0}
:host main .wall-profile-editor .checkline:not(#x):not(#y){min-height:44px;gap:12px}
:host main .wall-profile-fields input[type=range]{accent-color:var(--accent)}
:host main .wall-profile-actions{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px}
:host main .wall-profile-actions small{flex:1 1 200px}
:host main .wall-profile-order{grid-template-columns:minmax(0,1fr) minmax(124px,28%) 44px 44px}
@media(max-width:600px){
 :host main .wall-profile-order{grid-template-columns:minmax(0,1fr) 44px 44px}
 :host main .wall-profile-order select{grid-row:2;grid-column:1/-1}
 :host main .wall-settings .wall-pin-row label{flex-basis:100%}
 :host main .wall-profile-tabs{grid-template-columns:repeat(2,minmax(0,1fr))}
 :host main .wall-profile-tabs button:not(#x){padding-inline:8px;min-width:0;font-size:13px}
}
:host main .studio-eye:not(_):not(#x):not(#y),:host main .studio-step:not(_):not(#x):not(#y),:host main .studio-gear:not(_):not(#x):not(#y),:host main .studio-remove:not(_):not(#x):not(#y),:host main :is(.wall-profile-order button):not(#x):not(#y),:host main .page-studio-customize:not(_):not(#x):not(#y){box-sizing:border-box;flex:0 0 44px!important;width:44px!important;height:44px!important;min-width:44px!important;min-height:44px!important;padding:0!important;border-radius:50%!important}
:host main .catalog-row:has(>.actual-button){display:flex;align-items:center;flex-wrap:wrap;gap:12px}
:host main .catalog-row:has(>.actual-button) .catalog-main{flex:1 1 260px;min-width:0;overflow-wrap:anywhere}
:host main .catalog-row>.actual-button:not(#x):not(#y){width:auto!important;max-width:100%;white-space:normal;flex:none;margin-inline-start:auto}
:host main .layout-backup-actions{display:flex;flex-wrap:wrap;gap:12px;margin-block:12px}
:host main .collection-settings:not(#x):not(#y){margin-block-start:16px}
:host main .org-family-timers .org-shared-timers:not(#x):not(#y){padding:12px 0 0;margin:0;border:0;background:none;box-shadow:none}
:host main .org-family-timers:not(#x),:host main .pantry-history:not(#x){margin-block:16px}
/* A list of things: name and facts on the left, the amount on the right, everything else behind the dots. */
:host main .pantry-workspace.is-list:not(#x){grid-template-columns:minmax(0,1fr)!important}
:host main .pantry-tools:not([hidden]):not(#x){display:grid;gap:12px;margin:0}
:host main .pantry-tools>input:not(#x){width:100%;min-width:0;margin:0}
:host main .pantry-search-line:not(#x){display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;align-items:center;margin:0}
:host main .pantry-search-line>input:not(#x){width:100%;min-width:0;margin:0}
:host main .pantry-search-line>.pantry-scan:not(#x#y){display:grid;place-items:center;width:44px;height:44px;min-height:0;padding:0;margin:0;background:var(--accent-soft);color:var(--accent);border:0;border-radius:12px}
:host main .pantry-scan svg,:host main .pantry-scan-wide svg{width:22px;height:22px;flex:none}
:host main .pantry-scan-wide:not(#x#y){display:inline-flex;align-items:center;justify-content:center;gap:8px;margin:0 0 14px;font-weight:600;font-size:15px}
:host main .pantry-begin{display:flex;flex-wrap:wrap;gap:8px;margin-top:4px}
:host main .pantry-begin>button:not(#x#y){margin:0;background:color-mix(in srgb,var(--ink) 6%,transparent);font-weight:600;font-size:15px}
@media(max-width:599px){:host main .pantry-begin>button:not(#x#y){flex:1 1 100%}}
@media(max-width:599px){:host main .shopping-editor>.pantry-scan-wide:not(#x#y){width:100%}}
/* One product after the other: the picture, the number below it, then what it is. */
:host .product-scan .scan-box:not(#x){position:relative;overflow:hidden;border-radius:14px;background:#111;aspect-ratio:4/3;max-height:min(46vh,360px);width:100%;margin:0}
:host .product-scan .scan-box video:not(#x){width:100%;height:100%;object-fit:cover;display:block}
:host .product-scan .scan-line:not(#x){position:absolute;inset:50% 10% auto;height:2px;border-radius:2px;background:#fff;box-shadow:0 0 0 1px rgb(0 0 0/.35);opacity:.9}
:host .product-scan .scan-number:not(#x){display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;align-items:center;margin:0}
:host .product-scan .scan-number>:not(#x){margin:0}
:host .product-scan .scan-code:not(#x){font-variant-numeric:tabular-nums;letter-spacing:.06em;color:var(--muted);margin:0;overflow-wrap:anywhere}
:host .product-scan .scan-ask:not(#x){font-weight:650;margin:0}
:host .product-scan .scan-have:not(#x){margin:0;color:var(--muted);overflow-wrap:anywhere}
:host .product-scan .scan-size:not(#x){display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.2fr);gap:8px}
:host .product-scan .scan-size>:not(#x),:host .product-scan .scan-number>input:not(#x){margin:0;min-width:0;width:100%;font-weight:600}
:host .product-scan .scan-source:not(#x){color:var(--muted)}
:host main .pantry-filters:not(#x){flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;margin-inline:calc(-1*var(--row-bleed,0px));padding-inline:var(--row-bleed,0px)}
:host main .pantry-filters::-webkit-scrollbar{display:none}
:host main .pantry-filters>button:not(#x#y#z){flex:0 0 auto;min-width:0;min-height:44px;margin:0;padding:8px 14px;font-size:14px;white-space:nowrap}
:host main .pantry-filters>button>span{margin-left:2px;font-weight:700}
:host main .pantry-row:not(#x#y#z){display:grid;grid-template-columns:minmax(0,1fr) auto 44px;align-items:center;gap:0 12px;padding:12px 0;margin:0}
:host main .pantry-row>.catalog-main:not(#x#y#z){grid-column:1;min-width:0;width:auto}
:host main .pantry-row>.pantry-amount:not(#x#y#z){grid-column:2;font-size:16px;font-weight:650;text-align:end;font-variant-numeric:tabular-nums}
:host main .pantry-row>.pantry-actions:not(#x#y#z){display:contents!important}
:host main .pantry-row .row-more:not(#x#y#z){grid-column:3;grid-row:1;margin:0;justify-self:end}
:host main .pantry-row [data-action=pantry-restock]:not(#x#y#z){grid-column:1/-1;grid-row:2;justify-self:start;width:auto;margin:8px 0 0}
:host main .org-inventory-rows:not(#x){display:block}
:host main .day-heading h2:not(#x)::first-letter,:host main .meal-day-date>strong:not(#x)::first-letter{text-transform:uppercase}
:host main .meal-day-date>strong:not(#x){display:inline-block}
:host main .calendar-strip>button>:first-child:not(#x#y){white-space:nowrap}
@media(max-width:359px){:host main .calendar-strip>button:not(#x#y#z){padding-inline:0}:host main .calendar-strip>button>:first-child:not(#x#y){font-size:11px;letter-spacing:0}}
:host main .thing-row:not(:has(>.row-more)):not(#x#y#z){grid-template-columns:minmax(0,1fr)}
:host main .maintenance-row:not(#x#y#z){display:grid;grid-template-columns:minmax(0,1fr) auto 44px;align-items:center;gap:0 12px;padding:12px 0;margin:0;border:0;border-top:1px solid var(--line);border-radius:0;background:none}
:host main .fields+.maintenance-row:not(#x#y#z){border-top:0;margin-top:4px}
:host main .fields:has(>label>[data-maintenance-filter]):not(#x#y#z){display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
:host main .fields>label:has(>[data-maintenance-filter],>[data-maintenance-room])>select:not(#x#y){width:100%;min-width:0;text-overflow:ellipsis}
:host main .maintenance-row>.catalog-main:not(#x#y#z){grid-column:1;display:block;min-width:0;width:auto}
:host main .maintenance-row>.catalog-main>small:not(#x#y#z){display:block;margin:0;line-height:20px}
:host main .maintenance-row>.maintenance-actions:not(#x#y#z){grid-column:1/-1;grid-row:2;display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}
:host main .maintenance-row>.maintenance-actions.has-row-menu:not(#x#y#z){display:contents!important}
:host main .maintenance-row>.has-row-menu>[data-action=maintenance-complete]:not(#x#y#z){grid-column:2;grid-row:1;width:auto;margin:0;padding-inline:14px!important}
:host main .maintenance-row .row-more:not(#x#y#z){grid-column:3;grid-row:1;margin:0;justify-self:end}
@media(max-width:359px){:host main .maintenance-row:not(#x#y#z){grid-template-columns:minmax(0,1fr) 44px}:host main .maintenance-row .row-more:not(#x#y#z){grid-column:2}:host main .maintenance-row>.has-row-menu>[data-action=maintenance-complete]:not(#x#y#z){grid-column:1/-1;grid-row:2;justify-self:start;margin-top:8px}}
:host main .project-item>button[data-action=task-edit-single]:not(#x#y#z){flex:0 0 44px;width:44px;min-width:44px;height:44px;min-height:44px;margin:0;padding:0;border:0;background:none!important;box-shadow:none;color:var(--muted);display:grid;place-items:center}
:host main .project-item.is-done strong:not(#x#y){color:var(--muted);font-weight:500;text-decoration:line-through}
@media(min-width:1000px){:host main .project-toolbar:not(#x#y){grid-template-columns:2fr 1fr 1fr;align-items:end}:host main .project-toolbar>label:first-child:not(#x#y){grid-column:1}}
:host main .thing-row:not(#x#y#z){display:grid;grid-template-columns:minmax(0,1fr) 44px;align-items:center;gap:0 12px;padding:12px 0;margin:0;border:0;border-top:1px solid var(--line);border-radius:0;background:none;box-shadow:none}
:host main .thing-row:first-child:not(#x#y#z){border-top:0}
:host main .thing-row>.row-more:not(#x#y#z){margin:0!important;padding:0!important;border:0!important;justify-self:end}
:host main .thing-row:has(>.thing-facts[open]):not(#x#y#z){align-items:start}
:host main .thing-row .thing-facts:not(#x#y#z){min-width:0;margin:0!important;padding:0!important;border:0!important;background:none!important}
:host main .thing-row .thing-facts>summary:not(#x#y#z){min-height:44px;padding:0!important;align-items:center;cursor:pointer}
:host main .thing-row .thing-words:not(#x#y#z){flex:1 1 auto;min-width:0;font-weight:400;overflow-wrap:anywhere}
:host main .thing-row h3:not(#x#y#z){margin:0;font-size:16px;line-height:24px;font-weight:600}
:host main .thing-row .thing-facts small:not(#x#y#z){display:block;margin:0;line-height:20px}
:host main .thing-row .thing-facts[open]>summary:not(#x#y#z){margin-bottom:8px}
:host main .thing-row .thing-list:not(#x#y#z){margin-top:8px}
:host main .thing-row .thing-list>strong:not(#x#y#z){font-size:var(--fs-label);font-weight:600}
:host main .thing-row .thing-list p:not(#x#y#z){margin:2px 0;font-size:var(--fs-caption);color:var(--muted)}
:host main .pantry-workspace:has(>.pantry-inventory[hidden]){grid-template-columns:minmax(0,1fr)!important}
:host main .pantry-workspace:has(>.pantry-inventory[hidden]) .pantry-inventory{display:none!important}
:host main .kitchen-food-catalog[open]:not(#x),:host main .kitchen-recipe-collections[open]:not(#x),:host main .ai-plan-constraints[open]:not(#x){padding-block-end:16px}
:host main :is(.kitchen-food-catalog,.kitchen-recipe-collections)>.fields:not(#x){margin-block:12px}
:host main .ai-plan-constraints:not(#x){margin-block:12px}
:host main .kitchen-recipe-collections>.experience-quick:empty{display:none}
@container kitchen-page (min-width:800px){
 :host main .shopping-workspace>.shopping-workspace-main{display:contents}
 :host main .shopping-workspace .shopping-list-content{grid-column:1/-1;grid-row:2}
 :host main .shopping-workspace>.shopping-workspace-side{grid-column:2;grid-row:1}
 :host main .shopping-workspace:has(>.shopping-workspace-side[hidden]) .shopping-workspace-side{display:none!important}
}
`;

// 0.93.0-beta.7: calmer controls, recognisable supermarkets, a clear shopping mode and a tidy meal plan.
// Badges are shown on pages for adults and on the child view, which has a style sheet of its own.
export const BADGE_CSS=String.raw`
:host .hub-badge{display:block;flex:none;width:68px;height:68px;overflow:visible;font-family:inherit}
:host .hub-badge text{font-variant-numeric:tabular-nums}
:host .hub-badge-field{fill:var(--soft)}
:host .hub-badge-edge{fill:none;stroke:var(--line);stroke-width:3}
:host .hub-badge-way{fill:none;stroke:var(--accent);stroke-width:4;stroke-linecap:round}
:host .hub-badge-ghost{color:var(--muted);opacity:.6}
:host .hub-badge-box{display:block;flex:none}
:host .progress-feedback.has-badge{display:flex;align-items:center;gap:12px;padding:10px 18px 10px 12px}
:host .progress-feedback .hub-badge{width:52px;height:52px}
@media(prefers-reduced-motion:no-preference){:host .progress-feedback .hub-badge{animation:hub-badge-in .5s cubic-bezier(.2,1.4,.4,1) both}}
@keyframes hub-badge-in{from{transform:scale(.4) rotate(-18deg);opacity:0}}
:host .child-dashboard .child-achievements:not(#x){display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px 8px;margin:8px 0 0;max-width:440px;min-width:0}
:host .child-dashboard .child-more-badges:not(#x){margin:4px 0 0;padding:0;border:0;background:transparent;color:inherit}
:host .child-dashboard .child-progress .child-more-badges:not(#x#y)>summary:not(#x#y){display:flex;align-items:center;min-height:44px;padding:0;font-size:15px;font-weight:600;color:inherit;cursor:pointer}
:host .child-dashboard .child-badge{display:grid;justify-items:center;align-content:start;gap:4px;min-width:0;text-align:center;overflow-wrap:anywhere;hyphens:auto}
:host .child-dashboard .child-badge small:not(#x){line-height:1.25}
:host .child-dashboard .child-badge .hub-badge{width:60px;height:60px}`;
export const POLISH088_CSS=String.raw`
/* Round controls keep a 44px touch target but paint a smaller, borderless circle. */
:host :is(main,dialog) :is(.task-options:not(.task-overdue),.focused-row-actions)>summary:not(#x#y#z){
 width:44px;min-width:44px;height:44px;min-height:44px;padding:0;display:block;font-size:0;color:var(--muted);border:4px solid transparent!important;border-radius:999px;box-sizing:border-box;
 background:radial-gradient(circle,currentColor 1.8px,transparent 2.3px) calc(50% - 7px) 50%/6px 6px no-repeat,radial-gradient(circle,currentColor 1.8px,transparent 2.3px) 50% 50%/6px 6px no-repeat,radial-gradient(circle,currentColor 1.8px,transparent 2.3px) calc(50% + 7px) 50%/6px 6px no-repeat!important}
:host :is(main,dialog) :is(.task-options:not(.task-overdue),.focused-row-actions)>summary:hover:not(#x#y#z),:host :is(main,dialog) :is(.task-options:not(.task-overdue),.focused-row-actions)>summary:active:not(#x#y#z),:host :is(main,dialog) :is(.task-options:not(.task-overdue),.focused-row-actions)[open]>summary:not(#x#y#z){color:var(--ink);background-color:var(--tonal)!important;background-clip:padding-box!important}
:host main .calendar-more-menu>summary:not(#x#y#z){border:4px solid transparent;background:var(--tonal);background-clip:padding-box;box-sizing:border-box}
:host :is(main,dialog) .setting-info>button:not(#x#y#z){width:44px;height:44px;min-width:44px;min-height:44px;padding:0;display:grid;place-items:center;border:0!important;background:none!important;box-shadow:none!important;color:var(--muted)}
:host :is(main,dialog) .setting-info>button:not(#x#y#z):hover,:host :is(main,dialog) .setting-info>button:not(#x#y#z)[aria-expanded=true]{color:var(--accent)}
:host :is(main,dialog) .setting-info>button>svg{width:20px;height:20px;display:block}

/* Supermarket badges */
:host .store-badge{display:inline-grid;place-items:center;align-content:center;flex:none;box-sizing:border-box;width:64px;height:38px;padding:0 4px;border-radius:10px;background:var(--store-bg,var(--tonal));color:var(--store-fg,var(--muted));box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--ink) 14%,transparent);font-size:13px;line-height:1.05;letter-spacing:-.02em;overflow:hidden;white-space:nowrap}
:host .store-badge b{font-weight:800}
:host .store-badge i{font-style:normal;font-size:12px;font-weight:600}
:host .store-badge[data-long]{font-size:12px;letter-spacing:-.045em}
:host .store-badge svg{width:20px;height:20px}
:host .store-badge-none{color:var(--muted)}
/* The household's own picture: always whole, on its own quiet ground, in light and dark alike. */
:host .store-badge.store-badge-picture{position:relative;padding:0;background:#fff}
:host .store-badge-picture img{display:block;width:100%;height:100%;object-fit:contain;border-radius:0}
:host .store-badge-picture::after{content:'';position:absolute;inset:0;border-radius:inherit;box-shadow:inset 0 0 0 1px color-mix(in srgb,#000 16%,transparent);pointer-events:none}
@media(forced-colors:active){:host .store-badge{border:1px solid CanvasText}}

/* One card per supermarket */
:host main.kitchen-shopping-page .shopping-group-stack:has(>[data-market]):not(#x#y){display:grid;gap:12px;padding:0;border:0;background:none;border-radius:0}
:host main.kitchen-shopping-page .shopping-group-stack>.shopping-category-group[data-market]:not(#x#y){border:1px solid var(--line);border-radius:16px;background:var(--surface);padding:0 12px 6px}
:host main.kitchen-shopping-page .shopping-category-group>.market-head:not(#x#y){display:flex;align-items:center;gap:12px;margin:0 -12px 4px;padding:10px 12px;border-bottom:1px solid var(--line);background:var(--tonal);border-radius:15px 15px 0 0}
:host main.kitchen-shopping-page .shopping-category-group>.market-head h2:not(#x#y){flex:1;min-width:0;margin:0;font-size:var(--fs-title);font-weight:700;color:var(--ink);overflow-wrap:anywhere}
:host main.kitchen-shopping-page .shopping-category-group>.market-head .count:not(#x#y){font-size:var(--fs-label);font-weight:600;color:var(--ink)}
:host main .shopping-category-group.market-target:not(#x#y#z),:host main .market-drop.market-target{outline:3px solid var(--accent);outline-offset:-1px}
:host main.kitchen-shopping-page .shopping-category-group .shopping-row button[data-action=shopping-edit]:not(#x#y#z),:host main.kitchen-shopping-page .shopping-category-group .shopping-row button[data-action=shopping-delete]:not(#x#y#z),:host main.kitchen-shopping-page .shopping-category-group .shopping-row button.market-grip:not(#x#y#z),:host main.kitchen-shopping-page .shopping-category-group .shopping-row summary[data-action=shopping-edit]:not(#x#y#z),:host main.kitchen-shopping-page .shopping-category-group .shopping-row summary[data-action=shopping-delete]:not(#x#y#z),:host main.kitchen-shopping-page .shopping-category-group .shopping-row summary.market-grip:not(#x#y#z){width:44px;min-width:44px;height:44px;min-height:44px;flex:none;display:grid;place-items:center;padding:4px;border:0!important;background:transparent!important;background-clip:content-box!important;box-shadow:none;color:var(--muted)}
:host main.kitchen-shopping-page .shopping-category-group .shopping-row [data-action=shopping-edit]:not(#x#y#z):hover,:host main.kitchen-shopping-page .shopping-category-group .shopping-row .market-grip:not(#x#y#z):hover{background-color:var(--tonal)!important;color:var(--ink)}
:host main.kitchen-shopping-page .shopping-category-group .shopping-row [data-action=shopping-delete]:not(#x#y#z):hover,:host main.kitchen-shopping-page .shopping-category-group .shopping-row [data-action=shopping-delete]:not(#x#y#z):focus-visible{background-color:var(--danger-soft)!important;color:var(--danger)}
:host main .shopping-row .market-grip:not(#x#y){touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
:host main .shopping-row .market-grip svg{width:20px;height:20px;pointer-events:none}
:host main .market-dock{position:fixed;z-index:1200;inset:auto 0 calc(var(--mobile-bar-height,0px) + var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px)));display:grid;grid-template-columns:repeat(auto-fill,minmax(88px,1fr));gap:8px;max-height:46dvh;overflow:auto;padding:12px;background:var(--surface);border-top:1px solid var(--line);box-shadow:0 -8px 28px rgba(0,0,0,.2)}
:host main .market-drop{display:grid;justify-items:center;align-content:center;gap:6px;min-height:76px;padding:8px 4px;border-radius:12px;background:var(--tonal);color:var(--ink);font-size:var(--fs-micro);font-weight:600;text-align:center;overflow-wrap:anywhere}
@media(min-width:900px){:host main .market-dock{inset:auto 24px 24px auto;width:min(420px,calc(100vw - 48px));border:1px solid var(--line);border-radius:16px}}

/* Supermarket sheet */
:host dialog.store-sheet{width:min(560px,100vw);max-width:100vw;max-height:min(86dvh,760px);margin:auto;padding:0;border:0;border-radius:20px;background:var(--surface);color:var(--ink);overflow:auto;overscroll-behavior:contain;box-shadow:0 24px 64px rgba(0,0,0,.32)}
:host dialog.store-sheet::backdrop{background:rgba(10,16,14,.5)}
@media(max-width:600px){:host dialog.store-sheet{width:100vw;margin:auto 0 0;border-radius:20px 20px 0 0;padding-bottom:var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px))}}
:host dialog.store-sheet .store-sheet-head{position:sticky;top:0;z-index:1;display:flex;align-items:center;gap:12px;padding:12px 8px 8px 16px;background:var(--surface);border-bottom:1px solid var(--line)}
:host dialog.store-sheet .store-sheet-head h2{flex:1;min-width:0;margin:0;overflow-wrap:anywhere}
:host dialog.store-sheet .store-sheet-close:not(#x#y){width:44px;height:44px;min-width:44px;padding:0;display:grid;place-items:center;border:4px solid transparent!important;border-radius:999px;background:var(--tonal)!important;background-clip:padding-box!important;color:var(--ink)}
:host dialog.store-sheet .store-sheet-close svg{width:18px;height:18px}
:host dialog.store-sheet h3{margin:16px 16px 8px;font-size:var(--fs-label);font-weight:600;color:var(--muted)}
:host dialog.store-sheet .store-sheet-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,150px),1fr));gap:8px;padding:0 16px 8px}
:host dialog.store-sheet .store-choice:not(#x#y){display:flex;align-items:center;gap:10px;min-height:52px;padding:6px 10px 6px 8px;border:1px solid var(--line)!important;border-radius:12px!important;background:var(--surface)!important;color:var(--ink);font-size:var(--fs-label);font-weight:600;line-height:1.25;text-align:start;overflow-wrap:anywhere;cursor:pointer}
:host dialog.store-sheet .store-choice:not(#x#y):hover{background:var(--tonal)!important}
:host dialog.store-sheet .store-choice[aria-pressed=true]:not(#x#y){border-color:var(--accent)!important;box-shadow:inset 0 0 0 1px var(--accent)}
:host dialog.store-sheet .store-choice[aria-pressed=true]::after{content:'✓';margin-inline-start:auto;color:var(--accent);font-weight:800}

/* One store and its picture */
:host dialog.store-sheet.tick-sheet{width:min(460px,100vw)}
@media(max-width:600px){:host dialog.store-sheet.tick-sheet{width:100vw}}
:host dialog .tick-sheet-body{display:grid;gap:16px;padding:16px}
:host dialog .tick-choices{display:grid;gap:8px}
:host dialog.store-sheet .tick-choice:not(#x#y){width:100%;margin:0;padding:10px 14px;text-align:start}
:host dialog .tick-choice>span{display:grid;gap:2px;min-width:0}
:host dialog .tick-choice small{color:var(--muted);font-weight:400}
:host dialog.store-sheet .tick-choice[aria-checked=true]:not(#x#y){border-color:var(--accent)!important;box-shadow:inset 0 0 0 1px var(--accent)}
:host dialog.store-sheet .tick-choice[aria-checked=true]::after{content:'✓';margin-inline-start:auto;color:var(--accent);font-weight:800}
:host dialog .tick-sheet-body>.checkline{margin:0}
:host dialog .tick-trial{display:grid;gap:12px;padding:16px;border-radius:14px;background:var(--tonal)}
:host dialog.store-sheet .tick-trial h3{margin:0}
:host dialog .tick-trial label{margin:0}
:host dialog .tick-trial select{width:100%;min-width:0}
:host dialog .tick-sample{display:flex;align-items:center;gap:12px;min-height:52px;padding:4px 14px;border-radius:12px;background:var(--surface);cursor:pointer}
:host dialog .tick-sample input:not(#x){flex:none;width:24px;height:24px;margin:0;accent-color:var(--accent)}
:host dialog .tick-sheet-foot{position:sticky;bottom:0;display:flex;justify-content:flex-end;gap:8px;padding:12px 16px;background:var(--surface);border-top:1px solid var(--line)}
:host dialog .tick-sheet-foot button:not(#x){min-height:44px;margin:0}
:host main .appearance-tick:not(#x){min-height:44px;justify-self:start}
:host dialog.store-sheet.store-picture-sheet{width:min(420px,100vw)}
@media(max-width:600px){:host dialog.store-sheet.store-picture-sheet{width:100vw}}
:host dialog.store-sheet .store-picture-body{display:grid;gap:12px;padding:16px}
:host dialog.store-sheet .store-picture-stage{display:grid;place-items:center;padding:20px;border-radius:14px;background:var(--tonal)}
:host dialog.store-sheet .store-picture-stage .store-badge{width:192px;height:114px;border-radius:22px;font-size:34px}
:host dialog.store-sheet .store-picture-stage .store-badge i{font-size:20px}
:host dialog.store-sheet .store-picture-body p{margin:0;color:var(--muted);font-size:var(--fs-label);line-height:1.45}
:host dialog.store-sheet .store-picture-body .store-picture-status{color:var(--ink)}
:host dialog.store-sheet .store-picture-body .store-picture-status.error{color:var(--danger);background:none;border:0;padding:0}
:host dialog.store-sheet .store-picture-body .store-picture-status:empty{display:none}
:host dialog.store-sheet .store-picture-actions{display:grid;gap:8px}
:host dialog.store-sheet .store-picture-actions button{width:100%;min-height:48px;margin:0}
:host dialog.store-sheet .store-picture-actions [hidden]{display:none}

/* Settings: the stores and their pictures */
:host main .store-pictures{display:grid;gap:8px;min-width:0;margin-top:16px;padding-top:16px;border-top:1px solid var(--line)}
:host main .store-pictures h4,:host main .store-pictures p{margin:0}
:host main .store-pictures .store-sheet-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,240px),1fr));gap:4px 24px}
:host main .store-pictures .store-choice:not(#x#y){display:flex;align-items:center;gap:10px;min-width:0;min-height:52px;padding:6px 10px 6px 8px;border:1px solid var(--line)!important;border-radius:12px!important;background:var(--surface)!important;color:var(--ink);font-size:var(--fs-label);font-weight:600;line-height:1.25;text-align:start}
:host main .store-pictures .store-choice>span:last-child{min-width:0;overflow-wrap:anywhere}
:host main .store-pictures>button{justify-self:start}

/* Receipt, scanner and prices: three equal tiles */
:host main .hp-entry.shopping-tools:not(#x#y){display:grid;align-items:stretch;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;max-width:560px;margin:0 0 12px;padding:0;border:0;background:none;box-shadow:none}
:host main .hp-entry.shopping-tools>button:not(#x#y#z){display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;width:100%;min-width:0;min-height:72px;margin:0;padding:10px 6px;border:1px solid var(--line)!important;border-radius:16px!important;background:var(--surface)!important;color:var(--ink);font-size:var(--fs-label);font-weight:600;line-height:1.2;text-align:center;overflow-wrap:break-word;box-shadow:none}
:host main .hp-entry.shopping-tools>button:not(#x#y#z):hover{background:var(--tonal)!important}
:host main .hp-entry.shopping-tools>button svg{width:24px;height:24px;color:var(--accent);flex:none}

/* Shopping mode */
:host main .experience-shopping-mode:not(#x#y){display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:44px}
:host main .experience-shopping-mode svg{width:20px;height:20px;flex:none}
:host main:not(.experience-shopping-focus) .experience-shopping-mode:not(#x#y#z){background:var(--accent)!important;color:var(--onaccent)!important}
:host main .shopping-mode-bar[hidden]{display:none!important}
:host main .shopping-mode-bar:not(#x#y){position:sticky;top:calc(var(--page-top) + 8px);z-index:2;display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:8px 12px;margin:0 0 12px;padding:12px 14px;border-radius:16px;background:var(--accent);color:var(--onaccent);box-shadow:0 8px 24px -10px rgba(0,0,0,.45);scroll-margin-top:72px}
:host main .shopping-mode-icon{display:grid;place-items:center}
:host main .shopping-mode-icon svg{width:28px;height:28px}
:host main .shopping-mode-text{display:grid;gap:2px;min-width:0}
:host main .shopping-mode-text strong{font-size:var(--fs-title);line-height:1.2;color:inherit}
:host main .shopping-mode-text span{font-size:var(--fs-label);color:inherit;font-variant-numeric:tabular-nums}
:host main .shopping-mode-bar>.experience-shopping-mode:not(#x#y#z){background:var(--onaccent)!important;color:var(--accent)!important;border:0!important;margin:0;padding:0 16px;font-weight:700}
:host main .shopping-mode-bar progress{grid-column:1/-1;width:100%;height:6px;margin:0;appearance:none;-webkit-appearance:none;border:0;border-radius:999px;overflow:hidden;background:color-mix(in srgb,var(--onaccent) 32%,transparent)}
:host main .shopping-mode-bar progress::-webkit-progress-bar{background:color-mix(in srgb,var(--onaccent) 32%,transparent)}
:host main .shopping-mode-bar progress::-webkit-progress-value{background:var(--onaccent)}
:host main .shopping-mode-bar progress::-moz-progress-bar{background:var(--onaccent)}
:host main.experience-shopping-focus .hp-entry:not(#x#y#z),:host main.experience-shopping-focus .pageintro:not(#x#y#z),:host main.experience-shopping-focus .shopping-workflow-toolbar:not(#x#y#z),:host main.experience-shopping-focus .kitchen-budget:not(#x#y#z),:host main.experience-shopping-focus .shopping-workflow-hint:not(#x#y#z){display:none!important}
:host main.experience-shopping-focus .shopping-quick:not([data-editing]) .experience-shopping-tools:not(#x#y#z){display:none!important}
:host main.experience-shopping-focus>.shopping-quick:not(#x#y):not([data-editing]){padding:10px 12px;border-radius:16px;overflow:visible;max-height:none}
:host main.experience-shopping-focus .shopping-category-group .shopping-row .taskcheck input[type=checkbox]:not(#x#y#z){width:28px!important;height:28px!important;min-width:28px;min-height:28px!important;flex:0 0 28px}

/* Meal plan */
:host main .meal-view-tools{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}
:host main .meal-week .meal-view-tools>button:not(#x#y#z){display:inline-flex;align-items:center;gap:6px;width:auto;min-height:44px;margin:0;padding:0 14px;border:1px solid var(--btn-line,var(--line-strong))!important;border-radius:999px;background:transparent!important;color:var(--ink);font-size:var(--fs-label);font-weight:600;line-height:1.2;white-space:nowrap}
:host main .meal-week .meal-view-tools>button:not(#x#y#z):hover{background:var(--tonal)!important}
:host main .meal-week .meal-view-tools>button[aria-pressed=true]:not(#x#y#z){background:var(--accent-soft)!important;border-color:var(--accent)!important}
:host main .meal-week .meal-view-tools>button[aria-pressed]:not(#x#y#z)::before{content:none!important;display:none!important}
:host main .meal-week .meal-view-tools>button[aria-pressed=true]:not(#x#y#z)::before{content:'✓'!important;display:inline!important;width:auto;height:auto;margin:0;border:0;transform:none;font-weight:800}
:host main .meal-list .meal-day .meal-entry:not(#x#y#z){position:relative;display:grid;grid-template-columns:minmax(0,1fr) 44px;align-content:center;align-items:center;gap:0 4px;min-height:64px;padding:6px 4px 6px 6px;border-radius:12px}
:host main .meal-list .meal-day .meal-entry:has(.week-meal-picture):not(#x#y#z){grid-template-columns:52px minmax(0,1fr) 44px}
:host main .meal-list .meal-entry .week-meal-picture:not(#x#y){width:52px;height:52px;margin:0;border-radius:10px;grid-row:1;align-self:start}
:host main .meal-list .meal-day .meal-entry .meal-entry-main:not(#x#y#z){grid-row:1;padding:4px 6px!important;min-height:48px;gap:2px}
:host main .meal-list .meal-day .meal-entry .meal-entry-main strong:not(#x#y){line-height:1.3;overflow-wrap:break-word;word-break:normal}
:host main .meal-list .meal-day .meal-entry>.meal-options:not(#x#y#z){grid-row:1;grid-column:-2;margin:0;align-self:start}
:host main .meal-list .meal-day .meal-entry>.meal-actions:not(#x#y#z){grid-column:1/-1;grid-row:2;display:flex;flex-wrap:wrap;gap:8px;width:auto;padding:4px 0 2px;justify-content:flex-start}
:host main .meal-list .meal-day .meal-entry:has(.week-meal-picture)>.meal-actions:not(#x#y#z){grid-column:2/-1;padding-inline-start:6px}
:host main .meal-list .meal-day .meal-entry>.meal-actions:empty{display:none!important}
:host main .meal-list .meal-actions>button:not(#x#y#z){display:inline-flex;align-items:center;gap:6px;width:auto;min-height:44px;padding:0 14px!important;border:0!important;border-radius:999px!important;background:var(--surface)!important;color:var(--ink);font-size:var(--fs-label);font-weight:600}
:host main .meal-list .meal-actions>.meal-recipe-link span:not(#x#y#z){display:inline}
:host main .meal-list .meal-day-slots:not(#x#y){align-items:start}
:host main .meal-list .meal-slot-add:not(#x#y){min-height:44px;align-self:start}
@container kitchen-wide (max-width:560px){:host main .meal-list .meal-day-slots:not(#x#y){grid-template-columns:minmax(0,1fr)}}
@media(max-width:600px){:host main .meal-list .meal-day-slots:not(#x#y){grid-template-columns:minmax(0,1fr)}}
@media(min-width:601px){
 :host main .meal-list .meal-day-slots:not(#x#y){grid-auto-flow:dense}
 @container kitchen-wide (min-width:561px){
  :host main .meal-list .meal-day-slots>[data-meal-drop-slot=breakfast]:not(#x#y),:host main .meal-list .meal-day-slots>[data-meal-drop-slot=lunch]:not(#x#y),:host main .meal-list .meal-day-slots>:has(>[data-meal-drop-slot=breakfast]):not(#x#y),:host main .meal-list .meal-day-slots>:has(>[data-meal-drop-slot=lunch]):not(#x#y){grid-column:1}
  :host main .meal-list .meal-day-slots>[data-meal-drop-slot=dinner]:not(#x#y),:host main .meal-list .meal-day-slots>[data-meal-drop-slot=snack]:not(#x#y),:host main .meal-list .meal-day-slots>:has(>[data-meal-drop-slot=dinner]):not(#x#y),:host main .meal-list .meal-day-slots>:has(>[data-meal-drop-slot=snack]):not(#x#y){grid-column:2}
 }
}
@media(min-width:601px){@container kitchen-wide (min-width:561px){
 :host main .meal-list.has-breakfast .meal-day-slots:not(#x#y){grid-template-columns:repeat(3,minmax(0,1fr))}
 :host main .meal-list.has-breakfast .meal-day-slots>[data-meal-drop-slot=breakfast]:not(#x#y),:host main .meal-list.has-breakfast .meal-day-slots>:has(>[data-meal-drop-slot=breakfast]):not(#x#y){grid-column:1}
 :host main .meal-list.has-breakfast .meal-day-slots>[data-meal-drop-slot=lunch]:not(#x#y),:host main .meal-list.has-breakfast .meal-day-slots>:has(>[data-meal-drop-slot=lunch]):not(#x#y){grid-column:2}
 :host main .meal-list.has-breakfast .meal-day-slots>[data-meal-drop-slot=dinner]:not(#x#y),:host main .meal-list.has-breakfast .meal-day-slots>:has(>[data-meal-drop-slot=dinner]):not(#x#y){grid-column:3}
 :host main .meal-list.has-breakfast .meal-day-slots>[data-meal-drop-slot=snack]:not(#x#y),:host main .meal-list.has-breakfast .meal-day-slots>:has(>[data-meal-drop-slot=snack]):not(#x#y){grid-column:3}
}}
:host main .meal-list .meal-day-past:not(#x#y){opacity:1}
:host main.kitchen-meal-page>.weekly-suggestions{margin-top:16px;scroll-margin-top:72px}
:host main .hp-entry>button:not(#x#y){border-radius:999px;min-height:44px}
@media(max-width:899px){:host main.experience-shopping-focus>.shopping-quick:not([data-editing])::after{content:'';position:absolute;inset:100% 0 auto;height:calc(var(--mobile-bar-height,0px) + var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px)) + 24px);background:var(--bg);pointer-events:none}}

/* Progress hub */
:host main.progress-page>.challenge-profile.has-ring:not(#x#y){display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:4px 20px;padding:20px}
:host main .level-ring{grid-row:1/span 3;width:112px;height:112px}
:host main .level-ring circle{fill:none;stroke-width:9}
:host main .level-ring-track{stroke:color-mix(in srgb,var(--ink) 14%,transparent)}
:host main .level-ring-value{stroke:var(--accent);stroke-linecap:round}
:host main .level-ring text{fill:var(--ink);font-size:36px;font-weight:760;font-variant-numeric:tabular-nums}
:host main .has-ring>.head:not(#x#y){grid-column:2;display:flex;flex-wrap:wrap;gap:0 12px;align-items:baseline;justify-content:flex-start;margin:0}
:host main .has-ring>.head+.xp-total:not(#x#y){grid-column:3;grid-row:1;display:grid;justify-items:end;margin:0}
:host main .has-ring>.xp-total strong:not(#x#y){font-size:var(--fs-display);line-height:1.1}
:host main .has-ring>.xp-total+.head:not(#x#y){grid-column:2/-1;justify-content:space-between}
:host main .has-ring>progress:not(#x#y){grid-column:2/-1;margin:4px 0}
:host main .has-ring>p:not(#x#y){grid-column:2/-1;margin:0;font-size:var(--fs-label);color:var(--muted)}
:host main .progress-goals{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:12px;margin-block:12px}
:host main .progress-goals>.week-goal:not(#x#y){margin:0;padding:16px}
:host main .week-goal>.head:not(#x#y){display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:4px 12px;margin:0 0 8px}
:host main .week-goal>.head h2:not(#x#y){font-size:var(--fs-title);margin:0}
:host main .week-goal>.head strong:not(#x#y){margin-inline-start:auto;font-size:var(--fs-body);font-variant-numeric:tabular-nums;white-space:nowrap}
:host main .week-goal>p:not(#x#y){margin:8px 0 0;font-size:var(--fs-label);color:var(--muted)}
:host main .progress-columns{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr));gap:12px;align-items:start;margin-block:12px}
:host main .progress-columns>section:not(#x#y){margin:0;padding:16px}
:host main .progress-columns>section>h2:not(#x#y){margin:0}
:host main .progress-columns>section>p:not(#x#y){margin:0;color:var(--muted);font-size:var(--fs-body)}
:host main .progress-columns [data-mission-editor]>summary:not(#x#y){min-height:44px;display:flex;align-items:center;font-size:var(--fs-body);font-weight:600}
:host main .progress-milestones .pd-list>details:last-child:not(#x#y){border-bottom:0}
:host main .badge-shelf:not(#x#y),:host main .milestone-grid:not(#x#y){list-style:none;margin:0;padding:0}
:host main .badge-shelf:not(#x#y){display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:16px 8px}
:host main .badge-shelf>li:not(#x#y){display:grid;justify-items:center;align-content:start;gap:4px;min-width:0;margin:0;padding:0;border:0;background:transparent;text-align:center;overflow-wrap:anywhere;hyphens:auto}
:host main .badge-shelf strong:not(#x#y){font-size:var(--fs-label,13px);font-weight:600;line-height:1.3;color:var(--ink)}
:host main .badge-shelf small:not(#x#y){font-size:var(--fs-caption,13px);line-height:1.3;color:var(--muted)}
:host main .badge-heading:not(#x#y){margin:8px 0 0;font-size:var(--fs-label,13px);font-weight:600;color:var(--muted);text-transform:none;letter-spacing:0}
:host main .milestone-grid:not(#x#y){display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,230px),1fr));gap:8px}
:host main .milestone-grid>li:not(#x#y){display:flex;align-items:center;gap:12px;min-width:0;margin:0;padding:10px 12px;border:1px solid var(--line);border-radius:12px;background:var(--surface)}
:host main .milestone-grid>li>div{display:grid;gap:2px;min-width:0;overflow-wrap:anywhere}
:host main .milestone-grid .hub-badge{width:56px;height:56px}
:host main .progress-detail>.pd-head .hub-badge{width:56px;height:56px}
:host main .progress-detail .pd-head>div:not(#x#y){display:grid;gap:2px;min-width:0}
:host main .progress-detail .pd-head>div>h2:not(#x#y){margin:0}
:host main .progress-detail>.pd-head .badge-featured:not(#x#y){color:var(--muted);font-size:var(--fs-caption,13px)}
:host main .progress-history:not(#x#y){display:grid;gap:12px;padding:16px}
:host main .progress-history-head{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 16px}
:host main .progress-history-head h2{margin:0}
:host main .progress-history-head .segmented:not(#x#y){margin:0;width:auto;flex:0 1 320px}
:host main .progress-history .challenge-analysis:not(#x#y){margin:0;padding:0;border:0;background:none;box-shadow:none;gap:0}
:host main .progress-history .challenge-analysis[hidden]{display:none!important}
:host main .progress-history .challenge-goal:not(#x#y){display:grid;grid-template-columns:minmax(120px,190px) minmax(0,1fr) auto;align-items:center;gap:2px 16px;padding:12px 0;border-radius:0}
:host main .progress-history .challenge-goal>.head:not(#x#y){display:contents}
:host main .progress-history .challenge-goal>.head strong:not(#x#y){grid-column:1;grid-row:1;font-size:var(--fs-body)}
:host main .progress-history .challenge-goal>.head small:not(#x#y){grid-column:3;grid-row:1;text-align:end;color:var(--ink);font-weight:600;font-variant-numeric:tabular-nums}
:host main .progress-history .challenge-goal>progress:not(#x#y){grid-column:2;grid-row:1;width:100%;margin:0}
:host main .progress-history .challenge-goal>small:not(#x#y){grid-column:1/-1;color:var(--muted)}
@media(max-width:600px){
 :host main .progress-history .challenge-goal:not(#x#y){grid-template-columns:minmax(0,1fr) auto}
 :host main .progress-history .challenge-goal>.head small:not(#x#y){grid-column:2}
 :host main .progress-history .challenge-goal>progress:not(#x#y){grid-column:1/-1;grid-row:2;margin:4px 0}
 :host main .progress-history-head .segmented:not(#x#y){flex:1 1 100%}
 :host main.progress-page>.challenge-profile.has-ring:not(#x#y){grid-template-columns:auto minmax(0,1fr);gap:4px 16px;padding:16px}
 :host main .level-ring{width:88px;height:88px;grid-row:1/span 2}
 :host main .has-ring>.head+.xp-total:not(#x#y){grid-column:2;grid-row:2;justify-items:start}
 :host main .has-ring>:is(.xp-total+.head,progress,p):not(#x#y){grid-column:1/-1}
}
/* Profile settings: four named groups, switches first, then fields */
:host main .profile-groups:not(#x#y){display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr));gap:12px;align-items:start;margin:0 0 16px;padding:0}
:host main .profile-group:not(#x#y){display:grid;gap:4px;min-width:0;margin:0;padding:12px 16px 16px;border:1px solid var(--line);border-radius:16px}
:host main .profile-group>legend:not(#x#y){float:left;width:100%;margin:0 0 4px;padding:0;font-size:var(--fs-title);font-weight:650;color:var(--ink)}
:host main .profile-group .checkline:not(#x#y){display:flex;align-items:center;gap:12px;min-height:44px;margin:0;font-size:var(--fs-body);font-weight:500;line-height:1.35}
:host main .profile-group .checkline input:not(#x#y){flex:none;margin:0}
:host main .profile-group-fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,150px),1fr));gap:12px;margin-top:8px;align-items:end}
:host main .profile-group-fields label:not(#x#y){display:grid;gap:6px;margin:0}
:host main .profile-group-fields input:not(#x#y),:host main .profile-group-fields select:not(#x#y){width:100%;min-width:0;box-sizing:border-box}
:host main .reward-adjust .fields:not(#x){margin-bottom:12px}

/* Rows keep their full height and scroll. They never shrink underneath each other. */
:host .wall-main,:host .wall-side,:host .wall-body[data-wall-size=stacked],:host .wall-stage[data-device=portrait] .wall-body{grid-auto-rows:max-content}
@media(max-width:820px) and (orientation:portrait),(max-width:560px){:host .wall-body{grid-auto-rows:max-content}}

/* Wall display: goal widgets. */
:host .wall-goals{display:grid;gap:12px}
:host .wall-meter+.wall-goals{margin-top:16px}
:host .wall-goal{display:grid;gap:6px}
:host .wall-goal-head{display:flex;justify-content:space-between;gap:12px;font-size:calc(17px*var(--wall-text-scale,1))}
:host .wall-goal-head span{min-width:0;overflow-wrap:anywhere}
:host .wall-goal-head strong{flex:none;font-variant-numeric:tabular-nums}
:host .wall-goal-total{display:flex;align-items:baseline;gap:8px;margin-bottom:8px;color:var(--muted);font-size:calc(17px*var(--wall-text-scale,1))}
:host .wall-goal-total strong{font-size:calc(40px*var(--wall-text-scale,1));line-height:1;color:var(--ink);font-variant-numeric:tabular-nums}
:host .wall-goal-done{margin-top:8px;font-weight:600;color:var(--success);font-size:calc(17px*var(--wall-text-scale,1))}
:host .wall-meter{height:10px;border-radius:999px;background:color-mix(in srgb,var(--ink) 12%,transparent);overflow:hidden}
:host .wall-meter span{display:block;height:100%;border-radius:999px;background:var(--accent)}
:host .wall-card[data-wall-card-size=compact] .wall-row:nth-child(n+4),:host .wall-card[data-wall-card-size=compact] .wall-goal:nth-child(n+4){display:none}

/* The scaled wall: a picture in the settings, the work surface in the live editor. */
:host .wall-stage{position:relative;overflow:hidden;width:100%;border-radius:var(--radius-control,12px);background:var(--bg);border:1px solid var(--line);box-sizing:border-box}
:host .wall-stage-scale{position:absolute;inset:0;overflow:hidden}
:host .wall-stage .wall:not(#x){position:absolute;inset:auto;left:0;top:0;z-index:0;width:var(--wall-stage-width);height:var(--wall-stage-height);box-sizing:border-box;transform:scale(var(--wall-stage-scale));transform-origin:0 0;transition:none}
:host .wall-stage[data-device=landscape] .wall-body:not(.wall-single):not(#x){grid-template-columns:var(--wall-columns)}
:host .wall-stage[data-device=landscape] .wall-body:not([data-wall-size=stacked]):not(#x){grid-template-rows:minmax(0,1fr);overflow:visible}
:host .wall-stage[data-device=landscape] .wall-body:not([data-wall-size=stacked]) .wall-main:not(#x),:host .wall-stage[data-device=landscape] .wall-body:not([data-wall-size=stacked]) .wall-side:not(#x){overflow:auto}
:host .wall-stage[data-device=landscape] .wall-people:not(#x){grid-template-columns:repeat(auto-fit,minmax(240px,1fr))}
:host .wall-stage[data-device=portrait] .wall-body:not(#x){grid-template-columns:minmax(0,1fr);overflow:auto}
:host .wall-stage[data-device=portrait] .wall-main:not(#x),:host .wall-stage[data-device=portrait] .wall-side:not(#x){overflow:visible}
:host main .wall-profile-preview{position:relative;max-width:560px}
:host main .wall-preview-open:not(#x#y){position:absolute;inset:0;width:100%;height:100%;min-height:0;padding:0;border:0;border-radius:var(--radius-control,12px);background:transparent;cursor:pointer}
:host main .wall-preview-open:not(#x#y):focus-visible{outline:3px solid var(--accent);outline-offset:3px}
:host main .wall-live-actions{display:flex;flex-wrap:wrap;gap:8px}
:host main .wall-settings [data-wall-profiles]:not(#x#y){border:0;padding-top:0}
:host main .wall-settings .wall-profiles-head label:not(#x#y){display:grid;gap:8px}

:host .wall-editor{width:100vw;height:100dvh;max-width:none;max-height:none;margin:0;padding:0;border:0;background:var(--surface);color:var(--ink);overflow:hidden}
:host .wall-editor[open]{display:grid;grid-template-rows:auto minmax(0,1fr)}
:host .wall-editor::backdrop{background:var(--bg)}
:host .wall>.wall-top:not(#x),:host .wall>.room:not(#x){margin-top:var(--safe-area-inset-top,env(safe-area-inset-top,0px))}
/* The bar at the bottom of a phone: nothing shines through or beside it, and content fades out above it. A cut-off button is never mistaken for one of the bar. */
:host([data-mobile-dock=on][data-mobile-layout]:not([data-look=new])) .mobile-dock:not(#x){background:var(--surface);-webkit-backdrop-filter:none;backdrop-filter:none}
:host([data-mobile-dock=on][data-mobile-layout]:not([data-look=new],[data-cooking]))::before,:host([data-mobile-dock=on][data-mobile-layout]:not([data-look=new],[data-cooking]))::after{content:'';position:fixed;z-index:4;left:var(--mobile-left,0px);right:var(--mobile-right,0px);bottom:0;height:calc(var(--mobile-bar-height,72px) + max(10px,var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px))) - 28px);background:var(--bg)}
:host([data-mobile-dock=on][data-mobile-layout]:not([data-look=new],[data-cooking]))::before{bottom:calc(var(--mobile-bar-height,72px) + max(10px,var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px))) - 28px);height:44px;background:linear-gradient(to top,var(--bg) 28px,transparent);pointer-events:none}
:host([data-mobile-layout]) a[href],:host([data-mobile-layout]) summary:not(._),:host([data-mobile-layout]) [role=button]:not(_),:host([data-mobile-layout]) [tabindex="0"]:not(_){scroll-margin-bottom:calc(var(--mobile-bar-height,72px) + 20px)}
/* Shopping list and meal plan on phones: the first item and the next meals come into view without scrolling.
   Everything stays one tap away, only rows are shared and doubled headings are left out. */
@media(max-width:600px){
 :host main .hp-entry.shopping-tools:not(#x#y#z){gap:6px;margin-bottom:8px}
 :host main .hp-entry.shopping-tools>button:not(#x#y#z#w){flex-direction:row;justify-content:center!important;align-content:center!important;gap:6px;min-height:46px;padding:4px 6px!important;font-size:12.5px;line-height:1.2;text-align:start}
 :host main .hp-entry.shopping-tools>button:not(#x#y#z#w) svg{width:20px;height:20px}
 :host main .hp-entry.shopping-tools>button:not(#x#y#z#w)>span{flex:0 1 auto;min-width:0}
 :host main.kitchen-shopping-page .shopping-workflow-toolbar:not(#x#y){margin-bottom:10px}
 :host main.kitchen-shopping-page .shopping-workspace-main:not(#x#y){gap:10px}
 :host main.kitchen-shopping-page .shopping-quick .shopping-field-label:not(#x#y){position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
 :host main.kitchen-shopping-page .shopping-quick .shopping-add-line input:not(#x#y){margin-top:0}
 :host main.kitchen-shopping-page .shopping-list-content:not(#x#y){grid-template-columns:auto minmax(0,1fr);align-items:center;gap:8px 12px}
 :host main.kitchen-shopping-page .shopping-list-content>:not(h2,.shopping-counts){grid-column:1/-1;min-width:0}
 :host main.kitchen-shopping-page .shopping-list-content>h2:not(#x#y){margin:0;white-space:nowrap}
 :host main.kitchen-shopping-page:not(.experience-shopping-focus) .shopping-list-content>.shopping-counts:not(#x#y){justify-self:end;display:flex!important;width:auto;max-width:100%;margin:0!important;padding:0;border:0;background:none}
 :host main.kitchen-shopping-page .shopping-list-content>.shopping-counts>section:not(#x#y){min-height:32px;padding:0 0 0 10px;gap:6px;border:0}
 :host main.kitchen-shopping-page .shopping-list-content>.shopping-counts>section:not(#x#y#a#b#c#d#e#f#g):last-child{display:none!important}
 :host main.kitchen-shopping-page .market-head:not(#x#y#z){min-height:48px;padding-block:4px;margin-bottom:0}
 :host main.kitchen-shopping-page .market-category:not(#x#y){margin-top:6px}
 :host main .meal-list .meal-day .meal-entry:not(:has(>.meal-actions>:nth-child(2)))>.meal-actions:not(#x#y#z#w){grid-row:1;grid-column:1/-1;align-self:end;justify-self:end;width:auto;padding:0 4px 2px 0;position:relative}
 :host main .meal-list .meal-day .meal-entry:has(>.meal-actions>:only-child):not(#x#y#z)>.week-meal-picture{grid-column:1;grid-row:1}
 :host main .meal-list .meal-day .meal-entry:has(>.meal-actions>:only-child):has(>.week-meal-picture)>.meal-entry-main:not(#x#y#z){grid-column:2;grid-row:1}
 :host main .meal-list .meal-day .meal-entry:has(>.meal-actions>:only-child):not(#x#y#z)>.meal-options{grid-column:-2/-1;grid-row:1}
 :host main .meal-list .meal-day .meal-entry:has(>.meal-actions>:only-child)>.meal-entry-main:not(#x#y#z){min-height:100px}
 :host main .meal-list .meal-day .meal-entry:has(>.meal-actions>:only-child) .meal-people:not(#x#y){max-width:calc(100% - 52px)}
}
@media(max-width:360px){
 :host main.kitchen-shopping-page .shopping-category-group .shopping-row:not(#x#y#z#w)>.market-grip{display:none!important}
 :host main.kitchen-shopping-page .shopping-list-content>h2:not(#x#y){font-size:16px}
 :host main .hp-entry.shopping-tools>button:not(#x#y#z#w){font-size:12px;gap:4px;padding:4px!important}
 :host main .meal-list .meal-people-part>span:not(.person-stack):not(#x#y){position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
 :host main :is(.meal-week,.week-controls,.calendar-header,.calendar-week-picker) h2:not(#x#y#z){font-size:17px;white-space:nowrap}
 :host main .meal-week .calendar-top h2:not(#x#y#z#w){font-size:15px;letter-spacing:-.01em;white-space:normal;text-wrap:balance}
 :host main .meal-week .calendar-top>:first-child:not(#x#y#z#w){min-width:0;flex:0 1 auto}
 :host main .meal-week .calendar-top .week-controls:not(#x#y#z#w){gap:2px}
 :host main .meal-week .week-controls>[data-action=meal-today]:not(#x#y#z#w){padding-inline:8px!important}
 :host main .meal-week .meal-view-tools:not(#x#y#z){display:flex;flex-wrap:wrap;gap:6px}
 :host main .meal-week .meal-view-tools>button:not(#x#y#z#w){flex:1 1 auto;justify-content:center;padding:0 8px;white-space:nowrap;font-size:13px}
}
/* One filled button per page: here it is "Start shopping". Adding becomes the main action as soon as something is typed. */
:host main.kitchen-shopping-page:not(.experience-shopping-focus) .shopping-quick:not([data-editing]) .shopping-add-line:has(input:placeholder-shown)>button.active:not(#x#y#z#w#a#b#c){background:var(--accent-soft)!important;color:var(--accentink,var(--accent))!important;border-color:transparent!important;box-shadow:none!important}
/* The whole left end of a row ticks the item, not only the small box. */
:host main.kitchen-shopping-page .shopping-row:not(#x#y)>.taskcheck{min-height:44px;margin-inline-start:-10px;padding-inline-start:10px}
/* Long shopping lists: rows away from the screen cost nothing until they come close. An open menu may reach over its row. */
:host main[data-long-list] .shopping-category-group .shopping-row:not(:has(details[open])):not(.market-moving){content-visibility:auto;contain-intrinsic-height:auto 46px}
:host main[data-long-list].experience-shopping-focus .shopping-category-group .shopping-row:not(.market-moving){contain-intrinsic-height:auto 57px}
/* The same for long task lists. The focus ring may still reach over the edge of its row. */
:host main[data-long-list] .task:not(:has(details[open])){content-visibility:auto;contain-intrinsic-height:auto 84px;overflow-clip-margin:8px}
/* More to the side: the edge that hides something fades out (scroll-hint.js). */
:host [data-more-sideways]{--fade-start:0px;--fade-end:0px;-webkit-mask-image:linear-gradient(to right,transparent,#000 var(--fade-start),#000 calc(100% - var(--fade-end)),transparent);mask-image:linear-gradient(to right,transparent,#000 var(--fade-start),#000 calc(100% - var(--fade-end)),transparent)}
:host [data-more-sideways^=start]{--fade-start:32px}
:host [data-more-sideways$=end]{--fade-end:32px}
/* Dictation: the button sits inside the field, the window shows that the microphone is on. */
:host main .dictate-field{position:relative;display:block;min-width:0}
:host main .dictate-field>input:not(#x),:host main .dictate-field>textarea:not(#x){width:100%;padding-inline-end:52px}
:host main .dictate-field>.dictate-mic:not(#x#y){position:absolute;inset-block-end:0;inset-inline-end:0;display:grid;place-items:center;width:44px;min-width:44px;height:100%;min-height:44px;max-height:52px;margin:0;padding:0;border:0;background:none;box-shadow:none;color:var(--accent)}
:host .dictate-mic svg{width:22px;height:22px}
:host dialog.app-dialog.dictate{width:min(440px,calc(100vw - 32px));box-sizing:border-box;padding:24px}
:host .dictate-body{display:grid;gap:16px;justify-items:center;text-align:center}
:host .dictate-body>*{margin:0;max-width:100%}
:host .dictate-body>p{color:var(--muted)}
:host .dictate-body.is-result{justify-items:stretch;text-align:start}
:host .dictate-body.is-result>h2{text-align:center}
:host .dictate-body .dialog-actions{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;justify-self:stretch}
:host .dictate-body .dialog-actions>button{flex:1 1 128px;min-height:48px;margin:0}
:host .dictate-orb{position:relative;display:grid;place-items:center;width:88px;height:88px;border-radius:50%;background:var(--accent-soft);color:var(--accent);box-shadow:0 0 0 calc(var(--loud,0)*18px) color-mix(in srgb,var(--accent) 22%,transparent);transition:box-shadow .12s ease-out}
:host .dictate-orb svg{width:36px;height:36px}
:host .dictate[data-phase=listening] .dictate-orb,:host .dictate-orb.is-done{background:var(--accent);color:var(--onaccent,#fff)}
:host .dictate[data-phase=working] .dictate-orb{animation:dictate-wait 1.2s ease-in-out infinite}
@keyframes dictate-wait{50%{opacity:.45}}
@media(prefers-reduced-motion:reduce){:host .dictate[data-phase=working] .dictate-orb{animation:none;opacity:.7}}
:host .dictate textarea{width:100%;box-sizing:border-box;min-height:72px;margin:0;font-size:var(--font-body)}
:host .dictate-choices{display:grid;gap:8px}
:host .dictate-choices>button:not(#x#y#z#w){min-height:52px;margin:0;border-color:transparent;background:var(--accent-soft);color:var(--ink);font-weight:650}
:host .dictate-items{display:flex;flex-wrap:wrap;gap:8px;padding:0;list-style:none}
:host .dictate-items>li{padding:8px 12px;border-radius:10px;background:var(--soft)}
:host .dictate-body>.dictate-what{color:var(--ink);font-size:var(--font-heading);font-weight:650;overflow-wrap:anywhere}
:host .dictate-fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
:host .dictate-fields>label{display:grid;gap:4px;min-width:0;margin:0}
:host .dictate-fields>label:first-child,:host .dictate-fields>label:nth-child(2),:host .dictate-fields>label:nth-child(5){grid-column:1/-1}
:host .dictate-fields input,:host .dictate-fields select{width:100%;min-width:0;box-sizing:border-box;min-height:44px;margin:0}
:host .dictate-error{color:var(--danger)}
/* ---- the keyboard Alltagshub draws itself, for wall displays without one (wall-keyboard.js) ---- */
:host dialog.app-dialog.has-keys:not(#x#y){inset:8px 0 auto;width:min(560px,calc(100vw - 16px));max-height:calc(100dvh - var(--wall-keys,220px) - 16px);margin:0 auto;padding:16px;overflow:hidden auto;overscroll-behavior:contain;animation:none;transform:none}
:host dialog.has-keys .dictate-body{gap:10px}
@media(min-width:520px){:host dialog.has-keys .dictate-choices{grid-auto-flow:column;grid-auto-columns:minmax(0,1fr)}}
:host .wall-keys{position:fixed;z-index:2;inset:auto 0 0;display:grid;gap:6px;box-sizing:border-box;margin:0;padding:8px max(4px,calc((100vw - 900px)/2)) max(8px,env(safe-area-inset-bottom,0px));border-top:1px solid var(--line);background:var(--soft);touch-action:none;user-select:none;-webkit-user-select:none}
:host .wall-keys-line{display:flex;justify-content:center;gap:clamp(2px,.7vw,6px)}
:host .wall-keys .wall-key:not(#x#y#z#w#v){display:grid;flex:1 1 0;place-items:center;box-sizing:border-box;min-width:0;max-width:78px;height:clamp(44px,7.4vh,60px);min-height:44px;margin:0;padding:0;border:1px solid var(--line);border-radius:8px;background:var(--surface,var(--bg))!important;box-shadow:none;color:var(--ink)!important;font-size:clamp(18px,2.6vh,24px);font-weight:500;line-height:1;transform:none;transition:none}
:host .wall-keys .wall-key:active:not(#x#y#z#w#v#u){background:var(--accent-soft)!important}
:host .wall-keys .wall-key.is-wide:not(#x#y#z#w#v){flex-grow:1.4;max-width:110px;font-size:16px}
:host .wall-keys .wall-key.is-space:not(#x#y#z#w#v){flex-grow:5;max-width:none}
:host .wall-keys .wall-key.is-done:not(#x#y#z#w#v#u){flex:0 1 auto;max-width:none;padding-inline:clamp(10px,2vw,22px);border-color:transparent;background:var(--accent)!important;color:var(--onaccent,#fff)!important;font-size:16px;font-weight:650}
:host .wall-keys .is-shift[aria-pressed=true]:not(#x#y#z#w#v#u){background:var(--accent-soft)!important;color:var(--accent)!important}
:host .wall-keys .is-shift.is-locked:not(#x#y#z#w#v#u#t){background:var(--accent)!important;color:var(--onaccent,#fff)!important}
:host .wall-keys svg{width:24px;height:24px}
@media(max-width:480px){:host .wall-keys .wall-key:not(#x#y#z#w#v){border-radius:6px;font-size:19px}:host .wall-keys .is-wide:not(#x#y#z#w#v){font-size:14px}}
:host .dictate-error:empty{display:none}
:host .wall-editor-head{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px 16px;padding:12px 20px;padding-top:max(12px,var(--safe-area-inset-top,env(safe-area-inset-top,0px)));border-bottom:1px solid var(--line)}
:host .wall-editor-title h2:not(#x){margin:0;font-size:20px;line-height:1.25;outline:0}
:host .wall-editor-title small{color:var(--muted);font-size:13px}
:host .wall-editor-tools{display:flex;align-items:center;flex-wrap:wrap;gap:8px;margin-inline-start:auto}
:host .wall-editor .segmented:not(#x){display:flex;margin:0;width:auto}
:host .wall-editor .segmented>button:not(#x){flex:1 1 auto;white-space:nowrap}
:host .wall-editor-work{display:grid;grid-template-columns:minmax(0,1fr) 340px;min-height:0}
:host .wall-editor-canvas{display:grid;align-content:start;justify-items:center;gap:12px;padding:20px;min-width:0;min-height:0;overflow:auto;background:var(--bg)}
:host .wall-editor .wall-stage{width:min(100%,calc((100dvh - 210px)*var(--wall-stage-ratio,1.6)))}
:host .wall-editor-canvas p:not(#x){margin:0;max-width:64ch;font-size:13px;color:var(--muted);text-align:center}
:host .wall-editor-canvas .wall-editor-note:not(#x){color:var(--ink);font-weight:600}
:host .wall-editor-panel{overflow:auto;padding:20px;border-left:1px solid var(--line);display:grid;align-content:start;grid-auto-rows:max-content;gap:24px;min-width:0}
:host .wall-editor-panel>section:not(#x#y){display:grid;gap:8px;margin:0;padding:0;border:0;box-shadow:none;background:none;border-radius:0;min-width:0}
:host .wall-editor-panel h3:not(#x){margin:0;font-size:17px}
:host .wall-editor-panel p:not(#x){margin:0;color:var(--muted)}
:host .wall-editor-panel small{color:var(--muted);font-size:13px}
:host .wall-editor-selected:not(#x#y){min-height:44px}
:host .wall-editor-row{display:grid;gap:6px;font-size:13px;color:var(--muted)}
:host .wall-editor-panel .setting-switch:not(#x#y){display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:44px;margin:0;padding:0;border:0}
:host .wall-editor-panel .settings-field{display:grid;gap:6px}
:host .wall-editor-panel select{width:100%;min-width:0;box-sizing:border-box}
:host .wall-editor-actions{display:flex;flex-wrap:wrap;gap:8px}
:host .wall-editor-status:not(#x){position:absolute;width:1px;height:1px;margin:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
:host .wall-editor-canvas{-webkit-user-select:none;user-select:none}
:host .wall-card[data-wall-widget=meals] .wall-meta{min-width:92px}
:host .is-editing [data-wall-item]{cursor:grab;touch-action:none;position:relative;border-radius:24px}
:host .is-editing [data-wall-item]>*{pointer-events:none}
:host .is-editing [data-wall-item][aria-pressed=true]:not(#x),:host .is-editing [data-wall-item]:focus-visible:not(#x){outline:calc(3px/var(--wall-stage-scale,1)) solid var(--accent);outline-offset:calc(-3px/var(--wall-stage-scale,1))}
:host .is-editing [data-wall-item]:hover{box-shadow:0 0 0 calc(2px/var(--wall-stage-scale,1)) color-mix(in srgb,var(--accent) 45%,transparent)}
:host .is-editing .is-dragged:not(#x){cursor:grabbing;z-index:5;opacity:.9;pointer-events:none;box-shadow:0 18px 48px rgba(0,0,0,.24)}
:host .is-editing .is-drop-target{outline:calc(2px/var(--wall-stage-scale,1)) dashed var(--accent);outline-offset:4px;border-radius:24px}
:host .is-editing .wall-main-widgets{min-height:120px}
:host .wall-drop-hint{display:grid;place-items:center;min-height:120px;border:calc(1.5px/var(--wall-stage-scale,1)) dashed var(--muted);border-radius:24px;color:var(--muted);font-size:clamp(20px,calc(12px/var(--wall-stage-scale,1)),40px);text-align:center;pointer-events:none}
:host .wall-main-widgets>.wall-drop-marker{align-self:start}
:host .wall-drop-marker{min-height:calc(4px/var(--wall-stage-scale,1));align-self:stretch;border-radius:999px;background:var(--accent)}
:host .wall-edit-divider{position:absolute;z-index:4;width:calc(28px/var(--wall-stage-scale,1));transform:translateX(-50%);cursor:col-resize;touch-action:none;display:grid;place-items:center}
:host .wall-edit-divider[hidden]{display:none}
:host .wall-edit-divider::after{content:"";width:calc(5px/var(--wall-stage-scale,1));height:calc(48px/var(--wall-stage-scale,1));border-radius:999px;background:var(--accent)}
:host .wall-edit-divider:focus-visible{outline:calc(3px/var(--wall-stage-scale,1)) solid var(--accent);border-radius:12px}
@media(max-width:899px){
 :host .wall-editor-work{grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(0,1fr)}
 :host .wall-editor-canvas{padding:12px;overflow:visible}
 :host .wall-editor .wall-stage{width:min(100%,calc(42dvh*var(--wall-stage-ratio,1.6)))}
 :host .wall-editor-canvas .wall-editor-help{display:none}
 :host .wall-editor-panel{border-left:0;border-top:1px solid var(--line);padding:16px;padding-bottom:max(16px,var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px)))}
 :host .wall-editor-head{padding:max(12px,calc(var(--safe-area-inset-top,env(safe-area-inset-top,0px)) + 8px)) 16px 12px}
 :host .wall-editor-title{flex:1 1 0;min-width:0}
 :host .wall-editor-tools{order:3;flex:1 1 100%;display:grid;grid-template-columns:minmax(0,1fr) auto}
}

/* Settings rows: text stays centred next to the switch, also when it wraps. */
:host main label.setting-switch:not(#x#y){align-items:center;padding-block:8px;min-height:48px;box-sizing:border-box}
:host main label.setting-switch>span:not(#x#y){min-height:0;padding:0;margin:0;line-height:1.35}
:host main .module-settings:not(#x#y){margin-top:0;padding-top:0}

/* Insights: name, bar and value share fixed columns, so bars start and end together. */
:host main .insight-card h3:not(#x#y){margin:0 0 4px}
:host main .insight-card>button:not(#x#y){justify-self:start;width:auto}
:host main .insight-row:not(#x){grid-template-columns:minmax(0,1fr) auto;gap:8px 16px}
:host main .insight-row:has(progress):not(#x){grid-template-columns:minmax(96px,180px) minmax(0,1fr) minmax(72px,auto)}
:host main .insight-row>small{text-align:end;font-variant-numeric:tabular-nums}
@media(min-width:601px){:host main .insight-people .insight-row:not(#x){grid-template-columns:minmax(96px,180px) minmax(0,1fr) 260px}}
@media(max-width:600px){
 :host main .insight-row:has(progress):not(#x){grid-template-columns:minmax(0,1fr) auto;gap:6px 12px}
 :host main .insight-row>progress{grid-column:1/-1;grid-row:2}
}

/* Finance: the filter is a plain row, and buttons share the pill shape. */
:host main .finance-filter-disclosure:not(#x#y){border:0;border-radius:0;padding:0;margin-block:4px 12px}
:host main .finance-secondary-add:not(#x#y#z){border-radius:999px!important;font-weight:600}

/* Progress hub and profile */
:host main .week-goal>.head h2:not(#x#y){flex:1 1 auto}
:host main .week-goal>.head strong:not(#x#y){flex:0 0 auto}
:host main .reward-adjust:not(#x#y){max-width:720px}
:host main .profile-groups:not(#x#y){grid-template-columns:repeat(auto-fit,minmax(min(100%,380px),1fr))}
:host main .progress-side{display:grid;gap:12px;align-content:start;min-width:0}
:host main .progress-side .challenge-grid:not(#x#y){grid-template-columns:minmax(0,1fr)}
:host main .challenge-profile.has-ring .level-pill:not(#x#y){padding:0;margin:0}
:host main .progress-side>*:not(#x#y){margin:0}
:host .mobile-dock [data-mobile-more] svg path{stroke-width:3}

/* Shopping list on phones: one line for the list picker, narrower row actions on the smallest screens. */
@media(max-width:600px){
 :host main .shopping-workflow-toolbar .experience-shopping-source>summary:not(#x#y){display:block;position:relative;padding:0 12px 0 14px;line-height:42px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
 :host main .shopping-workflow-toolbar .experience-shopping-source>summary:not(#x#y)::before{display:inline-block;margin:0 10px 0 0;vertical-align:1px}
 :host main .shopping-row .focused-row-actions:not([open])>.focused-row-menu:not(#x#y){display:none}
}
@media(max-width:359px){
 :host main.kitchen-shopping-page .shopping-category-group .shopping-row [data-action=shopping-edit]:not(#x#y#z#w),:host main.kitchen-shopping-page .shopping-category-group .shopping-row [data-action=shopping-delete]:not(#x#y#z#w){width:44px;min-width:44px;padding:4px 0}
 :host main .shopping-workflow-toolbar>.experience-shopping-mode:not(#x#y#z){padding-inline:16px}
 :host main .shopping-workflow-toolbar>.experience-shopping-mode svg{display:none}
 :host main .hp-entry.shopping-tools>button:not(#x#y#z){padding-inline:2px;font-size:var(--fs-caption,12px)}
}

/* 12px is the smallest text size, also for counters, weekdays and the phone bar. */
:host .mobile-dock button>span:not(#x#y#z){font-size:12px;letter-spacing:-.015em}
/* On very narrow phones long words such as Boodschappen stay on one line. */
@media(max-width:359px){:host .mobile-dock:not(#x#y#z){grid-template-columns:repeat(var(--mobile-columns,5),minmax(max-content,1fr));padding-inline:4px}:host .mobile-dock button svg:not(#x#y#z){padding-inline:11px}:host .mobile-dock button:not(#x#y#z){padding-inline:1px}:host .mobile-dock button>span:not(#x#y#z){font-size:11px;letter-spacing:-.02em;white-space:nowrap}}
:host main :is(.experience-today-counts small):not(_):not(_):not(#x#y#z),:host main :is(.metrics section>b>span):not(#x#y#z),:host main :is(.mini-days>span):not(_):not(_):not(#x#y#z),:host main :is(.calendar-date>span):not(_):not(_):not(#x#y#z),:host main .calendar-label-short:not(_):not(_):not(_):not(#x#y#z){font-size:12px}

/* Calendar views use the same segmented switch as everywhere else. */
:host main .calendar .calendar-view-toolbar>.calendar-event-views:not(#x#y#z){background:var(--tonal);border-radius:16px;padding:4px;gap:4px!important}
:host main .calendar .calendar-view-toolbar .calendar-event-views>button:not(#x#y#z){border-radius:12px!important;color:var(--muted)}
:host main .calendar .calendar-view-toolbar .calendar-event-views>button[aria-pressed=true]:not(#x#y#z){background:var(--surface)!important;color:var(--ink)!important;box-shadow:0 1px 2px color-mix(in srgb,var(--ink) 12%,transparent)!important}
:host main .calendar .calendar-view-toolbar:not(#x#y#z){align-items:center!important;gap:8px!important;margin-bottom:12px!important}
:host main .calendar .calendar-view-toolbar>.calendar-event-filter:not([open])>summary:not(#x#y#z){border-radius:999px!important;padding-inline:14px!important}

/* Closed disclosures are exactly one row high, without a leftover gap below the title. */
:host main .smart-week-outlook:not([open]):not(#x#y),:host main .shopping-budget:not([open]):not(#x#y),:host main .bank-rules:not([open]):not(#x#y),:host main .kitchen-week-rules:not([open]):not(#x#y),:host main .kitchen-recipe-filters:not([open]):not(#x#y){display:block;padding-block:0}
:host main .pageintro .studio-customize:not(#x#y#z),:host main .pageintro .wall-launch:not(#x#y#z){font-size:var(--fs-body);font-weight:600}
/* In shopping mode the message sits above the add form instead of covering it. */
@media(max-width:899px){:host main.experience-shopping-focus~.notice:not(#x#y),:host main.experience-shopping-focus .notice:not(#x#y){bottom:calc(var(--mobile-bar-height,0px) + var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px)) + 116px)!important}}

/* Calendar: one switcher, one date header, one kind of row in every view. */
:host main .calendar .calendar-view-toolbar:not(#x#y#z){display:flex!important;justify-content:space-between!important;flex-wrap:wrap!important}
:host main .calendar .calendar-view-toolbar>.calendar-event-views:not(#x#y#z){flex:0 1 auto!important}
:host main .calendar .calendar-family-row{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 12px}
:host main .calendar .calendar-family-row button:not(#x#y){min-height:44px;width:auto;margin:0;padding:0 14px;border:1px solid var(--btn-line);border-radius:999px;background:transparent!important;color:var(--ink)!important;font-size:var(--fs-label,13px);font-weight:600;box-shadow:none}
:host main .calendar .calendar-family-row button[aria-pressed=true]:not(#x#y){background:var(--accent-soft)!important;border-color:var(--accent)}
:host main .calendar .calendar-family-row .hp-entry:not(#x#y){margin:0;padding:0;border:0}
:host main .calendar .calendar-planner-content>.calendar-planner-head:not(#x#y){display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:nowrap;margin:0 0 8px}
:host main .calendar .calendar-planner-head>h2:not(#x#y){flex:1 1 auto;min-width:0;margin:0;font-size:20px;line-height:1.2;text-align:start}
:host main .calendar .calendar-planner-steps{display:flex;gap:4px;flex:none}
:host main .calendar .calendar-planner-steps>button:not(#x#y){min-height:44px;margin:0}
:host main .calendar .calendar-planner-steps>button:has(svg):not(#x#y){display:grid;place-items:center;width:44px;min-width:44px;padding:0}
:host main .calendar .week-controls>button:has(svg):not(#x#y){display:grid;place-items:center;width:44px;min-width:44px;padding:0}
:host main .calendar :is(.calendar-planner-steps,.week-controls) svg{width:20px;height:20px}
:host main .calendar .calendar-top:not(#x#y){margin-bottom:12px}
:host main .calendar-more-menu>summary:not(#x#y#z){border:1px solid var(--btn-line);background:var(--surface);background-clip:border-box}
/* Month: plain numbers, today in the accent colour, the chosen day with a ring. */
:host main .calendar .calendar-plan-day>button:first-child:not(#x#y){border:0!important;border-radius:999px;box-shadow:none!important;background:none!important;color:var(--ink)!important;font-size:15px;width:40px;height:40px;min-height:40px;min-width:0!important;font-weight:600}
:host main .calendar .outside-month>button:first-child:not(#x#y){color:var(--muted)!important;font-weight:400}
:host main .calendar .calendar-plan-day>button:first-child:hover:not(#x#y){background:var(--tonal)!important}
:host main .calendar .calendar-plan-day>button:first-child[aria-current=date]:not(#x#y){background:var(--accent)!important;color:var(--onaccent,#fff)!important}
:host main .calendar .calendar-plan-day>button:first-child[aria-pressed=true]:not(#x#y){box-shadow:0 0 0 2px var(--surface),0 0 0 4px var(--accent)!important}
:host main .calendar .calendar-plan-day>button[data-has-events]:not([aria-current=date]):not(#x#y)::after{background:var(--accent)}
:host main .calendar .calendar-plan-day:not(#x#y){padding:6px 3px;gap:4px}
:host main .calendar .calendar-plan-day>.calendar-plan-event:not(#x#y){background:var(--soft);border:0;border-radius:8px;min-height:40px;padding:4px 8px}
:host main .calendar .calendar-plan-day>.calendar-plan-event strong:not(#x#y){font-weight:600}
:host main .calendar .calendar-plan-day>.month-more:not(#x#y){min-height:28px;padding:0 8px;border:0;border-radius:8px;background:none;box-shadow:none;color:var(--accent);font-size:12px;font-weight:600}
/* Events and tasks look the same in the week, the list, the day details and per person. */
:host main .calendar :is(.month-agenda>.calendar-plan-event):not(#x#y),:host main .calendar :is(.calendar-plan-person>.calendar-plan-event):not(#x#y),:host main .calendar :is(.calendar-plan-import-row>.calendar-plan-event):not(#x#y),:host main .calendar .month-task:not(._):not(#x#y),:host main .calendar .calendar-event-list-row:not(._):not(#x#y),:host main .calendar .calendar-task-list-row:not(._):not(#x#y){display:grid;grid-template-columns:76px minmax(0,1fr);gap:2px 12px;align-items:start;min-height:44px;margin:0;padding:10px 12px;border:0;border-radius:12px;background:var(--soft);color:var(--ink);text-align:start;box-shadow:none}
:host main .calendar :is(.month-agenda,.calendar-plan-person,.calendar-plan-import-row)>.calendar-plan-event>:not(:first-child):not(#x#y){grid-column:2}
:host main .calendar :is(.calendar-plan-event,.month-task,.calendar-event-list-row,.calendar-task-list-row) strong:not(#x#y){font-weight:600;font-size:15px;line-height:1.4;overflow-wrap:anywhere}
:host main .calendar .calendar-plan-day>.calendar-plan-event strong:not(#x#y){font-size:13px;line-height:1.3}
:host main .calendar :is(.calendar-plan-event,.month-task,.calendar-event-list-row,.calendar-task-list-row) small:not(#x#y),:host main .calendar .calendar-list-time:not(#x#y){font-size:13px;line-height:1.6;margin:0;color:var(--muted)}
:host main .calendar .calendar-plan-day>.calendar-plan-event small:not(#x#y){font-size:12px;line-height:1.3}
:host main .calendar :is(.month-task,.calendar-task-list-row).is-done strong:not(#x#y){color:var(--muted);text-decoration:line-through}
:host main .calendar .calendar-event-list:not(#x#y){gap:16px}
:host main .calendar .calendar-event-list-group:not(#x#y){border:0;padding:0;gap:6px}
:host main .calendar .calendar-event-list-group h3:not(#x#y){margin:0 0 2px;font-size:16px}
:host main .calendar .month-agenda:not(#x#y){gap:6px;margin-top:8px;padding-top:16px}
:host main .calendar .month-agenda-heading:not(#x#y){border:0;padding:0;margin:0 0 2px}
:host main .calendar .calendar-plan-person:not(#x#y){border-radius:16px;padding:14px}
:host main .calendar .calendar-plan-availability:not(#x#y),:host main .calendar .calendar-plan-transport:not(#x#y),:host main .calendar .calendar-plan-import:not(#x#y){border-radius:16px;padding:16px;gap:12px}
:host main .calendar :is(.calendar-plan-availability,.calendar-plan-transport,.calendar-plan-import)>h3:not(#x#y),:host main .calendar :is(.calendar-plan-availability,.calendar-plan-transport,.calendar-plan-import)>p:not(#x#y){margin:0}
:host main .calendar :is(.calendar-plan-availability,.calendar-plan-transport)>p:not(#x#y){font-size:15px;color:var(--muted)}
:host main .calendar .calendar-plan-availability>.calendar-planner-actions:not(#x#y){display:flex;flex-wrap:wrap;gap:4px 16px}
:host main .calendar .calendar-plan-availability .calendar-planner-actions>label:has(select):not(#x#y){flex:1 1 100%;max-width:240px}
:host main .calendar .calendar-plan-assign:not([open]):not(#x#y){display:block;padding-block:0}
:host main .calendar .calendar-plan-assign>summary:not(#x#y){display:flex;align-items:center;gap:6px;min-height:44px;padding-block:0}
@media(max-width:760px){
 :host main .calendar .calendar-view-toolbar>.calendar-event-views:not(#x#y#z){flex:1 1 204px!important}
 :host main .calendar .calendar-plan-day:not(#x#y){padding:3px 0}
}
/* One three-dot menu everywhere: same trigger, same surface, same rows. Behaviour lives in menu-ui.js. */
:host :is(header,main,dialog) .calendar-more-menu:not(#x#y),:host :is(header,main,dialog) .recipe-tools:not(#x#y),:host :is(header,main,dialog) .row-more:not(#x#y),:host :is(header,main,dialog) .focused-row-actions:not(#x#y){position:relative;flex:none;width:auto;margin:0;padding:0;border:0;background:none}
:host main .shopping-row .focused-row-actions[open]:not(#x#y){display:block}
:host :is(header,main,dialog) .header-more-menu:not(._):not(#x#y#z),:host :is(header,main,dialog) .calendar-more-list:not(._):not(#x#y#z),:host :is(header,main,dialog) :is(.task-options>.task-menu):not(#x#y#z),:host :is(header,main,dialog) .recipe-tools-menu:not(._):not(#x#y#z),:host :is(header,main,dialog) .focused-row-menu:not(._):not(#x#y#z),:host :is(header,main,dialog) .row-more-list:not(._):not(#x#y#z){position:absolute;inset-inline:auto 0;top:calc(100% + 6px);bottom:auto;z-index:40;display:grid;gap:0;box-sizing:border-box;width:max-content;min-width:220px;max-width:min(320px,calc(100vw - 32px));max-height:min(480px,calc(100dvh - 150px));margin:0;padding:6px;overflow:auto;overscroll-behavior:contain;border:1px solid var(--line);border-radius:16px;background:var(--surface);color:var(--ink);box-shadow:0 12px 32px rgba(0,0,0,.14)}
:host details:not([open])>.header-more-menu:not(#x#y#z),:host details:not([open])>.calendar-more-list:not(#x#y#z),:host details:not([open])>.task-menu:not(#x#y#z),:host details:not([open])>.recipe-tools-menu:not(#x#y#z),:host details:not([open])>.focused-row-menu:not(#x#y#z),:host details:not([open])>.row-more-list:not(#x#y#z){display:none}
:host .ah-menu-up>.calendar-more-list:not(#x#y#z#w),:host .ah-menu-up>.task-menu:not(#x#y#z#w),:host .ah-menu-up>.recipe-tools-menu:not(#x#y#z#w),:host .ah-menu-up>.focused-row-menu:not(#x#y#z#w),:host .ah-menu-up>.row-more-list:not(#x#y#z#w){top:auto;bottom:calc(100% + 6px)}
:host .ah-menu-start>.header-more-menu:not(#x#y#z#w),:host .ah-menu-start>.calendar-more-list:not(#x#y#z#w),:host .ah-menu-start>.task-menu:not(#x#y#z#w),:host .ah-menu-start>.recipe-tools-menu:not(#x#y#z#w),:host .ah-menu-start>.focused-row-menu:not(#x#y#z#w),:host .ah-menu-start>.row-more-list:not(#x#y#z#w){inset-inline:0 auto}
:host :is(.header-more-menu,.calendar-more-list,.task-menu,.recipe-tools-menu,.focused-row-menu,.row-more-list)>button:not(#x#y#z#w),:host :is(.header-more-menu,.calendar-more-list,.task-menu,.recipe-tools-menu,.focused-row-menu,.row-more-list)>a:not(#x#y#z#w){display:flex!important;align-items:center;justify-content:flex-start;gap:10px;box-sizing:border-box;width:100%!important;min-width:0;height:auto!important;min-height:44px;margin:0;padding:8px 12px!important;border:0!important;border-radius:10px!important;background:transparent!important;box-shadow:none;color:var(--ink);font-size:var(--fs-body,15px);font-weight:500;line-height:1.3;text-align:start;text-decoration:none;white-space:normal}
:host :is(.header-more-menu,.calendar-more-list,.task-menu,.recipe-tools-menu,.focused-row-menu,.row-more-list)>button:hover:not(#x#y#z#w),:host :is(.header-more-menu,.calendar-more-list,.task-menu,.recipe-tools-menu,.focused-row-menu,.row-more-list)>a:hover:not(#x#y#z#w){background:var(--tonal)!important}
:host :is(.header-more-menu,.calendar-more-list,.task-menu,.recipe-tools-menu,.focused-row-menu,.row-more-list)>:is(button,a)>svg:not(#x#y#z){flex:none;width:20px;height:20px;margin:0;color:var(--muted)}
:host :is(.header-more-menu,.calendar-more-list,.task-menu,.recipe-tools-menu,.focused-row-menu,.row-more-list)>:is(.danger,.danger-button,.meal-delete,[data-action$="-delete"],[data-menu-danger]):not(#x#y#z#w){color:var(--danger)}
:host :is(.task-menu,.recipe-tools-menu,.focused-row-menu,.row-more-list)>:is(.danger,.danger-button,.meal-delete,[data-action$="-delete"],[data-menu-danger])>svg:not(#x#y#z#w){color:inherit}
:host .header-more-menu>:is(small,.header-version-row):not(#x#y){padding-inline:12px}
/* Fields inside a menu keep their label above and line up with the entries. */
:host .task-options>.task-menu:not(#x#y#z):has(label){min-width:260px;padding:12px;gap:10px}
:host .task-options>.task-menu:has(label)>button:not(#x#y#z#w#v){padding-inline:0!important}
:host .task-options>.task-menu:has(label)>button:not(#x#y#z#w#v):hover{padding-inline:8px!important;margin-inline:-8px;width:calc(100% + 16px)}
/* The trigger: a 44px target that paints a calm circle, the same in every header and row. */
:host :is(main,dialog) :is(.recipe-tools,.row-more)>summary:not(#x#y#z){box-sizing:border-box;width:44px;min-width:44px;height:44px;min-height:44px;display:grid;place-items:center;padding:0;border:4px solid transparent!important;border-radius:999px;background:transparent;background-clip:padding-box!important;color:var(--muted);font-size:0;list-style:none;cursor:pointer}
:host :is(main,dialog) .row-more>summary:not(#x#y#z){display:block;background:radial-gradient(circle,currentColor 1.8px,transparent 2.3px) calc(50% - 7px) 50%/6px 6px no-repeat,radial-gradient(circle,currentColor 1.8px,transparent 2.3px) 50% 50%/6px 6px no-repeat,radial-gradient(circle,currentColor 1.8px,transparent 2.3px) calc(50% + 7px) 50%/6px 6px no-repeat!important}
:host :is(main,dialog) :is(.recipe-tools,.row-more)>summary::-webkit-details-marker{display:none}
:host :is(main,dialog) :is(.recipe-tools,.row-more)>summary:hover:not(#x#y#z),:host :is(main,dialog) :is(.recipe-tools,.row-more)>summary:active:not(#x#y#z),:host :is(main,dialog) :is(.recipe-tools,.row-more)[open]>summary:not(#x#y#z){color:var(--ink);background-color:var(--tonal)!important;background-clip:padding-box!important}
:host main .shopping-row .focused-row-menu>button:not(#x#y#z#w){font-size:var(--fs-body,15px)}
/* One page head everywhere (page-head.js): title and gear in the first line, actions behind the title or, on phones, below it. */
:host main .pageintro:not(.settings-pageintro,.calendar-pageintro,.custom-page-hero,.private-focus-intro,[data-season-stage]):not(#x#y){display:flex!important;flex-wrap:wrap;align-items:center;justify-content:flex-start;gap:8px 10px;min-height:44px;padding:8px 4px 4px!important}
:host main .pageintro:not(.settings-pageintro,.custom-page-hero,.private-focus-intro) h2:not(#x#y){font-size:clamp(26px,2.4vw,30px);line-height:1.2;letter-spacing:-.01em;margin:0}
/* A title never breaks inside a word. Very long words get one size less on phones. */
:host main .pageintro:not(.custom-page-hero) h2:not(#x#y){overflow-wrap:break-word}
@media(max-width:430px){:host main .pageintro[data-long-title] h2:not(#x#y#z){font-size:22px}}
:host main .pageintro:has(>.page-actions)>:first-child:not(#x#y),:host main .pageintro:not(.settings-pageintro,.calendar-pageintro,.custom-page-hero):has(>.page-studio-actions)>:first-child:not(#x#y){flex:1 1 0;min-width:min-content;order:0}
:host main .pageintro>.page-actions:not(#x#y){display:flex;flex-wrap:wrap;align-items:center;justify-content:flex-end;gap:8px;order:1;flex:0 1 auto;min-width:0;max-width:100%;margin:0}
:host main .pageintro:not(.calendar-pageintro)>.page-studio-actions:not(#x#y){order:2;margin:0;align-self:center}
:host main .page-actions .head:not(#x#y),:host main .page-actions .task-workspace-actions:not(#x#y),:host main .page-actions .org-actions:not(#x#y),:host main .page-actions .hp-entry:not(#x#y){display:contents}
:host main .page-actions button:not(#x#y#z){order:1;flex:0 1 auto;width:auto!important;min-width:0;min-height:44px!important;margin:0;padding:8px 16px!important;border-radius:999px!important;font-size:14px;font-weight:600;line-height:1.25;white-space:normal}
:host main .page-actions button:not(.active,.primary):not(#x#y#z){background:var(--surface)!important;border:1px solid var(--btn-line)!important;color:var(--ink)}
:host main .page-actions button.active:not(#x#y#z),:host main .page-actions button.primary:not(#x#y#z){order:2}
:host main .page-actions+*:not(#x#y){margin-block-start:0}
:host main>.pageintro+section.segmented:not(#x#y){margin:0 0 12px}
@media(max-width:760px){
 :host main .pageintro>.page-actions:not(#x#y){order:3;flex:1 1 100%;justify-content:flex-start}
 :host main .pageintro>.page-actions:not(#x#y){gap:8px 6px}
 :host main .page-actions button:not(#x#y#z){padding-inline:10px!important;font-size:13px}
 :host main .page-actions button.active:not(#x#y#z),:host main .page-actions button.primary:not(#x#y#z){margin-inline-start:auto;padding-inline:14px!important}
}
/* The recipe library: import and templates are two quiet lines, the new recipe sits in the page head. */
:host main .recipe-library-actions:not(#x#y){display:grid;grid-template-columns:minmax(0,1fr);gap:0}
:host main .recipe-library-actions>.recipe-import-card:not(#x#y),:host main .recipe-library-actions>.kitchen-starters:not(#x#y){margin:0;padding:0;border:0;border-radius:0;background:none}
:host main .recipe-library-actions>:is(.recipe-import-card,.kitchen-starters)+.recipe-import-card:not(#x#y),:host main .recipe-library-actions>:is(.recipe-import-card,.kitchen-starters)+.kitchen-starters:not(#x#y){border-top:1px solid var(--line)}
:host main .recipe-library-actions>.recipe-import-card>summary:not(#x#y#z){justify-content:flex-start;border:0!important;background:none!important;padding-inline:0}
/* Lists with a row menu: everyday action first, the dots at the end of the same line. */
:host main .has-row-menu:not(#x#y){display:flex!important;flex-flow:row wrap;align-items:center;gap:8px;width:100%}
:host main .has-row-menu>.row-more:not(#x#y){margin-inline-start:auto}
:host main .has-row-menu>button:not(#x#y){flex:0 1 auto;width:auto}
:host main .project-card>.head:not(#x#y){display:flex;align-items:baseline;justify-content:space-between;gap:12px}
:host main .project-card>.head>strong:not(#x#y){flex:none;margin-inline-start:auto;font-size:var(--fs-body,15px);color:var(--muted);font-variant-numeric:tabular-nums}
@media(min-width:761px){:host main .catalog-row>.has-row-menu:not(#x#y){width:auto;flex:none;flex-wrap:nowrap;margin-inline-start:auto}}
:host :is(main,dialog) .row-more>summary::before,:host :is(main,dialog) .row-more>summary::after{content:none!important;display:none!important}
/* Two kinds of disclosure: a card of its own on the page, a quiet box inside a card. Closed, both are exactly one row high. */
:host main>.shared-family-plan:not(#x#y),:host main>.org-family-timers:not(#x#y),:host main>.experience-disclosure:not(#x#y),:host main>.shopping-budget:not(#x#y){margin:0 0 12px;padding:0 16px;border:1px solid var(--line);border-radius:20px;background:var(--surface)}
:host main>:is(.shared-family-plan,.org-family-timers,.experience-disclosure,.shopping-budget)>summary:not(#x#y){display:flex;align-items:center;gap:8px;min-height:52px;padding:0;font-size:16px;font-weight:600}
:host main>.shared-family-plan[open]:not(#x#y),:host main>.org-family-timers[open]:not(#x#y),:host main>.experience-disclosure[open]:not(#x#y),:host main>.shopping-budget[open]:not(#x#y){padding-bottom:16px}
:host main section .smart-stock-review:not(#x#y),:host main section .points-help:not(#x#y),:host main section .kitchen-starters:not(#x#y),:host main section .pantry-advanced:not(#x#y),:host main section .private-management:not(#x#y){margin:12px 0;padding:0 12px;border:1px solid var(--line);border-radius:12px;background:none}
:host main section .smart-stock-review[open]:not(#x#y),:host main section .points-help[open]:not(#x#y),:host main section .kitchen-starters[open]:not(#x#y),:host main section .pantry-advanced[open]:not(#x#y),:host main section .private-management[open]:not(#x#y){padding-bottom:12px}
:host main section :is(.smart-stock-review,.points-help,.kitchen-starters,.pantry-advanced,.private-management)>summary:not(#x#y){display:flex;align-items:center;gap:8px;min-height:44px;padding:0;font-size:var(--fs-label,13px);font-weight:600}
:host main section .recipe-library-actions+.kitchen-starters:not(#x#y){margin:0;padding:0;border:0;border-top:1px solid var(--line);border-radius:0}
:host main .recipe-library-actions>.recipe-import-card>summary>svg:not(#x#y){width:18px;height:18px;color:var(--accent)}
:host main .pantry-history:not(#x#y){padding:0 16px}
:host main .pantry-history>.experience-disclosure:not(#x#y){margin:0;padding:0;border:0;background:none}
:host main .pantry-history>.experience-disclosure[open]:not(#x#y){padding-bottom:16px}
:host main .pantry-history>.experience-disclosure>summary:not(#x#y){min-height:52px;font-size:16px;font-weight:600}
:host main .pantry-inventory>h2+.smart-stock-review:not(#x#y){margin-top:0}
:host .header-more-menu [data-device-settings]:not(#x#y)::after{content:none!important;display:none!important}
:host main .metrics.three>section>small:not(#x#y){hyphens:auto;overflow-wrap:anywhere}
:host main .has-row-menu:not(#x#y){justify-content:flex-start}
:host .notice[role=status]:not(#x#y){box-sizing:border-box;width:auto;max-width:min(560px,calc(100% - 32px))}
@media(max-width:600px){:host .notice[role=status]:not(#x#y){inset-inline:16px;max-width:none}}
/* Small phones: the header menu leaves the first navigation entry reachable. */
@media(max-width:360px){:host header .header-more-menu:not(#x#y#z#w){min-width:0;max-width:216px}}
/* Background picker: in the settings and in the live editor. */
:host .wall-background-picker,:host .wall-background-own{display:grid;gap:12px;min-width:0}
:host .wall-background-own>button:not(#x){justify-self:start}
:host .wall-background-picker select:not(#x){width:100%;min-width:0;box-sizing:border-box}
:host .wall-background-picker small{color:var(--muted);font-size:13px}
:host .wall-background-status:not(#x#y){margin:0;font-size:14px;color:var(--ink)}
:host .wall-background-status:empty{display:none}
:host .wall-background-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(132px,1fr));gap:12px}
:host .wall-background-item{display:grid;gap:4px;min-width:0}
:host .wall-background-item>.wall-background-thumb:not(#x#y){width:100%;min-height:0;aspect-ratio:16/10;padding:0;overflow:hidden;border:2px solid var(--line);border-radius:var(--radius-control,12px);background:var(--bg);box-shadow:none}
:host .wall-background-item>.wall-background-thumb[aria-pressed=true]:not(#x#y){border-color:var(--accent);outline:2px solid var(--accent);outline-offset:1px}
:host .wall-background-item>.secondary:not(#x#y){min-height:44px;padding:0 8px;border:0;background:none;box-shadow:none;color:var(--ink);font-size:14px;text-decoration:underline;text-underline-offset:3px}
:host :is(.wall-background-picker,.wall-editor) input[type=range]{accent-color:var(--accent);width:100%}
:host .wall-background-thumb img{display:block;width:100%;height:100%;object-fit:cover}
/* Numbered instructions inside a form. */
:host .step-help{display:grid;gap:8px;margin:0;padding-inline-start:22px;line-height:1.5}
:host .step-help>li:not(#x){padding-inline-start:4px}
:host .step-help a{color:var(--accent);font-weight:600;text-decoration:underline;text-underline-offset:3px}
/* Settings: search, one sentence per group, rare rules folded. */
:host main .settings-group>summary>span:first-child:not(#x#y){display:grid;gap:2px;font-size:16px;font-weight:600;line-height:1.35}
:host main .settings-group>summary>span>small:not(#x#y){font-size:13px;font-weight:400;color:var(--muted);line-height:1.4}
:host main .settings-group>summary:not(#x#y){padding-block:10px}
:host main .settings-search{display:grid;gap:8px;margin-block:0 16px}
:host main .settings-search label:not(#x#y){display:grid;gap:6px;font-size:14px;font-weight:600}
:host main .settings-search input:not(#x#y){width:100%;box-sizing:border-box;min-height:48px;font-size:16px}
:host main .settings-search p:not(#x#y){margin:0;color:var(--muted)}
:host main .settings-results{display:grid;gap:4px;padding:8px;border:1px solid var(--line);border-radius:var(--radius-control,12px);background:var(--surface)}
:host main .settings-results:not(_)[hidden]:not(#x#y),:host main .settings-result:not(_)[hidden]:not(#x#y),:host main :is(.settings-search p)[hidden]:not(#x#y){display:none}
:host main .settings-result:not(#x#y){display:grid;gap:2px;justify-items:start;text-align:start;min-height:48px;padding:8px 12px;border:0;border-radius:10px;background:transparent;box-shadow:none;color:var(--ink)}
:host main .settings-result:hover:not(#x#y),:host main .settings-result:focus-visible:not(#x#y){background:var(--bg)}
:host main .settings-result small{color:var(--muted);font-size:13px;font-weight:400}
:host main .settings-part:not(#x#y){border:1px solid var(--line);border-radius:var(--radius-control,12px);padding:0 12px;min-width:0;margin-block:8px;gap:0}
:host main .settings-part[open]:not(#x#y){padding-bottom:12px}
:host main .settings-part>summary:not(#x#y){min-height:44px;display:flex;align-items:center;font-weight:600;cursor:pointer}
:host main .settings-part>div:not(#x#y){display:grid;gap:12px;min-width:0}
:host main .settings-times{margin-top:16px}
:host main :is(.settings-times h3):not(#x#y),:host main .wall-part-title:not(_):not(#x#y),:host main :is([data-sources] h3):not(#x#y){margin:16px 0 4px;font-size:16px}
:host main [data-settings-jump]:not(#x#y){margin-bottom:12px}
:host main .is-found:not(#x#y){outline:3px solid var(--accent);outline-offset:4px;border-radius:12px}
/* Wall display as a calendar. Colour always comes with a name or a tick. */
:host .wall.is-calendar .wall-when{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 16px}
:host .wall.is-calendar .wall-top .wall-clock:not(#x#y){font-size:clamp(32px,4vw,52px);line-height:1}
:host .wall.is-calendar .wall-top{align-items:center}
:host .wall-calendar .sr-only{position:absolute;inline-size:1px;block-size:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
:host .wall-calendar-body:not(#x#y){grid-template-rows:minmax(0,1fr);overflow:hidden}
:host .wall-calendar{display:flex;flex-direction:column;gap:12px;min-height:0;min-width:0;padding:clamp(12px,1.6vw,24px);border-radius:24px;background:var(--surface);color:var(--ink)}
:host .wall-cal-bar{display:flex;flex-wrap:wrap;align-items:center;gap:12px 20px}
:host .wall-cal-bar>*:not(#x#y){margin:0}
:host .wall-cal-bar h2:not(#x#y){margin:0;flex:1 1 200px;font-size:clamp(20px,2vw,28px);line-height:1.2}
:host .wall-cal-steps{display:flex;gap:8px}
:host .wall-calendar button:not(#x#y){min-height:48px;touch-action:manipulation}
:host .wall-cal-steps button:not(#x#y){border-radius:999px;border:1px solid var(--line)}
:host .wall-cal-step:not(#x#y){min-width:48px;padding:0;font-size:24px;line-height:1}
:host .wall-cal-people{display:flex;flex-wrap:wrap;gap:8px}
:host .wall-cal-person:not(#x#y){display:inline-flex;align-items:center;gap:8px;padding:4px 16px 4px 10px;border:1px solid var(--line);border-radius:999px;background:transparent;color:var(--ink);box-shadow:none;font-weight:600}
:host .wall-cal-person[aria-pressed=false]:not(#x#y){color:var(--muted);text-decoration:line-through}
:host .wall-cal-check{display:inline-grid;place-items:center;flex:none;inline-size:20px;block-size:20px;border-radius:50%;border:2px solid var(--wall-event);font-size:12px;font-weight:700;line-height:1;text-decoration:none}
:host .wall-cal-person[aria-pressed=true] .wall-cal-check{background:var(--wall-event);color:var(--surface)}
:host .wall-cal-note:not(#x#y){margin:0;color:var(--muted)}
:host .wall-cal-event{display:flex;flex-wrap:wrap;gap:0 6px;align-items:baseline;align-content:flex-start;min-width:0;padding:4px 8px;border-radius:8px;overflow:hidden;background:color-mix(in srgb,var(--wall-event) 18%,var(--surface));color:var(--ink);font-size:clamp(13px,1.15vw,16px);line-height:1.3;text-align:start;hyphens:auto}
:host .wall-cal-event .wall-cal-name{overflow-wrap:break-word;min-width:0}
:host .wall-cal-event .wall-cal-time{font-weight:700;font-variant-numeric:tabular-nums}
:host .wall-cal-event.is-task{flex-wrap:nowrap;align-items:flex-start;background:transparent;border:1px solid var(--line)}
:host .wall-cal-event.is-task .wall-cal-check{inline-size:16px;block-size:16px;font-size:10px}
:host .wall-cal-event.is-done .wall-cal-name{text-decoration:line-through;color:var(--muted)}
:host .wall-cal-owner{display:flex;align-items:center;gap:8px;min-width:0;font-size:clamp(14px,1.3vw,18px)}
:host .wall-cal-owner strong{overflow:hidden;text-overflow:ellipsis}
:host .wall-cal-owner .wall-avatar{--wall-tone:var(--wall-event);--wall-soft:color-mix(in srgb,var(--wall-event) 18%,var(--surface));flex:none}
:host .wall-cal-day{display:flex;align-items:center;gap:8px;min-width:0;color:var(--muted);font-size:clamp(13px,1.2vw,17px)}
:host .wall-cal-day strong{color:var(--ink);font-size:clamp(16px,1.6vw,22px)}
:host .wall-cal-day.is-today strong,:host .wall-cal-cell.is-today strong{display:inline-grid;place-items:center;min-inline-size:1.6em;block-size:1.6em;border-radius:50%;background:var(--accent);color:var(--on-accent,var(--surface))}
:host .wall-cal-matrix,:host .wall-cal-time-grid{flex:1;min-height:0;overflow:auto;display:flex;flex-direction:column}
:host .wall-cal-line{display:grid;grid-template-columns:minmax(80px,1fr) repeat(7,minmax(92px,1.4fr));flex:1 0 auto;min-width:724px;border-top:1px solid var(--line)}
:host .wall-cal-line:first-child{flex:none;border-top:0;position:sticky;top:0;background:var(--surface);z-index:2}
:host .wall-cal-line>*{padding:8px;min-width:0}
:host .wall-cal-line>:first-child{position:sticky;left:0;background:var(--surface);z-index:1;flex-wrap:wrap;align-content:start;overflow-wrap:anywhere}
:host .wall-cal-slot{display:grid;gap:6px;align-content:start;border-inline-start:1px solid var(--line)}
:host .wall-cal-slot.is-today,:host .wall-cal-column.is-today{background:color-mix(in srgb,var(--accent) 6%,transparent)}
:host .wall-cal-heads,:host .wall-cal-whole,:host .wall-cal-hours{display:grid;grid-template-columns:64px repeat(var(--wall-columns-count),minmax(104px,1fr));min-width:calc(64px + var(--wall-columns-count) * 104px);gap:0}
:host .wall-cal-heads{position:sticky;top:0;z-index:3;background:var(--surface);padding-bottom:8px}
:host :is(.wall-cal-heads,.wall-cal-whole)>*{padding-inline:6px;min-width:0}
:host .wall-cal-whole{padding-bottom:8px;max-height:26vh;flex:none;overflow-y:auto}
:host .wall-cal-whole>div{display:grid;gap:4px;align-content:start}
:host .wall-cal-hour-name{font-size:12px;color:var(--muted)}
:host .wall-cal-hours{flex:1 1 0;min-height:200px;overflow-y:auto;scrollbar-width:none;border-top:1px solid var(--line)}
:host .wall-cal-hours>*{min-height:calc(var(--wall-hours) * 44px)}
:host .wall-cal-event.is-short{flex-wrap:nowrap}
:host .wall-cal-event.is-short .wall-cal-name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
:host .wall-cal-axis{position:relative;font-size:13px;color:var(--muted);font-variant-numeric:tabular-nums}
:host .wall-cal-axis span{position:absolute;inset-inline-start:0}
:host .wall-cal-column{position:relative;border-inline-start:1px solid var(--line);background-image:repeating-linear-gradient(to bottom,var(--line) 0 1px,transparent 1px calc(100% / var(--wall-hours) * 2))}
:host .wall-cal-column>.wall-cal-event{position:absolute;box-sizing:border-box;border:2px solid var(--surface);border-radius:10px;padding:2px 8px}
:host .wall-cal-now{position:absolute;inset-inline:0;height:2px;background:var(--accent);z-index:1}
:host .wall-cal-month{flex:1;min-height:0;overflow:auto;display:grid;grid-template-columns:repeat(7,minmax(44px,1fr));grid-template-rows:max-content repeat(var(--wall-weeks),minmax(64px,1fr));gap:4px}
:host .wall-calendar{--bar:26px;--bar-gap:4px}
:host .wall-cal-space{display:block;block-size:calc(var(--bars)*(var(--bar) + var(--bar-gap)) - var(--bar-gap))}
:host .wall-calendar .wall-cal-bar-event:not(#x#y){position:relative;z-index:1;align-self:start;pointer-events:none;box-sizing:border-box;flex-wrap:nowrap;align-items:center;align-content:center;block-size:var(--bar);padding:0 8px;margin:calc(var(--bar-top,0px) + var(--lane)*(var(--bar) + var(--bar-gap))) 6px 0;white-space:nowrap}
:host .wall-calendar .wall-cal-bar-event .wall-cal-name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
:host .wall-calendar .wall-cal-bar-event.goes-on:not(#x#y){margin-inline-end:0;border-start-end-radius:0;border-end-end-radius:0}
:host .wall-calendar .wall-cal-bar-event.came-before:not(#x#y){margin-inline-start:0;border-start-start-radius:0;border-end-start-radius:0}
:host .wall-cal-month{--bar:21px;--bar-gap:3px;--bar-top:34px}
:host .wall-cal-line{--bar-top:8px}
:host .wall-cal-weekday{color:var(--muted);font-size:14px;font-weight:600;padding:0 8px}
:host .wall-cal-cell:not(#x#y){display:grid;grid-auto-rows:max-content;gap:3px;align-content:start;justify-items:stretch;min-width:0;padding:6px;border:1px solid var(--line);border-radius:12px;background:transparent;box-shadow:none;color:var(--ink);overflow:hidden;text-align:start;font-weight:400}
:host .wall-cal-cell-head{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:24px}
:host .wall-cal-cell-head strong{font-size:16px}
:host .wall-cal-cell.is-outside strong{color:var(--muted);font-weight:400}
:host .wall-cal-cell .wall-cal-event{flex-wrap:nowrap;padding:1px 6px;font-size:13px}
:host .wall-cal-cell .wall-cal-name{overflow:hidden;white-space:nowrap;text-overflow:ellipsis;overflow-wrap:normal}
:host .wall-calendar .segmented:not(#x#y),:host .wall-calendar .segmented button:not(#x#y){border-radius:999px}
:host([data-look=new]) .wall-calendar .segmented:not(#x#y#z),:host([data-look=new]) .wall-calendar button:not(#x#y#z):not(.wall-cal-event,.wall-cal-cell){border-radius:12px}
:host([data-look=new]) .wall-calendar .segmented button:not(#x#y#z#w){border-radius:10px}
/* Upright tablets have narrow days. The tick goes above the text, so words keep their width. */
@media(max-width:1000px){:host .wall-calendar .wall-cal-event.is-task:not(#x){flex-direction:column;gap:2px;padding:4px 5px}:host .wall-calendar .wall-cal-event.is-task .wall-cal-name{max-width:100%}}
:host .wall-cal-more{white-space:nowrap;font-size:13px;color:var(--muted)}
@media(max-width:560px){:host .wall-cal-month{--bar:8px}:host .wall-cal-month>.wall-cal-bar-event>*{display:none}:host .wall-calendar .wall-cal-month>.wall-cal-bar-event:not(#x#y){background:var(--wall-event)}:host .wall-cal-cell .wall-cal-event{block-size:8px;padding:0;background:var(--wall-event)}:host .wall-cal-cell .wall-cal-name,:host .wall-cal-more{display:none}:host .wall-calendar{padding:12px}}
/* Hidden appointments */
:host main .calendar-hidden-row{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 16px;padding-block:8px;border-top:1px solid var(--line)}
:host main .calendar-hidden-row>div{display:grid;gap:2px;min-width:0;overflow-wrap:anywhere}
:host main .calendar-visibility p:not(#x#y){margin:0}
:host .calendar-hidden-mark:not(#x#y){font-weight:600}
/* One distance between a label and its field: 6 px, whatever the label box is. */
:host label:not(.checkline):has(>:is(select,textarea,input:not([type=checkbox],[type=radio],[type=hidden]))):not(#x#y){row-gap:0}
:host label:not(.checkline)>select:not(._):not(#x#y),:host label:not(.checkline)>textarea:not(._):not(#x#y),:host label:not(.checkline)>input:not([type=checkbox],[type=radio],[type=hidden]):not(#x#y){margin-block:6px 0}
:host label:not(.checkline)>:is(select,textarea,input:not([type=checkbox],[type=radio]))~small:not(#x#y){margin-top:6px}
/* Browsers ignore the grid gap inside an open disclosure, so the distance is set on the parts. */
:host main :is(.kitchen-week-rules,.kitchen-recipe-filters)>:not(summary)+*:not(#x#y){margin-top:12px}
:host main :is(details,.shopping-editor)>label+button:not(#x#y),:host main :is(details,.shopping-editor)>label+details:not(#x#y){margin-top:12px}
:host main label:has(select)+small:not(#x#y){display:block;margin-top:6px}
:host .wall-editor-panel>section:not(#x#y){display:grid;gap:16px}
:host .wall-editor-panel>section>*:not(#x#y){margin-block:0}
:host .wall-editor-panel>section>:not(:first-child):is(h3):not(#x#y){margin-top:12px}
:host main .calendar-planner-editor>h3:not(#x#y){margin-bottom:12px}
:host main .calendar-planner-editor:not(#x#y){padding:16px;border-radius:14px;gap:12px;scroll-margin-top:84px}
:host main .calendar-composer:not(#x){margin:0 0 24px}
:host main .calendar-planner-editor>.calendar-planner-note:not(#x){margin:0;color:var(--muted);line-height:1.45}
:host main .calendar-planner-actions:not(#x#y){gap:8px}
:host main .calendar-visibility [data-calendar-hide-save]:not(#x#y){justify-self:start;width:auto}
:host main .family-quick-actions:not(#x#y){display:flex!important;flex-wrap:wrap;gap:8px}
:host main .family-quick-actions>button:not(#x#y){flex:1 1 auto;min-width:max-content;min-height:44px;padding-inline:16px;white-space:nowrap;overflow-wrap:normal}
:host main .task:has(>.claim-button)>.task-options:not(#x#y){align-self:center}
@media(max-width:600px){:host main .shopping-workflow-toolbar>.experience-shopping-source[open]:not(#x#y){grid-column:1/-1}}
@media(max-width:430px){:host main .appearance-options:not(#x#y){grid-template-columns:repeat(3,minmax(0,1fr))!important}}
@media(max-width:360px){
 :host main .insight-row:not(#x#y){grid-template-columns:minmax(0,1fr);gap:4px}
 :host main .insight-row>small:not(#x#y),:host main .insight-row>progress:not(#x#y){grid-column:auto;grid-row:auto;text-align:start}
 :host main .pageintro h2:not(#x#y){font-size:21px;overflow-wrap:normal}
 :host main .private-actions>button:not(#x#y){hyphens:auto;padding-inline:8px}
 :host main .calendar-filter-actions>button:not(#x#y){padding-inline:10px;overflow-wrap:normal}
}
/* Shopping: every card on the page keeps 12 px to the next one, in shopping mode too. */
:host main.kitchen-shopping-page>.shopping-workspace+.shopping-budget:not(#x#y){margin-top:12px}
:host main.experience-shopping-focus>.shopping-quick:not(#x#y){margin-block:12px}
/* Household members as small pictures in place of long names. */
:host .person-stack{display:inline-flex;align-items:center;flex:none;padding-inline-start:6px;vertical-align:middle}
:host .person-face{position:relative;display:inline-grid;place-items:center;box-sizing:border-box;width:26px;height:26px;flex:none;margin-inline-start:-6px;overflow:hidden;border-radius:50%;background:var(--wall-soft,var(--accent-soft));color:var(--wall-tone,var(--accent));box-shadow:0 0 0 2px var(--surface);font-size:13px;font-weight:700;line-height:1}
:host .person-face-more{background:var(--line);color:var(--ink);font-size:12px}
:host .meal-people{display:flex;flex-wrap:wrap;align-items:center;gap:4px 12px;margin-top:4px;color:var(--muted);font-size:13px;font-weight:400}
:host .meal-people-part{display:inline-flex;align-items:center;gap:6px}
:host .today-meal-copy>.person-stack{justify-self:start;align-self:flex-start;margin-top:4px}
:host .wall .wall-row:has(>.person-stack){align-items:center}
:host .wall .wall-row-text{flex:1 1 auto;min-width:0}
:host .wall .person-face{width:calc(32px*var(--wall-text-scale,1));height:calc(32px*var(--wall-text-scale,1));margin-inline-start:-5px;font-size:calc(15px*var(--wall-text-scale,1))}
/* E-ink has no colours: tint, soft greys and shadows only turn into speckle there. */
:host .wall[data-wall-eink=true] *{box-shadow:none!important;animation:none!important;transition:none!important;text-shadow:none!important}
:host .wall[data-wall-eink=true]{--soft:#fff;--tonal:#fff;--on-accent:#fff;--btn-line:#000}
:host .wall[data-wall-eink=true] .segmented:not(#x#y){background:#fff!important;border:1px solid #000}
:host .wall[data-wall-eink=true] .segmented>button:not(#x#y){background:#fff!important;color:#000!important;border-color:transparent!important}
:host .wall[data-wall-eink=true] .segmented>button[aria-pressed=true]:not(#x#y),:host .wall[data-wall-eink=true] .segmented>button.active:not(#x#y){background:#000!important;color:#fff!important}
:host .wall[data-wall-eink=true] .wall-cal-event,:host .wall[data-wall-eink=true] .wall-cal-person,:host .wall[data-wall-eink=true] .wall-cal-owner,:host .wall[data-wall-eink=true] .wall-cal-now{--wall-event:#000!important}
:host .wall[data-wall-eink=true] .wall-cal-event:not(#x#y){background:#fff!important;color:#000!important;border:1px solid #000!important}
:host .wall[data-wall-eink=true] .wall-check:not(#x#y){border-color:#000!important}
:host .wall[data-wall-eink=true] .person-face{background:#fff;color:#000;border:1px solid #000;box-shadow:none}
/* Which layout the display shows: symbol, caption and choice in one pill. */
:host .wall-display-choice:not(#x#y){position:relative;display:inline-flex;align-items:center;gap:10px;flex:0 1 auto;min-width:0;max-inline-size:min(260px,60vw);min-height:52px;box-sizing:border-box;margin:0;padding:4px 14px 4px 16px;border:1px solid var(--line);border-radius:999px;background:var(--surface);color:var(--ink);cursor:pointer}
:host .wall-display-choice:has(select:focus-visible){outline:3px solid var(--accent);outline-offset:2px}
:host .wall-display-icon{display:grid;flex:none;width:24px;height:24px;color:var(--muted)}
:host .wall-display-field{display:grid;grid-template-columns:minmax(0,1fr);min-width:0}
:host .wall-display-caption{color:var(--muted);font-size:13px;line-height:1.2;font-weight:400}
/* A select keeps 4 px inside itself, so it starts 4 px earlier to line up with the caption. */
:host .wall-display-choice>.wall-display-field>.wall-display-pick:not(#x#y){inline-size:max-content;max-inline-size:calc(100% + 4px);min-inline-size:0;height:22px;min-height:22px;margin:0;margin-inline-start:-4px;padding:0 24px 0 0;border:0;border-radius:0;background-color:transparent;background-position:right center;outline:0;box-shadow:none;color:var(--ink);font-size:16px;font-weight:600;line-height:1.2;text-indent:0;text-overflow:ellipsis}
/* The wall itself takes the focus at the start. Nothing on it is marked before someone presses Tab. */
:host .wall:focus:not(#x#y){outline:0}
/* Drawn wall scenes */
:host .wall-background-name{color:var(--ink);font-size:14px;text-align:center}
/* The week range above already names the week. Without a second title both columns start on one line. */
:host main .meal-workspace-title:not(#x#y){position:absolute;width:1px;height:1px;margin:0;padding:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
/* Wall settings: the same distance between all folded groups. */
:host main .wall-settings .wall-experience-editor:not(#x#y),:host main .wall-settings .settings-part:not(#x#y){margin-block:8px}
:host main .wall-settings>[data-wall-profiles]:not(#x#y){padding-bottom:0;margin-bottom:0}
/* One corner size for every card that lies directly on the page: 20 px, on phones 16 px. */
:host main:not(#x){--page-card-radius:20px}
@media(max-width:600px){:host main:not(#x){--page-card-radius:16px}}
:host main:not(.child-dashboard)>section:not(.segmented):not(#x#y),:host main:not(.child-dashboard)>details:not(._):not(#x#y),:host main:not(.child-dashboard)>.ah-tour-entry:not(_):not(#x#y),:host main:not(.child-dashboard) :is(.my-task-groups>section,.week-grid>.day-card,.meal-grid>.meal-day,.meal-workspace-side>section,.today-attention>.intelligent-today,.shopping-workspace-main>.shopping-quick,.shopping-workspace-side>section,.shopping-list-content>.shopping-counts,.shopping-group-stack>.shopping-category-group[data-market],.shopping-completed-stack):not(#x#y){border-radius:var(--page-card-radius)}
:host main.kitchen-shopping-page>.shopping-quick:not(#x#y):not([data-editing]){border-radius:var(--page-card-radius)}
/* Results of the audit for 0.93.0-beta.7: even gaps, nothing glued together, controls of a row on one line. */
:host main .metrics.three:not(.shopping-counts):not(#x#y){gap:8px}
:host main>.segmented:not(#x#y){margin-bottom:12px;border-radius:999px}
:host main .project-grid:not(#x#y){margin-bottom:12px}
:host main .project-grid>.project-card:not(#x#y),:host main .people-settings>.person-editor-card:not(#x#y){margin:0}
:host main .organization-view>.org-grid:not(#x#y){margin-top:0}
:host main .vehicles-view>.studio-toolbar[hidden]:not(#x#y){display:none!important}
:host main .vehicles-view>.pageintro:not(#x#y){margin-bottom:0}
:host main .person-editor-card .member-avatar-controls:not(#x#y),:host main .person-editor-card .allocation-fields:not(#x#y){margin-top:0}
:host main .person-editor-card label+small:not(#x#y),:host main .shopping-budget>button+small:not(#x#y){display:block;margin-top:6px}
:host main :is(.challenge-goal,.stat-person)>progress+small:not(#x#y){display:block;margin-top:6px}
:host main .smart-stock-review:not([open])>summary:not(#x#y){margin-bottom:0}
:host main .bank-setup>summary:not(#x#y){display:flex;align-items:center;gap:6px}
:host main>.progress-detail:not(#x#y){margin:0 0 12px;padding:0 16px;border:1px solid var(--line);background:var(--surface)}
:host main .experience-next .workspace-row-copy>small:not(#x#y){max-width:none}
:host .today-meal-card>.today-meal-copy>.person-stack:not(#x#y){margin-bottom:8px}
/* Calendar switcher: the filter is the last field next to Week, Month and List. Its panel opens below. */
:host main .calendar .calendar-view-toolbar:has(>.calendar-event-filter):not(#x#y#z){--strip:min(100%,calc(var(--fields,4)*124px));--field:calc((var(--strip) - 8px)/var(--fields,4));display:block!important;position:relative}
:host main .calendar .calendar-view-toolbar:has(>.calendar-event-filter)>.calendar-event-views:not(#x#y#z){box-sizing:border-box;width:var(--strip);height:52px;padding-inline-end:calc(var(--field) + 4px)!important;flex-wrap:nowrap!important}
:host main .calendar .calendar-view-toolbar:has(>.calendar-event-filter)>.calendar-event-views>button:not(#x#y#z){flex:1 1 0!important;padding-inline:4px!important;white-space:nowrap}
:host main .calendar .calendar-view-toolbar>.calendar-event-filter:not(#x#y#z){position:static;width:auto;margin:0!important;padding:0!important}
:host main .calendar .calendar-view-toolbar>.calendar-event-filter[open]:not(#x#y#z){margin-top:12px!important}
:host main .calendar .calendar-view-toolbar>.calendar-event-filter>summary:not(#x#y#z){position:absolute;top:4px;left:calc(var(--strip) - var(--field) - 4px);box-sizing:border-box;width:var(--field);height:44px;min-height:44px!important;display:flex;align-items:center;justify-content:center;gap:6px;padding:0 4px!important;border-radius:12px!important;background:transparent;color:var(--muted);font-size:var(--fs-label,13px);font-weight:600;white-space:nowrap}
:host main .calendar .calendar-view-toolbar>.calendar-event-filter>summary:not(#x#y#z)::after{content:none!important;display:none!important}
:host main .calendar .calendar-view-toolbar>.calendar-event-filter[open]>summary:not(#x#y#z){background:var(--surface);color:var(--ink);box-shadow:0 1px 2px color-mix(in srgb,var(--ink) 12%,transparent)}
:host main .calendar .calendar-event-filter>summary svg{flex:none;width:20px;height:20px}
:host main .calendar .calendar-event-filter>summary .calendar-filter-count{display:grid;place-items:center;min-width:18px;height:18px;padding:0 4px;box-sizing:border-box;border-radius:999px;background:var(--accent);color:var(--onaccent,#fff);font-size:12px;line-height:1}
@media(max-width:760px){
 :host main .calendar .calendar-view-toolbar:has(>.calendar-event-filter):not(#x#y#z){--strip:100%}
 :host main .calendar .calendar-view-toolbar:has(>.calendar-event-filter)>.calendar-event-views:not(#x#y#z){height:56px}
 :host main .calendar .calendar-view-toolbar>.calendar-event-filter>summary:not(#x#y#z){height:48px;min-height:48px!important;flex-direction:column;gap:3px;font-size:12px;line-height:1.15}
 :host main .calendar .calendar-event-filter>summary .calendar-filter-count{position:absolute;top:2px;inset-inline-end:calc(50% - 24px)}
}
/* Cooking mode: the step, then the ingredients. Everything else waits closed below. */
:host main.workspace-main:has(>.cook-mode)>.recipe-toolbar:not(#x#y){display:flex;align-items:center;justify-content:space-between;margin:0 0 12px;padding:0;border:0;background:none;box-shadow:none}
:host main .cook-toolbar small{color:var(--muted);font-size:var(--fs-label,13px);font-weight:600}
:host main .cook-mode:not(#x#y){display:grid;grid-template-columns:minmax(0,1fr);gap:12px;align-items:start}
:host main .cook-mode>section:not(#x#y),:host main .cook-mode>details:not(#x#y){margin:0;padding:16px;border:1px solid var(--line);border-radius:var(--radius-card,16px);background:var(--surface);box-shadow:none}
:host main .cook-main:not(#x#y){display:grid;gap:12px}
:host main .cook-main>*:not(#x#y#z){margin:0}
:host main .cook-main h2:not(#x#y){font-size:var(--fs-title,18px);line-height:1.3;text-wrap:balance}
:host main .cook-progress{display:flex;align-items:center;gap:12px}
:host main .cook-progress progress{flex:1;min-width:0}
:host main .cook-progress strong{font-size:var(--fs-label,13px);color:var(--muted);font-variant-numeric:tabular-nums}
:host main .cook-main .cook-step:not(#x#y){font-size:clamp(20px,5.2vw,28px);line-height:1.5;color:var(--ink);white-space:pre-wrap;overflow-wrap:anywhere}
:host main .cook-navigation:not(#x#y){display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;padding-top:4px}
:host main .cook-navigation button:not(#x#y){width:100%;min-height:52px;margin:0}
:host main .cook-main .cook-done:not(#x#y){width:100%;min-height:44px;border-radius:999px}
:host main .cook-main{scroll-margin-top:136px}
:host main .cook-suggestions{display:flex;flex-wrap:wrap;gap:8px}
:host main .cook-suggestions button:not(#x){min-height:44px;margin:0}
:host main .cook-extra:not([open]):not(#x#y){padding-block:0}
:host main .cook-extra>summary:not(#x#y){display:flex;align-items:center;gap:8px;min-height:48px;cursor:pointer;font-weight:600;color:var(--ink)}
:host main .cook-extra[open]>summary:not(#x#y){margin-top:-12px}
:host main .cook-extra>*+*:not(summary):not(#x#y){margin-top:12px}
:host main .cook-more>section:not(#x#y){padding:12px 0 0;border:0;border-top:1px solid var(--line);border-radius:0;background:none;box-shadow:none}
:host main .kitchen-voice{display:grid;justify-items:start;gap:6px}
:host main .experience-cook-timer .experience-quick:not(#x#y){display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;margin:0}
:host main .experience-cook-timer .experience-quick>select:not(#x#y){flex:0 1 120px;width:auto;min-height:44px;margin:0}
:host main .experience-cook-timer button:not(#x#y){border-radius:999px}
:host main .experience-cook-timer .experience-quick>button:not(#x#y){flex:1 1 140px;margin:0;overflow-wrap:normal}
:host main .experience-cook-timer [hidden]:not(#x#y){display:none!important}
:host main .experience-timer-number:not(#x){font-size:24px;line-height:1;font-variant-numeric:tabular-nums}
@media(max-width:760px){
 /* Cooking needs the whole screen. The way back is the button at the top. */
 :host([data-cooking]) .mobile-dock:not(#x#y){display:none!important}
 :host main .cook-main>.cook-navigation:not(#x#y#z){position:sticky;bottom:0;z-index:2;margin:0 -16px;padding:8px 16px calc(8px + var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px)));background:var(--surface)}
}
@media(min-width:900px){
 :host main .cook-mode:not(#x#y){grid-template-columns:minmax(0,1.6fr) minmax(280px,1fr)}
 :host main .cook-mode>.cook-ingredients:not(#x#y){grid-column:2;grid-row:1/span 4}
 :host main .cook-mode>:not(.cook-ingredients):not(#x#y){grid-column:1}
}
/* Plus and minus stay in the middle of their circle, whatever padding other buttons have. */
:host main .portion-controls button:not(#x#y#z){display:grid;place-items:center;box-sizing:border-box;width:44px;min-width:44px;height:44px;min-height:44px;margin:0;padding:0!important;line-height:0}
:host main .portion-original{display:grid;gap:6px;padding-top:12px;border-top:1px solid var(--line);font-weight:600;font-size:var(--fs-label,13px)}
:host main .portion-original select{width:100%;min-height:44px}
/* Page head: the dots stand next to the gear. */
:host main .pageintro>.page-more:not(#x#y#z){order:2;align-self:center;margin:0}
:host main .pageintro:not(.calendar-pageintro)>.page-more~.page-studio-actions:not(#x#y#z),:host main .pageintro:not(.calendar-pageintro):has(>.page-more)>.page-studio-actions:not(#x#y#z){order:3}
/* A single page action on phones: a round button in the title line instead of a lonely second row. */
:host main .page-action-icon{display:none}
/* Smallest phones: title, plus, dots and gear share one line. The title gives way, no button ends up alone below. */
@media(max-width:380px){
 :host main .pageintro:has(>.page-actions.page-single):not(#x#y#z){flex-wrap:nowrap;gap:6px}
 :host main .pageintro:has(>.page-actions.page-single)>div:first-child:not(#x#y#z){flex:1 1 0;min-width:0}
 :host main .pageintro:has(>.page-actions.page-single) h2:not(#x#y#z){font-size:clamp(17px,6.3vw,24px);overflow-wrap:anywhere;hyphens:auto}
}
@media(max-width:760px){
 :host main .pageintro:has(>.page-more)>.page-actions:not(#x#y#z){order:4}
 :host main .pageintro[data-long-title]:has(>.page-actions.page-single) h2:not(#x#y#z#w){font-size:clamp(15px,5.3vw,22px)}
 :host main .pageintro>.page-actions.page-single:not(#x#y#z){order:1;flex:0 0 auto;align-self:center}
 :host main .page-single:not(.page-labelled) button:not(#x#y#z#w){display:grid;place-items:center;width:44px!important;min-width:44px;height:44px;padding:0!important;border-radius:999px!important}
 :host main .page-single:not(.page-labelled) .page-action-icon{display:block;width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
 :host main .page-single:not(.page-labelled) .page-action-icon+.page-action-label{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
}
/* Section switcher of the settings: a floating list like every other menu, the current section with a tick. */
:host .r5-settings-switcher:not(#x){position:relative}
:host .r5-settings-switcher>summary:not(#x#y){min-height:52px;padding:0 16px;border:1px solid var(--btn-line);border-radius:14px;background:var(--surface);font-size:var(--fs-body,15px);font-weight:600}
:host .r5-settings-switcher[open]>summary:not(#x#y){border-color:var(--accent);box-shadow:0 0 0 1px var(--accent)}
:host .r5-settings-switcher>.r5-settings-choices:not(#x#y#z){position:absolute;inset-inline:0;top:calc(100% + 6px);z-index:40;display:grid;gap:0;margin:0;padding:6px;border:1px solid var(--line);border-radius:16px;background:var(--surface);box-shadow:0 12px 32px rgba(0,0,0,.16)}
:host .r5-settings-switcher:not([open])>.r5-settings-choices:not(#x#y#z){display:none}
:host .r5-settings-choices>button:not(#x#y#z#w){display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;min-height:48px;margin:0;padding:8px 12px!important;border:0!important;border-radius:10px!important;background:transparent!important;box-shadow:none!important;color:var(--ink)!important;font-size:var(--fs-body,15px);font-weight:500;text-align:start}
:host .r5-settings-choices>button:not(#x#y#z#w):hover{background:var(--tonal)!important}
:host .r5-settings-choices>button[aria-pressed=true]:not(#x#y#z#w){background:var(--accent-soft)!important;font-weight:600}
:host .r5-settings-choices>button[aria-pressed=true]:not(#x#y#z#w)::after{content:'';flex:none;width:6px;height:11px;margin:-3px 4px 0 0;border:solid var(--accent);border-width:0 2px 2px 0;transform:rotate(45deg)}
:host main .settings-category:not(#x#y){font-size:var(--fs-label,13px);font-weight:600;letter-spacing:normal;text-transform:none;color:var(--muted)}
:host main .vehicles-view>.vehicle-switch:not(#x#y){margin:0}
/* Four and more vehicles stay in one row that can be swiped, instead of a lonely name in a second row. */
@media(max-width:600px){:host main .vehicles-view>.vehicle-switch:not(#x#y):has(>:nth-child(4)){flex-wrap:nowrap;overflow-x:auto;overscroll-behavior-x:contain;scrollbar-width:none}:host main .vehicles-view>.vehicle-switch:not(#x#y):has(>:nth-child(4))>button:not(#x#y#z){flex:0 0 auto}}
/* Folded rows of a page share one type size, weight and distance to the arrow. */
:host main>.points-help:not(#x#y#z),:host main>.progress-detail:not(#x#y#z),:host main>.experience-disclosure:not(#x#y#z){padding-block:0;padding-inline:16px}
:host main>.points-help[open]:not(#x#y#z),:host main>.progress-detail[open]:not(#x#y#z),:host main>.experience-disclosure[open]:not(#x#y#z){padding-bottom:16px}
:host main>:is(.points-help,.progress-detail,.experience-disclosure)>summary:not(#x#y#z){display:flex;align-items:center;gap:10px;min-height:52px;padding:0;margin:0;font-size:var(--fs-body,15px);line-height:1.35;font-weight:600;letter-spacing:normal;color:var(--ink)}
:host main>:is(.points-help,.progress-detail,.experience-disclosure)>summary:not(#x#y#z)::before{margin:0}
:host main .page-more>summary:not(#x#y#z#w){border:1px solid var(--btn-line)!important;background-color:var(--surface)!important}
/* Settings: areas first, their groups inside. The same row opens a task under Scheduling. */
:host main [data-settings-hierarchy]>.settings-area:not(#x#y),:host main [data-settings-hierarchy]>.local-appearance:not(#x#y){margin:0 0 8px;min-width:0;border:1px solid var(--line);border-radius:16px;background:var(--surface);overflow:visible}
:host main :is(.settings-area,[data-settings-hierarchy]>.local-appearance)>summary:not(#x#y#z){display:flex;align-items:center;gap:10px;min-height:64px;box-sizing:border-box;padding:10px 16px;margin:0;border-radius:16px;background:transparent}
:host main .settings-area[open]>summary:not(#x#y#z){border-radius:16px 16px 0 0}
:host main .settings-area>summary>span:not(#x#y){display:grid;gap:2px;min-width:0;font-size:16px;font-weight:650;line-height:1.35;overflow-wrap:anywhere}
:host main .settings-area>summary>span>small:not(#x#y){font-size:13px;font-weight:400;color:var(--muted);line-height:1.4}
:host main .settings-area-body{display:grid;grid-template-columns:minmax(0,1fr);gap:0;padding:0 0 8px}
:host main .settings-area-body>.settings-group:not(#x#y#z){margin:0;min-width:0;border:0;border-top:1px solid var(--line);border-radius:0;background:transparent}
:host main .settings-area-body>.settings-group>summary:not(#x#y#z){padding-inline:16px;border-radius:0}
:host main .settings-area,:host main .planning-task{scroll-margin-top:76px}
:host main .catalog-note:not(#x#y){margin:-4px 0 12px;font-size:13px;color:var(--muted)}
:host main .planning-list{display:grid;grid-template-columns:minmax(0,1fr);gap:8px}
:host main .planning-list>.planning-task:not(#x){margin:0;min-width:0}
:host main .planning-task>summary>span:not(#x#y){overflow-wrap:anywhere}
:host main .planning-task>.settings-content:not(#x#y){display:grid;grid-template-columns:minmax(0,1fr);gap:14px}
:host main .planning-task>.settings-content>:not(#x#y){margin:0;min-width:0}
:host .row-more-list>button[aria-pressed=true]:not(#x#y#z#w)::after{content:'';flex:none;width:6px;height:11px;margin:-3px 4px 0 auto;border:solid var(--accent);border-width:0 2px 2px 0;transform:rotate(45deg)}
/* File buttons look like every other button. The file name appears once there is one. */
:host .localized-file-control:not(#x){display:grid;gap:6px;margin:0}
:host .localized-file-control .localized-file-trigger:not(#x){justify-content:center;box-sizing:border-box;width:100%;min-height:44px;padding:8px 18px;border:1px solid var(--btn-line,var(--line));border-radius:999px;background:var(--surface);font-size:var(--fs-body);font-weight:600;text-align:center;overflow-wrap:anywhere}
:host .localized-file-control .localized-file-trigger:not(#x):hover{background:var(--soft)}
:host .localized-file-control:not([data-chosen])>.localized-file-name{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
:host .localized-file-control>.localized-file-name{text-align:center;font-size:var(--fs-label,13px)}
/* The import window keeps clear of the status bar and the home indicator. */
:host dialog.experience-import-dialog:not(#x){inset-block:calc(12px + var(--safe-area-inset-top,env(safe-area-inset-top,0px))) calc(12px + var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px)));margin:auto;max-height:calc(100dvh - 24px - var(--safe-area-inset-top,env(safe-area-inset-top,0px)) - var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px)));overscroll-behavior:contain}
:host dialog.experience-import-dialog>.head{padding:12px 16px;margin:0;align-items:center}
:host dialog.experience-import-dialog>.head h2:focus{outline:none}
:host dialog.experience-import-dialog .experience-import-body{padding:0 16px}
:host dialog.experience-import-dialog .recipe-import-option:not(#x){display:grid;gap:8px;margin:0;padding:16px 0}
:host dialog.experience-import-dialog .recipe-import-option:first-child:not(#x){border-top:0}
:host dialog.experience-import-dialog .recipe-import-option>button:not(#x),:host dialog.experience-import-dialog .recipe-import-option>label:not(#x){margin:0;width:100%;max-width:100%}
:host dialog.experience-import-dialog .recipe-import-option>.import-options:not(#x){display:flex;align-items:center;gap:12px;min-height:44px;padding:0}
:host dialog.experience-import-dialog .recipe-import-option>small:empty{display:none}
:host main .task:has(>.task-overdue)>.draghandle:not(#x#y),:host main .task:has(>.task-overdue)>.claim-button:not(#x#y){align-self:center}
/* A name in the evaluation gets the whole line on phones, the numbers follow below it. */
@media(max-width:480px){
 :host main .insight-people .insight-row:not(#x#y){grid-template-columns:minmax(0,1fr);gap:4px}
 :host main .insight-people .insight-row>small:not(#x#y),:host main .insight-people .insight-row>progress:not(#x#y){grid-column:auto;grid-row:auto;text-align:start}
}
/* Rows with buttons on phones: the text keeps the full width, the buttons follow on the right. */
@media(max-width:600px){
 :host main .task:has(>.task-overdue,>.claim-button):not(#x#y){flex-wrap:wrap;justify-content:flex-end;row-gap:8px}
 :host main .task:has(>.task-overdue,>.claim-button)>.taskcheck:not(#x#y){flex:1 1 calc(100% - 60px)}
 :host main .task:has(>.task-overdue)>.task-overdue:not(#x#y){order:2}
 :host main .task>.claim-button:not(#x#y){order:3}
}
:host main .calendar .calendar-view-toolbar .calendar-event-views>button .calendar-label-short:not(#x#y){font-size:12px!important}
/* On the tinted card of today, events and meals stand on a plain surface. */
:host main .week-grid>.current-day .calendar-event:not(#x),:host main .week-grid>.current-day .agenda-meal:not(#x){background:var(--surface)}
@media(min-width:601px){
 :host main .day-card .task>.draghandle:not(#x#y),:host main .day-card .task>.task-options:not(#x#y),:host main .day-card .task>.claim-button:not(#x#y){align-self:flex-start}
 :host main .day-card .task>.draghandle:not(#x#y){min-height:44px;display:inline-grid;place-items:center}
}
@media(max-width:430px){
 :host main .shopping-workflow-toolbar .experience-shopping-source>summary:not(#x#y){padding:0 2px}
 :host main .shopping-workflow-toolbar>.experience-shopping-mode:not(#x#y){padding-inline:12px}
}
/* Which area reminds where, what the dots mean, and the way to the rest of today. */
:host main .calendar-marks:not(#x#y){display:flex;flex-wrap:wrap;gap:2px 16px;margin:8px 0 0;font-size:13px;color:var(--muted)}
:host main .calendar-marks>span:not(#x#y){display:inline-flex;align-items:center;gap:6px}
:host main .org-ways:not(#x#y){display:grid;gap:0;margin:8px 0 0}
:host main .org-ways>div:not(#x#y){display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.4fr);gap:2px 16px;padding:10px 0;border-top:1px solid var(--line)}
:host main .org-ways dt:not(#x#y){font-weight:600;overflow-wrap:anywhere}
:host main .org-ways dd:not(#x#y){margin:0;color:var(--muted)}
@media(max-width:520px){:host main .org-ways>div:not(#x#y){grid-template-columns:minmax(0,1fr)}}
:host main .experience-today-tasks>.today-all:not(#x#y){justify-self:start;margin-top:8px}
`;

// Rewards that switch a device. The view for users & devices loads it on its own.
export const REWARD089_CSS=String.raw`:host .reward-device-fields{display:grid;gap:10px;min-width:0;grid-column:1/-1}
:host .reward-device-fields>small:not(#x#y){margin:0;color:var(--muted)}
:host .reward-running{display:grid;gap:8px;margin-block:12px}
:host .reward-running>div{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 16px;padding:12px 16px;border-radius:16px;background:var(--accent-soft);color:var(--ink)}
:host .reward-running>div>div{display:grid;gap:2px;min-width:0}
:host .reward-running small:not(#x#y){margin:0;color:inherit}
:host .reward-network{min-width:0}
:host .reward-network [hidden]:not(#x#y#z){display:none}
:host .reward-network>summary{min-height:44px;display:flex;align-items:center;cursor:pointer;font-weight:600}
:host .reward-network>label:not(#x#y),:host .reward-network>p:not(#x#y),:host .reward-network>small:not(#x#y){margin-block:0 10px}
:host .reward-network>small:not(#x#y){display:block;color:var(--muted)}
:host .reward-running>div>.reward-wifi{flex:1 1 100%;gap:12px;justify-items:start}
:host .reward-wifi p:not(#x#y){margin:0;color:inherit}
/* A QR code needs its white edge, also in dark mode. */
:host .reward-wifi-code{width:min(100%,240px);aspect-ratio:1;object-fit:contain;justify-self:center;background:#fff;border-radius:16px}
:host .reward-wifi dl{display:grid;gap:6px;margin:0;width:100%}
:host .reward-wifi dl>div{display:flex;flex-wrap:wrap;gap:2px 10px}
:host .reward-wifi dt{color:inherit;font-size:13px;line-height:24px;min-width:72px}
:host .reward-wifi dd{margin:0;font-weight:600;line-height:24px;overflow-wrap:anywhere;user-select:all;-webkit-user-select:all}
:host .reward-wifi-actions{display:flex;flex-wrap:wrap;gap:8px}`;
// The kitty, bookings, polls and the board. Also part of the child view and the wall display.
export const FLAT_CSS=String.raw`
:host main .flat-parts:not(#x#y){display:flex;width:100%;max-width:560px;box-sizing:border-box}
:host main .flat-parts>button:not(#x#y){flex:1 1 auto;min-width:0;margin:0;padding-inline:8px;white-space:normal;line-height:1.2}
:host main .flat-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(320px,100%),1fr));gap:16px;align-items:start;min-width:0}
:host main .flat-grid>*:not(#x#y){margin:0}
:host([data-look=new]) main .flat-grid{row-gap:0}
:host main .flat-view .person-face,:host main .care-card .person-face{margin:0}
:host main .flat-view .care-chips>button:not(#x#y){display:inline-flex;align-items:center;gap:8px}
:host main .flat-view .care-chips .flat-icon{width:22px;height:22px;background:none;color:inherit}
:host main .flat-view .care-chips .flat-icon svg{width:20px;height:20px}
:host main .flat-view textarea{width:100%;box-sizing:border-box}
/* One big line says who owes whom. */
:host main .flat-sum:not(#x#y){margin:0;font-size:clamp(22px,6vw,28px);font-weight:700;line-height:1.2;letter-spacing:-.01em;font-variant-numeric:tabular-nums}
:host main .care-card>.flat-sum:not(#x#y){margin:0 0 4px;font-size:19px}
:host main .flat-balance>.flat-sum:not(:last-child):not(#x#y){margin-bottom:8px}
:host main .flat-balance>.care-hint:not(#x#y){margin:8px 0 0}
:host main .flat-sum.is-plus:not(#x#y){color:var(--accent)}
:host main .flat-pair{display:inline-flex;align-items:center;flex-wrap:wrap;gap:8px;min-width:0}
:host main .flat-pair strong{font-size:15px;font-weight:600;overflow-wrap:anywhere}
:host main .flat-arrow{color:var(--muted)}
:host main .flat-money{font-size:16px;font-weight:700;font-variant-numeric:tabular-nums;white-space:nowrap}
:host main .flat-pay{flex:1 0 100%;display:flex;align-items:center;justify-content:space-between;gap:8px 12px;padding:8px 8px 8px 14px;border-radius:14px;background:var(--tonal,var(--soft));box-sizing:border-box}
:host main .flat-pay>span{min-width:0;overflow-wrap:anywhere;font-size:14px;user-select:all;-webkit-user-select:all}
:host main .flat-pay>button:not(#x#y){flex:none;margin:0}
:host main .flat-quick:not(#x#y){display:grid;gap:12px;margin:0;padding:0;border:0;background:none;box-shadow:none}
:host main .flat-quick>h2:not(#x#y#z){margin:0}
:host main .flat-quick .care-fields{grid-template-columns:minmax(110px,1fr) minmax(0,2fr)}
:host main .is-gone :is(strong,.flat-money){color:var(--muted);text-decoration:line-through;font-weight:500}
:host main .flat-rest:not(#x#y){margin:0;font-variant-numeric:tabular-nums}
:host main .flat-month{display:flex;align-items:center;justify-content:space-between;gap:8px;max-width:420px}
:host main .flat-month>h2:not(#x#y){margin:0;font-size:18px;text-align:center}
:host main .flat-month>button:not(#x#y){width:44px;min-width:44px;margin:0;padding:0;border-radius:999px;font-size:22px}
:host main .flat-numbers:not(#x#y){gap:16px}
:host main .flat-tiles{display:flex;flex-wrap:wrap;gap:12px 32px}
:host main .flat-tiles>div{display:grid;gap:2px}
:host main .flat-tiles small{color:var(--muted);font-size:13px}
:host main .flat-tiles strong{font-size:22px;font-weight:700;font-variant-numeric:tabular-nums}
:host main .flat-bars{display:grid;gap:10px;margin:0}
:host main .flat-bars>div{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 12px;font-size:14px}
:host main .flat-bars dt{overflow-wrap:anywhere}
:host main .flat-bars dd{margin:0;font-weight:600;font-variant-numeric:tabular-nums}
:host main .flat-bars i{grid-column:1/-1;height:6px;border-radius:999px;background:var(--accent)}
/* Bookings: the week as seven buttons, then one card per thing with the day as a bar. */
:host main .flat-days{display:grid;grid-template-columns:44px repeat(7,minmax(0,1fr)) 44px;gap:4px;max-width:640px}
:host main .flat-days>button:not(#x#y){position:relative;display:grid;justify-items:center;align-content:center;gap:2px;min-width:0;min-height:58px;margin:0;padding:6px 0 10px;border:1px solid transparent;border-radius:14px;background:none;color:var(--ink);box-shadow:none}
:host main .flat-days>.flat-step:not(#x#y){padding:0;font-size:22px;color:var(--muted)}
:host main .flat-days>button[aria-pressed=true]:not(#x#y){background:var(--accent-soft);border-color:var(--accent);color:var(--accent)}
:host main .flat-days small{font-size:12px;font-weight:500;color:var(--muted)}
:host main .flat-days [aria-pressed=true] small{color:inherit}
@media(max-width:360px){:host main .flat-days{grid-template-columns:32px repeat(7,minmax(0,1fr)) 32px;gap:0}:host main .flat-days small{font-size:11px;letter-spacing:-.02em;max-width:100%;overflow:hidden}}
:host main .flat-days strong{font-size:17px;font-weight:600;font-variant-numeric:tabular-nums}
:host main .flat-days .has-dot::after{content:"";position:absolute;bottom:5px;width:5px;height:5px;border-radius:50%;background:var(--accent)}
:host main .flat-place{display:flex;align-items:center;gap:12px;min-width:0}
:host main .flat-place .care-copy>h2:not(#x#y){margin:0;font-size:18px;line-height:1.25}
:host main .flat-place-card>.care-hint:not(#x#y){margin:8px 0 0}
:host main .flat-place-card>.care-footer{margin-top:12px}
:host main .flat-place-card>.caption:not(#x#y){margin:10px 0 0}
:host main .flat-icon{flex:none;display:grid;place-items:center;width:44px;height:44px;border-radius:14px;background:var(--accent-soft);color:var(--accent)}
:host main .flat-icon svg{width:24px;height:24px}
:host main .flat-now:not(#x#y){color:var(--accent);font-weight:600}
:host main .flat-now.is-busy:not(#x#y){color:var(--ink)}
:host main .flat-quickly{align-items:center;margin-top:12px;padding-top:12px;border-top:1px solid var(--line)}
:host main .flat-quickly>span{color:var(--muted);font-size:14px}
:host main .flat-quickly>[data-book-place]:not(#x#y){margin-inline-start:auto}
:host main .flat-strip{position:relative;height:14px;margin-top:14px;border-radius:999px;background:var(--tonal,var(--soft));overflow:hidden}
:host main .flat-strip>i{position:absolute;inset-block:0;border-radius:4px;background:color-mix(in srgb,var(--ink) 34%,transparent)}
:host main .flat-strip>i.is-mine{background:var(--accent)}
:host main .flat-strip>b{position:absolute;inset-block:0;width:2px;background:var(--danger)}
:host main .flat-scale{display:flex;justify-content:space-between;margin-top:4px;color:var(--muted);font-size:12px;font-variant-numeric:tabular-nums}
/* Trips: a countdown, the list with big boxes to tick, a face for everybody the thing is for. */
:host .trip-bar{height:8px;margin:8px 0 6px;border-radius:999px;background:var(--tonal,var(--soft));overflow:hidden}
:host .trip-bar>i{display:block;height:100%;border-radius:999px;background:var(--accent)}
:host .trip-check:not(#x#y){flex:1 1 180px;display:flex;align-items:center;gap:12px;min-width:0;min-height:44px;margin:0;padding:0;cursor:pointer;font-size:15px;font-weight:400;text-align:start}
:host .trip-check>input[type=checkbox]:not(#x#y){flex:none;width:22px;height:22px;min-width:22px;min-height:22px;margin:0;accent-color:var(--accent)}
:host .trip-name{min-width:0;overflow-wrap:anywhere;line-height:1.3}
:host .trip-name>small{display:block;color:var(--muted);font-size:13px}
:host .trip-check.is-done .trip-name{color:var(--muted);text-decoration:line-through}
:host .trip-check.is-done .trip-name>small{display:inline-block;margin-inline-start:6px;text-decoration:none}
:host main .trip-hero:not(#x#y){display:grid;grid-template-columns:minmax(0,1fr) auto;gap:16px 8px}
:host main .trip-hero>.trip-about,:host main .trip-hero>.trip-acts{grid-row:1}
:host main .trip-hero>.trip-acts:not(#x#y){grid-column:-2;align-self:start;margin:0}
:host main .trip-hero>.trip-progress{grid-column:1/-1;max-width:none}
:host main .trip-hero>*{min-width:0}
:host main .trip-about{display:grid;align-content:start;gap:14px;min-width:0}
:host main .trip-head{display:flex;align-items:flex-start;gap:14px;min-width:0}
:host main .trip-head>.trip-title{flex:1;display:grid;gap:4px;min-width:0;padding-top:2px}
:host main .trip-head h2:not(#x#y#z){margin:0;font-size:clamp(20px,5.4vw,24px);line-height:1.2;overflow-wrap:anywhere}
:host main .trip-head small{color:var(--muted);font-size:14px;line-height:1.4}
:host main .trip-days{flex:none;display:grid;justify-items:center;align-content:center;min-width:68px;min-height:68px;padding:6px 8px;box-sizing:border-box;border-radius:18px;background:var(--accent-soft);color:var(--ink);font-size:12px;font-weight:600;line-height:1.2;text-align:center}
:host main .trip-days>strong{font-size:26px;font-weight:750;line-height:1.1;letter-spacing:-.02em;font-variant-numeric:tabular-nums}
:host main .trip-days>strong.is-word{font-size:15px;letter-spacing:0}
:host main .trip-progress{display:grid;grid-template-columns:repeat(auto-fit,minmax(96px,1fr));gap:8px;max-width:720px}
:host main .trip-board{display:grid;grid-template-columns:minmax(0,1fr);gap:0;align-items:start;min-width:0}
:host main .trip-board>*{min-width:0}
:host main .trip-pack{display:grid;grid-template-columns:minmax(0,1fr);gap:0;align-content:start}
:host main .trip-pack>*{min-width:0}
:host main .trip-pack>:last-child:not(#x#y){margin-bottom:0!important}
:host main .trip-parts:not(#x#y){max-width:none;margin:0}
@media(min-width:1180px){:host main .trip-parts:not(#x#y){display:none}}
@media(max-width:1179px){:host main .trip-board>.is-other:not(#x#y){display:none}}
@container ah-workspace (min-width:900px){:host main .trip-hero:has(>.trip-progress):not(#x#y){grid-template-columns:minmax(0,1fr) minmax(0,1fr) auto;align-items:center;column-gap:16px}:host main .trip-hero>.trip-progress{grid-column:2;grid-row:1}}
@media(min-width:1180px){:host main .trip-board{grid-template-columns:minmax(0,1fr) minmax(0,1fr);grid-template-rows:repeat(5,auto) 1fr;gap:0 16px}:host main .trip-board>:not(.trip-pack){grid-column:1}:host main .trip-board>.trip-pack{grid-column:2;grid-row:1/-1}}
@media(min-width:1180px) and (max-width:1699px){:host main .trip-pack .trip-groups{columns:auto}:host main .trip-pack .trip-groups.is-plain .trip-group{display:block}}
:host main .care-section.trip-course:not(#x#y),:host main .care-section.trip-pay:not(#x#y),:host main .care-section.trip-purse:not(#x#y){gap:12px}
:host main :is(.trip-pay,.trip-purse)>.care-row:not(#x#y){margin:0}
:host main .trip-card-head{margin-top:-6px!important;display:flex;align-items:center;gap:4px 12px;min-width:0}
:host main .trip-card-head>h2:not(#x#y){flex:1;margin:0;min-width:0}
:host main .trip-way{display:grid;grid-template-columns:minmax(0,1fr);margin:0;padding:0;list-style:none}
:host main .trip-way>li{display:grid;grid-template-columns:58px 20px minmax(0,1fr);gap:0 10px;margin:0;min-width:0}
:host main .trip-clock{display:grid;align-content:start;justify-items:end;gap:1px;padding-top:1px;text-align:end}
:host main .trip-clock>strong{font-size:17px;font-weight:700;line-height:1.3;font-variant-numeric:tabular-nums}
:host main .trip-clock>small{color:var(--muted);font-size:12px;line-height:1.3;font-variant-numeric:tabular-nums}
:host main .trip-dot,:host main .trip-line{position:relative;display:block;height:100%}
:host main .trip-dot::before,:host main .trip-line::before{content:"";position:absolute;inset-block:0;left:9px;width:2px;background:color-mix(in srgb,var(--accent) 35%,transparent)}
:host main .trip-way>li:first-child>.trip-dot::before{top:12px}
:host main .trip-way>li:last-child>.trip-dot::before{bottom:auto;height:12px}
:host main .trip-line::before{width:0;border-left:2px dotted color-mix(in srgb,var(--accent) 60%,transparent);background:none}
:host main .trip-dot::after{content:"";position:absolute;left:3px;top:5px;width:14px;height:14px;box-sizing:border-box;border:3px solid var(--accent);border-radius:50%;background:var(--surface)}
:host main .trip-point.is-place>.trip-dot::after{background:var(--accent)}
:host main .trip-point-body,:host main .trip-leg-body{display:grid;grid-template-columns:minmax(0,1fr);gap:10px;min-width:0}
:host main .trip-point-body{padding-bottom:14px}
:host main .trip-way>li:last-child>.trip-point-body{padding-bottom:0}
:host main .trip-point-body>strong{font-size:16px;font-weight:650;line-height:1.5}
:host main .trip-point-body>small{margin-top:-10px;color:var(--muted);font-size:13px}
:host main .trip-leg-body{padding:2px 0 18px;gap:8px}
:host main .trip-leg-body>*{margin:0}
:host main .trip-leg-body>small{margin-top:-6px;color:var(--muted);font-size:13px;line-height:1.4}
:host main .trip-leg-main{display:flex;flex-wrap:wrap;gap:0 10px;font-size:15px;line-height:1.5}
:host main .trip-leg-main>strong{font-weight:650}
:host main .trip-leg.is-busy{opacity:.6}
:host main .trip-leave{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px}
:host main .trip-leave>small{color:var(--muted);font-size:13px}
:host main .trip-leave>button:not(#x#y){margin:0}
:host main .trip-ask-drive{display:grid;gap:10px;padding:14px;border-radius:14px;background:var(--tonal,var(--soft))}
:host main .trip-ask-drive>*{margin:0}
:host main .trip-leg .trip-routes{max-width:560px}
:host main .trip-place-head{display:flex;align-items:flex-start;gap:8px;min-width:0}
:host main .trip-place-title{flex:1;display:grid;gap:1px;min-width:0}
:host main .trip-place-title>strong{font-size:17px;font-weight:650;line-height:1.35;overflow-wrap:anywhere}
:host main .trip-place-title>small{color:var(--muted);font-size:13px;font-weight:400;line-height:1.4}
:host main .trip-place-head>:not(.trip-place-title):not(.trip-unfold):not(#x#y){margin-block:-10px 0}
:host main .trip-unfold:not(#x#y){flex:1;display:flex;align-items:flex-start;gap:8px;min-width:0;min-height:44px;margin:-4px 0 0;padding:4px 0 0;border:0;border-radius:10px;background:none!important;color:var(--ink);text-align:start;box-shadow:none;white-space:normal}
:host main .trip-unfold:not(#x#y)::after{flex:none;margin:8px 4px 0 8px!important}
:host main .trip-place{display:flex;flex-wrap:wrap;gap:14px 20px;min-width:0}
:host main .trip-place>.trip-place-info{flex:1 1 230px;display:grid;align-content:start;gap:12px;min-width:0}
:host main .trip-place>.trip-map{flex:1 1 240px}
:host :is(main,dialog) .trip-map{position:relative;isolation:isolate;height:auto;min-height:190px;border-radius:16px;background:var(--tonal,var(--soft));overflow:hidden}
:host main .trip-rental{display:flex;align-items:flex-start;gap:8px;min-width:0;padding:10px 4px 10px 14px;border-radius:14px;background:var(--tonal,var(--soft))}
:host main .trip-rental>.care-copy{flex:1;display:grid;gap:2px;min-width:0}
:host main .trip-rental strong{font-size:15px;font-weight:650}
:host main .trip-rental small{color:var(--muted);font-size:13px;overflow-wrap:anywhere}
:host main .trip-rental a{justify-self:start;color:var(--accent);font-size:14px;font-weight:600;text-underline-offset:3px}
:host main .trip-adds{display:flex;flex-wrap:wrap;gap:0 24px;margin-top:4px;padding-top:4px;border-top:1px solid var(--line)}
:host main .trip-purse-sum>div{display:grid;align-content:space-between;gap:2px;min-width:0}
:host main .trip-purse-sum span{color:var(--muted);font-size:14px}
:host main .trip-purse-sum strong{font-size:22px;font-weight:750;letter-spacing:-.01em;font-variant-numeric:tabular-nums}
:host .trip-window .trip-invoice{display:grid;gap:8px;justify-items:start;min-width:0;padding:14px;border-radius:14px;background:var(--tonal,var(--soft))}
:host .trip-window .trip-invoice small{color:var(--muted);font-size:13px;line-height:1.4}
:host .trip-window .trip-invoice small.care-late{color:var(--danger,#a3372b)}
:host .trip-window .trip-invoice>button:not(#x#y#z){min-height:44px;margin:0}
:host .trip-window .trip-invoice-file{display:flex;align-items:center;gap:12px;width:100%;min-width:0}
:host .trip-window .trip-invoice-file>div{flex:1;display:grid;gap:2px;min-width:0}
:host .trip-window .trip-invoice-file strong{font-size:15px;font-weight:650;overflow-wrap:anywhere}
:host .trip-window .trip-invoice-file>button:not(#x#y#z){flex:none;min-height:44px;margin:0;padding:8px 14px!important;border:0!important;background:var(--surface)!important;color:var(--accent);font-size:14px;font-weight:600;box-shadow:none}
:host .trip-transfer dl{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:0 12px;align-items:center}
:host .trip-transfer dt{grid-column:1;color:var(--muted);font-size:13px}
:host .trip-transfer dd{grid-column:1;margin:0 0 12px;font-size:16px;font-weight:600;overflow-wrap:anywhere;font-variant-numeric:tabular-nums}
:host .trip-transfer dl>button:not(#x#y#z){grid-column:2;grid-row:span 2;min-height:44px;margin:0 0 12px;padding:8px 16px}
:host .trip-transfer .trip-code{display:grid;grid-template-columns:auto minmax(0,1fr);gap:16px;align-items:center;padding:12px;border-radius:14px;background:var(--tonal,var(--soft))}
:host .trip-transfer .trip-code[hidden]{display:none}
:host .trip-transfer .trip-code img{width:148px;height:148px;border-radius:8px;background:#fff}
:host .trip-transfer .trip-code small{color:var(--muted);font-size:14px;line-height:1.4}
:host .trip-transfer .care-hint{margin-top:0!important}
/* The name of the trip is the choice between all trips. */
:host main .trip-more{display:block}
:host main .trip-chooser:not(#x#y)::after{content:"";flex:none;width:8px;height:8px;margin:-5px 4px 0 0;border:solid var(--accent);border-width:0 2.5px 2.5px 0;transform:rotate(45deg)}
:host .trip-window .trip-picks{display:grid;gap:0;min-width:0}
:host .trip-window .trip-picks>h3:not(#x#y){margin:0 0 4px;font-size:14px;font-weight:600;color:var(--muted)}
:host .trip-window .trip-picks>*+*:not(h3+*){border-top:1px solid var(--line)}
:host .trip-window .trip-pick:not(#x#y#z){display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;min-height:56px;margin:0;padding:8px 0!important;border:0;border-radius:0!important;background:none!important;color:var(--ink);text-align:start;white-space:normal;box-shadow:none}
:host .trip-window .trip-pick-copy{display:grid;gap:2px;min-width:0}
:host .trip-window .trip-pick-copy>strong{font-size:16px;font-weight:600;overflow-wrap:anywhere}
:host .trip-window .trip-pick[aria-pressed=true] strong{color:var(--accent);font-weight:700}
:host .trip-window .trip-pick small,:host .trip-window .trip-pick-when{color:var(--muted);font-size:13px;font-weight:400}
:host .trip-window .trip-pick-when{flex:none;max-width:40%;text-align:end}
:host .trip-window .trip-picks>.care-row:not(#x#y){display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;margin:0;padding:10px 0}
:host .trip-window .trip-picks>.care-row>.care-copy{flex:1 1 180px;display:grid;gap:2px;min-width:0}
:host .trip-window .trip-picks>.care-row small{color:var(--muted);font-size:13px}
/* What it means at home, before anybody saves. */
:host main .trip-effect{display:grid;gap:6px;padding:14px 16px;border-radius:14px;background:var(--tonal,var(--soft));font-size:14px;line-height:1.45}
:host main .trip-effect>*:not(#x#y){margin:0}
:host main .trip-effect>ul{display:grid;gap:4px;padding-inline-start:18px}
:host main .trip-effect small{color:var(--muted);font-size:13px}
/* The key: where it is, and the code covered until somebody taps. */
:host main .trip-next .trip-routes{margin-top:8px}
:host main .trip-next .trip-entry{margin:8px 0 4px}
:host main .trip-entry{display:flex;flex-wrap:wrap;align-items:center;gap:2px 12px;min-width:0;max-width:420px;box-sizing:border-box;padding:10px 14px;border-radius:14px;background:var(--tonal,var(--soft))}
:host main .trip-entry-mark{flex:none;display:grid;color:var(--muted)}
:host main .trip-entry-mark svg{width:20px;height:20px}
:host main .trip-entry-copy{flex:1 1 130px;display:grid;gap:2px;min-width:0}
:host main .trip-entry-copy>strong{font-size:15px;font-weight:600;line-height:1.35;overflow-wrap:anywhere}
:host main .trip-entry-code{font-size:17px;font-weight:700;letter-spacing:.12em;line-height:1.4;overflow-wrap:anywhere;font-variant-numeric:tabular-nums}
/* Payments: the sum first, then one payment after the other with what is to do now. */
:host main .trip-pay-sums{display:flex;gap:12px 20px;min-width:0;padding-bottom:14px;border-bottom:1px solid var(--line)}
:host main .trip-pay-sums>div{flex:1 1 0;display:grid;align-content:end;gap:2px;min-width:0}
:host main .trip-pay-sums>div+div{padding-inline-start:20px;border-inline-start:1px solid var(--line)}
:host main .trip-pay-sums span{color:var(--muted);font-size:14px}
:host main .trip-pay-sums strong{font-size:18px;font-weight:700;letter-spacing:-.01em;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
:host main .trip-pay-sums>.is-open>strong{color:var(--accent);font-size:26px;line-height:1.15}
:host main .trip-pay-sums>.is-paid>strong{color:var(--success)}
@container (max-width:440px){:host main .trip-pay-sums{flex-wrap:wrap}:host main .trip-pay-sums>.is-open{flex-basis:100%}:host main .trip-pay-sums>.is-paid{padding-inline-start:0;border-inline-start:0}}
:host main .trip-pay{container-type:inline-size}
:host main .trip-held:not(#x#y){margin:0;color:var(--muted);font-size:14px}
:host main .trip-pay-row{display:grid;grid-template-columns:minmax(0,1fr);gap:2px;min-width:0;padding-block:4px 8px}
:host main .trip-pay-row+.trip-pay-row{padding-top:14px;border-top:1px solid var(--line)}
:host main .trip-pay-top{display:flex;align-items:center;gap:8px 10px;min-width:0;min-height:36px}
:host main .trip-pay-top>strong{flex:1;min-width:0;font-size:16px;font-weight:650;line-height:1.35;overflow-wrap:anywhere}
:host main .trip-pay-top>.flat-money{flex:none;font-size:16px;font-weight:700}
:host main .trip-pay-check{flex:none;display:grid;place-items:center;width:22px;height:22px;border-radius:999px;background:color-mix(in srgb,var(--success) 14%,transparent);color:var(--success)}
:host main .trip-pay-check svg{width:14px;height:14px;stroke-width:2.6}
:host main .trip-pay-info{color:var(--muted);font-size:14px;line-height:1.45;overflow-wrap:anywhere}
:host main .trip-pay-row.is-paid .trip-pay-info{padding-inline-start:32px}
:host main .trip-pay-acts{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;margin-top:10px}
:host main .trip-pay-acts>button:not(#x#y){flex:0 1 auto;margin:0}
:host main .trip-pay-files{display:flex;flex-wrap:wrap;gap:0 16px;min-width:0;margin-inline-start:auto}
@container (max-width:470px){:host main .trip-pay-acts>button:not(#x#y){flex:1 1 auto}:host main .trip-pay-files{flex:1 1 100%;margin-inline-start:0}}
:host :is(main,dialog) button:has(>svg.ah-menu-icon+span):not(#x#y){display:inline-flex;align-items:center;justify-content:center;gap:8px}
:host :is(main,dialog) button>svg.ah-menu-icon{flex:none;width:20px;height:20px}
:host main .trip-counts{display:flex;flex-wrap:wrap;gap:2px 14px}
:host main .trip-taker{display:inline-flex}
:host .trip-window .trip-invoice-mark{flex:none;display:grid;color:var(--muted)}
:host main .trip-purse-offer{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:0 16px;padding-top:10px;border-top:1px solid var(--line)}
:host main .trip-purse-offer>small{flex:1 1 200px;color:var(--muted);font-size:13px;line-height:1.4}
:host main .trip-purse-sum{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
:host main .trip-purse-sum>div{padding:10px 14px;border-radius:14px;background:var(--tonal,var(--soft))}
:host main .trip-owe{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;min-width:0;padding:10px 14px;border-radius:14px;background:var(--accent-soft)}
:host main .trip-owe>button:not(#x#y){margin:0}
:host main .trip-pair{flex:1 1 180px;display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px;min-width:0}
:host main .trip-party{display:inline-flex;align-items:center;gap:6px;min-width:0}
:host main .trip-party>.person-face:first-child{margin-inline-start:0}
:host .person-face.is-guest{background:var(--line);color:var(--ink)}
:host .trip-window .care-chips>button:not(#x#y#z){white-space:nowrap}
:host .trip-window .trip-guest-add{display:flex;gap:8px}
:host .trip-window .trip-guest-add>input:not(#x#y){flex:1}
:host .trip-window .trip-guest-add>button:not(#x#y){flex:none;margin:0}
:host .trip-window .trip-lookup,:host .trip-window .trip-hits{margin-top:-6px!important}
:host .trip-due{color:var(--warning-ink,var(--danger));font-weight:600}
:host main .trip-people{display:flex;align-items:center;gap:12px;min-width:0}
:host main .trip-people>.trip-faces-row{display:flex;flex-wrap:wrap;gap:6px;flex:0 1 auto;max-width:50%}
:host main .trip-people>.trip-tags{flex:1 1 0;min-width:0;color:var(--muted);font-size:14px;line-height:1.4;text-wrap:balance}
:host main .trip-tags>span{white-space:nowrap}
:host main .trip-about>.flat-text:not(#x#y){margin:0}
/* Where it goes: the map, the address and the way there belong together. */
:host :is(main,dialog) .trip-tiles{position:absolute;inset:0;overflow:hidden;cursor:grab;filter:saturate(.82) sepia(.07)}
:host :is(main,dialog) .trip-tiles:active{cursor:grabbing}
:host :is(main,dialog) .trip-tiles>img{position:absolute;left:0;top:0;width:256px;height:256px;max-width:none;margin:0;border-radius:0;user-select:none;-webkit-user-drag:none}
:host([data-theme=dark]) :is(main,dialog) .trip-tiles{filter:invert(.92) hue-rotate(180deg) saturate(.6) brightness(1.05)}
@media(prefers-color-scheme:dark){:host(:not([data-theme])) :is(main,dialog) .trip-tiles{filter:invert(.92) hue-rotate(180deg) saturate(.6) brightness(1.05)}}
:host :is(main,dialog) .trip-pin{position:absolute;left:-16px;top:-41px;width:32px;height:42px;pointer-events:none;filter:drop-shadow(0 3px 4px rgba(0,0,0,.35))}
:host :is(main,dialog) .trip-pin path{fill:var(--accent);stroke:var(--surface);stroke-width:2}
:host :is(main,dialog) .trip-pin circle{fill:var(--surface)}
:host :is(main,dialog) .trip-zoom{position:absolute;inset-block-start:8px;inset-inline-end:8px;display:grid;gap:1px;border-radius:12px;background:var(--line);overflow:hidden;box-shadow:0 1px 4px rgba(0,0,0,.18)}
:host :is(main,dialog) .trip-zoom>button:not(#x#y#z){display:grid;place-items:center;width:44px;min-width:44px;height:40px;min-height:40px;margin:0;padding:0;border:0!important;border-radius:0!important;background:var(--surface)!important;color:var(--ink);font-size:20px;font-weight:500;line-height:1;box-shadow:none}
:host :is(main,dialog) .trip-zoom>button:disabled{color:var(--muted)}
:host :is(main,dialog) .trip-credit{position:absolute;inset-block-end:0;inset-inline-end:0;padding:2px 8px;border-start-start-radius:8px;background:color-mix(in srgb,var(--surface) 86%,transparent);color:var(--ink);font-size:11px;line-height:1.5;text-decoration:none}
:host :is(main,dialog) .trip-map.is-none{display:grid;place-items:center;height:auto;min-height:96px;padding:52px 16px 12px;box-sizing:border-box}
:host :is(main,dialog) .trip-map.is-none .trip-pin{left:calc(50% - 16px);top:10px;transform:none!important}
:host :is(main,dialog) .trip-map.is-none p:not(#x#y){margin:0;color:var(--muted);font-size:13px;text-align:center}
:host main .trip-hours{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;max-width:420px}
:host main .trip-hour:not(#x#y){display:grid;justify-items:start;align-content:start;gap:2px;min-width:0;min-height:44px;margin:0;padding:10px 14px;border:0;border-radius:14px;background:var(--tonal,var(--soft))!important;color:var(--ink);font-weight:400;line-height:1.3;text-align:start;box-shadow:none;white-space:normal}
:host main button.trip-hour:not(#x#y):hover{background:var(--accent-soft)!important}
:host main .trip-hour>span,:host main .trip-hour>small{color:var(--muted);font-size:13px;font-weight:400}
:host main .trip-hour>strong{font-size:20px;font-weight:700;font-variant-numeric:tabular-nums}
:host main .trip-hour>strong.is-open{font-size:15px;font-weight:600;line-height:26px;color:var(--accent)}
:host main .trip-contact{display:grid;gap:4px;justify-items:start;min-width:0}
:host main .trip-quiet:not(#x#y){min-height:44px;margin:0;padding:8px 0;border:0;background:none!important;color:var(--accent);font-size:14px;font-weight:600;text-align:start;box-shadow:none}
:host main .trip-quiet:not(#x#y):hover{text-decoration:underline;text-underline-offset:3px}
:host main .trip-live{display:grid;gap:2px;padding:12px 14px;border-radius:14px;background:var(--tonal,var(--soft));font-size:15px;line-height:1.35}
:host main .trip-live>strong{font-weight:650}
:host main .trip-live>small,:host main .trip-source:not(#x#y){color:var(--muted);font-size:13px}
:host main .trip-source:not(#x#y){margin:-6px 0 0}
:host dialog.app-dialog.trip-window{width:min(560px,calc(100vw - 24px));box-sizing:border-box;padding:24px}
:host .trip-window>form{display:grid;grid-template-columns:minmax(0,1fr);gap:18px;min-width:0}
:host .trip-window>form>*:not(#x#y){margin:0;min-width:0}
:host .trip-window h2:not(#x#y){font-size:20px;line-height:1.25;outline:0}
:host .trip-window label:not(.checkline):not(#x#y){display:grid;grid-template-columns:minmax(0,1fr);gap:6px;margin:0;font-size:14px;font-weight:600}
:host .trip-window input:not([type=checkbox]):not(#x#y),:host .trip-window select:not(._):not(#x#y){box-sizing:border-box;width:100%;min-width:0;min-height:48px;margin:0}
:host .trip-window :is(label,.trip-ask)>small{color:var(--muted);font-size:13px;font-weight:400;line-height:1.4}
:host .trip-window .care-fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr));gap:16px;align-items:start}
:host .trip-window .trip-short{grid-template-columns:repeat(auto-fit,minmax(min(100%,144px),1fr))}
:host .trip-window-head{display:flex;align-items:center;justify-content:space-between;gap:12px}
:host .trip-window-head>button:not(#x#y#z){display:grid;place-items:center;flex:none;width:44px;min-width:44px;height:44px;min-height:44px;margin:-8px -10px -8px 0;padding:0;border:0!important;border-radius:999px!important;background:none!important;color:var(--muted);font-size:24px;font-weight:400;line-height:1;box-shadow:none}
:host .trip-window .care-chips{display:flex;flex-wrap:wrap;gap:8px}
:host .trip-window .care-chips>button:not(#x#y#z){display:inline-flex;align-items:center;gap:8px;flex:none;min-height:44px;margin:0;padding:6px 14px;border:1px solid transparent!important;border-radius:999px!important;background:var(--tonal,var(--soft))!important;color:var(--ink);font-size:14px;font-weight:500;box-shadow:none}
@media(max-width:380px){:host .trip-window .care-chips{gap:6px}:host .trip-window .care-chips>button:not(#x#y#z){padding-inline:10px}}
:host .trip-window .care-chips>button:has(.person-face):not(#x#y#z){padding-inline-start:8px}
:host .trip-window .care-chips>button[aria-pressed=true]:not(#x#y#z){border-color:var(--accent)!important;background:var(--accent-soft)!important;font-weight:600}
@media(max-width:560px){:host .trip-window .trip-ideas:not(#x#y){flex-wrap:nowrap;overflow-x:auto;margin-inline:-16px!important;padding:2px 16px;scrollbar-width:none}}
:host .trip-window .trip-ideas{margin-top:-8px!important}
:host .trip-window .trip-ideas[hidden]{display:none}
:host .trip-ask{display:grid;gap:6px;min-width:0}
:host .trip-ask-name{font-size:14px;font-weight:600}
:host .trip-amount{display:grid;grid-template-columns:48px minmax(40px,1fr) 48px;align-items:center;max-width:200px;min-height:48px;box-sizing:border-box;border:1px solid var(--line);border-radius:14px;overflow:hidden}
:host .trip-amount>button:not(#x#y#z){width:48px;min-width:48px;height:46px;min-height:46px;margin:0;padding:0;border:0!important;border-radius:0!important;background:var(--tonal,var(--soft))!important;color:var(--ink);font-size:20px;font-weight:500;line-height:1;box-shadow:none}
:host .trip-amount>button:disabled{color:var(--muted)}
:host .trip-amount>output{font-size:17px;font-weight:650;text-align:center;font-variant-numeric:tabular-nums}
:host .trip-window .trip-lookup>.care-hint{margin:0!important}
:host .trip-window .care-hint{margin-top:-10px!important;color:var(--muted);font-size:13px;line-height:1.4}
:host .trip-window .trip-window-note{color:var(--accent);font-size:14px;font-weight:600}
:host .trip-window .trip-window-note:empty{display:none}
:host .trip-window .dialog-actions{position:sticky;bottom:-24px;z-index:1;display:flex;gap:8px;justify-content:flex-end;margin:0 -24px -24px!important;padding:12px 24px 24px;background:var(--surface)}
:host .trip-window .dialog-actions>button:not(#x#y){flex:0 1 auto;margin:0}
@media(max-width:560px){:host dialog.app-dialog.trip-window{padding:20px 16px}:host .trip-window .dialog-actions{bottom:-20px;margin:0 -16px -20px!important;padding:12px 16px 20px}:host .trip-window .dialog-actions>button:not(#x#y){flex:1 1 0;padding-inline:10px}}
:host main .trip-tools{display:flex;flex-wrap:wrap-reverse;align-items:center;gap:12px 16px;min-width:0}
:host main .trip-tools>.care-chips{flex:1 1 260px;margin:0}
:host main .trip-tools>button:not(#x#y){flex:none;margin:0 0 0 auto}
@media(max-width:600px){:host main .trip-tools>button:not(#x#y){flex:1 1 100%;margin:0}}
:host main .trip-address{display:grid;gap:2px;min-width:0}
:host main .trip-address span{overflow-wrap:anywhere;user-select:text;-webkit-user-select:text}
:host main .trip-address small{color:var(--muted);font-size:13px}
:host main .trip-routes{display:flex;flex-wrap:wrap;gap:8px}
:host .trip-route:not(#x#y){flex:1 1 auto;display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:44px;padding:8px 10px;white-space:nowrap;box-sizing:border-box;border-radius:12px;background:var(--tonal,var(--soft));color:var(--ink);font-size:14px;font-weight:600;line-height:1.2;text-align:center;text-decoration:none}
:host .trip-route>svg{flex:none;width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2;stroke-linejoin:round}
@media(max-width:480px){:host .trip-route>svg{display:none}}
:host .trip-route:not(#x#y):hover{background:var(--accent-soft)}
:host .trip-route.is-main:not(#x#y){background:var(--accent);color:var(--onaccent,#fff)}
:host main .trip-routes{align-items:center;gap:4px 16px}
:host main .trip-routes>.trip-route.is-main:not(#x#y){flex:0 1 auto;padding-inline:20px}
:host .trip-route:not(#x#y):focus-visible{outline:2px solid var(--accent);outline-offset:2px}
:host main .trip-facts{display:grid;grid-template-columns:auto minmax(0,1fr);gap:6px 14px;margin:0;font-size:14px;line-height:1.45}
:host main .trip-facts dt{color:var(--muted)}
:host main .trip-facts dd{margin:0;min-width:0;overflow-wrap:anywhere;user-select:text;-webkit-user-select:text}
:host main .trip-facts a{color:var(--accent);font-weight:600;text-underline-offset:3px}
:host :is(main,dialog) .trip-hits{display:grid;gap:8px}
:host :is(main,dialog) .trip-hits>button:not(#x#y){display:grid!important;gap:2px;justify-items:start;width:100%;min-height:52px;margin:0;padding:8px 14px;border-radius:14px;text-align:start;white-space:normal}
:host :is(main,dialog) .trip-hits small{color:var(--muted);font-size:13px;font-weight:400}
:host :is(main,dialog) .trip-found:not(#x#y){margin:0;color:var(--accent);font-weight:600;font-size:14px}
:host :is(main,dialog) .trip-lookup{display:grid;gap:8px;justify-items:start;min-width:0}
:host :is(main,dialog) .trip-lookup>.trip-hits,:host :is(main,dialog) .trip-lookup>.trip-map{width:100%}
:host :is(main,dialog) .trip-lookup>.trip-map{max-width:640px}
/* Wide: everything to read on the left, the map beside it over the full height. */
@container ah-workspace (min-width:900px){
}
:host main .trip-weather{display:flex;gap:4px;overflow-x:auto;scrollbar-width:thin}
:host main .trip-weather>div{flex:1 0 52px;display:grid;justify-items:center;gap:2px;padding:6px 2px}
:host main .trip-weather small{color:var(--muted);font-size:13px}
:host main .trip-weather strong{font-size:18px;font-variant-numeric:tabular-nums}
:host main .trip-weather span{font-size:18px;line-height:1.2}
:host main .trip-fine:not(#x#y){margin:0;font-weight:600;color:var(--accent)}
:host main .trip-phases:not(#x#y){max-width:none}
:host main .trip-phases>button:not(#x#y){display:inline-flex;align-items:center;justify-content:center;gap:6px}
:host main .trip-phases small{min-width:20px;padding:1px 6px;border-radius:999px;background:color-mix(in srgb,var(--ink) 10%,transparent);color:inherit;font-size:12px;font-weight:600;line-height:18px;font-variant-numeric:tabular-nums;box-sizing:border-box}
:host main .trip-list{grid-template-columns:minmax(0,1fr)}
:host main .trip-group{break-inside:avoid;min-width:0}
/* Without headings the entries stand in two even columns. */
:host main .trip-groups.is-plain{columns:auto}
@media(min-width:1000px){:host main .trip-groups.is-plain .trip-group{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));column-gap:40px}:host main .trip-groups.is-plain .trip-row:nth-child(2):not(#x){border-top:0}}
:host main .trip-list>.trip-add:first-child:not(#x#y){margin-top:0}
@media(min-width:1000px){:host main .trip-groups{columns:2;column-gap:40px}}
@media(max-width:600px){:host main .trip-phases>button:not(#x#y){flex-direction:column;gap:2px;padding:6px 2px;min-height:56px}}
:host main .trip-group>h3:not(#x#y){margin:0 0 4px;padding-top:20px;font-size:14px;font-weight:600;color:var(--muted)}
:host main .trip-row{display:flex;align-items:center;gap:4px 8px;min-width:0;min-height:48px;flex-wrap:wrap}
:host main .trip-row+.trip-row{border-top:1px solid var(--line)}
:host main .trip-row>:is(details,.row-menu,button):last-child{margin-inline-start:auto}
:host main .trip-faces{display:flex;flex-wrap:wrap;margin-inline-start:auto}
:host main .trip-faces>.trip-face:not(#x#y){display:grid;place-items:center;width:44px;height:44px;min-width:44px;min-height:44px;margin:0;padding:0!important;border:0!important;border-radius:999px;background:none!important;box-shadow:none}
:host main .trip-face>.person-face{opacity:.55}
:host main .trip-face[aria-pressed=true]>.person-face{opacity:1;box-shadow:0 0 0 2px var(--surface),0 0 0 4px var(--accent)}
:host main .trip-add:not(#x#y){max-width:640px;display:flex;align-items:center;gap:8px;margin:12px 0 4px;padding:0;border:0;background:none;box-shadow:none}
:host main .trip-add>:is(input,.dictate-field):not(#x#y){flex:1 1 0;width:auto;min-width:0;margin:0}
:host main .trip-add>button:not(#x#y){flex:none;margin:0}
:host .wall-trip{display:grid;gap:2px;margin-bottom:6px}
:host .wall-trip>strong{font-size:1.25em;overflow-wrap:anywhere}
:host .wall-trip>small,:host .trip-more{color:var(--muted)}
:host main .child-trip,:host main .child-vitals{grid-template-columns:minmax(0,1fr)}
:host main .child-trip .trip-title{display:block;font-size:18px}
:host main .child-trip .trip-count:not(#x#y){margin:4px 0 8px;font-size:20px;font-weight:700}
:host main .child-trip .trip-check{font-size:17px}
:host main .trip-fold>summary:not(#x#y){min-height:44px;display:flex;align-items:center;font-weight:600;cursor:pointer}
:host main .flat-view .care-editor label>small{font-weight:400}
/* Health readings: the level always has a sign and a word, the colour only helps. */
:host .vital-level{display:inline-flex;align-items:center;gap:6px;width:fit-content;color:var(--ink);font-size:13px;font-weight:600;line-height:1.3}
:host .vital-level>i{flex:none;display:grid;place-items:center;width:18px;height:18px;border-radius:999px;background:var(--accent);color:var(--surface);font-size:11px;font-style:normal;font-weight:800;line-height:1}
:host .vital-level.is-near>i{background:color-mix(in srgb,var(--ink) 55%,var(--surface))}
:host .vital-level.is-warn>i{background:color-mix(in srgb,var(--gold,#9a5b00) 62%,var(--ink))}
:host .vital-level.is-bad>i{background:var(--danger)}
:host .vital-tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:16px 20px}
:host .vital-tile{display:grid;align-content:start;gap:2px;min-width:0}
:host .vital-tile>small{color:var(--muted);font-size:13px}
:host .vital-tile>strong{font-size:28px;font-weight:700;line-height:1.15;letter-spacing:-.01em;font-variant-numeric:tabular-nums}
:host .vital-tile>.vital-level{margin-top:4px}
:host main .vital-card{display:grid;gap:12px}
:host main .vital-card .care-row{padding:4px 0}
:host main .vital-quick:not(#x#y){display:grid;gap:12px;margin:0;padding:0;border:0;background:none;box-shadow:none}
:host main .vital-fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(132px,100%),1fr));gap:12px;align-items:end;width:100%;max-width:640px}
:host main .vital-fields>label:not(#x#y){display:grid;gap:6px;margin:0;min-width:0}
:host main .vital-input{position:relative;display:block}
:host main .vital-input>input:not(#x#y){width:100%;box-sizing:border-box;margin:0;padding-inline-end:64px;font-size:20px;font-weight:600;font-variant-numeric:tabular-nums}
:host main .vital-input>input::placeholder{font-weight:400;opacity:.6}
:host main .vital-input>small{position:absolute;inset-inline-end:12px;top:50%;transform:translateY(-50%);color:var(--muted);font-size:13px;font-weight:400;pointer-events:none}
:host main .vital-hint.is-bad:not(#x#y#z#q#w#e){background:var(--danger-soft)!important;border-color:var(--danger)}
:host main .vital-hint>h2:not(#x#y){font-size:20px;line-height:1.25}
:host main .vital-hint>.vital-was:not(#x#y){margin:4px 0 0;color:var(--ink);font-variant-numeric:tabular-nums}
:host main .vital-hint ol{margin:12px 0 0;padding-inline-start:22px;display:grid;gap:8px;font-size:16px;line-height:1.45}
:host main .vital-own{margin-top:12px;padding:12px 14px;border-radius:14px;background:var(--surface);border:1px solid var(--line)}
:host main .vital-own>p:not(#x#y#z){color:var(--ink);margin:4px 0 0;white-space:pre-line;font-size:16px}
:host main .vital-urgent:not(#x#y#z){color:var(--ink);margin:12px 0 0;font-weight:600;line-height:1.45}
:host main .vital-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:16px}
:host main .vital-actions>button:not(#x#y){margin:0}
:host main .care-section>.vital-quick:not(#x#y){margin-top:12px}
:host main .vital-quick,:host main .vitals-view .care-editor{grid-template-columns:minmax(0,1fr)}
:host main .vital-call:not(#x#y){display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:0 18px;border:1px solid var(--line);border-radius:var(--radius-control,12px);background:var(--surface);color:var(--ink);font-weight:600;text-decoration:none;box-sizing:border-box}
:host main .vital-call.is-sos:not(#x#y){border-color:var(--danger);background:var(--danger);color:var(--surface)}
:host main .vital-advice:not(#x#y){margin:12px 0 0;font-weight:600}
:host main .vital-alert:not(#x#y){display:grid;gap:2px;width:100%;margin:0;padding:12px 14px;border:1px solid var(--danger)!important;border-radius:14px;background:var(--danger-soft)!important;color:var(--ink)!important;text-align:start;white-space:normal}
:host main .vital-band{fill:var(--accent);opacity:.12}
:host main .vital-limit{stroke:var(--muted);stroke-width:1.5;stroke-dasharray:4 4}
:host main .vital-range{fill:var(--accent)}
:host main .vital-range.is-off{opacity:.35}
:host main .vital-mean{fill:var(--surface)}
:host main .vital-days:not(#x#y){max-width:460px}
:host main .vital-history>.caption:not(#x#y){margin:8px 0 0}
:host main .vital-steps{display:grid;gap:12px}
:host main .vital-plan-step:not(#x#y){margin:0;padding:12px 14px;border:1px solid var(--line);border-radius:16px}
:host main .vital-plan-step .care-more{display:grid;gap:12px}
:host main .vital-times{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:12px}
:host main .vital-times>span{display:inline-flex;align-items:center;gap:2px}
:host main .vital-times input:not(#x#y){width:136px;margin:0}
:host main .vital-tell{margin:8px 0 12px;padding:14px;border:2px solid var(--danger);border-radius:16px;background:var(--danger-soft)}
:host main .vital-tell>strong{font-size:20px;line-height:1.25}
:host main .vital-tell>p:not(#x#y){margin:6px 0 0;font-size:17px}
:host main .child-vitals .vital-tiles{margin:8px 0 12px}
/* Polls: every option is one button with its share of the votes behind it. */
:host .poll-card{min-width:0}
:host main .child-flat{--accent-soft:color-mix(in srgb,var(--accent) 12%,transparent)}
:host main .child-flat .poll-card+.poll-card{margin-top:20px}
:host main .settings-field:has(>[data-pref=household_type])>small:not(#x#y){margin:6px 0 10px;font-size:13px;font-weight:400;color:var(--muted)}
:host main .care-section.poll-card:not(#x#y){gap:12px}
:host .poll-card>strong{display:block;font-size:16px;font-weight:600;line-height:1.35;overflow-wrap:anywhere}
:host .poll-card>small{display:block;margin:2px 0 10px;color:var(--muted);font-size:13px}
:host main .care-section.poll-card>small:not(#x#y){margin:0}
:host main .care-card>.poll-card+.poll-card{margin-top:16px;padding-top:16px;border-top:1px solid var(--line)}
:host main .poll-head{display:flex;align-items:flex-start;gap:8px 12px;min-width:0}
:host main .poll-head>.row-more:not(#x#y){margin-block:-6px}
:host main .poll-head .care-copy>h2:not(#x#y),:host main .poll-head>.row-more:not(#x#y){margin-block:-6px}
:host main .poll-head .care-copy>h3:not(#x#y){margin:0;font-size:18px;line-height:1.3}
:host main .poll-note:not(#x#y){margin:0;font-size:15px;line-height:1.5;white-space:pre-line;overflow-wrap:anywhere}
:host .poll-options{display:grid;gap:8px;min-width:0}
:host .poll-option:not(#x#y#z){position:relative;display:flex;align-items:center;gap:12px;width:100%;min-height:48px;box-sizing:border-box;margin:0;padding:8px 14px;border:1px solid var(--line);border-radius:14px;background:none;color:var(--ink);font-size:15px;text-align:start;white-space:normal;overflow:hidden;box-shadow:none}
:host .poll-option.is-mine:not(#x#y#z){border-color:var(--accent)}
:host .poll-bar{position:absolute;inset-block:0;inset-inline-start:0;background:var(--accent-soft);transition:width .2s}
:host .poll-mark{position:relative;flex:none;width:20px;height:20px;box-sizing:border-box;border:2px solid var(--muted);border-radius:50%}
:host .poll-option.is-many .poll-mark{border-radius:6px}
:host .poll-option.is-mine .poll-mark{border-color:var(--accent);background:var(--accent);box-shadow:inset 0 0 0 3px var(--surface)}
:host div.poll-option .poll-mark{display:none}
:host .poll-copy{position:relative;display:grid;gap:1px;flex:1 1 auto;min-width:0;overflow-wrap:anywhere}
:host .poll-copy strong{font-size:15px;font-weight:500;line-height:1.35}
:host .poll-option:is(.is-mine,.is-best) .poll-copy strong{font-weight:700}
:host .poll-copy small{color:var(--muted);font-size:13px;line-height:1.35}
:host .poll-count{position:relative;flex:none;font-weight:700;font-variant-numeric:tabular-nums}
:host main .poll-missing{color:var(--muted);font-size:13px}
:host main .poll-edit{display:grid;gap:8px}
:host main .poll-edit>div:not(.care-footer){display:flex;gap:8px}
:host main .poll-edit input:not(#x#y){flex:1 1 auto;min-width:0;margin:0}
/* The board and the meters. */
:host main .flat-note:not(#x#y){gap:10px}
:host main .flat-text:not(#x#y){margin:0;font-size:15px;line-height:1.55;white-space:pre-line;overflow-wrap:anywhere}
:host main .flat-links{display:flex;flex-wrap:wrap;gap:8px}
:host main .flat-links a{display:inline-flex;align-items:center;min-height:44px;box-sizing:border-box;padding:0 16px;border-radius:999px;background:var(--accent-soft);color:var(--accent);font-size:15px;font-weight:600;text-decoration:none;overflow-wrap:anywhere}
:host main .flat-wifi{display:grid;gap:12px;justify-items:start}
:host main .flat-wifi .care-hint:not(#x#y){margin:0}
:host main .flat-meter>.poll-head+.care-row{margin-top:4px}
:host main .flat-meter>.care-footer{margin-top:12px}
:host .child-flat{display:grid;gap:12px}
:host .child-flat>h2:not(:first-child):not(#x#y){margin-top:8px}
/* Wall display. */
:host .wall .flat-state{padding:.2em .7em;border-radius:999px;background:var(--accent-soft);color:var(--accent);font-size:.82em;font-weight:600;white-space:nowrap}
:host .wall .flat-state.is-busy{background:color-mix(in srgb,var(--wall-ink,var(--ink)) 12%,transparent);color:inherit}
:host .wall .wall-row-text>small{display:block;color:var(--wall-muted,var(--muted));font-size:.78em;font-weight:400}
:host .wall .poll-card+.poll-card,:host .wall .wall-note+.wall-note{margin-top:14px;padding-top:14px;border-top:1px solid var(--wall-line,var(--line))}
:host .wall .poll-card>strong{font-size:calc(19px*var(--wall-text-scale,1))}
:host .wall .poll-card>small{font-size:calc(15px*var(--wall-text-scale,1));color:var(--wall-muted,var(--muted))}
:host .wall .poll-option:not(#x#y#z){min-height:52px;border-color:var(--wall-line,var(--line));color:inherit;font-size:calc(17px*var(--wall-text-scale,1))}
:host .wall .poll-option.is-mine:not(#x#y#z){border-color:var(--accent)}
:host .wall .poll-copy strong{font-size:inherit}
:host .wall .poll-voters{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:2px 0 6px}
:host .wall .poll-voters>strong{flex:1 0 100%;font-size:calc(16px*var(--wall-text-scale,1));font-weight:600}
:host .wall .poll-voters>button:not(#x#y#z){width:auto;min-width:64px;min-height:48px;margin:0;padding:8px 18px;border:1px solid var(--wall-line,var(--line));border-radius:14px;background:none;color:inherit;font-size:calc(17px*var(--wall-text-scale,1));font-weight:600;box-shadow:none}
:host .wall .poll-voters>button.is-in:not(#x#y#z){border-color:var(--accent);background:var(--accent-soft)}
:host .wall .poll-secret{color:var(--wall-muted,var(--muted));font-size:calc(15px*var(--wall-text-scale,1))}
:host .wall .poll-copy small{color:var(--wall-muted,var(--muted));font-size:.8em}
:host .wall .wall-note>strong{font-size:calc(19px*var(--wall-text-scale,1));font-weight:600}
:host .wall .wall-note>p:not(#x#y){margin:4px 0 0;font-size:calc(17px*var(--wall-text-scale,1));line-height:1.45;white-space:pre-line;overflow-wrap:anywhere}
:host .wall[data-wall-eink=true] .poll-bar{background:#ddd}
:host .wall[data-wall-eink=true] .flat-state{border:1px solid #000;background:#fff;color:#000}
@media(max-width:620px){:host main .flat-quickly>span{flex:1 0 100%}:host main .flat-quickly>button:not(#x#y){padding-inline:12px}:host main .flat-grid{gap:8px}:host main .flat-owe>.care-actions{flex:1 0 100%;justify-content:space-between}:host main .flat-days{gap:2px;grid-template-columns:32px repeat(7,minmax(0,1fr)) 32px}:host main .flat-days small{font-size:11px}}@media(max-width:360px){:host main .flat-days:not(#x){gap:0;grid-template-columns:28px repeat(7,minmax(0,1fr)) 28px}:host main .flat-days>.flat-day:not(#a#b#c#d#e#f#g)>:first-child:not(#h){font-size:11px;letter-spacing:-.05em;max-width:none}}
/* Household account: calm rows, amounts lined up at the right edge, months as one table. */
:host main .acc-back:not(#a#b#c#d#e#f#g#h#i#j){justify-self:start;display:inline-flex;align-items:center;width:auto;min-height:44px;margin:0 0 4px!important;padding:0!important;border:0!important;background:none!important;box-shadow:none!important;color:var(--accent)!important;font-size:15px;font-weight:600}
:host main .acc-back:not(#a#b#c#d#e#f#g#h#i#j)::after{content:none!important}
:host main .acc-amount{font-size:var(--fs-body,15px);font-weight:600;font-variant-numeric:tabular-nums;white-space:nowrap}
:host main .acc-amount.is-minus:not(#x#y),:host main .account-view .acc-bad:not(#x#y){color:var(--danger)}
:host main .account-view .acc-ok:not(#x#y){color:var(--success,var(--accent));font-weight:600}
:host main .account-view .flat-sum.acc-amount:not(#x#y){font-size:clamp(22px,6vw,28px)}
:host main .account-view .care-copy>span{font-size:var(--fs-body,15px);line-height:1.4}
:host main .account-view .acc-due:not(#x#y){font-size:17px;font-weight:600;font-variant-numeric:tabular-nums}
:host main .account-view .care-section>h3:not(#x#y){margin:16px 0 0;color:var(--muted);font-size:var(--fs-label,13px);font-weight:600}
:host main .account-view .care-section>h2+h3:not(#x#y){margin-top:4px}
:host main .account-view .care-section>.care-hint:not(#x#y){margin:4px 0}
:host main .acc-years{display:flex;align-items:center;flex-wrap:wrap;gap:4px 8px;min-width:0;margin:0 0 4px}
:host main .acc-years>strong{min-width:52px;text-align:center;font-size:16px;font-variant-numeric:tabular-nums}
:host main .acc-years>button:not(#a#b#c#d#e#f#g#h#i#j){width:auto;min-width:44px;min-height:44px;margin:0!important}
:host main .acc-years>button[data-acc-last]:not(#a#b#c#d#e#f#g#h#i#j){margin-inline-start:auto!important;padding-inline:14px!important}
:host main .acc-years [hidden]:not(#a#b#c#d#e#f#g#h#i#j){display:none!important}
:host main .acc-cost{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:start;gap:0 4px}
:host main .acc-cost+.acc-cost{border-top:1px solid var(--line)}
:host main .acc-cost>details:not(#a#b#c#d#e#f#g#h#i#j){margin:0;padding:0;border:0;min-width:0}
:host main .acc-cost>details>summary:not(#a#b#c#d#e#f#g#h#i#j){display:flex;align-items:center;gap:8px 12px;min-height:60px;margin:0;padding:10px 0;font-weight:400;cursor:pointer;list-style:none}
:host main .acc-cost>.row-more{margin-top:8px}
:host main .acc-cost small:not(#x#y){font-weight:400}
:host main .acc-price{display:grid;justify-items:end;gap:2px;flex:none;margin-inline-start:auto;font-variant-numeric:tabular-nums}
:host main .acc-price>strong{font-size:var(--fs-body,15px);font-weight:600}
:host main .acc-price>small{color:var(--muted);font-size:var(--fs-label,13px)}
:host main .acc-inout{font-size:14px;font-variant-numeric:tabular-nums;text-align:end}
:host main .acc-pot:not(#a#b#c#d#e#f#g#h#i#j){display:flex;align-items:center;justify-content:flex-start;gap:12px;width:100%;min-height:60px;margin:0!important;padding:10px 0!important;border:0!important;border-top:1px solid var(--line)!important;border-radius:0!important;background:none!important;box-shadow:none!important;color:var(--ink)!important;text-align:start;font-weight:400;white-space:normal}
:host main .care-section>h2+.acc-pot:not(#a#b#c#d#e#f#g#h#i#j#k){border-top:0!important}
:host main details .acc-pot:first-of-type:not(#a#b#c#d#e#f#g#h#i#j#k){border-top:0!important}
:host main .acc-pot+.care-row{border-top:1px solid var(--line)}
:host main .acc-pot>.acc-amount{margin-inline-start:auto}
:host main [data-acc-reserve-groups] details>summary .acc-amount{margin-inline-start:auto;flex-shrink:0}
:host main [data-acc-reserve-groups] details>summary>span{min-width:0;overflow-wrap:anywhere}
:host main [data-acc-reserve-groups] details>summary:not(#a#b#c#d#e#f#g#h)::after{margin-inline-start:0!important}
@media(max-width:640px){:host main:has(.account-view) .pageintro.look-head:not(#a#b#c#d#e#f#g#h#i#j#k#l){flex-wrap:wrap!important}:host main:has(.account-view) .pageintro.look-head>div:first-child:not(#a#b#c#d#e#f#g#h){flex:1 0 auto;max-width:calc(100% - 56px)}}
:host main .acc-head{display:flex;align-items:center;gap:8px;min-width:0}
:host main .acc-head>h2:not(#x#y){flex:0 1 auto;min-width:0;margin:0;overflow-wrap:anywhere}
:host main .acc-head>.row-more:not(#x#y){flex:none;width:auto;margin:0}
:host main .account-view .care-footer>button:not(.active,.danger,summary):not(#a#b#c#d#e#f#g#h#i#j){display:inline-flex!important;align-items:center!important;flex:0 1 auto!important;width:auto!important;min-height:44px;margin:0!important;padding:0 18px!important;border:0!important;border-radius:var(--radius-control,12px)!important;background:var(--tonal,var(--soft))!important;justify-content:center;text-align:center}
:host main .account-view .care-footer>button:not(#a#b#c#d#e#f#g#h#i#j)::after{content:none!important}
:host main .account-view .care-footer>button:not(#a#b#c#d#e#f#g#h#i#j){min-height:44px!important;margin:0!important}
:host main .account-view .care-section>.care-footer:not(:first-child){margin-top:12px}
:host main .account-view .care-footer:not([hidden]):not(#a#b#c#d#e#f#g#h#i#j){display:flex!important;flex-wrap:wrap;align-items:center;gap:8px!important;padding:0!important;border:0!important}
:host main :is(.acc-month .care-row .acc-amount):not(#x#y#z),:host main :is(.acc-month .acc-c):not(._):not(#x#y#z){color:var(--ink)}
:host main .acc-which:not(#x#y){display:flex;width:100%;max-width:420px;box-sizing:border-box;margin:4px 0}
:host main .acc-which>button:not(#x#y){flex:1 1 auto;min-width:0;margin:0}
:host main .acc-table{display:grid;min-width:0;margin-top:4px}
:host main :is(.acc-names,.acc-month>summary,.acc-month.is-later,.acc-carry){display:grid;grid-template-columns:minmax(84px,1.3fr) repeat(4,minmax(0,1fr)) 16px;align-items:center;gap:8px;min-height:44px;font-variant-numeric:tabular-nums}
:host main [data-contract-row][hidden]:not(#a#b#c#d#e#f#g#h#i#j#k#l){display:none!important}
:host main .flat-parts.trip-whose{flex-wrap:wrap;min-width:0}
:host main .trip-whose>button>span{min-width:0;white-space:normal;overflow-wrap:anywhere}
:host main .trip-whose>button{flex-wrap:wrap}
:host main .departures{grid-column:1/-1;min-width:0}
:host main .departure:not(#a#b#c#d#e#f#g#h#i#j#k){display:flex!important;align-items:center;justify-content:space-between;width:100%;padding:0!important;gap:12px!important;text-align:start;white-space:normal!important;color:var(--ink)!important;background:transparent!important;border:0!important;border-radius:0!important;box-shadow:none!important}
:host main .departure-copy{display:grid;gap:4px;overflow-wrap:anywhere;min-width:0}
:host main .departure-copy small{color:var(--muted);font-weight:500}
:host main .departure-copy strong{font-size:var(--fs-title,20px);line-height:1.25}
:host main .departure-copy>span{font-size:var(--fs-body,15px);font-weight:400}
:host main .departure svg{width:24px;height:24px;color:var(--muted);flex:none}
:host main .departure+.departure{margin-top:16px!important}
:host main .look-band .bank-context{font-weight:600}
:host main .look-band .bank-source{margin:0;color:var(--muted)}
:host main .look-band .look-toggle:not(#a#b#c#d#e#f#g#h#i#j#k){text-decoration:none;padding:0!important;font-size:var(--fs-label,13px)!important;color:var(--accent)!important}
:host main .account-links{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}
:host main .acc-which{flex-wrap:wrap}
:host main .acc-flow{display:none}
:host main .acc-projected .acc-m small{display:block;color:var(--muted);font-size:var(--fs-label,13px)}
:host main .acc-month>summary .acc-rest{font-weight:700}
:host main .acc-month>summary .acc-m{font-weight:600}
:host main .acc-selected{background:var(--accent-soft)}
:host main [data-acc-pots] [hidden]:not(#a#b#c#d#e#f#g#h#i#j#k#l){display:none!important}
@media(max-width:620px){
 :host main .acc-month>summary .acc-flow{display:flex;grid-row:2;grid-column:1/3;gap:4px 16px;flex-wrap:wrap;color:var(--muted);font-size:var(--fs-label,13px);padding-bottom:8px}
 :host main .acc-month .acc-rest{grid-column:2;grid-row:1}
 :host main .acc-month>summary::after{grid-column:3;grid-row:1}
 :host main .acc-month>summary .acc-m{padding-top:6px}
}
:host main .acc-names{min-height:32px;color:var(--muted);font-size:var(--fs-label,13px)}
:host main .acc-names>span:not(:first-child),:host main .acc-month>summary>.acc-amount{text-align:end}
:host main .acc-month,:host main .acc-carry{border-top:1px solid var(--line)}
:host main .acc-month:not(#a#b#c#d#e#f#g#h#i#j){margin:0;padding:0}
:host main .acc-month>summary:not(#a#b#c#d#e#f#g#h#i#j){display:grid!important;margin:0!important;padding:0!important;font-size:15px;font-weight:400;cursor:pointer;list-style:none}
:host main .acc-month .acc-c{font-weight:400}
:host main .acc-month>summary:not(#a#b#c#d#e#f#g#h#i#j){gap:8px!important}
:host main .acc-month>summary:not(#a#b#c#d#e#f#g#h#i#j)::after{justify-self:end;margin-inline:0 2px!important}
:host main .acc-month .acc-m{overflow-wrap:anywhere}
:host main .acc-month[open]{padding-bottom:8px}
:host main .acc-month .care-row{padding:8px 0 8px 16px}
:host main .acc-month .care-row+.care-row{border-top:0}
:host main .acc-month>.care-hint:not(#x#y){margin:4px 0 4px 16px}
:host main .acc-small:not(#x#y){display:none}
:host main .acc-none{grid-column:2/-1;color:var(--muted);text-align:end;padding-inline-end:24px;font-size:14px}
:host main .acc-carry{color:var(--muted);font-size:14px}
:host main .acc-carry>span:first-child{grid-column:1/5}
:host main .acc-carry>.acc-amount{text-align:end;color:var(--ink)}
@media(max-width:620px){
 :host main :is(.acc-month>summary,.acc-month.is-later,.acc-carry):not(#a#b#c#d#e#f#g#h#i#j#k){grid-template-columns:minmax(0,1fr) auto 16px}
 :host main .acc-names:not(#x#y),:host main .acc-month>summary>.acc-c:not(#x#y){display:none}
 :host main .acc-carry>span:first-child{grid-column:1}
 :host main .acc-none{grid-column:2}
 :host main .acc-small:not(#x#y){display:block;margin:0 0 4px;color:var(--muted);font-size:14px;line-height:1.5}
 :host main .acc-month .care-row{padding-inline-start:0}
 :host main .acc-month>.care-hint:not(#x#y){margin-inline-start:0}
 :host main .account-view .care-row:has(.acc-inout){row-gap:4px}
}
:host main .acc-status:not(#x#y){margin:0 0 4px;padding:12px 14px;border-radius:14px;background:var(--tonal,var(--soft));color:var(--ink);font-size:var(--fs-body,15px);font-weight:600;line-height:1.45}
:host main .acc-status.is-ok:not(#x#y){background:var(--accent-soft);color:var(--ink)}
:host main .acc-status.is-open:not(#x#y){background:var(--danger-soft,var(--soft))}
:host main .acc-idea:not(#x#y){color:var(--ink)}
:host main .acc-booking>.care-actions{flex-wrap:wrap;justify-content:flex-end}
:host main .acc-own{display:grid;gap:4px;min-width:0}
:host main .acc-own>label:first-child{display:grid;gap:6px;max-width:260px;font-size:var(--fs-label,13px);font-weight:600}
:host main .acc-own>.checkline:not(#x#y){display:flex;align-items:center;gap:10px;min-height:44px;margin:0}
:host main .acc-own>.checkline>.acc-amount{margin-inline-start:auto}
/* Its forms and the first setup. */
:host main .acc-steps:not(#x#y){display:flex;flex-wrap:wrap;gap:4px 16px;margin:0;padding:0;list-style:none;counter-reset:acc}
:host main .acc-steps>li{counter-increment:acc;color:var(--muted);font-size:14px}
:host main .acc-steps>li::before{content:counter(acc) '. '}
:host main .acc-steps>li[aria-current]{color:var(--ink);font-weight:600}
:host main .acc-steps>li.is-done{color:var(--accent)}
:host main .acc-sub:not(#x#y){margin:0;font-size:16px;font-weight:600}
:host main .account-view .care-editor .care-section:not(#x#y){margin:0;padding:0;border:0;background:none;box-shadow:none}
:host main .account-view .care-editor .care-part{display:grid;gap:12px;min-width:0}
:host main .account-view .care-editor .care-hint:not(_):not(#x#y),:host main .account-view .care-editor :is(.care-part>h3):not(#x#y){margin:0}
:host main .account-view .care-editor .care-more>:not(summary)+*:not(#x#y){margin-top:12px}
:host main .acc-date{display:grid;gap:6px;min-width:0;margin:12px 0 0;padding:0;border:0}
:host main .acc-date>legend{padding:0;margin:0 0 6px;font-size:15px;font-weight:600}
:host main .acc-compare{display:grid}
:host main .acc-new{font-size:16px;font-weight:600;font-variant-numeric:tabular-nums}
:host main .acc-left:not(#x#y){position:sticky;top:calc(var(--bar-h,64px) + env(safe-area-inset-top,0px));z-index:2;margin:0;padding:10px 0;background:var(--surface);font-size:15px;font-weight:600;font-variant-numeric:tabular-nums}
:host main .acc-left.is-done:not(#x#y){color:var(--success,var(--accent))}
:host main .acc-pots-edit{display:grid;gap:8px;min-width:0}
:host main .acc-pot-edit{display:grid;grid-template-columns:minmax(0,1fr) minmax(96px,150px) 44px;gap:8px;align-items:center}
:host main .acc-pot-edit>input:not(#x#y){width:100%;min-width:0;box-sizing:border-box;margin:0}
:host main .acc-pot-edit>input:nth-child(2):not(#x#y){text-align:end;font-variant-numeric:tabular-nums}
:host main .acc-pot-edit>input[aria-invalid=true]:not(#x#y){border-color:var(--danger)}
:host main .acc-pot-edit>button:not(#a#b#c#d#e#f#g#h#i#j){width:44px;min-width:44px;height:44px;min-height:44px;margin:0!important;padding:0!important;font-size:20px}
:host main .acc-known:not([hidden]){display:grid;gap:4px}
/* The vet nearby: one calm block for the first open practice, plain rows for the others, the emergency service always below. */
:host .vet-window h3,:host .vet-window p,:host .vet-window strong,:host .vet-window small,:host .vet-window span,:host .vet-window a{overflow-wrap:anywhere}
:host .vet-window p:not(#x#y){margin:0;font-size:15px;line-height:1.45}
:host .vet-window .vet-wait:not(#x#y){color:var(--muted)}
:host .vet-window .vet-find{display:flex;gap:8px;min-width:0}
:host .vet-window .vet-find>input:not(#x#y){flex:1}
:host .vet-window .vet-find>button:not(#x#y){flex:none;min-height:48px;margin:0}
:host .vet-window .vet-agree,:host .vet-window .vet-off,:host .vet-window .vet-trouble,:host .vet-window .vet-none{display:grid;gap:12px;justify-items:start;min-width:0}
:host .vet-window .vet-trouble,:host .vet-window .vet-none{gap:4px;padding:14px 16px;border-radius:14px;background:var(--tonal,var(--soft))}
:host .vet-window :is(.vet-trouble,.vet-none)>strong{font-size:16px;font-weight:650;line-height:1.35}
:host .vet-window .vet-spot{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:0 16px;width:100%;min-width:0}
:host .vet-window .vet-spot>p:not(#x#y){flex:1 1 200px;color:var(--muted);font-size:14px}
:host .vet-window .vet-spot strong{color:var(--ink);font-weight:600}
:host .vet-window .vet-link:not(#a#b#c#d#e#f#g#h){flex:none;min-height:44px;margin:0;padding:8px 0!important;border:0!important;background:none!important;color:var(--accent);font-size:14px;font-weight:600;box-shadow:none}
:host .vet-window .vet-hit{display:grid;gap:4px;min-width:0;padding:14px 0;border-top:1px solid var(--line)}
:host .vet-window .vet-hit.vet-first{padding:16px;border:0;border-radius:16px;background:var(--accent-soft)}
:host .vet-window .vet-hit-top{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:2px 12px}
:host .vet-window .vet-hit h3:not(#x#y){flex:1 1 180px;margin:0;font-size:17px;font-weight:650;line-height:1.3}
:host .vet-window .vet-first h3:not(#x#y){font-size:19px}
:host .vet-window .vet-far{flex:none;color:var(--muted);font-size:14px;font-variant-numeric:tabular-nums}
:host .vet-window .vet-first .vet-far{color:var(--ink)}
:host .vet-window .vet-open{color:var(--accent);font-weight:650}
:host .vet-window .vet-unknown{color:var(--muted)}
:host .vet-window .vet-small:not(#x#y){color:var(--muted);font-size:13px}
:host .vet-window .vet-acts{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:6px}
:host .vet-window .vet-acts:empty{display:none}
:host .vet-window .vet-act:not(#x#y#z),:host .vet-window .vet-acts .trip-route:not(#x#y#z){display:inline-flex;flex:0 1 auto;align-items:center;justify-content:center;gap:6px;min-height:44px;margin:0;padding:8px 18px;box-sizing:border-box;border:0;border-radius:999px;background:var(--surface);color:var(--ink);font-size:15px;font-weight:600;line-height:1.2;text-align:center;text-decoration:none;box-shadow:none}
:host .vet-window :is(.vet-hit:not(.vet-first),.vet-contact) .vet-act:not(._):not(#x#y#z),:host .vet-window :is(.vet-hit:not(.vet-first),.vet-contact) :is(.vet-acts .trip-route):not(#x#y#z){background:var(--tonal,var(--soft))}
:host .vet-window .vet-act.is-main:not(#x#y#z#w){background:var(--accent);color:var(--onaccent,#fff)}
:host .vet-window .vet-act:not(#x#y):focus-visible{outline:2px solid var(--accent);outline-offset:2px}
:host .vet-window .trip-routes{display:flex;flex-wrap:wrap;align-items:center;gap:4px 12px}
@media(max-width:360px){:host .vet-window .vet-first{padding:14px}:host .vet-window .vet-act:not(#x#y#z),:host .vet-window .vet-acts .trip-route:not(#x#y#z){padding-inline:14px}:host .vet-window .trip-routes{gap:4px}}
:host .vet-window .vet-tools{display:flex;flex-wrap:wrap;gap:8px}
:host .vet-window .vet-tools>button:not(#x#y){min-height:44px;margin:0}
:host .vet-window .vet-list{display:grid;min-width:0}
:host .vet-window .vet-arrow{flex:none;color:var(--accent);font-size:20px;line-height:1}
:host .vet-window .trip-pick+.trip-pick:not(#a#b#c#d){border-top:1px solid var(--line)!important}
:host .vet-window .vet-list>h3:not(#x#y){margin:0 0 6px;color:var(--muted);font-size:14px;font-weight:600}
:host .vet-window .vet-foot{display:grid;gap:4px}
:host .vet-window .vet-foot p:not(#x#y){color:var(--muted);font-size:13px}
:host .vet-window .vet-foot a{color:var(--accent);text-decoration:underline;text-underline-offset:3px}
:host .vet-window .vet-google{font-size:14px;font-weight:500;letter-spacing:0}
:host .vet-window .vet-contacts{display:grid;min-width:0;padding:4px 16px;border:1px solid var(--line);border-radius:16px}
:host .vet-window .vet-contact{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:4px 16px;padding:12px 0}
:host .vet-window .vet-contact+.vet-contact{border-top:1px solid var(--line)}
:host .vet-window .vet-contact>div:first-child{flex:1 1 200px;display:grid;gap:2px;min-width:0}
:host .vet-window .vet-contact strong{font-size:16px;font-weight:600}
:host .vet-window .vet-contact small{color:var(--muted);font-size:13px;line-height:1.4}
:host .vet-window .vet-contact .vet-acts{margin:0}
:host main .vet-settings:not(#x#y){display:grid;grid-template-columns:minmax(0,1fr);gap:18px;max-width:560px}
:host main .vet-settings>*:not(#x#y){margin:0;min-width:0}
:host main .vet-settings fieldset:not(#x#y){display:grid;gap:12px;margin:0;padding:0;border:0;min-width:0}
:host main .vet-settings legend:not(#x#y){padding:0 0 10px;font-size:16px;font-weight:650}
:host main .vet-settings .vet-service:not(#x#y){gap:0}
:host main .vet-settings .vet-service-row:not(#x#y){display:grid;grid-template-columns:22px minmax(0,1fr);gap:12px;align-items:start;margin:0;padding:12px 0;min-height:44px;box-sizing:border-box;cursor:pointer}
:host main .vet-settings .vet-service-row+.vet-service-row:not(#x#y){border-top:1px solid var(--line)}
:host main .vet-settings .vet-service-row>input:not(#x#y){width:20px;height:20px;min-height:0;margin:1px 0 0;accent-color:var(--accent)}
:host main .vet-settings .vet-service-row>span{display:grid;gap:2px;min-width:0}
:host main .vet-settings .vet-service-row strong{font-size:15px;font-weight:600}
:host main .vet-settings :is(small,.vet-cost){color:var(--muted);font-size:13px;font-weight:400;line-height:1.45}
:host main .vet-settings a{color:var(--accent);text-decoration:underline;text-underline-offset:3px}
:host main .vet-settings fieldset>button:not(#x#y){justify-self:start;min-height:44px;margin:0}
/* The compact shopping page (0.93): everything closer together, choices in small windows. */
@keyframes cs-wait{from{visibility:hidden}}
:host main.cs-wait{animation:cs-wait .7s step-end}
:host main .cs-icon{flex:none;width:18px;height:18px}
:host main.cs .shopping-workspace:not(#x#y){display:block}
:host main.cs:not(.experience-shopping-focus) .pageintro:not(#x#y){align-items:center;gap:8px 12px}
:host main.cs:not(.experience-shopping-focus) .pageintro>.shopping-workflow-toolbar:not(#a#b#c#d#e#f#g#h){display:flex!important;flex-direction:row!important;flex-wrap:nowrap!important;grid-template-columns:none!important;align-items:center;flex:none;gap:8px;width:auto;min-width:0;margin:0 0 0 auto!important;padding:0!important;border:0!important;background:none!important;box-shadow:none!important}
:host main.cs:not(.experience-shopping-focus) .pageintro .shopping-counts:not(#x#y#z){display:flex!important;gap:14px;width:auto;margin:2px 0 0!important;padding:0;border:0;background:none}
:host main.cs .cs-favs:not(#a#b#c#d#e#f#g#h){display:inline-flex;width:auto!important;align-items:center;gap:8px;min-height:44px;margin:0;padding:8px 14px;border:0!important;background:none!important;color:var(--accent);font-weight:600;box-shadow:none;white-space:nowrap}
:host main.cs:not(.experience-shopping-focus) .pageintro .shopping-counts>section:last-child:not(#a#b#c#d#e#f#g#h){display:none!important}
:host main.cs .cs-bar{margin-bottom:12px;display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:12px 20px;min-width:0}
:host main.cs .cs-tools{display:flex;gap:8px;min-width:0}
:host main.cs .cs-tools>button:not(#a#b#c#d#e#f#g#h){display:inline-flex!important;flex-direction:column;align-items:center;justify-content:center;gap:4px;min-width:112px;min-height:60px;margin:0;padding:8px 14px;border:0!important;border-radius:14px!important;background:var(--surface)!important;color:var(--ink);font-size:14px;font-weight:600;line-height:1.2;text-align:center;box-shadow:none!important}
:host main.cs .cs-tools>button:not(#a#b#c#d#e#f#g#h):hover{background:var(--accent-soft)!important}
:host main.cs .cs-tools>button>svg{width:20px;height:20px;margin:0;color:var(--accent)}
:host main.cs .cs-where{display:flex;flex-wrap:wrap;align-items:flex-end;gap:8px 12px;min-width:0}
:host main.cs .cs-field:not(#x#y){display:grid;gap:4px;min-width:0;max-width:300px;margin:0;color:var(--muted);font-size:13px;font-weight:600}
:host main.cs .cs-field>select:not(#x#y#z){width:100%;min-width:160px;max-width:100%;min-height:44px;margin:0;font-size:15px;text-overflow:ellipsis}
:host :is(main,dialog) .cs-quiet:not(#x#y#z){min-height:44px;margin:0;padding:8px 10px;border:0!important;background:none!important;color:var(--accent);font-size:15px;font-weight:600;box-shadow:none}
:host :is(main,dialog) .cs-quiet:not(#x#y#z):hover{text-decoration:underline;text-underline-offset:3px}
:host main.cs>.cs-top:not(#a#b#c#d#e#f#g#h){margin-bottom:12px!important;display:grid;grid-template-columns:minmax(0,2fr) minmax(0,1fr);align-items:stretch;gap:12px}
:host main.cs .cs-top>section:not(#a#b#c#d#e#f#g#h){min-width:0;margin:0!important}
:host main.cs .cs-side{display:flex;flex-direction:column;justify-content:center}
:host main.cs .cs-side>button:first-of-type:not(#a#b#c#d#e#f#g#h){border-top:0!important}
:host main.cs .cs-top .shopping-add-line:not(#x#y#z){display:grid;grid-template-columns:minmax(0,1fr) auto auto;align-items:end;gap:8px 14px}
:host main.cs .cs-top .shopping-add-line>[hidden]{display:none!important}
:host main.cs .cs-many:not(#x#y){display:inline-flex;align-items:center;gap:8px;min-height:44px;margin:0;font-size:15px;font-weight:500;white-space:nowrap;cursor:pointer}
:host main.cs .cs-lines:not(#x#y){display:grid;gap:6px;min-width:0;margin:0;font-size:14px;font-weight:600}
:host main.cs .cs-lines>textarea:not(#x#y){box-sizing:border-box;width:100%;min-height:128px;margin:0;resize:vertical;line-height:1.5}
:host main.cs .cs-top>[data-many] .shopping-add-line:not(#x#y#z){align-items:start}
:host main.cs .cs-top>[data-many] .shopping-add-line>:not(.cs-lines):not(#x){margin-top:24px}
:host main.cs .cs-told:not(#x#y){margin:0;color:var(--muted);font-size:14px;line-height:1.4}
:host main.cs .cs-chips{position:relative;display:flex;flex-wrap:wrap;align-items:center;gap:8px;min-width:0;margin-top:12px}
:host main.cs .cs-chip:not(#a#b#c#d#e#f#g#h){position:relative;display:inline-flex!important;align-items:center;gap:8px;width:auto!important;min-width:0;max-width:260px;min-height:44px!important;box-sizing:border-box;margin:0!important;padding:8px 14px!important;border:1px solid transparent!important;border-radius:12px!important;background:var(--tonal,var(--soft))!important;color:var(--ink)!important;font-size:14px!important;font-weight:600;line-height:1.25;list-style:none;cursor:pointer}
:host main.cs .cs-chip::-webkit-details-marker{display:none}
:host main.cs .cs-chip:not(#a#b#c#d#e#f#g#h)::after{content:""!important;display:block!important;position:static!important;flex:none!important;width:7px!important;height:7px!important;margin:-4px 0 0 2px!important;padding:0!important;background:none!important;border:solid var(--muted)!important;border-width:0 2px 2px 0!important;transform:rotate(45deg)!important}
:host main.cs .cs-chip>span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
:host main.cs .cs-chip[data-chosen]:not(#a#b#c#d#e#f#g#h):not(#a#b#c#d#e#f#g#h){background:var(--accent-soft)!important;color:var(--accentink,var(--accent))!important}
:host main.cs .cs-pick:focus-within:not(#a#b#c#d#e#f#g#h){outline:2px solid var(--accent);outline-offset:2px}
:host main.cs .cs-pick>select:not(#x#y#z#w){position:absolute;inset:0;width:100%;min-width:0;height:100%;margin:0;opacity:0;cursor:pointer;font-size:16px}
:host main.cs .cs-pop:not(#a#b#c#d#e#f#g#h){position:relative;width:auto;min-width:0;margin:0;padding:0;border:0!important;background:none!important}
:host main.cs .cs-pop-body{position:absolute;z-index:6;inset-block-start:calc(100% + 6px);inset-inline-start:0;display:grid;grid-template-columns:minmax(0,1fr);gap:14px;width:300px;box-sizing:border-box;padding:16px;border:1px solid var(--line);border-radius:16px;background:var(--surface);box-shadow:0 12px 32px rgba(0,0,0,.22)}
:host main.cs .cs-pop-body label:not(.cs-option):not(#x#y){display:grid;gap:6px;margin:0;font-size:14px;font-weight:600}
:host main.cs .cs-pop-body input:not([type=checkbox]):not(#x#y),:host main.cs .cs-pop-body select:not(._):not(#x#y){box-sizing:border-box;width:100%;min-width:0;margin:0}
:host main.cs .cs-pop-body .grocery-amount-control:not(#x#y){margin:0}
:host main.cs .cs-options{display:grid;gap:0;max-height:min(50vh,360px);margin:-8px;overflow:auto;overscroll-behavior:contain}
:host main.cs .cs-option:not(#x#y){display:flex;align-items:center;gap:10px;min-height:44px;margin:0;padding:4px 8px;border-radius:10px;font-size:15px;font-weight:500;cursor:pointer}
:host main.cs .cs-option:not(#x#y):hover{background:var(--tonal,var(--soft))}
:host main.cs .cs-option>span{flex:1;min-width:0;overflow-wrap:anywhere}
:host main.cs .cs-option>small{color:var(--muted);font-size:13px;font-variant-numeric:tabular-nums}
:host main.cs .cs-filter{position:relative;z-index:2}
:host main.cs .cs-top>.shopping-quick:not(#x#y){position:relative;z-index:3;overflow:visible}
:host main.cs .cs-search:not(#x#y){position:relative;display:block;margin:0}
:host main.cs .cs-search>svg{position:absolute;inset-inline-start:14px;top:13px;z-index:1;color:var(--muted);pointer-events:none}
:host main.cs .cs-search>input:not(#x#y#z){box-sizing:border-box;width:100%;min-height:44px;margin:0;padding-inline-start:42px}
:host main.cs .cs-none>p:not(#x#y){margin:0;color:var(--muted)}
:host main.cs .cs-none[hidden]{display:none!important}
:host main.cs:not(.experience-shopping-focus) .cs-out:not(#x#y#z){display:none!important}
/* One line per item, one card per store. */
:host main.cs:not(.experience-shopping-focus) .shopping-group-stack:not(#a#b#c#d#e#f#g#h){display:grid;gap:12px;padding:0;border:0;background:none}
:host main.cs:not(.experience-shopping-focus) .shopping-category-group:not(#a#b#c#d#e#f#g#h){margin:0;padding:6px 20px 8px;border-radius:var(--page-card-radius,18px)!important}
:host main.cs:not(.experience-shopping-focus) .shopping-category-group>.head:not(#x#y#z){min-height:44px;margin:0;padding:0;gap:12px}
:host main.cs:not(.experience-shopping-focus) .shopping-category-group>.head h2:not(#x#y#z){font-size:16px}
:host main.cs:not(.experience-shopping-focus) .market-head .store-badge{width:62px;height:24px;border-radius:7px}
:host main.cs:not(.experience-shopping-focus) .market-head .store-badge-none{display:grid;place-items:center}
:host main.cs:not(.experience-shopping-focus) .market-category:not(#x#y#z){margin:4px 0 0;padding:0 0 4px;border-bottom:1px solid var(--line);font-size:12.5px;line-height:1.3}
:host main.cs:not(.experience-shopping-focus) .shopping-row:not(#x#y#z){min-height:44px;margin:0;padding:0;border:0;gap:4px}
:host main.cs:not(.experience-shopping-focus) .shopping-row .taskcheck:not(#x#y#z){min-height:44px;gap:10px;padding-block:2px}
:host main.cs:not(.experience-shopping-focus) .shopping-row .taskcheck strong:not(#x#y#z){font-size:15px;font-weight:650;line-height:1.3}
:host main.cs:not(.experience-shopping-focus) .shopping-row .market-grip:not(#x#y#z){height:40px;min-height:40px}
:host main.cs .shopping-item-text>.cs-store{color:var(--muted);font-size:13px}
:host main.cs .shopping-item-text>strong,:host main.cs .shopping-item-text>small,:host .cs-product-copy>strong{hyphens:auto}
:host main .cs-repeat{display:inline-block;margin-inline-start:6px;color:var(--accent);vertical-align:-3px}
:host main .cs-repeat>svg{width:16px;height:16px}
:host main .cs-pic,:host dialog .cs-pic{flex:none;display:grid;place-items:center;width:32px;height:32px;border-radius:8px;overflow:hidden;background:var(--tonal,var(--soft));color:var(--accent);cursor:zoom-in}
:host main .experience-shopping-focus .cs-pic{width:44px;height:44px}
:host dialog .cs-pic{width:44px;height:44px;border-radius:10px;color:var(--muted);cursor:default}
:host .cs-pic>img:not(#x#y){width:100%;height:100%;margin:0;border-radius:0;object-fit:cover}
:host .cs-pic>i{display:grid}
:host .cs-pic>i>svg{width:18px;height:18px}
:host main .cs-later{margin-top:12px}
:host main .cs-later>h2:not(#x#y){margin:0 0 4px;font-size:16px}
:host main .cs-later-row{display:flex;align-items:center;gap:12px;min-height:48px}
:host main .cs-later-row+.cs-later-row{border-top:1px solid var(--line)}
:host main .cs-later-row>div:first-child{flex:1;display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:0 12px;min-width:0}
:host main .cs-later-row strong{font-size:15px;font-weight:600;overflow-wrap:anywhere}
:host main .cs-later-row small{color:var(--muted);font-size:14px}
:host main.cs .cs-manage-body{display:grid;gap:12px;justify-items:start;padding-top:8px}
:host main.cs .cs-manage-body>:is(details,.shopping-store-choice){width:100%}
:host main.cs .cs-manage-body>.cs-quiet{margin-inline-start:-10px!important}
:host main.cs>.cs-back:not(#x#y#z){display:inline-flex;align-items:center;gap:8px;justify-self:start;width:auto;min-height:44px;margin:0;padding:8px 14px;border:0!important;border-radius:999px!important;background:var(--surface)!important;color:var(--ink);font-size:14px;font-weight:600;box-shadow:none}
/* A trip shows the list and nothing else. */
:host main.cs.experience-shopping-focus>.cs-bar:not(#x#y#z),:host main.cs.experience-shopping-focus>.cs-top:not(#x#y#z),:host main.cs.experience-shopping-focus>.cs-filter:not(#x#y#z),:host main.cs.experience-shopping-focus>.cs-none:not(#x#y#z),:host main.cs.experience-shopping-focus>.cs-manage:not(#x#y#z),:host main.cs.experience-shopping-focus>.cs-back:not(#x#y#z),:host main.experience-shopping-focus .cs-later:not(#x#y#z){display:none!important}
:host main.cs.experience-shopping-focus .pageintro>.shopping-workflow-toolbar:not(#a#b#c#d#e#f#g#h):not(#a#b#c#d#e#f#g#h),:host main.cs:not(.experience-shopping-focus) .pageintro .look-list-head:empty:not(#x#y){display:none!important}
:host main .shopping-view-choice{display:grid;gap:4px;margin:0 0 16px}
:host main .shopping-view-choice>small{color:var(--muted);font-size:14px;line-height:1.4}
:host main.cs:not(.experience-shopping-focus) .shopping-item-text:not(#a#b#c#d#e#f#g#h){display:grid!important;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:0 12px;flex:1;min-width:0}
:host main.cs:not(.experience-shopping-focus) .shopping-item-text>*:not(#a#b#c#d#e#f#g#h){grid-column:1;margin:0;text-align:start}
:host main.cs:not(.experience-shopping-focus) .shopping-item-text>.shopping-item-quantity:not(#a#b#c#d#e#f#g#h):not(#a#b#c#d#e#f#g#h){grid-column:2;grid-row:1/span 3;color:var(--ink);font-size:15px;text-align:end;overflow-wrap:anywhere;max-width:120px}
:host main.cs .shopping-item-text>small:not(#x#y){color:var(--muted);font-size:13px;line-height:1.35}
@media(max-width:900px){:host main.cs>.cs-top:not(#a#b#c#d#e#f#g#h){grid-template-columns:minmax(0,1fr)}}
@media(max-width:600px){
 :host main.cs:not(.experience-shopping-focus) .pageintro:not(#a#b#c#d#e#f#g#h){display:flex!important;flex-wrap:wrap!important}
 :host main.cs:not(.experience-shopping-focus) .pageintro>div:first-child:not(#a#b#c#d#e#f#g#h){flex:1 1 0!important;min-width:0}
 :host main.cs:not(.experience-shopping-focus) .pageintro>.shopping-workflow-toolbar:not(#a#b#c#d#e#f#g#h){order:3;flex:1 1 100%;margin:0!important}
 :host main.cs:not(.experience-shopping-focus) .pageintro>.shopping-workflow-toolbar>button:not(#a#b#c#d#e#f#g#h){flex:1 1 auto;width:auto!important;min-width:0!important;padding-inline:12px!important;justify-content:center;white-space:normal;line-height:1.2}
 :host main.cs .cs-favs:not(#a#b#c#d#e#f#g#h){background:var(--surface)!important;color:var(--ink)}
 :host main.cs .cs-tools{width:100%}
 :host main.cs .cs-tools>button:not(#a#b#c#d#e#f#g#h){flex:1 1 0;min-width:0;min-height:58px;padding:8px 4px;font-size:13px;overflow-wrap:break-word;hyphens:manual}
 :host main.cs .cs-where{width:100%;flex-wrap:nowrap}
 :host main.cs .cs-field:not(#x#y){flex:1 1 0;max-width:none}
 :host main.cs .cs-field>select:not(#x#y#z){width:100%;min-width:0;max-width:none}
 :host main.cs .cs-where>.cs-quiet:not(#x#y#z){flex:none;white-space:nowrap}
 :host main.cs .cs-top .shopping-add-line:not(#x#y#z){grid-template-columns:minmax(0,1fr) auto}
 :host main.cs .cs-top .shopping-add-line>label:not(.cs-many):not(#x#y#z){grid-column:1/-1}
 :host main.cs .cs-top>[data-many] .shopping-add-line>:not(.cs-lines):not(#x){margin-top:0}
 :host main.cs .cs-side:not(#x#y#z){flex-direction:row;gap:8px}
 :host main.cs .cs-side>button:not(#a#b#c#d#e#f#g#h){flex:1 1 0;min-width:0;min-height:48px;padding:6px 12px!important;border:0!important;border-radius:12px!important;background:var(--tonal,var(--soft))!important;font-size:14px;line-height:1.25;white-space:normal;hyphens:auto}
 :host main.cs .cs-pop:not(#a#b#c#d#e#f#g#h){position:static}
 :host main.cs .cs-pop-body{inset-inline:0;width:auto}
 :host main.cs .cs-chip:not(#a#b#c#d#e#f#g#h){max-width:180px;padding-inline:12px}
 :host main.cs:not(.experience-shopping-focus) .shopping-category-group:not(#a#b#c#d#e#f#g#h){padding-inline:16px;border-radius:0!important}
 :host main.cs>.cs-top:not(#a#b#c#d#e#f#g#h){gap:8px;width:auto!important;max-width:none!important;margin:0 -16px 8px!important}
 :host main.cs:not(.experience-shopping-focus) .shopping-group-stack:not(#a#b#c#d#e#f#g#h){gap:8px}
}
/* The windows of this page. */
:host dialog.app-dialog.cs-card,:host dialog.app-dialog.cs-products{width:min(720px,calc(100vw - 24px))}
:host .cs-card>form:not(#x){gap:12px}
:host .cs-tile{display:grid;grid-template-columns:minmax(0,1fr);align-content:start;gap:12px;min-width:0;padding:14px 16px;border-radius:16px;background:color-mix(in srgb,var(--tonal,var(--soft)) 60%,transparent)}
:host .cs-pair{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:12px;min-width:0}
:host .cs-card .cs-tile .care-chips>button:not(#x#y#z#w){background:var(--surface)!important}
:host .cs-card .cs-tile .care-chips>button[aria-pressed=true]:not(#x#y#z#w){background:var(--accent-soft)!important}
:host .cs-card .cs-tile .care-hint:not(#x#y){margin:0!important}
:host .cs-card .trip-ask{grid-template-columns:minmax(0,1fr);min-width:0}
:host .cs-card .care-chips>button:not(#x#y#z#w){max-width:100%;min-width:0;white-space:normal;overflow-wrap:anywhere;text-align:start}
:host .cs-card .care-chips>button>span:last-child{min-width:0}
:host .cs-card textarea:not(#x#y){box-sizing:border-box;width:100%;min-height:72px;margin:0;resize:vertical}
:host .cs-card .store-badge{width:44px;height:22px;border-radius:6px;font-size:9px}
:host .cs-card .store-badge svg{width:14px;height:14px}
:host .cs-photo{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;min-width:0}
:host .cs-photo[data-empty]{justify-content:center;min-height:92px;border:1.5px dashed var(--line-strong,var(--muted));border-radius:14px}
:host .cs-photo>img:not(#x#y),:host .cs-photo>i:not(#x#y){flex:none;width:88px;height:88px;margin:0;border-radius:12px;object-fit:cover;background:var(--surface)}
:host .cs-photo>i{display:grid;place-items:center;color:var(--muted)}
:host .cs-photo>i>svg{width:28px;height:28px}
:host .cs-photo>.cs-upload:not(#x#y#z){min-height:44px;margin:0;padding:8px 14px}
:host .cs-photo[data-empty]>.cs-upload:not(#x#y#z){background:none!important;color:var(--accent)}
:host .cs-acts{display:flex;flex-wrap:wrap;gap:8px}
:host :is(.cs-acts,.cs-consent)>button:not(#x#y#z){min-height:44px;margin:0;padding:8px 14px;font-size:14px}
:host .cs-acts>button:not(#x#y#z){background:var(--surface)!important}
:host .cs-consent{display:flex;flex-wrap:wrap;gap:8px}
:host .cs-consent>p:not(#x#y){flex:1 1 100%;margin:0;font-size:14px;line-height:1.45}
:host .cs-card .cs-told:not(#x#y){margin:0;font-size:14px;font-weight:600}
:host .cs-stepper{display:grid;grid-template-columns:48px minmax(0,1fr) 48px;min-height:48px;box-sizing:border-box;border:1px solid var(--line);border-radius:14px;overflow:hidden;background:var(--surface)}
:host .cs-stepper>button:not(#x#y#z){min-width:48px;width:48px;min-height:46px;margin:0;padding:0;border:0!important;border-radius:0!important;background:none!important;color:var(--ink);font-size:20px;font-weight:500;box-shadow:none}
:host .cs-stepper>button:disabled{color:var(--muted)}
:host .trip-window .cs-stepper>input:not(#x#y#z){min-height:46px;padding:0;border:0;border-radius:0;background:none;font-size:17px;font-weight:650;text-align:center}
:host .cs-count{display:grid;grid-template-columns:minmax(0,3fr) minmax(0,2fr);gap:8px}
:host .cs-new{display:flex;gap:8px}
:host .cs-new>input{flex:1}
:host .cs-new>button:not(#x#y#z){flex:none;min-height:48px;margin:0}
:host .cs-back-note:not(#x#y){color:var(--muted);font-size:13px}
:host .cs-product-top{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px}
:host .cs-product-top>button:not(#x#y#z){min-height:44px;margin:0}
:host .cs-product{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;padding:10px 0}
:host .cs-product+.cs-product{border-top:1px solid var(--line)}
:host .cs-product-copy{flex:1 1 200px;display:grid;gap:2px;min-width:0}
:host .cs-product-copy>strong{font-size:16px;font-weight:650;overflow-wrap:anywhere}
:host .cs-product-copy>small{color:var(--muted);font-size:13px;line-height:1.4}
:host .cs-star{margin-inline-end:6px;color:var(--accent)}
:host .cs-product-tools{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-inline-start:auto}
:host .cs-product-tools>button:not(#x#y#z){min-height:44px;margin:0;padding:8px 14px;font-size:14px;white-space:nowrap}
:host .cs-product-tools>.cs-remove:not(#x#y#z){min-width:44px;padding:0;background:none!important;color:var(--danger);font-size:16px}
:host .cs-ask{font-size:14px;font-weight:600}
:host .cs-numbers .kitchen-stats-row:not(#x#y){margin:0;display:flex;justify-content:space-between;gap:12px;padding:10px 0;border-top:1px solid var(--line);font-size:15px}
:host .cs-numbers .kitchen-stats-row>span:last-child{color:var(--muted);text-align:end}
:host .cs-numbers p:not(#x#y){font-size:14px;line-height:1.45}
:host dialog.app-dialog.cs-picture{display:grid;gap:14px;justify-items:center;width:min(440px,calc(100vw - 24px));box-sizing:border-box;padding:20px}
:host dialog.cs-picture:not([open]){display:none!important}
:host dialog.cs-picture h2:not(#x#y){margin:0;font-size:18px;overflow-wrap:anywhere}
:host dialog.cs-picture img:not(#x#y){width:100%;max-height:60dvh;margin:0;border-radius:14px;object-fit:contain}
@media(max-width:560px){:host .cs-product-tools{width:100%}:host .cs-product-tools>.active:not(#x#y#z){flex:1}:host .cs-tile{padding:12px}}
`;
// These two parts are also used in the child view, which does not load the rest.
export const CARE_CSS=String.raw`
/* Medicines, and the settings for the display in a room. */
:host main .care-view{display:grid;gap:16px;min-width:0}
:host main .care-view>:is(section,.pageintro,.segmented,p):not(#x#y){margin:0}
:host main .care-section{display:grid;gap:0;padding:16px;border:1px solid var(--line);border-radius:var(--page-card-radius);background:var(--surface)}
:host main .care-section>h2:not(#x#y){margin:0 0 4px;font-size:var(--fs-title,18px)}
:host main .care-section>.caption:not(#x#y){margin:8px 0}
:host main .care-row{display:flex;align-items:center;flex-wrap:wrap;gap:8px 12px;min-width:0;padding:12px 0}
:host main .care-row+.care-row{border-top:1px solid var(--line)}
:host main .care-time{flex:none;min-width:48px;font-size:var(--fs-body,15px);font-weight:600;font-variant-numeric:tabular-nums}
:host main .care-copy{display:grid;gap:2px;flex:1 1 160px;min-width:0;overflow-wrap:anywhere}
:host main .care-copy strong{font-size:var(--fs-body,15px);font-weight:600}
:host main .care-copy small{color:var(--muted);font-size:var(--fs-label,13px);line-height:1.4}
:host main .care-copy small.care-late:not(#x){color:var(--warning-ink,var(--danger));font-weight:600}
:host main .care-row.is-done :is(strong,.care-time){color:var(--muted);font-weight:500}
:host main .care-actions{display:flex;align-items:center;gap:8px;margin-inline-start:auto}
:host main .care-row>button{margin-inline-start:auto}
:host main .care-given,:host main .care-log{flex:1 0 100%;display:flex;flex-wrap:wrap;align-items:end;gap:8px;padding:12px;border-radius:14px;background:var(--tonal,var(--soft))}
:host main .care-given label{flex:1 1 140px;min-width:0;display:grid;gap:6px;font-size:var(--fs-label,13px);font-weight:600}
:host main .care-given input{width:100%;min-width:0;box-sizing:border-box}
:host main .care-log{display:grid;justify-items:start;gap:6px;max-height:320px;overflow:auto}
:host main .care-note:not(#x#y){margin:0;padding:12px 14px;border-radius:14px;background:var(--tonal,var(--soft));color:var(--ink);font-size:var(--fs-label,13px);line-height:1.5}
:host main .care-empty{display:grid;justify-items:center;gap:12px;padding:clamp(20px,5vw,36px);text-align:center;border:1px solid var(--line);background:var(--surface)}
:host main .care-empty>h2:not(#x#y),:host main .care-empty>p:not(#x#y){margin:0;max-width:52ch}
:host main .care-empty>.care-note{text-align:start}
:host main .care-empty>ul+.care-footer:not(#x#y){margin-top:8px}
:host main .care-editor{display:grid;gap:20px;padding:16px;border:1px solid var(--line);border-radius:var(--page-card-radius);background:var(--surface);max-width:820px}
:host main .care-editor>h2:not(#x#y){margin:0}
:host main .care-part{display:grid;gap:12px;min-width:0}
:host main .care-part>h3:not(#x#y){margin:0;font-size:var(--fs-title,17px)}
:host main .care-fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(220px,100%),1fr));gap:12px;align-items:end}
:host main .care-fields>label:not(#x#y){display:grid;gap:6px;min-width:0;margin:0;font-size:var(--fs-label,13px);font-weight:600}
:host main .care-fields input:not(#x#y),:host main .care-fields select:not(#x#y){width:100%;min-width:0;box-sizing:border-box;margin:0}
:host main .care-label{font-size:var(--fs-label,13px);font-weight:600}
:host main .care-hint{color:var(--muted);font-size:var(--fs-label,13px);line-height:1.45}
:host main .care-part>.care-hint{margin-top:-6px}
:host main .care-chips{display:flex;flex-wrap:wrap;gap:8px}
:host main .care-chips>button:not(#x#y){min-width:48px;border-radius:999px;padding-inline:16px}
:host main .care-chips>button[aria-pressed=true]:not(#x#y){background:var(--accent-soft)!important;border-color:var(--accent)!important;color:var(--accent)!important;font-weight:600}
:host main .care-times{display:flex;flex-wrap:wrap;gap:8px}
:host main .care-clock{display:flex;align-items:center;gap:4px}
:host main .care-clock input{width:auto;min-width:112px}
:host main .care-remove:not(#x#y){border-radius:999px;width:44px;min-width:44px;padding:0;font-size:20px}
:host :is(main,dialog) .care-more>summary:not(#x#y){min-height:44px;display:flex;align-items:center;gap:8px;font-size:var(--fs-body,15px);font-weight:600;cursor:pointer}
:host :is(main,dialog) .care-more[open]>summary:not(#x#y){margin-bottom:8px}
:host main .care-footer{display:flex;flex-wrap:wrap;gap:8px}
:host main .care-footer>.danger:last-child{margin-inline-start:auto}
/* On a phone the buttons of one row share the whole width. What does not fit gets a full line. */
@media(max-width:620px){:host main .care-footer:has(>button+button)>button:not(#x#y){flex:1 1 auto;padding-inline:14px;margin:0}:host main .care-empty>.care-footer{justify-self:stretch}}
`;
export const MESSAGES_CSS=String.raw`
/* Messages: list and conversation side by side on wide screens, one after the other on a phone */
.nav-count{flex:none;display:inline-grid;place-items:center;min-width:20px;height:20px;padding:0 6px;box-sizing:border-box;margin-inline-start:auto;border-radius:999px;background:var(--accent);color:var(--onaccent,#fff);font-size:12px;font-weight:600;line-height:1;font-variant-numeric:tabular-nums}
:host main .workspace-sidebar button{position:relative}
:host main[data-sidebar-compact=true] .workspace-sidebar .nav-count{position:absolute;inset-block-start:4px;inset-inline-end:4px;min-width:18px;height:18px;padding:0 4px;font-size:11px}
:host main .chat{min-width:0;display:grid;gap:16px}
:host main .chat.has-room>.chat-side{display:none}
:host main .chat>.chat-hint{display:none}
:host main .chat-rooms{display:grid;gap:0;min-width:0;border:1px solid var(--line);border-radius:var(--page-card-radius);background:var(--surface);overflow:hidden}
:host main .chat-entry:not(#x#y){display:flex;align-items:center;gap:12px;width:100%;min-width:0;min-height:64px;margin:0;padding:10px 14px;border:0;border-radius:0;background:transparent;box-shadow:none;color:var(--ink);text-align:start;font-weight:400}
:host main .chat-entry+.chat-entry:not(#x#y){border-top:1px solid var(--line)}
:host main .chat-entry[aria-current=true]:not(#x#y){background:var(--accent-soft)}
:host main .chat-entry:focus-visible:not(#x#y){outline-offset:-3px}
:host main .chat-face{flex:none;display:grid;place-items:center;width:40px;height:40px;border-radius:50%;background:var(--accent-soft);color:var(--accent);font-weight:600;overflow:hidden}
:host main .chat-face svg{width:22px;height:22px}
:host main .chat-face img{width:100%;height:100%;object-fit:cover}
:host main .chat-entry-copy{display:grid;gap:2px;flex:1;min-width:0}
:host main .chat-entry-copy small{color:var(--muted);font-size:var(--fs-label,13px)}
:host main .chat-entry-top{display:flex;align-items:baseline;justify-content:space-between;gap:8px;min-width:0}
:host main .chat-entry-top strong{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:var(--fs-body,15px);font-weight:600}
:host main .chat-entry-top small{flex:none;font-variant-numeric:tabular-nums}
:host main .chat-entry-last{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--muted);font-size:var(--fs-label,13px)}
:host main .chat-room{display:grid;grid-template-rows:auto minmax(0,1fr) auto auto;gap:0;min-width:0;height:clamp(420px,calc(100dvh - 280px),900px);margin:0;padding:0;border:1px solid var(--line);border-radius:var(--page-card-radius);background:var(--surface);overflow:hidden}
:host main .chat-head{display:flex;align-items:center;gap:8px;min-width:0;padding:8px 12px;border-bottom:1px solid var(--line)}
:host main .chat-head h2:not(#x#y){margin:0;font-size:var(--fs-title,17px);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
:host main .chat-head .care-copy{flex:1;min-width:0}
:host main .chat-head .care-copy small{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
:host main .chat-back:not(#x#y){flex:none;display:grid;place-items:center;width:44px;min-width:44px;height:44px;margin:0;padding:0 0 4px;border:0;background:transparent;box-shadow:none;font-size:28px;line-height:1}
:host main .chat-log{display:flex;flex-direction:column;gap:6px;min-height:0;padding:12px;overflow-y:auto;overscroll-behavior:contain;background:var(--soft)}
:host main .chat-log>.caption{margin:auto;text-align:center}
:host main .chat-log>:first-child:not(.caption){margin-top:auto}
:host main .chat-day:not(#x#y){align-self:center;margin:8px 0 4px;color:var(--muted);font-size:12px;font-weight:600}
:host main .chat-bubble[aria-expanded]:not(#x#y)::after{content:none!important;display:none!important}
:host main .chat-older:not(#x#y){align-self:center;margin:0}
:host main .chat-row{display:grid;justify-items:start;align-self:flex-start;gap:2px;max-width:min(86%,560px);min-width:0}
:host main .chat-row.is-mine{justify-items:end;align-self:flex-end}
:host main .chat-name{padding-inline:12px;color:var(--muted);font-size:12px;font-weight:600}
:host main .chat-bubble:not(#x#y){display:block;min-height:44px;max-width:100%;box-sizing:border-box;margin:0;padding:9px 13px 8px;border:1px solid var(--line);border-radius:18px;border-end-start-radius:6px;background:var(--surface);box-shadow:none;color:var(--ink);font-size:var(--fs-body,15px);font-weight:400;line-height:1.45;text-align:start;white-space:normal}
:host main .chat-row.is-mine .chat-bubble:not(#x#y){border-color:transparent;border-end-start-radius:18px;border-end-end-radius:6px;background:var(--accent-soft)}
:host main .chat-bubble:disabled:not(#x#y){opacity:1;color:var(--muted);cursor:default}
:host main .chat-text{white-space:pre-wrap;overflow-wrap:anywhere}
:host main .chat-time{float:inline-end;margin:6px 0 0 12px;color:var(--muted);font-size:12px;font-variant-numeric:tabular-nums}
:host main .chat-quote{display:grid;gap:0;min-width:0;margin-bottom:6px;padding:6px 10px;border-radius:10px;background:color-mix(in srgb,var(--ink) 6%,transparent);font-size:var(--fs-label,13px)}
:host main .chat-quote>span{overflow:hidden;text-overflow:ellipsis;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow-wrap:anywhere}
:host main .chat-reactions{display:flex;gap:4px;margin-top:-6px;padding-inline:8px;position:relative}
:host main .chat-reactions span{padding:2px 8px;border:1px solid var(--line);border-radius:999px;background:var(--surface);font-size:13px}
:host main .chat-state{padding-inline:8px;color:var(--muted);font-size:12px}
:host main .chat-state.care-late{color:var(--warning-ink,var(--danger));font-weight:600}
:host main .chat-tools{display:flex;flex-wrap:wrap;gap:8px;margin:4px 0 6px}
:host main .is-mine .chat-tools{justify-content:flex-end}
:host main .chat-emoji{display:flex;flex-wrap:wrap;gap:2px;padding:0 4px;border:1px solid var(--line);border-radius:999px;background:var(--surface)}
:host main .chat-emoji button:not(#x#y){width:44px;min-width:44px;height:44px;margin:0;padding:0;border:0;border-radius:50%;background:transparent;box-shadow:none;font-size:20px}
:host main .chat-emoji button[aria-pressed=true]:not(#x#y){background:var(--accent-soft)}
:host main .chat-tools>button:not(#x#y){margin:0}
:host main .chat-row .chat-bubble.is-bare:not(#x#y#z){min-height:28px;padding:2px 8px;border-color:transparent;background:transparent}
:host main .child-messages .chat-entry:not(#x#y#z){border-radius:0!important}
:host main .chat-row.has-media .chat-bubble:not(#x#y){border-start-start-radius:6px;border-start-end-radius:6px}
:host main .chat-row.has-media{gap:3px}
.chat-media,.chat-voice{min-width:0;max-width:100%;box-sizing:border-box}
.chat-photo:not(#x#y){display:block;width:min(280px,68vw);max-width:100%;min-height:0;margin:0;padding:0;border:1px solid var(--line);border-radius:18px 18px 6px 6px;background:var(--soft);box-shadow:none;overflow:hidden;cursor:zoom-in}
.chat-photo img{display:block;width:100%;height:100%;object-fit:cover}
.chat-photo img:not([src]){visibility:hidden}
.chat-media-wait{display:block;padding:10px 14px;border:1px dashed var(--control,var(--muted));border-radius:18px;color:var(--ink);font-size:var(--fs-label,13px)}
.chat-voice{display:flex;align-items:center;gap:10px;min-height:52px;padding:4px 14px 4px 4px;border:1px solid var(--line);border-radius:26px;background:var(--surface);color:var(--ink)}
.chat-play:not(#x#y){flex:none;display:grid;place-items:center;width:44px;min-width:44px;height:44px;min-height:44px;margin:0;padding:0;border:0;border-radius:50%;background:var(--accent);box-shadow:none;color:var(--on-accent,var(--onaccent,#fff))}
.chat-play svg{width:22px;height:22px}
.chat-voice progress{flex:1 1 90px;width:110px;min-width:60px;height:6px;border:0;border-radius:999px;background:var(--line);accent-color:var(--accent);appearance:none;overflow:hidden}
.chat-voice progress::-webkit-progress-bar{background:var(--line)}
.chat-voice progress::-webkit-progress-value{background:var(--accent)}
.chat-voice progress::-moz-progress-bar{background:var(--accent)}
.chat-voice-time{flex:none;font-size:var(--fs-label,13px);font-variant-numeric:tabular-nums}
:host main .chat-again:not(#x#y){margin:4px 0}
:host main .chat-icon:not(#x#y){flex:none;display:grid;place-items:center;width:44px;min-width:44px;height:44px;margin:0;padding:0;border:0;border-radius:50%;background:transparent;box-shadow:none;color:var(--ink)}
:host main .chat-icon svg{width:24px;height:24px}
:host main .chat-attach{flex:1 0 100%;display:flex;flex-wrap:wrap;align-items:center;gap:10px;min-width:0}
:host main .chat-attach:empty{display:none}
:host main .chat-attach>img{height:96px;max-width:70%;border-radius:12px;border:1px solid var(--line);object-fit:cover}
:host main .chat-attach .chat-voice{flex:1 1 200px}
:host main .chat-attach>button:not(#x#y){margin:0}
:host main .chat-rec-dot{flex:none;width:12px;height:12px;border-radius:50%;background:var(--danger)}
:host main .chat-rec-time{margin-inline-end:auto;font-variant-numeric:tabular-nums}
:host main .chat-write.is-recording>:not(.chat-attach,.chat-replying):not(#x){display:none}
:host main .chat-members{display:grid;gap:0;min-width:0}
:host main .chat-members .care-row{flex-wrap:nowrap;padding:8px 0}
:host main .chat>.care-editor h2:not(#x#y){margin:0}
.chat-viewer{position:fixed;inset:0;z-index:1000;display:grid;grid-template-rows:minmax(0,1fr) auto;gap:12px;place-items:center;padding:max(12px,var(--safe-area-inset-top,env(safe-area-inset-top,0px))) 12px max(16px,var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px)));box-sizing:border-box;background:rgba(12,12,12,.92)}
.chat-viewer img{max-width:100%;max-height:100%;min-height:0;object-fit:contain;border-radius:8px}
.chat-viewer iframe{width:min(960px,100%);height:100%;border:0;border-radius:8px;background:#fff}
.chat-viewer-name{margin:0;color:#fff;font-size:18px;font-weight:600;text-align:center;overflow-wrap:anywhere}
.chat-viewer-bar{display:flex;flex-wrap:wrap;justify-content:center;gap:12px}
.chat-viewer-bar button:not(#x#y){min-height:48px;margin:0;padding:0 24px}
:host main .chat-error:not(#x#y){margin:0;padding:8px 14px;border-radius:0}
:host main .chat-room>.care-note:not(#x#y){margin:12px}
:host main .chat-write{display:flex;flex-wrap:wrap;align-items:flex-end;gap:8px;padding:10px 12px;border-top:1px solid var(--line);background:var(--surface)}
:host main .chat-write>textarea:not(#x#y){flex:1 1 80px;min-width:0;min-height:44px;max-height:160px;box-sizing:border-box;margin:0;padding:10px 14px;border-radius:22px;line-height:1.45;resize:none}
:host main .chat-write>button:not(#x#y){flex:none;margin:0}
:host main .chat-replying{flex:1 0 100%;display:flex;align-items:center;gap:8px;min-width:0}
:host main .chat-replying .chat-quote{flex:1;margin:0}
:host main .chat-x:not(#x#y){flex:none;display:grid;place-items:center;width:44px;min-width:44px;height:44px;margin:0;padding:0;border:0;border-radius:50%;background:transparent;box-shadow:none;color:var(--muted);font-size:22px;line-height:1}
:host main .message-card .nav-count{margin:0}
:host main .child-messages .chat-room{height:clamp(360px,70dvh,560px)}
:host main[data-kid-theme] .child-messages,:host main[data-kid-theme] .child-medicine,:host main[data-kid-theme] .child-pets,:host main[data-kid-theme] .pet-leash{--ink:var(--kid-ink);--muted:var(--kid-muted);--surface:var(--kid-card);--accent:var(--kid-strong);--onaccent:var(--kid-onstrong);--accent-soft:color-mix(in srgb,var(--kid-strong) 14%,var(--kid-card));--line:color-mix(in srgb,var(--kid-ink) 16%,transparent);--control:var(--kid-muted);--page-card-radius:18px;color:var(--kid-ink)}
@media(max-width:999px){:host main .messages-view:not(.child-messages):has(>.chat.has-room .chat-room)>.pageintro:not(#x#y#z#w){display:none!important}:host main .messages-view:not(.child-messages) .chat-room{height:clamp(420px,calc(100dvh - 176px),900px)}:host([data-look=new]) main .messages-view:not(.child-messages) .chat-room{height:clamp(420px,calc(100dvh - 184px - var(--safe-area-inset-top,env(safe-area-inset-top,0px)) - var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px))),900px)}}
@media(min-width:1000px){:host main .messages-view:not(.child-messages) .chat:has(>.chat-side){grid-template-columns:minmax(260px,340px) minmax(0,1fr);align-items:start}:host main .messages-view:not(.child-messages) .chat.has-room>.chat-side{display:block}:host main .messages-view:not(.child-messages) .chat>.chat-hint:not(#x#y){display:grid;place-items:center;min-height:320px;margin:0;border:1px solid var(--line);border-radius:var(--page-card-radius);background:var(--surface);color:var(--muted)}:host main .messages-view:not(.child-messages) .chat-back:not(#x#y){display:none}}
`;
export const PETS_CSS=String.raw`
:host{--cycle:#a8324f;--cycle-soft:#f6dfe4;--cycle-fertile:#1f6f6b}
:host([data-theme=dark]){--cycle:#f0a3b3;--cycle-soft:#54343b;--cycle-fertile:#8ccfc7}
@media(prefers-color-scheme:dark){:host(:not([data-theme])){--cycle:#f0a3b3;--cycle-soft:#54343b;--cycle-fertile:#8ccfc7}}
/* Pets: profile, duties of today, heat, health, food, costs and the card for a sitter. */
:host main .pet-photo{flex:none;display:inline-grid;place-items:center;overflow:hidden;width:32px;height:32px;border-radius:50%;background:var(--accent-soft);color:var(--accent)}
:host main .pet-photo img,:host main .pet-photo svg{display:block;width:100%;height:100%;object-fit:cover}
:host main .pet-photo svg{width:68%;height:68%}
/* Next to the people of a trip a pet has the same size as they have. */
:host main .pet-photo.trip-pet{width:26px;height:26px;box-shadow:0 0 0 2px var(--surface)}
:host main .pet-photo>span{font-size:18px;line-height:1}
:host main .pet-photo.is-large{width:72px;height:72px;border-radius:22px}
:host main .pet-face:not(#x#y){position:relative;flex:none;width:72px;height:72px;min-width:0;min-height:0;margin:0;padding:0;border:0;border-radius:22px;background:transparent;box-shadow:none}
:host main .pet-face-badge{position:absolute;inset-block-end:-6px;inset-inline-end:-6px;display:grid;place-items:center;box-sizing:border-box;width:28px;height:28px;border:2px solid var(--surface);border-radius:50%;background:var(--accent);color:var(--onaccent,#fff)}
:host main .pet-face-badge svg{width:15px;height:15px}
:host main .pet-hero{display:flex;align-items:center;gap:12px 16px;padding:16px;border:1px solid var(--line);border-radius:var(--page-card-radius);background:var(--surface)}
:host main .pet-facts>span{display:inline-block;max-width:100%}
:host main .pet-hero h2:not(#x#y){margin:0;font-size:22px;letter-spacing:-.01em;overflow-wrap:anywhere}
:host main .pet-hero .pet-facts:not(#x#y){margin:0;color:var(--muted);font-size:14px;line-height:1.45}
:host main .pet-hero .pet-card-link:not(#x#y){justify-self:start;margin:6px 0 0;min-height:44px;padding:0 16px;border-radius:999px;border-color:var(--line);font-size:var(--fs-label,13px)}
:host main .pet-duty>.care-copy{flex-basis:110px}
:host main .pet-switch>button:not(#x#y){display:inline-flex;align-items:center;gap:8px;margin:0;padding-inline:6px 16px}
:host main .pets-view .segmented.pet-tabs:not(#x#y){display:flex;max-width:640px}
:host main .pets-view .pet-tabs>button:not(#x#y){flex:1 1 auto;min-width:0;padding-inline:8px}
:host main .pets-view .care-section>.care-footer:not(:first-child){margin-top:12px}
:host main .pets-view .care-section>.cyc-status{margin-top:8px}
:host main .pets-view .cyc-status-text>p:not(.cyc-phase):not(#x#y){font-size:14px;line-height:1.5}
:host main .pets-view .cyc-facts{margin-top:12px}
:host main .pets-view .cyc-facts dt{flex:1 1 160px}
:host main .pets-view .care-section>.cyc-ask{margin-top:12px}
:host main .pets-view .care-section>.cyc-ask>button:not(.cyc-quiet){justify-self:start}
:host main .pets-view .care-section>p:not(.caption):not(.error):not(#x#y){margin:4px 0;font-size:14px;line-height:1.5}
:host main .pets-view .care-section>.care-chips{margin:8px 0}
:host main .pets-view .pet-level{display:grid;grid-template-columns:repeat(3,minmax(0,1fr))}
:host main .pets-view .pet-level>button:not(#x#y){min-width:0;margin:0;padding-inline:8px}
:host main .pets-view .pet-level>button:last-child:not(#x#y){grid-column:span 2}
:host main .pets-view .pet-start{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}
:host main .pets-view .pet-start>button:not(#x#y){min-width:0;margin:0;padding-inline:8px}
:host main .pets-view .pet-start>button:last-child:nth-child(odd):not(#x#y){grid-column:1/-1}
:host main .pets-view :is(.care-section,.cyc-entry) a:not(#x#y){display:inline-flex;align-items:center;min-height:44px;color:var(--accent);font-size:14px;font-weight:600;text-underline-offset:3px}
:host main .pets-view .pet-how:not(#x#y){padding-block:8px}
:host main .pets-view .pet-how .care-hint:not(#x#y){margin:0;font-size:14px;line-height:1.5}
:host main .pets-view .pet-form:not(#x#y){display:grid;gap:12px;align-items:stretch}
:host main .pets-view .pet-form>.care-chips>button:not(#x#y){background:var(--surface)}
:host main .pets-view :is(.care-fields,.care-given) textarea:not(#x#y){width:100%;box-sizing:border-box;min-height:88px;margin:6px 0 0}
:host main .pets-view .pet-form:not(#x#y){margin-top:12px}
:host main .pets-view .care-fields small{color:var(--muted);font-weight:400;line-height:1.4}
:host main .pet-plan{position:relative;padding:12px;border-radius:14px;background:var(--tonal,var(--soft))}
:host main .pet-plan>.care-fields{grid-template-columns:repeat(2,minmax(0,1fr))}
:host main .pet-plan>.care-fields>:first-child:not(#x#y){grid-column:1/-1;width:auto;margin-inline-end:52px}
:host main .pet-plan>.care-fields>:last-child:nth-child(even){grid-column:1/-1}
:host main .pet-plan>.care-remove:not(#x#y){position:absolute;inset-block-start:32px;inset-inline-end:12px;margin:0;background:var(--surface)}
:host main .pet-picture{display:flex;flex-wrap:wrap;align-items:center;gap:12px 16px}
:host main .pet-weight{display:grid;gap:2px;margin:4px 0 12px}
:host main .pet-weight small{color:var(--muted);font-size:var(--fs-label,13px)}
:host main .pet-cost{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 12px;padding:8px 0;font-size:14px}
:host main .pet-bar{grid-column:1/-1;height:8px;border-radius:4px;background:color-mix(in srgb,var(--ink) 10%,var(--surface));overflow:hidden}
:host main .pet-bar::before{content:'';display:block;width:var(--share);height:100%;border-radius:4px;background:var(--accent)}
:host main .pet-amount{font-size:var(--fs-body,15px);font-weight:600;font-variant-numeric:tabular-nums;white-space:nowrap}
:host main .pet-fold{flex:1 0 100%}
:host main .pet-notes small{line-height:1.5;overflow-wrap:anywhere}
:host main .pet-vet-name:not(#x#y){margin:0 0 4px;font-size:17px;font-weight:650;color:var(--ink);overflow-wrap:anywhere}
@media(min-width:760px){:host main .pet-vet-fields:not(#x#y#z){grid-template-columns:repeat(2,minmax(0,1fr));align-items:start}}
:host main .pet-vet-line .care-copy>a:not(#x#y),:host main .pet-vet-line .care-copy>p:not(#x#y){margin:0;font-size:16px;line-height:1.45;white-space:pre-line;overflow-wrap:anywhere}
:host main .pet-vet-line .care-copy>a:not(#x#y){display:flex;align-items:center;min-height:44px;color:var(--accent);font-weight:600;text-decoration:none}
:host main .pet-sheet{display:grid;gap:16px;margin:12px 0 4px;padding:20px;border:1px solid var(--line);border-radius:16px;background:var(--bg)}
:host main .pet-sheet-head{display:flex;align-items:center;gap:12px}
:host main .pet-sheet h3:not(#x#y),:host main .pet-sheet h4:not(#x#y),:host main .pet-sheet p:not(#x#y){margin:0}
:host main .pet-sheet h3:not(#x#y){font-size:20px}
:host main .pet-sheet h4:not(#x#y){font-size:var(--fs-label,13px);color:var(--muted);font-weight:600}
:host main .pet-sheet p:not(#x#y){font-size:15px;line-height:1.5;white-space:pre-line;overflow-wrap:anywhere}
:host main .pet-bring select:not(#x#y){min-width:0;width:auto;max-width:100%;margin:0}
@media(max-width:620px){:host main .pet-bring .care-actions{flex:1 1 100%;flex-wrap:wrap}:host main .pet-bring .care-actions>*{flex:1 1 140px}}
:host main .pet-leash:not(#x#y){display:flex;align-items:center;gap:8px 12px;margin:0 0 16px;padding:12px 8px 12px 16px;border:1px solid color-mix(in srgb,var(--cycle) 28%,var(--cycle-soft));border-radius:var(--page-card-radius);background:var(--cycle-soft);color:var(--ink);box-shadow:none}
:host main[data-kid-theme] .pet-leash:not(#x#y){background:var(--kid-card);border-color:var(--cycle)}
:host main .pets-view>.pet-leash:not(#x#y){margin:0;padding-inline-end:16px}
:host main .pet-leash-text{display:grid;gap:2px;flex:1 1 0;min-width:0;font-size:var(--fs-body,15px);line-height:1.35;overflow-wrap:anywhere}
:host main .pet-leash-text small{font-size:var(--fs-label,13px)}
:host main .pet-leash>button:not(#x#y){margin:0;background:var(--surface)}
:host main .pet-leash>.pet-leash-close:not(#x#y){width:44px;min-width:44px;padding:0;border-color:transparent;background:transparent;font-size:20px}
:host main .child-pets .child-pet{display:flex;align-items:center;gap:10px;padding-top:12px}
:host main .child-pets .care-row{padding-block:10px}
:host main .child-pets .child-pet h3:not(#x#y){margin:0;font-size:18px}
:host .wall-top>.wall-when{order:0}
:host .wall-saver .wall-alerts.is-calm{padding:0;border-radius:0;background:none}
:host .wall-saver .wall-alerts.is-calm>.wall-leash{justify-self:start;align-self:flex-start}
:host .wall-top>.wall-alerts.is-calm{order:1;margin-inline-end:auto}
:host .wall-top>.wall-alerts.is-calm~:not(.wall-when){order:2}
:host .wall-leash{display:flex;flex-wrap:wrap;gap:0 10px;padding:10px 16px;border-radius:16px;background:var(--cycle-soft);color:var(--ink,#1d1d1f);font-size:calc(clamp(17px,1.4vw,20px)*var(--wall-text-scale,1))}
:host .wall-leash>span+span{font-weight:500}
:host .room>.wall-leash{justify-self:center;align-self:center}
:host .wall[data-wall-eink=true] .wall-leash{background:#fff;color:#000;border:2px solid #000}
`;
export const HOME089_CSS=String.raw`
/* Points back to zero: people below each other, the way back on the right. */
:host main .points-people{display:grid;gap:4px;min-width:0}
:host main .points-row{display:flex;flex-wrap:wrap;align-items:center;gap:4px 12px;min-width:0}
:host main .points-row>.checkline{flex:1 1 200px;min-width:0}
:host main .points-people .checkline:not(#x#y){min-height:52px;margin:0}
:host main .studio-start-options label.studio-evening{display:flex;align-items:center;gap:10px;min-height:44px}
:host main .studio-start-options label.studio-evening input{flex:none;width:20px;height:20px;margin:0}
:host .tomorrow-other:not(#x){min-height:44px;padding:0 16px;border:1px solid var(--btn-line,var(--line));border-radius:999px;background:transparent;color:var(--ink);font-size:var(--fs-label,13px);font-weight:600}

/* Tomorrow at a glance: one card on the start page, in the studio and on the wall. */
:host .tomorrow-card:not(#x#y){display:grid;gap:12px;min-width:0;margin:0;padding:16px;border:1px solid var(--tile-hairline,var(--line));border-radius:var(--page-card-radius,20px);background:var(--surface);color:var(--ink)}
:host main .tomorrow-card:not(#x#y):not(.is-wall){margin-block-end:16px}
:host .tomorrow-card.is-wall:not(#x#y){padding:0;border:0;border-radius:0;background:transparent}
:host .tomorrow-head{display:flex;align-items:center;gap:12px;min-width:0}
:host .tomorrow-head>.workspace-icon{flex:none;display:grid;place-items:center;width:36px;height:36px;border-radius:50%;background:var(--accent-soft)}
:host .tomorrow-head svg{width:18px;height:18px}
:host .tomorrow-head>div{display:grid;gap:2px;min-width:0}
:host .tomorrow-head h3:not(#x#y){margin:0;font-size:var(--fs-title,17px);line-height:1.3}
:host .tomorrow-head small:not(#x#y){margin:0}
:host .tomorrow-head>div{flex:1}
:host .tomorrow-list{display:grid;margin:0;min-width:0}
:host .tomorrow-row{display:grid;grid-template-columns:minmax(88px,20%) minmax(0,1fr);gap:4px 12px;min-width:0;padding-block:10px;border-top:1px solid var(--tile-hairline,var(--line))}
:host .tomorrow-row:first-child{border-top:0;padding-top:0}
:host .tomorrow-row:last-child{padding-bottom:0}
:host .tomorrow-row>dt{margin:0;font-size:13px;font-weight:600;line-height:20px;color:var(--muted);hyphens:auto;overflow-wrap:break-word}
:host .tomorrow-row>dd{display:grid;gap:6px;margin:0;min-width:0}
:host .tomorrow-line{display:flex;flex-wrap:wrap;align-items:baseline;gap:0 10px;min-width:0;font-size:var(--fs-body,15px);line-height:20px;overflow-wrap:anywhere}
:host .tomorrow-line>span{font-weight:600;min-width:0}
:host .tomorrow-chips{display:flex;flex-wrap:wrap;gap:6px;margin:0;padding:0;list-style:none}
:host .tomorrow-chips>li{padding:3px 10px;border-radius:999px;background:var(--soft);font-size:14px;line-height:20px;overflow-wrap:anywhere}
:host .is-wall .tomorrow-row{grid-template-columns:minmax(0,1fr)}
:host .tomorrow-card small:not(#x#y){display:block;margin:0;font-size:13px;line-height:1.35;color:var(--muted)}
:host .tomorrow-chips small:not(#x#y){display:inline;white-space:nowrap}
:host .tomorrow-line em{font-style:normal;white-space:nowrap;font-size:12px;font-weight:600;padding:2px 8px;border-radius:999px;background:var(--accent-soft);color:var(--ink)}
:host .tomorrow-card button:not(#x#y){width:auto;min-height:44px;margin:0;justify-self:start}
:host .tomorrow-actions{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;min-width:0}
:host .tomorrow-actions>small:not(#x#y){flex:1 1 200px}
:host .tomorrow-card p:not(#x#y){margin:0}
:host .tomorrow-empty{color:var(--muted)}
:host .wall .tomorrow-line{font-size:clamp(17px,1.4vw,20px)}
:host .wall .tomorrow-card small:not(#x#y),:host .wall .tomorrow-card dt:not(#x#y){font-size:15px}
:host .wall .tomorrow-card button:not(#x#y){min-height:52px;font-size:17px;border-radius:999px;padding-inline:20px}
/* Devices, lights and voice: settings, the guided form and running rewards. */
:host .home-devices:not(#x#y){display:grid;gap:28px;min-width:0}
:host .home-devices-part{display:grid;gap:12px;min-width:0;justify-items:start}
:host .home-devices-part+.home-devices-part{padding-block-start:24px;border-block-start:1px solid var(--line)}
:host .home-devices-part>*{min-width:0;max-width:100%}
:host .home-devices-part>:is(label,details,fieldset,ul,.device-task-pair):not(#x#y){width:100%;margin:0}
:host .home-devices-part>h3:not(#x#y),:host .home-devices-part>p:not(#x#y),:host .home-devices-part>small:not(#x#y){margin:0}
:host .home-devices-part>p{max-width:62ch;color:var(--muted)}
:host .home-devices-part>button:not(#x#y){width:auto;min-height:44px;margin:0}
:host .home-devices-set:not(#x#y){display:grid;gap:4px;min-width:0;margin:0;padding:0;border:0}
:host .home-devices-part .checkline:not(.setting-switch):not(#x#y){margin:0;padding:0;min-height:44px}
:host .home-devices-part .settings-field small:not(#x#y){margin:0;font-size:13px;font-weight:400}
:host .home-devices-set>legend:not(#x#y){padding:0;margin-block-end:4px;font-size:15px;font-weight:600}
:host .home-devices-part .settings-field{display:grid;gap:6px}
:host .home-devices-list:not(#x#y){display:grid;gap:0;margin:0;padding:0;list-style:none}
:host .home-devices-list>li{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 16px;padding-block:12px;border-block-end:1px solid var(--line)}
:host .home-devices-list>li>div:first-child{display:grid;gap:2px;flex:1 1 220px;min-width:0;overflow-wrap:anywhere}
:host .home-devices-list small:not(#x#y){margin:0;color:var(--muted)}
:host .home-devices-actions{display:flex;flex-wrap:wrap;gap:8px}
:host .home-devices-actions button:not(#x#y){width:auto;min-height:44px;margin:0}
:host .device-task-pair{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr));gap:12px 16px;min-width:0;align-items:end}
/* Safari counts the full length of a long option as overflow of the select. The inline padding keeps the focus outline visible. */
:host .device-task-dialog>form{display:grid;grid-template-columns:minmax(0,1fr);gap:16px;min-width:0;margin-inline:-6px;padding-inline:6px;overflow-x:clip}
:host .device-task-dialog>form>*:not(#x#y){margin:0;min-width:0}
:host .device-task-dialog .settings-field{display:grid;grid-template-columns:minmax(0,1fr);gap:6px;min-width:0;margin:0}
:host .device-task-part{display:grid;grid-template-columns:minmax(0,1fr);gap:8px;min-width:0}
:host .device-task-dialog input:not([type=checkbox]):not(#x#y),:host .device-task-dialog select:not([type=checkbox]):not(#x#y){box-sizing:border-box;width:100%;min-width:0;max-width:100%;margin:0}
:host .device-task-dialog small:not(#x#y){margin:0;font-size:13px;font-weight:400;color:var(--muted);line-height:1.4}
:host .device-task-kinds{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
:host .device-task-kinds>button:not(#x#y){display:grid;justify-items:center;gap:4px;min-height:76px;margin:0;padding:10px 8px;border:1px solid var(--line);border-radius:16px;font-weight:600;background:var(--surface);color:var(--ink);font-size:14px;line-height:1.25;overflow-wrap:anywhere}
:host .device-task-kinds>button>span:first-child{font-size:24px;line-height:1.2}
:host .device-task-kinds>button[aria-pressed=true]:not(#x#y){border-color:var(--accent);background:var(--accent-soft);box-shadow:inset 0 0 0 1px var(--accent)}
:host .device-task-dialog .dialog-error:empty{display:none}
${REWARD089_CSS}
/* 0.93.0-beta.7 shopping budget: total in the title line, field and button on one line, monthly amount folded away */
:host main .shopping-budget:has(>.shopping-budget-body):not(#x#y){display:block}
:host main .shopping-budget:has(>.shopping-budget-body)>summary:not(#x#y){padding-block:6px}
:host main .shopping-budget>summary>.shopping-budget-total:not(#x#y){margin-left:auto;padding-left:8px;font-size:15px;font-weight:600;font-variant-numeric:tabular-nums;text-align:right}
:host main .shopping-budget-body:not(#x#y){display:grid;gap:16px;padding-top:4px}
:host main .shopping-budget-state:not(#x#y){display:grid;gap:8px}
:host main .shopping-budget-body p:not(#x#y){margin:0;font-size:13px;line-height:1.45}
:host main .shopping-budget-log:not(#x#y){display:grid;gap:4px}
:host main .shopping-budget-log .checkline[hidden]:not(#x#y#z){display:none}
:host main .owner-line:not(#x#y){color:var(--accent);font-weight:600}
:host main .shopping-budget-log .checkline:not(#x#y){display:flex;align-items:center;gap:12px;min-height:44px;margin:0;padding:0;justify-self:start}
:host main .shopping-budget-entry:not(#x#y){display:flex;flex-wrap:wrap;align-items:flex-end;gap:12px}
:host main .shopping-budget-entry>label:not(#x#y){flex:1 1 130px;min-width:0;max-width:360px;margin:0;white-space:nowrap}
:host main .shopping-budget-entry>button:not(#x#y){flex:none;margin:0;min-height:44px}
:host main .shopping-budget-list>h3:not(#x#y){margin:0;font-size:15px;font-weight:600}
:host main .shopping-budget-list>h3+.advice-row:not(#x#y){border-top:0}
:host main .shopping-budget-limit:not(#x#y){margin:0;padding:0;border:0;border-top:1px solid var(--line);background:none}
:host main .shopping-budget-limit>summary:not(#x#y){display:flex;align-items:center;gap:8px;min-height:48px;padding:0;font-size:15px;font-weight:600;cursor:pointer}
:host main .shopping-budget-limit[open]:not(#x#y){padding-bottom:4px}
/* A menu icon always has its size, wherever it is used. */
:host .ah-menu-icon{flex:none;width:20px;height:20px}
/* Header: only the plus button is filled, menu, theme and more look the same in light and dark. */
:host header>button[data-action=menu]:not(#x#y),:host header .header-more>summary:not(#x#y){background:transparent;border-color:transparent;box-shadow:none}
@media(hover:hover){:host header>button[data-action=menu]:not(#x#y):hover,:host header .header-more>summary:not(#x#y):hover,:host header .workspace-header-theme:not(#x#y):hover{background:var(--tonal)}}
:host header .header-more[open]>summary:not(#x#y){background:var(--tonal)}
${CARE_CSS}
${FLAT_CSS}
/* Nothing could be loaded: one calm card with the way on. */
:host main .start-problem:not(#x#y){display:grid;gap:12px;max-width:560px;margin:24px auto;padding:20px}
:host main .start-problem>h2:not(#x#y),:host main .start-problem>p:not(#x#y){margin:0}
:host main .start-problem-actions:not(#x#y){display:flex;flex-wrap:wrap;gap:8px}
:host main .start-problem-actions>button:not(#x#y),:host main .start-problem-actions>a:not(#x#y){display:inline-flex;align-items:center;justify-content:center;min-height:44px;margin:0}
:host main .start-problem-actions>button:not(#x#y#z#w){background:var(--accent)!important;border:1px solid transparent!important;color:var(--onaccent,#fff)!important}
:host main .start-problem-actions>a:not(#x#y#z#w){padding:8px 16px;border:1px solid var(--btn-line);border-radius:12px;color:var(--ink);font-weight:600;text-decoration:none}
:host main .start-problem details:not(#x#y){margin:0;padding:0;border:0;background:none}
:host main .start-problem details>summary:not(#x#y){display:flex;align-items:center;min-height:44px;color:var(--muted);font-size:14px;cursor:pointer}
:host main .start-problem details>p:not(#x#y){margin:0;font-size:14px;overflow-wrap:anywhere}
/* Cycle diary. Colour is never the only sign: a filled day, a dashed day and a line below mean different things. */
:host main .cyc-columns{display:grid;gap:16px;align-items:start;min-width:0}
:host main .cyc-column{display:grid;gap:16px;min-width:0}
@media(min-width:1100px){:host main .cyc-columns{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}}
:host main :is(.cyc-column,.cyc-tiles)>section:not(#x#y),:host main :is(.cyc-column,.cyc-tiles)>p:not(#x#y),:host main :is(.cyc-column,.cyc-tiles)>details:not(#x#y){margin:0}
:host main .care-view>.studio-toolbar[hidden]:not(#x#y){position:absolute}
:host main .care-view>.pageintro:not(#x#y){margin-bottom:-4px}
:host main .cyc-status-text>.cyc-phase:not(#x#y#z){color:var(--ink)}
:host main .search-controls>label:not(#x#y){margin:0}
:host main .challenge-profile .head>.level-pill:not(#x#y#z){flex:none;background:none}
:host main .finance-secondary-add:not(#x#y#z),:host main .catalog-edit-action:not(#x#y#z){font-size:var(--fs-body,15px);font-weight:600;min-height:44px}
@media(min-width:701px){:host main.kitchen-shopping-page .shopping-item-text>small{grid-column:1}:host main.kitchen-shopping-page .shopping-item-text>.shopping-item-quantity{grid-column:2;grid-row:1/span 2}}
:host main .cycle-view .care-section{gap:12px;min-width:0}
:host main .cycle-view .care-section>h2:not(#x#y),:host main .cycle-view .care-section>h3:not(#x#y),:host main .cycle-view .care-section>p:not(#x#y){margin:0}
:host main .cycle-view .care-section>h3:not(#x#y){font-size:var(--fs-title,17px);margin-top:8px}
:host main .cyc-big{font-size:28px;font-weight:720;letter-spacing:-.02em;line-height:1.1}
:host main .cyc-phase:not(#x){font-size:var(--fs-title,17px);font-weight:600}
:host main .cyc-status{display:flex;align-items:center;gap:20px;min-width:0}
:host main .cyc-status-text{display:grid;gap:6px;flex:1 1 0;min-width:0}
:host main :is(.cycle-view,.pets-view) :is(.cyc-status-text,.cyc-next,.cyc-ask,.cyc-day-head,.cyc-fold-body,.cyc-found,.care-part)>p:not(#x#y),:host main :is(.cycle-view,.pets-view) :is(.cyc-status-text,.cyc-next,.cyc-ask,.cyc-day-head,.cyc-fold-body,.cyc-found,.care-part)>h3:not(#x#y),:host main :is(.cycle-view,.pets-view) :is(.cyc-status-text,.cyc-next,.cyc-ask,.cyc-day-head,.cyc-fold-body,.cyc-found,.care-part)>h4:not(#x#y){margin:0}
:host main .cyc-ring{position:relative;flex:none;width:144px;height:144px}
:host main .cyc-ring-pic,:host main .cyc-ring-pic svg{display:block;width:100%;height:100%}
:host main .cyc-ring circle{stroke-width:11}
:host main .cyc-ring-track{stroke:var(--line)}
:host main .cyc-ring-past{stroke:color-mix(in srgb,var(--ink) 28%,var(--surface))}
:host main .cyc-ring-period{stroke:var(--cycle)}
:host main .cyc-ring .cyc-ring-fertile{stroke:var(--cycle-fertile);stroke-width:3}
:host main .cyc-ring .cyc-ring-today{fill:var(--surface);stroke:var(--ink);stroke-width:4}
:host main .cyc-ring-text{position:absolute;inset:0;display:grid;place-content:center;justify-items:center;gap:2px;text-align:center}
:host main .cyc-ring-text .cyc-big:not(#x#y){font-size:24px}
:host main .cyc-ring-text small{color:var(--muted);font-size:var(--fs-label,13px)}
:host main .cyc-next{display:grid;gap:4px}
:host main .cyc-next>p:not(#x#y){font-weight:600;color:var(--ink)}
:host main .cyc-start:not(#x#y){gap:20px}
:host main .cyc-next>small{color:var(--muted);font-size:var(--fs-label,13px);line-height:1.45}
:host main .cyc-ask{display:grid;gap:12px;min-width:0}
:host main .cyc-ask:not(:only-child){padding-top:16px;border-top:1px solid var(--line)}
:host main .cyc-ask>h3:not(#x#y){font-size:var(--fs-title,17px)}
:host main .cyc-ask>button:not(.cyc-quiet){justify-self:start}
:host main .cyc-answers{display:flex;flex-wrap:wrap;gap:8px}
:host main .cyc-answers>button:not(#x#y){flex:1 1 auto;margin:0;padding-inline:14px}
:host main .cycle-view .cyc-said:not(#x#y){margin:0;padding:10px 14px;border-radius:12px;background:var(--tonal,var(--soft));font-size:var(--fs-label,13px);line-height:1.45}
:host main .cyc-quiet:not(#x#y){justify-self:center;margin:0;min-height:44px;padding:0 16px;border:0!important;background:transparent!important;box-shadow:none;color:var(--muted);font-size:var(--fs-label,13px);font-weight:600;text-decoration:underline;text-underline-offset:3px}
:host main .cyc-month{display:grid;gap:12px;min-width:0}
:host main .cyc-month-head{display:grid;grid-template-columns:44px minmax(0,1fr) 44px;align-items:center;gap:8px;text-align:center}
:host main .cyc-month-head h3:not(#x#y){margin:0;font-size:var(--fs-title,17px)}
:host main .cyc-step:not(#x#y){width:44px;min-width:44px;padding:0;font-size:22px;border:1px solid var(--btn-line,var(--line));border-radius:999px;background:transparent}
:host main .cyc-grid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px}
:host main .cyc-weekday{text-align:center;color:var(--muted);font-size:12px;font-weight:600}
:host main .cyc-day:not(#x#y){position:relative;display:grid;place-items:center;min-width:0;width:100%;min-height:44px;margin:0;padding:0;border:1px solid transparent;border-radius:12px;background:transparent;color:var(--ink);font-size:var(--fs-body,15px);font-weight:500;font-variant-numeric:tabular-nums;box-shadow:none}
:host main button.cyc-day:not(#x#y):not(:disabled):hover{background:var(--soft)}
:host main .cyc-day:disabled:not(#x#y){opacity:1;color:var(--muted)}
:host main .cyc-day.is-today:not(#x#y){font-weight:750;text-decoration:underline;text-underline-offset:4px;text-decoration-thickness:2px}
:host main .cyc-day.is-period:not(#x#y),:host main .cyc-key.is-period{background:var(--cycle-soft);border-color:var(--cycle)}
:host main .cyc-day.is-spotting:not(#x#y){border:1px dotted var(--cycle)}
:host main .cyc-day.is-soon:not(#x#y),:host main .cyc-key.is-soon{border:1px dotted var(--cycle);background:color-mix(in srgb,var(--cycle-soft) 35%,var(--surface))}
:host main .cyc-day.is-range:not(#x#y){background:var(--accent-soft);border-color:var(--accent);color:var(--accent);font-weight:700}
:host main .cyc-day.is-expected:not(#x#y),:host main .cyc-key.is-expected{border:1.5px dashed var(--cycle)}
:host main .cyc-day.is-fertile::before{content:'';position:absolute;inset:auto 20% 3px;height:3px;border-radius:3px;background:var(--cycle-fertile)}
:host main .cyc-day.is-ovulation::before{inset:auto calc(50% - 4px) 2px;height:8px;border-radius:50%}
:host main .cyc-day.has-entry::after{content:'';position:absolute;top:4px;inset-inline-end:5px;width:6px;height:6px;border-radius:50%;background:var(--accent)}
:host main .cyc-day[aria-pressed=true]:not(#x#y){outline:3px solid var(--accent);outline-offset:-1px}
:host main .cyc-legend{display:flex;flex-wrap:wrap;gap:8px 16px;font-size:var(--fs-label,13px);color:var(--muted)}
:host main .cyc-legend>span{display:inline-flex;align-items:center;gap:6px}
:host main .cyc-key{display:inline-block;box-sizing:border-box;width:16px;height:16px;border:1px solid transparent;border-radius:5px}
:host main .cyc-key.is-fertile{height:3px;background:var(--cycle-fertile)}
:host main .cyc-key.has-entry{width:7px;height:7px;border-radius:50%;background:var(--accent)}
:host main .cyc-entry{gap:20px!important}
:host main .cyc-day-head{display:grid;grid-template-columns:44px minmax(0,1fr) 44px;align-items:center;gap:8px;text-align:center}
:host main .cyc-day-head h2:not(#x#y){margin:0;font-size:var(--fs-title,18px)}
:host main .cyc-day-head h2:focus{outline:none;scroll-margin-block-end:45vh}
:host main .cyc-day-head small{color:var(--muted);font-size:var(--fs-label,13px)}
:host main .cyc-day-head+.care-hint:not(#x#y){margin-top:-8px;text-align:center}
:host main .cyc-fill{fill:currentColor;opacity:.55}
:host main [data-cycle-part=flow] .cyc-fill{fill:var(--cycle);opacity:1}
:host main .cyc-picks{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(146px,100%),1fr));gap:8px}
:host main .cyc-picks>button:not(#x#y){display:flex;align-items:center;justify-content:flex-start;gap:8px;min-width:0;min-height:48px;margin:0;padding:8px 10px;border-radius:14px!important;text-align:start;font-size:13px;font-weight:600;line-height:1.3;white-space:normal;overflow-wrap:break-word;hyphens:manual}
:host main .cyc-picks>button>span{min-width:0}
:host main .cyc-picks>button>i{flex:none;box-sizing:border-box;width:20px;height:20px;border:1.5px solid var(--control,var(--muted));border-radius:50%}
:host main .cyc-picks>button[aria-pressed=true]:not(#x#y){background:var(--accent-soft)!important;border-color:var(--accent)!important;color:var(--accent)!important}
:host main .cyc-picks>button[aria-pressed=true]>i{border-color:var(--accent);background:var(--accent);position:relative}
:host main .cyc-picks>button[aria-pressed=true]>i::after{content:'';position:absolute;left:5.5px;top:2px;width:4px;height:9px;border:solid var(--onaccent,#fff);border-width:0 2px 2px 0;transform:rotate(45deg)}
:host main .cyc-folds{display:grid;min-width:0;border-block:1px solid var(--line)}
:host main .cyc-fold{min-width:0;margin:0;padding:0;border:0;background:none}
:host main .cyc-folds>.cyc-fold+.cyc-fold{border-top:1px solid var(--line)}
:host main .cyc-fold>summary:not(#x#y){display:flex;align-items:center;gap:12px;min-height:60px;padding:8px 0;list-style:none;cursor:pointer;font-weight:400}
:host main .cyc-fold>summary::-webkit-details-marker{display:none}
:host main .cyc-fold>summary::before{content:none!important}
:host main .cyc-fold>summary::after{content:'';flex:none;width:8px;height:8px;margin:0 6px 4px auto;border:solid var(--muted);border-width:0 2px 2px 0;transform:rotate(45deg);transition:transform .15s}
:host main .cyc-fold[open]>summary::after{margin-bottom:-4px;transform:rotate(-135deg)}
:host main .cyc-fold-icon{flex:none;display:grid;place-items:center;width:36px;height:36px;border-radius:12px;background:var(--tonal,var(--soft));color:var(--ink)}
:host main .cyc-fold-icon svg{width:20px;height:20px}
:host main .cyc-fold-text{display:grid;gap:2px;min-width:0}
:host main .cyc-fold-text strong{font-size:var(--fs-body,15px);font-weight:600}
:host main .cyc-fold-text small{overflow:hidden;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;color:var(--muted);font-size:var(--fs-label,13px);line-height:1.4;overflow-wrap:anywhere}
:host main .cyc-fold-text small.is-set{color:var(--accent);font-weight:600}
:host main .cyc-fold-body{display:grid;gap:12px;min-width:0;padding:4px 0 20px}
:host main .cyc-fold-body>p:not(.care-hint):not(#x#y){font-size:14px;line-height:1.5}
:host main .cyc-levels{display:grid;gap:8px;padding:12px;border-radius:14px;background:var(--tonal,var(--soft))}
:host main .cyc-levels>h4:not(#x#y){margin:0;font-size:var(--fs-body,15px);font-weight:600}
:host main .cyc-level{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,186px);align-items:center;gap:8px;font-size:13px;font-weight:600;overflow-wrap:break-word}
:host main .cyc-level>.segmented:not(#x#y){display:grid;grid-template-columns:repeat(3,minmax(0,1fr));width:100%;margin:0;background:var(--surface)}
:host main .cyc-level>.segmented>button:not(#x#y){min-width:0;padding-inline:4px;font-size:13px}
:host main .cyc-level>.segmented>button[aria-pressed=true]:not(#x#y){background:var(--accent-soft)!important;color:var(--accent)!important}
@media(max-width:380px){:host main .cyc-level{grid-template-columns:minmax(0,1fr)}}
:host main .cyc-save.is-dirty{position:sticky;bottom:calc(var(--mobile-bar-height,0px) + var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px)) + 16px);z-index:3;margin-inline:-8px;padding:8px;border:1px solid var(--line);border-radius:16px;background:var(--surface);box-shadow:0 6px 20px color-mix(in srgb,var(--ink) 14%,transparent)}
:host main .cyc-save [hidden]{display:none!important}
:host main .cyc-facts{display:grid;gap:0;margin:0}
:host main .cyc-facts>div{display:flex;flex-wrap:wrap;justify-content:space-between;gap:2px 16px;padding:8px 0;border-top:1px solid var(--line)}
:host main .cyc-facts>div:first-child{border-top:0}
:host main .cyc-facts dt{color:var(--muted);font-size:14px}
:host main .cyc-facts dd{margin:0;font-size:14px;font-weight:600;overflow-wrap:anywhere}
:host main .cyc-found{display:grid;gap:12px;padding:16px;border-radius:14px;background:var(--tonal,var(--soft))}
:host main .cyc-found>h3:not(#x#y){margin:0;font-size:var(--fs-title,17px)}
:host main .cyc-found>h3:focus{outline:none}
:host main .cyc-faces{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px}
:host main .cyc-faces>button:not(#x#y){display:grid;justify-items:center;align-content:start;gap:4px;min-width:0;min-height:76px;margin:0;padding:10px 2px;border-radius:14px!important;font-size:12px;line-height:1.25;font-weight:600;white-space:normal}
:host main .cyc-faces>button[aria-pressed=true]:not(#x#y){background:var(--accent-soft)!important;border-color:var(--accent)!important;color:var(--accent)!important}
:host main .cyc-face{flex:none;display:inline-grid}
:host main .cyc-face svg{width:28px;height:28px;display:block}
:host main .cyc-note{display:block;min-width:0}
:host main .cyc-note textarea:not(#x#y){width:100%;box-sizing:border-box;min-height:72px;margin:0}
:host main .cyc-tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(200px,100%),1fr));gap:12px}
:host main .cyc-tiles .care-section{gap:4px}
:host main .cyc-tiles small{color:var(--muted);font-size:var(--fs-label,13px)}
:host main .cyc-tiles strong{font-size:22px;font-weight:700;letter-spacing:-.01em}
:host main .cyc-bar{display:block;width:var(--length);height:10px;margin:4px 0;border-radius:4px;background:color-mix(in srgb,var(--ink) 16%,var(--surface));overflow:hidden}
:host main .cyc-bar i{display:block;width:var(--period);height:100%;background:var(--cycle)}
:host main .cyc-cycle.is-off :is(strong,.cyc-bar){opacity:.6}
:host main .cyc-person+.cyc-person{padding-top:12px;border-top:1px solid var(--line)}
:host main .care-view>.pageintro>.head:empty{display:none}
:host main .cyc-back:not(#x#y){justify-self:start;margin:0;min-height:44px;padding:0 16px;border:1px solid var(--btn-line,var(--line));border-radius:999px;background:var(--surface);color:var(--ink);font-size:var(--fs-label,13px);font-weight:600}
:host main .cyc-settings>.care-part+.care-part{margin-top:4px;padding-top:16px;border-top:1px solid var(--line)}
:host main .todo-list-form>.care-hint{margin-top:-8px}
:host main .cyc-lock .care-given{justify-content:center;background:none;padding:0}
/* Personal to-do lists. */
:host main .todo-dot{flex:none;display:inline-block;width:10px;height:10px;border-radius:50%;background:var(--accent)}
:host main .todo-dot[data-colour=sage]{background:#3f8f78}:host main .todo-dot[data-colour=blue]{background:#3f74c4}:host main .todo-dot[data-colour=violet]{background:#8a62bd}:host main .todo-dot[data-colour=amber]{background:#c08a1e}:host main .todo-dot[data-colour=rose]{background:#c4536b}:host main .todo-dot[data-colour=grey]{background:#80807a}
:host main .todos-view .care-chips>button:not(#x#y){display:inline-flex;align-items:center;gap:8px;margin:0}
:host main .todo-lists small{font-size:12px;font-weight:600;color:inherit;opacity:.85;font-variant-numeric:tabular-nums}
:host main .todo-box{gap:4px}
:host main .todo-head{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;margin-bottom:8px}
:host main .todo-head h2:not(#x#y){margin:0;font-size:var(--fs-headline,20px)}
:host main .todo-head>button{margin-inline-start:auto}
:host main .todo-quick{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;margin:0 0 8px}
:host main .todo-quick input:not(#x#y){width:100%;min-width:0;box-sizing:border-box;margin:0}
:host main .todo-quick>button:not(#x#y){margin:0}
:host main .todo-quick .care-chips{grid-column:1/-1}
:host main .todo-row:not(#x){flex-wrap:wrap;gap:4px 8px;padding:8px 0}
:host main .todo-row>.care-copy{flex:1 1 120px}
:host main .todo-row .care-actions{gap:0}
:host main .todo-check:not(#x#y){flex:none;display:grid;place-items:center;width:44px;min-width:44px;height:44px;margin:0 0 0 -8px;padding:0;border:0;background:transparent!important;box-shadow:none}
:host main .todo-check>span{display:grid;place-items:center;width:24px;height:24px;box-sizing:border-box;border:2px solid var(--control,var(--muted));border-radius:50%;color:transparent}
:host main .todo-check svg{width:14px;height:14px}
:host main .todo-check[aria-checked=true]>span{background:var(--accent);border-color:var(--accent);color:var(--onaccent,#fff)}
:host main .todo-star:not(#x#y){display:grid;place-items:center;width:44px;min-width:44px;height:44px;margin:0;padding:0;border:0;background:transparent!important;color:var(--muted);box-shadow:none}
:host main .todo-star[aria-pressed=true]:not(#x#y){color:var(--accent)}
:host main .todo-star svg{width:20px;height:20px}
:host main .todo-row.is-done strong{text-decoration:line-through}
:host main .todo-note{white-space:pre-line}
${MESSAGES_CSS}
${PETS_CSS}
/* Connected households */
:host main .link-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(380px,100%),1fr));gap:16px;align-items:start;min-width:0}
:host main .link-column{display:grid;gap:16px;min-width:0;align-content:start}
:host main .link-column>.care-section{margin:0}
:host main .link-section{gap:8px;min-width:0;align-content:start}
:host main .link-section>h2:not(#x#y),:host main .link-section>h3:not(#x#y),:host main .link-section>h4:not(#x#y),:host main .link-section>p:not(#x#y){margin:0}
:host main :is(.link-section>h3):not(._):not(#x#y),:host main :is(.link-section .todo-head h3):not(#x#y){margin:0;font-size:var(--fs-title,17px)}
:host main .link-section>h4:not(#x#y){margin-top:8px;font-size:var(--fs-label,13px);color:var(--muted)}
:host main .link-section .todo-head{margin:0;flex-wrap:nowrap}
:host main .link-section>.setting-switch{padding-block:4px}
:host main .link-home .todo-head{flex-wrap:nowrap}
:host main .link-state{display:flex;flex-wrap:wrap;align-items:center;gap:2px 6px}
:host main .link-state .link-synced{white-space:nowrap}
:host main .link-state .link-synced::before{content:"· "}
:host main :is(.link-section,.link-home)>.care-footer{margin-top:4px}
:host main .link-section .care-row:has(>.care-footer){row-gap:12px}
:host main .link-state::before{content:"";flex:none;width:8px;height:8px;border-radius:50%;background:var(--muted)}
:host main .link-state.is-online::before{background:var(--accent)}
:host main .link-facts:not(#x#y){display:grid;gap:8px;margin:0;padding-inline-start:20px;max-width:60ch;text-align:start;color:var(--ink);line-height:1.5}
:host main .link-code{display:block;font-size:clamp(24px,7vw,34px);font-weight:650;letter-spacing:.06em;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
:host main .connected-view>.care-row{padding:12px 16px;border:1px solid var(--line);border-radius:var(--page-card-radius);background:var(--surface)}
:host main .link-top{display:flex;align-items:center;justify-content:space-between;gap:12px}
:host main .link-invite{display:grid;gap:20px;grid-template-columns:auto minmax(0,1fr);align-items:start}
:host main .link-invite img{width:220px;height:220px;border-radius:14px;background:#fff}
:host main .link-invite textarea:not(#x#y),:host main .link-form textarea:not(#x#y){width:100%;min-width:0;box-sizing:border-box;margin:0;font-size:var(--fs-label,13px);line-height:1.4;word-break:break-all}
:host main .link-top h2:not(#x#y),:host main .link-invite p:not(#x#y),:host main .link-check p:not(#x#y){margin:0}
:host main .link-form>label:not(.checkline):not(#x#y),:host main .link-form .care-more>label:not(#x#y){display:grid;gap:6px;margin:0;font-size:var(--fs-label,13px);font-weight:600}
:host main .link-form>label:not(.checkline)>input:not(#x#y),:host main .link-form .care-more>label>input:not(#x#y){width:100%;min-width:0;box-sizing:border-box;margin:0}
:host main .link-form .care-more>label+label:not(#x#y){margin-top:12px}
:host main .link-form [data-link-scan]:not(#x#y){justify-self:start}
:host main .qr-scan{display:grid;gap:12px;justify-items:start}
:host main .qr-scan video{width:100%;max-width:420px;aspect-ratio:1;object-fit:cover;border-radius:14px;background:#000}
:host main .qr-scan p:not(#x#y){margin:0}
:host main .link-section .care-more>label:not(.checkline):not(#x#y){display:grid;gap:6px;margin:0 0 8px;font-size:var(--fs-label,13px);font-weight:600}
@media(max-width:620px){:host main .link-invite{grid-template-columns:1fr;justify-items:center}:host main .link-invite>.care-part{justify-self:stretch}}
:host main .link-dose{padding:10px 0;flex-wrap:nowrap}
:host main .link-dose .care-copy{flex:1 1 auto}
:host main .link-dose-state{flex:none;max-width:50%;padding:4px 10px;border-radius:999px;background:var(--soft);font-size:var(--fs-label,13px);font-weight:600;text-align:center}
:host main .link-dose[data-state=taken] .link-dose-state{background:var(--accent-soft);color:var(--accent)}
:host main .link-dose[data-state=open] .link-dose-state{background:color-mix(in srgb,var(--warning-ink,var(--danger)) 14%,var(--surface));color:var(--warning-ink,var(--danger))}
:host main .link-dose[data-state=unknown] .link-dose-state{border:1px dashed var(--control,var(--muted));background:transparent;color:var(--ink)}
:host main .link-offer{display:grid;gap:12px;padding:12px 14px;border-radius:14px;background:var(--tonal,var(--soft))}
:host main .link-section .stay-next:not(#x#y){margin:0;font-size:var(--fs-body,15px)}
:host main .stay-grid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;min-width:0}
:host main .stay-week{color:var(--muted);font-size:12px;font-weight:600;text-align:center}
:host main .stay-day:not(#x#y){display:grid;justify-items:center;align-content:center;gap:0;min-width:0;min-height:48px;margin:0;padding:4px 2px;border:1px solid var(--line);border-radius:10px;background:var(--surface);box-shadow:none;color:var(--ink);font-weight:400}
:host main .stay-day b{font-size:var(--fs-body,15px);font-weight:600;font-variant-numeric:tabular-nums}
:host main .stay-day small{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11px}
:host main .stay-day[data-us=true]:not(#x#y){border-color:transparent;background:var(--accent-soft)}
:host main .stay-day.is-today:not(#x#y){outline:2px solid var(--accent);outline-offset:-2px}
:host main .stay-day.is-past:not(#x#y){opacity:.6}
:host main .far-calls:not(#x#y){display:grid;gap:8px;margin:0 0 16px;padding:0;border:0;background:none;box-shadow:none}
:host main .far-call{display:flex;flex-wrap:wrap;align-items:center;gap:12px;padding:16px;border-radius:var(--page-card-radius);border:2px solid var(--danger);background:color-mix(in srgb,var(--danger) 10%,var(--surface))}
:host main .far-call>.care-footer{flex:0 1 auto}
@media(max-width:620px){:host main .far-call>.care-footer{flex:1 1 100%}}
:host main .far-call strong{font-size:var(--fs-title,18px)}
:host main .todo-edit:not(#x){display:grid;align-items:stretch;gap:12px}
:host main .todo-edit .care-fields>label.todo-wide{grid-column:1/-1}
:host main .todo-edit textarea:not(#x#y){width:100%;box-sizing:border-box;min-height:72px;margin:0}
:host main .todo-done>button{justify-self:start}
:host main .care-card{display:grid;min-width:0}
:host main .care-card>p:not(#x#y){margin:0}
:host main .room-person{display:grid;gap:12px;padding:4px 0 12px;border-top:1px solid var(--line)}
:host main .room-person>.care-row{padding:8px 0 0}
:host main .room-form{display:grid;gap:12px;padding:12px;border-radius:14px;background:var(--tonal,var(--soft))}
:host main .room-form .care-note:not(#x#y){background:var(--surface)}
:host main .room-settings[open]{display:grid;gap:12px}
:host main :is(.child-medicine,.child-pets) .care-row button{min-height:48px}
:host main .child-room-start{min-height:44px}
/* The Home Assistant app keeps a strip free at the screen edges and fills it with its own colour: continue the page colour there. */
:host{box-shadow:0 var(--safe-area-inset-bottom,0px) 0 0 var(--bg),0 calc(-1*var(--safe-area-inset-top,0px)) 0 0 var(--bg)}
/* The demo: the three dots stay next to the title, and a single small button stays in its row on phones. */
:host main .demo-banner~.pageintro:has(>.page-more):not(#x#y){display:flex;flex-wrap:nowrap;align-items:center;gap:8px 12px}
:host main .demo-banner~.pageintro:has(>.page-more)>div:first-child:not(#x#y){flex:1 1 0;min-width:0}
:host main .demo-banner~section .demo-row:has(>.demo-actions>button:only-child):not(#x#y){flex-flow:row nowrap;align-items:center;justify-content:space-between}
:host main .demo-banner~section .demo-row:has(>.demo-actions>button:only-child)>div:first-child:not(#x#y){flex:1 1 0;min-width:0;width:auto}
:host main .demo-banner~section .demo-row:has(>.demo-actions>button:only-child)>.demo-actions:not(#x#y){flex:none;width:auto;margin:0}
:host main .demo-banner~section>button+label:not(#x#y){margin-block-start:12px}
:host main .demo-banner~section>label+button:not(#x#y){margin-block:12px 4px}
:host main .demo-banner~section>button:has(+.demo-row):not(#x#y){margin-block-end:12px}
/* The demo: one short line on top, three households to choose from and tasks with a real box to tick. */
:host main .demo-compact:not(#x#y){display:flex;flex-flow:row wrap;align-items:center;justify-content:space-between;gap:8px 16px;padding:10px 14px;margin-block-end:12px}
:host main .demo-compact>strong{font-size:14px;font-weight:600}
:host main .demo-compact>.demo-compact-actions:not(#x#y){display:flex;gap:8px;margin:0}
:host main .demo-compact-actions>button:not(#x#y){width:auto;min-width:0;min-height:44px;margin:0;padding:8px 14px}
:host main .demo-homes{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;margin:0 0 8px;padding:4px;border-radius:14px;background:var(--soft)}
:host main .demo-homes>button{min-width:0;min-height:48px;border-radius:10px;font-size:14px;line-height:1.25;overflow-wrap:anywhere}
:host :where(main .demo-homes)>button:not(#a#b#c#d#e#f#g#h){width:auto!important;margin:0!important;padding:6px 8px!important;border:0!important;background:none!important;color:var(--muted)!important;font-weight:500!important;box-shadow:none!important}
:host :where(main .demo-homes)>button[aria-pressed=true]:not(#a#b#c#d#e#f#g#h){background:var(--accent)!important;color:var(--onaccent)!important;font-weight:600!important}
:host main .demo-today-head:not(#x#y){display:flex;align-items:center;justify-content:space-between;gap:12px;margin:0 0 8px}
:host main .demo-today-head>h3:not(#x#y){margin:0}
:host main .demo-today-head>button:not(#x#y){flex:none;width:auto;margin:0}
:host main .demo-today-head+label:not(#x#y){margin:0 0 12px}
:host main .demo-hint{margin:0 0 12px;color:var(--muted);font-size:14px}
:host main .demo-row.demo-task:not(#x#y){display:flex;flex-flow:row nowrap;align-items:center;justify-content:space-between;gap:8px;min-height:56px}
:host main .demo-task>.taskcheck:not(#x#y){display:flex;flex:1 1 0;align-items:center;gap:12px;min-width:0;min-height:44px;margin:0;cursor:pointer}
:host main .demo-task>.taskcheck>input{flex:none}
:host main .demo-task>.taskcheck>span{display:grid;gap:2px;min-width:0;overflow-wrap:anywhere}
:host main .demo-task.done strong{color:var(--muted);text-decoration:line-through}
:host main .demo-task>.demo-undo:not(#x#y){flex:none;width:auto;min-height:44px;margin:0;padding:6px 10px;border:0;background:none;color:var(--accent);font-size:14px;box-shadow:none}
:host main .demo-progress{display:grid;gap:6px;margin:0 0 8px}
:host main .demo-progress>progress{width:100%;margin:0}
:host main .demo-vote:not(#x#y){display:flex;flex-flow:row nowrap;align-items:center;gap:12px}
:host main .demo-vote>button:not(#x#y){display:grid;flex:1 1 0;gap:2px;width:auto;min-width:0;min-height:56px;margin:0;padding:8px 14px;text-align:start;justify-items:start}
:host main .demo-vote>button[aria-pressed=true]:not(#x#y){border-color:var(--accent);background:var(--soft)}
:host main .demo-vote>b{flex:none;min-width:24px;text-align:center;font-variant-numeric:tabular-nums}
:host main .demo-wall{overflow:hidden;border-radius:18px;border:1px solid var(--line);background:var(--bg,var(--surface))}
:host main .demo-wall>header{position:relative;display:grid;align-content:center;gap:2px;min-height:132px;overflow:hidden}
:host :where(main .demo-wall)>header:not(#a#b#c#d#e#f#g#h){margin:0!important;padding:16px 24px!important;border:0!important}
:host main .demo-banner~section>label:not(#x#y){margin-block-end:12px}
:host main .demo-wall>header>i{position:absolute;inset-block:0;inset-inline-end:0;width:58%;mask-image:linear-gradient(to right,transparent,#000 40%);-webkit-mask-image:linear-gradient(to right,transparent,#000 40%)}
:host main .demo-wall>header>i>svg{width:100%;height:100%}
:host main .demo-wall>header>b,:host main .demo-wall>header>span{position:relative}
:host main .demo-wall-clock{font-size:44px;line-height:1.1;font-variant-numeric:tabular-nums}
:host main .demo-wall-cards{display:grid;gap:12px;padding:12px}
:host main .demo-wall-cards>div{min-width:0;padding:12px 16px;border-radius:14px;background:var(--surface)}
:host main .demo-wall-cards h3:not(#x#y){margin:0 0 8px}
:host main .demo-wall-cards p+h3:not(#x#y){margin-block-start:16px}
@media (min-width:740px){:host main .demo-wall-cards{grid-template-columns:3fr 2fr}}
`;

// The display beside a bed. At night the page is black with warm, dim type: readable, but no lamp.
export const ROOM_CSS=String.raw`
:host .wall.is-room{grid-template-rows:minmax(0,1fr);transition:none}
:host .wall.is-room>.wall-top{position:absolute;z-index:2;inset:clamp(10px,2vw,20px) clamp(10px,2vw,20px) auto auto}
:host .wall.is-room .wall-exit{background:transparent;border-color:transparent;color:inherit;opacity:.7}
:host .wall.is-room .room{display:flex;flex-direction:column;gap:clamp(14px,2.4vw,28px);min-height:0;overflow:auto;overscroll-behavior:contain}
:host .room-head{display:grid;justify-items:center;align-content:center;gap:6px;text-align:center;flex:0 0 auto;padding:clamp(12px,2vw,24px);border-radius:28px;background:color-mix(in srgb,var(--surface) var(--wall-card-opacity,90%),transparent)}
:host .wall.is-room:has(:is([data-room-phase=sleep],[data-room-phase=soon])) .room-head{background:none}
:host .room:not(:has(.room-cards)) .room-head{flex:1 0 auto}
:host .room-icon svg{display:block;width:clamp(56px,11vw,120px);height:auto;color:var(--room-tone,var(--accent))}
:host .room-clock{font-size:clamp(72px,min(17vw,21vh),220px);line-height:.95;font-weight:700;letter-spacing:-.03em;font-variant-numeric:tabular-nums}
:host .room-copy{display:grid;gap:4px}
:host .room-says{font-size:clamp(24px,4.4vw,48px);line-height:1.15;font-weight:700;overflow-wrap:anywhere}
:host .room-more{font-size:clamp(18px,2.6vw,30px);color:var(--muted)}
:host .room-date{font-size:clamp(20px,3vw,36px);font-weight:500}
:host .room-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:clamp(12px,1.6vw,20px);align-items:start}
:host .room-card>.wall-card-title{margin:0 0 10px;letter-spacing:normal;text-transform:none;font-size:18px}
:host .room[data-room-style=care] .room-card>.wall-card-title{font-size:24px;color:inherit}
:host .room[data-room-style=care] .room-card .wall-row,:host .room[data-room-style=care] .room-card .wall-empty,:host .room[data-room-style=care] .room-card .wall-task-name{font-size:clamp(20px,2.2vw,28px)}
:host .room[data-room-style=care] .wall-row .wall-meta{min-width:84px;color:inherit;font-weight:600}
:host .room-dose{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;padding:10px 0}
:host .room-dose+.room-dose{border-top:1px solid var(--line)}
:host .room-dose>div{display:grid;gap:2px;flex:1 1 160px;min-width:0;overflow-wrap:anywhere}
:host .room-dose strong{font-size:clamp(19px,2.2vw,28px)}
:host .room-dose span{font-size:clamp(16px,1.6vw,20px);color:var(--muted)}
:host .room-dose .room-done{color:var(--success,#1f7a45);font-weight:600}
:host .room-button{min-height:60px;padding:0 28px;border-radius:999px;border:1px solid var(--btn-line,var(--line));background:var(--surface);color:var(--ink);font:inherit;font-size:20px;font-weight:600;cursor:pointer;touch-action:manipulation}
:host .room-button.is-take{background:var(--accent);border-color:var(--accent);color:var(--on-accent,#fff)}
:host .room-letter{grid-column:1/-1}
:host .room-letter>small{color:var(--muted);font-size:clamp(16px,1.6vw,20px)}
:host .room-letter-text:not(#x#y){margin:4px 0 0;color:inherit;font-weight:500;font-size:clamp(24px,3.4vw,40px);line-height:1.3;overflow-wrap:anywhere;white-space:pre-wrap}
:host .room-letter-actions{display:flex;flex-wrap:wrap;gap:12px;margin-top:16px}
:host .room-letter .chat-media{margin-top:12px}
:host .room-letter .chat-photo:not(#x#y){width:min(560px,100%);border-radius:18px}
:host .room-letter .chat-play:not(#x#y){width:64px;height:64px}
:host .room-letter .chat-voice{border-radius:999px;max-width:560px;font-size:20px}
:host .room-nudge:not(#x#y){margin:0;padding:14px 20px;border-radius:20px;background:var(--surface);color:var(--ink);font-size:clamp(20px,2.4vw,28px);font-weight:600;text-align:center}
:host .room-shared{align-self:center;padding:4px 14px;border-radius:999px;background:var(--surface);color:var(--ink);font-size:15px;text-align:center}
:host .room-missed{color:var(--danger);font-weight:600}
:host main .room-alarm{margin-top:12px}
:host main .room-alarm .care-row{flex-wrap:nowrap}
:host main .room-alarm h3:not(#x#y){margin:0;font-size:var(--fs-title,17px)}
:host .room-help{display:grid;justify-items:center;gap:10px;position:sticky;bottom:0;z-index:1;margin-top:auto;padding-top:4px;text-align:center;font-size:20px}
:host .wall .room-button:not(#x#y):hover{filter:brightness(1.08)}
:host .wall .room-button:not(.is-take,.is-help):not(#x#y):hover{background:var(--surface);color:var(--ink)}
:host .wall .room-button.is-take:not(#x#y):hover{background:var(--accent);color:var(--on-accent,#fff)}
:host .wall .room-button.is-help:not(#x#y):hover{background:var(--room-alarm,#a8321f);color:var(--room-alarm-ink,#fff)}
:host .room-help small{padding:4px 14px;border-radius:999px;background:var(--surface);font-size:15px;color:var(--ink)}
:host .room-button.is-help{width:min(560px,100%);min-height:76px;font-size:clamp(22px,2.8vw,32px);background:var(--room-alarm,#a8321f);border-color:var(--room-alarm-line,var(--room-alarm,#a8321f));color:var(--room-alarm-ink,#fff)}
:host .room-help.is-asking,:host .room-help.is-called,:host .room-help.is-failed{padding:20px;border-radius:24px;border:2px solid currentColor;background:var(--surface)}
:host .room-help>strong{font-size:clamp(22px,2.8vw,32px)}
:host .room-help-count{font-size:64px;line-height:1;font-weight:700;font-variant-numeric:tabular-nums}
:host .room-offline{margin:0;padding:12px 16px;border-radius:16px;border:1px solid currentColor;font-size:18px;text-align:center}
:host .wall.is-room:has([data-room-phase=up]){--room-tone:#1f7a45}
:host .wall.is-room:has([data-room-phase=up],[data-room-phase=soon]) .room-says{color:var(--room-tone,inherit)}
:host .wall.is-room:has(:is([data-room-phase=sleep],[data-room-phase=soon])){--bg:#000;--surface:#0d0906;--ink:#c98a5e;--muted:#a8774f;--line:#3a2718;--btn-line:#6b4830;--room-tone:#c98a5e;--room-alarm:#2b120b;--room-alarm-line:#8a4a2f;--room-alarm-ink:#e8a884;background:#000!important;color:#c98a5e}
:host .wall.is-room:has([data-room-phase=soon]){--room-tone:#e0b36a}
:host .wall.is-room:has(:is([data-room-phase=sleep],[data-room-phase=soon])) .wall-background{display:none}
:host .wall.is-room[data-wall-eink=true]:not(#x){--bg:#fff;--surface:#fff;--ink:#000;--muted:#000;--line:#000;--btn-line:#000;--accent:#000;--on-accent:#fff;--success:#000;--room-tone:#000;--room-alarm:#000;--room-alarm-ink:#fff;background:#fff!important;color:#000!important}
:host .wall.is-room[data-wall-eink=true] .room-button:not(#x),:host .wall.is-room[data-wall-eink=true] .room-card:not(#x),:host .wall.is-room[data-wall-eink=true] .room-help:not(#x),:host .wall.is-room[data-wall-eink=true] .wall-task:not(#x){background:#fff;border:2px solid #000;color:#000}
:host .wall.is-room[data-wall-eink=true] .room-help:not(.is-asking,.is-called,.is-failed):not(#x){border:0}
:host .wall.is-room[data-wall-eink=true] .room-button.is-take:not(#x),:host .wall.is-room[data-wall-eink=true] .room-button.is-help:not(#x){background:#000;color:#fff}
@media(orientation:landscape) and (max-height:560px){:host .room-head{grid-template-columns:auto auto;justify-content:center;gap:4px 24px;align-items:center}:host .room-clock{font-size:clamp(56px,14vw,120px);grid-row:span 2}:host .room-icon{display:none}:host .room-head{padding-inline:56px}:host .room-says{font-size:clamp(22px,3.4vw,40px)}:host .room-help{padding:0}:host .room-button.is-help{min-height:56px}}
/* Moving from another app: one list per question, every row 52px, controls on the right edge. */
:host main .moving{gap:12px}
:host main .moving>p:not(#x),:host main .moving>h4:not(#x),:host main .moving>ul:not(#x){margin:0}
:host main .moving>h4:not(#x){font-size:16px;font-weight:600;margin-top:8px}
:host main .moving>p:not(#x),:host main .moving>small:not(#x){color:var(--muted);font-size:15px;line-height:1.5}
:host main .moving-list:not(#x){display:grid;border:1px solid var(--line);border-radius:16px;overflow:hidden;padding:0}
:host main .moving-list>label:not(#x){display:flex;align-items:center;gap:12px;min-height:52px;margin:0;padding:8px 12px;border:0;border-radius:0;background:none;cursor:pointer}
:host main .moving-list>label+label:not(#x){border-top:1px solid var(--line)}
:host main .moving-text{display:grid;gap:2px;min-width:0;flex:1 1 0}
:host main .moving-text strong{font-size:16px;font-weight:600;overflow-wrap:anywhere}
:host main .moving-text small:not(#x){font-size:13px;color:var(--muted);line-height:1.4}
:host main .moving-list>.moving-person>select:not(#x#y#z){flex:0 1 200px;width:auto;min-width:0;min-height:44px;margin:0}
:host main .moving-list input[type=checkbox]:not(#x){flex:none;margin:0;min-height:0}
:host main .moving-task input[type=checkbox]:not(#x){width:22px;height:22px;accent-color:var(--accent)}
:host main .moving-task:has(input:disabled){opacity:.6}
:host main .moving-tasks:not(#x){margin:0;padding:0;border:0;background:none}
:host main .moving-tasks>summary:not(#x){display:flex;align-items:center;min-height:44px;font-size:15px;font-weight:600;color:var(--accent);cursor:pointer}
:host main .moving-notes:not(#x){display:grid;gap:4px;padding-inline-start:20px;color:var(--muted);font-size:14px}
:host main .moving-choose{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px}
:host main .moving-choose>button:not(#x){min-height:48px;margin:0;padding:0 20px}
:host main .moving-choose>small:not(#x){font-size:14px}
:host main .moving-guide>h4:not(#x){margin:8px 0 0;font-size:16px;font-weight:600}
:host main .moving-guide:not(#x#y#z){gap:0}
:host main .moving-guide .connect-guide-way[open]>ol{padding-bottom:16px}
:host main .moving-foot{display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap}
:host main .moving-foot button:not(#x){min-height:48px;padding:0 20px;justify-self:auto}
:host main .moving>.moving-error:not(#x){color:var(--danger,#a3392b)}
:host main .setup-assistant .moving:not(#x){padding:0;border:0}
:host main .setup-actions .setup-moving:not(#x){display:grid;justify-items:center;align-content:center;gap:2px;min-height:60px;padding:8px 20px}
:host main .setup-moving small{font-size:13px;font-weight:400;color:var(--muted)}
@media(max-width:480px){:host main .moving-list>.moving-person>select:not(#x#y#z){flex-basis:60%;padding-inline-start:12px;padding-inline-end:32px}:host main .moving-foot button:not(#x){flex:1 1 auto}}
/* One choice with a sentence below it, between other settings. */
:host main .setting-choice{display:grid;gap:8px;margin-block:20px}
:host main .setting-choice>label:not(#x#y){display:grid;gap:8px;margin:0;min-width:0}
:host main .setting-choice>label>select:not(#x#y){width:100%;margin:0}
:host main .setting-choice>small:not(#x){margin:0;line-height:1.45;color:var(--muted)}
/* Look back on the year: a card around New Year and a story with one big number per page. */
:host .year-card:not(#x#y){display:flex;align-items:center;gap:12px;min-width:0;margin:0 0 16px;padding:16px;border:1px solid var(--tile-hairline,var(--line));border-radius:var(--page-card-radius,20px);background:var(--surface);color:var(--ink)}
:host .year-card-art:not(#x#y){position:relative;inset:auto;flex:none;display:block;width:84px;height:64px;border-radius:12px;background:linear-gradient(172deg,#173951,#32656e 66%,#e1b581)}
:host .year-card-art>svg{width:100%;height:100%}
:host .year-card>select:not(#x#y){flex:none;width:auto;min-width:92px;margin:0}
@media(max-width:480px){:host .year-card:has(>select):not(#x#y){flex-wrap:wrap}:host .year-card:has(>select)>.year-card-copy{flex:1 1 calc(100% - 100px)}:host .year-card:has(>select) .year-open:not(#x#y){margin-inline-start:auto}}
:host .year-card-copy{display:grid;gap:2px;flex:1;min-width:0}
:host .year-card-copy strong{font-size:var(--fs-title,17px);line-height:1.3;font-weight:650}
:host .year-card-copy small{font-size:var(--fs-caption,13px);line-height:1.4;color:var(--muted)}
:host .year-card .year-open:not(#x#y){flex:none;min-height:44px;padding:0 18px;border:0;border-radius:999px;background:var(--accent);color:var(--onaccent,#fff);font:inherit;font-size:15px;font-weight:600;cursor:pointer}
:host dialog.year-review:not(#x#y){position:fixed;inset:0;display:grid;grid-template-columns:minmax(0,48fr) minmax(0,52fr);box-sizing:border-box;width:min(1040px,calc(100vw - 48px));max-width:none;height:min(660px,calc(100dvh - 48px));max-height:none;margin:auto;padding:0;border:0;border-radius:24px;overflow:hidden;background:var(--surface);color:var(--ink)}
:host dialog.year-review:not([open]):not(#x#y){display:none}
:host dialog.year-review::backdrop{background:rgba(9,22,29,.72)}
:host .year-scene:not(#x#y){position:relative;inset:auto;min-width:0;min-height:0;border-radius:0;background:linear-gradient(172deg,#173951,#32656e 66%,#e1b581)}
:host .year-scene>svg{position:absolute;inset:0;width:100%;height:100%}
:host .year-sheet{display:grid;grid-template-rows:auto minmax(0,1fr) auto;gap:4px;min-width:0;min-height:0;padding:28px 36px 24px}
:host .year-bar{display:flex;gap:6px;padding-inline-end:44px}
:host .year-bar i{flex:1;height:5px;border-radius:3px;background:var(--control)}
:host .year-bar i[data-seen=true]{background:var(--accent)}
:host dialog.year-review .year-close:not(#x#y){position:absolute;z-index:2;inset:8px 10px auto auto;display:grid;place-items:center;width:44px;height:44px;min-height:44px;padding:0;border:0;border-radius:50%;background:transparent;color:var(--ink);font-size:18px;cursor:pointer}
:host .year-stage{display:grid;grid-template-columns:minmax(0,1fr);align-items:center;min-height:0;overflow:auto;touch-action:pan-y;overscroll-behavior:contain}
:host .year-page{display:grid;grid-template-columns:minmax(0,1fr);gap:14px;min-width:0;padding-block:18px;overflow-wrap:anywhere;hyphens:auto}
:host .year-page>*:not(#x#y){margin:0;min-width:0}
:host .year-page p:not(#x#y){margin:0;font-size:16px;line-height:1.5;color:var(--ink)}
:host .year-page .year-kicker:not(#x#y){font-size:14px;font-weight:650;color:var(--accent)}
:host dialog.year-review .year-head:not(#x#y){display:grid;gap:2px;color:var(--ink);font-size:36px;line-height:1.12;font-weight:720;letter-spacing:-.025em;text-wrap:balance;overflow-wrap:break-word;outline:0;box-shadow:none}
:host .year-big{font-size:68px;line-height:1;letter-spacing:-.04em;font-weight:760;font-variant-numeric:tabular-nums;color:var(--accent)}
:host .year-big[data-long]{font-size:52px}
:host .year-big+.year-title{font-size:26px;letter-spacing:-.015em}
:host .year-page .year-ask:not(#x#y){font-size:18px;font-weight:650;line-height:1.35}
:host .year-choices{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
:host .year-choices[data-long]{grid-template-columns:minmax(0,1fr)}
:host .year-choices>button:not(#a#b#c#d#e#f#g#h){min-height:52px!important;padding:8px 14px!important;border:2px solid transparent!important;border-radius:12px!important;background:var(--soft)!important;color:var(--ink)!important;font:inherit!important;font-size:16px!important;font-weight:650!important;overflow-wrap:break-word!important;hyphens:auto!important;text-align:center!important;cursor:pointer!important}
:host .year-choices>button[data-told=right]:not(#a#b#c#d#e#f#g#h){background:var(--accent)!important;color:var(--onaccent,#fff)!important}
:host .year-choices>button[data-told=other]:not(#a#b#c#d#e#f#g#h){color:var(--muted)!important;cursor:default!important}
:host .year-choices>button[aria-pressed=true]:not(#a#b#c#d#e#f#g#h){border-color:var(--ink)!important}
:host .year-page .year-answer:not(#x#y){font-weight:650}
:host .year-facts{display:grid}
:host .year-facts>div{display:flex;justify-content:space-between;align-items:baseline;gap:4px 16px;padding:10px 0;border-top:1px solid var(--line);font-size:16px;line-height:1.4}
:host .year-facts dt:not(#x#y),:host .year-facts dd:not(#x#y){margin:0;color:var(--ink);font-size:16px;overflow-wrap:anywhere}
:host .year-facts dd:not(#x#y){flex:0 1 auto;max-width:62%;overflow-wrap:break-word;font-weight:700;text-align:end;font-variant-numeric:tabular-nums}
:host .year-facts dd.is-short:not(#x#y){flex-shrink:0;white-space:nowrap}
:host .year-page .year-note:not(#x#y){font-size:14px;line-height:1.45;color:var(--muted)}
:host .year-money>summary{min-height:44px;display:flex;align-items:center;cursor:pointer;font-size:15px;font-weight:650;color:var(--accent)}
:host .year-months{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:6px}
:host .year-months>button:not(#a#b#c#d#e#f#g#h){display:grid!important;grid-template-rows:18px 46px 18px!important;justify-items:center!important;align-items:end!important;gap:3px!important;min-width:0!important;min-height:44px!important;padding:6px 2px!important;border:0!important;border-radius:10px!important;background:transparent!important;color:var(--ink)!important;font:inherit!important;cursor:pointer!important}
:host .year-months>button[aria-pressed=true]:not(#a#b#c#d#e#f#g#h){background:var(--accent-soft,var(--soft))!important;box-shadow:inset 0 0 0 2px var(--accent)!important}
:host .year-months i{width:58%;height:max(4px,calc(var(--h)*100%));border-radius:4px 4px 1px 1px;background:color-mix(in srgb,var(--accent) 48%,var(--surface))}
:host .year-months>button[data-top] i:not(#a#b#c#d#e#f#g#h){background:var(--accent)!important}
:host .year-months b{font-size:13px;font-weight:600;font-variant-numeric:tabular-nums}
:host .year-months small:not(#x#y){margin:0;font-size:13px;color:var(--ink)}
:host .year-month{display:grid;gap:2px;min-height:92px;align-content:start}
:host .year-month strong{font-size:16px}
:host .year-keep:not(#x#y){display:grid;gap:0;padding:0;border:0}
:host .year-keep legend:not(#a#b#c#d#e#f#g#h){padding:0 0 6px!important;font-size:15px!important;font-weight:650!important}
:host .year-keep label:not(#x#y){display:flex;align-items:center;gap:12px;min-height:52px;margin:0;padding:6px 0;border-top:1px solid var(--line);cursor:pointer}
:host .year-keep label>input:not(#x#y){flex:none;width:22px;height:22px;margin:0;accent-color:var(--accent)}
:host .year-keep label>span{display:grid;min-width:0}
:host .year-keep small:not(#x#y){margin:0;font-size:13px;color:var(--muted)}
:host .year-keep b{font-size:16px;overflow-wrap:anywhere}
:host .year-line{display:flex;align-items:center;gap:4px;border-top:1px solid var(--line)}
:host .year-line>label:not(#x#y){flex:1;min-width:0;border-top:0}
:host .year-page .year-love:not(#x#y#z){flex:none;display:grid;place-items:center;width:48px;height:48px;min-height:48px;padding:0;border:0;border-radius:50%;background:transparent;color:var(--muted);cursor:pointer}
:host .year-page .year-love[aria-pressed=true]:not(#x#y#z){color:var(--accent)}
:host .year-page .year-love[aria-pressed=true] path{fill:currentColor}
:host .year-page .year-as-list:not(#x#y){justify-self:start;min-height:44px;padding:0;border:0;background:transparent;color:var(--accent);font:inherit;font-size:15px;font-weight:650;cursor:pointer;text-align:start}
/* The year as a list: the picture steps back, nothing moves. */
:host dialog.year-review[data-plain]:not(#x#y#z){grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(0,1fr)}
:host dialog.year-review[data-plain] .year-scene:not(#x#y#z),:host dialog.year-review[data-plain] .year-bar:not(#x#y#z){display:none}
:host dialog.year-review[data-plain] .year-sheet{grid-template-rows:minmax(0,1fr) auto}
:host dialog.year-review[data-plain] .year-stage{align-items:start}
:host dialog.year-review[data-plain] .year-page{animation:none;gap:20px}
:host dialog.year-review[data-plain] .year-head:not(#x#y){font-size:28px}
:host .year-part{display:grid;gap:6px}
@media(max-width:760px){:host dialog.year-review[data-plain] .year-close:not(#x#y#z){background:transparent;color:var(--ink)}}
:host .year-part>h3:not(#x#y){margin:0;font-size:18px;line-height:1.3;font-weight:650;color:var(--ink)}
:host .year-page .year-print:not(#x#y){justify-self:start;min-height:48px;padding:0 18px;border:0;border-radius:999px;background:var(--soft);color:var(--ink);font:inherit;font-size:15px;font-weight:650;cursor:pointer}
:host .year-foot{display:flex;justify-content:space-between;align-items:center;gap:12px;padding-top:12px}
:host dialog.year-review .year-foot>button:not(#x#y){min-height:48px;padding:0 8px;border:0;border-radius:999px;background:transparent;color:var(--ink);font:inherit;font-size:16px;font-weight:650;cursor:pointer}
:host dialog.year-review .year-foot>button.year-next:not(#x#y){min-width:132px;padding:0 24px;background:var(--accent);color:var(--onaccent,#fff)}
:host dialog.year-review .year-foot>button[disabled]:not(#x#y){visibility:hidden}
:host dialog.year-review button:focus-visible:not(#x#y),:host dialog.year-review summary:focus-visible:not(#x#y){outline:3px solid var(--accent);outline-offset:2px;box-shadow:none}
@media(max-width:760px),(max-aspect-ratio:1/1){:host dialog.year-review:not(#x#y){grid-template-columns:minmax(0,1fr);grid-template-rows:clamp(130px,27dvh,250px) minmax(0,1fr);width:min(560px,100vw);height:min(860px,100dvh)}:host .year-sheet{padding:18px 20px max(16px,var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px)))}:host .year-bar{padding-inline-end:0}:host .year-stage{align-items:start}:host dialog.year-review .year-close:not(#x#y){top:max(8px,var(--safe-area-inset-top,env(safe-area-inset-top,0px)));background:rgba(9,22,29,.5);color:#fff}:host dialog.year-review .year-head:not(#x#y){font-size:30px}:host .year-big{font-size:54px}:host .year-big[data-long]{font-size:44px}:host .year-big+.year-title{font-size:23px}}
@media(max-width:760px),(max-aspect-ratio:1/1){:host .year-scene>svg{inset:auto auto 0 50%;width:auto;height:112%;aspect-ratio:500/480;overflow:visible;transform:translateX(-50%)}}
@media(max-width:360px){:host .year-card-art:not(#x#y){width:56px;height:56px}}
@media(max-width:600px){:host dialog.year-review:not(#x#y){width:100vw;height:100dvh;border-radius:0}}
@media(max-height:600px) and (max-width:760px){:host dialog.year-review:not(#x#y){grid-template-rows:96px minmax(0,1fr)}:host .year-page{gap:10px;padding-block:10px}}
@media(max-height:480px) and (min-width:761px){:host .year-sheet{padding:16px 24px 12px}:host .year-stage{align-items:start}:host dialog.year-review:not(#x#y){width:100vw;height:100dvh;border-radius:0}}
@media(prefers-reduced-motion:no-preference){:host dialog.year-review .year-page{animation:year-in .35s ease-out both}}
@keyframes year-in{from{opacity:0;transform:translateY(7px)}}
/* Working from home: one line per person, seven days that fit a phone. The day buttons are those of the timetable. */
:host main .ho-week{gap:0}
:host main .ho-week>.tt-bar{margin-bottom:8px}
:host main .ho-person{display:grid;gap:8px;padding:16px 0;border-top:1px solid var(--line);min-width:0}
:host main .ho-who{display:flex;align-items:center;gap:12px;min-width:0}
:host main .ho-who>.care-copy{flex:1 1 auto;min-width:0}
:host main .ho-who>button:not(#x#y){flex:none;margin:0}
:host main .ho-who>.ho-undo:not(#x#y){border-radius:999px;color:var(--accent);font-weight:600}
:host main .ho-person .tt-days>button[aria-current=date]>span{color:var(--accent);font-weight:700}
:host main .ho-person .tt-days>button[disabled]:not(#x#y){opacity:.5}
:host main .ho-person .tt-days>button[data-off]:not(#x#y#z#a#b){opacity:1!important;color:var(--muted)!important;background:transparent!important;border:1px dashed var(--muted)!important}
:host main .ho-person .tt-days>button[data-off=away]:not(#x#y#z#a#b){background:repeating-linear-gradient(135deg,var(--accent-soft) 0 5px,transparent 5px 10px)!important}
:host main .ho-link:not(#x){display:grid;gap:12px;justify-items:start;margin-top:24px}
:host main .ho-link>*:not(#x#y){margin:0}
:host main .absence-row:not(#x){display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr) auto;gap:12px;align-items:end;margin-top:12px}
:host main .absence-row>label:not(#x#y){display:grid;gap:6px;margin:0;min-width:0}
:host main .absence-row input:not(#x#y),:host main .absence-row button:not(#x#y){box-sizing:border-box;width:100%;min-width:0;height:var(--touch-target,44px);margin:0}
:host main .absence-row>button:not(#x#y){width:var(--touch-target,44px);padding:0}
:host main .ho-week>.care-hint:not(#x#y){margin:0;padding-top:16px;border-top:1px solid var(--line)}
:host main .ho-days:not(#x#y){display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;max-width:480px}
:host main .ho-days>button:not(#x#y#z){min-width:0;margin:0;padding-inline:0}
:host main .ho-tasks:not(#x#y){display:flex;flex-wrap:wrap;gap:8px;margin:0;padding:0;list-style:none}
:host main .ho-tasks>li{padding:6px 12px;border-radius:999px;background:var(--tonal,var(--soft));font-size:14px;overflow-wrap:anywhere}
:host main .ho-choices{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));column-gap:24px}
:host main .ho-choices>.checkline:not(#x#y){display:flex;align-items:center;gap:12px;min-height:56px;margin:0;padding:8px 0;border-bottom:1px solid var(--line)}
@media(min-width:760px){:host main .ho-person{grid-template-columns:minmax(200px,1fr) minmax(0,420px);align-items:center;gap:16px}:host main .ho-who{display:grid;grid-template-columns:auto minmax(0,1fr);gap:4px 12px}:host main .ho-who>.ho-undo:not(#x#y#z){grid-column:2;justify-self:start;margin-inline-start:0;border:0;background:transparent;padding-inline:0}}
/* Timetable: the colour belongs to the subject and is always joined by its name. Tables scroll inside their card, never the page. */
:host [data-color]{--tt:#6b7280}
:host [data-color=sage]{--tt:#2f7d6b}:host [data-color=ocean]{--tt:#2f6fb3}:host [data-color=sky]{--tt:#3fa0c8}:host [data-color=violet]{--tt:#7a5cc0}:host [data-color=rose]{--tt:#cc5c92}:host [data-color=red]{--tt:#c4493d}:host [data-color=orange]{--tt:#d9772b}:host [data-color=amber]{--tt:#c9a01e}:host [data-color=lime]{--tt:#7fa32c}:host [data-color=teal]{--tt:#1f9494}:host [data-color=brown]{--tt:#8a6242}
:host .tt-dot{flex:none;width:12px;height:12px;border-radius:4px;background:var(--tt)}
:host main .tt-columns{display:grid;gap:16px;align-items:start;min-width:0}
@media(min-width:1100px){:host main .tt-columns:not(.is-single){grid-template-columns:minmax(0,1fr) minmax(260px,320px)}}
:host main .timetable-view .tt-week{gap:12px;min-width:0}
:host main .tt-bar{display:flex;align-items:center;gap:8px;min-width:0}
:host main .tt-week>.tt-bar{position:sticky;top:calc(var(--page-top) + 4px);z-index:2;margin:-4px 0;padding:4px 0;background:var(--surface)}
:host main .tt-bar>.tt-today:not(#x#y){flex:none;min-height:44px;margin:0;padding:0 12px;border:0;border-radius:999px;background:var(--tonal,var(--soft));font-weight:600}
:host([data-look=new]) main .tt-bar>.tt-today:not(#x#y){border-radius:12px}
@media(max-width:380px){:host main .tt-week>.tt-bar{gap:4px}:host main .tt-week>.tt-bar>.tt-step:not(#x#y#z){width:44px;min-width:44px;height:44px;min-height:44px}:host main .tt-week>.tt-bar>.tt-today:not(#x#y#z){padding:0 6px;font-size:14px}:host main .tt-week .tt-title h2:not(#x#y#z){font-size:15px}}
:host main .tt-title{flex:1 1 auto;min-width:0;text-align:center}
:host main .tt-title h2:not(#x#y){margin:0;font-size:var(--fs-title,18px);line-height:1.3;overflow-wrap:anywhere}
:host main .tt-title small{color:var(--muted);font-size:var(--fs-label,13px)}
:host main .tt-bar>.tt-step:not(#x#y){flex:none;display:grid;place-items:center;width:48px;min-width:48px;height:48px;min-height:48px;margin:0;padding:0;border:1px solid var(--line);border-radius:50%;background:var(--surface);color:var(--ink);font-size:22px;line-height:1}
:host main .tt-tools{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
:host main .tt-tools>.segmented:not(#x#y){flex:1 1 200px;display:flex;max-width:320px;margin:0}
:host main .tt-tools>.segmented>button:not(#x#y){flex:1 1 0;min-width:0;margin:0}
:host main .tt-tools>button:not(#x#y){margin:0 0 0 auto}
:host main .tt-scroll{overflow-x:auto;min-width:0;max-width:100%}
:host main .tt-table:not(#x#y){width:100%;margin:0;border-collapse:separate;border-spacing:4px;table-layout:fixed;font-size:14px}
:host main .tt-table th:not(#x#y),:host main .tt-table td:not(#x#y){padding:0;border:0;background:none;text-align:start;vertical-align:top;height:1px}
:host main .tt-table :is(thead td,th[scope=row]):not(#x#y){width:92px}
:host main .tt-table thead th:not(#x#y){padding:4px 8px 8px;color:var(--muted);font-weight:600;text-align:center;text-transform:none;letter-spacing:0;font-size:13px}
:host main .tt-table thead th>small{display:block;color:var(--ink);font-size:16px;font-weight:600;line-height:1.5}
:host main .tt-table thead th.is-today>small{display:grid;place-items:center;margin:-4px auto;width:32px;height:32px;border-radius:50%;background:var(--accent);color:var(--onaccent,#fff)}
:host main .tt-table tbody th:not(#x#y){padding:4px 4px 4px 0;color:var(--muted);font-weight:500;line-height:1.3;font-size:13px}
:host main .tt-table tbody th>small{display:block;font-size:12px;font-variant-numeric:tabular-nums}
:host main .tt-table .tt-number{display:block;color:var(--ink);font-size:15px;font-weight:600;overflow-wrap:anywhere}
:host main .tt-table .tt-break th:not(#x#y){padding-block:2px}
:host main .tt-table .tt-break span,:host main .tt-table .tt-break small{font-size:12px;font-weight:400}
:host main .tt-table .tt-gap:not(#x#y){background:repeating-linear-gradient(135deg,transparent 0 6px,color-mix(in srgb,var(--ink) 5%,transparent) 6px 7px);border-radius:8px}
:host main .tt-table .tt-cell:not(#x#y){display:flex;flex-direction:column;align-items:flex-start;justify-content:flex-start;gap:2px;box-sizing:border-box;width:100%;min-width:0;height:100%;min-height:58px;margin:0;padding:8px;border:1px solid transparent;border-radius:10px;background:color-mix(in srgb,var(--tt) 18%,var(--surface));color:var(--ink);font-weight:400;line-height:1.25;text-align:start;box-shadow:none;white-space:normal}
:host main .tt-table .tt-cell[disabled]:not(#x#y){opacity:1;cursor:default}
:host main .tt-table .tt-cell strong{max-width:100%;font-size:14px;font-weight:600;overflow-wrap:anywhere;hyphens:auto}
:host main .tt-table .tt-cell small{max-width:100%;color:var(--ink);opacity:.8;font-size:12px;overflow-wrap:anywhere;hyphens:auto}
:host main .tt-table .tt-cell.is-free:not(#x#y){background:transparent;border:1px dashed color-mix(in srgb,var(--ink) 16%,transparent)}
:host main .tt-table .tt-cell.is-changed:not(#x#y){border-color:var(--tt)}
:host main .tt-table .tt-cell.is-cancelled:not(#x#y){background:transparent;border:1px dashed var(--muted);color:var(--muted)}
:host main .is-cancelled strong{text-decoration:line-through;text-decoration-thickness:1px}
:host main .tt-table .tt-whole:not(#x#y){padding:12px 8px;border-radius:10px;background:var(--tonal,var(--soft));color:var(--muted);text-align:center;font-size:14px;line-height:1.35;overflow-wrap:anywhere;hyphens:auto}
:host main .tt-table .tt-whole.is-event:not(#x#y){background:var(--accent-soft);color:var(--ink);font-weight:600}
:host main .tt-table .tt-whole small{display:block;font-weight:400;margin-top:4px}
:host .tt-short{display:none}
:host .tt-flag{display:inline-block;color:var(--ink);font-size:12px;font-style:normal;font-weight:600;line-height:1.4}
:host main .tt-days{display:flex;gap:4px}
:host main .tt-days>button:not(#x#y){position:relative;flex:1 1 0;display:grid;justify-items:center;gap:0;min-width:0;min-height:56px;margin:0;padding:6px 0;border:1px solid transparent;border-radius:14px;background:transparent;color:var(--ink);box-shadow:none}
:host main .tt-days>button>span{color:var(--muted);font-size:13px;font-weight:500}
:host main .tt-days>button>strong{font-size:17px;font-weight:600}
:host main .tt-days>button[aria-pressed=true]:not(#x#y){background:var(--accent-soft)!important;border-color:var(--accent)!important}
:host main .tt-days>button>i{position:absolute;inset-block-start:8px;inset-inline-end:22%;width:7px;height:7px;border-radius:50%;background:var(--accent)}
:host .tt-list:not(#x#y){display:grid;gap:0;margin:0;padding:0;list-style:none}
:host .tt-lesson:not(#x#y){position:relative;display:flex;align-items:flex-start;gap:12px;min-width:0;margin:0;padding:10px 0}
:host .tt-lesson+.tt-lesson:not(#x#y){border-top:1px solid var(--line)}
:host .tt-lesson .tt-time{flex:none;width:44px;color:var(--ink);font-size:15px;font-weight:600;line-height:1.35;font-variant-numeric:tabular-nums}
:host .tt-lesson .tt-time:empty{display:none}
:host .tt-lesson .tt-time small{display:block;color:var(--muted);font-size:13px;font-weight:400}
:host .tt-lesson .tt-dot{margin-top:4px}
:host .tt-lesson .tt-copy{display:grid;gap:2px;flex:1 1 auto;min-width:0;line-height:1.35}
:host .tt-lesson .tt-copy strong{font-size:16px;font-weight:600;overflow-wrap:anywhere}
:host .tt-lesson .tt-copy small{color:var(--muted);font-size:14px;overflow-wrap:anywhere}
:host .tt-lesson.is-cancelled .tt-copy strong{color:var(--muted);font-weight:500}
:host .tt-lesson.is-cancelled .tt-dot{background:transparent;box-shadow:inset 0 0 0 2px var(--tt)}
:host .tt-lesson.is-now:not(#x#y){margin-inline:-10px;padding-inline:10px;border-radius:12px;border-top-color:transparent;background:var(--accent-soft)}
:host .tt-lesson.is-now+.tt-lesson:not(#x#y){border-top-color:transparent}
:host .wall:is([data-wall-eink=true],[data-wall-contrast=true]) .tt-lesson.is-now:not(#x#y){background:none;outline:2px solid #000;outline-offset:-1px}
:host main .tt-lesson>.tt-open:not(#x#y){position:absolute;inset:0;width:100%;height:100%;min-height:0;margin:0;padding:0;border:0;border-radius:12px;background:transparent;box-shadow:none}
:host .tt-dates:is(ul):not(#x#y){margin:0 0 4px;padding:0 12px;border-radius:12px;background:color-mix(in srgb,var(--ink) 5%,transparent)}
:host .tt-lesson .tt-cover:not(#x#y){color:var(--ink)}
:host main .tt-table .tt-dates td:not(#x#y){height:auto}
:host main .tt-table .tt-date:not(#x#y){height:auto;min-height:44px;padding-inline:7px;border:1px solid color-mix(in srgb,var(--tt) 45%,transparent);background:var(--surface)}
:host main .tt-table .tt-date strong:not(#x#y){font-size:13px;letter-spacing:-.01em}
:host main .calendar-plan-event.is-school:not(#x#y){border-style:dashed}
:host main .calendar-plan-event.is-off:not(#x#y){background:color-mix(in srgb,#2f855a 13%,var(--surface));border-color:transparent}
:host main .tt-lesson:has(>.tt-open)::after{content:'';flex:none;align-self:center;width:8px;height:8px;margin-inline:4px;border:solid var(--muted);border-width:0 2px 2px 0;transform:rotate(-45deg)}
:host .tt-more:not(#x#y){padding:8px 0;color:var(--muted);font-size:14px}
:host .tt-rest:not(#x#y),:host .tt-note:not(#x#y),:host .tt-event:not(#x#y){margin:0;padding:8px 0;color:var(--muted);font-size:15px;line-height:1.4;overflow-wrap:anywhere}
:host .tt-event:not(#x#y){display:flex;flex-wrap:wrap;gap:2px 12px;color:var(--ink)}
:host .tt-bring:not(#x#y){display:flex;flex-wrap:wrap;gap:0 8px;margin:8px 0 0;padding:10px 12px;border-radius:12px;background:var(--tonal,var(--soft));color:var(--ink);font-size:15px;line-height:1.4}
:host .tt-bring span{color:var(--muted)}
:host .tt-bring strong{font-weight:600;overflow-wrap:anywhere}
:host main .timetable-view .tt-next p:not(#x#y){margin:0}
:host main .tt-next .tt-span:not(#x#y){color:var(--ink);font-size:22px;font-weight:600;font-variant-numeric:tabular-nums;line-height:1.4}
:host main .tt-next .tt-bring:not(#x#y){margin-top:8px}
:host main .timetable-view .tt-week>h3:not(#x#y){margin:4px 0 0;font-size:15px}
:host main .tt-packs:not(#x#y){display:grid;grid-template-columns:auto minmax(0,1fr);gap:4px 12px;margin:0;font-size:14px;line-height:1.4}
:host main .tt-packs dt:not(#x#y),:host main .tt-packs dd:not(#x#y){margin:0;padding:0;border:0}
:host main .tt-packs dt{color:var(--muted)}
:host main .timetable-view>.tt-facts:not(#x#y){margin:0;color:var(--muted);font-size:14px}
:host main .timetable-view .care-chips>button:not(#x#y){display:inline-flex;align-items:center;gap:8px;margin:0}
:host main .timetable-view .tt-paint:not(#x#y){max-width:none}
:host main .timetable-view .care-editor>.care-hint:not(#x#y){margin:0}
:host main .tt-newsubject{display:grid;gap:12px;padding:12px;border-radius:14px;background:var(--tonal,var(--soft))}
:host main .tt-inline{display:flex;align-items:end;gap:8px;min-width:0}
:host main .tt-inline>label:not(#x#y){display:grid;gap:6px;flex:1 1 0;min-width:0;margin:0;font-size:var(--fs-label,13px);font-weight:600}
:host main .tt-inline>label>input:not(#x#y),:host main .tt-inline>label>select:not(#x#y){width:100%;min-width:0;box-sizing:border-box;margin:0}
:host main .tt-inline>button:not(#x#y){flex:none;margin:0}
:host main .tt-detail:not(#x#y){display:grid;gap:12px;align-items:stretch}
:host main .tt-detail h3:not(#x#y){margin:0;font-size:16px}
:host main .tt-subject:not(#x#y){flex-wrap:nowrap}
:host main .tt-grid{display:grid;gap:8px;min-width:0}
:host main .tt-slot{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,150px) minmax(0,150px) 48px;gap:8px;align-items:end;min-width:0}
:host main .tt-slot>label:not(#x#y){display:grid;gap:4px;min-width:0;margin:0;font-size:var(--fs-label,13px);font-weight:600}
:host main .tt-slot>label>input:not(#x#y){width:100%;min-width:0;box-sizing:border-box;margin:0}
:host main .tt-slot:not(:first-child)>label:not(#x#y){font-size:0;gap:0}
:host main .tt-slot.is-break{padding-inline-start:16px}
:host main .timetable-view .care-row .care-copy>button:not(#x#y){justify-self:start;margin:8px 0 0}
:host main .timetable-view .tt-found:not(#x#y){margin:0;color:var(--ink);font-weight:600}
:host main .timetable-view textarea:not(#x#y){width:100%;box-sizing:border-box;margin:6px 0 0}
:host main .timetable-view .care-fields small{color:var(--muted);font-weight:400;line-height:1.4}
:host .tt-card{display:grid;gap:12px;min-width:0}
:host .tt-child{min-width:0}
:host .tt-card .tt-child+.tt-child{padding-top:12px;border-top:1px solid var(--line)}
:host .tt-card-head{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:2px 12px;min-width:0}
:host .tt-card-head>strong{font-size:16px;font-weight:600;overflow-wrap:anywhere}
:host main .tt-card-head>.tt-card-name:not(#x#y){min-height:44px;margin:0;padding:0;border:0;background:transparent;color:var(--ink);box-shadow:none;font-size:16px;text-align:start}
:host .tt-card-when{color:var(--muted);font-size:14px;font-variant-numeric:tabular-nums}
:host .tt-strip:not(#x#y){display:grid;gap:0;margin:0;padding:0;list-style:none}
:host .tt-strip>li:not(#x#y){display:flex;align-items:baseline;gap:12px;min-width:0;margin:0;padding:8px 0;font-size:15px}
:host .tt-strip>li+li:not(#x#y){border-top:1px solid var(--line)}
:host .tt-strip>li>strong{flex:none;width:36px;font-weight:600}
:host .tt-strip>li>span{display:grid;flex:1 1 auto;min-width:0;font-variant-numeric:tabular-nums}
:host .tt-strip>li>span>span{overflow-wrap:anywhere}
:host .tt-strip small{color:var(--muted);font-size:14px;overflow-wrap:anywhere}
:host main .child-school .tt-card-head h2:not(#x#y){margin:0}
:host main .child-school .tt-lesson{align-items:center}
:host main .child-school .tt-lesson>button:not(#x#y){flex:none;min-height:48px;margin:0}
:host .tt-wall-children{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(200px,100%),1fr));gap:4px 24px;min-width:0}
@media(max-width:700px){
 :host main .tt-table .tt-long{display:none}:host main .tt-table .tt-short{display:block}
 :host main .tt-table:not(#x#y){border-spacing:3px}
 :host main .tt-table :is(thead td,th[scope=row]):not(#x#y){width:44px}
 :host main .tt-table thead th:not(#x#y){padding-inline:0}
 :host main .tt-table .tt-cell:not(#x#y){min-height:52px;padding:6px 5px}
 :host main .tt-table .tt-cell small{letter-spacing:-.01em}
 :host main .tt-table .tt-date strong:not(#x#y){font-size:12px}
 :host main .tt-table .tt-dates th:not(#x#y){font-size:12px;letter-spacing:-.01em}
 :host main .tt-table .tt-end,:host main .tt-table .tt-kind{display:none}
 :host main .tt-table .tt-flag{font-size:11px;overflow-wrap:anywhere}
 :host main .tt-table .tt-break th>span{display:none}
 :host main .tt-table .tt-break th>small{white-space:nowrap}
 :host main .tt-slot{grid-template-columns:minmax(0,1fr) minmax(0,1fr) 48px}
 :host main .tt-slot>label:first-child{grid-column:1/-1}
 :host main .tt-slot input[type=time]::-webkit-calendar-picker-indicator{display:none}
 :host main .tt-slot:not(:first-child)>label:not(#x#y){font-size:var(--fs-label,13px);gap:4px}
 :host main .tt-slot,:host main .tt-slot.is-break{padding:12px;border-radius:14px;background:var(--tonal,var(--soft))}
}
:host main .timetable-view>.tt-tabs:not(#x#y){display:flex;width:100%;max-width:560px;margin:0;box-sizing:border-box}
:host main .timetable-view>.tt-tabs>button:not(#x#y){flex:1 1 auto;min-width:0;margin:0;padding-inline:8px;white-space:normal;line-height:1.2}
:host .tt-link:not(#x#y){justify-self:start;display:inline-flex;align-items:center;min-height:44px;position:relative;z-index:1;color:var(--accentink,var(--accent));font-size:15px;font-weight:600;text-decoration:underline;text-underline-offset:3px}
:host .tt-tick:not(#x#y){flex:none;position:relative;display:grid;place-items:center;width:44px;min-width:44px;height:44px;min-height:44px;margin:-8px -8px -8px -10px;padding:0;border:0;border-radius:50%;background:transparent!important;box-shadow:none}
:host .tt-tick::before{content:'';width:22px;height:22px;box-sizing:border-box;border:2px solid var(--muted);border-radius:50%}
:host .tt-tick[aria-checked=true]::before{border-color:var(--accent);background:var(--accent)}
:host .tt-tick[aria-checked=true]::after{content:'';position:absolute;width:5px;height:10px;margin-top:-2px;border:solid var(--onaccent,#fff);border-width:0 2px 2px 0;transform:rotate(45deg)}
:host .tt-card .tt-work:not(#x#y){margin-top:8px;border-top:1px solid var(--line)}
:host .tt-work .tt-lesson:not(#x#y){align-items:center}
:host .tt-work .tt-lesson>.tt-dot{margin-top:0}
:host main .timetable-view .care-row .care-copy strong>.tt-dot{display:inline-block;margin-inline-end:8px}
:host main .timetable-view .tt-exam:not(#x#y)>.tt-dot{align-self:start;margin:5px 8px 0 6px}
:host main .tt-when:not(#x#y){color:var(--ink);font-weight:600}
:host main .tt-when.is-late:not(#x#y){color:var(--danger,#a4392f)}
:host main .tt-progress{display:flex;align-items:center;gap:8px;max-width:320px}
:host main .tt-progress progress{flex:1 1 auto;min-width:60px;height:6px;border:0;border-radius:3px;overflow:hidden;background:color-mix(in srgb,var(--ink) 12%,transparent);accent-color:var(--accent);appearance:none}
:host main .tt-progress progress::-webkit-progress-bar{background:transparent}
:host main .tt-progress progress::-webkit-progress-value{background:var(--accent);border-radius:3px}
:host main .tt-progress progress::-moz-progress-bar{background:var(--accent);border-radius:3px}
:host main .tt-progress small{flex:none}
:host main .tt-grade{min-width:44px;font-size:18px;font-weight:600;text-align:end;font-variant-numeric:tabular-nums}
:host main .tt-totals{display:flex;flex-wrap:wrap;gap:8px 32px;padding-bottom:8px}
:host main .tt-totals>div{display:grid}
:host main .tt-totals strong{font-size:28px;font-weight:600;line-height:1.25;font-variant-numeric:tabular-nums}
:host main .tt-totals small{color:var(--muted);font-size:14px}
:host main .tt-steps .tt-slot{grid-template-columns:minmax(0,1fr) minmax(0,160px) 88px 48px}
:host main .tt-steps .is-done input{text-decoration:line-through;color:var(--muted)}
:host main .child-school h3:not(#x#y){margin:12px 0 0;font-size:17px}
:host main .tt-homework{margin-top:12px}
:host main .tt-homework>summary{min-height:48px;display:flex;align-items:center;cursor:pointer;font-weight:600;color:var(--accentink,var(--accent))}
:host main .tt-homework>label:not(#x#y){display:grid;gap:6px;margin:0 0 12px}
:host main .tt-homework input:not(#x#y),:host main .tt-homework select:not(#x#y){width:100%;min-width:0;box-sizing:border-box;margin:0}
@media(max-width:700px){:host main .tt-steps .tt-slot{grid-template-columns:minmax(0,1fr) 88px 48px}}
`;

// ---- the wall display since 0.91: new cards in every design, and the calmer wall of the new design ----
export const WALL_CARDS_CSS=String.raw`
/* ---- every design ---- */
:host .wall [hidden]{display:none!important}
:host .wall .wall-row{justify-content:flex-start}
:host .wall .wall-row>.wall-row-text{flex:1 1 auto;min-width:0}
:host .wall .wall-end{flex:none;margin-inline-start:auto;color:var(--muted);font-variant-numeric:tabular-nums;text-align:end;white-space:nowrap}
:host .wall .wall-card-hint{margin:12px 0 0;font-size:calc(15px*var(--wall-text-scale,1));color:var(--muted)}
:host .wall .wall-more:not(#x#y),:host .wall .wall-done:not(#x#y){display:flex;align-items:center;gap:12px;box-sizing:border-box;width:100%;min-height:44px;margin:4px 0 0;padding:0;border:0;border-radius:10px;background:none;box-shadow:none;color:var(--muted);font:inherit;font-size:calc(16px*var(--wall-text-scale,1));font-weight:500;text-align:start;cursor:pointer}
:host .wall .wall-done:not(#x#y){margin:0;padding-inline:14px}
:host .wall .wall-done .wall-check{width:22px;height:22px;margin-inline:6px;border:0;background:none;color:var(--success,#1f8a4c)}
:host .wall .wall-done .wall-check svg{width:22px;height:22px}
:host([data-look=new]) .wall .wall-card>.wall-empty:not(#x#y){padding:4px 0;text-align:start}
:host .wall .wall-forecast-temp{display:flex;align-items:baseline;justify-content:center;gap:6px;white-space:nowrap;color:var(--muted);font-variant-numeric:tabular-nums}
:host .wall .wall-forecast-temp strong{color:var(--ink)}
/* More below: the last lines fade instead of ending in the middle of a word. */
:host .wall .wall-main.is-more,:host .wall .wall-side.is-more,:host .wall .wall-body.is-more{-webkit-mask-image:linear-gradient(#000 calc(100% - 56px),transparent);mask-image:linear-gradient(#000 calc(100% - 56px),transparent)}
:host .wall .wall-note{margin:0;white-space:pre-wrap;overflow-wrap:anywhere;font-size:calc(clamp(18px,1.7vw,24px)*var(--wall-text-scale,1));line-height:1.4}
:host .wall .wall-countdowns{display:grid;gap:12px}
:host .wall .wall-countdown{display:flex;align-items:center;justify-content:space-between;gap:16px;min-width:0}
:host .wall .wall-countdown-copy{display:grid;gap:2px;min-width:0}
:host .wall .wall-countdown-copy strong{font-size:calc(clamp(17px,1.4vw,20px)*var(--wall-text-scale,1));font-weight:600;line-height:1.3;overflow-wrap:anywhere}
:host .wall .wall-countdown-copy .wall-meta{font-size:calc(15px*var(--wall-text-scale,1));color:var(--muted)}
:host .wall .wall-countdown-days{display:flex;align-items:baseline;gap:6px;flex:none;color:var(--muted);font-size:calc(15px*var(--wall-text-scale,1))}
:host .wall .wall-countdown-days strong{font-size:calc(clamp(28px,2.6vw,38px)*var(--wall-text-scale,1));font-weight:700;line-height:1;color:var(--ink);font-variant-numeric:tabular-nums}
:host .wall .wall-countdown-near{flex:none;font-size:calc(clamp(20px,1.8vw,26px)*var(--wall-text-scale,1));font-weight:700}
:host .wall .wall-devices{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,calc(150px*var(--wall-text-scale,1))),1fr));gap:10px}
:host .wall .wall-device:not(#x#y){display:flex;align-items:center;gap:10px;box-sizing:border-box;width:100%;min-width:0;min-height:64px;margin:0;padding:10px 12px;border:0;border-radius:16px;background:color-mix(in srgb,var(--ink) 6%,transparent);box-shadow:none;color:var(--ink);font:inherit;text-align:start}
:host .wall button.wall-device{cursor:pointer;touch-action:manipulation}
:host .wall .wall-device.is-on:not(#x#y){background:var(--accent-soft,color-mix(in srgb,var(--accent) 18%,transparent))}
:host .wall .wall-device-icon{display:grid;flex:none;width:24px;height:24px;color:var(--muted)}
:host .wall .wall-device.is-on .wall-device-icon{color:var(--accent)}
:host .wall .wall-device-copy{display:grid;gap:1px;min-width:0}
:host .wall .wall-device-name{font-size:calc(14px*var(--wall-text-scale,1));line-height:1.3;color:var(--muted);overflow-wrap:anywhere}
:host .wall .wall-device-copy strong{font-size:calc(16px*var(--wall-text-scale,1));font-weight:600;line-height:1.3;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
:host .wall[data-wall-eink=true] .wall-device:not(#x#y){background:#fff;border:1px solid #000}
:host .wall[data-wall-eink=true] .wall-device.is-on:not(#x#y){border-width:3px}
:host .wall .wall-main-widgets>.is-wide:not(._._._),:host .wall .wall-main-widgets>:is(.is-wide:first-child+.wall-card:last-child),:host .wall .wall-main-widgets>.wall-card:first-child:has(+.is-wide:last-child){grid-column:1/-1}
:host .wall .tt-wall .tt-card-head{margin-bottom:6px}
:host .wall .tt-wall .is-past{opacity:.55}
:host .wall .wall-done[aria-expanded]:not(#x#y)::after{margin-inline-start:auto!important;margin-inline-end:4px!important}
:host .wall .tt-wall .tt-card-head strong{font-size:calc(18px*var(--wall-text-scale,1))}
/* Upright, time and controls share the first line. A second line under the clock is only for what is needed. */
@media(orientation:portrait) and (max-width:900px){
 :host .wall:not(.is-room,[data-wall-layout-view])>.wall-top{align-items:center}
 :host .wall:not(.is-room,[data-wall-layout-view])>.wall-top>.wall-when{flex:1 1 0;min-width:min-content}
 :host .wall:not(.is-room,[data-wall-layout-view])>.wall-top .wall-clock{font-size:calc(clamp(40px,9vw,76px)*var(--wall-clock-scale,1))}
 :host .wall:not(.is-room,[data-wall-layout-view])>.wall-top>.wall-season{display:none}
 :host .wall:not(.is-room,[data-wall-layout-view])>.wall-top>.wall-alerts,:host .wall:not(.is-room,[data-wall-layout-view])>.wall-top>.wall-quick-actions{order:3;flex:1 1 100%;max-width:none;margin:0;justify-content:flex-start}
 :host .wall:not(.is-room,[data-wall-layout-view])>.wall-top .wall-profile-hint{display:none}
 :host .wall:not(.is-room,[data-wall-layout-view])>.wall-top>.wall-session{flex:0 1 auto;gap:8px}
}
/* On a phone the choice of display is one symbol, so everything stays in one line. */
@media(orientation:portrait) and (max-width:480px){
 :host .wall:not(.is-room,[data-wall-layout-view])>.wall-top .wall-display-choice:not(#x#y#z){width:52px;height:52px;padding:0;justify-content:center;flex:none}
 :host .wall:not(.is-room,[data-wall-layout-view])>.wall-top .wall-display-choice .wall-display-field:not(#x#y){position:absolute;inset:0;opacity:0}
 :host .wall:not(.is-room,[data-wall-layout-view])>.wall-top .wall-display-choice>.wall-display-field>.wall-display-pick:not(#x#y#z){position:absolute;inset:0;width:100%;max-width:none;height:100%;margin:0}
 :host .wall:not(.is-room,[data-wall-layout-view])>.wall-top .wall-date{font-size:16px}
}
/* ---- the new design ---- */
:host([data-look=new]) .wall:not(.is-room,[data-wall-layout-view]){--wall-tint:color-mix(in srgb,var(--ink) 6%,transparent);--wall-line:color-mix(in srgb,var(--ink) 11%,transparent)}
:host([data-look=new]) .wall:not(.is-room,[data-wall-layout-view]) .wall-card:not(#x),:host([data-look=new]) .wall:not(.is-room,[data-wall-layout-view]) .wall-person:not(#x){border:0;border-radius:20px;box-shadow:none;padding:clamp(16px,1.6vw,22px)}
:host([data-look=new]) .wall:not(.is-room,[data-wall-layout-view]) .wall-body[data-wall-density=compact] .wall-card:not(#x),:host([data-look=new]) .wall:not(.is-room,[data-wall-layout-view]) .wall-body[data-wall-density=compact] .wall-person:not(#x){padding:14px 16px}
:host([data-look=new]) .wall:not(.is-room,[data-wall-layout-view]) .wall-body[data-wall-density=spacious] .wall-card:not(#x),:host([data-look=new]) .wall:not(.is-room,[data-wall-layout-view]) .wall-body[data-wall-density=spacious] .wall-person:not(#x){padding:28px}
:host([data-look=new]) .wall:not(.is-room,[data-wall-layout-view]) .wall-card-title:not(#x){margin:0 0 12px;font-size:calc(clamp(18px,1.5vw,21px)*var(--wall-text-scale,1));line-height:1.25;font-weight:700;letter-spacing:-.01em;text-transform:none;color:var(--ink)}
:host([data-look=new]) .wall:not(.is-room,[data-wall-layout-view]) .wall-list{gap:0}
:host([data-look=new]) .wall:not(.is-room,[data-wall-layout-view]) .wall-row{align-items:baseline;padding:9px 0}
:host([data-look=new]) .wall:not(.is-room,[data-wall-layout-view]) .wall-row+.wall-row{border-top:1px solid var(--wall-line)}
:host([data-look=new]) .wall:not(.is-room,[data-wall-layout-view]) .wall-row:first-child{padding-top:0}
:host([data-look=new]) .wall:not(.is-room,[data-wall-layout-view]) .wall-row:last-child{padding-bottom:0}
:host([data-look=new]) .wall:not(.is-room,[data-wall-layout-view]) .wall-more:not(#x#y){margin-top:8px;border-top:1px solid var(--wall-line);border-radius:0;margin-bottom:-10px;color:var(--accent);font-weight:600}
:host([data-look=new]) .wall:not(.is-room,[data-wall-layout-view]) .wall-tasks{gap:0}
:host([data-look=new]) .wall:not(.is-room,[data-wall-layout-view]) .wall-task:not(#x#y){min-height:60px;padding:8px 0;border:0;border-top:1px solid var(--wall-line);border-radius:0;background:none}
:host([data-look=new]) .wall:not(.is-room,[data-wall-layout-view]) .wall-done:not(#x#y){min-height:52px;padding:0;border-top:1px solid var(--wall-line);border-radius:0;gap:14px}
:host([data-look=new]) .wall:not(.is-room,[data-wall-layout-view]) .wall-done .wall-check{margin-inline:5px}
:host([data-look=new]) .wall:not(.is-room,[data-wall-layout-view]) .wall-tasks>:last-child:not(#x#y){margin-bottom:-8px}
:host([data-look=new]) .wall:not(.is-room,[data-wall-layout-view]) .wall-check{width:32px;height:32px;border-width:2px;box-sizing:border-box}
:host([data-look=new]) .wall:not(.is-room,[data-wall-layout-view]) .wall-done .wall-check{width:22px;height:22px}
:host([data-look=new]) .wall:not(.is-room,[data-wall-layout-view]) .wall-countdowns{gap:0}
:host([data-look=new]) .wall:not(.is-room,[data-wall-layout-view]) .wall-countdown{padding:10px 0}
:host([data-look=new]) .wall:not(.is-room,[data-wall-layout-view]) .wall-countdown+.wall-countdown{border-top:1px solid var(--wall-line)}
:host([data-look=new]) .wall:not(.is-room,[data-wall-layout-view]) .wall-countdown:first-child{padding-top:0}
:host([data-look=new]) .wall:not(.is-room,[data-wall-layout-view]) .wall-countdown:last-child{padding-bottom:0}
:host([data-look=new]) .wall:not(.is-room,[data-wall-layout-view]) .wall-weather-symbol{font-size:clamp(30px,3.6vw,46px)}
:host([data-look=new]) .wall:not(.is-room,[data-wall-layout-view]) .wall-exit:not(._):not(#x#y#z),:host([data-look=new]) .wall:not(.is-room,[data-wall-layout-view]) .wall-display-choice:not(._):not(#x#y#z),:host([data-look=new]) .wall:not(.is-room,[data-wall-layout-view]) .wall-profile-switch:not(._):not(#x#y#z),:host([data-look=new]) .wall:not(.is-room,[data-wall-layout-view]) :is(.wall-top .wall-action-button):not(#x#y#z){min-height:52px;border:0;border-radius:14px;background:color-mix(in srgb,var(--surface) var(--wall-card-opacity,100%),transparent);box-shadow:none}
:host([data-look=new]) .wall:not(.is-room,[data-wall-layout-view]) .wall-exit:not(#x#y#z){display:grid;place-items:center;width:52px;height:52px;flex:0 0 52px;color:var(--ink)}
:host([data-look=new]) .wall:not(.is-room,[data-wall-layout-view]) .wall-profile-switch:not(#x#y#z){padding:4px 16px 4px 6px}
:host([data-look=new]) .wall:not(.is-room,[data-wall-layout-view]) .wall-meter{height:8px;border:0;border-radius:999px;background:var(--wall-tint);overflow:hidden}
:host([data-look=new]) .wall:not(.is-room,[data-wall-layout-view])[data-wall-eink=true] .wall-card:not(#x),:host([data-look=new]) .wall:not(.is-room,[data-wall-layout-view])[data-wall-eink=true] .wall-person:not(#x),:host([data-look=new]) .wall:not(.is-room,[data-wall-layout-view])[data-wall-contrast=true] .wall-card:not(#x),:host([data-look=new]) .wall:not(.is-room,[data-wall-layout-view])[data-wall-contrast=true] .wall-person:not(#x){border:1px solid #000}
`;

// ---- the standard wall display (wall-household.js): one page on warm paper instead of single cards ----
// Every size follows the width of the display itself (cqw), so the small pictures in the settings show the same page.
export const WALL_HOUSEHOLD_CSS=String.raw`
:host .wall[data-wall-layout-view=household]{container:wall/size;display:flex;flex-direction:column;gap:0;padding:0;overflow:hidden auto;font-weight:500;line-height:1.35;overscroll-behavior:contain;--wall-gold:color-mix(in srgb,#efb93f 26%,var(--bg));--wall-tint:var(--accent-soft,color-mix(in srgb,var(--accent) 16%,var(--bg)));--wall-rose:color-mix(in srgb,#d98a5f 26%,var(--bg));--wall-line:color-mix(in srgb,var(--ink) 17%,var(--bg));--wall-touch:44px}
:host([data-device-accent=linen]) .wall[data-wall-layout-view=household]:not([data-wall-contrast=true]):not([data-wall-eink=true]),:host(:not([data-device-accent])) .wall[data-wall-layout-view=household]:not([data-wall-contrast=true]):not([data-wall-eink=true]){--bg:#f8f6ef;--surface:#f8f6ef;--ink:#193831;--muted:#546761;--line:#c8cec4;--accent:#256657;--onaccent:#fff;--success:#256657;--wall-line:#c8cec4;--wall-gold:#f6e5bb;--wall-tint:#d7e5df;--wall-rose:#eedaca}
:host([data-device-accent=linen][data-theme=dark]) .wall[data-wall-layout-view=household]:not([data-wall-contrast=true]):not([data-wall-eink=true]),:host([data-device-accent=linen]) .wall.is-night[data-wall-layout-view=household]:not([data-wall-contrast=true]):not([data-wall-eink=true]){--bg:#142926;--surface:#142926;--ink:#f7f2e4;--muted:#c0d0c8;--line:#425b53;--accent:#9ad5ba;--onaccent:#142926;--success:#9ad5ba;--wall-line:#425b53;--wall-gold:#54442a;--wall-tint:#2e534e;--wall-rose:#654a3e}
@media(prefers-color-scheme:dark){:host([data-device-accent=linen]:not([data-theme])) .wall[data-wall-layout-view=household]:not([data-wall-contrast=true]):not([data-wall-eink=true]){--bg:#142926;--surface:#142926;--ink:#f7f2e4;--muted:#c0d0c8;--line:#425b53;--accent:#9ad5ba;--onaccent:#142926;--success:#9ad5ba;--wall-line:#425b53;--wall-gold:#54442a;--wall-tint:#2e534e;--wall-rose:#654a3e}}
:host .wall[data-wall-layout-view=household][data-wall-contrast=true],:host .wall[data-wall-layout-view=household][data-wall-eink=true]{--wall-gold:#fff;--wall-tint:#fff;--wall-rose:#fff;--wall-line:#000}
:host .wall[data-wall-layout-view=household][data-wall-targets=true]{--wall-touch:56px}
:host .wall[data-wall-layout-view=household]:has(>.wall-pin,>.wall-saver,>.wall-action-overlay){overflow:hidden}
:host .wall[data-wall-layout-view=household]>.wall-top:not(#x),:host .wall[data-wall-layout-view=household]>.wall-body:not(#x),:host .wall[data-wall-layout-view=household]>.wall-foot:not(#x){box-sizing:border-box;padding-inline:max(3.3cqw,var(--safe-area-inset-left,env(safe-area-inset-left,0px))) max(3.3cqw,var(--safe-area-inset-right,env(safe-area-inset-right,0px)));font-size:calc(clamp(17px,1.42cqw,60px)*var(--wall-text-scale,1))}
:host .wall[data-wall-layout-view=household] .wall-hear{position:absolute;inline-size:1px;block-size:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
:host .wall[data-wall-layout-view=household] svg{display:block;width:1em;height:1em}
/* ---- head: time, picture, weather ---- */
:host .wall[data-wall-layout-view=household]>.wall-top{display:flex;flex-direction:column;flex:none;flex-wrap:nowrap;align-items:stretch;gap:0}
:host .wall[data-wall-layout-view=household] .wall-head{display:grid;align-items:center;grid-template-columns:minmax(0,1fr)}
:host .wall[data-wall-layout-view=household] .wall-head[data-wall-head="when season weather"]{grid-template-columns:minmax(26%,max-content) minmax(0,47fr) minmax(0,27%)}
:host .wall[data-wall-layout-view=household] .wall-head[data-wall-head="when season"]{grid-template-columns:minmax(26%,max-content) minmax(0,47%)}
:host .wall[data-wall-layout-view=household] .wall-head[data-wall-head="when weather"]{grid-template-columns:minmax(0,1fr) minmax(0,max-content);padding-block:.9em}
:host .wall[data-wall-layout-view=household] .wall-head[data-wall-head="season weather"]{grid-template-columns:minmax(0,60%) minmax(0,27%);justify-content:space-between}
:host .wall[data-wall-layout-view=household] .wall-head[data-wall-head=when],:host .wall[data-wall-layout-view=household] .wall-head[data-wall-head=weather]{padding-block:.9em}
:host .wall[data-wall-layout-view=household] .wall-head[data-wall-head=season]>.wall-season{max-width:62cqw;margin-inline:auto}
:host .wall[data-wall-layout-view=household] .wall-when{gap:0;min-width:0}
:host .wall[data-wall-layout-view=household] .wall-top .wall-clock{margin-inline-start:-.04em;font-size:calc(7.6cqw*var(--wall-clock-scale,1));font-weight:600;line-height:1.04;letter-spacing:-.065em;white-space:nowrap}
:host .wall[data-wall-layout-view=household] .wall-top .wall-date{margin:.22em 0 .7em;font-size:1.26em;font-weight:500;letter-spacing:-.025em;color:var(--ink)}
:host .wall .wall-season{display:block;min-width:0;pointer-events:none}
:host .wall .wall-season>svg{display:block;width:100%;height:auto;aspect-ratio:760/244}
:host .wall[data-wall-layout-view=household] .wall-season{align-self:end;justify-self:center;width:100%}
:host .wall:not([data-wall-layout-view=household])>.wall-top>.wall-season{flex:0 1 auto;width:min(26vw,360px);margin-inline:auto}
:host .wall[data-wall-layout-view=household] .wall-head-weather{min-width:0;margin:0;padding:0;padding-inline-start:2cqw;border:0;background:none;font-size:1em}
:host .wall[data-wall-layout-view=household] .wall-weather-summary{gap:.65em;line-height:1.12}
:host .wall[data-wall-layout-view=household] .wall-weather-icon{flex:none}
:host .wall[data-wall-layout-view=household] .wall-weather-icon svg{width:2.55em;height:2.55em}
:host .wall[data-wall-layout-view=household] .wall-weather-temp{flex:none;white-space:nowrap;font-size:2em;font-weight:600;letter-spacing:-.05em;line-height:1.12}
:host .wall[data-wall-layout-view=household] .wall-weather-temp small{display:inline;margin:0;font:inherit;letter-spacing:inherit;color:inherit}
:host .wall[data-wall-layout-view=household] .wall-weather-side{display:grid;gap:.2em;min-width:0;font-size:.85em}
:host .wall[data-wall-layout-view=household] .wall-weather-side>*{margin:0;font-size:1em;color:var(--ink);overflow-wrap:break-word}
:host .wall[data-wall-layout-view=household] .wall-weather-side strong{font-weight:700}
:host .wall[data-wall-layout-view=household] .wall-weather-note{display:block;margin-top:1em;font-size:.81em;color:var(--muted)}
:host .wall[data-wall-layout-view=household] .wall-forecast{display:flex;justify-content:space-between;gap:.6em .5em;flex-wrap:wrap;margin:1.25em 0 0;padding:0;border:0;font-size:.77em}
:host .wall[data-wall-layout-view=household] .wall-forecast-day{position:relative;display:flex;align-items:center;gap:.34em;font-size:1em;white-space:nowrap}
:host .wall[data-wall-layout-view=household] .wall-forecast[data-wall-tight]{display:grid;grid-template-columns:repeat(3,auto);margin-top:.9em}
:host .wall[data-wall-layout-view=household] .wall-forecast[data-wall-tight] .wall-forecast-day{display:grid;grid-template-columns:auto auto;justify-content:start;gap:.1em .4em}
:host .wall[data-wall-layout-view=household] .wall-forecast-day strong{font-size:1em;font-weight:600;font-variant-numeric:tabular-nums}
:host .wall[data-wall-layout-view=household] .wall-forecast-icon svg{width:1.45em;height:1.45em}
:host .wall[data-wall-layout-view=household] .wall-forecast-low{font-size:.9em;color:var(--muted);font-variant-numeric:tabular-nums}
/* ---- warnings, then the strip with the dog and the event of the day ---- */
:host .wall[data-wall-layout-view=household] .wall-head{order:0}
:host .wall[data-wall-layout-view=household]>.wall-top>.wall-alerts{order:1;display:grid;gap:1px;max-height:24cqh;margin:0;border-radius:.32em;overflow:auto;font-size:1.14em}
:host .wall[data-wall-layout-view=household]>.wall-top>.wall-alerts>*{padding:.6em 1em;background:color-mix(in srgb,var(--danger,#c62828) 14%,var(--bg));color:var(--ink);font-weight:650;overflow-wrap:anywhere}
:host .wall[data-wall-layout-view=household]>.wall-top>.wall-alerts>*::before{content:'!'/'';display:inline-grid;place-items:end center;box-sizing:border-box;width:1.35em;height:1.2em;margin-inline-end:.55em;clip-path:polygon(50% 0,100% 100%,0 100%);background:var(--danger,#c62828);color:var(--bg);font-size:.95em;font-weight:900;line-height:1;vertical-align:-.18em}
:host .wall[data-wall-layout-view=household] .wall-notes{order:2;display:flex;align-items:center;flex-wrap:wrap;gap:.35em 1.3em;padding:.66em 1em;border-radius:.32em;background:var(--wall-gold);font-size:1.14em;line-height:1.3}
:host .wall[data-wall-layout-view=household] .wall-alerts~.wall-notes:not(:empty){margin-top:.4em}
:host .wall[data-wall-layout-view=household] .wall-notes:empty{padding:0;border-radius:0;border-top:1px solid var(--wall-line);background:none}
:host .wall[data-wall-layout-view=household] .wall-alerts~.wall-notes:empty{display:none}
:host .wall[data-wall-layout-view=household]:is([data-wall-contrast=true],[data-wall-eink=true]) .wall-notes:not(:empty){border:2px solid #000}
:host .wall[data-wall-layout-view=household] .wall-notes>.wall-alerts{display:flex;flex-wrap:wrap;gap:.35em 1.3em;max-height:none;margin:0;overflow:visible}
:host .wall[data-wall-layout-view=household] .wall-notes .wall-leash{flex-wrap:nowrap;align-items:center;gap:.1em .5em;padding:0;border:0;border-radius:0;background:none;font-size:1em;font-weight:700}
:host .wall[data-wall-layout-view=household] .wall-leash>span{font-weight:500}
:host .wall[data-wall-layout-view=household] .wall-leash>[data-no-i18n]{flex:0 0 auto;max-width:55%;font-weight:700}
:host .wall[data-wall-layout-view=household] .wall-note-icon{flex:none}
:host .wall[data-wall-layout-view=household] .wall-leash .wall-note-icon svg{width:1.6em;height:1.6em}
:host .wall[data-wall-layout-view=household] .wall-day-event{display:flex;align-items:center;gap:.6em;min-width:0;margin-inline-start:auto}
:host .wall[data-wall-layout-view=household] .wall-day-event:first-child{margin-inline-start:0}
:host .wall[data-wall-layout-view=household] .wall-alerts+.wall-day-event{padding-inline-start:1.3em;border-inline-start:1px solid color-mix(in srgb,var(--ink) 30%,transparent)}
:host .wall[data-wall-layout-view=household] .wall-day-event .wall-note-icon svg{width:1.22em;height:1.22em}
:host .wall[data-wall-layout-view=household] .wall-day-title{min-width:auto;max-width:100%;font-weight:700;overflow-wrap:break-word}
:host .wall[data-wall-layout-view=household] .wall-day-time{flex:none;font-size:.86em;color:color-mix(in srgb,var(--ink) 78%,var(--wall-gold))}
:host .wall[data-wall-layout-view=household] .wall-due{display:flex;flex:0 1 auto;align-items:center;flex-wrap:wrap;gap:.1em .5em;min-width:0}
:host .wall[data-wall-layout-view=household] .wall-due>strong{max-width:100%;overflow-wrap:anywhere}
:host .wall[data-wall-layout-view=household] .wall-due .wall-note-icon svg{width:1.22em;height:1.22em}
:host .wall[data-wall-layout-view=household] .wall-rest:not(#x#y#z){display:none;margin:0;color:var(--muted);font-size:1em;font-weight:650;line-height:1.3}
/* More below: a display on the wall has no scroll bar to show it. */
:host .wall .wall-further:not(._):not(#x#y#z){position:absolute;z-index:2;display:grid;place-items:center;box-sizing:border-box;width:44px;height:44px;min-width:44px;min-height:44px;margin:0;padding:0;border:0;border-radius:50%;background:none;box-shadow:none;color:var(--ink)}
:host .wall .wall-further[hidden]:not(._):not(#x#y#z){display:none}
:host .wall .wall-further>span{display:grid;place-items:center;width:34px;height:34px;box-sizing:border-box;border:1px solid var(--line);border-radius:50%;background:var(--surface,var(--bg))}
:host .wall .wall-further svg{width:20px;height:20px}
:host .wall .wall-session>.wall-further:not(._):not(#x#y#z){position:static;flex:none;margin-inline-end:auto}
/* ---- the columns ---- */
:host .wall[data-wall-layout-view=household]>.wall-body{display:grid;flex:1 1 0;grid-template-columns:minmax(0,2fr) minmax(0,.8fr);grid-template-rows:fit-content(100%);align-content:start;gap:0;min-height:0;overflow:hidden;padding-block:1.6em}
:host .wall[data-wall-layout-view=household]>.wall-body[data-wall-persons="1"]{grid-template-columns:minmax(0,1.25fr) minmax(0,.8fr)}
:host .wall[data-wall-layout-view=household]>.wall-body[data-wall-persons="3"]{grid-template-columns:minmax(0,3fr) minmax(0,.9fr)}
:host .wall[data-wall-layout-view=household]>.wall-body[data-wall-persons=many]{grid-template-columns:minmax(0,3.2fr) minmax(0,.9fr)}
:host .wall[data-wall-layout-view=household]>.wall-body.wall-single{grid-template-columns:minmax(0,1fr)}
:host .wall[data-wall-layout-view=household] .wall-main,:host .wall[data-wall-layout-view=household] .wall-side{min-width:0;min-height:0;gap:0;overflow:hidden auto;grid-auto-rows:auto}
:host .wall[data-wall-layout-view=household] .wall-main{align-content:stretch}
:host .wall[data-wall-layout-view=household] .wall-people{grid-template-columns:repeat(auto-fit,minmax(0,1fr));grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:0;align-content:stretch;min-height:auto;overflow:visible}
:host .wall[data-wall-layout-view=household] [data-wall-persons=many] .wall-people{grid-template-columns:repeat(auto-fit,minmax(min(100%,11em),1fr));grid-auto-flow:row;gap:1.8em 2.4cqw;padding-inline-end:2cqw}
:host .wall[data-wall-layout-view=household] .wall-person{align-content:start;gap:0;min-width:0;padding:0 2cqw;border:0;border-radius:0;background:none}
:host .wall[data-wall-layout-view=household] .wall-person+.wall-person{border-inline-start:1px solid var(--wall-line)}
:host .wall[data-wall-layout-view=household] .wall-person:first-child{padding-inline-start:0}
:host .wall[data-wall-layout-view=household] .wall-single .wall-person:last-child{padding-inline-end:0}
:host .wall[data-wall-layout-view=household] [data-wall-persons=many] .wall-person{padding:0;border:0}
:host .wall[data-wall-layout-view=household] .wall-person-head{gap:.86em;min-height:3em;margin-bottom:.85em}
:host .wall[data-wall-layout-view=household] .wall-avatar{width:2.65em;height:2.65em;background:var(--wall-tint);color:var(--ink);font:600 1.1em/1 Georgia,serif}
:host .wall[data-wall-layout-view=household] .wall-person:nth-child(even) .wall-avatar{background:var(--wall-rose)}
:host .wall[data-wall-layout-view=household] .wall-person-head>div{min-width:0}
:host .wall[data-wall-layout-view=household] .wall-person-name{font-size:1.48em;font-weight:650;line-height:1.2;letter-spacing:-.035em}
:host .wall[data-wall-layout-view=household] .wall-person-count{margin-top:.18em;font-size:.83em;font-weight:500;color:var(--muted)}
:host .wall[data-wall-layout-view=household] .wall-tasks{grid-template-columns:minmax(0,1fr);gap:0}
:host .wall[data-wall-layout-view=household] .wall-task:not(#x#y){gap:.8em;min-height:var(--wall-touch);margin:0;padding:.79em 0;border:0;border-top:1px solid var(--wall-line);border-radius:0;background:none;box-shadow:none;color:var(--ink);font-size:1.09em;font-weight:550;line-height:1.35;letter-spacing:-.015em}
:host .wall[data-wall-layout-view=household] .wall-task:disabled{opacity:1}
:host .wall[data-wall-layout-view=household] .wall-check{width:1.24em;height:1.24em;border:2px solid var(--muted);box-sizing:border-box}
:host .wall[data-wall-layout-view=household] .wall-check svg{width:.86em;height:.86em}
:host .wall[data-wall-layout-view=household] .wall-task.is-done .wall-check{border-color:var(--accent);background:var(--accent);color:var(--bg)}
:host .wall[data-wall-layout-view=household] .wall-task-text{display:flex;flex:1 1 auto;min-width:0;flex-wrap:wrap;align-items:baseline;gap:0 1em}
:host .wall[data-wall-layout-view=household] .wall-task-name{flex:1 1 0;min-width:auto;max-width:100%;overflow-wrap:break-word;font-size:1em;font-weight:550}
:host .wall[data-wall-layout-view=household] .wall-task-minutes{flex:none;margin-inline-start:auto;font-size:.8em;font-weight:500;letter-spacing:0;white-space:nowrap}
:host .wall[data-wall-layout-view=household] .pet-wall-duty .wall-task-name{flex-basis:100%}
:host .wall[data-wall-layout-view=household] .pet-wall-duty .wall-task-minutes{flex:0 1 auto;margin-inline-start:0;white-space:normal}
:host .wall[data-wall-layout-view=household] .wall-task-by{flex:1 1 100%;margin:0;white-space:normal}
:host .wall[data-wall-layout-view=household] .wall-done:not(#x#y#z){gap:.55em;min-height:var(--wall-touch);margin:.2em 0 0;padding:0;border:0;border-radius:0;color:var(--accent);font-size:.86em;font-weight:500}
:host .wall[data-wall-layout-view=household] .wall-tasks>.wall-done:first-child:not(#x#y#z){margin-top:0;border-top:1px solid var(--wall-line)}
:host .wall[data-wall-layout-view=household] .wall-done[aria-expanded]:not(#x#y#z)::after{margin-inline-start:0!important}
:host .wall[data-wall-layout-view=household] .wall-done .wall-check:not(#x){width:1.2em;height:1.2em;margin:0;border:0;color:var(--accent)}
:host .wall[data-wall-layout-view=household] .wall-done .wall-check svg{width:1.3em;height:1.3em}
:host .wall[data-wall-layout-view=household] .wall-free{place-items:start;justify-content:start;min-height:0;padding:0;font-size:1.09em;text-align:start;color:var(--muted)}
/* ---- every other part is a section with a hairline ---- */
:host .wall[data-wall-layout-view=household] .wall-side{padding-inline-start:2cqw;align-content:start}
:host .wall[data-wall-layout-view=household] .wall-main+.wall-side{border-inline-start:1px solid var(--wall-line)}
:host .wall[data-wall-layout-view=household] .wall-single>.wall-side{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,17em),1fr));gap:1.6em 4cqw;padding:0}
:host .wall[data-wall-layout-view=household] .wall-card:not(#x){min-width:0;padding:0;border:0;border-radius:0;background:none;box-shadow:none}
:host .wall[data-wall-layout-view=household] :not(.wall-single)>.wall-side>.wall-card+.wall-card:not(#x){margin-top:1.3em;padding-top:1.2em;border-top:1px solid var(--wall-line)}
:host .wall[data-wall-layout-view=household] .wall-main-widgets{grid-template-columns:repeat(auto-fit,minmax(min(100%,15em),1fr));gap:1.4em 2.4cqw;margin:1.3em 2cqw 0 0;padding-top:1.2em;border-top:1px solid var(--wall-line)}
:host .wall[data-wall-layout-view=household] .wall-card-title:not(#x){margin:0 0 .5em;color:var(--ink);font-size:1.48em;font-weight:650;line-height:1.2;letter-spacing:-.035em;text-transform:none}
:host .wall[data-wall-layout-view=household] .wall-side>.wall-card:first-child>.wall-card-title:not(#x){display:flex;align-items:center;min-height:2.03em;margin-bottom:.4em}
:host .wall[data-wall-layout-view=household] .wall-list{gap:0}
:host .wall[data-wall-layout-view=household] .wall-row{align-items:baseline;gap:.7em;padding:.5em 0;font-size:.95em}
:host .wall[data-wall-layout-view=household] .wall-row+.wall-row{border-top:1px solid var(--wall-line)}
:host .wall[data-wall-layout-view=household] .wall-row .wall-meta{min-width:3.4em}
:host .wall[data-wall-layout-view=household] .wall-empty{padding:0;font-size:.95em;color:var(--muted)}
:host .wall[data-wall-layout-view=household] .wall-more:not(#x#y#z){min-height:var(--wall-touch);margin:0;border-top:1px solid var(--wall-line);border-radius:0;color:var(--accent);font-size:.86em}
:host .wall[data-wall-layout-view=household] .wall-goals{gap:0}
:host .wall[data-wall-layout-view=household] .wall-meter+.wall-goals{margin-top:1em}
:host .wall[data-wall-layout-view=household] .wall-goal{gap:0}
:host .wall[data-wall-layout-view=household] .wall-goal-head,:host .wall[data-wall-layout-view=household] .wall-goal-total,:host .wall[data-wall-layout-view=household] .wall-goal-done{font-size:.95em}
:host .wall[data-wall-layout-view=household] .wall-goal-head strong{font-weight:500}
:host .wall[data-wall-layout-view=household] .wall-goal-total strong{font-size:1.8em;letter-spacing:-.03em}
:host .wall[data-wall-layout-view=household] .wall-goal-done{margin:-.6em 0 .8em}
:host .wall[data-wall-layout-view=household] .wall-meter{height:.34em;margin:.42em 0 1.05em;border:0;border-radius:.2em;background:var(--wall-line)}
:host .wall[data-wall-layout-view=household]:is([data-wall-contrast=true],[data-wall-eink=true]) .wall-meter{border:1px solid #000;background:#fff}
:host .wall[data-wall-layout-view=household]:is([data-wall-contrast=true],[data-wall-eink=true]) .wall-avatar{border:2px solid #000}
/* ---- the bottom line: what is settled, and the buttons ---- */
:host .wall[data-wall-layout-view=household]>.wall-foot{display:flex;flex:none;flex-wrap:wrap;align-items:center;gap:.4em 2cqw;padding-block:.98em max(.98em,var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px)));background:var(--bg);color:var(--muted)}
:host .wall[data-wall-layout-view=household]>.wall-foot::before{content:'';flex:1 0 100%;height:1px;margin-top:-.98em;background:var(--wall-line)}
:host .wall[data-wall-layout-view=household] .wall-quiet{display:flex;flex:1 1 auto;flex-wrap:wrap;align-items:center;gap:.4em 2cqw;font-size:.88em}
:host .wall[data-wall-layout-view=household] .wall-quiet-item{display:inline-flex;align-items:center;gap:.5em}
:host .wall[data-wall-layout-view=household] .wall-quiet-icon svg{width:1.28em;height:1.28em}
:host .wall[data-wall-layout-view=household] .wall-session,:host .wall[data-wall-layout-view=household] .wall-quick-actions{display:flex;flex-wrap:wrap;align-items:center;justify-content:flex-end;gap:8px;max-width:100%;margin-inline-start:auto;font-size:.88em}
:host .wall[data-wall-layout-view=household] .wall-foot .wall-exit:not(._):not(#x#y#z),:host .wall[data-wall-layout-view=household] .wall-foot .wall-display-choice:not(._):not(#x#y#z),:host .wall[data-wall-layout-view=household] .wall-foot .wall-profile-switch:not(._):not(#x#y#z),:host .wall[data-wall-layout-view=household] .wall-foot .wall-action-button:not(._):not(#x#y#z),:host .wall[data-wall-layout-view=household] .wall-foot .wall-say:not(._):not(#x#y#z){display:inline-flex;flex:0 1 auto;align-items:center;justify-content:center;gap:.5em;box-sizing:border-box;width:auto;min-width:var(--wall-touch);height:auto;min-height:var(--wall-touch);margin:0;padding:0 .7em;border:0;border-radius:.5em;background:none;box-shadow:none;color:var(--ink);font:inherit;font-weight:600}
:host .wall[data-wall-layout-view=household] .wall-foot .wall-action-button:not(._):not(#x#y#z):not(.wall-profile-switch){background:var(--wall-tint)}
:host .wall[data-wall-layout-view=household] .wall-foot .wall-exit svg{width:1.5em;height:1.5em}
:host .wall[data-wall-layout-view=household] .wall-foot .wall-avatar{width:1.9em;height:1.9em;font-size:1em}
:host .wall[data-wall-layout-view=household] .wall-foot .wall-profile-hint{font-size:.86em}
:host .wall[data-wall-layout-view=household] .wall-display-choice .wall-display-caption{position:absolute;inline-size:1px;block-size:1px;overflow:hidden;clip-path:inset(50%)}
:host .wall[data-wall-layout-view=household] .wall-display-icon{width:1.4em;height:1.4em;color:inherit}
:host .wall[data-wall-layout-view=household] .wall-display-icon svg{width:100%;height:100%}
:host .wall[data-wall-layout-view=household] .wall-display-choice>.wall-display-field>.wall-display-pick:not(#x#y#z){height:var(--wall-touch);min-height:var(--wall-touch);max-inline-size:max(4em,min(14em,calc(90cqw - var(--wall-touch) - 7em)));font:inherit;font-weight:600}
:host .wall[data-wall-layout-view=household] .wall-foot .wall-display-choice:not(._):not(#x#y#z){min-width:0;flex:0 1 auto}
:host .wall[data-wall-layout-view=household] .wall-display-field{flex:0 1 auto;min-width:0}
:host .wall[data-wall-layout-view=household] .wall-foot .wall-exit:not(._):not(#x#y#z){flex:none}
:host .wall[data-wall-layout-view=household]:is([data-wall-contrast=true],[data-wall-eink=true]) .wall-foot .wall-exit:not(._):not(#x#y#z),:host .wall[data-wall-layout-view=household]:is([data-wall-contrast=true],[data-wall-eink=true]) .wall-foot .wall-display-choice:not(._):not(#x#y#z),:host .wall[data-wall-layout-view=household]:is([data-wall-contrast=true],[data-wall-eink=true]) .wall-foot .wall-profile-switch:not(._):not(#x#y#z),:host .wall[data-wall-layout-view=household]:is([data-wall-contrast=true],[data-wall-eink=true]) .wall-foot .wall-action-button:not(._):not(#x#y#z){border:1px solid #000}
:host .wall[data-wall-layout-view=household][data-wall-patterns=true] .wall-person{padding-inline-start:1cqw;border-inline-start:6px solid currentColor}
/* ---- other shapes of display ---- */
@container wall (min-width:680px){
 :host .wall[data-wall-layout-view=household] [data-wall-persons=many] .wall-task-name{flex-basis:100%}
 :host .wall[data-wall-layout-view=household] [data-wall-persons=many] .wall-task-minutes{margin-inline-start:0}
 :host .wall[data-wall-layout-view=household] [data-wall-persons=many] .wall-person-name{font-size:1.24em;overflow-wrap:break-word}
 :host .wall[data-wall-layout-view=household] [data-wall-persons=many] .wall-person-head{gap:.65em}
 :host .wall[data-wall-layout-view=household] [data-wall-persons=many] .wall-avatar{width:2.1em;height:2.1em}
}
@container wall (min-aspect-ratio:2/1) and (max-aspect-ratio:23/10){
 :host .wall[data-wall-layout-view=household]>.wall-top:not(#x),:host .wall[data-wall-layout-view=household]>.wall-body:not(#x),:host .wall[data-wall-layout-view=household]>.wall-foot:not(#x){font-size:calc(clamp(17px,1.32cqw,60px)*var(--wall-text-scale,1))}
 :host .wall[data-wall-layout-view=household]>.wall-body{padding-block:1em}
 :host .wall[data-wall-layout-view=household] .wall-season{width:85%}
}
@container wall (min-aspect-ratio:23/10){
 :host .wall[data-wall-layout-view=household]>.wall-top:not(#x),:host .wall[data-wall-layout-view=household]>.wall-body:not(#x),:host .wall[data-wall-layout-view=household]>.wall-foot:not(#x){font-size:calc(clamp(17px,1.14cqw,60px)*var(--wall-text-scale,1))}
 :host .wall[data-wall-layout-view=household]>.wall-body{padding-block:1.25em}
 :host .wall[data-wall-layout-view=household] .wall-season{width:66%}
 :host .wall[data-wall-layout-view=household] .wall-top .wall-clock{font-size:calc(6.7cqw*var(--wall-clock-scale,1))}
 :host .wall[data-wall-layout-view=household] .wall-task:not(#x#y){padding-block:.6em}
}
@container wall (min-aspect-ratio:3/1){
 :host .wall[data-wall-layout-view=household]>.wall-body{padding-block:.85em}
 :host .wall[data-wall-layout-view=household] .wall-notes:not(:empty){padding-block:.49em}
 :host .wall[data-wall-layout-view=household] .wall-task:not(#x#y){padding-block:.5em}
}
@container wall (max-aspect-ratio:3/2){
 :host .wall[data-wall-layout-view=household]>.wall-top:not(#x),:host .wall[data-wall-layout-view=household]>.wall-body:not(#x),:host .wall[data-wall-layout-view=household]>.wall-foot:not(#x){font-size:calc(clamp(17px,1.7cqw,54px)*var(--wall-text-scale,1))}
 :host .wall[data-wall-layout-view=household] .wall-head[data-wall-head="when season weather"]{grid-template-columns:minmax(29%,max-content) minmax(0,42fr) minmax(0,29%)}
 :host .wall[data-wall-layout-view=household] .wall-head-weather{padding-inline-start:1cqw}
 :host .wall[data-wall-layout-view=household] .wall-weather-summary{gap:.45em}
 :host .wall[data-wall-layout-view=household] .wall-weather-temp{font-size:1.6em}
 :host .wall[data-wall-layout-view=household] .wall-weather-icon svg{width:2em;height:2em}
 :host .wall[data-wall-layout-view=household] .wall-weather-side{font-size:.75em}
 :host .wall[data-wall-layout-view=household] .wall-forecast{gap:.3em .8em;font-size:.7em}
 :host .wall[data-wall-layout-view=household] .wall-forecast-low{display:none}
 :host .wall[data-wall-layout-view=household] .wall-top .wall-date{font-size:1em}
 :host .wall[data-wall-layout-view=household]>.wall-body:not(#x){grid-template-columns:minmax(0,1fr);grid-template-rows:auto;overflow:hidden auto;padding-block:1.3em}
 :host .wall[data-wall-layout-view=household] .wall-main,:host .wall[data-wall-layout-view=household] .wall-side{min-height:auto;overflow:visible}
 :host .wall[data-wall-layout-view=household] .wall-side>.wall-card:first-child>.wall-card-title:not(#x#y){min-height:0}
 :host .wall[data-wall-layout-view=household] .wall-person:last-child{padding-inline-end:0}
 :host .wall[data-wall-layout-view=household] .wall-main-widgets{margin-inline-end:0}
 :host .wall[data-wall-layout-view=household] [data-wall-persons=many] .wall-people{padding-inline-end:0}
 :host .wall[data-wall-layout-view=household] .wall-main+.wall-side{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,15em),1fr));gap:1.4em 3cqw;margin-top:1.4em;padding:1.2em 0 0;border-inline-start:0;border-top:1px solid var(--wall-line)}
 :host .wall[data-wall-layout-view=household] :not(.wall-single)>.wall-side>.wall-card+.wall-card:not(#x){margin:0;padding:0;border:0}
 :host .wall[data-wall-layout-view=household] .wall-week{grid-column:1/-1}
 :host .wall[data-wall-layout-view=household] .wall-week .wall-goals{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:0 3cqw;align-items:start}
 :host .wall[data-wall-layout-view=household] .wall-week .wall-meter{margin-bottom:.6em}
}
@container wall (max-aspect-ratio:1/1) and (min-width:950px){
 :host .wall[data-wall-layout-view=household]>.wall-top:not(#x),:host .wall[data-wall-layout-view=household]>.wall-body:not(#x),:host .wall[data-wall-layout-view=household]>.wall-foot:not(#x){font-size:calc(clamp(17px,2.1cqw,60px)*var(--wall-text-scale,1))}
}
@container wall (max-width:949.9px){
 /* Upright tablets and phones scroll as one page. Only the buttons stay where they are. */
 :host .wall[data-wall-layout-view=household]>.wall-body:not(#x){flex:1 0 auto;overflow:visible}
 :host .wall[data-wall-layout-view=household] .wall-head:not([data-wall-head=when]):not([data-wall-head=weather]):not([data-wall-head=season]):not(#x){display:flex;flex-wrap:wrap;align-items:center;gap:0 1.2em;padding-top:1em}
 :host .wall[data-wall-layout-view=household] .wall-head .wall-when{flex:0 0 auto;max-width:100%}
 :host .wall[data-wall-layout-view=household] .wall-head .wall-season{order:3;flex:0 0 100%;max-width:min(100%,500px);margin-inline:auto}
 :host .wall[data-wall-layout-view=household] .wall-top .wall-clock{font-size:calc(11cqw*min(var(--wall-clock-scale,1),1.4))}
 :host .wall[data-wall-layout-view=household] .wall-head-weather{display:grid;flex:1 1 8em;justify-content:end;padding:0 0 .4em}
 :host .wall[data-wall-layout-view=household] .wall-forecast{gap:.3em 1em}
 :host .wall[data-wall-layout-view=household] .wall-day-event{margin-inline-start:0}
 :host .wall[data-wall-layout-view=household] .wall-alerts+.wall-day-event{padding:0;border:0}
 :host .wall[data-wall-layout-view=household] .wall-task:not(#x#y){font-size:1em}
 :host .wall[data-wall-layout-view=household]>.wall-foot:not(#x){display:contents}
 :host .wall[data-wall-layout-view=household]>.wall-foot:not(#x)::before{display:none}
 :host .wall[data-wall-layout-view=household]>.wall-foot>*{box-sizing:border-box;margin:0;padding:.7em max(3.3cqw,var(--safe-area-inset-left,env(safe-area-inset-left,0px)));font-size:calc(clamp(15px,1.5cqw,54px)*var(--wall-text-scale,1));background:var(--bg);color:var(--muted)}
 :host .wall[data-wall-layout-view=household]>.wall-foot>.wall-quiet,:host .wall[data-wall-layout-view=household]>.wall-foot>.wall-quick-actions{flex:none;justify-content:flex-start;border-top:1px solid var(--wall-line)}
 :host .wall[data-wall-layout-view=household]>.wall-foot>.wall-session{position:sticky;bottom:0;z-index:1;flex:none;flex-wrap:nowrap;max-width:none;padding-block:.3em max(.3em,var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px)));border-top:1px solid var(--wall-line)}
}
@container wall (max-width:949.9px) and (orientation:portrait){
 /* Upright: time, today's appointments, the open tasks, and then the rest under a name of its own. */
 :host .wall[data-wall-layout-view=household]>.wall-body:not(#x#y):not(.wall-single){grid-template-columns:repeat(2,minmax(0,1fr));gap:1.4em 3cqw}
 :host .wall[data-wall-layout-view=household] .wall-main+.wall-side:not(#x){display:contents}
 :host .wall[data-wall-layout-view=household] :not(.wall-single)>.wall-side>.wall-card[data-wall-widget=calendar],:host .wall[data-wall-layout-view=household] :not(.wall-single)>.wall-main,:host .wall[data-wall-layout-view=household] .wall-rest{grid-column:1/-1}
 :host .wall[data-wall-layout-view=household] :not(.wall-single)>.wall-side>.wall-card[data-wall-widget=calendar]{order:-1}
 :host .wall[data-wall-layout-view=household] .wall-due{flex:1 0 100%}
 :host .wall[data-wall-layout-view=household] .wall-rest:not(#x#y#z){display:block;order:1;padding-top:1.1em;border-top:1px solid var(--wall-line)}
 :host .wall[data-wall-layout-view=household] :not(.wall-single)>.wall-side>.wall-card:not([data-wall-widget=calendar]){order:2}
 :host .wall[data-wall-layout-view=household] .wall-head .wall-season:not(#x){max-width:min(100%,500px,33cqh)}
}
@container wall (orientation:landscape) and (min-height:520.1px) and (max-height:680px){
 /* A small tablet lying down: the picture gives its height to the day. */
 :host .wall[data-wall-layout-view=household] .wall-head .wall-season:not(#x){justify-self:center;width:auto;max-width:42cqh}
 :host .wall[data-wall-layout-view=household]>.wall-body:not(#x){padding-block:.7em}
 :host .wall[data-wall-layout-view=household]>.wall-foot:not(#x){padding-block:.4em}
 :host .wall[data-wall-layout-view=household]>.wall-foot:not(#x)::before{margin-top:-.4em}
}
@container wall (max-width:679.9px){
 :host .wall[data-wall-layout-view=household]>.wall-top:not(#x),:host .wall[data-wall-layout-view=household]>.wall-body:not(#x){padding-inline:5cqw}
 :host .wall[data-wall-layout-view=household]>.wall-foot>*{padding-inline:5cqw}
 :host .wall[data-wall-layout-view=household] .wall-people:not(#x){grid-template-columns:minmax(0,1fr);grid-auto-flow:row;gap:1.5em}
 :host .wall[data-wall-layout-view=household] .wall-person:not(#x){padding:0;border:0}
 :host .wall[data-wall-layout-view=household] .wall-person-head{margin-bottom:.4em}
 :host .wall[data-wall-layout-view=household] .wall-person-name:not(#x#y),:host .wall[data-wall-layout-view=household] .wall-card-title:not(#x#y){font-size:1.32em}
 :host .wall[data-wall-layout-view=household] .wall-week .wall-goals{grid-template-columns:minmax(0,1fr)}
 :host .wall[data-wall-layout-view=household] .wall-week .wall-meter{margin-bottom:1.05em}
 :host .wall[data-wall-layout-view=household] .wall-top .wall-clock{font-size:calc(12cqw*min(var(--wall-clock-scale,1),1.3))}
 :host .wall[data-wall-layout-view=household] .wall-top .wall-date{font-size:.8em}
 :host .wall[data-wall-layout-view=household] .wall-weather-temp{font-size:1.3em}
 :host .wall[data-wall-layout-view=household] .wall-weather-side{font-size:.72em}
 :host .wall[data-wall-layout-view=household] .wall-weather-icon svg{width:1.6em;height:1.6em}
 :host .wall[data-wall-layout-view=household] .wall-forecast{justify-content:flex-start;gap:.4em .66em;font-size:.66em}
 :host .wall[data-wall-layout-view=household] .wall-forecast-icon svg{width:1.3em;height:1.3em}
 :host .wall[data-wall-layout-view=household] .wall-notes:not(:empty){gap:.5em;padding:.8em;font-size:1em}
 :host .wall[data-wall-layout-view=household] .wall-day-event{flex:1 1 100%}
 :host .wall[data-wall-layout-view=household] .wall-head-weather{justify-content:start}
}
@container wall (max-width:359.9px){
 :host .wall[data-wall-layout-view=household] .wall-head:not(#x#y){gap:0 .5em}
 :host .wall[data-wall-layout-view=household] .wall-top .wall-date{font-size:.74em}
 :host .wall[data-wall-layout-view=household] .wall-weather-summary{gap:.3em}
 :host .wall[data-wall-layout-view=household] .wall-weather-temp{font-size:1.15em}
 :host .wall[data-wall-layout-view=household] .wall-weather-side{font-size:.64em}
 :host .wall[data-wall-layout-view=household] .wall-weather-icon svg{width:1.3em;height:1.3em}
}
/* A phone held sideways: one line for everything at the top, the rest of the height for the tasks. */
@media(orientation:landscape) and (max-height:520px){
 :host .wall[data-wall-layout-view=household]:not(.wall-stage .wall){display:grid;grid-template-columns:minmax(0,1fr) auto;grid-template-rows:auto minmax(0,1fr);overflow:hidden}
}
@container wall (orientation:landscape) and (max-height:520px){
 :host .wall[data-wall-layout-view=household]>.wall-top:not(#x#y){flex-direction:row;align-items:center;gap:.8em;min-width:0;max-height:60px;padding-block:6px;font-size:15px}
 :host .wall[data-wall-layout-view=household] .wall-head:not(#x#y){display:flex;flex:none;flex-wrap:nowrap;gap:1em;padding:0}
 :host .wall[data-wall-layout-view=household] .wall-head .wall-season:not(#x){display:none}
 :host .wall[data-wall-layout-view=household] .wall-top .wall-clock:not(#x){font-size:28px;line-height:1.1}
 :host .wall[data-wall-layout-view=household] .wall-top .wall-date:not(#x){margin:0;font-size:13px;line-height:1.2;white-space:nowrap}
 :host .wall[data-wall-layout-view=household] .wall-head-weather .wall-weather-side,:host .wall[data-wall-layout-view=household] .wall-head-weather .wall-forecast,:host .wall[data-wall-layout-view=household] .wall-head-weather .wall-weather-note{display:none}
 :host .wall[data-wall-layout-view=household] .wall-head-weather{flex:none;padding:0}
 :host .wall[data-wall-layout-view=household] .wall-weather-temp{font-size:20px}
 :host .wall[data-wall-layout-view=household] .wall-weather-icon svg{width:26px;height:26px}
 :host .wall[data-wall-layout-view=household]>.wall-top>.wall-notes:not(#x#y):not(:empty),:host .wall[data-wall-layout-view=household]>.wall-top>.wall-alerts:not(#x#y):not(:empty){display:flex;flex:0 1 auto;flex-direction:column;flex-wrap:nowrap;align-items:stretch;justify-content:center;gap:0;min-width:0;max-height:48px;margin:0;padding:3px 8px;font-size:13px;line-height:1.35}
 :host .wall[data-wall-layout-view=household]>.wall-top>.wall-alerts:not(#x#y):not(:empty){justify-content:flex-start;overflow:hidden auto;padding:0}
 :host .wall[data-wall-layout-view=household] .wall-notes>.wall-alerts:not(#x#y){display:block;max-height:none;padding:0;overflow:visible}
 :host .wall[data-wall-layout-view=household]>.wall-top>.wall-alerts>*{padding:.3em .6em}
 :host .wall[data-wall-layout-view=household] .wall-notes:empty{display:none}
 :host .wall[data-wall-layout-view=household] .wall-notes .wall-leash:not(#x){display:block;overflow:hidden;font-size:13px;line-height:1.35;text-overflow:ellipsis;white-space:nowrap}
 :host .wall[data-wall-layout-view=household] .wall-notes .wall-leash>*:not(#x){display:inline;margin-inline-end:.4em}
 :host .wall[data-wall-layout-view=household] .wall-notes .wall-note-icon:not(#x#y),:host .wall[data-wall-layout-view=household] .wall-notes .wall-day-time:not(#x#y){display:none}
 :host .wall[data-wall-layout-view=household] .wall-day-event:not(#x#y){display:block;margin:0;padding:0;border:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
 :host .wall[data-wall-layout-view=household]>.wall-body:not(#x#y){grid-column:1/-1;flex:none;grid-template-columns:minmax(0,2fr) minmax(0,1fr);grid-template-rows:fit-content(100%);padding-block:.5em max(.5em,var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px)));border-top:1px solid var(--wall-line);overflow:hidden}
 :host .wall[data-wall-layout-view=household]>.wall-body.wall-single:not(#x#y){grid-template-columns:minmax(0,1fr)}
 :host .wall[data-wall-layout-view=household] .wall-main:not(#x),:host .wall[data-wall-layout-view=household] .wall-side:not(#x){overflow:hidden auto}
 :host .wall[data-wall-layout-view=household]>.wall-foot:not(#x#y){display:flex;grid-column:2;grid-row:1;flex-wrap:nowrap;gap:4px;padding:4px max(8px,var(--safe-area-inset-right,env(safe-area-inset-right,0px))) 4px 0;font-size:15px}
 :host .wall[data-wall-layout-view=household]>.wall-foot:not(#x)::before,:host .wall[data-wall-layout-view=household]>.wall-foot>.wall-quiet:not(#x){display:none}
 :host .wall[data-wall-layout-view=household]>.wall-foot>*:not(#x){position:static;margin:0;padding:0;border:0;flex-wrap:nowrap}
 :host .wall[data-wall-layout-view=household] .wall-foot .wall-profile-hint{display:none}
 :host .wall[data-wall-layout-view=household] .wall-main{padding-inline-end:2cqw}
 :host .wall[data-wall-layout-view=household] .wall-single>.wall-main{padding-inline-end:0}
}
@container wall (orientation:landscape) and (max-height:520px) and (max-width:760px){
 /* Only the symbol and the arrow: the name of the display is in the list that opens. */
 :host .wall[data-wall-layout-view=household] .wall-display-choice>.wall-display-field>.wall-display-pick:not(#x#y#z){width:32px;inline-size:32px;color:transparent}
}
/* ---- the short movement of the picture: once, at most four seconds ---- */
@media(prefers-reduced-motion:no-preference){
 :host .ah-play .ah-drift{animation:ah-drift 4s ease-in-out var(--ah-at,0ms)}
 :host .ah-play .ah-fly{animation:ah-fly 4s ease-in-out var(--ah-at,0ms)}
 :host .ah-play .ah-wind,:host .ah-play .ah-hop,:host .ah-play .ah-bloom{transform-box:fill-box;transform-origin:center top;animation:ah-wind 2s ease-in-out var(--ah-at,0ms) 2}
 :host .ah-play .ah-hop{animation-name:ah-hop}
 :host .ah-play .ah-bloom{transform-origin:center;animation:ah-bloom 2.6s ease-out var(--ah-at,0ms)}
 :host .ah-play .ah-glimmer{animation:ah-light 2s ease-in-out var(--ah-at,0ms) 2}
}
@keyframes ah-drift{0%{opacity:0;transform:translate(-9px,-22px)}30%,70%{opacity:1}90%{opacity:0;transform:translate(12px,27px)}91%{opacity:0;transform:none}100%{opacity:1}}
@keyframes ah-fly{50%{transform:translate(23px,-10px)}}
@keyframes ah-wind{50%{transform:skewX(-11deg)}}
@keyframes ah-hop{50%{transform:translateY(-5px)}}
@keyframes ah-light{50%{opacity:.55}}
@keyframes ah-bloom{0%{transform:scale(.22);opacity:.2}65%{transform:scale(1.12)}100%{transform:scale(1);opacity:1}}
`;

// ---- setting up the wall displays (wall-setup.js) ----
export const WALL_SETUP_CSS=String.raw`
:host main .wall-settings:not(#x#y){margin:0;padding:0;border:0}
:host main .wall-setup{display:grid;gap:20px;min-width:0;max-width:960px;padding-block:4px 12px}
:host main .wall-setup h2:not(#x#y#z),:host main .wall-setup h3:not(#x#y#z),:host main .wall-setup p:not(#x#y#z),:host main .wall-setup ol:not(#x#y#z){margin:0}
:host main .wall-setup-head{display:grid;grid-template-columns:44px minmax(0,1fr) 44px;align-items:center;gap:4px}
:host main .wall-setup-head h2:not(#x#y#z){grid-column:2;font-size:var(--fs-title,18px);line-height:1.3;font-weight:700;text-align:center;overflow-wrap:anywhere;outline:0}
:host main .wall-setup-head h2>small{display:block;color:var(--muted);font-size:var(--fs-label,13px);font-weight:400}
:host main .wall-setup-back:not(#x#y#z){display:grid;place-items:center;width:44px;height:44px;min-height:44px;margin:0;margin-inline-start:-10px;padding:0;border:0;border-radius:50%;background:none;box-shadow:none;color:var(--accent)}
:host main .wall-setup-head>.row-more:not(#x#y){justify-self:end;margin:0;margin-inline-end:-6px}
:host([data-look=new]) main .wall-setup-head>.row-more:not(#x#y){margin-inline-end:0}
:host main .wall-setup-list{display:grid;min-width:0;border-block:1px solid var(--line)}
:host main .wall-setup-row:not(#x#y#z){position:relative;display:flex;align-items:center;gap:16px;box-sizing:border-box;width:100%;min-width:0;min-height:64px;margin:0;padding:12px 28px 12px 0;padding-inline:0 28px;border:0;border-radius:0;background:none;box-shadow:none;color:var(--ink);font:inherit;text-align:start;white-space:normal;cursor:pointer}
:host main .wall-setup-row+.wall-setup-row::before{content:"";position:absolute;inset:0 0 auto;height:1px;background:var(--line)}
:host main .wall-setup-row::after{content:"";position:absolute;inset-inline-end:3px;top:50%;width:8px;height:8px;border:solid var(--muted);border-width:2px 2px 0 0;transform:translateY(-50%) rotate(45deg)}
:host([dir=rtl]) main .wall-setup-row::after{transform:translateY(-50%) rotate(-135deg)}
:host main .wall-setup-copy{display:grid;gap:2px;flex:1 1 auto;min-width:0}
:host main .wall-setup-copy strong{font-size:16px;font-weight:600;line-height:1.35;overflow-wrap:anywhere}
:host main .wall-setup-copy small{color:var(--muted);font-size:14px;font-weight:400;line-height:1.4;overflow-wrap:anywhere}
:host main .wall-setup-thumb{flex:none;width:112px;aspect-ratio:16/10;border-radius:10px;overflow:hidden;pointer-events:none}
:host main .wall-setup-thumb .wall-stage:not(#x#y){width:100%;height:100%;border-radius:10px}
:host main .wall-setup-thumb svg{display:block;width:100%;height:100%}
:host main .wall-setup-actions{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:12px;min-width:0}
:host main .wall-setup-actions>button:not(#x#y#z){box-sizing:border-box;width:100%;min-width:0;min-height:48px;margin:0;padding:10px 12px;border-radius:12px;font-size:16px;font-weight:600;white-space:normal;line-height:1.25}
:host main .wall-setup>.wall-setup-actions>.wall-setup-main:only-child:not(#x#y#z){max-width:360px}
:host main .wall-setup .room-form:not(#x#y#z){margin:0;padding:0;border:0;border-radius:0;background:none;box-shadow:none}
:host main .wall-setup-tiles{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
@media (min-width:700px){:host main .wall-setup-tiles{grid-template-columns:repeat(3,minmax(0,1fr))}}
:host main .wall-setup-tile:not(#x#y#z){display:grid;grid-template-rows:auto auto 1fr;align-content:start;justify-items:start;gap:2px;box-sizing:border-box;width:100%;min-width:0;height:100%;margin:0;padding:12px;border:0;border-radius:16px;background:color-mix(in srgb,var(--ink) 5%,transparent);box-shadow:inset 0 0 0 1px transparent;color:var(--ink);font:inherit;text-align:start;white-space:normal;cursor:pointer}
:host main .wall-setup-tile[aria-checked=true]:not(#x#y#z){background:var(--accent-soft);box-shadow:inset 0 0 0 2px var(--accent)}
:host main .wall-setup-tile strong{margin-top:8px;font-size:16px;font-weight:600;line-height:1.35}
:host main .wall-setup-tile small{color:var(--muted);font-size:14px;font-weight:400;line-height:1.35}
:host main .wall-setup-art{display:block;width:100%;aspect-ratio:16/10;border-radius:10px;overflow:hidden;background:var(--surface);box-shadow:inset 0 0 0 1px var(--line)}
:host main .wall-setup-art svg{display:block;width:100%;height:100%}
:host main .wall-setup svg .ws-a{fill:color-mix(in srgb,#115e55 26%,var(--surface))}
:host main .wall-setup svg .ws-b{fill:color-mix(in srgb,#c79a4b 38%,var(--surface))}
:host main .wall-setup svg .ws-c{fill:color-mix(in srgb,#115e55 52%,var(--surface))}
:host main .wall-setup svg .ws-ink{font:700 17px/1 inherit;font-family:inherit;fill:var(--ink)}
:host main .wall-setup svg .ws-sky{fill:#f0c89a}
:host main .wall-setup svg .ws-hill{fill:#7fa08f}
:host main .wall-setup svg .ws-hill2{fill:#4f7d6c}
:host main .wall-setup svg .ws-night{fill:#1f2436}
:host main .wall-setup svg .ws-light,:host main .wall-setup svg .ws-glow{font:700 17px/1 inherit;font-family:inherit;fill:#fff}
:host main .wall-setup svg .ws-glow{font-size:27px;fill:#ffd98a}
:host main .wall-setup-both{display:grid;gap:20px;min-width:0}
:host main .wall-setup-stage{display:grid;align-content:start;gap:16px;min-width:0}
:host main .wall-setup-rows{display:grid;align-content:start;gap:20px;min-width:0}
:host main .wall-setup-preview{position:relative;min-width:0;align-self:start}
:host main .wall-setup-preview.is-aside{display:none}
:host main .wall-setup-sample:not([hidden]){display:grid;gap:8px;min-width:0}
:host main .wall-setup-sample>h3:not(#x#y){margin:0;font-size:15px;font-weight:600}
:host main .wall-setup-form{display:grid;align-content:start;gap:28px;min-width:0}
:host main .wall-setup-form.is-alone{width:100%;max-width:560px;margin-inline:auto}
:host main .wall-setup>.wall-setup-hint:not(#x#y#z){max-width:560px}
:host main .wall-setup-part{display:grid;gap:12px;min-width:0;margin:0!important;padding:0!important;border:0!important;background:none!important;box-shadow:none!important}
:host main .wall-setup-part>h3:not(#x#y#z){font-size:16px;font-weight:700;line-height:1.35}
:host main .wall-setup-hint:empty{display:none}
:host main .wall-setup-hint:not(#x#y#z){color:var(--muted);font-size:14px;line-height:1.45}
:host main .wall-setup-label{color:var(--ink);font-size:14px;font-weight:600;line-height:1.4}
:host main .wall-setup-sub{display:grid;gap:12px;min-width:0;margin-bottom:8px;padding:14px;border-radius:14px;background:color-mix(in srgb,var(--ink) 4%,transparent)}
:host main .wall-setup .setting-switch:not(#x#y#z){display:flex;align-items:center;justify-content:space-between;gap:16px;min-height:44px;margin:0;padding:4px 0;border:0;font-size:15px;font-weight:400;line-height:1.4}
:host main .wall-setup .setting-switch>span:not(#x#y){order:1;flex:1 1 auto;min-width:0}
:host main .wall-setup .setting-switch>input:not(#x#y){order:2;flex:none;margin:0}
:host main .wall-setup .setting-switch small{display:block;color:var(--muted);font-size:13px;line-height:1.4}
:host main .wall-setup .settings-field:not(#x#y#z){display:grid;gap:6px;min-width:0;margin:0;color:var(--ink);font-size:14px;font-weight:600;line-height:1.4}
:host main .wall-setup .settings-field>small{color:var(--muted);font-size:13px;font-weight:400}
:host main .wall-setup .settings-field>input:not([type=range]):not(#x#y#z),:host main .wall-setup .settings-field>select:not([type=range]):not(#x#y#z),:host main .wall-setup .settings-field>textarea:not([type=range]):not(#x#y#z){box-sizing:border-box;width:100%;min-width:0;max-width:none;margin:0}
:host main .wall-setup-slider-head{display:flex;justify-content:space-between;gap:12px}
:host main .wall-setup-slider-head output{color:var(--muted);font-weight:400;font-variant-numeric:tabular-nums}
:host main .wall-setup input[type=range]:not(#x#y#z){width:100%;min-height:32px;margin:0;padding:0;border:0;background:none;box-shadow:none;accent-color:var(--accent)}
:host main .wall-setup-missing{display:grid;gap:10px;justify-items:start;min-width:0}
:host main .wall-setup-missing>button:not(#x#y#z){margin:0}
:host main .wall-setup-choice{display:grid;gap:6px;min-width:0}
:host main .wall-setup-choice>.segmented:not(#x#y#z){display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);width:100%;max-width:none;margin:0}
:host main .wall-setup-choice>.segmented>button:not(#x#y#z){min-width:0;margin:0;padding-inline:8px;white-space:normal;overflow-wrap:anywhere;line-height:1.25}
:host main .wall-setup-two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
:host main .wall-setup .care-chips>button:not(#x#y#z){min-width:0;min-height:44px;margin:0;padding:8px 14px;font-size:14px}
:host main .wall-setup-x:not(#x#y#z){display:grid;place-items:center;flex:none;width:44px;min-width:44px;height:44px;min-height:44px;margin:0;padding:0;font-size:18px;line-height:1}
:host main .wall-setup-count{display:grid;grid-template-columns:minmax(0,1fr) 44px;align-items:end;gap:10px;min-width:0}
:host main .wall-setup-count>label:nth-of-type(1):not(#x#y#z),:host main .wall-setup-count>.setting-switch:not(_):not(#x#y#z){grid-column:1/-1}
:host main .wall-setup-count+.wall-setup-count{padding-top:14px;border-top:1px solid var(--line)}
:host main .wall-setup-more:not(#x#y#z){justify-self:start;min-height:44px;margin:0}
:host main .wall-setup-device{display:flex;align-items:center;gap:8px;min-width:0}
:host main .wall-setup-device>span{flex:1 1 auto;min-width:0;font-size:15px;overflow-wrap:anywhere}
:host main .wall-setup-found{display:grid;min-width:0}
:host main .wall-setup-found:empty{display:none}
:host main .wall-setup-hit:not(#x#y#z){display:grid;gap:1px;width:100%;min-height:48px;margin:0;padding:8px 0;border:0;border-radius:0;background:none;box-shadow:none;color:var(--ink);text-align:start;white-space:normal}
:host main .wall-setup-hit+.wall-setup-hit:not(#x#y#z){border-top:1px solid var(--line)}
:host main .wall-setup-hit strong{font-size:15px;font-weight:600;overflow-wrap:anywhere}
:host main .wall-setup-hit small{color:var(--muted);font-size:13px;font-weight:400;overflow-wrap:anywhere}
:host main .wall-setup-place{display:grid;gap:8px}
:host main .wall-setup-place>.wall-position-grid:not(#x#y){max-width:220px;margin:0}
:host main .wall-setup-place>.wall-position-grid>button:not(#x#y#z){min-width:0;margin:0;padding:0;border:0;border-radius:8px;background:color-mix(in srgb,var(--ink) 8%,var(--surface));box-shadow:none}
:host main .wall-setup-place>.wall-position-grid>button[aria-pressed=true]:not(#x#y#z){background:var(--accent)!important}
:host main .wall-setup-path{color:var(--muted);font-size:14px;overflow-wrap:anywhere}
:host main .wall-setup-steps:not(#x#y#z){display:grid;gap:14px;padding:0;list-style:none;counter-reset:step;font-size:16px;line-height:1.45}
:host main .wall-setup-steps>li{position:relative;min-height:32px;padding-inline-start:46px;display:flex;align-items:center;counter-increment:step}
:host main .wall-setup-steps>li::before{content:counter(step);position:absolute;inset-inline-start:0;top:50%;display:grid;place-items:center;width:32px;height:32px;border-radius:50%;background:var(--accent-soft);color:var(--accent);font-size:15px;font-weight:700;transform:translateY(-50%)}
:host main .wall-setup-code{display:grid;place-items:center;justify-self:center;width:232px;height:232px;border-radius:16px;background:#fff}
:host main .wall-setup-code[data-empty]{align-content:center;gap:12px;box-sizing:border-box;padding:16px;border:1px dashed var(--line);background:var(--surface);color:var(--ink);text-align:center}
:host main .wall-setup-code>p:not(#x#y){margin:0;font-size:15px;line-height:1.4}
:host main .wall-setup-code>button:not(#x#y){margin:0}
:host main .wall-setup-code img{display:block;width:216px;height:216px;image-rendering:pixelated}
:host main .wall-setup-pin{display:grid;gap:12px}
:host main .wall-setup-person{display:flex;flex-wrap:wrap;align-items:center;gap:12px;min-height:56px;padding:6px 0;box-sizing:border-box}
:host main .wall-setup-person+.wall-setup-person{border-top:1px solid var(--line)}
:host main .wall-setup-person>strong{flex:1 1 auto;min-width:0;font-size:15px;font-weight:600;overflow-wrap:anywhere}
:host main .wall-setup-person>button:not(#x#y#z){margin:0;min-height:44px}
:host main .wall-setup-person>.settings-field,:host main .wall-setup-person>.wall-setup-actions,:host main .wall-setup-person>.wall-setup-hint{flex:1 1 100%}
:host main .wall-setup-person>.wall-setup-hint:empty{display:none}
:host main .wall-setup-fold:not(#x#y){margin:0;padding:0;border:0;border-block:1px solid var(--line);border-radius:0;background:none}
:host main .wall-setup-fold>summary:not(#x#y){min-height:56px}
:host main .wall-setup-fold[open]:not(#x#y){padding-bottom:16px}
:host main .wall-setup-fold .wall-experience-fields{display:grid;gap:12px}
:host main .wall-setup .room-settings:not(#x#y){margin:0;padding:0;border:0}
@media(min-width:1000px){
 :host main .wall-setup-both{grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:32px;align-items:start}
 :host main .wall-setup-both.is-new>.wall-setup-stage{position:sticky;top:calc(var(--page-top) + 27px)}
 :host main .wall-setup-rows>.wall-setup-list:first-child{border-top:0}
 :host main .wall-setup-rows>.wall-setup-list:first-child>.wall-setup-row:first-child:not(#x#y#z){padding-top:0}
 :host main .wall-setup-preview.is-aside{display:block;position:sticky;top:calc(var(--page-top) + 27px)}
 :host main .wall-setup-thumb{width:144px}
}
/* On a phone the look of a display is judged by its picture, so it stays above the fields. */
@media(max-width:999px){:host main [data-wall-at=look] .wall-setup-preview.is-aside{display:block}}
/* Task helpers: a short break, why a task is with somebody, learned durations, sick days. */
:host main .task-break{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:0 0 16px}
:host main .task-break>span{color:var(--muted);font-size:14px;margin-inline-end:4px}
:host main .task-break>button:not(#x#y#z){min-height:44px;margin:0;padding:0 14px;border:1px solid var(--line);border-radius:999px;background:var(--surface);box-shadow:none;color:var(--ink);font-size:14px;font-weight:600}
:host main .task-break>button[aria-pressed=true]:not(#x#y#z){border-color:var(--accent)!important;background:var(--accent)!important;color:var(--onaccent)!important}
:host main .task-why{display:grid;gap:8px;justify-items:start;margin:0 0 12px;padding:12px 14px;border-radius:12px;background:var(--accent-soft);color:var(--ink)}
:host main .task-why>p:not(#x#y){margin:0;color:var(--ink);font-size:15px;line-height:1.45}
:host main .task-why>dl{display:grid;gap:4px;width:100%;margin:0;font-size:14px}
:host main .task-why>dl>div{display:flex;justify-content:space-between;gap:12px}
:host main .task-why dt{color:var(--muted)}
:host main .task-why dd{margin:0;font-weight:600;white-space:nowrap}
:host main .task-why>button:not(#x#y#z){margin:0;min-height:44px}
:host main .task-durations>p{margin:0 0 4px;color:var(--muted);font-size:14px}
:host main .task-durations b{color:var(--ink);font-weight:600}
:host main .task-sick .care-row{padding:0}
:host main .task-swaps>h2{margin:0}
/* Recipes: stars by person. */
:host main .recipe-stars{display:grid;gap:4px}
:host main .star-head{display:flex;align-items:baseline;justify-content:space-between;gap:12px;margin-bottom:4px}
:host main .star-head>h3:not(#x#y){margin:0}
:host main .recipe-stars .star-sum{font-size:17px;white-space:nowrap;font-variant-numeric:tabular-nums}
:host main .star-row{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:0 16px;min-height:48px;min-width:0}
:host main .star-row+.star-row{border-top:1px solid var(--line)}
:host main .star-name{flex:1 1 90px;min-width:0;overflow-wrap:anywhere}
:host main .star-name b{font-weight:600}
:host main .star-buttons{display:flex}
:host main .star-buttons>button:not(#x#y#z#w),:host main .star-buttons>i:not(#x#y#z){display:grid;place-items:center;width:44px;min-width:0;height:44px;min-height:44px;margin:0;padding:0;border:0;border-radius:50%;background:none;box-shadow:none;color:var(--muted)}
:host main .star-buttons.is-fixed>i:not(#x#y#z){width:28px}
:host main .star-buttons svg{width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:1.600;stroke-linejoin:round}
:host main .star-buttons>.is-on:not(#x#y#z#w#v){color:var(--accent)}
:host main .star-buttons>.is-on svg{fill:currentColor}
/* Cooking: when to start which dish. */
:host .cook-plan[open]:not(#x#y){display:grid;gap:14px;width:min(520px,calc(100vw - 24px));align-content:start}
:host .cook-plan h2:not(#x#y),:host .cook-plan h3:not(#x#y),:host .cook-plan p:not(#x#y),:host .cook-plan ol:not(#x#y){margin:0}
:host .cook-plan-time input{min-height:48px;width:100%;box-sizing:border-box}
:host .cook-plan-dishes{display:grid;gap:8px}
:host .cook-plan-dish{display:grid;grid-template-columns:minmax(0,1fr) auto 44px;gap:8px;align-items:center}
:host .cook-plan-dish input:not(#x#y){min-height:44px;margin:0;box-sizing:border-box;width:100%}
:host .cook-plan-dish>label:not(#x#y){display:flex;align-items:center;gap:6px;margin:0;color:var(--muted);font-size:14px}
:host .cook-plan-dish>label>input:not(#x#y#z#w){width:72px;margin:0}
:host .cook-plan-dish>label:not(#x#y#z)>span{white-space:nowrap}
:host .cook-plan-drop:not(#x#y#z){width:44px;min-width:44px;height:44px;min-height:44px;margin:0;padding:0;border:0;background:none;color:var(--muted);font-size:22px;box-shadow:none}
:host .cook-plan>button:not(#x#y#z){justify-self:start;min-height:44px;margin:0}
:host .cook-plan-result{display:grid;gap:8px;padding:14px;border-radius:14px;background:var(--soft)}
:host .cook-plan-result ol{display:grid;gap:6px;padding:0;list-style:none}
:host .cook-plan-result li{display:flex;flex-wrap:wrap;gap:2px 12px;align-items:baseline;min-width:0;overflow-wrap:anywhere}
:host .cook-plan-result b{font-variant-numeric:tabular-nums}
:host .cook-plan-result small{color:var(--muted)}
:host .cook-plan-late{display:grid;gap:8px;justify-items:start}
:host .cook-plan-late>button:not(#x#y#z){min-height:44px;margin:0}
:host .cook-plan-status{color:var(--danger)}
/* Shopping: the total below the list, like on a receipt, and the plan for one or two shops. */
:host main .basket-line{display:flex;align-items:center;flex-wrap:wrap;gap:4px 16px;margin:12px 4px 0}
:host main .basket-line[hidden]{display:none}
:host main .basket-text{display:grid;gap:2px;flex:1 1 140px;min-width:0}
:host main .basket-text span{white-space:nowrap}
:host main .basket-text>p:not(#x#y#z){display:flex;flex-wrap:wrap;gap:0 14px}
:host main .basket-text>p:not(#x#y),:host main .basket-text>small:not(#x#y){margin:0;color:var(--muted);font-size:14px;line-height:1.4}
:host main .basket-text b{color:var(--ink);font-weight:600;font-variant-numeric:tabular-nums}
:host main .basket-line>button:not(#x#y#z){min-height:44px;margin:0}
:host .basket-plan{display:grid;gap:4px;margin:4px 0 12px}
:host .basket-plan>h3:not(#x#y),:host .basket-plan>p:not(#x#y){margin:0}
:host .basket-plan>p,:host .basket-plan>small{color:var(--muted);font-size:14px;line-height:1.45}
:host .basket-plan b{color:var(--ink);font-weight:600;font-variant-numeric:tabular-nums}
:host .basket-plan details:not(#x#y#z){margin:0;padding:0;border:0;border-top:1px solid var(--line);border-radius:0;background:none;box-shadow:none}
:host .basket-plan summary:not(#x#y){display:list-item;min-height:44px;box-sizing:border-box;padding:11px 0;font-size:15px;cursor:pointer}
:host .basket-plan ul{display:grid;gap:4px;margin:0 0 8px;padding:0;list-style:none}
:host .basket-plan li{display:flex;justify-content:space-between;gap:12px;font-size:15px}
:host main .task-heavy b{color:var(--ink);font-weight:600}
:host main .task-heavy .care-copy{flex-basis:260px}
:host main .task-heavy .care-row:first-child{padding-top:0}
:host main .task-heavy .care-row:last-child{padding-bottom:0}
:host main .task-swaps small b{color:var(--ink);font-weight:600}
:host main .task-lost{display:grid;gap:8px;justify-items:start}
:host main .task-lost>p,:host main .task-lost>ul{margin:0;font-size:14px}
:host main .task-lost>ul{padding-inline-start:20px}
:host main .task-lost>button:not(#x#y#z){min-height:44px;margin:0}
:host main .task-help-wanted .task>.task-options:not(#x#y#z),:host main .task-help-wanted .task>.draghandle:not(#x#y#z){display:none!important}
:host main .task-help-wanted .task>.claim-button:not(#x#y#z){flex:none;align-self:center;margin:0}
/* 0.92: the side bar keeps settings and account at the bottom, the areas scroll above without a bar next to the symbols */
.workspace-sidebar .workspace-sidebar-scroll,.workspace-sidebar .workspace-sidebar-foot{display:grid;grid-template-columns:minmax(0,1fr);gap:2px;align-content:start;min-width:0}
@container ah-workspace (min-width:1100px){
:host(:not([data-mobile-layout])) .workspace-sidebar .workspace-sidebar-inner:not(#x){display:flex;flex-direction:column;height:calc(100dvh - 92px);max-height:none;overflow:visible}
:host(:not([data-mobile-layout])) .workspace-sidebar .workspace-sidebar-scroll{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none;padding-block:2px}
:host(:not([data-mobile-layout])) .workspace-sidebar .workspace-sidebar-scroll::-webkit-scrollbar{display:none}
:host(:not([data-mobile-layout])) .workspace-sidebar .workspace-sidebar-foot{flex:none;padding-top:8px;border-top:1px solid var(--line)}
}
.workspace-sidebar-scroll[data-below=true]{-webkit-mask-image:linear-gradient(#000 calc(100% - 36px),transparent);mask-image:linear-gradient(#000 calc(100% - 36px),transparent)}
.workspace-sidebar-scroll[data-above=true]{-webkit-mask-image:linear-gradient(transparent,#000 36px);mask-image:linear-gradient(transparent,#000 36px)}
.workspace-sidebar-scroll[data-above=true][data-below=true]{-webkit-mask-image:linear-gradient(transparent,#000 36px,#000 calc(100% - 36px),transparent);mask-image:linear-gradient(transparent,#000 36px,#000 calc(100% - 36px),transparent)}
:host main .workspace-sidebar .workspace-sidebar-scroll>.workspace-sidebar-label:first-child{margin-top:2px}
:host main .workspace-sidebar .workspace-sidebar-foot>.sidebar-compact-toggle:not(#x#y){border-top:0!important;margin:0;padding-top:8px}
:host main .workspace-sidebar .workspace-sidebar-user{margin-top:0}
:host(:not([data-mobile-layout])) main[data-sidebar-compact=true] .workspace-sidebar .workspace-sidebar-label:not(#x){display:block;height:1px;margin:7px 10px;padding:0;font-size:0!important;line-height:0;background:var(--line);overflow:hidden}
:host(:not([data-mobile-layout])) main[data-sidebar-compact=true] .workspace-sidebar .workspace-sidebar-label:first-child:not(#x){display:none}
.workspace-sidebar .sidebar-tip{position:absolute;inset-inline-start:calc(100% + 8px);transform:translateY(-50%);z-index:40;padding:7px 12px;border-radius:10px;background:var(--ink);color:var(--surface);font-size:13px;font-weight:600;line-height:1.3;white-space:nowrap;pointer-events:none;box-shadow:0 6px 18px var(--shadow)}
.workspace-sidebar .sidebar-tip[hidden]{display:none}
@media print,(forced-colors:active){.workspace-sidebar .workspace-sidebar-scroll{-webkit-mask-image:none!important;mask-image:none!important}}
/* 0.92: modules in groups, each with a symbol and one sentence */
:host main .module-cluster{margin-top:24px;min-width:0}
:host main .module-settings>h3+.module-cluster{margin-top:12px}
:host main .module-cluster-head{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:2px 12px;padding-bottom:6px}
:host main .module-cluster-head>h4:not(#x){margin:0;font-size:16px;font-weight:700;line-height:1.3;color:var(--ink)}
:host main .module-cluster-head>small{color:var(--muted);font-size:13px}
:host main .module-cluster .module-settings-grid:not(#x#y){grid-template-columns:repeat(auto-fill,minmax(min(100%,400px),1fr))!important;column-gap:32px!important;margin:0;border-bottom:1px solid var(--tile-hairline)}
:host main .module-cluster .module-settings-item .reminders{margin:0;padding:0;border:0}
:host main .module-cluster label.setting-switch:not(#x#y#z){min-height:64px;padding-block:10px}
:host main .module-cluster label.setting-switch>.module-text:not(#x#y#z){display:flex;align-items:flex-start;gap:12px}
:host main .module-text>svg{flex:none;width:22px;height:22px;margin-top:1px;color:var(--accent)}
:host main .module-words{display:grid;gap:2px;min-width:0}
:host main .module-words>strong{font-size:15px;font-weight:600;line-height:1.35;color:var(--ink)}
:host main .module-words>small{font-size:13px;font-weight:400;line-height:1.4;color:var(--muted)}
:host main .setup-assistant .setup-group:not(#x#y){margin:10px 0 -8px;padding:0;font-size:15px;font-weight:700;line-height:1.3;color:var(--ink)}
@media (min-width:700px){:host main>.setup-assistant:not(#x#y#z){width:min(100%,680px)!important;max-width:680px!important;margin:16px auto 80px!important;padding:28px!important;border-radius:20px!important}}
:host .nav-dropdown-label{display:block;padding:10px 14px 4px;font-size:12px;font-weight:600;color:var(--muted)}
:host .nav-dropdown-label:not(:first-child){margin-top:4px;border-top:1px solid var(--line)}
:host .nav-dropdown:has(>.nav-dropdown-label){max-height:min(70dvh,620px);overflow-y:auto}
:host main .experience-today-grid[data-quiet]:has(>.today-summary-column>:nth-child(2))>.today-primary:not(#a#b#c#d#e#f#g){align-self:start!important}
:host main .experience-today-grid[data-quiet]>.today-summary-column:not(:has(>:nth-child(2))):not(#a#b#c#d#e#f#g){align-self:stretch!important;align-content:stretch!important}
:host main:has([data-recipes-none]) .recipe-filterbar:not(._):not(#a#b#c#d),:host main:has([data-recipes-none]) .recipe-category-filter:not(._):not(#a#b#c#d),:host main:has([data-recipes-none]) .recipe-search-more:not(._):not(#a#b#c#d),:host main:has([data-recipes-none]) .kitchen-recipe-filters:not(._):not(#a#b#c#d),:host main:has([data-recipes-none]) :is(.recipe-library-management>:not(h3,.kitchen-food-catalog)):not(#a#b#c#d){display:none!important}
:host main:has([data-recipes-none]) .pageintro [data-action="recipe-new"]:not(#a#b#c#d){display:none!important}
:host main .recipe-start>.recipe-import-card>summary:not(#a#b#c#d#e#f#g#h#i#j#k#l){display:none!important}
:host main .recipe-start>.recipe-import-card:not(#a#b#c#d){margin:0 0 12px;padding:0;border:0;background:none}
:host main .recipe-start>.recipe-import-card:not([open]):not(#a#b#c#d){display:none}
:host main .recipe-start:not(#x#y#z)>h3,:host main .recipe-start:not(#x#y#z)>h4,:host main .recipe-start:not(#x#y#z)>p{margin:0}
:host main .recipe-start:not(#x#y#z)>h3{font-size:var(--fs-title,18px)}
:host main .recipe-start:not(#x#y#z)>h4{margin-top:20px;font-size:15px;font-weight:600}
:host main .recipe-start:not(#x#y#z)>p{margin-top:4px;font-size:15px;line-height:1.45;color:var(--muted)}
:host main .recipe-start-ways:not(#x#y#z){display:flex;flex-wrap:wrap;gap:8px;margin:14px 0}
:host main .recipe-start-ways>button:not(#x#y#z){flex:1 1 140px;max-width:260px;min-height:44px;margin:0}
:host main .recipe-start-samples:not(#x#y#z){display:grid;margin-top:4px}
:host main .recipe-start-samples>button:not(#a#b#c#d#e#f#g#h#i#j#k#l){display:flex;align-items:center;width:100%;min-height:48px;margin:0;padding:8px 0!important;border:0!important;border-top:1px solid var(--line)!important;border-radius:0!important;background:none!important;color:var(--ink)!important;font-size:15px;font-weight:500;text-align:start;justify-content:flex-start}
:host main .recipe-start-samples>button:first-child:not(#a#b#c#d#e#f#g#h#i#j#k#l#m){border-top:0!important}
:host main .meal-day-empty:not(#a#b#c#d#e#f#g#h#i#j#k#l){display:grid!important;grid-template-columns:repeat(2,minmax(min-content,1fr));gap:8px!important}
:host main .meal-day-empty[data-fields="3"]:not(#a#b#c#d#e#f#g#h#i#j#k#l){grid-template-columns:repeat(3,minmax(0,1fr))}
:host main .meal-day-empty>.meal-slot-add:not(#a#b#c#d#e#f#g#h#i#j#k#l){min-width:0;min-height:44px!important;margin:0!important;padding:6px 8px!important;border:1px solid var(--line)!important;border-radius:10px!important;overflow-wrap:anywhere}
:host main .meal-day-empty[data-fields="2"]>.meal-slot-add:not(#a#b#c#d#e#f#g#h#i#j#k#l){white-space:nowrap;overflow-wrap:normal}
@media(max-width:600px){:host main .meal-day:has(>.meal-day-empty[data-fields="2"]):not(#a#b#c#d#e#f#g#h#i#j#k#l){display:grid!important;grid-template-columns:minmax(92px,.8fr) minmax(0,2fr)!important;gap:10px!important;align-items:center}
:host main .meal-day:has(>.meal-day-empty[data-fields="2"])>.meal-day-date:not(#a#b#c#d#e#f#g#h#i#j#k#l){display:flex!important;flex-direction:row!important;flex-wrap:wrap!important;gap:0 6px!important;margin:0!important;padding:0!important}}
@media(max-width:350px){:host main .meal-day:has(>.meal-day-empty[data-fields="2"]):not(#a#b#c#d#e#f#g#h#i#j#k#l){grid-template-columns:minmax(0,1fr)!important}:host main .meal-day-empty[data-fields="3"]:not(#a#b#c#d#e#f#g#h#i#j#k#l){grid-template-columns:minmax(0,1fr)}}
:host main .experience-today-grid[data-quiet=shopping] .experience-today-shopping:not(#a#b#c#d#e#f#g){order:2!important}
:host main .experience-today-calendar>.workspace-card-heading+small:not(#x#y#z):not([role=status]){display:block;margin:0 0 6px;font-size:15px;line-height:1.4;color:var(--muted)}
:host main .experience-today-tasks>.today-nothing:not(#x#y#z){margin:0 0 6px;font-size:15px;line-height:1.4;color:var(--muted)}
`;
