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




async function child(c){for(let i=0;i<80;i++){const f=c.doc.querySelector('.pusher-domino-overlay iframe'),d=f?.contentDocument;if(d?.getElementById('begin-match')&&d.defaultView.TommyDomino)return d;await sleep(50)}throw Error('iframe unavailable '+c.errors.join(';'))}
(async()=>{const c=await create();let re;try{
 const {w,doc,read}=c;w.closePanel();w.eval('cash=3000;heat=0');w.showTonie();assert(!doc.querySelector('[data-character-game=tommy]'));w.closePanel();w.eval('empireWinSeen=true');w.renderAll();w.showTonie();let b=doc.querySelector('[data-character-game="tommy"]');assert(b);assert(b.textContent.includes('Dominoes'));b.click();
 let d=await child(c);assert(d.querySelector('#begin-match'));assert.equal(read().cash,3000);d.querySelector('#begin-match').click();await sleep(30);assert.equal(read().cash,2900);assert(read().tommyDominoSession.started);assert.equal(w.marketTommyDominoBridge.begin(),false);
 const before=read().tommyDominoSession;assert.equal(w.marketTommyDominoBridge.act(before.revision-1,{type:'ai'}),false);
 const raw=w.localStorage.getItem(key);re=await create(raw);d=await child(re);const B=re.w.marketTommyDominoBridge,E=re.w.TommyDomino;
 assert.equal(re.read().cash,2900);assert(re.read().tommyDominoSession.started);assert(d.querySelectorAll('#rack button').length>0);assert.equal(re.w.localStorage.getItem('market_tommy_domino_practice_v1'),null);
 let turns=0;
 while(!B.resume().done){assert(turns++<1500);const v=B.resume(),s=v.state;let action;if(s.done)action={type:'next'};else if(s.turn===1)action={type:'ai'};else{const m=E.legal(s,0);action=m.length?{type:'play',...m[0]}:{type:s.yard.length?'draw':'pass'};}
 const next=B.act(v.revision,action);assert(next,'move rejected '+JSON.stringify(action));}
 const done=B.resume(),won=done.outcome==='win';assert.equal(re.read().cash,won?3100:2900);assert(!B.act(done.revision,{type:'next'}));assert.equal(B.leave(),true);assert(!re.read().tommyDominoSession);assert.equal(re.read().cash,won?3100:2900);assert(!re.w.marketStreetStory.miniAvailable('tommy'));assert(re.doc.querySelector('.overlay')?.textContent.includes('THE LAST DOMINO')||re.doc.querySelector('.overlay')?.textContent.includes('redemption'));
 assert(!c.errors.length,c.errors.join(';'));assert(!re.errors.length,re.errors.join(';'));console.log('PASS Tommy’s actual embedded table, exact $100 once, reload/resume, legal match to 100, no repeated payout, weekly cooldown and comic outcome.');
 }finally{c.dom.window.close();re?.dom.window.close()}})().catch(e=>{console.error(e.stack);process.exit(1)});
