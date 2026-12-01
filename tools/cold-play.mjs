// Independent informed playtest harness. Only keyboard/UI progress; state reads are diagnostic.
import { createRequire } from 'node:module';
import fs from 'node:fs/promises';
import readline from 'node:readline';
const require=createRequire(import.meta.url);
const {chromium}=require('../.tools/playwright-core/package/index.js');
const dir=new URL('../artifacts/cold-play/',import.meta.url).pathname.replace(/^\/([A-Z]:)/,'$1');
await fs.mkdir(dir,{recursive:true});
const context=await chromium.launchPersistentContext(dir+'/profile',{executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--mute-audio'],viewport:{width:1440,height:900}});
const page=context.pages()[0]||await context.newPage();
await page.goto('http://127.0.0.1:4178');
const log=[];
const read=()=>page.evaluate(()=>{const s=window.__stillwild?.snapshot();return s&&{mode:s.mode,levelIndex:s.levelIndex,p:s.player,stats:s.stats,insects:s.insects,samples:s.samples,platforms:s.platforms,checkpoint:s.checkpoint,finished:s.finished,exit:s.level.exit,crossings:s.level.crossings};});
const text=()=>page.locator('body').innerText();
async function play(){if((await read())?.mode==='journal')await page.keyboard.press('Escape');if((await read())?.mode==='paused')await page.keyboard.press('Escape');}
async function pause(){if((await read())?.mode==='playing')await page.keyboard.press('Escape');}
async function keys(keys,ms){for(const k of keys)await page.keyboard.down(k);await page.waitForTimeout(ms);for(const k of keys)await page.keyboard.up(k);}
async function toX(x,jump=false){await play();const before=await read(),start=Date.now();let held=null; if(jump)await page.keyboard.down('Space');while(Date.now()-start<6000){const s=await read(),dx=x-s.p.x;const key=Math.abs(dx)<7?null:dx>0?'ArrowRight':'ArrowLeft';if(key!==held){if(held)await page.keyboard.up(held);if(key)await page.keyboard.down(key);held=key;}if(Date.now()-start>550&&jump){await page.keyboard.up('Space');jump=false;}if(Math.abs(dx)<7&&Date.now()-start>950&&s.p.grounded)break;await page.waitForTimeout(35);}if(held)await page.keyboard.up(held);await page.keyboard.up('Space');log.push({type:'toX',x,before,after:await read(),ms:Date.now()-start});}
async function tame(id,limit=18000){
  const nav=await read(),ni=nav.insects.find(i=>i.id===id),g=nav.platforms.find(p=>p.id===ni.perchId);
  if(ni.state!=='calm'&&g&&nav.p.groundId===g.id)await toX(g.x+65,true);
  await play();
  const before=await read(),start=Date.now(),trace=[];
  let jumpAt=Infinity,jumpUntil=0,heldE=false,heldJ=false,last='';
  while(Date.now()-start<limit){
    const s=await read(),i=s.insects.find(i=>i.id===id);
    if(i.state==='calm')break;
    const cue=await text();
    if(i.state!==last){
      trace.push({at:Date.now(),i,p:s.p,cue});
      if(i.state==='attack'){jumpAt=Date.now()+180;jumpUntil=jumpAt+650;}
      last=i.state;
    }
    const j=Date.now()>=jumpAt&&Date.now()<jumpUntil,e=i.state==='recover'&&i.charmable&&i.inCharmRange;
    if(j!==heldJ){trace.push({input:'Space',down:j,at:Date.now(),i,p:s.p,cue});await page.keyboard[j?'down':'up']('Space');heldJ=j;}
    if(e!==heldE){trace.push({input:'e',down:e,at:Date.now(),i,p:s.p,cue});await page.keyboard[e?'down':'up']('e');heldE=e;}
    await page.waitForTimeout(40);
  }
  await page.keyboard.up('Space');await page.keyboard.up('e');
  const after=await read();
  log.push({type:'tame',id,before,after,trace,ms:Date.now()-start,policy:'180ms after observed attack onset;650ms jump;hum clean recovery in range'});
  return {stats:after.stats,insect:after.insects.find(i=>i.id===id),p:after.p};
}
globalThis.hopTo=async(p)=>{const s=await read(),g=s.platforms.find(x=>x.id===s.p.groundId),dx=p.x-s.p.x;if(g&&Math.abs(dx)>165){const pre=Math.max(g.x+35,Math.min(g.x+g.w-65,p.x-Math.sign(dx)*155));if(Math.abs(pre-s.p.x)>20)await toX(pre);}await toX(p.x,true);return(await read()).p.groundId===p.platformId;};
globalThis.ascend=async(sample)=>{for(let n=0;n<28;n++){const s=await read(),at=sample.route.findIndex(p=>p.platformId===s.p.groundId);if(at===sample.route.length-1)return;const target=sample.route[Math.max(0,at+1)];if(at<0)await toX(target.x);await globalThis.hopTo(target);}throw Error('Ascent stalled '+sample.id);};
globalThis.collectNext=async()=>{let s=await read();const sample=s.samples.find(x=>!x.collected);if(!sample)return null;const x0=sample.route[0].x;for(const c of s.crossings.filter(c=>c.b>s.p.x&&c.a<x0)){await toX(c.approachX);for(const p of c.route)await globalThis.hopTo(p);}await globalThis.ascend(sample);const t=await tame(sample.guardId);await toX(sample.x);s=await read();const ok=s.samples.find(x=>x.id===sample.id).collected;await shot('campaign-'+s.levelIndex+'-'+sample.id);await pause();await flush();console.log(JSON.stringify({progress:true,level:s.levelIndex,sample:sample.id,collected:ok,tamed:t.insect.state,stats:s.stats}));if(!ok)throw Error('Sample not earned '+sample.id);return ok;};
globalThis.advance=async()=>{let s=await read();for(const c of s.crossings.filter(c=>c.b>s.p.x&&c.a<s.exit.x)){await toX(c.approachX);for(const p of c.route)await globalThis.hopTo(p);}await toX(s.exit.x+20);await shot('campaign-'+s.levelIndex+'-exit');await page.keyboard.press('e');await page.waitForTimeout(1300);await shot('campaign-region-'+(s.levelIndex+1));await pause();s=await read();console.log(JSON.stringify({transition:true,level:s.levelIndex,stats:s.stats,text:await text()}));};
async function shot(name){await page.screenshot({path:dir+'/'+name+'.png'});}
async function flush(){await fs.writeFile(dir+'/input-log.json',JSON.stringify(log,null,2));}
console.log(JSON.stringify({ready:true,text:await text()}));
const rl=readline.createInterface({input:process.stdin});
process.once('SIGINT',async()=>{await flush();await context.close();process.exit(0);});
for await(const line of rl){try{const command=JSON.parse(line);let result;
if(command.type==='begin'){await page.getByRole('button',{name:/Begin the journey|Continue the journey/}).click();result=await text();}
else if(command.type==='eval'){result=await eval(`(async()=>{${command.code}\n})()`);}
else if(command.type==='read'){const s=await read();result={...s,platforms:undefined,crossings:undefined,samples:s.samples.map(x=>({id:x.id,collected:x.collected,route:x.route,x:x.x,y:x.y})),insects:s.insects.map(x=>({id:x.id,state:x.state,phase:x.phase,calm:x.calm,x:x.x,y:x.y,warningDuration:x.warningDuration,charmable:x.charmable}))};}
else if(command.type==='close'){await flush();await context.close();break;}
await flush();console.log(JSON.stringify({ok:true,result}));}catch(e){await pause();await flush();console.log(JSON.stringify({ok:false,error:String(e)}));}}
await context.close();
rl.close();
process.stdin.pause();
