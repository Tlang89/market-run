const {JSDOM,VirtualConsole}=require('jsdom'),fs=require('fs'),assert=require('node:assert/strict');
const source=fs.readFileSync('pool.html','utf8').replace(/<script[^>]+src[^>]+><\/script>/g,'').replace('</html>',()=>'<script>'+fs.readFileSync('pool-physics.js','utf8')+'</script><script>'+fs.readFileSync('pool.js','utf8').replace(/<\/script/gi,'<\\/script')+'</script></html>');
const errors=[],vc=new VirtualConsole();vc.on('jsdomError',e=>errors.push(e.message+': '+e.cause));
const noop=()=>{},g=()=>({addColorStop:noop}),ctx=new Proxy({createLinearGradient:g,createRadialGradient:g},{get:(o,k)=>o[k]||noop});
const dom=new JSDOM(source,{url:'https://pool-qa.invalid/',runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:vc,beforeParse(w){w.ResizeObserver=class{observe(){}};w.HTMLCanvasElement.prototype.getContext=()=>ctx;w.requestAnimationFrame=noop;w.setTimeout=noop;w.HTMLDialogElement.prototype.showModal=function(){this.setAttribute("open","")};w.HTMLDialogElement.prototype.close=function(){this.removeAttribute("open")}}});
const w=dom.window,d=w.document;




try{
 const cv=d.querySelector('canvas');
 for(const [width,height] of [[390,575],[350,390],[430,630]]){
  Object.defineProperty(cv,'clientWidth',{value:width,configurable:true});Object.defineProperty(cv,'clientHeight',{value:height,configurable:true});
  w.eval('resize();draw()');assert.equal(w.eval('camera.name'),'walk');
  for(const [x,y] of [[0,0],[360,0],[0,720],[360,720],[0,360],[360,360]]){
 const [px,py]=w.eval('pt('+x+','+y+',0)');assert(px>=0&&px<=width&&py>=0&&py<=height,'pocket clipped '+[width,height,px,py]);
 }
 for(const x of [-41,401])for(const y of [-41,761])for(const z of [-219,13]){const [px,py]=w.eval('pt('+x+','+y+','+z+')');assert(px>=0&&px<=width&&py>=0&&py<=height,'model clipped '+[width,height,px,py]);}
 }
 d.getElementById('start').click();
 const prepare=()=>w.eval('rack();live=true;round=1;groups=[1,2];white.x=180;white.y=360;balls=[white,{n:8,x:100,y:200,vx:0,vy:0,out:false}];angle=Math.atan2(-160,-80);update()');
 prepare();assert.equal(d.getElementById('call-pocket').hidden,false);w.eval('launch(angle,1180)');assert.equal(w.eval('shot'),null);
 function settle(){w.eval('launch(angle,1180);for(let i=0;i<12000&&shot;i++)step(1/240)');assert.equal(w.eval('shot'),null)}
 const pick=v=>{const x=d.getElementById('call-pocket');x.value=String(v);x.onchange()};
 pick(0);settle();assert.match(d.getElementById('status').textContent,/You won/);
 prepare();pick(1);settle();assert.match(d.getElementById('status').textContent,/You lost.*Wrong called pocket/);
 prepare();w.eval('balls[1].n=1;update()');assert.equal(d.getElementById('call-pocket').hidden,true);
 w.eval('rack();live=true;chalk=10;spinX=1;spinY=0;update()');assert(w.eval('chalkGrip()')<.7);assert.equal(d.getElementById('chalk-cue').textContent,'Chalk needed');d.getElementById('chalk-cue').click();assert.equal(w.eval('chalk'),100);assert.equal(w.eval('chalkGrip()'),1);w.eval('launch(angle,400)');assert(w.eval('chalk')<100);assert(w.eval('shot.side')===1);
 // Tight aim assistance must not alter any actual geometry or shot settings.
 w.eval('rack();live=true;round=1;white.x=180;white.y=400;balls=[white,{n:1,x:180,y:345,vx:0,vy:0,out:false},{n:2,x:203,y:345,vx:0,vy:0,out:false}];angle=-Math.PI/2;autoZoomActive=false;manualView=false;centerZoom(1);update()');
 const before=w.eval('JSON.stringify([balls,angle,spinX,spinY])');assert(w.eval('focusTightShot()'));assert(w.eval('viewZoom')>1.3);assert.equal(w.eval('JSON.stringify([balls,angle,spinX,spinY])'),before);
 assert.equal(d.getElementById('auto-zoom'),null);w.eval('manualView=true;centerZoom(1)');assert.equal(w.eval('focusTightShot()'),false);w.eval('manualView=false');assert(w.eval('focusTightShot()'));
 w.eval('launch(angle,400);for(let i=0;i<160&&shot&&!shot.zoomReleased;i++)step(1/240)');assert.equal(w.eval('viewZoom'),1);assert(w.eval('shot'));
 assert(!errors.length,errors.join(';'));console.log('PASS full cabinet fits three iPhone viewports; black eight requires a called pocket; actual correct pot wins, wrong pocket loses; ordinary pots uncalled; chalk restores full English; automatic tight-shot zoom changes no geometry or shot settings.');
}finally{dom.window.close()}
