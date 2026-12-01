import test from 'node:test';
import assert from 'node:assert/strict';
import {createAudio,planBar,THEME,SCORE_SCENES,midiFrequency,clampVolume,melodyPitch,PRODUCED_SCORE_FILES,measureBed} from '../src/audio.js';

test('original eight-bar theme returns as a lower answer in each biome',()=>{
  assert.equal(THEME.length,8);assert.equal(SCORE_SCENES.length,5);
  for(let scene=0;scene<5;scene++){
    for(let bar=0;bar<8;bar++){
      const call=planBar(scene,bar),answer=planBar(scene,bar+8);
      assert.equal(call.answer,false);assert.equal(answer.answer,true);
      const melody=call.notes.filter(n=>n.voice==='flute');
      const reply=answer.notes.filter(n=>n.voice==='reed');
      assert.equal(reply[0].midi,melody[0].midi-12);
      assert.deepEqual(planBar(scene,bar),planBar(scene,bar),'composition is deterministic');
    }
  }
});

test('all scheduled notes are finite, in a playable range, and harmonically intentional',()=>{
  for(let scene=0;scene<5;scene++)for(let bar=0;bar<32;bar++){
    const score=planBar(scene,bar);
    assert.ok(score.seconds>=3.7&&score.seconds<=4.5);
    assert.ok(score.notes.length<=12,'bounded per-bar polyphony');
    for(const n of score.notes){
      for(const key of ['midi','at','duration','velocity'])assert.ok(Number.isFinite(n[key]));
      assert.ok(n.midi>=28&&n.midi<=95);assert.ok(n.at>=0&&n.at<score.seconds);
      assert.ok(n.duration>0&&n.duration<7);assert.ok(n.velocity>0&&n.velocity<=1);
      const pitch=((n.midi-score.scene.root)%12+12)%12;
      assert.ok((scene===4?[0,2,4,5,7,9,11]:[0,2,3,5,7,9,10]).includes(pitch));
    }
  }
  assert.equal(midiFrequency(69),440);assert.equal(melodyPitch(27,true),28);
  assert.equal(clampVolume(-2),0);assert.equal(clampVolume(9),1);assert.equal(clampVolume(NaN),.38);
});

class Param {
  value=0;calls=[];
  setValueAtTime(value,time){assert.ok(Number.isFinite(value)&&Number.isFinite(time));assert.ok(time>=0);this.calls.push([value,time]);this.value=value;}
  linearRampToValueAtTime(v,t){this.setValueAtTime(v,t);}
  exponentialRampToValueAtTime(v,t){assert.ok(v>0);this.setValueAtTime(v,t);}
  setTargetAtTime(v,t,d){assert.ok(d>0);this.setValueAtTime(v,t);}
  setValueCurveAtTime(values,t,d){assert.ok(t>=0&&d>0);for(const v of values)assert.ok(Number.isFinite(v)&&v>=0);this.calls.push(['curve',t,d]);}
  cancelScheduledValues(t){assert.ok(t>=0);}
}
class Node {
  gain=new Param();frequency=new Param();Q=new Param();detune=new Param();delayTime=new Param();
  threshold=new Param();knee=new Param();ratio=new Param();attack=new Param();release=new Param();
  constructor(context){this.context=context;context.nodes.push(this);}
  connect(node){assert.ok(node);return node;}
  disconnect(){}
  setPeriodicWave(wave){assert.ok(wave);}
  start(t=0){assert.ok(Number.isFinite(t)&&t>=0);this.started=t;}
  stop(t=0){assert.ok(Number.isFinite(t)&&t>=0);this.stopped=t;}
}
class FakeContext {
  static count=0;nodes=[];currentTime=0;sampleRate=1000;state='suspended';
  constructor(){FakeContext.count++;this.destination=new Node(this);}
  createGain(){return new Node(this);}createDynamicsCompressor(){return new Node(this);}
  createConvolver(){return new Node(this);}createDelay(){return new Node(this);}
  createBiquadFilter(){return new Node(this);}createOscillator(){return new Node(this);}
  createBufferSource(){return new Node(this);}
  createPeriodicWave(real,imag){assert.equal(real.length,imag.length);return {real,imag};}
  createBuffer(channels,length,sampleRate){const data=Array.from({length:channels},()=>new Float32Array(length));return {duration:length/sampleRate,getChannelData:i=>data[i]};}
  async resume(){this.state='running';}async suspend(){this.state='suspended';}async close(){this.state='closed';}
}

test('no context before a user unlock; lifecycle and every engine cue remain safe',async()=>{
  const before=FakeContext.count;
  const audio=createAudio({AudioContext:FakeContext,produced:false});
  audio.setScene(2);audio.setMuted(true);audio.event('sample');audio.update({player:{vx:80,grounded:true}},.03);
  assert.equal(FakeContext.count,before,'no autoplay context created');
  try{
    assert.equal(await audio.unlock(),true);assert.equal(FakeContext.count,before+1);
    audio.setMuted(false);audio.setVolume(.5);
    for(const type of ['chapter','jump','warning','attack','recover','calm','bridge','hurt','fall','respawn','checkpoint','energy','sample'])audio.event({type});
    for(let i=0;i<120;i++)audio.update({levelIndex:3,player:{grounded:true,vx:250,charming:i>40,energy:80}},1/30);
    await audio.suspend();audio.event('sample');assert.equal(await audio.resume(),true);
    audio.event('ending');audio.event('restoration');
  }finally{await audio.destroy();}
  assert.equal(await audio.unlock(),false);assert.equal(await audio.resume(),false);
});

