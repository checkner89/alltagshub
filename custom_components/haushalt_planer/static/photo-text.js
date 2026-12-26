// Reads the text of a photo on this device. Nothing is sent anywhere, and Home Assistant needs no
// extra program. The reader is only loaded when somebody really picks a photo.
const FOLDER=new URL('./ocr/',import.meta.url).href;
const MAX_FILE=25*1024*1024,PIXELS=6_000_000,RECEIPT_PIXELS=12_600_000,PATIENCE=90_000,QUIET=25_000;
const failure=code=>Object.assign(Error(code),{code});

/** Repairs amounts the reader has torn apart: "1 00,42", "100 ,42", "1O0,42" or "I00,42" all mean 100,42. */
export function mendAmounts(text){
 return String(text||'')
  .replace(/(?<=\d)[oO](?=[\doO]?[oO\d]*[.,]\d)/g,'0')
  .replace(/(\d)[ \t]+([.,]\d{2})(?!\d)/g,'$1$2')
  .replace(/(\d,)[ \t]+(\d{2})(?![\d.,])/g,'$1$2')
  .replace(/(^|[^\p{L}\d])[Il|](?=0\d[.,]\d{2}(?!\d))/gmu,'$11')
  .replace(/(?<![\d.,])(\d{1,2})[ \t]+(?=0\d[.,]\d{2}(?!\d|\.\d))/g,'$1');
}
/** Large enough for the small print of a long receipt, small enough for the memory of a phone. */
export function readingSize(width,height,pixels=PIXELS){
 const scale=Math.min(1,Math.sqrt(pixels/(width*height)));
 return [Math.max(1,Math.round(width*scale)),Math.max(1,Math.round(height*scale))];
}
export async function photoCanvas(doc,file,size=readingSize){
 if(!file)throw failure('no_photo');
 if(file.size>MAX_FILE)throw failure('photo_unreadable');
 let bitmap;
 try{bitmap=await createImageBitmap(file)}catch{throw failure('photo_unreadable')}
 try{
  const canvas=doc.createElement('canvas');[canvas.width,canvas.height]=size(bitmap.width,bitmap.height);
  const pen=canvas.getContext('2d');pen.fillStyle='#fff';pen.fillRect(0,0,canvas.width,canvas.height);
  pen.drawImage(bitmap,0,0,canvas.width,canvas.height);return canvas;
 }finally{bitmap.close()}
}
// ---- the receipt in the picture ------------------------------------------------------------------
// A phone photo shows a car seat, a table or a hand as well. The paper is found first, pulled
// straight and freed from shadows, so that small print from further away still has enough pixels.

const luminance=d=>{const out=new Uint8ClampedArray(d.length/4);for(let i=0,j=0;i<d.length;i+=4,j++)out[j]=.299*d[i]+.587*d[i+1]+.114*d[i+2];return out};
/** Mean of a square around every pixel, by a running sum in both directions. */
export function blurred(grey,w,h,radius){
 const row=new Float32Array(w*h),out=new Float32Array(w*h);
 for(let y=0;y<h;y++){let sum=0,n=0;const at=y*w;for(let x=0;x<Math.min(radius,w);x++){sum+=grey[at+x];n++}
  for(let x=0;x<w;x++){if(x+radius<w){sum+=grey[at+x+radius];n++}if(x-radius-1>=0){sum-=grey[at+x-radius-1];n--}row[at+x]=sum/n}}
 for(let x=0;x<w;x++){let sum=0,n=0;for(let y=0;y<Math.min(radius,h);y++){sum+=row[y*w+x];n++}
  for(let y=0;y<h;y++){if(y+radius<h){sum+=row[(y+radius)*w+x];n++}if(y-radius-1>=0){sum-=row[(y-radius-1)*w+x];n--}out[y*w+x]=sum/n}}
 return out;
}
function threshold(grey){
 const hist=new Uint32Array(256);let sum=0;for(const v of grey){hist[v]++;sum+=v}
 let below=0,sumBelow=0,best=0,at=128;
 for(let i=0;i<256;i++){below+=hist[i];if(!below)continue;const above=grey.length-below;if(!above)break;sumBelow+=i*hist[i];const gap=sumBelow/below-(sum-sumBelow)/above,score=below*above*gap*gap;if(score>best){best=score;at=i}}
 return at;
}
/** Corners of the paper in a small picture (top left, top right, bottom right, bottom left), or null when
 * there is no clear sheet. `rgba` as from getImageData. */
