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
 const history=Object.fromEntries(LEVELS.map(level=>[level.id,{samples:level.samples.map(s=>s.id),calmed:level.insects.map(i=>i.id),pickups:[]}]));
 const archive=createGame({version:1,levelIndex:4,history,current:history[LEVELS[4].id],stats:{samples:20,calmed:21,deaths:0,playTime:900}});
 const archiveContext=await browser.newContext({viewport:{width:1280,height:585}});await archiveContext.addInitScript(save=>localStorage.setItem('stillwild.journey.v1',JSON.stringify(save)),serializeGame(archive));
 const archivePage=await archiveContext.newPage();archivePage.on('pageerror',e=>errors.push(e.message));await archivePage.goto('http://127.0.0.1:4178/',{waitUntil:'networkidle'});await archivePage.click('#continue');await archivePage.keyboard.press('Tab');
 for(const level of LEVELS)for(const sample of level.samples){
  const row=archivePage.locator('#journal-pages .journal-entry').filter({has:archivePage.getByRole('heading',{name:sample.name,exact:true})});assert.equal(await row.count(),1,`one archived record: ${sample.name}`);assert.equal(await row.locator('p').innerText(),getFieldNote(level.id,sample));
 }
 await archivePage.locator('#journal-pages').focus();await archivePage.keyboard.press('PageDown');await archivePage.waitForTimeout(150);assert.ok(await archivePage.locator('#journal-pages').evaluate(el=>el.scrollTop)>0,'keyboard can scroll the collected archive');
 await archivePage.getByRole('heading',{name:'Breath moss',exact:true}).scrollIntoViewIfNeeded();await archivePage.screenshot({path:dir+'/journal-history.png'});
 const archiveFooter=await archivePage.locator('#journal-back').boundingBox();assert.ok(archiveFooter.y>=0&&archiveFooter.y+archiveFooter.height<=585);
 await archivePage.keyboard.press('Escape');await archivePage.keyboard.press('Escape');await archivePage.click('#save-quit');await archivePage.click('#begin');await archivePage.click('#confirm-new');
 assert.equal(await archivePage.evaluate(()=>{const s=window.__stillwild.snapshot();return s.stats.samples===0&&s.stats.calmed===0&&s.samples.every(sample=>!sample.collected);}),true,'reading history must not seed the next journey');await archiveContext.close();
 assert.deepEqual(errors,[]);const receipt={scope:'Seeded content/layout fixtures, not campaign evidence',chapters,notes:chapters.reduce((n,c)=>n+c.notes,0),archive:{recorded:20,noDuplicates:true,footerVisible:true,keyboardScroll:true,freshJourneyUnaffected:true},errors};await fs.writeFile(dir+'/journal-content.json',JSON.stringify(receipt,null,2));console.log(JSON.stringify(receipt));
}finally{await browser.close();}
