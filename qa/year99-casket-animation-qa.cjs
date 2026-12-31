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


(async()=>{
 const c=await create();let re;
 try{
 const {w,doc,read}=c;
 assert(!doc.querySelector('#pusher-world-action'));assert.equal(w.openPusherWorld(),false);
 w.eval('bank=110000;heat=0');w.renderAll();
 assert([...doc.querySelectorAll('.comic button')].some(b=>b.textContent.includes('ENTER THE PU$HER')));
 [...doc.querySelectorAll('.comic button')].find(b=>b.textContent.includes('ENTER THE PU$HER')).click();
 assert.equal(doc.querySelectorAll('[data-club-character]').length,8);
 doc.querySelector('[data-club-character="rico"]').click();assert(doc.querySelector('[data-character-game="rico"]'));assert(doc.querySelector('[data-character-game="rico"]').textContent.includes('Home Run Derby'));
 doc.querySelector('#club-return').click();doc.querySelector('[data-club-character="donnie"]').click();assert(doc.querySelector('[data-donnie-dice]'));
 doc.querySelector('#club-return').click();doc.querySelector('[data-club-character="comedian"]').click();
 // The rare card game remains once per club week.
 assert(w.marketStreetStory.clubComedianAvailable());assert(w.marketStreetStory.claimClubComedian());assert(!w.marketStreetStory.claimClubComedian());
 w.closePanel();w.eval('day='+((99-1)*365+1)+';legacyWinSeen=true;empireWinSeen=true;health=100;heat=0');w.renderAll();
 assert.equal(doc.querySelectorAll('[data-casket]').length,3);
 assert(w.marketLegacy.pendingEnding());assert(!w.localStorage.getItem(key));
 const old=w.localStorage.getItem('pusher_last_completed_comic_v1');assert(JSON.parse(old).ending.selected===null);assert.equal(JSON.parse(old).ending.donation,null);
 re=await create(null,old);console.log('RELOAD',re.w.marketLegacy.pendingEnding(),re.doc.querySelector('.comicTitle')?.textContent,re.w.localStorage.getItem('pusher_last_completed_comic_v1')?.length,re.errors.join(';'));assert.equal(re.doc.querySelectorAll('[data-casket]').length,3);assert(!re.w.localStorage.getItem(key));
 re.ck('#legacy-donate');assert(re.doc.querySelector('#legacy-amount'));
 re.doc.querySelector('#legacy-cause').value='both';re.ck('[data-donation-percent="50"]');
 const amount=Number(re.doc.querySelector('#legacy-amount').value);assert(amount>0);
 re.doc.querySelector('#legacy-amount').value='9999999999999';re.doc.querySelector('#legacy-amount').dispatchEvent(new re.w.Event('input'));assert(re.doc.querySelector('#legacy-donation-save').disabled);
 re.ck('[data-donation-percent="50"]');re.ck('#legacy-donation-save');
 assert.deepEqual(JSON.parse(re.w.localStorage.getItem('pusher_last_completed_comic_v1')).ending.donation,{cause:'both',amount});
 re.ck('#caskets-next');assert.equal(re.doc.querySelectorAll('[data-casket]').length,3);assert(re.doc.querySelector('[data-casket="walnut"]'));
 re.ck('#caskets-prev');re.doc.querySelector('[data-casket="black-gold"]').click();const finished=JSON.parse(re.w.localStorage.getItem('pusher_last_completed_comic_v1'));
 assert.equal(finished.ending.selected,'black-gold');assert.deepEqual(finished.ending.donation,{cause:'both',amount});assert(!re.w.marketLegacy.pendingEnding());assert.equal(re.w.marketLegacy.selectCasket('bronze'),false);
 assert(re.doc.querySelector('.overlay .comic img').src.includes('casket-black-gold'));
 re.w.marketLegacy.openComic(true);let b=re.doc.querySelector('#lifetime-next');while(!b.disabled)b.click();
 assert(re.doc.querySelector('#lifetime-title').textContent.includes('BLACK & GOLD'));assert(re.doc.querySelector('#lifetime-art').src.includes('casket-black-gold'));assert(re.doc.querySelector('#lifetime-story').textContent.includes('The First Plate'));assert(re.doc.querySelector('#lifetime-story').textContent.includes('next generation'));
 const door=re.doc.querySelector('#lifetime-close-door');assert(door&&!door.hidden);let closeCalls=0;re.w.marketCloseDoor=(cb,art)=>{closeCalls++;assert.equal(typeof cb,'function');assert.equal(art,'extra-scenes/casket-black-gold.webp');return true};door.click();assert.equal(closeCalls,1);assert.equal(JSON.parse(re.w.localStorage.getItem('pusher_last_completed_comic_v1')).ending.selected,'black-gold');
 assert(!c.errors.length,c.errors.join(';'));assert(!re.errors.length,re.errors.join(';'));
 console.log('PASS rank-gated PU$HER world, all eight character art/game entries, rare Comedian weekly guard, Year 99 choice only, reload before choosing, casket choice persisted and final comic page.');
 }finally{c.dom.window.close();re?.dom.window.close()}
})().catch(e=>{console.error(e.stack);process.exit(1)});
