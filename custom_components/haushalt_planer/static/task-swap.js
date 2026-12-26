// Asking somebody to swap or take over a task. The plan only changes once that person agrees.
import {displayDate} from './design-system.js?v=0.91.0-beta.11';
import {planSend} from './timetable-card.js?v=0.91.0-beta.11';

const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
export const SWAP_ACTIONS=new Set(['swap-ask','swap-yes','swap-no','swap-cancel']);
const openRow=r=>!r.done&&!r.skipped&&!r.review_pending&&r.assignment_kind!=='device';
/** Only somebody with an own account can agree. */
const partners=p=>(p.data.people||[]).filter(x=>x.id!==p.data.self_person&&x.entity&&p.hass?.states?.[x.entity]?.attributes?.user_id);
const running=(p,id)=>(p.data.swaps||[]).some(x=>x.state==='open'&&x.row===id);

export function swapButton(p,r,tr){
 const d=p.data;
 if(!d.self_person||r.person!==d.self_person||!openRow(r)||!(d.rows||[]).some(x=>x.id===r.id)||running(p,r.id)||!partners(p).length||p.accessAllowed?.('swap_ask')===false)return '';
 return `<button data-action="swap-ask" data-id="${esc(r.id)}">${tr('Tauschen fragen','Ask to swap')}</button>`;
}
const fact=(x,tr)=>`<b data-no-i18n>${esc(x.name)}</b> <span data-no-i18n>${esc(displayDate(x.date))}</span>`;
const line=(label,x,tr)=>`<small><span>${label}</span> ${fact(x,tr)}</small>`;
/** Requests to this person first, then the own ones and what became of them. */
export function swapMarkup(p,tr,onlyAsked=false){
 const all=p.data.swaps||[],asked=all.filter(x=>!x.mine),own=onlyAsked?[]:all.filter(x=>x.mine);if(!asked.length&&!own.length)return '';
 const button=(action,x,text,main=false)=>`<button ${main?'class="active"':''} data-action="${action}" data-id="${esc(x.id)}" ${p.busy?'disabled':''} aria-label="${esc(text+': '+x.name)}">${text}</button>`;
 return `<section class="task-swaps"><h2>${tr('Tauschen','Swapping')}</h2>${asked.map(x=>`<div class="care-row"><div class="care-copy"><strong><span data-no-i18n>${esc(x.name)}</span> <span>${x.give?tr('möchte mit dir tauschen','would like to swap with you'):tr('bittet dich um Hilfe','asks for your help')}</span></strong>${line(tr('Du übernimmst','You take over'),x.get,tr)}${x.give?line(tr('Du gibst ab','You hand over'),x.give,tr):''}</div><div class="care-actions">${button('swap-no',x,tr('Lieber nicht','Rather not'))}${button('swap-yes',x,x.give?tr('Tauschen','Swap'):tr('Übernehmen','Take over'),true)}</div></div>`).join('')}${own.map(x=>`<div class="care-row"><div class="care-copy"><strong>${x.state==='open'?`<span>${tr('Du wartest auf','You are waiting for')}</span> <span data-no-i18n>${esc(x.name)}</span>`:`<span data-no-i18n>${esc(x.name)}</span> <span>${x.state==='yes'?tr('hat zugesagt','has agreed'):tr('hat abgesagt','has declined')}</span>`}</strong>${line(tr('Du gibst ab','You hand over'),x.give,tr)}${x.get?line(tr('Du übernimmst','You take over'),x.get,tr):''}</div><div class="care-actions">${button('swap-cancel',x,x.state==='open'?tr('Zurückziehen','Withdraw'):tr('Verstanden','Got it'))}</div></div>`).join('')}</section>`;
}
export async function swapClick(p,a,k,tr){
 const send=async(payload,notice)=>{const before=p.data.revision;await p.mutate(payload,true);if(p.data.revision!==before&&!p.error){p.notice=notice;p.render()}},x=(p.data.swaps||[]).find(y=>y.id===k);
 if(a==='swap-yes'){if(x)await send({action:'swap_answer',id:k,yes:true},tr('Abgemacht. Der Plan ist geändert.','Agreed. The plan is updated.'));return}
 if(a==='swap-no'){if(x)await send({action:'swap_answer',id:k,yes:false},tr('Abgesagt. Alles bleibt, wie es ist.','Declined. Everything stays as it is.'));return}
 if(a==='swap-cancel'){if(x)await send({action:'swap_cancel',id:k},x.state==='open'?tr('Anfrage zurückgezogen.','Request withdrawn.'):'');return}
 const row=(p.data.rows||[]).find(r=>r.id===k),people=partners(p);if(!row||!people.length)return;
 const to=people.length===1?people[0].id:await p.askDialog(tr('Erst wenn die Person zusagt, ändert sich der Plan.','The plan only changes once this person agrees.'),{title:tr('Wen möchtest du fragen?','Who would you like to ask?'),choices:people.map(x=>[x.id,x.name])});
 const who=people.find(x=>x.id===to);if(!who)return;
 const theirs=p.data.rows.filter(r=>r.person===to&&openRow(r)&&r.date>=p.data.today);
 const other=await p.askDialog(tr('Du gibst ab: ','You hand over: ')+row.name,{title:who.name,choices:[['-',tr('Einfach übernehmen lassen','Just ask to take it over')],...theirs.map(r=>[r.id,r.name+' · '+displayDate(r.date)])]});
 if(other===null||other===undefined||other!=='-'&&!theirs.some(r=>r.id===other))return;
 await send({action:'swap_ask',id:k,to,other:other==='-'?'':other},tr('Anfrage ist raus. Du siehst hier, sobald eine Antwort da ist.','Request sent. You will see the answer here.'));
}
/** Children answer on their own page. */
export function swapChild(p,t){
 const main=p.shadowRoot?.querySelector('main.child-dashboard'),asked=p.data?.access?.role==='child'?p.data.swaps||[]:[];if(!main||!asked.length||main.querySelector('.task-swaps'))return;
 const box=p.ownerDocument.createElement('div');box.innerHTML=swapMarkup(p,t,true);const section=box.firstElementChild;section.classList.add('child-week-card');
 section.addEventListener('click',e=>{const b=e.target.closest('[data-action]');if(!b)return;e.stopPropagation();planSend(p,{action:'swap_answer',id:b.dataset.id,yes:b.dataset.action==='swap-yes'})});
 (main.querySelector('.child-hero')||main.firstElementChild)?.after(section);
}
