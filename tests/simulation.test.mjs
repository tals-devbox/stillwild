import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,updateGame,serializeGame,restartCheckpoint,PHYSICS} from '../src/simulation.js';
import {LEVELS} from '../src/levels.js';

const DT=Number(process.env.STILLWILD_TEST_DT)||1/120;
function tick(s,input={},seconds=DT) {for(let n=0;n<Math.ceil(seconds/DT);n++){updateGame(s,input,DT);s.events.length=0;}}
function until(s,condition,controls,maxSeconds=30,label='condition') {
  const trail=[];
  for(let n=0;n<maxSeconds/DT;n++) {
    if(condition())return;
    const input=typeof controls==='function'?controls():controls;
    tick(s,input);
    if(n%60===0){trail.push([s.player.x.toFixed(0),s.player.y.toFixed(0),s.player.groundId,s.stats.deaths]);if(trail.length>14)trail.shift();}
  }
  assert.fail(`${label}: timed out in ${s.level.name} at (${s.player.x.toFixed(1)},${s.player.y.toFixed(1)}), objective ${s.samples.filter(a=>a.collected).length}/4, ${s.insects.map(i=>i.id+':'+i.state+':'+i.calm.toFixed(2)).join(',')}; trail ${JSON.stringify(trail)}`);
}
function go(s,x,{jumpGaps=true,max=40,crossings=true}={}) {
  if(crossings&&x>s.player.x) {
    for(const crossing of s.level.crossings||[]) if(s.player.x<crossing.a-40&&x>crossing.b+30) {
      go(s,crossing.approachX,{crossings:false});
      until(s,()=>s.player.grounded&&s.player.groundId?.startsWith('soil'),{down:true},4,'land before stepping leaves');
      for(const node of crossing.route) {
        const platform=s.platforms.find(p=>p.id===node.platformId);
        jumpTo(s,platform.x+85,platform.y-s.player.h+6);
      }
      go(s,crossing.b+150,{crossings:false,jumpGaps:false});
      until(s,()=>s.player.grounded&&s.player.groundId?.startsWith('soil'),{down:true},3,'land beyond stepping leaves');
    }
  }
  until(s,()=>Math.abs(s.player.x-x)<9,()=>{
    const p=s.player,dir=x>p.x?1:-1;
    let jump=false;
    if(jumpGaps&&p.grounded&&dir>0) {
      const current=s.platforms.find(q=>q.id===p.groundId);
      if(current&&current.x+current.w-(p.x+p.w)<32&&x>current.x+current.w)jump=true;
    }
    return {right:dir>0,left:dir<0,jump:jump||!p.grounded&&p.vy<0,jumpPressed:jump};
  },max,`go ${x}`);
  // Stop horizontal inertia before the next action.
  tick(s,{},0.15);
}
function jumpTo(s,x,targetY=Infinity) {
  let launched=false;
  until(s,()=>launched&&s.player.grounded&&Math.abs(s.player.x-x)<25&&s.player.y<targetY+25,()=>{
    const p=s.player,dir=x>p.x?1:-1;
    const jump=!launched&&p.grounded;
    if(jump)launched=true;
    return {right:p.x<x-5,left:p.x>x+5,jump:true,jumpPressed:jump};
  },4,`jump to ${x} under ${targetY}`);
  tick(s,{},0.12);
}
function collectStation(s,index) {
  const sample=s.samples[index],guard=s.insects.find(i=>i.id===sample.guardId),route=sample.route;
  go(s,route[0].x-220);
  for(const [tier,node] of route.entries()) {
    const platform=s.platforms.find(p=>p.id===node.platformId);
    // The summit guardian can already see the final approach. Watch its pass
    // from the lower fold instead of jumping blindly into an active rush.
    if(tier===route.length-1&&guard.state!=='calm')until(s,()=>guard.state==='recover',{},8,'watch summit pass before climbing');
    jumpTo(s,platform.x+Math.min(100,platform.w/3),platform.y-s.player.h+5);
  }
  const top=s.platforms.find(p=>p.id===guard.perchId);
  go(s,guard.homeX-165,{jumpGaps:false});
  until(s,()=>guard.state==='calm',()=>{
    const windup=guard.warningDuration||1.1;
    const evade=guard.state==='warning'&&guard.phase>windup-.1||!s.player.grounded&&s.player.vy<0;
    return {charm:true,jump:evade,jumpPressed:guard.state==='warning'&&guard.phase>windup-.1&&s.player.grounded};
  },45,`calm ${guard.id}`);
  go(s,sample.x-15,{jumpGaps:false});
  assert.ok(sample.collected,`collect ${sample.name}`);
  // Broad descending folds remain optional; a clean fall to soil is forgiving.
  let descendX=top.x+top.w+95;
  for(const [a,b] of s.level.gaps)if(descendX>a-110&&descendX<b+110)descendX=a-150;
  go(s,descendX,{jumpGaps:false});
  until(s,()=>s.player.grounded&&s.player.groundId?.startsWith('soil'),{down:true},4,'land after culture');
}

