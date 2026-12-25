// The new look on pages that need more than calmer surfaces: Today, Family, Finance and the child view.
// Existing parts are moved, never rebuilt, so every button keeps its handler and its permission check.
import {rowMenu} from './menu-ui.js?v=0.91.0-beta.2';
import {arrangeKids,KIDS_LOOK_CSS} from './look-kids.js?v=0.91.0-beta.2';
const opened=new WeakMap();
const el=(p,tag,cls,text)=>{const n=p.ownerDocument.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};

// One window per task of the day. More than eight tasks share the eight windows.
export function litWindows(done,total){const all=Math.min(8,Math.max(0,total)),share=total?Math.min(1,Math.max(0,done)/total):0;return {all,lit:done>=total?all:Math.min(all-1,Math.max(done>0?1:0,Math.floor(share*all)))}}
export function houseSVG(done,total){
 // Upper floor first, then left and right of the door.
 const {all,lit}=litWindows(done,total),count=all||4,top=count<3?count:Math.ceil(count/2),low=[22,132,46,108];let windows='';
 for(let i=0;i<count;i++){const up=i<top,x=up?12+148*(i+.5)/top-9:low[i-top];windows+='<rect class="'+(i<lit?'lit':'dark')+'" x="'+x.toFixed(1)+'" y="'+(up?80:114)+'" width="18" height="20" rx="2"/>'}
 return '<svg viewBox="0 0 172 156" aria-hidden="true" focusable="false"><rect class="house" x="122" y="18" width="14" height="42"/><path class="house" d="M0 72 86 4l86 68z"/><rect class="house" x="12" y="70" width="148" height="86"/><rect class="dark" x="77" y="114" width="18" height="42" rx="2"/>'+windows+'</svg>';
}
// Today's tasks of the person the start page shows, plus everything overdue.
export function dayCounts(p){
 const d=p.data||{},chosen=p.dashboardLayout?.person||'',person=(d.people||[]).some(x=>x.id===chosen)?chosen:'',mine=r=>!r.skipped&&(!person||r.person===person),rows=(d.rows||[]).filter(r=>r.date===d.today&&mine(r));
 return {open:rows.filter(r=>!r.done).length,done:rows.filter(r=>r.done).length,late:[...(d.rows||[]).filter(r=>r.date<d.today),...(d.overdue||[])].filter(r=>!r.done&&mine(r)).length};
}
function today(p,t,main){
 const hero=main.querySelector(':scope>.dashboard-hero');if(!hero)return;
 p.setAttribute('data-look-page','today');hero.classList.add('look-home');
 const {open,late,done}=dayCounts(p),left=open+late,total=left+done,text=hero.querySelector('h2')?.parentElement,line=text?.querySelector('p');
 if(line&&!p.demoActive){
  // The house tells what is open today, so the line keeps the date and what is overdue.
  const parts=line.textContent.split(' · ');if(parts.length>1)line.textContent=[parts[0],...parts.slice(1).filter(x=>/überfällig|overdue/i.test(x))].join(' · ');
  if(total)line.after(el(p,'p','look-light',left===0?t('Alles geschafft. Im ganzen Haus brennt Licht.','All done. Every window is lit.'):left===1?t('Noch eine Aufgabe, dann brennt überall Licht.','One more task and every window is lit.'):t(`Noch ${left} Aufgaben, dann brennt überall Licht.`,`${left} more tasks and every window is lit.`)));
 }
 const words=hero.querySelector('h2')?.parentElement;if(words&&words!==hero)words.classList.add('look-words');
 const art=el(p,'div','look-house');art.innerHTML=houseSVG(done,total);hero.append(art);
 // Tasks and appointments come first, hints after them.
 const leash=main.querySelector(':scope>.pet-leash');if(leash)hero.after(leash);
 const hints=main.querySelector('.experience-today>.today-attention');if(hints)hints.parentElement.append(hints);
}

