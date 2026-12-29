// Loading the page again shows the same page, week and place as before. Opening Alltagshub anew always begins on the start page.
const KEY='alltagshub:return:v1',AGE=30*60*1000,DAY=/^\d{4}-\d{2}-\d{2}$/;
// Only pages of the household without a PIN. Settings, private areas, the wall display and open forms are never brought back.
const PAGES=['week','my-tasks','catalog','projects','meals','recipes','shopping','pantry','maintenance'];
const day=v=>typeof v==='string'&&DAY.test(v)?v:null;
const reloaded=view=>view?.performance?.getEntriesByType?.('navigation')?.[0]?.type==='reload';
function keep(p,view){
 try{
  if(!p.isConnected||!p.data||p.data.access?.restricted||p.accessGate||p.demoActive||p.wallMode||!PAGES.includes(p.tab)||!p.hass?.user?.id){view.sessionStorage.removeItem(KEY);return}
  view.sessionStorage.setItem(KEY,JSON.stringify({user:p.hass.user.id,tab:p.tab,meals:p.mealWeek,week:p.weekStart,day:p.selectedDay,top:view.scrollY||0,main:p.shadowRoot?.querySelector('main')?.scrollTop||0,at:Date.now()}));
 }catch{}
}
function read(p,view){
 try{
  const raw=JSON.parse(view.sessionStorage.getItem(KEY)||'null');view.sessionStorage.removeItem(KEY);
  if(!raw||!reloaded(view)||raw.user!==p.hass?.user?.id||!PAGES.includes(raw.tab)||!(Math.abs(Date.now()-raw.at)<AGE))return null;
  return raw;
 }catch{return null}
}
export function installPageReturn(Panel){
 const load=Panel.prototype.loadNow,on=Panel.prototype.connectedCallback,off=Panel.prototype.disconnectedCallback;
 Panel.prototype.connectedCallback=function(...args){
  const view=this.ownerDocument.defaultView;off&&this.returnStop?.();
  const save=()=>keep(this,view),hidden=()=>{if(this.ownerDocument.hidden)save()};
  view.addEventListener('pagehide',save);this.ownerDocument.addEventListener('visibilitychange',hidden);
  this.returnStop=()=>{view.removeEventListener('pagehide',save);this.ownerDocument.removeEventListener('visibilitychange',hidden)};
  return on?.apply(this,args);
 };
 Panel.prototype.disconnectedCallback=function(...args){this.returnStop?.();this.returnStop=null;return off?.apply(this,args)};
 Panel.prototype.loadNow=async function(...args){
  let back=null;
  if(!this.data&&!this.returnAsked&&this.tab==='dashboard'){
   this.returnAsked=true;back=read(this,this.ownerDocument.defaultView);
   if(back){this.tab=back.tab;this.mealWeek=day(back.meals);this.weekStart=day(back.week);this.selectedDay=day(back.day)}
  }
  const result=await load.apply(this,args);
  if(back&&this.data&&this.tab===back.tab){
   const view=this.ownerDocument.defaultView,main=()=>this.shadowRoot?.querySelector('main');
   view.requestAnimationFrame(()=>{if(this.tab!==back.tab||view.scrollY)return;if(back.top>0)view.scrollTo({top:back.top,behavior:'instant'});if(back.main>0&&main())main().scrollTop=back.main});
  }
  return result;
 };
}
