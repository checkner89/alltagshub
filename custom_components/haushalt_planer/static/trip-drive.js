// When to leave. The server asks the Waze integration of Home Assistant and counts back from the arrival (drive.py).
import {serverMessage} from './server-messages.js?v=0.92.0-beta.10';

export const canDrive=p=>!!p.hass?.services?.waze_travel_time?.get_travel_times;
export const WHY={edge:['Ferien beginnen oder enden','holidays begin or end'],school:['Ferien und Wochenende','holidays and weekend'],public:['Feiertag','public holiday']};
const spot=y=>y&&[y.geo,y.address,y.place,y.checkin,y.checkout,y.arrive_at,y.pause];
/** The answer for one way of the trip. It is kept with the page, so that drawing it again asks nobody. */
export function load(c,x,leg,from,to,again=false){
 const {p,r}=c,id=x.id+leg.id,key=JSON.stringify([p.data.today,leg.day,spot(from),spot(to),x.pause]),old=r.drive[id];
 if(old&&old.key===key&&!again&&(old.busy||Date.now()-old.at<6e5))return old;
 const now=r.drive[id]={key,at:Date.now(),busy:true,found:old?.key===key?old.found:null,trouble:''};
 p.request('home',{action:'trip_drive',id:x.id,way:leg.id,...(again?{again:true}:{})}).then(y=>{now.found=y?.drive||{}},e=>{now.trouble=serverMessage(p,e)}).finally(()=>{now.busy=false;if(r.drive[id]===now&&p.tab==='trips'&&!r.screen)p.render()});
 return now;
}
