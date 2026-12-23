import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compile} from '../custom_components/haushalt_planer/static/i18n.js';
import {parseReceipt} from '../custom_components/haushalt_planer/static/household-tools.js';

// The same address as in the other modules, so that all of them share one currency.
const version=JSON.parse(readFileSync(new URL('../custom_components/haushalt_planer/manifest.json',import.meta.url))).version;
const money=await import('../custom_components/haushalt_planer/static/money.js?v='+version);

test('the currency comes from the own choice, then Home Assistant, then euro',()=>{
 assert.equal(money.currencyFor('CHF','USD'),'CHF');assert.equal(money.currencyFor('','USD'),'USD');assert.equal(money.currencyFor(undefined,'KWD'),'EUR');
});
test('amounts and labels change their sign, never their value',()=>{
 const dict=compile({strings:{'Amount (€)':'Montant (€)','Amount in EUR':'Montant en EUR','Monthly budget (€, 0 = none)':'Budget mensuel (€, 0 = aucun)'}});
 try{
  assert.equal(money.formatMoney(12.5),'€12.50');assert.equal(money.priced('Amount (€)'),'Amount (€)');
  money.setCurrency('USD');assert.equal(money.formatMoney(12.5),'$12.50');assert.equal(money.priced('Amount (€)'),'Amount ($)');assert.equal(money.priced('Amount in EUR'),'Amount in USD');
  assert.equal(dict.translate('Amount ($)'),'Montant ($)');assert.equal(dict.translate('Amount in USD'),'Montant en USD');assert.equal(dict.translate('Monthly budget ($, 0 = none)'),'Budget mensuel ($, 0 = aucun)');
  money.setCurrency('CHF');assert.match(money.formatMoney(12.5,'de-DE'),/^12,50\sCHF$/);assert.equal(money.priced('Amount (€)'),'Amount (CHF)');assert.equal(dict.translate('Amount (CHF)'),'Montant (CHF)');
  money.setCurrency('SEK');assert.equal(dict.translate(money.priced('Amount (€)')),'Montant (kr)');
  money.setCurrency('KWD');assert.equal(money.currencyCode(),'SEK','an unknown currency changes nothing');
 }finally{money.setCurrency('EUR')}
});
test('typed amounts may carry a sign, words may not disappear',()=>{
 for(const [text,out] of [['$ 12.50','12.50'],['12,50 €','12,50'],['CHF 3.20','3.20'],['49 kr','49'],['12 apples','12apples']])assert.equal(money.withoutSign(text),out);
});
test('receipts in other currencies are read',()=>{
 const r=parseReceipt('CORNER STORE\nMILK 2% $3.49\nBREAD 2.99 T\n2 x $1.25\nBANANAS $2.50\nTOTAL $8.98');
 assert.equal(r.total,898);assert.deepEqual(r.lines.map(x=>[x.name,x.cents]),[['MILK 2%',349],['BREAD',299],['BANANAS',250]]);assert.equal(r.lines[2].quantity,2);
 const ch=parseReceipt('MARKT\nMilch CHF 1.80\nBrot 3.20 CHF\nTOTAL CHF 5.00');assert.equal(ch.total,500);assert.deepEqual(ch.lines.map(x=>x.cents),[180,320]);
});
test('signs from many countries are read, product names stay whole',async()=>{
 const {MONEY_MARK,withoutSign,CURRENCIES}=await import('../custom_components/haushalt_planer/static/money.js');
 for(const text of ['R$ 12,50','12,50 kr','kr. 12,50','12,50 zł','12,50 Kč','₹12,50','A$12,50','SEK 12,50','12,50 Ft','12,50 €'])assert.match(withoutSign(text).replace(/^A/,''),/^12,50$/,text);
 assert.doesNotMatch('Dusch Gel',new RegExp('^'+MONEY_MARK+'$','i'));
 for(const c of ['AUD','SEK','NOK','DKK','NZD','JPY','KRW'])assert.ok(CURRENCIES.includes(c),c);
});
