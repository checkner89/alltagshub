// Drawn background scenes for the wall display. They ship with Alltagshub, need no upload and
// no internet, and have a darker version for the dark theme.
const W=1600,H=1000;
const sky=(top,middle,bottom)=>`<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset=".6" stop-color="${middle}"/><stop offset="1" stop-color="${bottom}"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#s)"/>`;
const land=(d,fill)=>`<path d="${d}V${H}H0Z" fill="${fill}"/>`;
const disc=(x,y,r,fill,opacity=1)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" opacity="${opacity}"/>`;
const stars=fill=>[[120,90,3],[260,210,2],[410,70,2],[560,170,3],[700,60,2],[860,220,2],[980,110,3],[1130,60,2],[1390,250,2],[1500,90,3],[330,320,2],[760,330,2],[1060,300,2]].map(([x,y,r])=>disc(x,y,r,fill,.8)).join('');
const cloud=(x,y,s,fill)=>`<g transform="translate(${x} ${y}) scale(${s})" fill="${fill}" opacity=".75"><ellipse cx="0" cy="0" rx="110" ry="30"/><ellipse cx="-30" cy="-24" rx="52" ry="36"/><ellipse cx="38" cy="-18" rx="44" ry="30"/></g>`;
const fir=(x,y,s,fill)=>`<path transform="translate(${x} ${y}) scale(${s})" d="M0-190 42-110H24L64-46H38L84 20H-84L-38-46H-64L-24-110H-42Z" fill="${fill}"/>`;
const firs=(list,fill)=>list.map(([x,y,s])=>fir(x,y,s,fill)).join('');
// Each scene draws itself from a day and a night palette, so both versions share one shape.
const SCENES={
 hills:{name:['Hügel','Hills'],day:['#9cc4d8','#dfe9e2','#cfe0cf','#fff3cf','#a9c4a4','#86a986','#5f8164'],night:['#101d2b','#1f3540','#2b4744','#f1ead0','#27443f','#1d3834','#142a27'],
  draw:([a,b,c,sun,x,y,z],dark)=>sky(a,b,c)+(dark?stars('#fff'):cloud(360,210,1,'#fff')+cloud(1010,150,.7,'#fff'))+disc(1270,230,dark?54:74,sun,.95)+land('M0 640Q300 500 640 610T1240 570T1600 610',x)+land('M0 750Q420 560 900 730T1600 660',y)+land('M0 860Q360 760 760 850T1600 800',z)},
 mountains:{name:['Berge','Mountains'],day:['#a8c8e0','#dbe7ee','#eef1ec','#fff4d6','#a9bccb','#7f99ad','#5d7a72'],night:['#0f1828','#1d2c42','#2a3d50','#eef0e2','#2b3d54','#213145','#172a2c'],
  draw:([a,b,c,sun,x,y,z],dark)=>sky(a,b,c)+(dark?stars('#fff'):cloud(300,200,.9,'#fff'))+disc(1180,210,dark?50:70,sun,.95)+land('M0 620 210 400 380 540 620 280 860 560 1040 420 1260 600 1430 460 1600 580',x)+`<path d="M620 280 700 372 652 356 616 396 574 352 540 366ZM210 400 262 446 214 440 176 460 162 450Z" fill="${dark?'#8fa3b8':'#fff'}" opacity=".85"/>`+land('M0 760 260 600 520 730 800 560 1100 740 1340 610 1600 740',y)+land('M0 870Q400 790 800 860T1600 830',z)},
 sea:{name:['Meer','Sea'],day:['#a6d3e4','#d8edf0','#fbf0d8','#fff2c2','#6fb3c4','#5a9fb4','#ecd9b0'],night:['#0c1a2c','#17304a','#24465c','#f3ecd2','#1d4257','#173548','#2f3540'],
  draw:([a,b,c,sun,x,y,z],dark)=>sky(a,b,c)+(dark?stars('#fff'):cloud(420,180,1,'#fff')+cloud(1240,260,.7,'#fff'))+disc(960,360,dark?56:84,sun,.95)+land('M0 560H1600',x)+`<g fill="${sun}" opacity=".35"><rect x="860" y="584" width="200" height="8" rx="4"/><rect x="900" y="612" width="130" height="8" rx="4"/><rect x="880" y="644" width="170" height="8" rx="4"/></g>`+land('M0 700Q200 670 400 700T800 700T1200 700T1600 700',y)+land('M0 860Q420 770 860 850T1600 820',z)},
 forest:{name:['Wald','Forest'],day:['#c5dcd3','#e4ede0','#eef0df','#fff4cf','#a5c1ab','#7ba086','#4f7a62'],night:['#0d1a1c','#172b2b','#203836','#eef0d8','#1f3a36','#17302c','#0f2421'],
  draw:([a,b,c,sun,x,y,z],dark)=>sky(a,b,c)+(dark?stars('#fff'):'')+disc(420,240,dark?50:74,sun,.95)+land('M0 640Q400 560 800 630T1600 590',x)+firs([[80,650,.8],[230,640,1],[380,630,.75],[560,630,.95],[740,650,.8],[930,650,1],[1100,640,.75],[1270,630,1],[1430,620,.8],[1560,620,1]],x)+land('M0 780Q420 690 860 770T1600 720',y)+firs([[60,800,1.3],[310,770,1.05],[620,780,1.35],[960,800,1.1],[1210,780,1.4],[1500,760,1.15]],y)+land('M0 900Q380 820 820 890T1600 850',z)},
 sunset:{name:['Abendrot','Sunset'],day:['#8f8fb8','#f0b79a','#fbdcae','#fff0c4','#c98d86','#a06d78','#6f5067'],night:['#1b1630','#4a2c48','#7c4750','#f7d9a8','#4b2f48','#38243d','#261a2e'],
  draw:([a,b,c,sun,x,y,z],dark)=>sky(a,b,c)+(dark?stars('#fff'):cloud(340,240,1,'#ffe1cf')+cloud(1180,170,.8,'#ffe1cf'))+disc(800,520,dark?80:110,sun,.95)+land('M0 620Q360 520 760 620T1600 560',x)+land('M0 740Q380 620 860 740T1600 680',y)+land('M0 870Q460 770 900 860T1600 810',z)},
 winter:{name:['Winter','Winter'],day:['#b5cbe0','#dfe8f0','#f1f3f4','#fff6dc','#d3dfe9','#e6edf3','#f8fafb'],night:['#0e1729','#1c2b42','#2d4059','#f2f0e2','#31455e','#3d536d','#4b627c'],
  draw:([a,b,c,sun,x,y,z],dark)=>sky(a,b,c)+(dark?stars('#fff'):'')+disc(1240,220,dark?50:66,sun,.95)+land('M0 620Q340 500 720 610T1600 560',x)+firs([[140,650,.8],[300,630,1.05],[980,640,.9],[1130,630,1.1],[1420,620,.85]],dark?'#1c3040':'#8ba7a4')+land('M0 760Q420 650 900 750T1600 700',y)+firs([[90,800,1.2],[620,780,1],[1480,780,1.3]],dark?'#15262f':'#6d8f8b')+land('M0 880Q380 800 820 870T1600 830',z)}
};
export const WALL_SCENES=Object.keys(SCENES);
export const sceneName=(t,id)=>t(...SCENES[id].name);
const cache=new Map();
export function sceneUrl(id,dark=false){
 if(!Object.hasOwn(SCENES,id||''))return '';
 const key=id+dark;if(!cache.has(key)){const s=SCENES[id];cache.set(key,'data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice">${s.draw(dark?s.night:s.day,dark)}</svg>`))}
 return cache.get(key);
}
