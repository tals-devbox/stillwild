// Stillwild painted puppet. Kinematics are independent of Canvas and gameplay.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const GAIT_PHASE_FACTOR=2.7;

export function guardianCue(encounter){
  if(!encounter?.id)return null;
  const text=encounter.cue==='jump'?'JUMP':['listen','listening'].includes(encounter.cue)?'HOLD E':null;
  return text?{id:encounter.id,text}:null;
}

export function summitPreview(state,reduced=false){
  const p=state.player;
  if(reduced||state.reducedMotion||!p?.grounded||Math.abs(p.vx||0)<20)return 0;
  const summit=state.platforms?.find(platform=>platform.id===p.groundId);
  if(!summit||summit.kind!=='branch'||summit.active===false)return 0;
  const sample=state.samples?.find(s=>s.collected&&s.route?.at(-1)?.platformId===summit.id);
  if(!sample)return 0;
  const dir=p.vx>0?1:-1,edge=dir>0?summit.x+summit.w:summit.x;
  const landing=state.platforms.find(platform=>platform.active!==false&&platform.optional&&platform.y>summit.y&&platform.y-summit.y<=240&&(dir>0?platform.x>=edge&&platform.x-edge<500:platform.x+platform.w<=edge&&edge-platform.x-platform.w<500));
  if(!landing)return 0;
  const distance=(edge-(p.x+p.w/2))*dir,t=clamp((240-distance)/200,0,1);
  return 110*t*t*(3-2*t);
}

export function advanceRestoration(current,finished,dt,firstFrame=false){
  if(!finished)return 0;
  return firstFrame?1:clamp(current+Math.max(0,dt)/1.6,0,1);
}

export function facePoint(p,facing,origin={x:0,y:0}) {
  return {x:origin.x+p.x*(facing<0?-1:1),y:origin.y+p.y};
}

export function sourceFootDrop(kneeY,ankleY,soleY,shinLength) {
  return (soleY-ankleY)/(ankleY-kneeY)*shinLength;
}

export function solveTwoBone(root,target,upper,lower,hint=null) {
  let dx=target.x-root.x,dy=target.y-root.y,raw=Math.hypot(dx,dy);
  if(raw<1e-9){dx=0;dy=1;}
  const direction=Math.atan2(dy,dx),distance=clamp(raw,Math.abs(upper-lower)+1e-5,upper+lower-1e-5);
  const end={x:root.x+Math.cos(direction)*distance,y:root.y+Math.sin(direction)*distance};
  const angle=Math.acos(clamp((upper*upper+distance*distance-lower*lower)/(2*upper*distance),-1,1));
  const a={x:root.x+Math.cos(direction+angle)*upper,y:root.y+Math.sin(direction+angle)*upper};
  const b={x:root.x+Math.cos(direction-angle)*upper,y:root.y+Math.sin(direction-angle)*upper};
  const score=p=>hint?(p.x-hint.x)**2+(p.y-hint.y)**2:-p.x;
  return {root:{...root},joint:score(a)<=score(b)?a:b,end,clamped:Math.abs(raw-distance)>1e-6};
}

export function solveArm(root,target){
  // Facing-right anatomy: the elbow folds behind the wrist, unlike a knee.
  // A low rearward hint also chooses the hanging/downward branch at an x tie.
  return solveTwoBone(root,target,12,10.5,{x:root.x-1000,y:Math.max(root.y,target.y)+10});
}