test('jump height, variable release, coyote and input buffer',()=>{
  const full=createGame();tick(full,{},.2);const start=full.player.y;
  tick(full,{jump:true,jumpPressed:true});let min=full.player.y;
  for(let i=0;i<100;i++){tick(full,{jump:true});min=Math.min(min,full.player.y);}
  assert.ok(start-min>150&&start-min<180,`jump height ${start-min}`);
  const short=createGame();tick(short,{},.2);tick(short,{jump:true,jumpPressed:true});tick(short,{},.6);
  assert.ok(short.player.grounded,'released jump returns early');
  const s=createGame();tick(s,{},.2);s.player.grounded=false;s.player.coyote=.1;s.player.y-=3;
  tick(s,{jump:true,jumpPressed:true});assert.ok(s.player.vy<-700,'coyote jump');
  const b=createGame();tick(b,{},.2);b.player.y-=25;b.player.grounded=false;b.player.vy=150;b.player.coyote=0;
  tick(b,{jump:true,jumpPressed:true});tick(b,{jump:true},.14);assert.ok(b.player.vy<0,'buffered before landing');
});

test('warning, attack, recovery and cumulative charm produce harmless friends',()=>{
  const s=createGame(),i=s.insects[0],top=s.platforms.find(p=>p.id===i.perchId);s.player.x=i.homeX-165;s.player.y=top.y-s.player.h;
  until(s,()=>i.state==='warning',{},3,'warning');
  assert.equal(i.calm,0);tick(s,{charm:true},.5);assert.equal(i.calm,0,'warnings cannot be charmed');
  until(s,()=>i.state==='recover',()=>({jump:i.state==='warning'&&i.phase>i.warningDuration-.1||s.player.vy<0,jumpPressed:i.state==='warning'&&i.phase>i.warningDuration-.1&&s.player.grounded}),3,'recover');
  until(s,()=>s.player.grounded,{},2,'land');
  assert.ok(!i.hitThisPass,'clean dodge earns listening window');
  tick(s,{charm:true},1);assert.ok(i.calm>0.4&&i.calm<1);
  tick(s,{},.2);const progress=i.calm;
  tick(s,{charm:true},1);assert.equal(i.state,'calm');assert.ok(progress>0);assert.equal(s.stats.calmed,1);
});

test('fall recovery retains cultures and friends, save restores checkpoint and bridge',()=>{
  const s=createGame();s.samples[0].collected=true;s.insects[0].state='calm';s.insects[0].calm=1;s.stats.samples=1;s.stats.calmed=1;
  s.player.y=1800;tick(s);assert.equal(s.stats.deaths,1);assert.equal(s.samples[0].collected,true);assert.equal(s.insects[0].state,'calm');assert.equal(s.player.energy,100);
  const restored=createGame(JSON.stringify(serializeGame(s)));assert.equal(restored.samples[0].collected,true);assert.equal(restored.insects[0].state,'calm');
  const bridgeSaved={...serializeGame(s),levelIndex:2,current:{samples:[],calmed:['sleeper'],pickups:[],checkpoint:{id:'span-rest',x:4690,y:1058}}};
  const bridge=createGame(bridgeSaved);assert.equal(bridge.platforms.find(p=>p.id==='sleeper-bridge').active,true);assert.equal(bridge.checkpoint.id,'span-rest');
  assert.equal(bridge.insects.find(i=>i.id==='sleeper').bridgeProgress,1,'restored bridge is fully visible immediately');
  restartCheckpoint(bridge);assert.equal(bridge.player.x,4690);
});

