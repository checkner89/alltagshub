// Alltagshub design rules (0.62.1). One place for type, buttons, fields, surfaces and progress.
// Loaded last, so these rules win over older layers. See docs/DESIGN-RULES.md.

export const RULES_CSS = String.raw`
:host main .shopping-category-group .market-category{font-size:13px;font-weight:600;color:var(--muted);margin:10px 0 2px;overflow-wrap:anywhere}
:host main .shopping-row .market-grip:not(#x){width:44px;min-width:44px;height:44px;flex:none;padding:0;border:0;box-shadow:none;cursor:grab;font-size:20px;color:var(--muted);background:transparent}
:host main [data-market] .market-grip{touch-action:none}
:host main .market-picker{width:100%;margin-block:8px}
:host main .shopping-category-group.market-target{background:var(--soft);border-radius:12px}
:host main .shopping-row.market-moving{opacity:.55}
:host main .shopping-quick .grocery-stepper:not(#x):not(#y) > :is(input,button){border:0!important;border-radius:0!important;box-shadow:none!important;background:transparent!important;box-sizing:border-box;padding:0!important}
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
:host .progress-settings :is(select,input[type=number]){width:100%;min-height:44px;box-sizing:border-box}
:host .progress-photo{border-radius:50%;object-fit:cover;outline:3px solid transparent;outline-offset:2px;margin:6px}
:host .progress-photo[data-frame=sage]{outline-color:#468578}
:host .progress-photo[data-frame=gold]{outline-color:#bc8a26}
:host .progress-photo[data-frame=blue]{outline-color:#4980b0}
:host .progress-photo[data-frame=berry]{outline-color:#ac5480}
:host .progress-photo[data-frame=aurora]{outline-color:var(--accent);box-shadow:0 0 0 6px color-mix(in srgb,var(--accent) 18%,transparent)}
:host .progress-feedback{position:fixed;inset:auto 12px calc(88px + env(safe-area-inset-bottom));width:fit-content;max-width:calc(100% - 24px);margin:auto;padding:10px 16px;box-sizing:border-box;background:var(--ink);color:var(--surface);border-radius:12px;z-index:20;pointer-events:none}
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
:host :is(main,dialog) :is(button,summary,a,label,h1,h2,h3){hyphens:manual;-webkit-hyphens:manual}

/* Buttons: tonal by default, filled accent for the one main action, no outlines */
:host :is(main,dialog) :is(button:not([class]),button[class=""],button.active,button.secondary){min-height:var(--btn-h);border-radius:var(--btn-radius);padding:10px 18px;font-size:var(--fs-body);font-weight:600;line-height:1.25;letter-spacing:0;border:1px solid transparent;background:var(--tonal);color:var(--ink);box-shadow:none;text-wrap:balance;transition:background-color .14s ease,transform .14s ease,box-shadow .14s ease}
:host :is(main,dialog) :is(button:not([class]),button[class=""],button.secondary):hover:not([disabled]){background:var(--tonal-strong)}
:host :is(main,dialog) button.active{background:var(--accent);color:var(--onaccent);box-shadow:0 1px 2px color-mix(in srgb,var(--accent) 30%,transparent)}
:host :is(main,dialog) button.active:hover:not([disabled]){background:color-mix(in srgb,var(--accent) 88%,var(--ink))}
:host :is(main,dialog) :is(button:not([class]),button[class=""],button.active,button.secondary):active:not([disabled]){transform:scale(.98)}
:host :is(main,dialog) :is(button:not([class]),button[class=""],button.active,button.secondary)[disabled]{opacity:.45;cursor:not-allowed}
:host :is(main,dialog,nav,aside,header) :is(button,a,summary,input,select,textarea,[tabindex]):focus-visible{outline:3px solid var(--accent);outline-offset:2px;box-shadow:none}
:host .recipe-search-field:focus-within{outline:3px solid var(--accent);outline-offset:2px}
@media (prefers-reduced-motion:reduce){:host *{animation-duration:.01ms!important;transition-duration:.01ms!important}}
:host :is(main,dialog) :is(button[data-action*="delete"],button[data-action*="remove"],button.danger){color:var(--danger)}
:host :is(main,dialog) :is(button[data-action*="delete"],button[data-action*="remove"],button.danger):is(:not([class]),[class=""],.danger):not(#x){background:var(--danger-soft)!important;border-color:transparent!important;color:var(--danger)}

:host :is(main,dialog) :is(button:not([class]),button[class=""],button.active,button.secondary,button.danger,.workspace-add,.experience-shopping-mode,.catalog-edit-action):not(:is(.workspace-sidebar,.nav-dropdown,.mobile-dock,.segmented,.my-task-filters,[role=tablist],.calendar-strip,.experience-quick,.child-dashboard) *){border-radius:var(--btn-radius)!important}
:host :is(main,dialog) :is(button:not([class]),button[class=""],button.secondary,.workspace-add,.experience-shopping-mode,.catalog-edit-action):not([data-action*="delete"]):not([data-action*="remove"]):not(:is(.workspace-sidebar,.nav-dropdown,.mobile-dock,.segmented,.my-task-filters,[role=tablist],.calendar-strip,.experience-quick,.child-dashboard) *){background:var(--tonal)!important;border-color:transparent!important;color:var(--ink)}
:host :is(main,dialog) :is(button:not([class]),button[class=""],button.secondary,.workspace-add,.experience-shopping-mode,.catalog-edit-action):not([disabled]):not(:is(.workspace-sidebar,.nav-dropdown,.mobile-dock,.segmented,.my-task-filters,[role=tablist],.calendar-strip,.experience-quick,.child-dashboard) *):hover{background:var(--tonal-strong)!important}
:host :is(main,dialog) button.danger{background:var(--danger-soft)!important;border-color:transparent!important;color:var(--danger)}
/* Older controls follow the same pills (0.62.0) */
:host :is(main,dialog) :is(.calendar-setup-edit,.claim-button,.recipe-shop-button,.ai-reset,.actual-button:not(.icon-button),.org-related-link):not(#x){min-height:var(--btn-h);border-radius:var(--btn-radius)!important;padding:10px 18px;font-size:var(--fs-body);font-weight:600;line-height:1.25;border:1px solid transparent!important;background:var(--tonal)!important;color:var(--ink);box-shadow:none}
:host :is(main,dialog) :is(.calendar-setup-edit,.claim-button,.recipe-shop-button,.ai-reset,.actual-button,.org-related-link):not([disabled]):not(#x):hover{background:var(--tonal-strong)!important}
:host :is(main,dialog) .actual-button.icon-button:not(#x){min-width:44px;min-height:44px;border-radius:999px!important;border:0!important;background:var(--tonal)!important;color:var(--ink)}
:host :is(main,dialog) :is(.task-options,.focused-row-actions)>summary:not(#x){min-width:44px;min-height:44px;display:inline-grid;place-items:center;padding:0 12px;border-radius:999px;border:0!important;background:var(--tonal);color:var(--ink);list-style:none;cursor:pointer;font-weight:700}
:host :is(main,dialog) :is(.task-options,.focused-row-actions)>summary::-webkit-details-marker{display:none}
:host :is(main,dialog) :is(button.danger,button.danger-button,.dialog-danger):not(#x){border-radius:var(--btn-radius)!important;min-height:var(--btn-h);padding:10px 18px;font-size:var(--fs-body);font-weight:600}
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
:host main .shopping-editor label:has(>select[data-pantry-field="category"]):not(#x){grid-column:1/-1}:host main .shopping-editor select[data-pantry-field="category"]:not(#x){width:100%}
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
:host :is(main,dialog) fieldset:is(.weekly-food,.meal-diners):not(#x){border:1px solid var(--line);border-radius:var(--field-radius);padding:12px 14px;margin:12px 0;min-width:0}
:host :is(main,dialog) fieldset>legend:not(#x){font-size:var(--fs-label);font-weight:600;color:var(--ink);padding:0 6px}
:host :is(main,dialog) .shopping-budget :is(label,.fields)+button{margin-top:12px}
:host :is(main,dialog) :is(.segmented,.my-task-filters,[role=tablist]){background:var(--tonal);border:0;border-radius:999px;padding:4px;gap:4px;box-shadow:none}
:host :is(main,dialog) :is(.segmented,.my-task-filters,[role=tablist])>button:not(#x){min-height:44px;border-radius:999px!important;background:transparent!important;border:0!important;color:var(--muted);font-size:14px;font-weight:600;padding:6px 12px;box-shadow:none;white-space:nowrap}
:host :is(main,dialog) :is(.segmented,.my-task-filters,[role=tablist])>button:is(.active,[aria-selected="true"],[aria-pressed="true"]):not(#x){background:var(--surface)!important;color:var(--ink)!important;box-shadow:0 1px 2px color-mix(in srgb,var(--ink) 12%,transparent),0 2px 8px -4px color-mix(in srgb,var(--ink) 25%,transparent)}
:host :is(main,dialog) .settings-tabs:not(#x){display:flex;flex-wrap:wrap;border-radius:20px}
:host :is(main,dialog) .settings-tabs>button:not(#x){flex:1 1 auto}
:host :is(main,dialog) .my-task-filters:not(#x){display:grid;grid-template-columns:repeat(5,minmax(0,1fr));overflow:visible}
:host :is(main,dialog) .my-task-filters>button:not(#x){padding:6px 4px;font-size:13px;min-width:0;overflow:hidden;text-overflow:ellipsis}
@media (max-width:600px){:host :is(main,dialog) .my-task-filters:not(#x){display:flex;overflow-x:auto;scrollbar-width:thin;max-width:100%;box-sizing:border-box}:host :is(main,dialog) .my-task-filters>button:not(#x){flex:0 0 auto;padding:6px 10px;overflow:visible;text-overflow:clip}}
:host main .workspace-sidebar button:not(#x){background:transparent!important;border:0!important;border-radius:10px!important;min-height:40px;padding:8px 12px;font-size:14px;font-weight:500;color:var(--ink);box-shadow:none}
:host main .workspace-sidebar button:not(#x):hover{background:var(--tonal)!important}
:host main .workspace-sidebar button[aria-current=page]:not(#x){background:var(--accent-soft)!important;color:var(--ink);font-weight:650}
:host main .workspace-sidebar .workspace-sidebar-label{font-size:12px;font-weight:600;color:var(--muted);letter-spacing:.02em;margin:14px 12px 4px}
:host main .workspace-sidebar .sidebar-compact-toggle:not(#x){color:var(--muted);font-size:13px;border-bottom:1px solid var(--line)!important;border-radius:0!important;margin-bottom:6px}
:host main .workspace-sidebar button.sidebar-compact-toggle[aria-expanded]::after{display:none!important}:host main .workspace-sidebar .sidebar-compact-toggle>span{white-space:nowrap}
:host main .experience-shopping-mode:not(#x){background:var(--accent)!important;color:var(--onaccent)!important;gap:8px;min-height:var(--btn-h);align-self:center}
:host :is(main,dialog) .head{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
:host :is(main,dialog) .head>:is(h2,h3,strong){flex:1 1 auto;min-width:0}
:host :is(main,dialog) .head>button:not(#x){flex:0 0 auto;white-space:nowrap;min-width:max-content}
:host :is(main,dialog) .fields>div:has(>label>[data-field="mode"]){grid-column:1/-1;order:3;display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px}
@media (max-width:600px){:host :is(main,dialog) .catalog-filters :is(select,input):not(#x){min-height:40px;font-size:15px;padding-top:8px;padding-bottom:8px}}
/* Fields */
:host :is(main,dialog) :is(input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=color]):not([type=file]):not([type=hidden]),select,textarea){min-height:var(--btn-h);border-radius:var(--field-radius);border:1px solid var(--line-strong);background:var(--surface);color:var(--ink);font-size:var(--fs-input);line-height:1.35;padding:10px 12px;box-sizing:border-box;max-width:100%}
:host :is(main,dialog) textarea{min-height:96px;resize:vertical}
:host :is(main,dialog) select:not([multiple]):not(#x){-webkit-appearance:none;appearance:none;padding-right:36px;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23888' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 12px center;background-size:16px;text-overflow:ellipsis}
:host :is(main,dialog) :is(input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=color]):not([type=file]):not([type=hidden]),select,textarea){background-color:var(--surface)!important;border:1px solid var(--line-strong)!important}
:host :is(main,dialog) [class*="search-field"] input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=color]):not([type=file]):not([type=hidden]):not(#x){border:0!important;box-shadow:none!important;min-height:40px}
:host :is(main,dialog) .calendar-filters select:not([multiple]):not(#x){font-size:14px;padding:8px 26px 8px 10px;min-height:40px;background-position:right 8px center;background-size:14px}
:host :is(main,dialog) .recipe-import-card>summary{white-space:nowrap;justify-content:center;gap:8px}
:host :is(main,dialog) .recipe-import-card>summary::before,:host :is(main,dialog) .recipe-import-card>summary::after{display:none!important}
:host :is(main,dialog) :is(input,select,textarea):focus{border-color:var(--accent)}
:host :is(main,dialog) ::placeholder{color:color-mix(in srgb,var(--muted) 80%,transparent)}
:host :is(main,dialog) label>:is(input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=color]),select,textarea){display:block;width:100%;margin-top:6px;margin-bottom:0}

/* Surfaces */
:host :is(main,dialog) :is(section,.card,details.experience-disclosure){border-radius:var(--card-radius)}
@media (max-width:600px){:host :is(main,dialog) :is(section,.card,details.experience-disclosure){border-radius:16px}}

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
:host .bank-rule-form :is(input,select){width:100%;box-sizing:border-box}
:host .finance-compare{display:block;margin-top:8px;color:var(--muted);font-size:var(--fs-caption,13px)}
/* 0.68.0 audit fixes */
:host [data-ai-test]:not(#x),:host [data-ai-save-activation]:not(#x){margin:4px 8px 4px 0}
:host .portion-shortcuts button:not(#x){white-space:nowrap;font-size:var(--fs-label,13px);padding-inline:10px}
/* My tasks: the date groups move as one block in page customizing. */
:host main .my-task-groups{display:grid;gap:var(--space-4,16px);min-width:0}
:host main .my-task-groups:empty{display:none}
:host main .my-task-groups>section{margin:0;min-width:0;border-radius:var(--tile-radius,17px);border:1px solid var(--tile-hairline,var(--line));box-shadow:none}
/* Buttons keep one line: rows wrap whole buttons instead of breaking their labels. */
:host main .meal-week>button:is([data-action=meal-toggle-extras],[data-action=meal-month-open]){display:inline-flex!important;align-items:center;width:auto!important;max-width:100%;margin:8px 8px 0 0!important;min-height:40px;white-space:nowrap}
:host main .ai-controls{display:flex;flex-wrap:wrap;gap:8px}
:host main .ai-controls>button{flex:1 1 auto;min-width:0;white-space:nowrap}
:host main .catalog-row .actual-button{white-space:nowrap;flex:none}
:host main .appearance-decor:not(#x){display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
:host main .appearance-decor>button:not(#x){min-width:0;width:100%;white-space:nowrap;padding-inline:4px;font-size:var(--fs-label,13px);overflow:hidden;text-overflow:ellipsis}
/* Support Alltagshub: star invitation first, further options below. */
:host main .support-block h3{margin:0 0 6px;font-size:var(--fs-title,17px)}
:host main .support-block h3:not(:first-child){margin-top:24px}
:host main .support-block .support-action{border-radius:999px;white-space:nowrap}
:host main .support-block .support-action.support-star{background:var(--accent);border-color:transparent;color:var(--onaccent,#fff)}
:host main .support-block .support-action.support-star:hover{background:color-mix(in srgb,var(--accent) 88%,var(--ink));color:var(--onaccent,#fff)}
/* Loose disclosures between cards get the same card surface as their neighbours. */
:host main :is(details.org-family-timers,details.progress-detail[data-progress-settings]):not(section *):not(#x){display:block;margin:0 0 var(--space-4,16px);padding:0 16px;border:1px solid var(--tile-hairline,var(--line));border-radius:var(--tile-radius,17px);background:var(--surface)}
:host main :is(details.org-family-timers,details.progress-detail[data-progress-settings]):not(section *)>summary:not(#x){min-height:52px;display:flex;align-items:center}
:host main :is(details.org-family-timers,details.progress-detail[data-progress-settings])[open]:not(section *):not(#x){padding-bottom:16px}
/* Secondary actions: outline instead of a grey fill. One filled primary per area stays as it is. */
:host{--btn-line:color-mix(in srgb,var(--ink) 24%,var(--surface))}
:host :is(main,dialog) :is(button:not([class]),button[class=""],button.secondary,.calendar-setup-edit,.claim-button,.recipe-shop-button,.ai-reset,.actual-button,.org-related-link,.workspace-add,.catalog-edit-action,.hp-dialog button,.hp-entry button,.calendar-planner-actions button,.calendar-more-row button,.calendar-filter-actions button):not(.active,.danger-button,.hp-close,[aria-pressed="true"],[role=tab],[disabled]):not(.hp-body .hp-primary):not(:is(.segmented,.my-task-filters,[role=tablist],.mobile-dock,.nav-dropdown,.workspace-sidebar,.calendar-event-views,.calendar-week-strip,.calendar-more-list,.hp-tabs,.shopping-row) *):not(#x):not(#y){background:transparent!important;border:1px solid var(--btn-line)!important;box-shadow:none!important;color:var(--ink)}
:host :is(main,dialog) :is(button:not([class]),button[class=""],button.secondary,.actual-button,.hp-dialog button,.hp-entry button,.calendar-planner-actions button,.calendar-more-row button,.calendar-filter-actions button):not(.active,.danger-button,[aria-pressed="true"],[disabled]):hover:not(#x):not(#y){background:var(--tonal)!important}
:host :is(main,dialog) :is(.task-options,.focused-row-actions)>summary:not(#x):not(#y){background:transparent!important;border:1px solid var(--btn-line)!important}
:host :is(main,dialog) :is(.task-options,.focused-row-actions)>summary:hover:not(#x):not(#y){background:var(--tonal)!important}
/* Overdue tasks: a small "Catch up" action instead of a large label. */
:host :is(main,dialog) .task-options.task-overdue>summary:not(#x):not(#y){min-width:0;min-height:36px;padding:0 12px;font-size:var(--fs-label,13px);font-weight:600;line-height:1.2;white-space:nowrap;width:auto}
:host :is(main,dialog) .task-options.task-overdue[open]>summary:not(#x):not(#y){width:auto;margin-inline-start:0}
/* Tasks pages: one action row, secondary actions left, primary last. */
:host main>.pageintro>.head:has(>.hp-entry-inline):not(#x):not(#y){display:flex!important;flex-wrap:wrap;align-items:center;justify-content:flex-start!important;gap:6px;grid-template-columns:none!important;width:100%}
:host main>.pageintro>.head>.hp-entry-inline{display:contents}
:host main>.pageintro>.head:has(>.hp-entry-inline) :is(button):not(#x):not(#y){width:auto!important;flex:0 0 auto!important;min-height:40px!important;padding:8px 10px!important;font-size:var(--fs-label,13px)!important;white-space:nowrap}
:host main>.pageintro>.head:has(>.hp-entry-inline)>button.active:not(#x):not(#y){margin-inline-start:auto}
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
:host main .progress-milestones .pd-list>details>:is(p,h3):not(#x){margin:0;padding:10px 0;border-top:1px solid color-mix(in srgb,var(--line) 70%,transparent);font-size:var(--fs-body,15px);line-height:1.4}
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
:host main .calendar-more-list:not(#x){position:absolute;right:0;top:calc(100% + 6px);z-index:30;display:grid;min-width:220px;padding:6px;border:1px solid var(--line);border-radius:16px;background:var(--surface);box-shadow:0 12px 32px rgba(0,0,0,.14)}
:host main .calendar-more-list>button:not(#x):not(#y){display:flex!important;height:auto!important;width:100%!important;align-items:center;gap:10px;width:100%;min-height:44px;padding:0 12px;border:0!important;border-radius:10px;background:transparent!important;color:var(--ink);font-size:var(--fs-body,15px);font-weight:500;text-align:left;justify-content:flex-start}
:host main .calendar-more-list>button:hover:not(#x):not(#y){background:var(--tonal)!important}
:host main .calendar-more-list>button svg{width:20px;height:20px;flex:none}
:host main .calendar-more-views:not(#x){display:grid;gap:8px;margin:4px 0 12px;padding:0 0 12px;border-bottom:1px solid var(--line)}
:host main .calendar-more-views>strong:not(#x){font-size:var(--fs-label,13px);font-weight:600;color:var(--muted)}
:host main .calendar-more-row:not(#x){display:flex;flex-wrap:wrap;gap:8px}
:host main .calendar-more-row :is(button):not(#x):not(#y){width:auto;min-height:40px;padding:8px 14px;font-size:var(--fs-label,13px);white-space:nowrap}
:host main .calendar-more-row>.hp-entry{display:contents}
:host main .regional-holiday-next:not(#x):not(#y){display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 8px;padding:2px 0!important;margin:0;border:0;border-radius:0;background:transparent!important;font-size:var(--fs-caption,13px)}
:host main .regional-holiday-next>b:not(#x){flex:none;font-size:var(--fs-caption,13px);font-weight:600;color:var(--muted)}
:host main .regional-holiday-next>span:not(#x){flex:0 1 auto;font-size:var(--fs-caption,13px);color:var(--ink)}
:host main .regional-holiday-next>small:not(#x){font-size:var(--fs-caption,13px);color:var(--muted)}
`;


