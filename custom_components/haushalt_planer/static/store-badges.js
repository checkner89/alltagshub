// Original text badges for supermarkets. They use a store's name and a matching colour,
// not the trademarked logo artwork, so nothing external is loaded or redistributed.
// A household can put a picture of its own in the badge, see store-pictures.js.
const PALETTE={
 'aldi nord':['ALDI','#00205b','#ffffff','Nord'],'aldi süd':['ALDI','#00205b','#ffffff','Süd'],'alnatura':['Alnatura','#f7ecd9','#7a3e0c'],
 'bio company':['Bio Co.','#3f6b1a','#ffffff'],'budni':['budni','#0a4da2','#ffffff'],'denns biomarkt':['denns','#2f6f1d','#ffffff'],
 'dm':['dm','#ffffff','#002878'],'edeka':['EDEKA','#ffe000','#0b3b8c'],'e center':['E center','#ffe000','#0b3b8c'],'famila':['famila','#c8102e','#ffffff'],
 'globus':['Globus','#006b3f','#ffffff'],'hit':['HIT','#c4001a','#ffffff'],'kaufland':['Kaufland','#c4000f','#ffffff'],'lidl':['Lidl','#0050aa','#fff000'],
 'marktkauf':['Marktkauf','#b3001b','#ffffff'],'müller':['Müller','#b33f0a','#ffffff'],'netto':['Netto','#ffd400','#1a1a1a'],
 'netto marken-discount':['Netto','#ffe500','#b3000d','Marken'],'norma':['Norma','#b8001c','#ffffff'],'penny':['Penny','#c21010','#ffffff'],
 'rewe':['REWE','#c1061c','#ffffff'],'rossmann':['Rossmann','#b8002a','#ffffff'],'tegut…':['tegut','#a8380f','#ffffff'],'trinkgut':['trinkgut','#00549f','#ffffff'],
 'v-markt':['V-Markt','#005ca9','#ffffff']
};
const OWN=['#35605a','#5b4a8a','#7a4a2b','#2f5d86','#7a3558','#4c6126'];
const key=name=>String(name||'').trim().toLowerCase();
export const storeKey=key;
const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const STORE_BADGES=PALETTE;
export const OWN_STORE_COLOURS=OWN;
export function storeBadge(name){
 const known=PALETTE[key(name)];
 if(known)return {label:known[0],background:known[1],color:known[2],detail:known[3]||''};
 const text=String(name||'').trim();
 if(!text)return null;
 let hash=0;for(const ch of text.toLowerCase())hash=(hash*31+ch.codePointAt(0))>>>0;
 const words=text.split(/\s+/),initials=words.length>1?words.slice(0,2).map(w=>[...w][0]).join(''):[...text].slice(0,2).join('');
 return {label:initials.toUpperCase(),background:OWN[hash%OWN.length],color:'#ffffff',detail:''};
}
// Decorative: the full store name always stands next to the badge as text.
const shelves=new WeakMap();
// The pictures belong to one account in one household. Another one starts with an empty shelf.
export function pictureShelf(p){
 const scope=p?.platformClient?.requestScope?.()??'';let shelf=shelves.get(p);
 if(!shelf||shelf.scope!==scope){shelf={scope,items:new Map(),waiting:'',retry:0};shelves.set(p,shelf)}
 return shelf;
}
export function storePicture(p,name){
 const id=key(name),tag=p?.data?.store_pictures?.[id];if(!tag)return '';
 const item=pictureShelf(p).items.get(id);return item?.tag===tag?item.image:'';
}
export function storeBadgeHTML(name,p=null){
 const badge=storeBadge(name),image=p?storePicture(p,name):'';
 if(image)return '<span class="store-badge store-badge-picture" aria-hidden="true" translate="no" data-store="'+escape(name)+'"><img alt="" src="data:image/png;base64,'+image+'"></span>';
 if(!badge)return '<span class="store-badge store-badge-none" aria-hidden="true" translate="no"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 9h14l-1 11H6zM9 9V7a3 3 0 0 1 6 0v2"/></svg></span>';
 return '<span class="store-badge" aria-hidden="true" translate="no" data-store="'+escape(name)+'" data-long="'+(badge.label.length>5)+'" style="background:'+badge.background+';color:'+badge.color+'"><b>'+escape(badge.label)+'</b>'+(badge.detail?'<i>'+escape(badge.detail)+'</i>':'')+'</span>';
}
// Bottom sheet that replaces the tiny select: one tap on a store moves the item.
export function chooseStore(p,{title,current,used,all,none,labels}){
 return new Promise(resolve=>{
  const doc=p.ownerDocument,dialog=doc.createElement('dialog');
  if(typeof dialog.showModal!=='function'){resolve(null);return}
  const head=doc.createElement('div'),heading=doc.createElement('h2'),close=doc.createElement('button');
  dialog.className='store-sheet';dialog.setAttribute('aria-labelledby','store-sheet-title');
  head.className='store-sheet-head';heading.id='store-sheet-title';heading.textContent=title;
  close.type='button';close.className='store-sheet-close';close.setAttribute('aria-label',labels.close);
  close.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="m6 6 12 12M18 6 6 18"/></svg>';
  head.append(heading,close);dialog.append(head);
  let answer=null;
  const group=(label,names)=>{
   if(!names.length)return;
   const h=doc.createElement('h3');h.textContent=label;
   const grid=doc.createElement('div');grid.className='store-sheet-grid';
   for(const name of names){
    const b=doc.createElement('button');b.type='button';b.className='store-choice';b.dataset.marketChoice=name;
    b.innerHTML=storeBadgeHTML(name,p)+'<span>'+escape(name||none)+'</span>';
    const same=key(name)===key(current);b.setAttribute('aria-pressed',String(same));
    b.onclick=ev=>{ev.stopPropagation();answer=name;dialog.close()};grid.append(b);
   }
   dialog.append(h,grid);
  };
  if(none)group(labels.used,[...used,'']);group(labels.more,all.filter(n=>!used.some(u=>key(u)===key(n))));
  close.onclick=ev=>{ev.stopPropagation();dialog.close()};
  dialog.addEventListener('click',ev=>{ev.stopPropagation();if(ev.target===dialog)dialog.close()});
  dialog.addEventListener('close',()=>{dialog.remove();resolve(answer)});
  p.shadowRoot.append(dialog);dialog.showModal();
 });
}
