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
  w.HTMLElement.prototype.scrollIntoView=function(){};w.HTMLCanvasElement.prototype.getContext=function(){return null};w.HTMLMediaElement.prototype.play=()=>Promise.resolve();w.HTMLMediaElement.prototype.pause=function(){};let callbacks=new Map(),next=0;w.requestAnimationFrame=fn=>{callbacks.set(++next,fn);return next};w.cancelAnimationFrame=id=>callbacks.delete(id);w.advancePinball=ms=>{const all=[...callbacks.values()];callbacks.clear();for(const fn of all)fn(ms)};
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
 ck('#cab-atm');assert(doc.querySelector('.atm-closeup'));assert.equal(doc.querySelectorAll('[data-pin]').length,12);enter(c,'data-pin','pin','2468');assert(doc.querySelector('#atm-deposit'));
 before=read();ck('#atm-deposit');enter(c,'data-amount-key','amountKey','100');assert.equal(read().bank,before.bank+100);assert.equal(read().cash,before.cash-100);
 ck('#atm-withdraw');enter(c,'data-amount-key','amountKey','40');assert.equal(read().bank,before.bank+60);assert.equal(read().cash,before.cash-60);
 const b=read();ck('#atm-deposit');enter(c,'data-amount-key','amountKey','1989');assert.equal(read().cash,b.cash-1989+5000);ck('#atm-deposit');enter(c,'data-amount-key','amountKey','1989');assert.equal(read().cash,b.cash-3978+5000);assert(read().beta.used.includes('1989'));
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
const c=await create();let {w,doc,read}=c;try{
assert.equal(typeof w.CakePinball.create,'function');
w.showPanel('Cake Jaw Jesse',w.eval('ASSETS.cake'),'Beat my score.','<button>Back</button>','Arcade stop');assert(!doc.querySelector('[data-character-game=cake]'));w.closePanel();w.eval('empireWinSeen=true');w.renderAll();let before=read().cash;
w.showPanel('Cake Jaw Jesse',w.eval('ASSETS.cake'),'Beat my score.','<button onclick="closePanel();renderAll()">Back</button>','Arcade stop');
let b=doc.querySelector('[data-character-game="cake"]');assert(b.textContent.includes('Pinball'));b.click();
assert(doc.querySelector('.sf-character-mini').textContent.includes('Three balls'));
assert.equal(read().cash,before);doc.querySelector('#sf-mini-start').click();assert.equal(read().cash,before-50);
assert(doc.querySelector('.cake-playfield'));assert(doc.querySelector('#cake-left'));assert(doc.querySelector('#cake-right'));assert(doc.querySelector('#cake-launch'));
let frame=0;for(let i=0;i<14000&&!doc.querySelector('#sf-mini-status').textContent.includes('YOU ')&&!doc.querySelector('#sf-mini-status').textContent.includes('DRAW');i++){
 const launch=doc.querySelector('#cake-launch');if(launch&&!launch.disabled)launch.click();if(i%9===0){for(const code of ['ArrowLeft','ArrowRight']){w.dispatchEvent(new w.KeyboardEvent(i%18===0?'keydown':'keyup',{code}));}}w.advancePinball(frame+=33);
}
const status=doc.querySelector('#sf-mini-status').textContent;assert(/YOU WIN|YOU LOSE|DRAW/.test(status),status);let expected=status.includes('YOU WIN')?before+50:status.includes('DRAW')?before:before-50;assert.equal(read().cash,expected);assert.equal(read().streetStory.miniWeeks.cake,1);
doc.querySelector('#sf-mini-back').click();assert(!doc.querySelector('.cake-pinball-stage'));
w.showPanel('Cake Jaw Jesse',w.eval('ASSETS.cake'),'Beat my score.','<button onclick="closePanel();renderAll()">Back</button>','Arcade stop');assert(doc.querySelector('[data-character-game="cake"]').disabled);
assert(!c.errors.length,c.errors.join(';'));console.log('PASS live Cake encounter, help, actual physics play, result',status,'wallet',read().cash,'weekly replay prevention.');
}finally{c.dom.window.close()}
})().catch(e=>{console.error(e.stack);process.exit(1)});