test('an actually befriended companion keeps pace through sustained movement and turns',()=>{
  const s=createGame();tick(s,{},.2);collectStation(s,0);
  const friend=s.insects.find(i=>i.id==='insect-0');
  assert.equal(friend.state,'calm');assert.equal(s.stats.calmed,1);
  const beginX=s.player.x;
  for(const direction of ['left','right']) {
    for(let n=0;n<2.5/DT;n++) {
      const oldX=friend.x;
      tick(s,{[direction]:true});
      assert.ok(Math.abs(friend.x-oldX)<=701*DT,'catchup stays continuous');
      if(n>1.2/DT) {
        const trail=(s.player.x-friend.x)*s.player.facing;
        assert.ok(trail>65&&trail<155,`natural trailing distance ${trail}`);
      }
    }
  }
  assert.ok(Math.abs(s.player.x-beginX)<100,'movement test traversed and returned along the actual trail');
  assert.equal(s.stats.calmed,1,'following never changes discovery count');
  const restored=createGame(serializeGame(s));
  assert.equal(restored.insects.find(i=>i.id===friend.id).state,'calm');
  assert.equal(restored.stats.calmed,1);
});

test('holding charm through an actual collision cannot buy friendship by tanking',()=>{
  const s=createGame(),i=s.insects[0],top=s.platforms.find(p=>p.id===i.perchId);
  s.player.x=i.homeX-120;s.player.y=top.y-s.player.h;s.player.invulnerable=0;
  until(s,()=>i.state==='recover',{charm:true},5,'tank first rush');
  assert.ok(i.hitThisPass,'attack genuinely touched the player');
  assert.equal(i.charmable,false,'hurt creature needs a clean next pass');
  assert.match(s.encounter.text,/touched you/,'context explains the blocked window');
  tick(s,{charm:true},2);
  assert.equal(i.calm,0,'holding charm after contact earns no progress');
  assert.ok(s.player.energy>0,'the miss remains recoverable');
  go(s,i.safeRest.x-s.player.w/2,{jumpGaps:false});
  until(s,()=>i.state==='recover'&&!i.hitThisPass&&i.charmable,{},10,'retreat earns a clean next pass');
  until(s,()=>i.state==='calm',{charm:true},3,'first guardian listens after safe retreat');
  assert.equal(s.stats.calmed,1);
});

test('projected arrival cues clean 650ms jumps and friendship across spacing, direction and response delay',()=>{
  let trials=0,warningJumps=0,attackJumps=0;
  for(const type of ['skimmer','moth','beetle'])for(const separation of [39,80,120,165,210,240])for(const dir of [-1,1])for(const responseDelay of [0,.05,.1,.15,.175,.2,.25]) {
    const s=createGame({version:1,levelIndex:1,current:{}}),i=s.insects.find(q=>q.type===type),top=s.platforms.find(p=>p.id===i.perchId);
    // Focused encounter setup only. The trial below changes the world solely
    // through ordinary controller inputs; jump duration matches the cold play.
    s.player.x=i.x+dir*separation;s.player.y=top.y-s.player.h;s.player.grounded=true;s.player.invulnerable=0;
    i.state='warning';i.phase=0;i.dir=dir;
    let cueTime=null,jumpTime=null,jumpState=null,hits=0,sawAirAvoid=false;
    for(let n=0;n<12/DT&&i.state!=='calm';n++) {
      if(cueTime===null&&s.encounter?.cue==='jump')cueTime=s.time;
      const launch=jumpTime===null&&cueTime!==null&&s.time-cueTime>=responseDelay&&s.player.grounded;
      if(launch){jumpTime=s.time;jumpState=i.state;}
      const jumping=jumpTime!==null&&s.time-jumpTime<.65;
      updateGame(s,{jump:jumping,jumpPressed:launch,charm:jumpTime!==null&&!jumping},DT);
      hits+=s.events.filter(e=>e.type==='hurt').length;s.events.length=0;
      if(!s.player.grounded&&s.encounter?.cue==='avoid')sawAirAvoid=true;
    }
    const label=`${type} separation${separation} direction${dir} response${responseDelay}`;
    assert.equal(hits,0,`${label}: cue-following jump avoids every contact`);
    assert.equal(i.state,'calm',`${label}: clean pass allows an ordinary E song`);
    assert.ok(sawAirAvoid,`${label}: airborne cue says stay clear`);
    if(separation===39)assert.equal(jumpState,'warning',`${label}: close contact is anticipated`);
    if(separation===210&&type==='moth')assert.equal(jumpState,'attack',`${label}: distant moth is anticipated during approach`);
    trials++;if(jumpState==='warning')warningJumps++;else attackJumps++;
  }
  console.log('Predictive cue trials:',JSON.stringify({trials,warningJumps,attackJumps,hits:0,friendships:trials}));
});

