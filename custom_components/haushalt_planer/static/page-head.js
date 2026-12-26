// The same page head everywhere: title, settings gear and one row of actions with the main action last.
// Existing buttons are moved, never copied, so permissions, handlers and focus stay where they were.
import {uiLanguage} from './i18n.js?v=0.91.0-beta.12';
import {rowMenu} from './menu-ui.js?v=0.91.0-beta.12';
// Rarely needed entries stand behind the dots next to the gear, the everyday action stays a button.
const RARE='[data-household-tools],.org-related-link,[data-page-more],[data-household-plan=tasks],[data-action=edit-planning]';
const SKIP='.settings-pageintro,.calendar-pageintro,.private-focus-intro,.custom-page-hero';
function pageHead(p,t){
 const root=p.shadowRoot,main=root?.querySelector('main');if(!main||p.activeDialog)return;
 const intro=main.querySelector(':scope>.pageintro,:scope>.organization-view>.pageintro,:scope>:is(.vehicles-view,.care-view)>.pageintro');
 const title=intro?.querySelector('h2');if(title&&title.textContent.split(/[\s-]+/).some(word=>word.length>15))intro.dataset.longTitle='true';
 if(!intro||intro.matches(SKIP)||intro.querySelector(':scope>.page-actions'))return;
 // The switch between two related pages belongs under the title, not above it.
 const before=intro.previousElementSibling;if(before?.matches('section.segmented'))intro.after(before);
 const parts=[...intro.children].slice(1).filter(x=>x.matches('button,.head,.task-workspace-actions,.org-actions')&&(x.matches('button')||x.querySelector('button')));
 const tools=intro.parentElement.querySelector(':scope>.hp-entry:not(.shopping-tools)');if(tools)parts.unshift(tools);
 const recipe=main.querySelector('.recipe-library-actions>[data-action="recipe-new"]');if(recipe)parts.push(recipe);
 const rare=parts.flatMap(x=>x.matches(RARE)?[x]:[...x.querySelectorAll(RARE)]);
 // What the week shows is chosen once in a while, so it does not need a row of its own.
 const view=[...main.querySelectorAll('.meal-view-tools>[data-action^="meal-toggle-"]')];
 for(const button of view)button.addEventListener('click',()=>{p.pageMoreFocus=true});
 rare.push(...view);
 // One quiet button left on its own would stand lost in a second line, so it joins the menu.
 const left=parts.flatMap(x=>x.matches('button')?[x]:[...x.querySelectorAll('button')]).filter(x=>!rare.includes(x));
 if(!p.data?.access?.restricted&&left.length===1&&!left[0].matches('.active,.primary,[aria-pressed]')&&!/^(\+|Bearbeiten|Edit)/.test(left[0].textContent.trim())&&!parts.some(x=>x.querySelector('details,select,input')))rare.push(left[0]);
 if(rare.length){
  for(const button of rare)button.classList.remove('hp-primary','org-related-link');
  const menu=rowMenu(p,t('Weitere Aktionen','More actions'),rare);menu.classList.add('page-more');intro.append(menu);
  if(p.pageMoreFocus){p.pageMoreFocus=false;menu.querySelector('summary').focus({preventScroll:true})}
  if(tools&&!tools.children.length)tools.remove();
  parts.splice(0,parts.length,...parts.filter(x=>!rare.includes(x)&&(x.matches('button')||x.querySelector('button'))));
 }
 if(!parts.length)return;
 const row=p.ownerDocument.createElement('div');row.className='page-actions';row.append(...parts);intro.append(row);
 // On phones a single button turns into a round icon. Its text stays as the name for screen readers and on wide screens.
 const buttons=[...row.querySelectorAll('button')],only=buttons[0],label=only?.textContent.trim()||'',path=/^\+\s/.test(label)?'M12 5v14M5 12h14':/^(Bearbeiten|Edit)$/.test(label)||only?.dataset.action==='edit-people'?'M4 20h4L19 9l-4-4L4 16v4ZM13 7l4 4':'';
 if(buttons.length===1&&path&&!only.querySelector('svg')&&!row.querySelector('details,select')){
  const text=p.ownerDocument.createElement('span');text.className='page-action-label';text.append(...only.childNodes);only.append(text);
  only.insertAdjacentHTML('afterbegin','<svg class="page-action-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg>');if(!only.title)only.title=label.replace(/^\+\s/,'');row.classList.add('page-single');
  // With enough room the button says what it adds, so it is not mixed up with the plus of the whole app. Counted in letters: measuring would hold up every page.
  const width=p.renderPass?.width||p.ownerDocument.defaultView.innerWidth||0,long=p.shadowRoot.host?.isConnected&&!['de','en'].includes(uiLanguage(p.hass))?1.25:1,gear=intro.querySelector('.page-studio-actions')&&p.dataset.look!=='new'?52:0,dots=intro.querySelector('.page-more')?52:0;
  const need=(title?.textContent.length||0)*Math.min(28,width*.074)*.57*long+label.length*8.5*long+34+gear+dots+38;if(/^\+/.test(label)&&width>=360&&need<=width)row.classList.add('page-labelled');
 }
 for(const empty of intro.querySelectorAll(':scope>.head:empty'))empty.remove();
}
export function installPageHead(Panel,lang){
 const render=Panel.prototype.render,t=(de,en)=>lang==='de'?de:en;
 Panel.prototype.render=function(...args){const out=render.apply(this,args);pageHead(this,t);return out};
}
