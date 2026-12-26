// The wall display knows whether somebody moves in front of it and who is home. Rules only, wall-ui.js draws.
const UNSURE=new Set(['unknown','unavailable','',undefined,null]);
/** Only somebody who is surely out counts as away. A phone without a signal hides nothing. */
export function isAway(p,entity){const s=p.hass?.states?.[entity]?.state;return typeof entity==='string'&&entity.startsWith('person.')&&!UNSURE.has(s)&&s!=='home'}
/** A card with a rule appears as soon as one of its people may be home. */
export const cardFits=(p,o,id)=>{const who=o.home_cards?.[id];return !who?.length||who.some(x=>!isAway(p,x))};
/** Leaves out who is away. If that is everybody, all stay, so that the display is never empty for no reason. */
export function homePeople(p,o,people){if(!o.home_only)return people;const here=people.filter(x=>!isAway(p,x.entity));return here.length?here:people}
/** Changes when somebody comes or goes who matters for this display. */
export function presenceKey(p,o){
 const who=new Set(Object.values(o.home_cards||{}).flat());if(o.home_only)for(const x of p.data?.people||[])if(x.entity)who.add(x.entity);
 return [...who].sort().map(x=>x+':'+Number(isAway(p,x))).join();
}
const sensors=(p,o)=>(o.motion||[]).map(id=>p.hass?.states?.[id]?.state);
export const moving=(p,o)=>sensors(p,o).includes('on');
/** Without one working sensor the display stays on. */
export const sensing=(p,o)=>sensors(p,o).some(x=>x==='on'||x==='off');
// One slow round over 24 steps, never further than four pixels. Every pixel changes, nobody notices.
const STEP=120000;
export function drift(now){const a=Math.floor(now/STEP)%24*Math.PI/12;return [Math.round(Math.cos(a)*4),Math.round(Math.sin(a)*4)]}
const ROUND=['top-left','top-center','top-right','center-right','center','bottom-right','bottom-center','bottom-left','center-left'];
/** The clock on the screensaver moves to the next place. It begins where the household put it. */
export function saverPlace(start,now,since){const i=Math.max(0,ROUND.indexOf(start));return ROUND[(i+Math.max(0,Math.floor((now-since)/STEP)))%ROUND.length]}
