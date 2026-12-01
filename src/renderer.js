/* Stillwild — original botanical fieldbook painting, Canvas 2D. */
import {createPaintedHero,getHeroPose,advanceRestoration,guardianCue,summitPreview} from './paint.js';
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mix = (a, b, t) => a + (b - a) * t;
const palettes = [
  { sky:'#96b0a0', haze:'#c6c6a4', dark:'#142f32', ink:'#173c3b', mid:'#416962', moss:'#648978', light:'#adc79a', gold:'#ecbf69', coral:'#d4846d' },
  { sky:'#90ada5', haze:'#d0c8a8', dark:'#162f32', ink:'#244e4b', mid:'#4a7970', moss:'#81a393', light:'#bdcfad', gold:'#eac880', coral:'#d88e7b' },
  { sky:'#74989c', haze:'#b2bbb0', dark:'#152d37', ink:'#244a52', mid:'#48747b', moss:'#70948d', light:'#a3c8b5', gold:'#efc576', coral:'#e4987b' },
  { sky:'#a4b6a1', haze:'#d8ceb0', dark:'#213b35', ink:'#375d4a', mid:'#69856a', moss:'#94aa77', light:'#d7d8a5', gold:'#f4d28b', coral:'#df9570' },
  { sky:'#b6c1a0', haze:'#e0d8b5', dark:'#263f38', ink:'#3d6656', mid:'#7a9672', moss:'#abc08e', light:'#d7deb0', gold:'#f8d59a', coral:'#df997c' },
];
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let n = Math.imul(seed ^ seed >>> 15, 1 | seed); n ^= n + Math.imul(n ^ n >>> 7, 61 | n); return ((n ^ n >>> 14) >>> 0) / 4294967296; }; }
function surface(w,h) { const c = document.createElement('canvas'); c.width=w; c.height=h; return c; }
function ellipse(c,x,y,rx,ry,color,angle=0) { c.fillStyle=color; c.beginPath(); c.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),angle,0,TAU); c.fill(); }
function line(c,pts,color,width=1) { c.strokeStyle=color; c.lineWidth=width; c.lineCap='round'; c.lineJoin='round'; c.beginPath(); c.moveTo(pts[0],pts[1]); for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]); c.stroke(); }
function leaf(c,x,y,len,width,angle,color,vein=true) {
  c.save(); c.translate(x,y); c.rotate(angle); c.fillStyle=color; c.beginPath(); c.moveTo(0,0); c.bezierCurveTo(-width,-len*.28,-width*.7,-len*.8,0,-len); c.bezierCurveTo(width*.9,-len*.67,width*.75,-len*.24,0,0); c.fill();
  if(vein) { c.globalAlpha*=.28; line(c,[0,0,0,-len*.86],'#d5d3a0',.8); for(let i=1;i<4;i++){let y0=-len*i/5; line(c,[0,y0,-width*.55,y0-len*.14],'#dfd7ad',.5); line(c,[0,y0,width*.52,y0-len*.12],'#dfd7ad',.5);} } c.restore();
}
function frond(c,x,y,size,angle,color,seed) {
  const r=rng(seed); c.save(); c.translate(x,y); c.rotate(angle);
  c.strokeStyle=color;c.lineWidth=Math.max(1,size*.014);c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-size*.08,-size*.42,size*.18,-size*.76,size*.08,-size);c.stroke();
  for(let j=1;j<12;j++){let t=j/12, cy=-size*t, cx=Math.sin(t*2.4)*size*.075, length=size*.28*Math.sin(t*Math.PI)*(.85+r()*.2);leaf(c,cx,cy,length,length*.22,-1.02-t*.16,color,size>95);leaf(c,cx,cy,length*.92,length*.20,1.02+t*.12,color,size>95);}
  c.restore();
}
function fungus(c,x,y,w,h,color,gill,seed) {
  const r=rng(seed); c.save();c.translate(x,y);
  c.fillStyle=gill;c.beginPath();c.moveTo(-w*.065,0);c.bezierCurveTo(-w*.08,-h*.4,-w*.04,-h*.52,-w*.13,-h*.72);c.lineTo(w*.06,-h*.76);c.bezierCurveTo(w*.13,-h*.35,w*.015,-h*.25,w*.08,0);c.fill();
  c.fillStyle=gill;c.beginPath();c.moveTo(-w*.52,-h*.68);c.bezierCurveTo(-w*.36,-h*.52,w*.35,-h*.5,w*.51,-h*.71);c.quadraticCurveTo(0,-h*.99,-w*.52,-h*.68);c.fill();
  c.globalAlpha*=.34;for(let k=0;k<15;k++){let t=k/14;line(c,[-w*.5+w*t,-h*(.69-.1*Math.sin(t*Math.PI)),0,-h*.6],color,.7);}c.globalAlpha/= .34;
  c.fillStyle=color;c.beginPath();c.moveTo(-w*.55,-h*.7);c.bezierCurveTo(-w*.44,-h*.97,-w*.11,-h*1.05,w*.04,-h*.98);c.bezierCurveTo(w*.30,-h*1.03,w*.46,-h*.82,w*.55,-h*.71);c.bezierCurveTo(w*.24,-h*.75,-w*.18,-h*.61,-w*.55,-h*.7);c.fill();
  c.globalAlpha*=.17;for(let k=0;k<18;k++){const px=(r()-.5)*w*.8,py=-h*.77-r()*h*.12;ellipse(c,px,py,2+r()*w*.025,1+r()*h*.009,'#e8ddb2',-.3);}c.restore();
}
function tree(c,x,y,h,w,color,seed,canopy=true) {
  const r=rng(seed);c.save();c.translate(x,y);c.fillStyle=color;c.beginPath();c.moveTo(-w*.8,0);c.bezierCurveTo(w*.45,-h*.18,-w*.6,-h*.45,-w*.13,-h);c.lineTo(w*.42,-h);c.bezierCurveTo(w*.12,-h*.60,w*.45,-h*.25,w*.9,0);c.closePath();c.fill();
  c.strokeStyle=color;c.lineCap='round';for(let j=0;j<6;j++){let yy=-h*(.25+j*.11),side=j%2?1:-1;c.lineWidth=w*(.32-j*.025);c.beginPath();c.moveTo(w*.15,yy);c.bezierCurveTo(side*w*1.4,yy-h*.04,side*w*2,yy-h*.16,side*w*(2+r()*2),yy-h*.21);c.stroke();}
  if(canopy)for(let j=0;j<13;j++){let side=j%2?1:-1;leaf(c,side*w*(r()*3.5),-h*(.55+r()*.43),h*(.13+r()*.16),w*(.25+r()*.45),side*(.4+r()*.9),color,false);}c.restore();
}
function grain(w,h,seed=42) { const cn=surface(w,h),c=cn.getContext('2d'),r=rng(seed); for(let i=0;i<w*h/37;i++){c.fillStyle=i%2?'rgba(8,35,31,.045)':'rgba(255,244,204,.065)';c.fillRect(r()*w,r()*h,1+r()*2,1+r()*2);}return cn; }

function paintScenery(index,layer) {
  const W=2400,H=1050,cn=surface(W,H),c=cn.getContext('2d'),p=palettes[index%5],r=rng(7823+index*322+layer*944);
  if(layer===0) {
    const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,p.sky);g.addColorStop(.52,p.haze);g.addColorStop(1,p.mid);c.fillStyle=g;c.fillRect(0,0,W,H);
    for(let i=0;i<16;i++){let x=r()*W;tree(c,x,H+130,600+r()*650,25+r()*60,p.mid,33+i);}
    c.fillStyle=p.haze;c.globalAlpha=.30;c.fillRect(0,0,W,H);c.globalAlpha=1;
    for(let i=0;i<7;i++){let x=r()*W;fungus(c,x,H-50-r()*180,230+r()*330,300+r()*450,p.mid,p.moss,i+299);}
    c.globalAlpha=.18;c.fillStyle=p.light;c.beginPath();c.moveTo(W*.64,-50);c.lineTo(W*.75,-50);c.lineTo(W*.40,H);c.lineTo(W*.15,H);c.fill();c.globalAlpha=1;
  } else if(layer===1) {
    for(let i=0;i<13;i++){let x=(i+.15+r()*.7)*W/13;tree(c,x,H+60,620+r()*500,14+r()*32,p.ink,700+i,false);}
    for(let i=0;i<12;i++){let x=r()*W;fungus(c,x,H-30,140+r()*210,180+r()*330,i%3?p.mid:p.moss,p.ink,i+88);}
    for(let i=0;i<20;i++)frond(c,r()*W,H+30,160+r()*240,(r()-.5)*1.5,p.mid,i*23);
  } else {
    for(let i=0;i<17;i++){let x=r()*W;frond(c,x,H+70,150+r()*270,(r()-.5)*1.6,p.dark,89+i);}
    for(let i=0;i<5;i++)fungus(c,r()*W,H+90,180+r()*130,170+r()*240,p.dark,p.ink,77+i);
  }
  return cn;
}

