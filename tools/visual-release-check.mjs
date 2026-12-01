// Isolated renderer diagnostics: deliberately authored fixture states, not playthrough proof.
import {chromium} from '../.tools/playwright-core/package/index.mjs';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
const base=process.env.STILLWILD_URL||'http://127.0.0.1:4178/';
const dir='artifacts/release';await fs.mkdir(dir,{recursive:true});
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--mute-audio']});
try{
 const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/render-fixture.html',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><style>html,body{margin:0;overflow:hidden;background:#123c3d}canvas{width:100vw;height:100vh;display:block}</style><canvas id="world"></canvas>'}));
 await page.goto(new URL('render-fixture.html',base).href);
 await page.evaluate(async()=>{
  const [{createGame},{createRenderer}]=await Promise.all([import('./src/simulation.js'),import('./src/renderer.js')]);
  const assets={};await Promise.all(Object.entries({canopy:'canopy.jpg',marsh:'marsh.jpg',chasm:'chasm.jpg',crown:'crown.jpg',flora:'flora.png',insects:'insect-atlas-clean.png',ledge:'ledge.png',heroCore:'hero-core.png',heroLimbs:'hero-limbs.png',heartwood:'heartbloom.png'}).map(async([k,v])=>{const i=new Image();i.src='./assets/'+v;await i.decode();assets[k]=i;}));
  const renderer=createRenderer(document.getElementById('world'),assets);
  window.fixture={createGame,renderer,state:null};
  window.drawFixture=(levelIndex,bridgeX=null)=>{
   const f=window.fixture,s=f.createGame({version:1,levelIndex,current:{samples:[],calmed:bridgeX===null?[]:['sleeper'],pickups:[]}});
   const sample=s.samples[0],platform=s.platforms.find(p=>p.id===sample.route.at(-1).platformId);
   Object.assign(s.player,{x:bridgeX??platform.x+55,y:(bridgeX===null?platform.y:1068)-62,grounded:true,groundId:bridgeX===null?platform.id:'sleeper-bridge',facing:1,vx:0,vy:0,anim:1.1,invulnerable:0});
   s.time=40;s.reducedMotion=false;f.state=s;for(let n=0;n<100;n++){s.time+=1/60;f.renderer.render(s,1/60);}return {level:s.level.name,x:s.player.x,feet:s.player.y+s.player.h,camera:{...f.renderer.camera}};
  };
 });
 const results=[];
 for(let i=0;i<5;i++){results.push(await page.evaluate(i=>window.drawFixture(i),i));await page.screenshot({path:dir+`/biome-${i+1}.png`});}
 const previewBefore=await page.evaluate(()=>{const f=window.fixture,s=f.createGame(),sample=s.samples[0],summit=s.platforms.find(p=>p.id===sample.route.at(-1).platformId);Object.assign(s.player,{x:summit.x+summit.w-85,y:summit.y-s.player.h,grounded:true,groundId:summit.id,vx:180,vy:0,invulnerable:0});s.time=40;f.state=s;for(let n=0;n<100;n++)f.renderer.render(s,1/60);return f.renderer.camera.y;});
 await page.screenshot({path:dir+'/descent-before.png'});
 const previewAfter=await page.evaluate(()=>{const f=window.fixture;f.state.samples[0].collected=true;for(let n=0;n<100;n++)f.renderer.render(f.state,1/60);return f.renderer.camera.y;});assert.ok(previewAfter>previewBefore+35&&previewAfter<=previewBefore+111,'collected exit previews lower leaves without an excessive pan');
 await page.screenshot({path:dir+'/descent-preview.png'});
 await page.evaluate(()=>{const f=window.fixture,s=f.createGame(),insect=s.insects[0],summit=s.platforms.find(p=>p.id===insect.perchId);Object.assign(s.player,{x:insect.homeX-110,y:summit.y-s.player.h,grounded:true,groundId:summit.id,vx:0,vy:0,invulnerable:0});insect.state='warning';insect.telegraph=.95;s.encounter={id:insect.id,cue:'jump'};s.time=40;f.state=s;for(let n=0;n<100;n++)f.renderer.render(s,1/60);});
 await page.screenshot({path:dir+'/guardian-jump.png'});
 for(const [label,x] of [['left',5050],['middle',5650],['right',6230]]){
  const result=await page.evaluate(x=>window.drawFixture(2,x),x);assert.equal(result.feet,1068);results.push({bridge:label,...result});await page.screenshot({path:dir+`/bridge-${label}.png`});
 }
 // Real simulation across the full already-earned bridge; no position writes inside the traverse.
 const crossing=await page.evaluate(async()=>{
  const {updateGame}=await import('./src/simulation.js'),f=window.fixture;window.drawFixture(2,5010);const s=f.state,before=s.player.x;
  const contacts=[];for(let n=0;n<530;n++){updateGame(s,{right:true},1/120);if(n%30===0){f.renderer.render(s,1/60);contacts.push({x:s.player.x,feet:s.player.y+s.player.h,ground:s.player.groundId});}}
  f.renderer.render(s,1/60);return {before,after:s.player.x,deaths:s.stats.deaths,contacts};
 });
 assert.ok(crossing.after>6370);assert.equal(crossing.deaths,0);assert.ok(crossing.contacts.filter(p=>p.x>5050&&p.x<6200).every(p=>p.ground==='sleeper-bridge'&&p.feet===1068));
 await page.screenshot({path:dir+'/bridge-walk.png'});
 const ending=await page.evaluate(()=>{
  const f=window.fixture,s=f.createGame({version:1,levelIndex:4,current:{samples:[],calmed:[],pickups:[]}});
  Object.assign(s.player,{x:s.level.exit.x-100,y:s.level.groundY-s.player.h,grounded:true,vx:0,vy:0,invulnerable:0});s.time=50;f.state=s;
  for(let n=0;n<100;n++){s.time+=1/60;f.renderer.render(s,1/60);}return {location:s.level.name,playerX:s.player.x,rootX:s.level.exit.x};
 });
 await page.screenshot({path:dir+'/heartbloom-dormant.png'});
 await page.evaluate(()=>{const f=window.fixture;f.state.finished=true;for(let n=0;n<110;n++)f.renderer.render(f.state,1/60);});
 await page.screenshot({path:dir+'/heartbloom-restored.png'});assert.deepEqual(errors,[]);
 const receipt={scope:'Renderer fixtures, guardian cue, descent preview, dormant/restored finale and focused physics crossing of an already-earned bridge; not fresh campaign evidence',base,results,descentPreview:{before:previewBefore,after:previewAfter},crossing,ending,errors};await fs.writeFile(dir+'/visual-check.json',JSON.stringify(receipt,null,2));console.log(JSON.stringify(receipt));
}finally{await browser.close();}