export function findPaper(rgba,w,h){
 const grey=luminance(rgba),light=new Uint8Array(w*h),limit=Math.max(95,threshold(grey));
 // Paper is light and has hardly any colour. Print would tear holes into it, so the surroundings count.
 for(let i=0,j=0;j<grey.length;i+=4,j++){const high=Math.max(rgba[i],rgba[i+1],rgba[i+2]),low=Math.min(rgba[i],rgba[i+1],rgba[i+2]);light[j]=grey[j]>limit&&high-low<high*.3?255:0}
 const smooth=blurred(light,w,h,Math.max(1,Math.round(Math.max(w,h)/200))),mask=new Uint8Array(w*h);for(let i=0;i<mask.length;i++)mask[i]=smooth[i]>127?1:0;
 const seen=new Uint8Array(w*h),stack=new Int32Array(w*h);let paper=null;
 for(let start=0;start<mask.length;start++){
  if(!mask[start]||seen[start])continue;let top=0;const cells=[];stack[top++]=start;seen[start]=1;
  while(top){const i=stack[--top],x=i%w;cells.push(i);
   if(x>0&&mask[i-1]&&!seen[i-1]){seen[i-1]=1;stack[top++]=i-1}if(x<w-1&&mask[i+1]&&!seen[i+1]){seen[i+1]=1;stack[top++]=i+1}
   if(i>=w&&mask[i-w]&&!seen[i-w]){seen[i-w]=1;stack[top++]=i-w}if(i<w*(h-1)&&mask[i+w]&&!seen[i+w]){seen[i+w]=1;stack[top++]=i+w}}
  // Too small for a receipt, or the whole picture: then there is no edge to go by.
  if(cells.length<w*h*.004||cells.length>w*h*.93)continue;const sheet=outline(cells,w,h);if(sheet&&(!paper||sheet.score>paper.score))paper=sheet;
 }
 return paper;
}
// Direction from the spread of the area, then a straight line along each long side.
function outline(cells,w,h){
 let mx=0,my=0;for(const i of cells){mx+=i%w;my+=Math.floor(i/w)}mx/=cells.length;my/=cells.length;
 let xx=0,yy=0,xy=0;for(const i of cells){const x=i%w-mx,y=Math.floor(i/w)-my;xx+=x*x;yy+=y*y;xy+=x*y}
 // `down` runs along the paper, `side` across it.
 const angle=.5*Math.atan2(2*xy,xx-yy);let down=[Math.cos(angle),Math.sin(angle)];if(down[1]<0||down[1]<1e-6&&down[0]<0)down=[-down[0],-down[1]];const side=[down[1],-down[0]];
 let from=Infinity,to=-Infinity;const spots=cells.map(i=>{const x=i%w-mx,y=Math.floor(i/w)-my,v=x*down[0]+y*down[1];from=Math.min(from,v);to=Math.max(to,v);return [x*side[0]+y*side[1],v]});
 const length=to-from,steps=Math.min(120,Math.max(12,Math.round(length/3))),left=new Array(steps).fill(Infinity),right=new Array(steps).fill(-Infinity);
 for(const [u,v] of spots){const k=Math.min(steps-1,Math.floor((v-from)/length*steps));left[k]=Math.min(left[k],u);right[k]=Math.max(right[k],u)}
 const points=edge=>edge.map((u,k)=>[from+(k+.5)/steps*length,u]).filter(p=>Number.isFinite(p[1])).slice(1,-1),a=straight(points(left)),b=straight(points(right));if(!a||!b)return null;
 const wide=(b(from)+b(to)-a(from)-a(to))/2;if(wide<w*.03||length<wide*.6)return null;
 // How much of the four-sided shape is really paper: a window or a tiled floor is no sheet.
 const fill=cells.length/(wide*length);if(fill<.7||b(from)-a(from)<wide*.45||b(to)-a(to)<wide*.45)return null;
 const at=(u,v)=>[mx+u*side[0]+v*down[0],my+u*side[1]+v*down[1]],pad=wide*.012;
 return {corners:[at(a(from)-pad,from),at(b(from)+pad,from),at(b(to)+pad,to),at(a(to)-pad,to)],wide,length,score:cells.length*Math.min(1,fill)*(length>wide*1.3?1.5:1)};
}
// Line through most of the points: a curled corner or a thumb must not bend it.
function straight(points){
 if(points.length<6)return null;let use=points,line=null;
 for(let round=0;round<5;round++){
  let n=0,sx=0,sy=0,sxx=0,sxy=0;for(const [x,y] of use){n++;sx+=x;sy+=y;sxx+=x*x;sxy+=x*y}const d=n*sxx-sx*sx;if(!d)return null;const m=(n*sxy-sx*sy)/d,c=(sy-m*sx)/n;line=x=>m*x+c;
  const off=points.map(p=>Math.abs(p[1]-line(p[0]))).sort((p,q)=>p-q),limit=Math.max(1.2,off[Math.floor(off.length*.6)]*1.5);use=points.filter(p=>Math.abs(p[1]-line(p[0]))<=limit);if(use.length<6)return null;
 }
 return line;
}
/** Eight numbers that map a point of the straight sheet (0 to 1) to the photo. */
function perspective([p0,p1,p2,p3]){
 const dx1=p1[0]-p2[0],dx2=p3[0]-p2[0],dx3=p0[0]-p1[0]+p2[0]-p3[0],dy1=p1[1]-p2[1],dy2=p3[1]-p2[1],dy3=p0[1]-p1[1]+p2[1]-p3[1],det=dx1*dy2-dx2*dy1;
 const g=(dx3*dy2-dx2*dy3)/det,k=(dx1*dy3-dx3*dy1)/det;
 return [p1[0]-p0[0]+g*p1[0],p3[0]-p0[0]+k*p3[0],p0[0],p1[1]-p0[1]+g*p1[1],p3[1]-p0[1]+k*p3[1],p0[1],g,k];
}
/** Grey values of the straightened sheet, `width` pixels wide. */
export function straighten(grey,w,h,corners,width,height){
 const [a,b,c,d,e,f,g,k]=perspective(corners),out=new Float32Array(width*height);
 for(let y=0;y<height;y++){const v=(y+.5)/height;for(let x=0;x<width;x++){
  const u=(x+.5)/width,z=g*u+k*v+1,px=(a*u+b*v+c)/z-.5,py=(d*u+e*v+f)/z-.5,x0=Math.max(0,Math.min(w-2,Math.floor(px))),y0=Math.max(0,Math.min(h-2,Math.floor(py))),fx=Math.max(0,Math.min(1,px-x0)),fy=Math.max(0,Math.min(1,py-y0)),i=y0*w+x0;
  out[y*width+x]=(grey[i]*(1-fx)+grey[i+1]*fx)*(1-fy)+(grey[i+w]*(1-fx)+grey[i+w+1]*fx)*fy}}
 return out;
}
/** Print in black on even white: every pixel is compared with the paper around it. Shadows go, and so
 * does the pale print shining through from the back. */
