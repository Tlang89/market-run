const {JSDOM,VirtualConsole}=require('jsdom'),fs=require('fs'),assert=require('node:assert/strict');
const source=fs.readFileSync('pool.html','utf8').replace(/<script[^>]+src[^>]+><\/script>/g,'').replace('</html>',()=>'<script>'+fs.readFileSync('pool-physics.js','utf8')+'</script><script>'+fs.readFileSync('pool.js','utf8').replace(/<\/script/gi,'<\\/script')+'</script></html>');
const errors=[],vc=new VirtualConsole();vc.on('jsdomError',e=>errors.push(e.message+': '+e.cause));
const noop=()=>{},g=()=>({addColorStop:noop}),ctx=new Proxy({createLinearGradient:g,createRadialGradient:g},{get:(o,k)=>o[k]||noop});
const dom=new JSDOM(source,{url:'https://pool-qa.invalid/',runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:vc,beforeParse(w){w.ResizeObserver=class{observe(){}};w.HTMLCanvasElement.prototype.getContext=()=>ctx;w.requestAnimationFrame=noop;w.setTimeout=noop;w.HTMLDialogElement.prototype.showModal=function(){this.setAttribute("open","")};w.HTMLDialogElement.prototype.close=function(){this.removeAttribute("open")}}});
const w=dom.window,d=w.document;


