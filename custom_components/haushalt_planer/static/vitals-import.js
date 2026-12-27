// Values from a file: exports of glucose sensors and blood pressure cuffs, or a table of one's own.
// The file is read on this device. Only times and numbers are sent to Home Assistant.
const clean=s=>String(s??'').replace(/^\uFEFF/,'').trim();
/** One table with quotes and any of the usual separators. */
export function table(text){
 const head=text.split(/\r?\n/).slice(0,5).join('\n'),sep=[';','\t',','].map(x=>[head.split(x).length,x]).sort((a,b)=>b[0]-a[0])[0][1],rows=[];let row=[],cell='',quoted=false;
 for(let i=0;i<text.length;i++){const c=text[i];if(quoted){if(c==='"'){if(text[i+1]==='"'){cell+='"';i++}else quoted=false}else cell+=c}else if(c==='"')quoted=true;else if(c===sep){row.push(clean(cell));cell=''}else if(c==='\n'||c==='\r'){if(c==='\r'&&text[i+1]==='\n')i++;row.push(clean(cell));cell='';if(row.some(Boolean))rows.push(row);row=[]}else cell+=c}
 row.push(clean(cell));if(row.some(Boolean))rows.push(row);return rows;
}
const COLUMN={
 sugar:/gluco|gluko|glyc[ée]mie|glucemia|glicemia|glukos|blodsocker|blodsukker|blood ?sugar|blutzucker|bloedsuiker|cukier/i,
 upper:/systol|sistol|syst\.?$|^sys\b|oberer|obere|^oben/i,lower:/diastol|dia\.?$|^dia\b|unterer|untere|^unten/i,pulse:/pulse|puls\b|puls \(|heart ?rate|herzfreq|^hr$|fr[ée]quence card|frecuencia card|frequenza card|t[ęe]tno|hartslag/i,
 stamp:/timestamp|zeitstempel|horodat|date ?\/ ?time|date and time|datum.*(zeit|uhrzeit)|sello de tiempo|marca temporal/i,day:/^(date|datum|day|tag|fecha|data|dato)\b/i,time:/^(time|zeit|uhrzeit|heure|hora|ora|tijd|tid|godzina|czas)\b/i
};
/** 24.06.2027 07:25, 06/24/2027 7:25 AM, 2027-06-24T07:25:10 … dayFirst decides 03/04 when the numbers do not. */
export function readStamp(text,dayFirst=true){
 const s=clean(text).replace(/^([A-Za-zäé]{3,9})\.? (\d{1,2}),? (\d{4})/,'$2 $1 $3'),d=/(?<!\d)(\d{1,4})[-./ ](\d{1,2}|[A-Za-zäé]{3,9})\.?[-./ ,]+(\d{4}|\d{2})(?!\d)/.exec(s),z=/(\d{1,2}):(\d{2})(?::\d{2})?\s*([ap]\.?m\.?)?/i.exec(s);if(!d)return '';
 let y,m,day;const months=['jan','feb','m[aä]r','apr','ma[iy]','jun','jul','aug','sep','o[ck]t','nov','de[cz]'],word=/\D/.test(d[2])?months.findIndex(x=>new RegExp('^'+x,'i').test(d[2]))+1:0;
 if(d[1].length===4){y=+d[1];m=word||+d[2];day=+d[3].slice(0,2)}else{y=d[3].length===2?2000+ +d[3]:+d[3];if(word){m=word;day=+d[1]}else if(+d[1]>12||s[d[1].length]==='.'||dayFirst&&+d[2]<=12){day=+d[1];m=+d[2]}else{m=+d[1];day=+d[2]}}
 let h=z?+z[1]:12;const min=z?+z[2]:0,half=z?.[3]?.[0]?.toLowerCase();if(half==='p'&&h<12)h+=12;if(half==='a'&&h===12)h=0;const t=new Date(Date.UTC(y,m-1,day,h,min));
 return m>=1&&m<=12&&t.getUTCMonth()===m-1&&t.getUTCDate()===day&&h<24&&min<60?t.toISOString().slice(0,16):'';
}
const number=s=>{const m=/^[<>]?\s*(\d{1,3}(?:[.,]\d+)?)/.exec(clean(s));return m?Number(m[1].replace(',','.')):null};
// Outside its range a sensor writes a word instead of a number. Leaving it out would make the history look better than it was.
const edge=(s,mmol)=>/^(low|lo|niedrig)$/i.test(clean(s))?mmol?2.2:39:/^(high|hi|hoch)$/i.test(clean(s))?mmol?22.3:401:null;
export function readValues(text){
 const rows=table(text);let at=-1,cols=null;
 // Some exports begin with a line about themselves, so the header may be further down.
 for(let i=0;i<Math.min(rows.length,25);i++){const find=x=>rows[i].findIndex(c=>COLUMN[x].test(c)),sugar=rows[i].map((c,n)=>COLUMN.sugar.test(c)?n:-1).filter(n=>n>=0),c={sugar,upper:find('upper'),lower:find('lower'),pulse:find('pulse'),stamp:find('stamp'),day:find('day'),time:find('time')};if((c.stamp>=0||c.day>=0)&&(sugar.length||c.upper>=0&&c.lower>=0||c.pulse>=0)){at=i;cols=c;break}}
 if(!cols)return null;
 const header=rows[at].join(' '),body=rows.slice(at+1),when=r=>cols.stamp>=0?r[cols.stamp]||'':(r[cols.day]||'')+(cols.time>=0?' '+(r[cols.time]||''):''),parts=body.map(r=>/^\D*(\d{1,2})[-/ ](\d{1,2})[-/ ]\d{2,4}/.exec(when(r))).filter(Boolean),dayFirst=parts.some(m=>+m[1]>12)||!parts.some(m=>+m[2]>12);
 const out=[],seen=new Set();let skipped=0;
 for(const r of body){
  const stamp=readStamp(when(r),dayFirst),x={at:stamp},g=cols.sugar.map(n=>number(r[n])??edge(r[n],/mmol/i.test(header))).find(v=>v!==null&&v>0);if(g!==undefined)x.g=g;const s=cols.upper>=0?number(r[cols.upper]):null,d=cols.lower>=0?number(r[cols.lower]):null,p=cols.pulse>=0?number(r[cols.pulse]):null;if(s!==null&&d!==null&&s>d){x.s=Math.round(s);x.d=Math.round(d)}if(p!==null&&p>=20&&p<=250)x.p=Math.round(p);
  if(!stamp||Object.keys(x).length<2){skipped++;continue}const key=JSON.stringify(x);if(!seen.has(key)){seen.add(key);out.push(x)}
 }
 if(!out.length)return null;out.sort((a,b)=>a.at.localeCompare(b.at));const sugars=out.filter(x=>x.g!==undefined).map(x=>x.g).sort((a,b)=>a-b),middle=sugars[sugars.length>>1]||0,unit=/mmol/i.test(header)?'mmol':/mg\/?dl/i.test(header)?'mg':middle&&middle<30?'mmol':'mg';
 const gaps=[];for(let i=1;i<out.length;i++)if(out[i].g!==undefined&&out[i-1].g!==undefined)gaps.push(Date.parse(out[i].at+'Z')-Date.parse(out[i-1].at+'Z'));gaps.sort((a,b)=>a-b);
 return {rows:out,unit,skipped,sensor:sugars.length>200&&gaps[gaps.length>>1]<=20*6e4,sugar:sugars.length,pressure:out.filter(x=>x.s!==undefined).length,pulse:out.filter(x=>x.p!==undefined&&x.s===undefined).length,from:out[0].at,to:out.at(-1).at};
}
/** In parts the server takes, cut between days. Values of a sensor are thinned to one every quarter of an hour. */
export function batches(found,size=4500){
 let last=0;const rows=found.sensor?found.rows.filter(x=>{if(x.s!==undefined)return true;const t=Date.parse(x.at+'Z');if(t-last<14*6e4)return false;last=t;return true}):found.rows,out=[];let part=[];
 for(let i=0;i<rows.length;){const day=rows[i].at.slice(0,10);let j=i;while(j<rows.length&&rows[j].at.slice(0,10)===day)j++;if(part.length&&part.length+j-i>size){out.push(part);part=[]}part.push(...rows.slice(i,j));i=j}if(part.length)out.push(part);return out;
}
