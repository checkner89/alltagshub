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
main section,main .person-editor-card,main .task-editor-card{border-color:var(--premium-border);box-shadow:var(--premium-elevation)}
main :is(.dashboard-card,.meal-day,.settings-group,.person-editor-card,.task-editor-card){border-radius:var(--radius-card)}
main button:not(.active):not(:disabled):not(.recipe-open-row){border-radius:var(--radius-control)}
main :is(input:not([type=checkbox]):not([type=radio]),select,textarea){border-radius:var(--radius-field);background-color:var(--surface);color:var(--ink)}
main :is(button,input,select,textarea):focus-visible{outline:2px solid var(--premium-focus);outline-offset:3px}
main button.active{box-shadow:0 1px 3px var(--shadow)}
`;
