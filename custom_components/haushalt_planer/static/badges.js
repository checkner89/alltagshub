// The badges of the progress hub, drawn like small enamel pins. Nothing is loaded from anywhere.
// The shape says where a badge comes from, the colour how rare it is, the picture what it is for.
// Titles stay with the caller: a badge is always shown next to its name, so the picture itself is decorative.
const point=(r,deg,c=48)=>{const a=(deg-90)*Math.PI/180;return [c+r*Math.cos(a),c+r*Math.sin(a)]},f=n=>Number(n.toFixed(1));
/** A closed shape with rounded corners from a list of points. */
function soft(points,round){
 const out=[];points.forEach((p,i)=>{const a=points.at(i-1),b=points[(i+1)%points.length],cut=q=>{const d=Math.hypot(q[0]-p[0],q[1]-p[1]),k=Math.min(round,d/2)/d;return [f(p[0]+(q[0]-p[0])*k),f(p[1]+(q[1]-p[1])*k)]},s=cut(a),e=cut(b);out.push((i?'L':'M')+s.join(' ')+'Q'+f(p[0])+' '+f(p[1])+' '+e.join(' '))});return out.join('')+'Z';
}
const ring=(n,r,turn=0)=>Array.from({length:n},(_,i)=>point(r,turn+i*360/n));
function cookie(r,n=12){const out=[];for(let i=0;i<n;i++){const a=point(r*.93,i*360/n),b=point(r*1.1,(i+.5)*360/n),c=point(r*.93,(i+1)*360/n);out.push((i?'':'M'+f(a[0])+' '+f(a[1]))+'Q'+f(b[0])+' '+f(b[1])+' '+f(c[0])+' '+f(c[1]))}return out.join('')+'Z'}
const disc=r=>'M48 '+f(48-r)+'a'+r+' '+r+' 0 1 1 0 '+2*r+'a'+r+' '+r+' 0 1 1 0 -'+2*r+'Z';
const house=k=>soft([[48,48-40*k],[48+36*k,48-13*k],[48+36*k,48+36*k],[48-36*k,48+36*k],[48-36*k,48-13*k]],13*k);
const crate=k=>soft([[48-35*k,48-35*k],[48+35*k,48-35*k],[48+35*k,48+35*k],[48-35*k,48+35*k]],20*k);
const SHAPES={tasks:k=>cookie(40*k),family:k=>soft(ring(6,43*k),12*k),home:house,kitchen:k=>disc(40*k),stock:crate,mission:k=>soft(ring(8,42*k,22.5),9*k)};
// Common, uncommon, rare, epic, legendary: rim, enamel, shine, second tone in the picture.
const TONES=[['#8a5a3c','#b97a54','#cf9672','#f3cfae'],['#0b423c','#17695f','#2f857a','#a9dccb'],['#1f4470','#2f6299','#4d80b8','#b5d4f2'],['#4f2a5e','#74408a','#905ba6','#e2c1ee'],['#8a5a0a','#c98a14','#e3aa3c','#5f3d05']];

