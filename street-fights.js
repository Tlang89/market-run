/* Private encounter prototype: no production save or source is touched. */
(() => {
 const cfg=window.PUSHER_COMBAT_CONFIG;
 if(!cfg||cfg.enabled!==true)return;
 const roster=[
 {id:'donnie',name:'Donnie',image:'donnie-combat-portrait.jpg',style:'Street smarts',special:'Street Luck',speed:150,power:8,heavy:15,range:79,defense:.70,recovery:.27,super:24,desc:'Fast counters and quick recovery.'},
 {id:'perrkey',name:'Perrkey Two Bricks',image:'perrkey_two_bricks.PNG',style:'Kickboxing',special:'Two Bricks Combo',speed:161,power:9,heavy:17,range:112,defense:.82,recovery:.35,super:29,desc:'Long reach and fast combos.'},
 {id:'cake',name:'Cake Jaw Jesse',image:'cake_jaw_jesse.PNG',style:'Power brawler',special:'Cake Breaker',speed:99,power:12,heavy:24,range:82,defense:.75,recovery:.65,super:36,desc:'Heavy hits, slower recovery.'},
 {id:'comedian',name:'The Comedian',image:'comedian-combat-portrait.png',style:'Trickster counter',special:'Joker Wild',speed:142,power:8,heavy:19,range:90,defense:.52,recovery:.33,super:31,desc:'Precise counters and feints.'},
 {id:'connor',name:'Connor Market Man',image:'market_man.png',style:'Technical defense',special:'Market Counter',speed:120,power:9,heavy:17,range:88,defense:.38,recovery:.42,super:29,desc:'Strong guard, measured counters.'},
 {id:'tommy',name:'Tommy Two Toe',image:'tonie.png',style:'Rolling defense',special:'Block Control',speed:108,power:11,heavy:20,range:108,defense:.36,recovery:.60,super:32,desc:'Chair mobility and close defense.'},
 {id:'rico',name:'Rico the Bat',image:'Rico.png',style:'Reach & pressure',special:'Bat Breaker',speed:109,power:10,heavy:23,range:128,defense:.76,recovery:.62,super:35,desc:'Longest reach, heavy windup.'},
 {id:'eddy',name:'Eddy Silent',image:'eddy_silent.png',style:'Pressure fighter',special:'Silent Strike',speed:130,power:11,heavy:21,range:86,defense:.6,recovery:.45,super:33,desc:'Quick burst and tough defense.'}
 ];
 const $=s=>document.querySelector(s),cap=(v,min,max)=>Math.max(min,Math.min(max,v));
 let root=null,match=null,frame=0,keys=new Set(),queued=new Set(),stickKeys=new Set(),stickAmount=0,stickPointer=null,last=0,selectedOpponent=null,activeContext=null;
 let atlas=new Image();atlas.src='combat-atlas.png';let cells=null;
 atlas.onload=()=>{cells=[{"x": 21, "y": 13, "w": 386, "h": 429}, {"x": 474, "y": 12, "w": 379, "h": 430}, {"x": 931, "y": 11, "w": 366, "h": 431}, {"x": 1364, "y": 11, "w": 392, "h": 430}, {"x": 23, "y": 449, "w": 366, "h": 435}, {"x": 466, "y": 458, "w": 362, "h": 428}, {"x": 902, "y": 450, "w": 398, "h": 435}, {"x": 1353, "y": 449, "w": 397, "h": 435}]};
 const portraits=Object.fromEntries(roster.map(f=>{let i=new Image();i.src=f.image;return [f.id,i]}));
 let bg=new Image();
 const HAND_KEY='pusher_street_fights_handedness_v1';
 let handedness='right';try{if(localStorage.getItem(HAND_KEY)==='left')handedness='left'}catch{}
 function handPicker(){return '<div class="sf-hands" role="group" aria-label="Choose your dominant hand"><span>CONTROL HAND</span><div><button type="button" data-hand="left" aria-pressed="'+(handedness==='left')+'">Left</button><button type="button" data-hand="right" aria-pressed="'+(handedness==='right')+'">Right</button></div><small class="sf-hand-description">'+(handedness==='left'?'Attack buttons left · joystick right':'Joystick left · attack buttons right')+'</small></div>'}
 function setHand(value){
  if(value!=='left'&&value!=='right')return;
  if(value===handedness)return;
  handedness=value;try{localStorage.setItem(HAND_KEY,value)}catch{}
  if(root){root.classList.toggle('sf-left-handed',value==='left');root.querySelectorAll('[data-hand]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.hand===value)));const d=root.querySelector('.sf-hand-description');if(d)d.textContent=value==='left'?'Attack buttons left · joystick right':'Joystick left · attack buttons right'}
  if(match&&!match.done){keys.clear();queued.clear();clearStick();if(!match.awaiting){match.paused=true;const button=document.querySelector('#sf-pause');if(button)button.textContent='Resume'}}
 }
 // Each character's action atlas is drawn as genuinely different full-body poses.
 const poseManifest=window.PUSHER_COMBAT_POSES||{};
 const poseSheets=(poseManifest.sheets||[]).map(src=>{const im=new Image();im.src=src;return im});
 const moveLabels={
 donnie:['Jab','Uppercut'],perrkey:['Front kick','Roundhouse'],cake:['Straight punch','Heavy hook'],
 comedian:['Quick strike','Wild sweep'],connor:['Jab','Counter hook'],tommy:['Quick jab','Power strike'],
 rico:['Quick strike','Bat swing'],eddy:['Straight punch','Uppercut']};
 function actionIcon(kind){
 // Original, high-contrast engraved button pictograms. Labels remain available to assistive tech.
 const art={
  fist:'<path d="M5 24 2 18v-5c0-1.6 1.2-3 2.8-3H7V6.8C7 5.2 8.1 4 9.6 4c1.3 0 2.2.8 2.4 2V5c0-1.6 1.1-3 2.8-3C16.3 2 17.5 3.2 17.5 5v1c.5-1.3 1.6-2 2.8-1.7 1.5.2 2.3 1.5 2.3 3V9c1.4-.5 3 .5 3 2.1v4.2c0 3.8-2.5 6.8-5.4 9.2L18 27H9Z" fill="currentColor" stroke="currentColor" stroke-linejoin="round" stroke-width="1.1"/><path d="M7.5 11v4m4-9v7m4.8-8v8m4.6-5v6M4.5 13.2 11 13c2.2 0 3.4 1.3 3.3 3-.1 1.6-1.5 2.7-3.2 2.7H8.7l3.5 3" fill="none" stroke="#fff5cc" stroke-linecap="round" stroke-width="1.7" opacity=".8"/>',
  uppercut:'<g transform="rotate(-27 14 14)"><path d="M5 24 2 18v-5c0-1.6 1.2-3 2.8-3H7V6.8C7 5.2 8.1 4 9.6 4c1.3 0 2.2.8 2.4 2V5c0-1.6 1.1-3 2.8-3C16.3 2 17.5 3.2 17.5 5v1c.5-1.3 1.6-2 2.8-1.7 1.5.2 2.3 1.5 2.3 3V9c1.4-.5 3 .5 3 2.1v4.2c0 3.8-2.5 6.8-5.4 9.2L18 27H9Z" fill="currentColor" stroke="currentColor" stroke-width="1.1" stroke-linejoin="round"/><path d="M7.5 11v4m4-9v7m4.8-8v8m4.6-5v6M4.5 13.2 11 13c2.2 0 3.4 1.3 3.3 3-.1 1.6-1.5 2.7-3.2 2.7H8.7l3.5 3" fill="none" stroke="#ffe0cd" stroke-linecap="round" stroke-width="1.7" opacity=".8"/></g>',
  boot:'<path d="M6 2h11l-1 10c0 1.2.6 2 1.9 2.4l6.2 2.1c1.2.4 2.9 1.6 2.9 4.2V25H2v-7l4-8Z" fill="currentColor" stroke="currentColor" stroke-linejoin="round" stroke-width="1.2"/><path d="M3 21h23M8 7h7M8 9.8h7M8 12.5h6M17 17l6.3 2" stroke="#fff3ce" stroke-width="1.8" stroke-linecap="round" fill="none" opacity=".8"/>',
  kick:'<g transform="rotate(-27 14 14)"><path d="M6 2h11l-1 10c0 1.2.6 2 1.9 2.4l6.2 2.1c1.2.4 2.9 1.6 2.9 4.2V25H2v-7l4-8Z" fill="currentColor" stroke="currentColor" stroke-linejoin="round" stroke-width="1.2"/><path d="M3 21h23M8 7h7M8 9.8h7M8 12.5h6M17 17l6.3 2" stroke="#ffe8dc" stroke-width="1.8" stroke-linecap="round" fill="none" opacity=".8"/></g>',
  shield:'<path d="m14 1 12 5v8c0 6.6-5.7 10.8-12 14C7.7 24.8 2 20.6 2 14V6Z" fill="currentColor"/><path d="M14 5 22 8v5.5c0 4.6-3.7 7.7-8 10.2-4.3-2.5-8-5.6-8-10.2V8Z" fill="none" stroke="#ddf5ff" stroke-width="1.7"/><path d="m8.7 14 3.5 3.6 7.1-8" fill="none" stroke="#ddf5ff" stroke-width="2.5" stroke-linecap="square" stroke-linejoin="round"/>',
  bolt:'<path d="M16 1 3.4 16.7h10.2L11.9 27 25.3 10.8H15.1Z" fill="currentColor" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/><path d="m16 4-8 10.9h8L14 22" stroke="#e6ffdc" stroke-width="1.5" fill="none" opacity=".7" stroke-linecap="round"/>',
  baton:'<path d="m3.3 24 2.5 2.5 4.3-4.1 13.4-12.5c3.4-3.2 4.5-6.5 2.3-8.5-2-1.8-5.2-.6-8.3 2.7L5.8 19.6l-3 3Z" fill="currentColor" stroke="currentColor" stroke-linejoin="round"/><path d="m6 20 3 3m7-13 6-6" stroke="#ffdfbf" stroke-width="1.6" fill="none" stroke-linecap="round"/>'
 };
 const icon=art[kind]||art.fist;
 return '<svg class="sf-action-symbol" data-icon="'+kind+'" aria-hidden="true" viewBox="0 0 28 28" focusable="false">'+icon+'</svg>';
 }
 function attackIcon(f,heavy){if(f.id==='perrkey')return actionIcon(heavy?'kick':'boot');if(f.id==='rico'&&heavy)return actionIcon('baton');return actionIcon(heavy?'uppercut':'fist')}
 function poseName(a){
  if(a.flash>0||a.stun>0)return 'hit';
  if(a.guard)return 'block';
  if(a.attack){const at=a.attack, strikeStart=at.wind*.60;
   if(at.elapsed<strikeStart)return 'windup';
   if(at.elapsed<=at.duration-.045)return at.type==='light'?'quick':at.type==='special'?'special':'heavy';
   return 'windup';
  }
  if(a.move)return Math.floor(performance.now()/135)%2===0?'walk':'walk2';
  return 'idle';
 }
 function poseFrame(a,name){
  if(name==='idle')return null;
  const f=poseManifest.frames?.[a.f.id]?.[name];
  if(!f)return null;
  const im=poseSheets[f.sheet];return im?.complete&&im.naturalWidth?{im,c:f}:null;
 }
 if(cfg.lab){const banner=document.createElement('div');banner.id='sf-banner';banner.textContent='PRIVATE STREET FIGHTS TEST · ARCADE CONTROLS';document.body.append(banner);}
 function screen(html,cls=''){if(root)root.remove();root=document.createElement('div');root.className='sf-overlay';root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.innerHTML='<section class="sf-shell '+cls+'">'+html+'</section>';document.body.append(root);root.classList.toggle('sf-left-handed',handedness==='left');root.querySelectorAll('[data-hand]').forEach(b=>b.onclick=()=>setHand(b.dataset.hand));return root;}
 function dismiss(){cancelAnimationFrame(frame);match=null;keys.clear();queued.clear();clearStick();root?.remove();root=null;activeContext=null}
 const find=id=>roster.find(x=>x.id===id);
 function portrait(f,cls){return f.id==='donnie'?'<span aria-hidden="true" class="'+cls+' sf-donnie-face"></span>':'<img class="'+cls+'" src="'+f.image+'" alt="">'}
 function card(f,disabled=false){return '<button class="sf-card" data-id="'+f.id+'" '+(disabled?'disabled':'')+'>'+portrait(f,'sf-cardimg')+'<strong>'+f.name+'</strong><span>'+f.style+'</span></button>'}
 function chooseOpponent(){screen('<div><div class="sf-kicker">Market Run / encounter lab</div><h1 class="sf-heading">Street encounters</h1></div><p class="sf-copy">64 action frames, eight distinct styles, arcade joystick. Pick an encounter. No cash, condition or heat changes in this lab. Real hostile encounters inside your test run have consequences.</p>'+handPicker()+'<div class="sf-roster">'+roster.map(f=>card(f)).join('')+'</div><button data-close>Back to Market Run</button>');
 root.querySelectorAll('[data-id]').forEach(b=>b.onclick=()=>selectPlayer(b.dataset.id,{lab:true,friendly:true}));$('[data-close]').onclick=dismiss}
 function selectPlayer(opponent,context){selectedOpponent=find(opponent);activeContext=context;const f=selectedOpponent;
 screen('<div><div class="sf-kicker">'+(context.lab?'Encounter lab':context.redemption?'Redemption fight':context.friendly?'Training':context.story?.mandatory?'MUST WIN · Story conflict':'Street encounter')+' · '+city+'</div><h1 class="sf-heading">'+f.name+' awaits</h1></div><p class="sf-copy">'+f.style+' • '+f.desc+' Choose your fighter. '+(context.redemption?'Win once to recover '+money(context.redemption.amount)+' game cash. Selecting a fighter uses your single redemption attempt; no additional loss.':context.lab||context.friendly?'No financial or health consequences.':context.story?.mandatory?'Win to unlock the next chapter. Defeat, draw or retreat keeps this challenge active and costs condition, cash and heat.':'Winning protects your cash; a loss or retreat costs condition, cash and heat.')+'</p>'+handPicker()+'<div class="sf-roster">'+roster.map(x=>card(x,x.id===opponent)).join('')+'</div><button data-close>Back</button>');
 root.querySelectorAll('[data-id]').forEach(b=>b.onclick=()=>startFight(b.dataset.id,opponent,context));$('[data-close]').onclick=()=>{dismiss();if(context.lab)chooseOpponent();else if(context.story?.mandatory)resumeStoryConflict()};}
 function hud(f,side){return '<div class="sf-fighter '+(side?'sf-right':'')+'">'+portrait(f,'sf-face')+'<div><div class="sf-role">'+(side?'OPPONENT':'YOU')+'</div><div class="sf-name">'+f.name+'</div><div class="sf-style">'+f.style+'</div><div class="sf-health"><i id="sf-h'+side+'"></i></div><div class="sf-super"><i id="sf-s'+side+'" style="width:0%"></i></div></div></div>'}
 function fighter(f,x,initial=100){return {f,x,hp:initial,meter:0,cool:0,stun:0,guard:false,move:0,attack:null,flash:0,combo:0}}
 function startFight(id,enemy,context){const a=find(id),b=find(enemy);if(context.redemption&&!storyApi()?.startRedemption(enemy,context.redemption)){dismiss();renderAll();return;}activeContext=context;keys.clear();queued.clear();clearStick();
 screen('<div class="sf-top"><div class="sf-kicker">The PU$HER · Street Fights</div><div class="sf-copy">'+city+' · Day '+day+' · '+(context.lab?'Preview encounter':context.redemption?'Win back your lost game cash':context.friendly?'Training match':'Your run is on the line')+'</div>'+handPicker()+'</div><div class="sf-hud">'+hud(a,0)+'<div class="sf-clock"><small>ROUND 1</small><span id="sf-time">45</span></div>'+hud(b,1)+'</div><div class="sf-arena"><canvas id="sf-canvas" width="800" height="450" aria-label="Fighting arena"></canvas><div class="sf-flash" id="sf-message">READY?</div><button class="sf-primary sf-startfight" id="sf-startfight">START FIGHT</button></div><div class="sf-controls sf-arcade" aria-label="Arcade fight controls"><section class="sf-control-group sf-move-pad" aria-label="Left thumb joystick"><div class="sf-pad-label">MOVE</div><div class="sf-stick-area" id="sf-joystick" tabindex="0" role="group" aria-label="Arcade joystick. Drag left or right to move, down to guard. Keyboard A and D or arrow keys."><div class="sf-stick-base"></div><span class="sf-stick-arrow sf-stick-left" aria-hidden="true">◀</span><span class="sf-stick-arrow sf-stick-right" aria-hidden="true">▶</span><span class="sf-stick-arrow sf-stick-down" aria-hidden="true">▼</span><span class="sf-stick-shaft"></span><span class="sf-stick-ball"></span></div><div class="sf-stick-caption"><span id="sf-stick-feedback">DRAG TO MOVE</span><small>↓ Guard · Click feedback <b class="sf-key-hint">· A / D / S / Space · Q/E hand · Esc pause</b></small></div></section><section class="sf-control-group sf-attack-pad" aria-label="Right thumb attacks"><div class="sf-pad-label">FIGHT</div><div class="sf-round-grid"><div class="sf-round-slot sf-guard-slot"><button data-input="guard" aria-label="Hold guard">'+actionIcon('shield')+'<span>GUARD</span></button><small>Hold <b class="sf-key-hint">· Space</b></small></div><div class="sf-round-slot sf-super-slot"><button data-input="special" aria-label="Special: '+a.special+'">'+actionIcon('bolt')+'<span>SUPER</span></button><small>'+a.special+' <b class="sf-key-hint">· L</b></small></div><div class="sf-round-slot sf-light-slot"><button data-input="light" aria-label="Quick: '+moveLabels[a.id][0]+'">'+attackIcon(a,false)+'<span>QUICK</span></button><small>'+moveLabels[a.id][0]+' <b class="sf-key-hint">· J</b></small></div><div class="sf-round-slot sf-heavy-slot"><button data-input="heavy" aria-label="Heavy: '+moveLabels[a.id][1]+'">'+attackIcon(a,true)+'<span>HEAVY</span></button><small>'+moveLabels[a.id][1]+' <b class="sf-key-hint">· K</b></small></div></div></section></div><div class="sf-bottom"><span class="sf-badge" id="sf-tip">Drag stick · tap attacks</span><button id="sf-pause">Pause</button><button id="sf-retreat">Retreat</button></div>','sf-play');
 bg=new Image();bg.src=cityBg[city]||'chicago_street.png';
 match={p:fighter(a,260,100),e:fighter(b,540,100),context,time:45,ready:1.25,awaiting:true,enemyDelay:1.3,notice:'READY?',nt:1.25,paused:false,done:false,particles:[],result:null};
 function arm(){if(match?.awaiting){match.awaiting=false;match.ready=1.25;$('#sf-startfight')?.remove();notice('GET READY!',1.25);}}
 $('#sf-startfight').onclick=arm;installStick(arm);
 root.querySelectorAll('[data-input]').forEach(el=>{
 const code=el.dataset.input;
 el.addEventListener('pointerdown',ev=>{ev.preventDefault();arm();el.setPointerCapture?.(ev.pointerId);keys.add(code);if(['light','heavy','special'].includes(code))queued.add(code);el.classList.add('is-down')});
 const release=()=>{keys.delete(code);el.classList.remove('is-down')};
 el.addEventListener('pointerup',release);el.addEventListener('pointercancel',release);el.addEventListener('lostpointercapture',release);
 el.addEventListener('click',ev=>{if(ev.detail===0&&!['left','right','guard'].includes(code)){arm();queued.add(code)}});
 });
 $('#sf-pause').onclick=()=>{if(!match||match.done||match.awaiting)return;match.paused=!match.paused;keys.clear();queued.clear();clearStick();$('#sf-pause').textContent=match.paused?'Resume':'Pause';$('#sf-message').textContent=match.paused?'PAUSED':'FIGHT!'};
 $('#sf-retreat').onclick=()=>{if(match&&!match.done&&confirm('Retreat from this encounter?'))finish('retreat')};
 last=performance.now();cancelAnimationFrame(frame);frame=requestAnimationFrame(tick);
 }
 // A short, non-musical mechanical microswitch click. Uses the game's existing Web Audio engine.
 let detentBuffer=null,detentAudioContext=null,detentVisualTimer=0;
 function detentSound(released){
   try{initAudio();const ac=audioCtx;if(!ac)return;
    const play=()=>{
     if(detentAudioContext!==ac||!detentBuffer){
      const rate=ac.sampleRate,count=Math.round(rate*.045);
      detentBuffer=ac.createBuffer(1,count,rate);detentAudioContext=ac;
      const samples=detentBuffer.getChannelData(0);let seed=0x32ae11,previous=0;
      for(let i=0;i<count;i++){
       seed=(Math.imul(seed,1664525)+1013904223)>>>0;
       const t=i/rate,white=(seed/4294967295)*2-1;
       const edge=white-previous*.70;previous=white;
       const click=Math.exp(-t*420)*edge*.72;
       const secondary=t>.008?Math.exp(-(t-.008)*470)*white*.20:0;
       const body=Math.sin(2*Math.PI*510*t)*Math.exp(-t*220)*.15;
       samples[i]=Math.max(-.94,Math.min(.94,click+secondary+body));
      }
     }
     const src=ac.createBufferSource(),gain=ac.createGain();
     src.buffer=detentBuffer;src.playbackRate.value=released?.84:1;gain.gain.value=released?.15:.21;
     src.connect(gain);gain.connect(ac.destination);src.start();
    };
    if(ac.state==='suspended')ac.resume().then(play).catch(()=>{});else if(ac.state==='running')play();
   }catch{/* Sound is optional; never interrupt movement on an unsupported or muted device. */}
 }
 function detentFeedback(el,released,pointerType){
   if(!el)return;
   detentSound(released);
   if(pointerType==='touch'&&typeof navigator.vibrate==='function'){try{navigator.vibrate(released?5:8)}catch{}}
   el.classList.add('sf-detent-click');clearTimeout(detentVisualTimer);detentVisualTimer=setTimeout(()=>el.classList.remove('sf-detent-click'),85);
 }
 const held=code=>keys.has(code)||stickKeys.has(code);
 function clearStick(click=false,pointerType){stickKeys.clear();stickAmount=0;stickPointer=null;const el=document.querySelector('#sf-joystick');if(el){if(click&&el.dataset.direction&&el.dataset.direction!=='neutral')detentFeedback(el,true,pointerType);el.style.setProperty('--jx','0px');el.style.setProperty('--jy','0px');el.dataset.direction='neutral';const feedback=document.querySelector('#sf-stick-feedback');if(feedback)feedback.textContent='DRAG TO MOVE'}}
 function installStick(arm){
  const el=document.querySelector('#sf-joystick'), feedback=document.querySelector('#sf-stick-feedback');if(!el)return;
  function track(ev){const b=el.getBoundingClientRect(),dx=ev.clientX-(b.left+b.width/2),dy=ev.clientY-(b.top+b.height/2),max=Math.max(20,Math.min(b.width,b.height)*.28),len=Math.hypot(dx,dy),factor=len>max?max/len:1;
   const x=dx*factor,y=dy*factor;el.style.setProperty('--jx',x.toFixed(1)+'px');el.style.setProperty('--jy',y.toFixed(1)+'px');
   const prior=el.dataset.direction||'neutral';stickKeys.clear();let dir='neutral';
   const dead=max*(prior==='neutral'?.23:.16);
   if(dy>dead&&Math.abs(dy)>Math.abs(dx)*(prior==='guard'?.90:1.12)){stickKeys.add('guard');dir='guard';stickAmount=0}
   else if(Math.abs(dx)>dead){dir=dx<0?'left':'right';stickKeys.add(dir);stickAmount=Math.min(1,Math.abs(dx)/max)}
   else stickAmount=0;
   if(dir!==prior)detentFeedback(el,dir==='neutral',ev.pointerType);el.dataset.direction=dir;feedback.textContent=dir==='guard'?'GUARDING':dir==='left'?'MOVE LEFT':dir==='right'?'MOVE RIGHT':'DRAG TO MOVE';
  }
  el.addEventListener('pointerdown',ev=>{if(stickPointer!==null||ev.pointerType==='mouse'&&ev.button!==0)return;ev.preventDefault();try{initAudio()}catch{}arm();stickPointer=ev.pointerId;try{el.setPointerCapture?.(ev.pointerId)}catch{}track(ev)});
  el.addEventListener('pointermove',ev=>{if(ev.pointerId!==stickPointer)return;ev.preventDefault();track(ev)});
  const release=ev=>{if(ev.pointerId===stickPointer)clearStick(ev.type==='pointerup',ev.pointerType)};
  el.addEventListener('pointerup',release);el.addEventListener('pointercancel',release);el.addEventListener('lostpointercapture',release);
 }
 const map={a:'left',d:'right',ArrowLeft:'left',ArrowRight:'right',s:'guard',ArrowDown:'guard',' ':'guard',j:'light',k:'heavy',l:'special'};
 window.addEventListener('keydown',e=>{if(!match||match.done)return;if(['INPUT','TEXTAREA','SELECT'].includes(e.target?.tagName))return;if(e.key==='Escape'){e.preventDefault();if(!e.repeat)$('#sf-pause')?.click();return;}if(!e.repeat&&['q','e'].includes(e.key.toLowerCase())){e.preventDefault();setHand(e.key.toLowerCase()==='q'?'left':'right');return;}if(match.paused)return;const k=map[e.key]||map[e.key.toLowerCase()];if(k){e.preventDefault();e.stopImmediatePropagation();if(match.awaiting)document.querySelector('#sf-startfight')?.click();keys.add(k);if(['light','heavy','special'].includes(k))queued.add(k)}},true);
 window.addEventListener('keyup',e=>{const k=map[e.key]||map[e.key.toLowerCase()];if(k)keys.delete(k)},true);window.addEventListener('blur',()=>{keys.clear();clearStick()});document.addEventListener('visibilitychange',()=>{if(document.hidden&&match&&!match.done){keys.clear();clearStick();match.paused=true;const p=$('#sf-pause');if(p)p.textContent='Resume'}});
 function begin(a,type){if(a.cool>0||a.stun>0||a.attack||a.guard)return false;if(type==='special'&&a.meter<100)return false;
 const heavy=type==='heavy',special=type==='special';
 a.attack={type,wind:special?.31:heavy?.46:.25,elapsed:0,hit:false,duration:special?.82:heavy?.84:.50};
 if(special)a.meter=0;
 if(a===match.e)notice(special?a.f.special:heavy?'HEAVY INCOMING':'QUICK STRIKE',.55);
 return true}
 function notice(text,d=1){match.notice=text;match.nt=d;}
 function impact(a,b,at){
 const heavy=at.type==='heavy',special=at.type==='special',range=a.f.range+94+(heavy?27:special?45:0);
 if(Math.abs(a.x-b.x)>range){if(a===match.p)notice('OUT OF RANGE',.6);return}
 const blocked=b.guard&&!b.attack;let raw=special?a.f.super:heavy?a.f.heavy:a.f.power;
 if(blocked){raw=Math.max(1,Math.round(raw*b.f.defense*.48));b.meter=cap(b.meter+15,0,100)}
 else{b.stun=heavy?.36:special?.52:.15;b.attack=null;b.flash=.25;b.x=cap(b.x+Math.sign(b.x-a.x)*(special?32:heavy?19:10),55,745)}
 b.hp=cap(b.hp-raw,0,100);a.meter=cap(a.meter+(special?0:heavy?22:16),0,100);if(a===match.p)notice(blocked?'BLOCKED':special?a.f.special.toUpperCase():heavy?'HEAVY HIT':'HIT',.6);
 else if(blocked)notice('GUARD!',.6);else notice('TAKE COVER',.5);
 match.particles.push({x:(a.x+b.x)/2,y:295,t:.25,color:blocked?'#73d4ff':special?'#ffba42':'#fff1ca'});
 }
 function stepFighter(a,b,dt){a.cool=Math.max(0,a.cool-dt);a.stun=Math.max(0,a.stun-dt);a.flash=Math.max(0,a.flash-dt);if(a.attack){let at=a.attack;at.elapsed+=dt;if(at.elapsed>=at.wind&&!at.hit){at.hit=true;impact(a,b,at)}if(a.attack===at&&at.elapsed>=at.duration){a.attack=null;a.cool=a.f.recovery*(at.type==='light'?.50:1)}}}
 function step(dt){
 const m=match;if(m.awaiting)return;if(m.ready>0){m.ready-=dt;if(m.ready<=0)notice('FIGHT!',.8);return}
 m.time-=dt;m.nt-=dt;
 const p=m.p,e=m.e;
 p.guard=held('guard')&&!p.attack&&!p.stun;
 p.move=0;if(!p.attack&&!p.guard&&!p.stun){p.move=(held('right')?1:0)-(held('left')?1:0);const amount=stickKeys.has(p.move>0?'right':'left')&&!keys.has(p.move>0?'right':'left')?Math.max(.35,stickAmount):1;p.x=cap(p.x+p.move*p.f.speed*dt*amount,55,745);for(const a of ['special','heavy','light']){if(keys.has(a)||queued.has(a)){const started=begin(p,a);if(started||a==='special'&&p.meter<100)queued.delete(a);if(started)break}}}
 e.guard=false;e.move=0;m.enemyDelay-=dt;
 if(!e.attack&&!e.stun){
 const d=Math.abs(e.x-p.x),dir=Math.sign(p.x-e.x);
 if(p.attack&&d<e.f.range+119&&Math.random()<dt*(e.f.defense<.6?5:2)){e.guard=true;m.enemyDelay=Math.max(m.enemyDelay,.3)}
 else if(d>(e.f.range+94)*.91){e.move=dir;e.x=cap(e.x+dir*e.f.speed*.76*dt,55,745)}
 else if(m.enemyDelay<=0){const type=e.meter>=100?'special':Math.random()<.43?'heavy':'light';begin(e,type);m.enemyDelay=(m.context.lab?1.0:.60)+Math.random()*.60}
 }
 if(Math.abs(p.x-e.x)<151){let sign=p.x<=e.x?1:-1;const mid=(p.x+e.x)/2;p.x=cap(mid-76*sign,52,748);e.x=cap(mid+76*sign,52,748)}
 stepFighter(p,e,dt);stepFighter(e,p,dt);
 m.particles=m.particles.filter(v=>(v.t-=dt)>0);
 if(p.hp<=0||e.hp<=0||m.time<=0){finish(p.hp>e.hp?'win':p.hp===e.hp?'draw':'loss');}
 }
 function draw(){const cv=$('#sf-canvas');if(!cv||!match)return;const ctx=cv.getContext('2d');if(!ctx)return;const m=match;ctx.clearRect(0,0,800,450);if(bg.complete&&bg.naturalWidth){const scale=Math.max(800/bg.naturalWidth,450/bg.naturalHeight);ctx.drawImage(bg,(800-bg.naturalWidth*scale)/2,(450-bg.naturalHeight*scale)/2,bg.naturalWidth*scale,bg.naturalHeight*scale)}else{ctx.fillStyle='#181a23';ctx.fillRect(0,0,800,450)}
 let g=ctx.createLinearGradient(0,0,0,450);g.addColorStop(0,'#03040b66');g.addColorStop(.50,'#09080c00');g.addColorStop(1,'#050508d9');ctx.fillStyle=g;ctx.fillRect(0,0,800,450);
 function sprite(a,b){let dir=Math.sign(b.x-a.x)||1,idx=roster.indexOf(a.f),at=a.attack,phase=at?Math.sin(Math.min(1,at.elapsed/at.duration)*Math.PI):0;let dx=a.x+dir*phase*(at?.type==='heavy'?34:22),dy=382+(a.move?Math.sin(performance.now()/60)*2:0);
 ctx.fillStyle='#0009';ctx.beginPath();ctx.ellipse(a.x,395,60,10,0,0,Math.PI*2);ctx.fill();
 ctx.save();ctx.translate(dx,dy);ctx.scale(dir,1);if(a.flash>.17)ctx.filter='brightness(1.35)';if(a.guard)ctx.rotate(-.08);
 const pose=poseName(a),f=poseFrame(a,pose);
 if(f){const c=f.c;let h=(a.f.id==='tommy'?211:240)*(c.scale||1),w=h*c.w/c.h;
  if(pose==='hit')ctx.rotate(-.035);
  // Keep feet anchored and shift the attack's extended limb forward.
  const anchor=(c.anchor??.5)*w,lift=(c.lift||0)*(a.f.id==='tommy'?211:240);
  ctx.save();
  if(c.polygon?.length){ctx.beginPath();c.polygon.forEach(([x,y],i)=>{const sx=-anchor+x/c.w*w,sy=-h-lift+y/c.h*h;i?ctx.lineTo(sx,sy):ctx.moveTo(sx,sy)});ctx.closePath();ctx.clip();}
  ctx.drawImage(f.im,c.x,c.y,c.w,c.h,-anchor,-h-lift,w,h);ctx.restore();
 }else if(cells&&atlas.complete&&atlas.naturalWidth){let c=cells[idx],h=a.f.id==='tommy'?211:240,w=h*c.w/c.h;ctx.drawImage(atlas,c.x,c.y,c.w,c.h,-w/2,-h,w,h)}
 else{let i=portraits[a.f.id];if(i.complete&&i.naturalWidth){ctx.save();ctx.beginPath();ctx.roundRect(-53,-172,106,172,9);ctx.clip();ctx.drawImage(i,-53,-172,106,172);ctx.restore()}}
 ctx.restore();
 if(a.guard){ctx.strokeStyle='#81c5fa99';ctx.lineWidth=4;ctx.beginPath();ctx.ellipse(a.x,282,62,89,0,0,Math.PI*2);ctx.stroke()}
 if(at&&phase>.6){ctx.strokeStyle=at.type==='special'?({donnie:'#ffc349',perrkey:'#ff5798',cake:'#ff744d',comedian:'#c099ff',connor:'#65d8ef',tommy:'#ecd16f',rico:'#ff9d50',eddy:'#99caff'}[a.f.id]):'#f5e2b09e';ctx.lineWidth=at.type==='special'?9:5;ctx.beginPath();ctx.arc(a.x+dir*45,300,45,dir>0?-1.1:2.1,dir>0?.9:4.0);ctx.stroke()}
 }
 sprite(m.p,m.e);sprite(m.e,m.p);cv.dataset.playerPose=poseName(m.p);cv.dataset.opponentPose=poseName(m.e);cv.dataset.poseFrames=String(poseSheets.filter(i=>i.complete&&i.naturalWidth).length*16);
 for(const part of m.particles){ctx.strokeStyle=part.color;ctx.lineWidth=3;for(let i=0;i<9;i++){const angle=i*Math.PI*2/9,r=(.25-part.t)*105;ctx.beginPath();ctx.moveTo(part.x+Math.cos(angle)*r,part.y+Math.sin(angle)*r);ctx.lineTo(part.x+Math.cos(angle)*(r+16),part.y+Math.sin(angle)*(r+16));ctx.stroke()}}
 for(const [n,a] of [[0,m.p],[1,m.e]]){$('#sf-h'+n).style.width=a.hp+'%';$('#sf-s'+n).style.width=a.meter+'%'}
 $('#sf-time').textContent=Math.max(0,Math.ceil(m.time));$('#sf-message').textContent=m.awaiting?'CHOOSE YOUR MOMENT':m.paused?'PAUSED':m.nt>0?m.notice:'';$('[data-input="special"]').disabled=m.p.meter<100;$('#sf-tip').textContent=m.p.meter>=100?'SUPER READY!': 'Super '+Math.round(m.p.meter)+'% · Guard then counter';
 }
 function tick(ts){if(!match||match.done)return;let dt=Math.min(.048,Math.max(0,(ts-last)/1000));last=ts;if(!match.paused)step(dt);if(match&&!match.done){draw();frame=requestAnimationFrame(tick)}}
 function finish(result){const m=match;if(!m||m.done)return;m.done=true;cancelAnimationFrame(frame);keys.clear();clearStick();
 const c=m.context,win=result==='win',friendly=c.lab||c.friendly||c.redemption;let impactText=c.lab?'Preview only. Your run is unchanged.':'Training. Your run is unchanged.',applied=false;
 const loss=Math.round((100-m.p.hp)*.12)+(win?0:result==='retreat'?3:6),heatGain=win?4:result==='retreat'?5:10;let cashLoss=win?0:Math.min(cash,result==='retreat'?150:350);
 if(!friendly){health=Math.max(0,health-loss);heat+=heatGain;cash-=cashLoss;applied=true;impactText='Condition −'+loss+' · Heat +'+heatGain+' · Cash −'+money(cashLoss);log('Street fight vs '+selectedOpponent.name+': '+result+'. '+impactText,win?'good':'bad');saveGame(false);}
 if(c.redemption){const recovered=storyApi()?.finishRedemption(selectedOpponent.id,result,c.story)||0;impactText=recovered?'Recovered '+money(recovered)+' game cash.':'Redemption used. No additional cash lost.';}
 else if(c.story&&!c.lab)window.marketStreetStory?.finish(c.story,result,friendly);
 screen('<div class="sf-res"><div class="sf-kicker">'+(c.lab?'Encounter test':c.redemption?'Redemption complete':c.friendly?'Training complete':'Street encounter complete')+'</div><h2>'+({win:'Victory',loss:'Defeat',draw:'Draw',retreat:'Retreated'}[result])+'</h2><p>'+m.p.f.name+' '+Math.round(m.p.hp)+'% · '+m.e.f.name+' '+Math.round(m.e.hp)+'%</p><p>'+impactText+'</p>'+(c.story?'<div class="sf-story-ending">'+(win?(c.story.mandatory?'CHAPTER CLEARED · The next move is yours.':'Your reputation changes.'):c.story.mandatory?'CHALLENGE UNRESOLVED · You must win to continue.':'The street remembers the outcome.')+'</div>':'')+'<button class="sf-primary" data-return>'+(c.lab?'Back to encounter lab':c.story?.mandatory&&!win?'Return to challenge':'Return to Market Run')+'</button></div>');
 $('[data-return]').onclick=()=>{dismiss();if(c.lab){chooseOpponent()}else if(c.redemption){closePanel();renderAll()}else if(applied){closePanel();brokeCheck('street fight');renderAll()}else if(c.pressure){closePanel();renderAll()}};
 }
 // Approved comic sheets, in their original order. Append later approved pages here.
 const comicPages=[
   {page:0,label:'Cover',file:'market-comic-00.webp'},
   {page:1,label:'Page 1',file:'market-comic-01.webp'}
 ];
 const comicMax=()=>Math.max(...comicPages.map(p=>p.page));
 const comicUnlocked=()=>Math.min(comicMax(),Math.max(0,window.marketComicProgress?.getUnlocked()||0));
 let comicLastViewed=0;
 // Book mode occupies the viewport; native vertical scrolling keeps all text and artwork readable.
 function bookGestures(stage,prev,next){
   root.classList.add('sf-book-open');stage.tabIndex=0;
   let start=null;
   stage.addEventListener('touchstart',e=>{start=e.touches.length===1&&!stage.classList.contains('sf-reader-zoomed')&&!e.target.closest('button,select,a')?{x:e.touches[0].clientX,y:e.touches[0].clientY}:null},{passive:true});
   stage.addEventListener('touchcancel',()=>{start=null},{passive:true});
   stage.addEventListener('touchend',e=>{if(!start||!e.changedTouches.length)return;const dx=e.changedTouches[0].clientX-start.x,dy=e.changedTouches[0].clientY-start.y;start=null;if(Math.abs(dx)>55&&Math.abs(dx)>1.5*Math.abs(dy)){(dx<0?next:prev).click()}},{passive:true});
   root.addEventListener('keydown',e=>{if(e.target.closest('select,input,textarea,button')||stage.classList.contains('sf-reader-zoomed'))return;if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();(e.key==='ArrowLeft'?prev:next).click()}});
 }
 function bookTurn(stage,forward){
   stage.classList.remove('sf-page-forward','sf-page-back');void stage.offsetWidth;stage.classList.add(forward?'sf-page-forward':'sf-page-back');
 }
 function bookZoom(stage,button){
   stage.classList.toggle('sf-reader-zoomed');const zoomed=stage.classList.contains('sf-reader-zoomed');button.textContent=zoomed?'Fit page':'Zoom';button.setAttribute('aria-pressed',String(zoomed));stage.scrollLeft=stage.scrollTop=0;
 }
 function openComicReader(requestedPage){
   const unlocked=comicUnlocked(), available=comicPages.filter(p=>p.page<=unlocked);
   const requested=typeof requestedPage==='number'?available.findIndex(p=>p.page===requestedPage):-1;
   let index=requested>=0?requested:Math.min(comicLastViewed,available.length-1),zoomed=false;
   screen('<div class="sf-reader-top"><div><div class="sf-kicker">The PU$HER · Street comic</div><div class="sf-reader-title">STORY ARCHIVE</div></div><button data-close>Close</button></div><div class="sf-reader-status"><span id="sf-reader-unlocked"></span><button id="sf-reader-zoom" aria-pressed="false">Zoom</button><button id="sf-reader-cast">Meet the Cast</button><button id="sf-reader-latest">Latest edition</button><button id="sf-reader-lifetime">Your lifetime comic</button></div><div class="sf-reader-stage" id="sf-reader-stage"><img id="sf-reader-image" alt="Comic page"></div><div class="sf-reader-controls"><button id="sf-reader-prev">◀ Previous</button><select id="sf-reader-select" aria-label="Choose an unlocked comic page"></select><button id="sf-reader-next">Next ▶</button></div><p class="sf-reader-hint" id="sf-reader-hint"></p>','sf-reader sf-book-reader');
   const stage=document.querySelector('#sf-reader-stage'),img=document.querySelector('#sf-reader-image'),select=document.querySelector('#sf-reader-select');
   available.forEach((entry,i)=>{const opt=document.createElement('option');opt.value=String(i);opt.textContent=entry.label;select.append(opt)});
   function frame(){const entry=available[index];comicLastViewed=index;img.src=entry.file;img.alt='The PU$HER — '+entry.label;select.value=String(index);document.querySelector('#sf-reader-prev').disabled=index===0;document.querySelector('#sf-reader-next').disabled=index===available.length-1;document.querySelector('#sf-reader-unlocked').textContent=entry.label+' · '+unlocked+' / '+comicMax()+' pages unlocked';document.querySelector('#sf-reader-hint').textContent=unlocked<comicMax()?'Meet characters during your run to unlock the next story page.':'All 12 approved pages discovered. More chapters will be added as the story continues.';stage.scrollTop=0;stage.scrollLeft=0;}
   document.querySelector('#sf-reader-prev').onclick=()=>{if(index>0){index--;frame();bookTurn(stage,false)}};
   document.querySelector('#sf-reader-next').onclick=()=>{if(index+1<available.length){index++;frame();bookTurn(stage,true)}};
   select.onchange=()=>{index=Number(select.value);frame()};
   document.querySelector('#sf-reader-zoom').onclick=()=>{zoomed=!zoomed;stage.classList.toggle('sf-reader-zoomed',zoomed);const b=document.querySelector('#sf-reader-zoom');b.textContent=zoomed?'Fit':'Zoom';b.setAttribute('aria-pressed',String(zoomed));stage.scrollLeft=0;stage.scrollTop=0};
   document.querySelector('#sf-reader-cast').onclick=()=>openComicCast();document.querySelector('#sf-reader-latest').onclick=()=>editionDesk('comic');document.querySelector('#sf-reader-lifetime').onclick=()=>{dismiss();window.marketLegacy?.openComic()};
   document.querySelector('[data-close]').onclick=()=>{dismiss();resumeStoryConflict()};
   bookGestures(stage,$('#sf-reader-prev'),$('#sf-reader-next'));img.onclick=()=>$('#sf-reader-zoom').click();img.classList.add('sf-tap-art');
   frame();
 }
 const cityClassifieds={
  'New York':[
   ['THE LAST TRAIN THAT WASN’T','A platform clock stopped at 12:07. Three commuters swear a train arrived without a sound, then vanished into the tunnel.','MISSING: PICKLES','Orange tabby with one white paw. Last seen sleeping inside an empty record sleeve. The bodega cat refuses to comment.','FOUND ON A BENCH','One cassette labeled “DO NOT PLAY SIDE B.” The owner can collect it at the Market Times desk.'],
   ['THE PAYPHONE THAT RANG BACK','An old payphone rang three times after its line was disconnected. A witness heard a voice asking for yesterday’s news.','LOST: BAXTER','Small black dog wearing a green bandana. Knows every sidewalk vendor on the block.','WANTED: NIGHT OWL','Record-store clerk needed for the midnight shift. Must know one jazz song by heart.'],
   ['SOMEBODY LEFT THE LIGHTS ON','Every window in an empty apartment lit up at the same time. It went dark the moment a delivery bike rolled past.','HAVE YOU SEEN MARMALADE?','Gray cat, enormous appetite, answers only to the sound of a tin being opened.','CLASSIFIED: ODD OBJECT','One brass key with no matching lock. Owner says it opens “a very good conversation.”']
  ],
  Chicago:[
   ['THE WIND CHANGED THE TUNE','A saxophone player heard his own melody coming from an empty alley, a full bar before he played it.','MISSING: WALLY','Brown mutt with a red scarf. Last seen sniffing around the diner window.','FOR SALE: OLD JUKEBOX','Plays every selection except number 7. Seller insists there is nothing wrong with the wiring.'],
   ['A ROOM ABOVE THE EL','Late-night riders report a small warmly lit room that appears in the reflection of the train window, though no room exists beside the tracks.','LOST: BEAN','Tuxedo cat, unusually proud of his white socks. Likes warm radiators.','WANTED: SPARE CHAIR','Local chess club needs one more chair for a player who never seems to arrive.'],
   ['THE LAST SLICE','A late-shift cook set aside a slice of pie. When the clock struck midnight, it was replaced by a handwritten thank-you.','MISSING: SUGAR','Cream-colored terrier with a crooked blue collar. Friendly, especially around sandwich wrappers.','FOUND: OLD TICKET','A train ticket marked “tomorrow.” The conductor has never seen its destination.']
  ],
  Miami:[
   ['THE NEON SIGN THAT DREAMED','A shuttered motel sign flickered out except for a single word: AGAIN. Nobody remembers that word being on the sign.','LOST: MANGO','Bright-eyed orange cat. Prefers shady patios and the sound of ice clinking.','FOR TRADE: SUNGLASSES','One violet pair that makes every sunset look ten minutes longer.'],
   ['RADIO AT THE WATERLINE','A beach radio tuned itself to a station playing music from a party nobody could find. It went silent at sunrise.','MISSING: PEPITO','White dog with floppy ears. Last spotted chasing a beach ball twice his size.','CLASSIFIED: BOARD WALKER','Lost one sandal, found three. The lost-and-found is baffled.'],
   ['THE POOL WITHOUT A RIPPLE','Guests claim a hotel pool reflected yesterday’s moon. The lifeguard described it as “an excellent trick of the light.”','HAVE YOU SEEN PALOMA?','Calico cat who likes to nap beside planters. Extremely judgmental about weather.','WANTED: MIDNIGHT PAINTER','A theater needs a mural finished before dawn. Bring a brush, not a flashlight.']
  ],
  'Los Angeles':[
   ['THE EXTRA WHO NEVER LEFT','A film crew found the same background character in photographs from three unrelated shoots. Nobody remembers hiring him.','LOST: REEL','Spotted dog, answers to “cut!” Last seen near a studio prop cart.','FOR SALE: PROPS','One fake newspaper whose headlines change when nobody is looking. Condition: suspiciously good.'],
   ['LIGHTS ON THE WRONG HILLSIDE','A taxi driver saw five lights arrange themselves into a perfect star, then wink out one by one.','MISSING: HOLLY','Fluffy white cat with a purple collar. Loves sitting inside cardboard boxes.','CLASSIFIED: AUDITION','One line. No script provided. Casting director says “you will know when the time comes.”'],
   ['THE SOUNDSTAGE AFTER DARK','A locked studio played the sound of applause long after the audience had gone home. The night cleaner applauded back.','LOST: SUNNY','Golden dog, easily distracted by snack carts, always smiling.','FOUND: POLAROID','A picture of an empty street, dated tomorrow. The newspaper desk is holding it for its owner.']
  ],
  Atlanta:[
   ['THE RECORD THAT PLAYED TWICE','At a club, a record ended. The needle lifted itself, returned to the beginning, and a roomful of dancers kept moving.','MISSING: PEACHES','Calico cat, small but loud. Last seen near a stack of blank cassette cases.','WANTED: COVER ART','Independent musician seeking a hand-drawn cassette cover. Payment: one meal and a thank-you.'],
   ['THE APPLAUSE BEFORE THE SHOW','The doors were still locked when the crowd heard applause from inside. By opening time the room was quiet.','LOST: BISCUIT','Golden-brown dog in a yellow bandana. Likes front porches and the smell of breakfast.','FOUND: MIXTAPE','A tape marked “Track 13.” It has only twelve songs. The owner may claim it at the Market Times desk.'],
   ['THE CLOCK ABOVE THE KITCHEN','A late-night diner insists its kitchen clock runs five minutes slow only when somebody tells a good story.','HAVE YOU SEEN JUNIPER?','Black cat with green eyes. Will not come when called, but follows anyone humming.','FOR TRADE: POSTER','Vintage club poster, signed by a singer even the club’s owner has never heard of.']
  ],
  'Las Vegas':[
   ['THE SIGN THAT NEVER SLEEPS','A neon sign above a locked arcade stayed lit through an outage. The night attendant says it was waiting for one more player.','LOST: LUCKY','Black-and-white terrier with a silver collar. Last seen beside a diner jukebox.','CLASSIFIED: OLD PINBALL MACHINE','Glass polished, cabinet worn. The previous owner insists it remembers every high score.'],
   ['THE HOTEL CLOCK','Three guests noticed a lobby clock ticking backward for exactly one minute. The desk clerk kept reading his newspaper.','MISSING: QUEENIE','Siamese cat with a gold bell. Likes warm windows.','FOR SALE: DECK OF CARDS','Worn leather case, all 52 cards present. One handwritten note tucked inside.'],
   ['LAST CALL AT SUNRISE','An empty lounge played a quiet tune just as the last taxi left. No musician was on stage.','HAVE YOU SEEN JACK?','Golden dog with a green leash, friendly to anyone with a biscuit.','FOUND: THEATER PROGRAM','An unsigned program dated tomorrow. Claim it at the paper desk.']
  ],
  Dallas:[
   ['THE LIGHT AT THE END OF THE STREET','A warehouse window lit up after everyone had gone home. The night watchman says someone left a small lamp burning.','LOST: BINGO','Brown dog with white paws, loves riding with the windows down.','WANTED: RECORD PLAYER','Old turntable needed for a quiet bar. Must be able to play a scratchy record.'],
   ['A SECOND CUP','A diner regular left an unopened letter with his coffee. The next morning a different letter sat in exactly the same spot.','MISSING: BOOTS','Orange cat, white toes, very fond of chairs by the window.','FOR SALE: POCKET WATCH','Brass watch with a cracked face. Keeps surprisingly good time.'],
   ['THE CARD TABLE AT MIDNIGHT','A back-room table was found neatly set for a game nobody remembers booking. Only the ashtray was used.','LOST: DUSTY','Gray terrier with a red kerchief. Answers to a whistle.','CLASSIFIED: USED FURNITURE','One oak card table, four mismatched chairs, and an unusually heavy box of chips.']
  ],
  Detroit:[
   ['THE ENGINE THAT HUMMED','A mechanic heard a familiar song coming from a parked car with the radio off. The street was otherwise quiet.','MISSING: AXLE','Little brown mutt with an oil-stained bandana. Likes the smell of toast.','FOR SALE: OLD TOOLBOX','Brass latches intact. One drawer has an old concert ticket inside.'],
   ['THE DISAPPEARING POSTER','A faded music poster appeared on a brick wall and vanished before morning. A record collector swears he recognized the band.','LOST: MOTOR','Big gray cat, tiny white chin. Last spotted near a laundromat.','FOUND: LEATHER GLOVE','One left-hand driving glove, owner unknown.'],
   ['THE LAST SHIFT','Workers at a closed shop heard its bell ring at the end of a shift. Nobody had wound the clock in years.','HAVE YOU SEEN DOTTIE?','Spotted dog, loves warm porches. Reward offered.','WANTED: OLD VINYL','Collector looking for a well-loved record with a readable sleeve.']
  ]
 };
 const castBrief={
  donnie:'Quick hands, quicker counters. Donnie’s street luck comes alive at the dice table.',
  perrkey:'Perrkey brings long reach and sharp timing to the fight, then sits down for Texas Hold’em.',
  cake:'Cake Jaw Jesse hits hard. He runs the back-room pinball machine and likes a close score.',
  comedian:'The Comedian runs the pool hall. Watch him when the stakes go up.',
  connor:'The Market Man reads prices with technical precision and offers knowledge through his street encounters.',
  tommy:'Tommy Two Toe controls the block. His confrontations can become must-win story chapters.',
  rico:'Rico brings reach and pressure. Watch for his counter test or an intense conflict.',
  eddy:'Few words, quick bursts. Eddy’s silent-signal challenge tests attention.'
 };
 function castCards(box,news=false,edition=null){
   for(const f of roster){
    const row=document.createElement('article');row.className=news?'sf-watch-card':'sf-cast-card';
    const img=document.createElement('img');img.src=f.image;img.alt=f.name;const body=document.createElement('div'),name=document.createElement('h3');name.textContent=f.name;
    const desc=document.createElement('p');const past=(edition?.beats||storyApi()?.history()||[]).filter(b=>b.id===f.id).at(-1);
    desc.textContent=news?(past?'Reported in '+past.city+' on Day '+past.day+'. '+(past.outcome==='met'?'Encounter recorded.':'Your encounter: '+past.outcome.replaceAll('-',' ')+'.')+' '+castBrief[f.id]:'AROUND THE STREETS · '+castBrief[f.id]):castBrief[f.id];
    body.append(name,desc);row.append(img,body);box.append(row);
   }
 }
 function openComicCast(){
   screen('<div class="sf-reader-top"><div><div class="sf-kicker">The PU$HER · Comic companion</div><div class="sf-reader-title">MEET THE CAST</div></div><button data-close>Back to comic</button></div><div id="sf-comic-cast" class="sf-cast-grid"></div><p class="sf-reader-hint">The original comic art and pages remain unchanged. These are the characters you meet in each changing run.</p>','sf-reader');
   castCards($('#sf-comic-cast'));$('[data-close]').onclick=()=>openComicReader();
 }
 function makeIssueAd(entry,edition){
  const marketRows=(edition?.markets||storyApi()?.magazineMarkets()||[]).map(m=>({...m,art:cityBg[m.place]}));const issueDay=edition?.day||day;const worldNews=window.marketWorldReport?.(edition?.worldNews);
  const page=document.createElement('section');page.className='sf-issue-ad';const top=document.createElement('small');top.className='sf-ad-mast';top.textContent='THE MARKET TIMES · CITY DESK';page.append(top);
  const heading=document.createElement('h2');page.append(heading);
  const summary=document.createElement('p');page.append(summary);
  const action=(label,fn)=>{const b=document.createElement('button');b.type='button';b.className='sf-primary';b.textContent=label;b.onclick=()=>{dismiss();fn()};page.append(b)};
  if(entry.ad==='front'){
   heading.textContent='MARKET TIMES · '+edition.city.toUpperCase();
   summary.textContent='Day '+edition.day+' · '+edition.city+' · '+(edition.day===day&&edition.city===city?'TODAY’S EDITION':'SAVED EDITION');
   const art=document.createElement('img');art.className='sf-city-edition-art';art.src=cityBg[edition.city];art.alt=edition.city+' street';page.append(art);
   const headline=document.createElement('h3');headline.textContent=edition.journey?'ARRIVALS · '+edition.journey.from.toUpperCase()+' TO '+edition.journey.to.toUpperCase():'LOCAL EDITION · THE CITY MOVES';page.append(headline);
   const recent=edition.beats.filter(b=>b.outcome!=='met').at(-1);const p=document.createElement('p');p.textContent=recent?'Street desk: '+storyNames[recent.id]+' · '+recent.city+' · Day '+recent.day+' · Your encounter: '+recent.outcome.replaceAll('-',' ')+'.':'A fresh run begins. The street desk is watching for the next encounter.';page.append(p);
   const edge=marketRows.find(m=>m.place===edition.city);const price=document.createElement('p');price.textContent='Market snapshot: '+(edge?.edge||'Check local quotes.');page.append(price);
   const quotes=edition.quotes||[];
   const largest=quotes.slice().sort((a,b)=>Math.abs(b.price-b.previous)-Math.abs(a.price-a.previous))[0];
   if(largest){const lead=document.createElement('article');lead.className='sf-daily-lead';const h=document.createElement('h3');h.textContent=edition.day===day&&edition.city===city?'TODAY’S BIGGEST PRICE MOVE':'THIS EDITION’S BIGGEST PRICE MOVE';const p=document.createElement('p');const diff=largest.price-largest.previous;p.textContent=largest.name+' · '+money(largest.price)+' per item · '+(diff>0?'UP '+money(diff):diff<0?'DOWN '+money(-diff):'UNCHANGED');lead.append(h,p);page.append(lead);}
   const notice=document.createElement('small');notice.textContent='Turn the page for today’s actual in-game merchandise quotes.';page.append(notice);
   if(worldNews){const breaking=document.createElement('article');breaking.className='sf-world-headline';const h=document.createElement('h3');h.textContent=(worldNews.status==='active'?'BREAKING · SIMULATED WORLD NEWS':'WORLD DESK · RECOVERY')+' · '+worldNews.headline;const p=document.createElement('p');p.textContent=worldNews.explanation;breaking.append(h,p);page.append(breaking);}
  }else if(entry.ad==='daily-quotes'){
   top.textContent='THE MARKET TIMES · MARKET WATCH · DAY '+issueDay;
   heading.textContent=edition.city.toUpperCase()+' · MARKET WATCH · DAY '+issueDay;
   summary.textContent='Per-item prices from this edition’s game-day snapshot. Changes show today versus the previous day.';
   const quotes=edition.quotes||[];
   if(!quotes.length){const p=document.createElement('p');p.textContent='This older issue did not record exact prices. Its original headlines remain below. Buy the latest edition for current market quotes.';page.append(p)}
   else{
    const table=document.createElement('table');table.className='sf-daily-quotes';table.innerHTML='<thead><tr><th scope="col">ITEM</th><th scope="col">PRICE</th><th scope="col">CHANGE</th></tr></thead>';const tbody=document.createElement('tbody');
    for(const q of quotes){const d=q.price-q.previous,row=document.createElement('tr');const name=document.createElement('th');name.scope='row';name.textContent=q.name;const value=document.createElement('td');value.textContent=money(q.price);const change=document.createElement('td');change.className=d>0?'sf-quote-up':d<0?'sf-quote-down':'sf-quote-flat';change.textContent=d>0?'+'+money(d):d<0?'−'+money(-d):'—';row.append(name,value,change);tbody.append(row)}table.append(tbody);page.append(table);
   }
   const footer=document.createElement('p');footer.textContent='Printed for Day '+issueDay+'. Prices change when the day advances. Open the market for today’s live game quote.';page.append(footer);
   action('Back to current market',()=>{closePanel();renderAll();window.marketJump?.('marketWrap')});
  }else if(entry.ad==='world-news'){
   top.textContent='THE MARKET TIMES · WORLD DESK · GAME SIMULATION';
   heading.textContent=worldNews?worldNews.headline.toUpperCase():'WORLD DESK · QUIET MARKETS';
   summary.textContent=worldNews?worldNews.explanation:'No exceptional global disruption recorded in this edition.';
   if(worldNews){const note=document.createElement('p');note.textContent=(worldNews.status==='active'?'ACTIVE SHOCK':'RECOVERY')+' · In-game days '+worldNews.start+'–'+worldNews.end;page.append(note);
    for(const item of worldNews.items){const row=document.createElement('div');row.className='sf-ad-city';const t=document.createElement('strong');t.textContent=item.name;const d=document.createElement('span');d.textContent=item.direction==='up'?'↑ Price pressure':'↓ Price pressure';row.append(t,d);page.append(row)}
    const snapshot=document.createElement('p');snapshot.textContent='Quotes and headline are saved as of Day '+edition.day+'. Visit World News to see current conditions.';page.append(snapshot);}
   const legal=document.createElement('p');legal.textContent='MARKET RUN · WORLD DESK · From the archives.';page.append(legal);
   action('Current World News',()=>window.openWorldDesk());
  }else if(entry.ad==='markets'){
   heading.textContent='THE CITY PRICE BOARD';summary.textContent='Eight cities. Different opportunities. Markets move every game day.';
   for(const {place,edge,art} of marketRows){const row=document.createElement('div');row.className='sf-ad-city';const image=document.createElement('img');image.src=art;image.alt=place+' street';const text=document.createElement('div');const title=document.createElement('strong');title.textContent=place;const detail=document.createElement('small');detail.textContent=edge;text.append(title,detail);row.append(image,text);page.append(row);}
   action('Open City Price Board',()=>showPriceHub());
  }else if(entry.ad==='flights'){
   heading.textContent='NIGHTLINE · FLY THE CIRCUIT';summary.textContent='New York · Chicago · Miami · Los Angeles · Atlanta · Las Vegas · Dallas · Detroit. New streets, new chapters. One game day per flight.';
   const img=document.createElement('img');img.src='plane_depart.webp';img.alt='Original nighttime view from the airplane window';img.className='sf-ad-flight';page.append(img);action('Visit Travel Desk',()=>showTravel());
  }else if(entry.ad==='street-watch'){
   heading.textContent='STREET WATCH · THE EIGHT';
   summary.textContent='Rumors, encounters and familiar faces from all over Market Run. The latest encounters in your run appear below.';
   castCards(page,true,edition);
  }else if(entry.ad==='city'){
   const local=marketRows.find(c=>c.place===entry.city), variants=cityClassifieds[entry.city];
   const variant=edition?((edition.seed^Math.imul(edition.day,1597334677)^Math.imul(cities.indexOf(entry.city)+1,2654435761))>>>0)%3:storyApi()?.magazineVariant(entry.city)||0;const tale=variants[variant];
   top.textContent='THE MARKET TIMES · CITY EDITION · DAY '+issueDay;
   heading.textContent=entry.city.toUpperCase()+' · STRANGE BUT TRUE?';
   summary.textContent='Dispatches, lost & found, and curious classifieds from the streets.';
   if(local){const art=document.createElement('img');art.src=local.art;art.alt=entry.city+' street scene';art.className='sf-city-edition-art';page.append(art)}
   for(let i=0;i<tale.length;i+=2){const block=document.createElement('article');block.className=i===0?'sf-tale-lead':'sf-classified';const title=document.createElement('h3');title.textContent=tale[i];const body=document.createElement('p');body.textContent=tale[i+1];block.append(title,body);page.append(block)}
   if(window.marketTimes){const extra=document.createElement('div');extra.innerHTML=window.marketTimes.classif(issueDay,entry.city,true);page.append(extra);}
   const market=document.createElement('small');market.className='sf-city-market-note';market.textContent='TODAY’S MARKET SNAPSHOT · '+(local?.edge||'Check the city price board.');page.append(market);
  }else{
   heading.textContent='AFTER HOURS · STREET GAMES';summary.textContent='A different character. A different challenge. The stakes are game cash.';
   for(const [id,title] of [['donnie','7–11 Street Dice'],['perrkey','Texas Hold’em · PU$HER rank'],['comedian','Eight Ball'],['cake','Back Room Pinball'],['connor','Market Read'],['tommy','Dominoes'],['rico','Home Run Derby'],['eddy','Shoot & Find']]){const row=document.createElement('div');row.className='sf-ad-game';const f=find(id);const im=document.createElement('img');im.src=f.image;im.alt=f.name;const label=document.createElement('span');label.textContent=f.name+' · '+title;row.append(im,label);page.append(row)}
   const teaser=document.createElement('p');teaser.className='sf-ad-tagline';teaser.textContent='Earn the PU$HER title to play these games.';page.append(teaser);
  }
  const footer=document.createElement('small');footer.textContent='THE MARKET TIMES · PEOPLE. PRODUCTS. PLACES. POWER.';page.append(footer);return page;
 }
 // Original poster artwork stays untouched. The print layout makes its story legible on a phone.
 function readableOriginalIssue(file){
   const cover=file==='market-comic-07a.webp';
   const page=document.createElement('section');page.className='sf-issue-ad sf-readable-original';
   page.innerHTML=cover?`<small class="sf-ad-mast">THE MARKET TIMES · ARCHIVE · CHICAGO EDITION</small>
   <h2>TURF WARS SPREAD AS BLOCK PRICES SKYROCKET</h2>
   <h3>Chicago to Atlanta: Tension builds as independent traders move</h3>
   <p>Chicago's street scene is changing as rival crews compete for territory. All eyes turn to Atlanta, where new players are making moves. The market never sleeps.</p>
   <blockquote>Different cities. Different rules. Same game.</blockquote>
   <h3>MARKET WATCH</h3><p>Historic catalog from the original artwork. Not today’s prices. See the current edition’s Market Watch.</p>
   <ul class="sf-readable-goods"><li>Cannabis / Weed</li><li>Cocaine</li><li>Percs</li><li>Molly</li><li>Lean</li><li>Pressed Pills</li><li>Meth</li><li>Sneakers</li><li>Vintage Tees</li><li>Mixtapes</li></ul><h3>MORE ON THE MARKET</h3><p>Original catalog announcement. This archived page does not reflect current quotes.</p>
   <h3>MARKET RUN AIRLINES</h3><p>Your next chapter is one flight away. See the Travel Desk for departures.</p>
   <h3>FEATURE: THE MILLION DOLLAR MIXTAPE</h3><p>One cassette. One million dollars. Nobody knows where it is. Rumor has it the tape contains unreleased tracks and secrets that could change everything.</p>
   <h3>REAL ESTATE · BLOCKS FOR SALE</h3><p>South Loop. West Side. Englewood. Atlanta. The property desk is watching all four neighborhoods. Check Empire for current listings.</p>
   <h3>LOCAL NEWS</h3><p>Two-Toe crew expands into the West Side district. The neighborhood is changing.</p>`:
   `<small class="sf-ad-mast">THE MARKET TIMES · ARCHIVE · INSIDE CLASSIFIEDS</small><h2>THE STREETS TELL THE TRUTH</h2>
   <h3>STORAGE UNITS</h3><p>Need some room? Small, medium and large units. Warehouse space. Visit the local storage desk.</p>
   <h3>TRANSPORT &amp; LOGISTICS</h3><p>Nightline Transport &amp; Logistics. Every city has a story. Every suitcase has a destination.</p>
   <h3>SECURITY SERVICES</h3><p>Door staff and event personnel. A familiar face at the door makes for a better night.</p>
   <h3>THE SPOT · CLUB ATL</h3><p>Atlanta’s late-night spot. Music. People. Business.</p>
   <h3>STREET TALK</h3><p>“You hear what happened in Atlanta?”<br>“Two new crews just moved in.”<br>“Yeah... block prices already changing.”<br>“Same game. Different city.”</p>
   <h3>WEAPONS &amp; TECH · MARKET CATALOG</h3><p>Cell phones. Car rims. Pagers. Hot merchandise. Firearm tokens. Kitchen equipment and mixtapes. See the market listings.</p>
   <h3>PEOPLE IN THE STREETS</h3><p>Donnie, The Comedian, Cake Jaw, Two Bricks, Tommy Two Toe and Connor the Market Guy. Different roles. Same respect. Same streets.</p>
   <h3>CLASSIFIEDS</h3><p>Connected drivers · Kitchen equipment · Lost dog named Chef · Mysterious personal ad · New opportunities.</p>
   <h3>DATA &amp; INTEL</h3><p>Information keeps you ahead in Market Run.</p>`;
   const foot=document.createElement('small');foot.textContent='THE MARKET TIMES · ARCHIVE EDITION';page.append(foot);
   return page;
 }
 function marketMagazine(edition){
   if(!edition||gameEnded||storyApi()?.pending())return;
   const pages=[
    {label:'Front page · Day '+edition.day,ad:'front'},
    {label:'Market watch · Day '+edition.day,ad:'daily-quotes'},
    {label:'Local classifieds · Day '+edition.day,ad:'city',city:edition.city},
    {label:'City market snapshots',ad:'markets'},
    {label:'Travel · Nightline',ad:'flights'},
    {label:'After Hours · Street games',ad:'games'},
    ...Object.keys(cityClassifieds).map(place=>({label:place+' · Local tales & classifieds',ad:'city',city:place})),
    {label:'Street Watch · The eight characters',ad:'street-watch'},
    {label:'World Desk · Simulated global news',ad:'world-news'},
    {label:'ARCHIVE · Original Market Times cover',file:'market-comic-07a.webp'},
    {label:'ARCHIVE · Original inside classifieds',file:'market-comic-07b.webp'}
   ];let index=0,readable=true;
   screen('<div class="sf-reader-top"><div><div class="sf-kicker">MARKET RUN · DAY '+edition.day+' · '+edition.city+'</div><div class="sf-reader-title">THE MARKET TIMES</div></div><button data-close>Close</button></div><div class="sf-reader-status"><span id="sf-magazine-label"></span><button id="sf-magazine-mode" hidden>View artwork</button><button id="sf-magazine-zoom" aria-pressed="false" hidden>Zoom</button></div><div class="sf-reader-stage" id="sf-magazine-stage"></div><div class="sf-reader-controls"><button id="sf-magazine-prev">◀ Previous</button><select id="sf-magazine-select" aria-label="Magazine sections"></select><button id="sf-magazine-next">Next ▶</button></div><p class="sf-reader-hint">Swipe to turn pages · Scroll to read · Tap artwork to zoom</p>','sf-reader sf-book-reader');
   const stage=$('#sf-magazine-stage'),select=$('#sf-magazine-select'),zoom=$('#sf-magazine-zoom'),mode=$('#sf-magazine-mode');mode.onclick=()=>{readable=!readable;frame()};zoom.onclick=()=>bookZoom(stage,zoom);
   for(const [i,item] of pages.entries()){const option=document.createElement('option');option.value=i;option.textContent=item.label;select.append(option)}
   function frame(){const item=pages[index];stage.replaceChildren();stage.classList.remove("sf-reader-zoomed");zoom.textContent="Zoom";zoom.setAttribute("aria-pressed","false");mode.hidden=!!item.ad;mode.textContent=readable?"View artwork":"Read text";zoom.hidden=!!item.ad||readable;if(item.ad)stage.append(makeIssueAd(item,edition));else if(readable)stage.append(readableOriginalIssue(item.file));else{const im=document.createElement('img');im.src=item.file;im.alt=item.label;im.classList.add("sf-tap-art");im.onclick=()=>zoom.click();stage.append(im);}select.value=String(index);$('#sf-magazine-label').textContent=item.label;$('#sf-magazine-prev').disabled=index===0;$('#sf-magazine-next').disabled=index===pages.length-1;stage.scrollTop=stage.scrollLeft=0}
   $('#sf-magazine-prev').onclick=()=>{if(index>0){index--;readable=true;frame();bookTurn(stage,false)}};$('#sf-magazine-next').onclick=()=>{if(index+1<pages.length){index++;readable=true;frame();bookTurn(stage,true)}};select.onchange=()=>{index=Number(select.value);readable=true;frame()};$('[data-close]').onclick=()=>{dismiss();if(!document.querySelector('.overlay'))renderAll();else resumeStoryConflict()};bookGestures(stage,$("#sf-magazine-prev"),$("#sf-magazine-next"));frame();
 }
 function editionDesk(kind){
   const api=storyApi();if(!api||api.pending()||gameEnded)return;
   const owned=api.latestEdition(kind),cost=api.editionCost(kind),title=kind==='news'?'MARKET TIMES':'STREET COMIC',canBuy=api.canBuyEdition(kind);
   screen('<div class="sf-res sf-edition-desk"><div class="sf-kicker">'+city+' · DAY '+day+' · LATEST EDITION</div><h2>'+title+'</h2><img src="'+(kind==='news'?'market-comic-07a.webp':'market-comic-00.webp')+'" alt="'+title+' artwork"><p>Generated from your current run. Purchased issues are saved, with new ones available on new days and destinations.</p><p>Game cash: '+money(cash)+' · '+(owned?'You own today’s edition.':'Price: '+money(cost)+' game cash')+'</p><button class="sf-primary" id="sf-buy-edition" '+(!owned&&!canBuy?'disabled':'')+'>'+(owned?'READ LATEST EDITION':canBuy?'BUY LATEST · '+money(cost):'NOT ENOUGH GAME CASH')+'</button><button data-close>Back</button><div id="sf-edition-archive"></div><p id="sf-edition-message" role="status"></p></div>','sf-mini-shell');
   const read=edition=>kind==='news'?marketMagazine(edition):generatedComic(edition);
   $('#sf-buy-edition').onclick=()=>{const e=owned||api.buyEdition(kind);if(!e){$('#sf-edition-message').textContent='This edition is unavailable.';return}read(e)};
   const old=api.editions(kind).slice().reverse().filter(e=>!owned||e.day!==owned.day||e.city!==owned.city);
   const box=$('#sf-edition-archive');if(old.length){const label=document.createElement('h3');label.textContent='YOUR PREVIOUS EDITIONS';box.append(label);old.forEach(e=>{const b=document.createElement('button');b.type='button';b.textContent=e.city+' · Day '+e.day;b.onclick=()=>read(e);box.append(b)})}
   if(kind==='comic'){const b=document.createElement('button');b.type='button';b.textContent='Original comic preview';b.onclick=()=>openComicReader();box.append(b);const lifetime=document.createElement('button');lifetime.type='button';lifetime.textContent='Your lifetime comic';lifetime.onclick=()=>{dismiss();window.marketLegacy?.openComic()};box.append(lifetime)}
   $('[data-close]').onclick=()=>{dismiss();resumeStoryConflict();if(!document.querySelector('.overlay'))renderAll()};
 }
 function generatedComic(edition,requested=0){
   screen('<div class="sf-reader-top"><div><div class="sf-kicker">THE PU$HER · '+edition.city+' · DAY '+edition.day+'</div><div class="sf-reader-title">YOUR STREET COMIC</div></div><button data-close>Close</button></div><div class="sf-reader-status"><span id="sf-generated-count"></span><button id="sf-generated-contents">Contents</button><button id="sf-edition-cast">Meet the Cast</button></div><div class="sf-generated-comic sf-reader-stage" id="sf-generated-comic"></div><div class="sf-reader-controls"><button id="sf-generated-prev">◀ Previous</button><select id="sf-generated-select" aria-label="Comic pages"></select><button id="sf-generated-next">Next ▶</button></div><p class="sf-reader-hint">Swipe to turn pages · Scroll to read · Contents to choose a chapter</p>','sf-reader sf-book-reader');
   const box=$('#sf-generated-comic');
   function panel(art,caption,body){
     const frame=document.createElement('article');frame.className='sf-generated-panel';const img=document.createElement('img');img.src=art;img.alt=caption;const text=document.createElement('div');const title=document.createElement('strong');title.textContent=caption;const speech=document.createElement('p');speech.textContent=body;text.append(title,speech);frame.append(img,text);box.append(frame);
   }
   panel(cityBg[edition.city],'DAY '+edition.day+' · '+edition.city.toUpperCase(),'The run continues. This edition belongs to your story.');
   if(edition.journey){panel('plane_depart.webp','THE FLIGHT · '+edition.journey.from+' → '+edition.journey.to,'Above the streetlights, a new chapter begins.')}
   const chapters=[...new Map(edition.beats.map(b=>[b.chapter,b])).values()].slice(-5);
   if(!chapters.length)panel(cityBg[edition.city],'A NEW CHAPTER','No encounters recorded yet. The people on these streets will shape the pages to come.');
   else for(const b of chapters){const f=find(b.id);const result=b.outcome==='met'?'A decision still waits.':b.outcome==='win'?'You prevailed. The next move is yours.':b.outcome==='loss'||b.outcome==='retreat'?'The street remembers the setback.':b.outcome==='draw'?'Neither side gave ground.':b.outcome==='pay'?'Respect paid. For now, the street is quieter.':b.outcome==='leave'?'You walked away. The story moves with you.':'Your choice: '+b.outcome.replaceAll('-',' ')+'.';panel(f.image,'CHAPTER '+b.chapter+' · '+f.name+' · '+b.city,storyLines[b.id][b.variant]+' '+result)}
   panel(cityBg[edition.city],'NEXT ISSUE','The city is waiting. New encounters and decisions will change the next edition.');
   const panels=[...box.querySelectorAll('.sf-generated-panel')],select=$('#sf-generated-select'),prev=$('#sf-generated-prev'),next=$('#sf-generated-next'),contents=$('#sf-generated-contents');
   let index=Math.max(0,Math.min(requested,panels.length-1)),listing=false;
   panels.forEach((p,i)=>{const opt=document.createElement('option');opt.value=i;opt.textContent=p.querySelector('strong').textContent;select.append(opt);p.tabIndex=-1;});
   // A chapter index mirrors the old preview screen, but every card now opens its full uncropped page.
   const toc=document.createElement('div');toc.className='sf-comic-toc';toc.hidden=true;
   panels.forEach((p,i)=>{const card=document.createElement('button');card.type='button';card.className='sf-comic-toc-card';const thumb=p.querySelector('img').cloneNode();thumb.alt='';const title=document.createElement('div');const strong=document.createElement('strong');strong.textContent=p.querySelector('strong').textContent;const label=document.createElement('span');label.textContent='Tap to read full page →';title.append(strong,label);card.append(thumb,title);card.onclick=()=>{index=i;listing=false;frame()};toc.append(card)});
   box.append(toc);
   function frame(){toc.hidden=!listing;panels.forEach((p,i)=>p.hidden=listing||i!==index);select.value=String(index);prev.disabled=listing||index===0;next.disabled=listing||index===panels.length-1;select.disabled=listing;contents.textContent=listing?'Back to page':'Contents';$('#sf-generated-count').textContent=listing?'Choose a chapter':'Page '+(index+1)+' of '+panels.length;box.scrollTop=box.scrollLeft=0}
   prev.onclick=()=>{if(!listing&&index>0){index--;frame();bookTurn(box,false)}};next.onclick=()=>{if(!listing&&index<panels.length-1){index++;frame();bookTurn(box,true)}};select.onchange=()=>{index=Number(select.value);listing=false;frame()};contents.onclick=()=>{listing=!listing;frame()};
   bookGestures(box,prev,next);frame();
   $('#sf-edition-cast').onclick=()=>{screen('<div class="sf-reader-top"><div class="sf-reader-title">MEET THE CAST</div><button data-close>Back to issue</button></div><div class="sf-cast-grid" id="sf-new-cast"></div>','sf-reader');castCards($('#sf-new-cast'));$('[data-close]').onclick=()=>generatedComic(edition,index)};
   $('[data-close]').onclick=()=>{dismiss();if(!document.querySelector('.overlay'))renderAll();else resumeStoryConflict()};
 }
 window.openMarketMagazine=()=>editionDesk('news');window.openStreetComic=()=>openComicReader();window.openLatestComic=()=>editionDesk('comic');
 function addComicUnlock(comic){
   if(!comic)return;
   window.marketComicProgress?.unlockEncounter(comicMax());
 }
 // Donnie's optional 7–11 game. A pending point survives refresh and save transfer.
 function showDonnieDice(button){
   const dice=window.donnieStreetDice;
   if (!dice?.available()) return;
   if(!dice.legacyPending?.()&&window.marketDonnieBridge?.open()){return;}
   const point=dice.point(),stake=money(dice.stake);
   screen('<div class="sf-res sf-dice"><div class="sf-kicker">Donnie · Street Luck</div><h2>7–11 STREET DICE</h2><div class="donnie-dice-table"><img src="donnie-favor.webp" alt="Donnie at the corner"><div class="sf-dice-pair" aria-label="Two dice"><span class="sf-die" aria-hidden="true">?</span><span class="sf-die" aria-hidden="true">?</span></div></div><p id="sf-dice-outcome" role="status">'+(point?'POINT '+point+' · Roll it again before a 7.':'One round per in-game week · Stake '+stake+' game cash.')+'</p><details class="donnie-dice-help"><summary>HOW TO PLAY</summary><p>First throw: 7 or 11 wins. 2, 3 or 12 loses. Any other total becomes your point. Roll that point again before a 7 to win. A win returns your stake plus the same amount; a loss costs the stake.</p></details><button class="sf-primary" id="sf-dice-roll">'+(point?'Roll for point '+point:'Roll · '+stake)+'</button><button id="sf-dice-back">Back to Donnie</button></div>','sf-dice-shell');
   const roll=$('#sf-dice-roll'), outcome=$('#sf-dice-outcome'), pair=root.querySelectorAll('.sf-die'), scene=root;
   const dicePair=scene.querySelector('.sf-dice-pair'), back=$('#sf-dice-back');
   const faces=['','⚀','⚁','⚂','⚃','⚄','⚅'];
   roll.onclick=()=>{
     if(roll.disabled)return;
     roll.disabled=true;back.disabled=true;
     const result=dice.roll();
     if(!result){outcome.textContent='The round is unavailable.';back.disabled=false;return;}
     outcome.textContent='Dice rolling…';
     dicePair.classList.add('rolling');
     pair[0].textContent=faces[result.a];pair[1].textContent=faces[result.b];
     try{scratchSound()}catch(e){}
     const settle=()=>{
       if(root!==scene||!scene.isConnected)return;
       dicePair.classList.remove('rolling');back.disabled=false;
       dicePair.setAttribute('aria-label','Rolled '+result.a+' and '+result.b);
       outcome.textContent=result.a+' + '+result.b+' = '+result.total+' · '+result.result;
       outcome.dataset.outcome=result.outcome;
       if(result.outcome==='point'){
         roll.textContent='Roll for point '+result.point;roll.disabled=false;
         button.textContent='Continue 7–11 · Point '+result.point;
       }else{
         roll.textContent=result.outcome==='win'?'WIN':'LOSS';button.disabled=true;button.textContent='Dice played this week';
         const beat=lastBeatById.get('donnie');if(beat)storyApi()?.choose(beat,'dice-'+result.outcome);
         if(result.outcome==='loss'){addRedemptionButton(scene.querySelector('.sf-dice'),'donnie',beat);window.offerRedemptionFor('donnie');}
       }
     };
     if(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)settle();else setTimeout(settle,950);
   };
   back.onclick=()=>{dismiss();renderAll()};
 }
 function addRedemptionButton(host,id,beat){
   if(!host||host.querySelector('[data-redemption="'+id+'"]'))return;
   const token=storyApi()?.redemptionAvailable(id);if(!token)return;
   const b=document.createElement('button');b.type='button';b.className='btnGold sf-redemption-btn';b.dataset.redemption=id;b.textContent='REDEMPTION FIGHT · WIN BACK '+money(token.amount);
   b.onclick=()=>{const latest=storyApi()?.redemptionAvailable(id);if(!latest){b.disabled=true;return}selectPlayer(id,{friendly:true,redemption:latest,story:beat||lastBeatById.get(id)})};host.append(b);
 }
 window.offerRedemptionFor=id=>addRedemptionButton(document.querySelector('.overlay .comic'),id,lastBeatById.get(id));
 function addDonnieDice(comic){
   if(!empireWinSeen)return;
   const dice=window.donnieStreetDice;
   if(!comic||!dice||comic.querySelector('[data-donnie-dice]'))return;
   const b=document.createElement('button');b.type='button';b.className='btnGold';b.dataset.donnieDice='';b.disabled=!dice.available();b.textContent=b.disabled?dice.unavailableReason():dice.point()?'Continue 7–11 · Point '+dice.point():'Roll 7–11';b.onclick=()=>showDonnieDice(b);comic.append(b);
 }
 // Story cutscenes use the approved character portraits and original archive pages;
 // all new narrative belongs to the game run, not the fixed comic book canon.
 const storyLines={
  donnie:['A pair of dice rolls across the counter. Donnie watches your face.','Donnie makes room at the table. Luck has a price, and so does pride.','The corner goes quiet. Donnie asks whether you trust your luck or your feet.'],
  perrkey:['Perrkey studies the rhythm of your steps before she says a word.','A familiar silhouette blocks the streetlight. Perrkey wants to see what you learned.','Perrkey taps her shoe against the pavement. The whole block is listening.'],
  cake:['Cake Jaw Jesse leans back, waiting for you to make the first move.','The pavement seems to narrow as Jesse takes his place in the crowd.','Jesse grins at the commotion. Muscle is only one way to make an impression.'],
  comedian:['The Comedian turns over a card. The punchline is yours to write.','A laugh cuts through the noise. The Comedian knows how quickly fortunes turn.','There is a joke in every bad decision, the Comedian says. He waits for yours.'],
  connor:['Connor watches the market board. Every move has another side.','The Market Man slides a note across the counter. Opportunity never waits.','Connor studies the street like a ledger. The numbers have changed since last time.'],
  tommy:['A shadow crosses the storefront. Tommy Two Toe is waiting for your answer.','Tommy is already there when you turn the corner. Your next choice carries weight.','Word of your moves reached Tommy before you did. The block holds its breath.'],
  rico:['Rico steps out of the crowd. This corner is no longer business as usual.','The streetlamp catches Rico’s silhouette. You know this will not be a quiet encounter.','The alley empties. Rico stands between you and your next move.'],
  eddy:['Eddy says nothing. The space between you tells the story.','No warning. No greeting. Eddy is standing right where you need to go.','A quiet street suddenly feels crowded. Eddy’s expression never changes.']
 };
 const storyNames=Object.fromEntries(roster.map(f=>[f.id,f.name]));
 const storyApi=()=>window.marketStreetStory;
 const lastBeatById=new Map();
 function priorLine(beat){
  const history=storyApi()?.history()||[];
  const previous=history.filter(x=>x.chapter<beat.chapter&&x.id===beat.id&&x.outcome!=='met').at(-1);
  if(!previous){
   const last=history.filter(x=>x.chapter<beat.chapter&&x.outcome!=='met').at(-1);
   if(!last)return 'A new face in this chapter. Your choices write what comes next.';
   const name=storyNames[last.id];
   if(last.outcome==='win'||last.outcome==='spar-win'||last.outcome==='dice-win')return 'Word of your last success with '+name+' has reached this corner.';
   if(last.outcome==='loss'||last.outcome==='retreat'||last.outcome==='dice-loss')return 'After the setback with '+name+', every new face is a chance to change your story.';
   return 'Your last encounter with '+name+' is behind you. A different chapter opens here.';
  }
  if(['win','spar-win','dice-win','mini-win','redemption-win'].includes(previous.outcome))return 'They remember your last victory. Word gets around.';
  if(['loss','draw','retreat','dice-loss','mini-loss','spar-loss','spar-draw','spar-retreat'].includes(previous.outcome))return 'They remember how the last encounter ended. This time is different.';
  if(previous.outcome==='leave')return 'You walked away before. The streets have not forgotten.';
  if(previous.outcome==='pay')return 'You bought time before. Respect is never permanent.';
  return 'You have met before. The street remembers your decisions.';
 }
 function decorateStory(comic,beat){
  if(!comic||!beat||comic.querySelector('.sf-story-panel'))return;
  const stage=document.createElement('section');stage.className='sf-story-panel';stage.setAttribute('aria-label','Interactive comic cutscene');
  const kicker=document.createElement('div');kicker.className='sf-story-kicker';kicker.textContent='YOUR STORY · CHAPTER '+beat.chapter+' · '+beat.city+' · DAY '+beat.day;
  const narrative=document.createElement('div');narrative.className='sf-story-narration';narrative.textContent=storyLines[beat.id][beat.variant];
  const history=document.createElement('p');history.className='sf-story-history';history.textContent=beat.attempts?'Round '+(beat.attempts+1)+' · Until you win, this chapter stays open.':priorLine(beat);
  stage.append(kicker,narrative,history);
  // Play the encounter in place. The full book stays in the story archive.
  comic.classList.add('live-encounter');
  if(!comic.querySelector('img')&&find(beat.id)){
    const art=document.createElement('img');art.alt=find(beat.id).name;
    art.src=beat.id==='donnie'?'donnie-favor.webp':find(beat.id).image;
    comic.querySelector('.comicTitle')?.before(art);
  }
  if(beat.mandatory){const stakes=document.createElement('strong');stakes.className='sf-story-stakes';stakes.textContent='STORY CONFLICT · VICTORY REQUIRED';stage.append(stakes);}
  const title=comic.querySelector('.comicTitle');title?.after(stage);
  lastBeatById.set(beat.id,beat);
 }
 function recordNativeChoices(comic,beat){
   if(!comic||!beat||beat.mandatory)return;
   for(const button of comic.querySelectorAll('button')){
     if(button.matches('[data-redemption],[data-pressure-spar],[data-donnie-dice],[data-donnie-scratch],[data-character-game],.sf-story-unlocked,.sf-story-page')||button.textContent.trim()==='Friendly spar')continue;
     let label=button.textContent.trim().toLowerCase();
     if(/^(fight|stand ground)$/.test(label))continue;
     const outcome=/pay respect/.test(label)?'pay':/run|walk away|slip away|keep moving|decline|ignore|leave/.test(label)?'leave':/play a hand|play eight ball/.test(label)?'play':/deal|buy|sell/.test(label)?'deal':'talk';
     button.addEventListener('click',()=>storyApi()?.choose(beat,outcome),{capture:true,once:true});
   }
 }
 function requireVictory(comic,beat){
   if(!comic||!beat?.mandatory)return;
   const choiceBox=comic.querySelector('.comicText')?.nextElementSibling;
   if(choiceBox){choiceBox.replaceChildren();const fight=document.createElement('button');fight.className='btnGold';fight.textContent=beat.id==='tommy'?'Stand Ground':'Fight';fight.onclick=()=>selectPlayer(beat.id,{friendly:false,story:beat});choiceBox.append(fight);}
   const text=comic.querySelector('.comicText');if(text)text.textContent='This is not a friendly spar. Win the fight to continue your story. A draw, loss or retreat costs you and leads to a rematch.';
 }
 function resumeStoryConflict(){
   const beat=storyApi()?.pending();if(!beat||gameEnded||root||document.querySelector('.overlay')||document.getElementById('startScreen')?.style.display!=='none')return;
   const f=find(beat.id);if(!f)return;
   oldShow(f.name.toUpperCase(),f.image,'You must win to move forward.','<button>Fight</button>','Unfinished Story Conflict');
   const comic=document.querySelector('.overlay .comic');decorateStory(comic,beat);requireVictory(comic,beat);
 }
 function storyJournal(){
   const history=storyApi()?.history()||[], journeys=storyApi()?.journeys()||[];
   screen('<div class="sf-reader-top"><div><div class="sf-kicker">The PU$HER · Your run</div><div class="sf-reader-title">YOUR STORY</div></div><button data-close>Close</button></div><div class="sf-story-journal"></div>','sf-reader');
   const box=root.querySelector('.sf-story-journal');if(!history.length&&!journeys.length)box.textContent='Your story begins when you meet someone or travel to another city.';
   else for(const beat of [...history,...journeys].sort((a,b)=>b.chapter-a.chapter).slice(0,64)){const row=document.createElement('p');row.textContent='Chapter '+beat.chapter+' · Day '+beat.day+' · '+(beat.from?beat.from+' → '+beat.to+' · Flight arrived':beat.city+' — '+storyNames[beat.id]+' · '+beat.outcome.replace(/^spar-/,'spar: '));box.append(row);}
   $('[data-close]').onclick=()=>{dismiss();resumeStoryConflict()};
 }
 // Character mini-games use fictional in-game cash only; friendly spar is still free.
 const miniTitles={perrkey:'Texas Hold’em',cake:'Cake Jaw’s Pinball',connor:'Restaurant Management',tommy:'Tommy’s Dominoes',rico:'Rico’s Home Run Derby',eddy:'Eddy’s Shoot & Find'};
 function miniButton(comic,beat){
   if(!empireWinSeen)return;
   if(!comic||!beat||beat.mandatory||!miniTitles[beat.id])return;
   if(beat.id==='connor'){if(!comic.querySelector('[data-character-game=connor]')&&!comic.querySelector('[onclick*="marketLegacy.openFirstPlate"]')){const b=document.createElement('button');b.type='button';b.className='btnGold';b.dataset.characterGame='connor';b.textContent='Manage The First Plate';b.onclick=()=>window.marketLegacy?.openFirstPlate();comic.append(b)}return;}
   const b=document.createElement('button');b.className='btnGold';b.type='button';b.dataset.characterGame=beat.id;if(beat.id==='perrkey'&&window.marketPokerBridge){b.textContent='PLAY POKER · TEXAS HOLD’EM';b.disabled=!window.marketPokerBridge.available();if(b.disabled)b.textContent=window.marketPokerBridge.unlocked()?'POKER · $250 minimum':'POKER · Unlock at PU$HER rank';b.onclick=()=>window.marketPokerBridge.open(beat);comic.append(b);return;}const stake=storyApi()?.miniStake(beat.id)||0;b.textContent=beat.id==='eddy'&&window.marketEddyGalleryBridge?'Shoot & Find · Risk cash or one carried item':miniTitles[beat.id]+' · '+money(stake)+' game cash';
   if(!storyApi()?.miniAvailable(beat.id)){b.disabled=true;b.textContent=miniTitles[beat.id]+' · '+(storyApi()?.miniUnavailableReason(beat.id)||'Unavailable')}
   b.onclick=()=>openCharacterGame(beat,b);comic.append(b);
 }
 function openCharacterGame(beat,originButton){
   if(!empireWinSeen)return;
   if(beat.id==='eddy'&&window.marketEddyGalleryBridge){window.marketEddyGalleryBridge.open(beat);return;}
   if(beat.id==='tommy'&&window.marketTommyDominoBridge){window.marketTommyDominoBridge.open(beat);return;}
   if(beat.id==='rico'&&window.marketRicoDerbyBridge){window.marketRicoDerbyBridge.open(beat);return;}
   if(beat.id==='perrkey'&&window.marketPokerBridge){window.marketPokerBridge.open(beat);return;}const f=find(beat.id);if(!f||!miniTitles[beat.id])return;
   let ended=false,started=false,stake=storyApi()?.miniStake(beat.id)||0,safetyTimer=0;
   const rules={
     perrkey:'Five cards each. Choose up to three cards to discard. Better poker hand wins. Tie returns the stake. One hand per in-game week.',
     cake:'Three balls. Pull and release the plunger, then use LEFT and RIGHT flippers. Hit the center spinner for 100 per revolution. Light all four diamond corners on one ball for a 5,000-point bonus; then repeat. Play all three balls, then beat Jesse’s final score to win. Keyboard: A/D or arrows; hold and release Space to launch.',
     connor:'Read the market ticker. Choose whether the latest quote moved up, down or stayed flat. Three correct reads win.',
     tommy:'Remember the marked tiles on Tommy’s grid, then tap those tiles. A test of concentration.',
     rico:'Wait for the OPEN signal, then counter. A tap before the signal loses. Three clean counters win.',
     eddy:'Watch the silent signal, then identify which icon disappeared. Three correct answers win.'
   };
   screen('<div class="sf-res sf-character-mini"><div class="sf-kicker">'+f.name+' · Side game</div><h2>'+miniTitles[beat.id]+'</h2><p>'+rules[beat.id]+'</p><p class="sf-mini-wallet">One round per character per in-game week. Stake '+money(stake)+' game cash. Win: +'+money(stake)+' profit. Loss: −'+money(stake)+'. Draw: stake returned. Leaving or reloading after starting forfeits the stake.</p><div id="sf-mini-stage"></div><p role="status" id="sf-mini-status"></p><button class="sf-primary" id="sf-mini-start">PLAY · '+money(stake)+' GAME CASH</button><button id="sf-mini-back">Back to encounter</button></div>','sf-mini-shell');
   const stage=$('#sf-mini-stage'),status=$('#sf-mini-status'),start=$('#sf-mini-start'),back=$('#sf-mini-back');
   const rnd=(n)=>Math.floor(Math.random()*n);
   const setStatus=text=>{status.textContent=text};
   function button(label,fn,cls=''){const b=document.createElement('button');b.type='button';b.textContent=label;b.className=cls;b.onclick=fn;stage.append(b);return b}
   function finishMini(outcome){
    if(ended)return;ended=true;clearTimeout(safetyTimer);const net=storyApi()?.miniFinish(beat,outcome);
    for(const b of stage.querySelectorAll('button'))b.disabled=true;
    setStatus((outcome==='win'?'YOU WIN':outcome==='draw'?'DRAW':'YOU LOSE')+(outcome==='win'?' · +'+money(stake)+' profit · game cash':outcome==='draw'?' · stake returned':' · −'+money(stake)+' game cash'));
    if(stake){originButton.disabled=true;originButton.textContent=miniTitles[beat.id]+' · Played this week'}
    if(outcome==='loss'){addRedemptionButton(root.querySelector('.sf-character-mini'),beat.id,beat);window.offerRedemptionFor(beat.id)}
    back.textContent='Return to encounter';
   }
   back.onclick=()=>{if(started&&!ended){if(!confirm('Leave now and forfeit '+money(stake)+' game cash?'))return;finishMini('loss')}clearTimeout(safetyTimer);dismiss();renderAll()};
   start.onclick=()=>{
    if(started||!storyApi()?.miniStart(beat.id)){setStatus('This round is not available.');return}
    started=true;start.remove();stage.replaceChildren();
    ({perrkey:poker,cake:pinball,connor:readMarket,tommy:blockGrid,rico:counter,eddy:silentSignal}[beat.id])();
   };
   // Rank 5-card poker including ace-low straight, with all tie breakers.
   function rankHand(hand){
    const ranks=hand.map(c=>c.r).sort((a,b)=>b-a),flush=hand.every(c=>c.s===hand[0].s),unique=[...new Set(ranks)],straight=unique.length===5&&(ranks[0]-ranks[4]===4? ranks[0]:ranks.join(',')==='14,5,4,3,2'?5:0),groups=[...new Set(ranks)].map(r=>[r,ranks.filter(x=>x===r).length]).sort((a,b)=>b[1]-a[1]||b[0]-a[0]);
    if(flush&&straight)return [8,straight];if(groups[0][1]===4)return [7,groups[0][0],groups[1][0]];if(groups[0][1]===3&&groups[1][1]===2)return [6,groups[0][0],groups[1][0]];if(flush)return [5,...ranks];if(straight)return [4,straight];if(groups[0][1]===3)return [3,...groups.map(g=>g[0])];if(groups[0][1]===2&&groups[1][1]===2)return [2,...groups.map(g=>g[0])];if(groups[0][1]===2)return [1,...groups.map(g=>g[0])];return [0,...ranks];
   }
   function poker(){
    const suits=['♠','♥','♦','♣'], deck=[];for(const suit of suits)for(let r=2;r<=14;r++)deck.push({r,s:suit});for(let i=deck.length-1;i>0;i--){const j=rnd(i+1);[deck[i],deck[j]]=[deck[j],deck[i]]};
    const hand=deck.splice(0,5),dealer=deck.splice(0,5),chosen=new Set(),names=['High card','Pair','Two pair','Three of a kind','Straight','Flush','Full house','Four of a kind','Straight flush'];
    const label=c=>({11:'J',12:'Q',13:'K',14:'A'}[c.r]||c.r)+' '+c.s;
    const cards=document.createElement('div');cards.className='sf-poker-hand';stage.append(cards);
    function showCards(){cards.replaceChildren();hand.forEach((c,i)=>{const b=document.createElement('button');b.type='button';b.textContent=label(c);b.className='sf-poker-card '+(['♥','♦'].includes(c.s)?'red-card':'');b.setAttribute('aria-pressed',String(chosen.has(i)));b.onclick=()=>{if(chosen.has(i))chosen.delete(i);else if(chosen.size<3)chosen.add(i);showCards();setStatus(chosen.size+' selected · '+names[rankHand(hand)[0]])};cards.append(b)})}
    showCards();setStatus('Select 0–3 cards · '+names[rankHand(hand)[0]]);
    button('DRAW / SHOW HANDS',()=>{
     for(const i of chosen)hand[i]=deck.shift();chosen.clear();showCards();
     const a=rankHand(hand),b=rankHand(dealer);let cmp=0;for(let i=0;i<Math.max(a.length,b.length);i++){cmp=(a[i]||0)-(b[i]||0);if(cmp)break}
     const p=document.createElement('p');p.className='sf-poker-result';p.textContent='You: '+hand.map(label).join('  ')+' · '+names[a[0]]+' | Perrkey: '+dealer.map(label).join('  ')+' · '+names[b[0]];stage.append(p);finishMini(cmp>0?'win':cmp<0?'loss':'draw');
    },'sf-primary');
   }
   function pinball(){if(!window.CakePinball){finishMini('draw');return;}const shell=stage.closest('.sf-character-mini');const paragraphs=[...shell.querySelectorAll(':scope > p:not(#sf-mini-status)')];const help=document.createElement('details');help.className='cake-compact-help';const summary=document.createElement('summary');summary.textContent='HOW TO PLAY · '+money(stake)+' stake';help.append(summary,...paragraphs);shell.insertBefore(help,stage);shell.classList.add('cake-playing');window.CakePinball.mount(stage,{finish:finishMini,beat,stake});}
   function readMarket(){
    let round=0;function next(){if(ended)return;stage.replaceChildren();if(round===3){finishMini('win');return}const base=80+rnd(30),delta=rnd(3)-1,newQuote=base+delta*(2+rnd(6));setStatus('Read '+(round+1)+' / 3');const q=document.createElement('div');q.className='sf-mini-indicator';q.textContent='Previous quote: $'+base+' · Latest: $'+newQuote;stage.append(q);for(const [i,label] of ['DOWN','FLAT','UP'].entries())button(label,()=>{if(i-1!==delta)finishMini('loss');else{round++;next()}},'sf-arcade-mini')}
    next();
   }
   function blockGrid(){
    const pool=Array.from({length:9},(_,i)=>i);const picks=new Set(Array.from({length:3},()=>pool.splice(rnd(pool.length),1)[0]));let guessed=new Set();const grid=document.createElement('div');grid.className='sf-block-grid';stage.append(grid);const tiles=[];
    for(let i=0;i<9;i++){const b=document.createElement('button');b.type='button';b.textContent=picks.has(i)?'◆':'·';b.disabled=true;grid.append(b);tiles.push(b)}
    setStatus('Memorize the three marked blocks.');button('READY',()=>{stage.querySelector('.sf-primary')?.remove();for(let i=0;i<9;i++){const b=tiles[i];b.textContent='?';b.disabled=false;b.onclick=()=>{if(!picks.has(i)){b.textContent='✗';finishMini('loss');return}b.textContent='◆';b.disabled=true;guessed.add(i);if(guessed.size===3)finishMini('win')}}setStatus('Tap the three marked blocks.')},'sf-primary');
   }
   function counter(){
    let round=0,open=false;
    function next(){if(ended)return;stage.replaceChildren();if(round===3){finishMini('win');return}open=false;setStatus('Round '+(round+1)+' / 3 · Wait…');const b=button('COUNTER',()=>{if(!open){finishMini('loss');return}clearTimeout(safetyTimer);round++;next()},'sf-arcade-mini');safetyTimer=setTimeout(()=>{if(ended)return;open=true;setStatus('OPEN! COUNTER NOW');b.classList.add('sf-open-signal');safetyTimer=setTimeout(()=>finishMini('loss'),1700)},850+rnd(1000))}
    next();
   }
   function silentSignal(){
    let round=0;const symbols=['◆','●','▲','■','✦','⬟'];function next(){if(ended)return;stage.replaceChildren();if(round===3){finishMini('win');return}const active=symbols.slice();for(let i=active.length-1;i>0;i--){const j=rnd(i+1);[active[i],active[j]]=[active[j],active[i]]}active.length=4;const missing=active[rnd(4)],indicator=document.createElement('div');indicator.className='sf-mini-indicator';indicator.textContent=active.join('  ');stage.append(indicator);setStatus('Round '+(round+1)+' / 3 · Memorize the four signals.');button('READY',()=>{stage.replaceChildren();indicator.textContent=active.filter(x=>x!==missing).join('  ');stage.append(indicator);setStatus('Which signal disappeared?');symbols.forEach(sym=>button(sym,()=>{if(sym!==missing)finishMini('loss');else{round++;next()}},'sf-arcade-mini'))},'sf-primary')}
    next();
   }
 }
 const pressureDialogue={donnie:'Word travels fast. Want to sharpen your moves?',perrkey:'The block is hot. Show me your footwork.',cake:'Come on. I’ve got a machine in the back. Beat my score.',comedian:'The street is loud. How about a rack of eight ball?',connor:'Markets are moving. Keep your footing.',tommy:'Things are getting tense out here.',rico:'You holding your own on this block?',eddy:'No speech. Just a nod.'};
 let pressureBag=[];
 function nextPressureCharacter(){
  if(!pressureBag.length){pressureBag=roster.slice();for(let i=pressureBag.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[pressureBag[i],pressureBag[j]]=[pressureBag[j],pressureBag[i]]}}
  return pressureBag.pop();
 }
 window.openStreetPressureEncounter=function(info){
  if(gameEnded||root||document.querySelector('.overlay'))return false;
  const f=nextPressureCharacter(),pressure=Math.max(0,Math.floor(Number(info?.heat)||0));
  // At high heat these existing hostile characters create actual conflict, not a friendly spar.
  if(pressure>=70 && ['tommy','rico','eddy'].includes(f.id)){
    ({tommy:showTonie,rico:showRico,eddy:showEddy}[f.id])();
    if(!document.querySelector('.overlay .comic'))return false;
    log(f.name+' confronted you under street pressure.','warn');
    return true;
  }
  if(f.id==='comedian'){showComedian();return true}
  if(!empireWinSeen){
   const visit={donnie:donnieAsk,perrkey:showPerrkey,cake:showCake,connor:window.showMarketMan,tommy:showTonie,rico:showRico,eddy:showEddy}[f.id];
   if(!visit)return false;
   visit();return true
  }
  oldShow(f.name.toUpperCase(),f.image,'Street pressure: '+pressure+'.<br><br>“'+pressureDialogue[f.id]+'”<br><br>Play the character’s game, or keep moving.','<button onclick="closePanel();renderAll()">Keep moving</button>','Street Pressure');
  const comic=document.querySelector('.overlay .comic');
  if(!comic)return false;
  addComicUnlock(comic);
  const beat=storyApi()?.begin(f.id,false);decorateStory(comic,beat);
  if(f.id==='donnie')addDonnieDice(comic);miniButton(comic,beat);addRedemptionButton(comic,f.id,beat);recordNativeChoices(comic,beat);
  log(f.name+' appeared under street pressure.', 'info');
  return true;
 };
 const comicDeck=document.querySelector('.bottom');
 if(comicDeck){const b=document.createElement('button');b.type='button';b.className='action';b.id='streetComicBtn';b.textContent='STREET COMIC';b.onclick=()=>openComicReader();comicDeck.appendChild(b)}
 // After the PU$HER milestone, the club is a permanent route to all eight
 // original characters. It does not reset weekly limits or change street encounters.
 window.openPusherWorld=function(){
   if(!empireWinSeen||gameEnded||!window.marketPokerBridge?.unlocked()||storyApi()?.pending())return false;
   const names={donnie:'7–11 Street Dice',perrkey:'Texas Hold’em',cake:'Back Room Pinball',comedian:'Eight Ball',connor:'Restaurant Management',tommy:'Dominoes',rico:'Home Run Derby',eddy:'Shoot & Find'};
   oldShow('THE PU$HER’S WORLD','hideout-pool-hall.webp','<p>You earned your place. Choose a character below to enter their story and game. Your run continues with the same clock and game cash.</p><div id="pusher-game-grid" class="pusher-game-grid"></div><div class="pusher-world-links"><button id="club-restaurant">THE FIRST PLATE</button><button id="club-empire">EMPIRE / CREWS</button><button id="club-comic">LIFETIME COMIC</button></div>','<button onclick="closePanel();renderAll()">Back to Market Run</button>','The next chapter');
   const host=document.querySelector('#pusher-game-grid');if(!host)return false;
   const available=id=>id==='donnie'?!!window.donnieStreetDice?.available():id==='comedian'?!!storyApi()?.clubComedianAvailable():id==='perrkey'?!!window.marketPokerBridge?.available():id==='connor'?!!window.marketLegacy:!!storyApi()?.miniAvailable(id);
   const imgFor=f=>f.id==='donnie'?'donnie-favor.webp':f.image;
   for(const f of roster){
     const b=document.createElement('button');b.type='button';b.dataset.clubCharacter=f.id;b.className='pusher-game-card';
     const img=document.createElement('img');img.src=imgFor(f);img.alt='';const words=document.createElement('span');const title=document.createElement('strong');title.textContent=f.name;const sub=document.createElement('small');sub.textContent=names[f.id];const state=document.createElement('small');state.className='club-availability';state.textContent=available(f.id)?'READY':'NOT AVAILABLE';words.append(title,sub,state);b.append(img,words);
     b.onclick=()=>{
       const beat=storyApi()?.begin(f.id,false);if(!beat||beat.mandatory)return;
       oldShow(f.name.toUpperCase(),imgFor(f),'<p>'+(storyLines[f.id]?.[beat.variant]||'The next chapter awaits.')+'</p>','<button id="club-return">Back to the club</button>','Street Comic');
       const comic=document.querySelector('.overlay .comic');if(!comic)return;
       addComicUnlock(comic);decorateStory(comic,beat);
       const back=document.querySelector('#club-return');if(back)back.onclick=window.openPusherWorld;
       if(f.id==='donnie')addDonnieDice(comic);
       else if(f.id==='comedian'){const play=document.createElement('button');play.className='btnGold';play.textContent=available(f.id)?'Play Eight Ball':'Already visited this week';play.disabled=!available(f.id);play.onclick=()=>{openPoolRoom(true)};comic.append(play);}
       else miniButton(comic,beat);
       addRedemptionButton(comic,f.id,beat);
     };host.append(b);
   }
   document.querySelector('#club-restaurant').onclick=()=>window.marketLegacy?.openFirstPlate();
   document.querySelector('#club-empire').onclick=()=>window.openEmpire?.();
   document.querySelector('#club-comic').onclick=()=>window.marketLegacy?.openComic();
   window.mountMarketSecretTape?.(document.querySelector('.pusher-world-links'));
   return true;
 };
 // Existing hostile encounter buttons now launch actual interactive matches.
 const oldShow=showPanel;
 tonieFight=()=>selectPlayer('tommy',{friendly:false,story:storyApi()?.pending()||lastBeatById.get('tommy')});ricoFight=()=>selectPlayer('rico',{friendly:false,story:storyApi()?.pending()||lastBeatById.get('rico')});eddyFight=()=>selectPlayer('eddy',{friendly:false,story:storyApi()?.pending()||lastBeatById.get('eddy')});
 // Friendly encounters keep their original choices. The sparring option doesn't replace their story.
 showPanel=function(title,img,body,buttons,tag){const r=oldShow(title,img,body,buttons,tag);
 const t=String(title).toLowerCase();
 let id=t.includes('donnie')&&!/remembers|word/.test(t)?'donnie':t==='the comedian'?'comedian':t.includes('cake jaw')?'cake':t.includes('perrkey')?'perrkey':t==='market man'||t==='connor market man'?'connor':t.includes('tommy two')?'tommy':t.includes('rico')?'rico':t.includes('eddy')?'eddy':null;
 if(id){const comic=document.querySelector('.overlay .comic');if(comic){
  addComicUnlock(comic);
  const mustWin=heat>=70&&['tommy','rico','eddy'].includes(id);
  const beat=storyApi()?.begin(id,mustWin);decorateStory(comic,beat);
  if(beat?.mandatory)requireVictory(comic,beat);
  if(!beat?.mandatory){if(id==='comedian'&&empireWinSeen&&comic.querySelector('.comedianMysteryImg')&&typeof openPoolRoom==='function'){const b=document.createElement('button');b.type='button';b.className='btnGold';b.textContent='Play Eight Ball';b.disabled=!storyApi()?.clubComedianAvailable();b.onclick=()=>openPoolRoom(true);comic.append(b)}if(id==='donnie'&&(t.includes('7–11')||(!comic.querySelector('.donniePickRow')&&!comic.querySelector('.favor-scene'))))addDonnieDice(comic);miniButton(comic,beat);addRedemptionButton(comic,id,beat);}
  recordNativeChoices(comic,beat);
  if(comic.querySelector('.favor-scene')){
    comic.classList.add('favor-card');
    const actions=comic.querySelector('.comicText').nextElementSibling;
    actions.classList.add('favor-actions');
    const footer=document.createElement('div');footer.className='favor-footer';
    const extra=Array.from(comic.querySelectorAll(':scope > button'));
    if(extra.length){
      const details=document.createElement('details');
      details.innerHTML='<summary>More options</summary>';
      details.append(...extra);footer.append(details);
    }
    comic.querySelector('.sf-story-panel')?.remove();
    comic.querySelector('.comicTag').textContent=beat?'Ch. '+beat.chapter+' · '+beat.city+' · Day '+beat.day:'Street karma';
    if(extra.length)comic.append(footer);
  }
 }}
 return r};
 // A saved mandatory challenge is restored after loading/continuing, before the player can trade.
 const originalRender=renderAll;renderAll=function storyRender(){const r=originalRender();resumeStoryConflict();return r;};
 if(comicDeck){const b=document.createElement('button');b.type='button';b.className='action';b.id='marketMagazineBtn';b.textContent='MARKET MAGAZINE';b.onclick=()=>editionDesk('news');comicDeck.append(b);}
 if(comicDeck){const b=document.createElement('button');b.type='button';b.className='action';b.id='streetStoryBtn';b.textContent='YOUR STORY';b.onclick=storyJournal;comicDeck.append(b);}
 const add=(host,text)=>{if(!host)return;const d=document.createElement('button');d.type='button';d.className=host.id==='startMenu'?'startBtn':'action';d.textContent=text;d.onclick=chooseOpponent;host.appendChild(d)};
 if(cfg.lab){add(document.getElementById('startMenu'),'TEST STREET ENCOUNTER');add(document.querySelector('.bottom'),'TEST ENCOUNTER');}
 // Expose for deterministic automated test on this private prototype only.
 if(cfg.lab){window.streetFightsTest={roster,chooseOpponent,selectPlayer,startFight,getMatch:()=>match,step,finish,dismiss,poseName};}
})();
