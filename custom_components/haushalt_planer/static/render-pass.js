import {setCurrency,currencyFor} from './money.js?v=0.90.0';
import {setUnits,unitsFor} from './units.js?v=0.90.0';
import {measureViewport} from './mobile-ui.js?v=0.90.0';
import {wallStands,redrawWall} from './wall-ui.js?v=0.90.0';
import {noteRedraw} from './device-ui.js?v=0.90.0';
// Installed last, so it surrounds every other render step. It keeps one redraw cheap:
// sizes are measured once before anything changes, and a standing wall display is drawn on its own.
// Full redraws are timed on this device only, at most once every ten seconds, for the automatic calm mode.
export function installRenderPass(Panel,locale){
 const render=Panel.prototype.render;
 let timed=0;
 Panel.prototype.render=function(...args){
  if(this.renderPass)return render.apply(this,args);
  setUnits(unitsFor(this.data?.preferences?.units,this.hass?.config));
  setCurrency(currencyFor(this.data?.preferences?.currency,this.hass?.config?.currency));
  if(wallStands(this)&&redrawWall(this,locale))return;
  const win=this.ownerDocument?.defaultView,now=()=>win.performance.now();
  const time=this.isConnected&&this.data&&!this.ownerDocument.hidden&&win?.requestAnimationFrame&&win.performance&&(!timed||now()-timed>10000);
  const start=time?now():0;if(time)timed=start||1;
  // Before the very first page there is no design yet and the empty element has no size of its own.
  const bare=this.isConnected&&!this.clientWidth&&!this.shadowRoot?.firstElementChild&&!this.style.display;
  if(bare)this.style.display='block';
  this.renderPass=this.isConnected&&this.clientWidth>0?{width:this.getBoundingClientRect().width,geometry:measureViewport(this)}:{};
  if(bare)this.style.display='';
  try{return render.apply(this,args)}
  finally{
   this.renderPass=null;
   if(time)win.requestAnimationFrame(()=>win.setTimeout(()=>{if(this.isConnected&&!this.ownerDocument.hidden)noteRedraw(this,now()-start)}));
  }
 };
}