export function getHeroPose(player,time,footDrop={far:3.5,near:3.5}) {
  const speed=Math.abs(player.vx||0),running=player.grounded&&speed>20,phase=Number.isFinite(player.anim)?player.anim*GAIT_PHASE_FACTOR:time*10,swing=running?Math.sin(phase):0;
  const weight=clamp((speed-20)/100,0,1),localDirection=Math.sign((player.vx||0)*(player.facing<0?-1:1))||1;
  const idleBob=Math.sin(time*2)*.5,bob=running?idleBob*(1-weight)+(1-Math.abs(Math.cos(phase)))*1.4*weight:idleBob;
  const rise=player.grounded?0:clamp(-(player.vy||0)/650,0,1),fall=player.grounded?0:clamp((player.vy||0)/700,0,1),apex=player.grounded?0:1-clamp(Math.abs(player.vy||0)/400,0,1);
  function foot(offset,center,drop,idle,airLift){
    if(!running)return {x:player.grounded?idle:(offset?10+rise*3-fall*4:-8-rise*4+fall*3),y:-drop-(player.grounded?0:offset?rise*8+apex*4:rise*13+apex*7),stance:!!player.grounded,angle:player.grounded?0:(offset?-.22*rise+.06*fall:.24*rise-.10*fall)};
    const tau=Math.PI*2,phi=((phase+offset)%tau+tau)%tau,k=GAIT_PHASE_FACTOR/55,reach=17.35,half=reach*k;
    const signed=phi>Math.PI?phi-tau:phi,stance=Math.abs(signed)<=half;
    let x,lift=0,angle=0;
    if(stance)x=-signed/k;
    else{
      const t=(phi-half)/(tau-2*half),t2=t*t,t3=t2*t,m=-(tau-2*half)/k;
      x=(2*t3-3*t2+1)*-reach+(t3-2*t2+t)*m+(-2*t3+3*t2)*reach+(t3-t2)*m;
      lift=Math.sin(Math.PI*t)*12.5;angle=Math.sin(Math.PI*t*2)*.16;
    }
    return {x:idle+(center+x*localDirection-idle)*weight,y:-drop-lift*weight,stance,angle:angle*weight};
  }
  const farFoot=foot(0,-3,footDrop.far,-5,7),nearFoot=foot(Math.PI,4,footDrop.near,6,0);
  const pelvis=-31+5*weight-bob;
  const farRoot={x:-3,y:pelvis},nearRoot={x:4,y:pelvis};
  const legs={far:{...solveTwoBone(farRoot,farFoot,14,16),stance:farFoot.stance,footAngle:farFoot.angle},near:{...solveTwoBone(nearRoot,nearFoot,14,16),stance:nearFoot.stance,footAngle:nearFoot.angle}};
  const lean=clamp((player.vx||0)*(player.facing<0?-1:1)/320,-1,1)*(player.grounded?.075:.045)+clamp((player.vy||0)/800,-1,1)*.018;
  const hip={x:0,y:-26-bob},rotate=p=>({x:hip.x+(p.x-hip.x)*Math.cos(lean)-(p.y-hip.y)*Math.sin(lean),y:hip.y+(p.x-hip.x)*Math.sin(lean)+(p.y-hip.y)*Math.cos(lean)});
  const breath=Math.sin(time*2.3)*.35,armSwing=running?swing*8*weight:0;
  const farShoulder=rotate({x:-6,y:-45-bob}),nearShoulder=rotate({x:6,y:-45-bob});
  const nearHand=rotate(player.charming?{x:23,y:-42-bob+breath}:{x:7-armSwing,y:-26-bob-Math.abs(armSwing)*.26-rise*5-fall*2});
  const farHand=rotate(player.charming?{x:11,y:-37-bob+breath*.6}:{x:-10+armSwing,y:-25-bob-Math.abs(armSwing)*.30-rise*7-fall*3});
  const arms={far:solveArm(farShoulder,farHand),near:solveArm(nearShoulder,nearHand)};
  return {legs,arms,bob,running,phase,swing,neck:rotate({x:-1,y:-51-bob}),hip,lean,headTilt:lean*.30-rise*.025+fall*.035+(player.charming?.018:0)};
}

