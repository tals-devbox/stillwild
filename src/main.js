import {createGame,updateGame,serializeGame,restartCheckpoint,getObjective,PHYSICS} from './simulation.js';
import {LEVELS} from './levels.js';
import {createRenderer} from './renderer.js';
import {createAudio} from './audio.js';
import {getFieldNote} from './field-notes.js';

const $=id=>document.getElementById(id);
const setText=(id,value)=>{const text=String(value);if($(id).textContent!==text)$(id).textContent=text;};
const SAVE='stillwild.journey.v1',SETTINGS='stillwild.settings.v1';
const read=(key,fallback=null)=>{try{return JSON.parse(localStorage.getItem(key))??fallback;}catch{return fallback;}};
const write=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value));return true;}catch{return false;}};
let settings={muted:false,volume:.45,controls:false,reducedMotion:matchMedia('(prefers-reduced-motion: reduce)').matches,...read(SETTINGS,{})};
let saved=read(SAVE),state=createGame(),mode='title',returnMode='playing',audio=createAudio(),lastFrame=performance.now(),accumulator=0,lastSave=0,chapterTimer=0,lastChapter=-1,hasStarted=false,endingDismissed=false,lastAnnounced='';
const assets={};
for(const [name,file] of Object.entries({canopy:'canopy.jpg',marsh:'marsh.jpg',chasm:'chasm.jpg',crown:'crown.jpg',flora:'flora.png',insects:'insect-atlas-clean.png',ledge:'ledge.png',heroCore:'hero-core.png',heroLimbs:'hero-limbs.png',heartwood:'heartbloom.png'})){
 const image=new Image();image.decoding='async';image.fetchPriority=name==='canopy'?'high':'auto';image.onload=()=>{assets[name]=image;};image.src=`./assets/${file}`;
}
const renderer=createRenderer($('world'),assets);
addEventListener('resize',()=>renderer.resize());
const held=new Set(),pressed=new Set(),touch=new Set();
const show=(id,on)=>$(id).classList.toggle('hidden',!on);
const safeAudio=(method,...args)=>{try{const result=audio[method]?.(...args);return result?.catch?result.catch(error=>console.warn('Audio:',error.message)):result;}catch(error){console.warn('Audio:',error.message);}};
const saveSettings=()=>write(SETTINGS,settings);
function updateSettings(){
 safeAudio('setMuted',settings.muted);safeAudio('setVolume',settings.volume);
 $('title-sound').textContent=settings.muted?'♪ Sound off':'♪ Sound on';
 $('title-sound').setAttribute('aria-pressed',String(!settings.muted));
 if($('ending-sound'))$('ending-sound').textContent=settings.muted?'Enable sound':'Mute sound';
 $('sound-toggle').textContent=settings.muted?'♩':'♪';$('sound-toggle').setAttribute('aria-label',settings.muted?'Enable sound':'Mute sound');
 $('volume').value=Math.round(settings.volume*100);$('keep-controls').checked=settings.controls;$('reduce-motion').checked=settings.reducedMotion;
 document.body.classList.toggle('reduced-motion',settings.reducedMotion);state.reducedMotion=settings.reducedMotion;
 show('controls-hint',mode==='playing'&&(settings.controls||state.stats.playTime<40));
}
function refreshTitle(){
 saved=read(SAVE);
 show('continue',!!saved);
 $('continue').classList.toggle('primary',!!saved);$('continue').classList.toggle('secondary',!saved);
 $('begin').classList.toggle('primary',!saved);$('begin').classList.toggle('secondary',!!saved);
 const actions=$('begin').parentElement;actions.insertBefore(saved?$('continue'):$('begin'),actions.firstChild);
 $('continue-chapter').textContent=saved?(LEVELS[saved.levelIndex]?.name||'Saved journey'):'';
 $('begin').innerHTML=saved?'Begin anew <span aria-hidden="true">→</span>':'Begin the journey <span aria-hidden="true">→</span>';
}
function clearInput(){held.clear();pressed.clear();touch.clear();document.querySelectorAll('[data-input]').forEach(el=>el.classList.remove('active'));}
function setMode(next){
 mode=next;clearInput();accumulator=0;
 $('hud').inert=next!=='playing';
 show('title-screen',next==='title');show('pause-screen',next==='paused');show('journal-screen',next==='journal');show('ending-screen',next==='ending');
 for(const id of ['hud','objective'])show(id,next==='playing'||next==='paused'||next==='journal');
 show('message',next==='playing'&&state.messageTime>0&&!!state.message);show('encounter-hint',false);
 show('touch-controls',next==='playing'&&matchMedia('(pointer:coarse)').matches);
 if(next!=='playing')show('chapter-reveal',false);
 if(next==='playing'){safeAudio('resume');$('world').focus({preventScroll:true});}else if(next!=='ending')safeAudio('suspend');
 if(next==='paused')$('resume').focus({preventScroll:true});
 if(next==='journal')$('close-journal').focus({preventScroll:true});
 if(next==='ending')$('ending-explore').focus({preventScroll:true});
 if(next==='title')(saved?$('continue'):$('begin')).focus({preventScroll:true});
 updateSettings();
}
async function startJourney(useSave){
 state=createGame(useSave?read(SAVE):null);state.reducedMotion=settings.reducedMotion;
 lastChapter=-1;chapterTimer=0;endingDismissed=false;hasStarted=true;lastSave=state.time;
 safeAudio('setScene',state.levelIndex);
 const unlock=safeAudio('unlock');
 updateSettings();setMode('playing');
 // Device initialization must not trap a player on the title screen.
 Promise.resolve(unlock).then(()=>safeAudio(mode==='playing'||mode==='ending'?'resume':'suspend'));
 saveJourney();
}
function saveJourney(){if(!hasStarted)return true;const ok=write(SAVE,serializeGame(state));state.saveUnavailable=!ok;show('save-warning',!ok);lastSave=state.time;return ok;}
function toTitle(){if(!saveJourney())return;safeAudio('suspend');refreshTitle();setMode('title');}
function toggleMute(){settings.muted=!settings.muted;saveSettings();updateSettings();}
function pause(){if(mode==='playing'){saveJourney();setMode('paused');}else if(mode==='paused')setMode('playing');}
function journal(){
 if(mode==='journal'){setMode(returnMode);return;}
 if(mode!=='playing'&&mode!=='paused')return;
 returnMode=mode;renderJournal();setMode('journal');
}
const escapeHTML=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// Current specimens first; earlier pages reflect only recorded discoveries.
function specimenEntry(sample,levelId,collected=sample.collected){
 const title=collected?sample.name:'Unrecorded specimen';
 const description=collected?(sample.description||sample.note||getFieldNote(levelId,sample)||specimenNote(sample.kind)):(sample.hint||'Follow the golden field markers. Living samples shimmer above the trail.');
 return `<article class="journal-entry ${collected?'':'unfound'}"><span class="specimen" aria-hidden="true">${collected?'❧':'◇'}</span><div><h3>${escapeHTML(title)}</h3><p>${escapeHTML(description)}</p></div></article>`;
}
function renderJournal(){
 $('journal-location').textContent=`${state.levelIndex+1} / ${LEVELS.length} · ${state.level.name}`;
 const entries=state.samples.map(sample=>specimenEntry(sample,state.level.id));
 const calm=state.insects.filter(insect=>insect.state==='calm');
 if(calm.length)entries.push(`<article class="journal-entry"><span class="specimen">ஐ</span><div><h3>${calm.length} friends in this region</h3><p>A lowered body and pale green eyes mean trust. Some follow your song. The great glassroot sleeper lays its body across the ravine.</p></div></article>`);
 const earlier=LEVELS.slice(0,state.levelIndex).map(level=>{
  const recorded=state.history[level.id]?.samples;
  return {level,samples:Array.isArray(recorded)?level.samples.filter(sample=>recorded.includes(sample.id)):[]};
 }).filter(group=>group.samples.length);
 if(earlier.length){
  entries.push('<p class="journal-divider">Earlier field notes</p>');
  for(const group of earlier){
   entries.push(`<p class="journal-origin">${escapeHTML(group.level.name)}</p>`);
   entries.push(...group.samples.map(sample=>specimenEntry(sample,group.level.id,true)));
  }
 }
 entries.push('<article class="journal-entry"><span class="specimen">◉</span><div><h3>Working in the spores</h3><p>Rest at the breathing flowers to refill. Amber pods carry spare energy. When an insect flares, step or jump aside. Hold E or X while it rests to answer its call. Down or S drops through a branch. A fall returns you to your last rest; your field notes and friendships remain.</p></div></article>');
 $('journal-pages').innerHTML=entries.join('');
 $('journal-stats').textContent=`${state.stats.samples} samples recorded · ${state.stats.calmed} insects calmed · ${formatTime(state.stats.playTime)} on the trail`;
}

