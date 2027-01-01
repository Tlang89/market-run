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
 const oldAppend=w.Element.prototype.append;w.Element.prototype.append=function(...els){const r=oldAppend.call(this,...els);for(const el of els)if(el?.tagName==='IFRAME'){try{el.contentWindow.HTMLElement.prototype.scrollIntoView=noop;el.contentWindow.HTMLCanvasElement.prototype.getContext=()=>ctx;el.contentWindow.ResizeObserver=class{observe(){}};el.contentWindow.HTMLMediaElement.prototype.play=()=>Promise.resolve();}catch{}}return r};
 }});
const w=dom.window,d=w.document,click=sel=>{const b=d.querySelector(sel);assert(b,sel);b.click()},read=()=>JSON.parse(w.localStorage.getItem(key));

(async()=>{
 await sleep(400);click('#makeRunBtn');await sleep(350);
 assert.equal(w.marketLegacy.grantRestaurant(),false);assert.equal(w.openPusherWorld(),false);
 w.eval('bank=110000;cash=5000;heat=0');w.renderAll();w.closePanel();
 w.marketLegacy.openFirstPlate();click('#first-plate-shift');const host=w.firstPlateHost;assert(host);
 const frame=d.querySelector('dialog iframe');assert(frame);await sleep(400);const fd=frame.contentDocument;const p=frame.contentWindow.HTMLDialogElement.prototype;if(!p.showModal)p.showModal=function(){this.setAttribute('open','')};if(!p.close)p.close=function(){this.removeAttribute('open')};
 if(!fd.querySelector('[data-act="serve"]'))console.error('No serve',fd.body?.textContent.slice(0,1000),errors);
 const go=sel=>{const b=fd.querySelector(sel);assert(b,sel);assert(!b.disabled);b.click()};
 assert(!fd.querySelector('canvas'));assert(fd.querySelector('#restaurant-art').src.includes('first-plate-dining.webp'));
 const before=host.read();go('[data-tab="Service"]');go('[data-act="serve"]');assert(fd.querySelector('[data-act="close-shift"]'));
 const after=host.read();assert.equal(after.day,before.day+1);assert.equal(after.r.services,before.r.services+1);assert.equal(after.cash,before.cash+after.r.ledger.at(-1).net);
 let guests=0;while(fd.querySelector('[data-status="active"] button')){const button=fd.querySelector('[data-status="active"] button');const act=button.dataset.act;go('[data-act="'+act+'"]');go('[data-act="'+act+'"]');guests++}
 assert(guests>0);go('[data-act="close-shift"]');assert(fd.querySelector('#receipt').textContent.includes('shift net'));assert.equal(read().cash,after.cash);assert.equal(read().legacyLife.restaurant.services,after.r.services);
 host.close();assert(!w.firstPlateHost);assert(!errors.length,errors.join(';'));
 console.log('PASS actual rank-gated First Plate iframe, real kitchen ticket buttons, no double charge, receipt, ledger and next day; '+guests+' tables');
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>dom.window.close())
