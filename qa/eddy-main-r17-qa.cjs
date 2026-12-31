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




async function child(c){for(let i=0;i<80;i++){const f=c.doc.querySelector('.pusher-eddy-overlay iframe'),d=f?.contentDocument;if(d?.getElementById('start')&&d.defaultView.EddyGallery)return d;await sleep(50)}throw Error('iframe unavailable '+c.errors.join(';'))}
async function run(mode,block=false){
 const c=await create();let re;try{
 const {w,doc,read}=c;w.closePanel();w.eval('cash=20000;bank=1234;heat=0; inventory["Pagers"]=2;(storage[city]||=({})).Sneakers=3');
 w.showEddy();assert(!doc.querySelector('[data-character-game=eddy]'));w.closePanel();w.eval('empireWinSeen=true');w.renderAll();if(block){w.buyBlock();w.closePanel();}w.showEddy();const b=doc.querySelector('[data-character-game="eddy"]');assert(b);assert(b.textContent.includes('Shoot & Find'));b.click();
 let d=await child(c),B=w.marketEddyGalleryBridge;const before=read();assert.equal(B.resume().blockOwner,block);d.querySelector('#start').click();assert.equal(read().cash,before.cash);assert(B.resume().started);
 let current=B.resume();const pick=current.state.cards.indexOf(current.state.target);if(mode==='win'){const target=d.querySelectorAll('.target')[pick];target.click();d.querySelector('#shoot').click();assert.equal(read().eddyGallerySession.state.hits,1)}
 const raw=w.localStorage.getItem(key);re=await create(raw);d=await child(re);B=re.w.marketEddyGalleryBridge;re.w.Math.random=()=>mode==='item'?0.1:0.9;
 assert.equal(re.read().cash,before.cash);let i=0;while(!B.resume().done){assert(i++<25);const v=B.resume(),state=v.state;if(state.history.length===state.round){assert(B.act(v.revision,{type:'next'}));continue}const action=mode==='win'?{type:'shoot',choice:state.cards.indexOf(state.target),elapsed:1500,timeout:false}:{type:'shoot',choice:state.cards.findIndex(id=>id!==state.target),elapsed:1500,timeout:false};assert(B.act(v.revision,action))}
 const done=B.resume(),loss=done.result;
 assert.equal(re.read().bank,before.bank);assert.equal(re.read().storage[before.city].Sneakers,before.storage[before.city].Sneakers);
 if(mode==='win'){assert.equal(loss.kind,'reward');assert.equal(loss.amount,block?150:50);assert.equal(re.read().cash,before.cash+loss.amount)}
 if(mode==='cash'){assert.equal(loss.kind,'cash');assert(loss.amount>=(block?100:25)&&loss.amount<=(block?250:100));assert.equal(re.read().cash,before.cash-loss.amount);assert.equal(re.read().inventory.Pagers,2)}
 if(mode==='item'){assert.equal(loss.kind,'item');assert.equal(loss.name,'Pagers');assert.equal(re.read().inventory.Pagers,1);assert.equal(re.read().cash,before.cash)}
 assert(!B.act(done.revision,{type:'next'}));assert(B.leave());assert(!re.read().eddyGallerySession);assert(!re.w.marketStreetStory.miniAvailable('eddy'));assert(re.doc.querySelector('.overlay')?.textContent.includes('THE SILENT LOOK'));assert(!c.errors.length,c.errors.join(';'));assert(!re.errors.length,re.errors.join(';'));console.log('PASS Eddy',mode,'blockOwner',block,loss.kind,loss.amount);
 }finally{c.dom.window.close();re?.dom.window.close()}
}
(async()=>{await run('win');await run('item');await run('cash',true)})().catch(e=>{console.error(e.stack);process.exit(1)});
