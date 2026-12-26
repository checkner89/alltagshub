// Turns a spoken sentence into something the forms understand. Works only here in the browser.
import {parseAppointmentText} from './design-system.js?v=0.91.0-beta.10';

const DAYS={
 today:['heute','today',"aujourd'hui",'aujourd’hui','vandaag','dzisiaj','dziś','i dag','idag','hoy','oggi'],
 tomorrow:['morgen','tomorrow','demain','jutro','i morgen','mañana','domani','imorgon','i morgon'],
 after:['übermorgen','day after tomorrow','the day after tomorrow','après-demain','overmorgen','pojutrze','i overmorgen','pasado mañana','dopodomani','i övermorgon','övermorgon']
};
const HOURS=['null','eins','zwei','drei','vier','fünf','sechs','sieben','acht','neun','zehn','elf','zwölf'];
const LOCALES={de:'de-DE',en:'en-GB',fr:'fr-FR',nl:'nl-NL',pl:'pl-PL',da:'da-DK',es:'es-ES',it:'it-IT',sv:'sv-SE'};
const plus=(day,n)=>{const d=new Date(day+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
const escape=x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const BEFORE='(^|[\\s,.;:!?])',AFTER='(?=$|[\\s,.;:!?])';
const two=n=>String(n).padStart(2,'0');

/** Speech engines like to end with a full stop. */
export const tidy=text=>String(text||'').replace(/\s+/g,' ').trim().replace(/[.。]+$/,'').trim().slice(0,1000);

/** "Dentist tomorrow at 3 pm" -> {title,date,start,end}. date and times stay empty when nothing was said about them. */
export function spokenAppointment(text,today,lang='de'){
 let said=' '+tidy(text)+' ',date='';
 const take=(words,day)=>{for(const w of [...words].sort((a,b)=>b.length-a.length)){const re=new RegExp(BEFORE+escape(w)+AFTER,'i');if(!date&&re.test(said)){date=day;said=said.replace(re,'$1 ');return true}}return false};
 // "heute Morgen" means this morning, "morgen früh" means tomorrow.
 if(lang==='de')said=said.replace(/\bheute\s+(morgen|früh|vormittag|mittag|nachmittag|abend)\b/gi,'heute').replace(/\bmorgen\s+(früh|vormittag|mittag|nachmittag|abend)\b/gi,'morgen');
 take(DAYS.after,plus(today,2))||take(lang==='nl'||lang==='de'?DAYS.tomorrow:DAYS.tomorrow.filter(x=>x!=='morgen'||!['da','sv'].includes(lang)),plus(today,1))||take(DAYS.today,today);
 if(!date){
  const name=new Intl.DateTimeFormat(LOCALES[lang]||LOCALES.en,{weekday:'long',timeZone:'UTC'});
  for(let i=1;i<8&&!date;i++){
   const day=plus(today,i),word=name.format(new Date(day+'T12:00:00Z'));
   const re=new RegExp(BEFORE+'(?:(?:am|on|le|op|w|we|på|el|il|den|kommenden|nächsten|this|next|prossimo|próximo)\\s+)?'+escape(word)+'(?:\\s+(?:prochain|próximo|prossimo))?'+AFTER,'i');
   if(re.test(said)){date=day;said=said.replace(re,'$1 ')}
  }
 }
 if(lang==='de')said=said
  .replace(new RegExp('\\bhalb\\s+('+HOURS.slice(1).join('|')+'|\\d{1,2})\\b(?:\\s*Uhr)?','gi'),(_,h)=>{const n=HOURS.indexOf(h.toLowerCase()),v=n>0?n:Number(h);return v>0&&v<25?two(v-1)+':30 Uhr':_})
  .replace(new RegExp('\\b(ein|'+HOURS.slice(1).join('|')+')\\s+Uhr\\b','gi'),(_,h)=>(h.toLowerCase()==='ein'?1:HOURS.indexOf(h.toLowerCase()))+' Uhr')
  .replace(/\b(\d{1,2})\s+Uhr\s+(\d{1,2})\b/gi,(_,h,m)=>h+':'+two(m)+' Uhr');
 else said=said
  .replace(/\b(\d{1,2})\s*(?:h|heures?|uur|timer)\s*(\d{2})?(?=\s|$|,)/gi,(_,h,m)=>h+':'+(m||'00')+' Uhr')
  .replace(/(^|\s)(?:at|à|om|o|kl\.?|klokken|klockan|a las?|alle|all')\s*(\d{1,2})(?:[:.](\d{2}))?(?!\d)(?!\s*(?:am|pm|a\.m|p\.m|Uhr|:))/gi,(_,a,h,m)=>a+h+':'+(m||'00')+' Uhr')
  .replace(/\b([ap])\.\s?m\.?/gi,'$1m');
 const x=parseAppointmentText(said.trim(),today);
 // People say "at three" and mean the afternoon. A time that was said exactly, such as 03:00 or 3 am, stays.
 const late=/\b(nachmittag|abend|abends|nachmittags|afternoon|evening|tonight|après-midi|soir|middag|avond|popołudniu|wieczorem|eftermiddag|aften|tarde|noche|pomeriggio|sera|kväll)/i.test(text),early=/\b(früh|morgens|nachts|vormittag|morning|night|matin|nuit|ochtend|nacht|rano|morgen tidlig|nat|madrugada|mattina|notte|morse)\b/i.test(text)||/\d\s*[ap]\.?\s?m\b/i.test(text)||/\b0\d[:.]/.test(text);
 const afternoon=at=>{const h=Number(at.slice(0,2));return at&&!early&&h>0&&h<(late?12:7)?two(h+12)+at.slice(2):at};
 if(x.start){const before=x.start;x.start=afternoon(before);if(x.end&&x.end<=x.start)x.end=afternoon(x.end);if(x.end&&x.end<=x.start)x.end=x.end&&Number(x.end.slice(0,2))<12?two(Number(x.end.slice(0,2))+12)+x.end.slice(2):''}
 const title=x.title.replace(/\s+(am|on|um|at|à|le|om|op|o|w|we|på|kl\.?|den|el|il|a las|alle)$/i,'').trim();
 return {title:title?title[0].toUpperCase()+title.slice(1):'',date:date||x.date,start:x.start,end:x.end};
}

const AND={de:'und',en:'and',fr:'et',nl:'en',pl:'i',da:'og',es:'y',it:'e',sv:'och'};
/** "Milk, eggs and bread" -> three items. */
export function spokenItems(text,lang='de'){
 const seen=new Set();
 return tidy(text).split(new RegExp('\\s*[,;]\\s*(?:'+AND[lang]+'\\s+)?|\\s+'+(AND[lang]||'and')+'\\s+','i')).map(x=>x.trim()).filter(x=>x&&!seen.has(x.toLowerCase())&&seen.add(x.toLowerCase())).slice(0,30).map(x=>(x[0].toUpperCase()+x.slice(1)).slice(0,120));
}
