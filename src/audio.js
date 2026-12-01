/** Stillwild — “A Place That Answers”. Original score and acoustic synthesis. */
export const THEME = Object.freeze([
  [[0,24,1.45,.82],[2,19,.72,.55],[3,22,.78,.64]],
  [[0,24,2.55,.83],[3,26,.65,.54]],
  [[0,27,1.6,.88],[2,26,.7,.66],[3,24,.8,.63]],
  [[0,22,1.65,.73],[2,19,1.5,.58]],
  [[0,19,.72,.61],[1,22,.75,.67],[2,24,1.6,.84]],
  [[0,27,1.5,.86],[2,26,.75,.63],[3,22,.7,.58]],
  [[0,29,1.6,.88],[2,27,.75,.71],[3,26,.7,.61]],
  [[0,24,2.7,.82],[3.25,19,.5,.43]],
]);

const MINOR = [
  [-12,7,15,22,26],[-9,3,7,14,22],[-14,5,14,21,24],[-7,5,9,14,24],
  [-12,7,15,22,26],[-5,7,14,19,22],[-14,5,14,21,24],[-12,7,15,21,26],
];
const MAJOR = [
  [-12,7,16,23,26],[-3,4,12,19,26],[-7,5,9,16,19],[-5,7,14,23,26],
  [-12,7,16,23,26],[-3,4,12,19,26],[-7,5,9,16,19],[-12,7,16,23,26],
];

export const SCORE_SCENES = Object.freeze([
  {name:'Breathing Canopy',bpm:60,root:50,flute:1,bow:.7,bell:.32,wind:.33,water:.12,birds:.8,cutoff:3900,major:false},
  {name:'The Listening Marsh',bpm:54,root:45,flute:.68,bow:.95,bell:.18,wind:.16,water:.85,birds:.25,cutoff:2200,major:false},
  {name:'The Living Chasm',bpm:58,root:50,flute:.65,bow:1,bell:.28,wind:.82,water:.18,birds:.12,cutoff:2800,major:false},
  {name:'Sporelight Crown',bpm:64,root:50,flute:.85,bow:.68,bell:.65,wind:.2,water:.3,birds:.5,cutoff:4400,major:false},
  {name:'What Remains Alive',bpm:60,root:50,flute:1,bow:.85,bell:.45,wind:.25,water:.5,birds:.7,cutoff:4600,major:true},
]);

export const PRODUCED_SCORE_FILES=Object.freeze([
  'stillwild-field-score.mp3','stillwild-marsh-score.mp3','stillwild-chasm-score.mp3',
  'stillwild-marsh-score.mp3','stillwild-heartbloom-score.mp3',
]);
export function measureBed(buffer) {
  let squares=0,peak=0,count=0;
  for(let channel=0;channel<buffer.numberOfChannels;channel++){
    const data=buffer.getChannelData(channel);
    for(let i=0;i<data.length;i+=8){const v=data[i];if(!Number.isFinite(v))throw new Error('Nonfinite produced audio');squares+=v*v;peak=Math.max(peak,Math.abs(v));count++;}
  }
  const rms=Math.sqrt(squares/Math.max(1,count));
  return {rms,peak,gain:Math.min(.42,.064/Math.max(.001,rms),.28/Math.max(.001,peak))};
}

export const midiFrequency = midi => 440 * 2 ** ((midi-69)/12);
export const clampVolume = value => Number.isFinite(Number(value)) ? Math.max(0,Math.min(1,Number(value))) : .38;
export function melodyPitch(offset, major=false) {
  if (!major) return offset;
  const pitch=((offset%12)+12)%12;
  return offset + (pitch===3 || pitch===10 ? 1 : 0);
}

