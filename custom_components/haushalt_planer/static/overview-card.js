import './dashboard-cards.js?v=0.91.0-beta.14';
import {displayDate} from './design-system.js?v=0.91.0-beta.14';
// Read-only Lovelace card for existing HA metrics; no privileged data API.
const defaults={tasks:'sensor.alltagshub_aufgaben_heute',shopping:'sensor.alltagshub_einkaufsartikel',calendar:'sensor.alltagshub_nachste_mahlzeit_datum'};
const labels={tasks:['Aufgaben heute','Tasks today'],shopping:['Einkaufsartikel','Shopping items'],calendar:['Nächster Essensplan-Termin','Next planned meal date']};
export function cleanCardConfig(c){if(!c||!Object.hasOwn(defaults,c.view||'tasks'))throw Error('Invalid Alltagshub card view');const view=c.view||'tasks',entity=c.entity||defaults[view];if(typeof entity!=='string'||!/^sensor\.[a-z0-9_]+$/.test(entity))throw Error('Choose a sensor entity');return {view,entity,title:typeof c.title==='string'?c.title.slice(0,100):''}}
class AlltagshubOverviewCard extends HTMLElement {
 constructor(){super();this.attachShadow({mode:'open'})}
 setConfig(c){this.config=cleanCardConfig(c);this.render()}
 set hass(h){this._hass=h;this.render()}
 getCardSize(){return 2}
 static getStubConfig(){return {view:'tasks'}}
 render(){if(!this.config)return;const {view,entity,title}=this.config,lang=String(this._hass?.locale?.language||this._hass?.language||'en').startsWith('de')?0:1,st=this._hass?.states?.[entity];const doc=this.ownerDocument;
 const ha=doc.createElement('ha-card'),body=doc.createElement('div'),heading=doc.createElement('div'),value=doc.createElement('strong'),link=doc.createElement('a');ha.header=title||labels[view][lang];body.style.cssText='padding:16px;display:grid;gap:8px';heading.textContent=st?.attributes?.friendly_name||labels[view][lang];value.style.cssText='font-size:30px;font-weight:650';value.textContent=!st||['unknown','unavailable'].includes(st.state)?'—':view==='calendar'?displayDate(st.state):String(st.state);link.href='/haushalt_planer';link.textContent=lang===0?'Alltagshub öffnen':'Open Alltagshub';body.append(heading,value,link);ha.append(body);this.shadowRoot.replaceChildren(ha)}
}
if(!customElements.get('alltagshub-overview-card'))customElements.define('alltagshub-overview-card',AlltagshubOverviewCard);
globalThis.customCards=globalThis.customCards||[];
if(!globalThis.customCards.some(x=>x.type==='alltagshub-overview-card'))globalThis.customCards.push({type:'alltagshub-overview-card',name:'Alltagshub overview',description:'Read-only HA sensor card for tasks, shopping and meal calendar.'});
