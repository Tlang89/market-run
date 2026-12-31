const {JSDOM,VirtualConsole,requestInterceptor}=require('jsdom');
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const root=process.cwd(),html=fs.readFileSync(path.join(root,'index.html'),'utf8'),key='pusher_lifetime_save_v3_final_lifetime';
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function create(saved,archive){
 const errors=[], logs=[];const vc=new VirtualConsole();vc.on('jsdomError',e=>{if(!/Not implemented.*(?:canvas|navigation)|Could not parse CSS stylesheet/i.test(e.message))errors.push(e.message+' ['+(e.cause?.message||'')+']');});vc.on('log',(...v)=>logs.push(v.map(String).join(' ')));
 const dom=new JSDOM(html,{url:'https://market-run-scene-qa.invalid/',runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:vc,resources:{interceptors:[requestInterceptor(req=>{
 const u=new URL(req.url);if(u.hostname!=='market-run-scene-qa.invalid')return new Response('',{status:404});
 const f=path.join(root,decodeURIComponent(u.pathname));if(!f.startsWith(root)||!fs.existsSync(f))return new Response('',{status:404});
 if(/\.(png|webp|jpe?g|svg)$/i.test(f))return new Response('<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><rect width="200" height="200" fill="black"/></svg>',{headers:{'Content-Type':'image/svg+xml'}});
 return new Response(fs.readFileSync(f),{headers:{'Content-Type':f.endsWith('.js')?'application/javascript':f.endsWith('.css')?'text/css':/\.png$/i.test(f)?'image/png':/\.webp$/i.test(f)?'image/webp':/\.jpe?g$/i.test(f)?'image/jpeg':'application/octet-stream'}});
 })]},beforeParse(w){
  w.HTMLElement.prototype.scrollIntoView=function(){};w.HTMLMediaElement.prototype.play=()=>Promise.resolve();w.HTMLMediaElement.prototype.pause=function(){};
  const param={value:0,setValueAtTime(){},exponentialRampToValueAtTime(){},linearRampToValueAtTime(){},setTargetAtTime(){},cancelScheduledValues(){}};
  const n=()=>({frequency:{...param},gain:{...param},Q:{...param},detune:{...param},connect(){return this},disconnect(){},start(){},stop(){}});
  w.AudioContext=class{constructor(){this.currentTime=0;this.destination={};this.state='running';this.sampleRate=44100}createOscillator(){return n()}createGain(){return n()}createBiquadFilter(){return n()}createDynamicsCompressor(){return n()}createBufferSource(){return n()}createBuffer(){return {getChannelData:()=>new Float32Array(44100)}}resume(){return Promise.resolve()}close(){return Promise.resolve()}};
  const timeout=w.setTimeout.bind(w);w.setTimeout=(fn,ms,...args)=>timeout(fn,Math.min(ms||0,20),...args);
  if(saved)w.localStorage.setItem(key,saved);if(archive)w.localStorage.setItem('pusher_last_completed_comic_v1',archive);
 }});
 const w=dom.window,doc=w.document;
 await new Promise((resolve,reject)=>{if(doc.readyState==='complete')resolve();else{w.addEventListener('load',resolve,{once:true});setTimeout(()=>reject(Error('load timeout')),7000)}});
 await sleep(80);
 const ck=id=>{const b=doc.querySelector(id);assert(b,'missing '+id);b.click();};
 const read=()=>JSON.parse(w.localStorage.getItem(key));
 assert.deepEqual([...doc.querySelectorAll('#startMenu button')].map(x=>x.textContent.trim()),['MAKE A RUN','HOW TO PLAY']);
 ck('#makeRunBtn');await sleep(300);if(!archive)assert(read(),'game did not save; '+logs.join(' | ')+' errors '+errors.join(' | '));
 return {dom,w,doc,ck,read,errors,logs};
}
function safeText(doc,selector){return doc.querySelector(selector)?.textContent||''}
function enter(c,selector,keyname,digits){for(const k of digits)c.ck('['+selector+'="'+k+'"]');c.ck('['+selector+'="ENTER"]')}

function login(c,pin='2468'){enter(c,'data-pin','pin',pin)}
function transfer(c,kind,raw){c.ck('#atm-'+kind);enter(c,'data-amount-key','amountKey',raw)}


(async()=>{const c=await create();try{
const {doc,w,ck}=c;assert.equal(doc.querySelector('#market-atm').textContent,'ATMs available');
ck('#market-atm');assert(doc.querySelector('[data-pin="2"]'));login(c,'2468');assert(doc.querySelector('#atm-deposit'));transfer(c,'deposit','10');assert.equal(JSON.parse(w.localStorage.getItem(key)).bank,10);
w.closePanel();ck('#to-pages');assert.equal(doc.querySelector('#market-atm').textContent,'ATMs available');ck('#market-atm');assert(doc.querySelector('[data-pin="2"]'));login(c,'2468');assert(doc.querySelector('#atm-withdraw'));w.closePanel();
ck('#to-quick');assert(doc.querySelector('#market-atm'));assert.equal(doc.querySelectorAll('#startMenu button').length,2);
w.eval('cash=0;bank=5000');w.renderAll();
for(const view of ['marketWrap','game-actions','game-inventory']){w.marketJump(view);const atm=doc.querySelector('#global-atm');assert(atm&&!atm.hidden&&!atm.disabled);atm.click();assert(doc.querySelector('.atm-closeup'));login(c,'2468');assert(doc.querySelector('#atm-withdraw'));w.closePanel();assert.equal(JSON.parse(w.localStorage.getItem(key)).cash,0);}
c.ck('#global-atm');login(c,'2468');transfer(c,'withdraw','100');assert.equal(JSON.parse(w.localStorage.getItem(key)).cash,100);assert.equal(JSON.parse(w.localStorage.getItem(key)).bank,4900);w.closePanel();
assert(!c.errors.length,c.errors.join(';'));console.log('PASS one-tap ATM in picture and chart views, PIN, deposit, saved bank balance and original two entrance buttons');
}finally{c.dom.window.close()}})().catch(e=>{console.error(e.stack);process.exit(1)});
