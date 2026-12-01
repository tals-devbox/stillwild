// UI regression diagnostics. Seeded saves below are fixtures, never campaign evidence.
import {chromium} from '../.tools/playwright-core/package/index.mjs';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createGame,serializeGame} from '../src/simulation.js';
const base=process.env.STILLWILD_URL||'http://127.0.0.1:4178/';
const dir='artifacts/release';await fs.mkdir(dir,{recursive:true});
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--mute-audio']});
const results=[],errors=[];
async function open(save=null,viewport={width:1440,height:900},failSave=false){
 const context=await browser.newContext({viewport});
 await context.addInitScript(({save,failSave})=>{
  if(save)localStorage.setItem('stillwild.journey.v1',JSON.stringify(save));
  if(failSave){const set=Storage.prototype.setItem;Storage.prototype.setItem=function(key,value){if(key==='stillwild.journey.v1')throw new DOMException('Diagnostic storage failure','QuotaExceededError');return set.call(this,key,value);};}
 },{save,failSave});
 const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 await page.goto(base,{waitUntil:'networkidle'});return {page,context};
}
const mode=page=>page.evaluate(()=>window.__stillwild.snapshot().mode);
try{
 let {page,context}=await open();
 assert.equal(await page.evaluate(()=>document.activeElement.id),'begin');
 await page.keyboard.press('Space');await page.waitForTimeout(900);assert.equal(await mode(page),'playing');
 const x=await page.evaluate(()=>window.__stillwild.snapshot().player.x);
 await page.keyboard.down('ArrowRight');await page.waitForTimeout(1100);await page.keyboard.up('ArrowRight');
 assert.ok(await page.evaluate(()=>window.__stillwild.snapshot().player.x)>x+100,'normal input advances actual rendered app');
 await page.keyboard.press('Escape');await page.click('#fullscreen');await page.waitForFunction(()=>!!document.fullscreenElement);assert.equal(await page.locator('#fullscreen').innerText(),'Leave fullscreen');await page.evaluate(()=>document.exitFullscreen());await page.waitForFunction(()=>document.getElementById('fullscreen').textContent==='Enter fullscreen');await page.locator('#volume').focus();await page.keyboard.press('ArrowLeft');await page.keyboard.press('Escape');assert.equal(await mode(page),'playing');
 await page.keyboard.press('Escape');await page.locator('#keep-controls').check();await page.keyboard.press('Escape');assert.equal(await mode(page),'playing');assert.equal(await page.locator('#controls-hint').isVisible(),true);
 await page.keyboard.press('Tab');assert.equal(await mode(page),'journal');
 await page.keyboard.press('Tab');assert.equal(await mode(page),'journal');assert.notEqual(await page.evaluate(()=>document.activeElement.id),'pause-toggle');
 await page.screenshot({path:dir+'/journal-desktop.png'});await page.keyboard.press('Escape');assert.equal(await mode(page),'playing');
 await page.keyboard.press('Escape');await page.click('#save-quit');assert.equal(await mode(page),'title');assert.equal(await page.evaluate(()=>document.querySelector('.title-actions').firstElementChild.id),'continue');assert.equal(await page.locator('#continue').evaluate(e=>e.classList.contains('primary')),true);
 await page.click('#begin');assert.equal(await page.locator('#new-confirm').evaluate(e=>e.open),true);await page.keyboard.press('Escape');assert.equal(await page.locator('#new-confirm').evaluate(e=>e.open),false);
 await page.click('#continue');assert.equal(await mode(page),'playing');results.push('Keyboard start/movement, menu Escape, journal focus, save/continue and cancel-new passed');await context.close();

 const chapter=createGame({version:1,levelIndex:2,stats:{samples:8,calmed:8,playTime:400},current:{samples:[],calmed:['sleeper'],pickups:[]}});
 ({page,context}=await open(serializeGame(chapter),{width:1280,height:585}));await page.click('#continue');await page.waitForTimeout(400);assert.equal(await page.evaluate(()=>window.__stillwild.snapshot().levelIndex),2);
 await page.keyboard.press('Tab');
 const bounds=await page.locator('#journal-back').boundingBox();assert.ok(bounds.y>=0&&bounds.y+bounds.height<=585,'journal footer is visible in short viewport');await page.screenshot({path:dir+'/journal-short.png'});
 results.push('Restored chapter and short-viewport journal footer passed');await context.close();

 const finished=createGame({version:1,levelIndex:4,finished:true,stats:{samples:20,calmed:21,deaths:0,playTime:1000},current:{samples:[],calmed:[],pickups:[]}});
 ({page,context}=await open(serializeGame(finished),{width:1280,height:585}));await page.click('#continue');await page.waitForFunction(()=>window.__stillwild.snapshot().mode==='ending');
 assert.equal(await page.evaluate(()=>window.__stillwild.snapshot().player.charming),false);assert.equal(await page.evaluate(()=>window.__stillwild.snapshot().player.vx),0);
 await page.locator('#ending-explore').scrollIntoViewIfNeeded();await page.screenshot({path:dir+'/ending-short.png'});await page.click('#ending-explore');assert.equal(await mode(page),'playing');
 const before=await page.evaluate(()=>window.__stillwild.snapshot());await page.keyboard.down('ArrowRight');await page.waitForTimeout(650);await page.keyboard.up('ArrowRight');const after=await page.evaluate(()=>window.__stillwild.snapshot());assert.ok(after.player.x>before.player.x+50);assert.equal(after.stats.playTime,before.stats.playTime);assert.equal(after.player.energy,100);
 results.push('Ending idle state, reachable controls and post-ending movement passed');await context.close();

 ({page,context}=await open(null,{width:1440,height:900},true));await page.click('#begin');await page.waitForTimeout(300);assert.equal(await page.locator('#save-warning').isVisible(),true);await page.keyboard.press('Escape');await page.click('#save-quit');assert.equal(await mode(page),'paused');results.push('Blocked storage shows persistent warning and retains live journey on failed save/quit');await context.close();

 ({page,context}=await open(null,{width:390,height:844}));await page.screenshot({path:dir+'/title-narrow.png'});await page.click('#begin');await page.waitForTimeout(500);await page.keyboard.press('Escape');await page.locator('#save-quit').scrollIntoViewIfNeeded();await page.screenshot({path:dir+'/pause-narrow.png'});assert.equal(await page.locator('#save-quit').isVisible(),true);results.push('Narrow viewport title and scrollable pause controls inspected');await context.close();
 assert.deepEqual(errors,[]);console.log(JSON.stringify({base,results,errors},null,2));await fs.writeFile(dir+'/ui-check.json',JSON.stringify({base,fixtureScope:'Regression diagnostics; no seeded state counts as campaign play',results,errors},null,2));
}finally{await browser.close();}
