/* Private encounter prototype: no production save or source is touched. */
(() => {
 const cfg=window.PUSHER_COMBAT_CONFIG;
 if(!cfg||cfg.enabled!==true)return;
 const assetBase=new URL(cfg.assetRoot||'./',document.currentScript.src);
 const assetURL=name=>{const url=new URL(name,assetBase);url.searchParams.set('v','beta-combat-repair-20261229');return url.href;};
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
 roster.forEach(f=>{f.image=assetURL(f.image)});
 const $=s=>document.querySelector(s),cap=(v,min,max)=>Math.max(min,Math.min(max,v));
 let root=null,match=null,frame=0,keys=new Set(),queued=new Set(),stickKeys=new Set(),stickAmount=0,stickPointer=null,last=0,selectedOpponent=null,activeContext=null;
 let atlas=new Image();let cells=null;
 atlas.onload=()=>{cells=[{"x": 21, "y": 13, "w": 386, "h": 429}, {"x": 474, "y": 12, "w": 379, "h": 430}, {"x": 931, "y": 11, "w": 366, "h": 431}, {"x": 1364, "y": 11, "w": 392, "h": 430}, {"x": 23, "y": 449, "w": 366, "h": 435}, {"x": 466, "y": 458, "w": 362, "h": 428}, {"x": 902, "y": 450, "w": 398, "h": 435}, {"x": 1353, "y": 449, "w": 397, "h": 435}]};
 atlas.src=assetURL('combat-atlas.png');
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
 const poseSheets=(poseManifest.sheets||[]).map(src=>{const im=new Image();im.src=assetURL(src);return im});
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
 screen('<div><div class="sf-kicker">'+(context.lab?'Encounter lab':context.friendly?'Friendly spar':'Street encounter')+' · '+city+'</div><h1 class="sf-heading">'+f.name+' awaits</h1></div><p class="sf-copy">'+f.style+' • '+f.desc+' Choose your fighter. '+(context.lab||context.friendly?'No financial or health consequences.':'Winning protects your cash; a loss or retreat costs condition, cash and heat.')+'</p>'+handPicker()+'<div class="sf-roster">'+roster.map(x=>card(x,x.id===opponent)).join('')+'</div><button data-close>Back</button>');
 root.querySelectorAll('[data-id]').forEach(b=>b.onclick=()=>startFight(b.dataset.id,opponent,context));$('[data-close]').onclick=()=>{context.lab?chooseOpponent():dismiss()};}
 function hud(f,side){return '<div class="sf-fighter '+(side?'sf-right':'')+'">'+portrait(f,'sf-face')+'<div><div class="sf-role">'+(side?'OPPONENT':'YOU')+'</div><div class="sf-name">'+f.name+'</div><div class="sf-style">'+f.style+'</div><div class="sf-health"><i id="sf-h'+side+'"></i></div><div class="sf-super"><i id="sf-s'+side+'" style="width:0%"></i></div></div></div>'}
 function fighter(f,x,initial=100){return {f,x,hp:initial,meter:0,cool:0,stun:0,guard:false,move:0,attack:null,flash:0,combo:0}}
 function spriteReady(f){const p=portraits[f.id];return !!((cells&&atlas.complete&&atlas.naturalWidth)||(p&&p.complete&&p.naturalWidth));}
 function combatReady(){return !!(match&&spriteReady(match.p.f)&&spriteReady(match.e.f));}
 function startFight(id,enemy,context){const a=find(id),b=find(enemy);activeContext=context;keys.clear();queued.clear();clearStick();
 screen('<div class="sf-top"><div class="sf-kicker">The PU$HER · Street Fights</div><div class="sf-copy">'+city+' · Day '+day+' · '+(context.lab?'Preview encounter':context.friendly?'Sparring match':'Your run is on the line')+'</div>'+handPicker()+'</div><div class="sf-hud">'+hud(a,0)+'<div class="sf-clock"><small>ROUND 1</small><span id="sf-time">45</span></div>'+hud(b,1)+'</div><div class="sf-arena"><canvas id="sf-canvas" width="800" height="450" aria-label="Fighting arena"></canvas><div class="sf-flash" id="sf-message">READY?</div><button class="sf-primary sf-startfight" id="sf-startfight">START FIGHT</button></div><div class="sf-controls sf-arcade" aria-label="Arcade fight controls"><section class="sf-control-group sf-move-pad" aria-label="Left thumb joystick"><div class="sf-pad-label">MOVE</div><div class="sf-stick-area" id="sf-joystick" tabindex="0" role="group" aria-label="Arcade joystick. Drag left or right to move, down to guard. Keyboard A and D or arrow keys."><div class="sf-stick-base"></div><span class="sf-stick-arrow sf-stick-left" aria-hidden="true">◀</span><span class="sf-stick-arrow sf-stick-right" aria-hidden="true">▶</span><span class="sf-stick-arrow sf-stick-down" aria-hidden="true">▼</span><span class="sf-stick-shaft"></span><span class="sf-stick-ball"></span></div><div class="sf-stick-caption"><span id="sf-stick-feedback">DRAG TO MOVE</span><small>↓ Guard · Click feedback <b class="sf-key-hint">· A / D / Space</b></small></div></section><section class="sf-control-group sf-attack-pad" aria-label="Right thumb attacks"><div class="sf-pad-label">FIGHT</div><div class="sf-round-grid"><div class="sf-round-slot sf-guard-slot"><button data-input="guard" aria-label="Hold guard">'+actionIcon('shield')+'<span>GUARD</span></button><small>Hold <b class="sf-key-hint">· Space</b></small></div><div class="sf-round-slot sf-super-slot"><button data-input="special" aria-label="Special: '+a.special+'">'+actionIcon('bolt')+'<span>SUPER</span></button><small>'+a.special+' <b class="sf-key-hint">· L</b></small></div><div class="sf-round-slot sf-light-slot"><button data-input="light" aria-label="Quick: '+moveLabels[a.id][0]+'">'+attackIcon(a,false)+'<span>QUICK</span></button><small>'+moveLabels[a.id][0]+' <b class="sf-key-hint">· J</b></small></div><div class="sf-round-slot sf-heavy-slot"><button data-input="heavy" aria-label="Heavy: '+moveLabels[a.id][1]+'">'+attackIcon(a,true)+'<span>HEAVY</span></button><small>'+moveLabels[a.id][1]+' <b class="sf-key-hint">· K</b></small></div></div></section></div><div class="sf-bottom"><span class="sf-badge" id="sf-tip">Drag stick · tap attacks</span><button id="sf-pause">Pause</button><button id="sf-retreat">Retreat</button></div>','sf-play');
 bg=new Image();bg.src=cityBg[city]||assetURL('chicago_street.png');
 match={p:fighter(a,260,100),e:fighter(b,540,100),context,time:45,ready:1.25,awaiting:true,enemyDelay:1.3,notice:'READY?',nt:1.25,paused:false,done:false,particles:[],result:null};
 function arm(){if(match?.awaiting&&!combatReady()){notice('LOADING FIGHTERS',2);return false;}if(match?.awaiting){match.awaiting=false;match.ready=1.25;$('#sf-startfight')?.remove();notice('GET READY!',1.25);}return true;}
 $('#sf-startfight').onclick=arm;installStick(arm);
 root.querySelectorAll('[data-input]').forEach(el=>{
 const code=el.dataset.input;
 el.addEventListener('pointerdown',ev=>{ev.preventDefault();if(!arm())return;el.setPointerCapture?.(ev.pointerId);keys.add(code);if(['light','heavy','special'].includes(code))queued.add(code);el.classList.add('is-down')});
 const release=()=>{keys.delete(code);el.classList.remove('is-down')};
 el.addEventListener('pointerup',release);el.addEventListener('pointercancel',release);el.addEventListener('lostpointercapture',release);
 el.addEventListener('click',ev=>{if(ev.detail===0&&!['left','right','guard'].includes(code)&&arm()){queued.add(code)}});
 });
 $('#sf-pause').onclick=()=>{if(!match||match.done||match.awaiting)return;match.paused=!match.paused;keys.clear();queued.clear();clearStick();$('#sf-pause').textContent=match.paused?'Resume':'Pause';$('#sf-message').textContent=match.paused?'PAUSED':'FIGHT!'};
 $('#sf-retreat').onclick=()=>{if(match&&!match.done){if(match.awaiting&&!combatReady()){dismiss();closePanel();renderAll();return;}if(confirm('Retreat from this encounter?'))finish('retreat')}};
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
  el.addEventListener('pointerdown',ev=>{if(stickPointer!==null||ev.pointerType==='mouse'&&ev.button!==0)return;ev.preventDefault();try{initAudio()}catch{}if(!arm())return;stickPointer=ev.pointerId;try{el.setPointerCapture?.(ev.pointerId)}catch{}track(ev)});
  el.addEventListener('pointermove',ev=>{if(ev.pointerId!==stickPointer)return;ev.preventDefault();track(ev)});
  const release=ev=>{if(ev.pointerId===stickPointer)clearStick(ev.type==='pointerup',ev.pointerType)};
  el.addEventListener('pointerup',release);el.addEventListener('pointercancel',release);el.addEventListener('lostpointercapture',release);
 }
 const map={a:'left',d:'right',ArrowLeft:'left',ArrowRight:'right',' ':'guard',j:'light',k:'heavy',l:'special'};
 window.addEventListener('keydown',e=>{if(!match)return;const k=map[e.key]||map[e.key.toLowerCase()];if(k){e.preventDefault();e.stopImmediatePropagation();if(match.awaiting){if(!combatReady())return;document.querySelector('#sf-startfight')?.click();}keys.add(k);if(['light','heavy','special'].includes(k))queued.add(k)}},true);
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
 const start=$('#sf-startfight');if(start){const ready=combatReady();start.disabled=!ready;start.textContent=ready?'START FIGHT':'LOADING FIGHTERS…';$('#sf-retreat').textContent=ready?'Retreat':'Return safely';}
 $('#sf-time').textContent=Math.max(0,Math.ceil(m.time));$('#sf-message').textContent=m.awaiting?(combatReady()?'CHOOSE YOUR MOMENT':'LOADING FIGHTERS · NO PENALTY'):m.paused?'PAUSED':m.nt>0?m.notice:'';$('[data-input="special"]').disabled=m.p.meter<100;$('#sf-tip').textContent=m.p.meter>=100?'SUPER READY!': 'Super '+Math.round(m.p.meter)+'% · Guard then counter';
 }
 function tick(ts){if(!match||match.done)return;let dt=Math.min(.048,Math.max(0,(ts-last)/1000));last=ts;if(!match.paused)step(dt);if(match&&!match.done){draw();frame=requestAnimationFrame(tick)}}
 function finish(result){const m=match;if(!m||m.done)return;m.done=true;cancelAnimationFrame(frame);keys.clear();clearStick();
 const c=m.context,win=result==='win',friendly=c.lab||c.friendly;let impactText=c.lab?'Preview only. Your run is unchanged.':'Friendly spar. Your run is unchanged.',applied=false;
 const loss=Math.round((100-m.p.hp)*.12)+(win?0:result==='retreat'?3:6),heatGain=win?4:result==='retreat'?5:10;let cashLoss=win?0:Math.min(cash,result==='retreat'?150:350);
 if(!friendly){health=Math.max(0,health-loss);heat+=heatGain;cash-=cashLoss;applied=true;impactText='Condition −'+loss+' · Heat +'+heatGain+' · Cash −'+money(cashLoss);log('Street fight vs '+selectedOpponent.name+': '+result+'. '+impactText,win?'good':'bad');saveGame(false);}
 screen('<div class="sf-res"><div class="sf-kicker">'+(c.lab?'Encounter test':c.friendly?'Sparring complete':'Street encounter complete')+'</div><h2>'+({win:'Victory',loss:'Defeat',draw:'Draw',retreat:'Retreated'}[result])+'</h2><p>'+m.p.f.name+' '+Math.round(m.p.hp)+'% · '+m.e.f.name+' '+Math.round(m.e.hp)+'%</p><p>'+impactText+'</p><button class="sf-primary" data-return>'+(c.lab?'Back to encounter lab':'Return to Market Run')+'</button></div>');
 $('[data-return]').onclick=()=>{dismiss();if(c.lab){chooseOpponent()}else if(applied){closePanel();brokeCheck('street fight');renderAll()}else if(c.pressure){closePanel();renderAll()}};
 }
 // Public teaser only. Additional comic artwork is retained privately.
 const comicPages=[
   {page:0,label:'Cover',file:'market-comic-00.webp'},
   {page:1,label:'Page 1',file:'market-comic-01.webp'}
 ];
 const comicMax=()=>Math.max(...comicPages.map(p=>p.page));
 const comicUnlocked=()=>Math.min(comicMax(),Math.max(0,window.marketComicProgress?.getUnlocked()||0));
 let comicLastViewed=0;
 function openComicReader(requestedPage){
   const unlocked=comicUnlocked(), available=comicPages.filter(p=>p.page<=unlocked);
   const requested=typeof requestedPage==='number'?available.findIndex(p=>p.page===requestedPage):-1;
   let index=requested>=0?requested:Math.min(comicLastViewed,available.length-1),zoomed=false;
   screen('<div class="sf-reader-top"><div><div class="sf-kicker">The PU$HER · Street comic</div><div class="sf-reader-title">STORY ARCHIVE</div></div><button data-close>Close</button></div><div class="sf-reader-status"><span id="sf-reader-unlocked"></span><button id="sf-reader-zoom" aria-pressed="false">Zoom</button></div><div class="sf-reader-stage" id="sf-reader-stage"><img id="sf-reader-image" alt="Comic page"></div><div class="sf-reader-controls"><button id="sf-reader-prev">◀ Previous</button><select id="sf-reader-select" aria-label="Choose an unlocked comic page"></select><button id="sf-reader-next">Next ▶</button></div><p class="sf-reader-hint" id="sf-reader-hint"></p>','sf-reader');
   const stage=document.querySelector('#sf-reader-stage'),img=document.querySelector('#sf-reader-image'),select=document.querySelector('#sf-reader-select');
   available.forEach((entry,i)=>{const opt=document.createElement('option');opt.value=String(i);opt.textContent=entry.label;select.append(opt)});
   function frame(){const entry=available[index];comicLastViewed=index;img.src=assetURL(entry.file);img.alt='The PU$HER — '+entry.label;select.value=String(index);document.querySelector('#sf-reader-prev').disabled=index===0;document.querySelector('#sf-reader-next').disabled=index===available.length-1;document.querySelector('#sf-reader-unlocked').textContent=entry.label+' · '+unlocked+' / '+comicMax()+' pages unlocked';document.querySelector('#sf-reader-hint').textContent=unlocked<comicMax()?'Meet characters during your run to unlock the next story page.':'Teaser complete. More story chapters are planned for the full game.';stage.scrollTop=0;stage.scrollLeft=0;}
   document.querySelector('#sf-reader-prev').onclick=()=>{if(index>0){index--;frame()}};
   document.querySelector('#sf-reader-next').onclick=()=>{if(index+1<available.length){index++;frame()}};
   select.onchange=()=>{index=Number(select.value);frame()};
   document.querySelector('#sf-reader-zoom').onclick=()=>{zoomed=!zoomed;stage.classList.toggle('sf-reader-zoomed',zoomed);const b=document.querySelector('#sf-reader-zoom');b.textContent=zoomed?'Fit':'Zoom';b.setAttribute('aria-pressed',String(zoomed));stage.scrollLeft=0;stage.scrollTop=0};
   document.querySelector('[data-close]').onclick=dismiss;
   frame();
 }
 function addComicUnlock(comic){
   if(!comic)return;
   const page=window.marketComicProgress?.unlockEncounter(comicMax());
   if(page===null||page===undefined)return;
   const b=document.createElement('button');b.type='button';b.className='btnGold sf-story-unlocked';b.textContent='Story unlocked · Page '+page;b.onclick=()=>openComicReader(page);comic.append(b);
 }
 // Donnie's optional 7–11 game. A pending point survives refresh and save transfer.
 function showDonnieDice(button){
   const dice=window.donnieStreetDice;
   if (!dice?.available()) return;
   const point=dice.point(),stake=money(dice.stake);
   screen('<div class="sf-res sf-dice"><div class="sf-kicker">Donnie · Street Luck</div><h2>7–11 STREET DICE</h2><p>One round per in-game week · Stake '+stake+' game cash only.</p><div class="sf-dice-pair" aria-label="Two dice"><span class="sf-die" aria-hidden="true">?</span><span class="sf-die" aria-hidden="true">?</span></div><p id="sf-dice-outcome" role="status">'+(point?'POINT '+point+' · Roll it again before a 7.':'First throw: 7 or 11 wins; 2, 3 or 12 loses. Any other total sets your point.')+'</p><button class="sf-primary" id="sf-dice-roll">'+(point?'Roll for point '+point:'Roll · '+stake)+'</button><button id="sf-dice-back">Back to Donnie</button></div>','sf-dice-shell');
   const roll=$('#sf-dice-roll'), outcome=$('#sf-dice-outcome'), pair=root.querySelectorAll('.sf-die');
   roll.onclick=()=>{
     roll.disabled=true;
     const result=dice.roll();
     if(!result){outcome.textContent='The round is unavailable.';return;}
     const faces=['','⚀','⚁','⚂','⚃','⚄','⚅'];
     pair[0].textContent=faces[result.a];pair[1].textContent=faces[result.b];
     root.querySelector('.sf-dice-pair').setAttribute('aria-label','Rolled '+result.a+' and '+result.b);
     outcome.textContent=result.a+' + '+result.b+' = '+result.total+' · '+result.result;
     outcome.dataset.outcome=result.outcome;
     if(result.outcome==='point'){
       roll.textContent='Roll for point '+result.point;roll.disabled=false;
       button.textContent='Continue 7–11 · Point '+result.point;
     }else{
       roll.textContent=result.outcome==='win'?'WIN':'LOSS';button.disabled=true;button.textContent='Dice played this week';
     }
   };
   $('#sf-dice-back').onclick=()=>{dismiss();renderAll()};
 }
 function addDonnieDice(comic){
   const dice=window.donnieStreetDice;
   if(!comic||!dice||comic.querySelector('[data-donnie-dice]'))return;
   const b=document.createElement('button');b.type='button';b.className='btnGold';b.dataset.donnieDice='';b.disabled=!dice.available();b.textContent=b.disabled?dice.unavailableReason():dice.point()?'Continue 7–11 · Point '+dice.point():'Roll 7–11';b.onclick=()=>showDonnieDice(b);comic.append(b);
 }
 const pressureDialogue={donnie:'Word travels fast. Want to sharpen your moves?',perrkey:'The block is hot. Show me your footwork.',cake:'Time to see who can stand their ground.',comedian:'The street is loud. Care for a different kind of hand?',connor:'Markets are moving. Keep your footing.',tommy:'Things are getting tense out here.',rico:'You holding your own on this block?',eddy:'No speech. Just a nod.'};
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
  oldShow(f.name.toUpperCase(),f.image,'Street pressure: '+pressure+'.<br><br>“'+pressureDialogue[f.id]+'”<br><br>Friendly sparring is optional and won’t change your cash, condition or heat.','<button class="btnGold" data-pressure-spar>Friendly spar</button><button onclick="closePanel();renderAll()">Keep moving</button>','Street Pressure');
  const comic=document.querySelector('.overlay .comic'),spar=comic?.querySelector('[data-pressure-spar]');
  if(!comic||!spar)return false;
  spar.onclick=()=>selectPlayer(f.id,{friendly:true,pressure:true});
  addComicUnlock(comic);
  if(f.id==='donnie')addDonnieDice(comic);
  log(f.name+' appeared under street pressure.', 'info');
  return true;
 };
 const comicDeck=document.querySelector('.bottom');
 if(comicDeck){const b=document.createElement('button');b.type='button';b.className='action';b.id='streetComicBtn';b.textContent='STREET COMIC';b.onclick=()=>openComicReader();comicDeck.appendChild(b)}
 // Existing hostile encounter buttons now launch actual interactive matches.
 const oldShow=showPanel;
 tonieFight=()=>selectPlayer('tommy',{friendly:false});ricoFight=()=>selectPlayer('rico',{friendly:false});eddyFight=()=>selectPlayer('eddy',{friendly:false});
 // Friendly encounters keep their original choices. The sparring option doesn't replace their story.
 showPanel=function(title,img,body,buttons,tag){const r=oldShow(title,img,body,buttons,tag);
 const t=String(title).toLowerCase();
 let id=t.includes('donnie')&&!/remembers|word/.test(t)?'donnie':t==='the comedian'?'comedian':t.includes('cake jaw')?'cake':t.includes('perrkey')?'perrkey':t==='market man'||t==='connor market man'?'connor':t.includes('tommy two')?'tommy':t.includes('rico')?'rico':t.includes('eddy')?'eddy':null;
 if(id){const comic=document.querySelector('.overlay .comic');if(comic){
  if(['donnie','comedian','cake','perrkey','connor'].includes(id)){const btn=document.createElement('button');btn.type='button';btn.textContent='Friendly spar';btn.className='btnGold';btn.onclick=()=>selectPlayer(id,{friendly:true});comic.append(btn)}
  addComicUnlock(comic);
  if(id==='donnie')addDonnieDice(comic);
 }}
 return r};
 const add=(host,text)=>{if(!host)return;const d=document.createElement('button');d.type='button';d.className=host.id==='startMenu'?'startBtn':'action';d.textContent=text;d.onclick=chooseOpponent;host.appendChild(d)};
 if(cfg.lab){add(document.getElementById('startMenu'),'TEST STREET ENCOUNTER');add(document.querySelector('.bottom'),'TEST ENCOUNTER');}
 // Expose for deterministic automated test on this private prototype only.
 if(cfg.lab){window.streetFightsTest={roster,chooseOpponent,selectPlayer,startFight,getMatch:()=>match,step,finish,dismiss,poseName};}
})();