// ---- pictures on a field of 40 by 40. c is the light enamel, a the second tone, d the rim colour ------------------
const p=(d,fill)=>'<path fill="'+fill+'" d="'+d+'"/>',line=(d,stroke,w=2.6)=>'<path fill="none" stroke="'+stroke+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round" d="'+d+'"/>',dot=(x,y,r,fill)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'"/>',box=(x,y,w,h,r,fill)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+fill+'"/>';
const spark=(x,y,r,fill)=>p('M'+x+' '+(y-r)+'q'+r*.22+' '+r*.78+' '+r+' '+r+'q-'+r*.78+' '+r*.22+' -'+r+' '+r+'q-'+r*.22+' -'+r*.78+' -'+r+' -'+r+'q'+r*.78+' -'+r*.22+' '+r+' -'+r+'z',fill);
const jar=(x,y,w,h,c,a,d)=>box(x+w*.12,y,w*.76,h*.16,1,d)+box(x,y+h*.2,w,h*.8,w*.22,c)+p('M'+x+' '+(y+h*.58)+'h'+w+'v'+h*.2+'q0 '+h*.22+' -'+w*.22+' '+h*.22+'h-'+w*.56+'q-'+w*.22+' 0 -'+w*.22+' -'+h*.22+'z',a);
const board=(x,y,c,a,d)=>box(x,y,22,28,3.5,c)+box(x+6,y-3,10,6,2.5,d)+line('M'+(x+10.5)+' '+(y+10)+'h7M'+(x+10.5)+' '+(y+16)+'h7M'+(x+10.5)+' '+(y+22)+'h5',d,2)+dot(x+5.6,y+10,1.7,a)+dot(x+5.6,y+16,1.7,a)+dot(x+5.6,y+22,1.7,a);
const ART={
 full_week:(c,a,d)=>box(5,8,30,27,5,c)+p('M5 16v-3a5 5 0 0 1 5-5h20a5 5 0 0 1 5 5v3z',a)+line('M13 4.500v6M27 4.500v6',c,3)+[[11,21],[17,21],[23,21],[29,21],[11,28],[17,28]].map(([x,y])=>dot(x,y,2,d)).join('')+spark(26,28,5.500,d),
 routine:(c,a)=>line('M32 15A13.500 13.500 0 0 0 8 14M8 25a13.500 13.500 0 0 0 24 1',c,4)+p('M33.500 6.500v10.500h-10.500z',c)+p('M6.500 33.500v-10.500h10.500z',c)+dot(20,20,4.500,a),
 morning:(c,a,d)=>p('M9 27a11 11 0 0 1 22 0z',c)+line('M20 6v5M7.500 12.500l3.500 3.500M32.500 12.500l-3.500 3.500M3.500 24h2M34.500 24h2',c,2.8)+line('M4 31.500h32M10 36.500h20',a,2.8),
 evening:(c,a)=>p('M27.500 28.500A14.500 14.500 0 0 1 16 5.500a15 15 0 1 0 18.500 19.500a14.500 14.500 0 0 1-7 3.500z',c)+spark(28,12,6.500,a)+spark(35,21,3.200,c),
 cover:(c,a)=>p('M3.500 20.500C4.500 11 11.500 5.500 20 5.500S35.500 11 36.500 20.500c-2.500-2.600-7-2.600-9.200 0-2-2.600-5.300-3-7.300-3s-5.300.4-7.300 3c-2.200-2.600-6.700-2.600-9.200 0z',c)+p('M12.700 20.500C13 13.500 16 8 20 5.500c4 2.500 7 8 7.300 15-2-2.600-5.300-3-7.300-3s-5.300.4-7.300 3z',a)+line('M20 3v2.500M20 18v13.500a3.800 3.800 0 0 0 7.600 0',c,2.8),
 room:(c,a,d)=>line('M28.500 4 17.500 20',c,3.4)+p('M11.500 17.500l12.500 7.500-3 5.500-12.700-7.600z',a)+p('M7.800 23.500 20.500 31c-1.500 3-4 5.200-7 6-1.700-.4-3-1.200-4.200-2.200l1.500-3-3.600 1.500c-1.400-1.200-2.500-2.600-3.200-4.300 1.200-1.800 2.400-3.800 3.800-5.500z',c)+spark(31,24,5.500,c)+spark(26,34,3,a),
 project:(c,a,d)=>p('M5.500 30 25 10.500l4.500 4.500L10 34.500 4 36z',c)+p('M25 10.500l3-3a3.200 3.200 0 0 1 4.500 4.500l-3 3z',a)+p('M12 4.500 4.500 12 28 35.500 35.500 28z',c)+line('M11.500 12.500l3-3M16.500 17.500l3-3M21.500 22.500l3-3M26.500 27.500l3-3',d,2)+line('M10 29.500 14.500 25',d,1.600),
 personal_goal:(c,a,d)=>dot(18,22,15,c)+dot(18,22,10,d)+dot(18,22,5.500,c)+line('M18 22 33 7',a,3)+p('M29.500 10.500l.5-5 5-4 .5 4 4 .5-4 5z',a),
 team_goal:(c,a,d)=>p('M2 35 14 13.500l6 9 3.500-5L38 35z',c)+p('M14 13.500l4.500 7-2.500 1.500-2-2-2 2.500-2.500-2z',d)+line('M23.500 17.500V4.500',a,2.6)+p('M23.500 4h11l-3 4 3 4h-11z',a),
 mission:(c,a,d)=>p('M20 2.500c6 4.500 8.500 11 7.500 20.500h-15C11.500 13.500 14 7 20 2.500z',c)+dot(20,14,3.600,d)+p('M12.500 17 6 25v6l7-4zM27.500 17l6.500 8v6l-7-4z',a)+p('M16 25.500h8c0 5-1.500 8-4 11.500-2.500-3.500-4-6.500-4-11.500z',a),
 shopping_list:(c,a,d)=>p('M7 13h26l2.500 20a3.500 3.500 0 0 1-3.500 4H8a3.500 3.500 0 0 1-3.500-4z',c)+line('M13.500 17v-6.500a6.500 6.500 0 0 1 13 0V17',a,3)+line('M13.500 26.500l4.500 4.500 8.500-9',d,3.2),
 shopping_routine:(c,a,d)=>line('M3 6h4.500L12 25.500h19',c,3)+p('M9 10h27l-3.500 12.500a2 2 0 0 1-2 1.500H12z',c)+line('M17 12.500l1.500 9M24 12.500v9M31 12.500l-1.500 9',d,1.700)+dot(15,32.500,3.300,a)+dot(28.500,32.500,3.300,a),
 cook:(c,a,d)=>p('M6 17h28v12.500a6 6 0 0 1-6 6H12a6 6 0 0 1-6-6z',c)+line('M3 21h3M34 21h3',c,3.400)+box(4.500,12.500,31,5,2.500,a)+line('M14 8.500c-2-2 2-3.200 0-5.500M20 8.500c-2-2 2-3.200 0-5.500M26 8.500c-2-2 2-3.200 0-5.500',c,2.200),
 variety:(c,a,d)=>p('M3.500 19.500h33C36.500 29 30 35 20 35S3.500 29 3.500 19.500z',c)+dot(12,15.500,5.500,a)+dot(27.500,15,4.700,c)+p('M18 19c-1.500-7 1.500-12 7-14 1 5.500-1 11-4.500 14z',a)+p('M5 23.500h30l-.8 3H5.800z',d),
 cooking_routine:(c,a,d)=>p('M9 21.500A7.500 7.500 0 0 1 11 7a9.500 9.500 0 0 1 18 0 7.500 7.500 0 0 1 2 14.500V29H9z',c)+box(9,30.500,22,5.500,2,a)+line('M15 18v6M20 16.500V24M25 18v6',d,1.900),
 menu:(c,a,d)=>box(5,7,30,29,5,c)+p('M5 15v-3a5 5 0 0 1 5-5h20a5 5 0 0 1 5 5v3z',a)+line('M14 19v4a2.500 2.500 0 0 0 5 0v-4M16.500 19v13M26.500 32v-6.500c-2.500-1.500-2.500-5 0-6.500z',d,2),
 menus:(c,a,d)=>p('M20 10.500C16 7 10 6.500 3.500 7.500v24C10 30.500 16 31 20 34.500z',c)+p('M20 10.500C24 7 30 6.500 36.500 7.500v24C30 30.500 24 31 20 34.500z',a)+line('M8 14c3-.3 5.500 0 8 1.200M8 19.500c3-.3 5.500 0 8 1.200',d,1.900)+line('M28 14v3a2 2 0 0 0 4 0v-3M30 14v11',d,1.700),
 leftover_plan:(c,a,d)=>box(4,11,32,6,3,a)+p('M6 18.500h28l-2 13a4 4 0 0 1-4 3.500H12a4 4 0 0 1-4-3.500z',c)+dot(20,26.500,5.500,d)+line('M20 23.700v3l2 1.300',c,1.700)+line('M16 7h8',c,2.600),
 leftover_use:(c,a,d)=>box(4,16,32,5.500,2.700,a)+p('M6 23h28l-1.700 10a4 4 0 0 1-4 3.500H11.700a4 4 0 0 1-4-3.500z',c)+p('M20 14.500C11.500 13.500 10 8 11 2.500c5.500.5 9 4 9 12zM20 14.500c0-5.500 3-8.500 8.500-8.500 0 5-2.500 8.500-8.500 8.500z',c),
 pantry:(c,a,d)=>jar(9,4,22,32,c,a,d)+box(14,17,12,7,2,d),
 pantry_week:(c,a,d)=>jar(4,6,9.500,12,c,a,d)+jar(15.300,6,9.500,12,a,c,d)+jar(26.500,6,9.500,12,c,a,d)+box(2.500,18.500,35,2.800,1.400,c)+jar(9.500,24,9.500,10,a,c,d)+jar(21,24,9.500,10,c,a,d)+box(2.500,34.500,35,2.800,1.400,c),
 inventory:(c,a,d)=>board(9,7,c,a,d),
 inventory_routine:(c,a,d)=>'<g transform="rotate(-9 14 34)">'+box(5,9,21,26,3.500,a)+'</g>'+board(12,7,c,a,d)+dot(32.500,32,6.200,d)+line('M29.700 32l2 2 3.600-4',c,2.200),
 maintenance:(c,a,d)=>p('M31.500 4.700 26.500 9.800l.8 3 3 .8 5-5c1.700 5-.2 9.700-4.200 11.700-2.400 1.200-4.800 1.200-7 .4L11.500 33.300a3.900 3.900 0 0 1-5.600-5.500L18.700 15.600c-.9-2.300-.8-4.700.4-7 2-4 7.300-5.600 12.400-3.900z',c)+dot(8.700,30.500,1.700,d)+p('M8 7.500l4 .8 5.500 6.200-3 3-6.200-5.500z',a)+line('M25.500 24.500l6.500 7',a,5.500),
 projects:(c,a,d)=>box(5,5,24,11,3,c)+line('M29 10.500h5.500v9H20v5',a,2.800)+box(16.800,24,6.400,13,2.500,c)+p('M8 16h5v5a2.500 2.500 0 0 1-5 0z',c)+line('M9.500 9h13',d,1.900),
 rooms:(c,a,d)=>p('M20 4 3.500 18l2.500 3 14-12 14 12 2.500-3z',a)+p('M8 21.300 20 11l12 10.300V34a2.500 2.500 0 0 1-2.500 2.500h-19A2.500 2.500 0 0 1 8 34z',c)+spark(20,25,8,d),
 team_goals:(c,a,d)=>dot(9.500,14,4.500,a)+dot(30.500,14,4.500,a)+p('M2.500 31c0-7 3-10.500 7-10.500s7 3.500 7 10.500zM23.500 31c0-7 3-10.500 7-10.500s7 3.500 7 10.500z',a)+dot(20,11,5.500,c)+p('M10.500 35.500c0-10 4-16.500 9.500-16.500s9.500 6.500 9.500 16.500z',c)+p('M20 32c-3.500-2.200-4.700-3.700-4.700-5.300a2.400 2.400 0 0 1 4.700-.8 2.400 2.400 0 0 1 4.700.8c0 1.600-1.200 3.100-4.700 5.300z',d)
};
const KITCHEN=['cook','variety','cooking_routine','menu','menus','leftover_plan','leftover_use'],STOCK=['shopping_list','shopping_routine','pantry','pantry_week','inventory','inventory_routine'];
const RARE={tasks_1:0,tasks_5:0,tasks_10:1,tasks_50:1,tasks_100:2,tasks_250:3,tasks_500:3,tasks_1000:4,full_week:2,routine:2,morning:1,evening:1,cover:1,room:1,project:2,personal_goal:1,team_goal:2,mission:2,shopping_list:0,shopping_routine:1,cook:0,variety:1,cooking_routine:2,menu:1,menus:3,leftover_plan:0,leftover_use:1,pantry:0,pantry_week:2,inventory:1,inventory_routine:3,maintenance:1,projects:2,rooms:1,team_goals:2};
export const TASK_COUNTS=[1,5,10,50,100,250,500,1000];
/** Leaves on both sides of the number. Every milestone adds a pair, so the wreath grows with the person. */
function wreath(step,c){
 let out='';for(let i=0;i<Math.min(7,step);i++)for(const side of [-1,1]){const at=180+side*(16+i*21),[x,y]=point(27.500,at);out+='<path fill="'+c+'" d="M0 -5.600q4 2.600 3 7q-1.200 3-3 4.200q-1.800-1.200-3-4.200q-1-4.400 3-7z" transform="translate('+f(x)+' '+f(y)+') rotate('+f(at+side*62)+')"/>'}
 return out;
}
function taskPicture(count,c,a){
 const step=TASK_COUNTS.indexOf(count),text=String(count),size=[25,25,24,24,20,20,20,17][Math.max(0,step)]||18;
 return wreath(step,a)+(step===7?spark(48,20,5.500,c):'')+'<text x="48" y="'+(step===7?50:49)+'" fill="'+c+'" font-size="'+size+'" font-weight="800" text-anchor="middle" dominant-baseline="central" letter-spacing="-.5">'+text+'</text>'+(step<1?p('M48 74c-.5-5 1.500-8.500 7-9.500.5 5.500-2 8.500-7 9.500zM48 74c.5-4-1-6.500-5.500-7.500-.5 4.500 1.500 6.800 5.500 7.500z',a):'');
}
const shapeOf=(id,category)=>id.startsWith('mission_')?'mission':id.startsWith('tasks_')?'tasks':KITCHEN.includes(id)?'kitchen':STOCK.includes(id)?'stock':['maintenance','projects','rooms','room','project'].includes(id)?'home':['team_goals','team_goal','cover','mission'].includes(id)?'family':SHAPES[category]?category:'tasks';
export const badgeRarity=b=>Number.isInteger(b?.rarity)&&TONES[b.rarity]?b.rarity:RARE[b?.id]??0;
/** One badge as SVG text. Not earned yet: the same pin as a drawing, with how far it is around it. */
export function badgeArt(b){
 const id=String(b?.id||''),earned=!!(b?.unlocked??b?.date),tone=TONES[badgeRarity(b)],shape=SHAPES[shapeOf(id,b?.category)],count=/^tasks_(\d+)$/.exec(id)?.[1],art=ART[id]||ART[id.startsWith('mission_')?'mission':'personal_goal'];
 const share=earned?1:Math.max(0,Math.min(1,(Number(b?.current)||0)/Math.max(1,Number(b?.target)||1)));
 const picture=(c,a,d)=>count?taskPicture(Number(count),c,a):'<g transform="translate(26 26) scale(1.1)">'+art(c,a,d)+'</g>';
 const open='<svg class="hub-badge" data-earned="'+earned+'" data-rarity="'+badgeRarity(b)+'" viewBox="0 0 96 96" aria-hidden="true" focusable="false">';
 if(earned)return open+p(shape(1.08),tone[0])+p(shape(1),tone[1])+line(shape(.89),tone[2],1.800)+picture('#fffaf0',tone[3],tone[0])+'</svg>';
 return open+'<path class="hub-badge-field" d="'+shape(1.04)+'"/><path class="hub-badge-edge" pathLength="100" d="'+shape(1.04)+'"/>'+(share?'<path class="hub-badge-way" pathLength="100" stroke-dasharray="'+f(share*100)+' 100" d="'+shape(1.04)+'"/>':'')+'<g class="hub-badge-ghost">'+picture('currentColor','currentColor','var(--surface)')+'</g></svg>';
}
/** The same badge as an element, for the places that build nodes. */
export function badgeNode(doc,b,cls=''){const box=doc.createElement('span');box.className='hub-badge-box'+(cls?' '+cls:'');box.setAttribute('aria-hidden','true');box.insertAdjacentHTML('afterbegin',badgeArt(b));return box}