// Temporal presentation state is local to the renderer, never serialized into
// gameplay. Feet are not interpolated: a stance remains a world-space contact.
export function createHeroMotion(){
  let previous=null,facing=1,lean=0,head=0,compression=0,hands=null,locks={},airborneRose=false;
  return {update(player,time,drop,dt=1/60){
    const desired=player.facing<0?-1:1,reset=!previous||previous.player!==player||time<previous.time-1e-6||Math.hypot((player.x||0)-previous.x,(player.y||0)-previous.y)>120;
    const oldFacing=facing;
    if(reset||desired===facing||Math.abs(player.vx||0)<65||Math.sign(player.vx||0)===desired)facing=desired;
    if(reset)airborneRose=!player.grounded&&(player.vy||0)<-80;
    if(player.grounded)airborneRose=false;else if((player.vy||0)<-80)airborneRose=true;
    const airVelocity=!player.grounded&&!airborneRose?Math.max(350,player.vy||0):player.vy;
    const turned=facing!==oldFacing,pose=getHeroPose({...player,facing,vy:airVelocity},time,drop),step=clamp(reset?dt:Math.min(dt,Math.max(0,time-previous.time)),0,.05),ease=1-Math.exp(-step*15);
    if(reset){lean=pose.lean;head=pose.headTilt;hands=null;compression=0;locks={};}
    else if(turned){lean=-lean;head=-head;if(hands)for(const side of ['far','near'])hands[side].x=-hands[side].x;}
    if(previous&&!reset&&!previous.grounded&&player.grounded)compression=Math.max(compression,clamp(previous.vy/250,.8,2.6));else compression*=Math.exp(-step*14);
    lean+=(pose.lean-lean)*ease;head+=(pose.headTilt-head)*ease;
    const pivot={...pose.hip},delta=lean-pose.lean;
    const body=p=>({x:pivot.x+(p.x-pivot.x)*Math.cos(delta)-(p.y-pivot.y)*Math.sin(delta),y:pivot.y+(p.x-pivot.x)*Math.sin(delta)+(p.y-pivot.y)*Math.cos(delta)+compression});
    pose.neck=body(pose.neck);pose.hip.y+=compression;
    const origin={x:(player.x||0)+(player.w||30)/2,y:(player.y||0)+(player.h||62)};
    for(const side of ['far','near']){
      let leg=pose.legs[side],end={...leg.end};
      if(!player.grounded&&previous&&!reset){const old=previous.pose.legs[side].end,k=1-Math.exp(-step*18);end.x=(turned?-old.x:old.x)+(end.x-(turned?-old.x:old.x))*k;end.y=old.y+(end.y-old.y)*k;}
      if(turned&&previous?.grounded&&player.grounded&&previous.pose.legs[side].stance&&leg.stance&&pose.running)locks[side]=facePoint(previous.pose.legs[side].end,oldFacing,previous.origin);
      if(!player.grounded||!leg.stance||!pose.running)delete locks[side];
      if(locks[side])end={x:(locks[side].x-origin.x)*facing,y:locks[side].y-origin.y};
      pose.legs[side]={...solveTwoBone({...leg.root,y:leg.root.y+compression},end,14,16),stance:leg.stance,footAngle:leg.footAngle};
      const arm=pose.arms[side],root=body(arm.root),target=body(arm.end);
      if(!hands)hands={far:body(pose.arms.far.end),near:body(pose.arms.near.end)};
      hands[side].x+=(target.x-hands[side].x)*ease;hands[side].y+=(target.y-hands[side].y)*ease;
      pose.arms[side]=solveArm(root,hands[side]);
    }
    pose.lean=lean;pose.headTilt=head;pose.renderFacing=facing;pose.compression=compression;
    previous={player,time,x:player.x||0,y:player.y||0,vy:player.vy||0,grounded:!!player.grounded,origin,pose};
    return pose;
  }};
}

// Measured source pivots, in nominal cell pixels. Core cells are 627²;
// limb cells are 384×512. These map the actual generated drawings, not the brief.
export const HERO_PARTS=Object.freeze({
  head:{sheet:'heroCore',grid:[2,2],cell:0,nominal:[627,627],a:[331,508]},
  torso:{sheet:'heroCore',grid:[2,2],cell:1,nominal:[627,627],a:[350,65],b:[345,535]},
  cape:{sheet:'heroCore',grid:[2,2],cell:2,nominal:[627,627],a:[450,61]},
  bag:{sheet:'heroCore',grid:[2,2],cell:3,nominal:[627,627],a:[390,90]},
  farUpperArm:{sheet:'heroLimbs',grid:[4,2],cell:0,nominal:[384,512],a:[205,83],b:[186,411]},
  farForearm:{sheet:'heroLimbs',grid:[4,2],cell:1,nominal:[384,512],a:[193,83],b:[186,337]},
  nearUpperArm:{sheet:'heroLimbs',grid:[4,2],cell:2,nominal:[384,512],a:[193,83],b:[182,411]},
  nearForearm:{sheet:'heroLimbs',grid:[4,2],cell:3,nominal:[384,512],a:[180,83],b:[169,337]},
  farThigh:{sheet:'heroLimbs',grid:[4,2],cell:4,nominal:[384,512],a:[195,78],b:[183,432]},
  farShin:{sheet:'heroLimbs',grid:[4,2],cell:5,nominal:[384,512],a:[176,78],b:[159,426],split:365},
  nearThigh:{sheet:'heroLimbs',grid:[4,2],cell:6,nominal:[384,512],a:[180,78],b:[167,432]},
  nearShin:{sheet:'heroLimbs',grid:[4,2],cell:7,nominal:[384,512],a:[158,78],b:[146,426],split:365},
});

