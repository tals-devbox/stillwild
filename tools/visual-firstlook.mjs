import { chromium } from 'file:///C:/Users/User/Projects/Stillwild/.tools/playwright-core/package/index.mjs';
import fs from 'node:fs';
import readline from 'node:readline';
const root='C:/Users/User/Projects/Stillwild/artifacts/firstlook';
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--mute-audio']});
const ctx=await browser.newContext({viewport:{width:1365,height:900},deviceScaleFactor:1});
const page=await ctx.newPage();
page.on('pageerror',e=>fs.appendFileSync(root+'/errors.log',String(e)+'\n'));
await page.goto('https://tals-devbox.github.io/stillwild/',{waitUntil:'networkidle'});
await page.screenshot({path:root+'/00-title.png'});
console.log(JSON.stringify({type:'ready',text:await page.locator('body').innerText()}));
const rl=readline.createInterface({input:process.stdin});
for await (const line of rl) {try {const a=JSON.parse(line); if(a.close){await browser.close();break;} if(a.click)await page.getByRole('button',{name:a.click,exact:true}).click();if(a.xy)await page.mouse.click(...a.xy); if(a.press)await page.keyboard.press(a.press);if(a.move)await page.mouse.move(...a.move);if(a.hold){for(const k of a.hold.keys)await page.keyboard.down(k);await page.waitForTimeout(a.hold.ms);for(const k of a.hold.keys)await page.keyboard.up(k);}if(a.wait)await page.waitForTimeout(a.wait);if(a.shot)await page.screenshot({path:root+'/'+a.shot+'.png'});if(a.pause)await page.keyboard.press('Escape');console.log(JSON.stringify({time:new Date().toISOString(),text:await page.locator('body').innerText()}));}catch(e){console.log(JSON.stringify({error:String(e)}));}}