function family(p,t,main){
 const list=main.querySelector('.experience-profile-list'),spaces=main.querySelector(':scope>[data-page-section="private-spaces"]'),head=main.querySelector(':scope>.pageintro');
 if(!list||!spaces||!head)return;
 p.setAttribute('data-look-page','family');
 const people=el(p,'div','look-people');people.setAttribute('role','group');people.setAttribute('aria-label',t('Person wählen','Choose a person'));
 for(const b of [...list.querySelectorAll('[data-experience-profile]')]){const on=b.dataset.experienceProfile===p.privateId;b.setAttribute('aria-pressed',String(on));people.append(b)}
 list.closest('details')?.remove();
 const add=spaces.querySelector(':scope>.head [data-action="private-new-record"]');
 if(add){const label=add.textContent;add.replaceChildren(el(p,'span','experience-avatar','+'),el(p,'span','',label));add.classList.remove('active');people.append(add)}
 const bar=main.querySelector(':scope>.studio-toolbar');(bar||head).after(people);
 const agenda=main.querySelector(':scope>.experience-family-agenda'),profile=[...main.querySelectorAll(':scope>section')].find(x=>x.querySelector(':scope>.private-actions>[data-action="private-new-event"]'));
 if(agenda){
  people.after(agenda);agenda.classList.add('look-first');
  const title=agenda.querySelector('.head h2'),row=agenda.querySelector('.head');if(title)title.textContent=t('Diese Woche','This week');agenda.querySelector('.head small')?.remove();
  const kinds=[...(profile?.querySelectorAll(':scope>.private-actions>button')||[]),...agenda.querySelectorAll('.family-quick-actions>button')];
  if(row&&kinds.length){
   const menu=el(p,'details','row-more look-enter'),items=el(p,'div','row-more-list');menu.append(el(p,'summary','',t('Eintragen','Add')),items);
   for(const b of kinds){b.classList.remove('active');b.querySelector('span[aria-hidden]')?.remove();b.dataset.menuIcon??='add';items.append(b)}
   row.append(menu);profile?.querySelector(':scope>.private-actions')?.remove();agenda.querySelector('.family-quick-actions')?.remove();
  }
 }
 // Who may see what, backups and deleting come last.
 spaces.querySelector(':scope>.head')?.remove();
 if(profile){profile.classList.add('look-profile');main.append(profile)}
 main.append(spaces);
}

