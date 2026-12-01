// Seeded journal fixtures validate content/layout only, never earned-campaign progress.
import {chromium} from '../.tools/playwright-core/package/index.mjs';
import {createGame,serializeGame} from '../src/simulation.js';
import {LEVELS} from '../src/levels.js';
import {getFieldNote} from '../src/field-notes.js';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
const dir='artifacts/release';await fs.mkdir(dir,{recursive:true});
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--mute-audio']});
const errors=[],chapters=[];
try{
 for(let index=0;index<LEVELS.length;index++){
  const level=LEVELS[index],state=createGame({version:1,levelIndex:index,stats:{samples:(index+1)*4,calmed:LEVELS.slice(0,index+1).reduce((n,l)=>n+l.insects.length,0),deaths:0,playTime:600},current:{samples:level.samples.map(s=>s.id),calmed:level.insects.map(i=>i.id),pickups:[]}});
  const context=await browser.newContext({viewport:{width:1280,height:585}});await context.addInitScript(save=>localStorage.setItem('stillwild.journey.v1',JSON.stringify(save)),serializeGame(state));
  const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));await page.goto('http://127.0.0.1:4178/',{waitUntil:'networkidle'});await page.click('#continue');await page.keyboard.press('Tab');
  for(let i=0;i<level.samples.length;i++){
   const row=page.locator('#journal-pages .journal-entry').nth(i);
   assert.equal(await row.locator('h3').innerText(),level.samples[i].name);
   assert.equal(await row.locator('p').innerText(),getFieldNote(level.id,level.samples[i]));
  }
  const footer=await page.locator('#journal-back').boundingBox();assert.ok(footer.y>=0&&footer.y+footer.height<=585);
  await page.screenshot({path:dir+`/field-notes-${index+1}.png`});chapters.push({name:level.name,notes:level.samples.length,footerVisible:true});await context.close();
 }
 assert.deepEqual(errors,[]);const receipt={scope:'Seeded content/layout fixtures, not campaign evidence',chapters,notes:chapters.reduce((n,c)=>n+c.notes,0),errors};await fs.writeFile(dir+'/journal-content.json',JSON.stringify(receipt,null,2));console.log(JSON.stringify(receipt));
}finally{await browser.close();}
