(function marketRunRebuild() {
  const clampValue = (value, min, max) => Math.max(min, Math.min(max, value));
  const average = (values) =>
    values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;

  const catalog = items.map((item) => ({
    name: item.name,
    base: item.base,
    baseRisk: item.risk,
    fictionalContraband: !!item.fictionalContraband,
    addedCatalogItem: !!item.fictionalContraband || !!item.addedCatalogItem,
  }));

  const cityShort = {
    "New York": "New York",
    Chicago: "Chicago",
    Miami: "Miami",
    "Los Angeles": "Los Angeles",
    Atlanta: "Atlanta",
  };

  cityBg["New York"] = "New York Street.png";
  cityBg.Chicago = "chicago_street.png";
  cityBg.Miami = "miami_neon.png";
  cityBg["Los Angeles"] = "la_sunset.png";
  cityBg.Atlanta = "atlanta_street.png";

  cities.forEach((cityName) => {
    storageBg[cityName] = cityBg[cityName];
  });

  sceneBg.travel = "New York Alley.png";
  sceneBg.police = "New York Alley.png";
  sceneBg.hospital = "New York Street.png";
  ASSETS.comedian = "The Comedian.png";

  const hideoutThreshold=55,hideoutCooling=25;
  let beta=freshBeta();
  let streetRumor=null;
  let lots={},lastSale=null;
  const dollars=n=>'$'+n.toLocaleString('en-US',{maximumFractionDigits:2});
  function knownLot(name){
    const lot=lots[name];
    return lot&&lot.units===inventory[name]&&lot.units>0&&Number.isFinite(lot.average)&&lot.average>0?lot:null;
  }
  function recordPurchase(name,units,price){
    const old=inventory[name]||0,lot=knownLot(name);
    if(old&&!lot){delete lots[name];return}
    lots[name]={units:old+units,average:((lot?.average||0)*old+units*price)/(old+units)};
  }
  function spread(n){
    const rounded=Math.round(n*100)/100;
    return rounded===0?'Break even':dollars(Math.abs(rounded))+(rounded>0?' profit':' loss');
  }
  function positionLine(item){
    const lot=knownLot(item.name);
    if(!lot)return '';
    const delta=(item.price-lot.average)*lot.units;
    return `<div class="position-line">Avg paid ${dollars(lot.average)} · <b class="${delta>0?'up':delta<0?'down':'flat'}">${spread(delta)} if sold</b></div>`;
  }
  function tradeCue(it){
    const n=inventory[it.name]||0,lot=knownLot(it.name);
    if(lastSale?.name===it.name&&lastSale.day===day&&lastSale.city===city&&lastSale.left===n)return lastSale.text;
    if(n&&lot){
      if(it.price===lot.average)return 'Tap Stay for tomorrow’s price, or fly from Actions → Plane.';
      return it.price>lot.average?'Sell now or hold for a better price.':'Selling locks in a loss. Stay or compare cities.';
    }
    if(n)return 'Original cost unknown · Sell at today’s price or hold.';
    if(goodsCount(inventory)>=effectiveCarryLimit())return 'Bag full. Sell or store items first.';
    if(cash<it.price)return 'Need '+money(it.price-cash)+' more. Check Owned or pick a cheaper item.';
    if(day===1&&!goodsCount(inventory))return 'First move — buy 1 for '+money(it.price)+', then tap Stay.';
    return 'Carrying '+goodsCount(inventory)+' / '+effectiveCarryLimit()+' · Cash '+money(cash);
  }
  function bulkRow(it){
    const n=inventory[it.name]||0,canBuy=cash>=it.price*5&&goodsCount(inventory)+5<=effectiveCarryLimit();
    return `<div class="bulk-row"><button type="button" data-bulk="buy" ${canBuy?'':'disabled'}>Buy 5 · ${money(5*it.price)}</button><button type="button" data-bulk="sell" ${n>1?'':'disabled'}>${n>1?'Sell all '+n+' · '+money(n*it.price):'Sell all'}</button></div>`;
  }
  let lastEventDay = -99;
  let lastEventRollDay = -99;
  // Optional 7–11 street dice. Only fictional Market Run cash is involved.
  let lastDiceWeek = 0;
  let dicePoint = 0;
  const diceStake = 100;
  const diceWeek = () => Math.floor((day-1)/7)+1;
  window.donnieStreetDice = {
    point: () => dicePoint,
    stake: diceStake,
    available: () => !gameEnded && document.getElementById('startScreen')?.style.display === 'none' && (dicePoint>0 || (diceWeek()>lastDiceWeek && cash>=diceStake)),
    unavailableReason: () => diceWeek()<=lastDiceWeek ? 'Dice played this week' : 'Need $100 game cash',
    roll: () => {
      if (!window.donnieStreetDice.available()) return null;
      const priorPoint = dicePoint;
      if (!priorPoint) { cash -= diceStake; lastDiceWeek = diceWeek(); }
      const a = rand(1,6), b = rand(1,6), total = a+b;
      let outcome='point', result='';
      if (!priorPoint) {
        if (total===7 || total===11) outcome='win';
        else if ([2,3,12].includes(total)) outcome='loss';
        else { dicePoint=total; result='Point '+total+'. Roll it again before a 7.'; }
      } else if (total===priorPoint) outcome='win';
      else if (total===7) outcome='loss';
      else result='Point '+priorPoint+' still stands. Roll again.';
      if (outcome!=='point') {
        dicePoint=0; lastDiceWeek=diceWeek();
        if(outcome==='win'){cash+=diceStake*2;result='YOU WIN! +'+money(diceStake)+' profit.';}
        else {result='YOU LOSE. −'+money(diceStake)+' game cash.';window.marketStreetStory?.grantRedemption('donnie',diceStake,'dice');}
      }
      log('Donnie 7–11: '+a+' + '+b+' = '+total+'. '+result, outcome==='win'?'good':outcome==='loss'?'bad':'info');
      saveGame(false);
      return {a,b,total,outcome,result,point:dicePoint};
    }
  };
  let comicUnlocked = 0;
  let comicLastUnlockDay = -99;
  // Optional collection fields extend the same v3 save; older saves start at the cover.
  window.marketComicProgress = {
    getUnlocked: () => comicUnlocked,
    unlockEncounter: (lastPublishedPage) => {
      const screen = document.getElementById('startScreen');
      const lastPage = Math.max(0, Math.floor(Number(lastPublishedPage) || 0));
      if (gameEnded || !screen || screen.style.display !== 'none' || comicLastUnlockDay === day || comicUnlocked >= lastPage) return null;
      comicLastUnlockDay = day;
      comicUnlocked += 1;
      log('Street comic: Page ' + comicUnlocked + ' unlocked.', 'good');
      saveGame(false);
      return comicUnlocked;
    }
  };
  // Branching story data is optional in the existing v3 save format.
  // Only known character IDs/choices and bounded numeric fields enter the story.
  const storyIds=['donnie','perrkey','cake','comedian','connor','tommy','rico','eddy'];
  const storyOutcomes=['met','talk','pay','leave','play','deal','dice-win','dice-loss','mini-win','mini-loss','mini-draw','redemption-win','redemption-loss','redemption-draw','redemption-retreat','spar-win','spar-loss','spar-draw','spar-retreat','win','loss','draw','retreat'];
  const storyCities=['New York','Chicago','Miami','Los Angeles','Atlanta'];
  const storyInt=(v,lo,hi)=>Number.isSafeInteger(v)&&v>=lo&&v<=hi;
  function validBeat(b) {
    return b && storyIds.includes(b.id) && storyInt(b.chapter,1,100000000) &&
      storyInt(b.variant,0,2) && storyInt(b.day,1,100000000) &&
      storyCities.includes(b.city) && storyOutcomes.includes(b.outcome);
  }
  function sanitizeStory(v) {
    if(!v||!storyInt(v.seed,0,4294967295)||!storyInt(v.chapter,0,100000000)||!Array.isArray(v.history))return null;
    const history=v.history.filter(validBeat).slice(-48).map(({id,chapter,variant,day,city,outcome})=>({id,chapter,variant,day,city,outcome}));
    const p=v.pending;
    const pending=p && validBeat(p) && ['tommy','rico','eddy'].includes(p.id) &&
      storyInt(p.attempts,0,1000000) ? {...Object.fromEntries(['id','chapter','variant','day','city','outcome','attempts'].map(k=>[k,p[k]]))} : null;
    const journeys=Array.isArray(v.journeys)?v.journeys.filter(j=>j&&storyInt(j.chapter,1,100000000)&&storyInt(j.day,1,100000000)&&storyCities.includes(j.from)&&storyCities.includes(j.to)&&j.from!==j.to&&storyInt(j.variant,0,2)).slice(-24).map(({chapter,day,from,to,variant})=>({chapter,day,from,to,variant})):[];
    const miniWeeks={};for(const id of storyIds)if(storyInt(v.miniWeeks?.[id],0,100000000))miniWeeks[id]=v.miniWeeks[id];
    const editions=Array.isArray(v.editions)?v.editions.filter(e=>e&&['news','comic'].includes(e.kind)&&storyCities.includes(e.city)&&storyInt(e.day,1,100000000)&&storyInt(e.seed,0,4294967295)&&storyInt(e.chapter,0,100000000)&&Array.isArray(e.beats)&&Array.isArray(e.markets)).slice(-100).map(e=>({kind:e.kind,city:e.city,day:e.day,seed:e.seed,chapter:e.chapter,beats:e.beats.filter(validBeat).slice(-8).map(({id,chapter,variant,day,city,outcome})=>({id,chapter,variant,day,city,outcome})),markets:e.markets.filter(m=>m&&storyCities.includes(m.place)&&typeof m.edge==='string').slice(0,5).map(m=>({place:m.place,edge:m.edge.slice(0,100)})),journey:e.journey&&storyCities.includes(e.journey.from)&&storyCities.includes(e.journey.to)?{from:e.journey.from,to:e.journey.to}:null,worldNews:worldNewsRecord(e.worldNews)})):[]; 
    const redemptions={};for(const id of storyIds){const r=v.redemptions?.[id];if(r&&storyInt(r.day,1,100000000)&&storyInt(r.amount,1,5000)&&['dice','cards','side-game'].includes(r.source)&&['available','used','won','lost'].includes(r.status))redemptions[id]={day:r.day,amount:r.amount,source:r.source,status:r.status};}
    return {seed:v.seed,chapter:v.chapter,history,pending,journeys,miniWeeks,editions,redemptions};
  }
  const sideStakes=Object.freeze({perrkey:100,cake:50,connor:75,tommy:100,rico:100,eddy:50});
  let storyState=null,activeMini=null,activeRedemption=null;
  function storyRun() {
    if(!storyState){const n=new Uint32Array(1);crypto.getRandomValues(n);storyState={seed:n[0],chapter:0,history:[],pending:null,journeys:[],miniWeeks:{},editions:[],redemptions:{}};}
    return storyState;
  }
  function storyRemember(state,beat,outcome) {
    const record={id:beat.id,chapter:beat.chapter,variant:beat.variant,day:beat.day,city:beat.city,outcome};
    if(validBeat(record)){state.history.push(record);state.history=state.history.slice(-48);}
  }
  window.marketStreetStory={
    begin(id,mustWin=false){
      if(gameEnded||document.getElementById('startScreen')?.style.display!=='none'||!storyIds.includes(id))return null;
      const st=storyRun();
      if(st.pending)return {...st.pending,mandatory:true};
      const previous=st.history.findLast(b=>b.id===id && b.day===day && b.city===city);
      if(previous && previous.outcome==='met' && !mustWin)return {...previous,mandatory:false};
      const chapter=++st.chapter;
      let n=(st.seed ^ Math.imul(chapter,2654435761) ^ Math.imul(day,1597334677) ^ Math.imul(storyIds.indexOf(id)+1,3812015801))>>>0;
      n^=n>>>16;n=Math.imul(n,0x7feb352d);n^=n>>>15;
      const beat={id,chapter,variant:(n>>>0)%3,day,city,outcome:'met'};
      storyRemember(st,beat,'met');
      if(mustWin)st.pending={...beat,attempts:0};
      saveGame(false);
      return {...beat,mandatory:mustWin,attempts:0};
    },
    pending:()=>storyState?.pending?{...storyState.pending,mandatory:true}:null,
    history:()=>storyState?storyState.history.map(b=>({...b})):[],
    journeys:()=>storyState?storyState.journeys.map(j=>({...j})):[],
    magazineMarkets:()=>cities.map(place=>({place,edge:strongestCityEdge(place),art:cityBg[place]})),
    magazineVariant:place=>((storyRun().seed^Math.imul(day,1597334677)^Math.imul(cities.indexOf(place)+1,2654435761))>>>0)%3,
    editionCost:kind=>kind==='news'?10:25,
    editions:kind=>(storyState?.editions||[]).filter(e=>e.kind===kind).map(e=>JSON.parse(JSON.stringify(e))),
    latestEdition(kind){return this.editions(kind).find(e=>e.day===day&&e.city===city)||null},
    canBuyEdition(kind){return ['news','comic'].includes(kind)&&!gameEnded&&document.getElementById('startScreen')?.style.display==='none'&&!storyState?.pending&&cash>=this.editionCost(kind)},
    buyEdition(kind){
      const existing=this.latestEdition(kind);if(existing)return existing;
      if(!this.canBuyEdition(kind))return null;
      const st=storyRun(),journey=st.journeys.at(-1);
      const edition={kind,city,day,seed:st.seed,chapter:st.chapter,beats:st.history.slice(-8).map(b=>({...b})),markets:this.magazineMarkets().map(({place,edge})=>({place,edge})),journey:journey?{from:journey.from,to:journey.to}:null,worldNews:currentWorldNews()};
      st.editions.push(edition);st.editions=st.editions.slice(-100);cash-=this.editionCost(kind);log('Purchased latest '+(kind==='news'?'Market Times':'Street Comic')+' in '+city+' · '+money(this.editionCost(kind))+' game cash.','good');saveGame(false);return JSON.parse(JSON.stringify(edition));
    },


    planTravel(from,to){
      const st=storyRun();
      return {chapter:st.chapter+1,from,to,day:day+1,variant:((st.seed^Math.imul(st.chapter+1,2654435761)^Math.imul(day+1,1597334677))>>>0)%3};
    },
    completeTravel(journey){
      const st=storyRun();st.chapter=Math.max(st.chapter+1,journey.chapter);
      st.journeys.push({...journey,chapter:st.chapter});st.journeys=st.journeys.slice(-24);
    },
    grantRedemption(id,amount,source){
      if(gameEnded||!storyIds.includes(id)||!storyInt(amount,1,5000)||!['dice','cards','side-game'].includes(source))return null;
      const st=storyRun(),old=st.redemptions[id];if(old&&old.day===day&&old.source===source)return old.status==='available'?{...old,id}:null;
      const token={day,amount,source,status:'available'};st.redemptions[id]=token;saveGame(false);return {...token,id};
    },
    redemptionAvailable(id){
      const r=storyState?.redemptions?.[id];return r?.status==='available'&&!activeRedemption&&!storyState?.pending&&!gameEnded?{...r,id}:null;
    },
    startRedemption(id,expected){
      const r=this.redemptionAvailable(id);if(!r||r.day!==expected?.day||r.amount!==expected?.amount||r.source!==expected?.source)return false;
      storyState.redemptions[id].status='used';activeRedemption={...r};saveGame(false);return true;
    },
    finishRedemption(id,outcome,beat){
      const r=activeRedemption,stored=storyState?.redemptions?.[id];
      if(!r||r.id!==id||stored?.status!=='used'||!['win','loss','draw','retreat'].includes(outcome))return 0;
      activeRedemption=null;stored.status=outcome==='win'?'won':'lost';
      if(outcome==='win'){cash+=r.amount;log('Redemption victory: recovered '+money(r.amount)+' game cash.','good');}
      else log('Redemption ended: no further cash lost; opportunity used.','info');
      if(beat&&validBeat(beat))storyRemember(storyState,beat,'redemption-'+outcome);
      saveGame(false);return outcome==='win'?r.amount:0;
    },
    miniStake:id=>sideStakes[id]||0,
    miniAvailable(id){
      const stake=sideStakes[id],st=storyState;
      return !!stake&&!gameEnded&&document.getElementById('startScreen')?.style.display==='none'&&!activeMini&&!st?.pending&&cash>=stake&&(st?.miniWeeks?.[id]||0)<diceWeek();
    },
    miniUnavailableReason(id){
      if(!sideStakes[id])return 'Unavailable';
      if((storyState?.miniWeeks?.[id]||0)>=diceWeek())return 'Played this week';
      if(cash<sideStakes[id])return 'Need '+money(sideStakes[id])+' game cash';
      return 'Unavailable';
    },
    miniStart(id){
      if(!this.miniAvailable(id))return false;
      const stake=sideStakes[id],st=storyRun();st.miniWeeks[id]=diceWeek();cash-=stake;
      activeMini={id,week:diceWeek(),stake};saveGame(false);return true;
    },
    miniFinish(beat,outcome){
      if(!beat||!activeMini||activeMini.id!==beat.id||!['win','loss','draw'].includes(outcome))return null;
      const stake=activeMini.stake;activeMini=null;
      if(outcome==='win')cash+=stake*2;else if(outcome==='draw')cash+=stake;
      this.choose(beat,'mini-'+outcome);
      const net=outcome==='win'?stake:outcome==='draw'?0:-stake;if(net<0)this.grantRedemption(beat.id,stake,'side-game');
      log('Character game: '+outcome+' · '+(net>0?'+':net<0?'−':'')+money(Math.abs(net))+' net game cash',outcome==='win'?'good':outcome==='loss'?'bad':'info');saveGame(false);return net;
    },
    choose(beat,outcome){
      if(!storyState||!validBeat(beat)||!storyOutcomes.includes(outcome)||storyState.pending)return;
      storyRemember(storyState,beat,outcome);saveGame(false);
    },
    finish(beat,outcome,friendly=false){
      if(!storyState||!beat||!validBeat(beat)||!['win','loss','draw','retreat'].includes(outcome))return;
      const st=storyState;
      if(beat.mandatory && (!st.pending||st.pending.chapter!==beat.chapter||st.pending.id!==beat.id))return;
      storyRemember(st,beat,friendly?'spar-'+outcome:outcome);
      if(beat.mandatory){if(outcome==='win')st.pending=null;else st.pending={...st.pending,attempts:st.pending.attempts+1,outcome};}
      saveGame(false);
    }
  };
  // Empire ownership is per-city. Older saves have an aggregate only; retain it
  // as assignable legacy holdings instead of pretending to know where it was bought.
  const BLOCK_CAP=5,BLOCK_PRICE=10000,BLOCK_DAILY=150,CREW_FEE=.10;
  let empireState=null;
  const emptyCityBlocks=()=>Object.fromEntries(cities.map(place=>[place,0]));
  const safeCount=v=>Number.isSafeInteger(v)&&v>=0?v:0;
  const crewGoods=()=>catalog.filter(e=>e.name!=='Million Dollar Mixtape'&&!e.fictionalContraband).map(e=>e.name);
  function restoreEmpire(raw){
    const cityBlocks=emptyCityBlocks(),stock={};
    for(const place of cities){cityBlocks[place]=Math.min(BLOCK_CAP,safeCount(raw?.cityBlocks?.[place]));stock[place]={};for(const name of crewGoods()){const n=safeCount(raw?.stock?.[place]?.[name]);if(n)stock[place][name]=n;}}
    const owned=cities.reduce((n,p)=>n+cityBlocks[p],0);
    // Preserve the prior global total exactly. A mismatch cannot produce extra blocks.
    if(owned>blocksOwned){for(const place of cities)cityBlocks[place]=0;for(const place of cities)stock[place]={};}
    const assigned=cities.reduce((n,p)=>n+cityBlocks[p],0);
    return {cityBlocks,legacy:Math.max(0,blocksOwned-assigned),stock,lastIncomeDay:raw&&Number.isSafeInteger(raw.lastIncomeDay)&&raw.lastIncomeDay>=1&&raw.lastIncomeDay<=day?raw.lastIncomeDay:day,
      blockTotal:safeCount(raw?.blockTotal),crewTotal:safeCount(raw?.crewTotal),crewUnits:safeCount(raw?.crewUnits),lastBlockIncome:safeCount(raw?.lastBlockIncome),lastCrewIncome:safeCount(raw?.lastCrewIncome)};
  }
  function empire(){
    if(!empireState)empireState=restoreEmpire(null);
    // Compatibility with aggregate changes from original game mechanics.
    const assigned=cities.reduce((n,p)=>n+empireState.cityBlocks[p],0);
    if(assigned<=blocksOwned)empireState.legacy=blocksOwned-assigned;
    return empireState;
  }
  const localBlocks=()=>empire().cityBlocks[city]||0;
  const isPusher=()=>empireWinSeen||blocksOwned>=5||cash+bank>=100000;
  // Call exactly once when an in-game day advances, never from render or reload.
  function settleEmpireDay(){
    const e=empire();if(day<=e.lastIncomeDay)return;
    e.lastIncomeDay=day;const blockIncome=blocksOwned*BLOCK_DAILY;let crewIncome=0,units=0;
    if(isPusher())for(const place of cities){
      let remaining=e.cityBlocks[place]||0;const stock=e.stock[place];
      if(!remaining)continue;
      // Only explicitly consigned fictional inventory is available to the crew.
      // One unit per owned local block/day, at the existing local quote.
      for(const name of crewGoods()){
        if(remaining<=0)break;const qty=Math.min(remaining,stock[name]||0);
        if(!qty)continue;const price=Math.max(0,Number(marketLedger[place]?.[name]?.price)||0);
        if(!price)continue;
        const net=Math.floor(price*(1-CREW_FEE))*qty;
        crewIncome+=net;units+=qty;remaining-=qty;stock[name]-=qty;if(stock[name]===0)delete stock[name];
      }
    }
    e.lastBlockIncome=blockIncome;e.lastCrewIncome=crewIncome;e.blockTotal+=blockIncome;e.crewTotal+=crewIncome;e.crewUnits+=units;
    bank+=blockIncome+crewIncome;
    if(blockIncome)log('Block income: '+money(blockIncome)+' deposited to bank.','good');
    if(units)log('Crews sold '+units+' consigned game item'+(units===1?'':'s')+' · '+money(crewIncome)+' net deposited.','good');
  }
  function assignLegacyBlock(place){
    const e=empire();if(gameEnded||!cities.includes(place)||e.legacy<1||e.cityBlocks[place]>=BLOCK_CAP||window.marketStreetStory?.pending())return false;
    e.cityBlocks[place]++;e.legacy--;saveGame(false);showEmpire();return true;
  }
  function crewTransfer(name,source,all=false){
    const e=empire();if(gameEnded||!isPusher()||localBlocks()<1||!crewGoods().includes(name)||window.marketStreetStory?.pending())return false;
    const stock=e.stock[city];let src,dest;
    if(source==='carry'){src=inventory;dest=stock;}
    else if(source==='storage'){src=storage[city]||{};dest=stock;}
    else if(source==='return'){src=stock;dest=inventory;}
    else return false;
    let qty=all?(src[name]||0):Math.min(1,src[name]||0);
    if(source==='return')qty=Math.min(qty,Math.max(0,effectiveCarryLimit()-goodsCount(inventory)));
    if(!qty)return false;
    src[name]-=qty;if(!src[name])delete src[name];dest[name]=(dest[name]||0)+qty;
    log(source==='return'?'Crew returned '+qty+' '+name+'.':'Assigned '+qty+' '+name+' to the '+city+' crew.','info');
    saveGame(false);renderAll();showEmpire();return true;
  }
  function showEmpire(){
    if(gameEnded||window.marketStreetStory?.pending())return;
    const e=empire(),ready=isPusher(),local=e.cityBlocks[city],saved=e.legacy;
    showPanel('YOUR EMPIRE','', '<div class="empire-stats"><div><strong>'+blocksOwned+'</strong><span>Total blocks</span></div><div><strong>'+money(blocksOwned*BLOCK_DAILY)+'</strong><span>Fixed income/day</span></div><div><strong>'+money(e.blockTotal+e.crewTotal)+'</strong><span>Lifetime receipts</span></div></div><p>Fixed block income and net crew sales go to your bank once per game day. No real-money payments.</p><div id="empire-cities"></div><div id="empire-legacy"></div><div id="empire-crew"></div>', '<button class="btnGold" id="empire-buy-local">Buy local block · '+money(BLOCK_PRICE)+'</button><button onclick="closePanel();renderAll()">Back to Market</button>','Business & Crew Ledger');
    const box=document.querySelector('#empire-cities');
    function button(parent,label,fn,disabled=false){const b=document.createElement('button');b.type='button';b.textContent=label;b.disabled=disabled;b.onclick=fn;parent.append(b);return b;}
    for(const place of cities){
      const row=document.createElement('div');row.className='empire-city';const title=document.createElement('strong');title.textContent=place+' · '+e.cityBlocks[place]+'/'+BLOCK_CAP+' blocks';
      const detail=document.createElement('small');detail.textContent=money(e.cityBlocks[place]*BLOCK_DAILY)+' fixed/day · '+goodsCount(e.stock[place])+' items consigned';row.append(title,detail);
      if(saved>0&&e.cityBlocks[place]<BLOCK_CAP)button(row,'Assign existing block',()=>assignLegacyBlock(place));box.append(row);
    }
    const legacy=document.querySelector('#empire-legacy');if(saved){legacy.textContent=saved+' legacy blocks are still owned and earning. Choose their locations above; assigning costs nothing.';}
    const crew=document.querySelector('#empire-crew');const h=document.createElement('h3');h.textContent='CREW · '+city.toUpperCase();crew.append(h);
    const note=document.createElement('p');note.textContent=!ready?'Locked until the Pusher milestone (five blocks or $100,000).':local<1?'Buy or assign a block in this city to establish a crew.':'One consigned item sold per local block per day. A 10% game-cash commission is deducted; nothing is sold unless you assign it. Rare mixtapes remain yours.';crew.append(note);
    if(ready&&local>0){
      const stock=e.stock[city],storeHere=storage[city]||{};
      for(const name of crewGoods()){
        const carry=inventory[name]||0,stored=storeHere[name]||0,consigned=stock[name]||0;
        if(!carry&&!stored&&!consigned)continue;
        const row=document.createElement('div');row.className='empire-stock-row';const title=document.createElement('strong');title.textContent=name+' · Crew '+consigned+' · Carry '+carry+' · Storage '+stored;row.append(title);
        if(carry){button(row,'Assign 1 from carry',()=>crewTransfer(name,'carry'));if(carry>1)button(row,'Assign all carry',()=>crewTransfer(name,'carry',true));}
        if(stored){button(row,'Assign 1 from storage',()=>crewTransfer(name,'storage'));if(stored>1)button(row,'Assign all storage',()=>crewTransfer(name,'storage',true));}
        if(consigned){button(row,'Reclaim 1',()=>crewTransfer(name,'return'),goodsCount(inventory)>=effectiveCarryLimit());if(consigned>1)button(row,'Reclaim all',()=>crewTransfer(name,'return',true),goodsCount(inventory)>=effectiveCarryLimit());}
        crew.append(row);
      }
    }
    const buy=document.querySelector('#empire-buy-local');buy.disabled=local>=BLOCK_CAP||cash<BLOCK_PRICE;buy.onclick=()=>buyBlock();
  }
  buyBlock=function buyCityBlock(){
    if(gameEnded||window.marketStreetStory?.pending())return;
    const e=empire();if(localBlocks()>=BLOCK_CAP){showPanel('CITY FULL','','You own all '+BLOCK_CAP+' blocks in '+city+'. Your worldwide total is '+blocksOwned+'.','<button onclick="window.openEmpire()">Empire ledger</button><button onclick="closePanel()">Back</button>','Ownership');return;}
    if(cash<BLOCK_PRICE){log('A block costs '+money(BLOCK_PRICE)+'. Need more cash on hand.','bad');return;}
    clickSound();cash-=BLOCK_PRICE;e.cityBlocks[city]++;blocksOwned++;carryLimit+=5;heat+=8;winSound();
    showPanel('BLOCK BOUGHT','','You bought a piece of '+city+'.<br>'+city+': '+e.cityBlocks[city]+'/'+BLOCK_CAP+'<br>Worldwide: '+blocksOwned+' blocks.<br>Fixed daily income increased by '+money(BLOCK_DAILY)+'. Carry limit increased.','<button onclick="window.openEmpire()">Empire ledger</button><button onclick="closePanel();renderAll()">Continue</button>','Empire Move');
    log('Bought a block in '+city+'.','good');renderAll();
  };
  window.openEmpire=showEmpire;
  window.marketEmpireSnapshot=()=>JSON.parse(JSON.stringify(empire()));
  // Rare simulated macro shocks. These are scenarios, NOT real-time news
  // or forecasts. Source research explains directions; magnitudes are game balance.
  const worldScenarios=Object.freeze([
    {id:'chip-crisis',headline:'Taiwan chip output disrupted by a regional crisis',story:'A hypothetical interruption to chip production tightens component supply. Electronic goods face sudden upward price pressure.',duration:[9,17],effects:{'Electronics':.52,'Pagers':.26}},
    {id:'ocean-delays',headline:'Ocean freight crisis delays manufactured goods',story:'Rerouting and container shortages raise transport costs across consumer-goods markets.',duration:[8,16],effects:{'Sneakers':.24,'Electronics':.18,'Luxury Watches':.17,'Jewelry':.1}},
    {id:'tariff-shift',headline:'New import duties unsettle the market',story:'Higher import costs pass through to selected goods as buyers and suppliers adjust.',duration:[10,18],effects:{'Sneakers':.25,'Electronics':.21,'Pagers':.13,'Luxury Watches':.16}},
    {id:'demand-slump',headline:'Consumer confidence falls; luxury demand cools',story:'Households cut discretionary purchases. Sellers of fashion and premium goods face lower bids.',duration:[10,19],effects:{'Luxury Watches':-.34,'Jewelry':-.25,'Sneakers':-.27,'Electronics':-.16}},
    {id:'chip-surplus',headline:'Chip supply rebounds; electronics inventory builds',story:'Recovered component capacity meets softer orders, easing prices after shortages.',duration:[8,15],effects:{'Electronics':-.33,'Pagers':-.22}},
    {id:'gold-tight',headline:'Precious-metal supply tightens',story:'A squeeze in refined gold lifts jewelry input costs, pushing up some premium goods.',duration:[8,15],effects:{'Jewelry':.34,'Luxury Watches':.13}},
    {id:'footwear-halt',headline:'Footwear factories report a production stoppage',story:'A manufacturing interruption limits new sneaker deliveries. Local quotes move higher.',duration:[7,14],effects:{'Sneakers':.34}},
    {id:'home-tech-demand',headline:'Consumers shift spending toward home technology',story:'A demand surge in electronics collides with limited supply, while fashion demand cools.',duration:[8,16],effects:{'Electronics':.31,'Pagers':.12,'Sneakers':-.12}},
    {id:'stock-clearance',headline:'Retail inventory glut sparks a clearance wave',story:'Overstocked sellers clear their shelves, driving quotes downward.',duration:[7,14],effects:{'Sneakers':-.24,'Luxury Watches':-.23,'Electronics':-.17}}
  ]);
  const worldById=Object.fromEntries(worldScenarios.map(a=>[a.id,a]));
  const worldInt=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
  const mixWorld=(seed,salt)=>{let n=(seed^Math.imul(salt,2654435761))>>>0;n^=n>>>16;n=Math.imul(n,0x7feb352d);n^=n>>>15;return n>>>0};
  function worldRecord(v){
    if(!v||!Object.hasOwn(worldById,v.id)||!worldInt(v.start,1,100000000)||!worldInt(v.end,v.start+1,v.start+25)||!worldInt(v.severity,80,120))return null;
    return {id:v.id,start:v.start,end:v.end,severity:v.severity};
  }
  function worldNewsRecord(v){const r=worldRecord(v);return r&&['active','recovery'].includes(v.status)?{...r,status:v.status}:null}
  let worldState=null;
  function restoreWorld(v){
    if(v&&worldInt(v.seed,0,4294967295)&&worldInt(v.lastDay,1,day)&&worldInt(v.nextDay,v.lastDay+1,100000000)&&Array.isArray(v.history)){
      return {seed:v.seed,lastDay:v.lastDay,nextDay:v.nextDay,active:worldRecord(v.active),history:v.history.map(worldRecord).filter(Boolean).slice(-24)};
    }
    const seed=new Uint32Array(1);crypto.getRandomValues(seed);
    return {seed:seed[0],lastDay:day,nextDay:day+14+mixWorld(seed[0],day)%27,active:null,history:[]};
  }
  function world(){return worldState||(worldState=restoreWorld(null))}
  function currentWorldNews(){
    const w=world();if(w.active&&day<=w.active.end)return {...w.active,status:'active'};
    const last=w.history.at(-1);return last&&day-last.end<=15&&day>last.end?{...last,status:'recovery'}:null;
  }
  function describeWorldNews(n){
    const r=worldNewsRecord(n);if(!r)return null;const def=worldById[r.id];
    return {...r,headline:def.headline,explanation:def.story,items:Object.entries(def.effects).map(([name,shift])=>({name,direction:shift>0?'up':'down',illustrative:Math.round(shift*r.severity)}))};
  }
  function processWorldDay(){
    const w=world();if(day<=w.lastDay)return {active:w.active,started:false};w.lastDay=day;
    if(w.active&&day>w.active.end){log('WORLD DESK: '+worldById[w.active.id].headline+' — disruption easing. Prices begin to normalize.','info');w.active=null;}
    let started=false;
    if(!w.active&&day>=w.nextDay){
      const pool=worldScenarios.filter(e=>e.id!==w.history.at(-1)?.id),def=pool[mixWorld(w.seed,day)%pool.length];
      const duration=def.duration[0]+mixWorld(w.seed,day+19)%(def.duration[1]-def.duration[0]+1);
      const event={id:def.id,start:day,end:day+duration-1,severity:80+mixWorld(w.seed,day+71)%41};
      w.active=event;w.history.push(event);w.history=w.history.slice(-24);
      w.nextDay=event.end+60+mixWorld(w.seed,day+131)%81;started=true;
      log('SIMULATED BREAKING NEWS: '+def.headline+'. Read World News for affected goods.','warn');
    }
    // The interval is defined by the saved event; opening a newspaper cannot reroll it.
    return {active:w.active,started};
  }
  function shockEffect(active,place,item){
    if(!active||day>active.end)return 0;
    const def=worldById[active.id],effect=def?.effects[item]||0;
    const regional={'New York':1.01,'Chicago':.95,'Miami':.98,'Los Angeles':1.07,'Atlanta':.94}[place]||1;
    const taper=Math.min(1,(active.end-day+1)/4);
    return effect*(active.severity/100)*regional*taper;
  }
  function showWorldDesk(){
    if(gameEnded||window.marketStreetStory?.pending())return;
    const w=world(),news=describeWorldNews(currentWorldNews());
    showPanel('WORLD NEWS','', '<div id="world-news-current"></div><div id="world-news-history"></div>','<button onclick="window.showPriceHub()">City Price Board</button><button onclick="closePanel();renderAll()">Back to Market</button>','Global Market Shock · Simulation');
    const latest=document.querySelector('#world-news-current'),old=document.querySelector('#world-news-history');
    function paragraph(parent,value,tag='p'){const p=document.createElement(tag);p.textContent=value;parent.append(p)}
    if(news){paragraph(latest,(news.status==='active'?'ACTIVE MARKET SHOCK · ':'RECOVERY · ')+news.headline,'h3');paragraph(latest,news.explanation);
      paragraph(latest,'Day '+news.start+' to '+news.end+' · Price pressure:');
      for(const item of news.items){const state=marketLedger[city]?.[item.name];const actual=state?analyticsFromHistory(state.history).dayPct:0;paragraph(latest,item.name+' · '+(item.direction==='up'?'↑ Upward':'↓ Downward')+' · '+city+' today '+signedPercent(actual));}
    }else paragraph(latest,'No active global disruption. Regular market trading continues.','h3');
    if(w.history.length){paragraph(old,'RECENT WORLD EVENTS','h3');for(const e of w.history.slice(-8).reverse())paragraph(old,'Day '+e.start+'–'+e.end+' · '+worldById[e.id].headline);}
    const notes=document.createElement('details');const noteTitle=document.createElement('summary');noteTitle.textContent='Research notes';notes.append(noteTitle);paragraph(notes,'Market Run scenarios draw on semiconductor production (SIA), shipping disruption (UNCTAD), tariffs (USITC), and manufactured-goods supply and demand (Federal Reserve / BEA).');old.append(notes);
  }
  window.marketWorldReport=describeWorldNews;
  window.marketWorldSnapshot=()=>JSON.parse(JSON.stringify(world()));
  window.openWorldDesk=showWorldDesk;
  const clearRunWithComic = clearSavedGame;
  clearSavedGame = function () { streetRumor=null;lots={};lastSale=null;storyState=null;activeMini=null;activeRedemption=null;empireState=null;worldState=null; if(typeof travelInProgress!=='undefined')travelInProgress=null; lastDiceWeek = 0; dicePoint = 0; comicUnlocked = 0; comicLastUnlockDay = -99; return clearRunWithComic(); };

  const MARKET_MAN_ASSET = "market_man.png";
  let lastMarketManDay = -99;
  let nextMarketManDay = day + rand(6, 10);
  let marketManPendingTip = null;
  let marketManRouteLock = null;
  let marketManDealOffer = null;

  function marketAnchor(cityName, itemName) {
    const entry = catalog.find((item) => item.name === itemName);
    const bias = cityBias[cityName]?.[itemName] || 1;
    return Math.max(25, Math.round((entry?.base || 100) * bias));
  }

  function createMarketState(cityName, entry) {
    const anchor = marketAnchor(cityName, entry.name);
    const history = [];
    let price = anchor * (0.95 + Math.random() * 0.1);
    let momentum = (Math.random() - 0.5) * (0.008 + entry.baseRisk * 0.004);

    for (let index = 0; index < 10; index += 1) {
      const noise = (Math.random() - 0.5) * (0.012 + entry.baseRisk * 0.004);
      price = Math.max(25, price * (1 + momentum + noise));
      history.push(Math.round(price));
      momentum = momentum * 0.72 + (Math.random() - 0.5) * 0.008;
    }

    return {
      price: history[history.length - 1],
      last: history[history.length - 2],
      history,
      momentum,
    };
  }

  function normalizeState(cityName, entry, input) {
    const fresh = createMarketState(cityName, entry);
    if (!input || typeof input !== "object") return fresh;

    const history = Array.isArray(input.history)
      ? input.history
          .map((value) => Math.max(25, Math.round(Number(value) || 0)))
          .filter(Boolean)
          .slice(-10)
      : [];

    while (history.length < 4) history.unshift(fresh.history[history.length] || fresh.price);

    const price = Math.max(
      25,
      Math.round(Number(input.price) || history[history.length - 1] || fresh.price),
    );
    history[history.length - 1] = price;

    return {
      price,
      last: Math.max(
        25,
        Math.round(Number(input.last) || history[history.length - 2] || price),
      ),
      history,
      momentum: clampValue(Number(input.momentum) || 0, -0.12, 0.12),
    };
  }

  function hydrateLedger(input) {
    const ledger = {};
    cities.forEach((cityName) => {
      ledger[cityName] = {};
      catalog.forEach((entry) => {
        ledger[cityName][entry.name] = normalizeState(
          cityName,
          entry,
          input?.[cityName]?.[entry.name],
        );
      });
    });
    return ledger;
  }

  let marketLedger = hydrateLedger(null);

  function analyticsFromHistory(history) {
    const values = history.map(Number).filter(Number.isFinite);
    if (values.length < 2) {
      return {
        risk: 1,
        label: "Stable",
        className: "flat",
        direction: 0,
        periodPct: 0,
        dayPct: 0,
        low: values[0] || 0,
        high: values[0] || 0,
      };
    }

    const returns = [];
    for (let index = 1; index < values.length; index += 1) {
      const previous = Math.max(1, values[index - 1]);
      returns.push(((values[index] - previous) / previous) * 100);
    }

    const recentValues = values.slice(-4);
    const recentReturns = [];
    for (let index = 1; index < recentValues.length; index += 1) {
      const previous = Math.max(1, recentValues[index - 1]);
      recentReturns.push(((recentValues[index] - previous) / previous) * 100);
    }

    const low = Math.min(...values);
    const high = Math.max(...values);
    const rangePct = ((high - low) / Math.max(1, average(values))) * 100;
    const averageSwing = average(returns.map((value) => Math.abs(value)));
    const risk = clampValue(Math.round(1 + averageSwing / 2.6 + rangePct / 17), 1, 5);
    const periodPct =
      ((values[values.length - 1] - recentValues[0]) / Math.max(1, recentValues[0])) * 100;
    const dayPct = returns[returns.length - 1] || 0;
    const upSteps = recentReturns.filter((value) => value > 0.45).length;
    const downSteps = recentReturns.filter((value) => value < -0.45).length;
    const flatSteps = recentReturns.length - upSteps - downSteps;

    if (upSteps === recentReturns.length && periodPct >= 9) {
      return { risk, label: "Surging", className: "up", direction: 2, periodPct, dayPct, low, high };
    }
    if (upSteps >= 2 && downSteps === 0 && periodPct >= 2) {
      return { risk, label: "Rising", className: "up", direction: 1, periodPct, dayPct, low, high };
    }
    if (downSteps === recentReturns.length && periodPct <= -9) {
      return { risk, label: "Crash", className: "down", direction: -2, periodPct, dayPct, low, high };
    }
    if (downSteps >= 2 && upSteps === 0 && periodPct <= -2) {
      return { risk, label: "Falling", className: "down", direction: -1, periodPct, dayPct, low, high };
    }
    if (risk >= 4) {
      return { risk, label: "Volatile", className: "down", direction: 0, periodPct, dayPct, low, high };
    }
    if (risk === 3 || (upSteps > 0 && downSteps > 0)) {
      return { risk, label: "Choppy", className: "flat", direction: 0, periodPct, dayPct, low, high };
    }
    if (flatSteps >= 2 || Math.abs(periodPct) < 2) {
      return { risk, label: "Stable", className: "flat", direction: 0, periodPct, dayPct, low, high };
    }
    return { risk, label: "Mixed", className: "flat", direction: 0, periodPct, dayPct, low, high };
  }

  function currentState(itemName) {
    return marketLedger[city]?.[itemName];
  }

  function syncCurrentMarket() {
    items.forEach((item) => {
      const state = currentState(item.name);
      if (!state) return;
      const analytics = analyticsFromHistory(state.history);
      item.price = state.price;
      item.last = state.last;
      item.history = state.history;
      item.trend = analytics.direction;
      item.risk = analytics.risk;
    });
  }

  function advanceAllMarkets() {
    const macro=processWorldDay();
    cities.forEach((cityName) => {
      catalog.forEach((entry) => {
        const state = marketLedger[cityName][entry.name];
        const influence=shockEffect(macro.active,cityName,entry.name);
        const anchor = marketAnchor(cityName, entry.name)*(1+influence);
        const baseNoise = 0.012 + entry.baseRisk * 0.0065;
        const meanReversion = ((anchor - state.price) / Math.max(1, anchor)) * 0.045;
        const momentumNoise = (Math.random() - 0.5) * (0.008 + entry.baseRisk * 0.004);

        state.momentum = clampValue(state.momentum * 0.68 + momentumNoise, -0.09, 0.09);

        let shock = 0;
        const shockChance = 0.012 + entry.baseRisk * 0.007;
        if (Math.random() < shockChance) {
          shock = (Math.random() < 0.5 ? -1 : 1) * (0.035 + Math.random() * entry.baseRisk * 0.021);
        }

        const noise = (Math.random() - 0.5) * baseNoise;
        const move = clampValue(state.momentum + meanReversion + noise + shock, -0.24, 0.24);

        state.last = state.price;
        const openingShock=macro.started?influence:0;
        state.price = Math.max(25, Math.round(state.price * (1 + move) * (1+openingShock)));
        state.history.push(state.price);
        if (state.history.length > 10) state.history.shift();
      });
    });
    applyMarketManMarketEffects();
    syncCurrentMarket();
  }

  function signedPercent(value) {
    if (Math.abs(value) < 0.05) return "0.0%";
    return `${value > 0 ? "+" : ""}${value.toFixed(1)}%`;
  }

  function priceTrace(item,mini=false){
    const values=item.history.slice(-10).map(Number).filter(Number.isFinite);
    if(!values.length)values.push(item.price);
    if(values.length===1)values.unshift(values[0]);
    const width=mini?90:320,height=mini?24:58;
    const low=Math.min(...values),high=Math.max(...values);
    const span=Math.max(high-low,item.price*.025,1),mid=(high+low)/2;
    const y=v=>+(height/2-(v-mid)*(height-8)/span).toFixed(2);
    const pts=values.map((v,i)=>(4+i*(width-8)/(values.length-1)).toFixed(2)+','+y(v)).join(' ');
    const delta=values.at(-1)-values[0],pct=100*delta/Math.max(1,values[0]);
    const tone=delta>0?'rise':delta<0?'fall':'level';
    const lines=mini?'':[.25,.5,.75].map(f=>`<path d="M0 ${height*f}H${width} M${width*f} 0V${height}" stroke="#fff" opacity=".09"/>`).join('');
    const graph=`<svg class="tape-line" viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" role="img" aria-label="${item.name} recent prices from ${money(values[0])} to ${money(values.at(-1))}, ${signedPercent(pct)}">
      ${lines}<polygon points="4,${height} ${pts} ${width-4},${height}" fill="currentColor" opacity=".13"/>
      <line x1="0" y1="${y(values[0])}" x2="${width}" y2="${y(values[0])}" stroke="currentColor" opacity=".45" stroke-dasharray="3 4"/>
      <polyline points="${pts}" fill="none" stroke="currentColor" stroke-width="${mini?1.7:2.4}" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>
      <circle cx="${width-4}" cy="${y(values.at(-1))}" r="${mini?2.5:3.5}" fill="currentColor"/></svg>`;
    if(mini)return `<span class="mini-tape ${tone}">${graph}<span>${signedPercent(pct)}</span></span>`;
    return `<div class="price-tape ${tone}"><div><b>${item.history.slice(-10).length} quotes · ${signedPercent(pct)}</b><span>Low ${money(low)} · High ${money(high)}</span></div>${graph}</div>`;
  }

  // Estimate from local price history only. Never advance game time or sample the next roll.
  function marketOutlook(item,stats){
    const prices=item.history.slice(-6);
    const moves=prices.slice(1).map((price,i)=>price/Math.max(1,prices[i])-1);
    const weights=moves.map((_,i)=>i+1);
    const drift=moves.reduce((sum,v,i)=>sum+v*weights[i],0)/Math.max(1,weights.reduce((a,b)=>a+b,0));
    const swing=Math.sqrt(average(moves.map(v=>(v-drift)**2)));
    const base=catalog.find(entry=>entry.name===item.name)?.baseRisk||1;
    const band=Math.max(.01+.005*base,swing*1.35);
    const center=item.price*(1+clampValue(drift*(beta.projection?1.95:.65),-.16,.16));
    const low=Math.max(25,Math.floor(center-item.price*band));
    const high=Math.max(low+1,Math.ceil(center+item.price*band));
    return `${priceTrace(item)}<div class="market-outlook"><strong class="${stats.className}">${stats.label}</strong><span>${beta.projection?"3-day outlook":"Tomorrow est."} <b>${money(low)}–${money(high)}</b></span></div>`;
  }
  function riskTicks(risk) {
    return `<span class="riskTicks" aria-hidden="true">${Array.from(
      { length: 5 },
      (_, index) => `<i class="${index < risk ? "on" : ""}"></i>`,
    ).join("")}</span>`;
  }

  trendLabel = function rebuiltTrendLabel(item) {
    const analytics = analyticsFromHistory(item.history);
    return `<span class="${analytics.className}">${analytics.label}</span>`;
  };

  spark = function rebuiltSpark(item) {
    const values = item.history.map(Number);
    const analytics = analyticsFromHistory(values);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const range = Math.max(1, max - min);
    const width = 320;
    const height = 76;
    const padX = 8;
    const padY = 8;
    const plotWidth = width - padX * 2;
    const plotHeight = height - padY * 2;
    const points = values.map((value, index) => {
      const x = padX + index * (plotWidth / Math.max(1, values.length - 1));
      const y = padY + plotHeight - ((value - min) / range) * plotHeight;
      return { x, y, value };
    });
    const color =
      analytics.className === "up"
        ? "#78e39a"
        : analytics.className === "down"
          ? "#ff7474"
          : "#d4af37";
    const recent = values.slice(-4).map((value) => money(value)).join(" → ");
    const dayClass = analytics.dayPct > 0.05 ? "up" : analytics.dayPct < -0.05 ? "down" : "flat";

    return `
      <div class="chartBlock">
        <div class="chartMeta"><span>10-day tape</span><span>Low ${money(min)} · High ${money(max)}</span></div>
        <svg class="spark" viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" role="img" aria-label="${item.name} recent price chart">
          <title>${item.name}: ${values.map((value) => money(value)).join(", ")}</title>
          <line x1="${padX}" y1="18" x2="${width - padX}" y2="18" stroke="rgba(212,175,55,.11)" />
          <line x1="${padX}" y1="38" x2="${width - padX}" y2="38" stroke="rgba(212,175,55,.11)" />
          <line x1="${padX}" y1="58" x2="${width - padX}" y2="58" stroke="rgba(212,175,55,.11)" />
          <polyline points="${points.map((point) => `${point.x},${point.y}`).join(" ")}" fill="none" stroke="${color}" stroke-width="3" vector-effect="non-scaling-stroke" stroke-linecap="round" stroke-linejoin="round" />
          ${points
            .map(
              (point, index) =>
                `<circle cx="${point.x}" cy="${point.y}" r="${index === points.length - 1 ? 3.8 : 2.2}" fill="${color}"><title>${money(point.value)}</title></circle>`,
            )
            .join("")}
        </svg>
        <div class="chartFooter"><span>Oldest → newest</span><span class="dayChange ${dayClass}">Today ${signedPercent(analytics.dayPct)}</span></div>
        <div class="recentPrices"><b>Last four:</b> ${recent}</div>
      </div>`;
  };

  let marketFilter='all',compactMarket=true,marketPage=0;
  let quick=true;
  let group=0, picked=0;
  const groups=[[0,1,2,3,4,5,6],[18,19,20,21,22,24],[7,8,9,10,11,12],[13,14,15,16,17,23]];
  const cabItems=()=>items.flatMap((it,i)=>it.fictionalContraband&&it.name!=='Firearm Tokens'?[i]:[]);
  const picture=i=>`<span class="trade-art" aria-hidden="true" style="background-position:${i%5*25}% ${Math.floor(i/5)*25}%"></span>`;
  const marketPageSize=3;
  function cabFeedback(msg){
    const hint=document.querySelector('#market .trade-hint');
    if(hint)hint.textContent=msg;
  }
  function cabTrade(buy){
    const item=items[picked],qty=inventory[item.name]||0;
    if(gameEnded||document.querySelector('.overlay'))return;
    if(!buy&&!qty)return cabFeedback('You have no '+item.name+' to sell.');
    if(buy&&cash<item.price)return cabFeedback('You need '+money(item.price-cash)+' more.');
    if(buy&&goodsCount(inventory)>=effectiveCarryLimit())return cabFeedback('Bag full. Sell or store something first.');
    if(buy)buyItem(picked);else sellItem(picked);
    cabFeedback((buy?'Bought ':'Sold ')+item.name+' · Cash '+money(cash));
  }
  // Keep the live controls mounted across trades, including a second tap.
  function updateRide(head,market,item,qty,stats){
    head.querySelector('span').textContent=money(cash)+' cash';
    const chooser=market.querySelector('#cab-market');
    for(const option of chooser.options){
      const it=items[Number(option.value)];
      option.textContent=it.name+' · '+money(it.price)+' · Owned '+(inventory[it.name]||0);
    }
    chooser.value=String(picked);
    market.querySelector('.trade-read').innerHTML=positionLine(item);
    market.querySelector('#market-bulk').innerHTML=bulkRow(item);
    const info=market.querySelectorAll('.trade-line small');
    info[0].textContent='Owned: '+qty+' · Risk '+stats.risk+'/5';
    const count=goodsCount(inventory),limit=effectiveCarryLimit();
    market.querySelector('#quick-buy').classList.toggle('unavailable',cash<item.price||count>=limit);
    market.querySelector('#quick-sell').classList.toggle('unavailable',qty===0);
    cabFeedback(count>=limit?'Bag full · sell or store items':cash<item.price?'Not enough cash':'Carrying '+count+' / '+limit);
  }
  function revealCabTrade(){
    const ticket=document.querySelector('#market .trade-ticket');
    if(ticket)ticket.scrollIntoView?.({block:'nearest',behavior:'instant'});
  }
  function streetRead(it,riding){
    const history=it.history.slice(-10,-1);
    const prior=history.length?Math.round(average(history)):it.price;
    if(riding||streetRumor?.day===day&&streetRumor.itemName===it.name){
      return `<div class="quote-check">Recent average ${money(prior)} · Now ${money(it.price)}</div>`;
    }
    if(!it.fictionalContraband&&inventory[it.name]){
      const best=cities.reduce((a,b)=>marketLedger[b][it.name].price>marketLedger[a][it.name].price?b:a,city);
      if(best!==city)return `<div class="quote-check">${best} pays ${money(marketLedger[best][it.name].price)} today. Flights take a day.</div>`;
    }
    return '';
  }
  function quickBoard(head,market){
    if(cabTip&&(cabTip.day!==day||cabTip.city!==city))cabTip=null;
    const owned=items.flatMap((it,i)=>inventory[it.name]?[i]:[]);
    const riding=cabTip&&!cabTip.hidden&&selectedGameView!=='game-inventory';
    const list=riding?cabItems():groups[group]||owned;
    if(!list.includes(picked))picked=list[0]??-1;
    const active=document.activeElement;
    const focusID=active?.closest('#marketWrap')?active.id:'';
    const item=items[picked];
    const qty=item?inventory[item.name]||0:0;
    const stats=item&&analyticsFromHistory(item.history);
    const news=describeWorldNews(currentWorldNews());
    const activeRide=market.querySelector('.cab-tip');
    const rideKey=riding?JSON.stringify([city,day,picked,item.price,item.history,cabTip.index,cabTip.high]):'';
    if(riding&&activeRide?.dataset.ride===rideKey){
      updateRide(head,market,item,qty,stats);
      return;
    }
    head.innerHTML=riding?`<strong>Drug Market</strong><span>${money(cash)} cash</span>`:`<strong>Black Market</strong><button id="to-pages">Page view</button>`;
    if(!riding)head.querySelector('button').onclick=()=>{quick=false;marketFilter='all';marketPage=Math.max(0,Math.floor(picked/3));renderMarket();document.querySelector('#to-quick').focus({preventScroll:true})};
    market.innerHTML=`<div class="trade-groups" aria-label="Item groups" role="group">${['Goods','Gear','Tokens 1','Tokens 2','Owned'].map((title,i)=>`<button id="group-${i}" aria-pressed="${group===i}">${title}</button>`).join('')}</div>
      <div class="trade-grid">${list.map(i=>`<button id="pick-${i}" aria-pressed="${i===picked}">${picture(i)}<span>${items[i].name}</span><b>${money(items[i].price)}</b>${priceTrace(items[i],true)}</button>`).join('')}</div>
      ${item?`<section class="trade-ticket">
        <div class="trade-line" aria-live="polite"><button id="inspect-item" aria-label="Enlarge ${item.name} picture">${picture(picked)}</button><div><strong>${item.name}</strong><small>Owned: ${qty} · Risk ${stats.risk}/5</small></div><div><strong>${money(item.price)}</strong><small>${signedPercent(stats.dayPct)} today</small></div></div>
        ${streetRead(item,riding)}
        ${marketOutlook(item,stats)}
        <div class="trade-read" aria-live="polite">${positionLine(item)}<span>${tradeCue(item)}</span></div>
        <div class="trade-pair"><button class="btnGold" id="quick-buy" ${cash<item.price||goodsCount(inventory)>=effectiveCarryLimit()?'disabled':''}>Buy 1</button><button id="quick-sell" ${qty?'':'disabled'}>Sell 1</button></div>
        <div id="market-bulk">${bulkRow(item)}</div>
        <div class="trade-hint">${goodsCount(inventory)>=effectiveCarryLimit()?'Bag full · sell or store items':cash<item.price?'Not enough cash':'Carrying '+goodsCount(inventory)+' / '+effectiveCarryLimit()}</div>
        <details><summary>Daily prices</summary><div class="daily-quotes">${item.history.slice(-10).map(v=>money(v)).join(" → ")}</div></details>
      </section>`:'<p class="market-empty">Nothing owned yet. Tap Goods to find your first trade.</p>'}
      ${news?'<button class="world-market-alert" id="quick-news"></button>':''}`;
    if(!riding&&item){
      market.querySelector('.trade-hint').remove();
      const grid=market.querySelector('.trade-grid');
      grid.before(market.querySelector('.trade-ticket'));
    }
    if(riding){
      market.querySelector('.trade-groups').remove();
      const tip=document.createElement('aside');
      tip.className='cab-tip';tip.dataset.ride=rideKey;
      tip.setAttribute('aria-label','Cab ride in '+city);
      tip.innerHTML=`<figure class="cab-frame">
          <img src="cab-ride.webp" alt="From the back seat, the cabbie watches you in the rearview mirror as the sun sets over traffic.">
          <figcaption>${city} · Day ${day}</figcaption><span>$5 paid</span>
        </figure>
        <blockquote><b>Driver</b> “${cabLine()}”</blockquote>
        <div><button id="cab-pick">Driver’s pick</button><button id="cab-storage">Storage</button><button id="cab-dismiss">Exit cab</button></div>`;
      market.prepend(tip);
      const chooser=document.createElement('select');
      chooser.id='cab-market';chooser.setAttribute('aria-label','Choose a drug market item');
      for(const i of list){
        const it=items[i];
        chooser.add(new Option(it.name+' · '+money(it.price)+' · Owned '+(inventory[it.name]||0),String(i),false,i===picked));
      }
      chooser.onchange=()=>{picked=Number(chooser.value);renderMarket();revealCabTrade()};
      const label=document.createElement('label');label.className='cab-market-label';
      label.textContent='Drug Market';label.append(chooser);
      market.querySelector('.trade-ticket').prepend(label);
      tip.querySelector('figcaption').textContent=city+' · Day '+day;
      tip.querySelector('#cab-pick').onclick=()=>{
        chooseCabItem();renderMarket();
        const pick=items[picked];
        cabFeedback('Driver’s pick · '+pick.name+' · '+money(pick.price));
        const chart=document.querySelector('#market .trade-ticket details');
        chart.open=true;revealCabTrade();
      };
      tip.querySelector('#cab-storage').onclick=()=>openStorage(true);
      tip.querySelector('#cab-dismiss').onclick=()=>{cabTip.hidden=true;renderMarket();jumpToGamePart('marketWrap');saveGame(false)};
    }

    if(news){const alert=market.querySelector('#quick-news');alert.textContent=news.headline;alert.onclick=showWorldDesk}
    const focus=id=>document.getElementById(id)?.focus({preventScroll:true});
    market.querySelectorAll('.trade-groups button').forEach((b,i)=>b.onclick=()=>{group=i;renderMarket();focus(b.id)});
    for(const i of list)document.getElementById('pick-'+i).onclick=()=>{picked=i;renderMarket();if(!riding)focus('pick-'+i);revealCabTrade()};
    if(item){
      document.getElementById('inspect-item').onclick=()=>{
        const modal=document.createElement('dialog');
        modal.className='product-view';
        modal.setAttribute('aria-label',item.name);
        modal.innerHTML=`<strong>${item.name}</strong>${picture(picked)}<button type="button">Back to market</button>`;
        document.body.append(modal);
        modal.querySelector('button').onclick=()=>modal.close();
        modal.onclose=()=>modal.remove();
        modal.showModal();
      };
      document.getElementById('quick-buy').onclick=()=>buyItem(picked);
      document.getElementById('quick-sell').onclick=()=>{if(group===4&&qty===1){group=groups.findIndex(g=>g.includes(picked))}sellItem(picked)};
    }
    if(riding){
      const hint=market.querySelector('.trade-hint');
      hint.setAttribute('role','status');
      for(const b of market.querySelectorAll('button'))b.type='button';
      for(const op of ['buy','sell']){
        const button=market.querySelector('#quick-'+op);
        button.disabled=false;
        button.onclick=()=>cabTrade(op==='buy');
      }
      updateRide(head,market,item,qty,stats);
    }
    if(item){
      market.querySelector('#market-bulk').onclick=e=>{
        const btn=e.target.closest('button[data-bulk]');
        if(!btn||btn.disabled)return;
        if(btn.dataset.bulk==='buy')buyItem(picked,5);
        else {
          if(group===4)group=groups.findIndex(g=>g.includes(picked));
          sellItem(picked,inventory[item.name]||0);
        }
        if(riding)cabFeedback(tradeCue(item));
      };
    }
    if(focusID)focus(focusID);
  }
  let selectedGameView='marketWrap';
  function jumpToGamePart(id){
    const wasInventory=selectedGameView==='game-inventory';
    const inventoryView=id==='game-inventory';
    selectedGameView=id;
    const board=document.getElementById('marketWrap');
    const drawer=document.getElementById('game-inventory');
    const holdings=document.getElementById('inventoryBox')?.closest('.miniPanel');
    if(board&&drawer&&holdings){
      board.classList.toggle('with-inventory',inventoryView);
      if(inventoryView&&!wasInventory){
        board.before(holdings);
        holdings.classList.add('holdings');
        quick=true;if(picked<0){group=0;picked=0;}
        renderMarket();
      }else if(!inventoryView&&wasInventory){
        holdings.classList.remove('holdings');
        drawer.prepend(holdings);
        if(cabTip&&!cabTip.hidden){chooseCabItem();renderMarket()}
      }
    }
    const views=['marketWrap','game-actions','game-inventory'];
    for(const name of views){const target=document.getElementById(name);if(target)target.hidden=id!==name&&!(inventoryView&&name==='marketWrap');}
    const intelBox=document.getElementById('intel');if(intelBox)intelBox.hidden=id!=='marketWrap'||!!document.querySelector('.cab-tip');
    document.querySelectorAll('.game-jump-nav button[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===id)));
    document.querySelector('.gameBar')?.scrollIntoView?.({behavior:'instant',block:'start'});
  }
  window.marketJump=jumpToGamePart;
  function marketMatches(item){
    return marketFilter==='all'||marketFilter==='owned'&&(inventory[item.name]||0)>0||marketFilter==='goods'&&!item.fictionalContraband||marketFilter==='tokens'&&item.fictionalContraband;
  }
  function drawMarketPager(host,matched){
    const total=Math.max(1,Math.ceil(matched.length/marketPageSize));
    host.innerHTML='<button type="button" data-market-prev>◀ Prev</button><span class="market-page-info" aria-live="polite">Page '+(marketPage+1)+' / '+total+'</span><button type="button" data-market-next>Next ▶</button>';
    const prev=host.querySelector('[data-market-prev]'),next=host.querySelector('[data-market-next]');
    prev.disabled=marketPage===0;next.disabled=marketPage>=total-1;
    prev.onclick=()=>{if(marketPage>0){marketPage--;renderMarket();}};
    next.onclick=()=>{if(marketPage<total-1){marketPage++;renderMarket();}};
  }
  renderMarket = function rebuiltRenderMarket() {
    syncCurrentMarket();
    const matched=items.filter(marketMatches);marketPage=Math.min(marketPage,Math.max(0,Math.ceil(matched.length/marketPageSize)-1));
    const marketHead = document.querySelector(".marketHead");
    const marketElement = document.getElementById("market");

    const wrap=document.getElementById('marketWrap');
    wrap?.classList.toggle('quick-mode',quick);
    const intel=document.getElementById('intel');
    if(intel)intel.hidden=selectedGameView!=='marketWrap'||!!(quick&&cabTip&&!cabTip.hidden&&cabTip.day===day&&cabTip.city===city);
    if(intel){
      const rumor=streetRumor;
      if(rumor&&intel.textContent.startsWith('WORD ON THE STREET')){
        if(rumor.day!==day||rumor.city!==city)intel.textContent='Yesterday’s tip is old news. Check today’s prices.';
        else{
          const index=items.findIndex(it=>it.name===rumor.itemName);
          const check=document.createElement('button');
          check.type='button';check.id='check-rumor';check.textContent='Check price';
          check.onclick=()=>{
            quick=true;picked=index;group=groups.findIndex(g=>g.includes(index));
            renderMarket();revealCabTrade();
          };
          intel.textContent=formatStreetRumor(rumor);
          intel.append(check);
        }
      }
      if(/^(No fresh intel|Yesterday’s tip|Buy low|The block’s hot|Stay to cool|Flying adds)/.test(intel.textContent)){
        intel.textContent=day===1?'Buy low. Sell high. Own your first block.':heat>=hideoutThreshold?'The block’s hot. Hide out for a day to lose 25 heat.':'Flying adds heat. Stay here and prices still move.';
      }
    }
    if(quick&&marketHead&&marketElement){quickBoard(marketHead,marketElement);return}
    if (marketHead) {
      marketHead.innerHTML = `
        <div class="marketHeadTitle">
          <strong>Black Market</strong>
          <small>Risk = price swings, not heat</small>
        </div>
        <div class="marketHeadActions">
          <span class="cityChip">${city}</span>
          <button id="to-quick" class="hubButton">Picture view</button>
        </div>
        <div class="market-tools"><label for="market-filter">Show</label><select id="market-filter" aria-label="Filter market items"><option value="all">All items</option><option value="owned">My inventory</option><option value="goods">Merchandise</option><option value="tokens">Street tokens</option></select><button type="button" id="market-compact" aria-pressed="${compactMarket}">${compactMarket?'Show charts':'Hide charts'}</button></div>
        <div class="market-page-tools"><label for="market-find">Find item</label><select id="market-find" aria-label="Jump to a market item"><option value="">Choose an item</option></select><div class="market-pager" id="market-pager-top"></div></div>
        <details class="market-guide"><summary>How to read the market</summary><p>Price is today's quote. The chart moves from oldest to newest. Low and high show the past 10 game days. Risk 1–5 measures price swings. Buy adds one item; Sell removes one you own. Changing days changes game prices.</p></details>`;
      marketHead.querySelector('#to-quick').onclick=()=>{
        picked=items.indexOf(matched[marketPage*marketPageSize]||items[0]);
        group=groups.findIndex(g=>g.includes(picked));quick=true;renderMarket();
        document.getElementById('to-pages').focus({preventScroll:true});
      };
      const filter=marketHead.querySelector('#market-filter');filter.value=marketFilter;filter.onchange=()=>{marketFilter=filter.value;marketPage=0;renderMarket()};
      marketHead.querySelector('#market-compact').onclick=()=>{compactMarket=!compactMarket;renderMarket()};
      const find=marketHead.querySelector('#market-find');for(const [i,item] of matched.entries()){const option=document.createElement('option');option.value=i;option.textContent=item.name==='Cannabis'?'Cannabis / Weed':item.name;find.append(option)}
      find.onchange=()=>{if(find.value!==''){marketPage=Math.floor(Number(find.value)/marketPageSize);renderMarket();}};
      drawMarketPager(marketHead.querySelector('#market-pager-top'),matched);
      const news=describeWorldNews(currentWorldNews());marketHead.classList.toggle("world-active",!!news);
      if(news){const notice=document.createElement('button');notice.className='world-market-alert';notice.type='button';notice.textContent=(news.status==='active'?'SIMULATED WORLD NEWS · ':'RECOVERY · ')+news.headline;notice.onclick=showWorldDesk;marketHead.append(notice);}
    }

    if (!marketElement) return;
    marketElement.innerHTML = items
      .map((item, index) => {
        if(!marketMatches(item))return '';
        const shown=Math.floor(matched.indexOf(item)/marketPageSize)===marketPage;
        const analytics = analyticsFromHistory(item.history);
        const changeClass =
          analytics.dayPct > 0.05 ? "up" : analytics.dayPct < -0.05 ? "down" : "flat";
        return `
          <article class="itemCard" ${shown?'':'hidden'}>
            <div class="itemTop">
              <div>
                <div class="itemName">${picture(index)}${item.name==="Cannabis"?"Cannabis / Weed":item.name}</div>${item.fictionalContraband?'<small class="fictional-item-label">Street token</small>':''}
                <div class="metaRow">
                  <span class="riskBadge risk-${analytics.risk}" title="Risk is calculated from recent price swings">Risk ${analytics.risk}/5 ${riskTicks(analytics.risk)}</span>
                </div>
              </div>
              <div>
                <div class="price">${money(item.price)}</div><small class="market-owned">Owned: ${inventory[item.name]||0}</small>
                <div class="dayChange ${changeClass}">${signedPercent(analytics.dayPct)} today</div>
              </div>
            </div>
            ${marketOutlook(item,analytics)}
            ${compactMarket?'<details class="individual-chart"><summary>Price chart</summary>'+spark(item)+'</details>':spark(item)}
            <div class="buttons">
              <button class="btnGold" onclick="buyItem(${index})" aria-label="Buy one ${item.name}">Buy</button>
              <button onclick="sellItem(${index})" aria-label="Sell one ${item.name}">Sell</button>
            </div>
          </article>`;
      })
      .join("");
    if(!marketElement.innerHTML.trim())marketElement.innerHTML='<p class="market-empty">Nothing in your inventory yet. Choose All items to see the market.</p>';

    const wrapper = document.getElementById("marketWrap");
    if (wrapper) {
      let footer=wrapper.querySelector('#market-pager-bottom');if(!footer){footer=document.createElement('div');footer.id='market-pager-bottom';footer.className='market-pager market-pager-bottom';wrapper.append(footer);}drawMarketPager(footer,matched);
      footer.querySelectorAll('button').forEach(b=>{const handler=b.onclick;b.onclick=()=>{handler();document.getElementById('marketWrap')?.scrollIntoView?.({block:'start',behavior:'instant'});};});
      wrapper.classList.add("marketPulse");
      setTimeout(() => wrapper.classList.remove("marketPulse"), 320);
    }
  };

  function conditionLabel() {
    if (health >= 80) return "Ready";
    if (health >= 55) return "Bruised";
    if (health >= 30) return "Hurt";
    return "Critical";
  }

  function effectiveCarryLimit() {
    if (health < 25) return Math.max(10, carryLimit - 10);
    if (health < 50) return Math.max(10, carryLimit - 5);
    return carryLimit;
  }

  renderHud = function rebuiltRenderHud() {
    const hudElement = document.getElementById("hud");
    if (!hudElement) return;
    const capacityPenalty = carryLimit - effectiveCarryLimit();
    const hideout=document.getElementById('hideout');
    if(hideout){
      hideout.hidden=(heat<hideoutThreshold&&!beta.hidden)||gameEnded;
      hideout.parentElement.classList.toggle('hot-block',!hideout.hidden);
      hideout.querySelector('small').textContent='−'+hideoutCooling+' heat';
    }
    const nextDay=document.querySelector('#stay-here small');
    if(nextDay)nextDay.textContent=city+' · +1 day';
    const localStorageLabel=document.querySelector('#travel-anywhere small');
    if(localStorageLabel)localStorageLabel.textContent=city+' storage';
    const cab=document.getElementById('cab-action');
    if(cab)cab.textContent=cabTip?.day===day&&cabTip.city===city?'CAB TIP · PAID':'CAB · $5';
    const summary=document.getElementById('run-stats');
    if(summary)summary.innerHTML=`<span>${city} · Day ${day}</span><b>${money(cash)}</b><span>Heat ${heatText()} · ${health}%</span><span>Stats ${summary.getAttribute('aria-expanded')==='true'?'−':'+'}</span>`;
    hudElement.innerHTML = `
      <div class="hudCard"><div class="label">City</div><div class="value">${city}</div><div class="subValue">Local trading only</div></div>
      <div class="hudCard"><div class="label">Cash</div><div class="value">${money(cash)}</div><div class="subValue">Spendable now</div></div>
      <div class="hudCard"><div class="label">Bank</div><div class="value">${money(bank)}</div><div class="subValue">Protected funds</div></div>
      <div class="hudCard"><div class="label">Condition</div><div class="value">${health}% · ${conditionLabel()}</div><div class="meter conditionMeter"><span style="width:${clampValue(health, 0, 100)}%"></span></div><div class="subValue">${capacityPenalty ? `Carry limit −${capacityPenalty}` : "Full carrying strength"}</div></div>
      <div class="hudCard"><div class="label">Heat</div><div class="value">${heatText()}</div><div class="meter heatMeter"><span style="width:${clampValue((heat / 130) * 100, 0, 100)}%"></span></div><div class="subValue">${Math.round(heat)}/130 pressure</div></div>
      <div class="hudCard"><div class="label">Time / Blocks</div><div class="value">Y${yearNow()} D${dayOfYear()}</div><div class="subValue">${localBlocks()}/5 local · ${blocksOwned} total · ${effectiveCarryLimit()} cap</div></div>`;
  };

  window.inventoryTradeRow=function(name){
    const i=items.findIndex(it=>it.name===name);
    if(i<0)return '';
    const it=items[i],n=inventory[name];
    const buyHint=carrying>=effectiveCarryLimit()?'Bag full':cash<it.price?money(it.price-cash)+' short':'';
    return `<section class="holding" data-index="${i}">
      <div class="holding-name">${picture(i)}<div><strong>${it.name} ×${n}</strong><small>${money(it.price)} each</small></div>
      <div><strong>${money(it.price*n)}</strong><small>Total value</small></div></div>
      ${positionLine(it)}
      <div class="trade-pair"><button type="button" data-side="buy" aria-label="Buy one ${name}" class="btnGold">Buy 1</button><button type="button" data-side="sell" aria-label="Sell one ${name}">Sell 1</button></div>
      ${bulkRow(it)}
      <div class="holding-note" role="status">${buyHint}</div></section>`;
  };
  document.getElementById('inventoryBox').addEventListener('click',event=>{
    const button=event.target.closest('button[data-side],button[data-bulk]');
    if(!button||gameEnded||document.querySelector('.overlay'))return;
    const row=button.closest('.holding'),index=Number(row.dataset.index),it=items[index];
    const buy=(button.dataset.side||button.dataset.bulk)==='buy',qty=inventory[it.name]||0;
    const units=button.dataset.bulk?(buy?5:qty):1;
    const note=row.querySelector('.holding-note');
    if(!qty)return;
    if(buy&&cash<it.price){note.textContent='Need '+money(it.price-cash)+' more to buy one.';return}
    if(buy&&goodsCount(inventory)>=effectiveCarryLimit()){note.textContent='Bag full. Sell or store an item first.';return}
    const box=document.getElementById('inventoryBox'),offset=box.scrollTop;
    if(buy)buyItem(index,units);else sellItem(index,units);
    box.scrollTop=offset;
    const refreshed=box.querySelector('[data-index="'+index+'"]');
    const result=buy?'Bought '+units+' · Cash '+money(cash):lastSale.text;
    if(refreshed){
      refreshed.querySelector('.holding-note').textContent=result;
      refreshed.querySelector(button.dataset.bulk?'[data-bulk="buy"]':'[data-side="'+button.dataset.side+'"]').focus({preventScroll:true});
    }else{
      const receipt=document.createElement('div');
      receipt.className='holding-note';receipt.setAttribute('role','status');receipt.textContent=result;
      box.prepend(receipt);
    }
  });
  const legacyRenderInv = renderInv;
  renderInv = function rebuiltRenderInventory() {
    for(const key of Object.keys(lots))if(!knownLot(key))delete lots[key];
    legacyRenderInv();
    const capacity = document.getElementById("cap");
    if (capacity) {
      capacity.textContent = `${carrying}/${effectiveCarryLimit()}`;
      if (effectiveCarryLimit() < carryLimit) {
        capacity.title = "Low condition temporarily reduces carrying capacity";
      }
    }
  };

  // Unconfirmed gossip about the simulated game quotes; it never changes prices.
  function validStreetRumor(r,saveDay){
    return r && Number.isSafeInteger(r.day) && r.day>=1 && r.day<=saveDay && cities.includes(r.city) && catalog.some(e=>e.name===r.itemName) && ['high','low'].includes(r.signal);
  }
  function formatStreetRumor(r){
    const name=r.itemName==='Cannabis'?'Cannabis / Weed':r.itemName;
    return 'WORD ON THE STREET · '+name+' '+r.signal.toUpperCase()+' · could be fake';
  }
  generateIntel = function rebuiltIntel() {
    if(streetRumor?.day===day)return;
    const candidates=catalog.map(entry=>{
      const state=marketLedger[city][entry.name],prior=average(state.history.slice(0,-1));
      return {entry,relative:state.price-prior};
    }).filter(r=>Math.abs(r.relative)>=1);
    if(!candidates.length)return;
    const chosen=candidates[rand(0,candidates.length-1)];
    const actual=chosen.relative>0?'high':'low';
    const signal=Math.random()<0.7?actual:(actual==='high'?'low':'high');
    streetRumor={day,city,itemName:chosen.entry.name,signal};
    setIntel(formatStreetRumor(streetRumor));
  };

  refreshPrices = function rebuiltRefreshPrices() {
    advanceAllMarkets();
    if(beta.reverseUntil>=day)betaMarketMove(true);
    if(beta.chaosUntil>=day)betaMarketMove(false);
    if (day===2||Math.random() < 0.58) generateIntel();
  };

  buyItem = function rebuiltBuyItem(index,units=1) {
    if(units!==1&&units!==5)return;
    if (gameEnded) return;
    clickSound();
    const item = items[index];
    carrying = goodsCount(inventory);
    if (carrying+units > effectiveCarryLimit()) {
      log(
        health < 50
          ? "Your condition is cutting into carrying capacity. Recover or sell something."
          : "Too much on you.",
        "bad",
      );
      return;
    }
    if (cash >= item.price*units) {
      cash -= item.price*units;
      lastSale=null;
      recordPurchase(item.name,units,item.price);
      inventory[item.name] = (inventory[item.name] || 0) + units;
      log(`Bought ${units} × ${item.name} for ${money(item.price*units)} in ${city}.`, "good");
      if (item.name === "Million Dollar Mixtape" && Math.random() < 1-Math.pow(.92,units)) mixtapeLegend();
    } else {
      log("Not enough cash.", "bad");
    }
    renderAll();
  };

  sellItem = function rebuiltSellItem(index,units=1) {
    if (gameEnded) return;
    clickSound();
    const item = items[index];
    if (Number.isSafeInteger(units)&&units>0&&(inventory[item.name]||0)>=units) {
      const lot=knownLot(item.name);
      inventory[item.name] -= units;
      if(lot&&inventory[item.name])lot.units-=units;else delete lots[item.name];
      lastSale={day,city,name:item.name,left:inventory[item.name],text:'Sold '+units+' for '+money(units*item.price)+(lot?' · '+spread((item.price-lot.average)*units):'')};
      if (inventory[item.name] === 0) delete inventory[item.name];
      cash += item.price*units;
      cashSound();
      log(item.name+' · '+lastSale.text, "good");
    } else {
      log(`No ${item.name}.`, "bad");
    }
    renderAll();
  };

  agePressure = function rebuiltAgePressure() {
    // Condition now represents actual injury. Time passing by itself does not cause random damage.
  };

  function isComedianDay() {
    return day > 0 && day % 5 === 0;
  }

  function runDayEvents(chance) {
    // The Comedian owns every fifth in-game day. Other scheduled characters wait.
    if (isComedianDay()) {
      maybeEvent(chance);
      return;
    }

    const previousDonnieWeek = lastDonnieWeek;
    maybeDonnieWeekly();
    if (lastDonnieWeek === previousDonnieWeek) maybeEvent(chance);
  }

  stay = function rebuiltStay() {
    if (gameEnded) return;
    clickSound();
    day += 1;
    heat = Math.max(0, heat - rand(0, 3));
    refreshPrices();settleEmpireDay();
    log(`Stayed in ${city}. Markets moved one day.`, "info");
    runDayEvents(0.13);
    brokeCheck("stay");
    renderAll();
  };

  function strongestCityEdge(cityName) {
    let choice = null;
    catalog.filter(entry=>!entry.fictionalContraband).forEach((entry) => {
      const local = marketLedger[cityName][entry.name].price;
      const network = average(cities.map((name) => marketLedger[name][entry.name].price));
      const delta = ((local - network) / Math.max(1, network)) * 100;
      if (!choice || Math.abs(delta) > Math.abs(choice.delta)) choice = { entry, delta };
    });
    if (!choice) return "No clear edge";
    return `${choice.entry.name} ${Math.abs(choice.delta).toFixed(0)}% ${choice.delta < 0 ? "below" : "above"} network`;
  }

  showTravel = function rebuiltTravelMenu() {
    if (gameEnded) return;
    clickSound();
    const choices = cities
      .map(
        (cityName) => `
          <button class="travelChoice ${cityName === city ? "current" : ""}" ${cityName === city ? "disabled" : `onclick="travel('${cityName}')"`}>
            <strong>${cityName}${cityName === city ? " · CURRENT" : ""}</strong>
            <small>${cityName===city?"Current city":"Fly · "+strongestCityEdge(cityName)}</small>
          </button>`,
      )
      .join("");
    showPanel(
      "PLANE · CHOOSE A CITY",
      "",
      `<div class="conditionExplainer">Choose a flight to another city. Flying advances one day and adds a little heat. Check the city board before moving.</div><div class="travelGrid">${choices}</div>`,
      `<button onclick="showPriceHub()">Open City Price Board</button><button onclick="closePanel()">Cancel</button>`,
      "Choose Your Route",
    );
  };

  // Three interactive frames, with a single transaction when the plane lands.
  let travelInProgress=null;
  travel = function rebuiltTravel(next) {
    if (gameEnded || window.marketStreetStory?.pending() || !cities.includes(next) || next === city || travelInProgress) {
      closePanel();renderAll();return;
    }
    clickSound();travelSound();
    const oldCity=city;
    const trip=window.marketStreetStory.planTravel(oldCity,next);
    travelInProgress=trip;
    const departure=[
      "The city is still awake when you head for the terminal.",
      "A last look at the block. Tomorrow belongs to another city.",
      "The streetlights slide past. A new chapter waits beyond the gate."
    ][trip.variant];
    const previous=window.marketStreetStory.history().filter(b=>b.outcome!=='met').at(-1);
    const bridge=previous?.outcome==='win'?'Your last victory travels with you.':previous?.outcome==='loss'?'Leave the last setback behind.':'The next market is already moving.';
    showPanel("FLIGHT OUT OF "+oldCity.toUpperCase(),cityBg[oldCity],
      '<div class="travel-story-caption">YOUR STORY · CHAPTER '+trip.chapter+' · DEPARTURE</div><p>'+departure+' '+bridge+'</p><div class="travel-boarding"><span>'+oldCity+'</span><strong>FLIGHT TO</strong><span>'+next+'</span></div>',
      '<button class="btnGold" id="story-board-flight">Board flight</button><button id="story-cancel-flight">Cancel</button>',"Flight");
    const cancel=document.querySelector('#story-cancel-flight');cancel.onclick=()=>{travelInProgress=null;closePanel();renderAll()};
    document.querySelector('#story-board-flight').onclick=()=>{
      if(travelInProgress!==trip)return;
      showPanel("IN FLIGHT","plane_depart.webp",
       '<div class="travel-story-caption">CHAPTER '+trip.chapter+' · IN THE AIR</div><p>Above the city lights, the route looks simple. The decisions waiting on the ground are not.</p><div class="travel-boarding airborne"><span>'+oldCity+'</span><strong>✈</strong><span>'+next+'</span></div>',
       '<button class="btnGold" id="story-land-flight">Land in '+next+'</button>',"Flight Cutscene");
      document.querySelector('#story-land-flight').onclick=()=>{
        if(travelInProgress!==trip)return;travelInProgress=null;
        city=next;day+=1;heat+=rand(2,7);refreshPrices();
        window.marketStreetStory.completeTravel(trip);settleEmpireDay();
        log('Flew from '+oldCity+' to '+city+'.','info');renderAll();
        if(gameEnded)return;
        showPanel("ARRIVED IN "+city.toUpperCase(),cityBg[city],
          '<div class="travel-story-caption">CHAPTER '+trip.chapter+' · ARRIVAL</div><p>New streets. Different faces. '+strongestCityEdge(city)+'.</p>',
          `<button class="btnGold" id="cab-arrival" onclick="hailCab(true)" ${cash<5?'disabled':''}>Cab · $5 · Drug Market</button><button onclick="finishTravelArrival()">Walk · Free</button>`+'<button onclick="showPriceHub()">Check Price Board</button><button class="btnGold" onclick="window.openMarketMagazine?.()">Market Times · $10</button>',"Arrival Cutscene");
      };
    };
  };

  let cabTip=null;
  function cabLine(){
    const name=items[cabTip.index].name;
    return cabTip.high?`${name}? Word is prices are high. Check the chart before you sell.`:
      `I hear the price of ${name} is low today. Check the chart before you buy.`;
  }
  function chooseCabItem(){
    if(!cabItems().includes(cabTip.index))cabTip.index=cabItems()[0];
    cabTip.hidden=false;quick=true;
    picked=cabTip.index;
    group=groups.findIndex(list=>list.includes(picked));
  }
  function openStorage(fromCab=false){
    const stored=goodsCount(storage[city]||{}),held=goodsCount(inventory);
    showPanel(city+' Storage',storageBg[city],
      `Carrying ${held} · In storage ${stored} / ${storageLimit()}<p>${!held&&!stored?'No items to store or retrieve.':held>=effectiveCarryLimit()?'Bag full. Store items before retrieving.':'Local storage is free. No day passes.'}</p>`,
      `<button onclick="storeGoods()" ${held?'':'disabled'}>Store all (${held})</button>
       <button onclick="takeGoods()" ${stored&&held<effectiveCarryLimit()?'':'disabled'}>Retrieve items</button>
       ${beta.allStorage?'<button onclick="showStorageNetwork()">Storage network</button>':''}<button class="btnGold" onclick="closePanel()">${fromCab?'Back to Drug Market':'Back'}</button>`,fromCab?'Cab stop':'Local storage');
  }
  window.hailCab=function(fromArrival=false){
    if(gameEnded||travelInProgress||window.marketStreetStory?.pending())return;
    if(fromArrival&&!document.getElementById('cab-arrival'))return;
    if(cabTip&&cabTip.day===day&&cabTip.city===city){
      chooseCabItem();renderMarket();jumpToGamePart('marketWrap');focusCab();return;
    }
    const fare=beta.used.includes('2222')&&day<=beta.freeUntil?0:5;
    if(cash<fare){
      if(!fromArrival)showPanel('Cab fare','cab-ride.webp', 'You need $5 in cash. Walking is free.',
        `<button onclick="closePanel();marketJump('marketWrap')">Walk to market</button><button onclick="closePanel()">Back</button>`,'Taxi');
      return;
    }
    syncCurrentMarket();
    const market=cabItems().map(i=>items[i]);
    const held=market.filter(item=>inventory[item.name]>0);
    const choices=held.length?held:market.filter(item=>item.price<=cash-fare);
    const pool=choices.length?choices:market;
    const item=pool[Math.floor(Math.random()*pool.length)];
    const high=item.price>=average(item.history.slice(-10));
    const call=Math.random()<.7?high:!high;
    cabTip={city,day,index:items.indexOf(item),high:call};
    cash-=fare;
    log('Cab fare −$'+fare+' · '+city+'. Driver: '+cabLine(),'info');
    chooseCabItem();
    jumpToGamePart('marketWrap');
    if(fromArrival)finishTravelArrival();else renderAll();
    focusCab();
  };
  function focusCab(){
    const scene=document.querySelector('.cab-tip');
    if(!scene)return;
    scene.scrollIntoView?.({block:'start',behavior:'instant'});
    if(!document.querySelector('.overlay'))scene.querySelector('#cab-pick').focus({preventScroll:true});
  };

  function finishTravelArrival() {
    closePanel();
    runDayEvents(0.2);
    brokeCheck("travel");
    renderAll();
  }

  function priceBoardHtml() {
    let bestRoute = null;
    const rows = catalog
      .filter(entry=>!entry.fictionalContraband)
      .map((entry) => {
        const values = cities.map((cityName) => ({
          city: cityName,
          price: marketLedger[cityName][entry.name].price,
        }));
        const min = Math.min(...values.map((value) => value.price));
        const max = Math.max(...values.map((value) => value.price));
        const buyCity = values.find((value) => value.price === min)?.city;
        const sellCity = values.find((value) => value.price === max)?.city;
        const profit = max - min;
        const spread = (profit / Math.max(1, min)) * 100;
        if (!bestRoute || spread > bestRoute.spread) {
          bestRoute = { entry, buyCity, sellCity, min, max, profit, spread };
        }

        return `<tr>
          <td>${entry.name}</td>
          ${values
            .map((value) => {
              const className = value.price === min ? "bestBuy" : value.price === max ? "bestSell" : "";
              return `<td class="${className}" title="${value.city}: ${money(value.price)}">${money(value.price)}</td>`;
            })
            .join("")}
        </tr>`;
      })
      .join("");

    const route = bestRoute
      ? `<div class="routeCallout"><b>Widest current spread:</b> Buy ${bestRoute.entry.name} in ${bestRoute.buyCity} for ${money(bestRoute.min)}, then sell in ${bestRoute.sellCity} for ${money(bestRoute.max)} — ${money(bestRoute.profit)} gross per unit (${bestRoute.spread.toFixed(0)}%).</div>`
      : "";

    return `${route}
      <div class="hubLegend"><span class="buyKey">Lowest city price</span><span class="sellKey">Highest city price</span></div>
      <div class="priceBoardWrap">
        <table class="priceBoard">
          <thead><tr><th>Goods</th>${cities.map((cityName) => `<th>${cityShort[cityName]}</th>`).join("")}</tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
      <div class="conditionExplainer">The board is live and updates whenever a day passes. It is view-only: buying and selling still happen in your current city, ${city}.</div>`;
  }

  function showPriceHub() {
    if (gameEnded) return;
    clickSound();
    showPanel(
      "CITY PRICE BOARD",
      "",
      priceBoardHtml(),
      `<button onclick="closePanel()">Back to ${city}</button><button onclick="showTravel()">Plan flight</button>`,
      "Trading Hub · All Cities",
    );
  }

  function recoveryCosts() {
    const missing = Math.max(0, 100 - health);
    return {
      clinic: Math.max(250, missing * 18),
      hospital: Math.max(650, missing * 38),
    };
  }

  hospital = function rebuiltRecoveryMenu() {
    if (gameEnded) return;
    clickSound();
    const costs = recoveryCosts();
    const penalty = carryLimit - effectiveCarryLimit();
    showPanel(
      "RECOVERY",
      "",
      `<div class="conditionExplainer"><b>Condition is injury, not a random timer.</b> Robberies, fights, police chases, and bad encounters can hurt you. Time passing alone no longer drains condition. ${penalty ? `Your injuries currently reduce carrying capacity by ${penalty}.` : "You have no carrying penalty."}</div>
       <div class="recoveryGrid">
         <button class="recoveryChoice" onclick="recoverLayLow()"><strong>Lay Low · Free</strong><small>One safe day. +8 condition and −12 heat. Markets still move.</small></button>
         <button class="recoveryChoice" onclick="recoverClinic()" ${health >= 100 ? "disabled" : ""}><strong>Street Clinic · ${money(costs.clinic)}</strong><small>One safe day. Restore up to 35 condition and reduce heat by 5.</small></button>
         <button class="recoveryChoice" onclick="recoverHospital()" ${health >= 100 ? "disabled" : ""}><strong>Hospital · ${money(costs.hospital)}</strong><small>One safe day. Full recovery and reduce heat by 8.</small></button>
       </div>`,
      `<button onclick="closePanel()">Cancel</button>`,
      `${health}% Condition · ${conditionLabel()}`,
    );
  };

  function finishRecovery(message) {
    closePanel();
    day += 1;
    refreshPrices();settleEmpireDay();
    log(message, "good");
    renderAll();
    runDayEvents(0.1);
  }

  function recoverLayLow() {
    health = Math.min(100, health + 8);
    heat = Math.max(0, heat - 12);
    finishRecovery("Laid low for a day. Condition improved and heat cooled.");
  }

  function recoverClinic() {
    const cost = recoveryCosts().clinic;
    if (health >= 100) return;
    if (cash < cost) {
      log(`Street clinic costs ${money(cost)}. Not enough cash.`, "bad");
      hospital();
      return;
    }
    cash -= cost;
    health = Math.min(100, health + 35);
    heat = Math.max(0, heat - 5);
    hospitalSound();
    finishRecovery(`Street clinic restored condition for ${money(cost)}.`);
  }

  function recoverHospital() {
    const cost = recoveryCosts().hospital;
    if (health >= 100) return;
    if (cash < cost) {
      log(`Hospital costs ${money(cost)}. Not enough cash.`, "bad");
      hospital();
      return;
    }
    cash -= cost;
    health = 100;
    heat = Math.max(0, heat - 8);
    hospitalSound();
    finishRecovery(`Hospital fully restored condition for ${money(cost)}.`);
  }


  function setStatePrice(state, nextPrice, momentum = 0) {
    if (!state) return;
    state.last = state.price;
    state.price = Math.max(25, Math.round(nextPrice));
    if (!Array.isArray(state.history)) state.history = [state.last || state.price];
    state.history.push(state.price);
    if (state.history.length > 10) state.history.shift();
    state.momentum = clampValue(momentum, -0.12, 0.12);
  }

  function marketManPanel(title, text, buttons, tag = "Rare Street Contact") {
    showPanel(title, MARKET_MAN_ASSET, text, buttons, tag);
    const overlay = document.querySelector(".overlay");
    if (overlay) overlay.classList.add("marketManOverlay");
  }

  function randomMarketManItem() {
    const pool = catalog.filter((entry) => entry.name !== "Million Dollar Mixtape" && !entry.fictionalContraband);
    return pool[rand(0, pool.length - 1)];
  }

  function bestMarketRoute() {
    let best = null;
    catalog
      .filter((entry) => entry.name !== "Million Dollar Mixtape" && !entry.fictionalContraband)
      .forEach((entry) => {
        const values = cities.map((cityName) => ({
          city: cityName,
          price: marketLedger[cityName][entry.name].price,
        }));
        const low = values.reduce((choice, value) => (value.price < choice.price ? value : choice));
        const high = values.reduce((choice, value) => (value.price > choice.price ? value : choice));
        const profit = high.price - low.price;
        const spread = (profit / Math.max(1, low.price)) * 100;
        if (!best || spread > best.spread) {
          best = { entry, low, high, profit, spread };
        }
      });
    return best;
  }

  function applyMarketManMarketEffects() {
    if (marketManPendingTip && day >= marketManPendingTip.triggerDay) {
      const tip = marketManPendingTip;
      const state = marketLedger[tip.city]?.[tip.itemName];
      if (state) {
        const modifier =
          tip.outcome === "hit"
            ? 1 + tip.percent / 100
            : tip.outcome === "flat"
              ? 1 + tip.percent / 100
              : 1 - tip.percent / 100;
        setStatePrice(
          state,
          state.price * modifier,
          tip.outcome === "hit" ? 0.07 : tip.outcome === "miss" ? -0.07 : 0,
        );
        if (tip.outcome === "hit") {
          winSound();
          log(`Market Man called it: ${tip.itemName} jumped ${tip.percent}% in ${tip.city}.`, "good");
          setIntel(`Market Man hit: ${tip.itemName} is surging in ${tip.city}.`);
        } else if (tip.outcome === "flat") {
          log(`Market Man's ${tip.itemName} tip in ${tip.city} barely moved.`, "warn");
          setIntel(`Market Man update: ${tip.itemName} stayed nearly flat in ${tip.city}.`);
        } else {
          lossSound();
          log(`Chaos: ${tip.itemName} fell ${tip.percent}% in ${tip.city}.`, "bad");
          setIntel(`Market Man chaos: ${tip.itemName} reversed hard in ${tip.city}.`);
        }
      }
      marketManPendingTip = null;
    }

    if (marketManRouteLock && marketManRouteLock.movesRemaining > 0) {
      const lock = marketManRouteLock;
      const buyState = marketLedger[lock.buyCity]?.[lock.itemName];
      const sellState = marketLedger[lock.sellCity]?.[lock.itemName];
      if (buyState && buyState.price > lock.buyCeiling) {
        buyState.price = Math.round(lock.buyCeiling);
        buyState.history[buyState.history.length - 1] = buyState.price;
        buyState.momentum = Math.min(buyState.momentum, 0);
      }
      if (sellState && sellState.price < lock.sellFloor) {
        sellState.price = Math.round(lock.sellFloor);
        sellState.history[sellState.history.length - 1] = sellState.price;
        sellState.momentum = Math.max(sellState.momentum, 0);
      }
      lock.movesRemaining -= 1;
      if (lock.movesRemaining <= 0) {
        log(`Market Man's protected ${lock.itemName} route expired.`, "info");
        marketManRouteLock = null;
      }
    }
  }

  function scheduleNextMarketMan() {
    lastMarketManDay = day;
    nextMarketManDay = day + rand(6, 10);
  }

  function maybeMarketManEvent() {
    if (day < nextMarketManDay || day - lastMarketManDay < 5) return false;
    if (day - lastEventDay < 2) return false;
    scheduleNextMarketMan();
    lastEvent = Date.now();
    lastEventDay = day;
    showMarketMan();
    return true;
  }

  function showMarketMan() {
    clickSound();
    if (Math.random() < 0.1) {
      marketManChaosOffer();
      return;
    }
    marketManPanel(
      "MARKET MAN",
      `<div class="marketManQuote">“I don't sell certainty. I sell timing.”</div>
       <div class="marketManIntro">Pick your play. The safer the move, the smaller the upside. The exciting one might make you rich—or make the market laugh at you.</div>`,
      `<div class="marketManChoices">
         <button onclick="marketManOfferTip()"><strong>HOT TIP</strong><small>A next-day price call. Usually right. Sometimes chaos.</small></button>
         <button onclick="marketManOfferDeal()"><strong>BACKROOM DEAL</strong><small>Discounted goods with a small chance the market collapses.</small></button>
         <button onclick="marketManSafePlay()"><strong>SAFE PLAY</strong><small>Reliable route intel with two protected market moves.</small></button>
       </div>
       <button onclick="closePanel();renderAll()">Walk Away</button>`,
      "Helpful Wild Card",
    );
  }

  function marketManOfferTip() {
    const entry = randomMarketManItem();
    const targetCity = cities[rand(0, cities.length - 1)];
    marketManPendingTip = {
      itemName: entry.name,
      city: targetCity,
      triggerDay: day + 1,
      outcome: null,
      percent: 0,
    };
    marketManPanel(
      "HOT TIP",
      `<div class="marketManQuote">“${entry.name}. ${targetCity}. Next move.”</div>
       <div class="marketManIntro">The call triggers when the next day advances. You can buy now, travel, stay, or ignore it—but once the market moves, the result is locked in.</div>`,
      `<button class="btnGold" onclick="marketManAcceptTip()">Trust the Tip</button>
       <button onclick="marketManCancelTip()">Choose Another Play</button>`,
      "Market Man Intel",
    );
  }

  function marketManAcceptTip() {
    if (!marketManPendingTip) return showMarketMan();
    const roll = Math.random();
    if (roll < 0.7) {
      marketManPendingTip.outcome = "hit";
      marketManPendingTip.percent = rand(20, 45);
    } else if (roll < 0.9) {
      marketManPendingTip.outcome = "flat";
      marketManPendingTip.percent = rand(-2, 4);
    } else {
      marketManPendingTip.outcome = "miss";
      marketManPendingTip.percent = rand(15, 30);
    }
    const tip = marketManPendingTip;
    setIntel(`Market Man says ${tip.itemName} in ${tip.city} moves on the next day.`);
    log(`Accepted Market Man's ${tip.itemName} tip for ${tip.city}.`, "warn");
    closePanel();
    renderAll();
  }

  function marketManCancelTip() {
    marketManPendingTip = null;
    showMarketMan();
  }

  function marketManOfferDeal() {
    const entry = randomMarketManItem();
    const state = marketLedger[city][entry.name];
    const discount = rand(15, 25);
    const quantity = rand(3, 5);
    const unitPrice = Math.max(25, Math.round(state.price * (1 - discount / 100)));
    marketManDealOffer = {
      itemName: entry.name,
      unitPrice,
      quantity,
      city,
      discount,
    };
    marketManPanel(
      "BACKROOM DEAL",
      `<div class="marketManQuote">“${quantity} units of ${entry.name}. ${money(unitPrice)} each.”</div>
       <div class="marketManDealStats"><span>Current market: <b>${money(state.price)}</b></span><span>Your discount: <b>${discount}%</b></span></div>
       <div class="marketManIntro">The merchandise is real. The market afterward? That's the part nobody controls.</div>`,
      `<button class="btnGold" onclick="marketManBuyDeal()">Buy What I Can</button>
       <button onclick="marketManCancelDeal()">Choose Another Play</button>`,
      "Limited Offer",
    );
  }

  function marketManBuyDeal() {
    const offer = marketManDealOffer;
    if (!offer) return showMarketMan();
    const capacity = Math.max(0, effectiveCarryLimit() - goodsCount(inventory));
    const affordable = Math.floor(cash / offer.unitPrice);
    const quantity = Math.min(offer.quantity, capacity, affordable);
    if (quantity <= 0) {
      marketManPanel(
        "NO ROOM FOR THE DEAL",
        `You need more cash or carrying space before Market Man can move the merchandise.`,
        `<button onclick="marketManOfferDeal()">See the Offer Again</button><button onclick="marketManCancelDeal()">Back</button>`,
        "Deal Blocked",
      );
      return;
    }

    cash -= quantity * offer.unitPrice;
    recordPurchase(offer.itemName,quantity,offer.unitPrice);
    inventory[offer.itemName] = (inventory[offer.itemName] || 0) + quantity;
    const roll = Math.random();
    let resultText = `You bought ${quantity}x ${offer.itemName} for ${money(quantity * offer.unitPrice)}.`;
    let resultTag = "Clean Deal";

    if (roll < 0.7) {
      winSound();
      resultText += `<br><br>The deal stays quiet. No strings attached.`;
      log(`Market Man deal: ${quantity}x ${offer.itemName} at ${offer.discount}% below market.`, "good");
    } else if (roll < 0.9) {
      heat += rand(2, 6);
      resultTag = "Word Got Around";
      resultText += `<br><br>The goods are clean, but somebody talked. Heat rose a little.`;
      log(`Market Man deal landed, but added a little heat.`, "warn");
    } else {
      const state = marketLedger[offer.city]?.[offer.itemName];
      const crash = rand(15, 30);
      if (state) setStatePrice(state, state.price * (1 - crash / 100), -0.08);
      lossSound();
      resultTag = "Chaos Hit";
      resultText += `<br><br>The local ${offer.itemName} market immediately crashed ${crash}%.`;
      log(`Market Man chaos: ${offer.itemName} crashed after the deal.`, "bad");
    }

    marketManDealOffer = null;
    syncCurrentMarket();
    marketManPanel(
      "DEAL COMPLETE",
      resultText,
      `<button class="btnGold" onclick="closePanel();renderAll()">Back to the Market</button>`,
      resultTag,
    );
    renderAll();
  }

  function marketManCancelDeal() {
    marketManDealOffer = null;
    showMarketMan();
  }

  function marketManSafePlay() {
    const route = bestMarketRoute();
    if (!route) {
      closePanel();
      return;
    }
    marketManRouteLock = {
      itemName: route.entry.name,
      buyCity: route.low.city,
      sellCity: route.high.city,
      buyCeiling: route.low.price,
      sellFloor: route.high.price,
      movesRemaining: 2,
    };
    setIntel(
      `Protected route: buy ${route.entry.name} in ${route.low.city} at ${money(route.low.price)} or less; sell in ${route.high.city} at ${money(route.high.price)} or more.`,
    );
    log(`Market Man protected the ${route.entry.name} route for two market moves.`, "good");
    marketManPanel(
      "SAFE PLAY LOCKED",
      `<div class="marketManRoute">
         <span>BUY</span><b>${route.entry.name}</b><strong>${route.low.city} · ${money(route.low.price)}</strong>
         <em>→</em>
         <span>SELL</span><b>${route.entry.name}</b><strong>${route.high.city} · ${money(route.high.price)}</strong>
       </div>
       <div class="marketManIntro">Potential gross profit: <b>${money(route.profit)} per unit</b> (${route.spread.toFixed(0)}%). Market Man guarantees the buy ceiling and sell floor for the next two day advances.</div>`,
      `<button class="btnGold" onclick="closePanel();renderAll()">Use the Route</button>`,
      "Reliable Intel",
    );
  }

  function marketManChaosOffer() {
    marketManPanel(
      "PLANS CHANGED",
      `<div class="marketManQuote">“Move now. Ask questions later.”</div>
       <div class="marketManIntro">Accept and Market Man will force an immediate market move. Most of the time it creates an opportunity. Sometimes the opportunity is for somebody else.</div>`,
      `<button class="btnGold" onclick="marketManResolveChaos()">Accept the Chaos</button>
       <button onclick="closePanel();renderAll()">Not Today</button>`,
      "Rare Chaos Call",
    );
  }

  function marketManResolveChaos() {
    const entry = randomMarketManItem();
    const state = marketLedger[city]?.[entry.name];
    const roll = Math.random();
    let text = "";
    let tag = "Chaos Result";
    if (roll < 0.7) {
      const spike = rand(25, 50);
      if (state) setStatePrice(state, state.price * (1 + spike / 100), 0.09);
      winSound();
      text = `${entry.name} exploded ${spike}% in ${city}. Market Man just created a selling window.`;
      log(`Market Man chaos created a ${spike}% ${entry.name} spike.`, "good");
      tag = "Opportunity Created";
    } else if (roll < 0.9) {
      catalog.forEach((item) => {
        const local = marketLedger[city][item.name];
        const shift = rand(-6, 6);
        setStatePrice(local, local.price * (1 + shift / 100), shift / 1000);
      });
      text = `Every market in ${city} shifted at once. Some doors opened. Others closed.`;
      log(`Market Man scrambled every ${city} market.`, "warn");
      tag = "Everything Moved";
    } else {
      const crash = rand(20, 35);
      if (state) setStatePrice(state, state.price * (1 - crash / 100), -0.1);
      heat += rand(6, 12);
      lossSound();
      text = `${entry.name} collapsed ${crash}% in ${city}, and the sudden move added heat.`;
      log(`Market Man chaos backfired on ${entry.name}.`, "bad");
      tag = "Chaos Won";
    }
    syncCurrentMarket();
    marketManPanel(
      "MARKET MOVED",
      text,
      `<button class="btnGold" onclick="closePanel();renderAll()">Handle It</button>`,
      tag,
    );
    renderAll();
  }

  maybeEvent = function rebuiltEventRoll(chance) {
    if (gameEnded || lastEventRollDay === day) return;
    lastEventRollDay = day;

    const now = Date.now();

    // Guaranteed schedule: The Comedian appears on days 5, 10, 15, 20, and so on.
    // This intentionally bypasses the normal event cooldown and takes priority over
    // Market Man, Donnie, and random street events for that day.
    if (isComedianDay()) {
      lastEvent = now;
      lastEventDay = day;
      showComedian();
      return;
    }

    if (maybeMarketManEvent()) return;
    // The previous random encounters retain their original odds and cooldown.
    if (day - lastEventDay >= 3 && now - lastEvent >= 12000) {
      const heatBonus = heat >= 95 ? 0.04 : heat >= 70 ? 0.02 : 0;
      const protection = Math.min(0.035, blocksOwned * 0.007);
      const finalChance = clampValue(Number(chance || 0.12) + heatBonus - protection, 0.06, 0.23);
      if (Math.random() <= finalChance) {
        lastEvent = now;
        lastEventDay = day;
        const roll = luckStreetRoll(Math.random());
        if (roll < 0.21) showTonie();
        else if (roll < 0.44) policeEvent();
        else if (roll < 0.6) robberyEvent();
        else if (roll < 0.71) showRico();
        else if (roll < 0.81) showEddy();
        else if (roll < 0.92) showCake();
        else showPerrkey();
        return;
      }
    }
    // Heat adds character encounters, including hostile conflict at high heat.
    // The same saved event-day cooldown prevents duplicate encounters or refresh farming.
    const pressureChance = heat >= 95 ? 0.30 : heat >= 70 ? 0.20 : heat >= 50 ? 0.13 : heat >= 30 ? 0.07 : 0;
    if (pressureChance > 0 && day - lastEventDay >= 2 && typeof window.openStreetPressureEncounter === 'function' && Math.random() < pressureChance) {
      if (window.openStreetPressureEncounter({heat, day, city})) {
        lastEvent = now; lastEventDay = day;
      }
    }
  };

  saveGame = function rebuiltSaveGame(manual = false) {
    if (gameEnded) return;
    const screen = document.getElementById("startScreen");
    if (screen && screen.style.display !== "none" && !manual) return;

    const save = {
      rebuildVersion: 3,
      beta,
      lots:Object.fromEntries(items.filter(it=>knownLot(it.name)).map(it=>[it.name,lots[it.name]])),
      selectedItem:items[picked]?.name,
      ...(cabTip?.day===day&&cabTip.city===city?{cabTip}:{}),
      cash,
      bank,
      day,
      city,
      health,
      heat,
      blocksOwned,
      empire:empire(),
      world:world(),
      inventory,
      storage,
      carryLimit,
      brokeTravelCount,
      lastDonnieWeek,
      donnieRespect,
      legacyWinSeen,
      empireWinSeen,
      lastHeatSaveDay,
      lastEventDay,
      lastEventRollDay,
      lastDiceWeek,
      dicePoint,
      comicUnlocked,
      comicLastUnlockDay,
      ...(storyState?{streetStory:storyState}:{}),
      lastMarketManDay,
      nextMarketManDay,
      marketManPendingTip,
      marketManRouteLock,
      marketLedger,
      ...(streetRumor?{streetRumor}:{}),
    };

    try {localStorage.setItem(SAVE_KEY,JSON.stringify(save));document.getElementById('autoSaveWarning')?.remove();if(manual)log("Game saved.","good");return true;}catch{
      if(!document.getElementById('autoSaveWarning')){const warning=document.createElement('div');warning.id='autoSaveWarning';warning.setAttribute('role','alert');warning.textContent='Auto-save unavailable. Keep the game open until storage is available.';document.getElementById('hud')?.before(warning)}return false;
    }
  };

  loadGame = function rebuiltLoadGame() {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return false;

    try {
      const save = JSON.parse(raw);
      cash = Number(save.cash ?? cash);
      bank = Number(save.bank ?? bank);
      day = Number(save.day ?? day);
      beta={...freshBeta(),...(save.beta||{})};
      beta.used=Array.isArray(beta.used)?[...new Set(beta.used.filter(k=>typeof k==='string'&&Object.hasOwn(codes,k)))]:[];
      beta.luckUntil=beta.used.includes('4289')&&Number.isSafeInteger(beta.luckUntil)&&beta.luckUntil>=0&&beta.luckUntil<=day+30?beta.luckUntil:0;
      applyRetro();
      city = cities.includes(save.city) ? save.city : city;
      const ride=save.cabTip;
      cabTip=ride?.day===day&&ride.city===city&&Number.isInteger(ride.index)&&items[ride.index]&&typeof ride.high==='boolean'
        ?{day,city,index:ride.index,high:ride.high,hidden:true}:null;
      health = clampValue(Number(save.health ?? health), 0, 100);
      heat = Math.max(0, Number(save.heat ?? heat));
      blocksOwned = Number(save.blocksOwned ?? blocksOwned);
      empireState=restoreEmpire(save.empire);worldState=restoreWorld(save.world);
      inventory = save.inventory || {};
      lots={};lastSale=null;
      for(const it of items){
        const l=save.lots?.[it.name];
        if(l&&Number.isFinite(l.average)&&l.average>0&&l.units===inventory[it.name])lots[it.name]={units:l.units,average:l.average};
      }
      picked=items.findIndex(it=>it.name===save.selectedItem);
      if(picked<0)picked=Math.max(0,items.findIndex(it=>inventory[it.name]>0));
      group=groups.findIndex(g=>g.includes(picked));
      storage = save.storage || {};
      carryLimit = Number(save.carryLimit ?? carryLimit);
      brokeTravelCount = Number(save.brokeTravelCount ?? 0);
      lastDonnieWeek = Number(save.lastDonnieWeek ?? 0);
      donnieRespect = Number(save.donnieRespect ?? 0);
      legacyWinSeen = Boolean(save.legacyWinSeen);
      empireWinSeen = Boolean(save.empireWinSeen);
      lastHeatSaveDay = Number(save.lastHeatSaveDay ?? -99);
      lastEventDay = Number(save.lastEventDay ?? -99);
      lastEventRollDay = Number(save.lastEventRollDay ?? -99);
      lastDiceWeek = Number.isSafeInteger(save.lastDiceWeek) && save.lastDiceWeek >= 0 ? save.lastDiceWeek : 0;
      dicePoint = [4,5,6,8,9,10].includes(save.dicePoint) ? save.dicePoint : 0;
      comicUnlocked = Number.isSafeInteger(save.comicUnlocked) && save.comicUnlocked >= 0 ? save.comicUnlocked : 0;
      comicLastUnlockDay = Number.isSafeInteger(save.comicLastUnlockDay) ? save.comicLastUnlockDay : -99;
      storyState=sanitizeStory(save.streetStory);activeMini=null;activeRedemption=null;
      lastMarketManDay = Number(save.lastMarketManDay ?? -99);
      nextMarketManDay = Number(save.nextMarketManDay ?? day + rand(6, 10));
      marketManPendingTip = save.marketManPendingTip || null;
      marketManRouteLock = save.marketManRouteLock || null;
      marketLedger = hydrateLedger(save.marketLedger);
      streetRumor=validStreetRumor(save.streetRumor,day)?save.streetRumor:null;
      intel.textContent=streetRumor?formatStreetRumor(streetRumor):"No fresh intel yet. Watch the market.";

      if (!save.marketLedger && Array.isArray(save.items)) {
        save.items.forEach((savedItem) => {
          const entry = marketLedger[city]?.[savedItem.name];
          if (!entry) return;
          entry.price = Math.max(25, Number(savedItem.price) || entry.price);
          entry.last = Math.max(25, Number(savedItem.last) || entry.last);
          if (Array.isArray(savedItem.history) && savedItem.history.length) {
            entry.history = savedItem.history.map(Number).filter(Number.isFinite).slice(-10);
          }
          entry.momentum = clampValue(Number(savedItem.trend || 0) * 0.012, -0.08, 0.08);
        });
      }

      syncCurrentMarket();
      log("Saved run loaded into the rebuilt market.", "good");
      return true;
    } catch {
      return false;
    }
  };

  const legacyClosePanel = closePanel;
  closePanel = function rebuiltClosePanel() {
    legacyClosePanel();
    document.body.classList.remove("modalOpen");
  };

  showPanel = function rebuiltShowPanel(title, img, text, buttons, tag = "Comic Event") {
    closePanel();
    const overlay = document.createElement("div");
    overlay.className = "overlay";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-label", title);
    overlay.innerHTML = `<div class="comic"><div class="comicTag">${tag}</div>${img ? `<img src="${img}" alt="" onerror="this.classList.add('broken')">` : ""}<div class="comicTitle">${title}</div><div class="comicText">${text}</div><div>${buttons}</div></div>`;
    document.body.appendChild(overlay);
    betaCutscene(overlay,title,tag);
    document.body.classList.add("modalOpen");
    document.body.style.animation = "shake .2s";
    setTimeout(() => {
      document.body.style.animation = "";
      overlay.querySelector("button, [tabindex='0']")?.focus();
    }, 220);
  };

  function setupHideGames(scene){
    const table=scene.querySelector('.hide-games');
    const options=scene.querySelector('.hide-options');
    const switcher=scene.querySelector('#hide-switch');
    function mode(playing){
      scene.classList.toggle('playing',playing);
      options.hidden=scene.querySelector('#hide-back').hidden=playing;
      switcher.hidden=table.hidden=!playing;
      table.replaceChildren();
      if(!playing)options.firstElementChild.focus();
    }
    switcher.onclick=()=>mode(false);
    function ranks(){
      mode(true);
      let card=rand(2,14),count=0,score=0;
      const label=n=>({11:'J',12:'Q',13:'K',14:'A'}[n]||n);
      table.innerHTML=`<b>Higher or Lower</b><small>Guess the next card. Ace is high.</small>
        <output aria-live="polite"></output><div class="hide-row"><button>↑ Higher</button><button>↓ Lower</button></div>`;
      const row=table.lastElementChild;
      function draw(message){
        table.querySelector('output').innerHTML=`<strong>${label(card)} ♠</strong>${message} · ${score}/5 correct`;
        if(count===5){
          row.innerHTML='<button>Play again</button>';
          row.firstChild.onclick=ranks;
          row.firstChild.focus();
        }else{
          row.children[0].disabled=card===14;
          row.children[1].disabled=card===2;
          if(!count||document.activeElement.disabled)row.querySelector(':enabled').focus();
        }
      }
      Array.from(row.children).forEach((button,i)=>button.onclick=()=>{
        const old=card;
        card=rand(2,13);
        if(card>=old)card++;
        const right=i===0?card>old:card<old;
        if(right)score++;
        count++;
        draw(label(old)+' → '+label(card)+(right?' · Right!':' · Miss')+(count===5?' · Final':''));
      });
      draw('5 picks');
    }
    function pairs(){
      mode(true);
      const deck=['♠','♥','♦','♣','♠','♥','♦','♣'];
      for(let i=7;i>0;i--){const j=rand(0,i);[deck[i],deck[j]]=[deck[j],deck[i]]}
      table.innerHTML='<b>Match Pairs</b><small>Flip two cards. Find all four pairs.</small><div class="hide-deck"></div><output aria-live="polite">0 moves</output>';
      const grid=table.querySelector('.hide-deck'),status=table.querySelector('output');
      let first=null,moves=0,found=0,locked=false;
      deck.forEach((suit,i)=>{
        const btn=document.createElement('button');
        grid.append(btn);
        function cover(){btn.textContent='?';btn.className='';btn.setAttribute('aria-label','Flip card '+(i+1))}
        cover();
        btn.onclick=()=>{
          if(locked||btn===first?.btn||btn.disabled)return;
          btn.textContent=suit;btn.className='face'+('♥♦'.includes(suit)?' red':'');
          btn.removeAttribute('aria-label');
          if(!first){first={btn,suit,cover};return}
          moves++;
          if(first.suit===suit){
            first.btn.disabled=btn.disabled=true;
            found++;
            grid.querySelector(':enabled')?.focus();
          }else{
            locked=true;
            const previous=first;
            setTimeout(()=>{previous.cover();cover();locked=false},850);
          }
          first=null;
          status.textContent=found+'/4 pairs · '+moves+' moves';
          if(found===4){
            const again=document.createElement('button');
            again.textContent='Play again';again.onclick=pairs;table.append(again);again.focus();
          }
        };
      });
      grid.firstChild.focus();
    }
    options.firstElementChild.onclick=ranks;
    options.children[1].onclick=pairs;
    if(beta.mode){const secret=options.querySelector('#secret-card');if(secret)secret.onclick=()=>{
      mode(true);table.innerHTML='<b>Secret cards</b><small>One lucky card. One round per game day.</small><div class="hide-row"></div><output aria-live="polite"></output>';
      const row=table.querySelector('div'),out=table.querySelector('output');
      if(beta.gamePickDay===day){out.textContent='Come back tomorrow.';return}
      for(let i=1;i<=5;i++){const b=document.createElement('button');b.textContent='Card '+i;b.onclick=()=>{if(beta.gamePickDay===day)return;beta.gamePickDay=day;const win=i===rand(1,5);if(win)cash+=250;saveGame(false);for(const e of row.children)e.disabled=true;out.textContent=win?'Lucky card. +$250 game cash.':'No luck today.'};row.append(b)}
    }}

  }

  function openHideout(fromATM=false){
    if((heat<hideoutThreshold&&!beta.hidden&&!(fromATM&&(beta.games||beta.mode)))||gameEnded||travelInProgress||window.marketStreetStory?.pending())return;
    const before=heat,night=day,after=Math.max(0,before-hideoutCooling);
    const nextLabel=after>=85?'Burning':after>=55?'High':after>=25?'Medium':'Low';
    const source=document.getElementById('hideout');
    showPanel('THE HIDEOUT','hideout-pool-hall.webp',
      `<section class="safe-night">
        <p>“Lights off. Let the block cool down.”</p>
        <div><b>Heat ${before} → ${after}</b><span>${heatText()} → ${nextLabel}</span></div>
        <small>Play as many rounds as you like. Finish the night to cool off for free. Prices will move.${(day+1)%5===0?' The Comedian returns tomorrow.':''}</small>
      </section>
      <div class="hide-options hide-row"><button>Higher or Lower</button><button>Match Pairs</button>${beta.mode?'<button id="secret-card">Secret mode</button>':''}</div>
      <section class="hide-games" hidden></section>`,
      '<button id="hide-switch" hidden>Games</button><button id="hide-confirm" type="button" class="btnGold">Finish night · +1 day</button><button id="hide-back" type="button">Go back</button>',
      city+' · Day '+day);
    const confirm=document.getElementById('hide-confirm');
    confirm.closest('.comic').classList.add('hideout-scene');
    setupHideGames(confirm.closest('.comic'));
    document.getElementById('hide-back').onclick=()=>{closePanel();source?.focus({preventScroll:true})};
    confirm.onclick=()=>{
      if(!confirm.isConnected||confirm.disabled||gameEnded||night!==day||heat!==before||window.marketStreetStory?.pending())return;
      confirm.disabled=true;
      closePanel();
      day+=1;heat=after;
      refreshPrices();settleEmpireDay();
      log('Hid out in '+city+'. Heat fell from '+before+' to '+heat+'.','good');
      if(isComedianDay())maybeEvent(0);
      else lastEventRollDay=day;
      renderAll();
      const note=document.getElementById('hide-result');
      note.textContent='Day '+day+' · Heat '+before+' → '+heat+' · '+heatText();
      note.hidden=false;
      clearTimeout(note.hideTimer);
      note.hideTimer=setTimeout(()=>{note.hidden=true},2600);
    };
  }

  function addTravelBar(game){
    const bar=document.createElement('nav');
    bar.id='travel-bar';
    bar.setAttribute('aria-label','Stay or travel');
    bar.innerHTML=`<div class="route-row">
      <button type="button" id="stay-here"><strong>STAY</strong><small>Next day</small></button>
      <button type="button" id="hideout" hidden aria-haspopup="dialog"><strong>HIDEOUT</strong><small>−25 heat</small></button>
      <button type="button" id="travel-anywhere" aria-haspopup="dialog"><strong>TRAVEL</strong><small>Local storage</small></button>
    </div><output id="hide-result" hidden role="status"></output>`;
    game.append(bar);
    const blocked=()=>gameEnded||travelInProgress||window.marketStreetStory?.pending()||
      document.getElementById('startScreen').style.display!=='none'||document.querySelector('.overlay,.sf-overlay,dialog[open]');
    bar.querySelector('#hideout').onclick=()=>{if(!blocked())openHideout()};
    bar.querySelector('#travel-anywhere').onclick=()=>{if(!blocked())openStorage()};
    bar.querySelector('#stay-here').onclick=event=>{
      if(blocked()||event.detail>1)return;
      stay();
    };
    const entrance=document.getElementById('startScreen');
    const visibility=()=>{bar.hidden=entrance.style.display!=='none'||gameEnded};
    new MutationObserver(visibility).observe(entrance,{attributeFilter:['style']});
    visibility();
  }

  function addGameBar() {
    const gameElement = document.getElementById("game");
    const hudElement = document.getElementById("hud");
    if (!gameElement || !hudElement || document.querySelector(".gameBar")) return;
    const bar = document.createElement("div");
    bar.className = "gameBar";
    bar.innerHTML = `<div class="gameBarBrand"><span class="gameBarTitle">THE PU$HER</span><span class="gameBarSub">Market Run · Story Edition</span></div><button onclick="showPriceHub()">Compare Cities</button>`;
    gameElement.insertBefore(bar, hudElement);
    addTravelBar(gameElement);
    const stats=document.createElement('button');
    stats.id='run-stats';stats.type='button';stats.setAttribute('aria-controls','hud');
    stats.setAttribute('aria-expanded','false');hudElement.before(stats);
    stats.onclick=()=>{stats.setAttribute('aria-expanded',String(stats.getAttribute('aria-expanded')!=='true'));renderHud()};
    renderHud();
    const nav=document.createElement('nav');
    nav.className='game-jump-nav';
    nav.setAttribute('aria-label','Game shortcuts');
    for(const [view,label] of [['marketWrap','Market'],['game-actions','Actions'],['game-inventory','Inventory']]){
      const button=document.createElement('button');
      button.type='button';
      button.dataset.view=view;
      button.textContent=label;
      button.onclick=()=>jumpToGamePart(view);
      nav.append(button);
    }
    hudElement.after(nav);
    const intelBox=document.getElementById('intel');if(intelBox)nav.after(intelBox);
    const drawer=document.querySelector('.drawer');if(drawer)drawer.id='game-inventory';
  }

  function updateActionDeck() {
    const deck = document.querySelector(".bottom");
    if (!deck) return;
    const actions = Array.from(deck.querySelectorAll(".action"));
    actions.forEach((action) => {
      const handler = action.getAttribute("onclick") || "";
      if (handler.includes("hospital")) action.textContent = "RECOVER";
      if (handler.includes("stay") || handler.includes("travel")) action.classList.add("primaryAction");
      action.setAttribute("role", "button");
      action.setAttribute("tabindex", "0");
    });

    if (!deck.querySelector("[data-price-hub]")) {
      const hub = document.createElement("div");
      hub.className = "action primaryAction";
      hub.dataset.priceHub = "true";
      hub.setAttribute("role", "button");
      hub.setAttribute("tabindex", "0");
      hub.setAttribute("onclick", "showPriceHub()");
      hub.textContent = "PRICE HUB";
      const saveAction = actions.find((action) => (action.getAttribute("onclick") || "").includes("manualSave"));
      deck.insertBefore(hub, saveAction || null);
    }
  }

  function groupActionDeck(){
    const deck=document.querySelector('.bottom');if(!deck)return;
    deck.id='game-actions';deck.classList.add('grouped-actions');
    const heading=document.createElement('div');heading.className='action-deck-heading';heading.innerHTML=`<strong>WHAT DO YOU WANT TO DO?</strong><button type="button" onclick="marketJump('marketWrap')">Back to market</button>`;deck.prepend(heading);
    const sections={};let actionCategory='day';const tabs=document.createElement('div');tabs.className='action-category-tabs';deck.append(tabs);
    for(const [key,title] of [['day','Time & rides'],['money','Money & inventory'],['empire','Property & market'],['read','News & story'],['save','Save & continue'],['extra','Other']]){
      const section=document.createElement('section');section.className='action-group';section.dataset.group=key;const h=document.createElement('h3');h.textContent=title;const grid=document.createElement('div');grid.className='action-group-grid';section.append(h,grid);deck.append(section);const tab=document.createElement('button');tab.type='button';tab.dataset.actionTab=key;tab.textContent=title;tab.onclick=()=>{actionCategory=key;updateCategory()};tabs.append(tab);sections[key]={section,grid,tab};
    }
    const names=[
      ['stay()','day','STAY','Next day · Same city'],
      ['showTravel()','day','PLANE','Change cities · 1 day'],
      ['cab-action','day','CAB · $5','Drug Market · Tip & storage'],
      ['hospital()','day','RECOVER','Restore condition'],
      ['atmBtn','money','ATM','Deposit, withdraw or enter PIN'],
      ['codeNote','read','HANDWRITTEN NOTE','Earned story document'],
      ['deposit()','money','BANK CASH','Move cash into bank'],
      ['withdraw()','money','WITHDRAW CASH','Move bank funds to cash'],
      ['storeGoods()','money','STORE ITEMS','Put carried items in storage'],
      ['takeGoods()','money','RETRIEVE ITEMS','Take local stored items'],
      ['buyBlock()','empire','BUY A BLOCK','Property · game cash'],
      ['empireBtn','empire','EMPIRE / CREWS','Manage blocks and crews'],
      ['showPriceHub()','empire','COMPARE CITIES','View game price board'],
      ['worldNewsBtn','read','WORLD NEWS','Major market events'],
      ['streetComicBtn','read','STREET COMIC','Read unlocked comic pages'],
      ['marketMagazineBtn','read','MARKET TIMES','Latest newspaper edition'],
      ['streetStoryBtn','read','YOUR STORY','Read encounter history'],
      ['manualSave()','save','SAVE NOW','Save progress on this device'],
      ['SAVE TRANSFER','save','TRANSFER SAVE','Move a run between devices'],
      ['cloudSaveStatus','save',null,'Cloud sync status · tap to check']
    ];
    function updateCategory(){
      for(const [key,{section,grid,tab}] of Object.entries(sections)){tab.hidden=!grid.children.length;tab.setAttribute('aria-pressed',String(key===actionCategory));section.hidden=!grid.children.length||key!==actionCategory;}
    }
    function arrange(){
      for(const node of Array.from(deck.children).filter(e=>e.classList.contains('action'))){
        const match=names.find(([key])=>node.id===key||node.getAttribute('onclick')===key||node.textContent.trim()===key),group=match?.[1]||'extra';
        if(match?.[2])node.textContent=match[2];
        if(match?.[3]){node.dataset.caption=match[3];node.title=match[3]}
        sections[group].grid.append(node);
      }
      updateCategory();
    }
    arrange();new MutationObserver(arrange).observe(deck,{childList:true});
  }

  function updateHandbook() {
    const version = document.getElementById("ver");
    const cloud = document.getElementById("cloud");
    if (version) version.textContent = "MARKET RUN · THE STREETS";
    if (cloud) cloud.textContent = "● DEVICE SAVE READY";

    document.querySelectorAll(".graffitiRule").forEach((rule) => {
      const text = rule.textContent || "";
      if (text.includes("THE MARKET")) {
        rule.innerHTML = `<b>THE MARKET</b><br>Every graph, trend label, price change, and Risk 1–5 score comes from the same live price history. Rising means the recent line is consistently climbing. Mixed swings show Choppy or Volatile instead of pretending to be Stable.`;
      } else if (text.includes("STAY / TRAVEL")) {
        rule.innerHTML = `<b>STAY / TRAVEL</b><br>STAY advances one day. At 55 heat, HIDEOUT appears. Play Higher or Lower or Match Pairs for free. Finish the night to advance one day and lose 25 heat. Prices still move. TRAVEL opens storage in your current city for free, without advancing time. Under Actions, choose Plane to fly to another city or Cab for a local ride.`;
      } else if (text.includes("HEALTH / HOSPITAL")) {
        rule.innerHTML = `<b>CONDITION / RECOVERY</b><br>Condition drops only when something actually hurts you—fights, robberies, chases, and bad encounters. Low condition reduces carrying capacity. Lay low for free, use a clinic, or pay for a full hospital recovery.`;
      } else if (text.includes("THE STREETS")) {
        rule.innerHTML = `<b>THE STREETS</b><br>Street events roll only when a day passes, never on every buy or sell. Normal events have at least a three-day gap, while <b>THE COMEDIAN</b> is guaranteed on every fifth in-game day: Day 5, 10, 15, 20, and so on. His card-game interrupt stays on that schedule. Losing a cash game earns one optional redemption fight to recover that game cash; starting it uses the chance, win or lose. At 30 heat and above, character encounters appear; ordinary friendly sparring is no longer offered. At 70 heat and above, some hostile encounters require a victory to advance; losses cost condition, cash and heat, and the challenge stays active. Your story changes with each run and your decisions. Discover comic pages by meeting characters; a new page unlocks at most once per in-game day. Find story scenes during your run and read the latest city editions.<br><br><b>MARKET MAN</b> remains a rare helpful wild card who returns about every 6–10 day advances. His Hot Tip is usually right, his Backroom Deal is discounted, and his Safe Play protects a route for two moves—but chaos is always possible.`;
      }
    });
  }

  function installComedianTestMode() {
    try {
      if (new URLSearchParams(window.location.search).get("comedian") !== "1") return;
      const originalStartRun = window.startRun;
      const originalContinueRun = window.continueRun;
      if (typeof originalStartRun === "function") {
        window.startRun = function comedianTestStart() {
          originalStartRun();
          setTimeout(() => showComedian(), 1650);
        };
      }
      if (typeof originalContinueRun === "function") {
        window.continueRun = function comedianTestContinue() {
          originalContinueRun();
          setTimeout(() => showComedian(), 1200);
        };
      }
    } catch {}
  }

  function installMarketManTestMode() {
    try {
      if (new URLSearchParams(window.location.search).get("marketman") !== "1") return;
      const originalStartRun = window.startRun;
      const originalContinueRun = window.continueRun;
      if (typeof originalStartRun === "function") {
        window.startRun = function marketManTestStart() {
          originalStartRun();
          setTimeout(() => showMarketMan(), 1650);
        };
      }
      if (typeof originalContinueRun === "function") {
        window.continueRun = function marketManTestContinue() {
          originalContinueRun();
          setTimeout(() => showMarketMan(), 1200);
        };
      }
    } catch {}
  }


  // Save portability is deliberately separate from gameplay and the original save key.
  function installSaveTransfer() {
    const prefix = "PUSHER-SAVE-1\n";
    const backupKey = SAVE_KEY + "_transfer_backup";
    const start = document.getElementById("startScreen");
    const names = new Set(catalog.map(entry => entry.name));
    const record = value => value !== null && typeof value === "object" && !Array.isArray(value);
    const finite = value => typeof value === "number" && Number.isFinite(value);
    const count = value => Number.isSafeInteger(value) && value >= 0;
    const numberFields = ["cash","bank","day","health","heat","blocksOwned","carryLimit"];
    const extraNumbers = ["brokeTravelCount","lastDonnieWeek","donnieRespect","lastHeatSaveDay","lastEventDay","lastEventRollDay","lastMarketManDay","nextMarketManDay","comicUnlocked","comicLastUnlockDay","lastDiceWeek","dicePoint"];
    const goods = value => record(value) && Object.entries(value).every(([name, quantity]) => names.has(name) && count(quantity));
    function validSave(save) {
      if (!record(save) || !numberFields.every(k => finite(save[k])) ||
          !Number.isSafeInteger(save.day) || save.day < 1 ||
          save.health <= 0 || save.health > 100 || save.heat < 0 ||
          !count(save.blocksOwned) || !count(save.carryLimit) ||
          !cities.includes(save.city) || !goods(save.inventory) || !record(save.storage) ||
          !Object.entries(save.storage).every(([place, value]) => cities.includes(place) && goods(value)) ||
          !extraNumbers.every(k => save[k] === undefined || finite(save[k]))) return false;
      if (save.rebuildVersion !== undefined && save.rebuildVersion !== 3) return false;
      if (save.streetStory !== undefined && !sanitizeStory(save.streetStory)) return false;
      if (save.streetRumor !== undefined && !validStreetRumor(save.streetRumor,save.day)) return false;
      if(save.world!==undefined){const w=save.world;if(!record(w)||!worldInt(w.seed,0,4294967295)||!worldInt(w.lastDay,1,save.day)||!worldInt(w.nextDay,w.lastDay+1,100000000)||(w.active!==null&&!worldRecord(w.active))||!Array.isArray(w.history)||w.history.length>24||!w.history.every(worldRecord))return false;}

      if(save.empire!==undefined){
        const e=save.empire;
        if(!record(e)||!record(e.cityBlocks)||!cities.every(p=>count(e.cityBlocks[p])&&e.cityBlocks[p]<=5)||Object.keys(e.cityBlocks).some(p=>!cities.includes(p))||!count(e.legacy)||e.legacy+Object.values(e.cityBlocks).reduce((a,b)=>a+b,0)!==save.blocksOwned||
          !count(e.lastIncomeDay)||e.lastIncomeDay<1||e.lastIncomeDay>save.day||!record(e.stock)||!cities.every(p=>goods(e.stock[p]))||Object.keys(e.stock).some(p=>!cities.includes(p))||
          Object.values(e.stock).some(items=>items['Million Dollar Mixtape']>0)||!['blockTotal','crewTotal','crewUnits','lastBlockIncome','lastCrewIncome'].every(k=>count(e[k])))return false;
      }

      if (save.dicePoint !== undefined && ![0,4,5,6,8,9,10].includes(save.dicePoint)) return false;
      if (save.lastDiceWeek !== undefined && !count(save.lastDiceWeek)) return false;
      if (save.comicUnlocked !== undefined && !count(save.comicUnlocked)) return false;
      if (save.comicLastUnlockDay !== undefined && !Number.isSafeInteger(save.comicLastUnlockDay)) return false;
      if (save.marketLedger !== undefined) {
        if (!record(save.marketLedger) || !cities.every(place =>
          record(save.marketLedger[place]) && catalog.every(({name,addedCatalogItem}) => {
            const e = save.marketLedger[place][name];
            if(e===undefined&&addedCatalogItem)return true;
            return record(e) && finite(e.price) && e.price >= 25 && finite(e.last) &&
              finite(e.momentum) && Array.isArray(e.history) && e.history.length >= 4 &&
              e.history.length <= 10 && e.history.every(n => finite(n) && n >= 25);
          }))) return false;
      } else if (!Array.isArray(save.items) || !save.items.every(e => record(e) &&
        names.has(e.name) && finite(e.price) && finite(e.last) &&
        (e.trend === undefined || finite(e.trend)) &&
        Array.isArray(e.history) && e.history.every(finite))) return false;
      const tip = save.marketManPendingTip;
      if (tip != null && (!record(tip) || !names.has(tip.itemName) || !cities.includes(tip.city) ||
        !finite(tip.triggerDay) || !finite(tip.percent) || ![null,"hit","flat","miss"].includes(tip.outcome))) return false;
      const lock = save.marketManRouteLock;
      if (lock != null && (!record(lock) || !names.has(lock.itemName) || !cities.includes(lock.buyCity) ||
        !cities.includes(lock.sellCity) || !finite(lock.buyCeiling) || !finite(lock.sellFloor) || !count(lock.movesRemaining))) return false;
      return true;
    }
    function parseSave(value) {
      let raw = String(value).trim();
      if (raw.startsWith(prefix)) raw = raw.slice(prefix.length);
      if (raw.length > 250000) throw new Error("Save is too large.");
      const save = JSON.parse(raw, (key, value) => {
        if (["__proto__","constructor","prototype"].includes(key)) throw new Error("Invalid save.");
        return value;
      });
      if (!validSave(save)) throw new Error("This is not a compatible Market Run save.");
      return {raw, save};
    }
    window.marketCloudParseSave = parseSave;
    const summary = save => `Day ${save.day.toLocaleString()} · ${save.city} · Bank ${save.bank.toLocaleString("en-US",{style:"currency",currency:"USD",maximumFractionDigits:0})} · Cash ${save.cash.toLocaleString("en-US",{style:"currency",currency:"USD",maximumFractionDigits:0})}`;
    function openTransfer() {
      if (document.getElementById("saveTransferDialog")) return;
      const fromMenu = start.style.display !== "none";
      const dialog = document.createElement("div");
      dialog.id = "saveTransferDialog";
      dialog.setAttribute("role","dialog");
      dialog.setAttribute("aria-modal","true");
      dialog.setAttribute("aria-label","Save transfer");
      dialog.style.cssText = "position:fixed;inset:0;z-index:2147483646;background:rgba(0,0,0,.92);display:flex;align-items:center;justify-content:center;padding:12px;overflow:auto";
      dialog.innerHTML = `<div style="box-sizing:border-box;width:min(100%,520px);max-height:85dvh;overflow:auto;border:2px solid #d4af37;background:#090909;color:#f4e6a0;border-radius:10px;padding:16px;font:16px/1.4 system-ui;box-shadow:0 0 32px #000">
        <h2 style="font-size:22px;margin:0 0 8px;color:#f4e6a0">SAVE TRANSFER</h2>
        <p style="margin:0 0 12px;color:#ddd">Copy this save code to Notes, or download a backup. Open Save Transfer on the other device or Home Screen app to restore it.</p>
        <div id="transferStatus" role="status" style="font-size:14px;min-height:24px;margin:8px 0;color:#f4e6a0"></div>
        <textarea id="transferCode" aria-label="Save code" spellcheck="false" autocapitalize="off" autocomplete="off" style="width:100%;box-sizing:border-box;min-height:110px;padding:10px;background:#161616;color:#fff;border:1px solid #a78b35;border-radius:5px;font:16px monospace;resize:vertical" placeholder="Paste a copied save code here"></textarea>
        <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:10px">
          <button data-transfer="copy" type="button">Copy save</button><button data-transfer="download" type="button">Download backup</button>
          ${fromMenu ? '<button data-transfer="restore" type="button">Restore save</button><button data-transfer="file" type="button">Open backup</button>' : ''}
          <button data-transfer="close" type="button">Close</button>
        </div>
        <input id="transferFile" type="file" accept=".json,.txt,.pusher,application/json,text/plain" style="display:none">
        <p style="font-size:12px;color:#aaa;margin-bottom:0">Your code stays on your device. Importing only replaces your saved run after confirmation; the previous save is backed up.</p>
        ${fromMenu ? '<button data-transfer="previous" type="button" style="margin-top:8px;display:none">Copy previous save</button>' : ''}
      </div>`;
      document.body.appendChild(dialog);
      const area = dialog.querySelector("#transferCode");
      const status = dialog.querySelector("#transferStatus");
      const setStatus = msg => {status.textContent = msg;};
      for (const b of dialog.querySelectorAll("button")) b.style.cssText += ";min-height:44px;padding:10px 12px;border:1px solid #d4af37;border-radius:5px;background:#191919;color:#f4e6a0;font:700 14px system-ui;cursor:pointer";
      let raw = null;
      try {
        if (!fromMenu && !gameEnded) saveGame(true);
        raw = localStorage.getItem(SAVE_KEY);
        if (raw) {
          const loaded = parseSave(raw);
          area.value = prefix + loaded.raw;
          setStatus(summary(loaded.save));
        } else setStatus("No saved run here yet. Paste a code from your other device.");
        if (fromMenu && localStorage.getItem(backupKey)) dialog.querySelector('[data-transfer="previous"]').style.display = "inline-block";
      } catch { setStatus("Unable to read this saved run. Your existing save has not been changed."); }
      async function copy(value) {
        area.value = value;
        area.focus(); area.select(); area.setSelectionRange(0, area.value.length);
        try {
          if (!navigator.clipboard?.writeText) throw new Error("Clipboard unavailable");
          await navigator.clipboard.writeText(value);
          setStatus("Copied. Paste into Notes or Save Transfer in the other browser.");
        } catch {
          setStatus("Save code selected. Tap Copy in your phone's text menu.");
        }
      }
      dialog.addEventListener("click", async event => {
        const action = event.target.closest("[data-transfer]")?.dataset.transfer;
        if (!action) return;
        try {
          if (action === "close") { dialog.remove(); return; }
          if (action === "file") { dialog.querySelector("#transferFile").click(); return; }
          if (action === "copy" || action === "download" || action === "previous") {
            const stored = localStorage.getItem(action === "previous" ? backupKey : SAVE_KEY);
            if (!stored) throw new Error("No saved run to export.");
            const parsed = parseSave(stored);
            const code = prefix + parsed.raw;
            if (action === "download") {
              const url = URL.createObjectURL(new Blob([code],{type:"text/plain"}));
              const link = document.createElement("a");
              link.href = url; link.download = "Market-Run-Day-" + parsed.save.day + ".pusher.txt";
              document.body.appendChild(link); link.click(); link.remove();
              setTimeout(() => URL.revokeObjectURL(url),10000);
              setStatus("Backup created. Keep the file somewhere safe.");
            } else await copy(code);
            return;
          }
          if (action === "restore" && fromMenu) {
            const imported = parseSave(area.value);
            const existing = localStorage.getItem(SAVE_KEY);
            if (!window.confirm("Restore " + summary(imported.save) + "? " +
              (existing ? "Your current saved run will be backed up before replacement." : "This will create a saved run on this device."))) return;
            if (existing && existing !== imported.raw) localStorage.setItem(backupKey, existing);
            localStorage.setItem(SAVE_KEY, imported.raw);
            window.marketCloudSave?.changed();
            setStatus("Restored! " + summary(imported.save) + ". Close, then tap Continue Saved Run.");
            if (existing && existing !== imported.raw) dialog.querySelector('[data-transfer="previous"]').style.display = "inline-block";
            raw = imported.raw;
          }
        } catch (err) {setStatus(err.message || "Transfer failed. Your previous save was not changed.");}
      });
      dialog.querySelector("#transferFile").addEventListener("change", async event => {
        const file = event.target.files?.[0];
        if (!file) return;
        try {
          if (file.size > 250000) throw new Error("Save file is too large.");
          const imported = parseSave(await file.text());
          area.value = prefix + imported.raw;
          setStatus(summary(imported.save) + ". Tap Restore save to confirm.");
        } catch (err) {setStatus(err.message || "Could not read this file.");}
      });
    }
    const menuButton = document.createElement("button");
    menuButton.type = "button";
    menuButton.className = "startBtn";
    menuButton.textContent = "SAVE TRANSFER";
    menuButton.style.cssText = "font-size:13px;padding:10px;min-height:44px";
    menuButton.addEventListener("click",openTransfer);
    const continueButton = document.getElementById("continueBtn");
    const shortcuts = document.createElement("div");
    shortcuts.style.cssText = "display:flex;gap:8px;align-items:stretch";
    menuButton.style.flex = "1";
    shortcuts.appendChild(menuButton);
    const installButton = document.createElement("button");
    installButton.type = "button";
    installButton.className = "startBtn";
    installButton.textContent = "INSTALL APP";
    installButton.style.cssText = "font-size:13px;padding:10px;min-height:44px;flex:1";
    let installPrompt;
    const installed = () => window.matchMedia?.("(display-mode: standalone)").matches || navigator.standalone === true;
    if (installed()) installButton.style.display = "none";
    window.addEventListener("beforeinstallprompt", event => {
      event.preventDefault();
      installPrompt = event;
    });
    window.addEventListener("appinstalled", () => {
      installPrompt = undefined;
      installButton.style.display = "none";
    });
    installButton.addEventListener("click", async () => {
      if (installPrompt) {
        const prompt = installPrompt;
        installPrompt = undefined;
        try { await prompt.prompt(); return; } catch {}
      }
      // Installation is the browser's decision. No save is changed or moved here.
      alert("Save your run via SAVE TRANSFER first if you plan to switch browsers.\n\n" +
        "iPhone/iPad: open this game in Safari, tap Share, then Add to Home Screen (Open as Web App).\n" +
        "Android: Chrome menu → Install app or Add to Home screen.\n" +
        "PC: Chrome or Edge → menu → Install app.\n\nOpen SAVE TRANSFER in the installed app to restore your code if needed.");
    });
    shortcuts.appendChild(installButton);
    continueButton.after(shortcuts);
    const deck = document.querySelector(".bottom");
    if (deck) {
      const transfer = document.createElement("button");
      transfer.type = "button"; transfer.className = "action";
      transfer.textContent = "SAVE TRANSFER";
      transfer.addEventListener("click",openTransfer);
      deck.appendChild(transfer);
    }
  }

  function installKeyboardSupport() {
    document.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      const target = event.target.closest(".action, .startBtn, .pickCard");
      if (!target) return;
      event.preventDefault();
      target.click();
    });
  }

  window.showPriceHub = showPriceHub;
  window.finishTravelArrival = finishTravelArrival;
  window.recoverLayLow = recoverLayLow;
  window.recoverClinic = recoverClinic;
  window.recoverHospital = recoverHospital;
  window.showMarketMan = showMarketMan;
  window.marketManOfferTip = marketManOfferTip;
  window.marketManAcceptTip = marketManAcceptTip;
  window.marketManCancelTip = marketManCancelTip;
  window.marketManOfferDeal = marketManOfferDeal;
  window.marketManBuyDeal = marketManBuyDeal;
  window.marketManCancelDeal = marketManCancelDeal;
  window.marketManSafePlay = marketManSafePlay;
  window.marketManResolveChaos = marketManResolveChaos;

  function freshBeta(){return {used:[],luckUntil:0,retro:false,hidden:false,doubleStorage:false,freeUntil:0,projection:false,chaosUntil:0,reverseUntil:0,allStorage:false,document:false,games:false,mode:false,sound:false,clueDay:-1};}
  // The private one-use bonus lasts for 30 distinct in-game dates, including redemption day.
  function luckActive(){return Number.isSafeInteger(beta.luckUntil) && day < beta.luckUntil && beta.used.includes('4289');}
  function luckStreetRoll(roll){
    // Some hostile outcomes become ordinary character encounters; risk never disappears.
    return luckActive() && roll < .81 && Math.random() < .45 ? .81 + Math.random() * .19 : roll;
  }
  function betaSignal(item){
    const state=currentState(item.name), hist=state.history; const mid=average(hist);
    return item.price>mid*1.045?'HIGH':item.price<mid*.955?'LOW':'MID';
  }
  function forecast(item){
    const h=item.history.slice(-4), drift=(h[h.length-1]-h[0])/Math.max(1,h.length-1);
    const p=Math.max(25,Math.round(item.price+drift*(beta.projection?3:1)));
    return (beta.projection?'3-day outlook ':'Tomorrow estimate ')+money(p);
  }
  function betaMarketMove(reverse){
    cities.forEach(place=>catalog.forEach(({name})=>{
      const s=marketLedger[place][name], prev=s.history[s.history.length-2]||s.last;
      const move=reverse?-(s.price-prev)*2:s.price*(Math.random()*.44-.22);
      s.price=Math.max(25,Math.round(s.price+move)); s.history[s.history.length-1]=s.price;
      s.momentum=reverse?-s.momentum:(Math.random()*.15-.075);
    }));syncCurrentMarket();
  }
  const codes={
    '2589':()=>bank+=10000000,
    '1989':()=>cash+=5000,
    '4289':()=>beta.luckUntil=day+30,
    '7777':()=>beta.mode=true,
    '0000':()=>heat=0,
    '1999':()=>{beta.retro=true;applyRetro()},
    '1313':()=>beta.hidden=true,
    '4444':()=>beta.doubleStorage=true,
    '8080':()=>{beta.sound=true;applyTape()},
    '2222':()=>beta.freeUntil=day+6,
    '5555':()=>beta.projection=true,
    '6666':()=>{beta.chaosUntil=day+2;betaMarketMove(false)},
    '9999':()=>beta.allStorage=true,
    '1234':()=>beta.document=true,
    '8888':()=>beta.games=true,
    '4321':()=>{beta.reverseUntil=day+2;betaMarketMove(true)}
  };
  function applyRetro(){document.body.classList.toggle('betaRetro',!!beta.retro)}
  const originalAudioMode=setAudioMode;
  function applyTape(){if(beta.sound){const el=document.getElementById('audioBadge');if(el)el.textContent='♪ HIDDEN STREET TAPE';}}
  setAudioMode=function(){originalAudioMode();applyTape();};
  const codeDescriptions={'2589':'$10,000,000 bank','1989':'$5,000 cash','4289':'Good fortune · 30 days','7777':'Secret mode','0000':'Reset heat','1999':'Retro graphics','1313':'Secret hideout','4444':'Double storage','8080':'Secret soundtrack','2222':'Free travel · 7 days','5555':'Future projections','6666':'Market chaos','9999':'All storage','1234':'Mysterious document','8888':'ATM mini-games','4321':'Reverse market trends'};
  function showATM(){
    if(gameEnded||window.marketStreetStory?.pending())return;
    showPanel('ATM','','<div class="betaATM"><div>Balance '+money(bank)+'</div><div>Cash '+money(cash)+'</div><input id="betaPin" inputmode="numeric" maxlength="4" pattern="[0-9]*" autocomplete="off" placeholder="Enter PIN" aria-label="Enter PIN" type="password"><div class="betaKeypad">'+['1','2','3','4','5','6','7','8','9','⌫','0','ENTER'].map(k=>'<button data-pin="'+k+'">'+k+'</button>').join('')+'</div><div id="betaATMStatus" role="status"></div></div>','<button onclick="deposit()">Deposit</button><button onclick="withdraw()">Withdraw</button>'+(beta.games?'<button onclick="betaMiniGame()">Games</button>':'')+(beta.document?'<button onclick="betaMystery()">Document</button>':'')+'<button onclick="closePanel()">Back</button>','Bank');
    const input=document.getElementById('betaPin');
    if(beta.games||beta.mode){const b=document.createElement('button');b.textContent='After hours';b.onclick=()=>{if(!gameEnded)openHideout(true)};input.closest('.comic').append(b)}
    if(beta.document){const b=document.createElement('button');b.textContent='Read found note';b.onclick=betaMystery;input.closest('.comic').append(b)}
    document.querySelectorAll('[data-pin]').forEach(el=>el.onclick=()=>{const k=el.dataset.pin;if(k==='ENTER')submitATM();else if(k==='⌫')input.value=input.value.slice(0,-1);else if(input.value.length<4)input.value+=k;});
    input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();submitATM();}});
  }
  function bankTransfer(kind, raw){
    if(kind!=="deposit" && kind!=="withdraw")return {ok:false,message:"Invalid transaction."};
    if(!/^\d+$/.test(raw))return {ok:false,message:"Enter a whole dollar amount."};
    const amount=Number(raw);
    if(!Number.isSafeInteger(amount)||amount<=0)return {ok:false,message:"Enter a positive whole dollar amount."};
    const from=kind==="deposit"?cash:bank, to=kind==="deposit"?bank:cash;
    if(amount>from)return {ok:false,message:kind==="deposit"?"Not enough cash.":"Not enough in bank."};
    if(!Number.isSafeInteger(to+amount))return {ok:false,message:"Amount exceeds the account limit."};
    if(kind==="deposit"){cash-=amount;bank+=amount;}else{bank-=amount;cash+=amount;}
    saveGame(false);
    log((kind==="deposit"?"Deposited ":"Withdrew ")+money(amount),"good");
    return {ok:true,message:"Transaction complete."};
  }
  function showBankAmount(kind){
    if(gameEnded)return;
    const title=kind==="deposit"?"DEPOSIT":"WITHDRAW";
    const statusId="betaBankStatus";
    const available=kind==="deposit"?cash:bank;
    showPanel(title,"",'<div class="betaATM"><div>Balance '+money(bank)+'</div><div>Cash '+money(cash)+'</div><p>Available '+money(available)+'</p><input id="betaAmount" inputmode="numeric" maxlength="15" autocomplete="off" placeholder="Enter amount" aria-label="Amount in dollars"><div class="betaKeypad">'+['1','2','3','4','5','6','7','8','9','⌫','0','ENTER'].map(k=>'<button type="button" data-amount-key="'+k+'">'+k+'</button>').join('')+'</div><div id="'+statusId+'" role="status" aria-live="polite"></div></div>','<button id="bankAll" type="button">All available</button><button onclick="showATM()">Back to ATM</button>','Bank');
    const input=document.getElementById("betaAmount"),status=document.getElementById(statusId);
    let completed=false;
    const submit=()=>{
      if(completed)return;
      const result=bankTransfer(kind,input.value.trim());
      if(!result.ok){status.textContent=result.message;return;}
      completed=true;input.value="";renderAll();
      // Do not replace a milestone or game-over screen.
      if(document.getElementById("betaAmount")){showATM();document.getElementById("betaATMStatus").textContent=result.message;}
    };
    document.querySelectorAll("[data-amount-key]").forEach(button=>button.onclick=()=>{
      const k=button.dataset.amountKey;status.textContent="";
      if(k==="ENTER")submit();else if(k==="⌫")input.value=input.value.slice(0,-1);else if(input.value.length<15)input.value+=k;
    });
    document.getElementById("bankAll").onclick=()=>{input.value=String(Math.floor(available));status.textContent="";};
    input.addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();submit();}});
  }
  deposit=function(){showBankAmount("deposit");};
  withdraw=function(){showBankAmount("withdraw");};
  function submitATM(){
    const input=document.getElementById('betaPin');if(!input)return;
    const pin=input.value;input.value='';
    const status=document.getElementById('betaATMStatus');
    if(!Object.hasOwn(codes,pin)||beta.used.includes(pin)){status.textContent='Transaction complete.';return;}
    beta.used.push(pin);codes[pin]();
    saveGame(false); // Store the reward and the redemption together before any navigation or new panel.
    if(pin==='8080'){applyTape();const tape=document.getElementById('voicePlaya');if(tape){tape.currentTime=0;tape.play()?.catch(()=>{})}}
    renderAll(); // may open the rank milestone; do not cover it
    if(document.getElementById('betaPin')){showATM();document.getElementById('betaATMStatus').textContent='Transaction complete.';}
  }
  function betaMystery(){showPanel('MYSTERIOUS DOCUMENT','','A torn note. Someone has been watching the markets.','<button onclick="showATM()">Back</button>','Cutscene');}
  function betaCutscene(overlay,title,tag){
    if(title==='YOU BECAME THE PU$HER'){
      const btn=document.createElement('button');btn.textContent='ONE PU$HER TO ANOTHER';btn.onclick=showCodeDocument;overlay.querySelector('.comic').append(btn);return;
    }
    window.marketTimes?.decorate(overlay,title,tag,day,city);
  }
  function showCodeDocument(){
    if(!empireWinSeen)return;
    const doc='<div class="betaPaper"><h3>One Pu$her to Another</h3>'+Object.entries(codeDescriptions).map(([pin,desc])=>'<div>'+pin+' — '+desc+'</div>').join('')+'</div>';
    showPanel('ONE PU$HER TO ANOTHER','',doc,'<button onclick="closePanel();renderAll()">Keep Living</button>','Earned document');
  }
  function storageLimit(){return beta.doubleStorage?120:60;}
  function remoteTake(i){
    if(gameEnded||!beta.allStorage||window.marketStreetStory?.pending()||!Number.isInteger(i)||!cities[i])return;
    const place=cities[i],stock=storage[place]||{};
    let space=Math.max(0,effectiveCarryLimit()-goodsCount(inventory));
    for(const k of Object.keys(stock)){
      if(!catalog.some(x=>x.name===k&&!x.fictionalContraband))continue;
      const n=Math.min(space,stock[k]);stock[k]-=n;space-=n;
      if(n){inventory[k]=(inventory[k]||0)+n;delete lots[k]}
      if(!stock[k])delete stock[k]
    }
    renderAll();openStorage();
  }
  function showStorageNetwork(){
    if(!beta.allStorage||gameEnded)return;
    const opts=cities.map((place,i)=>'<div class="betaStorageRow"><strong>'+place+'</strong><span>'+goodsCount(storage[place]||{})+' stored</span><button onclick="remoteTake('+i+')">Retrieve merchandise</button></div>').join('');
    showPanel('STORAGE NETWORK',storageBg[city],opts,'<button onclick="closePanel()">Back</button>','Storage');
  }
  const originalStore=storeGoods;
  storeGoods=function(){if(goodsCount(storage[city]||{})+goodsCount(inventory)>storageLimit()){showPanel('STORAGE FULL',storageBg[city],'Storage capacity '+storageLimit()+'. Retrieve items to make room.','<button onclick="closePanel()">Back</button>','Storage');return}originalStore()};
  function installATM(){
    const deck=document.querySelector('.bottom');
    if(!deck)return;
    const btn=document.createElement('button');btn.type='button';btn.id='atmBtn';btn.className='action';btn.textContent='ATM';btn.onclick=showATM;deck.append(btn);
    const note=document.createElement('button');note.type='button';note.id='codeNote';note.className='action';note.textContent='HANDWRITTEN NOTE';note.onclick=()=>{if(empireWinSeen)showCodeDocument()};note.hidden=true;deck.append(note);
    const prev=renderAll;renderAll=function(){prev();note.hidden=true;};
  }
  Object.assign(window,{showATM,showCodeDocument,showStorageNetwork,remoteTake,betaMystery});

  syncCurrentMarket();
  {const deck=document.querySelector(".bottom");if(deck){const b=document.createElement("button");b.type="button";b.id="empireBtn";b.className="action";b.textContent="EMPIRE / CREWS";b.onclick=showEmpire;deck.append(b);const news=document.createElement("button");news.type="button";news.id="worldNewsBtn";news.className="action";news.textContent="WORLD NEWS";news.onclick=showWorldDesk;deck.append(news)}}
  addGameBar();
  installATM();
  updateActionDeck();
  updateHandbook();
  installComedianTestMode();
  installMarketManTestMode();
  installKeyboardSupport();
  /* Saves automatically; no entrance management shortcuts. */
  document.querySelectorAll('[onclick="manualSave()"]').forEach(el=>el.remove());
  groupActionDeck();
  jumpToGamePart("marketWrap");
})();
