/* Fictional editorial materials. No changes to original story or location art. */
(()=>{
 const regular=[
 ['ROOM FOR RENT','Quiet building. Weekly rates. Ask for apartment 4B.'],
 ['RECORD COLLECTORS','Rare vinyl and cassette tapes. Catalogue available.'],
 ['LOST & FOUND','Black leather wallet. Claim ticket 1234.'],
 ['HELP WANTED','Overnight warehouse attendant. Employment reference 4444.'],
 ['APARTMENTS','One-bedroom above corner grocery. $375 monthly. References required.'],
 ['USED CARS','1986 Buick Regal. Runs good. Needs brakes. $850 OBO.'],
 ['HELP WANTED','Dishwasher needed. Evening shifts. Apply in person.'],
 ['LOST DOG','Brown terrier answers to Louie. Reward offered.'],
 ['PERSONALS','To the woman in the red coat at the diner. Coffee again?'],
 ['GARAGE SALE','Furniture, tools, lamps and old radios. Saturday only.'],
 ['REPAIR SHOP','Televisions, VCRs and stereos. Service ticket 4321.'],
 ['LIVE JAZZ','Friday night at the Blue Lantern. $5 cover. Doors at 8.'],
 ['TAILORING','Suit alterations. Same-day hems. Reasonable prices.'],
 ['MIDNIGHT MOTORS','Used cars. Honest prices. Open until midnight.'],
 ['BLUE LANTERN','Private mechanical arcade. Admission reference 6037. Even before the PU$HER.'],
 ['CORNER MARKET','Fresh bread at 6. Coffee all day.'],
 ['RECORD FAIR','Sunday, 10 to 4. Traders welcome.'],
 ['PHOTO LAB','One-hour developing. Album prints available.'],
 ['MUSIC LESSONS','Piano, guitar and drums. Beginners welcome.'],
 ['THE POSSE','Nightline referral 7312. Daily in-game bank deposits.']
 ];
 const editions=[
 ['COIN COLLECTION','Estate sale. Rare coins and old currency. Collection reference 1989.'],
 ['GARAGE SPACE','Private storage. Two units available. Lease reference 4444.'],
 ['LATE-NIGHT RADIO','Underground recordings. Independent artists. Catalogue 8080.'],
 ['CAB SERVICE','Reliable rides. Weekly arrangements available. Account 2222.'],
 ['MISSING PERSONALS','Looking for an old friend from the neighborhood. Reply to Box 1313.'],
 ['AUTO REPAIR','Classic cars serviced. Ask about work order 4321.'],
 ['ARCADE MACHINES','Closing sale. Eight machines available. Lot 8888.'],
 ['ESTATE AUCTION','Unclaimed personal belongings. Lot 1234.'],
 ['VIDEO EXCHANGE','Entire VHS collection for sale. Ask for catalogue 1999.'],
 ['PRIVATE COLLECTION','Rare merchandise. Viewing by appointment. Box 7777.'],
 ['ELECTRONICS','Used pagers. Good condition. Cash only. Ref. 2589.'],
 ['CLOCK & WATCH REPAIR','Winding keys, replacement straps and cleanings. Collect work order 4289.']
 ];
 const mixtape=['WANTED — RARE CASSETTES','Private collector seeking an original pressing of the legendary Million Dollar Mixtape. Condition unimportant. Authenticity essential. Reply to Box 5555.'];
 const locations=cities.slice();
 const mod=(n,m)=>((n%m)+m)%m;
 const listing=([heading,body])=>'<article class="mt-listing"><b>'+heading+'</b><p>'+body+'</p></article>';
 function classifieds(day,city,local=false){
  const offset=mod(day+locations.indexOf(city)*3+(local?9:0),regular.length);
  let list=Array.from({length:9},(_,i)=>regular[mod(offset+i*3,regular.length)]);
  list.splice(3,0,editions[mod(Math.floor(day/3)+locations.indexOf(city)+(local?4:0),editions.length)]);
  if(mod(day+locations.indexOf(city)+(local?1:0),7)===0)list.splice(8,1,mixtape);
  return '<div class="mt-classifieds">'+list.map(listing).join('')+'</div>';
 }
 function cassette(){return '<div class="mt-cassette"><div class="mt-cassette-label">MILLION DOLLAR<br>MIXTAPE <small>VOL. 01 · SIDE A</small></div><div class="mt-reels"><i></i><span></span><i></i></div><div class="mt-cassette-foot">GOLDEN ERA RECORDS · STEREO</div></div>';}
 function insert(){return '<div class="mt-comic-insert"><header>GOLDEN ERA RECORDS</header><strong>THE SOUND OF THE STREETS.</strong>'+cassette()+'<h3>MILLION DOLLAR MIXTAPE</h3><p>Original pressing wanted. Send collector inquiries to Box 5555.</p><hr><div class="mt-smallprint">Also buying vinyl, sleeves and vintage stereo gear. Catalogues available. Prices subject to change.</div><footer>INDEPENDENT MUSIC EXCHANGE · EST. 1974</footer></div>';}
 const props=[
 ['THE POSSE','REF. 7312 · DAILY BANK','cab'],['GOLDEN ERA RECORDS','CAT. 8080','record'],['MIDNIGHT MOTORS','WORK ORDER 4321','ticket'],['CITY PARKING','PERMIT 0000','ticket'],['NIGHTLINE CAB','UNIT 2222','cab'],['BLUE LANTERN','6037 · SECRET SLOTS','ticket'],['LATE SHOW VIDEO','CAT. 1999','record'],['STREET POST','DELIVERY 1234','ticket'],['PUBLIC PARKING','TICKET 0000','ticket'],['STORAGE SERVICE','UNIT 9999','cab'],['MARKET EXCHANGE','LOT 6666','ticket']
 ];
 function decorate(overlay,title,tag,day,city){
  const image=overlay.querySelector('.comic > img');
  if(!image||!/Comic Event|Rare Street Contact|Street (Luck|Karma|Threat|Danger|Pressure)|Cutscene|Street Contact|Empire Milestone|Legend Milestone/i.test(tag))return;
  const seed=mod(day*7+locations.indexOf(city)*3+Array.from(title).reduce((a,b)=>a+b.charCodeAt(0),0),props.length);
  const prop=props[seed];const frame=document.createElement('div');frame.className='mt-scene-frame';
  image.before(frame);frame.append(image);const label=document.createElement('div');label.className='mt-scene-prop mt-prop-'+prop[2];label.innerHTML='<span>'+prop[0]+'</span><b>'+prop[1]+'</b>';frame.append(label);
 }
 window.marketTimes={classif:classifieds,insert,cassette,decorate};
})();
