import { LEVELS } from './levels.js';

export const PHYSICS = Object.freeze({speed:320,acceleration:2200,friction:2600,gravity:1850,jumpSpeed:790,fallSpeed:1000,coyote:0.13,jumpBuffer:0.15,charmRange:215});
const clone = value => JSON.parse(JSON.stringify(value));
const clamp = (v,a,b)=>Math.max(a,Math.min(b,v));
const approach = (a,b,d)=>a<b?Math.min(a+d,b):Math.max(a-d,b);
const nonnegative=value=>Number.isFinite(Number(value))?Math.max(0,Number(value)):0;
const overlap = (a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
const distance = (a,b)=>Math.hypot(a.x+a.w/2-(b.x+b.w/2),a.y+a.h/2-(b.y+b.h/2));
function event(s,type,x,y,text,kind) { s.events.push({type,x,y,...(text?{text}:{}),...(kind?{kind}:{})}); }
function message(s,text,seconds=5) { s.message=text;s.messageTime=seconds; }
function enterLevel(s,index,record=null) {
  const level=clone(LEVELS[index]);
  Object.assign(s,{levelIndex:index,level,chapterTitle:level.name,platforms:level.platforms,insects:level.insects,samples:level.samples,energyPickups:level.energyPickups,checkpoints:level.checkpoints,particles:[],checkpoint:{...level.spawn,id:'start'},transition:0});
  const p=s.player;
  Object.assign(p,{...level.spawn,vx:0,vy:0,grounded:false,groundId:null,energy:100,maxEnergy:100,invulnerable:1.2,charming:false,charmPhase:0,charmStun:0,anim:0,coyote:0,jumpBuffer:0,prevJump:false,dead:false,airWarning:false});
  if(record&&typeof record==='object') {
    const has=(key,id)=>Array.isArray(record[key])&&record[key].includes(id);
    for(const sample of s.samples) sample.collected=has('samples',sample.id);
    for(const insect of s.insects) {
      if(has('calmed',insect.id)) {insect.state='calm';insect.calm=1;insect.phase=10;if(insect.type==='caterpillar')insect.bridgeProgress=1;}
      else insect.calm=clamp(nonnegative(record.insectProgress?.[insect.id]),0,.999);
    }
    for(const pickup of s.energyPickups) pickup.collected=has('pickups',pickup.id);
    if(record.checkpoint&&Number.isFinite(record.checkpoint.x)&&Number.isFinite(record.checkpoint.y)) {
      const valid=s.checkpoints.find(c=>c.id===record.checkpoint.id);
      if(valid) {s.checkpoint={x:valid.x,y:valid.y-p.h,id:valid.id};valid.active=true;p.x=s.checkpoint.x;p.y=s.checkpoint.y;}
    }
  }
  if(s.insects.some(i=>i.type==='caterpillar'&&i.state==='calm')) s.platforms.find(p=>p.insectId==='sleeper').active=true;
  message(s,level.opening,8);
  event(s,'chapter',p.x,p.y,level.name,level.region);
}
export function createGame(saved=null) {
  if(typeof saved==='string') {try {saved=JSON.parse(saved);}catch {saved=null;}}
  const s={version:1,time:0,levelIndex:0,level:null,player:{w:30,h:62,facing:1},platforms:[],insects:[],samples:[],energyPickups:[],checkpoints:[],particles:[],events:[],stats:{samples:0,calmed:0,deaths:0,playTime:0},finished:false,chapterTitle:'',message:'',messageTime:0,history:{},checkpoint:null};
  const valid=saved&&saved.version===1;
  if(valid) {
    s.history=saved.history&&typeof saved.history==='object'&&!Array.isArray(saved.history)?clone(saved.history):{};
    for(const key of Object.keys(s.stats)) s.stats[key]=nonnegative(saved.stats?.[key]);
    s.time=nonnegative(saved.time);
  }
  const completed=valid&&saved.finished===true;
  const savedIndex=valid?clamp(Math.floor(Number(saved.levelIndex)||0),0,LEVELS.length-1):0;
  const index=completed?LEVELS.length-1:savedIndex;
  // An inconsistent completed index must not reinterpret another chapter's
  // identically named specimen/friend IDs as achievements in the final region.
  const record=completed&&Number(saved.levelIndex)!==index?s.history[LEVELS[index].id]:(valid?saved.current:null);
  enterLevel(s,index,record);
  if(completed) {
    s.finished=true;
    const p=s.player;
    Object.assign(p,{x:s.level.exit.x-90,y:s.level.groundY-p.h,vx:0,vy:0,facing:1,grounded:true,invulnerable:0,energy:100});
    p.groundId=s.platforms.find(platform=>platform.active&&platform.y===s.level.groundY&&p.x+p.w>platform.x&&p.x<platform.x+platform.w)?.id||null;
    let slot=0;
    for(const insect of s.insects)if(insect.state==='calm'&&insect.follow) {
      // Stage only already earned followers for the restored composition.
      // Reloading creates neither a discovery nor a new following relationship.
      insect.x=p.x-100-slot++*28;insect.y=p.y+(insect.type==='beetle'?p.h-insect.h:5);insect.followVx=0;insect.dir=p.facing;
    }
    message(s,s.level.ending,10000);
  }
  return s;
}
function currentRecord(s) {
  return {samples:s.samples.filter(a=>a.collected).map(a=>a.id),calmed:s.insects.filter(a=>a.state==='calm').map(a=>a.id),insectProgress:Object.fromEntries(s.insects.filter(a=>a.calm>0&&a.state!=='calm').map(a=>[a.id,a.calm])),pickups:s.energyPickups.filter(a=>a.collected).map(a=>a.id),checkpoint:{...s.checkpoint}};
}
export function serializeGame(s) {return {version:1,time:s.time,levelIndex:s.levelIndex,stats:{...s.stats},finished:s.finished,history:clone(s.history),current:currentRecord(s)};}
export function restartCheckpoint(s) {
  const p=s.player;
  p.x=s.checkpoint.x;p.y=s.checkpoint.y;p.vx=0;p.vy=0;p.energy=100;p.invulnerable=2;p.grounded=false;p.groundId=null;p.coyote=0;p.jumpBuffer=0;p.charming=false;p.charmStun=0;p.dead=false;
  for(const insect of s.insects) if(insect.state!=='calm') {insect.x=insect.homeX;insect.y=insect.homeY;insect.state='wary';insect.phase=-1;insect.calm=Math.max(0,insect.calm-0.1);}
  event(s,'respawn',p.x,p.y,'Safe at the last refuge');
}
function hurt(s,insect) {
  const p=s.player;if(p.invulnerable>0)return;
  p.energy=Math.max(10,p.energy-(insect.damage||18));p.invulnerable=1.5;p.vx=(p.x<insect.x?-1:1)*(insect.firstGuardian?170:320);p.vy=insect.firstGuardian?-210:-330;
  p.charmStun=1.5;
  event(s,'hurt',p.x,p.y,'Give it room. Hum when it rests.');
  message(s,'Give it room. Hum when it rests.',3);
}
function calmInsect(s,i) {
  i.state='calm';i.calm=1;i.phase=0;s.stats.calmed++;
  event(s,'calm',i.x+i.w/2,i.y,'A new companion',i.type);
  s.player.energy=Math.min(100,s.player.energy+18);
  if(i.type==='caterpillar') {
    s.platforms.find(p=>p.insectId===i.id).active=true;
    message(s,'The sleeper unfolds across the ravine. Walk along its back.',7);
    event(s,'bridge',i.x,i.y,'The sleeper makes a way',i.type);
  } else message(s,i.follow?'It answers your song. Your new friend follows the path.':'It settles. The culture beside it is safe to gather.',4);
}
function updateInsect(s,i,dt) {
  const p=s.player;
  const attending=i.state==='recover'&&!i.hitThisPass&&p.charming&&!p.charmStun&&distance(p,i)<PHYSICS.charmRange;
  // Once a clean recovery actually connects with a song, the creature attends
  // instead of retreating or expiring the opportunity halfway through it.
  if(!attending)i.phase+=dt;
  if(i.state==='calm') {
    i.telegraph=0;
    if(i.type==='caterpillar') {i.bridgeProgress=approach(i.bridgeProgress||0,1,dt*0.65);return;}
    if(i.follow) {
      const slot=Number(i.id.slice(-1))||0;
      const target=p.x-p.facing*(100+(slot%3)*16);
      const error=target-i.x;
      // Match a walking friend's velocity; positional feedback closes larger
      // gaps continuously, including companions left off screen. No catch-up
      // teleport, collision body or maximum tracking distance is involved.
      const wantedVx=clamp(p.vx+error*3,-700,700);
      i.followVx=approach(i.followVx||0,wantedVx,dt*1900);
      i.x+=i.followVx*dt;
      // Friends are deliberately ethereal while following: never block jumps.
      const targetY=p.y+(i.type==='beetle'?p.h-i.h:5);
      i.y=approach(i.y,targetY,dt*clamp(120+Math.abs(targetY-i.y)*4,120,850));
    } else if(i.type!=='beetle') i.y=i.homeY+Math.sin(s.time*1.8+i.homeX)*10;
    return;
  }
  const d=distance(p,i), alert=d<(i.type==='caterpillar'?350:430);
  const resting=i.state==='recover';
  i.telegraph=i.state==='warning'?clamp(i.phase/(i.warningDuration||1.1),0,1):0;
  i.charmable=resting&&!i.hitThisPass;
  i.inCharmRange=d<PHYSICS.charmRange;
  i.listening=p.charming&&i.charmable&&!p.charmStun&&i.inCharmRange;
  if(p.charming&&resting&&!i.hitThisPass&&!p.charmStun&&d<PHYSICS.charmRange) {
    const rate=1/(i.calmDuration||(i.type==='caterpillar'?2.7:1.8));
    i.calm=Math.min(1,i.calm+dt*rate);
    if(i.calm>=1) {calmInsect(s,i);return;}
  }
  // Progress survives misses; no need to execute one perfect uninterrupted song.
  if(i.state==='wary') {
    if(i.type!=='beetle'&&i.type!=='caterpillar') i.y=i.homeY+Math.sin(s.time*2)*12;
    if(alert&&i.phase>0.6) {i.state='warning';i.phase=0;i.dir=p.x<i.x?-1:1;event(s,'warning',i.x,i.y,null,i.type);}
  } else if(i.state==='warning'&&i.phase>(i.warningDuration||1.1)) {
    i.state='attack';i.phase=0;i.attackY=p.y+15;i.hitThisPass=false;
    event(s,'attack',i.x,i.y,null,i.type);
  } else if(i.state==='attack') {
    let reachedEnd=false;
    if(i.type==='caterpillar') {
      // A broad feeler sweep, with a visible warning and a stationary safe edge.
      if(i.phase<0.5&&d<160&&p.grounded) {i.hitThisPass=true;hurt(s,i);}
    } else {
      i.x+=i.dir*(i.attackSpeed||(i.type==='skimmer'?500:i.type==='moth'?300:340))*dt;
      const left=i.attackBounds?.left??i.homeX-290,right=i.attackBounds?.right??i.homeX+260;
      i.x=clamp(i.x,left,right);
      reachedEnd=i.dir<0?i.x<=left:i.x>=right;
      if(i.type==='moth')i.y=i.homeY+Math.sin(Math.min(1,i.phase/(i.attackDuration||.95))*Math.PI)*75;
      else if(i.type==='skimmer')i.y=approach(i.y,i.homeY+52,dt*290);
      if(overlap(p,{x:i.x+8,y:i.y+8,w:i.w-16,h:i.h-10})) {i.hitThisPass=true;hurt(s,i);}
    }
    if(reachedEnd||i.phase>(i.attackDuration||.75)) {i.state='recover';i.phase=0;event(s,'recover',i.x,i.y,i.hitThisPass?'Give it room on its next pass':'Now: hold E to hum',i.type);}
  } else if(i.state==='recover'&&i.phase>(i.recoverDuration||(i.type==='caterpillar'?4.8:3.8))) {
    i.state='wary';i.phase=-0.2;
  }
  if(i.state!=='attack'&&!i.listening) {
    i.x=approach(i.x,i.homeX-i.w/2,dt*48);
    i.y=approach(i.y,i.homeY,dt*55);
  }
}
function contactPrediction(s,i) {
  if(i.state!=='warning'&&i.state!=='attack')return Infinity;
  const p=s.player;
  const warningLeft=i.state==='warning'?Math.max(0,(i.warningDuration||1.1)-i.phase):0;
  if(i.type==='caterpillar')return distance(p,i)<160&&(i.state==='warning'||i.phase<.5)?warningLeft:Infinity;
  const dir=i.dir||1,speed=i.attackSpeed||(i.type==='skimmer'?500:i.type==='moth'?300:340);
  // Ignore a rush that has already passed the player's entire collision body.
  if(dir<0&&i.x+i.w-8<=p.x||dir>0&&i.x+8>=p.x+p.w)return Infinity;
  const gap=dir<0?(i.x+8)-(p.x+p.w):p.x-(i.x+i.w-8);
  const closingSpeed=speed-dir*p.vx;
  if(closingSpeed<=0)return Infinity;
  // Account for player movement while the creature finishes bracing, then use
  // relative horizontal velocity to predict arrival rather than attack onset.
  const gapAtRush=Math.max(0,gap+dir*p.vx*warningLeft);
  const travel=gapAtRush/closingSpeed;
  const attackLeft=i.state==='attack'?Math.max(0,(i.attackDuration||.75)-i.phase):(i.attackDuration||.75);
  if(travel>attackLeft)return Infinity;
  const arrival=warningLeft+travel;
  const projectedX=p.x+p.vx*arrival;
  const left=i.attackBounds?.left??i.homeX-290,right=i.attackBounds?.right??i.homeX+260;
  // A moss refuge beyond the charge's endpoint is a valid way to avoid it.
  if(dir<0&&projectedX+p.w<=left+8||dir>0&&projectedX>=right+i.w-8)return Infinity;
  return arrival;
}
function encounterContext(s) {
  const nearby=s.insects.filter(i=>i.state!=='calm'&&distance(s.player,i)<330).sort((a,b)=>distance(s.player,a)-distance(s.player,b))[0];
  if(!nearby){s.encounter=null;s.encounterKey=null;return;}
  const i=nearby;
  let text,key=i.state,cue='brace';
  const impactIn=contactPrediction(s,i);
  const warningLeft=i.state==='warning'?Math.max(0,(i.warningDuration||1.1)-i.phase):0;
  const arrivalWithinRush=impactIn-warningLeft+(i.state==='attack'?i.phase:0);
  // Close flyers need extra lift time for their raised wings. Distant rushes
  // cue their arrival instead of asking for a premature jump during bracing.
  const jumpLead=i.type==='caterpillar'?.3:(i.type==='moth'||i.type==='skimmer')&&arrivalWithinRush<.18?.4:.35;
  const imminent=impactIn<=jumpLead&&s.player.grounded;
  if((i.state==='warning'||i.state==='attack')&&imminent) {
    cue='jump';key+='-jump';text=i.type==='caterpillar'?'Jump now — clear the feeler sweep!':'Jump now — clear its approaching rush!';
  } else if(i.state==='warning') {
    const close=distance(s.player,i)<130;
    cue=s.player.grounded?'brace':'avoid';
    key+=s.player.grounded?close?'-close':'-wait':'-airborne';
    text=!s.player.grounded?'Stay clear. Let it pass beneath you.':!Number.isFinite(impactIn)?'You are clear of its rush. Wait here; answer when it rests.':close?'Step back. Give it room; watch for the jump cue.':'It is bracing. Give it room; jump when its rush approaches.';
  } else if(i.state==='attack'){cue='avoid';text='Stay clear; answer after it passes.';}
  else if(i.state==='recover'&&i.hitThisPass){cue='settle';key+='-blocked';text='That rush touched you. Step aside or jump over the next; then it will listen.';}
  else if(i.state==='recover'&&!i.inCharmRange){cue='approach';key+='-far';text='It is resting. Move closer, then hold E to hum.';}
  else if(i.state==='recover'&&i.listening){cue='listening';key+='-listening';text=`It is listening. Keep holding E — ${Math.round(i.calm*100)}% befriended.`;}
  else if(i.state==='recover'){cue='listen';key+='-ready';text='Now it is listening: hold E nearby to hum.';}
  else text='Give it a little room. Jump over its rush, then hum while it rests.';
  s.encounter={id:i.id,state:i.state,cue,impactIn:Number.isFinite(impactIn)?impactIn:null,firstGuardian:!!i.firstGuardian,text,charmable:i.charmable,inCharmRange:i.inCharmRange,listening:i.listening,hitThisPass:!!i.hitThisPass,calm:i.calm};
  const nextKey=i.id+':'+key;
  if(s.encounterKey!==nextKey||s.messageTime<.4||i.listening){message(s,text,2);s.encounterKey=nextKey;}
}
function integratePlayer(s,input,dt) {
  const p=s.player;
  const jumpPressed=input.jumpPressed||!!input.jump&&!p.prevJump;
  p.prevJump=!!input.jump;
  p.jumpBuffer=jumpPressed?PHYSICS.jumpBuffer:Math.max(0,p.jumpBuffer-dt);
  p.coyote=p.grounded?PHYSICS.coyote:Math.max(0,p.coyote-dt);
  p.invulnerable=Math.max(0,p.invulnerable-dt);
  p.charmStun=Math.max(0,(p.charmStun||0)-dt);
  p.charming=!!input.charm;p.charmPhase=p.charming?p.charmPhase+dt:0;
  const axis=(input.right?1:0)-(input.left?1:0);
  if(axis)p.facing=axis;
  const speed=p.charming?165:PHYSICS.speed;
  p.vx=approach(p.vx,axis*speed,(axis?PHYSICS.acceleration:PHYSICS.friction)*dt);
  if(p.jumpBuffer>0&&p.coyote>0) {
    p.vy=-PHYSICS.jumpSpeed;p.grounded=false;p.coyote=0;p.jumpBuffer=0;
    event(s,'jump',p.x,p.y);
  }
  // Early release cuts upward speed rather than adding a delayed second gravity.
  if(!input.jump&&p.vy<-300)p.vy=approach(p.vy,-300,dt*3200);
  p.vy=Math.min(PHYSICS.fallSpeed,p.vy+PHYSICS.gravity*dt);
  p.x=clamp(p.x+p.vx*dt,0,s.level.width-p.w);
  const oldBottom=p.y+p.h;
  p.y+=p.vy*dt;p.grounded=false;p.groundId=null;
  if(p.vy>=0) {
    for(const platform of s.platforms) {
      if(!platform.active||input.down&&platform.oneWay)continue;
      if(p.x+p.w>platform.x+2&&p.x<platform.x+platform.w-2&&oldBottom<=platform.y+9&&p.y+p.h>=platform.y) {
        p.y=platform.y-p.h;p.vy=0;p.grounded=true;p.groundId=platform.id;
      }
    }
  }
  p.anim+=dt*(Math.abs(p.vx)>10?Math.abs(p.vx)/55:1);
  p.energy=Math.max(0,p.energy-dt*(p.charming?0.23:0.18));
  if(p.energy<25&&!p.airWarning) {p.airWarning=true;message(s,'Low filter charge. Rest beside a glowing refuge or gather dew.',5);}
  if(p.energy>45)p.airWarning=false;
  if(p.y>s.level.height+80||p.energy<=0) {
    if(!s.finished)s.stats.deaths++;
    event(s,'fall',p.x,p.y,'The refuge catches your signal');restartCheckpoint(s);
  }
}
export function updateGame(s,input={},dt=1/120) {
  dt=clamp(Number(dt)||0,0,1/30);if(!dt)return;
  s.time+=dt;if(!s.finished)s.stats.playTime+=dt;
  s.messageTime=Math.max(0,s.messageTime-dt);
  for(const platform of s.platforms) if(platform.motion) {
    const oldX=platform.x,oldY=platform.y,m=platform.motion;
    const offset=Math.sin(s.time*m.speed+m.phase)*m.range;
    if(m.axis==='x')platform.x=platform.baseX+offset;else platform.y=platform.baseY+offset;
    if(s.player.groundId===platform.id){s.player.x+=platform.x-oldX;s.player.y+=platform.y-oldY;}
  }
  if(s.finished)s.player.energy=100;
  integratePlayer(s,input,dt);
  const p=s.player;
  for(const i of s.insects)if(!s.finished||i.state==='calm')updateInsect(s,i,dt);
  if(!s.finished)encounterContext(s);
  // The ending may be dismissed for a quiet walk. Keep physics and companions,
  // freeze the completed journey clock, and never re-enter the restoration gate.
  if(s.finished){p.energy=100;return;}
  for(const c of s.checkpoints) {
    if(Math.abs(p.x+p.w/2-c.x)<c.radius&&Math.abs(p.y+p.h-c.y)<90) {
      p.energy=approach(p.energy,100,dt*28);
      if(s.checkpoint.id!==c.id) {
        for(const other of s.checkpoints)other.active=other.id===c.id;
        s.checkpoint={x:c.x,y:c.y-p.h,id:c.id};
        event(s,'checkpoint',c.x,c.y,c.name);message(s,`${c.name} — filter refilled; progress saved.`,3);
      }
    }
  }
  for(const a of s.energyPickups) if(!a.collected&&Math.hypot(p.x+p.w/2-a.x,p.y+p.h/2-a.y)<48) {
    a.collected=true;p.energy=Math.min(100,p.energy+28);event(s,'energy',a.x,a.y,'Fresh dew');
  }
  for(const a of s.samples) if(!a.collected&&Math.hypot(p.x+p.w/2-a.x,p.y+p.h/2-a.y)<52) {
    const guard=s.insects.find(i=>i.id===a.guardId);
    if(!guard||guard.state==='calm') {
      a.collected=true;s.stats.samples++;p.energy=Math.min(100,p.energy+12);
      event(s,'sample',a.x,a.y,a.name,a.kind);message(s,`${a.name} gathered. ${s.samples.filter(x=>x.collected).length}/${s.samples.length} cultures found.`,4);
    } else if((a.hintTime||0)<s.time) {a.hintTime=s.time+5;if(!s.encounter)message(s,'The insect guards this culture. Dodge, then hum during its rest.',4);}
  }
  const ex=s.level.exit;
  if(Math.abs(p.x-ex.x)<115&&Math.abs(p.y+p.h-ex.y)<150) {
    const missing=s.samples.filter(a=>!a.collected).length;
    if(missing===0) {
      if(input.interactPressed||input.interact) {
        s.history[s.level.id]=currentRecord(s);
        if(s.levelIndex===LEVELS.length-1) {
          s.finished=true;p.energy=100;message(s,s.level.ending,10000);
          event(s,'ending',ex.x,ex.y,s.level.ending);event(s,'restoration',ex.x,ex.y);
        } else enterLevel(s,s.levelIndex+1);
      } else if(s.messageTime<1)message(s,s.levelIndex===4?'Press E to seed the root filter.':'Press E to enter the next region.',2);
    } else if(s.messageTime<1)message(s,`${missing} culture${missing===1?' remains':'s remain'} in this region. Follow the glowing specimen flowers.`,3);
  }
}
export function getObjective(s) {
  if(s.finished)return 'The root filters are alive. The forest can breathe again.';
  const remaining=s.samples.filter(a=>!a.collected);
  if(!remaining.length)return s.levelIndex===4?'Bring the cultures to the hollow tree. Press E to restore the root filter.':'Reach the glowing passage at the right edge; press E to continue.';
  const bridge=s.insects.find(i=>i.type==='caterpillar');
  if(bridge&&bridge.state!=='calm'&&s.player.x>4400)return 'Befriend the great sleeper: dodge its feelers, then hold E while it rests.';
  return `Gather ${remaining.length} living culture${remaining.length===1?'':'s'}. Watch for the warning, dodge the rush, then hold E while it rests.`;
}
