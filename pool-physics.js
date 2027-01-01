/* Planar billiards solver: finite nose segments, round ends, tapered jaws,
   equal mass impacts, Coulomb sliding/rolling friction and cushion spin.
   Units: 7.2 world units per inch. It is a deterministic 2D model, not a
   calibrated 3D simulator. Rendering/camera and game settlement are separate. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PoolPhysics=api})(typeof window!=='undefined'?window:globalThis,()=>{
'use strict';
const W=360,H=720,R=8.1,D=16.2,DT=1/240,G=2780;
const SLIDE=.17*G,ROLL=.022*G,RESTITUTION=.88,RAIL_REST=.78;
const holes=[[0,0],[W,0],[0,360],[W,360],[0,H],[W,H]];
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),h=Math.hypot;
const rails=[];
function segment(ax,ay,bx,by,jaw=false){rails.push({ax,ay,bx,by,jaw});}
// Mesh cushion noses start/end at 20/340, 20/338/382/700.
// Use round cushion tips at those measured ends and receding jaw facings.
for(const x of [0,W]){
 const side=x===0?-1:1;
 for(const [a,b] of [[20,338],[382,700]]){
  segment(x,a,x,b);
  const lower=a===20?true:false,upper=b===338?true:false;
  segment(x,a,x+side*14,a-(lower?14:9),true);
  segment(x,b,x+side*14,b+(upper?9:14),true);
 }
}
for(const y of [0,H]){
 const side=y===0?-1:1;
 segment(20,y,340,y);
 segment(20,y,6,y+side*14,true);
 segment(340,y,354,y+side*14,true);
}
function closest(b,s){const x=s.bx-s.ax,y=s.by-s.ay,t=clamp(((b.x-s.ax)*x+(b.y-s.ay)*y)/(x*x+y*y),0,1);const px=s.ax+x*t,py=s.ay+y*t;const dx=b.x-px,dy=b.y-py;return {d:h(dx,dy),dx,dy,px,py}}
function initialize(b){b.rx=Number.isFinite(b.rx)?b.rx:0;b.ry=Number.isFinite(b.ry)?b.ry:0;b.side=Number.isFinite(b.side)?b.side:0;return b}
function strike(b,a,p,side=0,vertical=0){initialize(b);b.vx=Math.cos(a)*p;b.vy=Math.sin(a)*p;b.rx=b.vx*vertical*1.8;b.ry=b.vy*vertical*1.8;b.side=side*p*.8;}
function pocketIndex(b){
 // Capture only beyond the open cushion boundary, through the throat.
 // Balls grazing the jaw on the cloth still bounce instead of vanishing.
 for(let i=0;i<holes.length;i++){
 const [px,py]=holes[i],dx=b.x-px,dy=b.y-py;
 if(i===2||i===3){
  const outward=px===0?-dx:dx;
  if(outward>=4&&Math.abs(dy)<14&&h(dx,dy)<20)return i;
 }else{
  const ox=px===0?-dx:dx,oy=py===0?-dy:dy;
  if(ox+oy>=2&&Math.max(ox,oy)>=-2&&h(dx,dy)<18.5)return i;
 }
 }
 return -1;
}
function advanceFriction(b,dt){
 let sx=b.vx-b.rx,sy=b.vy-b.ry,slip=h(sx,sy);
 if(slip>.01){
  const dv=Math.min(SLIDE*dt,slip/3.5),nx=sx/slip,ny=sy/slip;
  b.vx-=dv*nx;b.vy-=dv*ny;b.rx+=2.5*dv*nx;b.ry+=2.5*dv*ny;
 }else{
  const v=h(b.vx,b.vy),f=v>0?Math.max(0,1-ROLL*dt/v):0;
  b.vx*=f;b.vy*=f;b.rx=b.vx;b.ry=b.vy;
 }
 const sideLoss=190*dt;
 b.side=Math.sign(b.side)*Math.max(0,Math.abs(b.side)-sideLoss);
 if(h(b.vx,b.vy)<.2&&h(b.rx,b.ry)<.5){b.vx=b.vy=b.rx=b.ry=0}
}
function cushion(b,s,events){
 const c=closest(b,s);if(c.d>=R||c.d<1e-9)return;
 const nx=c.dx/c.d,ny=c.dy/c.d,penetration=R-c.d+.0001;
 b.x+=nx*penetration;b.y+=ny*penetration;
 const vn=b.vx*nx+b.vy*ny;if(vn>=0)return;
 const tx=-ny,ty=nx,vt=b.vx*tx+b.vy*ty;
 // Tangential contact transfers a bounded amount of side spin and loses
 // energy through rubber. End-on jaws absorb more than a straight cushion.
 const jn=-(1+(s.jaw?.68:RAIL_REST))*vn;
 const jt=clamp(-(vt+b.side)*.20,-.17*jn,.17*jn);
 b.vx+=jn*nx+jt*tx;b.vy+=jn*ny+jt*ty;
 b.side+=2.5*jt;
 b.rx*=.83;b.ry*=.83;
 events.push({type:'rail',ball:b.n,x:b.x,y:b.y,impact:-vn,jaw:s.jaw});
}
function collide(a,b,events){
 let dx=b.x-a.x,dy=b.y-a.y,d=h(dx,dy);
 if(d>=D)return;
 if(d<1e-9){dx=1;dy=0;d=1}
 const nx=dx/d,ny=dy/d,penetration=(D-d)/2+.00005;
 a.x-=nx*penetration;a.y-=ny*penetration;b.x+=nx*penetration;b.y+=ny*penetration;
 const vn=(a.vx-b.vx)*nx+(a.vy-b.vy)*ny;if(vn<=0)return;
 const avx=a.vx,avy=a.vy,bvx=b.vx,bvy=b.vy;const jn=(1+RESTITUTION)*vn/2,tx=-ny,ty=nx;
 const slip=(a.vx-b.vx)*tx+(a.vy-b.vy)*ty+a.side+b.side;
 const jt=clamp(slip/7,-.025*jn,.025*jn);
 a.vx-=jn*nx+jt*tx;a.vy-=jn*ny+jt*ty;b.vx+=jn*nx+jt*tx;b.vy+=jn*ny+jt*ty;
 a.side-=2.5*jt;b.side-=2.5*jt;
 events.push({type:'ball',a:a.n,b:b.n,x:a.x,y:a.y,bx:b.x,by:b.y,impact:jn,preAvx:avx,preAvy:avy,preBvx:bvx,preBvy:bvy,avx:a.vx,avy:a.vy,bvx:b.vx,bvy:b.vy});
}
function tick(balls,dt=DT){
 const ev=[];for(const b of balls){initialize(b);if(b.out||(!b.vx&&!b.vy&&!b.rx&&!b.ry&&!b.side))continue;
 b.x+=b.vx*dt;b.y+=b.vy*dt;
 for(const s of rails)cushion(b,s,ev);
 const pocket=pocketIndex(b);
 if(pocket>=0){b.out=true;b.vx=b.vy=b.rx=b.ry=b.side=0;ev.push({type:'pocket',ball:b.n,pocket,x:b.x,y:b.y});continue}
 // Outer escape is not a ghost bounce. A ball anywhere off the deck
 // must enter one of the physical pocket throats (safety for high speed).
 if(b.x<-16||b.x>W+16||b.y<-16||b.y>H+16){
 const i=holes.reduce((best,p,i)=>h(b.x-p[0],b.y-p[1])<h(b.x-holes[best][0],b.y-holes[best][1])?i:best,0);
 const [px,py]=holes[i];
 if(h(b.x-px,b.y-py)<=24){b.out=true;b.vx=b.vy=b.rx=b.ry=b.side=0;ev.push({type:'pocket',ball:b.n,pocket:i,x:b.x,y:b.y});continue}
 // Numeric/off-deck guard cannot invent a remote pot. Reflect and restore
 // the center to the legal cloth rectangle on the escaped axes only.
 let impact=0;
 if(b.x<0||b.x>W){const nx=b.x<0?1:-1;impact=Math.max(impact,Math.abs(b.vx));b.x=nx>0?R:W-R;b.vx=nx*Math.abs(b.vx)*RAIL_REST;b.rx=b.vx}
 if(b.y<0||b.y>H){const ny=b.y<0?1:-1;impact=Math.max(impact,Math.abs(b.vy));b.y=ny>0?R:H-R;b.vy=ny*Math.abs(b.vy)*RAIL_REST;b.ry=b.vy}
 ev.push({type:'rail',ball:b.n,x:b.x,y:b.y,impact,jaw:false});
 }
 advanceFriction(b,dt)
 }
 // Iterative contacts resolve the closely spaced rack without tunnelling.
 for(let k=0;k<3;k++)for(let i=0;i<balls.length;i++)for(let j=i+1;j<balls.length;j++){
 const a=balls[i],b=balls[j];if(!a.out&&!b.out&&(a.vx||a.vy||b.vx||b.vy))collide(a,b,ev)
 }
 const moving=balls.some(b=>!b.out&&(h(b.vx,b.vy)>.02||h(b.rx,b.ry)>.2));
 return {events:ev,moving};
}
// Non-mutating actual-physics guide; report only cue through first contact
// and immediately struck ball through its next contact. No future pot claims.
function predict(source,a,p,side=0,vertical=0,maxTicks=2200){
 const b=source.map(x=>({...x}));const cue=b.find(x=>x.n===0);if(!cue||cue.out)return null;
 for(const x of b){x.vx=x.vy=x.rx=x.ry=x.side=0}
 strike(cue,a,p,side,vertical);
 const make=o=>({segments:[],end:null,point:{x:o.x,y:o.y},ball:o.n,active:true});
 const c=make(cue);let object=null;
 const finish=(q,x,kind,hit,pocket)=>{const d=h(x.x-q.point.x,x.y-q.point.y);q.segments.push({x:q.point.x,y:q.point.y,X:x.x,Y:x.y,d,kind,hit,pocket});q.end={kind,x:x.x,y:x.y,hit,pocket,vx:x.vx,vy:x.vy};q.point={x:x.x,y:x.y};if(kind!=='rail')q.active=false};
 for(let i=0;i<maxTicks;i++){
 const r=tick(b);for(const e of r.events){
  for(const q of [c,object]){
   if(!q?.active)continue;const x=b.find(o=>o.n===q.ball);
   if(e.type==='rail'&&e.ball===q.ball){finish(q,{...x,x:e.x,y:e.y},'rail');if(q.segments.length>=3)q.active=false;}
   else if(e.type==='pocket'&&e.ball===q.ball)finish(q,{...x,x:e.x,y:e.y},'pocket',null,holes[e.pocket]);
   else if(e.type==='ball'&&(e.a===q.ball||e.b===q.ball)){
    const other=e.a===q.ball?e.b:e.a,orig=source.find(o=>o.n===other);
    finish(q,{...x,x:e.a===q.ball?e.x:e.bx,y:e.a===q.ball?e.y:e.by,vx:e.a===q.ball?e.preAvx:e.preBvx,vy:e.a===q.ball?e.preAvy:e.preBvy},'ball',orig);
    if(q===c&&other!==0){const struck=b.find(o=>o.n===other);object=make({...struck,x:e.a===other?e.x:e.bx,y:e.a===other?e.y:e.by});}
   }
  }
 }
 if(!r.moving||(!c.active&&(!object||!object.active)))break;
 }
 for(const q of [c,object])if(q?.active){const x=b.find(o=>o.n===q.ball);finish(q,x,'stop')}
 return {cue:c,object};
}
return {W,H,R,D,DT,holes,rails,strike,tick,predict,pocketIndex};
});