export function evenPaper(grey,w,h,radius=Math.round(w/28)){
 // The paper itself is the light part of the surroundings, so print does not darken it.
 const first=blurred(grey,w,h,radius),lifted=new Float32Array(grey.length);for(let i=0;i<grey.length;i++)lifted[i]=Math.max(grey[i],first[i]);
 const paper=blurred(lifted,w,h,radius),out=new Uint8ClampedArray(grey.length);
 for(let i=0;i<grey.length;i++)out[i]=255*(Math.min(1,grey[i]/Math.max(1,paper[i]))-.45)/.5;
 return out;
}
function paint(doc,grey,w,h){
 const canvas=doc.createElement('canvas');canvas.width=w;canvas.height=h;const pen=canvas.getContext('2d'),image=pen.createImageData(w,h);
 for(let i=0,j=0;j<grey.length;i+=4,j++){image.data[i]=image.data[i+1]=image.data[i+2]=grey[j];image.data[i+3]=255}pen.putImageData(image,0,0);return canvas;
}
/** Clearer edges for print that was small in the photo and had to be enlarged. */
function sharpened(grey,w,h){
 const soft=blurred(grey,w,h,Math.max(1,Math.round(w/500))),out=new Uint8ClampedArray(grey.length);for(let i=0;i<grey.length;i++)out[i]=grey[i]+1.5*(grey[i]-soft[i]);return out;
}
/** Finds the receipt and returns a function that draws it alone, straight and evenly lit, in the wanted
 * width. Null when no sheet stands out. */