const COUNTS=(t,n)=>n+' '+t(n===1?'Aufgabe':'Aufgaben',n===1?'task':'tasks');
/** The name of a badge. Missions carry the title people gave them, so callers that build HTML have to escape it. */
export function badgeTitle(b,t){
 if(b.id.startsWith('mission_'))return String(b.title||'');
 if(b.id.startsWith('tasks_'))return COUNTS(t,Number(b.id.slice(6)));
 return ({full_week:t('Volle Woche','Full week'),routine:t('Im Rhythmus','In rhythm'),morning:t('Guter Morgen','Good morning'),evening:t('Guter Abend','Good evening'),cover:t('Eingesprungen','Stepped in'),room:t('Raum glänzt','Sparkling room'),project:t('Projekt fertig','Project done'),personal_goal:t('Ziel getroffen','On target'),team_goal:t('Gemeinsam am Ziel','There together'),mission:t('Mission geschafft','Mission done'),rooms:t('Alles glänzt','All sparkling'),team_goals:t('Starkes Team','Strong team'),leftover_plan:t('Reste eingeplant','Leftovers planned'),leftover_use:t('Nichts verschwendet','Nothing wasted'),inventory:t('Durchgezählt','All counted'),inventory_routine:t('Alles im Blick','Everything in view'),projects:t('Zuhause verschönert','Home improved'),cooking_routine:t('Küchenprofi','Kitchen pro'),shopping_list:t('Erster Einkauf','First shop'),shopping_routine:t('Einkaufsprofi','Shopping pro'),cook:t('Selbst gekocht','Home cooked'),variety:t('Bunter Teller','Colourful plate'),menu:t('Woche geplant','Week planned'),menus:t('Planungsprofi','Planning pro'),pantry:t('Aus dem Vorrat','From the pantry'),pantry_week:t('Vorrat genutzt','Pantry put to use'),maintenance:t('Gut gepflegt','Well looked after')})[b.id]||'';
}
/** What it takes to get it. Empty where the name already says so. */
export function badgeReason(b,t){
 return ({full_week:t('Eine ganze Woche alle eigenen Aufgaben erledigt','Completed every personal task for a week'),routine:t('Dieselbe Routine in vier Wochen erledigt','Completed the same routine in four weeks'),morning:t('Morgenroutine geschafft','Completed a morning routine'),evening:t('Abendroutine geschafft','Completed an evening routine'),cover:t('Eine Vertretung übernommen','Covered a task'),room:t('Alle Wochenaufgaben eines Raums erledigt','Finished a room’s weekly tasks'),project:t('Ein geplantes Projekt abgeschlossen','Completed a planned project'),personal_goal:t('Mein Wochenziel erreicht','Reached my weekly goal'),team_goal:t('Gemeinsames Wochenziel erreicht','Reached our weekly goal'),mission:t('Gemeinsame Mission geschafft','Finished a shared mission'),rooms:t('Alle gemeinsamen Raumaufgaben erledigt','All shared room tasks completed'),team_goals:t('Gemeinsames Wochenziel erreicht','Shared weekly goal reached'),leftover_plan:t('Reste im Essensplan eingeplant','Planned leftovers in the meal plan'),leftover_use:t('Reste tatsächlich verwendet','Leftovers used'),inventory:t('Vorratsinventur abgeschlossen','Stock review completed'),inventory_routine:t('Vier Vorratsinventuren abgeschlossen','Completed four stock reviews'),projects:t('Haushaltsprojekt abgeschlossen','Household project finished'),cooking_routine:t('Fünf Kochaktivitäten erfasst','Recorded five cooking activities'),shopping_list:t('Erste Einkaufsliste abgeschlossen','First shopping list completed'),shopping_routine:t('An fünf Tagen Einkaufslisten erledigt','Completed shopping lists on five days'),cook:t('Erstes Rezept gekocht','First recipe cooked'),variety:t('Drei Rezepte gekocht','Three recipes cooked'),menu:t('Sieben Tage geplant','Seven days planned'),menus:t('Vier Wochenmenüs','Four weekly menus'),pantry:t('Vorräte verwendet','Pantry stock used'),pantry_week:t('An sieben Tagen Vorräte verwendet','Used pantry stock on seven days'),maintenance:t('Wartung erledigt','Maintenance completed')})[b.id]||'';
}
export const badgeEarned=b=>!!(b.unlocked??b.date);
/** The earned ones first: the latest, and without a date the rarest. */
export const earnedBadges=list=>(list||[]).filter(badgeEarned).sort((a,b)=>String(b.date||'').localeCompare(String(a.date||''))||badgeRarity(b)-badgeRarity(a)||b.target-a.target);
/** What is closest to being reached. Only started ones, and one of the task counts is enough. */
export function nextBadges(list,limit=3){
 const open=(list||[]).filter(b=>!badgeEarned(b)&&b.current>0).sort((a,b)=>b.current/b.target-a.current/a.target);let counted=false;
 return open.filter(b=>{if(!b.id.startsWith('tasks_'))return true;if(counted)return false;return counted=true}).slice(0,limit);
}
