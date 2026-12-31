(()=>{
 const c=document.querySelector('canvas'),g=c.getContext('2d');
 const pos=(x,y,z=0)=>[Math.round(180+(x-y)*16),Math.round(29+(x+y)*8-z)];
 function paint(points,color){
  g.fillStyle=color;g.beginPath();for(const p of points)g.lineTo(...pos(...p));g.closePath();g.fill()
 }
 function box(x,y,z,w,h,t,top,front,side){
  paint([[x,y+h,z],[x+w,y+h,z],[x+w,y+h,z+t],[x,y+h,z+t]],front);
  paint([[x+w,y,z],[x+w,y+h,z],[x+w,y+h,z+t],[x+w,y,z+t]],side);
  paint([[x,y,z+t],[x+w,y,z+t],[x+w,y+h,z+t],[x,y+h,z+t]],top)
 }
 function rect(x,y,w,h,col){g.fillStyle=col;g.fillRect(x,y,w,h)}
 const wood=['#9e5a35','#602f20','#462016'];
 const skins=['#efac79','#af633e','#e1a173','#8d4f34'];
 function person(x,y,shirt,face,walk,chef=false,sit=false){
  let [u,v]=pos(x,y),leg=walk?Math.round(Math.sin(performance.now()/94)*2):0;
  rect(u-5,v-2,11,3,'#24151499');
  if(!sit){rect(u-3+leg,v-7,3,7,'#1d1717');rect(u+1-leg,v-7,3,7,'#261e19')}
  if(sit)v+=5;
  rect(u-4,v-14,9,9,'#241617');rect(u-3,v-14,7,8,shirt);rect(u-5,v-13,2,6,shirt);rect(u+4,v-13,2,6,shirt);
  rect(u-4,v-21,8,7,skins[face]);rect(u-4,v-22,9,3,'#251711');rect(u+3,v-20,2,4,'#251711');
  rect(u-3,v-17,1,1,'#231510');rect(u,v-17,1,1,'#231510');
  if(chef){rect(u-5,v-25,11,4,'#fff3da');rect(u-4,v-22,9,3,'#e4d8bf');rect(u-3,v-13,7,1,'#a93122')}
  if(walk&&!chef){rect(u-9,v-9,9,2,'#fff2c7');rect(u-7,v-11,5,2,'#c57836')}
 }
 function table(x,y,i,n,decor,t){
  const cloth=['#e8cc9a','#fbefc3','#d3ebe1','#fff2e6'][decor];
  const seats=[[.1,.58],[.65,.04],[1.26,.63],[.63,1.24]];
  const chair=j=>{
   const [a,b]=seats[j];box(x+a-.21,y+b-.21,0,.42,.42,6,'#983724','#612518','#441712');
   if(j<n)person(x+a,y+b,['#af4f30','#387073','#815077','#405081'][(i+j)%4],(i+2*j)%4,false,false,true)
  };
  chair(0);chair(1);
  box(x+.48,y+.48,0,.34,.34,8,...wood);box(x+.18,y+.18,7,.95,.95,4,cloth,'#b38a61','#876045');
  for(let j=0;j<4;j++){
   const [a,b]=seats[j],[u,v]=pos(x+.32+a*.5,y+.32+b*.5,12);
   rect(u-3,v-1,6,3,'#fff9df');if(j<n&&(t+i)%4<2.7)rect(u-2,v,4,1,'#b5582c')
  }
  const [u,v]=pos(x+.65,y+.65,12);rect(u-1,v-4,2,5,'#b79348');rect(u-1,v-6,2,2,'#fff7a9');
  chair(2);chair(3)
 }
 function frame(ms){
  const t=ms/1000,m=state.r.ops,q=quote(),seats=q.seats;
  g.clearRect(0,0,360,180);
  box(0,0,-6,9,9,6,'#43271e','#703b25','#462519');
  for(let x=0;x<9;x++)for(let y=0;y<9;y++){
   const tile=y<2?['#cab896','#635c50']:['#915234','#a96339'];
   box(x,y,0,.97,.97,0,tile[(x+y)%2],'','')
  }
  box(-.16,0,0,.16,9,29,'#e5ac5b','#744229','#633124');
  box(0,-.16,0,9,.16,29,'#edbd73','#51291e','#693725');
  for(let i=0;i<9;i++){
   box(0,i,0,.07,.95,9,...wood);box(i,0,0,.95,.08,8,...wood);
   if(i%2===1){
    box(0,i,11,.09,1.35,15,'#d9a24f','#e4b362','#102d37');
    for(let k=0;k<3;k++)box(.1,i+.25+k*.36,12,.04,.07,13,'#815026','#cb8a4c','#92603a');
    box(i,0,13,1.1,.06,11,'#e5af68','#9b5036','#9f7033');
    box(i+.1,.08,14,.9,.03,9,'#f1b960',m.decor?'#406051':'#2a2221','#473121')
   }
  }
  box(.2,.12,0,7.35,.66,10,'#d0b389','#78523c','#59342b');
  for(let i=0;i<7;i++){
   box(.39+i,.25,10,.56,.32,1,'#292723','#594836','#3a2c23');
   if(i%2===0)box(.45+i,.3,11,.4,.3,4,'#f2d590','#a6987c','#7d755f')
  }
  box(7.8,.13,0,.83,.9,23,'#c6c3ab','#aaa690','#736f65');
  box(7.83,.99,13,.76,.09,2,'#53463a',q.broken?'#ff453a':'#6cce79','#444');
  for(let j=0;j<4;j++)for(let k=0;k<3;k++){
   const [x,y]=pos(.65+j*2,.42,17+k*4+(t*6+j)%4);
   rect(x+Math.round(2*Math.sin(t*3+k)),y,2,3,'#ffeed654')
  }
  person(3.6+Math.sin(t)*2.4,1.34,'#fff5d5',2,true,true);
  if(m.staff>2)person(6.8+.65*Math.sin(t),1.34,'#e2e0bc',1,true,true);
  box(.32,1.86,0,6.58,.52,11,...wood);box(.27,1.82,11,6.7,.61,2,'#f9c683','#a9582d','#8c421f');
  for(let j=0;j<5;j++){const [x,y]=pos(1.1+j,2.15,14);rect(x-4,y-1,9,3,'#ffefcc');rect(x-2,y-2,5,2,'#b55d26')}
  const spots=[[.7,3],[3.2,3],[5.7,3],[.7,5.2],[3.2,5.2],[5.7,5.2],[.7,7.25],[3.2,7.25],[5.7,7.25],[7.5,5.2]];
  const guests=window.rush?seats:Math.min(seats,book+Math.floor(q.walk*.55));
  for(let i=0;i<seats/4;i++){
   const [x,y]=spots[i];table(x,y,i,Math.min(4,Math.max(0,guests-i*4)),m.decor,t)
  }
  for(let j=0;j<Math.min(m.staff,3);j++){
   const a=(1+Math.sin(t*(window.rush?2.6:.89)+j*2))/2;
   person(2.45+j*2.52,2.7+a*5.6,'#fbdda2',j,true)
  }
  person(8.22,2.9,'#212c37',1,false);
  box(7.75,3.2,0,1,.7,11,...wood);
  person(8.25,7.5+Math.sin(t*.9)*.75,'#c64739',3,true);
  for(const [x,y] of [[2,4],[6,4],[4,7]]){
   const [u,v]=pos(x,y,47);rect(u,v-14,1,14,'#372011');rect(u-4,v,9,3,'#c47e36');rect(u-7,v+3,15,3,'#ffcf76');rect(u-5,v+6,11,1,'#fff4b0');
   const glow=g.createRadialGradient(u,v+7,0,u,v+7,24);glow.addColorStop(0,'#ffe38660');glow.addColorStop(1,'#ffdb6800');rect(u-25,v-18,50,50,glow)
  }
 }
 let last=-100;function tick(t){if(t-last>=65){frame(t);last=t}requestAnimationFrame(tick)}requestAnimationFrame(tick)
})();
