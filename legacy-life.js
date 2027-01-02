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
  const toastArt='extra-scenes/year99-toast.png';
  const caskets=Object.freeze({
    mahogany:{title:'POLISHED MAHOGANY',art:'extra-scenes/casket-mahogany.webp',detail:'Hand-finished wood · antique brass'},
    'black-gold':{title:'BLACK & GOLD',art:'extra-scenes/casket-black-gold.webp',detail:'Black lacquer · gold hardware'},
    bronze:{title:'BRUSHED BRONZE',art:'extra-scenes/casket-bronze.webp',detail:'Warm brushed metal · brass handles'},
    oak:{title:'NATURAL OAK',art:'extra-scenes/casket-oak.webp',detail:'Simple wood · bronze handles'},
    navy:{title:'MIDNIGHT BLUE',art:'extra-scenes/casket-navy.webp',detail:'Deep blue steel · silver trim'},
    walnut:{title:'CARVED WALNUT',art:'extra-scenes/casket-walnut.webp',detail:'Carved wood · antique brass'}
  });
  const causes=Object.freeze({restaurant:'The First Plate',pushers:'The next generation of PU$HERs',both:'The First Plate and the next generation'});
  const estateOf=c=>{const last=c?.years?.[MAX_YEAR]?.last;return last?num(last.cash)+num(last.bank):0};
  function normalizeDonation(v,estate){const amount=num(v?.amount,0,estate);return Object.hasOwn(causes,v?.cause)&&amount>0?{cause:v.cause,amount}:null;}
  function legacyLine(c){const d=c?.ending?.donation;if(!d)return 'Your fortune remains in your estate.';if(d.cause==='both'){const first=Math.ceil(d.amount/2);return money(first)+' left to The First Plate and '+money(d.amount-first)+' to the next generation of PU$HERs.';}return money(d.amount)+' left to '+causes[d.cause]+'.';}
  function readCompleted(){if(!completed){try{completed=normalize(JSON.parse(localStorage.getItem(completedKey)))}catch{}}return completed}
  function pendingEnding(){const c=readCompleted();return Boolean(c?.ending&&c.years?.[MAX_YEAR]&&c.ending.selected===null);}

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
    return {ops:Plate.clean(v.ops),city:v.city,awardedDay:num(v.awardedDay,1,MAX_DAY),services:num(v.services,0,MAX_DAY),reputation:num(v.reputation,0,100),
      profit:num(v.profit,-1e12,1e12),lastServiceDay:num(v.lastServiceDay,0,MAX_DAY),ledger:Array.isArray(v.ledger)?v.ledger.slice(-20).map(e=>({day:num(e?.day,1,MAX_DAY),prepared:num(e?.prepared,0,60),served:num(e?.served,0,60),net:num(e?.net,-1e8,1e8)})):[]};
  }
  function normalize(v){
    const result={years:{},restaurant:restaurantSanitize(v?.restaurant)};
    for(let y=1;y<=MAX_YEAR;y++){
      const a=v?.years?.[y];if(!a)continue;
      const first=validSnap(a.first),last=validSnap(a.last);if(!first||!last||yr(first.day)!==y||yr(last.day)!==y)continue;
      const events=Array.isArray(a.events)?a.events.filter(e=>e&&kinds.has(e.kind)&&PLACES.includes(e.city)&&Number.isSafeInteger(e.day)&&yr(e.day)===y).slice(-MAX_EVENTS).map(e=>({kind:e.kind,day:num(e.day,1,MAX_DAY),city:e.city,text:clean(e.text),count:num(e.count,1,100000),id:cast[e.id]?e.id:null})):[]; 
      result.years[y]={first,last,events,seen:num(a.seen,0,1e7),cities:(Array.isArray(a.cities)?a.cities:[]).filter(p=>PLACES.includes(p)).slice(0,PLACES.length)};
    }
    if(v?.ending&&result.years[MAX_YEAR]&&(v.ending.selected===null||Object.hasOwn(caskets,v.ending.selected)))result.ending={selected:v.ending.selected,donation:normalizeDonation(v.ending.donation,estateOf(result)),toastSeen:v.ending.selected!==null||v.ending.toastSeen===true};
    return result;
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
  function eligible(){return Boolean(empireWinSeen)}
  function grantRestaurant(){
    if(!eligible())return false;
    if(!life.restaurant){
      life.restaurant={ops:Plate.clean(),city:place(city),awardedDay:day,services:0,reputation:50,profit:0,lastServiceDay:0,ledger:[]};
      record('milestone','You earned The First Plate. A new life is waiting in '+city+'.');
    }return true;
  }
    function foodIndex(){return window.plateFoodIndex(life.restaurant.city)}
  function runDiningRoom(){
    const r=life.restaurant;
    if(!eligible()||!r||r.city!==city||gameEnded||window.firstPlateHost||window.marketStreetStory?.pending())return;
    r.ops=Plate.clean(r.ops);
    const room=document.createElement('dialog');
    room.style.cssText='padding:0;border:0;width:100%;max-width:none;height:100dvh;max-height:none;background:#100e0b';
    const frame=document.createElement('iframe');frame.title='The First Plate • Restaurant management';
    frame.style.cssText='display:block;border:0;width:100%;height:100%';
    const current=d=>eligible()&&room.open&&life.restaurant===r&&r.city===city&&d===day&&!gameEnded&&!window.marketStreetStory?.pending();
    window.firstPlateHost={
      read:()=>({day,cash,index:foodIndex(),r:clone(r)}),
      manage(a,d){
        if(!current(d))return null;
        const prior=clone(r),cost=Plate.manage(r,d,foodIndex(),a,cash);
        if(cost===null)return null;
        cash-=cost;
        if(!saveGame(false)){cash+=cost;Object.assign(r,prior);return null}
        if(cost>0)window.marketMoneyFX?.('cash',frame);return cost
      },
      serve(input,d){
        if(!current(d)||r.lastServiceDay>=d)return null;
        const t=Plate.service(r,d,foodIndex(),{order:input.order,book:input.book,noise:Math.floor(Math.random()*7)-3});
        if(cash<t.expense)return null;
        const prior=clone(r);cash+=t.net;Plate.post(r,t);
        if(!saveGame(false)){cash-=t.net;Object.assign(r,prior);return null}
        window.marketMoneyFX?.(t.net>0?'win':t.net<0?'loss':'cash',frame);
        record('restaurant','The First Plate served '+t.served+' guests. Shift net '+money(t.net)+'.');
        window.marketLegacyAdvanceDay();saveGame(false);
        if(gameEnded)window.firstPlateHost?.close();
        return t
      },
      close(){room.close();room.remove();window.firstPlateHost=null;if(!gameEnded){closePanel();renderAll()}}
    };
    room.oncancel=e=>{e.preventDefault();window.firstPlateHost.close()};
    frame.src='plate.html?run';room.append(frame);document.body.append(room);room.showModal()
  }
  function managerIncome(){
    const r=life.restaurant;
    if(!eligible()||!r?.ops?.auto||gameEnded)return;
    const net=Plate.passive(r,day-1,foodIndex());
    if(net){bank+=net;log('The First Plate · Manager deposited '+money(net)+' in the bank.','good');record('restaurant','The Market Man covered a service at The First Plate and banked '+money(net)+'.')}
  }
  function openFirstPlate(){
    if(gameEnded||window.marketStreetStory?.pending()||!grantRestaurant())return;
    saveGame(false);
    const r=life.restaurant;
    if(city!==r.city){
      showPanel('THE FIRST PLATE','extra-scenes/first-plate-exterior.webp','Your restaurant is in '+r.city+'. Head back there whenever you want to work a service.','<button onclick="showTravel()">Choose a flight</button><button onclick="closePanel();marketJump(\'marketWrap\');renderAll()">Return to market</button>','Your retirement path');return;
    }
    showPanel('THE FIRST PLATE','extra-scenes/first-plate-exterior.webp',
      '<div class="first-plate-summary"><span>Restaurant · '+r.city+'</span><b>Reputation '+r.reputation+'/100</b><span>Services '+r.services+' · Lifetime '+money(r.profit)+'</span></div><p>The restaurant is yours. Set prices, hire staff and plan dinner. Let The Market Man cover shifts while you’re away. Your day and game cash carry across.</p>',
      '<button class="btnGold" id="first-plate-shift">Manage restaurant</button><button id="first-plate-ledger">Restaurant ledger</button><button onclick="closePanel();marketJump(\'marketWrap\');renderAll()">Return to market</button>','Your restaurant');
    document.querySelector('#first-plate-shift').onclick=runDiningRoom;
    document.querySelector('#first-plate-ledger').onclick=ledger;
  }
  function ledger(){
    const r=life.restaurant;if(!r||gameEnded)return;
    const rows=r.ledger.slice().reverse().map(e=>'<div class="first-plate-row"><span>Day '+e.day+' · '+e.served+'/'+e.prepared+' served</span><b class="'+(e.net>=0?'up':'down')+'">'+(e.net>=0?'+':'')+money(e.net)+'</b></div>').join('');
    showPanel('RESTAURANT LEDGER','extra-scenes/first-plate-dining.webp','<p>'+r.services+' services · Reputation '+r.reputation+'/100</p><p>Lifetime net '+money(r.profit)+'</p>'+(rows||'<p>No services yet.</p>'),'<button onclick="window.marketLegacy.openFirstPlate()">Back to The First Plate</button>','Your restaurant');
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
    if(useCompleted){data=readCompleted()||life}
    const ys=Object.keys(data.years).map(Number).sort((a,b)=>a-b);
    if(!ys.length)return;
    showPanel('YOUR LIFETIME COMIC','','<div class="lifetime-book"><div class="lifetime-top"><label for="lifetime-year">Year</label><select id="lifetime-year" aria-label="Comic year"></select><span id="lifetime-page" aria-live="polite"></span></div><article class="lifetime-frame"><img id="lifetime-art" alt=""><div class="lifetime-caption"><strong id="lifetime-title"></strong><p id="lifetime-story"></p></div></article><div class="lifetime-turn"><button id="lifetime-prev">Previous</button><button id="lifetime-next">Next</button></div></div>',useCompleted?'<button id="lifetime-close-door" class="btnGold" hidden>Close the casket</button><button onclick="window.marketLegacy.backFromFinalComic()">Back to final chapter</button>':'<button onclick="closePanel();renderAll()">Back to game</button>','Your story · Years 1–99');
    const box=document.querySelector('.overlay .comic');box.classList.add('lifetime-comic-reader');
    const sel=document.querySelector('#lifetime-year'),prev=document.querySelector('#lifetime-prev'),next=document.querySelector('#lifetime-next'),img=document.querySelector('#lifetime-art');let y=ys.at(-1),i=0,pages=[];
    for(const value of ys){const opt=document.createElement('option');opt.value=value;opt.textContent='Year '+value;sel.append(opt)}
    function build(){const a=data.years[y];pages=[{art:art[a.first.city],title:'YEAR '+y+' · '+a.first.city.toUpperCase(),body:'The story recorded from Day '+a.first.day+'. '+season(a.first.day)+' in '+a.first.city+'.'},...a.events.map(e=>({art:scene(e),title:'DAY '+e.day+' · '+e.city.toUpperCase(),body:e.text+(e.count>1?' ('+e.count+' recorded moments.)':'')})),{art:art[a.last.city],title:'YOUR LEGACY · YEAR '+y,body:'Last recorded Day '+a.last.day+'. Cities: '+a.cities.join(', ')+'. Blocks '+a.last.blocks+' · Bank '+money(a.last.bank)+' · Restaurant services '+a.last.restaurantServices+'. '+(y===99?'Your lifetime story reaches its final chapter.':'New scenes will appear as your run continues.')}];if(y===MAX_YEAR&&data.ending){pages.push({art:toastArt,title:'YEAR 99 · A TOAST TO YOUR LEGACY',body:'To the roads you traveled, the risks you took, and the life you built. Tonight, the table is yours.'});}if(y===MAX_YEAR&&data.ending?.selected&&caskets[data.ending.selected]){const c=caskets[data.ending.selected];pages.push({art:c.art,title:'THE FINAL CHAPTER · '+c.title,body:legacyLine(data)+' A lifetime of choices. The story closes here.'});}i=0;frame()}
    function frame(){const p=pages[i];sel.value=y;img.src=p.art||'New York Street.png';img.alt=p.title;document.querySelector('#lifetime-title').textContent=p.title;document.querySelector('#lifetime-story').textContent=p.body;document.querySelector('#lifetime-page').textContent='Page '+(i+1)+' / '+pages.length;prev.disabled=i===0;next.disabled=i===pages.length-1;const door=document.querySelector('#lifetime-close-door');if(door){door.hidden=!(y===MAX_YEAR&&i===pages.length-1&&data.ending?.selected);door.onclick=()=>finishDoor()}}
    const turn=delta=>{i=Math.max(0,Math.min(pages.length-1,i+delta));frame()};
    prev.onclick=()=>turn(-1);next.onclick=()=>turn(1);sel.onchange=()=>{y=Number(sel.value);build()};let x=null;img.addEventListener('touchstart',e=>{x=e.changedTouches[0].clientX},{passive:true});img.addEventListener('touchend',e=>{if(x!==null&&Math.abs(e.changedTouches[0].clientX-x)>45)turn(e.changedTouches[0].clientX<x?1:-1);x=null},{passive:true});build();
  }
  function finalize(){
    yearRecord();const archive=clone(life);archive.ending={selected:null,donation:null,toastSeen:false};
    try{localStorage.setItem(completedKey,JSON.stringify(archive));completed=archive;return true}catch{return false}
  }
  function selectCasket(id){
    const c=readCompleted();if(!pendingEnding()||!c.ending.toastSeen||!Object.hasOwn(caskets,id))return false;
    const done=clone(c);done.ending.selected=id;
    try{localStorage.setItem(completedKey,JSON.stringify(done));completed=done}catch{const status=document.querySelector('#casket-status');if(status)status.textContent='Unable to save the choice. Please try again.';return false;}
    window.marketPreloadCasket?.(caskets[id].art);backFromFinalComic();return true;
  }
  function setDonation(cause,amount){
    const c=readCompleted();if(!pendingEnding()||!Number.isSafeInteger(amount)||amount<0||amount>estateOf(c)|| (amount>0&&!Object.hasOwn(causes,cause)))return false;
    const done=clone(c);done.ending.donation=amount?{cause,amount}:null;
    try{localStorage.setItem(completedKey,JSON.stringify(done));completed=done;return true}catch{return false}
  }
  function openDonation(){
    if(!pendingEnding())return false;
    const c=readCompleted(),estate=estateOf(c),current=c.ending.donation;
    showPanel('YEAR 99 · LEAVE A LEGACY','','<p class="casket-intro">You have '+money(estate)+' in cash and bank game funds. Leave any amount to those who carry on your story.</p><label for="legacy-cause">Who receives it?</label><select id="legacy-cause" class="legacy-amount">'+Object.entries(causes).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('')+'</select><label for="legacy-amount">Donation amount</label><input id="legacy-amount" class="legacy-amount" inputmode="numeric" type="number" min="0" max="'+estate+'" step="1" value="'+(current?.amount||0)+'"><div class="legacy-presets">'+[0,25,50,100].map(n=>'<button data-donation-percent="'+n+'">'+(n===0?'None':n===100?'All':n+'%')+'</button>').join('')+'</div><p id="legacy-remaining" role="status"></p>','<button class="btnGold" id="legacy-donation-save">Save my choice</button><button id="legacy-donation-back">Back</button>','Your estate · game funds only');
    const cause=document.querySelector('#legacy-cause'),amount=document.querySelector('#legacy-amount'),status=document.querySelector('#legacy-remaining');
    if(current)cause.value=current.cause;
    function refresh(){const n=Number(amount.value),valid=amount.value!==''&&Number.isSafeInteger(n)&&n>=0&&n<=estate;status.textContent=valid?'Remaining estate: '+money(estate-n):'Enter a whole amount from $0 to '+money(estate)+'.';document.querySelector('#legacy-donation-save').disabled=!valid;}
    document.querySelectorAll('[data-donation-percent]').forEach(b=>b.onclick=()=>{amount.value=String(Math.floor(estate*Number(b.dataset.donationPercent)/100));refresh()});
    amount.oninput=refresh;refresh();
    document.querySelector('#legacy-donation-save').onclick=()=>{if(setDonation(cause.value,Number(amount.value)))openCaskets();else status.textContent='Unable to save this choice. Try again.'};
    document.querySelector('#legacy-donation-back').onclick=()=>openCaskets();return true;
  }
  function openYear99Toast(){
    if(!pendingEnding())return false;
    const c=readCompleted();
    showPanel('YEAR 99 · A TOAST',toastArt,'<p>To the roads you traveled, the risks you took, and the life you built.</p><p><strong>Tonight, the table is yours.</strong></p>','<button class="btnGold" id="year99-toast-continue">CONTINUE TO YOUR LEGACY</button><p id="year99-toast-status" role="status"></p>','A lifetime worth raising a glass to');
    const box=document.querySelector('.overlay .comic');
    if(box){box.classList.add('year99-toast');const img=box.querySelector('img');if(img)img.alt='A candlelit mahogany balcony table set for two, with plated food and glasses';}
    document.querySelector('#year99-toast-continue').onclick=()=>{
      const done=clone(c);done.ending.toastSeen=true;
      try{localStorage.setItem(completedKey,JSON.stringify(done));completed=done}
      catch{document.querySelector('#year99-toast-status').textContent='Unable to save. Please try again.';return}
      openCaskets();
    };
    return true;
  }
  function openCaskets(page=0){
    if(!pendingEnding())return false;
    const c=readCompleted();if(!c.ending.toastSeen)return openYear99Toast();
    const entries=Object.entries(caskets),pages=Math.ceil(entries.length/3);page=Math.max(0,Math.min(pages-1,page));
    showPanel('YEAR 99 · THE FINAL CHAPTER','','<p class="casket-intro">Ninety-nine years. Every choice became part of your story. Choose the casket for your final comic page.</p><div class="legacy-estate"><strong>Estate: '+money(estateOf(c))+'</strong><small>'+legacyLine(c)+'</small><button id="legacy-donate">'+(c.ending.donation?'Change donation':'Leave a donation')+'</button></div><div class="casket-choices">'+entries.slice(page*3,page*3+3).map(([key,c])=>'<button type="button" data-casket="'+key+'"><img src="'+c.art+'" alt="'+c.title+'"><strong>'+c.title+'</strong><small>'+c.detail+'</small></button>').join('')+'</div><div class="legacy-presets"><button id="caskets-prev" '+(page===0?'disabled':'')+'>Previous</button><span>'+(page+1)+' / '+pages+'</span><button id="caskets-next" '+(page===pages-1?'disabled':'')+'>More caskets</button></div><div id="casket-status" role="status"></div>','','The final page · all caskets included');
    const box=document.querySelector('.overlay .comic');if(box)box.classList.add('casket-chooser');
    document.querySelectorAll('[data-casket]').forEach(b=>b.onclick=()=>selectCasket(b.dataset.casket));
    document.querySelector('#legacy-donate').onclick=openDonation;
    document.querySelector('#caskets-prev').onclick=()=>openCaskets(page-1);
    document.querySelector('#caskets-next').onclick=()=>openCaskets(page+1);
    return true;
  }
  function finishDoor(){
    if(pendingEnding()||!readCompleted()?.ending?.selected)return false;
    try{stopMusic()}catch{}
    if(typeof window.marketCloseDoor==='function')return window.marketCloseDoor(()=>location.reload(),caskets[readCompleted().ending.selected].art);
    location.reload();return true;
  }
  function backFromFinalComic(){
    if(pendingEnding()){openCaskets();return;}
    const selected=readCompleted()?.ending?.selected,c=selected&&caskets[selected];
    showPanel('YEAR 99 · LEGACY COMPLETE',c?.art||ASSETS.comedian,'<div class="legacy-farewell"><strong>'+ (c?c.title:'Your lifetime run is complete.')+'</strong><p>'+legacyLine(readCompleted())+'</p><p>Remaining estate: '+money(estateOf(readCompleted())-(readCompleted()?.ending?.donation?.amount||0))+'. Your illustrated lifetime is saved on this device.</p></div>','<button class="btnGold" onclick="window.marketLegacy.openComic(true)">Read your lifetime comic</button><button onclick="window.marketLegacy.finishDoor()">Close the casket</button>','The final chapter');
  }
  function mount(){
    const grid=document.querySelector('.action-group[data-group="empire"] .action-group-grid');if(!grid)return;
    let b=document.querySelector('#first-plate-action');if(eligible()&&!b){b=document.createElement('button');b.id='first-plate-action';b.type='button';b.className='action';b.innerHTML='<strong>THE FIRST PLATE</strong><small>Your restaurant · optional retirement</small>';b.onclick=openFirstPlate;grid.append(b)}
    if(b)b.hidden=!eligible();
    let club=document.querySelector('#pusher-world-action');
    if(eligible()&&!club){club=document.createElement('button');club.id='pusher-world-action';club.type='button';club.className='action';club.innerHTML='<strong>THE PU$HER’S WORLD</strong><small>Eight character games · your next chapter</small>';club.onclick=()=>window.openPusherWorld?.();grid.prepend(club);}
    if(club)club.hidden=!eligible();

    const news=document.querySelector('.action-group[data-group="read"] .action-group-grid');
    if(news&&!document.querySelector('#lifetime-comic-action')){const c=document.createElement('button');c.id='lifetime-comic-action';c.type='button';c.className='action';c.innerHTML='<strong>LIFETIME COMIC</strong><small>Your story · Years 1–99</small>';c.onclick=()=>openComic();news.append(c);}
  }
  const prevRender=renderAll;renderAll=function(){prevRender();if(!gameEnded)mount()};
  window.marketLegacy={managerIncome,grantRestaurant,openFirstPlate,openComic,storyEvent,finalize,backFromFinalComic,pendingEnding,openCaskets,selectCasket,finishDoor,pokerMoment(text){record("character",text,"perrkey")},slotMoment(text){record("business",text)},rewardMoment(text){record("bank",text)},
    saveState(){if(gameEnded)return clone(life);if(eligible())grantRestaurant();yearRecord();return clone(life)},
    restoreState(v){life=normalize(v);if(eligible())grantRestaurant();yearRecord();},
    reset(){life={years:{},restaurant:null};},
  };
})();
