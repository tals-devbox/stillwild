// Focused checkpoint-start UI regression, not a fresh campaign or blind-player proof.
import {chromium} from '../.tools/playwright-core/package/index.mjs';
import {createGame,serializeGame} from '../src/simulation.js';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
const state=createGame(),rest=state.checkpoints.find(c=>c.id==='listening-refuge');state.checkpoint={id:rest.id,x:rest.x,y:rest.y-state.player.h};
const save=serializeGame(state),dir='artifacts/release';await fs.mkdir(dir,{recursive:true});
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--mute-audio']});
try{
 const context=await browser.newContext({viewport:{width:1440,height:900}});await context.addInitScript(save=>localStorage.setItem('stillwild.journey.v1',JSON.stringify(save)),save);
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:4178/',{waitUntil:'networkidle'});await page.click('#continue');
 await page.waitForFunction(()=>document.getElementById('encounter-label').textContent==='HOLD E · SOOTHE');
 assert.ok((await page.locator('#encounter-text').innerText()).includes('until the trust bar fills'));
 assert.ok((await page.locator('#encounter-range').innerText()).includes('In song range'));
 await page.screenshot({path:dir+'/insect-ready.png'});
 await page.keyboard.down('e');await page.waitForTimeout(900);await page.screenshot({path:dir+'/insect-listening.png'});await page.waitForTimeout(1450);await page.keyboard.up('e');
 await page.waitForFunction(()=>window.__stillwild.snapshot().stats.calmed===1);
 await page.screenshot({path:dir+'/insect-befriended.png'});
 await page.keyboard.down('ArrowRight');await page.waitForTimeout(1400);await page.keyboard.up('ArrowRight');
 await page.waitForFunction(()=>window.__stillwild.snapshot().stats.samples===1);
 await page.screenshot({path:dir+'/first-culture-ui.png'});
 const result=await page.evaluate(()=>{const s=window.__stillwild.snapshot();return {stats:s.stats,guardian:s.insects[0].state,mode:s.mode};});assert.deepEqual(errors,[]);assert.equal(result.guardian,'calm');
 const receipt={scope:'Checkpoint-start fixture; first friend and culture earned with visible instructions and ordinary keyboard input, no progress seeding',result,errors};await fs.writeFile(dir+'/encounter-ui.json',JSON.stringify(receipt,null,2));console.log(JSON.stringify(receipt));
}finally{await browser.close();}
