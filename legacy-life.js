/* The First Plate + Lifetime Comic. Optional, additive, browser-local game systems. */
(() => {
  'use strict';
  const PLACES=cities.slice();
  const MAX_YEAR=99, MAX_EVENTS=64, MAX_DAY=365*99;
  const kinds=new Set(['arrival','trade','cab','storage','bank','business','character','restaurant','milestone','world','hideout']);
  const art={
    'New York':'extra-scenes/ny-subway.webp',Chicago:'extra-scenes/chicago-el.webp',Miami:'extra-scenes/miami-art-deco.webp','Los Angeles':'extra-scenes/la-industrial.webp',Atlanta:'extra-scenes/atlanta-backstreet.webp','Las Vegas':'extra-scenes/vegas-street.webp',Dallas:'extra-scenes/dallas-street.webp',Detroit:'extra-scenes/detroit-street.webp'
  };
  const cast={donnie:['Donnie','donnie-favor.webp'],perrkey:['Perrkey Two Bricks','perrkey_two_bricks.PNG'],cake:['Cake Jaw Jesse','cake_jaw_jesse.PNG'],comedian:['The Comedian','The Comedian.png'],connor:['Connor Market Man','market_man.png'],tommy:['Tommy Two Toe','tonie.png'],rico:['Rico the Bat','Rico.png'],eddy:['Eddy Silent','eddy_silent.png']};
  const completedKey='pusher_last_completed_comic_v1';
  const clone=o=>JSON.parse(JSON.stringify(o));
  let life={years:{},restaurant:null}, completed=null;
  const num=(v,min=0,max=1e12)=>Number.isFinite(Number(v))?Math.max(min,Math.min(max,Math.round(Number(v)))):min;
  const yr=d=>Math.max(1,Math.min(MAX_YEAR,Math.floor((d-1)/365)+1));
  const place=p=>PLACES.includes(p)?p:'New York';
  const season=d=>['Winter','Spring','Summer','Autumn'][Math.min(3,Math.floor(((d-1)%365)/92))];
  function clean(s,max=160){return String(s??'').replace(/<[^>]*>/g,'').replace(/\s+/g,' ').trim().slice(0,max)}
  function snap(){return {day:num(day,1,MAX_DAY),city:place(city),cash:num(cash),bank:num(bank),heat:num(heat,0,999),blocks:num(blocksOwned,0,1000),restaurantServices:num(life.restaurant?.services)}}
  function validSnap(v){return v&&typeof v==='object'?{day:num(v.day,1,MAX_DAY),city:place(v.city),cash:num(v.cash),bank:num(v.bank),heat:num(v.heat,0,999),blocks:num(v.blocks,0,1000),restaurantServices:num(v.restaurantServices)}:null}
  function restaurantSanitize(v){
    if(!v||!PLACES.includes(v.city)||!Number.isSafeInteger(v.awardedDay))return null;
    return {city:v.city,awardedDay:num(v.awardedDay,1,MAX_DAY),services:num(v.services,0,MAX_DAY),reputation:num(v.reputation,0,100),
      profit:num(v.profit,-1e12,1e12),lastServiceDay:num(v.lastServiceDay,0,MAX_DAY),ledger:Array.isArray(v.ledger)?v.ledger.slice(-20).map(e=>({day:num(e?.day,1,MAX_DAY),prepared:num(e?.prepared,0,60),served:num(e?.served,0,60),net:num(e?.net,-1e8,1e8)})):[]};
  }
  function normalize(v){
    const result={years:{},restaurant:restaurantSanitize(v?.restaurant)};
    for(let y=1;y<=MAX_YEAR;y++){
      const a=v?.years?.[y];if(!a)continue;
      const first=validSnap(a.first),last=validSnap(a.last);if(!first||!last||yr(first.day)!==y||yr(last.day)!==y)continue;
      const events=Array.isArray(a.events)?a.events.filter(e=>e&&kinds.has(e.kind)&&PLACES.includes(e.city)&&Number.isSafeInteger(e.day)&&yr(e.day)===y).slice(-MAX_EVENTS).map(e=>({kind:e.kind,day:num(e.day,1,MAX_DAY),city:e.city,text:clean(e.text),count:num(e.count,1,100000),id:cast[e.id]?e.id:null})):[]; 
      result.years[y]={first,last,events,seen:num(a.seen,0,1e7),cities:(Array.isArray(a.cities)?a.cities:[]).filter(p=>PLACES.includes(p)).slice(0,PLACES.length)};
    }return result;
  }
  function yearRecord(){
    const s=snap(),y=yr(s.day);let a=life.years[y];if(!a)a=life.years[y]={first:s,last:s,events:[],seen:0,cities:[]};
    a.last=s;if(!a.cities.includes(s.city))a.cities.push(s.city);return a;
  }
  function record(kind,text,id){
    if(!kinds.has(kind)||gameEnded||document.getElementById('startScreen')?.style.display!=='none')return;
    const a=yearRecord(),d=num(day,1,MAX_DAY),p=place(city),line=clean(text);
    if(!line)return;
    // Compress repeated everyday actions into a single illustrated moment per day.
    const prior=a.events.findLast(e=>e.day===d&&e.city===p&&e.kind===kind&&e.id===(id||null)&&(kind==='trade'||kind==='bank'||kind==='storage'||e.text===line));
    if(prior){prior.count=Math.min(100000,prior.count+1);prior.text=line;}
    else{a.events.push({kind,day:d,city:p,text:line,count:1,id:cast[id]?id:null});a.seen++;if(a.events.length>MAX_EVENTS)a.events.splice(2,1);}
  }
  function storyEvent(e){
    if(!e||!cast[e.id])return;const verb={met:'crossed your path',win:'lost the encounter to you',loss:'won the encounter',leave:'watched you walk away',pay:'received your respect',talk:'spoke with you',deal:'made a deal with you',play:'challenged you',draw:'ended the encounter in a draw'};
    const outcome=verb[e.outcome]||('recorded the outcome: '+clean(e.outcome,40).replaceAll('-',' '));
    record('character',cast[e.id][0]+' '+outcome+'.',e.id);
  }
  const originalLog=log;
  log=function(msg,type){
    originalLog(msg,type);const t=clean(msg);
    // Only events that actually happened in a save; never log secret PINs or arbitrary strings.
    let k=null;
    if(/^Flew from /.test(t))k='arrival';
    else if(/^Cab fare /.test(t))k='cab';
    else if(/^Bought \d+ × /.test(t)||/ · Sold \d+ for /.test(t))k='trade';
    else if(/^(Stored \d+ goods|Took \d+ goods|Assigned \d+|Crew returned)/.test(t))k='storage';
    else if(/^(Deposited |Withdrew )/.test(t))k='bank';
    else if(/^(Bought a block|Block bought|Crews sold|World event)/i.test(t))k='business';
    else if(/^Hid out in /.test(t))k='hideout';
    else if(/^(Legend money reached|Empire milestone reached)/.test(t))k='milestone';
    if(k)record(k,k==='cab'?'You took a cab through '+city+'.':t);
  };
  function eligible(){return Boolean(empireWinSeen||blocksOwned>=5||cash+bank>=100000)}
  function grantRestaurant(){
    if(!eligible())return false;
    if(!life.restaurant){
      life.restaurant={city:place(city),awardedDay:day,services:0,reputation:50,profit:0,lastServiceDay:0,ledger:[]};
      record('milestone','You earned The First Plate. A new life is waiting in '+city+'.');
    }return true;
  }
  function openFirstPlate(){
    if(gameEnded||window.marketStreetStory?.pending()||!grantRestaurant())return;
    saveGame(false);
    const r=life.restaurant;
    if(city!==r.city){
      showPanel('THE FIRST PLATE','extra-scenes/first-plate-exterior.webp','Your restaurant is in '+r.city+'. Head back there whenever you want to work a service.','<button onclick="showTravel()">Choose a flight</button><button onclick="closePanel();marketJump(\'marketWrap\');renderAll()">Return to market</button>','Your retirement path');return;
    }
    showPanel('THE FIRST PLATE','extra-scenes/first-plate-exterior.webp',
      '<div class="first-plate-summary"><span>Restaurant · '+r.city+'</span><b>Reputation '+r.reputation+'/100</b><span>Services '+r.services+' · Lifetime '+money(r.profit)+'</span></div><p>The restaurant is yours. Work a service, or head back to the market. Your day and game cash carry across.</p>',
      '<button class="btnGold" id="first-plate-shift">Work a service</button><button id="first-plate-ledger">Restaurant ledger</button><button onclick="closePanel();marketJump(\'marketWrap\');renderAll()">Return to market</button>','Your restaurant');
    document.querySelector('#first-plate-shift').onclick=choosePrep;
    document.querySelector('#first-plate-ledger').onclick=ledger;
  }
  function ledger(){
    const r=life.restaurant;if(!r||gameEnded)return;
    const rows=r.ledger.slice().reverse().map(e=>'<div class="first-plate-row"><span>Day '+e.day+' · '+e.served+'/'+e.prepared+' served</span><b class="'+(e.net>=0?'up':'down')+'">'+(e.net>=0?'+':'')+money(e.net)+'</b></div>').join('');
    showPanel('RESTAURANT LEDGER','extra-scenes/first-plate-dining.webp','<p>'+r.services+' services · Reputation '+r.reputation+'/100</p><p>Lifetime net '+money(r.profit)+'</p>'+(rows||'<p>No services yet.</p>'),'<button onclick="window.marketLegacy.openFirstPlate()">Back to The First Plate</button>','Your restaurant');
  }
  function choosePrep(){
    const r=life.restaurant;if(!r||gameEnded||r.city!==city||window.marketStreetStory?.pending())return;
    const choices=[6,12,24],cost=n=>55+n*12;
    showPanel('PREP FOR SERVICE','extra-scenes/first-plate-prep.webp',
      '<p>'+season(day)+' · Reputation '+r.reputation+'/100</p><p>Choose how many plates to prepare. Too much can go to waste; too little may leave customers waiting. Game cash only.</p><div class="first-plate-choices">'+choices.map(n=>'<button type="button" data-plates="'+n+'" '+(cash<cost(n)?'disabled':'')+'><b>'+n+' plates</b><small>Prep cost '+money(cost(n))+'</small></button>').join('')+'</div>',
      '<button onclick="window.marketLegacy.openFirstPlate()">Back</button>','The First Plate');
    document.querySelectorAll('[data-plates]').forEach(b=>b.onclick=()=>servicePlan(Number(b.dataset.plates)));
  }
  function servicePlan(n){
    const r=life.restaurant,cost=55+n*12,expectedDay=day;
    if(![6,12,24].includes(n)||r?.city!==city||cash<cost||gameEnded||window.marketStreetStory?.pending())return;
    showPanel('DINNER SERVICE','extra-scenes/first-plate-pass.webp','<p>'+n+' plates ready. The tickets start coming in.</p><p>Prep cost '+money(cost)+' · The shift advances one day.</p>',
      '<button class="btnGold" id="first-plate-serve">Serve the dinner rush</button><button onclick="window.marketLegacy.openFirstPlate()">Cancel</button>','The First Plate');
    document.querySelector('#first-plate-serve').onclick=()=>{
      if(gameEnded||window.marketStreetStory?.pending()||day!==expectedDay||r.city!==city||r.lastServiceDay===day||cash<cost)return;
      const raw=6+Math.floor(r.reputation/7)+Math.floor(Math.random()*13)-5;
      const demand=Math.max(2,Math.min(36,raw+(season(day)==='Winter'?-2:0)));
      const served=Math.min(n,demand),wasted=n-served,missed=Math.max(0,demand-n);
      const revenue=served*32,net=revenue-cost;
      cash+=net;r.services++;r.profit+=net;r.reputation=Math.max(0,Math.min(100,r.reputation+(served>=8?2:0)-(missed>=5?3:0)-(wasted>=8?2:0)));
      r.lastServiceDay=day;r.ledger.push({day,prepared:n,served,net});r.ledger=r.ledger.slice(-20);
      record('restaurant','The First Plate served '+served+' of '+n+' prepared plates. '+(net>=0?'Profit ':'Loss ')+money(Math.abs(net))+'.');
      closePanel();window.marketLegacyAdvanceDay?.();if(gameEnded||document.querySelector('.overlay'))return;
      showPanel('SERVICE COMPLETE','extra-scenes/first-plate-dining.webp','<div class="first-plate-summary"><b>'+(net>=0?'Profit ':'Loss ')+money(Math.abs(net))+'</b><span>Served '+served+' · Wasted '+wasted+' · Turned away '+missed+'</span><span>Reputation '+r.reputation+'/100 · Day '+day+'</span></div>',
        '<button class="btnGold" onclick="window.marketLegacy.openFirstPlate()">Back to restaurant</button><button onclick="closePanel();marketJump(\'marketWrap\');renderAll()">Back to Market Run</button>','The First Plate');
    };
  }
  function scene(e){
    if(e.kind==='character'&&cast[e.id])return cast[e.id][1];
    if(e.kind==='cab')return e.day%2?'cab-ride.webp':'extra-scenes/cab-interior.webp';
    if(e.kind==='arrival')return e.day%2?'plane_depart.webp':'extra-scenes/plane-dawn.webp';
    if(e.kind==='bank')return 'extra-scenes/atm-closeup.webp';
    if(e.kind==='storage')return 'extra-scenes/storage-interior.webp';
    if(e.kind==='restaurant')return 'extra-scenes/first-plate-pass.webp';
    if(e.kind==='hideout')return 'hideout-pool-hall.webp';
    if(e.kind==='milestone'&&e.text.includes('First Plate'))return 'extra-scenes/first-plate-exterior.webp';
    if(e.kind==='milestone')return 'The Comedian.png';
    return e.day%2?cityBg[e.city]||'New York Street.png':art[e.city];
  }
  function openComic(useCompleted=false){
    if(!useCompleted)yearRecord();
    let data=life;
    if(useCompleted){if(!completed){try{completed=normalize(JSON.parse(localStorage.getItem(completedKey)))}catch{}}data=completed||life}
    const ys=Object.keys(data.years).map(Number).sort((a,b)=>a-b);
    if(!ys.length)return;
    showPanel('YOUR LIFETIME COMIC','','<div class="lifetime-book"><div class="lifetime-top"><label for="lifetime-year">Year</label><select id="lifetime-year" aria-label="Comic year"></select><span id="lifetime-page" aria-live="polite"></span></div><article class="lifetime-frame"><img id="lifetime-art" alt=""><div class="lifetime-caption"><strong id="lifetime-title"></strong><p id="lifetime-story"></p></div></article><div class="lifetime-turn"><button id="lifetime-prev">Previous</button><button id="lifetime-next">Next</button></div></div>',useCompleted?'<button onclick="window.marketLegacy.backFromFinalComic()">Back to final chapter</button>':'<button onclick="closePanel();renderAll()">Back to game</button>','Your story · Years 1–99');
    const box=document.querySelector('.overlay .comic');box.classList.add('lifetime-comic-reader');
    const sel=document.querySelector('#lifetime-year'),prev=document.querySelector('#lifetime-prev'),next=document.querySelector('#lifetime-next'),img=document.querySelector('#lifetime-art');let y=ys.at(-1),i=0,pages=[];
    for(const value of ys){const opt=document.createElement('option');opt.value=value;opt.textContent='Year '+value;sel.append(opt)}
    function build(){const a=data.years[y];pages=[{art:art[a.first.city],title:'YEAR '+y+' · '+a.first.city.toUpperCase(),body:'The story recorded from Day '+a.first.day+'. '+season(a.first.day)+' in '+a.first.city+'.'},...a.events.map(e=>({art:scene(e),title:'DAY '+e.day+' · '+e.city.toUpperCase(),body:e.text+(e.count>1?' ('+e.count+' recorded moments.)':'')})),{art:art[a.last.city],title:'YOUR LEGACY · YEAR '+y,body:'Last recorded Day '+a.last.day+'. Cities: '+a.cities.join(', ')+'. Blocks '+a.last.blocks+' · Bank '+money(a.last.bank)+' · Restaurant services '+a.last.restaurantServices+'. '+(y===99?'Your lifetime story reaches its final chapter.':'New scenes will appear as your run continues.')}];i=0;frame()}
    function frame(){const p=pages[i];sel.value=y;img.src=p.art||'New York Street.png';img.alt=p.title;document.querySelector('#lifetime-title').textContent=p.title;document.querySelector('#lifetime-story').textContent=p.body;document.querySelector('#lifetime-page').textContent='Page '+(i+1)+' / '+pages.length;prev.disabled=i===0;next.disabled=i===pages.length-1}
    const turn=delta=>{i=Math.max(0,Math.min(pages.length-1,i+delta));frame()};
    prev.onclick=()=>turn(-1);next.onclick=()=>turn(1);sel.onchange=()=>{y=Number(sel.value);build()};let x=null;img.addEventListener('touchstart',e=>{x=e.changedTouches[0].clientX},{passive:true});img.addEventListener('touchend',e=>{if(x!==null&&Math.abs(e.changedTouches[0].clientX-x)>45)turn(e.changedTouches[0].clientX<x?1:-1);x=null},{passive:true});build();
  }
  function finalize(){
    yearRecord();completed=clone(life);try{localStorage.setItem(completedKey,JSON.stringify(completed))}catch{}return true;
  }
  function backFromFinalComic(){
    showPanel('YEAR 99',ASSETS.comedian,'Your lifetime run is complete. Your illustrated legacy is saved on this device.','<button onclick="window.marketLegacy.openComic(true)">Read your lifetime comic</button><button onclick="location.reload()">LEGACY COMPLETE</button>','Final chapter');
  }
  function mount(){
    const grid=document.querySelector('.action-group[data-group="empire"] .action-group-grid');if(!grid)return;
    let b=document.querySelector('#first-plate-action');if(eligible()&&!b){b=document.createElement('button');b.id='first-plate-action';b.type='button';b.className='action';b.innerHTML='<strong>THE FIRST PLATE</strong><small>Your restaurant · optional retirement</small>';b.onclick=openFirstPlate;grid.append(b)}
    if(b)b.hidden=!eligible();
    const news=document.querySelector('.action-group[data-group="read"] .action-group-grid');
    if(news&&!document.querySelector('#lifetime-comic-action')){const c=document.createElement('button');c.id='lifetime-comic-action';c.type='button';c.className='action';c.innerHTML='<strong>LIFETIME COMIC</strong><small>Your story · Years 1–99</small>';c.onclick=()=>openComic();news.append(c);}
  }
  const prevRender=renderAll;renderAll=function(){prevRender();if(!gameEnded)mount()};
  window.marketLegacy={grantRestaurant,openFirstPlate,openComic,storyEvent,finalize,backFromFinalComic,pokerMoment(text){record("character",text,"perrkey")},
    saveState(){if(gameEnded)return clone(life);if(eligible())grantRestaurant();yearRecord();return clone(life)},
    restoreState(v){life=normalize(v);if(eligible())grantRestaurant();yearRecord();},
    reset(){life={years:{},restaurant:null};},
  };
})();