function specimenNote(kind){return ({fern:'A young frond stores clean moisture beneath its curled tip. The older leaves shelter a whole smaller forest.',spore:'The spores are dangerous to us, but carry new growth between the roots. Keep the sample sealed.',flower:'Its pale glow follows the breath of the canopy. Insects gather here after the rain.',crystal:'Glassroot carries water deep beneath the ravine. Its clear fibres bend without breaking.'})[kind]||'A living piece of this place. Sealed gently, with its roots and the smallest creatures left undisturbed.';}
function formatTime(t){const m=Math.floor(t/60);return `${m}:${String(Math.floor(t%60)).padStart(2,'0')}`;}
function updateHUD(){
 const p=state.player,energy=Math.max(0,Math.min(100,p.energy));
 setText('energy-label',Math.ceil(energy));const energyWidth=`${Math.round(energy*10)/10}%`;if($('energy-fill').style.width!==energyWidth)$('energy-fill').style.width=energyWidth;
 document.querySelector('.breather-card').classList.toggle('low',energy<25);
 const got=state.samples.filter(s=>s.collected).length,required=state.level.requiredSamples??state.samples.length;
 setText('sample-count',`${got} / ${required}`);
 const objective=getObjective(state);setText('objective-text',typeof objective==='string'?objective:(objective?.text||'Follow the trail.'));
 if(state.levelIndex!==lastChapter){
  lastChapter=state.levelIndex;safeAudio('setScene',lastChapter);
  $('chapter-number').textContent=`FIELD NOTE ${String(lastChapter+1).padStart(2,'0')}`;$('chapter-name').textContent=state.level.name;
  $('reveal-number').textContent=`CHAPTER ${['I','II','III','IV','V'][lastChapter]||lastChapter+1}`;$('reveal-name').textContent=state.level.name;
  $('chapter-reveal').classList.remove('hidden');$('chapter-reveal').style.animation='none';void $('chapter-reveal').offsetWidth;$('chapter-reveal').style.animation='';chapterTimer=5;saveJourney();
 }
 const encounter=updateEncounterHint();
 if(state.messageTime>0&&state.message&&mode==='playing'&&!encounter){
  if(lastAnnounced!==state.message){$('message').textContent=state.message;lastAnnounced=state.message;}
  show('message',true);$('message').classList.toggle('fade',state.messageTime<.5);
 }else show('message',false);
 show('controls-hint',mode==='playing'&&(settings.controls||state.stats.playTime<40));
}
function updateEncounterHint(){
 const p=state.player;
 const nearby=state.insects.filter(i=>i.state!=='calm').map(i=>({i,d:Math.hypot((i.x+i.w/2)-(p.x+p.w/2),(i.y+i.h/2)-(p.y+p.h/2))})).sort((a,b)=>a.d-b.d)[0];
 if(mode!=='playing'||!nearby||nearby.d>460){show('encounter-hint',false);return false;}
 const {i,d}=nearby;let label='GIVE IT ROOM',text='Approach gently. Watch its feelers before you play.';
 if(i.state==='warning'){label='MAKE ROOM';text='Watch its feelers. Prepare to jump before it lunges.';}
 else if(i.state==='attack'){label='STAY CLEAR';text='Let it pass. Answer when its feelers soften.';}
 else if(i.state==='recover'){
  if(i.charmable===false||i.hitThisPass){label='LET IT SETTLE';text='That charge startled you both. Dodge the next one, then play.';}
  else if(i.inCharmRange===false||d>PHYSICS.charmRange){label='IT IS LISTENING';text='Step closer, then hold E or X to answer its call.';}
  else{label='HOLD E · SOOTHE';text=p.charming?'Keep your song steady. Trust lasts between calls.':'Its feelers are soft. Hold E or X now.';}
 }
 const context=state.encounter?.id===i.id?state.encounter:null;
 if(context){label=({brace:'MAKE ROOM',jump:'JUMP NOW',avoid:'STAY CLEAR',settle:'LET IT SETTLE',approach:'MOVE CLOSER',listen:'HOLD E · SOOTHE',listening:'KEEP YOUR SONG STEADY'})[context.cue]||label;text=context.text||text;}
 if(i.firstGuardian&&context?.cue==='listen')text='Hold E without releasing until the trust bar fills. Your song takes about two seconds.';
 if(i.firstGuardian&&context?.cue==='listening')text='Keep E held until the bar fills. It is staying to listen.';
 setText('encounter-label',label);setText('encounter-text',text);
 const trust=Math.round(Math.max(0,Math.min(1,i.calm||0))*100);
 setText('encounter-progress',`${trust}% trust`);$('trust-fill').style.width=`${trust}%`;if($('trust-meter').getAttribute('aria-valuenow')!==String(trust))$('trust-meter').setAttribute('aria-valuenow',String(trust));
 const blocked=i.state==='recover'&&!!i.hitThisPass,inRange=d<PHYSICS.charmRange;
 const stage=i.state==='recover'&&!blocked?'song':context?.cue==='jump'||i.state==='attack'?'dodge':'watch';
 for(const step of document.querySelectorAll('.encounter-sequence [data-stage]'))step.classList.toggle('current',step.dataset.stage===stage);
 setText('encounter-range',blocked?'Wait for the next clean pass.':i.state==='recover'?(inRange?'In song range · hold until the bar fills.':'Outside song range · move closer while it rests.'):'Let its rush pass, then answer with your song.');
 $('encounter-range').classList.toggle('ready',i.state==='recover'&&!blocked&&inRange);
 $('encounter-hint').dataset.phase=i.state;show('encounter-hint',true);return true;
}
function finish(){
 state.player.charming=false;state.player.vx=0;
 saveJourney();$('ending-stats').innerHTML=`<div><strong>${state.stats.samples}</strong><span>LIVING SAMPLES</span></div><div><strong>${state.stats.calmed}</strong><span>INSECTS CALMED</span></div><div><strong>${formatTime(state.stats.playTime)}</strong><span>ON THE TRAIL</span></div>`;
 setMode('ending');safeAudio('resume');safeAudio('event',{type:'ending',x:state.player.x,y:state.player.y});
}
const movementKeys=new Set(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space','KeyA','KeyD','KeyW','KeyS','KeyE','KeyX','KeyJ','Tab','Escape','KeyM','KeyH','KeyF']);
addEventListener('keydown',e=>{
 const textEntry=(e.target instanceof HTMLInputElement&&!['range','checkbox','radio','button','submit'].includes(e.target.type))||e.target instanceof HTMLTextAreaElement||e.target.isContentEditable;
 if(textEntry&&e.code!=='Escape')return;
 if($('new-confirm').open){if(e.code==='Escape'){$('new-confirm').close();e.preventDefault();}return;}
 if(e.code==='Escape'&&!e.repeat){e.preventDefault();if(mode==='journal')setMode(returnMode);else pause();return;}
 if(mode==='playing'){
  if(movementKeys.has(e.code))e.preventDefault();
  if(!held.has(e.code))pressed.add(e.code);held.add(e.code);
  if(e.code==='Tab'&&!e.repeat){journal();return;}
 }
 if(e.repeat)return;
 if(e.code==='KeyM')toggleMute();
 if(e.code==='KeyH'){settings.controls=!settings.controls;saveSettings();updateSettings();}
 if(e.code==='KeyF')toggleFullscreen();
});
addEventListener('keyup',e=>{held.delete(e.code);if(mode==='playing'&&movementKeys.has(e.code))e.preventDefault();});
addEventListener('blur',()=>{clearInput();if(mode==='playing')pause();});
document.addEventListener('visibilitychange',()=>{if(document.hidden){saveJourney();if(mode==='playing')pause();safeAudio('suspend');}else if(mode==='ending')safeAudio('resume');});
addEventListener('pagehide',saveJourney);
function getInput(){
 const gamepad=[...(navigator.getGamepads?.()||[])].find(Boolean),axis=gamepad?.axes[0]||0;
 const gpJump=!!gamepad?.buttons[0]?.pressed,gpCharm=!!gamepad?.buttons[2]?.pressed;
 if(gpJump&&!previousGPJump)pressed.add('GamepadJump');previousGPJump=gpJump;
 return {left:held.has('ArrowLeft')||held.has('KeyA')||touch.has('left')||axis<-.25,right:held.has('ArrowRight')||held.has('KeyD')||touch.has('right')||axis>.25,
 jump:held.has('Space')||held.has('ArrowUp')||held.has('KeyW')||touch.has('jump')||gpJump,jumpPressed:pressed.has('Space')||pressed.has('ArrowUp')||pressed.has('KeyW')||pressed.has('TouchJump')||pressed.has('GamepadJump'),
 charm:held.has('KeyE')||held.has('KeyX')||held.has('KeyJ')||touch.has('charm')||gpCharm,interact:held.has('KeyE')||touch.has('charm')||gpCharm,interactPressed:pressed.has('KeyE')||pressed.has('TouchCharm'),down:held.has('ArrowDown')||held.has('KeyS')};
}
let previousGPJump=false;
for(const button of document.querySelectorAll('[data-input]')){
 const kind=button.dataset.input;
 button.addEventListener('pointerdown',e=>{e.preventDefault();button.setPointerCapture(e.pointerId);touch.add(kind);button.classList.add('active');if(kind==='jump')pressed.add('TouchJump');if(kind==='charm')pressed.add('TouchCharm');});
 for(const name of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(name,e=>{e.preventDefault();touch.delete(kind);button.classList.remove('active');});
}
$('begin').onclick=()=>{if(read(SAVE))$('new-confirm').showModal();else startJourney(false);};
$('confirm-new').onclick=()=>{$('new-confirm').close();startJourney(false);};$('cancel-new').onclick=()=>$('new-confirm').close();
$('continue').onclick=()=>startJourney(true);$('resume').onclick=()=>setMode('playing');$('pause-toggle').onclick=pause;
$('journal-toggle').onclick=journal;$('journal-from-pause').onclick=journal;$('close-journal').onclick=()=>setMode(returnMode);$('journal-back').onclick=()=>setMode(returnMode);
$('restart-checkpoint').onclick=()=>{restartCheckpoint(state);saveJourney();setMode('playing');};$('save-quit').onclick=toTitle;
$('title-sound').onclick=toggleMute;$('sound-toggle').onclick=toggleMute;
$('volume').oninput=e=>{settings.volume=Number(e.target.value)/100;saveSettings();updateSettings();};
$('keep-controls').onchange=e=>{settings.controls=e.target.checked;saveSettings();updateSettings();};$('reduce-motion').onchange=e=>{settings.reducedMotion=e.target.checked;saveSettings();updateSettings();};
async function toggleFullscreen(){try{if(document.fullscreenElement)await document.exitFullscreen();else await $('game-shell').requestFullscreen();}catch{}$('fullscreen').textContent=document.fullscreenElement?'Leave fullscreen':'Enter fullscreen';}
$('fullscreen').onclick=toggleFullscreen;
document.addEventListener('fullscreenchange',()=>{$('fullscreen').textContent=document.fullscreenElement?'Leave fullscreen':'Enter fullscreen';renderer.resize();});
$('ending-explore').onclick=()=>{endingDismissed=true;setMode('playing');};$('ending-title').onclick=toTitle;
if($('ending-sound'))$('ending-sound').onclick=toggleMute;
$('world').tabIndex=0;
let hudInterval=0;
function frame(now){
 const dt=Math.min(.05,Math.max(0,(now-lastFrame)/1000));lastFrame=now;
 try{
  if(mode==='playing'){
   accumulator+=dt;let first=true;
   while(accumulator>=1/120){
    const input=getInput();if(!first){input.jumpPressed=false;input.interactPressed=false;}
    updateGame(state,input,1/120);first=false;accumulator-=1/120;pressed.clear();
    for(const event of state.events||[]){safeAudio('event',event);if(['checkpoint','sample','calm','bridge','chapter','ending'].includes(event.type))saveJourney();}
    if(state.events)state.events.length=0;
   }
   safeAudio('update',state,dt);hudInterval-=dt;chapterTimer-=dt;
   if(hudInterval<=0){updateHUD();hudInterval=.07;}
   if(chapterTimer<=0)show('chapter-reveal',false);
   if(state.time-lastSave>4)saveJourney();
   if(state.finished&&!endingDismissed)finish();
  }else if(mode==='ending')safeAudio('update',state,dt);
  if(mode==='title')state.titleMode=true;else state.titleMode=false;
  renderer.render(state,dt);
 }catch(error){console.error(error);show('load-error',true);safeAudio('suspend');}
 requestAnimationFrame(frame);
}
refreshTitle();updateSettings();(saved?$('continue'):$('begin')).focus({preventScroll:true});requestAnimationFrame(frame);
// Read-only observation surface for input-driven QA. It has no position/progression setters.
window.__stillwild={snapshot:()=>JSON.parse(JSON.stringify({mode,levelIndex:state.levelIndex,level:state.level,player:state.player,platforms:state.platforms,samples:state.samples,insects:state.insects,stats:state.stats,finished:state.finished,checkpoint:state.checkpoint,objective:getObjective(state),saveUnavailable:!!state.saveUnavailable})),version:'1.0.0'};