test('predictive cues respect safe charge bounds and the stationary sleeper sweep',()=>{
  const refuge=createGame(),guard=refuge.insects[0],top=refuge.platforms.find(p=>p.id===guard.perchId);
  refuge.player.x=guard.safeRest.x-15;refuge.player.y=top.y-62;refuge.player.grounded=true;
  guard.state='warning';guard.phase=guard.warningDuration-.1;guard.dir=-1;
  tick(refuge);assert.equal(refuge.encounter.impactIn,null);assert.equal(refuge.encounter.cue,'brace');assert.match(refuge.encounter.text,/clear of its rush/);
  for(const responseDelay of [0,.05,.15,.2,.25]) {
    const s=createGame({version:1,levelIndex:2,current:{}}),i=s.insects.find(q=>q.type==='caterpillar');
    s.player.x=i.homeX-100;s.player.y=s.level.groundY-62;s.player.grounded=true;s.player.invulnerable=0;
    i.state='warning';i.phase=0;
    let cueTime=null,jumpTime=null,hits=0;
    for(let n=0;n<10/DT&&i.state!=='calm';n++) {
      if(cueTime===null&&s.encounter?.cue==='jump')cueTime=s.time;
      const launch=jumpTime===null&&cueTime!==null&&s.time-cueTime>=responseDelay;if(launch)jumpTime=s.time;
      const held=jumpTime!==null&&s.time-jumpTime<.65;
      updateGame(s,{jump:held,jumpPressed:launch,charm:jumpTime!==null&&!held},DT);
      hits+=s.events.filter(e=>e.type==='hurt').length;s.events.length=0;
    }
    assert.equal(hits,0,`sleeper response ${responseDelay}`);assert.equal(i.state,'calm');assert.equal(s.platforms.find(p=>p.insectId===i.id).active,true);
  }
});

test('moving rush relaxes immediately at its physical extent; stationary sweep keeps its duration',()=>{
  for(const type of ['moth','skimmer','beetle'])for(const dir of [-1,1]) {
    const s=createGame({version:1,levelIndex:1,current:{}}),i=s.insects.find(q=>q.type===type);
    const speed=i.attackSpeed||(type==='skimmer'?500:type==='moth'?300:340),bound=dir<0?i.attackBounds.left:i.attackBounds.right;
    i.state='attack';i.phase=.1;i.dir=dir;i.x=bound-dir*speed*DT*.5;
    tick(s);
    assert.equal(i.state,'recover',`${type} direction${dir}: stopped body is harmless and listening`);
    assert.ok(i.phase<i.attackDuration,'transition happens before maximum attack time');
  }
  const s=createGame({version:1,levelIndex:2,current:{}}),i=s.insects.find(q=>q.type==='caterpillar');i.state='attack';i.phase=.1;
  tick(s);assert.equal(i.state,'attack','stationary feeler sweep is unchanged');
});

