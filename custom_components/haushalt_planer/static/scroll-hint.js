// Areas that can be moved sideways say so: the edge with more behind it fades out.
// Measured by the browser when it lays out the page anyway, so a redraw does not wait for it.
const AREAS=':is(main,dialog,.wall) :is(.tt-scroll,.segmented,[role=tablist],.look-people,.my-task-filters,.hp-tabs,.wall-cal-people)';
const watching=new WeakMap();
/** Which edges hide something. A few pixels are only rounding. */
export function hiddenEdges({scrollLeft,scrollWidth,clientWidth}){const at=Math.abs(scrollLeft),room=scrollWidth-clientWidth;return room<=6?'':(at>3?'start':'')+(at<room-3?'end':'')}
function mark(n){const edges=hiddenEdges(n);if((n.dataset.moreSideways||'')!==edges){if(edges)n.dataset.moreSideways=edges;else delete n.dataset.moreSideways}}
export function scrollHints(p){
 const root=p.shadowRoot,Watch=p.ownerDocument?.defaultView?.ResizeObserver;watching.get(p)?.disconnect();if(!root||!Watch)return;
 const areas=root.querySelectorAll(AREAS);if(!areas.length){watching.delete(p);return}
 const seen=new Watch(all=>{for(const x of all){const n=x.target.matches(AREAS)?x.target:x.target.parentElement;if(n)mark(n)}});watching.set(p,seen);
 for(const n of areas){seen.observe(n);if(n.firstElementChild)seen.observe(n.firstElementChild);n.addEventListener('scroll',()=>mark(n),{passive:true})}
}
