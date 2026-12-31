const {JSDOM,VirtualConsole,requestInterceptor}=require('jsdom');
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const key='pusher_lifetime_save_v3_final_lifetime';
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function create(root,saved){
 const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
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

const candidate=process.cwd(),main=path.resolve(process.argv[2]||path.join(candidate,'../market-run-main-migration'));
(async()=>{
 let a,b,c;
 try{
 a=await create(main);const {w,doc,read,ck}=a;
 assert.equal(read().city,'New York');assert.equal(read().day,1);
 ck('#group-0');ck('#quick-buy');assert.equal(read().inventory.Pagers,1);
 w.marketJump('game-actions');ck('[data-action-tab="money"]');ck('#storage-action');ck('button[onclick="storeGoods()"]');assert.equal(read().storage['New York'].Pagers,1);w.closePanel();ck('#group-0');ck('#quick-buy');assert.equal(read().inventory.Pagers,1);
 w.marketJump('game-actions');ck('#cab-action');ck('#cab-atm');
 enter(a,'data-pin','pin','2468');
 const before=read();ck('#atm-deposit');enter(a,'data-amount-key','amountKey','100');assert.equal(read().bank,before.bank+100);
 let old=read();ck('#atm-deposit');enter(a,'data-amount-key','amountKey','1989');assert.equal(read().cash,old.cash-1989+5000);assert.equal(read().bank,old.bank+1989);assert(read().beta.used.includes('1989'));
 ck('.atm-actions button[onclick="closePanel()"]');ck('#cab-dismiss');
 const day=read().day;w.stay();w.closePanel();
 ck('#travel-anywhere');ck('button[onclick="travel(\'Chicago\')"]');ck('#story-board-flight');ck('#story-land-flight');assert.equal(read().city,'Chicago');assert.equal(read().day,day+2);w.closePanel();
 const raw=w.localStorage.getItem(key),original=JSON.parse(raw);assert(original.bank>0&&original.cash>0&&original.inventory.Pagers===1&&original.storage['New York'].Pagers===1);
 assert(!a.errors.length,a.errors.join(';'));
 b=await create(candidate,raw);let migrated=b.read();
 for(const k of ['day','city','cash','bank','inventory','storage','lots','selectedItem','blocksOwned','empireWinSeen','health','heat'])assert.deepEqual(migrated[k],original[k],k+' changed');
 assert.deepEqual(migrated.beta.used,original.beta.used);assert.equal(migrated.beta.gamePin,'2468');
 // Redeem the already-used bonus via actual ATM buttons. No duplicate reward or transactions.
 b.w.marketJump('game-actions');b.ck('[data-action-tab="money"]');b.w.showATM();enter(b,'data-pin','pin','2468');
 b.ck('#atm-deposit');enter(b,'data-amount-key','amountKey','1989');assert.equal(b.read().cash,migrated.cash);assert.equal(b.read().bank,migrated.bank);assert.deepEqual(b.read().beta.used,migrated.beta.used);
 assert(/already redeemed/i.test(b.doc.body.textContent),'No duplicate confirmation');
 // Confirm normal withdrawals still work against historical balance.
 b.ck('#bank-back');b.ck('#atm-withdraw');enter(b,'data-amount-key','amountKey','40');assert.equal(b.read().cash,migrated.cash+40);assert.equal(b.read().bank,migrated.bank-40);
 const next=b.w.localStorage.getItem(key);c=await create(candidate,next);assert.deepEqual(c.read().inventory,original.inventory);assert.deepEqual(c.read().storage,original.storage);assert.equal(c.read().cash,migrated.cash+40);assert.equal(c.read().bank,migrated.bank-40);assert.equal(c.read().city,'Chicago');
 assert(!b.errors.length,b.errors.join(';'));assert(!c.errors.length,c.errors.join(';'));
 console.log('PASS public-main save produced by real UI gameplay, stored and held inventory, bank, old code, day and city migration, duplicate-code guard, withdrawal + reload.');
 console.log(JSON.stringify({day:original.day,city:original.city,cash:original.cash,bank:original.bank,inventory:original.inventory,storage:original.storage['New York'],codes:original.beta.used}));
 }finally{a?.dom.window.close();b?.dom.window.close();c?.dom.window.close();}
})().catch(e=>{console.error(e.stack);process.exit(1)});