// Child dashboards: playful, colourful and big for young kids, calmer for teens.
export const KIDS_CSS = String.raw`
:host .child-dashboard{--kid-a:#ff8a3d;--kid-b:#ff5d8f;--kid-c:#ffd23f;--kid-ink:#2b2340;--kid-card:#ffffff;--kid-bg:linear-gradient(180deg,#e8f6ff 0%,#fff6e9 100%);font-family:ui-rounded,"SF Pro Rounded","Nunito","Segoe UI",system-ui,sans-serif;color:var(--kid-ink);background:var(--kid-bg);border-radius:28px}
:host .child-dashboard[data-child-dashboard="explorer"]{--kid-a:#2bb3a3;--kid-b:#5b6cff;--kid-c:#ffc94d;--kid-bg:linear-gradient(180deg,#e9f7f4 0%,#eef0ff 100%)}
:host .child-dashboard[data-child-dashboard="teen"]{--kid-a:#6d5efc;--kid-b:#c04dff;--kid-c:#ffd166;--kid-ink:#1f1d2b;--kid-bg:linear-gradient(180deg,#f3f2fb 0%,#f7f7fa 100%);font-family:inherit}
:host .child-dashboard .child-hero{background:linear-gradient(135deg,var(--kid-a),var(--kid-b));color:#fff;border:0;border-radius:28px;box-shadow:0 18px 40px -18px color-mix(in srgb,var(--kid-b) 70%,transparent);grid-template-columns:minmax(0,1fr)}
:host .child-dashboard .child-hero :is(h2,p,small,strong){color:#fff}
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
 for(const [key,de,en] of [['local','Meine Rezepte','My recipes'],['ai','Mit KI','With AI']]){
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
:host .studio-toolbar[data-studio-editing=true]:not(#x){position:sticky;top:64px;z-index:6;display:grid;gap:8px;margin:0 0 16px;padding:12px 14px;border:1px solid var(--line);border-radius:var(--card-radius,20px);background:color-mix(in srgb,var(--bg) 88%,transparent);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);box-shadow:0 8px 24px rgba(0,0,0,.06)}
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
@container ah-workspace (max-width:300px){:host .studio-grid .studio-widget:not(#x){grid-column:1/-1}}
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
:host .studio-row-copy strong{font-size:var(--fs-body,15px);font-weight:600;line-height:1.3}
:host .studio-row-copy small{color:var(--muted);font-size:var(--fs-caption,13px)}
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
:host .studio-toolbar :is(button,select,input,summary,label):focus-visible,:host .studio-widget :is(button,select):focus-visible{outline:2px solid var(--accent);outline-offset:3px}
/* Wall tablet */
:host main .studio-wall-header{display:flex!important;flex-wrap:wrap;align-items:center;gap:12px;margin:12px 0;padding:16px;box-sizing:border-box;background:var(--surface);border:1px solid var(--line);border-radius:var(--card-radius,20px)}
:host .studio-wall-header h2{flex:1 1 200px;margin:0}
:host .studio-wall-header .experience-quick{flex-basis:100%}
:host .studio-grid[data-studio-device=kiosk] .studio-metric strong{font-size:44px}
:host .studio-grid[data-studio-device=kiosk] .studio-row-copy strong{font-size:var(--fs-title,17px)}
:host .studio-grid[data-studio-device=kiosk] :is(button,select){min-height:52px}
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
:host .wall-season{align-self:center;display:flex;justify-content:space-evenly;flex:1;overflow:hidden;pointer-events:none;font-size:var(--fs-title,24px);padding-block:8px}
:host .wall-season span{animation:wall-drift 6s ease-in-out infinite alternate}
:host .wall-season span:nth-child(even){animation-delay:-4s}
@keyframes wall-drift{from{transform:translateY(-5px) rotate(-8deg)}to{transform:translateY(5px) rotate(8deg)}}
@media(prefers-reduced-motion:reduce){:host .wall-season span{animation:none}}
@media(max-width:600px){:host .wall-season{display:none}}

:host .wall :is(button,[tabindex="0"]):focus-visible{outline:3px solid var(--accent,#3563d8);outline-offset:3px}
:host .wall-avatar,:host .member-avatar-photo{position:relative;overflow:hidden;border-radius:50%}
:host .member-avatar-controls{display:flex;align-items:end;flex-wrap:wrap;gap:8px;margin-block:12px}
:host .member-avatar-controls label{flex:1 1 200px;min-width:0}
:host .member-avatar-controls input{max-width:100%;min-width:0}
:host .member-avatar-controls small{flex:1 0 100%;overflow-wrap:anywhere}
:host .wall-avatar-photo{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;border-radius:inherit}
:host .wall-body:not(.wall-single)[data-wall-size=tasks]{grid-template-columns:minmax(0,1fr) minmax(200px,24%)}
:host .wall-body:not(.wall-single)[data-wall-size=widgets]{grid-template-columns:minmax(0,1fr) minmax(240px,45%)}
:host .wall-body:not(.wall-single):not([data-wall-size=stacked]){grid-template-columns:minmax(0,1fr) minmax(200px,var(--wall-widget-width,30%))}
:host .wall-body[data-wall-density=compact] :is(.wall-card,.wall-person){padding:12px;gap:8px}
:host .wall-body[data-wall-density=spacious] :is(.wall-card,.wall-person){padding:24px;gap:16px}
:host .wall-card[data-wall-card-size=compact]{padding:12px}
:host .wall-card[data-wall-card-size=large]{min-height:180px;padding:24px}
:host .wall-body[data-wall-size=stacked]{grid-template-columns:minmax(0,1fr);overflow:auto;align-content:start}
:host .wall-body[data-wall-size=stacked] :is(.wall-people,.wall-side){overflow:visible}
:host .wall-forecast{display:grid;grid-template-columns:repeat(auto-fit,minmax(56px,1fr));gap:8px;margin-top:12px;padding-top:12px;border-top:1px solid var(--line)}
:host .wall-forecast-day{display:grid;gap:4px;text-align:center;min-width:0;font-size:var(--fs-caption,13px)}
:host .wall-forecast-day strong{font-size:var(--fs-title,17px)}
:host .wall-forecast-day small{overflow-wrap:anywhere;color:var(--muted)}
:host .wall-profile-editor{display:grid;gap:12px;padding:16px;border:1px solid var(--line);border-radius:var(--radius-control,12px);min-width:0}
:host .wall-profile-editor input:not([type=checkbox]){width:100%;min-width:0;box-sizing:border-box}
:host .wall-body:not(.wall-single)[data-wall-size=tasks]{grid-template-columns:minmax(0,1fr) minmax(200px,var(--wall-widget-width,24%))}
:host .wall-body:not(.wall-single)[data-wall-size=widgets]{grid-template-columns:minmax(0,1fr) minmax(200px,var(--wall-widget-width,45%))}
:host .wall-profile-order{display:grid;grid-template-columns:minmax(0,1fr) minmax(64px,100px) auto auto;gap:8px;align-items:center}
:host .wall-profile-order select{min-width:0;width:100%}
:host .wall-profile-preview{border:1px solid var(--line);border-radius:var(--radius-control,12px);padding:12px;background:var(--bg);min-width:0}
:host .wall-preview-body{display:grid;grid-template-columns:minmax(0,1fr) minmax(70px,var(--wall-widget-width,30%));gap:8px}
:host .wall-profile-preview[data-wall-size=tasks] .wall-preview-body{grid-template-columns:minmax(0,1fr) minmax(70px,var(--wall-widget-width,24%))}
:host .wall-profile-preview[data-wall-size=widgets] .wall-preview-body{grid-template-columns:minmax(0,1fr) minmax(70px,var(--wall-widget-width,45%))}
:host .wall-profile-preview[data-wall-size=stacked] .wall-preview-body,:host .wall-preview-body.wall-preview-single{grid-template-columns:minmax(0,1fr)}
:host .wall-preview-tasks,:host .wall-preview-widgets{display:grid;align-content:start;gap:4px;min-width:0}
:host .wall-preview-tasks{grid-template-columns:repeat(auto-fit,minmax(min(100%,65px),1fr))}
:host .wall-preview-tile{background:var(--surface);border:1px solid var(--line);border-radius:8px;padding:8px;min-width:0;min-height:36px;font-size:12px;overflow-wrap:anywhere}
:host .wall-preview-tile[data-wall-card-size=compact]{padding:4px;min-height:24px}
:host .wall-preview-tile[data-wall-card-size=large]{min-height:68px}
:host .wall-profile-preview[data-wall-density=compact] .wall-preview-body{gap:4px}
:host .wall-profile-preview[data-wall-density=spacious] .wall-preview-body{gap:12px}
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
:host .wall-experience-fields :is(input:not([type=checkbox]),select,textarea){min-width:0;max-width:100%;width:100%;box-sizing:border-box}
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
:host .wall :is(.wall-card,.wall-person){background:color-mix(in srgb,var(--surface) var(--wall-card-opacity,100%),transparent)}
:host .wall[data-wall-font=sans]{font-family:Arial,Verdana,sans-serif}
:host .wall[data-wall-font=serif]{font-family:Georgia,serif}
:host .wall[data-wall-font=mono]{font-family:ui-monospace,monospace}
:host .wall .wall-task-name{font-size:calc(clamp(18px,1.6vw,22px)*var(--wall-text-scale,1))}
:host .wall .wall-person-name{font-size:calc(clamp(20px,1.8vw,26px)*var(--wall-text-scale,1))}
:host .wall .wall-row{font-size:calc(clamp(17px,1.4vw,20px)*var(--wall-text-scale,1));overflow-wrap:anywhere;min-width:0}
:host .wall :is(.wall-card-title,.wall-person-count,.wall-task-minutes,.wall-action-button,.wall-empty){font-size:calc(15px*var(--wall-text-scale,1))}
:host .wall[data-wall-targets=true] :is(button,input){min-height:56px}
:host .wall :is(button,input):focus-visible{outline:3px solid var(--accent);outline-offset:3px}
:host .wall[data-wall-contrast=true],:host .wall[data-wall-eink=true]{--bg:#fff;--surface:#fff;--ink:#000;--muted:#111;--line:#000;--accent:#000;--tile-hairline:#000;--success:#000;background:#fff!important;color:#000!important;filter:none}
:host .wall[data-wall-eink=true] :is(.wall-card,.wall-person,.wall-task,.wall-avatar){box-shadow:none;background:#fff;color:#000;border-color:#000}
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
:host .calendar-filter-fields :is(input,select){min-width:0;max-width:100%;width:100%;min-height:44px;box-sizing:border-box;font-size:16px}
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
:host :is(.calendar-event-list-row,.calendar-task-list-row) :is(strong,small){display:block;overflow-wrap:anywhere}
:host .calendar-list-time{font-variant-numeric:tabular-nums;font-size:13px;color:var(--muted);overflow-wrap:anywhere}
:host .calendar-event-list>button{min-height:44px;justify-self:start}
@media(max-width:360px){:host .calendar-event-list-row{grid-template-columns:1fr;gap:4px}}


:host main .calendar-view-toolbar:not(#x){display:flex;align-items:flex-start;flex-wrap:wrap;gap:8px;margin-block:8px}
:host main .calendar-view-toolbar>.calendar-planner-tabs.calendar-event-views:not(#x){display:flex;flex:1 1 490px;flex-wrap:wrap;gap:4px;min-width:0;margin:0;border:0;background:transparent;padding:0}
:host main .calendar-view-toolbar>.calendar-planner-tabs.calendar-event-views>button:not(#x){min-height:44px;flex:1 1 90px;white-space:normal;overflow-wrap:anywhere}
:host main .calendar-view-toolbar .calendar-event-filter[open]{flex:1 1 100%;min-width:0}
:host main .calendar-view-toolbar .calendar-filter-fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,160px),1fr));gap:8px}
:host main .calendar-filter-fields label{min-width:0;display:grid;gap:4px}
:host main .calendar-filter-fields :is(input,select){max-width:100%;width:100%;min-width:0;box-sizing:border-box}
`;

