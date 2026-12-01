// Rendered motion diagnostics use fixture state; they do not count as earned campaign play.
import {chromium} from '../.tools/playwright-core/package/index.mjs';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
const root='http://127.0.0.1:4178/',dir='artifacts/release';await fs.mkdir(dir,{recursive:true});
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--mute-audio']});
try{
 const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/hero-fixture.html',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><style>html,body{margin:0;overflow:hidden;background:#123c3d}canvas{width:100vw;height:100vh;display:block}</style><canvas id="world"></canvas>'}));
 await page.goto(root+'hero-fixture.html');
 const receipt=await page.evaluate(async()=>{
  const [{createGame,updateGame},{createRenderer}]=await Promise.all([import('./src/simulation.js'),import('./src/renderer.js')]);
  const assets={};await Promise.all(Object.entries({canopy:'canopy.jpg',marsh:'marsh.jpg',chasm:'chasm.jpg',crown:'crown.jpg',flora:'flora.png',insects:'insect-atlas-clean.png',ledge:'ledge.png',heroCore:'hero-core.png',heroLimbs:'hero-limbs.png'}).map(async([k,v])=>{const i=new Image();i.src='./assets/'+v;await i.decode();assets[k]=i;}));
  const world=document.getElementById('world'),renderer=createRenderer(world,assets),state=createGame();state.player.invulnerable=0;
  const sheet=document.createElement('canvas');sheet.width=1260;sheet.height=410;const c=sheet.getContext('2d');c.fillStyle='#173d3c';c.fillRect(0,0,sheet.width,sheet.height);
  const poses=[];
  const step=(seconds,input={})=>{for(let n=0;n<Math.round(seconds*120);n++){updateGame(state,input,1/120);if(n%2===0)renderer.render(state,1/60);}renderer.render(state,1/60);};
  const capture=label=>{
   const p=state.player,cam=renderer.camera,z=cam.zoom,index=poses.length,col=index%6,row=Math.floor(index/6),left=col*210,top=row*205;
   const x=(p.x+p.w/2-cam.x)*z,y=(p.y+p.h-cam.y)*z;
   c.drawImage(world,x-60,y-103,120,120,left+15,top+10,180,180);
   c.strokeStyle='#f0b57c';c.lineWidth=1;c.beginPath();c.moveTo(left+18,top+10+103*1.5);c.lineTo(left+192,top+10+103*1.5);c.stroke();
   c.font='12px sans-serif';c.fillStyle='#f1e5c4';c.fillText(label,left+15,top+201);
   poses.push({label,x:p.x,y:p.y,vx:p.vx,vy:p.vy,grounded:p.grounded,feet:p.y+p.h,anim:p.anim,time:state.time});
  };
  step(.6);capture('idle');step(.30,{right:true});capture('run A');step(.12,{right:true});capture('run B');step(.12,{right:true});capture('run C');step(.12,{right:true});capture('run D');step(.20,{left:true});capture('turn / brake');
  step(.25);step(.08,{jump:true});step(.12);capture('short hop');step(.65);step(.32,{jump:true});capture('full jump');step(.25,{jump:true});capture('descending');step(.55);capture('landing');step(.5,{charm:true});capture('charm');step(.35);capture('settled');
  window.heroMotionFixture={state,renderer,assets,world,updateGame};sheet.id='pose-sheet';sheet.style='position:fixed;left:0;top:0;width:1260px;height:410px';document.body.append(sheet);
  return {scope:'Actual renderer with input-driven fixture poses; orange line marks controller foot baseline. Images require visual judgment.',poses,heroImages:{core:[assets.heroCore.width,assets.heroCore.height],limbs:[assets.heroLimbs.width,assets.heroLimbs.height]}};
 });
 await page.locator('#pose-sheet').screenshot({path:dir+'/hero-poses.png'});
 assert.equal(receipt.poses.length,12);assert.ok(receipt.poses.some(p=>!p.grounded));assert.ok(receipt.poses.some(p=>p.vx>250));assert.deepEqual(errors,[]);
 await fs.writeFile(dir+'/hero-motion.json',JSON.stringify({...receipt,errors},null,2));console.log(JSON.stringify({poses:receipt.poses.length,errors,heroImages:receipt.heroImages}));
}finally{await browser.close();}