/** Pure score planner is also used by the offline listening export and tests. */
export function planBar(sceneIndex, bar, ending=false) {
  const s=SCORE_SCENES[Math.max(0,Math.min(4,sceneIndex|0))];
  const beat=60/s.bpm, phase=((bar%16)+16)%16, phrase=phase%8;
  const major=s.major || ending;
  const chord=(major?MAJOR:MINOR)[phrase];
  const notes=[];
  // Slowly opening five-part harmony, with a separate low cello foundation.
  chord.forEach((pitch,i)=>notes.push({voice:i===0?'bass':'bow',midi:s.root+pitch,
    at:(i===0?0:.09*i),duration:beat*4+.65,velocity:(i===0?.72:.43)*s.bow}));
  // First eight bars speak; the second eight listen and answer in a lower register.
  const answer=phase>=8;
  THEME[phrase].forEach(([at,pitch,duration,velocity],i)=>{
    if (answer && i===1 && phrase%2===1) return;
    notes.push({voice:answer?'reed':'flute',midi:s.root+melodyPitch(pitch,major)-(answer?12:0),
      at:at*beat+.12,duration:duration*beat,velocity:velocity*s.flute*(answer?.7:1)});
  });
  // A small descending glass answer, never a constant arpeggiator.
  if (phrase===1 || phrase===5 || (sceneIndex===3 && phrase===3)) {
    [chord[4]+12,chord[3]+12,chord[2]+12].forEach((pitch,i)=>notes.push({voice:'bell',midi:s.root+pitch,
      at:(2+i*.6)*beat,duration:1.7,velocity:s.bell*(.45-i*.07)}));
  }
  if (answer && phrase%2===0) [7,14].forEach((pitch,i)=>notes.push({voice:'plucked',midi:s.root+pitch,
    at:(1.5+i*1.5)*beat,duration:2.3,velocity:.26}));
  return {seconds:beat*4,notes,scene:s,phrase,answer};
}