const audioBuffer=(duration=12,value=.2)=>({duration,numberOfChannels:2,getChannelData:()=>new Float32Array(2000).fill(value)});
class DecodingContext extends FakeContext {
  static latest=null;
  constructor(){super();DecodingContext.latest=this;}
  async decodeAudioData(){return audioBuffer();}
}
const settle=()=>new Promise(r=>setImmediate(r));

test('produced map and attenuation preserve a quiet, finite mix',()=>{
  assert.deepEqual(PRODUCED_SCORE_FILES,['stillwild-field-score.mp3','stillwild-marsh-score.mp3','stillwild-chasm-score.mp3','stillwild-marsh-score.mp3','stillwild-heartbloom-score.mp3']);
  const loud=measureBed(audioBuffer(120,.8)),soft=measureBed(audioBuffer(120,.01));
  assert.ok(Math.abs(loud.gain-.08)<.0001);assert.equal(soft.gain,.42,'quiet beds are never boosted above the conservative ceiling');
  assert.ok(loud.rms*loud.gain<=.064001);
});

test('late music fetch cannot resume pause; repeated resume cannot double-play',async()=>{
  let release,requests=0;
  const fetcher=()=>{requests++;return new Promise(resolve=>{release=()=>resolve({ok:true,arrayBuffer:async()=>new ArrayBuffer(4)})});};
  const audio=createAudio({AudioContext:DecodingContext,fetch:fetcher});
  try{
    assert.equal(requests,0);audio.setScene(1);assert.equal(requests,0,'no pre-gesture fetch');
    await audio.unlock();assert.equal(requests,1);await audio.suspend();release();await settle();await settle();
    assert.equal(audio.getStatus().paused,true);assert.equal(audio.getStatus().mode,'procedural');assert.equal(DecodingContext.latest.state,'suspended');
    await audio.resume();await audio.resume();assert.equal(audio.getStatus().mode,'produced');
    assert.equal(audio.getStatus().track,'stillwild-marsh-score.mp3');assert.equal(audio.getStatus().producedVoices,1);
    audio.setScene(3);assert.equal(requests,1,'same marsh bed is retained across mapped scenes');assert.equal(audio.getStatus().producedVoices,1);
  }finally{await audio.destroy();}
});

test('stale scene loads cannot replace current music; missing files retain fallback',async()=>{
  const releases=new Map();
  const audio=createAudio({AudioContext:DecodingContext,fetch:url=>new Promise(resolve=>releases.set(url.split('/').pop(),resolve))});
  try{
    await audio.unlock();audio.setScene(2);
    releases.get('stillwild-field-score.mp3')({ok:true,arrayBuffer:async()=>new ArrayBuffer(4)});await settle();await settle();
    assert.equal(audio.getStatus().mode,'procedural','old canopy completion does not start during chasm');
    releases.get('stillwild-chasm-score.mp3')({ok:true,arrayBuffer:async()=>new ArrayBuffer(4)});await settle();await settle();
    assert.equal(audio.getStatus().track,'stillwild-chasm-score.mp3');
    audio.setScene(4);releases.get('stillwild-heartbloom-score.mp3')({ok:false});await settle();await settle();
    assert.equal(audio.getStatus().mode,'procedural');assert.ok(audio.getStatus().failed.includes('stillwild-heartbloom-score.mp3'));
  }finally{await audio.destroy();}
});

test('a pending context resume loses to a newer pause request',async()=>{
  let finish;
  class DelayedContext extends FakeContext {async resume(){await new Promise(resolve=>finish=resolve);this.state='running';}}
  const audio=createAudio({AudioContext:DelayedContext,produced:false});
  const opening=audio.unlock();await audio.suspend();finish();assert.equal(await opening,true);
  assert.equal(audio.getStatus().paused,true);await audio.destroy();
});

test('produced loops overlap once and recover from a scheduler stall without bursts',async()=>{
  let requests=0;
  const audio=createAudio({AudioContext:DecodingContext,fetch:async()=>{requests++;return {ok:true,arrayBuffer:async()=>new ArrayBuffer(4)}}});
  try{
    await audio.unlock();await settle();await settle();
    assert.equal(audio.getStatus().producedVoices,1);
    const context=DecodingContext.latest;
    context.currentTime=9.1;await new Promise(r=>setTimeout(r,150));
    assert.equal(audio.getStatus().producedVoices,2,'next play is scheduled before the 1.8-second crossfade begins');
    await new Promise(r=>setTimeout(r,150));assert.equal(audio.getStatus().producedVoices,2,'lookahead does not duplicate a loop');
    const starts=context.nodes.filter(n=>n.buffer?.duration===12).map(n=>n.started);
    assert.ok(Math.abs(starts[1]-starts[0]-10.2)<.001);
    context.currentTime=50;await new Promise(r=>setTimeout(r,150));
    assert.equal(audio.getStatus().producedVoices,3,'one replacement after a long stall');assert.equal(requests,1);
  }finally{await audio.destroy();}
});
