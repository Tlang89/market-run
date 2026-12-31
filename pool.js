'use strict';
const $=id=>document.getElementById(id),canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d');
const run=new URLSearchParams(location.search).has('run')&&parent!==window?parent.poolRoom:null;
// 9-foot table: 100:50 playing surface, 2.25-inch balls. World units are 7.2 per inch.
const W=360,H=720,R=8.1,D=2*R,holes=[[0,0],[W,0],[0,H/2],[W,H/2],[0,H],[W,H]];
const pocketRadius=y=>y===H/2?18.2:16.5; // visual/capture approximations of 5 and 4.5 inch mouths
const colors=['#fff9e6','#f9b91c','#1665bc','#cf3023','#6b3996','#f17319','#168956','#8a2028','#121114'];
let balls,white,turn,groups,shot,angle,pull=0,round=0,live=false,stake=0,tier=0,botTurns=0,placing=false,drag=null,ended=false;
let sound=true,audio,lastSound=0,spinX=0,spinY=0;
const spinLabels={'-1,1':'Top left','0,1':'Top','1,1':'Top right','-1,0':'Left','0,0':'Center','1,0':'Right','-1,-1':'Bottom left','0,-1':'Bottom','1,-1':'Bottom right'};
const dist=Math.hypot,clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const group=n=>n===8?8:n<8?1:2;
const left=g=>balls.filter(b=>b.n&&!b.out&&group(b.n)===g);
const target=i=>!groups[i]?0:left(groups[i]).length?groups[i]:8;
const legal=(n,t)=>n&&(t?group(n)===t:n!==8);
const label=i=>['Open','Solids','Stripes'][groups[i]]+(groups[i]?' · '+(target(i)===8?'8 ball':left(groups[i]).length):'');
const say=s=>$('quote').textContent='“'+s+'”';
function fx(freq,gain,duration){
 if(!sound||!audio)return;
 const t=audio.currentTime;if(freq>300&&t-lastSound<.028)return;lastSound=t;
 for(const k of [1,1.72]){
 const o=audio.createOscillator(),a=audio.createGain();o.frequency.value=freq*k;o.frequency.exponentialRampToValueAtTime(freq*k*.65,t+duration);
 a.gain.value=gain/k;a.gain.exponentialRampToValueAtTime(.0001,t+duration);o.connect(a).connect(audio.destination);o.start();o.stop(t+duration)}
}
function rack(){
 balls=[];function add(n,x,y){balls.push({n,x,y,vx:0,vy:0,out:false})}
 add(0,W/2,H*3/4);white=balls[0];
 const order=[1,10,3,4,8,13,12,7,15,2,6,11,5,14,9];
 for(let row=0;row<5;row++)for(let j=0;j<=row;j++)add(order.shift(),W/2+(j-row/2)*(D+.14),H/4-row*(D+.14)*Math.sqrt(3)/2);
 turn=0;groups=[0,0];round=botTurns=0;shot=null;angle=-Math.PI/2;placing=false;ended=false;spinX=spinY=0;
}
function launch(a,p){
 if(!live||shot||placing||!Number.isFinite(a)||!Number.isFinite(p))return;
 p=clamp(p,0,1180);if(p<1)return;
 const magnitude=Math.max(1,Math.hypot(spinX,spinY));
 shot={first:0,rail:false,sunk:[],target:target(turn),break:round++===0,side:turn?0:spinX/magnitude,draw:turn?0:spinY/magnitude,aimX:Math.cos(a),aimY:Math.sin(a)};
 white.vx=Math.cos(a)*p;white.vy=Math.sin(a)*p;pull=0;fx(370,.18,.06);update();
}
function step(dt){
 let moving=false;
 // Spin dissipates on the felt; only the cue ball receives an English effect.
 // No added motion in an ordinary center-ball shot.
 shot.side*=Math.exp(-.52*dt);shot.draw*=Math.exp(-.68*dt);
 for(const b of balls){
  if(b.out)continue;
  b.x+=b.vx*dt;b.y+=b.vy*dt;
  if(holes.some(([x,y])=>dist(b.x-x,b.y-y)<pocketRadius(y))){
   b.out=true;b.vx=b.vy=0;shot.sunk.push(b.n);fx(115,.22,.19);continue
  }
  for(const [key,v,max] of [['x','vx',W],['y','vy',H]]){
   if(b[key]<R||b[key]>max-R){
    b[key]=clamp(b[key],R,max-R);
    if((b[key]===R)===(b[v]<0)&&b[v]){
      const impact=Math.abs(b[v]),normal=b[key]===R?1:-1;
      b[v]*=-.8;
      if(b===white&&shot.side){
        // Side spin changes the rebound angle on a cushion, not the aim line.
        const other=key==='x'?'vy':'vx',direction=key==='x'?normal:-normal;
        b[other]+=direction*shot.side*impact*.23;shot.side*=.62;
      }
      if(shot.first)shot.rail=true;if(Math.abs(b[v])>60)fx(185,.065,.08)
    }
   }
  }
  let s=dist(b.vx,b.vy),f=s>0?Math.max(0,1-170*dt/s):0;b.vx*=f;b.vy*=f;
  if(f)moving=true;
 }
 for(let i=0;i<balls.length;i++)for(let j=i+1;j<balls.length;j++){
  let a=balls[i],b=balls[j];if(a.out||b.out)continue;
  let x=b.x-a.x,y=b.y-a.y,d=dist(x,y);if(d>=2*R||!d)continue;
  x/=d;y/=d;let overlap=(2*R-d)/2;
  a.x-=x*overlap;a.y-=y*overlap;b.x+=x*overlap;b.y+=y*overlap;
  let impulse=.975*((a.vx-b.vx)*x+(a.vy-b.vy)*y);if(impulse<=0)continue;
  const firstCue=!i&&!shot.first;
  if(firstCue)shot.first=b.n;
  a.vx-=x*impulse;a.vy-=y*impulse;b.vx+=x*impulse;b.vy+=y*impulse;
  if(firstCue&&shot.draw){
    // A top strike follows through; a below-center strike draws the cue
    // ball back after impact. Contact spends the remaining follow/draw spin.
    const thrust=impulse*.45*shot.draw;
    a.vx+=shot.aimX*thrust;a.vy+=shot.aimY*thrust;shot.draw=0;
  }
  if(impulse>25)fx(840+Math.random()*160,Math.min(.13,impulse/2700),.045);
 }
 if(!moving)resolveShot();
}
function free(x,y,skip){
 return x>=R&&x<=W-R&&y>=R&&y<=H-R&&holes.every(([a,b])=>dist(x-a,y-b)>pocketRadius(b)+R*.55)&&balls.every(b=>b===skip||b.out||dist(b.x-x,b.y-y)>D+.1)
}
function spot(b,x,y){
 if(!free(x,y,b))outer:for(let j=40;j<700;j+=23)for(let i=42;i<340;i+=23)if(free(i,j,b)){x=i;y=j;break outer}
 Object.assign(b,{x,y,out:false,vx:0,vy:0})
}
function resolveShot(){
 const s=shot;shot=null;spinX=spinY=0;
 const scratch=s.sunk.includes(0),eight=s.sunk.includes(8);
 const foul=scratch?'Scratch':!s.first?'No contact':!legal(s.first,s.target)?'Wrong ball first':!s.rail&&!s.sunk.length?'No rail':'';
 if(eight&&s.break&&!scratch)spot(balls.find(b=>b.n===8),W/2,H/4);
 else if(eight){finish(s.target===8&&!foul?turn:1-turn,scratch?'Scratch on the eight':s.target!==8?'Early eight':foul||'Eight down');return}
 let made=s.sunk.filter(n=>n&&n!==8);
 if(!foul&&!groups[turn]&&made.length&&!s.break){groups[turn]=group(made[0]);groups[1-turn]=3-groups[turn]}
 const keep=!foul&&made.some(n=>s.break||group(n)===groups[turn]);
 if(!keep)turn=1-turn;
 if(foul){spot(white,180,540);placing=!turn}
 if(turn)botTurns++;
 const lines=turn?['I learned this one waiting for a cab.','That pocket owes me money.','Watch the side pocket. Or don’t.']:['Your shot. I’ll try not to heckle.','Nice leave. For one of us.','The chalk is free. Advice costs extra.'];
 say(foul?foul+'. Ball in hand.':turn&&botTurns===1?'Which end of this thing do I use?':turn&&botTurns===2&&tier?'All right. Warm-up’s over.':lines[round%3]);
 angle=bestShot().a;update();
 if(turn)setTimeout(bot,1050)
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
 pull=50;setTimeout(()=>{if(live&&turn&&!shot)launch(angle,plan.p)},490)
}
const C=ctx,pi=Math.PI;
let scale,ox,oy,viewZoom=1,viewX=0,viewY=0;
let camera={name:'classic',yaw:0,elevation:45};
const cameraNames={classic:'Classic',top:'Overhead',near:'Near end',far:'Far end',left:'Left rail',right:'Right rail',corner:'Corner',cue:'Cue close-up',custom:'Custom'};
const radians=d=>d*Math.PI/180;
function cameraBasis(){const yaw=radians(camera.yaw),elev=radians(camera.elevation);return {c:Math.cos(yaw),s:Math.sin(yaw),h:Math.sin(elev),z:Math.cos(elev)}}
function cameraLabel(){
 $('camera-open').textContent='View: '+cameraNames[camera.name];
 $('camera-yaw').value=String(camera.yaw);$('camera-tilt').value=String(camera.elevation);
 $('yaw-read').textContent=Math.round(camera.yaw)+'°';$('tilt-read').textContent=Math.round(camera.elevation)+'°';
 document.querySelectorAll('[data-camera]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.camera===camera.name)));
}
function changeCamera(name,yaw,elevation,close=false){
 camera={name,yaw:clamp(yaw,-180,180),elevation:clamp(elevation,25,90)};
 resize();cameraLabel();
 if(close){
  const d=Math.min(aimContact().distance,125),p=pt(white.x+Math.cos(angle)*d*.4,white.y+Math.sin(angle)*d*.4,R);
  zoomTo(3,canvas.clientWidth/2,canvas.clientHeight*.55,p[0],p[1]);
 }else if(name==='classic'||name==='top'){centerZoom(1);}
 else{centerZoom(viewZoom);}
}
function cameraPreset(name){
 const presets={classic:[0,45],top:[0,90],near:[0,32],far:[180,32],left:[-90,32],right:[90,32],corner:[45,45]};
 if(name==='cue'){const yaw=Math.atan2(-Math.cos(angle),-Math.sin(angle))*180/Math.PI;changeCamera(name,yaw,31,true);}
 else if(presets[name])changeCamera(name,...presets[name]);
}

let pointers=new Map(),pinch=null,pinchConsumed=false;
function limitView(){
 const w=canvas.clientWidth,h=canvas.clientHeight;
 viewX=clamp(viewX,w*(1-viewZoom),0);viewY=clamp(viewY,h*(1-viewZoom),0);
}
function zoomLabel(){$('zoom-pool').textContent='Zoom '+Number(viewZoom.toFixed(1))+'×';$('zoom-pool').setAttribute('aria-label','Zoom table view, '+Number(viewZoom.toFixed(1))+' times')}
function zoomTo(z,x,y,bx,by){
 viewZoom=clamp(z,1,3.5);viewX=x-bx*viewZoom;viewY=y-by*viewZoom;limitView();zoomLabel();
}
function centerZoom(z){const [x,y]=pt(white.x,white.y,R);zoomTo(z,canvas.clientWidth/2,canvas.clientHeight*.55,x,y)}
function pointerPos(e){const b=canvas.getBoundingClientRect();return {x:e.clientX-b.left,y:e.clientY-b.top}}
function beginPinch(){
 const [a,b]=[...pointers.values()];if(!a||!b)return;
 if(drag){angle=drag.angleBefore;drag=null;pull=0}
 const cx=(a.x+b.x)/2,cy=(a.y+b.y)/2;
 pinch={baseZoom:viewZoom,d:Math.max(1,dist(a.x-b.x,a.y-b.y)),bx:(cx-viewX)/viewZoom,by:(cy-viewY)/viewZoom};
 pinchConsumed=true;
}
function movePinch(){const [a,b]=[...pointers.values()];if(!pinch||!a||!b)return;zoomTo(pinch.baseZoom*dist(a.x-b.x,a.y-b.y)/pinch.d,(a.x+b.x)/2,(a.y+b.y)/2,pinch.bx,pinch.by)}

function pt(x,y,z=0){
 if(camera.name==='classic'){const k=.82+.18*y/H;return [ox+(x-W/2)*scale*k,oy+y*scale*k]}
 const q=cameraBasis(),dx=x-W/2,dy=y-H/2;
 return [ox+(dx*q.c-dy*q.s)*scale,oy+((dx*q.s+dy*q.c)*q.h-z*q.z)*scale]
}
function world(e,z=0){
 const box=canvas.getBoundingClientRect(),sy=(e.clientY-box.top-viewY)/viewZoom,sx=(e.clientX-box.left-viewX)/viewZoom,v=(sy-oy)/Math.max(scale,.001);
 if(camera.name!=='classic'){
  const q=cameraBasis(),u=(sx-ox)/scale,y=(v+z*q.z)/q.h;
  return [W/2+u*q.c+y*q.s,H/2-u*q.s+y*q.c]
 }
 const y=clamp(2*v/(.82+Math.sqrt(Math.max(0,.82**2+.72*v/H))),-R,H+R);
 return [(sx-ox)/scale/(.82+.18*y/H)+W/2,y]
}
function poly(points,color,width=0){
 C.beginPath();points.forEach(([x,y,z=0],i)=>C[i?'lineTo':'moveTo'](...pt(x,y,z)));
 if(width){C.strokeStyle=color;C.lineWidth=width*scale;C.stroke()}else{C.closePath();C.fillStyle=color;C.fill()}
}
function dot(x,y,r,color){C.beginPath();C.arc(x,y,r,0,2*pi);C.fillStyle=color;C.fill()}
function resize(){
 let w=canvas.clientWidth,h=canvas.clientHeight,d=Math.min(2,devicePixelRatio);
 canvas.width=w*d;canvas.height=h*d;C.setTransform(d,0,0,d,0,0);
 if(camera.name==='classic'){scale=Math.max(.001,Math.min(w/442,h/814));ox=w/2;oy=(h-H*scale)/2}
 else{const q=cameraBasis(),cw=Math.abs(q.c)*(W+64)+Math.abs(q.s)*(H+64),ch=(Math.abs(q.s)*(W+64)+Math.abs(q.c)*(H+64))*q.h+208*q.z;scale=Math.max(.001,Math.min(w/(cw+30),h/(ch+30)));ox=w/2;oy=h/2-98*q.z*scale}
 limitView();
}
new ResizeObserver(resize).observe(canvas);
function railDistance(x,y,dx,dy){
 const a=dx>1e-9?(W-R-x)/dx:dx<-1e-9?(R-x)/dx:Infinity;
 const b=dy>1e-9?(H-R-y)/dy:dy<-1e-9?(R-y)/dy:Infinity;
 return Math.max(0,Math.min(a,b));
}
function aimContact(){
 const dx=Math.cos(angle),dy=Math.sin(angle);
 let distance=railDistance(white.x,white.y,dx,dy),hit=null;
 for(const b of balls){
  if(b===white||b.out)continue;
  const x=b.x-white.x,y=b.y-white.y,along=x*dx+y*dy;
  const off=x*x+y*y-along*along;
  if(along<=0||off>D*D)continue;
  const d=Math.max(0,along-Math.sqrt(Math.max(0,D*D-off)));
  if(d<distance){distance=d;hit=b;}
 }
 return {distance,hit};
}
// Art Deco blackened walnut and brushed brass, inspired by the user's
// 1930s table reference. Decorative furniture does not enter the solver.
// Ray geometry for a non-binding guide, using the same ball size, pocket
// capture radius, cloth friction and cushion response as the actual solver.
function rayCircle(x,y,dx,dy,cx,cy,r){
 const a=cx-x,b=cy-y,along=a*dx+b*dy,off=a*a+b*b-along*along;
 if(along<=0||off>r*r)return Infinity;
 return Math.max(0,along-Math.sqrt(Math.max(0,r*r-off)));
}
function traceGuide(x,y,vx,vy,skip,side=0,bounces=2){
 const segments=[];let end=null;
 for(let k=0;k<=bounces;k++){
  const speed=dist(vx,vy);if(speed<1)break;
  const dx=vx/speed,dy=vy/speed,stopping=speed*speed/340;
  const tx=dx>1e-9?(W-R-x)/dx:dx<-1e-9?(R-x)/dx:Infinity;
  const ty=dy>1e-9?(H-R-y)/dy:dy<-1e-9?(R-y)/dy:Infinity;
  const rail=Math.max(0,Math.min(tx,ty));
  let d=Math.min(stopping,rail),kind=stopping<=rail?'stop':'rail',hit=null,pocket=null;
  for(const [px,py] of holes){const t=rayCircle(x,y,dx,dy,px,py,pocketRadius(py));if(t<=d+1e-6){d=t;kind='pocket';pocket=[px,py]}}
  for(const b of balls){if(b.out||skip.includes(b))continue;const t=rayCircle(x,y,dx,dy,b.x,b.y,D);if(t<d-.0001){d=t;kind='ball';hit=b;pocket=null}}
  const X=x+dx*d,Y=y+dy*d,after=Math.sqrt(Math.max(0,speed*speed-340*d));
  segments.push({x,y,X,Y,d,kind,hit,pocket});
  end={kind,x:X,y:Y,hit,pocket,vx:dx*after,vy:dy*after};
  if(kind!=='rail'||after<1||k===bounces)break;
  side*=Math.exp(-.52*(speed-after)/170);
  x=X;y=Y;vx=dx*after;vy=dy*after;
  if(tx<=ty+1e-8){const impact=Math.abs(vx),normal=x<=R+.01?1:-1;vx*=-.8;vy+=normal*side*impact*.23;side*=.62;}
  if(ty<=tx+1e-8){const impact=Math.abs(vy),normal=y<=R+.01?1:-1;vy*=-.8;vx-=normal*side*impact*.23;side*=.62;}
 }
 return {segments,end};
}
function predictGuide(){
 const speed=clamp(130+(pull>12?pull:Number($('power').value))*10,0,1180),side=spinX/Math.max(1,Math.hypot(spinX,spinY));
 const cue=traceGuide(white.x,white.y,Math.cos(angle)*speed,Math.sin(angle)*speed,[white],side,2);
 let object=null;const e=cue.end;
 if(e?.kind==='ball'&&e.hit){
  const b=e.hit,d=dist(b.x-e.x,b.y-e.y)||1,nx=(b.x-e.x)/d,ny=(b.y-e.y)/d;
  const impulse=Math.max(0,.975*(e.vx*nx+e.vy*ny));
  if(impulse>0)object=traceGuide(b.x,b.y,nx*impulse,ny*impulse,[white,b],0,2);
 }
 return {cue,object};
}
function markGuidePocket(pocket,color){
 if(!pocket)return;
 const [x,y]=pocket,[px,py]=pt(x,y),r=(pocketRadius(y)+3)*scale*(camera.name==='classic'?.82+.18*y/H:1);
 C.beginPath();if(camera.name==='classic')C.arc(px,py,r,0,2*pi);else C.ellipse(px,py,r,Math.max(.1,r*cameraBasis().h),0,0,2*pi);
 C.lineWidth=2.3*scale;C.strokeStyle=color;C.stroke();
}
function drawTrajectory(path,color,guideWidth){
 if(!path)return;
 C.setLineDash([4,5]);
 for(const seg of path.segments){if(seg.d>.01)poly([[seg.x,seg.y,R],[seg.X,seg.Y,R]],color,guideWidth)}
 C.setLineDash([]);
}
function drawCabinet(ebony,brass){
 if(camera.name==='classic')return;
 const q=cameraBasis();if(q.z<.02)return;
 function box(cx,cy,topW,bottomW,zt,zb,accent=false){
  const ring=(w,z)=>[[-w,-w],[w,-w],[w,w],[-w,w]].map(([x,y])=>[cx+x,cy+y,z]);
  const a=ring(topW,zt),b=ring(bottomW,zb);
  const sides=a.map((v,i)=>{const j=(i+1)%4;return {v,u:a[j],w:b[j],r:b[i],depth:(pt(...v)[1]+pt(...a[j])[1])/2}}).sort((x,y)=>x.depth-y.depth);
  for(const face of sides){
   const {v,u,w,r}=face;poly([v,u,w,r],accent?brass:ebony);
   if(!accent){
    // Slender Art Deco brass flutes on each visible leg face.
    for(const t of [.24,.5,.76]){
     const lerp=(x,y,n)=>x.map((v,i)=>v+(y[i]-v)*n);
     const hi=lerp(v,u,t),lo=lerp(r,w,t);
     poly([lerp(hi,lo,.09),lerp(hi,lo,.88)],'#b28b43',1.2);
    }
   }
  }
  poly(a,accent?brass:ebony);
 }
 const legs=[[0,0],[W,0],[0,H],[W,H]].map(([x,y])=>({x:x?W-16:16,y:y?H-16:16})).sort((a,b)=>pt(a.x,a.y)[1]-pt(b.x,b.y)[1]);
 for(const {x,y} of legs){box(x,y,23,17,-42,-185);box(x,y,17,17,-185,-198,true)}
 const rim=[[-32,-32],[W+32,-32],[W+32,H+32],[-32,H+32]];
 const sides=rim.map((a,i)=>{const b=rim[(i+1)%4];return {a,b,depth:(pt(...a)[1]+pt(...b)[1])/2}}).sort((a,b)=>a.depth-b.depth);
 for(const {a,b} of sides){
  poly([[...a,-47],[...b,-47],[...b,0],[...a,0]],ebony);
  poly([[...a,-45],[...b,-45]],'#684c25',2.3);
  poly([[...a,-10],[...b,-10]],'#d7b66a',1.7);
  poly([[...a,-37],[...b,-37]],'#96713b',1.1);
  // Thin horizontal grain and metal inlay rather than flat orange rails.
  for(const z of [-17,-22,-29,-33])poly([[...a,z],[...b,z]],'#574b3835',.5);
 }
 // Recessed decorative ball-return opening at the foot end.
 const y=H+32,x=W/2;
 poly([[x-68,y,-18],[x+68,y,-18],[x+68,y,-33],[x-68,y,-33]],'#050505');
 poly([[x-69,y,-18],[x+69,y,-18]],'#b69654',1.1);
 poly([[x-69,y,-33],[x+69,y,-33]],'#86602b',.8);
}
function draw(){
 C.clearRect(0,0,canvas.clientWidth,canvas.clientHeight);
 C.save();C.translate(viewX,viewY);C.scale(viewZoom,viewZoom);
 const ebony=C.createLinearGradient(0,0,canvas.clientWidth,0);
 ['#090a0a','#262523','#0b0d0c','#2e2b26','#080909','#1e1d1b','#050606'].forEach((c,i)=>ebony.addColorStop(i/6,c));
 const brass=C.createLinearGradient(0,0,canvas.clientWidth,canvas.clientHeight);
 ['#8d622c','#d7bb79','#7c5423','#f0cf83','#8a632c'].forEach((c,i)=>brass.addColorStop(i/4,c));
 const fy=camera.name==='classic'?oy+scale*300:oy;const felt=C.createRadialGradient(ox,fy,10,ox,fy,470*scale);
 felt.addColorStop(0,'#19773b');felt.addColorStop(.55,'#106231');felt.addColorStop(1,'#073c1f');
 drawCabinet(ebony,brass);
 for(const [k,c] of [[32,'#080909'],[30,brass],[27,ebony],[12,'#0d1e13'],[9,'#11592d'],[1,'#377c45'],[0,felt]])
 poly([[-k,-k],[W+k,-k],[W+k,H+k],[-k,H+k]],c);
 // Engraved lines in the black wood and slim gold running edge.
 for(const k of [16,20,24]){
  const c=k===16?'#95714055':'#a29a7e22';
  poly([[-k,-k],[W+k,-k],[W+k,H+k],[-k,H+k],[-k,-k]],c,k===16?.75:.45);
 }
 for(let i=1;i<8;i++)if(i!==4)for(const x of [-19,W+19])dot(...pt(x,i*90),2*scale,'#e7c77b');
 for(let i=1;i<4;i++)for(const y of [-19,H+19])dot(...pt(90*i,y),2*scale,'#e7c77b');
 for(const [x,y] of holes){
  const q=cameraBasis(),r=pocketRadius(y)*scale*(camera.name==='classic'?.82+.18*y/H:1),[px,py]=pt(x,y);
  if(camera.name==='classic'){dot(px,py,r+2*scale,'#a4813d');dot(px,py,r,'#080705')}
  else{for(const [rr,color] of [[r+2*scale,'#a4813d'],[r,'#080705']]){C.beginPath();C.ellipse(px,py,rr,Math.max(.1,rr*q.h),0,0,2*pi);C.fillStyle=color;C.fill()}}
 }
 poly([[0,H*3/4],[W,H*3/4]],'#ffffff24',1);dot(...pt(W/2,H/4),2*scale,'#ffffff55');
 if(!shot&&!ended&&!placing){
  const point=d=>[white.x+d*Math.cos(angle),white.y+d*Math.sin(angle),R];
  if(!turn){
   const {cue,object}=predictGuide(),e=cue.end;
   // White dots show the cue ball including cushion banks; gold dots show
   // the projected object-ball route after the first contact.
   drawTrajectory(cue,'#ffffeacc',1.45);
   if(e){const hit=e.hit,r=R*scale*(camera.name==='classic'?.82+.18*e.y/H:1);dot(...pt(e.x,e.y,R),r,hit&&!legal(hit.n,target(0))?'#fd534790':'#fff8cf55')}
   drawTrajectory(object,'#ffe18a',1.9);
   if(e?.kind==='pocket')markGuidePocket(e.pocket,'#ff7c73');
   if(object?.end?.kind==='pocket')markGuidePocket(object.end.pocket,'#ffe18a');

  }
  const k=-15-pull;
  poly([point(k),point(k-340)],'#2b140a',8);poly([point(k),point(k-165)],'#ebcc94',5);
  poly([point(k),point(k-5)],'#6cabc9',5);poly([point(k-168),point(k-300)],'#a54d24',6);
 }
 for(const b of [...balls].sort((a,b)=>pt(a.x,a.y)[1]-pt(b.x,b.y)[1])){
  if(b.out)continue;
  let [x,y]=pt(b.x,b.y,R),r=R*scale*(camera.name==='classic'?.82+.18*b.y/H:1);
  if(camera.name!=='classic'){const [sx,sy]=pt(b.x,b.y);const q=cameraBasis();C.beginPath();C.ellipse(sx+1,sy+1,r*1.03,Math.max(.1,r*.67*q.h),0,0,2*pi);C.fillStyle='#0006';C.fill();}
  C.save();C.translate(x,y);
  if(camera.name==='classic')dot(1,r*.28,r*1.06,'#0007');
  dot(0,0,r,b.n>8?'#fff8dd':colors[b.n]);C.clip();
  if(b.n>8){C.fillStyle=colors[b.n-8];C.fillRect(-r,-r*.66,r*2,r*1.32)}
  if(b.n){dot(0,0,r*.57,'#fff9e6');C.fillStyle='#15100c';C.font='bold '+r*.86+'px Arial';C.textAlign='center';C.textBaseline='middle';C.fillText(b.n,0,.5)}
  const g=C.createRadialGradient(-r*.37,-r*.4,0,0,0,r);
  g.addColorStop(0,'#ffffffc9');g.addColorStop(.42,'#ffffff00');g.addColorStop(1,'#0007');dot(0,0,r,g);C.restore()
 }
 C.restore();
}
let last=0,acc=0;
function loop(now){
 if(shot){acc+=Math.min(.05,(now-last)/1000);while(acc>=1/240&&shot){step(1/240);acc-=1/240}}else acc=0;
 last=now;draw();requestAnimationFrame(loop)
}
function update(){
 $('you').textContent='You · '+label(0);$('him').textContent='House · '+label(1);
 $('play').hidden=!live;$('entry').hidden=live;
 for(const e of document.querySelectorAll('#play button,input'))e.disabled=!!(turn||shot||placing);$('zoom-pool').disabled=!live;zoomLabel();
 $('spin-open').textContent='Spin: '+spinLabels[spinX+','+spinY];
 document.querySelectorAll('[data-spin]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.spin===spinX+','+spinY)));
 $('shoot').textContent=(round?'Shoot':'Break')+' · '+$('power').value+'%';
 $('status').textContent=shot?'Balls moving…':turn?'The Comedian is lining up.':placing?'Ball in hand · tap an empty spot for the cue ball.':!round?'Your break · pull back from white or tap Break.':'Your shot · White dots: cue · Gold dots: possible object-ball path.';
}
function finish(winner,reason){
 live=false;ended=true;update();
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
 if(!live)return;
 pointers.set(e.pointerId,pointerPos(e));canvas.setPointerCapture?.(e.pointerId);
 if(pointers.size>=2){beginPinch();return}
 if(turn||shot||drag||pinchConsumed)return;
 const [x,y]=world(e,placing?0:R);
 drag={id:e.pointerId,back:!placing&&dist(x-white.x,y-white.y)<Math.max(R*2.5,18),place:placing,angleBefore:angle};
 if(!drag.place)aim(e);
};
canvas.onpointermove=e=>{
 if(pointers.has(e.pointerId))pointers.set(e.pointerId,pointerPos(e));
 if(pinchConsumed){movePinch();return}
 if(drag?.id===e.pointerId&&!drag.place)aim(e);
};
canvas.onpointerup=e=>{
 pointers.delete(e.pointerId);
 if(pinchConsumed){if(pointers.size===0){pinchConsumed=false;pinch=null;}else if(pointers.size<2)pinch=null;return}
 if(drag?.id!==e.pointerId)return;
 if(drag.place){const [x,y]=world(e);drag=null;if(free(x,y,white)){spot(white,x,y);placing=false;angle=bestShot().a;update()}return}
 aim(e);const fire=drag.back&&pull>12;drag=null;if(fire)launch(angle,130+pull*10);pull=0
};
canvas.onpointercancel=e=>{pointers.delete(e.pointerId);drag=null;pull=0;if(!pointers.size){pinch=null;pinchConsumed=false}};
$('zoom-pool').onclick=()=>centerZoom(viewZoom<1.2?1.5:viewZoom<1.8?2:1);
$('camera-open').onclick=()=>{$('camera-picker').showModal();cameraLabel()};
$('camera-close').onclick=()=>$('camera-picker').close();
document.querySelectorAll('[data-camera]').forEach(b=>b.onclick=()=>{cameraPreset(b.dataset.camera);$('camera-picker').close()});
$('camera-yaw').oninput=()=>changeCamera('custom',Number($('camera-yaw').value),Number($('camera-tilt').value));
$('camera-tilt').oninput=()=>changeCamera('custom',Number($('camera-yaw').value),Number($('camera-tilt').value));
$('left').onclick=()=>angle-=viewZoom>1.4?.0025:.008;$('right').onclick=()=>angle+=viewZoom>1.4?.0025:.008;
$('power').oninput=update;$('shoot').onclick=()=>launch(angle,130+Number($('power').value)*10);
$('spin-open').onclick=()=>{if(live&&!turn&&!shot&&!placing)$('spin-picker').showModal()};
$('spin-close').onclick=()=>$('spin-picker').close();
document.querySelectorAll('[data-spin]').forEach(b=>b.onclick=()=>{
 if(!live||turn||shot||placing)return;
 [spinX,spinY]=b.dataset.spin.split(',').map(Number);update();
 $('spin-help').textContent=spinLabels[spinX+','+spinY]+': '+(spinY>0?'follows forward after contact. ':spinY<0?'draws back after contact. ':'')+(spinX?'changes the cushion rebound. ':'')+(!spinX&&!spinY?'normal shot. ':'')+'Resets after each shot.';
});
$('sound').onclick=()=>{$('sound').textContent=(sound=!sound)?'Sound on':'Muted'};
function info(title,content,leave){
 const d=document.querySelector('dialog');$('title').textContent=title;$('copy').innerHTML=content;
 $('ok').textContent=leave?'Forfeit':'Got it';$('cancel').hidden=!leave;
 $('ok').onclick=()=>{d.close();if(leave)run.close()};$('cancel').onclick=()=>d.close();d.showModal()
}
$('rules').onclick=()=>info('House rules','<p>Tap to aim. Fine tune with arrows. Set power and shoot, or drag back from white and release. Choose View for overhead, side, end, or cue close-up. Rotate and change elevation without moving any balls. Pinch to zoom and move the table with two fingers, or tap Zoom for 1×, 1.5× and 2× views. Tap Spin to choose where your cue hits the white ball: top follows, bottom draws back, left or right changes the cushion rebound. Spin resets after each shot. White dots estimate the cue ball path; gold dots estimate the struck ball’s route, including banks. A glowing gold pocket is a possible pot, not a guarantee.</p><p>The break leaves the table open. An eight on the break is spotted again unless you scratch. Your first legal pot after the break sets solids or stripes. Keep shooting when you sink your own.</p><p>Hit your group first, then pocket a ball or reach a rail. A foul gives ball in hand. Clear your group before sinking the eight. An early eight or a scratch while pocketing it loses.</p>');
$('exit').hidden=!run;$('exit').onclick=()=>live?info('Leave the rack?','<p>You lose your game cash stake.</p>',true):run.close();
const levels=run?run.levels:[0,1,2];
levels.forEach((n,i)=>$('level').add(new Option(run?'$'+n+' stake':['Low stakes','Mid stakes','High stakes'][i],i)));
if(run){
 $('stakes').textContent='Game cash';
 $('status').textContent=levels.length?'Winner takes double. Leaving or reloading forfeits your stake.':'You need $25 game cash. Practice free in the arcade.';
 $('start').disabled=!levels.length
}
$('start').onclick=()=>{
 tier=Number($('level').value);stake=run?levels[tier]:0;
 if(run&&!run.start(stake)){$('status').textContent='Could not start. Check cash and save availability.';return}
 try{audio??=new AudioContext();audio.resume()}catch{}
 rack();viewZoom=1;viewX=viewY=0;zoomLabel();cameraLabel();live=true;$('stakes').textContent=stake?'Pot $'+stake*2:'Practice';say('I’ve got a good feeling about your chances.');update()
};
rack();resize();cameraLabel();requestAnimationFrame(loop);
