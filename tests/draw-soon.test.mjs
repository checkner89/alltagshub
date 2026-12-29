import test from 'node:test';
import assert from 'node:assert/strict';
import {drawSoon,drawnNow,tickFirst} from '../custom_components/haushalt_planer/static/design-system.js';

const wait=ms=>new Promise(done=>setTimeout(done,ms));
function panel(){
 const p={isConnected:true,activeDialog:null,drawn:0,inPlace:0,render(){drawnNow(p);p.drawn++},renderInPlace(){p.inPlace++},
  ownerDocument:{hidden:false,defaultView:{setTimeout,clearTimeout,requestAnimationFrame:f=>setTimeout(f,16)}}};
 return p;
}
test('answers that arrive close together are drawn once',async()=>{
 const p=panel();for(let i=0;i<4;i++){drawSoon(p);await wait(20)}
 assert.equal(p.drawn,0);await wait(180);assert.equal(p.drawn,1);
});
test('a steady stream of answers does not hold the page back for long',async()=>{
 const p=panel(),until=Date.now()+520;while(Date.now()<until){drawSoon(p);await wait(30)}
 assert.ok(p.drawn>=1);
});
test('another redraw takes waiting answers along, a dialog stays in place, a closed page is left alone',async()=>{
 const p=panel();drawSoon(p);p.render();await wait(160);assert.equal(p.drawn,1);
 p.activeDialog={};drawSoon(p);await wait(250);assert.equal(p.drawn,1);p.activeDialog=null;await wait(200);assert.equal(p.drawn,2);
 drawSoon(p);p.isConnected=false;await wait(160);assert.equal(p.drawn,2);
});
test('the tick is painted before the page is drawn again',async()=>{
 const p=panel(),box={dataset:{toggle:'a'},checked:true};p.shadowRoot={querySelector:()=>null,querySelectorAll:()=>[box]};
 tickFirst(p,{id:'a',done:true});assert.equal(p.inPlace,0);await wait(80);assert.equal(p.inPlace,1);
 p.ownerDocument.hidden=true;tickFirst(p,{id:'a',done:true});assert.equal(p.inPlace,2);
});
test('undo is drawn right away, because nothing shows it yet',()=>{
 const p=panel();p.shadowRoot={querySelectorAll:()=>[{dataset:{toggle:'a'},checked:true}]};
 tickFirst(p,{id:'a',done:false});assert.equal(p.inPlace,1);
});
test('nothing is drawn while a finger is down, and a press that never ends only holds it up for a while',async()=>{
 const p=panel(),on={},win=p.ownerDocument.defaultView;win.addEventListener=(type,run)=>{on[type]=run};
 drawSoon(p);on.pointerdown();await wait(300);assert.equal(p.drawn,0);on.pointerup();await wait(20);assert.equal(p.drawn,0);await wait(180);assert.equal(p.drawn,1);
 // The five seconds are shortened here, everything else runs as it is.
 win.setTimeout=(f,ms)=>setTimeout(f,ms===5000?200:ms);on.pointerdown();drawSoon(p);await wait(150);assert.equal(p.drawn,1);await wait(200);assert.equal(p.drawn,2);
 // A clock that stands still changes nothing.
 const real=Date.now,now=real();try{Date.now=()=>now;on.pointerdown();on.pointerup();drawSoon(p);await wait(250);assert.equal(p.drawn,3)}finally{Date.now=real}
});
