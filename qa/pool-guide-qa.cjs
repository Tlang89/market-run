const {JSDOM,VirtualConsole}=require('jsdom'),fs=require('fs'),assert=require('node:assert/strict');
const source=fs.readFileSync('pool.html','utf8').replace(/<script[^>]+src[^>]+><\/script>/g,'').replace('</html>',()=>'<script>'+fs.readFileSync('pool-physics.js','utf8')+'</script><script>'+fs.readFileSync('pool.js','utf8').replace(/<\/script/gi,'<\\/script')+'</script></html>');
const errors=[],vc=new VirtualConsole();vc.on('jsdomError',e=>errors.push(e.message+': '+e.cause));
const noop=()=>{},g=()=>({addColorStop:noop}),ctx=new Proxy({createLinearGradient:g,createRadialGradient:g},{get:(o,k)=>o[k]||noop});
const dom=new JSDOM(source,{url:'https://pool-qa.invalid/',runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:vc,beforeParse(w){w.ResizeObserver=class{observe(){}};w.HTMLCanvasElement.prototype.getContext=()=>ctx;w.requestAnimationFrame=noop;w.setTimeout=noop;w.HTMLDialogElement.prototype.showModal=function(){this.setAttribute("open","")};w.HTMLDialogElement.prototype.close=function(){this.removeAttribute("open")}}});
const w=dom.window,d=w.document;




try{
 d.getElementById('start').click();d.getElementById('power').value=100;
 w.eval('white.x=180;white.y=360;balls=[white,{n:1,x:100,y:200,vx:0,vy:0,out:false}];angle=Math.atan2(-160,-80)');
 let g=w.eval('predictGuide()');assert.equal(g.cue.end.kind,'ball');assert.equal(g.cue.end.hit.n,1);assert.equal(g.object.end.kind,'pocket');assert.deepEqual(Array.from(g.object.end.pocket),[0,0]);assert(g.object.segments[0].d>100);
 const before=JSON.stringify(g);for(const view of ['photo','wide-photo','classic','top','near','far','left','right','corner','cue']){w.eval('cameraPreset("'+view+'");draw()');assert.equal(JSON.stringify(w.eval('predictGuide()')),before)}
 d.getElementById('power').value=8;w.eval('white.x=180;white.y=600;balls=[white,{n:1,x:180,y:100,vx:0,vy:0,out:false}];angle=-Math.PI/2');g=w.eval('predictGuide()');assert.equal(g.cue.end.kind,'stop');assert.equal(g.object,null);
 d.getElementById('power').value=100;
 // Cue ball aimed at side cushion, then contacts a ball after reflecting.
 w.eval('white.x=180;white.y=400;balls=[white,{n:1,x:180,y:197.5,vx:0,vy:0,out:false}];angle=Math.atan2(-90,171.9)');
 g=w.eval('predictGuide()');assert.equal(g.cue.segments[0].kind,'rail');assert(g.cue.segments.length>1);assert.equal(g.cue.end.kind,'ball');
 assert(!errors.length,errors.join(';'));console.log('PASS guide: direct corner pot, power-limited stop, cushion bank to first ball, identical routes in every camera, zero mutation.');
}finally{dom.window.close()}
