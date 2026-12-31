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

const codes=['6037','7312','1989','4289','7777','0000','1999','1313','4444','8080','2222','5555','6666','9999','1234','8888','4321','2589'];
const caskets=['mahogany','black-gold','bronze','navy','oak','walnut'];
function title(c){return c.doc.querySelector('.comicTitle')?.textContent||''}
function atm(c){c.w.closePanel();c.ck('#market-atm');enter(c,'data-pin','pin','2468');assert(c.doc.querySelector('#atm-deposit'))}
function tx(c,kind,n){c.ck('#atm-'+kind);enter(c,'data-amount-key','amountKey',String(n))}
function unlock(c,code){atm(c);const before=c.read();tx(c,'deposit',code);assert.equal(title(c),'SECRET UNLOCKED',code+' receipt failed');assert(c.doc.querySelector('.secret-confirmation').textContent.includes(code));const art=c.doc.querySelector('.secret-reward-card img').getAttribute('src');assert(fs.existsSync(path.join(root,art)),art);assert(c.read().beta.used.includes(code));assert.equal(c.read().beta.used.length,before.beta.used.length+1);c.ck('#secret-continue');return art}
function clear(c){c.w.closePanel();c.w.renderAll();if(c.doc.querySelector('#pusher-continue'))c.ck('#pusher-continue');if(title(c)==='LEGEND MONEY')c.w.closePanel()}
function rank(c){if(!c.read().empireWinSeen){unlock(c,'2589');assert(title(c).includes('PU$HER'));const docButton=[...c.doc.querySelectorAll('.comic button')].find(b=>b.textContent==='ONE PU$HER TO ANOTHER');assert(docButton);docButton.click();assert.equal(c.doc.querySelectorAll('.betaPaper div').length,18);c.w.closePanel();clear(c)}assert(c.read().empireWinSeen)}
async function campaign(run){
 const c=await create();let re;
 try {
 const {w,doc,ck,read}=c;
 let randomState=30301+run*104729;w.Math.random=()=>{randomState=(Math.imul(randomState,1664525)+1013904223)>>>0;return randomState/4294967296};
 assert.equal(read().day,1);assert(!read().empireWinSeen);assert.equal(w.openPusherWorld(),false);
 assert(w.eval('game.style.background').includes('New York Street.png'));w.showComedian();assert(doc.querySelector('.comedianMysteryImg'));assert(![...doc.querySelectorAll('.comic button')].some(b=>b.textContent==='Play Eight Ball'));w.showComedianHand();assert.equal(doc.querySelectorAll('.comedianBackCard').length,3);w.closePanel();
 w.showPerrkey();assert(!doc.querySelector('[data-character-game="perrkey"]'));w.closePanel();
 w.showTonie();assert(!doc.querySelector('[data-character-game="tommy"]'));w.closePanel();assert.equal(w.marketLegacy.grantRestaurant(),false);
 // Real market, cab travel, storage, PIN, normal deposits and rank gate.
 ck('#group-0');let before=read();ck('#quick-buy');assert.equal(read().inventory.Pagers,1);ck('#quick-sell');assert.equal(read().cash,before.cash);
 w.marketJump('game-actions');ck('#cab-action');assert(doc.querySelector('#cab-market'));assert(doc.querySelector('#cab-atm'));assert(doc.querySelector('#cab-airport'));
 ck('#cab-atm');enter(c,'data-pin','pin','2468');before=read();tx(c,'deposit',100);assert.equal(read().bank,before.bank+100);tx(c,'withdraw',40);assert.equal(read().bank,before.bank+60);w.closePanel();ck('#cab-dismiss');
 ck('#group-0');ck('#quick-buy');let held=read().inventory.Pagers;w.marketJump('game-actions');ck('[data-action-tab="money"]');ck('#storage-action');ck('button[onclick="storeGoods()"]');assert.equal(read().storage['New York'].Pagers,held);w.closePanel();ck('#storage-action');ck('button[onclick="takeGoods()"]');assert.equal(read().inventory.Pagers,held);w.closePanel();ck('#quick-sell');
 // Code 6037 unlocked before rank. Slot payout is credited once, including after reload.
 unlock(c,'6037');assert.equal(title(c),'BLUE LANTERN');assert(!read().empireWinSeen);let funds=read().cash;
 const rand=w.Math.random;let rolls=[.001,.001,.001];w.Math.random=()=>rolls.shift()??.9;ck('#blue-spin');await sleep(50);assert.equal(read().cash,funds+10000);w.Math.random=rand;
 ck('#blue-exit');assert(doc.querySelector('#atm-deposit')&&!doc.querySelector('#atm-games'));tx(c,'deposit','6037');assert(doc.querySelector('#betaBankStatus').textContent.includes('already redeemed'));assert.equal(read().cash,funds+10000);
 let art=unlock(c,'7312');assert.equal(title(c),'THE POSSE');ck('#meet-posse');assert.equal(read().beta.posse.runners,1);clear(c);
 let pBefore=read().beta.posse.total;w.Math.random=()=>.99;w.stay();w.closePanel();w.Math.random=rand;assert(read().beta.posse.total>pBefore);assert.equal(read().beta.posse.last,read().day);let oldBank=read().bank;w.renderAll();assert.equal(read().bank,oldBank);
 // Scratch clue is a registered actual reward, and original scratch game is still usable.
 if(run===0){const a=new Set(['extra-scenes/blue-lantern.webp',art]);for(const code of codes.filter(x=>!['6037','7312','2589'].includes(x))){a.add(unlock(c,code));clear(c)}assert.equal(a.size,17);assert.equal(read().beta.used.length,17)}
 else {unlock(c,'1989');clear(c)}
 // Fly a real route, using the original travel/cutscene path.
 const dest=['Chicago','Miami','Los Angeles','Atlanta','Las Vegas','Dallas','Detroit'][run%7];const day=read().day;ck('#travel-anywhere');const destBtn=[...doc.querySelectorAll('.comic button')].find(x=>x.getAttribute('onclick')==="travel('"+dest+"')");assert(destBtn,dest);destBtn.click();ck('#story-board-flight');ck('#story-land-flight');assert.equal(read().city,dest);assert.equal(read().day,day+1);w.closePanel();
 // Test a few real time advances (not synthetic rank or endgame).
 for(let n=0;n<4;n++){w.stay();w.closePanel();if(w.marketStreetStory.pending())break}
 assert(read().day>=day+1);assert.equal(typeof w.openStreetPressureEncounter,'function');
 // Rank by actual approved bonus and show rank screen. Fixture only accelerates the late-year calendar below.
 w.eval('heat=0;health=100');w.saveGame(false);rank(c);
 clear(c);assert(w.openPusherWorld());assert.equal(doc.querySelectorAll('[data-club-character]').length,8);
 ck('[data-club-character="connor"]');assert(doc.querySelector('[data-character-game=connor]')?.textContent.includes('First Plate'));ck('[data-character-game=connor]');assert(title(c).includes('FIRST PLATE'));assert(read().legacyLife.restaurant);
 w.closePanel();w.openPusherWorld();ck('[data-club-character="comedian"]');assert([...doc.querySelectorAll('.comic button')].some(x=>x.textContent==='Play Eight Ball'));doc.querySelector('#club-return').click();
 w.closePanel();const saved=read();re=await create(JSON.stringify(saved));assert.equal(re.read().cash,saved.cash);assert.equal(re.read().bank,saved.bank);assert.equal(re.read().city,saved.city);assert.deepEqual(re.read().beta.used,saved.beta.used);assert.equal(re.read().beta.posse.total,saved.beta.posse.total);
 // Advance annual boundaries using saved in-game time, to exercise the real 99-year archive without 35,000 UI taps.
 const rw=re.w;rw.closePanel();for(let y=2;y<=98;y++){rw.eval('day='+((y-1)*365+1));rw.saveGame(false)}
 assert.equal(Object.keys(re.read().legacyLife.years).length,98);
 rw.eval('day='+((99-1)*365+1)+';legacyWinSeen=true;health=100;heat=0');rw.renderAll();assert(title(re).includes('YEAR 99'));assert(rw.marketLegacy.pendingEnding());
 const archiveKey='pusher_last_completed_comic_v1';let archive=JSON.parse(rw.localStorage.getItem(archiveKey));assert.equal(Object.keys(archive.years).length,99);
 re.ck('#legacy-donate');re.doc.querySelector('#legacy-cause').value='both';re.ck('[data-donation-percent="25"]');re.ck('#legacy-donation-save');
 const pick=caskets[run%6];let b=re.doc.querySelector('[data-casket="'+pick+'"]');if(!b){re.ck('#caskets-next');b=re.doc.querySelector('[data-casket="'+pick+'"]')}assert(b);b.click();archive=JSON.parse(rw.localStorage.getItem(archiveKey));assert.equal(archive.ending.selected,pick);assert.equal(archive.ending.donation.cause,'both');assert(!rw.localStorage.getItem(key));assert(!rw.marketLegacy.pendingEnding());
 assert(!c.errors.length,c.errors.join(' | '));assert(!re.errors.length,re.errors.join(' | '));
 console.log('PASS campaign '+(run+1)+' · '+dest+' · original cards, title gate, cab/market/storage, ATM, Blue Lantern, Posse, rank, eight-game hub, save/reload, Year 1–99, donation, '+pick);
 } finally {c.dom.window.close();re?.dom.window.close()}
}
(async()=>{for(let i=0;i<20;i++)await campaign(i);console.log('20/20 full accelerated lifetime scenarios passed. Separate focused tests exercise full minigames and combat. Calendar accelerated only after rank and persistence checks.')})().catch(e=>{console.error(e.stack);process.exit(1)});
