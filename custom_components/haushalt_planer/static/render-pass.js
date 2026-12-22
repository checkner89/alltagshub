import {measureViewport} from './mobile-ui.js?v=0.88.1';
import {wallStands,redrawWall} from './wall-ui.js?v=0.88.1';
import {noteRedraw} from './device-ui.js?v=0.88.1';
// Installed last, so it surrounds every other render step. It keeps one redraw cheap:
// sizes are measured once before anything changes, and a standing wall display is drawn on its own.
// Full redraws are timed on this device only, at most once every ten seconds, for the automatic calm mode.
export function installRenderPass(Panel,locale){
 const render=Panel.prototype.render;
 let timed=0;
 Panel.prototype.render=function(...args){
  if(this.renderPass)return render.apply(this,args);
  if(wallStands(this)&&redrawWall(this,locale))return;
  const win=this.ownerDocument?.defaultView,now=()=>win.performance.now();
  const time=this.isConnected&&this.data&&!this.ownerDocument.hidden&&win?.requestAnimationFrame&&win.performance&&(!timed||now()-timed>10000);
  const start=time?now():0;if(time)timed=start||1;
  this.renderPass=this.isConnected&&this.clientWidth>0?{width:this.getBoundingClientRect().width,geometry:measureViewport(this)}:{};
  try{return render.apply(this,args)}
  finally{
   this.renderPass=null;
   if(time)win.requestAnimationFrame(()=>win.setTimeout(()=>{if(this.isConnected&&!this.ownerDocument.hidden)noteRedraw(this,now()-start)}));
  }
 };
}
