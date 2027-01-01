const {JSDOM,VirtualConsole}=require('jsdom'),fs=require('fs'),assert=require('node:assert/strict');
let source=fs.readFileSync('pool.html','utf8').replace(/<script[^>]+src[^>]+><\/script>/g,'').replace('</html>',()=>'<script>'+fs.readFileSync('pool-physics.js','utf8')+'</script><script>'+fs.readFileSync('pool.js','utf8')+'</script></html>');
const errors=[],vc=new VirtualConsole();vc.on('jsdomError',e=>errors.push(e.message+': '+e.cause));
const noop=()=>{},g=()=>({addColorStop:noop}),ctx=new Proxy({createLinearGradient:g,createRadialGradient:g},{get:(o,k)=>o[k]||noop});
const dom=new JSDOM(source,{url:'https://pool-qa.invalid/',runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:vc,beforeParse(w){w.ResizeObserver=class{observe(){}};w.HTMLCanvasElement.prototype.getContext=()=>ctx;w.requestAnimationFrame=noop;w.HTMLDialogElement.prototype.showModal=function(){this.setAttribute('open','')};w.HTMLDialogElement.prototype.close=function(){this.removeAttribute('open')};w.setTimeout=noop}});
const w=dom.window,d=w.document;
try{
 if(errors.length)console.log(errors);d.getElementById('start').click();
 assert.equal(w.eval('live'),true);
 function steps(){const count=w.eval('(()=>{let count=0;while(shot&&count++<12000)step(1/240);return count})()');assert(count<12000,'shot failed to resolve');assert(w.eval('balls.every(b=>Number.isFinite(b.x)&&Number.isFinite(b.y)&&Number.isFinite(b.vx)&&Number.isFinite(b.vy))'));return count}
 d.getElementById('shoot').click();assert(w.eval('shot'));const breakFrames=steps();assert(breakFrames>10);assert.equal(w.eval('round'),1);
 w.eval('rack();live=true;launch(NaN,450)');assert.equal(w.eval('shot'),null);w.eval('launch(-Math.PI/2,990)');steps();
 let shots=0;
 // Execute shots with same engine as user and AI, including ball-in-hand.
 while(w.eval('live')&&shots++<120){w.eval('if(placing){placing=false;spot(white,180,540)};if(target(turn)===8&&!turn)calledPocket=0;const plan=bestShot();launch(plan.a,plan.p)');steps()}
 assert(!errors.length,errors.join(';'));
 console.log('Break + up to 120 alternating real pool-engine shots resolved without NaN or runaway shot. Count:',shots,'finished:',!w.eval('live'));
}finally{dom.window.close()}
