// Authored living terraces: traversable collision geometry and readonly art cues.
const palettes = [
  {sky:'#172d35',mist:'#8aaab0',dark:'#172b32',mid:'#326365',light:'#87a993',accent:'#e5b379',toxic:'#b4d36c',ground:'#283d37'},
  {sky:'#182641',mist:'#7e9eb8',dark:'#18283b',mid:'#3a6482',light:'#a3c1c4',accent:'#edb1ce',toxic:'#91dfd4',ground:'#28394a'},
  {sky:'#292037',mist:'#aa8caa',dark:'#30243c',mid:'#70536e',light:'#b799a3',accent:'#f5c576',toxic:'#c2da83',ground:'#433443'},
  {sky:'#392b32',mist:'#d6ad94',dark:'#473039',mid:'#966550',light:'#d9ae7f',accent:'#ffe3a2',toxic:'#cbdc84',ground:'#574139'},
  {sky:'#183a35',mist:'#c2d7a4',dark:'#243e35',mid:'#54836a',light:'#bfd3a3',accent:'#f6dc9b',toxic:'#b6e0c1',ground:'#344c3b'},
];
const names=['The Breathing Canopy','Glassfen','The Sleeping Span','Copper Crown','The First Clearing'];
const descriptions=[
  'The old research path has vanished. Living cultures survive above the fog. Climb to them and listen to their guardians.',
  'The fen breathes beneath your feet. Ride its floating leaves to the cultures; give the glass-wings room to turn.',
  'A broken root divides the valley. A giant caterpillar braces on the near bank. It can carry more than its own weight.',
  'The upper leaves catch the last clean rain. Follow their long climbing folds and bring its culture down to the basin.',
  'The hollow tree still has living roots. Gather its four nursery cultures, then seed the filter with everything you carried.',
];
const cultureNames=[['Breath moss','Amber lichen','Rain fern','Canopy culture'],['Glass algae','Moon reed','Blue bladderwort','Fen culture'],['Root yeast','Velvet spore','Span orchid','Deep-root culture'],['Copper pollen','Sun cup','Rain orchid','Crown culture'],['Filter moss','Dawn fungus','White fern','Heartwood culture']];
function chapter(index) {
  const groundY=1120,width=[10800,11200,12300,11800,11400][index];
  const platforms=[],samples=[],insects=[],energyPickups=[],checkpoints=[],landmarks=[],signs=[],branches=[],crossings=[];
  const add=(id,x,y,w,h=32,kind='root',extra={})=>{const p={id,x,y,w,h,kind,active:true,...extra};platforms.push(p);return p;};
  const gaps=index===2?[[2150,2850],[5080,6230],[8880,9580]]:[[2100,2800],[4700,5400],[7400,8100],[9850,10550]];
  let edge=0;
  gaps.forEach(([a,b],i)=>{add(`soil-${i}`,edge,groundY,a-edge,400,'ground');edge=b;});
  add('soil-last',edge,groundY,width-edge,400,'ground');
  gaps.forEach(([a,b],i)=>{
    if(index===2&&i===1)return;
    const route=[];
    const offsets=[[-130,85],[100,190],[330,235],[560,105]];
    offsets.forEach(([dx,rise],j)=>{
      const id=`crossing-${i}-${j}`,x=a+dx,y=groundY-rise;
      const motion=index===1||index===4&&j===1?{axis:'y',range:10,speed:.7,phase:j*1.5+i}:null;
      add(id,x,y,210,28,index===4?'flower':index===3?'root':'leaf',{oneWay:true,crossing:i,...(motion?{motion,baseX:x,baseY:y}:{})});
      route.push({x:x+85,y:y-62,platformId:id});
    });
    crossings.push({id:i,a,b,approachX:a-265,route,name:['Fallen fern','Glass pools','Root ladder','Wind fold','Nursery roots'][index]});
    landmarks.push({id:`crossing-landmark-${i}`,x:(a+b)/2,y:groundY+80,type:index===1?'pool':'arch',label:index===1?'Clear-water stepping leaves':'The living path'});
    energyPickups.push({id:`dew-crossing-${i}`,x:a+435,y:groundY-275,collected:false,kind:'dew'});
  });
  const centers=index===2?[1300,3890,7750,10600]:[1300,3900,6600,9200];
  const stepsByChapter=[[3,5,6,7],[6,7,6,7],[6,7,6,7],[7,8,7,8],[6,7,8,7]][index];
  centers.forEach((center,i)=>{
    const steps=stepsByChapter[i],route=[];
    // New tiers are <=115px higher; broad surfaces reward late jumps and let a
    // missed landing fall back onto an earlier fold instead of a fatal pit.
    const shape=(i+index)%4;
    const pattern=[
      [0,205,410,615,410,205,0,205],
      [0,210,420,630,840,630,420,210],
      [0,215,0,-215,0,215,430,215],
      [0,-200,0,205,410,615,410,205],
    ][shape];
    for(let j=0;j<steps;j++) {
      const x=center-650+pattern[j],y=groundY-115*(j+1),summit=j===steps-1;
      const motion=index===1&&j>0&&!summit?{axis:'x',range:22,speed:0.6+0.08*j,phase:i*1.7+j}:null;
      const p=add(`terrace-${i}-${j}`,x-(summit?80:0),y,summit?550:235,30,summit?'branch':j%3===1?'root':'leaf',{oneWay:true,branch:i,tier:j,...(motion?{motion,baseX:x,baseY:y}:{})});
      route.push({x:x+85,y:y-62,platformId:p.id});
      if(j===2||j===5)energyPickups.push({id:`dew-tier-${i}-${j}`,x:x+115,y:y-35,collected:false,kind:'dew'});
      if(j===2)checkpoints.push({id:`perch-${i}`,x:x+100,y,active:false,name:`${['Fern','Reed','Spore','Rain'][i]} perch`,radius:75,platformId:p.id});
    }
    const top=platforms.find(p=>p.id===`terrace-${i}-${steps-1}`),guardX=top.x+top.w/2;
    const type=['beetle','moth','skimmer','beetle'][(i+index)%4],guardId=`insect-${i}`;
    const firstGuardian=index===0&&i===0;
    const rhythm=firstGuardian?{warningDuration:1.65,attackDuration:.9,recoverDuration:4,calmDuration:1.5,attackSpeed:240,damage:8}:type==='moth'?{warningDuration:1.45,attackDuration:0.95,recoverDuration:4.5,calmDuration:2.1}:type==='skimmer'?{warningDuration:1.0,attackDuration:0.6,recoverDuration:4.1,calmDuration:1.9}:{warningDuration:1.1,attackDuration:0.75,recoverDuration:3.8,calmDuration:1.8};
    insects.push({id:guardId,x:guardX-37,y:top.y-(type==='beetle'?46:100),w:type==='beetle'?74:64,h:type==='beetle'?46:48,type,state:'wary',calm:0,phase:0,dir:-1,homeX:guardX,homeY:top.y-(type==='beetle'?46:100),follow:i===0,guardSample:`sample-${i}`,perchId:top.id,firstGuardian,attackBounds:{left:top.x+(firstGuardian?145:8),right:top.x+top.w-82},...rhythm});
    if(firstGuardian) {
      const safeRest={x:top.x+55,y:top.y,radius:42};
      insects[insects.length-1].safeRest=safeRest;
      checkpoints.push({id:'listening-refuge',...safeRest,active:false,name:'Listening refuge',platformId:top.id});
      signs.push({x:top.x+30,y:top.y-60,text:'Rest on the leftmost moss. Watch the amber ring fill; jump over the rush, then hold E while it listens.'});
    }
    samples.push({id:`sample-${i}`,x:top.x+top.w-100,y:top.y-43,collected:false,name:cultureNames[index][i],kind:i===3?'culture':'specimen',guardId,route,branch:i});
    energyPickups.push({id:`dew-${i}`,x:center-585,y:groundY-145,collected:false,kind:'dew'});
    checkpoints.push({id:`rest-${i}`,x:center-850,y:groundY,active:false,name:`${['Moss','Reed','Root','Rain'][i]} refuge`,radius:80});
    landmarks.push({id:`landmark-${i}`,x:center-230,y:groundY,type:['hollow','pool','arch','bloom'][(i+index)%4],label:cultureNames[index][i]});
    branches.push({id:i,x:center-650,groundY,topY:top.y,center:center-230,route,sampleId:`sample-${i}`,shape:['fan','crook','spiral','crown'][shape]});
    for(let j=0;j<2;j++)add(`return-${i}-${j}`,top.x+top.w+155+j*210,top.y+155+j*190,190,24,'leaf',{oneWay:true,optional:true});
    if(i===0&&index===0)signs.push({x:center-700,y:groundY-70,text:'Climb the broad leaves. A short tap makes a small hop; hold Space for the high branches.'});
    signs.push({x:top.x+60,y:top.y-55,text:i===0?'Amber means a rush. Jump aside; hold E when its antennae soften.':'A quiet song carries farther than a hurried step.'});
  });
  if(index===2) {
    insects.push({id:'sleeper',x:4720,y:1000,w:270,h:120,type:'caterpillar',state:'wary',calm:0,phase:0,dir:1,homeX:4855,homeY:1000,bridge:{x:5000,y:1068,w:1310,h:45},follow:false,warningDuration:1.4,attackDuration:0.85,recoverDuration:4.8,calmDuration:2.7});
    add('sleeper-bridge',5000,1068,1310,45,'caterpillar',{oneWay:true,active:false,insectId:'sleeper'});
    checkpoints.push({id:'span-rest',x:4690,y:groundY,active:false,name:'Sleeper bank',radius:95});
    landmarks.push({id:'ravine',x:5650,y:1400,type:'ravine',label:'The broken root'});
    signs.push({x:4550,y:1055,text:'Step back when the feelers rise. Sing when they lower. The sleeper will make a way.'});
  }
  signs.push({x:230,y:groundY-65,text:index===0?'A/D or arrows move. Space jumps. E hums to resting creatures. Living cultures grow on the upper branches.':descriptions[index]});
  const exit={x:width-180,y:groundY,w:105,h:135};
  landmarks.push({id:'exit',x:exit.x,y:groundY,type:index===4?'heartwood':'passage',label:index===4?'The root filter':'Path onward'});
  return {id:`chapter-${index+1}`,index,name:names[index],region:['canopy','marsh','chasm','crown','heartwood'][index],description:descriptions[index],width,height:1540,groundY,palette:palettes[index],spawn:{x:140,y:groundY-62},exit,platforms,insects,samples,energyPickups,checkpoints,landmarks,signs,branches,crossings,gaps,requiredSamples:4,requiredCalms:4,opening:descriptions[index],ending:index===4?'The cultures take hold. Clear water runs between the roots; the insects return to the flowers. You leave the filter open, and the forest breathing.':null};
}
export const LEVELS=Array.from({length:5},(_,i)=>chapter(i));