try{
 const cv=d.querySelector('canvas');Object.defineProperty(cv,'clientWidth',{value:390});Object.defineProperty(cv,'clientHeight',{value:575});
 cv.getBoundingClientRect=()=>({left:12,top:50,width:390,height:575});cv.setPointerCapture=()=>{};
 d.getElementById('start').click();w.eval('resize()');
 assert.equal(w.eval('H/W'),2);assert.equal(w.eval('R'),8.1);
 assert(w.eval('balls.slice(1).every((a,i,arr)=>arr.slice(i+1).every(b=>Math.hypot(a.x-b.x,a.y-b.y)>=D-.001))'));
 const target=w.eval('aimContact()');assert.equal(target.hit.n,1);assert(Math.abs(target.distance-(540-180-16.2))<4);
 function event(id,x,y){return {pointerId:id,clientX:x+12,clientY:y+50}}
 function checkAim(x,y){const p=w.eval('pt('+x+','+y+')'),v=w.eval('[viewZoom,viewX,viewY]');const a=w.eval('world({clientX:'+ (12+v[1]+p[0]*v[0])+',clientY:'+(50+v[2]+p[1]*v[0])+'})');assert(Math.abs(a[0]-x)<.001&&Math.abs(a[1]-y)<.001,'aim transform mismatch '+a);}
 assert(w.eval('autoZoomActive'));assert(w.eval('viewZoom')>1);for(const xy of [[180,540],[180,180]]){const [x,y]=w.eval('pt('+xy.join(',')+',R)'),[z,dx,dy]=w.eval('[viewZoom,viewX,viewY]');assert(x*z+dx>=0&&x*z+dx<=390&&y*z+dy>=0&&y*z+dy<=575,'auto framing crops cue or rack')};d.getElementById('full-table').click();checkAim(150,250);d.getElementById('zoom-pool').click();assert.equal(w.eval('viewZoom'),1.5);checkAim(180,540);checkAim(220,350);d.getElementById('zoom-pool').click();assert.equal(w.eval('viewZoom'),2);checkAim(220,350);d.getElementById('zoom-pool').click();assert.equal(w.eval('viewZoom'),1);
 // Zoom is available from every angle, before a rack and during a game.
 for(const live of [false,true])for(const view of ['walk','near','far','left','right','corner','near-left','far-left','far-right','top','classic']){
  w.eval('live='+live+';shot=null;turn=0;cameraPreset("'+view+'")');const snapshot=w.eval('JSON.stringify([balls,angle,camera])');
  for(const z of [1.5,2,3,4,1]){d.getElementById('zoom-quick').click();assert.equal(w.eval('viewZoom'),z);checkAim(180,310);assert.equal(w.eval('JSON.stringify([balls,angle,camera])'),snapshot)}
  cv.onpointerdown(event(31,150,150));cv.onpointerdown(event(32,250,150));cv.onpointermove(event(31,110,130));cv.onpointermove(event(32,290,170));assert(w.eval('viewZoom')>1.5);checkAim(180,310);
  cv.onpointerup(event(32,290,170));cv.onpointerup(event(31,110,130));assert.equal(w.eval('JSON.stringify([balls,angle,camera])'),snapshot);assert.equal(w.eval('shot'),null);
 }
 w.eval('live=true;cameraPreset("walk")');
 const before=w.eval('angle');cv.onpointerdown(event(1,140,200));cv.onpointerdown(event(2,240,200));cv.onpointermove(event(1,100,170));cv.onpointermove(event(2,280,220));assert(w.eval('viewZoom')>1.5);checkAim(190,310);cv.onpointerup(event(2,280,220));cv.onpointerup(event(1,100,170));assert.equal(w.eval('shot'),null);assert.equal(w.eval('angle'),before);
 // World-to-screen-to-world aiming stays correct even after pinch and pan.
 const goal=w.eval('pt(180,180,R)'),v=w.eval('[viewZoom,viewX,viewY]');const e=event(3,goal[0]*v[0]+v[1],goal[1]*v[0]+v[2]);cv.onpointerdown(e);cv.onpointerup(e);assert(Math.abs(w.eval('angle')+Math.PI/2)<.001);assert.equal(w.eval('shot'),null);assert(w.eval('autoZoomActive'),'aim after pinch should resume automatic shot framing');w.eval('launch(angle,950);for(let i=0;i<160&&shot&&!shot.zoomReleased;i++)step(1/240)');assert.equal(w.eval('viewZoom'),1);
 // A crowded leave at the far end should move the play camera to that end.
 w.eval('rack();live=true;turn=0;shot=null;round=1;white.x=181;white.y=85;balls=[white,{n:1,x:181,y:140,vx:0,vy:0,out:false},{n:2,x:204,y:141,vx:0,vy:0,out:false}];angle=Math.PI/2;cameraPreset("play");manualView=false;focusTightShot(true)');
 assert.equal(w.eval('camera.yaw'),180);assert(w.eval('viewZoom')>=2);const z=w.eval('viewZoom');for(const xy of [[181,85],[181,140]]){const [x,y]=w.eval('pt('+xy.join(',')+',R)'),[dx,dy]=w.eval('[viewX,viewY]');assert(x*z+dx>10&&x*z+dx<380&&y*z+dy>10&&y*z+dy<565,'close far-end shot is not visible')};
 const diameter=w.eval('D*visibleBallScale(181,140)*viewZoom');assert(diameter>25,'auto framing must make the target large enough to see');
 const act=w.eval('JSON.stringify([balls,angle,spinX,spinY])');assert(w.eval('focusTightShot(true)'));assert.equal(w.eval('JSON.stringify([balls,angle,spinX,spinY])'),act);
 if(process.env.POOL_CAMERA_JSON){fs.writeFileSync(process.env.POOL_CAMERA_JSON,JSON.stringify(w.eval('({camera:orbitCamera,zoom:viewZoom,panX:viewX,panY:viewY,balls:balls.map(b=>({n:b.n,x:b.x,y:b.y,out:b.out})),cue:{x:white.x,y:white.y,angle,pull,style:cueStyle,tip:chalkStyle},width:390,height:575})')));}
 // Button shot must animate backwards and then forward to the actual contact.
 if(process.env.POOL_STROKE_SEQUENCE){const seq=[];w.eval('launch(angle,580)');for(let i=0;i<180&&w.eval('!!shot');i++){if(i%8===0)seq.push(w.eval('({camera:orbitCamera,zoom:viewZoom,panX:viewX,panY:viewY,balls:balls.map(b=>({n:b.n,x:b.x,y:b.y,out:b.out})),cue:strokePosition(),width:390,height:575})'));w.eval('step(1/240)');}fs.writeFileSync(process.env.POOL_STROKE_SEQUENCE,JSON.stringify(seq));w.eval('rack();live=true;turn=0;shot=null;round=1;white.x=181;white.y=85;balls=[white,{n:1,x:181,y:140,vx:0,vy:0,out:false},{n:2,x:204,y:141,vx:0,vy:0,out:false}];angle=Math.PI/2;cameraPreset("play");manualView=false;focusTightShot(true)');}
 const cueBefore=w.eval('JSON.stringify(white)'),viewBefore=w.eval('viewZoom');w.eval('launch(angle,580)');assert(w.eval('shot&&!shot.struck'));assert.equal(w.eval('JSON.stringify(white)'),cueBefore);const initial=w.eval('strokePosition().pull');w.eval('for(let i=0;i<36;i++)step(1/240)');assert(w.eval('strokePosition().pull')>initial);assert.equal(w.eval('JSON.stringify(white)'),cueBefore);assert(w.eval('viewZoom')>=viewBefore*.70);
 w.eval('for(let i=0;i<160&&!shot.struck;i++)step(1/240)');assert(w.eval('shot.struck'));assert(w.eval('Math.hypot(white.vx,white.vy)')>0);assert(w.eval('strokePosition().pull')<=-5);assert(w.eval('viewZoom')>1);w.eval('for(let i=0;i<30&&shot;i++)step(1/240)');assert.equal(w.eval('viewZoom'),1);
 
 assert(!errors.length,errors.join(';'));console.log('PASS fit, 1.5x, 2x, two-finger zoom/pan, precise projected input, no accidental shot, true 2:1 table and ball scale, ray contact.');
}finally{dom.window.close()}
