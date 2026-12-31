const {JSDOM,VirtualConsole,requestInterceptor}=require('jsdom');
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const root=process.cwd(),html=fs.readFileSync(path.join(root,'index.html'),'utf8'),key='pusher_lifetime_save_v3_final_lifetime';
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function create(saved){
 const errors=[], logs=[];const vc=new VirtualConsole();vc.on('jsdomError',e=>{if(!/Not implemented.*(?:canvas|navigation)|Could not parse CSS stylesheet/i.test(e.message))errors.push(e.message+' ['+(e.cause?.message||'')+']');});vc.on('log',(...v)=>logs.push(v.map(String).join(' ')));
 const dom=new JSDOM(html,{url:'https://market-run-scene-qa.invalid/',runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:vc,resources:{interceptors:[requestInterceptor(req=>{
 const u=new URL(req.url);if(u.hostname!=='market-run-scene-qa.invalid')return new Response('',{status:404});
 const f=path.join(root,decodeURIComponent(u.pathname));if(!f.startsWith(root)||!fs.existsSync(f))return new Response('',{status:404});
 if(/\.(png|webp|jpe?g|svg)$/i.test(f))return new Response('<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><rect width="200" height="200" fill="black"/></svg>',{headers:{'Content-Type':'image/svg+xml'}});
 return new Response(fs.readFileSync(f),{headers:{'Content-Type':f.endsWith('.js')?'application/javascript':f.endsWith('.css')?'text/css':/\.png$/i.test(f)?'image/png':/\.webp$/i.test(f)?'image/webp':/\.jpe?g$/i.test(f)?'image/jpeg':'application/octet-stream'}});
 })]},beforeParse(w){
  w.HTMLElement.prototype.scrollIntoView=function(){};w.ResizeObserver=class{observe(){}};const dp=w.HTMLDialogElement.prototype;if(!dp.showModal)dp.showModal=function(){this.setAttribute('open','')};if(!dp.close)dp.close=function(){this.removeAttribute('open')};w.mediaActions=[];w.HTMLMediaElement.prototype.play=function(){w.mediaActions.push({type:'play',id:this.id});return Promise.resolve()};w.HTMLMediaElement.prototype.pause=function(){w.mediaActions.push({type:'pause',id:this.id})};
  const param={value:0,setValueAtTime(){},exponentialRampToValueAtTime(){},linearRampToValueAtTime(){},setTargetAtTime(){},cancelScheduledValues(){}};
  const n=()=>({frequency:{...param},gain:{...param},Q:{...param},detune:{...param},connect(){return this},disconnect(){},start(){},stop(){}});
  w.AudioContext=class{constructor(){this.currentTime=0;this.destination={};this.state='running';this.sampleRate=44100}createOscillator(){return n()}createGain(){return n()}createBiquadFilter(){return n()}createDynamicsCompressor(){return n()}createBufferSource(){return n()}createBuffer(){return {getChannelData:()=>new Float32Array(44100)}}resume(){return Promise.resolve()}close(){return Promise.resolve()}};
  const timeout=w.setTimeout.bind(w);w.setTimeout=(fn,ms,...args)=>timeout(fn,Math.min(ms||0,20),...args);
  if(saved)w.localStorage.setItem(key,saved);
 }});
 const w=dom.window,doc=w.document;
 await new Promise((resolve,reject)=>{if(doc.readyState==='complete')resolve();else{w.addEventListener('load',resolve,{once:true});setTimeout(()=>reject(Error('load timeout')),7000)}});
 await sleep(200);
 const ck=id=>{const b=doc.querySelector(id);assert(b,'missing '+id);b.click();};
 const read=()=>JSON.parse(w.localStorage.getItem(key));
 assert.deepEqual([...doc.querySelectorAll('#startMenu button')].map(x=>x.textContent.trim()),['MAKE A RUN','HOW TO PLAY']);
 ck('#makeRunBtn');await sleep(300);assert(read(),'game did not save; '+logs.join(' | '));
 return {dom,w,doc,ck,read,errors,logs};
}
function safeText(doc,selector){return doc.querySelector(selector)?.textContent||''}
function enter(c,selector,keyname,digits){for(const k of digits)c.ck('['+selector+'="'+k+'"]');c.ck('['+selector+'="ENTER"]')}


(async()=>{let c=await create(),re;try{
  const {w,doc,ck,read}=c;
  function atm(x){x.w.closePanel();x.ck('#global-atm');enter(x,'data-pin','pin','2468')}
  function redeem(x,code){x.ck('#atm-deposit');enter(x,'data-amount-key','amountKey',code);assert(x.doc.querySelector('.secret-confirmation').textContent.includes(code))}
  const track=doc.getElementById('secretStreetTape');assert(track.src.endsWith('gunners-hustlers-hook.m4a')&&track.loop);assert(fs.existsSync(path.join(root,'gunners-hustlers.m4a')));assert(fs.existsSync(path.join(root,'gunners-hustlers-hook.m4a')));assert(doc.getElementById('voicePlaya').src.endsWith('playa_hand.m4a'));
  assert(!w.marketSecretTape.available());atm(c);redeem(c,'8080');assert(read().beta.used.includes('8080'));assert(!w.marketSecretTape.available());assert(!w.marketSecretTape.toggle());assert(!w.mediaActions.some(x=>x.type==='play'&&x.id==='voicePlaya'));ck('#secret-continue');assert(!doc.querySelector('[data-secret-tape-toggle]'));
  atm(c);redeem(c,'2589');ck('#secret-continue');assert(read().empireWinSeen);w.closePanel();w.renderAll();w.closePanel();assert(w.marketSecretTape.available());assert(w.openPusherWorld());let play=doc.querySelector('[data-secret-tape-toggle]');assert(play);play.click();assert(w.marketSecretTape.playing());assert(w.mediaActions.some(x=>x.type==='play'&&x.id==='secretStreetTape'));assert(play.textContent.includes('Return to original'));play.click();assert(!w.marketSecretTape.playing());assert(w.mediaActions.some(x=>x.type==='pause'&&x.id==='secretStreetTape'));assert(w.eval('music!==null'));const mute=doc.querySelector('.pusher-world-links [data-music-off-toggle]');assert(mute);mute.click();assert(read().beta.musicOff);assert(w.eval('music===null&&beatTimer===null&&ambienceTimer===null'));w.startMusic();assert(w.eval('music===null'));play.click();assert(w.marketSecretTape.playing());assert.equal(read().beta.musicOff,false);mute.click();assert(!w.marketSecretTape.playing());assert(read().beta.musicOff);
  const exact=JSON.stringify(read());re=await create(exact);assert(re.w.marketSecretTape.available());assert(!re.w.marketSecretTape.playing());assert(re.read().beta.musicOff);assert(re.w.eval('music===null'));re.ck('#music-off-action');assert.equal(re.read().beta.musicOff,false);assert(re.w.eval('music!==null'));assert.equal(re.read().beta.used.includes('8080'),true);assert(!c.errors.length,c.errors.join(';'));assert(!re.errors.length,re.errors.join(';'));console.log('PASS 8080 rank guard, original media preserved, exact user instrumental source, optional play/stop, original street loop restored, save/reload.');
}finally{c.dom.window.close();re?.dom.window.close()}})().catch(e=>{console.error(e);process.exit(1)});
