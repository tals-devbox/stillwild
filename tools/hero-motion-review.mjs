// Visual motion diagnostics. Fixtures are never campaign-completion evidence.
import fs from 'node:fs/promises';
import path from 'node:path';
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const require=createRequire(import.meta.url),{chromium}=require('../.tools/playwright-core/package/index.js');
const root=process.cwd(),dir=path.join(root,'artifacts/motion-1.0.1'),url='http://127.0.0.1:4178/';
await fs.mkdir(dir,{recursive:true});
const sha=b=>createHash('sha256').update(b).digest('hex');
const json=(name,v)=>fs.writeFile(path.join(dir,name),JSON.stringify(v,null,2));
const savePng=(name,data)=>fs.writeFile(path.join(dir,name),Buffer.from(data.split(',')[1],'base64'));
const core=['src/renderer.js','src/paint.js','src/simulation.js','src/levels.js'];
const manifest=async()=>Object.fromEntries(await Promise.all(core.map(async p=>[p,sha(await fs.readFile(path.join(root,p)))])));
const start=await manifest(),baseline=execFileSync('git',['rev-parse','v1.0.0'],{encoding:'utf8'}).trim(),baselineCommit=execFileSync('git',['rev-parse','v1.0.0^{}'],{encoding:'utf8'}).trim();
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--mute-audio']});
const errors=[];let context;
async function fixture(kind){
 const page=await browser.newPage({viewport:{width:1440,height:900}});page.on('pageerror',e=>errors.push({kind,error:String(e)}));
 const prefix='motion-'+kind+'/';
 await page.route('**/'+prefix+'**',async route=>{
  const name=decodeURIComponent(new URL(route.request().url()).pathname).split('/'+prefix)[1];
  if(name==='fixture.html')return route.fulfill({contentType:'text/html',body:'<!doctype html><style>html,body{margin:0;overflow:hidden}canvas{display:block}</style><canvas id="world"></canvas>'});
  try{const body=kind==='before'?execFileSync('git',['show',baseline+':'+name],{cwd:root,maxBuffer:20000000}):await fs.readFile(path.join(root,name));await route.fulfill({body,contentType:name.endsWith('.js')?'text/javascript':name.endsWith('.png')?'image/png':'image/jpeg'});}catch{await route.fulfill({status:404,body:''});}
 });
 await page.goto(url+prefix+'fixture.html');
 const result=await page.evaluate(async()=>{
  const [{createGame,updateGame},{createRenderer}]=await Promise.all([import('./src/simulation.js'),import('./src/renderer.js')]);
  const assets={};await Promise.all(Object.entries({canopy:'canopy.jpg',marsh:'marsh.jpg',chasm:'chasm.jpg',crown:'crown.jpg',flora:'flora.png',insects:'insect-atlas-clean.png',ledge:'ledge.png',heroCore:'hero-core.png',heroLimbs:'hero-limbs.png'}).map(async([k,v])=>{const i=new Image();i.src='./assets/'+v;await i.decode();assets[k]=i;}));
  const canvas=document.querySelector('canvas'),renderer=createRenderer(canvas,assets),state=createGame(),frames=[];state.player.invulnerable=0;
  const capture=(label,group)=>{const p=state.player,z=renderer.camera.zoom,c=document.createElement('canvas');c.width=180;c.height=180;const x=(p.x+p.w/2-renderer.camera.x)*z,y=(p.y+p.h-renderer.camera.y)*z;c.getContext('2d').drawImage(canvas,x-60,y-105,120,120,0,0,180,180);frames.push({label,group,p:{x:p.x,y:p.y,vx:p.vx,vy:p.vy,grounded:p.grounded,feet:p.y+p.h,anim:p.anim},t:state.time,png:c.toDataURL()});};
  const segment=(name,seconds,input,at=[],group='transitions')=>{for(let n=1;n<=Math.round(seconds*60);n++){updateGame(state,input,1/120);updateGame(state,input,1/120);renderer.render(state,1/60);if(at.some(t=>Math.round(t*60)===n))capture(name+' '+(n/60).toFixed(2),group);}};
  segment('idle',.4,{},[.4],'run');segment('right',2,{right:true},[.2,.5,.8,1.1,1.4,1.7,2],'run');segment('stop',.3,{},[.05,.15,.3]);segment('left',2,{left:true},[.2,.5,.8,1.1,1.4,1.7,2],'run');segment('reverse',.5,{right:true},[.05,.15,.3,.5]);segment('settle',.3,{},[.3]);
  segment('short rise',.08,{jump:true},[.08],'air');segment('short arc',.6,{},[.1,.2,.4,.6],'air');segment('full rise',.5,{jump:true},[.1,.25,.42,.5],'air');segment('full fall',.6,{},[.1,.25,.4,.6],'air');segment('run prep',.35,{right:true});segment('run jump',.5,{right:true,jump:true},[.12,.3,.5],'air');segment('run land',.4,{right:true},[.2,.4],'air');segment('run settle',.25,{},[.25]);segment('mount',.6,{right:true,jump:true});segment('perch settle',.3,{},[.3],'air');segment('step off',.35,{right:true},[.2,.35],'air');segment('step land',.5,{},[.1,.3,.5],'air');
  segment('charm',.9,{charm:true},[.1,.45,.9]);segment('release E',.3,{},[.05,.15,.3]);segment('charm again',.4,{charm:true},[.4]);segment('charm to run',.7,{right:true},[.05,.2,.4,.7]);
  const immutability=[];for(const finished of [false,true])for(const reduced of [false,true]){state.finished=finished;state.reducedMotion=reduced;const before=JSON.stringify(state);for(let n=0;n<10;n++)renderer.render(state,1/60);immutability.push({finished,reduced,unchanged:before===JSON.stringify(state)});}
  renderer.destroy();return{scope:'Input-driven renderer fixture, not earned gameplay',frames,immutability};
 });
 await page.close();return result;
}
async function compare(before,after){
 const page=await browser.newPage();
 for(const group of ['run','air','transitions']){
  const all=after.frames.map((x,i)=>({...x,index:i})).filter(x=>x.group===group),chosen=all.length<=12?all:Array.from({length:12},(_,n)=>all[Math.round(n*(all.length-1)/11)]);
  const data=await page.evaluate(async({old,now,chosen})=>{const canvas=document.createElement('canvas');canvas.width=1320;canvas.height=Math.ceil(chosen.length/6)*420;const c=canvas.getContext('2d');c.fillStyle='#183d3d';c.fillRect(0,0,canvas.width,canvas.height);for(let n=0;n<chosen.length;n++){const f=chosen[n],x=n%6*220,y=Math.floor(n/6)*420;for(const [row,frame]of[[0,old[f.index]],[1,now[f.index]]]){const i=new Image();i.src=frame.png;await i.decode();c.drawImage(i,x+20,y+row*210+5);c.fillStyle='#f4e7c7';c.font='12px sans-serif';c.fillText((row?'AFTER ':'BEFORE ')+frame.label,x+10,y+row*210+199);}}return canvas.toDataURL();},{old:before.frames,now:after.frames,chosen});
  await savePng('comparison-'+group+'.png',data);
 }
 await page.close();
}
async function realInput(){
 context=await browser.newContext({viewport:{width:1440,height:900}});const page=await context.newPage();page.on('pageerror',e=>errors.push({kind:'real',error:String(e)}));await page.goto(url,{waitUntil:'networkidle'});await page.click('#begin');await page.waitForTimeout(1400);
 await page.evaluate(()=>{const canvas=document.querySelector('#world'),chunks=[],rec=new MediaRecorder(canvas.captureStream(30),{mimeType:'video/webm;codecs=vp9'});window.__motionRecord={rec,chunks,done:new Promise(resolve=>{rec.ondataavailable=e=>chunks.push(e.data);rec.onstop=async()=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.readAsDataURL(new Blob(chunks,{type:'video/webm'}));};})};rec.start();});
 const frames=[];const snap=async label=>{const s=await page.evaluate(()=>window.__stillwild.snapshot());const png=await page.locator('#world').screenshot();await fs.writeFile(path.join(dir,'real-'+frames.length+'.png'),png);frames.push({label,player:s.player,stats:s.stats,finished:s.finished});};
 const action=async(label,keys,ms)=>{for(const k of keys)await page.keyboard.down(k);await page.waitForTimeout(ms);for(const k of keys)await page.keyboard.up(k);if(label)await snap(label);};
 await snap('idle');await action('run right two strides',['ArrowRight'],2000);await action('hard stop',[],300);await page.keyboard.down('ArrowLeft');await page.waitForTimeout(2000);await snap('run left two strides');await page.keyboard.up('ArrowLeft');await action('reverse at speed',['ArrowRight'],500);await action('release idle',[],300);
 await action('short ascent',['Space'],80);await action('short landing',[],600);await page.keyboard.down('Space');await page.waitForTimeout(120);await snap('full ascent');await page.waitForTimeout(220);await snap('near full apex');await page.keyboard.up('Space');await page.waitForTimeout(180);await snap('full descent');await action('standing landing',[],450);
 await page.keyboard.down('ArrowRight');await page.waitForTimeout(350);await page.keyboard.down('Space');await page.waitForTimeout(500);await page.keyboard.up('Space');await page.waitForTimeout(400);await snap('running landing');await page.keyboard.up('ArrowRight');await page.waitForTimeout(250);
 await action('onto first leaf',['ArrowRight','Space'],600);await page.waitForTimeout(300);await action('step off',['ArrowRight'],350);await action('step landing',[],500);await action('hold E',['e'],900);await action('release E',[],300);await action(null,['e'],400);await action('charm to run',['ArrowRight'],700);await action('settled',[],300);
 const data=await page.evaluate(async()=>{window.__motionRecord.rec.stop();return await window.__motionRecord.done;});await fs.writeFile(path.join(dir,'real-input-after.webm'),Buffer.from(data.split(',')[1],'base64'));await json('real-input-after.json',{scope:'Unmodified real app, ordinary keyboard input; no seeded progression',frames});await page.close();await context.close();context=null;return frames;
}
try{
 const before=await fixture('before'),after=await fixture('after');await compare(before,after);for(const [kind,result]of[['before',before],['after',after]]){await fs.mkdir(path.join(dir,kind,'frames'),{recursive:true});for(let n=0;n<result.frames.length;n++)await fs.writeFile(path.join(dir,kind,'frames',n+'.png'),Buffer.from(result.frames[n].png.split(',')[1],'base64'));await json(kind+'/fixture.json',{...result,frames:result.frames.map(({png,...x})=>x)});}
 const real=await realInput(),end=await manifest();await json('motion-receipt.json',{baseline:{tag:'v1.0.0',tagObject:baseline,commit:baselineCommit},start,end,coreUnchanged:JSON.stringify(start)===JSON.stringify(end),fixtureFrames:after.frames.length,immutability:after.immutability,realFrames:real.length,errors,scope:'Frame-by-frame visual review required; fixture poses are not campaign progress.'});console.log(JSON.stringify({dir,frames:after.frames.length,realFrames:real.length,immutability:after.immutability,errors,coreUnchanged:JSON.stringify(start)===JSON.stringify(end)}));
}finally{if(context)await context.close();await browser.close();}
