(() => {
 'use strict';
 const $=id=>document.getElementById(id), STAKE=100, SIDE=50, INITIAL=3000;
 let bridge;try{bridge=window.parent!==window?window.parent.marketDonnieBridge:null}catch(e){}
 if(!bridge){document.querySelector('main').textContent='Open Donnie’s encounter from Market Run.';return;}
 let revision=0,latestValues=[null,null],latestLabel='Ready to roll';
 const cash=n=>'$'+n.toLocaleString('en-US');
 let mode='headsup',names=[],bank=[],shooter=null,contenders=[],high=[],point=0,active=null,busy=false,done=false,wins=0,losses=0,sound=true,audio;
 const reduce=()=>window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 const rollButton=$('roll'), next=$('next'), actions=$('bet-options'), tray=$('dice');
 const spots={1:[5],2:[1,9],3:[1,5,9],4:[1,3,7,9],5:[1,3,5,7,9],6:[1,3,4,6,7,9]};
 const rollDie=()=>Math.floor(Math.random()*6)+1;
 function face(el,n){
   el.replaceChildren();
   for(const p of spots[n]){const pip=document.createElement('span');pip.className='pip';pip.style.gridRow=Math.ceil(p/3);pip.style.gridColumn=(p-1)%3+1;el.append(pip);}
 }
 function clatter(){
   if(!sound)return;
   try{
     const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;
     audio||=new Audio();audio.resume()?.catch(()=>{});
     for(let i=0;i<7;i++){
       const len=Math.floor(audio.sampleRate*.055),buffer=audio.createBuffer(1,len,audio.sampleRate),data=buffer.getChannelData(0);
       for(let k=0;k<len;k++)data[k]=(Math.random()*2-1)*Math.exp(-k/350)*.21;
       const source=audio.createBufferSource(),filter=audio.createBiquadFilter(),gain=audio.createGain();source.buffer=buffer;filter.type='bandpass';filter.frequency.value=1050-i*105;filter.Q.value=1.5;gain.gain.value=i===3?.85:.48;source.connect(filter);filter.connect(gain);gain.connect(audio.destination);source.start(audio.currentTime+[0,.095,.21,.38,.53,.69,.85][i]);
     }
   }catch(e){}
 }

 function name(i){return names[i]||'You'}
 function paint(){
   $('wallet').textContent=cash(bank[0]);$('point').textContent=point||'—';
   $('stake').textContent=cash(active?STAKE*2+(active.side?SIDE*2:0):0);
   $('wins').textContent=wins;$('losses').textContent=losses;
   $('shooter').textContent=shooter===null?'ROLL FOR SHOOTER':shooter===0?'YOU HAVE THE DICE':name(shooter).toUpperCase()+' HAS THE DICE';
   $('seats').replaceChildren(...names.map((n,i)=>{const d=document.createElement('span');d.className='seat'+(shooter===i?' is-shooter':'');const b=document.createElement('b');b.textContent=n;d.append(b,shooter===null&&high[i]!=null?'Rolled '+high[i]:cash(bank[i]));return d;}));
   const choosing=shooter!==null&&!active&&!done&&mode==='circle'&&shooter!==0;
   const need=shooter===null?0:choosing?0:STAKE;
   actions.hidden=!choosing;rollButton.hidden=choosing;
   rollButton.disabled=busy||done||(!active&&bank[0]<need);
   rollButton.textContent=busy?'ROLLING…':done?'ROUND COMPLETE':shooter===null?'ROLL FOR SHOOTER':active?(shooter===0?'ROLL FOR ':'ROLL '+name(shooter).toUpperCase()+' FOR ')+point:shooter===0?'SHOOT · $100':'FADE DONNIE · $100';
   actions.querySelectorAll('button').forEach(b=>b.disabled=busy||(b.dataset.wager!=='sit'&&bank[0]<SIDE));
   next.hidden=!done;next.disabled=busy;
   $('reset').disabled=busy||!!active;$('headsup').disabled=busy||!!active;$('circle').disabled=busy||!!active;
   $('headsup').setAttribute('aria-pressed',String(mode==='headsup'));$('circle').setAttribute('aria-pressed',String(mode==='circle'));
 }
 function setDice(vals,labels){
   latestValues=vals.slice();latestLabel=labels||'Ready to roll';
   const group=vals.length>2;tray.classList.toggle('circle-pick',group);
   for(let i=0;i<4;i++){
     const die=$('die'+(i+1));die.hidden=i>=vals.length;
     if(!die.hidden){if(vals[i])face(die,vals[i]);else die.innerHTML='<b>?</b>';}
   }
   tray.setAttribute('aria-label',labels||'Ready to roll');
 }
 function say(text,outcome=''){ $('result').textContent=text;$('result').dataset.outcome=outcome; }
 function fresh(which,persistNow=true){
   mode=which;names=which==='circle'?['You','Donnie','Local 1','Local 2']:['You','Donnie'];
   bank=names.map((_,i)=>i===0?bridge.cash():INITIAL);shooter=null;contenders=names.map((_,i)=>i);high=names.map(()=>null);
   point=0;active=null;done=false;wins=losses=0;
   setDice(names.map(()=>null));say('Each player rolls one die. Highest roll shoots first.');$('line').textContent='“High roll gets the dice.”';if(persistNow&&!persist())return;paint();
 }
 function snapshot(){
   return {mode,names:names.slice(),bank:bank.slice(),shooter,contenders:contenders.slice(),high:high.slice(),point,active:active?JSON.parse(JSON.stringify(active)):null,done,wins,losses,dice:latestValues.slice(),label:tray.getAttribute('aria-label')||latestLabel,result:$('result').textContent,outcome:$('result').dataset.outcome||'',line:$('line').textContent};
 }
 function restore(s){
   ({mode,names,bank,shooter,contenders,high,point,active,done,wins,losses}=JSON.parse(JSON.stringify(s)));
   setDice(s.dice,s.label);say(s.result,s.outcome);$('line').textContent=s.line;busy=false;paint();
 }
 function persist(){
   const rev=bridge.commit(revision,snapshot());
   if(rev===false){const current=bridge.resume();if(current?.state){revision=current.revision;restore(current.state);}say('The save could not be updated. Try again.','loss');return false;}
   revision=rev;return true;
 }
 function animation(vals,cb,labels){
   busy=true;setDice(vals,labels||'Dice rolling');cb(); // Commit the actual result before the visual delay.
   if(!persist()){busy=false;paint();return;}
   const message=$('result').textContent,outcome=$('result').dataset.outcome;
   const aria=tray.getAttribute('aria-label');
   for(const b of document.querySelectorAll('button'))if(b.id!=='sound')b.disabled=true;
   say('Dice rolling…');tray.classList.add('rolling');tray.setAttribute('aria-label','Dice rolling');clatter();
   function settle(){busy=false;tray.classList.remove('rolling');tray.setAttribute('aria-label',aria);say(message,outcome);paint();}
   if(reduce())settle();else setTimeout(settle,950);
 }
 function pickShooter(){
   if(busy||shooter!==null)return;
   const vals=contenders.map(()=>rollDie());
   animation(vals,()=>{
     high=names.map(()=>null);contenders.forEach((i,j)=>high[i]=vals[j]);
     const max=Math.max(...vals),tied=contenders.filter((i,j)=>vals[j]===max),summary=contenders.map((i,j)=>name(i)+' '+vals[j]).join(' · ');
     if(tied.length===1){shooter=tied[0];say(summary+'. '+(shooter===0?'You shoot first.':name(shooter)+' shoots first.'));$('line').textContent=shooter===0?'“Your dice.”':shooter===1?'“My turn to shoot.”':'“Let him shoot first.”';}
     else{contenders=tied;say(summary+'. Tie for highest. Roll again.');$('line').textContent='“Tie. Roll it again.”';}
     tray.setAttribute('aria-label',summary);
   },contenders.map(i=>name(i)).join(', ')+' roll');
 }
 function makeStake(choice){
   if(shooter===null||busy||active||done)return false;
   const before=bank[0];let faders=[],side=null;
   const others=names.map((_,i)=>i).filter(i=>i!==shooter);
   if(names.length===2){faders=[{i:others[0],amount:STAKE}];}
   else if(shooter===0){faders=others.map((i,j)=>({i,amount:j===0?40:30}));}
   else{
     if(!['fade','do','dont','sit'].includes(choice))return false;
     const npcs=others.filter(i=>i!==0);
     if(choice==='fade')faders=[{i:0,amount:50},...npcs.map(i=>({i,amount:25}))];
     else{
       faders=npcs.map(i=>({i,amount:50}));
       if(choice==='do'||choice==='dont')side={withShooter:choice==='do',i:npcs[0],amount:SIDE};
     }
   }
   let costs=names.map(()=>0);costs[shooter]+=STAKE;for(const f of faders)costs[f.i]+=f.amount;
   if(side){costs[0]+=side.amount;costs[side.i]+=side.amount;}
   if(costs.some((amt,i)=>amt>bank[i])){say('Someone cannot cover the matched bet. Reset practice for a fresh table.','loss');return false;}
   bank=bank.map((v,i)=>v-costs[i]);active={shooter,faders,side,before,description:faders.map(f=>name(f.i)+' '+cash(f.amount)).join(' · ')+(side?' | Side bet '+(side.withShooter?'DO':'DON’T')+' '+cash(side.amount):'')};
   return true;
 }
 function settle(won,sevenOut){
   const a=active,side=a.side;
   if(won)bank[a.shooter]+=STAKE*2;else for(const f of a.faders)bank[f.i]+=f.amount*2;
   if(side)bank[won===side.withShooter?0:side.i]+=side.amount*2;
   const net=bank[0]-a.before;if(net>0)wins++;else if(net<0)losses++;
   const oldShooter=a.shooter;point=0;active=null;done=true;
   if(sevenOut)shooter=(oldShooter+1)%names.length;
   return {net,sevenOut,oldShooter,message:(oldShooter===0?'You':name(oldShooter))+(won?' won.':' lost.')+(net===0?' You broke even.':net>0?' YOU WIN +'+cash(net)+'.':' YOU LOSE −'+cash(-net)+'.')+(sevenOut?' Dice pass to '+(shooter===0?'you':name(shooter))+'.':' Shooter keeps the dice.')};
 }
 function throwRound(choice){
   if(busy||done||shooter===null)return;
   if(!active&&!makeStake(choice))return;
   const a=rollDie(),b=rollDie(),total=a+b,prev=point;
   let outcome=null,sevenOut=false,message='';
   if(!prev){if(total===7||total===11)outcome=true;else if([2,3,12].includes(total))outcome=false;else{message='Point '+total+'. Roll it before a 7.';}}
   else if(total===prev)outcome=true;else if(total===7){outcome=false;sevenOut=true;}else message='Point '+prev+' still stands. Roll again.';
   const current=active.shooter;
   animation([a,b],()=>{
     tray.setAttribute('aria-label','Rolled '+a+' and '+b+', total '+total);
     if(outcome===null){if(!prev)point=total;say(a+' + '+b+' = '+total+' · '+message+' '+active.description,'point');$('line').textContent=prev?'“Point still stands.”':'“There’s your point.”';}
     else{const result=settle(outcome,sevenOut);say(a+' + '+b+' = '+total+' · '+result.message,result.net>0?'win':result.net<0?'loss':'');$('line').textContent=result.sevenOut?'“Pass the dice.”':outcome?'“Good roll.”':'“Same shooter. New bet.”';}
   },(current===0?'You':name(current))+' rolling');
 }
 rollButton.addEventListener('click',()=>{if(shooter===null)pickShooter();else throwRound('fade')});
 actions.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>throwRound(b.dataset.wager)));
 next.addEventListener('click',()=>{if(!busy&&done){done=false;setDice([null,null]);say(shooter===0?(mode==='headsup'?'Your dice. Donnie will match your bet.':'Your dice. The other players will match your bet.'):(mode==='headsup'?'Donnie shoots. Match his $100 game-cash wager.':name(shooter)+' shoots. Match some of the action, take a side bet, or sit out.'));if(persist())paint()}});
 $('reset').addEventListener('click',()=>{if(!busy&&!active)bridge.leave(revision)});
 $('headsup').addEventListener('click',()=>{if(!busy&&!active&&mode!=='headsup')fresh('headsup')});
 $('circle').addEventListener('click',()=>{if(!busy&&!active&&mode!=='circle')fresh('circle')});
 $('sound').addEventListener('click',()=>{sound=!sound;$('sound').textContent=sound?'SOUND ON':'SOUND OFF';$('sound').setAttribute('aria-pressed',String(sound));});
 const saved=bridge.resume();if(saved?.state){revision=saved.revision;restore(saved.state)}else{revision=saved?.revision||0;fresh('headsup');}
})();
