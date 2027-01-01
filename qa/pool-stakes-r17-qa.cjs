const fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const {JSDOM,VirtualConsole,requestInterceptor}=require('jsdom');
const root=process.cwd(), key='pusher_lifetime_save_v3_final_lifetime';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const errors=[];const vc=new VirtualConsole();
vc.on('jsdomError',e=>{if(!/not implemented.*(?:canvas|navigation|resizeobserver)|Could not parse CSS stylesheet/i.test(e.message))errors.push(e.message+' '+(e.cause?.message||''))});
const noop=()=>{}, grad=()=>({addColorStop:noop}),ctx=new Proxy({createLinearGradient:grad,createRadialGradient:grad},{get:(o,k)=>o[k]||noop});
const dom=new JSDOM(fs.readFileSync(path.join(root,'index.html'),'utf8'),{url:'https://market-run-qa.invalid/',runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:vc,resources:{interceptors:[requestInterceptor(req=>{
 const u=new URL(req.url);const f=path.join(root,decodeURIComponent(u.pathname));if(!f.startsWith(root)||!fs.existsSync(f))return new Response('',{status:404});
 if(/\.(png|webp|jpe?g|svg)$/i.test(f))return new Response('<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20"/>',{headers:{'Content-Type':'image/svg+xml'}});
 if(f.endsWith('pool.html')){let html=fs.readFileSync(f,'utf8');html=html.replace('<title','<script>window.ResizeObserver=class{observe(){}};window.requestAnimationFrame=()=>{};HTMLCanvasElement.prototype.getContext=()=>new Proxy({},{get:()=>()=>{}});</script><title');return new Response(html,{headers:{'Content-Type':'text/html'}})}
 return new Response(fs.readFileSync(f),{headers:{'Content-Type':f.endsWith('.js')?'application/javascript':f.endsWith('.html')?'text/html':f.endsWith('.css')?'text/css':'application/octet-stream'}})
 })]},beforeParse(w){
 const param={value:0,setValueAtTime(){},exponentialRampToValueAtTime(){},linearRampToValueAtTime(){},setTargetAtTime(){},cancelScheduledValues(){}};
 const n=()=>({frequency:{...param},gain:{...param},Q:{...param},detune:{...param},connect(){return this},disconnect(){},start(){},stop(){}});
 w.AudioContext=class{constructor(){this.currentTime=0;this.destination={};this.state='running';this.sampleRate=44100}createOscillator(){return n()}createGain(){return n()}createBiquadFilter(){return n()}createDynamicsCompressor(){return n()}createBufferSource(){return n()}createBuffer(){return {getChannelData:()=>new Float32Array(44100)}}resume(){return Promise.resolve()}close(){return Promise.resolve()}};
 w.HTMLElement.prototype.scrollIntoView=noop;w.HTMLMediaElement.prototype.play=()=>Promise.resolve();w.HTMLMediaElement.prototype.pause=noop;
 w.HTMLCanvasElement.prototype.getContext=()=>ctx;
 const p=w.HTMLDialogElement.prototype;
 if(!p.showModal)p.showModal=function(){this.setAttribute('open','')};
 if(!p.close)p.close=function(){this.removeAttribute('open')};
 w.ResizeObserver=class{observe(){}};
 const to=w.setTimeout.bind(w);w.setTimeout=(fn,ms,...a)=>to(fn,Math.min(ms||0,20),...a);
 const oldAppend=w.Element.prototype.append;w.Element.prototype.append=function(...els){const r=oldAppend.call(this,...els);for(const el of els)if(el?.tagName==='IFRAME'){try{el.contentWindow.HTMLCanvasElement.prototype.getContext=()=>ctx;el.contentWindow.ResizeObserver=class{observe(){}};el.contentWindow.HTMLMediaElement.prototype.play=()=>Promise.resolve();}catch{}}return r};
 }});
const w=dom.window,d=w.document,click=sel=>{const b=d.querySelector(sel);assert(b,sel);b.click()},read=()=>JSON.parse(w.localStorage.getItem(key));
(async()=>{
 await sleep(400);click('#makeRunBtn');await sleep(350);
 assert.equal(w.openPusherWorld(),false);assert.equal(w.openPoolRoom(),false);assert.equal(w.marketLegacy.grantRestaurant(),false);
 w.eval('bank=110000;cash=1500000;heat=0');w.renderAll();
 w.openPusherWorld();click('[data-club-character="comedian"]');const b=[...d.querySelectorAll('.comic button')].find(b=>b.textContent.includes('Play Eight Ball'));if(!b)console.log(errors,read()?.empireWinSeen,read()?.streetStory,d.querySelector('.comic')?.innerText,d.querySelector('.comic')?.textContent.slice(0,1000));assert(b);b.click();
 assert.deepEqual(Array.from(w.poolRoom.levels),[1,25,100,500,1000,10000,100000,1000000]);assert.equal(w.poolRoom.maxStake,1000000);assert(!w.poolRoom.start(1000001));assert(!w.poolRoom.start(.5));assert(!w.poolRoom.start(-1));let before=read().cash;
 let frame=d.querySelector('dialog iframe[title="The Comedian • Eight Ball"]');assert(frame);await sleep(450);let pd=frame.contentDocument;assert(pd.getElementById('custom-stake'));const box=pd.getElementById('custom-stake');box.value='1000000';box.dispatchEvent(new frame.contentWindow.Event('input',{bubbles:true}));pd.getElementById('start').click();if(read().cash!==before-1000000)console.log('stake UI debug',pd.getElementById('status')?.textContent,box.value,pd.getElementById('start')?.disabled,pd.getElementById('custom-stake-wrap')?.hidden,frame.contentWindow.location.href,errors);assert.equal(read().cash,before-1000000);assert(!w.poolRoom.start(1000000));assert(w.poolRoom.settle(true));assert(w.poolRoom.settle(true));assert.equal(read().cash,before+1000000);assert(w.poolRoom.close());assert.equal(w.poolRoom,null);assert(!w.marketStreetStory.clubComedianAvailable());
 w.closePanel();w.marketLegacy.openFirstPlate();click('#first-plate-shift');const host=w.firstPlateHost;assert(host);
 let r=host.read(),t=host.serve({order:16,book:8},r.day);assert(t);let after=host.read();assert.equal(after.day,r.day+1);assert.equal(after.cash,r.cash+t.net);assert.equal(after.r.services,r.r.services+1);assert.equal(host.serve({order:16,book:8},r.day),null);
 const prior=host.read();assert.equal(host.manage('hire',prior.day),60);assert.equal(host.read().cash,prior.cash-60);assert.equal(host.read().r.ops.staff,prior.r.ops.staff+1);assert.equal(host.manage('auto',prior.day),0);host.close();
 assert.equal(w.firstPlateHost,null);assert(read().legacyLife.restaurant.ops.auto);
 const P=w.Plate;
 const z={services:1,reputation:70,profit:0,lastServiceDay:1,ops:P.clean({price:63}),ledger:[]};
 assert.equal(P.manage(z,3,5,'raise',100),0);assert.equal(z.ops.price,64);
 for(let day=2;day<50;day++){let q=P.plan(z,day,5);if(q.e===3){assert.equal(P.service(z,day,5,{order:16,book:16}).book,0);break}}
 console.log('PASS rank gate, actual million game-cash stake, one payout, upper bound, weekly guard; actual restaurant entry, shift payout/day, duplicate guard, staff charge, auto manager save and bounds.');
 console.log('DOM exceptions (iframes/canvas may be unsupported by jsdom):',errors);
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>dom.window.close())
