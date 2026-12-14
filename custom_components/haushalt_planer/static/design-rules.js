// Alltagshub design rules (0.62.1). One place for type, buttons, fields, surfaces and progress.
// Loaded last, so these rules win over older layers. See docs/DESIGN-RULES.md.

export const RULES_CSS = String.raw`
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
@media (max-width:359px){:host :is(main,dialog) .my-task-filters:not(#x){display:flex;overflow-x:auto;scrollbar-width:none}:host :is(main,dialog) .my-task-filters>button:not(#x){flex:0 0 auto;padding:6px 12px}}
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

// Dashboard Studio uses the shared theme tokens and the panel's available width.
export const STUDIO_CSS = String.raw`
:host .studio-toolbar,:host .studio-controls{display:flex;align-items:center;flex-wrap:wrap;gap:8px;min-width:0}
:host .studio-toolbar{margin-block:12px 16px}
:host .studio-toolbar select,:host .studio-controls select{max-inline-size:100%;min-block-size:var(--btn-h,44px)}
:host .studio-grid{display:grid!important;grid-template-columns:repeat(12,minmax(0,1fr));gap:16px;align-items:start;min-width:0;container-type:inline-size}
:host .studio-widget{grid-column:span 6;min-width:0;max-width:100%;display:flex;flex-direction:column;gap:8px;overflow-wrap:anywhere}
:host .studio-widget[data-studio-size=s]{grid-column:span 3}
:host .studio-widget[data-studio-size=l]{grid-column:span 8}
:host .studio-widget[data-studio-size=xl]{grid-column:1/-1}
:host .studio-widget>div:not(.studio-controls){min-width:0;max-width:100%;width:100%;margin:0;box-sizing:border-box}
:host .studio-widget:has(.studio-controls){padding:8px;border:1px dashed var(--line-strong);border-radius:var(--card-radius)}
:host .studio-grid[data-studio-editing=false] .studio-widget:not([data-studio-compact=true]){background:var(--surface);border:1px solid var(--line);border-radius:var(--card-radius);padding:12px;box-sizing:border-box}
:host .studio-grid[data-studio-editing=false] .studio-widget>.studio-empty-widget{padding:0;background:transparent;border:0}
:host .studio-grid[data-studio-editing=true] .studio-widget{background:var(--surface)}
@container (max-width:520px){:host .studio-controls{display:grid;grid-template-columns:minmax(0,1fr) 44px 44px 52px 44px;gap:4px}:host .studio-controls button{box-sizing:border-box;padding-inline:4px;max-width:100%;min-width:0}:host .studio-controls [data-studio-grip]{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:44px}:host .studio-controls select{width:52px;min-width:0;padding-inline:4px}:host .studio-controls [data-studio-grip]{font-size:12px}}
@container (max-width:265px){:host .studio-controls{grid-template-columns:repeat(4,minmax(0,1fr))}:host .studio-controls [data-studio-grip]{grid-column:1/-1}:host .studio-controls select{width:100%}}
:host .studio-controls button{min-width:44px;min-height:44px}
:host .studio-controls button[draggable=true]{cursor:grab;touch-action:none;user-select:none;-webkit-user-select:none}
:host .studio-widget.studio-drop-target{outline:2px solid var(--accent);outline-offset:3px}
:host .studio-compact{display:flex;flex-direction:column;align-items:flex-start;gap:6px;padding:12px;background:var(--surface);border:1px solid var(--line);border-radius:var(--card-radius)}
:host .studio-compact h3{margin:0;overflow-wrap:anywhere}
:host .studio-compact strong{font-size:var(--fs-display);line-height:1.15}
:host .studio-compact button{max-width:100%;white-space:normal}
:host .studio-empty{grid-column:1/-1}
:host .studio-transfer{flex-basis:100%;min-width:0;padding:12px;border:1px solid var(--line);border-radius:var(--card-radius);background:var(--surface)}
:host .studio-transfer>summary{cursor:pointer;min-height:44px;align-content:center;font-weight:650}
:host .studio-transfer>p{margin:8px 0 12px;color:var(--muted)}
:host .studio-transfer-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-block:8px;min-width:0}
:host .studio-transfer-row select,:host .studio-transfer-row input{min-width:0;max-width:100%;flex:1 1 160px;box-sizing:border-box}
:host .studio-transfer-row button{min-height:44px;white-space:normal;max-width:100%}
:host .studio-transfer-row .studio-transfer-file{position:absolute;width:1px;height:1px;opacity:0;clip-path:inset(50%);overflow:hidden;pointer-events:none}
:host .studio-file-trigger{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:8px 14px;box-sizing:border-box;border:1px solid var(--line);border-radius:var(--radius-control);background:var(--soft);color:var(--text);cursor:pointer;font-weight:650}
:host .studio-transfer-row:has(.studio-transfer-file:focus-visible) .studio-file-trigger{outline:2px solid var(--accent);outline-offset:3px}
:host .studio-presets{flex-basis:100%;min-width:0;padding:12px;border:1px solid var(--line);border-radius:var(--card-radius);background:var(--surface)}
:host .studio-presets>summary{cursor:pointer;min-height:44px;align-content:center;font-weight:650}
:host .studio-presets>p{margin:8px 0 12px;color:var(--muted)}
:host .studio-preset-list{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,170px),1fr));gap:8px}
:host .studio-preset{display:flex;flex-direction:column;align-items:flex-start;gap:6px;min-width:0;padding:10px;text-align:start;white-space:normal;overflow-wrap:anywhere}
:host .studio-preset small{color:inherit;font-weight:400}
:host .studio-preset-preview{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:4px;width:100%;height:62px;padding:6px;box-sizing:border-box;border-radius:8px;background:var(--soft)}
:host .studio-preset-preview i{grid-column:span 3;background:var(--accent-soft);border:1px solid var(--line);border-radius:3px}
:host .studio-preset-preview i[data-size=s]{grid-column:span 2}
:host .studio-preset-preview i[data-size=l]{grid-column:span 4}
:host .studio-preset-preview i[data-size=xl]{grid-column:1/-1}
:host .studio-library{flex-basis:100%;min-width:0;padding:12px;border:1px solid var(--line);border-radius:var(--card-radius);background:var(--surface)}
:host .studio-library>summary{cursor:pointer;min-height:44px;align-content:center;font-weight:650}
:host .studio-library>input{width:100%;box-sizing:border-box;margin:8px 0}
:host .studio-library-list{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:8px}
:host .studio-library-item{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px;border:1px solid var(--line);border-radius:12px;min-width:0}
:host .studio-library-item>div{display:grid;gap:4px;min-width:0;overflow-wrap:anywhere}
:host .studio-library-item>button{flex:none;min-height:44px}
:host .studio-empty-widget{padding:16px;background:var(--surface);border:1px solid var(--line);border-radius:var(--card-radius)}
:host .studio-empty-widget h3{margin:0 0 8px}
:host .studio-empty-widget p{margin:0 0 12px}
:host .today-card-options label[hidden],:host [data-today-card-reset][hidden]{display:none!important}
:host main .studio-wall-header{display:flex!important;flex-wrap:wrap;align-items:center;gap:12px;margin:12px 0;padding:16px;box-sizing:border-box;background:var(--surface);border:1px solid var(--line);border-radius:var(--card-radius)}
:host .studio-wall-header h2{flex:1 1 200px;margin:0}
:host .studio-wall-header .experience-quick{flex-basis:100%}
:host .studio-grid[data-studio-device=kiosk] .studio-widget{min-height:0}
:host .studio-grid[data-studio-device=kiosk] .studio-widget button,:host .studio-grid[data-studio-device=kiosk] .studio-widget select{min-height:52px}
:host .studio-toolbar :is(button,select,input,summary):focus-visible,:host .studio-controls :is(button,select):focus-visible{outline:2px solid var(--accent);outline-offset:3px}
:host .studio-grid[data-studio-device=tablet]{grid-template-columns:repeat(6,minmax(0,1fr))}
:host .studio-grid[data-studio-device=tablet] .studio-widget{grid-column:span 3}
:host .studio-grid[data-studio-device=tablet] .studio-widget[data-studio-size=s]{grid-column:span 2}
:host .studio-grid[data-studio-device=tablet] .studio-widget[data-studio-size=l]{grid-column:span 4}
:host .studio-grid[data-studio-device=tablet] .studio-widget[data-studio-size=xl]{grid-column:1/-1}
:host .studio-grid[data-studio-device=mobile]{grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
:host .studio-grid[data-studio-device=mobile] .studio-widget{grid-column:1/-1}
@container (max-width:520px){:host .studio-widget[data-studio-size]{grid-column:1/-1}}
:host .studio-grid[data-studio-device=mobile][data-studio-editing=false] .studio-widget[data-studio-phone-pair=true]{grid-column:span 1}
@container (max-width:300px){:host .studio-grid[data-studio-device=mobile][data-studio-editing=false] .studio-widget[data-studio-phone-pair=true]{grid-column:1/-1}}
:host .studio-grid[data-studio-device=mobile][data-studio-editing=true] .studio-widget{grid-column:1/-1}
@container (max-width:520px){:host .studio-grid[data-studio-editing=true] .studio-widget{grid-column:1/-1}}
/* Keep DOM and visual order aligned; resize only adjacent compact cards in phone landscape. */
@container (min-width:560px){
 :host .studio-grid[data-studio-device=mobile][data-studio-editing=false] .studio-widget[data-studio-phone-pair=true]{grid-column:1/-1}
 :host .studio-grid[data-studio-device=mobile][data-studio-editing=false] .studio-widget[data-studio-landscape-pair=true]{grid-column:span 1}
}
:host .studio-widget[data-studio-size=s] :is(.experience-next,.premium-today-progress,.experience-agenda-row,.workspace-family-row){display:none}
`;

// Fullscreen wall display: maintain keyboard visibility and usable PIN controls on small screens.
export const WALL_ACCESS_CSS=String.raw`
:host .wall :is(button,[tabindex="0"]):focus-visible{outline:3px solid var(--accent,#3563d8);outline-offset:3px}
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
:host .calendar-filter-actions{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}
:host .calendar-filter-actions button{min-height:44px;white-space:normal}
:host .calendar-event-filter>small{display:block;overflow-wrap:anywhere;margin-block:6px}
:host .calendar-event-views{display:flex;flex-wrap:wrap;gap:6px;margin-block:12px;min-width:0}
:host .calendar-event-views button{flex:1 1 100px;min-height:44px;white-space:normal;overflow-wrap:anywhere}
:host .calendar-event-views button[aria-pressed=true]{background:var(--accent);color:var(--accent-on,#fff);border-color:var(--accent)}
:host .calendar-event-list{display:grid;gap:12px;padding:12px;border:1px solid var(--line);border-radius:var(--radius-control);background:var(--surface);min-width:0}
:host .calendar-event-list-group{display:grid;gap:6px;min-width:0;margin:0;padding:0;border:0;background:transparent}
:host .calendar-event-list-group h3{margin:4px 0;font-size:15px;overflow-wrap:anywhere}
:host .calendar-event-list-row{display:grid;grid-template-columns:minmax(0,100px) minmax(0,1fr);align-items:start;gap:10px;padding:10px 12px;border-inline-start:3px solid var(--calendar-source);border-radius:8px;background:var(--soft);min-width:0}
:host .calendar-event-list-row :is(strong,small){display:block;overflow-wrap:anywhere}
:host .calendar-list-time{font-variant-numeric:tabular-nums;font-size:13px;color:var(--muted);overflow-wrap:anywhere}
:host .calendar-event-list>button{min-height:44px;justify-self:start}
@media(max-width:360px){:host .calendar-event-list-row{grid-template-columns:1fr;gap:4px}}

`;