// Audit 0.76.0: retain labels at narrow widths.
export const AUDIT070_CSS=`#today-card-settings[open]>summary{display:none}@media(max-width:420px){.calendar-filters{display:grid;grid-template-columns:1fr!important}.studio-editbar-tools{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))!important}.studio-editbar-tools button{min-width:0;padding:10px 12px!important}.studio-device-chip{white-space:normal}}`;
export const TASK_WORKSPACE_CSS=`.project-toolbar{display:grid;gap:12px}.project-toolbar label{display:grid;gap:6px;min-width:0}.project-filters,.project-card-actions,.project-preview-controls{display:flex;flex-wrap:wrap;gap:8px}.project-toolbar select{max-inline-size:100%;min-inline-size:0}.project-preview-controls button{max-inline-size:100%}.project-preview-controls small{flex:1 0 auto}.project-deadline-summary{display:flex;flex-wrap:wrap;gap:6px}.project-deadline{display:inline-flex;align-items:center;font-size:.8rem;border:1px solid currentColor;border-radius:999px;padding:2px 8px;white-space:normal;overflow-wrap:anywhere}.project-deadline.overdue{font-weight:700}.project-deadline.today{font-weight:600}.project-card .project-item{display:flex;align-items:center;justify-content:space-between;gap:12px}.project-card .project-item>div{display:grid;min-width:0;gap:4px}.project-card .project-item strong,.project-card h3{overflow-wrap:anywhere}.project-card .project-item button{flex-shrink:0}.quick-task-editor .task-editor-card{display:grid;gap:12px}.quick-task-context{color:var(--muted);overflow-wrap:anywhere}.quick-task-date{display:grid;gap:6px;min-width:0}.quick-task-date-actions{display:flex;flex-wrap:wrap;gap:8px}.quick-task-date-actions button{min-height:44px;max-inline-size:100%}@media(max-width:420px){.project-card-actions{display:grid;grid-template-columns:1fr}.project-card .project-item{flex-wrap:wrap}.quick-task-editor .task-editor-actions{display:flex;flex-wrap:wrap;gap:8px}}`;

