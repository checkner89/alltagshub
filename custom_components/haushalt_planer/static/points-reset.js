// Start again at zero with Hubits and reward points. Tasks, statistics, badges and rewards stay, and
// the server only keeps a mark, so a reset can be taken back.
import {serverMessage} from './server-messages.js?v=0.91.0-beta.10';
import {displayDate} from './design-system.js?v=0.91.0-beta.10';
import {el,button} from './wall-widgets.js?v=0.91.0-beta.10';

const drafts=new WeakMap();
export function bindPointsReset(p,t,host){
 if(!host||p.demoActive||p.wizard||!p.hass?.user?.is_admin||!p.data?.settings_unlocked||host.querySelector('[data-points-reset]'))return;
 let s=drafts.get(p);if(!s){s={view:null,picked:[],what:['xp','points'],open:false,busy:false,error:'',note:''};drafts.set(p,s)}
 const box=el(p,'details',null,'settings-part points-reset'),body=el(p,'div');box.dataset.pointsReset='';box.open=s.open;box.append(el(p,'summary',t('Punkte auf null setzen','Set points back to zero')),body);host.append(box);
 const live=()=>box.isConnected?body:p.shadowRoot?.querySelector('[data-points-reset]>div');
 async function send(payload){
  if(s.busy)return false;s.busy=true;s.error='';s.note='';
  const ask=x=>p.request('home',{...x,...(p.token?{token:p.token}:{})});
  try{
   s.view=await ask(payload);if(payload.action==='points_read')return true;
   // The reset raises the plan revision, so the unchanged settings draft starts again from the new state.
   s.picked=[];s.note=payload.action==='points_reset'?t('Die Punkte stehen wieder auf null.','The points are back to zero.'):t('Die früheren Punkte zählen wieder.','Earlier points count again.');
   p.clearRewards?.();p.data=await p.request('get');if(p.tab==='settings'&&p.draft&&p.data.settings_unlocked)p.draft=p.beginDraft(p.data);p.render();return true;
  }catch(e){s.error=serverMessage(p,e);if(payload.action!=='points_read')try{s.view=await ask({action:'points_read'})}catch{/* the first message says enough */}return false}
  finally{s.busy=false;draw()}
 }
 const rows=()=>[...(s.view?.people||[]),...(s.view?.team?[{...s.view.team,name:t('Familienlevel','Family level')}]:[])];
 function check(text,on,key,change,small){
  const l=el(p,'label',null,'checkline'),i=el(p,'input'),copy=el(p,'span',null,'care-copy');i.type='checkbox';i.checked=on;i.dataset.points=key;copy.append(el(p,'strong',text));if(small)copy.append(el(p,'small',small));
  for(const type of ['input','change'])i.addEventListener(type,e=>{e.stopPropagation();if(type!=='change')return;s.error=s.note='';change(i.checked);draw();live()?.querySelector('[data-points="'+key+'"]')?.focus({preventScroll:true})});l.append(i,copy);return l;
 }
 const toggle=(list,id,on)=>on?[...new Set([...list,id])]:list.filter(x=>x!==id);
 function draw(){
  const to=live();if(!to)return;to.replaceChildren();if(!s.open)return;
  to.append(el(p,'small',t('Nur gesammelte Hubits und Belohnungspunkte beginnen von vorn. Erledigte Aufgaben, Statistik, Abzeichen und eure Belohnungen bleiben.','Only collected Hubits and reward points start over. Finished tasks, statistics, badges and your rewards stay.')));
  if(!s.view){to.append(s.error?Object.assign(el(p,'p',s.error,'error'),{role:'alert'}):el(p,'p',t('Wird geladen …','Loading …'),'caption'));return}
  const dirty=!!p.settingsDirty?.(),all=rows(),group=el(p,'div',null,'points-people');group.setAttribute('role','group');group.setAttribute('aria-label',t('Für wen?','For whom?'));to.append(el(p,'span',t('Für wen?','For whom?'),'care-label'),group);
  if(all.length>1)group.append(check(t('Alle','Everyone'),all.every(x=>s.picked.includes(x.id)),'all',on=>{s.picked=on?all.map(x=>x.id):[]}));
  for(const x of all){
   const line=el(p,'div',null,'points-row'),row=check(x.name,s.picked.includes(x.id),'person-'+x.id,on=>{s.picked=toggle(s.picked,x.id,on)},x.xp+' Hubits'+(s.view.rewards&&x.id?' · '+x.points+' '+t('Belohnungspunkte','reward points'):''));if(x.id)row.querySelector('strong').dataset.noI18n='';line.append(row);
   if(x.reset){const back=button(p,t('Zurückholen','Bring back'),async()=>{if(await p.confirmDialog(t('Frühere Punkte wieder mitzählen?','Count earlier points again?')+'\n'+x.name))send({action:'points_restore',revision:s.view.revision,ids:[x.id]})});back.disabled=s.busy||dirty;back.setAttribute('aria-label',t('Zurückholen: ','Bring back: ')+x.name);row.querySelector('.care-copy').append(el(p,'small',t('Neu begonnen am ','Started over on ')+displayDate(x.reset)));line.append(back)}
   group.append(line);
  }
  if(s.view.rewards){const what=el(p,'div',null,'points-people');what.setAttribute('role','group');what.setAttribute('aria-label',t('Was?','What?'));what.append(check(t('Hubits und Stufe','Hubits and level'),s.what.includes('xp'),'what-xp',on=>{s.what=toggle(s.what,'xp',on)}),check(t('Belohnungspunkte','Reward points'),s.what.includes('points'),'what-points',on=>{s.what=toggle(s.what,'points',on)}));to.append(el(p,'span',t('Was?','What?'),'care-label'),what)}
  if(s.error)to.append(Object.assign(el(p,'p',s.error,'error'),{role:'alert'}));
  if(s.note)to.append(Object.assign(el(p,'p',s.note,'care-note'),{role:'status'}));
  const go=button(p,t('Auf null setzen','Set to zero'),async()=>{
   if(!s.picked.length){s.error=t('Bitte mindestens eine Person auswählen.','Please choose at least one person.');draw();return}
   if(!s.what.length){s.error=t('Bitte wählen, was auf null gesetzt wird.','Please choose what to set to zero.');draw();return}
   const names=all.filter(x=>s.picked.includes(x.id)).map(x=>x.name).join(', ');
   if(await p.askDialog(t('Punkte wirklich auf null setzen?','Really set the points to zero?')+'\n'+names,{title:t('Bitte bestätigen','Please confirm'),label:t('Auf null setzen','Set to zero'),danger:true})!==true)return;
   send({action:'points_reset',revision:s.view.revision,ids:s.picked,what:s.view.rewards?s.what:['xp','points'],confirmation:'RESET_POINTS'});
  },'danger');go.dataset.points='go';go.disabled=s.busy||dirty;const foot=el(p,'div',null,'care-footer');foot.append(go);if(dirty)to.append(el(p,'small',t('Speichere oder verwirf zuerst deine geänderten Einstellungen.','Save or discard your changed settings first.')));to.append(foot);
 }
 box.addEventListener('toggle',()=>{if(s.open===box.open)return;s.open=box.open;draw();if(box.open)send({action:'points_read'})});draw();
}
