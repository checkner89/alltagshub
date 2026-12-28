// Everything that used to be a card directly on the page.
const CARDS='section:not(.segmented,.pet-leash,section section,.metrics>*,.reward-summary>*),.year-card,.experience-disclosure:not(.experience-shopping-source),.shared-family-plan,.household-advice,.org-family-timers,.progress-detail,.shopping-budget,.ah-tour-entry,.chat-rooms,.experience-agenda,.experience-today-tasks,.intelligent-today,.workspace-family,.shopping-completed-stack,.dashboard-card';
export const ON_PAGE=CARDS.split(/,(?![^(]*\))/).map(x=>'main '+x).join(',');
