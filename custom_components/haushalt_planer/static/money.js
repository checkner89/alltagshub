// One currency for the whole household: the own choice, else the one set in Home Assistant.
// Amounts are stored in the smallest unit and never converted, only shown with another sign.
// Currencies with thousandths and very small ones are left out, the same list as currency.py.
export const CURRENCIES='EUR USD GBP CHF AED ALL AMD ARS AUD AZN BAM BDT BOB BRL BWP CAD CLP CNY CRC CZK DKK DOP DZD EGP GEL GHS GTQ HKD HNL HUF ILS INR ISK JMD JPY KES KRW KZT LKR MAD MDL MKD MUR MXN MYR NAD NGN NIO NOK NPR NZD PEN PHP PKR PLN QAR RON RSD SAR SEK SGD THB TRY TTD TWD UAH UYU ZAR'.split(' ');
let code='EUR',sign='€';

export function currencyFor(own,homeAssistant){return CURRENCIES.includes(own)?own:CURRENCIES.includes(homeAssistant)?homeAssistant:'EUR'}
export function currencySign(value=code){
 return new Intl.NumberFormat('en-GB',{style:'currency',currency:value,currencyDisplay:'narrowSymbol'}).formatToParts(1).find(x=>x.type==='currency').value;
}
export function setCurrency(next){if(next!==code&&CURRENCIES.includes(next)){code=next;sign=currencySign(next)}}
export const currencyCode=()=>code;
export function formatMoney(value,locale='en-GB',options={}){
 return new Intl.NumberFormat(locale,{style:'currency',currency:code,...(code==='EUR'?{}:{currencyDisplay:'narrowSymbol'}),...options}).format(value);
}
// Labels are written once with "€" or "EUR". These two change the sign and change it back for the translations.
export const priced=text=>code==='EUR'?text:text.replaceAll('€',()=>sign).replace(/\bEUR\b/g,code);
export function unpriced(text){
 if(code==='EUR'||typeof text!=='string')return text;
 const quoted=sign.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
 return text.replace(new RegExp('\\('+quoted+'(?=[\\s,;)])','g'),'(€').replace(new RegExp('(in |: )'+code+'(?![\\p{L}])','gu'),'$1EUR');
}
// How amounts are marked on receipts, whichever currency the household uses. Codes that are also words
// on a receipt (GEL, ALL, PEN) are left out, otherwise "Dusch Gel 1,29" would lose half its name.
export const MONEY_MARK='(?:R\\$|€|\\$|£|¥|₹|₪|₺|₴|₩|Fr\\.|kr\\.?|zł|Kč|Ft|EUR|USD|GBP|CHF|AUD|CAD|NZD|SEK|NOK|DKK|ISK|PLN|CZK|HUF|INR|ZAR|BRL|MXN|SGD|HKD|AED|ILS|JPY)';
const MARKS=new RegExp('\\s|'+MONEY_MARK+'|'+CURRENCIES.join('|'),'gi');
export const withoutSign=value=>String(value??'').replace(MARKS,'').replace(sign,'');

// The choice in the settings. Names come from the browser, so every language has them.
export function currencyField(own,homeAssistant,language,tr){
 let names=null;try{names=new Intl.DisplayNames([language],{type:'currency'})}catch{}
 const label=c=>{const name=names?.of(c);return name&&name!==c?name+' ('+c+')':c};
 const options=CURRENCIES.map(c=>[c,label(c)]).sort((a,b)=>a[1].localeCompare(b[1],language));
 return '<div class="setting-choice"><label>'+tr('Währung','Currency')+'<select data-pref="currency"><option value="">Home Assistant ('+currencyFor('',homeAssistant)+')</option>'
  +options.map(([c,name])=>'<option value="'+c+'" data-no-i18n'+(c===own?' selected':'')+'>'+name+'</option>').join('')+'</select></label><small>'
  +tr('Gilt für alle Beträge. Vorhandene Beträge bleiben gleich und werden nicht umgerechnet.','Applies to all amounts. Existing amounts stay the same and are not converted.')+'</small></div>';
}
