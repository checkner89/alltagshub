// The same page head everywhere: title, settings gear and one row of actions with the main action last.
// Existing buttons are moved, never copied, so permissions, handlers and focus stay where they were.
const SKIP='.settings-pageintro,.calendar-pageintro,.private-focus-intro,.custom-page-hero';
function pageHead(p){
 const root=p.shadowRoot,main=root?.querySelector('main');if(!main||p.activeDialog)return;
 const intro=main.querySelector(':scope>.pageintro,:scope>.organization-view>.pageintro,:scope>.vehicles-view>.pageintro');
 if(!intro||intro.matches(SKIP)||intro.querySelector(':scope>.page-actions'))return;
 // The switch between two related pages belongs under the title, not above it.
 const before=intro.previousElementSibling;if(before?.matches('section.segmented'))intro.after(before);
 const parts=[...intro.children].slice(1).filter(x=>x.matches('button,.head,.task-workspace-actions,.org-actions')&&(x.matches('button')||x.querySelector('button')));
 const tools=intro.parentElement.querySelector(':scope>.hp-entry:not(.shopping-tools)');if(tools)parts.unshift(tools);
 const recipe=main.querySelector('.recipe-library-actions>[data-action="recipe-new"]');if(recipe)parts.push(recipe);
 if(!parts.length)return;
 const row=p.ownerDocument.createElement('div');row.className='page-actions';row.append(...parts);intro.append(row);
 for(const empty of intro.querySelectorAll(':scope>.head:empty'))empty.remove();
}
export function installPageHead(Panel){
 const render=Panel.prototype.render;
 Panel.prototype.render=function(...args){const out=render.apply(this,args);pageHead(this);return out};
}