export function receiptSheet(doc,canvas){
 const k=Math.min(1,700/Math.max(canvas.width,canvas.height)),small=doc.createElement('canvas');small.width=Math.round(canvas.width*k);small.height=Math.round(canvas.height*k);
 const pen=small.getContext('2d',{willReadFrequently:true});pen.imageSmoothingQuality='high';pen.drawImage(canvas,0,0,small.width,small.height);
 const paper=findPaper(pen.getImageData(0,0,small.width,small.height).data,small.width,small.height);small.width=small.height=0;if(!paper)return null;
 const corners=paper.corners.map(p=>p.map(v=>v/k)),w=canvas.width,h=canvas.height,grey=luminance(canvas.getContext('2d').getImageData(0,0,w,h).data);
 return (width,sharp=false)=>{
  const height=Math.min(5200,Math.round(width*paper.length/paper.wide)),even=evenPaper(straighten(grey,w,h,corners,width,height),width,height);
  return paint(doc,sharp?sharpened(even,width,height):even,width,height);
 };
}
/** The whole photo in grey: with more contrast for recipes and notes, evenly lit for a close-up of a receipt. */
function clearer(doc,canvas,even){
 const grey=luminance(canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data);
 return paint(doc,even?evenPaper(grey,canvas.width,canvas.height):grey.map(v=>(v-128)*1.4+128),canvas.width,canvas.height);
}
function smaller(doc,from){
 const canvas=doc.createElement('canvas');canvas.width=Math.round(from.width*.7);canvas.height=Math.round(from.height*.7);
 const pen=canvas.getContext('2d');pen.imageSmoothingQuality='high';pen.drawImage(from,0,0,canvas.width,canvas.height);return canvas;
}
function turned(doc,from){
 const canvas=doc.createElement('canvas');canvas.width=from.width;canvas.height=from.height;const pen=canvas.getContext('2d');pen.translate(from.width,from.height);pen.rotate(Math.PI);pen.drawImage(from,0,0);return canvas;
}
/** `progress` receives 0 to 1. With `receipt` the paper is looked for in the photo first. `rate` judges a text
 * from 0 to 1; below 1 the photo is read again in another way and the best text wins.
 * Now and then a reader gets stuck, seen in Safari. When nothing is heard of it for `quiet` milliseconds,
 * a fresh one takes over, once. Fails with `reader_unavailable` on devices that cannot run the reader. */
