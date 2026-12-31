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
 return new Response(fs.readFileSync(f),{headers:{'Content-Type':f.endsWith('.html')?'text/html':f.endsWith('.js')?'application/javascript':f.endsWith('.css')?'text/css':/\.png$/i.test(f)?'image/png':/\.webp$/i.test(f)?'image/webp':/\.jpe?g$/i.test(f)?'image/jpeg':'application/octet-stream'}});
 })]},beforeParse(w){
  w.HTMLElement.prototype.scrollIntoView=function(){};w.HTMLMediaElement.prototype.play=()=>Promise.resolve();w.HTMLMediaElement.prototype.pause=function(){};
  const param={value:0,setValueAtTime(){},exponentialRampToValueAtTime(){},linearRampToValueAtTime(){},setTargetAtTime(){},cancelScheduledValues(){}};
  const n=()=>({frequency:{...param},gain:{...param},Q:{...param},detune:{...param},connect(){return this},disconnect(){},start(){},stop(){}});
  w.AudioContext=class{constructor(){this.currentTime=0;this.destination={};this.state='running';this.sampleRate=44100}createOscillator(){return n()}createGain(){return n()}createBiquadFilter(){return n()}createDynamicsCompressor(){return n()}createBufferSource(){return n()}createBuffer(){return {getChannelData:()=>new Float32Array(44100)}}resume(){return Promise.resolve()}close(){return Promise.resolve()}};
  const timeout=w.setTimeout.bind(w);w.setTimeout=(fn,ms,...args)=>timeout(fn,Math.min(ms||0,20),...args);
  if(saved)w.localStorage.setItem(key,saved);
 }});
 const w=dom.window,doc=w.document;
 await new Promise((resolve,reject)=>{if(doc.readyState==='complete')resolve();else{w.addEventListener('load',resolve,{once:true});setTimeout(()=>reject(Error('load timeout')),7000)}});
 await sleep(80);
 const ck=id=>{const b=doc.querySelector(id);assert(b,'missing '+id);b.click();};
 const read=()=>JSON.parse(w.localStorage.getItem(key));
 assert.deepEqual([...doc.querySelectorAll('#startMenu button')].map(x=>x.textContent.trim()),['MAKE A RUN','HOW TO PLAY']);
 ck('#makeRunBtn');await sleep(300);assert(read(),'game did not save; '+logs.join(' | ')+' errors '+errors.join(' | '));
 return {dom,w,doc,ck,read,errors,logs};
}
function safeText(doc,selector){return doc.querySelector(selector)?.textContent||''}
function enter(c,selector,keyname,digits){for(const k of digits)c.ck('['+selector+'="'+k+'"]');c.ck('['+selector+'="ENTER"]')}

function login(c,pin='2468'){enter(c,'data-pin','pin',pin)}
function transfer(c,kind,raw){c.ck('#atm-'+kind);enter(c,'data-amount-key','amountKey',raw)}



async function child(c){for(let i=0;i<80;i++){const f=c.doc.querySelector('.pusher-derby-overlay iframe'),d=f?.contentDocument;if(d?.getElementById('action')&&d.defaultView.RicoDerby)return d;await sleep(50)}throw Error('iframe unavailable '+c.errors.join(';'))}
function clock(d,rand=.5){const w=d.defaultView;let now=0,cb;Object.defineProperty(w.performance,'now',{value:()=>now});w.Math.random=()=>rand;w.requestAnimationFrame=f=>{cb=f;return 1};w.cancelAnimationFrame=()=>{cb=null};const tick=ms=>{now+=ms;const f=cb;cb=null;assert(f);f(now)};return {tick,click:id=>d.getElementById(id).click()}}
(async()=>{const c=await create();let re;try{
 const {w,doc,read}=c;w.closePanel();w.eval('cash=3000;heat=0');w.showRico();assert(!doc.querySelector('[data-character-game=rico]'));w.closePanel();w.eval('empireWinSeen=true');w.renderAll();w.showRico();const b=doc.querySelector('[data-character-game="rico"]');assert(b);assert(b.textContent.includes('Home Run Derby'));b.click();
 let d=await child(c),t=clock(d,.25);assert.equal(read().cash,3000);t.click('sound');t.click('action');assert.equal(read().cash,2900);
 t.tick(1587.5);t.click('action');assert.equal(read().ricoDerbySession.players[0],500);assert.equal(read().cash,2900);
 const raw=w.localStorage.getItem(key);re=await create(raw);d=await child(re);t=clock(d,.25);t.click('sound');assert.equal(re.read().cash,2900);assert.equal(d.getElementById('you').textContent,'500 FT');assert(d.getElementById('action').textContent.includes('RESUME'));
 t.click('action');
 for(let i=1;i<5;i++){t.tick(1587.5);t.click('action');t.tick(1000);t.tick(510);t.tick(650);if(i<4)t.tick(750);}
 assert.equal(re.read().ricoDerbySession.players.length,5);assert(re.read().ricoDerbySession.done);assert.equal(re.read().cash,3100);assert.equal(d.getElementById('action').textContent,'DERBY COMPLETE');assert(d.getElementById('action').disabled);
 t.click('reset');assert(!re.read().ricoDerbySession);assert.equal(re.read().cash,3100);assert(!re.w.marketStreetStory.miniAvailable('rico'));
 assert(!c.errors.length,c.errors.join(';'));assert(!re.errors.length,re.errors.join(';'));console.log('PASS embedded derby, exact stake once, autosave mid-flight, no re-rolling resolved score, correct payout, weekly limit and exit.');
 }finally{c.dom.window.close();re?.dom.window.close()}})().catch(e=>{console.error(e.stack);process.exit(1)});
