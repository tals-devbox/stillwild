import {spawn,spawnSync} from 'node:child_process';
import {createServer} from 'node:http';
import {readFile,writeFile,mkdtemp,rm} from 'node:fs/promises';
import {resolve,dirname,extname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {tmpdir} from 'node:os';
import {createHash} from 'node:crypto';
const folder=dirname(fileURLToPath(import.meta.url)),root=resolve(folder,'../..');
const profile=await mkdtemp(join(tmpdir(),'stillwild-produced-'));
const server=createServer(async(req,res)=>{try{const path=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://local').pathname));if(!path.startsWith(root))throw Error();res.setHeader('Content-Type',extname(path)==='.js'?'text/javascript':extname(path)==='.mp3'?'audio/mpeg':'text/html');res.end(await readFile(path));}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const port=server.address().port;
const browser=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check','--mute-audio','--remote-debugging-port=0',`--user-data-dir=${profile}`,'about:blank'],{windowsHide:true,stdio:['ignore','ignore','pipe']});
let socket,command;
try{
 const endpoint=await new Promise((resolve,reject)=>{let text='';const timeout=setTimeout(()=>reject(Error('Browser startup timed out')),20000);browser.stderr.on('data',chunk=>{text+=chunk;const m=text.match(/DevTools listening on (ws:\/\/[^\s]+)/);if(m){clearTimeout(timeout);resolve(m[1]);}});browser.once('error',reject);});
 socket=new WebSocket(endpoint);await new Promise((r,j)=>{socket.onopen=r;socket.onerror=j});let sequence=0;const pending=new Map();
 socket.onmessage=e=>{const m=JSON.parse(e.data),p=pending.get(m.id);if(p){pending.delete(m.id);m.error?p.reject(Error(JSON.stringify(m.error))):p.resolve(m.result)}};
 socket.onclose=()=>{for(const p of pending.values())p.reject(Error('Browser closed'));pending.clear()};
 command=(method,params={},sessionId)=>new Promise((resolve,reject)=>{const id=++sequence,timer=setTimeout(()=>{pending.delete(id);reject(Error(method+' timed out'))},90000);pending.set(id,{resolve:v=>{clearTimeout(timer);resolve(v)},reject:e=>{clearTimeout(timer);reject(e)}});socket.send(JSON.stringify({id,method,params,...(sessionId?{sessionId}:{})}))});
 const {targetId}=await command('Target.createTarget',{url:`http://127.0.0.1:${port}/assets/audio/audition.html`}),{sessionId}=await command('Target.attachToTarget',{targetId,flatten:true});await command('Runtime.enable',{},sessionId);
 let ready=false;for(let i=0;i<100;i++){const r=await command('Runtime.evaluate',{returnByValue:true,expression:`document.readyState==='complete'&&location.href.startsWith('http://127.0.0.1:${port}/')`},sessionId).catch(()=>null);if(r?.result?.value){ready=true;break}await new Promise(r=>setTimeout(r,100))}if(!ready)throw Error('Page not ready');
 console.log('Checking real produced-bed decode, signal and transport');
 const output=await command('Runtime.evaluate',{awaitPromise:true,returnByValue:true,userGesture:true,expression:`(async()=>{
   const {createAudio,measureBed}=await import('/src/audio.js');
   const sleep=ms=>new Promise(r=>setTimeout(r,ms));
   const wait=async(fn,label)=>{for(let i=0;i<250;i++){if(fn())return;await sleep(40)}throw Error(label+' timed out')};
   const require=(ok,text)=>{if(!ok)throw Error(text)};
   const instances=[],starts=[];
   class CheckedContext extends AudioContext{
     constructor(options){super(options);this.gains=[];instances.push(this)}
     createGain(){const node=super.createGain();this.gains.push(node);return node}
     createBufferSource(){const source=super.createBufferSource(),start=source.start.bind(source);source.start=(...args)=>{if(source.buffer?.duration>30)starts.push({duration:source.buffer.duration,when:args[0]});return start(...args)};return source}
   }
   let release,requests=0;const gate=new Promise(r=>release=r);
   const audio=createAudio({AudioContext:CheckedContext,fetch:async url=>{requests++;if(requests===1)await gate;return fetch(url)}});
   require(instances.length===0&&requests===0,'autoplay or pregesture fetch');
   await audio.unlock();const context=instances[0];await audio.suspend();release();
   await wait(()=>audio.getStatus().cached.includes('stillwild-field-score.mp3'),'paused field decode');
   require(context.state==='suspended'&&audio.getStatus().mode==='procedural'&&starts.length===0,'late fetch started paused bed');
   const frozen=context.currentTime;await sleep(120);require(Math.abs(context.currentTime-frozen)<.005,'paused phase advanced');
   await audio.resume();await audio.resume();require(audio.getStatus().track==='stillwild-field-score.mp3'&&starts.length===1,'duplicate field playback');
   audio.setMuted(true);await sleep(180);require(context.gains[0].gain.value<.005,'mute gain did not settle');
   audio.setVolume(.25);await sleep(60);require(context.gains[0].gain.value<.005,'volume unmuted music');audio.setMuted(false);await sleep(180);require(context.gains[0].gain.value>.24&&context.gains[0].gain.value<=.251,'unmute volume incorrect');
   audio.setScene(1);await wait(()=>audio.getStatus().track==='stillwild-marsh-score.mp3','marsh');
   const beforeShared=starts.length;audio.setScene(3);require(starts.length===beforeShared,'shared marsh restarted');
   audio.setScene(2);audio.setScene(4);await wait(()=>audio.getStatus().track==='stillwild-heartbloom-score.mp3','heartbloom');await sleep(250);
   require(audio.getStatus().track==='stillwild-heartbloom-score.mp3','stale chasm replaced ending');
   audio.event('ending');audio.event('restoration');const status=audio.getStatus();await audio.destroy();require(context.state==='closed','context not closed');
   const decoder=new OfflineAudioContext(2,1,22050),signals=[];
   for(const file of ['stillwild-field-score.mp3','stillwild-marsh-score.mp3','stillwild-chasm-score.mp3','stillwild-heartbloom-score.mp3']){
     const response=await fetch('/assets/audio/'+file),buffer=await decoder.decodeAudioData(await response.arrayBuffer()),measure=measureBed(buffer);
     let clipped=0,nonfinite=0,fullPeak=0;for(let c=0;c<buffer.numberOfChannels;c++){const data=buffer.getChannelData(c);for(let i=0;i<data.length;i++){const v=data[i];if(!Number.isFinite(v))nonfinite++;if(Math.abs(v)>=.99999)clipped++;fullPeak=Math.max(fullPeak,Math.abs(v));}}
     require(nonfinite===0&&measure.rms>.001,'invalid produced signal');
     signals.push({file,duration:buffer.duration,sampleRate:buffer.sampleRate,channels:buffer.numberOfChannels,...measure,fullPeak,clipped,nonfinite,defaultPostMasterRms:measure.rms*measure.gain*.38});
   }
   return {runtime:{noAutoplay:true,noPregestureFetch:true,lateFetchStayedPaused:true,phaseFrozenOnPause:true,idempotentResume:true,muteVolume:true,sharedMarshPhase:true,staleSceneIgnored:true,contextClosed:true,starts:starts.length,lastStatus:status},signals};
 })()`},sessionId);
 if(output.exceptionDetails)throw Error(JSON.stringify(output.exceptionDetails));
 const report=output.result.value;report.date=new Date().toISOString();report.hardwareOutputMuted=true;
 report.hashes={};for(const file of ['src/audio.js',...report.signals.map(s=>'assets/audio/'+s.file)])report.hashes[file]=createHash('sha256').update(await readFile(join(root,file))).digest('hex');
 await writeFile(join(folder,'produced-signal-report.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
}finally{
 if(command)await Promise.race([command('Browser.close'),new Promise(r=>setTimeout(r,1500))]).catch(()=>{});
 if(socket)socket.close();spawnSync('taskkill',['/pid',String(browser.pid),'/t','/f'],{windowsHide:true,stdio:'ignore'});server.closeAllConnections();server.close();await new Promise(r=>setTimeout(r,700));
 if(resolve(profile).startsWith(resolve(tmpdir())+'\\stillwild-produced-'))await rm(profile,{recursive:true,force:true,maxRetries:5,retryDelay:500}).catch(e=>console.warn('Temporary profile retained:',e.code));
}