export function createRenderer(canvas, assets={}) {
  const ctx=canvas.getContext('2d',{alpha:false});
  const paintedHero=createPaintedHero(assets);
  let footContact=null;
  const footMotes=[];
  let completedHeroSource=null,completedHeroView=null;
  const systemReduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  let reduced=systemReduced;
  const camera={x:0,y:0,zoom:1};
  const scenery=new Map(), platformArt=new Map();
  const cutoutCache=new WeakMap();
  const texture=grain(960,640), vignette=surface(960,640), vc=vignette.getContext('2d');
  let vg=vc.createRadialGradient(480,295,190,480,320,570);vg.addColorStop(0,'#132f3200');vg.addColorStop(1,'#102d326e');vc.fillStyle=vg;vc.fillRect(0,0,960,640);
  const finish=surface(960,640),fc=finish.getContext('2d');fc.globalAlpha=.60;fc.drawImage(texture,0,0);fc.globalAlpha=1;fc.drawImage(vignette,0,0);
  let width=1280,height=720,scale=1,viewW=1280,viewH=720,dpr=1,lastLevel=-1,time=0,sceneFade=0,prevPlate=null,initial=true,currentPlayer=null,restoration=0;
  function resize() {
    const rect=canvas.getBoundingClientRect();width=Math.max(1,rect.width||innerWidth||1280);height=Math.max(1,rect.height||innerHeight||720);dpr=Math.min(2,devicePixelRatio||1);canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
    scale=clamp(height/760,.6,1.65);viewW=width/scale;viewH=height/scale;camera.zoom=scale;
  }
  resize();
  function getScene(i,l) {const key=i+':'+l;if(!scenery.has(key))scenery.set(key,paintScenery(i,l));return scenery.get(key);}
  function alphaBounds(img,quadrant=null) {
    if(!img||img.complete===false||!(img.naturalWidth||img.width))return null;
    let frames=cutoutCache.get(img);if(!frames){frames=new Map();cutoutCache.set(img,frames);}const key=quadrant??'whole';if(frames.has(key))return frames.get(key);
    const iw=img.naturalWidth||img.width,ih=img.naturalHeight||img.height,sx=quadrant==null?0:quadrant%2*iw/2,sy=quadrant==null?0:Math.floor(quadrant/2)*ih/2,sw=quadrant==null?iw:iw/2,sh=quadrant==null?ih:ih/2;
    try{const cn=surface(sw,sh),c=cn.getContext('2d',{willReadFrequently:true});c.drawImage(img,sx,sy,sw,sh,0,0,sw,sh);const data=c.getImageData(0,0,sw,sh).data;let x0=sw,y0=sh,x1=0,y1=0;for(let y=0;y<sh;y+=2)for(let x=0;x<sw;x+=2)if(data[(y*sw+x)*4+3]>12){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}if(x0>=x1)return null;const pad=3,x=Math.max(0,x0-pad),y=Math.max(0,y0-pad),w=Math.min(sw-x,x1-x+pad),h=Math.min(sh-y,y1-y+pad),result={img,sx:sx+x,sy:sy+y,w,h};frames.set(key,result);return result;}catch{frames.set(key,null);return null;}
  }
  function paintedInsect(it,pal,w,h) {
    const map={moth:0,beetle:1,skimmer:2,caterpillar:3};if(!(it.type in map))return false;const frame=alphaBounds(assets.insects,map[it.type]);if(!frame)return false;
    const {img,sx,sy,w:sw,h:sh}=frame,calm=it.state==='calm',resting=it.state==='recover',isBeetle=it.type==='beetle',isSleeper=it.type==='caterpillar';
    let nw=w*(isSleeper?1.08:isBeetle?1.18:1.38),nh=nw*sh/sw,maxH=h*(isSleeper?1.1:1.72);if(nh>maxH){nw*=maxH/nh;nh=maxH;}const yy=isBeetle||isSleeper?h*.5-nh:-nh*.52;
    // Fine articulated legs remain live beneath the richer painted shell.
    if(isBeetle)for(let j=0;j<3;j++){let xx=(j-1)*w*.22,step=reduced?0:Math.sin(time*(resting?2:7)+j*1.8)*3;line(ctx,[xx,h*.1,xx-6,h*.31,xx+step-9,h*.5],pal.ink,1.3);}
    ctx.save();if(!isBeetle&&!isSleeper){
      const pivot=nh*.12,flap=reduced?1:1-Math.abs(Math.sin(time*(resting?5:calm?10:18)+(it.phase||0)))*.15;
      ctx.save();ctx.beginPath();ctx.rect(-nw,yy-20,nw*2,nh*.69+20);ctx.clip();ctx.translate(0,pivot);ctx.scale(1,flap);ctx.translate(0,-pivot);ctx.drawImage(img,sx,sy,sw,sh,-nw/2,yy,nw,nh);ctx.restore();
      ctx.beginPath();ctx.rect(-nw,yy+nh*.60,nw*2,nh*.6);ctx.clip();ctx.drawImage(img,sx,sy,sw,sh,-nw/2,yy,nw,nh);
    }else{const breath=reduced?1:1+Math.sin(time*2.6)*.014;ctx.translate(0,h*.5);ctx.scale(1,breath);ctx.translate(0,-h*.5);ctx.drawImage(img,sx,sy,sw,sh,-nw/2,yy,nw,nh);}ctx.restore();
    // Antennae answer the hum; warning poses stiffen them before a rush.
    if(!isSleeper){const ax=nw*.32,ay=yy+nh*.39,soft=resting||calm,tip=soft?5:-9;line(ctx,[ax,ay,ax+8,ay-9,ax+17,ay-9+tip+Math.sin(time*2)*1.5],pal.ink,.9);}
    return true;
  }
  function plateFor(i) {let k=['canopy','marsh','chasm','crown','crown'][i]||'canopy';const a=assets[k];return a&&(a.complete!==false)&&(a.naturalWidth||a.width)>0?a:null;}
  function drawPlate(img,alpha=1) {
    if(!img)return; const iw=img.naturalWidth||img.width,ih=img.naturalHeight||img.height;
    let h=Math.max(viewH*1.20,850),w=h*iw/ih;if(w<viewW*1.2){w=viewW*1.2;h=w*ih/iw;}
    const x=(viewW-w)*.5-(reduced?0:Math.sin(camera.x/4200)*Math.min(w-viewW,280)*.5),y=(viewH-h)*.48-(reduced?0:camera.y*.055);
    ctx.globalAlpha=alpha;ctx.drawImage(img,x,y,w,h);ctx.globalAlpha=1;
  }
  function sceneryLayer(i,l,parallax,alpha=1) {
    let img=getScene(i,l),h=l?Math.max(viewH+180,1000):Math.max(viewH+200,1050),w=h*img.width/img.height;
    let x=reduced?0:-((camera.x*parallax)%w),y=viewH-h+75-(reduced?0:camera.y*parallax*.15);
    ctx.globalAlpha=alpha;ctx.drawImage(img,x,y,w,h);if(x+w<viewW)ctx.drawImage(img,x+w,y,w,h);ctx.globalAlpha=1;
  }
  function platformTexture(p,index) {
    let key=`${p.id||''}:${Math.round(p.w)}:${Math.round(p.h)}:${p.kind}:${index}`;
    if(platformArt.has(key))return platformArt.get(key);
    const pad=26,w=Math.ceil(p.w)+pad*2,h=Math.ceil(Math.min(p.h,500))+70,cn=surface(w,h),c=cn.getContext('2d'),pal=palettes[index%5],r=rng(Math.floor(p.x*7+p.y*3+p.w));
    c.translate(pad,12);const ww=p.w,hh=Math.min(p.h,500),kind=p.kind||'root';
    const isRoot=hh<65||/root|branch|bridge|moving|vine/.test(kind);
    const isLeaf=kind==='leaf'||kind==='flower';let g=c.createLinearGradient(0,0,0,hh+20);g.addColorStop(0,isLeaf?'#a5b394':isRoot?'#8e9b79':pal.moss);g.addColorStop(.22,isLeaf?'#668775':isRoot?'#566f5d':pal.ink);g.addColorStop(1,isLeaf?'#315c50':pal.dark);c.fillStyle=g;
    c.beginPath();c.moveTo(0,1);for(let x=0;x<=ww;x+=14)c.lineTo(Math.min(x,ww),Math.sin(x*.029)*1.4);c.lineTo(ww,0);
    if(kind==='leaf'||kind==='flower'){c.bezierCurveTo(ww+8,hh*.2,ww*.72,hh*1.3,ww*.50,hh);c.bezierCurveTo(ww*.29,hh*.85,ww*.09,hh*1.16,0,1);}else if(isRoot){c.bezierCurveTo(ww+5,hh*.2,ww*.87,hh*.54,ww*.76,hh*.68);c.bezierCurveTo(ww*.65,hh*1.4,ww*.42,hh*.7,ww*.30,hh*1.1);c.bezierCurveTo(ww*.19,hh*1.4,ww*.10,hh*.4,0,1);} else {c.lineTo(ww+7,hh*.45);c.lineTo(ww-12,hh);c.lineTo(8,hh+4);c.lineTo(-8,hh*.23);}c.closePath();c.fill();c.save();c.clip();
    // Fibres follow the living load-bearing limb, with a sharp readable top edge.
    for(let j=0;j<(isRoot?8:23);j++){let yy=6+r()*Math.max(15,hh-10);c.strokeStyle=j%3?'#a8b38b26':'#091f2e46';c.lineWidth=1+r()*2;c.beginPath();c.moveTo(2,yy);c.bezierCurveTo(ww*.25,yy-10-r()*10,ww*.63,yy+12,ww-8,yy+(r()-.5)*13);c.stroke();}
    if(kind==='leaf'||kind==='flower'){
      for(let j=0;j<ww/18;j++){let xx=j*18;c.strokeStyle='#cbd1a444';c.lineWidth=.9;c.beginPath();c.moveTo(xx,2);c.quadraticCurveTo(xx+12,hh*.35,ww*.48+xx*.51,hh*.85);c.stroke();}
    }
    if(!isRoot){
      for(let j=0;j<ww/65;j++){let xx=r()*ww,yy=28+r()*hh*.78,sw=24+r()*60;c.fillStyle=j%3?'#66837920':'#132d313a';c.beginPath();c.moveTo(xx-sw,yy);c.bezierCurveTo(xx-sw*.3,yy-15,xx+sw*.7,yy-9,xx+sw,yy+8);c.quadraticCurveTo(xx,yy+18,xx-sw,yy);c.fill();}
      for(let j=0;j<ww/140;j++){let xx=r()*ww,yy=15+r()*60,reach=50+r()*115,side=r()>.5?1:-1;c.strokeStyle='#142f32';c.lineWidth=4+r()*10;c.lineCap='round';c.beginPath();c.moveTo(xx,yy-12);c.bezierCurveTo(xx+side*reach*.3,yy+25,xx-side*reach*.3,yy+62,xx+side*reach*.7,yy+reach);c.stroke();c.strokeStyle='#8ba08a55';c.lineWidth=1.4;c.stroke();c.strokeStyle='#183730';c.lineWidth=2;c.beginPath();c.moveTo(xx+side*reach*.1,yy+40);c.quadraticCurveTo(xx+side*reach*.6,yy+60,xx+side*reach*.8,yy+40);c.stroke();}
    }
    // Broken translucent brush marks are clipped into each painted material.
    const brushCount=Math.min(1200,Math.ceil(ww*hh/160));for(let j=0;j<brushCount;j++){let xx=r()*ww,yy=r()*hh;c.fillStyle=j%4===0?'#d0cba925':j%3?'#60877922':'#0e303226';c.beginPath();c.moveTo(xx,yy);c.lineTo(xx+2+r()*13,yy-r()*3);c.lineTo(xx+5+r()*8,yy+1+r()*2);c.lineTo(xx-1,yy+2);c.fill();}c.restore();
    c.strokeStyle=pal.light;c.lineWidth=2;c.globalAlpha=.68;c.beginPath();c.moveTo(1,1);for(let x=10;x<ww;x+=12)c.lineTo(x,Math.sin(x*.029)*1.4+.2);c.lineTo(ww-2,1);c.stroke();c.globalAlpha=1;
    for(let j=0;j<ww/15;j++){let x=r()*ww,y=r()*5;c.fillStyle=j%3?pal.moss:pal.light;c.beginPath();c.moveTo(x-8,y);c.quadraticCurveTo(x-9,y-2-r()*8,x,y-2-r()*4);c.quadraticCurveTo(x+6,y-8*r(),x+11,y+1);c.fill();}
    for(let j=0;j<ww/100;j++){let x=16+r()*(ww-32),len=14+r()*35;frond(c,x,2,len,(r()-.5)*1.9,pal.moss,j+53);}
    if(kind==='flower')for(let j=0;j<3;j++){let xx=ww*(.15+j*.34),yy=-7-r()*7;line(c,[xx,2,xx+2,yy],pal.moss,1);for(let k=0;k<4;k++)leaf(c,xx+2,yy,7,3,k*1.57,pal.coral,false);ellipse(c,xx+2,yy,2,2,pal.gold);}
    // Hanging fine roots preserve the actual collision silhouette.
    for(let j=0;j<ww/65;j++){let x=r()*ww,len=12+r()*47;line(c,[x,hh-4,x-4,hh+len*.4,x+4,hh+len],pal.ink,1+r()*2);}
    const result={img:cn,ox:-pad,oy:-12};platformArt.set(key,result);return result;
  }
  function drawPlatform(p,index) {
    if(p.active===false)return;
    if(p.kind==='caterpillar')return;
    const ledge=assets.ledge,hasPainted=ledge&&ledge.complete!==false&&(ledge.naturalWidth||ledge.width)>0;
    ctx.save();if(p.kind==='crumble'&&p.crumbling)ctx.globalAlpha=.6;
    if(!hasPainted||p.kind==='ground'){const art=platformTexture(p,index);ctx.drawImage(art.img,p.x+art.ox,p.y+art.oy);}
    if(hasPainted){
      // Inspected 1536×1024 painting: the continuous moss lip is at source y342.
      // Sparse leaves above it are decoration. Preserve curled tips; stretch bark.
      const iw=ledge.naturalWidth||ledge.width,ih=ledge.naturalHeight||ledge.height,fx=iw/1536,fy=ih/1024;
      if(p.kind==='ground'){
        const tile=430,tileH=64;for(let x=0;x<p.w;x+=tile){const dw=Math.min(tile,p.w-x);ctx.drawImage(ledge,150*fx,342*fy,1236*fx*(dw/tile),184*fy,p.x+x,p.y,dw,tileH);}
      }else{
        const sourceX=24*fx,sourceY=260*fy,sourceW=1488*fx,sourceH=610*fy,sourceCap=220*fx,h=p.kind==='branch'?122:101,cap=Math.min(p.w*.27,sourceCap*h/sourceH),y=p.y-(342*fy-sourceY)*h/sourceH;
        ctx.drawImage(ledge,sourceX,sourceY,sourceCap,sourceH,p.x-2,y,cap+2,h);
        ctx.drawImage(ledge,sourceX+sourceCap,sourceY,sourceW-sourceCap*2,sourceH,p.x+cap,y,Math.max(1,p.w-cap*2),h);
        ctx.drawImage(ledge,sourceX+sourceW-sourceCap,sourceY,sourceCap,sourceH,p.x+p.w-cap,y,cap+2,h);
      }
      // This fine dry-brush edge is the exact collision surface, across all art.
      line(ctx,[p.x+1,p.y+.6,p.x+p.w-1,p.y+.6],'#c1c6a9',.95);
    }
    ctx.restore();
    if(/toxic|thorn|hazard/.test(p.kind||'')){ctx.save();ctx.globalAlpha=.8;for(let x=p.x+8;x<p.x+p.w;x+=22){ctx.fillStyle=palettes[index%5].coral;ctx.beginPath();ctx.moveTo(x-3,p.y);ctx.quadraticCurveTo(x-2,p.y-17,x+5,p.y-23);ctx.lineTo(x+3,p.y);ctx.fill();}ctx.restore();}
  }
  function drawSupport(p,pal,groundY) {
    if(p.active===false||p.kind==='ground'||p.kind==='caterpillar')return;
    const r=rng(p.x+p.y*7),x=p.x+p.w*(.24+r()*.5),length=Math.min(groundY-p.y,240+r()*290);
    if(length<40)return;ctx.save();ctx.globalAlpha=.46;ctx.strokeStyle=pal.ink;ctx.lineCap='round';ctx.lineWidth=3+r()*4;ctx.beginPath();ctx.moveTo(x,p.y+p.h-5);ctx.bezierCurveTo(x+18,p.y+length*.22,x-38,p.y+length*.73,x-13,p.y+length);ctx.stroke();ctx.strokeStyle=pal.moss;ctx.lineWidth=1;ctx.stroke();
    for(let j=1;j<5;j++){let yy=p.y+length*j/5,xx=x+Math.sin(j*1.7)*13;leaf(ctx,xx,yy,16+r()*21,4,j%2?.8:-.8,pal.moss);}
    ctx.restore();
  }
  function drawFlora(p,index) {
    const img=assets.flora;if(!img||img.complete===false||!(img.naturalWidth||img.width)||p.kind!=='ground'||p.w<450)return;
    const r=rng(p.x*17+index*57),iw=img.naturalWidth||img.width,ih=img.naturalHeight||img.height;
    for(let j=0;j<Math.min(3,Math.ceil(p.w/700));j++){
      const h=135+r()*95,w=h*iw/ih,xx=p.x+70+r()*(p.w-140);ctx.save();ctx.globalAlpha=.86;ctx.translate(xx,p.y+10);if(j%2)ctx.scale(-1,1);ctx.drawImage(img,-w*.5,-h,w,h);ctx.restore();
    }
  }
  function drawLivingTerrace(branch,platforms,pal) {
    const r=rng(108+branch.id*329),bottom=branch.groundY,top=branch.topY,span=bottom-top,base=branch.center+85,tip=branch.center+25;
    ctx.save();ctx.globalAlpha=.33;ctx.lineCap='round';ctx.lineJoin='round';
    const trunk=()=>{ctx.beginPath();ctx.moveTo(base+55,bottom+15);ctx.bezierCurveTo(base-90,bottom-span*.24,base+90,top+span*.24,tip,top+15);};
    ctx.strokeStyle=pal.ink;ctx.lineWidth=38;trunk();ctx.stroke();ctx.strokeStyle=pal.mid;ctx.lineWidth=22;trunk();ctx.stroke();ctx.strokeStyle='#a9b38b55';ctx.lineWidth=2;trunk();ctx.stroke();
    for(const route of branch.route||[]){const p=platforms.find(p=>p.id===route.platformId);if(!p)continue;let py=p.y+p.h*.65,t=clamp((bottom-py)/span,0,1),sx=base+Math.sin(t*5)*34,tx=p.x+p.w*.48;
      ctx.strokeStyle=pal.ink;ctx.lineWidth=11;ctx.beginPath();ctx.moveTo(sx,py+40);ctx.bezierCurveTo(mix(sx,tx,.2),py+23,mix(sx,tx,.60),py+35,tx,py);ctx.stroke();ctx.strokeStyle=pal.moss;ctx.lineWidth=2;ctx.stroke();
      for(let j=0;j<2;j++){let lx=mix(sx,tx,.3+j*.3),ly=py+20;leaf(ctx,lx,ly,28+r()*29,8,(j-.5)*1.5,pal.moss);}
    }
    for(let j=0;j<8;j++){let t=(j+.4)/8,yy=bottom-t*span,xx=base+Math.sin(t*5)*34;leaf(ctx,xx,yy,35+r()*36,10,(j%2?1:-1)*(.6+r()*.5),pal.mid);}
    ctx.restore();
  }
  function glow(x,y,r,color,alpha=.4) {const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'#d9dba000');ctx.globalAlpha=alpha;ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);ctx.globalAlpha=1;}
  function drawSample(s,pal,lesson=null) {
    if(s.collected)return;let y=s.y+Math.sin(time*1.6+s.x)*3,x=s.x;glow(x,y,45,pal.gold,.22);
    ctx.save();ctx.translate(x,y);ctx.rotate(Math.sin(time+s.x)*.05);ctx.fillStyle='#183d3b';ctx.beginPath();ctx.moveTo(-9,-14);ctx.lineTo(-9,10);ctx.quadraticCurveTo(0,18,9,10);ctx.lineTo(9,-14);ctx.closePath();ctx.fill();ctx.fillStyle='#789987';ctx.globalAlpha=.64;ctx.fillRect(-6,-10,12,21);ctx.globalAlpha=1;line(ctx,[0,8,0,-9],'#f2d79b',1.3);leaf(ctx,0,1,17,5,-.7,pal.light);leaf(ctx,0,-2,12,4,.8,pal.gold);ctx.strokeStyle='#edd9a1';ctx.lineWidth=1.3;ctx.beginPath();ctx.moveTo(-8,-13);ctx.lineTo(-8,9);ctx.quadraticCurveTo(0,16,8,9);ctx.lineTo(8,-13);ctx.stroke();line(ctx,[-10,-13,10,-13],'#173c3b',4.5);line(ctx,[-9,-14,9,-14],'#efd7a4',2.5);line(ctx,[-4,-8,-4,6],'#fcf0ca88',1);ctx.restore();
    if(lesson){ctx.save();ctx.globalAlpha=lesson.alpha;ctx.translate(s.x,s.y-46);ctx.fillStyle='#173c3be0';ctx.strokeStyle='#d6cf9955';ctx.lineWidth=.8;ctx.beginPath();ctx.roundRect(-79,-20,158,35,4);ctx.fill();ctx.stroke();ctx.textAlign='center';ctx.fillStyle='#eee1b7';ctx.font='12px Georgia';ctx.fillText('Living culture',0,-5);ctx.font='9.3px Arial';ctx.fillStyle='#d8dec5';ctx.fillText(lesson.calm?'Walk here to gather':'Befriend its guardian',0,9);line(ctx,[0,15,0,25],'#d6cc9b88',.8);ctx.restore();}
  }
  function listenCue(it,pal,w,h,cx,cy) {
    if(it.state!=='recover'||it.charmable===false)return;
    const xx=cx,yy=cy-h*.7-9,pulse=reduced?0:Math.sin(time*3)*1.5;
    ctx.save();ctx.translate(xx,yy);for(const side of [-1,1]){const gesture=()=>{ctx.beginPath();ctx.moveTo(side*2,6);ctx.bezierCurveTo(side*3,-2,side*9,-8-pulse,side*15,-7-pulse);};ctx.strokeStyle='#193f3c';ctx.lineWidth=4.6;gesture();ctx.stroke();ctx.strokeStyle=pal.gold;ctx.lineWidth=1.7;gesture();ctx.stroke();}ellipse(ctx,0,6,2.3,2.3,pal.gold);ctx.restore();
    if(it.listening&&currentPlayer){const p=currentPlayer,px=p.x+p.w/2+(p.facing<0?-21:21),py=p.y+p.h-42;for(let j=0;j<8;j++){let t=(time*.65+j/8)%1,xx=mix(px,cx,t),yy=mix(py,cy,t)-Math.sin(t*Math.PI)*23;ctx.globalAlpha=Math.sin(t*Math.PI)*.75;leaf(ctx,xx,yy,4,1.7,t*3+time,pal.gold,false);}ctx.globalAlpha=1;}
  }
  function drawCheckpoint(cp,pal) {
    const x=cp.x,y=cp.y,active=cp.active;ctx.save();ctx.translate(x,y);line(ctx,[0,0,-2,-57,3,-68],pal.ink,5);line(ctx,[-1,-53,20,-61,18,-42,-1,-38],active?pal.gold:'#8ba692',2);leaf(ctx,1,-23,25,6,-.8,pal.moss);leaf(ctx,0,-14,18,5,.9,pal.moss);
    if(active){glow(5,-55,55,pal.gold,.28);for(let j=0;j<4;j++){let a=time*.5+j*1.57;ellipse(ctx,7+Math.sin(a)*14,-54+Math.cos(a)*7,1.5,1,pal.gold);}}ctx.restore();
  }
  function drawLandmark(lm,pal,index,restored=false) {
    if(lm.type==='passage'||lm.type==='ravine')return;
    if(lm.type==='heartwood'&&drawHeartwood(lm,pal,restored))return;
    const r=rng(Math.floor(lm.x)*13+index*47),x=lm.x,y=lm.y,t=time,kind=lm.type;
    ctx.save();ctx.translate(x,y);
    if(kind==='pool'){
      ctx.globalAlpha=.5;const g=ctx.createLinearGradient(0,-7,0,16);g.addColorStop(0,pal.light);g.addColorStop(1,pal.ink);ellipse(ctx,0,4,110,15,g);ctx.globalAlpha=1;
      for(let j=0;j<5;j++){let xx=-80+j*39;ctx.strokeStyle='#d2d9ba44';ctx.lineWidth=.7;ctx.beginPath();ctx.ellipse(xx+Math.sin(t*.4+j)*3,3+j%2*2,14+Math.sin(t+j)*3,1.4,0,0,Math.PI*1.7);ctx.stroke();}
      for(let j=0;j<9;j++){let xx=-94+j*24,hh=30+r()*67;ctx.strokeStyle=pal.moss;ctx.lineWidth=1.7;ctx.beginPath();ctx.moveTo(xx,8);ctx.quadraticCurveTo(xx-4,-hh*.6,xx+Math.sin(t*.5+j)*3,-hh);ctx.stroke();ellipse(ctx,xx,-hh,2.5,8,pal.gold,.14);leaf(ctx,xx,0,hh*.55,4,.5,pal.moss);}
    }else if(kind==='hollow'||kind==='heartwood'){
      const big=kind==='heartwood',ww=big?190:110,hh=big?310:105;
      const bark=ctx.createLinearGradient(-ww*.3,-hh,ww*.4,0);bark.addColorStop(0,pal.moss);bark.addColorStop(.4,pal.mid);bark.addColorStop(1,pal.ink);ctx.fillStyle=bark;ctx.beginPath();ctx.moveTo(-ww*.7,6);ctx.bezierCurveTo(-ww*.4,-hh*.3,-ww*.65,-hh*.7,-ww*.24,-hh);ctx.bezierCurveTo(ww*.2,-hh*1.12,ww*.38,-hh*.75,ww*.31,-hh*.45);ctx.quadraticCurveTo(ww*.33,-hh*.15,ww*.7,5);ctx.closePath();ctx.fill();
      const wood=assets.ledge;if(wood&&wood.complete!==false&&(wood.naturalWidth||wood.width)>0){ctx.save();ctx.clip();ctx.globalAlpha=.72;const fw=(wood.naturalWidth||wood.width)/1536,fh=(wood.naturalHeight||wood.height)/1024;ctx.drawImage(wood,190*fw,365*fh,1140*fw,340*fh,-ww*.7,-hh,ww*1.4,hh+10);ctx.restore();}
      ctx.fillStyle=pal.dark;ctx.beginPath();ctx.moveTo(-ww*.23,0);ctx.bezierCurveTo(-ww*.4,-hh*.42,-ww*.19,-hh*.69,0,-hh*.67);ctx.bezierCurveTo(ww*.3,-hh*.65,ww*.21,-hh*.2,ww*.23,0);ctx.fill();
      for(let j=0;j<10;j++){let xx=(r()-.5)*ww*.7;ctx.strokeStyle=j%2?pal.moss:'#152e3255';ctx.lineWidth=1+r()*2;ctx.beginPath();ctx.moveTo(xx,0);ctx.bezierCurveTo(xx-ww*.2,-hh*.3,xx+ww*.2,-hh*.6,xx,-hh*(.7+r()*.25));ctx.stroke();}
      for(let j=0;j<6;j++){let a=j/6*TAU;fungus(ctx,Math.sin(a)*ww*.3,-hh*.25-j*hh*.085,25+j*4,20+j*3,j%2?pal.moss:pal.coral,pal.light,j+12);}
      glow(0,-hh*.31,hh*.32,restored?pal.light:pal.gold,restored?.32:.13);
      for(let j=0;j<(big?14:6);j++){let xx=(r()-.5)*ww*.22,yy=-20-r()*hh*.55;leaf(ctx,xx,yy,13+r()*13,3,(r()-.5)*2,restored?pal.gold:pal.light);}
      if(big){for(let j=0;j<7;j++){let side=j%2?1:-1;ctx.strokeStyle=pal.ink;ctx.lineWidth=9-j*.6;ctx.beginPath();ctx.moveTo(side*ww*.3,-hh*.28);ctx.bezierCurveTo(side*ww*.8,-hh*.18,side*ww*.6,-hh*.05,side*ww*(1.0+j*.04),4);ctx.stroke();}for(let j=0;j<5;j++){let xx=(j-2)*31;leaf(ctx,xx,-hh*.72,80-j*5,22,(j-2)*.42,pal.moss);}
        if(restored){glow(0,-hh*.4,175,pal.gold,.26);ctx.save();ctx.setLineDash([6,8]);ctx.lineDashOffset=-time*19;for(let j=0;j<5;j++){let xx=(j-2)*12;ctx.strokeStyle=j%2?'#d9e5bc':'#9fd0be';ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(xx,-hh*.54);ctx.bezierCurveTo(xx+8,-hh*.35,xx-8,-hh*.15,xx*2,-2);ctx.stroke();}ctx.restore();for(let j=0;j<22;j++){let yy=-((time*15+j*41)%350),xx=Math.sin(j*2.4+time*.4)*70;ctx.globalAlpha=.7*(1+yy/350);leaf(ctx,xx,yy,4+j%3,1.7,j,pal.gold,false);}ctx.globalAlpha=1;}
      }
    }else if(kind==='arch'){
      ctx.strokeStyle=pal.ink;ctx.lineWidth=17;ctx.beginPath();ctx.moveTo(-83,5);ctx.bezierCurveTo(-110,-220,58,-270,95,4);ctx.stroke();ctx.strokeStyle=pal.moss;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-83,5);ctx.bezierCurveTo(-110,-220,58,-270,95,4);ctx.stroke();
      for(let j=0;j<9;j++){let a=.15+j/9*2.8;let xx=-Math.cos(a)*84,yy=-Math.sin(a)*190;leaf(ctx,xx,yy,24+r()*23,8,(a-1.5)*.7,pal.moss);if(j%2)fungus(ctx,xx,yy+4,29,26,pal.coral,pal.light,j);}
    }else if(kind==='bloom'){
      for(let j=0;j<5;j++){let xx=(j-2)*28,hh=64+Math.sin(j*1.8)*25;ctx.strokeStyle=pal.moss;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(xx,3);ctx.quadraticCurveTo(xx-16,-hh*.5,xx+Math.sin(t*.5+j)*2,-hh);ctx.stroke();leaf(ctx,xx,0,hh*.7,11,j%2?.7:-.5,pal.moss);let bx=xx+Math.sin(t*.5+j)*2;for(let k=0;k<5;k++){let a=k/5*TAU;leaf(ctx,bx,-hh,19,8,a,pal.coral);}ellipse(ctx,bx,-hh,4,5,pal.gold);}
    }
    ctx.restore();
  }
  function drawHeartwood(lm,pal,restored){
    const image=assets.heartwood;if(!image||image.complete===false||!(image.naturalWidth||image.width))return false;
    const cw=(image.naturalWidth||image.width)/2,ch=image.naturalHeight||image.height,scale=420/(ch*(870/887-20/887));
    // Both matched cells share the same trunk/root anchor. Natural aspect is
    // preserved; the open crown is deliberately broad, never squeezed to a pole.
    const x=lm.x-cw*.5*scale,y=lm.y-ch*(870/887)*scale,w=cw*scale,h=ch*scale;
    const alpha=restoration*restoration*(3-2*restoration);
    ctx.save();ctx.globalAlpha=1-alpha;ctx.drawImage(image,0,0,cw,ch,x,y,w,h);ctx.globalAlpha=alpha;ctx.drawImage(image,cw,0,cw,ch,x,y,w,h);ctx.restore();
    if(restored&&alpha>0){
      ctx.save();ctx.globalAlpha=alpha;glow(lm.x,lm.y-125,105,pal.gold,.16*alpha);ctx.globalAlpha=alpha*.76;
      ctx.setLineDash([4,8]);ctx.lineDashOffset=-time*17;ctx.strokeStyle='#d0f0dd';ctx.lineWidth=1.25;ctx.beginPath();ctx.moveTo(lm.x+2,lm.y-110);ctx.bezierCurveTo(lm.x+17,lm.y-85,lm.x-10,lm.y-43,lm.x+9,lm.y-10);ctx.stroke();ctx.setLineDash([]);
      for(let j=0;j<14;j++){let yy=-((time*13+j*37)%350),xx=Math.sin(j*2.4+time*.35)*75;ctx.globalAlpha=alpha*.6*(1+yy/350);leaf(ctx,lm.x+xx,lm.y+yy,4+j%3,1.5,j,pal.gold,false);}ctx.restore();
    }return true;
  }
  function drawBridge(it,pal) {
    if(it.state!=='calm'||!it.bridge)return false;
    const b=it.bridge,t=clamp(it.bridgeProgress??1,0,1),length=b.w,n=Math.max(6,Math.ceil(length/82)),step=length/n;
    const frame=alphaBounds(assets.insects,3),unfurl=.82+.18*(1-Math.pow(1-t,3));
    ctx.save();ctx.translate(b.x,b.y);
    // The complete collision span is visible immediately. Only the belly unfurls;
    // every carapace keeps its load-bearing edge at local y=0, without bobbing.
    const belly=ctx.createLinearGradient(0,0,0,100);belly.addColorStop(0,'#b6bea0');belly.addColorStop(.42,'#809886');belly.addColorStop(1,'#3b6257');
    const bellyShape=()=>{ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(length,0);ctx.bezierCurveTo(length+8,43,length-9,65,length-24,70*unfurl);ctx.bezierCurveTo(length*.70,94*unfurl,length*.27,92*unfurl,13,65*unfurl);ctx.quadraticCurveTo(-8,30,0,0);ctx.closePath();};
    ctx.fillStyle=belly;bellyShape();ctx.fill();
    if(frame){ctx.save();bellyShape();ctx.clip();ctx.globalAlpha=.84;for(let j=0;j<n;j++)ctx.drawImage(frame.img,frame.sx+frame.w*.44,frame.sy+frame.h*.55,frame.w*.155,frame.h*.36,j*step-1,0,step+2,95*unfurl);ctx.restore();}
    // Soft prolegs have a short thigh, a bending joint and a planted rounded toe.
    // Their tiny motion never changes the fixed back or the collision geometry.
    for(let j=0;j<n;j++){
      const x=(j+.58)*step,sway=reduced?0:Math.sin(time*1.7-j*.65)*2.1,hip=66*unfurl,knee=91*unfurl,toe=102*unfurl;
      line(ctx,[x-7,hip,x-10+sway,knee,x-3+sway,toe-2],'#3e6558',4.3);
      ctx.fillStyle='#ae9159';ctx.beginPath();ctx.moveTo(x-5,hip);ctx.bezierCurveTo(x-9,knee-5,x-6+sway,toe-1,x+1+sway,toe+1);ctx.quadraticCurveTo(x+11+sway,toe+3,x+10+sway,toe-5);ctx.lineTo(x+6,knee-3);ctx.lineTo(x+7,hip);ctx.closePath();ctx.fill();
      line(ctx,[x-1+sway,toe-1,x+7+sway,toe],'#d2b87d',1.3);
    }
    const seam=j=>j===0||j===n?j*step:j*step+step*(Math.sin(j*2.173+.8)*.065+Math.sin(j*.731)*.025);
    for(let j=0;j<n;j++){
      const variation=rng(34371+j*433),u=(j+.5)/n,taper=.82+.18*Math.pow(Math.sin(u*Math.PI),.65);
      const x=seam(j)-5,w=seam(j+1)-seam(j)+11,h=Math.max(70,((87+variation()*8)*taper+(reduced?0:Math.sin(time*1.15-j*.4)*.7))*unfurl),tip=.48+variation()*.18;
      const shield=()=>{ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x+w,0);ctx.bezierCurveTo(x+w+3,h*.25,x+w*.90,h*.69,x+w*tip,h);ctx.bezierCurveTo(x+w*.27,h*.95,x-3,h*.50,x,0);ctx.closePath();};
      const pigment=ctx.createLinearGradient(x,0,x+w,h);pigment.addColorStop(0,'#a9b59d');pigment.addColorStop(.55,'#859e8c');pigment.addColorStop(1,'#5b8071');ctx.fillStyle=pigment;shield();ctx.fill();
      if(frame){
        // Stable, gently varied interior leaf samples from the painted sleeper.
        // Crops exclude its legs, face and transparent outer edge; no bark texture.
        const sx=frame.sx+frame.w*(.14+variation()*.34),sy=frame.sy+frame.h*(.17+variation()*.065),sw=frame.w*(.182+variation()*.04),sh=frame.h*(.61+variation()*.065);
        ctx.save();shield();ctx.clip();ctx.globalAlpha=.91+variation()*.08;
        if(variation()>.65){ctx.translate(x+w*.5,0);ctx.scale(-1,1);ctx.translate(-x-w*.5,0);}ctx.drawImage(frame.img,sx,sy,sw,sh,x-2,-4,w+4,h+9);ctx.restore();
      }else{
        // Loading fallback: one broad veined leaf per anatomical segment.
        ctx.save();shield();ctx.clip();leaf(ctx,x+w*.56,h+4,h*1.17,w*.40,-.10,'#9aaf96');ctx.restore();
      }
      // Thin ink in the overlap and a dry highlight retain a painted leaf edge.
      ctx.strokeStyle='#344f493d';ctx.lineWidth=1.1;ctx.beginPath();ctx.moveTo(x+1,3);ctx.bezierCurveTo(x-1,h*.35,x+w*.23,h*.78,x+w*tip,h-2);ctx.stroke();
      ctx.strokeStyle='#d7cda054';ctx.lineWidth=.8;ctx.beginPath();ctx.moveTo(x+3,5);ctx.bezierCurveTo(x+1,h*.35,x+w*.25,h*.77,x+w*tip,h-3);ctx.stroke();
    }
    // The original painted collar, face and feelers stay anatomically legible.
    if(frame){
      ctx.save();ctx.translate(length-34,36);ctx.rotate(reduced?0:Math.sin(time*1.3)*.012);
      ctx.beginPath();ctx.ellipse(44,4,64,51,0,0,TAU);ctx.rect(44,-92,65,69);ctx.clip();
      ctx.drawImage(frame.img,frame.sx+frame.w*.755,frame.sy,frame.w*.245,frame.h,-6,-89,111,147);ctx.restore();
    }else{
      ellipse(ctx,length+15,39,30,41,'#b7bd98');ellipse(ctx,length+29,29,4.2,5.3,pal.dark);ellipse(ctx,length+30,27,1.2,1.5,pal.gold);line(ctx,[length+23,53,length+32,56,length+39,52],pal.ink,1.4);
    }
    // A slight living feeler gesture is independent of the stationary back.
    const feel=reduced?0:Math.sin(time*1.5)*2;
    for(const side of [0,1]){ctx.strokeStyle='#6d7959';ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(length+34-side*14,-9);ctx.bezierCurveTo(length+43-side*11,-24,length+48-side*11,-39+feel,length+56-side*10,-43+feel);ctx.stroke();}
    // Continuous, exact support line. Restrict it to the collider, not the head.
    line(ctx,[0,.45,length,.45],'#d0c9a4',1.15);
    ctx.restore();return true;
  }
  function drawExit(exit,pal,finished) {
    if(!exit)return;let x=exit.x,y=exit.y;ctx.save();ctx.translate(x,y);glow(10,-70,120,pal.gold,.12);ctx.strokeStyle=pal.ink;ctx.lineWidth=15;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(-45,6);ctx.bezierCurveTo(-45,-42,-66,-115,-7,-139);ctx.bezierCurveTo(31,-151,55,-80,47,3);ctx.stroke();
    ctx.strokeStyle=pal.moss;ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(-48,2);ctx.bezierCurveTo(-49,-50,-56,-113,-4,-133);ctx.stroke();
    for(let j=0;j<9;j++){let a=j/8*Math.PI;leaf(ctx,-Math.cos(a)*48,-53-Math.sin(a)*86,25,7,(a-Math.PI*.5)*.7,pal.moss);}
    ctx.globalAlpha=.45;for(let j=0;j<17;j++){let yy=-125+((time*12+j*29)%122),xx=Math.sin(j*2.7+time*.4)*27;ellipse(ctx,xx,yy,1.1,2.5,pal.gold,.3);}ctx.globalAlpha=1;ctx.restore();
  }
  function drawCaterpillar(it,pal) {
    const w=it.w||190,h=it.h||54,calm=it.state==='calm',body=calm?'#a8b995':'#607a75',r=rng(81);ctx.save();ctx.translate(it.x+w/2,it.y+h/2);ctx.scale(it.dir<0?-1:1,1);if(paintedInsect(it,pal,w,h)){ctx.restore();return;}ctx.restore();ctx.save();ctx.translate(it.x,it.y);
    const n=Math.max(6,Math.round(w/25));for(let j=n-1;j>=0;j--){let xx=12+j*(w-24)/(n-1),yy=h*.52+Math.sin(time*2-j*.7)*(calm?1.5:3),rr=h*.42*(1-Math.abs(j/n-.5)*.22);for(let s of [-1,1]){let leg=xx+s*6;line(ctx,[leg,yy+rr*.55,leg+s*4,yy+rr+6+Math.sin(time*5+j)*2],'#314e48',2);}
      const g=ctx.createLinearGradient(xx,yy-rr,xx,yy+rr);g.addColorStop(0,calm?'#ced2a2':'#91a99a');g.addColorStop(.5,body);g.addColorStop(1,'#375b54');ellipse(ctx,xx,yy,rr*.85,rr,g);line(ctx,[xx-rr*.4,yy-rr*.55,xx+rr*.4,yy-rr*.5],'#dae0b055',1);ellipse(ctx,xx+2,yy+rr*.35,2,3,'#d3bc80');}
    const hx=it.dir<0?9:w-12,hy=h*.44;ellipse(ctx,hx,hy,h*.32,h*.42,calm?'#d2cca0':'#a7ae87');let face=it.dir<0?-1:1;line(ctx,[hx+face*3,hy-h*.25,hx+face*9,hy-h*.65,hx+face*16,hy-h*.77],pal.ink,1.7);ellipse(ctx,hx+face*8,hy-3,2.7,3.2,pal.dark);ellipse(ctx,hx+face*8.5,hy-4,1,1,pal.light);if(calm)line(ctx,[hx+face*4,hy+8,hx+face*10,hy+10,hx+face*14,hy+7],pal.ink,1);ctx.restore();
  }
  function drawInsect(it,pal) {
    if(it.hidden)return;const type=(it.type||'moth').toLowerCase();if(/caterpillar|grub|bridge/.test(type)){
      if(!drawBridge(it,pal)){
        const x=it.x+it.w*(it.dir<0?.12:.88),y=it.y+it.h*.25;
        if(it.state==='warning'||it.state==='attack'){glow(x,y,75,pal.coral,.3);const dir=it.dir<0?-1:1;line(ctx,[x,y-10,x+dir*5,y-53,x+dir*24,y-68],pal.coral,2.5);for(let j=0;j<3;j++)line(ctx,[x-10+j*17,y-74,x-14+j*19,y-85-j%2*5],pal.gold,1.7);}
        if(it.state==='recover'&&it.charmable!==false){glow(x,y,90,pal.gold,.24);for(let j=0;j<5;j++)leaf(ctx,x-30+j*14,y-35-Math.sin(time+j)*5,6,2,j*.5,pal.gold,false);}
        drawCaterpillar(it,pal);
        if((it.calm||0)>0){ctx.strokeStyle=pal.gold;ctx.lineWidth=3;ctx.beginPath();ctx.arc(it.x+it.w*.5,it.y+it.h*.5,it.w*.53,Math.PI*1.08,Math.PI*1.08+Math.PI*.84*it.calm);ctx.stroke();}
        listenCue(it,pal,it.w,it.h,it.x+it.w/2,it.y+it.h/2);
      }return;
    }
    const w=it.w||48,h=it.h||38,cx=it.x+w/2,cy=it.y+h/2,calm=it.state==='calm',warning=it.state==='warning',attack=it.state==='attack',resting=it.state==='recover',phase=it.phase||0;
    const telegraph=clamp(it.telegraph??phase/(it.warningDuration||1),0,1);ctx.save();ctx.translate(cx,cy+(resting?h*.06:0));ctx.scale(it.dir<0?-1:1,1);ctx.rotate(attack?Math.sin(time*9)*.12:resting?.08:warning?-.07*telegraph:Math.sin(time*1.7+phase)*.055);
    if(warning){glow(0,0,w*1.3,pal.coral,.14+telegraph*.26);line(ctx,[w*.25,-h*.6,w*.32,-h*.92],pal.dark,4.5);line(ctx,[w*.25,-h*.6,w*.32,-h*.92],pal.coral,2.5);ellipse(ctx,w*.34,-h*1.04,2.5,2.7,pal.dark);ellipse(ctx,w*.34,-h*1.04,1.4,1.6,pal.coral);}
    const shell=calm?'#a8baa0':warning?'#c79a72':attack?'#c17f69':'#779a8d';
    if(resting&&it.charmable!==false){glow(0,0,w*.95,pal.gold,.17);for(let j=0;j<3;j++){let tt=(time*.28+j*.33)%1;leaf(ctx,-w*.2+j*w*.17,-h*.45-tt*17,3,1.2,j,pal.gold,false);}}
    const painted=paintedInsect(it,pal,w,h);
    if(painted){/* The atlas carries painted anatomy; motion and state remain live. */}
    else if(/beetle|mantis|crawler/.test(type)){
      for(let j=0;j<3;j++)for(let s of [-1,1]){let yy=(j-1)*h*.18;line(ctx,[-w*.13,yy,-w*.36,yy+s*h*.25,-w*.50+Math.sin(time*8+j)*3,yy+s*h*.45],pal.ink,2);}
      ellipse(ctx,-w*.06,0,w*.42,h*.42,pal.dark,-.1);const sg=ctx.createLinearGradient(-w*.3,-h*.35,w*.15,h*.30);sg.addColorStop(0,calm?'#bac3a1':'#a3b49b');sg.addColorStop(.4,shell);sg.addColorStop(1,'#355e55');ellipse(ctx,-w*.09,-h*.05,w*.36,h*.37,sg,-.15);line(ctx,[-w*.40,-h*.06,w*.17,-h*.10],'#294d4655',1.4);
      for(let j=0;j<6;j++){let xx=-w*.34+j*w*.07;ctx.strokeStyle='#d5d4ad55';ctx.lineWidth=.65;ctx.beginPath();ctx.moveTo(xx,-h*.12);ctx.quadraticCurveTo(xx-w*.09,-h*.22,xx-w*.06,-h*.32);ctx.stroke();ctx.beginPath();ctx.moveTo(xx,-h*.01);ctx.quadraticCurveTo(xx-w*.1,h*.13,xx-w*.05,h*.24);ctx.stroke();}
      for(let j=0;j<15;j++){let a=j*2.4,rr=Math.sqrt((j+.5)/15);ellipse(ctx,-w*.1+Math.cos(a)*w*.28*rr,-h*.04+Math.sin(a)*h*.26*rr,.6,.8,'#d9d1a744');}
      ellipse(ctx,w*.25,-h*.04,w*.17,h*.29,pal.ink,-.15);ellipse(ctx,w*.31,-h*.08,w*.13,h*.24,shell);line(ctx,[w*.38,-h*.12,w*.51,-h*.32,w*.65,-h*.34],pal.ink,1.4);line(ctx,[w*.35,h*.02,w*.51,h*.22,w*.61,h*.19],pal.ink,1.2);
    } else if(/skimmer|dragonfly/.test(type)) {
      const flap=reduced?.3:Math.sin(time*(resting?8:29)+phase),wingScale=.52+Math.abs(flap)*.48;
      for(let s of [-1,1]){ctx.save();ctx.scale(1,s*wingScale);for(let j=0;j<2;j++){ctx.fillStyle=j?'#bad2c1c9':'#e1ddbfbb';ctx.beginPath();ctx.moveTo(w*.08-j*w*.17,0);ctx.bezierCurveTo(-w*.2-j*w*.10,-h*.8,-w*.8-j*w*.1,-h*.59,-w*.54-j*w*.07,-h*.28);ctx.quadraticCurveTo(-w*.18,-h*.04,w*.08-j*w*.17,0);ctx.fill();line(ctx,[w*.07-j*w*.17,0,-w*.57-j*w*.07,-h*.43],'#44796c99',.7);for(let k=0;k<4;k++)line(ctx,[-w*.2,-h*.12,-w*(.24+k*.08),-h*(.27+k*.04)],'#3e6e6277',.4);}ctx.restore();}
      ctx.strokeStyle=pal.ink;ctx.lineWidth=h*.15;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(w*.1,0);ctx.quadraticCurveTo(-w*.2,h*.1,-w*.67,h*.04);ctx.stroke();for(let j=0;j<6;j++)line(ctx,[-w*.10-j*w*.08,-h*.035,-w*.10-j*w*.08,h*.10],j%2?pal.gold:shell,1.2);ellipse(ctx,w*.15,0,w*.18,h*.13,shell);ellipse(ctx,w*.32,-h*.02,w*.1,h*.2,calm?'#d4cda2':'#8fae99');line(ctx,[w*.17,h*.07,w*.29,h*.31,w*.42,h*.32],pal.ink,1);line(ctx,[w*.04,h*.08,w*.09,h*.32,w*.23,h*.36],pal.ink,1);
    } else {
      const flap=reduced?.28:Math.sin(time*(resting?5:calm?9:17)+phase),wingScale=.6+Math.abs(flap)*.40;
      for(let s of [-1,1]){ctx.save();ctx.scale(1,s*wingScale);ctx.fillStyle=calm?'#d4d6b1':'#b1c7b4';ctx.globalAlpha=.88;ctx.beginPath();ctx.moveTo(2,0);ctx.bezierCurveTo(-w*.10,-h*.7,-w*.64,-h*.82,-w*.60,-h*.31);ctx.bezierCurveTo(-w*.65,-h*.10,-w*.25,h*.02,2,0);ctx.fill();ctx.fillStyle=calm?'#e7d49d':'#d0a486';ctx.beginPath();ctx.moveTo(-2,0);ctx.bezierCurveTo(-w*.2,-h*.40,-w*.44,-h*.48,-w*.46,-h*.22);ctx.quadraticCurveTo(-w*.25,-h*.06,-2,0);ctx.fill();ctx.globalAlpha=.55;for(let j=0;j<4;j++)line(ctx,[0,0,-w*(.23+j*.1),-h*(.18+j*.10)],pal.ink,.6);ctx.restore();}
      ellipse(ctx,0,1,w*.24,h*.16,pal.ink);for(let j=0;j<4;j++)line(ctx,[-w*.19+j*w*.1,-h*.07,-w*.17+j*w*.1,h*.11],shell,1.2);ellipse(ctx,w*.22,0,w*.12,h*.19,shell);line(ctx,[w*.24,-h*.12,w*.37,-h*.33,w*.46,-h*.37],pal.ink,1);line(ctx,[w*.25,h*.03,w*.41,h*.20,w*.48,h*.19],pal.ink,1);
    }
    const ex=w*.33,ey=-h*.06;if(!painted){if(calm){ctx.strokeStyle=pal.dark;ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(ex,ey,2.2,Math.PI*.9,Math.PI*1.9);ctx.stroke();}else{ellipse(ctx,ex,ey,2.4,3,attack?pal.coral:pal.dark);ellipse(ctx,ex+.7,ey-.8,.7,1,'#e8e2bb');}}
    ctx.restore();
    listenCue(it,pal,w,h,cx,cy);
    if(calm){let xx=cx+Math.sin(time*.8+cx)*8,yy=cy-h*.7;leaf(ctx,xx,yy,7,2.5,-.5,pal.gold,false);}
    if((it.calm||0)>0&&!calm){ctx.strokeStyle=pal.gold;ctx.lineWidth=2;ctx.beginPath();ctx.arc(cx,cy,w*.75,Math.PI*.75,Math.PI*.75+Math.PI*1.5*it.calm);ctx.stroke();}
  }
  function limb(pts,width,color){line(ctx,pts,'#183637',width+1.7);line(ctx,pts,color,width);}
  function drawHero(player,pal,dt,finished=false){
    if(finished){
      if(completedHeroSource!==player){completedHeroSource=player;completedHeroView={};}
      Object.assign(completedHeroView,player,{invulnerable:0});player=completedHeroView;
    }
    if(paintedHero.draw(ctx,player,time,reduced,dt)){drawHeroCharm(player,pal);return;}drawNativeHero(player,pal);
  }
  function drawFootContact(p,pal,reset=false){
    const pose=getHeroPose(p,time),facing=p.facing<0?-1:1;
    if(reduced)footMotes.length=0;
    const previous=footContact,elapsed=previous?time-previous.time:0;
    const discontinuity=reset||!previous||previous.player!==p||elapsed<0||Math.hypot(p.x-previous.x,p.y-previous.y)>180;
    const emit=(localX,count,strength)=>{
      if(reduced)return;
      for(let j=0;j<count;j++)footMotes.push({x:p.x+p.w/2+localX*facing,y:p.y+p.h-1,vx:(j-(count-1)/2)*11-(p.vx||0)*.025,vy:-strength*(.7+j%2*.25),life:.34,age:0,size:1.1+j%2*.5});
      if(footMotes.length>24)footMotes.splice(0,footMotes.length-24);
    };
    if(discontinuity)footMotes.length=0;
    else if(p.grounded){
      if(!previous.grounded&&previous.vy>180){emit(-6,3,30);emit(7,3,30);}
      else if(previous.grounded&&Math.abs(p.vx||0)>110){
        for(const side of ['far','near'])if(pose.legs[side].stance&&!previous[side])emit(pose.legs[side].end.x,2,19);
      }
    }
    const step=discontinuity?0:clamp(elapsed,0,.05);
    for(let j=footMotes.length-1;j>=0;j--){const q=footMotes[j];q.age+=step;if(q.age>=q.life){footMotes.splice(j,1);continue;}q.x+=q.vx*step;q.y+=q.vy*step;q.vy+=66*step;ctx.globalAlpha=(1-q.age/q.life)*.34;ellipse(ctx,q.x,q.y,q.size,q.size*.65,pal.light);}
    ctx.globalAlpha=1;
    footContact={player:p,time,x:p.x,y:p.y,vy:p.vy||0,grounded:!!p.grounded,far:pose.legs.far.stance,near:pose.legs.near.stance};
  }
  function drawNativeHero(player,pal) {
    const p=player,x=p.x+p.w/2,y=p.y+p.h,dir=p.facing<0?-1:1,speed=Math.abs(p.vx||0),pose=getHeroPose(p,time,{far:3,near:3}),{running,swing,bob}=pose,far=pose.legs.far,near=pose.legs.near;
    ctx.save();ctx.translate(x,y);ctx.scale(dir,1);if(p.invulnerable&&Math.sin(time*32)>0)ctx.globalAlpha=.6;
    if(p.grounded){ctx.save();ctx.scale(dir,1);ellipse(ctx,0,1,18,3.5,'#112d303b');ctx.restore();}
    // Anatomical bent knees and weighted soles, instead of a stick figure.
    limb([far.root.x,far.root.y,far.joint.x,far.joint.y,far.end.x,far.end.y],7,'#3e5958');
    ctx.save();ctx.translate(far.end.x,far.end.y);ctx.rotate(far.footAngle);ctx.fillStyle='#243e3f';ctx.beginPath();ctx.moveTo(-4,-3);ctx.quadraticCurveTo(0,-7,4,-3);ctx.lineTo(9,-1);ctx.quadraticCurveTo(11,3,7,3);ctx.lineTo(-5,3);ctx.fill();line(ctx,[-5,3,8,3],'#a5a58a',1);ctx.restore();
    // Back arm carries the field satchel.
    const farArm=pose.arms.far;limb([farArm.root.x,farArm.root.y,farArm.joint.x,farArm.joint.y,farArm.end.x,farArm.end.y],5,'#66847a');
    ctx.fillStyle='#3e554c';ctx.beginPath();ctx.moveTo(-12,-47-bob);ctx.quadraticCurveTo(-22,-45,-19,-29);ctx.quadraticCurveTo(-14,-22,-8,-28);ctx.lineTo(-5,-44-bob);ctx.fill();line(ctx,[-17,-42,-10,-42],'#d7ba75',2);
    // A hand-cut long ochre mantle; its trailing contour responds to movement.
    const trail=clamp(speed/15,0,18),flutter=reduced?0:Math.sin(time*6)*2;
    ctx.fillStyle='#b68b4d';ctx.beginPath();ctx.moveTo(-7,-53-bob);ctx.quadraticCurveTo(-12,-40,-12-trail,-23+flutter);ctx.quadraticCurveTo(-9-trail*.8,-19,-4,-27);ctx.lineTo(9,-27);ctx.quadraticCurveTo(11,-42,5,-52-bob);ctx.fill();
    ctx.fillStyle='#d6ad66';ctx.beginPath();ctx.moveTo(-6,-52-bob);ctx.quadraticCurveTo(-9,-39,-9-trail,-25+flutter);ctx.lineTo(-3,-30);ctx.lineTo(7,-29);ctx.lineTo(9,-43);ctx.lineTo(4,-52-bob);ctx.fill();
    ctx.save();ctx.clip();const cloth=rng(711);for(let j=0;j<34;j++){let xx=-24+cloth()*35,yy=-53+cloth()*31;line(ctx,[xx,yy,xx+1+cloth()*3,yy-1],j%3?'#f1d59442':'#795c3e38',.6);}ctx.restore();
    line(ctx,[-5,-50-bob,-3,-35,-5-trail*.5,-27],'#ead098',1.3);line(ctx,[5,-49-bob,4,-35],'#86643d',1);
    // Front leg remains visible under the mantle.
    ctx.save();ctx.beginPath();ctx.rect(-40,-27,80,45);ctx.clip();limb([near.root.x,near.root.y,near.joint.x,near.joint.y,near.end.x,near.end.y],7.5,'#536c65');ctx.restore();
    ctx.save();ctx.translate(near.end.x,near.end.y);ctx.rotate(near.footAngle);ctx.fillStyle='#284342';ctx.beginPath();ctx.moveTo(-4,-3);ctx.quadraticCurveTo(0,-7,4,-3);ctx.lineTo(10,-1);ctx.quadraticCurveTo(12,3,7,3);ctx.lineTo(-5,3);ctx.fill();line(ctx,[-5,3,9,3],'#c3b48c',1);ctx.restore();
    // Warm hood, dark hair, carved breathing mask, and visible curious eye.
    ellipse(ctx,-1,-57-bob,10,12,'#284644',-.06);ctx.fillStyle='#bc965d';ctx.beginPath();ctx.moveTo(-10,-55-bob);ctx.bezierCurveTo(-14,-69-bob,6,-75-bob,10,-61-bob);ctx.lineTo(6,-64-bob);ctx.quadraticCurveTo(-3,-71-bob,-7,-58-bob);ctx.fill();
    ctx.fillStyle='#bfc5ad';ctx.beginPath();ctx.moveTo(0,-62-bob);ctx.quadraticCurveTo(7,-65-bob,10,-59-bob);ctx.lineTo(12,-54-bob);ctx.quadraticCurveTo(9,-49-bob,1,-51-bob);ctx.closePath();ctx.fill();ellipse(ctx,7,-60-bob,2.5,2.7,'#1e3f3f');ellipse(ctx,7.7,-60.5-bob,.7,1,'#f4dfac');line(ctx,[4,-54-bob,10,-55-bob],'#647f72',1);ellipse(ctx,10,-53-bob,2.5,2,'#6b897d');line(ctx,[-5,-57-bob,2,-56-bob],'#a5b39a',1.5);line(ctx,[1,-64-bob,5,-65-bob],'#e6d6a1',.8);
    line(ctx,[-7,-50-bob,6,-44-bob],'#ead3a2',3);line(ctx,[-8,-49-bob,6,-43-bob],'#9c733f',1);
    const nearArm=pose.arms.near;limb([nearArm.root.x,nearArm.root.y,nearArm.joint.x,nearArm.joint.y,nearArm.end.x,nearArm.end.y],p.charming?5:5.5,p.charming?'#6a8a7d':'#799285');
    if(p.charming){ellipse(ctx,24,-43-bob,3.2,4.5,'#b6bea2');ctx.fillStyle='#c6a163';ctx.beginPath();ctx.moveTo(17,-45-bob);ctx.lineTo(29,-47-bob);ctx.lineTo(30,-40-bob);ctx.lineTo(20,-37-bob);ctx.fill();line(ctx,[23,-45-bob,26,-41-bob],'#efe0ac',1);}
    else ellipse(ctx,nearArm.end.x,nearArm.end.y,3,4,'#b5bda5');
    ctx.restore();
    drawHeroCharm(p,pal);
  }
  function drawHeroCharm(p,pal){if(!p.charming)return;const x=p.x+p.w/2,y=p.y+p.h,phase=p.charmPhase||time;glow(x,y-40,90,pal.gold,.10);for(let j=0;j<10;j++){let t=(time*.44+j*.1)%1,ang=j*2.4+phase*.2,rad=22+t*90;ctx.globalAlpha=(1-t)*.65;leaf(ctx,x+Math.cos(ang)*rad,y-36+Math.sin(ang)*rad*.64,4+t*4,1.7,ang+time,pal.gold,false);}ctx.globalAlpha=1;}
  function drawGuardianCue(state){
    const cue=guardianCue(state.encounter);if(!cue)return;
    const insect=state.insects?.find(it=>it.id===cue.id);if(!insect)return;
    ctx.save();ctx.translate(insect.x+insect.w/2,insect.y-(insect.type==='caterpillar'?78:44));ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 11.5px Arial';ctx.lineJoin='round';ctx.lineWidth=3.8;ctx.strokeStyle='#103032';ctx.strokeText(cue.text,0,0);ctx.fillStyle='#f4dfad';ctx.fillText(cue.text,0,0);ctx.restore();
  }
  function drawAtmosphere(pal,index,foreground=false) {
    const count=foreground?13:30;ctx.save();
    for(let i=0;i<count;i++){const z=foreground?1.1:.25+(i%4)*.13,xx=((i*179.71-camera.x*z+(reduced?0:Math.sin(time*.17+i)*20))%(viewW+140)+viewW+140)%(viewW+140)-70,yy=((i*127.17-camera.y*z-time*(reduced?0:3+i%4))%(viewH+60)+viewH+60)%(viewH+60)-30;ctx.globalAlpha=(foreground?.15:.28)*(.5+Math.sin(time*.6+i)*.3);ellipse(ctx,xx,yy,foreground?2.8:1.1,foreground?1.9:1.5,i%4?pal.light:pal.gold,.5);}
    ctx.restore();
  }
  function drawForeground(index,hasPlate) {
    const img=assets.flora,ready=img&&img.complete!==false&&(img.naturalWidth||img.width)>0;
    if(!ready)sceneryLayer(index,2,.63,hasPlate?.26:.55);
    if(!ready)return;const iw=img.naturalWidth||img.width,ih=img.naturalHeight||img.height;
    ctx.save();ctx.globalAlpha=.70;
    for(let side of [-1,1]){let h=Math.min(viewH*.46,355),w=h*iw/ih,pan=reduced?0:Math.sin(camera.x*.0008+side)*14;ctx.save();if(side<0){ctx.translate(-w+92+pan,viewH+18);ctx.drawImage(img,0,-h,w,h);}else{ctx.translate(viewW+w-100+pan,viewH+26);ctx.scale(-1,1);ctx.drawImage(img,0,-h,w,h);}ctx.restore();}
    ctx.restore();
  }
  function render(state,dt=1/60) {
    if(!state?.player)return;reduced=typeof state.reducedMotion==='boolean'?state.reducedMotion:systemReduced;dt=clamp(dt||1/60,0,.1);time=state.titleMode||state.finished?time+dt:state.time??time+dt;let index=clamp(state.levelIndex||0,0,4),pal=palettes[index],p=state.player,level=state.level||{width:4000,height:1000};currentPlayer=p;
    const changed=lastLevel!==index;if(changed){prevPlate=lastLevel>=0?plateFor(lastLevel):null;sceneFade=lastLevel>=0?1:0;lastLevel=index;platformArt.clear();scenery.clear();}
    restoration=advanceRestoration(restoration,!!state.finished,dt,initial||changed);
    const maxLead=Math.min(125,viewW*.10),fall=clamp((p.vy||0)/300,0,1),feetLine=.77-.07*fall,downLead=clamp((p.vy||0)*.30,0,245);
    let lead=reduced?0:clamp((p.vx||0)*.48,-maxLead,maxLead),targetX=clamp(p.x+p.w*.5-viewW*.38+lead,0,Math.max(0,level.width-viewW)),targetY=clamp(p.y+p.h-viewH*feetLine+downLead+summitPreview(state,reduced),-90,Math.max(-90,level.height-viewH+35));
    if(initial||changed||Math.abs(camera.x-targetX)>viewW*1.1||Math.abs(camera.y-targetY)>viewH*.9){camera.x=targetX;camera.y=targetY;initial=false;}else{let follow=1-Math.exp(-dt*(reduced?10:3.4));camera.x=mix(camera.x,targetX,follow);camera.y=mix(camera.y,targetY,1-Math.exp(-dt*(3.2+fall*3.2)));}
    ctx.setTransform(dpr*scale,0,0,dpr*scale,0,0);ctx.globalAlpha=1;ctx.fillStyle=pal.sky;ctx.fillRect(0,0,viewW,viewH);
    const plate=plateFor(index);if(plate){drawPlate(plate,1);ctx.fillStyle=pal.sky;ctx.globalAlpha=.055;ctx.fillRect(0,0,viewW,viewH);ctx.globalAlpha=1;}else sceneryLayer(index,0,.09);
    if(sceneFade>0&&prevPlate){drawPlate(prevPlate,sceneFade);sceneFade=Math.max(0,sceneFade-dt*.7);}
    // A thin near grove integrates painted plates with the physical playable world.
    sceneryLayer(index,1,.22,plate?.12:.65);drawAtmosphere(pal,index);
    if(state.titleMode){footContact=null;footMotes.length=0;drawAtmosphere(pal,index,true);ctx.drawImage(finish,0,0,viewW,viewH);return;}
    ctx.save();ctx.translate(-camera.x,-camera.y);
    const left=camera.x-150,right=camera.x+viewW+150,top=camera.y-200,bottom=camera.y+viewH+250;
    const visible=o=>o.x+(o.w||100)>left&&o.x<right&&o.y+(o.h||200)>top&&o.y<bottom;
    // Soft ground atmosphere gives depth below every branch without covering its edge.
    for(const br of state.level?.branches||[])if(br.center+600>left&&br.center-600<right)drawLivingTerrace(br,state.platforms||[],pal);
    for(const pl of state.platforms||[])if(pl.branch==null&&visible({...pl,h:600}))drawSupport(pl,pal,state.level?.groundY||620);
    for(const pl of state.platforms||[])if(visible(pl))drawFlora(pl,index);
    for(const lm of state.level?.landmarks||[]){const box=lm.type==='heartwood'?{x:lm.x-245,y:lm.y-455,w:490,h:475}:{...lm,w:210,h:380,y:lm.y-380};if(visible(box))drawLandmark(lm,pal,index,state.finished);}
    for(const pl of state.platforms||[])if(visible(pl))drawPlatform(pl,index);
    for(const cp of state.checkpoints||[])if(visible(cp))drawCheckpoint(cp,pal);
    if(state.level?.exit&&!(index===4&&assets.heartwood&&(assets.heartwood.naturalWidth||assets.heartwood.width)>0)&&visible({...state.level.exit,w:100,h:150,y:state.level.exit.y-150}))drawExit(state.level.exit,pal,state.finished);
    for(const s of state.samples||[])if(visible(s)){
      let lesson=null;if(index===0&&s.id==='sample-0'&&!s.collected){const d=Math.hypot(s.x-(p.x+p.w/2),s.y-(p.y+p.h/2));if(d<450)lesson={calm:(state.insects||[]).find(i=>i.id===s.guardId)?.state==='calm',alpha:clamp((450-d)/100,0,1)};}
      drawSample(s,pal,lesson);
    }
    for(const e of state.energyPickups||[])if(!e.collected&&visible(e)){let yy=e.y+Math.sin(time*2+e.x)*3;glow(e.x,yy,40,pal.light,.15);fungus(ctx,e.x,yy+12,23,28,pal.light,pal.moss,12);}
    for(const it of state.insects||[])if(visible(it)||(it.bridge&&visible(it.bridge)))drawInsect(it,pal);
    drawGuardianCue(state);
    drawFootContact(p,pal,changed);
    drawHero(p,pal,dt,!!state.finished);
    for(const q of state.particles||[]){let life=q.life??1;ctx.globalAlpha=clamp(life,0,1);ellipse(ctx,q.x,q.y,q.size||2,(q.size||2)*.7,q.color||pal.gold,q.angle||0);}ctx.globalAlpha=1;
    ctx.restore();
    // Foreground is a low peripheral frame, never an opaque obstacle mask.
    drawForeground(index,!!plate);drawAtmosphere(pal,index,true);
    ctx.drawImage(finish,0,0,viewW,viewH);
  }
  return {render,resize,camera,destroy(){scenery.clear();platformArt.clear();footMotes.length=0;footContact=null;completedHeroSource=null;completedHeroView=null;}};
}
