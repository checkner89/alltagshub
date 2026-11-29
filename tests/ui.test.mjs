import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
class FakeElement {
  attachShadow(){this.shadowRoot={innerHTML:'',addEventListener(){},querySelector(){return null},querySelectorAll(){return []}}}
  setAttribute(){} removeAttribute(){}
}
const data={today:'2026-11-29',week:'2026-11-23',calendar_week:'2026-11-23',calendar_mode:'current',calendar_rows:[],rows:[],overdue:[],people:[],tasks:[{id:'t',name:'Staubsaugen <test>',description:'Beschreibung',planned:false}],next_rows:[],revision:1,preferences:{planned_time:true,actual_time:true,guide_done:true},protected:false,settings_unlocked:true};
for(const lang of ['de','en']){
  const src=readFileSync(new URL('../custom_components/haushalt_planer/static/panel_'+lang+'.js',import.meta.url),'utf8');
  const Panel=new Function('HTMLElement',src.replace('export {HaushaltPanel};','return HaushaltPanel;'))(FakeElement);
  const make=()=>{const p=new Panel();p._hass={user:{is_admin:true},states:{},services:{notify:{}}};p.data=structuredClone(data);return p};
  test(lang+' Alltagshub brand and palette',()=>{const p=make();p.render();assert.ok(p.shadowRoot.innerHTML.includes('<h1>Alltagshub</h1>'));assert.ok(p.shadowRoot.innerHTML.includes('--accent:#115e55'));assert.ok(p.shadowRoot.innerHTML.includes('--accent:#91d8bc'));});
  test(lang+' demo isolated',async()=>{const p=make();p.openSettings('edit-general');const before=JSON.stringify(p.data),draft=JSON.stringify(p.draft);p.startDemo();assert.ok(p.demoActive);assert.ok(p.demoView().includes(lang==='de'?'Demo-Modus':'Demo mode'));await assert.rejects(p.request('change',{}));p.demoClick('demo-next');assert.equal(p.demoWeek,1);p.change({target:{dataset:{demoToggle:'1:0-0'},checked:true}});assert.ok(p.demoDone.includes('1:0-0'));p.endDemo();assert.equal(JSON.stringify(p.data),before);assert.equal(JSON.stringify(p.draft),draft);});
  test(lang+' templates search and adoption',()=>{const p=make();p.openSettings('edit-tasks');p.templateQuery='hund';assert.ok(p.templateMatches().some(t=>t.id==='3-1'));p.templateQuery='rasen';assert.ok(p.templateMatches().some(t=>t.id==='4-0'));p.templateSelected='3-1';assert.equal(p.addTemplate(),true);assert.equal(p.draft.tasks.at(-1).planned,false);assert.ok(p.draft.tasks.at(-1).description);p.templateSelected='3-1';assert.equal(p.addTemplate(),false);assert.equal(p.data.tasks.length,1);});
  test(lang+' ISO weeks',()=>{const p=make();for(const [date,week] of [['2020-12-28',53],['2021-01-04',1],['2021-01-11',2],['2026-12-28',53],['2027-01-04',1]])assert.equal(p.weekNumber(date),week)});
  test(lang+' task data unchanged and escaped',()=>{const p=make();p.tab='catalog';p.render();assert.ok(p.shadowRoot.innerHTML.includes('Staubsaugen &lt;test&gt;'));assert.ok(p.shadowRoot.innerHTML.includes(lang==='de'?'Nicht eingeplant':'Not scheduled'))});
  test(lang+' calendar navigation',()=>{const p=make();p.load=()=>{};p.click({target:{closest(){return {dataset:{action:'week-next'}}}}});assert.equal(p.weekStart,'2026-11-30')});
  test(lang+' stale draft preserved',async()=>{const p=make();p.tab='settings';p.draft=p.makeDraft(p.data);p.request=async()=>{throw new Error('Plan wurde geändert. Bitte neu laden.')};await p.mutate({action:'configure'});assert.equal(p.conflict,true);assert.equal(p.draft.revision,1);assert.ok(p.shadowRoot.innerHTML.includes('data-action="reload-draft"'))});
  test(lang+' protected settings',()=>{const p=make();p.data.protected=true;p.data.settings_unlocked=false;p.openSettings('edit-general');assert.equal(p.tab,'locked');assert.ok(p.shadowRoot.innerHTML.includes('data-unlock-password'));});
  test(lang+' reset button and preferences',()=>{const p=make();p.openSettings('edit-general');assert.ok(p.shadowRoot.innerHTML.includes('data-action="reset-data"'));assert.ok(p.shadowRoot.innerHTML.includes('data-pref="planned_time"'));assert.ok(p.shadowRoot.innerHTML.includes('data-pref="actual_time"'));});
  test(lang+' explicit reload',async()=>{const p=make();p.tab='settings';p.conflict=true;p.draft={people:[],tasks:[],revision:1};p.request=async()=>({...data,revision:2});await p.reloadDraft();assert.equal(p.draft.revision,2);assert.equal(p.conflict,false)});
}
