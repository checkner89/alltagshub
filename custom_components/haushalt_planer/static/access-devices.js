// The devices of "Users & devices": which ones there are, when each was last used, and how an old one goes.
// Two devices may have the same name. Every button names exactly one of them by its id.
import {displayDate,displayAgo} from './design-system.js?v=0.93.0-beta.1';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const day=(p,at)=>{const d=new Date(at);return at&&!isNaN(d)?new Intl.DateTimeFormat('en-CA',{timeZone:p.hass?.config?.time_zone||undefined}).format(d):''};
function lastUse(p,t,d){
 if(d.active)return t('Gerade in Benutzung','In use right now');const at=day(p,d.used),today=p.data?.today||at;
 return t('Zuletzt benutzt','Last used')+': '+(at?at===today?t('Heute','Today'):displayAgo(at,today):t('Unbekannt','Unknown'));
}
export function deviceList(p,t){
 const a=p.accessAdmin,mine=p.accessDevice()?.id,who=d=>a.profiles.find(x=>x.id===d.user_id)?.name;
 const line=d=>'<article class="access-device" data-access-device="'+esc(d.id)+'"><div><strong data-no-i18n>'+esc(d.name)+'</strong>'+(d.id===mine?' <span class="access-this">'+t('Dieses Gerät','This Device')+'</span>':'')+'<small>'+(who(d)?'<span data-no-i18n>'+esc(who(d))+'</span>':t('Entferntes Konto','Removed account'))+' · '+'<span>'+t('Angemeldet am','Registered on')+'</span> '+esc(day(p,d.created)?displayDate(day(p,d.created)):t('Unbekannt','Unknown'))+'</small><small>'+(d.status==='approved'?esc(lastUse(p,t,d)):d.status==='pending'?t('Wartet auf deine Freigabe','Waits for your approval'):t('Widerrufen','Revoked')+(day(p,d.revoked)?' · '+esc(displayDate(day(p,d.revoked))):''))+'</small></div><div class="access-actions">'+(d.status==='pending'?p.accessButton('access-approve',t('Freigeben','Approve'),d.id,'active')+p.accessButton('access-forget',t('Anfrage entfernen','Remove Request'),d.id):d.status==='approved'?p.accessButton('access-revoke',t('Widerrufen','Revoke'),d.id)+p.accessButton('access-forget',t('Vergessen','Forget'),d.id,'danger-button'):p.accessButton('access-forget',t('Vergessen','Forget'),d.id))+'</div></article>';
 const newest=(x,y)=>Number(y.active)-Number(x.active)||String(y.used||y.created).localeCompare(String(x.used||x.created)),rows=s=>a.devices.filter(d=>d.status===s).sort(newest),wait=rows('pending'),on=rows('approved'),off=rows('revoked'),limit=a.device_limit||12;
 const full=a.profiles.map(x=>[x,a.devices.filter(d=>d.user_id===x.id&&d.status!=='revoked').length]).filter(([,n])=>n>=limit);
 return '<section data-access-devices><div class="head"><h2>'+t('Geräte & Sitzungen','Devices & Sessions')+'</h2>'+p.accessButton('access-admin-refresh',t('Aktualisieren','Refresh'))+'</div>'+full.map(([x,n])=>'<p class="access-full" role="status"><strong data-no-i18n>'+esc(x.display_name||x.name)+'</strong>: '+n+' '+t('von','of')+' '+limit+' '+t('Geräten belegt. Vergiss ein altes Gerät, damit ein neues Platz hat.','devices in use. Forget an old device to make room for a new one.')+'</p>').join('')
  +(wait.length?'<h3>'+t('Warten auf Freigabe','Waiting for Approval')+'</h3>'+wait.map(line).join(''):'')+(on.length?'<h3>'+t('Freigegeben','Approved')+'</h3>'+on.map(line).join(''):'')+(wait.length||on.length||off.length?'':'<p>'+t('Noch keine registrierten Geräte.','No registered devices yet.')+'</p>')
  +(off.length?'<details class="access-old"'+(p.accessOldOpen?' open':'')+'><summary>'+t('Widerrufen','Revoked')+' ('+off.length+')</summary>'+off.map(line).join('')+'</details>':'')
  +'<label class="checkline"><input type="checkbox" data-action="access-cleanup" '+(a.forget_revoked?'checked':'')+'><span>'+t('Widerrufene Geräte nach 90 Tagen von selbst vergessen','Forget revoked devices by themselves after 90 days')+'<small>'+t('Freigegebene Geräte bleiben immer, auch wenn sie lange nicht benutzt wurden.','Approved devices always stay, even when they were not used for a long time.')+'</small></span></label></section>';
}
/** Forgets one device after a clear question. */
export async function forgetDevice(p,t,id){
 const a=p.accessAdmin,d=a?.devices.find(x=>x.id===id);if(!d)return;const what='\n'+d.name+(day(p,d.created)?' · '+t('Angemeldet am','Registered on')+' '+displayDate(day(p,d.created)):'');
 const ask=d.status==='approved'?(d.id===p.accessDevice()?.id?t('Das ist dieses Gerät. Vergessen und den Zugriff sofort beenden? Danach musst du es neu anmelden.','This is this device. Forget it and end its access at once? You then have to register it again.'):t('Dieses Gerät vergessen? Der Zugriff endet sofort. Wer es noch benutzt, muss es neu anmelden.','Forget this device? Its access ends at once. Whoever still uses it has to register it again.')):d.status==='pending'?t('Diese Anfrage entfernen?','Remove this request?'):t('Dieses Gerät aus der Liste nehmen?','Take this device off the list?');
 if(!await p.confirmDialog(ask+what))return;
 p.accessOldOpen=!!p.shadowRoot.querySelector('.access-old')?.open;await p.accessRaw({action:'forget',device:id,revision:a.revision,token:p.token});await p.accessAdminLoad();
}
/** Why a new device could not register. */
export function deviceProblem(t,e){
 if(e?.code!=='device_limit')return '';const [n,limit]=String(e.message||'').split('/').map(Number);
 return n&&limit?n+' '+t('von','of')+' '+limit+' '+t('Geräten belegt. Ein Admin kann in Alltagshub unter „Benutzer & Geräte“ ein altes Gerät vergessen. Danach geht es hier weiter.','devices in use. An admin can forget an old device in Alltagshub under “Users & Devices”. Then you can go on here.'):'';
}
/** While the list is on its way the tapped button says so. The next drawing puts its own words back. */
export function deviceLoading(p,t,action){
 for(const b of p.shadowRoot.querySelectorAll('[data-action="'+action+'"]')){b.disabled=true;b.setAttribute('aria-busy','true');b.textContent=t('Wird geladen …','Loading …')}
}
