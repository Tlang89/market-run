'use strict';
const $=id=>document.getElementById(id),money=n=>(n<0?'−':'')+'$'+Math.abs(n).toLocaleString('en-US');
const host=location.search==='?run'&&parent!==window?parent.firstPlateHost:null;
const key='firstPlate.practice.1';
function fresh(){return {day:1,index:4,cash:3000,r:{city:'New York',ops:Plate.clean(),services:0,ledger:[],profit:0,reputation:50,lastServiceDay:0}}}
function read(){
 if(host)return host.read();
 try{let v=JSON.parse(localStorage.getItem(key));if(v?.r?.ops&&Array.isArray(v.r.ledger)){v.r.ops=Plate.clean(v.r.ops);return v}}catch{}
 return fresh()
}
let state=read(),tab='Service',order=0,book=0,busy=false,shift=null;
const panel=$('panel'),footer=document.querySelector('footer'),modal=document.querySelector('dialog');
function quote(){return Plate.plan(state.r,state.day,state.index)}
function prepare(){
 const q=quote();book=Math.min(q.seats,q.bookings);
 if(q.e===3&&q.seats<20)book=0;
 order=Math.max(0,Math.min(q.seats,q.kitchen,book+q.walk)-state.r.ops.stock)
}
function save(){
 if(host){state=host.read();return}
 try{localStorage.setItem(key,JSON.stringify(state))}catch{$('notice').textContent='Practice saving unavailable in this browser.'}
}
function row(label,hint,action){return '<div class="row"><div><b>'+label+'</b><div class="sub">'+hint+'</div></div>'+action+'</div>'}
function btn(id,label,off=false){return '<button data-act="'+id+'" '+(off?'disabled':'')+'>'+label+'</button>'}
function step(id,v,min,max,name){
 return '<div class="line"><button aria-label="Decrease '+name+'" data-act="'+id+'-" '+(v<=min?'disabled':'')+'>−</button><b>'+v+'</b><button aria-label="Increase '+name+'" data-act="'+id+'+" '+(v>=max?'disabled':'')+'>+</button></div>'
}
function msg(title,desc,chef=false){
 return '<aside><img alt="" src="'+(chef?'comedian-combat-portrait.png':'market_man.png')+'"><div><b>'+title+'</b><p>'+desc+'</p></div></aside>'
}
function display(){
 const {day,r,cash,index}=state,m=r.ops,q=quote();
 book=Math.min(Math.max(0,book),Math.min(q.bookings,q.seats));if(q.e===3&&book!==20)book=0;
 order=Math.min(Math.max(0,order),60-m.stock);
 const t=Plate.service(r,day,index,{order,book});
 $('place').textContent=(host?r.city:'Practice')+' • Day '+day;
 $('back').textContent=host?'Exit':'Help';
 $('metrics').innerHTML='<span>'+money(cash)+' cash</span><span>Rep '+r.reputation+'/100</span><span>'+m.satisfaction+'% happy</span>';
 $('room').textContent=q.seats+' seats · kitchen can serve '+q.kitchen+' guests';
 $('restaurant-art').src='extra-scenes/first-plate-dining.webp';$('restaurant-art').alt='The First Plate dining room';
 $('metrics').innerHTML='<span>'+money(cash)+' cash</span><span>Reputation '+r.reputation+'/100</span><span>'+m.satisfaction+'% satisfied</span>';
 document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));
 let html='';
 if(tab==='Service'){
 html=msg(q.event,q.note,q.e===2||q.e===4)+
 '<section class="ticket-desk"><h2>Tonight’s reservation book</h2><p>Set the menu price, accept guests and stock the kitchen. When you open the doors, work your service tickets at the pass.</p><div class="ticket-paper"><div class="ticket-head"><strong>THE FIRST PLATE</strong><span>DAY '+day+'</span></div><div class="ticket-line"><span>Reservations accepted</span><b>'+book+'</b></div><div class="ticket-line"><span>Expected walk-ins</span><b>'+q.walk+'</b></div><div class="ticket-line"><span>Seats / kitchen capacity</span><b>'+q.seats+' / '+q.kitchen+'</b></div><hr><div class="ticket-line"><span>Portions on hand</span><b>'+(m.stock+order)+'</b></div><div class="ticket-line"><span>Estimated guests served</span><b>'+t.served+'</b></div></div></section>'+
 row('Menu price ($)','About '+q.walk+' walk-ins',step('price',m.price,18,64,'menu price'))+
 row('Reservations',q.bookings+' requested · '+(q.e===3?'group of 20':q.seats+' seats'),q.e===3?btn('party',book?'Decline group':q.seats<20?'Expand first':'Book 20',q.seats<20):step('book',book,0,Math.min(q.seats,q.bookings),'bookings'))+
 row('Buy portions',money(q.cost)+' each · '+m.stock+' in stock',step('order',order,0,60-m.stock,'order'))+
 row('Tonight’s costs','Rent '+money(q.rent)+' · Payroll '+money(q.pay)+' · Food '+money(order*q.cost),'<b>'+money(t.expense)+'</b>')+
 '<article><p>'+ (t.miss?'You may miss '+t.miss+' reservations. Add portions or staff before opening. ':'Your current plan can cover the accepted reservations. ')+'Unused stock spoils by '+(q.broken?50:15)+'% overnight.</p></article>';
 if(q.broken)html+=row('Cooler down','Repair before service',btn('repair','Fix · $95',cash<95))
 }else if(tab==='Team'){
 html=msg('The Market Man · GM','“I hired him as a chef. Still my friend, still won’t let me touch his knives.”')+
 msg('The Comedian · Executive chef','“He ran the place. I ran the kitchen. Some things never change.”',true)+
 row('Shift staff','Hire $60 · $42 per shift',step('staff',m.staff,0,6,'staff'))+
 row('Daily payroll','Includes $35 for the leads',money(q.pay))+
 '<article><p>Each extra employee covers six more guests. Reducing the team lets an employee go immediately. Your chef and manager stay.</p></article>'+
 row('Manager service',host?'On days you’re out making runs':'Preview one automated shift',btn('auto',host?(m.auto?'On · Pause':'Off · Enable'):'Try a day'))+
 '<article><p>The Market Man buys his own supplies and banks 70% of the profit from unattended shifts. He skips unprofitable nights. Your own services pay into cash.</p></article>'
 }else if(tab==='Room'){
 const expand=750*(m.room+1),decor=375*(m.decor+1);
 html=msg('The dining room','More seats bring larger parties. Renovations bring more walk-ins.')+
 row(q.seats+' seats','Add eight seats · $22 more rent',btn('expand',m.room===3?'Max size':money(expand),m.room===3||cash<expand))+
 row('Décor · '+m.decor+'/3','Renovate for better reviews',btn('decorate',m.decor===3?'Complete':money(decor),m.decor===3||cash<decor))+
 row('Cooler · '+(q.broken?'down':m.wear+'% wear'),'Failure cuts kitchen capacity',btn('repair','Fix · '+money(q.repair),!m.wear||cash<q.repair))+
 '<article><p>Repairs, hiring and renovations are paid immediately. They count toward lifetime profit.</p></article>'
 }else{
 html='<h2>Restaurant ledger</h2>'+row('Lifetime net',r.services+' shifts · includes upgrades',money(r.profit))+row('Manager earnings','Included in lifetime net',money(m.profitAuto))+
 (r.ledger.slice().reverse().map(l=>row('Day '+l.day,l.served+' guests served','<b class="'+(l.net>=0?'gain':'loss')+'">'+money(l.net)+'</b>')).join('')||'<p>Run your first dinner to start the ledger.</p>')+
 (host?'':'<br>'+btn('reset','Reset practice'))
 }
 panel.innerHTML=html;
 footer.innerHTML='<div><small>'+(cash<t.expense?'Short on cash':'Est. shift net')+'</small><br><b class="'+(cash<t.expense||t.net<0?'loss':'gain')+'">'+money(cash<t.expense?cash-t.expense:t.net)+'</b></div>'+btn(tab==='Service'?'serve':'return',tab==='Service'?'Open doors · +1 day':'Plan service',busy||(tab==='Service'&&cash<t.expense));
}
function report(html,action='Continue'){
 $('receipt').innerHTML=html;$('ok').textContent=action;modal.showModal()
}
$('ok').onclick=()=>modal.close();
$('back').onclick=()=>host?host.close():report('<h2>Owner’s desk</h2><p>This practice restaurant has its own cash and save. Set a price, take bookings and buy enough portions for the crowd. Your crew handles cooking and table service.</p><p>Hire for rushes, check your cooler and reinvest in the room. Your Market Run money stays separate.</p>');
// Actual tickets are derived from the committed service, never a separate prize or simulation.
// The parent remains the only authority that charges food/payroll, pays net and advances a day.
function createTickets(t){
 const tickets=[];let left=t.served, reserved=Math.min(t.served,t.book),next=1;
 const add=(count,kind)=>{while(count>0){const size=Math.min(count,4);tickets.push({id:next++,size,kind,status:'pending'});count-=size;left-=size}};
 add(reserved,'Reservation');add(Math.max(0,left),'Walk-in');
 return tickets;
}
function displayTickets(){
 const {t,day,tickets}=shift,served=tickets.filter(x=>x.status==='served').reduce((n,x)=>n+x.size,0);
 const next=tickets.find(x=>x.status!=='served');
 $('place').textContent=(host?state.r.city:'Practice')+' • Day '+day;
 $('room').textContent=next?'Dinner service · ticket '+String(next.id).padStart(2,'0'):'Dinner service · all tickets served';
 $('restaurant-art').src='extra-scenes/first-plate-pass.webp';$('restaurant-art').alt='Plated meals waiting at the restaurant kitchen pass';
 $('metrics').innerHTML='<span>'+served+' of '+t.served+' served</span><span>'+tickets.filter(x=>x.status==='served').length+' of '+tickets.length+' tickets closed</span>';
 document.querySelectorAll('nav button').forEach(b=>b.disabled=true);
 panel.innerHTML='<section class="ticket-desk"><h2>Service at the pass</h2><p>The shift is recorded in your books. Fire each ticket, then serve the table when it is ready.</p><div class="service-progress" aria-live="polite">'+served+' guests served<progress max="'+Math.max(1,t.served)+'" value="'+served+'"></progress></div>'+
 (t.miss?'<div class="ticket-warning">'+t.miss+' reserved guests could not be served. Check the closeout and plan extra capacity next time.</div>':'')+
 (t.demand>t.served?'<p>'+ (t.demand-t.served)+' guests left without service tonight.</p>':'')+
 '<div class="ticket-tray">'+tickets.map(x=>{
 const active=x===next,label=x.status==='served'?'SERVED':x.status==='ready'?'READY AT PASS':active?'ORDER IN':'WAITING';
 return '<article class="ticket-paper" data-status="'+(x.status==='served'?'served':active?'active':'pending')+'"><div class="ticket-head"><strong>TABLE '+String(x.id).padStart(2,'0')+'</strong><span class="ticket-status">'+label+'</span></div><div class="ticket-line"><span>'+x.kind+'</span><b>'+x.size+' guests</b></div><hr><div class="ticket-line"><span>Chef’s menu</span><b>× '+x.size+'</b></div><p>'+ (x.status==='served'?'Delivered · ticket closed':x.status==='ready'?'Plated and waiting at the pass':'Prepare '+x.size+' meals for this table')+'</p>'+
 (x.status==='served'?'':active?btn('ticket-'+x.id,x.status==='ready'?'Serve table':'Send ticket to kitchen'):'<button disabled>Waiting for previous ticket</button>')+'</article>'
 }).join('')+'</div>'+(tickets.length?'':'<p>No meals were served tonight. Review the closeout to see what went wrong.</p>')+'</section>';
 footer.innerHTML='<div><small>Service tickets</small><br><b>'+served+' / '+t.served+' served</b></div>'+btn('close-shift','Close out service',!!next);
}
function finishShift(){
 if(!shift||shift.tickets.some(x=>x.status!=='served'))return;
 const {t,day}=shift;shift=null;busy=false;document.querySelectorAll('nav button').forEach(b=>b.disabled=false);prepare();display();
 report('<small>Day '+day+' • Closeout</small><h2>'+money(t.net)+' shift net</h2>'+row('Served '+t.served+' of '+t.demand,t.miss+' bookings missed · '+t.spoil+' spoiled',t.score+'% happy')+row('Sales',money(t.tips)+' tips included',money(t.sales+t.tips))+row('Expenses','Payroll, rent and food',money(t.expense))+msg('The Comedian',t.score>=85?'“I cooked. He counted. You get the credit.”':'“Next time, give the line a little breathing room.”',true),'Plan day '+state.day)
}
function serve(){
 if(busy)return;
 const {r,day,index}=state;
 let t;
 if(host){t=host.serve({order,book},day);if(!document.defaultView?.frameElement?.isConnected)return}
 else{
 t=Plate.service(r,day,index,{order,book,noise:Math.floor(Math.random()*7)-3});
 if(t.expense>state.cash)return;
 Plate.post(r,t);state.cash+=t.net;state.day++;state.index=(state.index+7)%17
 }
 if(!t){$('notice').textContent='Service unavailable. Check cash and reopen the restaurant.';return}
 busy=true;save();shift={t,day,tickets:createTickets(t)};displayTickets();
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||b.disabled)return;
 if(shift){
  const act=b.dataset.act;
  if(act==='close-shift'){finishShift();return}
  if(act?.startsWith('ticket-')){
   const next=shift.tickets.find(x=>x.status!=='served');if(!next||String(next.id)!==act.slice(7))return;
   next.status=next.status==='pending'?'ready':'served';displayTickets();panel.querySelector('[data-status="active"] button')?.focus({preventScroll:true});document.querySelector('[data-status="active"]')?.scrollIntoView?.({block:'nearest'});return
  }
  return
 }
 if(busy)return;
 if(b.dataset.tab){tab=b.dataset.tab;display();return}
 let a=b.dataset.act;if(!a)return;
 $('notice').textContent='';
 if(a==='serve'){serve();return}
 const m=state.r.ops;
 if(a==='return')tab='Service';
 else if(a==='party')book=book?0:20;
 else if(a.startsWith('order'))order+=a.endsWith('+')?1:-1;
 else if(a.startsWith('book'))book+=a.endsWith('+')?1:-1;
 else if(a==='reset'){if(!confirm('Reset this practice restaurant only?'))return;state=fresh();tab='Service';prepare()}
 else if(a==='auto'&&!host){
 m.auto=true;let n=Plate.passive(state.r,state.day,state.index);m.auto=false;state.cash+=n;state.day++;prepare();
 report('<h2>Manager’s report</h2><p>'+(n?money(n)+' earned in practice. In a run, this goes to your bank.':'The Market Man skipped a shift that wouldn’t turn a profit.')+'</p>')
 }else{
 a=({'price+':'raise','price-':'lower','staff+':'hire','staff-':'fire'})[a]||a;
 const cost=host?host.manage(a,state.day):Plate.manage(state.r,state.day,state.index,a,state.cash);
 if(cost===null){$('notice').textContent='Unable to make that change. Check available cash.';return}
 if(!host)state.cash-=cost
 }
 save();display()
});
prepare();display();