export function createAudio(options={}) {
  let ctx=null,master=null,music=null,fx=null,ambient=null,wet=null,delaySend=null;
  let convolver=null,delay=null,feedback=null,compressor=null,noise=null;
  let waveFlute=null,waveBow=null,waveReed=null;
  let unlocked=false,paused=false,destroyed=false,muted=false,volume=.38;
  let sceneIndex=0,ending=false,bar=0,nextBar=0,timer=null,currentGroup=null;
  let previousCharming=false,stepClock=0,charmClock=0,lastBird=0;
  let ambientNodes=[],ambientBus=null,retiredAmbience=[],retiredGroups=[];
  let bedGroup=null,transportVersion=0,sceneVersion=0;
  const bedCache=new Map(),bedLoads=new Map(),bedFailures=new Set(),bedRetired=[];
  const active=new Set(),cooldowns=new Map(),groupSends=new Map();
  const random=(()=>{let seed=0x57A11D;return()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};})();
  const later=(param,value,t,duration=.12)=>{
    param.cancelScheduledValues(t);param.setTargetAtTime(value,t,Math.max(.008,duration/3));
  };
  function envelope(param,t,attack,hold,release,level) {
    param.setValueAtTime(0,t);
    param.linearRampToValueAtTime(Math.max(.00001,level),t+attack);
    param.setValueAtTime(Math.max(.00001,level),t+attack+Math.max(0,hold));
    param.exponentialRampToValueAtTime(.00001,t+attack+Math.max(0,hold)+release);
  }
  function track(source,nodes,end) {
    active.add(source);
    source.onended=()=>{active.delete(source);for(const node of nodes){try{node.disconnect();}catch{}}};
    source.stop(end);
  }
  function connectVoice(gain,destination,send=.2,echo=0) {
    gain.connect(destination);
    if(send>0){const g=ctx.createGain();g.gain.value=send;gain.connect(g);g.connect(groupSends.get(destination)||wet);return [g];}
    return [];
  }
  function tone(voice,midi,t,duration,velocity=.7,destination=currentGroup?.gain||music) {
    if(!ctx || !destination || destroyed) return;
    const gain=ctx.createGain(),filter=ctx.createBiquadFilter(),osc=ctx.createOscillator();
    const freq=midiFrequency(midi);
    const sceneTone=SCORE_SCENES[sceneIndex].cutoff;
    filter.type='lowpass';filter.frequency.value=voice==='bass'?630:voice==='reed'?sceneTone*.61:voice==='bow'?sceneTone*.72:sceneTone;
    filter.Q.value=.35;
    osc.frequency.setValueAtTime(freq,t);osc.detune.value=voice==='bow'?-1.1:0;
    if(voice==='bow'||voice==='bass')osc.setPeriodicWave(waveBow);
    else if(voice==='reed')osc.setPeriodicWave(waveReed);
    else osc.setPeriodicWave(waveFlute);
    osc.connect(filter);filter.connect(gain);
    const attack=voice==='bow'?.8:voice==='bass'?.5:voice==='reed'?.17:.13;
    const release=voice==='bow'?1.6:voice==='bass'?1.3:.45;
    const level=(voice==='bow'?.047:voice==='bass'?.065:voice==='reed'?.062:.085)*velocity;
    envelope(gain.gain,t,Math.min(attack,duration*.3),Math.max(.02,duration-attack),release,level);
    const sends=connectVoice(gain,destination,voice==='bass'?.07:.36);
    const vibrato=ctx.createOscillator(),depth=ctx.createGain();
    vibrato.frequency.value=voice==='bow'?4.35:4.85;
    depth.gain.setValueAtTime(0,t);depth.gain.linearRampToValueAtTime(voice==='bow'?4:6,t+.8);
    vibrato.connect(depth);depth.connect(osc.detune);
    const end=t+duration+release+.1;
    osc.start(t);vibrato.start(t);vibrato.stop(end);
    track(osc,[osc,filter,gain,vibrato,depth,...sends],end);
    if(voice==='flute')noiseBurst(t+.015,Math.min(duration+.1,1.8),2300,.011*velocity,destination,'bandpass');
  }
  function bell(midi,t,duration=2,velocity=.3,destination=fx,plucked=false) {
    if(!ctx||!destination)return;
    const frequency=midiFrequency(midi),gain=ctx.createGain();
    envelope(gain.gain,t,.012,0,duration,(plucked?.05:.055)*velocity);
    const sends=connectVoice(gain,destination,.48);
    const ratios=plucked?[1,2,3]:[1,2.756,5.404];
    ratios.forEach((ratio,i)=>{
      const osc=ctx.createOscillator(),partial=ctx.createGain();
      osc.frequency.value=frequency*ratio;partial.gain.value=[1,.14,.045][i];
      osc.connect(partial);partial.connect(gain);osc.start(t);
      track(osc,[osc,partial,...(i===0?[gain,...sends]:[])],t+duration+.1);
    });
  }
  function noiseBurst(t,duration,frequency,level,destination=fx,kind='lowpass') {
    if(!ctx||!noise)return;
    const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();
    source.buffer=noise;source.loop=true;
    filter.type=kind;filter.frequency.value=frequency;filter.Q.value=.55;
    envelope(gain.gain,t,.015,duration*.2,duration*.8,level);
    source.connect(filter);filter.connect(gain);gain.connect(destination);
    source.start(t,(random()*1.7)%noise.duration);track(source,[source,filter,gain],t+duration+.12);
  }
  function bird(t,answer=false) {
    if(!ctx)return;
    const s=SCORE_SCENES[sceneIndex],g=ctx.createGain(),osc=ctx.createOscillator();
    const base=midiFrequency(s.root+(answer?43:38));
    osc.type='sine';osc.frequency.setValueAtTime(base,t);
    osc.frequency.exponentialRampToValueAtTime(base*(answer?1.22:1.5),t+.12);
    osc.frequency.exponentialRampToValueAtTime(base*1.06,t+.3);
    envelope(g.gain,t,.035,.03,.25,.012*s.birds);
    osc.connect(g);g.connect(ambient);const sends=connectVoice(g,ambient,.32);
    osc.start(t);track(osc,[osc,g,...sends],t+.42);
  }
  function setupAmbience() {
    if(ambientNodes.length){
      later(ambientBus.gain,0,ctx.currentTime,1.7);
      for(const item of ambientNodes){try{item.stop(ctx.currentTime+2.2);}catch{}}
      retiredAmbience.push({nodes:ambientNodes,at:ctx.currentTime+2.6});
    }
    ambientNodes=[];
    if(!ctx||!noise)return;
    const scene=SCORE_SCENES[sceneIndex];
    ambientBus=ctx.createGain();ambientBus.gain.setValueAtTime(0,ctx.currentTime);
    ambientBus.gain.linearRampToValueAtTime(1,ctx.currentTime+1.8);ambientBus.connect(ambient);ambientNodes.push(ambientBus);
    later(wet.gain,[.34,.29,.48,.41,.38][sceneIndex],ctx.currentTime,2);
    for(const [frequency,level,q] of [[420,.039*scene.wind,.4],[1900,.013*scene.water,.7],[6200,.0035,.8]]){
      const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();
      const lfo=ctx.createOscillator(),depth=ctx.createGain();
      source.buffer=noise;source.loop=true;filter.type='bandpass';filter.frequency.value=frequency;filter.Q.value=q;
      gain.gain.value=level;lfo.frequency.value=.06+random()*.05;depth.gain.value=level*.35;
      lfo.connect(depth);depth.connect(gain.gain);source.connect(filter);filter.connect(gain);gain.connect(ambientBus);
      source.start(0,random()*noise.duration);lfo.start();
      ambientNodes.push(source,lfo,filter,gain,depth);
    }
  }
  function group() {
    const gain=ctx.createGain();gain.gain.setValueAtTime(0,ctx.currentTime);gain.gain.linearRampToValueAtTime(1,ctx.currentTime+2.4);gain.connect(music);
    const wetGain=ctx.createGain();wetGain.gain.setValueAtTime(0,ctx.currentTime);wetGain.gain.linearRampToValueAtTime(1,ctx.currentTime+2.4);wetGain.connect(wet);
    groupSends.set(gain,wetGain);return {gain,wetGain};
  }
  function retireGroup() {
    if(!currentGroup)return;
    const old=currentGroup;later(old.gain.gain,0,ctx.currentTime,1.8);later(old.wetGain.gain,0,ctx.currentTime,1.8);
    retiredGroups.push({node:old.gain,wetNode:old.wetGain,at:ctx.currentTime+7});currentGroup=null;
  }
  function retireBed() {
    if(!bedGroup||!ctx)return;
    const old=bedGroup;bedGroup=null;
    later(old.gain.gain,0,ctx.currentTime,2.5);
    for(const source of old.sources)try{source.stop(ctx.currentTime+3.2);}catch{}
    bedRetired.push({node:old.gain,at:ctx.currentTime+3.6});
  }
  function scheduleBed(group,start) {
    const source=ctx.createBufferSource(),gain=ctx.createGain();source.buffer=group.buffer;
    const duration=group.buffer.duration,fade=Math.min(4.5,duration*.15),steps=48;
    const enter=new Float32Array(steps),leave=new Float32Array(steps);
    for(let i=0;i<steps;i++){enter[i]=Math.sin(i/(steps-1)*Math.PI*.5)*group.level;leave[i]=Math.cos(i/(steps-1)*Math.PI*.5)*group.level;}
    gain.gain.value=0;gain.gain.setValueCurveAtTime(enter,start,fade);
    gain.gain.setValueCurveAtTime(leave,start+duration-fade,fade);
    source.connect(gain);gain.connect(group.gain);group.sources.add(source);active.add(source);
    source.onended=()=>{group.sources.delete(source);active.delete(source);source.disconnect();gain.disconnect();};
    source.start(start);source.stop(start+duration+.02);
    group.next=start+duration-fade;
  }
  function startBed(key,record) {
    if(destroyed||paused||!unlocked||!ctx||ctx.state!=='running'||bedGroup?.key===key)return;
    retireBed();retireGroup();
    const gain=ctx.createGain();gain.gain.value=1;gain.connect(master);
    bedGroup={key,buffer:record.buffer,level:record.gain,gain,sources:new Set(),next:0};
    scheduleBed(bedGroup,ctx.currentTime+.05);
  }
  function ensureBed() {
    if(options.produced===false||options.offlineDuration||!ctx||!unlocked||destroyed)return;
    const key=PRODUCED_SCORE_FILES[sceneIndex],version=sceneVersion;
    if(bedGroup?.key===key||bedFailures.has(key))return;
    if(bedCache.has(key)){if(!paused)startBed(key,bedCache.get(key));return;}
    if(!bedLoads.has(key)){
      const context=ctx,fetcher=options.fetch||globalThis.fetch;
      if(!fetcher){bedFailures.add(key);return;}
      const promise=(async()=>{
        const response=await fetcher(new URL(`../assets/audio/${key}`,import.meta.url).href);
        if(!response.ok)throw new Error('Produced music unavailable');
        const bytes=await response.arrayBuffer();if(destroyed||ctx!==context)return null;
        const buffer=await context.decodeAudioData(bytes);if(destroyed||ctx!==context)return null;
        if(!Number.isFinite(buffer.duration)||buffer.duration<8)throw new Error('Produced music too short');
        const record={buffer,...measureBed(buffer)};bedCache.set(key,record);
        // Keep at most two decoded long tracks; MP3 files remain browser-cacheable.
        while(bedCache.size>2){const victim=[...bedCache.keys()].find(k=>k!==key&&k!==bedGroup?.key);if(!victim)break;bedCache.delete(victim);}
        return record;
      })().catch(()=>{bedFailures.add(key);return null;}).finally(()=>bedLoads.delete(key));
      bedLoads.set(key,promise);
    }
    bedLoads.get(key)?.then(record=>{
      if(record&&!destroyed&&version===sceneVersion&&key===PRODUCED_SCORE_FILES[sceneIndex]&&!paused)startBed(key,record);
    });
  }
  function tick() {
    if(!ctx||paused||(!options.offlineDuration&&ctx.state!=='running')||destroyed)return;
    const now=ctx.currentTime;
    for(let i=bedRetired.length-1;i>=0;i--)if(now>bedRetired[i].at){bedRetired[i].node.disconnect();bedRetired.splice(i,1);}
    if(bedGroup&&bedGroup.next<now+1.2)scheduleBed(bedGroup,Math.max(bedGroup.next,now+.04));
    retiredGroups=retiredGroups.filter(item=>{if(now>item.at){groupSends.delete(item.node);item.node.disconnect();item.wetNode.disconnect();return false;}return true;});
    retiredAmbience=retiredAmbience.filter(item=>{if(now>item.at){for(const n of item.nodes)n.disconnect();return false;}return true;});
    if(nextBar<now-.1)nextBar=now+.1;
    while(!bedGroup&&nextBar<now+(options.offlineDuration||1.2)){
      if(!currentGroup)currentGroup=group();
      const score=planBar(sceneIndex,bar,ending);
      for(const note of score.notes){
        if(note.voice==='bell'||note.voice==='plucked')bell(note.midi,nextBar+note.at,note.duration,note.velocity,currentGroup.gain,note.voice==='plucked');
        else tone(note.voice,note.midi,nextBar+note.at,note.duration,note.velocity,currentGroup.gain);
      }
      // Marsh water and a distant, irregular chitin rustle live between phrases.
      if(score.phrase===3||score.phrase===7)noiseBurst(nextBar+2.5,1.4,sceneIndex===1?1450:900,.005,ambient,'bandpass');
      bar++;nextBar+=score.seconds;
    }
    if(now-lastBird>11+sceneIndex*2){bird(now+.1);if(sceneIndex!==2)bird(now+.7,true);lastBird=now;}
  }
  function makeWave(partials) {
    const real=new Float32Array(partials.length+1),imag=new Float32Array(partials.length+1);
    partials.forEach((v,i)=>imag[i+1]=v);return ctx.createPeriodicWave(real,imag);
  }
  function initialize() {
    const Factory=options.AudioContext||globalThis.AudioContext||globalThis.webkitAudioContext;
    if(!Factory&&!options.context)return false;
    ctx=options.context||new Factory({latencyHint:'interactive'});
    master=ctx.createGain();master.gain.value=muted?0:volume;
    compressor=ctx.createDynamicsCompressor();compressor.threshold.value=-13;compressor.knee.value=15;
    compressor.ratio.value=3;compressor.attack.value=.012;compressor.release.value=.35;
    master.connect(compressor);compressor.connect(ctx.destination);
    music=ctx.createGain();music.gain.value=.9;music.connect(master);
    fx=ctx.createGain();fx.gain.value=.85;fx.connect(master);
    ambient=ctx.createGain();ambient.gain.value=.8;ambient.connect(master);
    wet=ctx.createGain();wet.gain.value=.34;convolver=ctx.createConvolver();
    const ir=ctx.createBuffer(2,Math.floor(ctx.sampleRate*2.8),ctx.sampleRate);
    for(let c=0;c<2;c++){
      const data=ir.getChannelData(c);
      let smoothed=0;
      for(let i=0;i<data.length;i++){
        smoothed=smoothed*.38+(random()*2-1)*.62;
        const seconds=i/ctx.sampleRate;
        data[i]=smoothed*Math.exp(-seconds*2.7)*(seconds<.028?0:.5);
      }
    }
    convolver.buffer=ir;wet.connect(convolver);convolver.connect(master);
    // The short reflected echo is restricted to a quiet score send.
    delaySend=ctx.createGain();delaySend.gain.value=.05;delay=ctx.createDelay(1);delay.delayTime.value=.375;
    feedback=ctx.createGain();feedback.gain.value=.14;
    music.connect(delaySend);delaySend.connect(delay);delay.connect(feedback);feedback.connect(delay);delay.connect(master);
    noise=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate);
    const data=noise.getChannelData(0);let brown=0;
    for(let i=0;i<data.length;i++){brown=(brown+.03*(random()*2-1))/1.02;data[i]=brown*2.8;}
    waveFlute=makeWave([1,.13,.055,.018,.008]);
    waveReed=makeWave([1,.13,.2,.04,.08,.015,.025]);
    waveBow=makeWave([1,.42,.23,.14,.085,.052,.033,.02,.012,.009,.005,.003]);
    setupAmbience();nextBar=ctx.currentTime+.16;lastBird=ctx.currentTime-5;
    if(!options.offlineDuration)timer=setInterval(tick,120);return true;
  }
  async function unlock() {
    if(destroyed)return false;
    try{
      if(!ctx&&!initialize())return false;
      unlocked=true;paused=false;const version=++transportVersion;
      if(!options.offlineDuration)await ctx.resume();
      if(destroyed)return false;
      if(paused){if(ctx?.state==='running')await ctx.suspend();return true;}
      if(version===transportVersion){tick();ensureBed();}return true;
    }catch{return false;}
  }
  function setScene(index) {
    const next=Math.max(0,Math.min(4,Number(index)|0));
    if(next===sceneIndex)return;
    sceneIndex=next;sceneVersion++;ending=false;bar=0;
    if(ctx){retireGroup();if(bedGroup?.key!==PRODUCED_SCORE_FILES[next])retireBed();nextBar=ctx.currentTime+.2;setupAmbience();tick();ensureBed();}
  }
  function event(item) {
    if(!unlocked||paused||!ctx||ctx.state!=='running'||destroyed)return;
    const type=typeof item==='string'?item:String(item?.type||'');
    const now=ctx.currentTime;
    if(now-(cooldowns.get(type)??-99)<.13)return;
    cooldowns.set(type,now);
    const root=bedGroup?50:SCORE_SCENES[sceneIndex].root;
    if(['sample','collect','collected','sample-collected','discovery'].includes(type)){
      [24,31,38].forEach((n,i)=>bell(root+n,now+i*.14,1.9,.95-i*.18));
    }else if(['refill','energy','pickup','energy-pickup'].includes(type)){
      [12,19,24].forEach((n,i)=>tone('reed',root+n,now+i*.15,.42,.64,fx));
      noiseBurst(now,.65,1100,.014);
    }else if(['hurt','damage','death','fall'].includes(type)){
      noiseBurst(now,.42,470,.065);tone('bass',root-5,now,.28,.72,fx);
    }else if(['calm','calmed','insect-calmed','charmed'].includes(type)){
      [19,24,26,31].forEach((n,i)=>tone('flute',root+n,now+i*.23,.58,.66,fx));
      bell(root+36,now+.85,2.4,.5);
    }else if(['gate','bridge','gate-open','bridge-formed'].includes(type)){
      [0,7,14,21].forEach((n,i)=>tone('bow',root+n,now+i*.12,2.8,.67,fx));
      noiseBurst(now,1.1,500,.018);
    }else if(['checkpoint','save'].includes(type)){
      bell(root+19,now,2,.6);bell(root+26,now+.24,2.5,.45);
    }else if(type==='warning'){
      noiseBurst(now,.2,1800,.025,fx,'bandpass');
      noiseBurst(now+.18,.16,2300,.021,fx,'bandpass');
    }else if(type==='attack'){
      noiseBurst(now,.26,1100,.034,fx,'bandpass');
    }else if(type==='recover'){
      tone('reed',root+26,now,.3,.35,fx);tone('reed',root+24,now+.22,.55,.44,fx);
    }else if(type==='respawn'){
      noiseBurst(now,.8,750,.015);tone('reed',root+12,now+.12,1.15,.44,fx);
    }else if(['jump'].includes(type)){
      noiseBurst(now,.09,580,.023);
    }else if(['land','landing'].includes(type)){
      noiseBurst(now,.15,330,.035);
    }else if(['ending','finish','finished','restoration','victory'].includes(type)){
      if(ending)return;
      ending=true;sceneIndex=4;bar=0;retireGroup();nextBar=now+1.2;setupAmbience();ensureBed();
      (bedGroup?[0,7,14,19,26,31]:[0,7,16,23,26,31]).forEach((n,i)=>tone('bow',50+n,now+i*.16,5.5,.8,fx));
      [74,81,86].forEach((n,i)=>bell(n,now+.8+i*.32,4,.7));
    }
  }
  function update(state,dt=0) {
    if(state?.levelIndex!==undefined)setScene(state.levelIndex);
    if(!ctx||!unlocked||paused||ctx.state!=='running'||destroyed)return;
    const p=state?.player;
    if(!p)return;
    const safeDt=Math.max(0,Math.min(.1,Number(dt)||0));
    const speed=Math.abs(p.vx||0);
    if(p.grounded&&speed>22){
      stepClock+=safeDt;
      const interval=Math.max(.22,.47-speed*.00055);
      if(stepClock>=interval){stepClock=0;noiseBurst(ctx.currentTime,.11,sceneIndex===1?540:390,.045+Math.min(speed,300)*.00006);}
    }else stepClock=.2;
    const charming=Boolean(p.charming)&&p.energy!==0;
    if(charming){
      charmClock+=safeDt;
      if(!previousCharming||charmClock>2.9){
        charmClock=0;const root=bedGroup?50:SCORE_SCENES[sceneIndex].root;
        [19,24,22].forEach((n,i)=>tone('reed',root+melodyPitch(n,!bedGroup&&SCORE_SCENES[sceneIndex].major),ctx.currentTime+i*.26,.42,.47,fx));
      }
    }else charmClock=0;
    previousCharming=charming;
    if(state.finished&&!ending)event('ending');
  }
  function setMuted(value){muted=Boolean(value);if(ctx)later(master.gain,muted?0:volume,ctx.currentTime,.09);}
  function setVolume(value){volume=clampVolume(value);if(ctx)later(master.gain,muted?0:volume,ctx.currentTime,.12);}
  async function suspend(){paused=true;++transportVersion;if(ctx&&ctx.state==='running')try{await ctx.suspend();}catch{}}
  async function resume(){
    if(!unlocked||destroyed)return false;paused=false;const version=++transportVersion;
    if(ctx)try{await ctx.resume();if(destroyed)return false;if(paused){if(ctx.state==='running')await ctx.suspend();return true;}if(version===transportVersion){tick();ensureBed();}return true;}catch{}return false;
  }
  async function destroy(){
    destroyed=true;++transportVersion;++sceneVersion;clearInterval(timer);timer=null;bedCache.clear();
    for(const source of active){try{source.stop();}catch{}}active.clear();
    for(const node of ambientNodes){try{node.stop();}catch{}try{node.disconnect();}catch{}}ambientNodes=[];
    for(const old of retiredAmbience)for(const node of old.nodes){try{node.stop();}catch{}try{node.disconnect();}catch{}}retiredAmbience=[];
    if(ctx)try{await ctx.close();}catch{}ctx=null;
  }
  const getStatus=()=>({mode:bedGroup?'produced':'procedural',track:bedGroup?.key||null,paused,unlocked,loading:[...bedLoads.keys()],failed:[...bedFailures],cached:[...bedCache.keys()],producedVoices:bedGroup?.sources.size||0,bedGain:bedGroup?.level||0});
  return {unlock,setScene,update,event,setMuted,setVolume,suspend,resume,destroy,getStatus};
}

/** Render the actual score graph without a speaker or network. Tooling only. */
export async function renderScorePreview(OfflineContext,sceneIndex=0,seconds=36,sampleRate=22050) {
  if(!Number.isFinite(seconds)||seconds<1||seconds>180)throw new RangeError('Preview duration must be 1–180 seconds');
  const context=new OfflineContext(2,Math.ceil(seconds*sampleRate),sampleRate);
  const audio=createAudio({context,offlineDuration:seconds});
  audio.setScene(sceneIndex);
  if(!await audio.unlock())throw new Error('Offline audio initialization failed');
  const buffer=await context.startRendering();
  await audio.destroy();
  return buffer;
}
