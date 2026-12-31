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
  w.HTMLElement.prototype.scrollIntoView=function(){};w.ResizeObserver=class{observe(){}};const dp=w.HTMLDialogElement.prototype;if(!dp.showModal)dp.showModal=function(){this.setAttribute('open','')};if(!dp.close)dp.close=function(){this.removeAttribute('open')};w.HTMLMediaElement.prototype.play=()=>Promise.resolve();w.HTMLMediaElement.prototype.pause=function(){};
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


(async()=>{let c=await create(),re;try{const {w,doc,ck,read}=c;assert(doc.querySelector('#blue-destination').hidden);ck('#global-atm');enter(c,'data-pin','pin','2468');assert(!doc.querySelector('#atm-blue-lantern'));ck('#atm-deposit');enter(c,'data-amount-key','amountKey','6037');assert(doc.querySelector('#secret-continue'));ck('#secret-continue');assert(doc.querySelector('#blue-spin'));assert(read().beta.used.includes('6037'));assert(!doc.querySelector('#blue-destination').hidden);const before=read().cash;w.Math.random=()=>0;ck('#blue-spin');await sleep(50);assert.equal(read().cash,before+10000);ck('#blue-back-market');w.marketJump('game-actions');assert(!doc.querySelector('#blue-destination').hidden);ck('#blue-destination');assert(doc.querySelector('#blue-spin'));ck('#blue-exit');assert(doc.querySelector('#betaPin'));enter(c,'data-pin','pin','2468');assert(doc.querySelector('#atm-blue-lantern'));ck('#atm-blue-lantern');assert(doc.querySelector('#blue-spin'));ck('#blue-exit');ck('#atm-deposit');enter(c,'data-amount-key','amountKey','6037');assert(doc.querySelector('#repeat-blue-lantern'));ck('#repeat-blue-lantern');assert(doc.querySelector('#blue-spin'));ck('#blue-back-market');re=await create(JSON.stringify(read()));re.w.marketJump('game-actions');assert(!re.doc.querySelector('#blue-destination').hidden);re.ck('#blue-destination');assert(re.doc.querySelector('#blue-spin'));assert(read().cash===re.read().cash);assert(!c.errors.length,c.errors.join(';'));assert(!re.errors.length,re.errors.join(';'));console.log('PASS Blue Lantern one-time unlock, first receipt, repeated ATM code shortcut, prominent ATM menu, Actions destination, PIN guard, multiple spins, exit and reload.');}finally{c.dom.window.close();re?.dom.window.close()}})().catch(e=>{console.error(e.stack);process.exit(1)});
