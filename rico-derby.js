(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.RicoDerby=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
 const MAX=500, HOMER=350, PITCHES=5;
 function hit(error){
  if(!Number.isFinite(error)||Math.abs(error)>350)return {feet:0,label:'MISS'};
  const q=Math.max(0,1-Math.abs(error)/350);
  const feet=Math.round(45+455*Math.pow(q,1.25));
  const label=Math.abs(error)<=55?'PERFECT':Math.abs(error)<=125?'GOOD CONTACT':error<0?'EARLY':'LATE';
  return {feet,label};
 }
 function winner(you,rico){const a=Math.max(0,...you),b=Math.max(0,...rico);return a>b?'win':a<b?'loss':'draw';}
 return {hit,winner,HOMER,PITCHES,MAX};
});
if(typeof document!=='undefined'&&document.getElementById('diamond'))(()=>{
 'use strict';
 const {hit,winner,HOMER,PITCHES,MAX}=RicoDerby,$=id=>document.getElementById(id);
 let phase='ready',start=0,arrive=0,frame=0,players=[],rivals=[],sound=true,audio,flight=null,nextAt=0,pausedAt=null;
 const action=$('action'),ball=$('baseball'),status=$('status');
 const integrated=document.body.dataset.run==='1';let bridge=null;
 if(integrated){try{bridge=window.parent!==window?window.parent.marketRicoDerbyBridge:null}catch(e){}if(!bridge){document.querySelector('main').textContent='Open Rico’s derby from Market Run.';return;}}
 let startedInRun=false,storedRival=null;
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));const random=(a,b)=>a+Math.random()*(b-a);
 const best=a=>Math.max(0,...a);
 function paint(){
  $('you').textContent=best(players)+' FT';$('rico').textContent=best(rivals)+' FT';$('pitch-no').textContent=Math.min(rivals.length+1,PITCHES)+' / '+PITCHES;
  $('rounds').replaceChildren(...Array.from({length:PITCHES},(_,i)=>{const x=document.createElement('div');x.className=(i===players.length?'current ':'')+(players[i]>=HOMER?'homer':'');x.append('P'+(i+1));let b=document.createElement('b');b.textContent=players[i]===undefined?'—':players[i]+' FT';x.append(b);const r=document.createElement('small');r.textContent='Rico '+(rivals[i]===undefined?'—':rivals[i]+' ft');x.append(r);return x}));
  action.disabled=pausedAt!==null||!['ready','pitch','done'].includes(phase)||(integrated&&phase==='done');action.textContent=phase==='ready'?(integrated?(startedInRun?'RESUME DERBY':'START DERBY · $100'):'START DERBY'):phase==='done'?(integrated?'DERBY COMPLETE':'PLAY AGAIN'):'SWING';if(integrated)$('reset').disabled=startedInRun&&phase!=='done';action.dataset.phase=phase;action.setAttribute('aria-label',phase==='ready'?'Start derby':phase==='done'?'Play another derby':phase==='pitch'?'Swing bat':'Swing unavailable until your next pitch');if(phase!=='pitch')action.classList.remove('hit-window');
 }
 function message(t,result=''){status.textContent=t;status.dataset.result=result;}
 function ballAt(x,y,r){ball.setAttribute('visibility','visible');ball.setAttribute('transform','translate('+x+' '+y+') scale('+r/7+')');}
 function readyField(){$('rico-ready').setAttribute('visibility','visible');$('rico-swing').setAttribute('visibility','hidden');$('bat').setAttribute('visibility','visible');$('target').classList.remove('hot');ball.setAttribute('visibility','hidden');$('trail').setAttribute('d','');$('bat').setAttribute('transform','rotate(-32 349 318)');$('field-msg').textContent='READY AT THE PLATE';$('distance').textContent='READY';}
 function crack(){
  if(!sound)return;try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;audio||=new C();audio.resume()?.catch(()=>{});let n=Math.floor(audio.sampleRate*.13),buf=audio.createBuffer(1,n,audio.sampleRate),d=buf.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.exp(-i/390)*.4;let src=audio.createBufferSource(),f=audio.createBiquadFilter();src.buffer=buf;f.type='bandpass';f.frequency.value=780;f.Q.value=1.4;src.connect(f);f.connect(audio.destination);src.start();}catch(e){}
 }
 function beginPitch(){if(phase!=='ready')return;if(integrated&&!startedInRun){if(!bridge.begin()){message('The $100 stake is unavailable. Return to Market Run.','loss');return;}startedInRun=true;}phase='pitch';start=performance.now();arrive=start+random(1500,1850);ballAt(195,137,5);$('field-msg').textContent='WATCH THE BALL';$('distance').textContent='SWING';message('Watch the baseball. Tap SWING when the contact ring lights up.');paint();loop(start)}
 function loop(now){
  if(pausedAt!==null)return;
  if(phase==='between'){
    if(now>=nextAt){phase='ready';readyField();beginPitch();return;}
    $('field-msg').textContent='NEXT PITCH IN '+Math.max(1,Math.ceil((nextAt-now)/1000));frame=requestAnimationFrame(loop);return;
  }
  if(phase==='pitch'){
    const p=clamp((now-start)/(arrive-start),0,1.23);
    const y=137+128*p;ballAt(195,y,5+10*p);
    const hot=Math.abs(now-arrive)<=235;$('target').classList.toggle('hot',hot);action.classList.toggle('hit-window',hot);$('field-msg').textContent=hot?'SWING NOW':'WATCH THE BALL';
    if(now>arrive+355){resolveHit({feet:0,label:'MISS · TOO LATE'});return}
    frame=requestAnimationFrame(loop);
  }else if(phase==='rivalPitch'){
    const p=clamp((now-flight.start)/flight.duration,0,1);ballAt(195,137+128*p,5+10*p);
    if(p===1){$('rico-ready').setAttribute('visibility','hidden');$('rico-swing').setAttribute('visibility','visible');if(flight.feet)crack();phase='rivalFlight';flight={...flight,start:now,duration:flight.feet?640:300};$('field-msg').textContent=flight.feet>=HOMER?'RICO · HOME RUN!':'RICO SWINGS';}frame=requestAnimationFrame(loop);
  }else if(phase==='flight'||phase==='rivalFlight'){
    const p=clamp((now-flight.start)/flight.duration,0,1);
    const progress=flight.feet/MAX, endY=292-235*progress,originY=flight.impactY??265;
    const impulse=1-Math.pow(1-p,1.42);
    const x=195+flight.direction*Math.sin(impulse*Math.PI/2)*progress*100;
    const y=originY+(endY-originY)*impulse-Math.sin(p*Math.PI)*(flight.feet>=HOMER?99:65)*progress;
    if(flight.feet>0){ballAt(x,y,12-8*p);$('trail').setAttribute('d','M195 '+originY+' Q'+(195+flight.direction*50)+' '+(y-28)+' '+x+' '+y)}
    $('distance').textContent=Math.round(flight.feet*p)+' FT';
    if(phase==='flight'&&flight.swung){const impulse=clamp((now-flight.start)/115,0,1);$('bat').setAttribute('transform','rotate('+(-62-55*impulse)+' 349 318)');}
    if(p===1){if(phase==='flight')finishFlight();else finishRico();return}frame=requestAnimationFrame(loop);
  }
 }
 function swing(){if(phase!=='pitch')return;const now=performance.now(),error=now-arrive,impactY=137+128*clamp((now-start)/(arrive-start),0,1.23);resolveHit(hit(error),true,impactY)}
 function resolveHit(result,swung=false,impactY=265){
  if(phase!=='pitch')return;cancelAnimationFrame(frame);if(integrated){storedRival=hit(random(-240,240)).feet;if(!bridge.record(players.length,result.feet,storedRival)){restoreRun();message('The pitch could not be saved. Please resume.','loss');return;}}phase='flight';$('target').classList.remove('hot');$('field-msg').textContent=result.feet>=HOMER?'HOME RUN!':result.label;
  message(result.feet?result.label+' · watch it fly!':result.label);if(swung)$('bat').setAttribute('transform','rotate(-62 349 318)');if(result.feet){ballAt(195,impactY,12);crack();}
  else ball.setAttribute('visibility','hidden');
  flight={...result,impactY,swung,start:performance.now(),duration:result.feet?550+result.feet*.8:360,direction:Math.random()<.5?-1:1};
  paint();frame=requestAnimationFrame(loop);
 }
 function finishFlight(){
   if(phase!=='flight')return;
   players.push(flight.feet);
   const rival=integrated?storedRival:hit(random(-240,240)).feet;storedRival=null;
   $('bat').setAttribute('visibility','hidden');$('rico-ready').setAttribute('visibility','visible');$('rico-swing').setAttribute('visibility','hidden');$('trail').setAttribute('d','');$('field-msg').textContent='RICO AT THE PLATE';
   $('rival-line').textContent='“My turn.”';message('Rico bats now. Your next pitch comes automatically.');phase='rivalPitch';
   flight={feet:rival,start:performance.now(),duration:500,direction:Math.random()<.5?-1:1};
   $('distance').textContent='RICO';paint();frame=requestAnimationFrame(loop);
 }
 function finishRico(){
   if(phase!=='rivalFlight')return;
   const rival=flight.feet,score=players.at(-1);rivals.push(rival);
   $('rival-shot').textContent=rival+' FT';$('rival-line').textContent=rival>=HOMER?'“That one’s outta here.”':'“Let’s see your next one.”';
   $('distance').textContent=rival+' FT';
   if(players.length===PITCHES){
     phase='done';const result=winner(players,rivals);$('field-msg').textContent=result==='win'?'YOU WIN':result==='loss'?'RICO WINS':'TIE GAME';
     message((result==='win'?'You win!':result==='loss'?'Rico wins.':'Tie game.')+' Your best '+best(players)+' ft · Rico '+best(rivals)+' ft.',result);paint();
   }else{
     phase='between';nextAt=performance.now()+750;message((score>=HOMER?'HOME RUN! ':score===0?'MISS. ':'HIT. ')+score+' ft · Rico '+rival+' ft. Next pitch coming.');paint();frame=requestAnimationFrame(loop);
   }
 }
 function reset(){cancelAnimationFrame(frame);phase='ready';players=[];rivals=[];flight=null;nextAt=0;pausedAt=null;$('rival-shot').textContent='— FT';$('rival-line').textContent='“You get five pitches. Longest hit wins.”';readyField();message('Start the derby. Tap SWING when the ball reaches the green ring.');paint()}
 function press(){if(pausedAt!==null)return;if(phase==='ready'){readyField();beginPitch()}else if(phase==='pitch')swing();else if(phase==='done'&&!integrated){reset();beginPitch()}}
 action.addEventListener('pointerdown',e=>{if(e.button===0){e.preventDefault();press()}});action.addEventListener('click',e=>{if(e.detail===0)press()});
 $('diamond').addEventListener('pointerdown',e=>{if(e.button===0&&phase==='pitch'){e.preventDefault();swing()}});
 $('reset').addEventListener('click',()=>{if(integrated){bridge.leave();}else reset();});
 document.addEventListener('visibilitychange',()=>{
   if(document.hidden&&['pitch','flight','rivalPitch','rivalFlight','between'].includes(phase)){pausedAt=performance.now();cancelAnimationFrame(frame);paint();$('field-msg').textContent='PAUSED';}
   else if(!document.hidden&&pausedAt!==null){const dt=performance.now()-pausedAt;start+=dt;arrive+=dt;if(flight)flight.start+=dt;nextAt+=dt;pausedAt=null;paint();frame=requestAnimationFrame(loop);}
 });

 $('sound').addEventListener('click',()=>{sound=!sound;$('sound').textContent=sound?'SOUND ON':'SOUND OFF';$('sound').setAttribute('aria-pressed',String(sound));});
 document.addEventListener('keydown',e=>{if(e.code==='Space'&&!e.repeat&&!['BUTTON','SUMMARY'].includes(e.target.tagName)){e.preventDefault();press()}});
 function restoreRun(){
   cancelAnimationFrame(frame);const v=bridge.resume();if(!v){message('Return to Market Run.');return;}
   players=v.players.slice();rivals=v.rivals.slice();startedInRun=v.started;phase=v.done?'done':'ready';flight=null;nextAt=0;pausedAt=null;storedRival=null;readyField();
   $('rival-shot').textContent=rivals.length?rivals.at(-1)+' FT':'— FT';
   if(v.done){const result=winner(players,rivals);$('field-msg').textContent=result==='win'?'YOU WIN':result==='loss'?'RICO WINS':'TIE GAME';message((result==='win'?'You win!':result==='loss'?'Rico wins.':'Tie game.')+' Your best '+best(players)+' ft · Rico '+best(rivals)+' ft.',result);}
   else message(v.started?'Your saved derby is ready to resume.':'Start the derby for $100 game cash. Longest hit wins.');
   paint();
 }
 if(integrated)restoreRun();else reset();
})();
