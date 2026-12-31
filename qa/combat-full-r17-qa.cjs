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
  w.HTMLElement.prototype.scrollIntoView=function(){};const noop=()=>{},g=()=>({addColorStop:noop});w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({createLinearGradient:g,createRadialGradient:g},{get:(o,k)=>o[k]||noop});let f;w.requestAnimationFrame=cb=>{f=cb;return 1};w.cancelAnimationFrame=()=>{f=null};w.driveCombat=(t)=>{const cb=f;f=null;if(cb)cb(t);return !!f};w.HTMLMediaElement.prototype.play=()=>Promise.resolve();w.HTMLMediaElement.prototype.pause=function(){};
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
 ck('#makeRunBtn');await sleep(100);assert(read(),'game did not save; '+logs.join(' | '));
 return {dom,w,doc,ck,read,errors,logs};
}
function safeText(doc,selector){return doc.querySelector(selector)?.textContent||''}
function enter(c,selector,keyname,digits){for(const k of digits)c.ck('['+selector+'="'+k+'"]');c.ck('['+selector+'="ENTER"]')}
async function test(run){
 const c=await create(),{w,doc,ck,read,dom}=c;
 try{
 assert.equal(read().day,1);assert(w.eval('game.style.background').includes('New York Street.png'));
 assert(!doc.querySelector('#group-2'));assert(!doc.querySelector('#group-3'));assert.equal(doc.querySelectorAll('.trade-groups button').length,3);
 ck('#group-1');assert(doc.querySelector('.trade-ticket'));ck('#group-0');let before=read();
 ck('#quick-buy');assert.equal(read().inventory.Pagers,1);ck('#quick-sell');assert.equal(read().cash,before.cash);
 const idx=w.eval('items.findIndex(it=>it.name==="Meth")');before=read();w.buyItem(idx);assert.equal(read().cash,before.cash);assert.equal(read().inventory.Meth,undefined);
 // Open cab from normal actions; token-only chooser and new local destinations.
 w.marketJump('game-actions');ck('#cab-action');assert(doc.querySelector('#cab-market'));assert(doc.querySelector('#cab-atm'));assert(doc.querySelector('#cab-airport'));
 const sel=doc.querySelector('#cab-market');sel.value=String(idx);sel.dispatchEvent(new w.Event('change'));
 before=read();ck('#quick-buy');assert.equal(read().inventory.Meth,1);ck('#quick-sell');assert.equal(read().cash,before.cash);assert(read().heat>before.heat);
 const cr=w.eval('items.findIndex(it=>it.name==="Crack")');let q=doc.querySelector('#cab-market');q.value=String(cr);q.dispatchEvent(new w.Event('change'));ck('#quick-buy');ck('#quick-sell');assert.equal(read().inventory.Crack,undefined);
 // ATM through cab, amount entry using game buttons, withdraw, one-use fictional pin.
 ck('#cab-atm');assert(doc.querySelector('.atm-closeup'));assert.equal(doc.querySelectorAll('[data-pin]').length,12);
 before=read();ck('.atm-actions button[onclick="deposit()"]');enter(c,'data-amount-key','amountKey','100');assert.equal(read().bank,before.bank+100);assert.equal(read().cash,before.cash-100);
 ck('.atm-actions button[onclick="withdraw()"]');enter(c,'data-amount-key','amountKey','40');assert.equal(read().bank,before.bank+60);assert.equal(read().cash,before.cash-60);
 const b=read();enter(c,'data-pin','pin','1989');assert.equal(read().cash,b.cash+5000);enter(c,'data-pin','pin','1989');assert.equal(read().cash,b.cash+5000);assert(read().beta.used.includes('1989'));
 ck('.atm-actions button[onclick="closePanel()"]');ck('#cab-storage');assert(doc.querySelector('.comic img').src.includes('storage-exterior'));w.closePanel();
 ck('#cab-airport');assert(safeText(doc,'.comicTitle').includes('CHOOSE A CITY'));w.closePanel();
 ck('#cab-dismiss');assert(!doc.querySelector('#cab-market'));before=read();w.buyItem(idx);assert.equal(read().cash,before.cash);
 // Ordinary market, storage, travel and autosave.
 ck('#group-0');ck('#quick-buy');const held=read().inventory.Pagers;ck('#travel-anywhere');assert(doc.querySelector('.comic img').src.includes('storage-exterior'));ck('button[onclick="storeGoods()"]');assert(doc.querySelector('.comic img').src.includes('storage-interior'));assert.equal(read().storage['New York'].Pagers,held);w.closePanel();ck('#travel-anywhere');ck('button[onclick="takeGoods()"]');assert.equal(read().inventory.Pagers,held);w.closePanel();
 const day=read().day;w.stay();w.closePanel();assert.equal(read().day,day+1);assert(w.eval('game.style.background').includes('ny-subway.webp'));
 w.showTravel();ck('button[onclick="travel(\'Chicago\')"]');ck('#story-board-flight');assert(doc.querySelector('.comic img').src.includes('plane'));ck('#story-land-flight');assert.equal(read().city,'Chicago');assert.equal(read().day,day+2);assert(doc.querySelector('#cab-arrival'));w.closePanel();
 // Check assets for missing critical art; combat module loaded via real boot.
 assert.equal(typeof w.openStreetPressureEncounter,'function');
 if(run===0){const saved=w.localStorage.getItem(key),b=read();const re=await create(saved);assert.equal(re.read().city,b.city);assert.equal(re.read().day,b.day);assert.equal(re.read().bank,b.bank);assert.deepEqual(re.read().beta.used,b.beta.used);assert(!re.errors.length,re.errors.join(';'));re.dom.window.close();}
 if(c.errors.length)throw Error(c.errors.join(' | '));
 if(c.logs.some(s=>s.includes('Render error')))throw Error(c.logs.join(' | '));
 console.log('Run '+(run+1)+': entrance, market, cab-only token trades, manual ATM, repeat PIN, storage, alternate scenes, flight, combat boot, save passed.');
 }finally{dom.window.close();}
}

