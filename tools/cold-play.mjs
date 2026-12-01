// Ordinary-input informed campaign. Diagnostic state is read, never injected.
import {createRequire} from 'node:module';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import readline from 'node:readline';
const require=createRequire(import.meta.url),{chromium}=require('../.tools/playwright-core/package/index.js');
const root=fileURLToPath(new URL('..',import.meta.url));
const opt=(key,fallback)=>{const n=process.argv.indexOf(key);return n<0?fallback:process.argv[n+1];};
const runId=opt('--run','frozen-'+new Date().toISOString().replace(/[:.]/g,'-'));
if(!/^[A-Za-z0-9_-]+$/.test(runId))throw Error('Invalid run name');
const dir=path.join(root,'artifacts','cold-play',runId),declaredCommit=opt('--commit','f08c5a3');
const coreFiles=['index.html','style.css','package.json','tools/serve.mjs','src/main.js','src/renderer.js','src/paint.js','src/field-notes.js','src/simulation.js','src/levels.js','src/audio.js'];
await fs.mkdir(dir,{recursive:true});
const json=(name,value)=>fs.writeFile(path.join(dir,name),JSON.stringify(value,null,2));
const sha=b=>createHash('sha256').update(b).digest('hex').toUpperCase();
const lf=b=>Buffer.from(b.toString('utf8').replace(/\r\n?/g,'\n'));
async function files(folder){let a=[];for(const e of await fs.readdir(folder,{withFileTypes:true})){const p=path.join(folder,e.name);if(e.isDirectory())a.push(...await files(p));else if(e.isFile())a.push(path.relative(root,p).split(path.sep).join('/'));}return a.sort();}
async function hashes(){
  const entries=await Promise.all([...coreFiles,...await files(path.join(root,'assets'))].map(async p=>{const b=await fs.readFile(path.join(root,p));return[p,{bytes:b.length,sha256:sha(b),...(coreFiles.includes(p)?{normalizedLF:sha(lf(b))}:{})}];}));
  let gitHead=null,runtimeStatus=null;try{gitHead=execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim();runtimeStatus=execFileSync('git',['status','--porcelain','--',...coreFiles,'assets'],{cwd:root,encoding:'utf8'}).trim();}catch(e){runtimeStatus=String(e);}
  return{utc:new Date().toISOString(),declaredCommit,gitHead,runtimeStatus,coreFiles,files:Object.fromEntries(entries),harnessSHA256:sha(await fs.readFile(fileURLToPath(import.meta.url)))};
}
const startManifest=await hashes();await json('manifest-start.json',startManifest);
const {FIELD_NOTES}=await import(pathToFileURL(path.join(root,'src','field-notes.js')).href);
const context=await chromium.launchPersistentContext(path.join(dir,'profile'),{executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--mute-audio'],viewport:{width:1440,height:900}});
const page=context.pages()[0]||await context.newPage(),log=[],network=[],networkTasks=[],pageErrors=[],navigations=[];
page.on('pageerror',e=>pageErrors.push({utc:new Date().toISOString(),error:String(e)}));
page.on('framenavigated',f=>{if(f===page.mainFrame())navigations.push({utc:new Date().toISOString(),url:f.url()});});
page.on('response',r=>{
  const u=new URL(r.url()),type=r.request().resourceType();if(u.origin!=='http://127.0.0.1:4178'||(!['script','stylesheet','document'].includes(type)&&!u.pathname.endsWith('.js')))return;
  networkTasks.push((async()=>{const x={utc:new Date().toISOString(),url:r.url(),path:decodeURIComponent(u.pathname).replace(/^\//,''),status:r.status(),type};if(x.path==='')x.path='index.html';try{const b=await r.body();Object.assign(x,{bytes:b.length,sha256:sha(b),normalizedLF:sha(lf(b))});}catch(e){x.error=String(e);}network.push(x);})());
});
await page.goto('http://127.0.0.1:4178',{waitUntil:'networkidle'});
const read=()=>page.evaluate(()=>{const s=window.__stillwild?.snapshot();return s&&{mode:s.mode,levelIndex:s.levelIndex,p:s.player,stats:s.stats,insects:s.insects,samples:s.samples,platforms:s.platforms,checkpoint:s.checkpoint,finished:s.finished,exit:s.level.exit,crossings:s.level.crossings};});
const text=()=>page.locator('body').innerText();
async function play(){if((await read())?.mode==='journal')await page.keyboard.press('Escape');if((await read())?.mode==='paused')await page.keyboard.press('Escape');}
async function pause(){if((await read())?.mode==='playing')await page.keyboard.press('Escape');}
async function keys(pressed,ms){const before=await read();for(const k of pressed)await page.keyboard.down(k);await page.waitForTimeout(ms);for(const k of pressed)await page.keyboard.up(k);log.push({type:'keys',pressed,ms,before,after:await read()});}
async function toX(x,jump=false,platformId=null){
  await play();const before=await read(),start=Date.now(),requestedJump=jump;let held=null,failure=null,sawAirborne=false,landed=false;
  try{
    if(jump)await page.keyboard.down('Space');
    while(Date.now()-start<6000){
      const s=await read(),dx=x-s.p.x,elapsed=Date.now()-start;
      if(s.stats.deaths!==before.stats.deaths)throw Error('Unexpected return during movement to '+x);
      if(requestedJump&&!s.p.grounded)sawAirborne=true;
      if(requestedJump&&sawAirborne&&s.p.grounded){landed=true;if(platformId&&s.p.groundId!==platformId)throw Error('Landing mismatch: expected '+platformId+', got '+s.p.groundId);}
      if(platformId&&!requestedJump&&s.p.grounded&&s.p.groundId!==platformId)throw Error('Walk left intended platform '+platformId);
      if(requestedJump&&!sawAirborne&&elapsed>550)throw Error('Jump did not launch');
      const projectedError=dx-s.p.vx*.15;
      const key=Math.abs(projectedError)<8?null:projectedError>0?'ArrowRight':'ArrowLeft';
      if(key!==held){if(held)await page.keyboard.up(held);if(key)await page.keyboard.down(key);held=key;}
      if(elapsed>550&&jump){await page.keyboard.up('Space');jump=false;}
      if(Math.abs(dx)<20&&Math.abs(s.p.vx)<45&&elapsed>150&&s.p.grounded&&(!requestedJump||landed))break;
      await page.waitForTimeout(35);
    }
  }catch(error){failure=error;}
  finally{if(held)await page.keyboard.up(held);await page.keyboard.up('Space');}
  if(!failure)await page.waitForTimeout(100);
  const after=await read();log.push({type:'toX',x,platformId,before,after,ms:Date.now()-start,error:failure&&String(failure)});
  if(!failure&&(Math.abs(after.p.x-x)>55||platformId&&after.p.groundId!==platformId))failure=Error('Movement/landing target not established: '+x+' / '+platformId);
  if(failure){await pause();await flush();throw failure;}
}
async function tame(id,limit=22000){
  const nav=await read(),ni=nav.insects.find(i=>i.id===id),g=nav.platforms.find(p=>p.id===ni.perchId);if(ni.state!=='calm'&&g&&nav.p.groundId===g.id)await toX(g.x+65);
  await play();const before=await read(),start=Date.now(),trace=[];let until=0,issued=false,heldE=false,heldJ=false,last='';
  while(Date.now()-start<limit){
    const s=await read(),i=s.insects.find(i=>i.id===id);if(i.state==='calm')break;const cue=await text();
    if(i.state!==last){trace.push({at:Date.now(),i,p:s.p,cue});if(i.state==='warning')issued=false;last=i.state;}
    if(!issued&&['warning','attack'].includes(i.state)&&cue.includes('JUMP NOW')){until=Date.now()+650;issued=true;trace.push({event:'visible JUMP NOW, contact-timed warning or attack',at:Date.now(),i,p:s.p,cue});}
    const j=Date.now()<until,e=i.state==='recover'&&i.charmable&&i.inCharmRange&&!i.hitThisPass;
    if(j!==heldJ){trace.push({input:'Space',down:j,at:Date.now(),i,p:s.p,cue});await page.keyboard[j?'down':'up']('Space');heldJ=j;}
    if(e!==heldE){trace.push({input:'e',down:e,at:Date.now(),i,p:s.p,cue});await page.keyboard[e?'down':'up']('e');heldE=e;}
    await page.waitForTimeout(35);
  }
  await page.keyboard.up('Space');await page.keyboard.up('e');const after=await read();log.push({type:'tame',id,before,after,trace,ms:Date.now()-start,policy:'visible JUMP NOW once per pass, during warning or attack;650ms jump;E clean charmable in-range recovery'});return{insect:after.insects.find(i=>i.id===id),stats:after.stats,p:after.p};
}
async function hopTo(p){
  let s=await read(),g=s.platforms.find(x=>x.id===s.p.groundId),dx=p.x-s.p.x;
  if(g&&!p.platformId.startsWith('crossing-')&&Math.abs(dx)>165){const pre=Math.max(g.x+35,Math.min(g.x+g.w-65,p.x-Math.sign(dx)*155));if(Math.abs(pre-s.p.x)>20)await toX(pre,false,g.id);}
  await play();const before=await read(),start=Date.now();dx=p.x-before.p.x;
  const dir=Math.abs(dx)>15?(dx>0?'ArrowRight':'ArrowLeft'):null,hold=Math.min(650,Math.max(0,Math.abs(dx)/320*1000+70));
  let air=false,landed=false,dirHeld=!!dir,spaceHeld=true,failure=null;
  try{
    await page.keyboard.down('Space');if(dir)await page.keyboard.down(dir);
    while(Date.now()-start<4000){
      s=await read();const elapsed=Date.now()-start;
      if(s.stats.deaths!==before.stats.deaths)throw Error('Unexpected return during hop');
      if(!s.p.grounded)air=true;
      if(air&&s.p.grounded){if(s.p.groundId!==p.platformId)throw Error('Hop landed on '+s.p.groundId+', expected '+p.platformId);landed=true;break;}
      if(elapsed>550&&spaceHeld){await page.keyboard.up('Space');spaceHeld=false;}
      if(elapsed>hold&&dirHeld){await page.keyboard.up(dir);dirHeld=false;}
      if(!air&&elapsed>650)throw Error('Hop did not launch');
      await page.waitForTimeout(30);
    }
    if(!landed)throw Error('Intended hop landing not observed');
  }catch(error){failure=error;}finally{await page.keyboard.up('Space');if(dir)await page.keyboard.up(dir);}
  await page.waitForTimeout(120);const after=await read();
  log.push({type:'directional-hop',target:p,hold,before,after,error:failure&&String(failure)});
  if(!failure&&after.stats.deaths!==before.stats.deaths)failure=Error('Unexpected return while settling hop');
  if(!failure&&after.p.groundId!==p.platformId)failure=Error('Hop coast left intended platform');
  if(failure){await pause();await flush();throw failure;}
  if(Math.abs(after.p.x-p.x)>18)await toX(p.x,false,p.platformId);
  return true;
}
async function descendToSoil(){
  await play();const before=await read(),start=Date.now();let after=before;
  try{await page.keyboard.down('ArrowDown');while(Date.now()-start<5000){after=await read();if(after.stats.deaths!==before.stats.deaths)throw Error('Unexpected return while descending');if(after.p.grounded&&after.p.groundId?.startsWith('soil'))break;await page.waitForTimeout(35);}}
  finally{await page.keyboard.up('ArrowDown');}
  await page.waitForTimeout(120);after=await read();log.push({type:'ordinary-down-descent',before,after});
  if(!after.p.grounded||!after.p.groundId?.startsWith('soil')){await pause();throw Error('Soil elevation not established before crossing');}
}
async function traverse(c){
  let s=await read();if(s.p.x>=c.b&&s.p.grounded)return;
  const at=c.route.findIndex(p=>p.platformId===s.p.groundId);
  if(at<0){await toX(c.approachX);await globalThis.descendToSoil();}
  for(let n=Math.max(0,at+1);n<c.route.length;n++)await hopTo(c.route[n]);
  await toX(c.b+160);s=await read();
  if(!s.p.grounded||s.p.x<c.b||!s.p.groundId?.startsWith('soil'))throw Error('Crossing soil exit not established '+c.id);
  log.push({type:'crossing-complete',id:c.id,snapshot:s});await flush();
}
async function waitForSummitRecovery(sample,target){
  let s=await read(),g=s.platforms.find(p=>p.id===s.p.groundId),dx=target.x-s.p.x;
  if(g&&Math.abs(dx)>165){const pre=Math.max(g.x+35,Math.min(g.x+g.w-65,target.x-Math.sign(dx)*155));if(Math.abs(pre-s.p.x)>20)await toX(pre,false,g.id);}
  await play();const before=await read(),start=Date.now();
  while(Date.now()-start<14000){s=await read();const i=s.insects.find(i=>i.id===sample.guardId);if(s.stats.deaths!==before.stats.deaths)throw Error('Unexpected return while waiting below summit');if(i.state==='calm'||i.state==='recover'&&i.charmable&&!i.hitThisPass){log.push({type:'lower-fold-clean-pass',sample:sample.id,before,after:s});return;}await page.waitForTimeout(35);}
  throw Error('No clean guardian pass below summit '+sample.id);
}
async function ascend(sample){for(let n=0;n<sample.route.length+2;n++){const s=await read(),at=sample.route.findIndex(p=>p.platformId===s.p.groundId);if(at===sample.route.length-1)return;const target=sample.route[Math.max(0,at+1)];if(at<0){if(s.crossings.some(c=>c.b>s.p.x&&c.a<target.x))throw Error('Uncleared crossing before ascent');await toX(target.x);}if(at===sample.route.length-2)await waitForSummitRecovery(sample,target);await hopTo(target);}throw Error('Ascent not established '+sample.id);}
async function sleeperBefore(targetX){
  let s=await read(),i=s.insects.find(x=>x.id==='sleeper');if(!i||s.p.x>=i.bridge.x+i.bridge.w||targetX<i.bridge.x)return;
  if(i.state!=='calm'){
    await toX(i.homeX-275);for(let n=0;n<3;n++){s=await read();const g=s.platforms.find(p=>p.id===s.p.groundId);if(!g||g.kind==='ground'||s.p.y>=i.y-140)break;await toX(g.x-60);}await toX(i.homeX-290);
    for(let attempt=0;attempt<3;attempt++){
      await play();const start=Date.now();let clean=false;while(Date.now()-start<12000){s=await read();i=s.insects.find(x=>x.id==='sleeper');if(i.state==='recover'&&i.charmable&&!i.hitThisPass){clean=true;break;}await page.waitForTimeout(35);}if(!clean)throw Error('No clean sleeper recovery');
      for(let n=0;n<7&&!i.inCharmRange;n++){await keys(['ArrowRight'],100);await page.waitForTimeout(50);i=(await read()).insects.find(x=>x.id==='sleeper');}
      if(i.state==='recover'&&i.charmable&&i.inCharmRange)await keys(['e'],Math.ceil(i.calmDuration*1000)+300);
      i=(await read()).insects.find(x=>x.id==='sleeper');if(i.state==='calm')break;await toX(i.homeX-290);
    }
    if(i.state!=='calm')throw Error('Sleeper not befriended through inputs');await shot('sleeper-bridge-earned');
  }
  await toX(i.bridge.x-50);await toX(i.bridge.x+200,true);await toX(i.bridge.x+i.bridge.w/2);s=await read();if(s.p.groundId!=='sleeper-bridge')throw Error('Sleeper bridge landing not established');log.push({type:'bridge-crossing',snapshot:s});await shot('sleeper-crossed-on-back');await toX(i.bridge.x+i.bridge.w+180);
}
async function collectNext(){
  let s=await read();const sample=s.samples.find(x=>!x.collected);if(!sample)return null;const x0=sample.route[0].x;await sleeperBefore(x0);s=await read();for(const c of s.crossings.filter(c=>c.b>s.p.x&&c.a<x0))await traverse(c);
  await ascend(sample);const t=await tame(sample.guardId);if(t.insect.state!=='calm'){await pause();await shot('failed-guardian-'+s.levelIndex+'-'+sample.id);throw Error('Guardian not calmed '+sample.guardId);}await toX(sample.x);s=await read();const ok=s.samples.find(x=>x.id===sample.id).collected;await shot('campaign-'+s.levelIndex+'-'+sample.id);await pause();await flush();console.log(JSON.stringify({progress:true,level:s.levelIndex,sample:sample.id,collected:ok,stats:s.stats}));if(!ok)throw Error('Sample not earned '+sample.id);return ok;
}
async function verifyJournal(){
  const before=await read(),chapterId='chapter-'+(before.levelIndex+1),checks=[];
  if(before.samples.length!==4||before.samples.some(s=>!s.collected))throw Error('Journal QA requires four genuinely earned cultures');
  const earned=Object.values(FIELD_NOTES).filter(note=>Number(note.chapterId.split('-')[1])<=before.levelIndex+1);
  if(before.stats.samples!==earned.length)throw Error('Earned journal count differs from completed chapter total');
  await pause();await page.getByRole('button',{name:'Field journal',exact:true}).click();
  if((await read()).mode!=='journal')throw Error('Journal UI did not open');
  await shot('journal-'+chapterId+'-top');
  const normalize=s=>s.replace(/\s+/g,' ').trim();
  for(const expected of earned){
    const sample=before.samples.find(s=>s.id===expected.sampleId);
    if(expected.chapterId===chapterId&&expected.name!==sample?.name)throw Error('Expected current journal mapping missing '+chapterId+'/'+expected.sampleId);
    const heading=page.getByRole('heading',{level:3,name:expected.name,exact:true}),entry=heading.locator('..');
    await entry.scrollIntoViewIfNeeded();
    const actual={name:await heading.innerText(),description:await entry.locator('p').innerText()};
    const pass=normalize(actual.name)===normalize(expected.name)&&normalize(actual.description)===normalize(expected.description);
    checks.push({chapterId:expected.chapterId,sampleId:expected.sampleId,expected,actual,pass,visible:await entry.isVisible(),box:await entry.boundingBox()});
  }
  await shot('journal-'+chapterId+'-bottom');
  const result={utc:new Date().toISOString(),chapterId,fieldNotesNormalizedLF:startManifest.files['src/field-notes.js'].normalizedLF,expectedEarned:earned.length,checks,pass:checks.length===4*(before.levelIndex+1)&&checks.every(x=>x.pass&&x.visible)};
  await json('journal-'+chapterId+'.json',result);log.push({type:'earned-journal-ui',...result});await flush();
  if(!result.pass)throw Error('Earned journal text mismatch '+chapterId);
  await page.locator('#journal-back').click();
  if((await read()).mode==='journal')throw Error('Journal UI did not close');
  console.log(JSON.stringify({journal:true,chapterId,verified:checks.length,pass:result.pass}));
  return result;
}
async function advance(){let s=await read();for(const c of s.crossings.filter(c=>c.b>s.p.x&&c.a<s.exit.x))await traverse(c);await toX(s.exit.x+20);await shot('campaign-'+s.levelIndex+'-exit');await page.keyboard.press('e');await page.waitForTimeout(1300);await shot('campaign-region-'+(s.levelIndex+1));await pause();s=await read();console.log(JSON.stringify({transition:true,level:s.levelIndex,finished:s.finished,stats:s.stats,text:await text()}));}
async function shot(name){await page.screenshot({path:path.join(dir,name+'.png')});}
async function flush(){await json('input-log.json',log);await json('network-modules.json',network);await json('page-errors.json',pageErrors);}
async function integrity(){
  await Promise.allSettled(networkTasks);const end=await hashes();await json('manifest-end.json',end);const names=[...new Set([...Object.keys(startManifest.files),...Object.keys(end.files)])].sort();const changed=names.filter(p=>startManifest.files[p]?.sha256!==end.files[p]?.sha256);
  const responseMismatches=network.filter(r=>startManifest.files[r.path]&&r.normalizedLF&&r.normalizedLF!==startManifest.files[r.path].normalizedLF);const missingModules=coreFiles.filter(f=>f.startsWith('src/')&&f.endsWith('.js')).filter(f=>!network.some(r=>r.path===f&&r.normalizedLF===startManifest.files[f].normalizedLF));
  const result={utc:new Date().toISOString(),declaredCommit,startGit:startManifest.gitHead,endGit:end.gitHead,changed,coreStable:!changed.some(p=>coreFiles.includes(p)),assetsStable:!changed.some(p=>p.startsWith('assets/')),responseMismatches,missingModules,pageErrors,navigations,pass:!changed.length&&!responseMismatches.length&&!missingModules.length&&!pageErrors.length};await json('integrity.json',result);await flush();return result;
}
async function campaign(){
  if(await page.getByRole('button',{name:/Begin the journey/}).count())await page.getByRole('button',{name:/Begin the journey/}).click();const initial=await read();await json('initial-state.json',initial);if(initial.levelIndex!==0||initial.stats.samples||initial.stats.calmed||initial.stats.deaths)throw Error('Fresh zero-progress campaign required');
  for(let level=0;level<5;level++){if((await read()).levelIndex!==level)throw Error('Unexpected chapter');for(let n=0;n<4;n++)await collectNext();await verifyJournal();await advance();}
  const final=await read();if(!final.finished||final.mode!=='ending'||final.stats.samples!==20||final.stats.calmed!==21)throw Error('Full ending contract unmet');await shot('full-campaign-ending');await json('final-state.json',final);await json('full-campaign-input-log.json',log);return{mode:final.mode,finished:final.finished,stats:final.stats,integrity:await integrity()};
}
Object.assign(globalThis,{hopTo,ascend,collectNext,verifyJournal,advance,sleeperBefore,campaign,descendToSoil});
console.log(JSON.stringify({ready:true,runId,dir,git:startManifest.gitHead,text:await text()}));
const rl=readline.createInterface({input:process.stdin});let closed=false;
async function close(){if(closed)return;closed=true;try{await integrity();}catch(error){await json('integrity-error.json',{utc:new Date().toISOString(),error:String(error)});}finally{await context.close();rl.close();process.stdin.pause();}}
process.once('SIGINT',async()=>{await close();process.exit(0);});
for await(const line of rl){if(!line.trim())continue;try{const command=JSON.parse(line);log.push({type:'command',utc:new Date().toISOString(),command});let result;if(command.type==='campaign')result=await campaign();else if(command.type==='eval')result=await eval(`(async()=>{${command.code}\n})()`);else if(command.type==='read')result=await read();else if(command.type==='integrity')result=await integrity();else if(command.type==='close'){await close();break;}await flush();console.log(JSON.stringify({ok:true,result}));}catch(error){await pause();await flush();console.log(JSON.stringify({ok:false,error:String(error),mode:(await read())?.mode}));}}
await close();