const ready=image=>image&&image.complete!==false&&(image.naturalWidth||image.width)>0;

function measurePart(image,definition) {
  const [cols,rows]=definition.grid,w=(image.naturalWidth||image.width)/cols,h=(image.naturalHeight||image.height)/rows;
  const sx=definition.cell%cols*w,sy=Math.floor(definition.cell/cols)*h;
  const canvas=document.createElement('canvas');canvas.width=Math.round(w);canvas.height=Math.round(h);
  const c=canvas.getContext('2d',{willReadFrequently:true});c.drawImage(image,sx,sy,w,h,0,0,w,h);
  const pixels=c.getImageData(0,0,canvas.width,canvas.height).data;
  let left=w,right=0,top=h,bottom=0,solidTop=h,solidBottom=0;
  for(let y=0;y<canvas.height;y+=2)for(let x=0;x<canvas.width;x+=2){
    const alpha=pixels[(y*canvas.width+x)*4+3];
    if(alpha>12){left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);}
    if(alpha>128){solidTop=Math.min(solidTop,y);solidBottom=Math.max(solidBottom,y);}
  }
  if(right-left<6||bottom-top<12||solidBottom<=solidTop)throw Error('Empty hero atlas cell');
  const point=([x,y])=>({x:x/definition.nominal[0]*w,y:y/definition.nominal[1]*h});
  return {image,sx,sy,w,h,a:point(definition.a),b:definition.b?point(definition.b):null,split:definition.split/definition.nominal[1]*h,
    crop:{x:Math.max(0,left-2),y:Math.max(0,top-2),right:Math.min(w,right+3),bottom:Math.min(h,bottom+3)},solidTop,solidBottom};
}

function imageSlice(ctx,part,x0,y0,x1,y1,anchor,scaleX,scaleY=scaleX) {
  if(x1<=x0||y1<=y0)return;
  ctx.drawImage(part.image,part.sx+x0,part.sy+y0,x1-x0,y1-y0,(x0-anchor.x)*scaleX,(y0-anchor.y)*scaleY,(x1-x0)*scaleX,(y1-y0)*scaleY);
}

function freePart(ctx,part,at,scale,angle=0) {
  const c=part.crop;ctx.save();ctx.translate(at.x,at.y);ctx.rotate(angle);
  imageSlice(ctx,part,c.x,c.y,c.right,c.bottom,part.a,scale);ctx.restore();
}

function bonePart(ctx,part,a,b,maximumY=part.crop.bottom) {
  const sourceAngle=Math.atan2(part.b.y-part.a.y,part.b.x-part.a.x),sourceLength=Math.hypot(part.b.x-part.a.x,part.b.y-part.a.y);
  const scale=Math.hypot(b.x-a.x,b.y-a.y)/sourceLength,c=part.crop;
  ctx.save();ctx.translate(a.x,a.y);ctx.rotate(Math.atan2(b.y-a.y,b.x-a.x)-sourceAngle);
  imageSlice(ctx,part,c.x,c.y,c.right,Math.min(c.bottom,maximumY),part.a,scale);ctx.restore();
}