(async()=>{
 const c=await create();const {w,doc,ck,read,dom}=c;
 try{
  let before=read();const news=w.marketStreetStory.buyEdition('news');assert(news);const comic=w.marketStreetStory.buyEdition('comic');assert(comic);assert.equal(read().cash,before.cash-35);w.marketStreetStory.buyEdition('news');assert.equal(read().cash,before.cash-35);
  w.openMarketMagazine();assert(doc.querySelector('.sf-overlay'));ck('.sf-overlay [data-close]');w.openStreetComic();assert(doc.querySelector('.sf-overlay'));ck('.sf-overlay [data-close]');
  assert(!w.donnieStreetDice.available());console.log('PASS magazine/comic purchase, reader, nonduplicate edition, dice');
  w.eval('cash=500000; heat=0;');w.renderAll();w.closePanel();w.buyBlock();assert.equal(read().empire.cityBlocks['New York'],1);w.closePanel();before=read();w.stay();w.closePanel();assert.equal(read().bank,before.bank+150);w.openEmpire();assert(doc.querySelector('#empire-cities'));w.closePanel();console.log('PASS block purchase, fixed income, empire ledger');
  w.eval('heat=80');w.renderAll();w.closePanel();ck('#hideout');assert(doc.querySelector('.hideout-scene'));assert(doc.querySelector('.hide-options'));ck('.hide-options button');assert(doc.querySelector('.hide-games'));ck('#hide-switch');ck('#hide-back');console.log('PASS hideout game and exit');
  w.eval('heat=90');w.showTonie();assert(w.marketStreetStory.pending()?.mandatory);const fight=[...doc.querySelectorAll('.overlay button')].find(x=>/Stand Ground|Fight/.test(x.textContent));assert(fight);fight.click();assert.equal(doc.querySelectorAll('.sf-roster [data-id]').length,8);ck('.sf-overlay [data-hand="left"]');assert(doc.querySelector('.sf-overlay').classList.contains('sf-left-handed'));ck('.sf-roster [data-id="comedian"]');assert(doc.querySelector('#sf-joystick'));assert.equal(doc.querySelectorAll('.sf-round-grid [data-input]').length,4);ck('.sf-overlay [data-hand="right"]');assert(!doc.querySelector('.sf-overlay').classList.contains('sf-left-handed'));console.log('PASS mandatory conflict, all eight fighter choices, joystick, action buttons, left/right');
  const press=(key,type='keydown')=>w.dispatchEvent(new w.KeyboardEvent(type,{key,bubbles:true,cancelable:true}));
  press('q');assert(doc.querySelector('.sf-overlay').classList.contains('sf-left-handed'));press('e');assert(!doc.querySelector('.sf-overlay').classList.contains('sf-left-handed'));press('j');press('j','keyup');assert(!doc.querySelector('#sf-startfight'));press('Escape');assert.equal(doc.querySelector('#sf-pause').textContent,'Resume');press('Escape');assert.equal(doc.querySelector('#sf-pause').textContent,'Pause');const start=w.performance.now();let frames=0;
  for(let i=0;i<1800&&doc.querySelector('#sf-canvas');i++){if(i%10===0){press('k');press('k','keyup')}if(i%25===0){press('j');press('j','keyup')}w.driveCombat(start+i*40);frames++}
  const result=doc.querySelector('.sf-res h2')?.textContent;assert(['Victory','Defeat','Draw'].includes(result),result||'no combat result');assert(frames>20);assert(read().health<=100);console.log('PASS completed actual combat loop:',result,'frames:',frames);

  assert(!c.errors.length,c.errors.join(' | '));
 }finally{dom.window.close();}
})().catch(e=>{console.error(e.stack);process.exit(1)});