// 0.77.0: page studio on every page, own pages and field errors next to the field.
export const RELEASE077_CSS=String.raw`
:host main .quick-task-assignee{display:grid;gap:6px;min-width:0}
:host main .quick-task-assignee select{width:100%;min-width:0;min-height:44px}
:host main .task-workspace-actions>button{min-width:0}
:host main:has(.experience-today) details>summary:not(#x){min-height:44px;box-sizing:border-box}

:host main .experience-today details>summary:not(#x){min-height:44px;box-sizing:border-box}

:host main .field-error{display:block;margin-top:6px;color:var(--danger);font-size:var(--fs-caption,13px);font-weight:600;line-height:1.35;overflow-wrap:anywhere}
:host main :is(input,select,textarea)[aria-invalid=true]:not(#x){border-color:var(--danger);box-shadow:0 0 0 1px var(--danger)}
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
:host main :is(.studio-page-settings,.studio-start-options){display:grid;gap:10px;margin-bottom:8px}
:host main :is(.studio-page-settings,.studio-start-options) label{display:grid;gap:6px;min-width:0}
:host :is(main,dialog) .appearance-decor>button[aria-pressed="true"]:not(#x){background:var(--surface)!important;color:var(--ink);font-weight:700;box-shadow:inset 0 0 0 2px var(--accent)}
:host main .quick-task-back:not(#x){flex-basis:100%;justify-self:start;margin:0 0 12px;min-height:44px}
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
:host .appearance-choice span{overflow-wrap:normal;word-break:normal;hyphens:auto}
:host .appearance-options[data-seasonal]{grid-template-columns:repeat(auto-fit,minmax(min(158px,100%),1fr))}

/* 0.81.1: fit native month inputs and show integration imports without nested cards. */
:host main [data-external-imports] .org-external-import:not(#x){padding:0;margin:0;border:0;border-radius:0;background:transparent;box-shadow:none}
:host main [data-external-imports] .org-external-import+.org-external-import{border-top:1px solid var(--line)}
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
:host main .allocation-grid :is(input:not([type=checkbox]),select){width:100%;min-width:0;max-width:100%;box-sizing:border-box}
:host main .allocation-grid small{overflow-wrap:anywhere;color:var(--muted)}
:host main .kitchen-ingredient-editor{display:grid;gap:8px;min-width:0;padding:12px;border:1px solid var(--line);border-radius:12px;background:var(--surface)}
:host main .kitchen-structured-editor,:host main .kitchen-recipe-metadata,:host main .kitchen-recipe-filters,:host main .kitchen-week-rules{display:grid;gap:12px;min-width:0;margin-block:12px}
:host main :is(.kitchen-structured-editor,.kitchen-recipe-metadata,.kitchen-recipe-filters,.kitchen-week-rules) .fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,150px),1fr));gap:10px}
:host main :is(.kitchen-structured-editor,.kitchen-recipe-metadata,.kitchen-recipe-filters,.kitchen-week-rules) :is(input,select){max-width:100%;min-width:0}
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
:host main .kitchen-recipe-collections :is(input,select,button){min-width:0;max-width:100%}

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
:host main .meal-month :is(.head,.week-controls){display:flex;flex-wrap:wrap;gap:8px;align-items:center}
:host main .meal-month-grid,:host main .meal-month-weekdays{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px;min-width:0}
:host main .meal-month-weekdays span{text-align:center;color:var(--muted);font-size:var(--fs-caption)}
:host main .meal-month-day{display:grid;align-content:start;gap:4px;min-width:0;padding:6px;border:1px solid var(--line);border-radius:var(--field-radius)}
:host main .meal-month-today{border-color:var(--accent);border-width:2px}
:host main .meal-month-day>button:not(#x){min-height:44px;width:100%;padding:6px;font-size:var(--fs-body);text-align:start}
:host main .meal-month-date-long{display:none}
:host main .meal-month-entry{display:grid;gap:2px;padding:4px;border-radius:6px;background:var(--soft);overflow-wrap:anywhere;min-width:0;font-size:var(--fs-caption)}
:host main .meal-month-entry small{color:var(--muted)}
@media(max-width:700px){:host main .meal-month-grid{grid-template-columns:minmax(0,1fr)}:host main :is(.meal-month-weekdays,.meal-month-blank,.meal-month-date-short){display:none}:host main .meal-month-date-long{display:inline}:host main .meal-month-day{padding:10px}:host main .meal-month-entry{padding:8px;font-size:var(--fs-body)}}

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
:host main .meal-batch-fields :is(input,select){width:100%;min-width:0;box-sizing:border-box}
:host main .meal-slot-group{display:grid;align-content:start;gap:8px;min-width:0}

:host main :is(.kitchen-ha,.kitchen-store){min-width:0;overflow-wrap:anywhere}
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
:host main .org-external-import details>summary:not(#x),:host main .recipe-import-card details>summary:not(#x),:host main .recipe-library-management details>summary:not(#x),:host dialog.experience-import-dialog details>summary:not(#x){min-height:44px;box-sizing:border-box;display:flex;align-items:center;overflow-wrap:anywhere;cursor:pointer}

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
:host main .store-management :is(button,select){min-height:44px;max-width:100%;white-space:normal}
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
:host main .savebar[data-settings-savebar][data-wizard="false"]>button{width:100%;min-height:44px;margin:0;white-space:nowrap}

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
:host main .task-checklist:not(#x){padding:0 12px!important;margin-block:0 12px;border:1px solid var(--line);border-radius:12px;background:var(--surface);min-width:0}
:host main .task-checklist:last-child:not(#x){margin-bottom:0}
:host main .fields>.task-recurrence-fields:has(>.task-rhythm):not(#x){display:flex;flex-wrap:wrap;align-items:end;gap:12px}
:host main .task-recurrence-fields:has(>.task-rhythm)>label{flex:1 1 200px;min-width:0}
:host main .task-recurrence-fields>.task-rhythm{flex:1 0 100%;min-width:0;box-sizing:border-box}
:host main .task-recurrence-fields>small{grid-column:1/-1;order:1}
:host main .task-rhythm{padding:10px 12px;border-radius:10px;background:var(--accent-soft);line-height:1.55;overflow-wrap:anywhere}
:host main .task-checklist>summary:not(#x){display:flex;align-items:center;gap:8px;min-height:44px;padding:0!important;margin:0;font-size:var(--fs-label);line-height:1.35;list-style:none;cursor:pointer}
:host main .task-checklist>summary::before{flex:none;margin:0!important;color:var(--accent)}
:host main .task-checklist-label{min-width:0;flex:1}
:host main .task-checklist-count{font-variant-numeric:tabular-nums;flex:none;color:var(--muted);font-weight:600}
:host main .task-checklist-items:not(#x){padding:0;margin:0;border-top:1px solid var(--line)}
:host main .task-checklist-items>label:not(#x){display:flex;align-items:center;gap:10px;min-height:44px;padding:6px 0;margin:0;overflow-wrap:anywhere}
:host main .task-checklist-items>label>input{flex:none;width:20px;height:20px;margin:0;accent-color:var(--accent)}
:host main .task-workspace-actions>button[data-action=catalog]:not(#x){border:1px solid var(--accent);background:var(--surface);color:var(--accent);font-weight:650}
:host .r5-settings-switcher>summary::before{content:none!important;display:none!important}
:host .r5-settings-switcher>summary{justify-content:space-between;text-align:start}
:host main .calendar-settings-inline>p{margin:0 0 12px;color:var(--muted);font-size:var(--fs-caption);line-height:1.5}
:host main .calendar-settings-inline .calendar-options{gap:4px}
:host main .calendar-settings-inline .calendar-option{padding:8px 0;align-items:center}
:host main .calendar-settings-inline .calendar-option label{min-height:44px}
@media(max-width:600px){:host main .single-task-editor :is(input,textarea,select,summary){scroll-margin-bottom:170px;scroll-margin-top:12px}}

/* One-calendar period picker and consistent household member field spacing. */
:host main .person-extra-fields{display:grid;gap:12px;min-width:0}
:host main .person-extra-fields>label{margin:0}
:host main .family-absence-settings{display:grid;gap:12px;min-width:0;margin:12px 0}
:host main .absence-periods{display:grid;gap:8px;min-width:0}
:host main .absence-periods p{margin:0;color:var(--muted)}
:host main .absence-period{display:grid;grid-template-columns:minmax(0,1fr) 44px;gap:8px;align-items:center}
:host main .absence-period-date:not(#x){border:1px solid var(--line);border-radius:12px;background:var(--surface);text-align:start;white-space:normal;min-height:44px}
:host dialog .date-range-picker{display:grid;gap:8px;min-width:0;width:100%}
:host dialog .date-range-controls{display:grid;grid-template-columns:44px minmax(0,1fr) 44px;align-items:center;gap:6px;text-align:center}
:host dialog .date-range-controls button{padding:0;min-width:44px;height:44px}
:host dialog .date-range-grid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:2px;text-align:center}
:host dialog .date-range-weekday{font-size:var(--fs-micro);color:var(--muted);padding:4px 0}
:host dialog .date-range-day:not(#x){padding:0;min-width:0;width:100%;height:44px;min-height:44px;border-radius:12px;background:var(--surface);border:1px solid var(--line);font-size:var(--fs-label);font-variant-numeric:tabular-nums}
:host dialog .date-range-day.in-range:not(#x){background:var(--accent-soft);color:var(--ink);border-color:var(--accent)}
:host dialog .date-range-day.range-endpoint:not(#x){background:var(--accent);color:var(--on-accent,#fff);border-color:var(--accent)}
:host dialog .date-range-status{margin:0;min-height:24px;color:var(--muted);font-size:var(--fs-caption)}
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
:host main .calendar .calendar-view-toolbar .calendar-family-menu:not([open]){flex:0 1 auto;margin-inline-start:auto}
:host main .calendar .calendar-view-toolbar .calendar-family-menu>summary{background:none}
:host main .calendar .calendar-view-toolbar>.calendar-event-filter:not([open])>summary:not(#x){min-height:44px}
:host main .calendar .calendar-event-list:not(#x),:host main .calendar .calendar-event-list-group:not(#x){background:none;border:0;box-shadow:none;border-radius:0;padding:0;margin:0}
:host main .calendar :is(.calendar-event-list-group,.calendar-task-list-group):not(#x){border-top:1px solid var(--line);padding-top:10px}
:host main .calendar :is(.calendar-event-list-row,.calendar-task-list-row):not(#x){border:0;display:grid;align-items:start;gap:10px;min-width:0;background:transparent;padding:8px 0;grid-template-columns:minmax(0,30%) minmax(0,1fr)}
:host main .calendar:has([data-calendar-event-view][aria-pressed=true]) :is(.calendar-dates,.calendar-strip,.calendar-week-strip,.day-strip){display:none}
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
:host main .calendar .month-agenda{border-top:1px solid var(--line);padding-block:12px;display:grid;gap:8px}
:host main .calendar .month-agenda-heading h3{font-size:16px}
:host main .calendar .calendar-planner-content>p:empty{display:none}
@container(max-width:760px){
 :host main .calendar .calendar-plan-day:not(#x){min-height:44px;padding:2px 0}
 :host main .calendar .calendar-plan-day>:is(.calendar-plan-event,.month-more):not(#x){display:none}
 :host main .calendar .calendar-plan-day>button[data-has-events]::after{content:'';position:absolute;bottom:3px;width:5px;height:5px;border-radius:50%;background:currentColor}
 :host main .calendar .calendar-planner-fields,:host main .calendar .calendar-plan-people{grid-template-columns:minmax(0,1fr)}
}
@media(max-width:760px){
 :host main .calendar .calendar-view-toolbar>.calendar-planner-tabs>button:not(#x){flex:1 1 0;min-width:38px;padding:0 3px}
 :host main .calendar .calendar-planner-tabs>button span{display:none}
 :host main .calendar .calendar-view-toolbar .calendar-family-menu:not([open])>summary{font-size:0;padding:0 6px;min-width:40px;gap:0}

 :host main .calendar .calendar-view-toolbar .calendar-family-menu:not([open])>summary::after{display:none}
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
 :host main .calendar .calendar-view-toolbar .calendar-family-menu:not([open]){flex:0 0 40px!important;margin:0!important}
 :host main .calendar .calendar-view-toolbar .calendar-family-menu:not([open])>summary{font-size:0!important;padding:0!important;gap:0!important}
 :host main .calendar .calendar-view-toolbar .calendar-family-menu:not([open])>summary::before{display:block!important;width:21px!important;height:21px!important;background:currentColor!important;transform:none!important}
 :host main .calendar .calendar-view-toolbar>.calendar-event-filter:not([open]){flex:0 0 auto!important}
 :host main .calendar .calendar-view-toolbar>.calendar-event-filter:not([open])>summary:not(#x){padding:0 5px!important;min-height:44px!important}
 :host main .calendar .calendar-view-toolbar>.calendar-event-filter:not([open])>summary::after{display:none!important}
 :host main .calendar .calendar-plan-day>button:first-child:not(#x){min-width:0!important;padding:0!important;max-width:100%!important}
}
:host main .calendar .calendar-family-menu>summary svg,:host main .calendar .month-action svg{width:20px;height:20px;flex:none}
:host main .calendar .calendar-family-menu>summary svg{display:none}
:host main .calendar .month-action{display:inline-flex;align-items:center;gap:6px;justify-content:center}
:host main .calendar .month-task{border-top:1px solid var(--line);padding:10px 0;overflow-wrap:anywhere}
:host main .calendar .month-task-count{font-size:12px;text-align:center;color:var(--muted)}
@container(max-width:760px){
 :host main .calendar .month-task-count{display:none}
 :host main .calendar .calendar-planner-content>.calendar-planner-actions:first-child{display:grid;grid-template-columns:44px minmax(0,1fr) 44px auto;gap:4px}
 :host main .calendar .month-action span{display:none}
 :host main .calendar .calendar-planner-content>.calendar-planner-actions:first-child>.month-action{padding:0!important;width:44px;min-width:44px}
 :host main .calendar .calendar-planner-content>.calendar-planner-actions:first-child>h2{text-align:center}
}
@media(max-width:760px){
 :host main .calendar .calendar-view-toolbar .calendar-family-menu:not([open])>summary::before{display:none!important}
 :host main .calendar .calendar-family-menu:not([open])>summary svg{display:block;color:var(--ink)}
 :host main .calendar .calendar-family-menu:not([open])>summary span{display:none}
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
@container(max-width:310px){
 :host main .calendar .month-tools .month-action.active span{display:none}
}

:host main .calendar .calendar-label-short{display:none}
@media(max-width:760px){
 :host main .calendar .calendar-view-toolbar .calendar-event-views>button:not(#x),
 :host main .calendar .calendar-view-toolbar .calendar-family-menu:not([open])>summary:not(#x){
  flex-direction:column!important;justify-content:center!important;align-items:center!important;gap:3px!important;min-height:48px!important;
 }
 :host main .calendar .calendar-view-toolbar .calendar-event-views>button:not(#x){min-width:40px!important}
 :host main .calendar .calendar-view-toolbar .calendar-family-menu:not([open]){flex:0 0 44px!important}
 :host main .calendar .calendar-view-toolbar :is(.calendar-event-views>button,.calendar-family-menu:not([open])>summary) .calendar-label-full{display:none!important}
 :host main .calendar .calendar-view-toolbar :is(.calendar-event-views>button,.calendar-family-menu:not([open])>summary) .calendar-label-short{
  display:block!important;font-size:10px!important;line-height:1.15!important;white-space:nowrap;color:inherit
 }
 :host main .calendar .calendar-view-toolbar>.calendar-event-views:not(#x){flex-basis:204px!important}
 :host main .calendar .calendar-view-toolbar>.calendar-event-filter:not([open])>summary:not(#x){min-height:48px!important}
}
/* One calendar heading, one date row, one content surface. */
:host main .calendar-family-menu>div>.hp-entry:not(#x){flex:1 1 100px;min-width:0;margin:0;padding:0}
:host main .calendar-family-menu>div>.hp-entry .hp-primary:not(#x){width:100%;min-height:44px;white-space:normal;overflow-wrap:anywhere;margin:0;padding:0 6px}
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
 :host main .calendar-title-tools .month-action:not(#x){width:44px;min-width:44px;min-height:44px;padding:0!important}
 :host main .calendar-title-tools .month-action span{display:none}
 :host main .calendar-with-title-tools .calendar-title-actions .hp-entry{order:2}
 :host main .calendar .calendar-view-toolbar:not(#x){margin-block:0 6px!important}
 /* Empty dates are orientation, not a row of equally prominent content cards.
    Keep their day labels and drop targets, and emphasize today's date and entries. */
 :host main .week-grid>.day-card.day-card-empty:not(.current-day):not(#x){padding:6px 16px!important;box-shadow:none!important}
 :host main .calendar .calendar-view-toolbar>.calendar-event-filter:not([open]):not(#x){margin:0!important;padding-block:0!important}
}

/* Family planning opens as its own full-width row with single-line chips. */
:host main .calendar .calendar-event-views>.calendar-family-menu[open]:not(#x){flex:1 1 100%!important;order:50;margin:6px 0 0!important;min-width:0}
:host main .calendar .calendar-event-views>.calendar-family-menu[open]>summary:not(#x){justify-content:flex-start!important;gap:8px!important;padding:0 12px!important;min-height:44px;font-size:var(--fs-label,13px)!important;font-weight:650;border-radius:12px;background:var(--soft)!important;color:var(--ink)}
:host main .calendar .calendar-event-views>.calendar-family-menu[open]>summary svg:not(#x){display:block!important;width:18px;height:18px}
:host main .calendar .calendar-event-views>.calendar-family-menu[open]>summary .calendar-label-full:not(#x){display:inline!important}
:host main .calendar .calendar-event-views>.calendar-family-menu[open]>summary .calendar-label-short:not(#x){display:none!important}
:host main .calendar .calendar-event-views>.calendar-family-menu[open]>div:not(#x){display:flex!important;flex-wrap:wrap!important;gap:8px!important;padding:8px 0 2px!important}
:host main .calendar .calendar-event-views>.calendar-family-menu[open]>div>button:not(#x),
:host main .calendar .calendar-event-views>.calendar-family-menu[open]>div>.hp-entry .hp-primary:not(#x){flex:0 0 auto!important;width:auto!important;min-width:0!important;min-height:40px!important;padding:0 14px!important;white-space:nowrap!important;overflow:visible!important;text-overflow:clip!important;border-radius:999px!important;font-size:var(--fs-label,13px)!important;color:var(--ink)!important;background:var(--tonal,var(--soft))!important}
:host main .calendar .calendar-event-views>.calendar-family-menu[open]>div>button[aria-pressed=true]:not(#x){background:var(--accent)!important;color:var(--onaccent,#fff)!important}
:host main .calendar .calendar-event-views>.calendar-family-menu[open]>div>.hp-entry:not(#x){flex:0 0 auto!important;width:auto!important;margin:0!important;padding:0!important}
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
.hp-dialog>.hp-bar{justify-content:space-between}
.hp-dialog .hp-bulk{display:grid;gap:12px}
.hp-dialog .hp-bulk .hp-pair{display:grid;grid-template-columns:minmax(0,1fr) minmax(160px,30%);align-items:end;gap:12px}
.hp-dialog .hp-bulk .hp-pair label{margin:0}
@media(max-width:540px){.hp-dialog .hp-bulk .hp-pair{grid-template-columns:minmax(0,1fr);gap:8px}}
.hp-dialog :is(h2,h3,p){margin:0;white-space:pre-wrap}
.hp-dialog h2{font-size:20px;font-weight:680}
.hp-dialog h3{font-size:17px;font-weight:650}
.hp-dialog :is(article,details){display:grid;gap:8px;border:1px solid var(--line);border-radius:16px;padding:12px}
.hp-dialog article details{border:none;padding:0}
.hp-dialog details>*+*{margin-top:8px}
.hp-dialog :is(label,small){display:block;font-size:13px;font-weight:600;line-height:1.45}
.hp-dialog small,.hp-task-state{color:var(--muted);font-size:13px;font-weight:400}
.hp-dialog :is(input:not([type=checkbox]),textarea,select){display:block;width:100%;font-size:16px;background:var(--surface);color:var(--ink);border:1px solid var(--line-strong);min-height:44px;padding:10px;border-radius:12px;margin-top:4px}
.hp-dialog textarea{min-height:90px;resize:vertical}
.hp-dialog .hp-bar label{flex:1 1 155px}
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
:host main>.pageintro+.hp-entry{margin:-4px 0 12px}
:host main>.pageintro+.hp-entry .hp-primary{border-color:transparent;background:var(--tonal);font-size:var(--fs-label,13px);min-height:40px;padding:8px 14px;white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis}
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

/* 0.87.2 live audit: header rows, task menus, quick task fields, secondary buttons. */
export const AUDIT083_CSS=String.raw`
:host nav.group-nav .nav-label:not(#x):not(#y){display:inline-flex;align-items:center;gap:3px;min-width:0;text-align:center}
:host nav.group-nav .nav-label>.nav-chevron{flex:none}
@media(min-width:601px){:host nav.group-nav>:is(.nav-group,.nav-single):not(#x){flex:1 1 auto}:host nav.group-nav .nav-label:not(#x):not(#y){white-space:nowrap;overflow-wrap:normal;word-break:normal}}
@media(min-width:601px) and (max-width:759px){:host nav.group-nav>:is(.nav-group,.nav-single)>summary>.nav-icon:not(#x),:host nav.group-nav>.nav-single>.nav-icon:not(#x){display:none}}
:host main .pageintro:has(>:is(.task-workspace-actions,.head.hp-entry-row)):has(>.page-studio-actions):not(#x):not(#y){display:grid!important;grid-template-columns:minmax(0,1fr) auto;align-items:start;gap:8px 10px}
:host main .pageintro:has(>:is(.task-workspace-actions,.head.hp-entry-row)):has(>.page-studio-actions)>:first-child:not(#x){grid-row:1;grid-column:1;min-width:0}
:host main .pageintro:has(>:is(.task-workspace-actions,.head.hp-entry-row))>.page-studio-actions:not(#x){grid-row:1;grid-column:2;align-self:start;margin:0}
:host main .pageintro:has(>.page-studio-actions)>:is(.task-workspace-actions,.head.hp-entry-row):not(#x){grid-column:1/-1;grid-row:2}
:host main .organization-view>.pageintro+.hp-entry{margin:-4px 0 0}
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
:host main .task-room-picker>summary :is(span,b,strong):not(#x){font-weight:400;color:var(--ink)}
:host main .task-room-picker>summary:not(#x):not(#y){font-weight:400;color:var(--ink)}
:host main .task-room-picker>summary::after{width:7px!important;height:7px!important;border-right-width:1.5px!important;border-bottom-width:1.5px!important;border-color:var(--muted)!important}
:host main .challenge-team-rule{color:var(--muted);font-size:var(--fs-caption,13px)}
:host nav.group-nav .nav-dropdown{display:grid;gap:2px}
:host nav.group-nav .nav-dropdown button:not(#x):not(#y){background:transparent!important;border:0!important;border-radius:10px!important;box-shadow:none!important;color:var(--ink)}
:host nav.group-nav .nav-dropdown button:hover:not(#x):not(#y){background:var(--tonal)!important}
:host nav.group-nav .nav-dropdown button.selected:not(#x):not(#y),:host nav.group-nav .nav-dropdown button[aria-current=page]:not(#x):not(#y){background:var(--accent-soft)!important;color:var(--accent)!important}
:host :is(main,dialog) .task-options.task-overdue>summary:not(#x):not(#y){min-height:44px;padding:0 16px}
:host main .task.r5-task>:is(.task-options,.draghandle,.actual-button,.claim-button){align-self:flex-start}
:host main .task.r5-task .draghandle:not(#x){display:grid;place-items:center;width:28px;height:44px;line-height:1;color:var(--muted);cursor:grab}
:host .studio-controls :is(.studio-grip,.studio-gear,.studio-remove):not(#x):not(#y){display:grid!important;place-items:center;flex:none;width:44px!important;min-width:44px!important;max-width:44px;height:44px!important;min-height:44px!important;max-height:44px;padding:0!important;line-height:1!important;aspect-ratio:1}
:host .studio-controls :is(.studio-gear,.studio-remove):not(#x):not(#y){border-radius:50%!important}
:host .studio-controls .studio-remove:not(#x):not(#y){font-size:18px}
:host .studio-controls .studio-grip>span{display:block;line-height:1;letter-spacing:-2px;margin-inline-start:-2px}
:host main .member-avatar-controls:not(#x){align-items:flex-end}
:host main .member-avatar-controls input[type=file]:not(#x){box-sizing:border-box;min-height:44px;height:44px;padding-block:0;display:flex;align-items:center}
:host main .member-avatar-controls>button:not(#x){min-height:44px;height:44px;margin:0}
:host main .person-editor-card :is(label+label,label+.head,.food-profile+label):not(.checkline):not(.day):not(#x){margin-top:12px}
:host main .person-name-row:not(#x):not(#y){display:flex!important;align-items:flex-end;gap:8px;flex-wrap:nowrap}
:host main .person-name-row>label:not(#x){flex:1 1 auto;min-width:0;margin:0}
:host main .person-name-row>label :is(input,select){box-sizing:border-box;height:44px;min-height:44px}
:host main .person-name-row>button[data-action=delete-person]:not(#x):not(#y){flex:none;display:grid;place-items:center;width:44px;height:44px;min-height:44px;padding:0;margin:0;border-radius:50%;line-height:1}
:host main .progress-settings-group fieldset.progress-settings>legend,:host main [data-settings-group=progress] fieldset.progress-settings>legend{display:none}
:host main [data-settings-group=progress] fieldset.progress-settings:not(#x):not(#y){display:grid!important;grid-template-columns:minmax(0,1fr)!important;gap:12px;margin:0;padding:0;border:0;max-inline-size:720px}
:host main [data-settings-group=progress] fieldset.progress-settings>:is(label,details,small):not(#x){grid-column:1/-1;margin:0}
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
:host main :is(.settings-group,.device-settings){scroll-margin-top:76px}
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
:host main .absence-editor :is(label,input,select,h4,p,button):not(#x){margin:0;min-width:0}
:host main .absence-editor :is(input,select,button):not(#x){box-sizing:border-box;min-height:var(--touch-target,44px)}
:host main .period-heading{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;overflow-wrap:anywhere}
:host main .absence-editor :is(.period-dates,.absence-add){align-items:end}
:host main .period-actions{align-items:start}
:host main .period-actions>[role=group]{grid-column:1/-1;order:3;max-width:480px;width:100%;margin:auto}
:host main .period-actions>[role=group]>.fields:not(#x){display:grid;grid-template-columns:auto 1fr auto;align-items:center;text-align:center}
:host main .absence-preview:not(#x):not(#y){display:grid;gap:8px;margin:0;padding:0;background:none;border:0;box-shadow:none}
:host main .period-actions button:not(#x){width:100%;white-space:normal}
:host main .experience-device-settings>:is(.device-display-title,.device-nav-title){margin:24px 0 12px}
:host main .device-settings>.device-tools:not(#x){display:flex;gap:12px;flex-wrap:wrap;margin:16px 0 0}
:host main .device-settings>.device-tools>button:not(#x){flex:1 1 160px}
@media(min-width:760px){
 :host main .absence-editor :is(.period-dates,.period-actions,.absence-add){grid-template-columns:repeat(2,minmax(0,1fr))}
 :host main .period-actions :is([data-action=absence-range-open],[data-action=absence-preview-load]):not(#x){min-height:var(--touch-target,48px)}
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
:host main .wall-settings :is(.wall-profiles-head,.wall-pin-row,.wall-profile-editor) :is(input,label,select,button):not(#x):not(#y){margin:0}
:host main .wall-settings .wall-pin-row:not(#x):not(#y){display:flex;align-items:end;gap:12px;padding:12px 0}
:host main .wall-settings .wall-experience-editor:not(#x){margin:12px 0}
:host main .wall-profile-editor:not(#x){display:grid;grid-template-columns:minmax(0,1fr);padding:0;border:0;gap:16px;margin-top:8px}
:host main .wall-profile-tabs{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,160px),1fr));gap:8px}
:host main .wall-profile-tabs button[aria-pressed=true]:not(#x):not(#y){background:var(--accent)!important;color:var(--onaccent)!important}
:host main .wall-profile-tabs button:not(#x){white-space:normal;overflow-wrap:anywhere;line-height:1.25}
:host main :is(.wall-profile-content,.wall-profile-layout){display:grid;gap:12px;min-width:0}
:host main :is(.wall-profile-switches,.wall-profile-fields,.wall-profile-filters){display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:8px 24px}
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
:host main :is(.studio-eye,.studio-step,.studio-gear,.studio-remove,.wall-profile-order button,.page-studio-customize):not(#x):not(#y){box-sizing:border-box;flex:0 0 44px!important;width:44px!important;height:44px!important;min-width:44px!important;min-height:44px!important;padding:0!important;border-radius:50%!important}
:host main .milestone-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:12px;list-style:none;padding:0;margin:0 0 12px}
:host main .milestone-grid li{display:flex;align-items:start;gap:12px;border:1px solid var(--line);border-radius:12px;padding:12px;overflow-wrap:anywhere}
:host main .milestone-grid li>div{display:grid;gap:4px;min-width:0}
:host main .milestone-mark{box-sizing:border-box;flex:0 0 24px;height:24px;border:1px solid var(--muted);border-radius:50%;display:grid;place-items:center}
:host main .milestone-mark[data-earned=true]{background:var(--accent);border-color:var(--accent);color:var(--onaccent)}
:host main .catalog-row:has(>.actual-button){display:flex;align-items:center;flex-wrap:wrap;gap:12px}
:host main .catalog-row:has(>.actual-button) .catalog-main{flex:1 1 260px;min-width:0;overflow-wrap:anywhere}
:host main .catalog-row>.actual-button:not(#x):not(#y){width:auto!important;max-width:100%;white-space:normal;flex:none;margin-inline-start:auto}
:host main .layout-backup-actions{display:flex;flex-wrap:wrap;gap:12px;margin-block:12px}
:host main .collection-settings:not(#x):not(#y){margin-block-start:16px}
:host main .org-family-timers .org-shared-timers:not(#x):not(#y){padding:12px 0 0;margin:0;border:0;background:none;box-shadow:none}
:host main :is(.org-family-timers,.pantry-history):not(#x){margin-block:16px}
:host main .pantry-workspace:has(>.pantry-inventory[hidden]){grid-template-columns:minmax(0,1fr)!important}
:host main .pantry-workspace:has(>.pantry-inventory[hidden]) .pantry-inventory{display:none!important}
:host main :is(.kitchen-food-catalog,.kitchen-recipe-collections,.ai-plan-constraints)[open]:not(#x){padding-block-end:16px}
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