export function createPaintedHero(assets) {
  let prepared=null,core=null,limbs=null;
  const motion=createHeroMotion();
  function prepare(){
    if(!ready(assets.heroCore)||!ready(assets.heroLimbs))return null;
    if(core===assets.heroCore&&limbs===assets.heroLimbs)return prepared;
    core=assets.heroCore;limbs=assets.heroLimbs;
    try{const p={};for(const[name,d]of Object.entries(HERO_PARTS))p[name]=measurePart(assets[d.sheet],d);prepared=p;}catch{prepared=null;}
    return prepared;
  }
  function draw(ctx,player,time,reduced=false,dt=1/60){
    const parts=prepare();if(!parts)return false;
    const drop=side=>{const p=parts[side+'Shin'];return sourceFootDrop(p.a.y,p.b.y,p.solidBottom+1,16);};
    const pose=motion.update(player,time,{far:drop('far'),near:drop('near')},dt),facing=pose.renderFacing;
    ctx.save();ctx.translate(player.x+player.w/2,player.y+player.h);ctx.scale(facing,1);
    if(player.invulnerable&&Math.sin(time*32)>0)ctx.globalAlpha=.6;
    if(player.grounded){ctx.fillStyle='#1535363d';ctx.beginPath();ctx.ellipse(0,1,18,3.1,0,0,Math.PI*2);ctx.fill();}
    function leg(side){
      const limb=pose.legs[side],thigh=parts[side+'Thigh'],shin=parts[side+'Shin'];
      bonePart(ctx,thigh,limb.root,limb.joint);
      // The painted boot is separated from its shin at draw time, allowing a
      // flat planted sole while the leg bends. The cuffs overlap by~3worldpx.
      bonePart(ctx,shin,limb.joint,limb.end,shin.split+22*(shin.h/512));
      const scale=16/(shin.b.y-shin.a.y),c=shin.crop;
      ctx.save();ctx.translate(limb.end.x,limb.end.y);ctx.rotate(limb.footAngle);
      imageSlice(ctx,shin,c.x,Math.max(c.y,shin.split),c.right,c.bottom,shin.b,scale);ctx.restore();
    }
    function arm(side){const limb=pose.arms[side];bonePart(ctx,parts[side+'UpperArm'],limb.root,limb.joint);bonePart(ctx,parts[side+'Forearm'],limb.joint,limb.end);}
    leg('far');arm('far');
    const cape=parts.cape,cc=cape.crop,capeScale=28.5/(cape.solidBottom-cape.a.y),trail=clamp((player.vx||0)*facing/18,-18,18);
    ctx.save();ctx.translate(pose.neck.x-1,pose.neck.y);ctx.rotate(pose.lean*.45);
    // Continuous cloth shear keeps the neckline fixed and avoids sampling seams.
    const flutter=reduced?0:Math.sin(time*5)*.65;
    ctx.transform(1,0,(-trail*.58+flutter)/28.5,1-clamp((player.vy||0)/3000,-.04,.08),0,0);
    imageSlice(ctx,cape,cc.x,cc.y,cc.right,cc.bottom,cape.a,capeScale);ctx.restore();
    const bag=parts.bag;freePart(ctx,bag,{x:-9+pose.lean*17,y:-47-pose.bob+pose.compression},23/(bag.solidBottom-bag.a.y),(reduced?0:Math.sin(time*2)*.018)+pose.lean*.3);
    leg('near');bonePart(ctx,parts.torso,pose.neck,pose.hip);
    const head=parts.head;freePart(ctx,head,{x:pose.neck.x,y:pose.neck.y+2.2},25/(head.a.y-head.solidTop),pose.headTilt+(reduced?0:Math.sin(time*1.4)*.009));
    arm('near');
    if(player.charming){
      const hand=pose.arms.near.end,joint=pose.arms.near.joint,ux=(hand.x-joint.x)/10.5,uy=(hand.y-joint.y)/10.5;
      ctx.save();ctx.translate(hand.x+ux*3.5,hand.y+uy*3.5);ctx.rotate(-.14);ctx.fillStyle='#c5a069';ctx.strokeStyle='#4b5b48';ctx.lineWidth=.7;ctx.beginPath();ctx.moveTo(-5,-3);ctx.lineTo(7,-5);ctx.lineTo(8,2);ctx.lineTo(-4,4);ctx.closePath();ctx.fill();ctx.stroke();ctx.strokeStyle='#eee0b1';for(let j=0;j<3;j++){ctx.beginPath();ctx.moveTo(-2+j*3,-2-j*.5);ctx.lineTo(-1+j*3,2-j*.5);ctx.stroke();}ctx.restore();
    }
    ctx.restore();return true;
  }
  return {draw,ready:()=>!!prepare()};
}
