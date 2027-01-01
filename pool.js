'use strict';
const $=id=>document.getElementById(id),canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d');
const modelCanvas=document.getElementById('pool-3d');if(modelCanvas&&window.Pool3D)window.Pool3D.init(modelCanvas);
const run=new URLSearchParams(location.search).has('run')&&parent!==window?parent.poolRoom:null;
// 9-foot table: 100:50 playing surface, 2.25-inch balls. World units are 7.2 per inch.
const W=360,H=720,R=8.1,D=2*R,holes=[[0,0],[W,0],[0,H/2],[W,H/2],[0,H],[W,H]];
const pocketRadius=y=>y===H/2?18.2:16.5; // visual/capture approximations of 5 and 4.5 inch mouths
const colors=['#fff9e6','#f9b91c','#1665bc','#cf3023','#6b3996','#f17319','#168956','#8a2028','#121114'];
let balls,white,turn,groups,shot,angle,pull=0,round=0,live=false,stake=0,tier=0,botTurns=0,placing=false,drag=null,ended=false;
let visualRoll=new Map(),pocketDrops=[];
let sound=true,audio,lastSound=0,spinX=0,spinY=0,calledPocket=-1,rackLift=0,chalk=100,chalkingUntil=0,cueStroke=null;
const cueChoices={maple:{name:"House maple",butt:"#a16d3b",material:26},walnut:{name:"Classic walnut",butt:"#6d371b",material:21},ebony:{name:"Black & gold",butt:"#181319",material:25}};
const chalkChoices={blue:{color:"#528eb5",material:23},green:{color:"#6c9272",material:28},red:{color:"#a65348",material:29}};
let cueStyle="maple",chalkStyle="blue",powderShots=0,powderingUntil=0;
const spinLabels={'-1,1':'Top left','0,1':'Top','1,1':'Top right','-1,0':'Left','0,0':'Center','1,0':'Right','-1,-1':'Bottom left','0,-1':'Bottom','1,-1':'Bottom right'};
const dist=Math.hypot,clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const group=n=>n===8?8:n<8?1:2;
const left=g=>balls.filter(b=>b.n&&!b.out&&group(b.n)===g);
const target=i=>!groups[i]?0:left(groups[i]).length?groups[i]:8;
const legal=(n,t)=>n&&(t?group(n)===t:n!==8);
const label=i=>['Open','Solids','Stripes'][groups[i]]+(groups[i]?' · '+(target(i)===8?'8 ball':left(groups[i]).length):'');
const say=s=>$('quote').textContent='“'+s+'”';
// Short procedural impact samples: dry phenolic-ball clack, leather cue contact,
// cloth/cushion thud and pocket drop. No pitched beeps or music changes.
const poolImpactBuffers=new Map();let impactBurstTime=-1,impactBurstCount=0;
function impactSample(kind){
 if(poolImpactBuffers.has(kind))return poolImpactBuffers.get(kind);
 const spec={ball:[.045,2800,4850,.006,.72],cue:[.038,1750,3280,.008,.58],rail:[.073,270,720,.017,.71],pocket:[.145,160,475,.035,.67],chalk:[.10,1300,2150,.027,.2]}[kind]||[.035,1800,3200,.009,.5];
 const [dur,f1,f2,decay,noiseMix]=spec,n=Math.ceil(audio.sampleRate*dur),b=audio.createBuffer(1,n,audio.sampleRate),v=b.getChannelData(0);let seed=1234567,old=0;
 for(let i=0;i<n;i++){const t=i/audio.sampleRate;seed=(Math.imul(seed,1664525)+1013904223)>>>0;const raw=seed/2147483648-1,high=raw-old;old=raw;const attack=Math.min(1,t/.00022);const ring=.48*Math.sin(2*pi*f1*t)+.22*Math.sin(2*pi*f2*t);const envelope=Math.exp(-t/decay);v[i]=Math.max(-1,Math.min(1,attack*envelope*(ring+noiseMix*high*.62)));}
 poolImpactBuffers.set(kind,b);return b;
}
function playPoolImpact(kind,gain){
 if(!sound||!audio||audio.state==='suspended')return;
 const t=audio.currentTime;if(t-impactBurstTime>.018){impactBurstTime=t;impactBurstCount=0;}if(impactBurstCount++>=4)return;
 try{const player=audio.createBufferSource(),a=audio.createGain();player.buffer=impactSample(kind);a.gain.value=Math.max(.008,Math.min(.72,gain));player.connect(a).connect(audio.destination);player.start(t);}catch{}
}
let roomTone=null,roomToneGain=null;
function startRoomTone(){
 if(!audio||roomTone)return;
 try{const n=audio.sampleRate*2,buf=audio.createBuffer(1,n,audio.sampleRate),v=buf.getChannelData(0);let seed=82391,low=0;for(let i=0;i<n;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;low=.985*low+.015*(seed/2147483648-1);const edge=Math.min(1,i/500,(n-1-i)/500);v[i]=low*edge;}roomTone=audio.createBufferSource();roomTone.buffer=buf;roomTone.loop=true;roomToneGain=audio.createGain();roomToneGain.gain.value=sound?.075:0;roomTone.connect(roomToneGain).connect(audio.destination);roomTone.start();}catch{roomTone=null;roomToneGain=null;}
}
function stopRoomTone(){try{roomTone?.stop()}catch{}roomTone=null;roomToneGain=null;}
function rack(){
 balls=[];visualRoll=new Map();pocketDrops=[];function add(n,x,y){balls.push({n,x,y,vx:0,vy:0,out:false})}
 add(0,W/2,H*3/4);white=balls[0];
 const order=[1,10,3,4,8,13,12,7,15,2,6,11,5,14,9];
 for(let row=0;row<5;row++)for(let j=0;j<=row;j++)add(order.shift(),W/2+(j-row/2)*(D+.14),H/4-row*(D+.14)*Math.sqrt(3)/2);
 turn=0;groups=[0,0];round=botTurns=0;shot=null;angle=-Math.PI/2;placing=false;ended=false;spinX=spinY=0;calledPocket=-1;chalk=100;chalkingUntil=0;
}
function launch(a,p){
 if(!live||(!turn&&walking)||shot||placing||!Number.isFinite(a)||!Number.isFinite(p))return;
 p=clamp(p,0,1180);if(p<1)return;
 if(!turn&&target(0)===8&&calledPocket<0){$('status').textContent='Call a pocket for the eight ball first.';return;}
 if(turn&&target(turn)===8){
  const result=PoolPhysics.predict(balls,a,p,0,0)?.object?.end;
  calledPocket=result?.kind==='pocket'?holes.findIndex(h=>h[0]===result.pocket[0]&&h[1]===result.pocket[1]):-1;
 }
 const magnitude=Math.max(1,Math.hypot(spinX,spinY)),grip=turn?1:chalkGrip();
 shot={first:0,rail:false,sunk:[],called:calledPocket,eightPocket:-1,target:target(turn),break:round++===0,side:turn?0:spinX/magnitude*grip,draw:turn?0:spinY/magnitude*grip,aimX:Math.cos(a),aimY:Math.sin(a)};
 if(!turn){chalk=Math.max(0,chalk-(7+Math.hypot(spinX,spinY)*8));powderShots=Math.max(0,powderShots-1);}
 // A real slide: cue draw-back, forward stroke, single contact, then follow-through.
 // Lock the input and retain the close camera until contact is actually visible.
 const drawn=Math.max(0,pull),back=drawn>12?drawn:18+55*p/1180;
 cueStroke={x:white.x,y:white.y,angle:a,pull:drawn,back,style:cueStyle,tip:chalkStyle};
 shot.strokeElapsed=0;shot.strokeDuration=drawn>12?.125:.29;shot.struck=false;shot.strikePower=p;shot.strikeAngle=a;shot.followElapsed=0;shot.zoomReleased=false;
 if(!walking)focusCueStroke(cueStroke);pull=0;update();
}
function strokePosition(){
 if(!shot||!cueStroke)return null;
 if(shot.struck){if(shot.followElapsed>.11)return null;return {...cueStroke,pull:-5-6*Math.min(1,shot.followElapsed/.045)};}
 const t=clamp(shot.strokeElapsed/shot.strokeDuration,0,1),backPhase=cueStroke.pull>12?0:.56;
 let d;if(backPhase&&t<backPhase){const u=t/backPhase;d=cueStroke.pull+(cueStroke.back-cueStroke.pull)*Math.sin(u*Math.PI/2);}
 else{const u=(t-backPhase)/(1-backPhase);d=cueStroke.back+(-5-cueStroke.back)*u*u;}
 return {...cueStroke,pull:d};
}
function step(dt){
 if(!shot.struck){shot.strokeElapsed+=dt;if(shot.strokeElapsed<shot.strokeDuration)return;
  PoolPhysics.strike(white,shot.strikeAngle,shot.strikePower,shot.side,shot.draw);shot.struck=true;playPoolImpact("cue",.23+.27*shot.strikePower/1180);update();return;
 }
 shot.followElapsed+=dt;
 if(!shot.zoomReleased&&shot.followElapsed>=.10){shot.zoomReleased=true;resetAutoView();}
 const result=PoolPhysics.tick(balls,dt);
 for(const b of balls)if(!b.out){const ax=-(b.ry||0)/R,ay=(b.rx||0)/R,az=(b.side||0)/R,m=Math.hypot(ax,ay,az);if(m>.01){const half=m*dt*.5,k=Math.sin(half)/m,[x,y,z,w]=visualRoll.get(b.n)||[0,0,0,1],a=ax*k,c=ay*k,d=az*k,e=Math.cos(half),q=[e*x+a*w+c*z-d*y,e*y-a*z+c*w+d*x,e*z+a*y-c*x+d*w,e*w-a*x-c*y-d*z],len=Math.hypot(...q)||1;visualRoll.set(b.n,q.map(v=>v/len));}}
 for(const e of result.events){
  if(e.type==='pocket'){
   if(e.ball===8)shot.eightPocket=e.pocket;shot.sunk.push(e.ball);pocketDrops.push({n:e.ball,pocket:e.pocket,start:performance.now()});playPoolImpact("pocket",.44);
  }else if(e.type==='rail'){
   if(shot.first)shot.rail=true;if(e.impact>60)playPoolImpact("rail",.12+Math.min(.32,e.impact/2200));
  }else if(e.type==='ball'){
   if(!shot.first&&(e.a===0||e.b===0))shot.first=e.a===0?e.b:e.a;
   if(e.impact>25)playPoolImpact("ball",.13+Math.min(.47,e.impact/1500));
  }
 }
 if(!result.moving)resolveShot();
}
function free(x,y,skip){
 return x>=R&&x<=W-R&&y>=R&&y<=H-R&&holes.every(([a,b])=>dist(x-a,y-b)>pocketRadius(b)+R*.55)&&balls.every(b=>b===skip||b.out||dist(b.x-x,b.y-y)>D+.1)
}
function spot(b,x,y){
 if(!free(x,y,b))outer:for(let j=40;j<700;j+=23)for(let i=42;i<340;i+=23)if(free(i,j,b)){x=i;y=j;break outer}
 Object.assign(b,{x,y,out:false,vx:0,vy:0,rx:0,ry:0,side:0})
}
function resolveShot(){
 const s=shot;if(!s.zoomReleased)resetAutoView();shot=null;spinX=spinY=0;calledPocket=-1;
 const scratch=s.sunk.includes(0),eight=s.sunk.includes(8);
 const foul=scratch?'Scratch':!s.first?'No contact':!legal(s.first,s.target)?'Wrong ball first':!s.rail&&!s.sunk.length?'No rail':'';
 if(eight&&s.break&&!scratch)spot(balls.find(b=>b.n===8),W/2,H/4);
 else if(eight){const correct=s.called>=0&&s.called===s.eightPocket;finish(s.target===8&&!foul&&correct?turn:1-turn,scratch?'Scratch on the eight':s.target!==8?'Early eight':foul||(!correct?'Wrong called pocket':'Eight down'));return}
 let made=s.sunk.filter(n=>n&&n!==8);
 if(!foul&&!groups[turn]&&made.length&&!s.break){groups[turn]=group(made[0]);groups[1-turn]=3-groups[turn]}
 const keep=!foul&&made.some(n=>s.break||group(n)===groups[turn]);
 if(!keep)turn=1-turn;
 if(foul){spot(white,180,540);placing=!turn}
 if(turn)botTurns++;
 const lines=turn?['I learned this one waiting for a cab.','That pocket owes me money.','Watch the side pocket. Or don’t.']:['Your shot. I’ll try not to heckle.','Nice leave. For one of us.','The chalk is free. Advice costs extra.'];
 say(foul?foul+'. Ball in hand.':turn&&botTurns===1?'Which end of this thing do I use?':turn&&botTurns===2&&tier?'All right. Warm-up’s over.':lines[round%3]);
 angle=bestShot().a;manualView=false;update();if(!turn){if(!walking){cameraPreset('play');}focusTightShot(true);}
 if(turn)setTimeout(bot,480)
}
function pathClear(x,y,u,v,ignore){
 const dx=u-x,dy=v-y;
 return balls.every(b=>{
  if(!b.n||b.out||b===ignore)return true;
  const t=clamp(((b.x-x)*dx+(b.y-y)*dy)/(dx*dx+dy*dy||1),0,1);
  return dist(b.x-x-t*dx,b.y-y-t*dy)>D+.1;
 })
}
function bestShot(){
 let best=Infinity,answer={a:-Math.PI/2,p:580};
 for(const b of balls.filter(b=>!b.out&&legal(b.n,target(turn)))){
  const direct=dist(b.x-white.x,b.y-white.y);
  let cost=2000+direct+(pathClear(white.x,white.y,b.x,b.y,b)?0:900);
  if(cost<best){best=cost;answer={a:Math.atan2(b.y-white.y,b.x-white.x),p:590}}
  for(const [x,y] of holes){
   let d=dist(x-b.x,y-b.y),nx=(x-b.x)/d,ny=(y-b.y)/d;
   let gx=b.x-D*nx,gy=b.y-D*ny,dx=gx-white.x,dy=gy-white.y,l=dist(dx,dy);
   let dot=(dx*nx+dy*ny)/(l||1);
   if(dot<.46||gx<R||gx>W-R||gy<R||gy>H-R||!pathClear(white.x,white.y,gx,gy,b)||!pathClear(b.x,b.y,x,y,b))continue;
   let score=l+d+400*(1-dot);
   if(score<best){best=score;answer={a:Math.atan2(dy,dx),p:Math.sqrt(340*(l+(d+110)/(dot*dot)))+35}}
  }
 }
 return answer;
}
function bot(){
 if(!live||!turn||shot)return;
 const plan=bestShot(),error=botTurns===1?.165:[.066,.033,.006][tier];
 angle=plan.a+(Math.random()<.5?-1:1)*error*(.45+Math.random());
 pull=0;if(!walking){cameraPreset("play");focusCueStroke({x:white.x,y:white.y,angle,back:18+55*plan.p/1180});}update();setTimeout(()=>{if(live&&turn&&!shot)launch(angle,plan.p)},310)
}
let C=ctx;const pi=Math.PI;
let scale,ox,oy,viewZoom=1,viewX=0,viewY=0,autoZoomActive=false,manualView=false;
const STANDING_YAW=42,STANDING_ELEV=28;
let camera={name:'walk',yaw:STANDING_YAW,elevation:STANDING_ELEV},walking=false,orbitCamera=null,orbitDrag=null;
const cameraNames={play:'Play view',walk:'3D table',photo:'Photo table','wide-photo':'Room view',classic:'Classic',top:'Overhead',near:'Near end',far:'Far end',left:'Left rail',right:'Right rail',corner:'Near right corner','near-left':'Near left corner','far-left':'Far left corner','far-right':'Far right corner',cue:'Cue close-up',custom:'Custom'};
const radians=d=>d*Math.PI/180;
function cameraBasis(){const yaw=radians(camera.yaw),elev=radians(camera.elevation);return {c:Math.cos(yaw),s:Math.sin(yaw),h:Math.sin(elev),z:Math.cos(elev)}}
function cameraLabel(){
 const walk=$('walk-table');if(walk){walk.textContent=walking?'Aim at ball':'Walk around';walk.setAttribute('aria-pressed',String(walking));}
 $('camera-open').textContent='Angles';$('camera-open').setAttribute('aria-label','Camera angles, current '+cameraNames[camera.name]);
 $('camera-yaw').value=String(camera.yaw);$('camera-tilt').value=String(camera.elevation);
 $('yaw-read').textContent=Math.round(camera.yaw)+'°';$('tilt-read').textContent=Math.round(camera.elevation)+'°';
 document.querySelectorAll('[data-camera]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.camera===camera.name)));
}
function changeCamera(name,yaw,elevation,close=false){
 if(!close&&name!=='custom'){viewZoom=1;viewX=viewY=0;autoZoomActive=false;}
 camera={name,yaw:clamp(yaw,-180,180),elevation:clamp(elevation,15,90)};
 resize();cameraLabel();
 if(close){
  const contact=aimContact(),d=Math.min(contact.distance,245),a=pt(white.x,white.y,R),b=pt(white.x+Math.cos(angle)*d,white.y+Math.sin(angle)*d,R);
  const w=canvas.clientWidth,h=canvas.clientHeight,z=Math.min(3,Math.max(1.25,Math.min(w*.76/Math.max(1,Math.abs(a[0]-b[0])),h*.58/Math.max(1,Math.abs(a[1]-b[1])))));
  zoomTo(z,w/2,h*.57,(a[0]+b[0])/2,(a[1]+b[1])/2);
 }else if(name==='walk'||name==='photo'||name==='wide-photo'||name==='classic'||name==='top'||name==='near'||name==='far'||name==='left'||name==='right'||name==='corner'||name==='near-left'||name==='far-left'||name==='far-right'||name==='play'){centerZoom(1);}
 else{centerZoom(viewZoom);}
}
function cameraPreset(name){
 walking=false;orbitDrag=null;
 const presets={play:[white&&white.y<H/2?180:0,56],walk:[STANDING_YAW,STANDING_ELEV],photo:[0,33],classic:[0,45],top:[0,90],near:[0,28],far:[180,28],left:[-90,28],right:[90,28],corner:[42,28],'near-left':[-42,28],'far-left':[-138,28],'far-right':[138,28]};
 if(name==='photo'||name==='wide-photo'){changeCamera(name,0,50);return;}
 if(name==='cue'){const yaw=Math.atan2(-Math.cos(angle),-Math.sin(angle))*180/Math.PI;changeCamera(name,yaw,31,true);}
 else if(presets[name])changeCamera(name,...presets[name]);
}

let pointers=new Map(),pinch=null,pinchConsumed=false,walkFocus=null;
function limitView(){
 const w=canvas.clientWidth,h=canvas.clientHeight;
 viewX=clamp(viewX,w*(1-viewZoom),0);viewY=clamp(viewY,h*(1-viewZoom),0);
}
function zoomLabel(){const z=Number(viewZoom.toFixed(1));$('zoom-pool').textContent=(autoZoomActive?'Auto ':'Zoom ')+z+'×';$('zoom-pool').setAttribute('aria-label','Zoom table view, '+z+' times');$('zoom-quick').textContent='Zoom '+z+'×';$('zoom-quick').setAttribute('aria-label','Zoom table view, '+z+' times. Tap to change zoom.');}
function zoomTo(z,x,y,bx,by){
 viewZoom=clamp(z,1,4.3);viewX=x-bx*viewZoom;viewY=y-by*viewZoom;limitView();zoomLabel();
}
function centerZoom(z){const [x,y]=pt(white.x,white.y,R);zoomTo(z,canvas.clientWidth/2,canvas.clientHeight*.55,x,y)}
function focusTightShot(force=false){
 if(!live||turn||shot||placing||walking||manualView&&!force)return false;
 // Auto framing follows the actual intended cue path. It does not steer the shot.
 const {cue,object}=predictGuide(),first=cue.segments[0],hit=cue.segments.find(seg=>seg.kind==='ball')?.hit;
 const points=[[white.x,white.y,R]];
 if(first){for(const seg of cue.segments){points.push([seg.X,seg.Y,R]);if(seg.kind==='ball'||seg.kind==='pocket'||points.length>=4)break;}}
 if(hit){points.push([hit.x,hit.y,R]);
  // Keep nearby cushion landmarks in view where they are part of a close shot.
  for(const b of [white,hit]){const candidates=[[0,b.y],[W,b.y],[b.x,0],[b.x,H]],near=candidates.reduce((a,c)=>dist(c[0]-b.x,c[1]-b.y)<dist(a[0]-b.x,a[1]-b.y)?c:a);if(dist(near[0]-b.x,near[1]-b.y)<95)points.push([...near,0]);}
  const objectContact=object?.segments?.find(seg=>seg.kind==='rail'||seg.kind==='pocket');if(objectContact&&dist(objectContact.X-hit.x,objectContact.Y-hit.y)<180)points.push([objectContact.X,objectContact.Y,R]);
 }
 if(calledPocket>=0&&target(0)===8)points.push([...holes[calledPocket],R]);
 if(points.length<2){if(autoZoomActive){centerZoom(1);autoZoomActive=false;}return false;}
 const w=canvas.clientWidth,h=canvas.clientHeight;
 // In Play view stand at the short end nearest the cue ball. This preserves
 // a portrait-friendly table, and puts the cluster close rather than tiny at
 // the far end. Keep this orientation stable while the player fine-aims.
 if(camera.name==='play'&&!autoZoomActive){const y=white.y<H/2?180:0;if(camera.yaw!==y){camera.yaw=y;setupOrbit(w,h);cameraLabel();}}
 const projected=points.map(p=>pt(...p));
 if(!w||!h||!projected.flat().every(Number.isFinite))return false;
 const minX=Math.min(...projected.map(p=>p[0])),maxX=Math.max(...projected.map(p=>p[0])),minY=Math.min(...projected.map(p=>p[1])),maxY=Math.max(...projected.map(p=>p[1]));
 const targetPoint=hit||white,ballPixels=D*visibleBallScale(targetPoint.x,targetPoint.y);
 const crowded=!!hit&&balls.some(b=>!b.out&&b!==white&&b!==hit&&Math.hypot(b.x-hit.x,b.y-hit.y)<D*2.35);
 const nearRail=!!hit&&Math.min(hit.x,W-hit.x,hit.y,H-hit.y)<D*2.2;
 const wanted=crowded||nearRail?39:32;
 // Never crop cue ball, target, or first cushion contact to gain magnification.
 const cap=Math.max(1,Math.min(4.2,w*.84/Math.max(ballPixels*2,maxX-minX+ballPixels*2),h*.78/Math.max(ballPixels*2,maxY-minY+ballPixels*2)));
 const z=Math.max(1,Math.min(cap,Math.max(1,wanted/Math.max(1,ballPixels))));
 if(z<1.15){centerZoom(1);autoZoomActive=false;zoomLabel();return false;}
 zoomTo(z,w/2,h*.5,(minX+maxX)/2,(minY+maxY)/2);autoZoomActive=true;zoomLabel();return true;
}
function focusCueStroke(stroke){
 if(!stroke||walking)return;
 const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
 const a=pt(stroke.x,stroke.y,R),b=pt(stroke.x-Math.cos(stroke.angle)*Math.min(95,stroke.back+14),stroke.y-Math.sin(stroke.angle)*Math.min(95,stroke.back+14),R);
 if(![...a,...b].every(Number.isFinite))return;
 const ball=D*visibleBallScale(stroke.x,stroke.y),needed=32/Math.max(1,ball),fit=Math.min(w*.76/Math.max(ball*2,Math.abs(a[0]-b[0])+ball*2),h*.65/Math.max(ball*2,Math.abs(a[1]-b[1])+ball*2));
 const onscreen=p=>p[0]*viewZoom+viewX>20&&p[0]*viewZoom+viewX<w-20&&p[1]*viewZoom+viewY>20&&p[1]*viewZoom+viewY<h-20;
 if(ball*viewZoom>=30&&onscreen(a)&&onscreen(b))return;
 const z=Math.max(1,Math.min(4.1,needed,fit));if(z>1.12){zoomTo(z,w/2,h*.5,(a[0]+b[0])/2,(a[1]+b[1])/2);autoZoomActive=true;zoomLabel();}
}
function resetAutoView(){if(viewZoom>1&&!walking){centerZoom(1);walkFocus=null;}autoZoomActive=false;manualView=false;}

function pointerPos(e){const b=canvas.getBoundingClientRect();return {x:e.clientX-b.left,y:e.clientY-b.top}}
function beginPinch(){
 autoZoomActive=false;manualView=true;
 const [a,b]=[...pointers.values()];if(!a||!b)return;
 if(drag){angle=drag.angleBefore;drag=null;pull=0}orbitDrag=null;
 const cx=(a.x+b.x)/2,cy=(a.y+b.y)/2;
 if(walking){const box=canvas.getBoundingClientRect();const f=world({clientX:box.left+cx,clientY:box.top+cy},0);if(f.every(Number.isFinite))walkFocus=f;}
 pinch={baseZoom:viewZoom,d:Math.max(1,dist(a.x-b.x,a.y-b.y)),bx:(cx-viewX)/viewZoom,by:(cy-viewY)/viewZoom};
 pinchConsumed=true;
}
function movePinch(){const [a,b]=[...pointers.values()];if(!pinch||!a||!b)return;zoomTo(pinch.baseZoom*dist(a.x-b.x,a.y-b.y)/pinch.d,(a.x+b.x)/2,(a.y+b.y)/2,pinch.bx,pinch.by)}

// Photo projection: a projective mapping from the regulation cloth rectangle
// to the four measured cushion-nose corners in the actual background image.
// World geometry, ball velocities, shot guides, scoring and all rules are unchanged.
let PHOTO_W=1024,PHOTO_H=1536;
// x across the short end; y down the long run. Corners: far-left, far-right,
// camera-side right, camera-side left. (Physical cushion intersections.)
const WIDE_CORNERS=[[175,297],[592,263],[1378,351],[933,440]],PORTRAIT_CORNERS=[[80,198],[522,177],[954,749],[252,841]];
let photoScale=1,photoX=0,photoY=0;
const widePhoto=new Image(),portraitPhoto=new Image();
widePhoto.src='pool-photo-empty.webp';portraitPhoto.src='pool-photo-portrait.webp';let hallPhoto=portraitPhoto;
function makePhotoProjection(corners){
 const [[x0,y0],[x1,y1],[x2,y2],[x3,y3]]=corners;
 const dx1=x1-x2,dx2=x3-x2,dx3=x0-x1+x2-x3,dy1=y1-y2,dy2=y3-y2,dy3=y0-y1+y2-y3;
 const det=dx1*dy2-dx2*dy1,g=(dx3*dy2-dx2*dy3)/det,h=(dx1*dy3-dx3*dy1)/det;
 const a=x1-x0+g*x1,b=x3-x0+h*x3,c=x0,d=y1-y0+g*y1,e=y3-y0+h*y3,f=y0;
 return {a,b,c,d,e,f,g,h};
}
const wideH=makePhotoProjection(WIDE_CORNERS),portraitH=makePhotoProjection(PORTRAIT_CORNERS);let photoH=portraitH;
function photoGround(x,y){
 const u=x/W,v=y/H,{a,b,c,d,e,f,g,h}=photoH,k=1+g*u+h*v;
 return [(a*u+b*v+c)/k,(d*u+e*v+f)/k];
}
function photoLocalScale(x,y){
 const [a,b]=photoGround(x,y),[u,v]=photoGround(x+1,y),[r,t]=photoGround(x,y+1);
 // Perspective sphere scale: horizontal image derivatives of both table axes.
 return Math.max(.025,Math.hypot(u-a,r-a))*photoScale;
}
function photoPt(x,y,z=0){
 const [u,v]=photoGround(x,y);return [photoX+u*photoScale,photoY+v*photoScale-z*photoLocalScale(x,y)*.91];
}
function photoUnproject(sx,sy,z){
 // Invert the plane homography, then compensate ball-height perspective.
 let u=(sx-photoX)/photoScale,v=(sy-photoY)/photoScale,x=0,y=0;
 const {a,b,c,d,e,f,g,h}=photoH;
 for(let i=0;i<7;i++){
  const A=a-u*g,B=b-u*h,D=d-v*g,E=e-v*h,den=A*E-B*D;
  if(Math.abs(den)<1e-7)return [NaN,NaN];
  x=W*((u-c)*E-B*(v-f))/den;y=H*(A*(v-f)-(u-c)*D)/den;
  v=(sy-photoY+z*photoLocalScale(x,y)*.91)/photoScale;
 }
 return [x,y];
}
function visibleBallScale(x,y){return isPhoto()?photoLocalScale(x,y):orbitLocalScale(x,y)}
function isPhoto(){return camera.name==='photo'||camera.name==='wide-photo'}
const vdot=(a,b)=>a.reduce((sum,x,i)=>sum+x*b[i],0);
function setupOrbit(w,h){
 const yaw=radians(camera.yaw),el=radians(camera.elevation),c=Math.cos(yaw),s=Math.sin(yaw),ce=Math.cos(el),se=Math.sin(el);
 const right=[c,-s,0],up=[-s*se,-c*se,ce],forward=[-s*ce,-c*ce,-se];
 const play=camera.name==='play',distance=play?1020:clamp(382/Math.max(.01,se),810,1240),target=[W/2,H/2,play?5:-72],eye=target.map((x,i)=>x-forward[i]*distance);
 let loX=Infinity,hiX=-Infinity,loY=Infinity,hiY=-Infinity;
 const rel=(x,y,z)=>[x-eye[0],y-eye[1],z-eye[2]];
 const margin=play?24:60;
 for(const x of [-margin,W+margin])for(const y of [-margin,H+margin])for(const z of [play?0:-220,14]){
  const p=rel(x,y,z),d=vdot(p,forward),u=vdot(p,right)/d,v=-vdot(p,up)/d;
  loX=Math.min(loX,u);hiX=Math.max(hiX,u);loY=Math.min(loY,v);hiY=Math.max(hiY,v);
 }
 const focal=Math.max(.001,Math.min((w-12)/Math.max(.001,hiX-loX),(h-10)/Math.max(.001,hiY-loY)));
 const cx=w/2-(loX+hiX)*focal/2,cy=h/2-(loY+hiY)*focal/2;
 orbitCamera={eye,right,up,forward,focal,cx,cy};scale=focal/distance;ox=cx;oy=cy;
}
function orbitPt(x,y,z=0){
 const c=orbitCamera||{eye:[180,1600,700],right:[1,0,0],up:[0,-.5,.866],forward:[0,-.866,-.5],focal:1,cx:0,cy:0};
 const q=[x-c.eye[0],y-c.eye[1],z-c.eye[2]],d=vdot(q,c.forward);
 return [c.cx+c.focal*vdot(q,c.right)/d,c.cy-c.focal*vdot(q,c.up)/d];
}
function orbitUnproject(sx,sy,z){
 const c=orbitCamera,u=(sx-c.cx)/c.focal,v=(c.cy-sy)/c.focal;
 const ray=c.forward.map((x,i)=>x+u*c.right[i]+v*c.up[i]),t=(z-c.eye[2])/ray[2];
 if(!Number.isFinite(t)||t<=0)return [NaN,NaN];
 return [c.eye[0]+ray[0]*t,c.eye[1]+ray[1]*t];
}
function orbitLocalScale(x,y,z=R){const c=orbitCamera;if(!c)return scale;return c.focal/Math.max(1,vdot([x-c.eye[0],y-c.eye[1],z-c.eye[2]],c.forward));}
function pt(x,y,z=0){
 return isPhoto()?photoPt(x,y,z):orbitPt(x,y,z);
}
function world(e,z=0){
 const box=canvas.getBoundingClientRect(),sy=(e.clientY-box.top-viewY)/viewZoom,sx=(e.clientX-box.left-viewX)/viewZoom;
 return isPhoto()?photoUnproject(sx,sy,z):orbitUnproject(sx,sy,z);
}
function poly(points,color,width=0){
 C.beginPath();points.forEach(([x,y,z=0],i)=>C[i?'lineTo':'moveTo'](...pt(x,y,z)));
 if(width){C.strokeStyle=color;C.lineWidth=width*scale;C.stroke()}else{C.closePath();C.fillStyle=color;C.fill()}
}
function dot(x,y,r,color){C.beginPath();C.arc(x,y,r,0,2*pi);C.fillStyle=color;C.fill()}
function resize(){
 let w=canvas.clientWidth,h=canvas.clientHeight,d=Math.min(2,devicePixelRatio);
 canvas.width=w*d;canvas.height=h*d;C.setTransform(d,0,0,d,0,0);
 if((camera.name==='photo'||camera.name==='wide-photo')){
  // The photo fills the available width, retaining the full physical cabinet.
  const portrait=w<h&&camera.name!=='wide-photo';hallPhoto=portrait?portraitPhoto:widePhoto;photoH=portrait?portraitH:wideH;PHOTO_W=portrait?1024:1536;PHOTO_H=portrait?1536:1024;
  photoScale=Math.max(.001,Math.min(w/PHOTO_W,h/PHOTO_H));photoX=(w-PHOTO_W*photoScale)/2;photoY=(h-PHOTO_H*photoScale)/2;scale=photoLocalScale(W/2,H/2);ox=w/2;oy=h/2;
 }else setupOrbit(w,h);
 limitView();if(autoZoomActive&&!walking&&!shot)focusTightShot(true);
}
new ResizeObserver(resize).observe(canvas);
function chalkGrip(){return .55+.45*Math.min(1,chalk/35)}
let guideCache=null,guideKey='';
function predictGuide(){
 const magnitude=Math.max(1,Math.hypot(spinX,spinY)),grip=chalkGrip();
 const speed=clamp(130+(pull>12?pull:Number($('power').value))*10,0,1180);
 const key=[angle,speed,spinX,spinY,chalk,...balls.flatMap(b=>[b.n,b.x,b.y,b.out])].join(',');
 if(key!==guideKey){
  guideKey=key;
  guideCache=PoolPhysics.predict(balls,angle,speed,spinX/magnitude*grip,spinY/magnitude*grip)||{cue:{segments:[],end:null},object:null};
 }
 return guideCache;
}
function aimContact(){
 const {cue}=predictGuide(),first=cue.segments[0];
 return {distance:first?.d||0,hit:first?.kind==='ball'?first.hit:null};
}
function markGuidePocket(pocket,color){
 if(!pocket)return;const [x,y]=pocket,points=[];
 for(let i=0;i<=40;i++){const a=2*pi*i/40,r=pocketRadius(y)+5;points.push([x+Math.cos(a)*r,y+Math.sin(a)*r,0])}
 poly(points,color,2.3);
}
// The rail marks use standard one-eighth long-rail / one-quarter short-rail spacing.
// Report measured contact positions from the same physics solver, not idealized reflections.
function bankDiamond(seg){
 const x=seg.X,y=seg.Y;
 const distances=[Math.abs(x-R),Math.abs(x-(W-R)),Math.abs(y-R),Math.abs(y-(H-R))];
 const i=distances.indexOf(Math.min(...distances));
 const u=clamp(i<2?y/90:x/90,0,i<2?8:4);
 const axis=i<2?Math.abs(seg.X-seg.x):Math.abs(seg.Y-seg.y),along=i<2?Math.abs(seg.Y-seg.y):Math.abs(seg.X-seg.x);
 return {rail:['Left','Right','Far','Near'][i],diamond:Math.round(u*10)/10,angle:Math.round(Math.atan2(along,axis)*180/pi),point:[x,y]};
}
function drawBankMarkers(path,color){
 if(!path)return;
 for(const [i,seg] of path.segments.filter(s=>s.kind==='rail').entries()){
  const [x,y]=pt(seg.X,seg.Y,R);const r=Math.max(3.5,Math.min(6,scale*8));
  C.save();C.strokeStyle=color;C.lineWidth=1.7;C.beginPath();C.arc(x,y,r,0,2*pi);C.stroke();C.restore();
 }
}
function drawTrajectory(path,color,guideWidth){
 if(!path)return;
 C.setLineDash([4,5]);
 for(const seg of path.segments){if(seg.d>.01)poly([[seg.x,seg.y,R],[seg.X,seg.Y,R]],color,guideWidth)}
 C.setLineDash([]);
}
// Independent furniture layer. Real material detail is cached; the same world
// coordinates drive the balls, guides, cushions, and the six pocket mouths.
function materialTexture(kind){
 const c=document.createElement('canvas');c.width=320;c.height=320;const t=c.getContext('2d');
 let seed=kind==='felt'?5723:16271;
 const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 const g=t.createLinearGradient(0,0,0,320);
 if(kind==='felt'){g.addColorStop(0,'#0d3b25');g.addColorStop(.5,'#164d32');g.addColorStop(1,'#0c3423')}
 else{g.addColorStop(0,'#211815');g.addColorStop(.28,'#34261b');g.addColorStop(.65,'#16100d');g.addColorStop(1,'#251a15')}
 t.fillStyle=g;t.fillRect(0,0,320,320);
 // Real walnut and cloth samples come from the approved furniture reference.
 // Only material pixels are sampled, never the fixed balls or cue.
 if(materialPhoto?.complete&&materialPhoto.naturalWidth){
  const source=kind==='wood'?[520,501,150,30]:[765,312,66,16];
  t.globalAlpha=kind==='wood'?.78:.48;
  t.drawImage(materialPhoto,...source,0,0,320,320);t.globalAlpha=1;
  if(kind==='felt'){t.fillStyle='#072c1f55';t.fillRect(0,0,320,320)}
 }

 if(kind==='felt'){
  for(let i=0;i<13000;i++){const x=rand()*320,y=rand()*320;t.fillStyle=rand()<.5?'rgba(0,0,0,.11)':'rgba(150,200,146,.065)';t.fillRect(x,y,1+rand()*2,.8)}
 }else{
  for(let i=0;i<265;i++){const y=rand()*320,a=rand()*2.5;t.strokeStyle=rand()>.58?'rgba(175,116,66,.18)':'rgba(0,0,0,.32)';t.lineWidth=.3+rand()*1.3;t.beginPath();t.moveTo(0,y);for(let x=8;x<=320;x+=8)t.lineTo(x,y+Math.sin(x/21+i)*a+Math.sin(x/67+i)*4);t.stroke()}
 }
 return c;
}
let textures=null,materialPhoto=null;
if(typeof Image!=='undefined'){
 materialPhoto=new Image();
 materialPhoto.onload=()=>{textures=null;tableLayerKey=''};
 materialPhoto.src='pool-material-reference.webp';
}
function surface(p,color,texture){
 poly(p,color);
 if(!texture||camera.name==='classic')return;
 const [a,b,,d]=p.map(x=>pt(...x));
 C.save();C.beginPath();p.forEach((x,i)=>C[i?'lineTo':'moveTo'](...pt(...x)));C.closePath();C.clip();
 C.transform((b[0]-a[0])/320,(b[1]-a[1])/320,(d[0]-a[0])/320,(d[1]-a[1])/320,a[0],a[1]);
 C.drawImage(texture,0,0);C.restore();
}
function frameRect(x,y,w,h,z,c){poly([[x,y,z],[x+w,y,z],[x+w,y+h,z],[x,y+h,z]],c)}
function drawCabinet(ebony,brass,wood){
 if(camera.name==='classic')return;
 const q=cameraBasis();if(q.z<.02)return;
 function box(cx,cy,topW,bottomW,zt,zb,accent=false){
  const ring=(w,z)=>[[-w,-w],[w,-w],[w,w],[-w,w]].map(([x,y])=>[cx+x,cy+y,z]);
  const a=ring(topW,zt),b=ring(bottomW,zb);
  const faces=a.map((v,i)=>{const j=(i+1)%4;return {v,u:a[j],w:b[j],r:b[i],depth:(pt(...v)[1]+pt(...a[j])[1])/2}}).sort((x,y)=>x.depth-y.depth);
  for(const {v,u,w,r} of faces){
   surface([v,u,w,r],accent?brass:ebony,accent?null:wood);
   if(!accent){
    const lerp=(x,y,n)=>x.map((v,i)=>v+(y[i]-v)*n);
    for(const t of [.14,.36,.64,.86]){
     const hi=lerp(v,u,t),lo=lerp(r,w,t);
     poly([lerp(hi,lo,.08),lerp(hi,lo,.93)],'#2b1709',4);
     poly([lerp(hi,lo,.08),lerp(hi,lo,.93)],brass,2.2);
    }
   }
  }
 }
 const legs=[[0,0],[W,0],[0,H],[W,H]].map(([x,y])=>({x:x?W-19:19,y:y?H-19:19})).sort((a,b)=>pt(a.x,a.y)[1]-pt(b.x,b.y)[1]);
 for(const {x,y} of legs){box(x,y,29,29,-50,-196);box(x,y,30,30,-196,-218,true);}
 const rim=[[-35,-35],[W+35,-35],[W+35,H+35],[-35,H+35]];
 const sides=rim.map((a,i)=>{const b=rim[(i+1)%4];return {a,b,depth:(pt(...a)[1]+pt(...b)[1])/2}}).sort((a,b)=>a.depth-b.depth);
 for(const {a,b} of sides){
  surface([[...a,0],[...b,0],[...b,-52],[...a,-52]],ebony,wood);
  for(const [z,width,c] of [[-2,3,'#0a0807'],[-5,2,brass],[-11,1,'#b39153'],[-43,3,'#090807'],[-47,2,brass],[-51,2,'#4b3623']])poly([[...a,z],[...b,z]],c,width);
 }
 const y=H+35,x=W/2;
 poly([[x-67,y,-20],[x+67,y,-20],[x+67,y,-38],[x-67,y,-38]],'#040302');
 poly([[x-70,y,-18],[x+70,y,-18]],brass,2);
 poly([[x-70,y,-38],[x+70,y,-38]],brass,1);
}
function pocket(x,y,brass){
 const q=cameraBasis(),r=pocketRadius(y),circle=(radius,z,color)=>{
  const p=[];for(let i=0;i<36;i++){const a=i*pi/18;p.push([x+Math.cos(a)*radius,y+Math.sin(a)*radius,z])}poly(p,color);
 };
 circle(r+5,10,'#090705');circle(r+3,10,brass);
 circle(r+1,9,'#21150e');circle(r-.8,7,'#030303');circle(r-3,3,'#0c0807');
 // Recessed lip and black leather pocket liner, not a flat painted dot.
 const arc=[];for(let i=0;i<=18;i++){const a=pi*i/18;arc.push([x+Math.cos(a)*(r-1),y+Math.sin(a)*(r-1),8])}poly(arc,'#6c5038',1.4);
}
function drawFurniture(){
 if(!textures)textures={wood:materialTexture('wood'),felt:materialTexture('felt')};
 const ebony=C.createLinearGradient(0,0,canvas.clientWidth,canvas.clientHeight);
 ['#080706','#3e2d20','#100c09','#302117','#0a0706'].forEach((c,i)=>ebony.addColorStop(i/4,c));
 const brass=C.createLinearGradient(0,0,canvas.clientWidth,canvas.clientHeight);
 ['#39250f','#ad7b33','#e7c883','#5a3917','#cfa665','#795322'].forEach((c,i)=>brass.addColorStop(i/5,c));
 // Subtle floor shadow grounds the cabinet in the existing pool hall.
 if(camera.name!=='classic')poly([[-38,-38,-203],[W+38,-38,-203],[W+38,H+38,-203],[-38,H+38,-203]],'#0005');
 drawCabinet(ebony,brass,textures.wood);
 frameRect(-35,-35,W+70,H+70,0,'#0b0807');
 surface([[-35,-35,8],[W+35,-35,8],[W+35,H+35,8],[-35,H+35,8]],ebony,textures.wood);
 // Actual deep bottle-green cloth: textured surface and warm overhead light.
 surface([[0,0,0],[W,0,0],[W,H,0],[0,H,0]],'#103e28',textures.felt);
 const [fx,fy]=pt(W/2,H*.47),light=C.createRadialGradient(fx,fy,0,fx,fy,Math.max(1,scale*420));
 light.addColorStop(0,'rgba(180,210,136,.13)');light.addColorStop(.58,'rgba(98,155,99,.04)');light.addColorStop(1,'rgba(0,8,3,.38)');
 frameRect(0,0,W,H,0,light);
 // Separate raised rubber cushion blocks; openings align with the solver.
 const rail=(a,b,side)=>{
  const u=side==='left'?[-1,0]:side==='right'?[1,0]:side==='top'?[0,-1]:[0,1];
  const n=(p,d,z)=>[p[0]+u[0]*d,p[1]+u[1]*d,z];
  const bands=[[0,1,0,6,'#071e13'],[1,11,6,12,'#284c31'],[11,14,12,10,'#571e24'],[14,17,10,10,brass],[17,31,10,10,null],[31,34,10,7,brass],[34,35,7,0,'#100b07']];
  for(const [d,e,z,v,c] of bands){const p=[n(a,d,z),n(b,d,z),n(b,e,v),n(a,e,v)];surface(p,c||ebony,c?null:textures.wood)}
  for(const p of [a,b])poly([n(p,0,0),n(p,1,6),n(p,11,12),n(p,14,10),n(p,14,0)],'#112b1d');
 };
 for(const x of [0,W]){const side=x?'right':'left';rail([x,20],[x,H/2-20],side);rail([x,H/2+20],[x,H-20],side);}
 for(const y of [0,H])rail([20,y],[W-20,y],y?'bottom':'top');
 for(let i=1;i<8;i++)if(i!==4)for(const x of [-23,W+23]){const y=i*90;poly([[x,y-4,11],[x+4,y,11],[x,y+4,11],[x-4,y,11]],'#5b391c');poly([[x,y-2.7,11],[x+2.7,y,11],[x,y+2.7,11],[x-2.7,y,11]],'#f2dca6')}
 for(let i=1;i<4;i++)for(const y of [-23,H+23]){const x=90*i;poly([[x,y-4,11],[x+4,y,11],[x,y+4,11],[x-4,y,11]],'#5b391c');poly([[x,y-2.7,11],[x+2.7,y,11],[x,y+2.7,11],[x-2.7,y,11]],'#f2dca6')}
 for(const [x,y] of holes)pocket(x,y,brass);
}
let tableLayer=null,tableLayerKey='';
function paintFurniture(){
 const width=canvas.clientWidth,height=canvas.clientHeight;
 if(!width||!height)return;
 const ratio=Math.min(4,Math.max(2,devicePixelRatio,viewZoom)),key=[width,height,ratio,camera.name,camera.yaw,camera.elevation,scale,ox,oy].join(':');
 if(key!==tableLayerKey){
  tableLayer??=document.createElement('canvas');
  tableLayer.width=Math.ceil(width*ratio);tableLayer.height=Math.ceil(height*ratio);
  const original=C;C=tableLayer.getContext('2d');C.setTransform(ratio,0,0,ratio,0,0);
  try{drawFurniture()}finally{C=original}
  tableLayerKey=key;
 }
 C.drawImage(tableLayer,0,0,width,height);
}
function drawTriangle(){
 if(ended||round||shot||live&&performance.now()>=rackLift)return;
 const t=live?clamp(1-(rackLift-performance.now())/700,0,1):0;
 const z=5+46*t,shift=50*t,a=[W/2,H/4+19+shift,z],b=[W/2-49,H/4-66+shift,z],c=[W/2+49,H/4-66+shift,z];
 C.save();C.globalAlpha=1-t*.92;
 poly([a,b,c,a],'#35220b',6);poly([a,b,c,a],'#b2853b',4.6);
 poly([[a[0],a[1],z+2],[b[0],b[1],z+2],[c[0],c[1],z+2],[a[0],a[1],z+2]],'#ebc77e',1.5);C.restore();
}
function draw(){
 C.clearRect(0,0,canvas.clientWidth,canvas.clientHeight);
 const now=performance.now(),stroke=strokePosition();
 const stick=live&&!shot&&!ended&&!placing?{x:white.x,y:white.y,angle,pull}:stroke;
 const rack=!ended&&!round&&!shot&&(!live||now<rackLift)?{z:5+46*(live?clamp(1-(rackLift-now)/700,0,1):0),shift:50*(live?clamp(1-(rackLift-now)/700,0,1):0)}:null;
 pocketDrops=pocketDrops.filter(b=>now-b.start<440);const drops=pocketDrops.map(b=>{const t=clamp((now-b.start)/440,0,1),[x,y]=holes[b.pocket];return {n:b.n,x,y,z:8.1-58*t*t,pocket:b.pocket,phase:t,roll:visualRoll.get(b.n)}});
 const body=stick&&(turn||camera.name!=='play')&&camera.name!=='cue'&&viewZoom<1.25&&orbitCamera&&((orbitCamera.eye[0]-stick.x)*Math.cos(stick.angle)+(orbitCamera.eye[1]-stick.y)*Math.sin(stick.angle))>-100;
 const scene3D={balls:balls.map(b=>({n:b.n,x:b.x,y:b.y,out:b.out,roll:visualRoll.get(b.n)})),cue:stick?{x:stick.x,y:stick.y,angle:stick.angle,pull:stick.pull,style:stick.style||cueStyle,tip:stick.tip||chalkStyle}:null,actor:stick?{house:!!turn,showBody:!!body}:null,drops,rack,ambientTick:live?Math.floor(now/200):0};
 const modelReady=!!(!isPhoto()&&modelCanvas&&window.Pool3D?.draw(modelCanvas,orbitCamera,canvas.clientWidth,canvas.clientHeight,viewX,viewY,viewZoom,scene3D));
 if(modelCanvas)modelCanvas.style.visibility=modelReady?'visible':'hidden';
 C.save();C.translate(viewX,viewY);C.scale(viewZoom,viewZoom);
 if((camera.name==='photo'||camera.name==='wide-photo')){
  if(hallPhoto.complete&&hallPhoto.naturalWidth)C.drawImage(hallPhoto,photoX,photoY,PHOTO_W*photoScale,PHOTO_H*photoScale);
  else{C.fillStyle='#150e09';C.fillRect(0,0,canvas.clientWidth,canvas.clientHeight);}
 }else if(!modelReady)paintFurniture();
 if(!modelReady&&!isPhoto()&&camera.name!=='classic'&&cameraBasis().c>0&&cameraBasis().z>.05){
  const out=balls.filter(b=>b.out&&b.n).slice(-8);
  for(let i=0;i<out.length;i++){const [x,y]=pt(W/2-54+i*15,H+35,-28),r=6*scale;
   const g=C.createRadialGradient(x-r*.3,y-r*.3,0,x,y,r);g.addColorStop(0,'#fdf4c4');g.addColorStop(.37,out[i].n>8?'#ded0a7':colors[out[i].n]);g.addColorStop(1,'#150f09');dot(x,y,r,g)}
 }
 if(!turn&&target(0)===8&&calledPocket>=0)markGuidePocket(holes[calledPocket],'#48e9bb');
 poly([[0,H*3/4],[W,H*3/4]],'#ffffff35',1);dot(...pt(W/2,H/4),2*scale,'#ffffff55');
 if(live&&!shot&&!ended&&!placing){
  const dx=Math.cos(angle),dy=Math.sin(angle),rear=Math.min(dx>0?white.x/Math.max(.001,dx):(W-white.x)/Math.max(.001,-dx),dy>0?white.y/Math.max(.001,dy):(H-white.y)/Math.max(.001,-dy)),slope=Math.min(.85,Math.max(.035,9.6/Math.max(11,rear-8)));const point=d=>[white.x+d*dx,white.y+d*dy,R+Math.max(0,-d-8)*slope];
  if(!turn){
   const {cue,object}=predictGuide(),e=cue.end;
  const read=$('geometry-read');if(read){const banks=cue.segments.filter(s=>s.kind==='rail').length+(object?.segments.filter(s=>s.kind==='rail').length||0);const rake=e?.hit?Math.abs(Math.atan2(e.vx*(e.hit.y-e.y)-e.vy*(e.hit.x-e.x),e.vx*(e.hit.x-e.x)+e.vy*(e.hit.y-e.y)))*180/pi:0;read.textContent=(e?.hit?'Cut '+Math.round(rake)+'° · ':'')+(banks?banks+' cushion'+(banks===1?'':'s'):'Direct line')+' · '+$('power').value+'% power';const firstBank=[...cue.segments,...(object?.segments||[])].find(s=>s.kind==='rail');if(firstBank){const d=bankDiamond(firstBank);read.textContent+=' · '+d.rail+' rail '+d.diamond+' diamonds · '+d.angle+'° to normal';}}
   // White dots show the cue ball including cushion banks; gold dots show
   // the projected object-ball route after the first contact.
   drawTrajectory(cue,'#ffffeacc',1.45);
   if(e){const hit=e.hit,r=R*visibleBallScale(e.x,e.y);dot(...pt(e.x,e.y,R),r,hit&&!legal(hit.n,target(0))?'#fd534790':'#fff8cf55')}
   drawTrajectory(object,'#ffe18a',1.9);drawBankMarkers(cue,'#fff8df');drawBankMarkers(object,'#ffe18a');
   if(e?.kind==='pocket')markGuidePocket(e.pocket,'#ff7c73');
   if(object?.end?.kind==='pocket')markGuidePocket(object.end.pocket,'#ffe18a');

  }
  const k=-15-pull;
  if(!modelReady){poly([point(k),point(k-340)],'#211008',8);poly([point(k),point(k-165)],'#e2b980',5);
  poly([point(k-8),point(k-164)],'#ffdfac',1.1);
  poly([point(k-2),point(k-10)],'#f6e5b9',5.5);
  poly([point(k),point(k-3)],chalk<25?'#716057':chalkChoices[chalkStyle].color,5.5);poly([point(k-168),point(k-300)],cueChoices[cueStyle].butt,6);if(cueStyle==='ebony')poly([point(k-175),point(k-180)],'#dfb45b',7);}
  if(chalkingUntil>performance.now()&&!turn){const pp=point(k),[cx,cy]=pt(...pp),size=12*scale,rot=Math.sin((chalkingUntil-performance.now())*.035)*.7;C.save();C.translate(cx,cy);C.rotate(rot);C.fillStyle=chalkChoices[chalkStyle].color;C.fillRect(-size/2,-size/2,size,size);C.strokeStyle='#aac0e4';C.lineWidth=1;C.strokeRect(-size/2,-size/2,size,size);C.fillStyle='#84a5ce';C.fillRect(-size/2,-size/2,size,2);C.restore()}

 }
 if(powderingUntil>performance.now()&&!turn&&!shot&&!placing){const t=(powderingUntil-performance.now())/1400;const [x,y]=pt(white.x-Math.cos(angle)*32,white.y-Math.sin(angle)*32,R+5);C.save();for(let i=0;i<10;i++){const a=i*2.3999632,rad=(1-t)*12+i*.6;C.globalAlpha=t*.4;dot(x+Math.cos(a)*rad,y+Math.sin(a)*rad,1+t*.6,'#fff4db');}C.restore();}
 if((shot||turn||ended||!live||walking)&&$('geometry-read'))$('geometry-read').textContent='';
 if(!modelReady)drawTriangle();
 for(const b of [...balls].sort((a,b)=>pt(a.x,a.y)[1]-pt(b.x,b.y)[1])){
  if(b.out)continue;
  let [x,y]=pt(b.x,b.y,R),r=R*visibleBallScale(b.x,b.y);
  if(!modelReady){const [sx,sy]=pt(b.x,b.y);const q=cameraBasis();C.beginPath();C.ellipse(sx+1,sy+1,r*1.03,Math.max(.1,r*.67*((camera.name==='photo'||camera.name==='wide-photo')?.42:q.h)),0,0,2*pi);C.fillStyle='#0006';C.fill();}
  C.save();C.translate(x,y);
  // Use the depth-buffered, lit sphere itself when WebGL is available.
  // Only the small numeral decal is painted on top, not an opaque 2D ball.
  if(modelReady){if(b.n){const badge=Math.max(1.1,r*.39);dot(0,0,badge,'#fff7df');C.fillStyle='#15100c';C.font='bold '+Math.max(2.5,r*.66)+'px Arial';C.textAlign='center';C.textBaseline='middle';C.fillText(b.n,0,0.25);}C.restore();continue;}
  dot(0,0,r,b.n>8?'#fff8dd':colors[b.n]);C.clip();
  if(b.n>8){C.fillStyle=colors[b.n-8];C.fillRect(-r,-r*.66,r*2,r*1.32)}
  if(b.n){dot(0,0,r*.57,'#fff9e6');C.fillStyle='#15100c';C.font='bold '+r*.86+'px Arial';C.textAlign='center';C.textBaseline='middle';C.fillText(b.n,0,.5)}
  const g=C.createRadialGradient(-r*.37,-r*.4,0,0,0,r);
  g.addColorStop(0,'#fffffff0');g.addColorStop(.27,'#ffffff48');g.addColorStop(.48,'#ffffff00');g.addColorStop(.82,'#0002');g.addColorStop(1,'#000a');dot(0,0,r,g);
  // Hard overhead lamp reflected in the lacquered phenolic surface.
  C.save();C.rotate(-.45);C.beginPath();C.ellipse(-r*.31,-r*.61,r*.32,r*.11,0,0,2*pi);C.fillStyle='#fff5dbe6';C.fill();C.restore();
  C.restore()
 }
 C.restore();
}
let last=0,acc=0;
function loop(now){
 if(shot){acc+=Math.min(.05,(now-last)/1000);while(acc>=1/240&&shot){step(1/240);acc-=1/240}}else acc=0;
 last=now;draw();requestAnimationFrame(loop)
}
function update(){
 $('you').textContent='You · '+label(0);$('him').textContent='House · '+label(1);$('you').classList.toggle('turn-active',live&&!turn);$('him').classList.toggle('turn-active',live&&!!turn);$('status').dataset.turn=!live?'entry':placing?'place':shot?'moving':turn?'house':'player';$('power-label').textContent='Power '+$('power').value+'%';
 $('play').hidden=!live;$('entry').hidden=live;
 for(const e of document.querySelectorAll('#play button,input'))e.disabled=!!(turn||shot||placing);$('zoom-pool').disabled=false;zoomLabel();
 $('call-pocket').hidden=!(live&&!turn&&target(0)===8&&!shot);$('call-pocket').value=String(calledPocket);
 $('chalk-cue').textContent=chalk<35?'Chalk needed':'Chalk '+Math.round(chalk)+'%';$('chalk-cue').classList.toggle('chalk-low',chalk<35);
 $('gear-open').disabled=!!(live&&(turn||shot||placing));$('chalk-cue').disabled=!!(live&&(turn||shot||placing));$('spin-open').disabled=!!(!live||turn||shot||placing);$('chalk-nudge').hidden=!(live&&!turn&&!shot&&!placing&&chalk<35);gearRead();
 $('spin-open').textContent='Spin: '+spinLabels[spinX+','+spinY];
 $('spin-quick').disabled=$('spin-open').disabled;
 $('spin-quick-label').textContent=spinX||spinY?spinLabels[spinX+','+spinY]:'Spin';
 $('spin-quick').setAttribute('aria-label','Choose cue-ball spin: '+spinLabels[spinX+','+spinY]);
 $('spin-mini-dot').parentElement.style.setProperty('--tip-x',(50+spinX*25)+'%');
 $('spin-mini-dot').parentElement.style.setProperty('--tip-y',(50-spinY*25)+'%');
 $('spin-help').textContent=spinLabels[spinX+','+spinY]+': '+(spinY>0?'follows forward after contact. ':spinY<0?'draws back after contact. ':'')+(spinX?'changes the cushion rebound. ':'')+(!spinX&&!spinY?'normal shot. ':'')+'Resets after each shot.';
 document.querySelectorAll('[data-spin]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.spin===spinX+','+spinY)));
 $('shoot').textContent=shot?(!shot.struck?'Cue stroke…':'Balls moving…'):turn?'House shooting…':placing?'Place cue ball':(round?'Shoot':'Break')+' · '+$('power').value+'%';
 $('status').textContent=!live&&!ended&&!walking?'Tap Rack up to begin. Choose your practice difficulty or walk around first.':walking?'Drag to walk around. Pinch or tap felt to zoom. Tap white ball or Aim at ball to shoot.':live&&!turn&&!shot&&target(0)===8&&calledPocket<0?'Tap a pocket or choose one for the black eight.':shot?(!shot.struck?'Cue sliding into contact…':'Balls moving…'):turn?'House turn · The Comedian aims and shoots automatically.':placing?'Ball in hand · tap an empty spot for the cue ball.':!round?'Your break · pull back from white or tap Break.':'Your turn · Tap the ball to aim, adjust power, then Shoot.';
}
function finish(winner,reason){
 stopRoomTone();live=false;ended=true;update();
 $('start').textContent=run?'Back to run':'Play again';$('level').hidden=!!run;
 const paid=!run||run.settle(winner===0);
 $('status').textContent=(winner?'You lost':'You won')+' · '+reason+(stake?' · '+(winner?'−':'+')+'$'+stake:'');
 say(winner?'That’s why I always let you break.':'You sure you’re new around here?');
 if(!paid){$('status').textContent='Could not save winnings. Retry before leaving.';$('start').textContent='Retry save';$('start').onclick=()=>finish(winner,reason)}
 else if(run){$('start').textContent='Back to run';$('start').onclick=()=>run.close();}
}
function aim(e){
 const [x,y]=world(e,R),dx=x-white.x,dy=y-white.y;
 if(drag.back){
  pull=clamp(dist(dx,dy),0,105);if(pull>5)angle=Math.atan2(-dy,-dx)
 }else angle=Math.atan2(dy,dx)
}
canvas.onpointerdown=e=>{
 const pos=pointerPos(e);pointers.set(e.pointerId,pos);canvas.setPointerCapture?.(e.pointerId);
 if(pointers.size>=2){beginPinch();return}
 if(walking){
  if(pinchConsumed)return;
  const box=canvas.getBoundingClientRect(),w=canvas.clientWidth,h=canvas.clientHeight;
  const focus=walkFocus&&viewZoom>1?walkFocus:world({clientX:box.left+w/2,clientY:box.top+h/2},0);
  orbitDrag={id:e.pointerId,x:pos.x,y:pos.y,yaw:camera.yaw,elev:camera.elevation,focus,zoom:viewZoom,moved:false};return;
 }
 if(!live||turn||shot||drag||pinchConsumed)return;
 if(!placing&&target(0)===8){
  const p=pointerPos(e),i=holes.findIndex(([x,y])=>{const [a,b]=pt(x,y,8);return dist(p.x-(a*viewZoom+viewX),p.y-(b*viewZoom+viewY))<Math.max(14,23*scale*viewZoom)});
  if(i>=0){calledPocket=i;update();return}
 }
 const [x,y]=world(e,placing?0:R);
 drag={id:e.pointerId,back:!placing&&dist(x-white.x,y-white.y)<Math.max(R*2.5,18),place:placing,angleBefore:angle};
 if(!drag.place)aim(e);
};
canvas.onpointermove=e=>{
 if(pointers.has(e.pointerId))pointers.set(e.pointerId,pointerPos(e));
 if(pinchConsumed){movePinch();return}
 if(orbitDrag?.id===e.pointerId){
  const p=pointerPos(e),d=orbitDrag;
  if(dist(p.x-d.x,p.y-d.y)>5)d.moved=true;
  if(!d.moved)return;
  camera.name='walk';const sensitivity=1/Math.sqrt(Math.max(1,d.zoom));camera.yaw=(((d.yaw-(p.x-d.x)*.85*sensitivity+180)%360+360)%360)-180;camera.elevation=clamp(d.elev+(p.y-d.y)*.24*sensitivity,15,90);
  setupOrbit(canvas.clientWidth,canvas.clientHeight);
  if(d.zoom>1&&d.focus.every(Number.isFinite)){const [x,y]=pt(d.focus[0],d.focus[1],0);zoomTo(d.zoom,canvas.clientWidth/2,canvas.clientHeight/2,x,y);}
  else{walkFocus=null;viewZoom=1;viewX=viewY=0;zoomLabel();}
  cameraLabel();return;
 }
 if(drag?.id===e.pointerId&&!drag.place)aim(e);
};
canvas.onpointerup=e=>{
 pointers.delete(e.pointerId);
 if(pinchConsumed){if(pointers.size===0){if(walking&&viewZoom>1){const box=canvas.getBoundingClientRect(),f=world({clientX:box.left+canvas.clientWidth/2,clientY:box.top+canvas.clientHeight/2},0);if(f.every(Number.isFinite))walkFocus=f;}pinchConsumed=false;pinch=null;orbitDrag=null;}else if(pointers.size<2)pinch=null;return}
 if(orbitDrag?.id===e.pointerId){
  const d=orbitDrag;orbitDrag=null;
  if(!d.moved){
   const p=pointerPos(e);if(live&&!turn&&!shot&&!placing){const [cx,cy]=pt(white.x,white.y,R);if(dist(p.x-(cx*viewZoom+viewX),p.y-(cy*viewZoom+viewY))<Math.max(16,visibleBallScale(white.x,white.y)*R*1.8*viewZoom)){walking=false;manualView=false;cameraLabel();update();focusTightShot(true);return}}const i=holes.findIndex(([x,y])=>{const [a,b]=pt(x,y,0);return dist(p.x-(a*viewZoom+viewX),p.y-(b*viewZoom+viewY))<Math.max(22,20*scale*viewZoom)});
   if(i>=0){walkFocus=holes[i].slice();const [x,y]=pt(...holes[i]);zoomTo(Math.max(2.2,viewZoom),canvas.clientWidth/2,canvas.clientHeight/2,x,y);manualView=true;}
   else{const focus=world(e,0);if(focus.every(Number.isFinite)&&focus[0]>=0&&focus[0]<=W&&focus[1]>=0&&focus[1]<=H){
     walkFocus=focus;const [x,y]=pt(...focus);zoomTo(Math.max(2.2,viewZoom),canvas.clientWidth/2,canvas.clientHeight/2,x,y);manualView=true;
   }}
  }
  return;
 }
 if(drag?.id!==e.pointerId)return;
 if(drag.place){const [x,y]=world(e);drag=null;if(free(x,y,white)){spot(white,x,y);placing=false;angle=bestShot().a;update()}return}
 aim(e);const fire=drag.back&&pull>12;drag=null;if(fire)launch(angle,130+pull*10);else{manualView=false;focusTightShot(true);}pull=0
};
canvas.onpointercancel=e=>{if(orbitDrag?.id===e.pointerId)orbitDrag=null;pointers.delete(e.pointerId);drag=null;pull=0;if(!pointers.size){pinch=null;pinchConsumed=false}};
function manualZoom(z){
 autoZoomActive=false;manualView=true;
 if(walking||!live){const w=canvas.clientWidth,h=canvas.clientHeight,box=canvas.getBoundingClientRect();
  if(z===1){walkFocus=null;zoomTo(1,w/2,h/2,w/2,h/2);return;}
  const focus=walking&&walkFocus?walkFocus:!live?[W/2,H/2]:world({clientX:box.left+w/2,clientY:box.top+h/2},0);
  const safe=focus.every(Number.isFinite)?focus:[W/2,H/2];if(walking)walkFocus=safe;
  const [x,y]=pt(safe[0],safe[1],0);zoomTo(z,w/2,h/2,x,y);
 }else if(viewZoom>1){const w=canvas.clientWidth,h=canvas.clientHeight;zoomTo(z,w/2,h/2,(w/2-viewX)/viewZoom,(h/2-viewY)/viewZoom);}
 else centerZoom(z);
}
$('zoom-pool').onclick=()=>manualZoom(viewZoom<1.2?1.5:viewZoom<1.8?2:1);
$('zoom-quick').onclick=()=>manualZoom(viewZoom<1.2?1.5:viewZoom<1.8?2:viewZoom<2.8?3:viewZoom<3.8?4:1);
$('walk-table').onclick=()=>{walking=!walking;manualView=true;autoZoomActive=false;orbitDrag=null;pointers.clear();pinch=null;pinchConsumed=false;if(walking&&(isPhoto()||camera.name==='play'))changeCamera('walk',STANDING_YAW,STANDING_ELEV);else if(walking){camera.name='walk';setupOrbit(canvas.clientWidth,canvas.clientHeight);zoomLabel()}cameraLabel();update();if(!walking){manualView=false;focusTightShot(true);}};
$('full-table').onclick=()=>{walking=false;walkFocus=null;orbitDrag=null;autoZoomActive=false;manualView=true;changeCamera('walk',STANDING_YAW,STANDING_ELEV);update()};
$('play-view')?.addEventListener('click',()=>{walking=false;walkFocus=null;orbitDrag=null;autoZoomActive=false;manualView=false;cameraPreset('play');update();focusTightShot(true);});
$('close-shot').onclick=()=>{walking=false;orbitDrag=null;autoZoomActive=false;manualView=true;cameraPreset('cue');update()};
function closeTools(){const dialog=$('tools-picker');if(dialog?.open||dialog?.hasAttribute('open'))dialog.close();}
 $('table-tools').onclick=()=>{$('tools-picker').showModal()};$('tools-close').onclick=closeTools;
 for(const id of ['full-table','close-shot','zoom-pool','camera-open','gear-open','chalk-cue','spin-open'])$(id).addEventListener('click',closeTools,{capture:true});
 $('camera-open').onclick=()=>{$('camera-picker').showModal();cameraLabel()};
$('camera-close').onclick=()=>$('camera-picker').close();
document.querySelectorAll('[data-camera]').forEach(b=>b.onclick=()=>{const keepWalking=walking&&!['photo','wide-photo','play','cue'].includes(b.dataset.camera);autoZoomActive=false;manualView=true;cameraPreset(b.dataset.camera);if(keepWalking){walking=true;walkFocus=null;cameraLabel();update();}$('camera-picker').close()});
$('camera-yaw').oninput=()=>changeCamera('custom',Number($('camera-yaw').value),Number($('camera-tilt').value));
$('camera-tilt').oninput=()=>changeCamera('custom',Number($('camera-yaw').value),Number($('camera-tilt').value));
let aimZoomTimer;function nudgeAim(direction){angle+=direction*(viewZoom>1.4?.0025:.008);clearTimeout(aimZoomTimer);aimZoomTimer=setTimeout(()=>{manualView=false;focusTightShot(true)},130)}$('left').onclick=()=>nudgeAim(-1);$('right').onclick=()=>nudgeAim(1);
$('call-pocket').onchange=()=>{calledPocket=Number($('call-pocket').value);update();manualView=false;focusTightShot(true)};
function gearAllowed(){return !live||(!turn&&!shot&&!placing);}
function gearRead(message){
 document.querySelectorAll('[data-cue]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.cue===cueStyle)));
 document.querySelectorAll('[data-chalk]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.chalk===chalkStyle)));
 $('powder-hand').textContent=powderShots?'Hand powder · fresh ('+powderShots+' shots)':'Apply hand powder';
 if(message)$('gear-message').textContent=message;
}
function chalkCue(){if(!gearAllowed())return;chalk=100;chalkingUntil=performance.now()+700;playPoolImpact("chalk",.12);update();gearRead('Tip freshly chalked. Ready for English.');}
$('chalk-cue').onclick=chalkCue;$('chalk-nudge').onclick=chalkCue;
$('gear-open').onclick=()=>{if(gearAllowed()){gearRead();$('gear-picker').showModal();}};
$('gear-close').onclick=()=>$('gear-picker').close();
$('gear-chalk').onclick=chalkCue;
document.querySelectorAll('[data-cue]').forEach(b=>b.onclick=()=>{if(gearAllowed()&&cueChoices[b.dataset.cue]){cueStyle=b.dataset.cue;gearRead(cueChoices[cueStyle].name+' selected. Same fair shot physics.');}});
document.querySelectorAll('[data-chalk]').forEach(b=>b.onclick=()=>{if(gearAllowed()&&chalkChoices[b.dataset.chalk]){chalkStyle=b.dataset.chalk;gearRead('Chalk selected. Tap Chalk cue to apply.');}});
$('powder-hand').onclick=()=>{if(gearAllowed()){powderShots=3;powderingUntil=performance.now()+1400;gearRead('Bridge hand powdered. The powder is for a smooth stroke, not ball spin.');playPoolImpact("chalk",.07);}};

$('power').oninput=update;$('shoot').onclick=()=>{if(walking){walking=false;orbitDrag=null;cameraLabel();}launch(angle,130+Number($('power').value)*10)};
$('spin-open').onclick=$('spin-quick').onclick=()=>{if(live&&!turn&&!shot&&!placing)$('spin-picker').showModal()};
$('spin-close').onclick=()=>$('spin-picker').close();
document.querySelectorAll('[data-spin]').forEach(b=>b.onclick=()=>{
 if(!live||turn||shot||placing)return;
 [spinX,spinY]=b.dataset.spin.split(',').map(Number);update();
 $('spin-help').textContent=spinLabels[spinX+','+spinY]+': '+(spinY>0?'follows forward after contact. ':spinY<0?'draws back after contact. ':'')+(spinX?'changes the cushion rebound. ':'')+(!spinX&&!spinY?'normal shot. ':'')+'Resets after each shot.';
});
$('sound').onclick=()=>{$('sound').textContent=(sound=!sound)?'Sound on':'Muted';if(roomToneGain)roomToneGain.gain.value=sound?.075:0};
function info(title,content,leave){
 const d=document.querySelector('dialog');$('title').textContent=title;$('copy').innerHTML=content;
 $('ok').textContent=leave?'Forfeit':'Got it';$('cancel').hidden=!leave;
 $('ok').onclick=()=>{d.close();if(leave){stopRoomTone();run.close()}};$('cancel').onclick=()=>d.close();d.showModal()
}
$('rules').onclick=()=>info('House rules','<p>Tap to aim. Fine tune with arrows. Set power and tap Shoot, or touch the white ball, drag backward along the cue and release. The stick slides back and then contacts the cue ball before motion begins. Tap Play view for a larger view of all six pockets and the felt. Full table shows the entire cabinet. Close shot brings the cue and target into view. Tap Walk around and drag to orbit; pinch and pan while walking or tap any part of the felt or a pocket to zoom. Dragging at high zoom rotates more precisely around your selected spot. Choose Angles for all four corners, both rails, both ends, overhead, or cue-level perspectives. Tap Aim at ball when you are ready. Rotate and change elevation without moving any balls. The camera automatically frames the cue ball, target and first cushion contact after aiming, after every turn and on rack-up. It returns to the complete felt for ball motion, without altering the shot. Manual close views also pull back on release so you can follow every moving ball. Manual zoom is for inspecting the shot. Pinch to zoom and move the table with two fingers in every view, even before racking up. Tap the visible Zoom button for 1×, 1.5×, 2×, 3× and 4× without changing the current camera angle. Tap Spin to choose where your cue hits the white ball: top follows, bottom draws back, left or right changes the cushion rebound. Spin resets after each shot. The white Spin ball next to Power opens the large cue-ball selector. More options holds the camera angles, zoom, cue rack, chalk and spin. Open Cue rack to select a cue, chalk color or apply hand powder. Cue styles and hand powder do not change the ball physics. Chalk the cue when the chalk level is low to restore full control of off-center shots. White dots estimate the cue ball path; gold dots estimate the struck ball’s route. The circle on a rail marks the predicted cushion contact. Diamond distances are counted from the far end on the long rails, or from the left on the short rails. The angle is measured from a line square to the cushion; spin and speed can change the rebound. A glowing gold pocket is a possible pot, not a guarantee.</p><p>The break leaves the table open. An eight on the break is spotted again unless you scratch. Your first legal pot after the break sets solids or stripes. Keep shooting when you sink your own.</p><p>Hit your group first, then pocket a ball or reach a rail. A foul gives ball in hand. Clear your group before sinking the eight. Call the pocket only for the final black eight. An early eight, wrong called pocket, or scratch while pocketing it loses. Banks and trick shots are legal.</p>');
$('exit').hidden=!run;$('exit').onclick=()=>live?info('Leave the rack?','<p>You lose your game cash stake.</p>',true):run.close();
const levels=run?run.levels:[0,1,2];
levels.forEach((n,i)=>$('level').add(new Option(run?'$'+n.toLocaleString()+' stake':['Low stakes','Mid stakes','High stakes'][i],i)));
if(run){
 const max=Number(run.maxStake)||Math.max(0,...levels);
 $('stakes').textContent='Game cash only';
 $('status').textContent=max>0?'Choose $1 to $'+max.toLocaleString()+' in game cash. Winner takes double. Leaving forfeits the stake.':'You need $1 game cash. Practice free in the arcade.';
 $('start').disabled=max<1;$('custom-stake-wrap').hidden=false;$('custom-stake').max=String(max);
 $('custom-stake').value=String(Math.min(25,max));
 const ix=levels.indexOf(25);if(ix>=0)$('level').value=String(ix);
 $('level').onchange=()=>{$('custom-stake').value=String(levels[Number($('level').value)]||1);};
 $('custom-stake').oninput=()=>{const n=Number($('custom-stake').value),i=levels.indexOf(n);$('level').selectedIndex=i;};
}
$('start').onclick=()=>{
 const selected=Number($('level').value);
 if(run){
  const max=Number(run.maxStake)||Math.max(0,...levels);
  stake=Number($('custom-stake').value);
  if(!Number.isSafeInteger(stake)||stake<1||stake>max){$('status').textContent='Choose a whole-dollar game stake from $1 to $'+max.toLocaleString()+'.';return;}
  tier=stake>=500?2:stake>=100?1:0;
  if(!run.start(stake)){$('status').textContent='Could not start. Check cash and save availability.';return}
 }else{tier=selected;stake=0;}
 try{audio??=new AudioContext();audio.resume();startRoomTone()}catch{}
 rack();cueStroke=null;walking=false;walkFocus=null;orbitDrag=null;autoZoomActive=false;manualView=false;rackLift=performance.now()+700;viewZoom=1;viewX=viewY=0;live=true;cameraPreset('play');zoomLabel();cameraLabel();$('stakes').textContent=stake?'Pot $'+stake*2:'Practice';say('I’ve got a good feeling about your chances.');update();focusTightShot(true)
};
rack();resize();if(location.pathname.endsWith("/pool-practice-direct.html"))cameraPreset("play");cameraLabel();requestAnimationFrame(loop);
