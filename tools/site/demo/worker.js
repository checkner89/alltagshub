// Runs the Alltagshub backend in the visitor's browser. It fetches files of this website only and sends nothing.
const {base,language}=Object.fromEntries(new URL(self.location.href).searchParams),big={'pyodide.asm.wasm':['application/wasm',0],'python_stdlib.zip':['application/zip',0]};
const own=self.fetch.bind(self),tell=message=>self.postMessage(message);let total=0,loaded=0;
// The two large files are stored packed, so that they stay small on every web server, and report how far they are.
self.fetch=async(address,options)=>{
 const name=String(address?.url||address).split('/').pop(),kind=big[name];if(!kind)return own(address,options);
 const answer=await own(base+'py/'+name+'.gz');if(!answer.ok)throw Error(name+' '+answer.status);
 const count=new TransformStream({transform(part,out){loaded+=part.byteLength;tell({loaded:Math.min(1,loaded/total)});out.enqueue(part)}});
 return new Response(answer.body.pipeThrough(count).pipeThrough(new DecompressionStream('gzip')),{headers:{'content-type':kind[0]}});
};
const need=async name=>{const answer=await own(base+name);if(!answer.ok)throw Error(name+' '+answer.status);return answer};
let ask;
const ready=(async()=>{
 const sizes=await (await need('py/sizes.json')).json();total=Object.values(sizes).reduce((a,b)=>a+b,0);
 const now=new Date(),day=(now.getDay()+6)%7,household=need(`data/${language}-${day}.json`).then(x=>x.text()),app=need('backend.json').then(x=>x.json());
 const {loadPyodide}=await import(base+'py/pyodide.mjs'),py=await loadPyodide({indexURL:base+'py/'});tell({step:'home'});
 for(const [name,text] of Object.entries(await app)){const file='/app/'+name;py.FS.mkdirTree(file.slice(0,file.lastIndexOf('/')));py.FS.writeFile(file,text)}
 py.runPython("import sys; sys.path.insert(0,'/app'); import demo; visit=demo.Demo()");
 const two=n=>String(n).padStart(2,'0'),today=[now.getFullYear(),two(now.getMonth()+1),two(now.getDate())].join('-'),visit=py.globals.get('visit');
 const states=await visit.open(await household,language,today,-now.getTimezoneOffset());ask=visit.ask;return JSON.parse(states);
})();
ready.then(states=>tell({ready:states}),error=>tell({failed:String(error?.message||error).slice(-600)}));
self.onmessage=async({data})=>{
 try{await ready;tell({id:data.id,...JSON.parse(await ask(JSON.stringify({user:data.user,message:data.message})))})}
 catch(error){tell({id:data.id,error:{code:'unknown_error',message:String(error?.message||error).split('\n').filter(Boolean).pop()||''}})}
};