function fold(p,section,key,sum=''){
 const head=section.querySelector(':scope>.head')||section.querySelector(':scope>h2');if(!head)return;
 const title=head.matches('h2')?head:head.querySelector('h2'),open=opened.get(p)||opened.set(p,new Set()).get(p);
 const details=el(p,'details','look-fold'),summary=el(p,'summary');summary.append(title);if(sum)summary.append(el(p,'small','',sum));
 const body=el(p,'div','look-fold-body');body.append(...section.childNodes);details.append(summary,body);section.append(details);section.classList.add('look-folded');
 details.open=open.has(key);summary.addEventListener('click',()=>details.open?open.delete(key):open.add(key));details.addEventListener('toggle',()=>{if(details.isConnected)details.open?open.add(key):open.delete(key)});
}
function finance(p,t,main){
 const part=k=>main.querySelector(':scope>[data-page-section="'+k+'"]'),spaces=part('private-spaces'),overview=part('finance-overview'),head=main.querySelector(':scope>.pageintro');
 if(!spaces||!overview||!head)return;
 p.setAttribute('data-look-page','finance');
 const band=el(p,'section','look-band'),row=el(p,'div','look-band-row'),book=spaces.querySelector('[data-private-select]')?.closest('label'),month=overview.querySelector('[data-private-filter="month"]'),add=spaces.querySelector('[data-action="private-new-entry"]');
 if(book)row.append(book);
 if(month){
  const box=el(p,'div','look-month'),step=(by,label,sign)=>{const b=el(p,'button','look-step',sign);b.type='button';b.setAttribute('aria-label',label);b.addEventListener('click',()=>{const [y,m]=(month.value||p.privateRecord?.month||'').split('-').map(Number);if(!y)return;const d=new Date(Date.UTC(y,m-1+by,1));month.value=d.toISOString().slice(0,7);month.dispatchEvent(new Event('change',{bubbles:true}))});return b};
  month.setAttribute('aria-label',t('Monat','Month'));const old=month.closest('label');box.append(step(-1,t('Voriger Monat','Previous month'),'‹'),month,step(1,t('Nächster Monat','Next month'),'›'));old?.remove();row.append(box);
 }
 const planned=overview.querySelector('.finance-planned-balance'),amount=planned?.querySelector('strong'),current=String(p.privateRecord?.month||'')===String(p.data?.today||'').slice(0,7);
 const main2=el(p,'div','look-band-main'),sum=el(p,'div','look-sum');
 if(amount){sum.append(amount,el(p,'span','',current?t('bleiben bis Monatsende','left until the end of the month'):t('Saldo mit Geplantem','Balance incl. planned')));planned.remove()}
 main2.append(sum);if(add)main2.append(add);band.append(row,main2);
 const numbers=overview.querySelector('.private-metrics');if(numbers)band.append(numbers);for(const small of overview.querySelectorAll(':scope>small'))if(small.textContent.trim())band.append(small);
 overview.replaceChildren(band);overview.classList.add('look-overview');head.after(overview);
 // Where the money goes, then the latest bookings, then everything else as one row each.
 const charts=[...main.querySelectorAll(':scope>.private-chart')],category=charts[0],r=p.privateRecord||{},budgets=part('finance-budgets');
 // Each entry keeps its amount in sight. Edit and delete wait behind the three dots.
 for(const row of main.querySelectorAll('.private-row')){const acts=row.querySelector(':scope>.private-row-actions'),buttons=[...acts?.querySelectorAll(':scope>button')||[]];if(buttons.length>1){acts.append(rowMenu(p,t('Weitere Aktionen','More actions')+' · '+(row.querySelector('strong')?.textContent||''),buttons));row.classList.add('look-row')}}
 let last=overview;for(const x of [r.budgets?.length?budgets:null,r.categories?.length?category:null,part('finance-ledger')])if(x){last.after(x);last=x}
 for(const [key,count] of [['finance-budgets',r.budgets?.length],['finance-contracts',r.contracts?.length],['finance-goals',r.goals?.length],['finance-recurring',r.templates?.length],['finance-bank',0],['finance-annual',0],['finance-splits',0],['finance-pro',0],['finance-archive',0],['finance-milestones',0]]){const s=part(key);if(s&&!(key==='finance-budgets'&&count))fold(p,s,key,count?String(count):'')}
 charts.forEach((x,i)=>{if(x!==category||!r.categories?.length)fold(p,x,'chart'+i)});
 // Export, access and deleting stay together at the end.
 spaces.querySelector(':scope>.head')?.remove();if(!spaces.children.length)spaces.remove();else main.append(spaces);
}
// On every page: page settings join the three-dot menu.
function heads(p,t,main){
 const intro=main.querySelector('.pageintro'),gear=intro?.querySelector('.page-studio-customize'),list=intro?.querySelector('.row-more-list,.calendar-more-list');
 if(gear&&list){const name=gear.getAttribute('aria-label')||gear.title||t('Seite anpassen','Customize page'),holder=gear.parentElement;gear.replaceChildren(name);gear.className='';gear.dataset.menuIcon='list';list.append(gear);if(!holder.children.length)holder.remove()}
 if(intro&&intro.children.length<5&&intro.querySelectorAll(':scope>.page-actions button').length<2)intro.classList.add('look-head');
}
export function arrangePages(p,t){
 p.removeAttribute('data-look-page');
 const main=p.shadowRoot.querySelector('main');if(!main)return;
 if(main.classList.contains('child-dashboard')){p.setAttribute('data-look-page','kids');arrangeKids(p,t,main);return}
 // While someone arranges a page, it stays exactly in the order being edited.
 if(main.querySelector('.studio-toolbar[data-studio-editing="true"]'))return;
 if(p.tab==='dashboard')today(p,t,main);
 else if(p.tab==='family'&&!p.privateDraft)family(p,t,main);
 else if(p.tab==='finance'&&!p.privateDraft&&p.privateRecord)finance(p,t,main);
 if(!p.demoActive)heads(p,t,main);
 // A panel without any content would only leave a gap.
 for(const box of main.querySelectorAll('section,.shopping-completed-stack'))if(!box.textContent.trim()&&!box.querySelector('input,button,select,svg,img,canvas,progress,textarea'))box.classList.add('look-empty');
}
const W=':not(#a#b#c#d#e#f)',H=':host([data-look=new]) ';
export const PAGES_CSS=`
${H}.look-home${W}{position:relative;display:grid!important;grid-template-columns:minmax(0,1fr) auto!important;grid-auto-rows:auto;align-items:start!important;align-content:start;gap:0 12px!important;width:auto!important;max-width:none!important;min-height:0!important;margin:0 0 12px!important;padding:20px var(--look-p) 0!important;background:var(--hero)!important;border:0!important;border-radius:16px!important;box-shadow:none!important;overflow:hidden}
${H}.look-home>.look-words${W}{display:contents!important}
${H}.look-home .eyebrow${W}{display:none!important}
${H}.look-home${W}{isolation:isolate}
${H}.look-home h2${W}{grid-column:1/-1!important;font-size:clamp(24px,7.4vw,30px)!important;overflow-wrap:break-word;color:var(--ink)!important;position:relative;z-index:2}
${H}.look-home .look-words>:not(h2)${W}{grid-column:1!important;margin:6px 0 0!important;color:var(--ink)!important;font-size:15px!important;line-height:1.4!important;position:relative;z-index:2}
${H}.look-home .look-light${W}{font-weight:600}
${H}.look-home>:is(.page-actions,button)${W}{grid-column:1!important;position:relative!important;z-index:2;display:flex!important;flex-wrap:wrap;justify-self:start;justify-content:flex-start!important;gap:8px!important;width:auto!important;margin:8px 0 20px!important;padding:0!important}
${H}.look-home .studio-customize${W}{padding:0!important;color:var(--accent)!important;background:none!important;border:0!important;min-height:44px;gap:8px!important;justify-content:flex-start!important;text-align:start!important}
${H}.look-house${W}{grid-column:2!important;grid-row:2/span 8!important;align-self:end!important;position:relative;width:132px;line-height:0;z-index:1;padding:8px 0 6px}
${H}.look-house>svg${W}{display:block;width:100%;height:auto}
:host([data-look=new]) .look-home::after{content:"";position:absolute;inset:auto 0 0;height:8px;background:color-mix(in srgb,var(--accent) 30%,var(--hero))}.look-house .house{fill:var(--accent)}.look-house .dark{fill:rgba(255,255,255,.26)}.look-house .lit{fill:#ffd874}
:host([data-look=new][data-theme=dark]) .look-house .house{fill:var(--control)}:host([data-look=new][data-theme=dark]) .look-house .dark{fill:var(--bg)}
@media(prefers-color-scheme:dark){:host([data-look=new]:not([data-theme])) .look-house .house{fill:var(--control)}:host([data-look=new]:not([data-theme])) .look-house .dark{fill:var(--bg)}}
/* Seasonal figures stand in front of the house, seasonal skies above it. */
${H}.look-home>.season-scene${W}{opacity:.55;z-index:0}
${H}.look-home>.season-art${W}{position:absolute!important;inset:auto!important;inset-inline-end:calc(var(--look-p) + 96px)!important;bottom:6px!important;top:auto!important;width:auto!important;max-width:none!important;height:62px!important;z-index:2}
${H}.look-home>.season-art svg${W}{width:auto!important;height:100%!important}
${H}.look-home[data-season-stage=newyear]>.season-art${W}{top:-4px!important;bottom:auto!important;inset-inline-end:12px!important;height:52px!important;z-index:0;opacity:.8}
${H}.look-home[data-season-stage=winter]>.season-art${W}{bottom:-16px!important}
${H}.look-home[data-season-stage=summer]>.season-art${W}{inset-inline-end:calc(var(--look-p) + 100px)!important}
${H}.look-home[data-season-stage]${W}{padding-top:30px!important}
${H}:is(.experience-today-counts,.premium-today-progress)${W}{display:none!important}
${H}.look-people${W}{display:flex;gap:8px;overflow-x:auto;padding:4px 0 8px;margin-bottom:8px;scrollbar-width:none}
${H}.look-people>button${W}{display:grid!important;justify-items:center;align-content:start;gap:6px;flex:0 0 76px;width:76px;min-height:92px;padding:4px 0!important;background:none!important;border:0!important;box-shadow:none!important;color:var(--ink)!important;font-size:14px!important;font-weight:500!important;line-height:1.25;text-align:center}
${H}.look-people .experience-avatar${W}{display:grid;place-items:center;width:56px;height:56px;border-radius:50%;background:var(--look-tint);color:var(--ink);font-size:20px;font-weight:700;margin:0}
${H}.look-people>button>span:last-child:not(.experience-avatar)${W}{white-space:normal;overflow-wrap:anywhere}
${H}.look-people>[data-experience-profile]>span:nth-child(3),${H}.look-people small{display:none!important}
${H}.look-people strong${W}{font-size:14px!important;font-weight:500!important}
${H}.look-people [aria-pressed=true] .experience-avatar${W}{background:var(--accent);color:var(--onaccent)}
${H}.look-people [aria-pressed=true] strong${W}{font-weight:700!important}
${H}.look-enter>summary${W}{display:inline-flex!important;align-items:center;justify-content:center;width:auto!important;min-height:44px;padding:0 18px!important;border:0!important;border-radius:10px!important;background:var(--accent)!important;color:var(--onaccent)!important;font-size:15px!important;font-weight:600!important;line-height:1.3!important}
${H}.experience-family-day${W}{display:grid;grid-template-columns:92px minmax(0,1fr);gap:4px 12px;padding:10px 0!important;margin:0!important;border:0!important;border-top:1px solid var(--look-line)!important;border-radius:0!important;background:none!important}
${H}.experience-family-day>h3${W}{margin:0!important;grid-row:1/span 30;font-size:15px!important;font-weight:600!important;color:var(--muted)!important;line-height:1.5}
${H}.experience-family-event${W}{grid-column:2;padding:0!important;margin:0!important;border:0!important;background:none!important}
${H}.look-overview${W}{padding:0!important;border:0!important;width:auto!important;max-width:none!important}
${H}.look-band${W}{background:var(--hero)!important;border:0!important;padding:4px var(--look-g) 18px!important;border-radius:0!important}
${H}.look-band-row${W}{display:flex;align-items:center;justify-content:space-between;gap:8px}
${H}.look-band-row label${W}{display:block;flex:1 1 0;min-width:0;margin:0!important;font-size:0!important}
${H}.look-band-row :is(select,input)${W}{border-color:transparent!important;background-color:transparent!important;box-shadow:none!important;padding-inline-start:0!important;font-size:15px!important;font-weight:700!important;color:var(--ink)!important;min-height:44px;margin:0!important}
${H}.look-month${W}{display:flex;align-items:center;flex:none}
${H}.look-month input${W}{width:132px!important;text-align:center;padding-inline:2px!important;font-size:15px!important}
${H}.look-month input${W}{position:relative}
${H}.look-month input::-webkit-calendar-picker-indicator{position:absolute;inset:0;width:100%;height:100%;margin:0;padding:0;opacity:0;cursor:pointer}
${H}.look-band-row select${W}{padding-inline-end:22px!important;background-position:right 2px center!important}
${H}.look-month .look-step${W}{width:36px;min-height:44px;padding:0!important;border:0!important;background:none!important;color:var(--ink)!important;font-size:24px!important;line-height:1}
${H}.look-band-main${W}{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:12px}
${H}.look-sum${W}{display:grid;gap:6px;font-size:15px;color:var(--ink)}
${H}.look-sum strong${W}{font-size:clamp(34px,11vw,52px)!important;line-height:1!important;font-weight:800!important;letter-spacing:-.03em;font-variant-numeric:tabular-nums;color:var(--ink)!important}
${H}.look-band .private-metrics${W}{display:flex!important;flex-wrap:wrap;gap:4px 24px!important;margin-top:14px!important;padding:0!important}
${H}.look-band .private-metric${W}{padding:0!important;min-height:0!important}
${H}.look-band .private-metric strong${W}{font-size:16px!important}
${H}.look-band small${W}{color:var(--ink)!important}
${H}.finance-secondary-add${W}{display:none!important}
${H}.private-row.look-row${W}{display:flex!important;flex-direction:row!important;align-items:center!important;gap:12px!important;padding-block:10px!important}
${H}.look-row>.private-row-main${W}{flex:1;min-width:0}
${H}.look-row>.private-row-actions${W}{display:flex!important;flex:none;width:auto!important;align-items:center;gap:4px!important;margin:0!important}
${H}.pageintro.look-head${W}{display:flex!important;flex-wrap:nowrap!important;align-items:center;gap:8px}
${H}.pageintro.look-head>div:first-child${W}{flex:1 1 auto;min-width:0;width:auto!important}
${H}.pageintro.look-head>:not(div:first-child)${W}{flex:none;width:auto!important;margin:0!important}
${H}.pageintro.look-head h2${W}{font-size:clamp(22px,6.8vw,28px)!important;overflow-wrap:anywhere}
${H}.pageintro.look-head[data-long-title] h2${W}{font-size:clamp(18px,5.8vw,25px)!important}
${H}.experience-today-grid .experience-today-tasks${W}{order:-2!important}
${H}.experience-today-grid .experience-agenda${W}{order:-1!important}
${H}.look-fold>summary h2${W}{flex:1;margin:0!important;font-size:16px!important;font-weight:600!important}
${H}.look-fold-body${W}{padding:0 0 16px}
${H}.look-choice${W}{display:grid;gap:6px;justify-items:start;padding:12px 0 16px}
${H}.look-empty${W}{display:none!important}
${H}.look-folded${W}{padding:0 var(--look-p)!important;margin-block:0!important}
${H}.look-folded+.look-folded${W}{border-top:1px solid var(--look-line)!important}
${H}.look-folded+:not(.look-folded)${W}{margin-top:8px!important}
@media(max-width:430px){${H}.look-home:is([data-season-stage=easter],[data-season-stage=summer])>.season-art${W}{height:52px!important}}
@media(max-width:350px){
${H}.look-house${W}{width:112px}
${H}.look-home>.season-art${W}{height:32px!important;inset-inline-end:calc(var(--look-p) + 62px)!important}
${H}.look-home[data-season-stage=summer]>.season-art${W}{inset-inline-end:calc(var(--look-p) + 62px)!important}
${H}.look-home:is([data-season-stage=easter],[data-season-stage=summer])>.season-art${W}{height:32px!important}
}
@media(max-width:739px){
:host([data-look-page=today][data-look=new]) header${W},:host([data-look-page=finance][data-look=new]) header${W}{background:var(--hero)!important}
${H}.look-home${W}{margin:-14px calc(var(--look-g)*-1) 8px!important;border-radius:0!important;padding-top:6px!important}
${H}.look-home[data-season-stage]${W}{padding-top:26px!important}
${H}.look-overview${W}{margin:0 calc(var(--look-g)*-1) 8px!important}
:host([data-look=new][data-look-page=finance]) main>.pageintro${W}{background:var(--hero)!important;margin:-14px calc(var(--look-g)*-1) 0!important;width:calc(100% + var(--look-g)*2)!important;max-width:none!important;padding:4px var(--look-g) 6px!important}
}
@media(min-width:740px){
${H}.look-home${W}{padding-inline:28px!important}
${H}.look-house${W}{width:200px}
${H}.look-home>.season-art${W}{height:92px!important;inset-inline-end:200px!important}
${H}.look-home[data-season-stage=newyear]>.season-art${W}{height:120px!important;top:10px!important;inset-inline-end:200px!important}
${H}.look-home[data-season-stage=winter]>.season-art${W}{bottom:-22px!important}
${H}.look-home[data-season-stage=summer]>.season-art${W}{inset-inline-end:210px!important}
${H}.look-overview${W}{margin:0 0 12px!important}
${H}.look-band${W}{border-radius:16px!important;padding:16px 28px 22px!important}
${H}.look-band-row${W}{justify-content:flex-start;gap:24px}
${H}.look-band-row label${W}{flex:0 1 320px}
${H}.look-folded:not(.look-folded+.look-folded)${W}{border-radius:16px 16px 0 0!important}
${H}.look-folded+.look-folded${W}{border-radius:0!important}
${H}.look-folded:not(:has(+.look-folded))${W}{border-radius:0 0 16px 16px!important;margin-bottom:12px!important}
}
`+KIDS_LOOK_CSS;
