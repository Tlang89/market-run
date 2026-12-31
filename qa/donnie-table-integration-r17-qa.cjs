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


async function child(c){for(let i=0;i<80;i++){const f=c.doc.querySelector('.pusher-dice-overlay iframe'),d=f?.contentDocument;if(d?.getElementById('wallet')&&c.read().diceTableSession?.state)return d;await sleep(50)}throw Error('iframe unavailable '+c.errors.join(';'))}
function throws(d,arr,selector='#roll'){const q=arr.map(a=>(a-.5)/6);d.defaultView.Math.random=()=>q.shift()??.5;d.defaultView.matchMedia=()=>({matches:true});d.querySelector(selector).click()}
(async()=>{
 const c=await create();let re;
 try{
 const {w,doc,read}=c;w.closePanel();w.eval('day=15;cash=3000;heat=0');w.maybeDonnieWeekly();assert(!doc.querySelector('[data-donnie-dice]'));w.closePanel();w.eval('empireWinSeen=true;lastDonnieWeek=0');w.renderAll();w.maybeDonnieWeekly();assert(doc.querySelector('[data-donnie-dice]'));
 doc.querySelector('[data-donnie-dice]').click();let d=await child(c);d.getElementById('sound').click();assert.equal(read().cash,3000);assert.equal(d.getElementById('wallet').textContent,'$3,000');
 throws(d,[6,1]);assert.equal(read().diceTableSession.state.shooter,0);
 throws(d,[2,4]);assert.equal(read().cash,2900);assert.equal(read().diceTableSession.state.point,6);assert.equal(read().lastDiceWeek,3);
 const raw=w.localStorage.getItem(key);re=await create(raw);const rd=await child(re);rd.getElementById('sound').click();assert.equal(re.read().cash,2900);assert.equal(rd.getElementById('point').textContent,'6');
 throws(rd,[3,3]);assert.equal(re.read().cash,3100);assert(re.read().diceTableSession.state.done);
 rd.getElementById('next').click();assert.equal(re.read().diceTableSession.state.done,false);
 throws(rd,[2,2]);throws(rd,[3,4]);assert.equal(re.read().cash,3000);assert.equal(re.read().diceTableSession.state.shooter,1);assert(re.read().diceTableSession.state.done);
 rd.getElementById('circle').click();assert.equal(re.read().diceTableSession.state.mode,'circle');assert.equal(re.read().cash,3000);
 throws(rd,[1,6,3,4]);assert.equal(re.read().diceTableSession.state.shooter,1);throws(rd,[3,4],'[data-wager="fade"]');assert.equal(re.read().cash,2950);
 rd.getElementById('next').click();throws(rd,[5,6],'[data-wager="do"]');assert.equal(re.read().cash,3000);
 rd.getElementById('reset').click();assert(!re.read().diceTableSession);assert.equal(re.read().cash,3000);assert.equal(re.w.marketDonnieBridge.open(),false);
 assert(!c.errors.length,c.errors.join(';'));assert(!re.errors.length,re.errors.join(';'));
 console.log('PASS main real game cash: weekly encounter, both modes, reload point, win, seven-out, side wager and no additional charge, exit locks weekly visit.');
 }finally{c.dom.window.close();re?.dom.window.close()}
})().catch(e=>{console.error(e.stack);process.exit(1)});
