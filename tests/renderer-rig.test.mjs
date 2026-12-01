import test from 'node:test';
import assert from 'node:assert/strict';
import {solveTwoBone, facePoint, sourceFootDrop, getHeroPose,createPaintedHero,advanceRestoration,guardianCue,summitPreview} from '../src/paint.js';

const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} != ${b}`);

test('reachable and clamped targets preserve both bone lengths',()=>{
  for(const target of [{x:0,y:21},{x:14,y:16},{x:-20,y:4},{x:100,y:60},{x:0,y:0}]){
    const a={x:0,y:0},p=solveTwoBone(a,target,12.5,11.5);
    close(dist(a,p.joint),12.5);close(dist(p.joint,p.end),11.5);
    for(const v of [p.joint.x,p.joint.y,p.end.x,p.end.y])assert.ok(Number.isFinite(v));
    assert.ok(dist(a,p.end)<=24);assert.ok(dist(a,p.end)>=1);
  }
});

test('far target clamps on its original ray; near target avoids a singularity',()=>{
  const far=solveTwoBone({x:2,y:3},{x:102,y:3},10,8);
  assert.equal(far.clamped,true);close(far.end.y,3);assert.ok(far.end.x<20.001);
  const near=solveTwoBone({x:0,y:0},{x:0,y:0},10,8);
  assert.equal(near.clamped,true);assert.ok(dist({x:0,y:0},near.end)>2);
});

test('forward knee bends right in local pose and mirrors with facing',()=>{
  const p=solveTwoBone({x:0,y:0},{x:0,y:20},12.5,12.5);
  assert.ok(p.joint.x>0);
  const left=facePoint(p.joint,-1,{x:100,y:200}),right=facePoint(p.joint,1,{x:100,y:200});
  close(left.x-100,-(right.x-100));close(left.y,right.y);
});

test('an elbow hint selects the appropriate anatomical bend',()=>{
  const a={x:0,y:0},b={x:18,y:0};
  assert.ok(solveTwoBone(a,b,12,11,{x:9,y:10}).joint.y>0);
  assert.ok(solveTwoBone(a,b,12,11,{x:9,y:-10}).joint.y<0);
});

test('source sole calibration puts the boot precisely on the baseline',()=>{
  const drop=sourceFootDrop(.18,.73,.90,12.5);
  const baseline=620,ankle=baseline-drop;
  close(ankle+(.90-.73)/(.73-.18)*12.5,baseline);
  close(facePoint({x:4,y:ankle},-1).y,ankle);
});

test('idle, sprint, airborne and charm poses keep rigid bones and game state',()=>{
  for(const p of [{vx:0,vy:0,grounded:true,facing:1},{vx:320,vy:0,grounded:true,facing:1},{vx:-320,vy:-500,grounded:false,facing:-1},{vx:30,vy:0,grounded:true,facing:1,charming:true}]){
    const before=JSON.stringify(p);
    for(let i=0;i<60;i++){
      const pose=getHeroPose(p,i/30,{far:3.5,near:3.5});
      for(const side of ['far','near']){
        close(dist(pose.legs[side].root,pose.legs[side].joint),14);
        close(dist(pose.legs[side].joint,pose.legs[side].end),16);
        close(dist(pose.arms[side].root,pose.arms[side].joint),12);
        close(dist(pose.arms[side].joint,pose.arms[side].end),10.5);
      }
      if(!p.vx&&p.grounded){close(pose.legs.far.end.y+3.5,0);close(pose.legs.near.end.y+3.5,0);}
    }
    assert.equal(JSON.stringify(p),before);
  }
});

test('late-session acceleration and facing do not reset the gait phase',()=>{
  const p={anim:9000,vx:180,vy:0,grounded:true,facing:1};
  const a=getHeroPose(p,10000),b=getHeroPose({...p,vx:181},10000.01),c=getHeroPose({...p,facing:-1},10000.01);
  close(a.phase,b.phase);close(a.phase,c.phase);
  assert.ok(dist(a.legs.near.end,b.legs.near.end)<1);
  const next=getHeroPose({...p,anim:p.anim+1/120*180/55},10000+1/120);
  close(next.phase-a.phase,1/120*180/55*3.1);
});

test('a full-speed stance foot stays planted in world space',()=>{
  const p={anim:0,vx:320,vy:0,grounded:true,facing:1};
  const first=getHeroPose(p,5000,{far:3.5,near:3.5});
  for(let i=1;i<7;i++){
    const dt=i/120,pose=getHeroPose({...p,anim:dt*320/55},5000+dt,{far:3.5,near:3.5});
    assert.equal(pose.legs.far.stance,true);
    close(320*dt+pose.legs.far.end.x,first.legs.far.end.x);
    close(pose.legs.far.end.y+3.5,0);
  }
});

test('partial or missing artwork preserves the complete native fallback',()=>{
  for(const assets of [{},{heroCore:{complete:true,naturalWidth:1254}}]){
    const p={x:10,y:20},before=JSON.stringify(p);
    assert.equal(createPaintedHero(assets).draw({},p,10000),false);
    assert.equal(JSON.stringify(p),before);
  }
});

test('restoration blends once; loading a completed save is immediately complete',()=>{
  close(advanceRestoration(0,true,.8),.5);
  close(advanceRestoration(.5,true,.8),1);
  close(advanceRestoration(0,true,1/60,true),1);
  close(advanceRestoration(1,false,1/60),0);
});

test('guardian words use the supplied encounter cue, never reconstructed timing',()=>{
  for(const cue of ['listen','listening'])assert.deepEqual(guardianCue({id:'moth',cue,state:'attack',impactIn:0}),{id:'moth',text:'HOLD E'});
  assert.deepEqual(guardianCue({id:'moth',cue:'jump',state:'recover'}),{id:'moth',text:'JUMP'});
  for(const cue of ['brace','avoid','approach','settle',undefined])assert.equal(guardianCue({id:'moth',cue}),null);
  assert.equal(guardianCue(null),null);
});

test('downward preview is bounded, edge-directed and only for a collected summit',()=>{
  const state={player:{x:480,w:30,vx:200,grounded:true,groundId:'summit'},platforms:[{id:'summit',kind:'branch',x:0,y:400,w:550,active:true},{id:'return',optional:true,x:705,y:555,w:190,active:true}],samples:[{collected:true,route:[{platformId:'summit'}]}]};
  const before=JSON.stringify(state);assert.ok(summitPreview(state)>0);assert.ok(summitPreview(state)<=110);
  close(summitPreview({...state,player:{...state.player,x:530}}),110);
  for(const player of [{grounded:false},{vx:0},{vx:-200},{groundId:'ground'},{x:100}])close(summitPreview({...state,player:{...state.player,...player}}),0);
  close(summitPreview({...state,samples:[{collected:false,route:[{platformId:'summit'}]}]}),0);
  close(summitPreview({...state,platforms:[{...state.platforms[0],kind:'leaf'},state.platforms[1]]}),0);
  close(summitPreview(state,true),0);close(summitPreview({...state,reducedMotion:true}),0);assert.equal(JSON.stringify(state),before);
});
