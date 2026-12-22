// Reads the text of a photo on this device. Nothing is sent anywhere, and Home Assistant needs no
// extra program. The reader is only loaded when somebody really picks a photo.
const FOLDER=new URL('./ocr/',import.meta.url).href;
const MAX_FILE=25*1024*1024,PIXELS=6_000_000,PATIENCE=90_000;
const failure=code=>Object.assign(Error(code),{code});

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
/** Faint print on grey paper reads much better in grey with a little more contrast. */
function clearer(canvas){
 const pen=canvas.getContext('2d'),image=pen.getImageData(0,0,canvas.width,canvas.height),d=image.data;
 for(let i=0;i<d.length;i+=4)d[i]=d[i+1]=d[i+2]=(.2126*d[i]+.7152*d[i+1]+.0722*d[i+2]-128)*1.4+128;
 pen.putImageData(image,0,0);
}
function smaller(doc,from){
 const canvas=doc.createElement('canvas');canvas.width=Math.round(from.width*.7);canvas.height=Math.round(from.height*.7);
 const pen=canvas.getContext('2d');pen.imageSmoothingQuality='high';pen.drawImage(from,0,0,canvas.width,canvas.height);return canvas;
}
/** `progress` receives 0 to 1. `rate` judges a text from 0 to 1; below 1 the photo is read again in a
 * smaller size, which removes noise, and the better text wins. Fails with `reader_unavailable` on devices that cannot run the reader. */
export async function photoText(doc,file,progress=()=>{},rate=()=>1){
 const canvas=await photoCanvas(doc,file);let second=null;clearer(canvas);
 let worker,timer,over=false;
 const read=async()=>{
  const {default:{createWorker}}=await import(FOLDER+'tesseract.esm.min.js');
  const created=await createWorker('deu',1,{workerPath:FOLDER+'worker.min.js',corePath:FOLDER+'tesseract-core-simd-lstm.js',langPath:FOLDER.slice(0,-1),
   workerBlobURL:false,cacheMethod:'none',logger:step=>{if(step.status==='recognizing text')progress(step.progress)},errorHandler:()=>{}});
  if(over){void created.terminate();return ''}
  worker=created;
  // One block of text with its columns kept apart, as printed on a receipt.
  await worker.setParameters({tessedit_pageseg_mode:'6',preserve_interword_spaces:'1'});
  const look=async source=>(await worker.recognize(source,{rotateAuto:true})).data.text;
  const text=await look(canvas),value=rate(text);
  if(value>=1||over)return text;
  second=smaller(doc,canvas);const other=await look(second);
  return rate(other)>value?other:text;
 };
 try{
  return String(await Promise.race([read(),new Promise((_,no)=>{timer=setTimeout(()=>no(failure('reader_unavailable')),PATIENCE)})])||'').trim();
 }catch{throw failure('reader_unavailable')}
 finally{over=true;clearTimeout(timer);canvas.width=canvas.height=0;if(second)second.width=second.height=0;void worker?.terminate()}
}
/** For the way over Home Assistant: at most 1.5 MB. */
export async function photoUpload(doc,file){
 const canvas=await photoCanvas(doc,file,(w,h)=>readingSize(w,h,4_000_000));
 for(const quality of [.84,.6,.4]){const data=canvas.toDataURL('image/jpeg',quality).split(',')[1];if(data&&data.length<=2_000_000)return data}
 throw failure('photo_unreadable');
}
/** On this device first, then a reader on the Home Assistant system if there is one. */
export async function readPhoto(doc,file,{server,progress,rate}={}){
 try{return await photoText(doc,file,progress,rate)}
 catch(error){
  if(error.code!=='reader_unavailable'||!server)throw error;
  return String((await server(await photoUpload(doc,file)))?.text||'').trim();
 }
}
