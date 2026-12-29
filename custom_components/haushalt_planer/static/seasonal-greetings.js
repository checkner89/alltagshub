// A greeting for special days: "Merry Christmas, Alex" instead of "Good morning, Alex".
// Everything is worked out from the date of the household, nothing is requested.
const stamp=(year,month,day)=>new Date(Date.UTC(year,month-1,day)).toISOString().slice(0,10);
const plus=(iso,days)=>{const d=new Date(iso+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+days);return d.toISOString().slice(0,10)};

export function easterSunday(year){
 const a=year%19,b=Math.floor(year/100),c=year%100,d=(19*a+b-Math.floor(b/4)-Math.floor((b-Math.floor((b+8)/25)+1)/3)+15)%30;
 const e=(32+2*(b%4)+2*Math.floor(c/4)-d-c%4)%7,f=d+e-7*Math.floor((a+11*d+22*e)/451)+114;
 return stamp(year,Math.floor(f/31),f%31+1);
}
export const MOTIFS=['winter','spring','easter','summer','autumn','halloween','advent','christmas','newyear'];
const SOUTH={winter:'summer',summer:'winter',spring:'autumn',autumn:'spring'};
/** The motif of a household day, null for a date that does not exist. UTC only counts whole calendar days here. */
export function motifOf(today,holidays=true,south=false){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(today||''))return null;
 const at=Date.parse(today+'T12:00:00Z');if(!Number.isFinite(at)||new Date(at).toISOString().slice(0,10)!==today)return null;
 const year=Number(today.slice(0,4)),month=Number(today.slice(5,7)),day=today.slice(5);
 if(holidays){
  // The first Sunday of Advent is three weeks before the last Sunday before Christmas Day.
  const christmas=Date.UTC(year,11,25,12),advent=christmas-((new Date(christmas).getUTCDay()||7)+21)*864e5,easter=easterSunday(year);
  if(day==='12-31'||day==='01-01')return 'newyear';
  if(day>='12-24'&&day<='12-26')return 'christmas';
  if(at>=advent&&day<'12-24')return 'advent';
  if(day==='10-31')return 'halloween';
  if(today===easter||today===plus(easter,1))return 'easter';
 }
 const key=month<3||month===12?'winter':month<6?'spring':month<9?'summer':'autumn';return south?SOUTH[key]:key;
}
const ADVENT=[['Schönen 1. Advent','Happy first Sunday of Advent'],['Schönen 2. Advent','Happy second Sunday of Advent'],['Schönen 3. Advent','Happy third Sunday of Advent'],['Schönen 4. Advent','Happy fourth Sunday of Advent']];

export function seasonalGreeting(today,t){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(today||''))return '';
 const year=Number(today.slice(0,4)),day=today.slice(5),easter=easterSunday(year);
 if(day==='01-01')return t('Frohes neues Jahr','Happy New Year');
 if(day==='02-14')return t('Schönen Valentinstag','Happy Valentine’s Day');
 if(today===easter||today===plus(easter,1))return t('Frohe Ostern','Happy Easter');
 if(today===plus(easter,49)||today===plus(easter,50))return t('Frohe Pfingsten','Happy Pentecost');
 if(day==='10-31')return t('Fröhliches Halloween','Happy Halloween');
 if(day==='12-06')return t('Schönen Nikolaustag','Happy St Nicholas Day');
 if(day>='12-24'&&day<='12-26')return t('Frohe Weihnachten','Merry Christmas');
 if(day==='12-31')return t('Guten Rutsch','Happy New Year’s Eve');
 // The fourth Sunday of Advent is the last Sunday before Christmas Day.
 const christmas=stamp(year,12,25),fourth=plus(christmas,-(new Date(christmas+'T12:00:00Z').getUTCDay()||7));
 for(let i=0;i<4;i++)if(today===plus(fourth,(i-3)*7))return t(...ADVENT[i]);
 return '';
}
