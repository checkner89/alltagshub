// Distance and fuel units of the household: the own choice, else the ones set in Home Assistant.
// Everything is stored in kilometres and litres. Only showing and typing convert, so statistics,
// maintenance and Spritmonitor stay right and the choice can change at any time.
const KM=1.609344;
const SYSTEMS={metric:{distance:'km',litres:1,volume:'l'},us:{distance:'mi',litres:3.785411784,volume:'gal'},uk:{distance:'mi',litres:1,volume:'l',gallon:4.54609}};
export const UNIT_CHOICES=['metric','us','uk'];
let current='metric';

export function unitsFor(own,config){
 if(UNIT_CHOICES.includes(own))return own;
 return config?.unit_system?.length==='mi'?config.country==='GB'||config.currency==='GBP'?'uk':'us':'metric';
}
export function setUnits(next){if(UNIT_CHOICES.includes(next))current=next}
export const unitSystem=()=>current;
export const monthFirst=()=>current==='us';
export const distanceUnit=()=>SYSTEMS[current].distance;
const round=(v,digits)=>Number(v.toFixed(digits));
export const distance=(km,digits=0)=>km==null||km===''?km:distanceUnit()==='mi'?round(Number(km)/KM,digits):Number(km);
const toKm=(v,digits=0)=>distanceUnit()==='mi'?round(Number(v)*KM,digits):Number(v);
// A number nobody changed goes back exactly as it was stored.
export function storedDistance(typed,before,digits=0){
 if(typed===''||typed==null)return null;
 return before!=null&&distance(before,digits)===Number(typed)?before:toKm(typed,digits);
}
// Sensors say themselves what they count.
export const sensorKm=(value,unit)=>unit==='mi'?Math.round(value*KM):Math.round(value);

export const volumeUnit=unit=>['kWh','kg'].includes(unit)?unit:SYSTEMS[current].volume;
const litres=unit=>['kWh','kg'].includes(unit)?1:SYSTEMS[current].litres;
export const quantity=(v,unit)=>v==null||v===''?v:litres(unit)===1?Number(v):round(Number(v)/litres(unit),3);
export function storedQuantity(typed,unit,before){return before!=null&&quantity(before,unit)===typed?before:litres(unit)===1?typed:round(typed*litres(unit),3)}
export const perVolume=(price,unit)=>price==null?price:price*litres(unit);
// Litres on a receipt for a household that counts gallons, and the other way round.
export function readQuantity(value,gallons){
 const own=SYSTEMS[current].volume==='gal';
 return gallons===own?value:round(gallons?value*3.785411784:value/3.785411784,3);
}

// Kilometres: how much per 100 km, less is better. Miles: how far with one unit, more is better.
export function economy(per100,unit){
 if(per100==null||distanceUnit()==='km')return per100;
 return per100>0?100/KM/per100*(['kWh','kg'].includes(unit)?1:SYSTEMS[current].gallon||SYSTEMS[current].litres):null;
}
export const economyUnit=unit=>distanceUnit()==='km'?volumeUnit(unit)+'/100 km':['kWh','kg'].includes(unit)?'mi/'+unit:'mpg';
// The mean of "miles per gallon" has to be taken over the fuel, not over the numbers.
export const meanEconomy=values=>distanceUnit()==='km'?values.reduce((a,b)=>a+b,0)/values.length:values.length/values.reduce((a,b)=>a+1/b,0);
// Round service intervals: 15,000 km are usually given as 10,000 miles.
export const interval=km=>distanceUnit()==='km'?km:Math.round(km/1500)*1000;

export function unitsField(own,config,tr){
 const names={metric:tr('Kilometer, Liter und l/100 km','Kilometres, litres and l/100 km'),us:tr('Meilen, US-Gallonen und mpg','Miles, US gallons and mpg'),uk:tr('Meilen, Liter und britische mpg','Miles, litres and UK mpg')};
 return '<div class="setting-choice"><label>'+tr('Einheiten für Fahrzeuge','Vehicle units')+'<select data-pref="units"><option value="">Home Assistant ('+(unitsFor('',config)==='metric'?'km':'mi')+')</option>'
  +UNIT_CHOICES.map(x=>'<option value="'+x+'"'+(x===own?' selected':'')+'>'+names[x]+'</option>').join('')+'</select></label><small>'
  +tr('Du kannst jederzeit wechseln, vorhandene Einträge werden passend angezeigt.','You can switch at any time, existing entries are shown to match.')+'</small></div>';
}
