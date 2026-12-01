import {chromium} from '../.tools/playwright-core/package/index.mjs';
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--mute-audio','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']});
const page=await browser.newPage();await page.setContent('<!doctype html><title>Refresh control</title><p>Animation callback control, no game.</p>');
console.log(JSON.stringify(await page.evaluate(async()=>{let n=0,active=true;function f(){n++;if(active)requestAnimationFrame(f);}requestAnimationFrame(f);const t=performance.now();await new Promise(r=>setTimeout(r,1500));active=false;return{frames:n,wall:performance.now()-t,visible:document.visibilityState,focus:document.hasFocus()};})));
await browser.close();
