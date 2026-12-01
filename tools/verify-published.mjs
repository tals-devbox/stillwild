import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const base=process.env.STILLWILD_URL||'https://tals-devbox.github.io/stillwild/';
const files=['index.html','style.css','src/main.js','src/field-notes.js','src/simulation.js','src/levels.js','src/renderer.js','src/paint.js','src/audio.js','assets/icon.svg','assets/canopy.jpg','assets/marsh.jpg','assets/chasm.jpg','assets/crown.jpg','assets/flora.png','assets/insect-atlas-clean.png','assets/ledge.png','assets/hero-core.png','assets/hero-limbs.png','assets/heartbloom.png',...['field','marsh','chasm','heartbloom'].map(k=>`assets/audio/stillwild-${k}-score.mp3`)];
const hash=(data,file)=>createHash('sha256').update(/\.(html|css|js|svg)$/.test(file)?data.toString('utf8').replace(/\r\n/g,'\n'):data).digest('hex');
const checks=[];
for(let start=0;start<files.length;start+=4){
 const batch=await Promise.all(files.slice(start,start+4).map(async file=>{
  const local=await fs.readFile(new URL('../'+file,import.meta.url));
  const response=await fetch(new URL(file,base),{cache:'no-store',signal:AbortSignal.timeout(30000)});
  const remote=Buffer.from(await response.arrayBuffer());
  return {file,status:response.status,bytes:remote.length,sha256:hash(remote,file),expected:hash(local,file),match:response.ok&&hash(remote,file)===hash(local,file)};
 }));checks.push(...batch);
}
const receipt={date:new Date().toISOString(),base,sourceCommit:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),textHashConvention:'UTF-8 with CRLF normalized to LF; binary assets exact bytes',checks};
await fs.mkdir(new URL('../artifacts/release/',import.meta.url),{recursive:true});await fs.writeFile(new URL('../artifacts/release/public-check.json',import.meta.url),JSON.stringify(receipt,null,2));
console.log(JSON.stringify({base,sourceCommit:receipt.sourceCommit,resources:checks.length,matched:checks.filter(c=>c.match).length,failures:checks.filter(c=>!c.match)},null,2));
if(checks.some(c=>!c.match))process.exitCode=1;
