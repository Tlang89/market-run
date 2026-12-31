window.Plate=(()=>{
 const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
 const int=(v,a,b,f)=>Number.isSafeInteger(v)?clamp(v,a,b):f;
 function clean(p={}){
  p=p||{};
  return {staff:int(p.staff,0,6,2),price:int(p.price,18,64,34),stock:int(p.stock,0,60,0),room:int(p.room,0,3,0),wear:int(p.wear,0,100,8),decor:int(p.decor,0,3,0),auto:p.auto===true,lastAuto:int(p.lastAuto,0,40000,0),satisfaction:int(p.satisfaction,0,100,80),profitAuto:int(p.profitAuto,0,1e9,0)}
 }
 const events=['Opening night','A critic is coming','A cook called in sick','A party of 20 called','The cooler is leaking','Supplier shortage','A difficult regular','Late dinner rush','Quiet evening','A sold-out show nearby'];
 const notes=['The Market Man hired The Comedian as a chef. Years later, they’re still friends.','A great shift earns twice the reputation. A bad one hurts twice as much.','One fewer cook tonight. Extra staff can cover the line.','Reserve 20 seats for the group or stay open for walk-ins.','Fix it before dinner or lose eight portions of kitchen capacity.','Ingredients cost twice as much. Use your reserves if you have them.','Leave room for attentive service. A full house risks a complaint.','Expect ten extra walk-ins.','Fewer walk-ins tonight. Adjust orders to avoid spoilage.','The theater crowd adds eight walk-ins.'];
 function plan(r,day,market){
  const m=clean(r.ops),e=r.services===0?0:1+((day*7+3)%9);
  const seats=16+m.room*8;
  const cost=(5+Math.round(market/2)+day%3)*(e===5?2:1);
  const bookings=e===3?20:Math.min(seats,Math.max(0,4+Math.floor(r.reputation/10)+(day%3)*2-Math.max(0,Math.floor((m.price-36)/3))));
  const walk=Math.max(1,Math.round(9+r.reputation/10+m.decor*2-(m.price-30)*.7+([0,0,0,0,0,0,0,10,-7,8][e])));
  const broken=m.wear>=80||(e===4&&m.wear>0);
  const kitchen=Math.max(2,10+6*m.staff-(e===2?6:0)-(broken?8:0));
  return {seats,kitchen,cost,bookings,walk,broken,e,event:e===4&&!broken?'Cooler restored':events[e],note:e===4&&!broken?'The kitchen is back at full capacity.':notes[e],rent:55+m.room*22,pay:42*m.staff+35,repair:broken?95:45}
 }
 function service(r,d,index,input){
  const m=clean(r.ops),q=plan(r,d,index);
  input=input||{};
  const order=int(input.order,0,60-m.stock,0),requested=int(input.book,0,Math.min(q.bookings,q.seats),0),book=q.e===3?(requested===20&&q.seats>=20?20:0):requested;
  const prepared=m.stock+order,limit=Math.min(prepared,q.seats,q.kitchen);
  const demand=book+Math.max(0,q.walk+int(input.noise,-3,3,0));
  const served=Math.min(limit,demand),miss=Math.max(0,book-served);
  const score=clamp(98-8*miss-Math.max(0,served-(m.staff*6+5))*4-(q.broken?16:0)-(q.e===6&&served>q.seats*.8?20:0)-Math.min(15,(demand-served)*2)+m.decor*3,0,100);
  const tips=Math.floor(served*m.price*(score>=90?.12:score>=75?.06:0)),sales=served*m.price;
  const expense=q.rent+q.pay+order*q.cost;
  const net=sales+tips-expense,remaining=prepared-served,spoil=Math.ceil(remaining*(q.broken?.5:.15));
  const change=(score>=85&&served>=6?3:score<65||served<4?-4:0)*(q.e===1?2:1);
  return {day:d,prepared,served,net,expense,sales,tips,spoil,score,change,demand,order,book,miss}
 }
 function post(r,t){
  const m=r.ops;
  m.stock=t.prepared-t.served-t.spoil;m.wear=clamp(m.wear+5+Math.floor(t.served/3),0,100);m.satisfaction=t.score;
  r.services++;r.lastServiceDay=t.day;r.profit+=t.net;r.reputation=clamp(r.reputation+t.change,0,100);
  r.ledger.push({day:t.day,prepared:t.prepared,served:t.served,net:t.net});r.ledger=r.ledger.slice(-20)
 }
 function manage(r,d,index,command,funds){
  const m=r.ops,q=plan(r,d,index);
  const op={
   hire:['staff',1,6,60],fire:['staff',-1,0,0],raise:['price',2,64,0],lower:['price',-2,18,0],
   expand:['room',1,3,750*(1+m.room)],decorate:['decor',1,3,375*(1+m.decor)],repair:['wear',-m.wear,0,q.repair]
  }[command];
  if(command==='auto'){m.auto=!m.auto;return 0}
  if(!Array.isArray(op))return null;
  const [key,delta,bound,cost]=op;
  if(cost>funds||!delta||(delta>0?m[key]>=bound:m[key]<=bound))return null;
  m[key]=delta>0?Math.min(bound,m[key]+delta):Math.max(bound,m[key]+delta);r.profit-=cost;return cost
 }
 function passive(r,d,index){
  if(!r?.ops?.auto||d<=r.lastServiceDay||d<=r.ops.lastAuto)return 0;
  const m=r.ops;m.lastAuto=d;
  const q=plan(r,d,index);
  const served=Math.min(q.seats,q.kitchen,q.walk+(q.e===3&&q.seats<20?0:q.bookings));
  const repair=q.broken?q.repair:0;
  const net=Math.floor((served*(m.price-q.cost)-q.rent-q.pay-repair)*.7);
  if(net<=0)return 0;
  if(repair)m.wear=0;
  m.profitAuto+=net;
  // The manager buys fresh ingredients independently of the owner's stock.
  post(r,{prepared:m.stock+served,served,spoil:0,score:85,change:0,day:d,net});
  r.ledger.at(-1).prepared=served;return net
 }
 return {clean,plan,service,post,manage,passive}
})();