export async function photoText(doc,file,progress=()=>{},rate=()=>1,receipt=false,quiet=QUIET){
 const photo=await photoCanvas(doc,file,receipt?(w,h)=>readingSize(w,h,RECEIPT_PIXELS):readingSize),made=[photo],keep=canvas=>{if(canvas)made.push(canvas);return canvas};
 const runs=[];let timer,watch,heard=Date.now(),kept='',keptValue=-1;
 const read=async run=>{
  let worker,step=0,best='',value=-1;
  const {default:{createWorker}}=await import(FOLDER+'tesseract.esm.min.js');
  const created=await createWorker('deu',1,{workerPath:FOLDER+'worker.min.js',corePath:FOLDER+'tesseract-core-simd-lstm.js',langPath:FOLDER.slice(0,-1),
   workerBlobURL:false,cacheMethod:'none',logger:x=>{heard=Date.now();if(run.over)return;if(x.status==='recognizing text')if(receipt)progress(1-.5**step*(1-x.progress/2));else if(!step)progress(x.progress)},errorHandler:()=>{}});
  heard=Date.now();if(run.over){void created.terminate();return ''}
  worker=run.worker=created;
  // One block of text with its columns kept apart, as printed on a receipt.
  await worker.setParameters({tessedit_pageseg_mode:'6',preserve_interword_spaces:'1'});
  const good=async source=>{
   if(!source||run.over)return run.over;heard=Date.now();const text=(await worker.recognize(source,{rotateAuto:true})).data.text,x=rate(text);step++;if(x>value){best=text;value=x}if(x>keptValue){kept=text;keptValue=x}return value>=1;
  };
  const sheet=receipt?receiptSheet(doc,photo):null;
  if(sheet){
   const first=keep(sheet(1150));if(await good(first))return best;
   let flip=false;if(value<.4){const before=value;if(await good(keep(turned(doc,first))))return best;flip=value>before}
   for(const width of [1300,1000]){const next=keep(sheet(width,true));if(await good(flip?keep(turned(doc,next)):next))return best}
  }
  const whole=keep(clearer(doc,receipt&&photo.width*photo.height>PIXELS?keep(smaller(doc,photo)):photo,receipt));
  if(!await good(whole))await good(keep(smaller(doc,whole)));
  return best;
 };
 try{
  return String(await new Promise((yes,no)=>{
   let open=0;
   const start=()=>{const run={over:false,worker:null};runs.push(run);open++;read(run).then(text=>{if(!run.over)yes(text)},error=>{if(!run.over&&!--open)no(error)})};
   timer=setTimeout(()=>kept?yes(kept):no(failure('reader_unavailable')),PATIENCE);
   watch=setInterval(()=>{
    if(Date.now()-heard<quiet)return;clearInterval(watch);const [stuck]=runs;
    // A reader that is still being loaded may only be slow, so it stays in the race.
    if(stuck.worker){stuck.over=true;open--;void stuck.worker.terminate()}
    heard=Date.now();start();
   },Math.min(1000,quiet));
   start();
  })||'').trim();
 }catch{throw failure('reader_unavailable')}
 finally{clearTimeout(timer);clearInterval(watch);for(const run of runs){run.over=true;void run.worker?.terminate()}for(const canvas of made)canvas.width=canvas.height=0}
}
/** For the way over Home Assistant: at most 1.5 MB. */
export async function photoUpload(doc,file){
 const canvas=await photoCanvas(doc,file,(w,h)=>readingSize(w,h,4_000_000));
 for(const quality of [.84,.6,.4]){const data=canvas.toDataURL('image/jpeg',quality).split(',')[1];if(data&&data.length<=2_000_000)return data}
 throw failure('photo_unreadable');
}
/** On this device first, then a reader on the Home Assistant system if there is one. */
export async function readPhoto(doc,file,{server,progress,rate,receipt}={}){
 try{return await photoText(doc,file,progress,rate,receipt)}
 catch(error){
  if(error.code!=='reader_unavailable'||!server)throw error;
  return String((await server(await photoUpload(doc,file)))?.text||'').trim();
 }
}
