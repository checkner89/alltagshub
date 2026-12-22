// Progress hub layout. Regroups the existing, tested blocks. It never writes household data.
const historyTabs=new WeakMap();
const node=(p,tag,className,text)=>{const n=p.ownerDocument.createElement(tag);if(className)n.className=className;if(text!==undefined)n.textContent=text;return n};
// Level ring: the same numbers stand next to it as text, so it stays decorative.
export function levelRing(level,current,target){
 const share=Math.max(0,Math.min(1,Number(current)/Math.max(1,Number(target))))||0,length=2*Math.PI*42;
 return '<svg class="level-ring" viewBox="0 0 100 100" aria-hidden="true"><circle class="level-ring-track" cx="50" cy="50" r="42"/>'+
  (share?'<circle class="level-ring-value" cx="50" cy="50" r="42" stroke-dasharray="'+(length*share).toFixed(1)+' '+length.toFixed(1)+'" transform="rotate(-90 50 50)"/>':'')+
  '<text x="50" y="50" dominant-baseline="central" text-anchor="middle">'+Number(level)+'</text></svg>';
}
// Weeks, months and years share one card instead of three nearly identical ones.
function historyCard(p,t,sections){
 const card=node(p,'section','progress-history'),head=node(p,'div','progress-history-head'),tabs=node(p,'div','segmented');
 const names=[t('Wochen','Weeks'),t('Monate','Months'),t('Jahre','Years')];
 tabs.setAttribute('role','group');tabs.setAttribute('aria-label',t('Zeitraum','Period'));
 head.append(node(p,'h2','',t('Hubits-Verlauf','Hubits history')),tabs);sections[0].before(card);card.append(head);
 const show=index=>{historyTabs.set(p,index);sections.forEach((section,i)=>{section.hidden=i!==index});[...tabs.children].forEach((b,i)=>{b.setAttribute('aria-pressed',String(i===index));b.classList.toggle('active',i===index)})};
 sections.forEach((section,i)=>{
  const title=section.querySelector('h2');if(title){section.setAttribute('aria-label',title.textContent);title.remove()}
  const button=node(p,'button','',names[i]);button.type='button';button.onclick=ev=>{ev.stopPropagation();show(i)};tabs.append(button);card.append(section);
 });
 show(Math.min(historyTabs.get(p)||0,sections.length-1));
}
export function progressLayout(p,t,main){
 if(p.tab!=='challenges')return;
 const hero=main.querySelector(':scope>.challenge-profile'),goals=[...main.querySelectorAll(':scope>[data-week-goal]')],profile=(p.demoActive?null:p.data?.challenges)?.profile;
 main.classList.add('progress-page');
 if(hero&&profile){hero.insertAdjacentHTML('afterbegin',levelRing(profile.level,profile.level_xp,profile.next_level_xp));hero.classList.add('has-ring')}
 if(goals.length){
  const row=node(p,'div','progress-goals');(hero||goals[0]).after(row);
  // Your own goal first, then the shared one.
  row.append(...goals.sort((a,b)=>Number(b.dataset.weekGoal==='personal')-Number(a.dataset.weekGoal==='personal')));
 }
 const milestones=main.querySelector(':scope>.progress-milestones'),missions=main.querySelector(':scope>.progress-detail:has([data-mission-editor])');
 if(milestones&&missions){const row=node(p,'div','progress-columns');milestones.before(row);row.append(milestones,missions);
  // Shared missions sit below your own ones instead of leaving that side empty.
  const team=main.querySelector(':scope>section:has(.challenge-team-rule)');if(team){const side=node(p,'div','progress-side');missions.before(side);side.append(missions,team)}}
 const history=[...main.querySelectorAll(':scope>.challenge-analysis')];if(history.length)historyCard(p,t,history);
 const settings=main.querySelector(':scope>[data-progress-settings]'),help=main.querySelector(':scope>.points-help');
 if(settings&&help)help.before(settings);
}