test('entire five-chapter route completes using actual inputs and mandatory bridge',()=>{
  const s=createGame();const result=[];
  for(let chapter=0;chapter<5;chapter++) {
    const begin=s.stats.playTime,falls=s.stats.deaths;
    tick(s,{},.2);
    for(let station=0;station<4;station++) {
      if(chapter===2&&station===2) {
        go(s,4690);
        const sleeper=s.insects.find(i=>i.type==='caterpillar');
        assert.equal(s.platforms.find(p=>p.id==='sleeper-bridge').active,false,'ravine starts unbridged');
        const unbridged=createGame(serializeGame(s)),beforeFalls=unbridged.stats.deaths;
        until(unbridged,()=>unbridged.stats.deaths>beforeFalls,()=>{
          const p=unbridged.player,edge=unbridged.platforms.find(q=>q.id===p.groundId);
          const jump=p.grounded&&edge&&edge.x+edge.w-p.x-p.w<32;
          return {right:true,jump:jump||p.vy<0,jumpPressed:jump};
        },8,'unbridged ravine cannot be jumped');
        assert.ok(unbridged.player.x<5080,'failed crossing returns to near bank');
        go(s,4650);
        until(s,()=>sleeper.state==='calm',()=>({charm:true,jump:sleeper.state==='warning'&&sleeper.phase>sleeper.warningDuration-.1||s.player.vy<0,jumpPressed:sleeper.state==='warning'&&sleeper.phase>sleeper.warningDuration-.1&&s.player.grounded}),35,'befriend sleeper');
        assert.equal(s.platforms.find(p=>p.id==='sleeper-bridge').active,true);
        const bridgeRestore=createGame(serializeGame(s));
        assert.equal(bridgeRestore.platforms.find(p=>p.id==='sleeper-bridge').active,true,'earned bridge survives save');
        go(s,6400);
      }
      collectStation(s,station);
    }
    assert.equal(s.samples.filter(a=>a.collected).length,4);
    go(s,s.level.exit.x-20);
    until(s,()=>s.player.grounded,{},3,'land at passage');
    result.push({chapter:chapter+1,seconds:Number((s.stats.playTime-begin).toFixed(1)),falls:s.stats.deaths-falls});
    tick(s,{interact:true});
    assert.ok(chapter===4?s.finished:s.levelIndex===chapter+1,'passage advances');
  }
  assert.equal(s.finished,true);assert.equal(s.stats.samples,20);assert.equal(s.stats.calmed,21);
  assert.ok(s.history['chapter-3'].calmed.includes('sleeper'));
  const endX=s.player.x,endTime=s.stats.playTime;
  tick(s,{left:true},.8);assert.ok(s.player.x<endX-100,'free exploration continues after ending');
  assert.equal(s.stats.playTime,endTime,'completed journey clock stays fixed');
  assert.equal(s.player.energy,100,'restored air remains harmless');
  console.log('Actual-input campaign:',JSON.stringify(result),'total seconds',s.stats.playTime.toFixed(1));
});

test('deterministic stepping and robust malformed save',()=>{
  const a=createGame(),b=createGame();for(let n=0;n<1000;n++){const input={right:n<400,jump:n%100<45,jumpPressed:n%100===0,charm:n>500};tick(a,input);tick(b,input);}
  assert.deepEqual(serializeGame(a),serializeGame(b));assert.equal(createGame('{bad').levelIndex,0);assert.equal(LEVELS.length,5);assert.equal(PHYSICS.speed,320);
  const malformed=createGame({version:1,time:Infinity,stats:{samples:'oops'},current:{samples:5,calmed:{},pickups:false,insectProgress:{'insect-0':Infinity}}});
  assert.equal(malformed.time,0);assert.equal(malformed.stats.samples,0);assert.equal(malformed.insects[0].calm,0);
  a.insects[0].state='wary';a.insects[0].calm=.42;const partial=createGame(serializeGame(a));assert.equal(partial.insects[0].calm,.42,'partial friendship survives a reload');
});
