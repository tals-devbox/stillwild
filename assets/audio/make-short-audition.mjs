// Encode an unchanged segment of the actual score preview for perceptual audit.
import {spawn,spawnSync} from 'node:child_process';
import {createServer} from 'node:http';
import {readFile,writeFile,mkdtemp,rm} from 'node:fs/promises';
import {resolve,dirname,extname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {tmpdir} from 'node:os';
const folder=dirname(fileURLToPath(import.meta.url)),root=resolve(folder,'../..');
const profile=await mkdtemp(join(tmpdir(),'stillwild-audition-'));
const server=createServer(async(req,res)=>{
  try{
    const path=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://local').pathname));
    if(!path.startsWith(root))throw new Error('outside root');
    const data=await readFile(path);
    res.setHeader('Content-Type',extname(path)==='.js'?'text/javascript':extname(path)==='.wav'?'audio/wav':'text/html');res.end(data);
  }catch{res.writeHead(404);res.end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const port=server.address().port;
const browser=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',[
  '--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check','--mute-audio',
  '--remote-debugging-port=0',`--user-data-dir=${profile}`,'about:blank'],{windowsHide:true,stdio:['ignore','ignore','pipe']});
let socket,command;
try{
  const endpoint=await new Promise((resolve,reject)=>{
    let output='';const timeout=setTimeout(()=>reject(new Error('Browser startup timed out')),20000);
    browser.stderr.on('data',chunk=>{output+=chunk;const found=output.match(/DevTools listening on (ws:\/\/[^\s]+)/);if(found){clearTimeout(timeout);resolve(found[1]);}});
    browser.once('error',reject);
  });
  socket=new WebSocket(endpoint);await new Promise((r,j)=>{socket.onopen=r;socket.onerror=j;});
  let sequence=0;const pending=new Map();
  socket.onmessage=message=>{const m=JSON.parse(message.data);if(m.id){const p=pending.get(m.id);if(p){pending.delete(m.id);m.error?p.reject(new Error(JSON.stringify(m.error))):p.resolve(m.result);}}};
  socket.onclose=()=>{for(const p of pending.values())p.reject(new Error('Browser closed'));pending.clear();};
  command=(method,params={},sessionId)=>new Promise((resolve,reject)=>{
    const id=++sequence,timeout=setTimeout(()=>{pending.delete(id);reject(new Error(method+' timed out'));},45000);
    pending.set(id,{resolve:value=>{clearTimeout(timeout);resolve(value)},reject:error=>{clearTimeout(timeout);reject(error)}});
    socket.send(JSON.stringify({id,method,params,...(sessionId?{sessionId}:{})}));
  });
  const {targetId}=await command('Target.createTarget',{url:`http://127.0.0.1:${port}/assets/audio/audition.html`});
  const {sessionId}=await command('Target.attachToTarget',{targetId,flatten:true});
  await command('Runtime.enable',{},sessionId);
  let ready=false;
  for(let attempt=0;attempt<100;attempt++){
    const check=await command('Runtime.evaluate',{returnByValue:true,expression:`document.readyState==='complete'&&location.href.startsWith('http://127.0.0.1:${port}/')`},sessionId).catch(()=>null);
    if(check?.result?.value){ready=true;break;}await new Promise(r=>setTimeout(r,100));
  }
  if(!ready)throw new Error('Audition page navigation did not complete');
  console.log('Recording original canopy segment 14–32 seconds at 16 kbps');
  const result=await command('Runtime.evaluate',{awaitPromise:true,returnByValue:true,userGesture:true,expression:`(async()=>{
    if(!MediaRecorder.isTypeSupported('audio/webm;codecs=opus'))throw new Error('Opus WebM unsupported');
    const context=new AudioContext({sampleRate:48000});await context.resume();
    const bytes=await (await fetch('/assets/audio/stillwild-score-preview.wav')).arrayBuffer();
    const buffer=await context.decodeAudioData(bytes);
    const destination=context.createMediaStreamDestination();destination.channelCount=1;destination.channelCountMode='explicit';
    const source=context.createBufferSource();source.buffer=buffer;source.connect(destination);
    // No source node is connected to the hardware destination, and no gain is added.
    const recorder=new MediaRecorder(destination.stream,{mimeType:'audio/webm;codecs=opus',audioBitsPerSecond:16000});
    const chunks=[];recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
    const finished=new Promise((resolve,reject)=>{recorder.onstop=resolve;recorder.onerror=reject});
    recorder.start();source.onended=()=>recorder.stop();source.start(context.currentTime+.05,14,18);
    await finished;const blob=new Blob(chunks,{type:recorder.mimeType});
    const output=new Uint8Array(await blob.arrayBuffer());let binary='';
    for(let i=0;i<output.length;i+=16384)binary+=String.fromCharCode(...output.subarray(i,i+16384));
    const decoded=await context.decodeAudioData(output.buffer.slice(0));
    const samples=decoded.getChannelData(0);let peak=0,squares=0;
    for(const sample of samples){peak=Math.max(peak,Math.abs(sample));squares+=sample*sample;}
    const metadata={source:'stillwild-score-preview.wav',sourceStartSeconds:14,sourceEndSeconds:32,sourceSegmentSeconds:18,decodedDuration:decoded.duration,decodedPeak:peak,decodedRms:Math.sqrt(squares/samples.length),arrangement:'Breathing Canopy',mimeType:recorder.mimeType,requestedBitsPerSecond:16000,actualBitsPerSecond:recorder.audioBitsPerSecond,bytes:blob.size,processing:'Opus encoding only; original decoded mono mix, no gain/filter/normalization',hardwareOutput:false};
    await context.close();return {encoded:btoa(binary),metadata};
  })()`},sessionId);
  if(result.exceptionDetails)throw new Error(JSON.stringify(result.exceptionDetails));
  const {encoded,metadata}=result.result.value;
  await writeFile(join(folder,'audition-short.webm'),Buffer.from(encoded,'base64'));
  await writeFile(join(folder,'audition-short.json'),JSON.stringify(metadata,null,2)+'\n');
  console.log(JSON.stringify(metadata,null,2));
}finally{
  if(command)await Promise.race([command('Browser.close'),new Promise(r=>setTimeout(r,1500))]).catch(()=>{});
  if(socket)socket.close();spawnSync('taskkill',['/pid',String(browser.pid),'/t','/f'],{windowsHide:true,stdio:'ignore'});server.closeAllConnections();server.close();
  await new Promise(r=>setTimeout(r,700));
  if(resolve(profile).startsWith(resolve(tmpdir())+'\\stillwild-audition-'))await rm(profile,{recursive:true,force:true,maxRetries:5,retryDelay:500}).catch(error=>console.warn('Temporary browser profile retained:',error.code));
}
