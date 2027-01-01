const {JSDOM,VirtualConsole}=require('jsdom'),fs=require('fs'),assert=require('node:assert/strict');
const source=fs.readFileSync('pool.html','utf8').replace(/<script[^>]+src[^>]+><\/script>/g,'').replace('</html>',()=>'<script>'+fs.readFileSync('pool.js','utf8').replace(/<\/script/gi,'<\\/script')+'</script></html>');
const errors=[],vc=new VirtualConsole();vc.on('jsdomError',e=>errors.push(e.message+': '+e.cause));
const noop=()=>{},g=()=>({addColorStop:noop}),ctx=new Proxy({createLinearGradient:g,createRadialGradient:g},{get:(o,k)=>o[k]||noop});
const dom=new JSDOM(source,{url:'https://pool-qa.invalid/',runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:vc,beforeParse(w){w.ResizeObserver=class{observe(){}};w.HTMLCanvasElement.prototype.getContext=()=>ctx;w.requestAnimationFrame=noop;w.setTimeout=noop;w.HTMLDialogElement.prototype.showModal=function(){this.setAttribute("open","")};w.HTMLDialogElement.prototype.close=function(){this.removeAttribute("open")}}});
const w=dom.window,d=w.document;




try{
 const cv=d.querySelector('canvas');
 for(const [width,height] of [[390,575],[350,390],[430,630]]){
  Object.defineProperty(cv,'clientWidth',{value:width,configurable:true});Object.defineProperty(cv,'clientHeight',{value:height,configurable:true});
  w.eval('resize();draw()');assert.equal(w.eval('camera.name'),'near');
  for(const x of [-35,395])for(const y of [-35,755])for(const z of [12,-201]){
   const [px,py]=w.eval('pt('+x+','+y+','+z+')');assert(px>=0&&px<=width&&py>=0&&py<=height,'cabinet clipped '+[width,height,px,py]);
  }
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
 assert(!errors.length,errors.join(';'));console.log('PASS full cabinet fits three iPhone viewports; black eight requires a called pocket; actual correct pot wins, wrong pocket loses; ordinary pots uncalled; chalk restores full English and wears on shots.');
}finally{dom.window.close()}
