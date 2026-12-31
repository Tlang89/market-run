'use strict';
const $=id=>document.getElementById(id),canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d');
const run=new URLSearchParams(location.search).has('run')&&parent!==window?parent.poolRoom:null;
const W=360,H=720,R=10,holes=[[0,0],[W,0],[0,H/2],[W,H/2],[0,H],[W,H]];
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
 add(0,180,548);white=balls[0];
 const order=[1,10,3,4,8,13,12,7,15,2,6,11,5,14,9];
 for(let row=0;row<5;row++)for(let j=0;j<=row;j++)add(order.shift(),180+(j-row/2)*20.2,204-row*17.5);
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
  if(holes.some(([x,y])=>dist(b.x-x,b.y-y)<(y===360?19:22))){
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
 return x>=R&&x<=W-R&&y>=R&&y<=H-R&&holes.every(([a,b])=>dist(x-a,y-b)>24)&&balls.every(b=>b===skip||b.out||dist(b.x-x,b.y-y)>20.1)
}
function spot(b,x,y){
 if(!free(x,y,b))outer:for(let j=40;j<700;j+=23)for(let i=42;i<340;i+=23)if(free(i,j,b)){x=i;y=j;break outer}
 Object.assign(b,{x,y,out:false,vx:0,vy:0})
}
function resolveShot(){
 const s=shot;shot=null;spinX=spinY=0;
 const scratch=s.sunk.includes(0),eight=s.sunk.includes(8);
 const foul=scratch?'Scratch':!s.first?'No contact':!legal(s.first,s.target)?'Wrong ball first':!s.rail&&!s.sunk.length?'No rail':'';
 if(eight&&s.break&&!scratch)spot(balls.find(b=>b.n===8),180,204);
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
  return dist(b.x-x-t*dx,b.y-y-t*dy)>20.1;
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
   let gx=b.x-20*nx,gy=b.y-20*ny,dx=gx-white.x,dy=gy-white.y,l=dist(dx,dy);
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
let scale,ox,oy;
function pt(x,y){const k=.82+.18*y/H;return [ox+(x-180)*scale*k,oy+y*scale*k]}
function world(e){
 const box=canvas.getBoundingClientRect(),v=(e.clientY-box.top-oy)/Math.max(scale,.001);
 const y=clamp(2*v/(.82+Math.sqrt(Math.max(0,.82**2+.72*v/H))),-R,H+R);
 return [(e.clientX-box.left-ox)/scale/(.82+.18*y/H)+180,y]
}
function poly(points,color,width=0){
 C.beginPath();points.forEach(([x,y],i)=>C[i?'lineTo':'moveTo'](...pt(x,y)));
 if(width){C.strokeStyle=color;C.lineWidth=width*scale;C.stroke()}else{C.closePath();C.fillStyle=color;C.fill()}
}
function dot(x,y,r,color){C.beginPath();C.arc(x,y,r,0,2*pi);C.fillStyle=color;C.fill()}
function resize(){
 let w=canvas.clientWidth,h=canvas.clientHeight,d=Math.min(2,devicePixelRatio);
 canvas.width=w*d;canvas.height=h*d;C.setTransform(d,0,0,d,0,0);
 scale=Math.max(.001,Math.min(w/442,h/814));ox=w/2;oy=(h-H*scale)/2;
}
new ResizeObserver(resize).observe(canvas);
function draw(){
 C.clearRect(0,0,canvas.clientWidth,canvas.clientHeight);
 const wood=C.createLinearGradient(0,0,canvas.clientWidth,0);
 ['#2c1108','#944621','#36150a','#713117','#32180d','#a75726','#341109'].forEach((c,i)=>wood.addColorStop(i/6,c));
 const felt=C.createRadialGradient(ox,oy+scale*280,10,ox,oy+scale*300,470*scale);
 felt.addColorStop(0,'#157358');felt.addColorStop(1,'#042b21');
 for(const [k,c] of [[32,'#130804'],[29,'#ce9958'],[27,wood],[12,'#0c2a1b'],[9,'#20644a'],[1,'#458264'],[0,felt]])
 poly([[-k,-k],[W+k,-k],[W+k,H+k],[-k,H+k]],c);
 for(let i=1;i<8;i++)if(i!==4)for(const x of [-19,W+19])dot(...pt(x,i*90),2*scale,'#fbe2a7');
 for(let i=1;i<4;i++)for(const y of [-19,H+19])dot(...pt(90*i,y),2*scale,'#fbe2a7');
 for(const [x,y] of holes){dot(...pt(x,y),18*scale,'#73502a');dot(...pt(x,y),15*scale,'#080705')}
 poly([[0,548],[360,548]],'#ffffff24',1);dot(...pt(180,204),2*scale,'#ffffff55');
 if(!shot&&!ended&&!placing){
  const point=d=>[white.x+d*Math.cos(angle),white.y+d*Math.sin(angle)];
  if(!turn){
   let n=0,hit;
   for(;n<850;n++){let [x,y]=point(n);hit=balls.find(b=>b.n&&!b.out&&dist(x-b.x,y-b.y)<20);if(hit||x<R||x>W-R||y<R||y>H-R)break}
   C.setLineDash([4,5]);poly([point(10),point(n)],'#ffffeacc',1.6);C.setLineDash([]);
   dot(...pt(...point(n)),9*scale,hit&&!legal(hit.n,target(0))?'#fd534790':'#fff8cf55')
  }
  const k=-15-pull;
  poly([point(k),point(k-340)],'#2b140a',8);poly([point(k),point(k-165)],'#ebcc94',5);
  poly([point(k),point(k-5)],'#6cabc9',5);poly([point(k-168),point(k-300)],'#a54d24',6);
 }
 for(const b of balls){
  if(b.out)continue;
  let [x,y]=pt(b.x,b.y),r=R*scale*(.82+.18*b.y/H);
  C.save();C.translate(x,y);
  dot(1,r*.28,r*1.06,'#0007');
  dot(0,0,r,b.n>8?'#fff8dd':colors[b.n]);C.clip();
  if(b.n>8){C.fillStyle=colors[b.n-8];C.fillRect(-r,-r*.66,r*2,r*1.32)}
  if(b.n){dot(0,0,r*.57,'#fff9e6');C.fillStyle='#15100c';C.font='bold '+r*.86+'px Arial';C.textAlign='center';C.textBaseline='middle';C.fillText(b.n,0,.5)}
  const g=C.createRadialGradient(-r*.37,-r*.4,0,0,0,r);
  g.addColorStop(0,'#ffffffc9');g.addColorStop(.42,'#ffffff00');g.addColorStop(1,'#0007');dot(0,0,r,g);C.restore()
 }
}
let last=0,acc=0;
function loop(now){
 if(shot){acc+=Math.min(.05,(now-last)/1000);while(acc>=1/240&&shot){step(1/240);acc-=1/240}}else acc=0;
 last=now;draw();requestAnimationFrame(loop)
}
function update(){
 $('you').textContent='You · '+label(0);$('him').textContent='House · '+label(1);
 $('play').hidden=!live;$('entry').hidden=live;
 for(const e of document.querySelectorAll('#play button,input'))e.disabled=!!(turn||shot||placing);
 $('spin-open').textContent='Spin: '+spinLabels[spinX+','+spinY];
 document.querySelectorAll('[data-spin]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.spin===spinX+','+spinY)));
 $('shoot').textContent=(round?'Shoot':'Break')+' · '+$('power').value+'%';
 $('status').textContent=shot?'Balls moving…':turn?'The Comedian is lining up.':placing?'Ball in hand · tap an empty spot for the cue ball.':!round?'Your break · pull back from white or tap Break.':'Your shot · tap to aim, then set power and shoot.';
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
 const [x,y]=world(e),dx=x-white.x,dy=y-white.y;
 if(drag.back){
  pull=clamp(dist(dx,dy),0,105);if(pull>5)angle=Math.atan2(-dy,-dx)
 }else angle=Math.atan2(dy,dx)
}
canvas.onpointerdown=e=>{
 if(!live||turn||shot||drag)return;
 const [x,y]=world(e);
 if(placing){if(free(x,y,white)){spot(white,x,y);placing=false;angle=bestShot().a;update()}return}
 drag={id:e.pointerId,back:dist(x-white.x,y-white.y)<26};canvas.setPointerCapture?.(e.pointerId);aim(e)
};
canvas.onpointermove=e=>{if(drag?.id===e.pointerId)aim(e)};
canvas.onpointerup=e=>{
 if(drag?.id!==e.pointerId)return;aim(e);
 const fire=drag.back&&pull>12;drag=null;if(fire)launch(angle,130+pull*10);pull=0
};
canvas.onpointercancel=()=>{drag=null;pull=0};
$('left').onclick=()=>angle-=.008;$('right').onclick=()=>angle+=.008;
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
$('rules').onclick=()=>info('House rules','<p>Tap to aim. Fine tune with arrows. Set power and shoot, or drag back from white and release. Tap Spin to choose where your cue hits the white ball: top follows, bottom draws back, left or right changes the cushion rebound. Spin resets after each shot.</p><p>The break leaves the table open. An eight on the break is spotted again unless you scratch. Your first legal pot after the break sets solids or stripes. Keep shooting when you sink your own.</p><p>Hit your group first, then pocket a ball or reach a rail. A foul gives ball in hand. Clear your group before sinking the eight. An early eight or a scratch while pocketing it loses.</p>');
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
 rack();live=true;$('stakes').textContent=stake?'Pot $'+stake*2:'Practice';say('I’ve got a good feeling about your chances.');update()
};
rack();resize();requestAnimationFrame(loop);
