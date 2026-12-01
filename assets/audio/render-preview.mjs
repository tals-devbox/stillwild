// Development-only: real Chromium OfflineAudioContext rendering, no speaker output.
import {spawn,spawnSync} from 'node:child_process';
import {createServer} from 'node:http';
import {readFile,writeFile,mkdtemp,rm} from 'node:fs/promises';
import {resolve,dirname,extname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {tmpdir} from 'node:os';
const folder=dirname(fileURLToPath(import.meta.url)),root=resolve(folder,'../..');
const profile=await mkdtemp(join(tmpdir(),'stillwild-audio-'));
const server=createServer(async(req,res)=>{
  try{
    const path=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://local').pathname));
    if(!path.startsWith(root))throw new Error('outside root');
    const data=await readFile(path);res.setHeader('Content-Type',extname(path)==='.js'?'text/javascript':'text/html');res.end(data);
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
    let output='';const timeout=setTimeout(()=>reject(new Error('Browser debug startup timed out')),20000);
    browser.stderr.on('data',chunk=>{output+=chunk;const found=output.match(/DevTools listening on (ws:\/\/[^\s]+)/);if(found){clearTimeout(timeout);resolve(found[1]);}});
    browser.once('error',reject);
  });
  console.log('Browser started');
  socket=new WebSocket(endpoint);await new Promise((r,j)=>{socket.onopen=r;socket.onerror=j;});
  let sequence=0;const pending=new Map();
  socket.onmessage=message=>{const m=JSON.parse(message.data);if(m.id){const p=pending.get(m.id);if(p){pending.delete(m.id);m.error?p.reject(new Error(JSON.stringify(m.error))):p.resolve(m.result);}}};
  socket.onclose=()=>{for(const p of pending.values())p.reject(new Error('Browser closed'));pending.clear();};
  function call(method,params={},sessionId){return new Promise((resolve,reject)=>{const id=++sequence;const timeout=setTimeout(()=>{pending.delete(id);reject(new Error(method+' timed out'));},60000);pending.set(id,{resolve:value=>{clearTimeout(timeout);resolve(value)},reject:error=>{clearTimeout(timeout);reject(error)}});socket.send(JSON.stringify({id,method,params,...(sessionId?{sessionId}:{})}));});}
  command=call;
  const {targetId}=await call('Target.createTarget',{url:`http://127.0.0.1:${port}/assets/audio/audition.html`});
  const {sessionId}=await call('Target.attachToTarget',{targetId,flatten:true});
  await call('Runtime.enable',{},sessionId);
  let ready=false;
  for(let attempt=0;attempt<100;attempt++){
    const check=await call('Runtime.evaluate',{returnByValue:true,expression:`document.readyState==='complete'&&location.href.startsWith('http://127.0.0.1:${port}/')`},sessionId).catch(()=>null);
    if(check?.result?.value){ready=true;break;}await new Promise(r=>setTimeout(r,100));
  }
  if(!ready)throw new Error('Audition page navigation did not complete');
  const runtime=await call('Runtime.evaluate',{awaitPromise:true,returnByValue:true,userGesture:true,expression:`(async()=>{
    const {createAudio}=await import('/src/audio.js');
    const instances=[];
    class CheckedContext extends AudioContext{constructor(options){super(options);this.voices=0;instances.push(this)}createOscillator(){this.voices++;return super.createOscillator()}}
    const audio=createAudio({AudioContext:CheckedContext});
    audio.setScene(1);audio.update({player:{grounded:true,vx:150}},.03);audio.event('sample');
    if(instances.length)throw new Error('Audio context created before unlock');
    if(!await audio.unlock())throw new Error('Gesture audio unlock failed');
    const context=instances[0];if(context.state!=='running')throw new Error('Audio context not running');
    for(const type of ['jump','warning','attack','recover','calm','bridge','hurt','fall','respawn','checkpoint','energy','sample'])audio.event({type});
    audio.update({levelIndex:2,player:{grounded:true,vx:240,charming:true,energy:80}},.03);
    await audio.suspend();if(context.state!=='suspended')throw new Error('Pause did not suspend context');
    const held=context.voices;audio.event('sample');if(context.voices!==held)throw new Error('Paused event emitted audio');
    if(!await audio.resume())throw new Error('Resume failed');
    audio.setMuted(true);audio.setVolume(.5);audio.setMuted(false);audio.event('ending');audio.event('restoration');
    const voices=context.voices;await audio.destroy();if(context.state!=='closed')throw new Error('Audio cleanup failed');
    return {gestureOnly:true,suspendResume:true,engineEvents:true,contextClosed:true,oscillatorsValidated:voices};
  })()`},sessionId);
  if(runtime.exceptionDetails)throw new Error(JSON.stringify(runtime.exceptionDetails));
  console.log('Browser lifecycle and event cues passed');
  console.log('Rendering actual score graph');
  const rendered=await call('Runtime.evaluate',{awaitPromise:true,returnByValue:true,expression:`(async()=>{
    const {renderScorePreview}=await import('/src/audio.js');
    const pieces=[],metrics=[];const rate=22050;
    for(let scene=0;scene<5;scene++){
      const seconds=scene===0?34:12;
      const buffer=await renderScorePreview(OfflineAudioContext,scene,seconds,rate);
      const left=buffer.getChannelData(0),right=buffer.getChannelData(1),mono=new Float32Array(buffer.length);
      let peak=0,squares=0,nonfinite=0,clipped=0,deltaPeak=0;
      for(let i=0;i<mono.length;i++){
        const v=(left[i]+right[i])*.5;
        if(!Number.isFinite(v))nonfinite++;
        peak=Math.max(peak,Math.abs(v));squares+=v*v;if(Math.abs(v)>=.999)clipped++;
        if(i)deltaPeak=Math.max(deltaPeak,Math.abs(v-mono[i-1]));
        mono[i]=v;
      }
      metrics.push({scene,seconds,peak,rms:Math.sqrt(squares/mono.length),nonfinite,clipped,deltaPeak});
      for(let i=0;i<mono.length;i++)mono[i]*=Math.min(1,i/(rate*.2),(mono.length-1-i)/rate);
      pieces.push(mono);
    }
    const count=pieces.reduce((n,a)=>n+a.length,0),array=new Uint8Array(44+count*2),view=new DataView(array.buffer);
    const word=(o,s)=>{for(let i=0;i<s.length;i++)array[o+i]=s.charCodeAt(i)};
    word(0,'RIFF');view.setUint32(4,36+count*2,true);word(8,'WAVE');word(12,'fmt ');view.setUint32(16,16,true);
    view.setUint16(20,1,true);view.setUint16(22,1,true);view.setUint32(24,rate,true);view.setUint32(28,rate*2,true);
    view.setUint16(32,2,true);view.setUint16(34,16,true);word(36,'data');view.setUint32(40,count*2,true);
    let at=44;for(const piece of pieces)for(const v of piece){view.setInt16(at,Math.round(Math.max(-1,Math.min(1,v))*32767),true);at+=2;}
    let binary='';for(let i=0;i<array.length;i+=16384)binary+=String.fromCharCode(...array.subarray(i,i+16384));
    return {wave:btoa(binary),metrics,seconds:count/rate,sampleRate:rate};
  })()`},sessionId);
  if(rendered.exceptionDetails)throw new Error(JSON.stringify(rendered.exceptionDetails));
  const {wave,...metrics}=rendered.result.value;metrics.runtime=runtime.result.value;
  await writeFile(join(folder,'stillwild-score-preview.wav'),Buffer.from(wave,'base64'));
  await writeFile(join(folder,'signal-report.json'),JSON.stringify(metrics,null,2)+'\n');
  console.log(JSON.stringify(metrics,null,2));
  for(const item of metrics.metrics)if(item.nonfinite||item.clipped||item.peak>.9||item.rms<.002)throw new Error('Signal quality gate failed');
}finally{
  if(command)await Promise.race([command('Browser.close'),new Promise(r=>setTimeout(r,1500))]).catch(()=>{});
  if(socket)socket.close();spawnSync('taskkill',['/pid',String(browser.pid),'/t','/f'],{windowsHide:true,stdio:'ignore'});server.closeAllConnections();server.close();
  await new Promise(r=>setTimeout(r,700));
  if(resolve(profile).startsWith(resolve(tmpdir())+'\\stillwild-audio-'))await rm(profile,{recursive:true,force:true,maxRetries:5,retryDelay:500}).catch(error=>console.warn('Temporary browser profile retained:',error.code));
}
