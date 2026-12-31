/* Cake Jaw's machine: fixed-step pinball, original non-musical mechanical foley. */
(function(root){
'use strict';
const W=360,H=580,R=8,DT=1/120,PI=Math.PI;
const bumpers=[{x:103,y:146,r:27,points:250},{x:228,y:146,r:27,points:250},{x:165,y:233,r:29,points:350,spinner:true}];
const targets=[{x:165,y:70,r:13,points:500,diamond:0},{x:273,y:246,r:13,points:500,diamond:1},{x:165,y:395,r:13,points:500,diamond:2},{x:57,y:246,r:13,points:500,diamond:3}];
const rails=[[18,560,18,100],[18,100,52,44],[52,44,112,20],[112,20,248,20],[248,20,307,42],[307,42,342,94],[342,94,342,565],[306,112,306,560],[25,390,105,488],[299,390,221,488],[25,314,75,354],[299,314,249,354]];
const slings=[{x:75,y:365,r:18,points:150},{x:250,y:365,r:18,points:150}];
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const norm=(x,y)=>Math.hypot(x,y)||1;
function create({target=4250,random=Math.random,onEvent=()=>{}}={}){
 const s={score:0,balls:3,target,phase:'ready',x:325,y:536,vx:0,vy:0,t:0,age:0,flips:[0,0],held:[false,false],lit:new Map(),seen:new Map(),lastHit:0,anchorX:325,anchorY:536,anchorT:0,spinAngle:0,spinSpeed:0,spinRemainder:0,spinPoints:0,launchPower:.86,diamondMask:0,diamondWins:0,diamondFlash:0,goalReached:false};
 function event(k,n){onEvent(k,n,s)}
 function end(){if(s.phase==='over')return;s.phase='over';event('over',s.score>s.target?'win':s.score===s.target?'draw':'loss')}
 function addPoints(n,k){if(s.phase==='over')return;s.score+=n;event(k,n);if(!s.goalReached&&s.score>s.target){s.goalReached=true;event('goal',s.score)}}
 function score(o,impact){let last=s.seen.get(o)??-100;if(s.phase!=='play'||s.t-last<.3)return;s.seen.set(o,s.t);s.lit.set(o,s.t+.24);s.lastHit=s.t;addPoints(o.points,'hit');if(Number.isInteger(o.diamond)&&s.phase!=='over'){
    s.diamondMask|=1<<o.diamond;event('diamond-target',s.diamondMask);
    if(s.diamondMask===15){s.diamondWins++;s.diamondFlash=s.t+1.6;s.diamondMask=0;addPoints(5000,'diamond-bonus')}
  }if(o.spinner&&s.phase!=='over'){s.spinSpeed=Math.min(27,s.spinSpeed+4+Math.abs(impact)*.022);event('spin-start')}}
 function spin(dt){if(s.spinSpeed<=0)return;const delta=s.spinSpeed*dt;s.spinAngle=(s.spinAngle+delta)%(PI*2);s.spinRemainder+=delta;s.spinSpeed*=Math.exp(-.62*dt);while(s.spinRemainder>=PI*2&&s.phase!=='over'){s.spinRemainder-=PI*2;s.spinPoints+=100;addPoints(100,'spin-point')}if(s.spinSpeed<.5){s.spinSpeed=0;s.spinRemainder=0;if(s.phase==='settling')end()}}
 function launch(power=.86){if(s.phase!=='ready')return false;s.phase='play';s.x=325;s.y=536;s.vx=0;s.launchPower=clamp(power,0,1);s.vy=-680-s.launchPower*340;s.age=0;s.anchorX=s.x;s.anchorY=s.y;s.anchorT=s.t;event('launch');return true}
 function flip(i,on){on=!!on;if(s.held[i]===on)return;s.held[i]=on;if(on)event('flip')}
 function drop(){s.diamondMask=0;s.balls--;event('drain');if(s.balls===0){if(s.spinSpeed>0)s.phase='settling';else end()}else{s.phase='ready';s.x=325;s.y=536;s.vx=0;s.vy=0}}
 function seg(x1,y1,x2,y2,th=2,force=0,elastic=.82){
  const dx=x2-x1,dy=y2-y1,den=dx*dx+dy*dy||1,u=clamp(((s.x-x1)*dx+(s.y-y1)*dy)/den,0,1);
  const nx=s.x-x1-u*dx,ny=s.y-y1-u*dy,d=norm(nx,ny),gap=R+th;
  if(d>=gap)return false;
  let a=nx/d,b=ny/d;if(Math.abs(nx)+Math.abs(ny)<.0001){a=-dy/norm(dx,dy);b=dx/norm(dx,dy)}
  s.x+=a*(gap-d+.08);s.y+=b*(gap-d+.08);
  const v=s.vx*a+s.vy*b;
  if(v<0){s.vx-=(1+elastic)*v*a;s.vy-=(1+elastic)*v*b}
  if(force&&s.y<y1+22){s.vx+=a*force*.35;s.vy=Math.min(s.vy,-force);return true}
  return false
 }
 function circle(o,boost){
  const dx=s.x-o.x,dy=s.y-o.y,d=norm(dx,dy);if(d>=o.r+R)return;
  const nx=dx/d,ny=dy/d;
  s.x=o.x+nx*(o.r+R+.1);s.y=o.y+ny*(o.r+R+.1);
  const dot=s.vx*nx+s.vy*ny;
  if(dot<0){s.vx-=1.8*dot*nx;s.vy-=1.8*dot*ny;s.vx+=boost*nx;s.vy+=boost*ny;score(o,dot)}
 }
 function flipper(i){let a=i===0?(.52-1.18*s.flips[i]):(PI-.52+1.18*s.flips[i]);return [i===0?107:219,503,(i===0?107:219)+47*Math.cos(a),503+47*Math.sin(a)]}
 function step(dt=DT){
  s.t+=dt;if(s.phase!=='over')spin(dt);
  for(let i=0;i<2;i++){const want=s.held[i]?1:0;s.flips[i]+=clamp(want-s.flips[i],-dt*13,dt*18)}
  if(s.phase!=='play')return;
  s.age+=dt;s.vy+=440*dt;s.vx*=.9994;s.vy*=.9994;
  const v=norm(s.vx,s.vy);if(v>1100){s.vx*=1100/v;s.vy*=1100/v}
  s.x+=s.vx*dt;s.y+=s.vy*dt;
  // The shooter lane sends the ball around the crown; it cannot roll back into it.
  if(s.x>306&&s.y<103){s.x=295;s.y=98;s.vx=-290-s.launchPower*170-random()*85;s.vy=-110-s.launchPower*160-random()*70}
  for(const rail of rails)seg(...rail,3);
  for(const o of bumpers)circle(o,230);
  for(const o of targets)circle(o,95);
  for(const o of slings)circle(o,225);
  for(let i=0;i<2;i++){const f=flipper(i);if(seg(...f,7,s.held[i]&&s.flips[i]>.05&&s.flips[i]<.99?690:0,.76)&&s.t-s.lastHit>.1){s.lastHit=s.t;event('flip')}}
  // A physically trapped ball receives a small machine nudge, never points.
  if(s.age>3&&norm(s.vx,s.vy)<15){s.vx=s.y>465?(163-s.x)*2:(s.x<180?85:-85);s.vy=s.y>465?40:-90}
  if(s.phase!=='play')return;
  if(Math.hypot(s.x-s.anchorX,s.y-s.anchorY)>42){s.anchorX=s.x;s.anchorY=s.y;s.anchorT=s.t}else if(s.t-s.anchorT>6){s.phase='ready';s.x=325;s.y=536;s.vx=0;s.vy=0;event('save');return}
  if(s.y>H+10||s.x< -20||s.x>W+20)drop();
  // A jam in the shooter lane returns the ball rather than losing a life.
  if(s.x>310&&s.y>550){s.phase='ready';s.x=325;s.y=536;s.vx=0;s.vy=0}
 }
 return {s,launch,flip,step,flipper}
}
function mount(stage,{finish,beat,stake,personalBest=null,targetScore=null}){
 const target=Number.isFinite(targetScore)&&targetScore>0?Math.floor(targetScore):33000+((beat.chapter*17+beat.day*11+beat.variant*13)%6)*1000;
 stage.classList.add('cake-pinball-stage');
 stage.innerHTML='<div class="cake-pinball-marquee"><img src="cake_jaw_jesse.PNG" alt="Cake Jaw Jesse"><div><strong>CAKE JAW’S</strong><b>BACK ROOM PINBALL</b><small>Beat Jesse’s '+target.toLocaleString()+' points.</small></div></div><div class="cake-pinball-score"><span>YOU <b id="cake-score">0</b></span><span>TO BEAT <b>'+target.toLocaleString()+'</b></span>'+(personalBest!==null?'<span>YOUR BEST <b id="cake-best">'+personalBest.toLocaleString()+'</b></span>':'')+'<span>BALLS <b id="cake-balls">3</b></span></div><canvas width="720" height="1160" class="cake-playfield" aria-label="Pinball machine: use left and right flippers."></canvas><div class="cake-pinball-controls"><button id="cake-left" aria-label="Left flipper">◀ LEFT</button><button id="cake-launch" class="sf-primary" aria-label="Pull back and release the plunger"><span class="cake-power"></span><span id="cake-launch-label">PULL ↓</span></button><button id="cake-right" aria-label="Right flipper">RIGHT ▶</button></div><p id="cake-pinball-message" role="status">Three balls. Pull and release.</p>';
 const el=id=>stage.querySelector('#'+id),canvas=stage.querySelector('canvas'),ctx=canvas.getContext('2d');
 let ac=null,frame=0,alive=true,prev=null,acc=0,lastScore=-1,lastBalls=-1,done=false,pull=null,power=0,goalFlash=0;
 function sound(type){
  try{ac=ac||new (root.AudioContext||root.webkitAudioContext)();if(ac.state==='suspended')ac.resume();
   const now=ac.currentTime,o=ac.createOscillator(),g=ac.createGain();o.type=type==='hit'?'sine':'triangle';o.frequency.setValueAtTime(type==='spin-point'?1050:type==='hit'?840:type==='flip'?130:type==='launch'?220:85,now);o.frequency.exponentialRampToValueAtTime(type==='hit'?430:50,now+.09);g.gain.setValueAtTime(.065,now);g.gain.exponentialRampToValueAtTime(.001,now+.11);o.connect(g);g.connect(ac.destination);o.start(now);o.stop(now+.12)
  }catch{}
 }
 const game=create({target,onEvent(k,v){
   if(k==='hit'||k==='launch'||k==='drain'||k==='flip'||k==='spin-point'||k==='diamond-bonus')sound(k==='diamond-bonus'?'spin-point':k);
   if(k==='goal'){goalFlash=s.t+2.5;sound('spin-point')}
   if(k==='over'){done=true;el('cake-pinball-message').textContent=v==='win'?'Jesse pushes the winnings over.':v==='draw'?'Even score. Your stake is returned.':'Jesse keeps the pot.';ui();cleanup();draw();finish(v,s.score)}
 }});
 const s=game.s;
 function line(a,b,c,d,color,w){ctx.strokeStyle=color;ctx.lineWidth=w;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(c,d);ctx.stroke()}
 function circleDraw(o,isTarget=false){const lit=(s.lit.get(o)||0)>s.t||(Number.isInteger(o.diamond)&&!!(s.diamondMask&(1<<o.diamond)))||Number.isInteger(o.diamond)&&s.diamondFlash>s.t;ctx.save();ctx.shadowColor=lit?'#ffcb4e':'#000';ctx.shadowBlur=lit?18:5;
  ctx.beginPath();ctx.arc(o.x,o.y,o.r+3,0,PI*2);ctx.fillStyle='#1a1712';ctx.fill();ctx.lineWidth=3;ctx.strokeStyle='#c39a58';ctx.stroke();
  const g=ctx.createRadialGradient(o.x-7,o.y-10,2,o.x,o.y,o.r);g.addColorStop(0,lit?'#fff8b2':'#c97142');g.addColorStop(.55,lit?'#ffd34c':'#8b2b25');g.addColorStop(1,'#291010');
  ctx.beginPath();ctx.arc(o.x,o.y,o.r-2,0,PI*2);ctx.fillStyle=g;ctx.fill();ctx.strokeStyle='#e2b97c';ctx.lineWidth=1.5;ctx.stroke();ctx.shadowBlur=0;
  ctx.font='bold '+(isTarget?8:12)+'px Georgia';ctx.textAlign='center';ctx.fillStyle=lit?'#19110b':'#f5dfb0';ctx.fillText(o.points,o.x,o.y+4);ctx.restore()
 }
 function spinnerDraw(o){
  ctx.save();ctx.translate(o.x,o.y);
  ctx.shadowColor=s.spinSpeed>0?'#ffd66a':'#080804';ctx.shadowBlur=s.spinSpeed>0?15:5;
  ctx.fillStyle='#21150d';ctx.beginPath();ctx.arc(0,0,o.r+4,0,PI*2);ctx.fill();ctx.lineWidth=2;ctx.strokeStyle='#c9a45e';ctx.stroke();
  ctx.shadowBlur=0;ctx.rotate(s.spinAngle);
  for(let i=0;i<12;i++){let a=i*PI/6;ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,o.r-2,a,a+PI/6);ctx.closePath();ctx.fillStyle=i%2?'#73382c':'#d7af62';ctx.fill();ctx.strokeStyle='#322115';ctx.lineWidth=.8;ctx.stroke()}
  ctx.beginPath();ctx.arc(0,0,5,0,PI*2);ctx.fillStyle='#eee0ad';ctx.fill();ctx.rotate(-s.spinAngle);
  ctx.beginPath();ctx.arc(0,0,18,0,PI*2);ctx.fillStyle='#1b1710';ctx.fill();ctx.strokeStyle='#d5ad65';ctx.stroke();
  ctx.fillStyle='#ffe7a5';ctx.font='bold 9px Georgia';ctx.textAlign='center';ctx.fillText('SPIN',0,-2);ctx.fillText('+100',0,8);ctx.restore();
 }
 function draw(){
  if(!ctx)return;ctx.setTransform(2,0,0,2,0,0);ctx.clearRect(0,0,W,H);
  let g=ctx.createLinearGradient(0,0,W,H);g.addColorStop(0,'#293d31');g.addColorStop(.5,'#0e2019');g.addColorStop(1,'#31241d');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  // Silk-screen decorative pinball artwork under glass.
  ctx.save();ctx.globalAlpha=.18;ctx.strokeStyle='#cdb47a';ctx.lineWidth=1.2;
  for(let i=0;i<8;i++){ctx.beginPath();ctx.ellipse(163,205,58+i*16,82+i*20,0,.3,PI*1.76);ctx.stroke()}
  ctx.restore();
  // Four physically hittable diamond corners: the artwork lights completed paths.
  ctx.save();const flash=s.diamondFlash>s.t;ctx.lineCap='round';ctx.lineJoin='round';
  for(let i=0;i<targets.length;i++){const a=targets[i],b=targets[(i+1)%targets.length],on=flash||((s.diamondMask&(1<<a.diamond))&&(s.diamondMask&(1<<b.diamond)));ctx.strokeStyle=on?'#ffd369':'#b6954e77';ctx.lineWidth=on?4:1.6;ctx.shadowColor=on?'#e9b74a':'transparent';ctx.shadowBlur=on?12:0;ctx.setLineDash(on?[]:[5,7]);ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke()}
  ctx.restore();ctx.font='italic bold 21px Georgia';ctx.textAlign='center';ctx.fillStyle=flash?'#fff0b8':'#d6b56b';ctx.fillText(flash?'DIAMOND JACKPOT':'DIAMOND RUN',164,320);ctx.font='bold 15px Georgia';ctx.fillText(flash?'+5,000':'FOUR TARGETS · +5,000',164,340);
  for(let i=0;i<4;i++){ctx.beginPath();ctx.arc(139+i*17,352,4,0,PI*2);ctx.fillStyle=flash||s.diamondMask&(1<<i)?'#ffdc79':'#47391e';ctx.fill()}

  ctx.fillStyle='#231711';ctx.fillRect(0,0,13,H);ctx.fillRect(W-13,0,13,H);ctx.fillStyle='#8b633a';ctx.fillRect(8,0,4,H);ctx.fillRect(W-12,0,4,H);
  ctx.fillStyle='#15140e';ctx.fillRect(311,115,27,445);ctx.strokeStyle='#b69b68';ctx.lineWidth=1;ctx.strokeRect(311,115,27,445);
  for(const r of rails){line(...r,'#241f17',10);line(...r,'#bbaa83',5);line(...r,'#f5e7bb',1)}
  for(const o of targets)circleDraw(o,true);for(const o of bumpers)o.spinner?spinnerDraw(o):circleDraw(o);for(const o of slings)circleDraw(o);
  for(let i=0;i<2;i++){const f=game.flipper(i);line(...f,'#342016',20);line(...f,'#aa4f2b',15);line(...f,'#f2ce87',7);ctx.fillStyle='#b4aa91';ctx.beginPath();ctx.arc(f[0],f[1],8,0,PI*2);ctx.fill()}
  ctx.fillStyle='#080a07';ctx.fillRect(13,554,290,26);ctx.textAlign='center';ctx.fillStyle='#a48c52';ctx.font='bold 9px Georgia';ctx.fillText('DRAIN',163,572);
  ctx.fillStyle='#a68148';ctx.fillRect(317,550+power*13,16,12);ctx.strokeStyle='#eee2c0';for(let i=0;i<5;i++){ctx.beginPath();ctx.moveTo(317,550+power*13+i*3);ctx.lineTo(333,552+power*13+i*3);ctx.stroke()}
  if(s.phase!=='over'&&s.phase!=='settling'){ctx.save();ctx.shadowColor='#000';ctx.shadowBlur=8;ctx.shadowOffsetY=4;const by=s.y+(s.phase==='ready'?power*12:0);const metal=ctx.createRadialGradient(s.x-3,by-4,1,s.x,by,R);metal.addColorStop(0,'#fff');metal.addColorStop(.4,'#c7c9c5');metal.addColorStop(.8,'#69766f');metal.addColorStop(1,'#151a19');ctx.fillStyle=metal;ctx.beginPath();ctx.arc(s.x,by,R,0,PI*2);ctx.fill();ctx.restore()}
  const glass=ctx.createLinearGradient(0,0,W,H);glass.addColorStop(0,'#f4deb609');glass.addColorStop(.45,'#ffffff04');glass.addColorStop(.52,'#ffffff12');glass.addColorStop(.65,'#ffffff00');ctx.fillStyle=glass;ctx.fillRect(13,20,W-26,H-20)
 }
 function ui(){
  if(lastScore!==s.score){el('cake-score').textContent=s.score.toLocaleString();lastScore=s.score}
  if(lastBalls!==s.balls){el('cake-balls').textContent=s.balls;lastBalls=s.balls}
  el('cake-launch').disabled=s.phase!=='ready';el('cake-launch').style.setProperty('--pull',power*100+'%');el('cake-launch-label').textContent=pull?'PULL '+Math.round(power*100)+'%':'PULL ↓';if(!done)el('cake-pinball-message').textContent=goalFlash>s.t?'JESSE BEATEN · Keep scoring!':s.diamondFlash>s.t?'DIAMOND RUN +5,000!':s.spinSpeed>0?'Spinner +'+s.spinPoints.toLocaleString()+' and counting…':s.phase==='ready'?'Ball '+(4-s.balls)+' of 3 · Pull and release.':s.goalReached?'Jesse beaten · play all three balls.':'Beat '+target.toLocaleString()+'.';
 }
 function tick(now){
  if(!alive||!stage.isConnected){cleanup();return}
  const delta=prev===null?0:Math.min(.045,(now-prev)/1000);prev=now;acc+=delta;if(pull)power=Math.max(power,Math.min(1,power+delta*.55));
  while(acc>=DT&&!done){game.step();acc-=DT}
  draw();ui();if(alive)frame=root.requestAnimationFrame(tick)
 }
 function keyboard(e){if(!stage.isConnected)return;let i=e.code==='ArrowLeft'||e.code==='KeyA'?0:e.code==='ArrowRight'||e.code==='KeyD'?1:-1;if(i>=0){e.preventDefault();if(!e.repeat)game.flip(i,e.type==='keydown')}if(e.code==='Space'){e.preventDefault();if(e.type==='keydown'&&!e.repeat)beginPull(0);else if(e.type==='keyup')releasePull()}}
 function reset(){game.flip(0,false);game.flip(1,false);pull=null;power=0;prev=null;acc=0}
 function cleanup(){if(!alive)return;alive=false;root.cancelAnimationFrame(frame);root.removeEventListener('keydown',keyboard);root.removeEventListener('keyup',keyboard);root.removeEventListener('blur',reset);document.removeEventListener('visibilitychange',reset);if(ac)ac.close().catch(()=>{})}
 for(const [i,id] of ['cake-left','cake-right'].entries()){
  const b=el(id);const on=e=>{e.preventDefault();if(!done){b.setPointerCapture?.(e.pointerId);game.flip(i,true)}};const off=()=>game.flip(i,false);
  b.addEventListener('pointerdown',on);for(const evt of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(evt,off);
  b.addEventListener('click',e=>{if(e.detail===0&&!done){game.flip(i,true);setTimeout(off,170)}})
 }
 function beginPull(y){if(!done&&s.phase==='ready'&&!pull){pull={y};power=.12}}
 function dragPull(y){if(pull)power=Math.max(power,clamp((y-pull.y)/92,0,1))}
 function releasePull(){if(!pull)return;const force=power;pull=null;power=0;game.launch(force)}
 function cancelPull(){pull=null;power=0}
 const plunger=el('cake-launch');
 plunger.addEventListener('pointerdown',e=>{e.preventDefault();plunger.setPointerCapture?.(e.pointerId);beginPull(e.clientY)});
 plunger.addEventListener('pointermove',e=>dragPull(e.clientY));
 plunger.addEventListener('pointerup',e=>{dragPull(e.clientY);releasePull()});
 plunger.addEventListener('pointercancel',cancelPull);plunger.addEventListener('lostpointercapture',cancelPull);
 // Accessibility activation and mouse click fallback; physical touch uses release.
 plunger.addEventListener('click',e=>{if(e.detail===0&&s.phase==='ready'&&!pull)game.launch(.65)});
 canvas.addEventListener('pointerdown',e=>{const box=canvas.getBoundingClientRect();const x=(e.clientX-box.left)/box.width*W,y=(e.clientY-box.top)/box.height*H;if(x>305&&y>489&&s.phase==='ready'){e.preventDefault();canvas.setPointerCapture?.(e.pointerId);beginPull(e.clientY)}});
 canvas.addEventListener('pointermove',e=>{if(pull)dragPull(e.clientY)});
 canvas.addEventListener('pointerup',e=>{if(pull){dragPull(e.clientY);releasePull()}});
 canvas.addEventListener('pointercancel',cancelPull);canvas.addEventListener('lostpointercapture',cancelPull);

 root.addEventListener('keydown',keyboard);root.addEventListener('keyup',keyboard);root.addEventListener('blur',reset);document.addEventListener('visibilitychange',reset);draw();ui();frame=root.requestAnimationFrame(tick);
 return {cleanup}
}
root.CakePinball={create,mount};
})(typeof window!=='undefined'?window:globalThis);
