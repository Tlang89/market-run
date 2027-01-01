const {JSDOM,VirtualConsole}=require('jsdom'),fs=require('fs'),assert=require('node:assert/strict');
const source=fs.readFileSync('pool.html','utf8').replace(/<script[^>]+src[^>]+><\/script>/g,'').replace('</html>',()=>'<script>'+fs.readFileSync('pool-physics.js','utf8')+'</script><script>'+fs.readFileSync('pool.js','utf8').replace(/<\/script/gi,'<\\/script')+'</script></html>');
const errors=[],vc=new VirtualConsole();vc.on('jsdomError',e=>errors.push(e.message+': '+e.cause));
const noop=()=>{},g=()=>({addColorStop:noop}),ctx=new Proxy({createLinearGradient:g,createRadialGradient:g},{get:(o,k)=>o[k]||noop});
const dom=new JSDOM(source,{url:'https://pool-qa.invalid/',runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:vc,beforeParse(w){w.ResizeObserver=class{observe(){}};w.HTMLCanvasElement.prototype.getContext=()=>ctx;w.requestAnimationFrame=noop;w.setTimeout=noop;w.HTMLDialogElement.prototype.showModal=function(){this.setAttribute("open","")};w.HTMLDialogElement.prototype.close=function(){this.removeAttribute("open")}}});
const w=dom.window,d=w.document;

try{
 const click=id=>d.getElementById(id).click();
 function setup(body){w.eval('rack();live=true;round=1;'+body+';update()');}
 function select(x,y){click('spin-open');assert(d.getElementById('spin-picker').hasAttribute('open'));const b=d.querySelector('[data-spin="'+x+','+y+'"]');b.click();assert.equal(b.getAttribute('aria-pressed'),'true');assert(d.getElementById('spin-open').textContent.includes('Spin:'));click('spin-close')}
 function head(y){
  setup('white.x=180;white.y=500;balls=[white,{n:1,x:180,y:450,vx:0,vy:0,out:false}]');select(0,y);w.eval('launch(-Math.PI/2,500)');assert(d.getElementById('spin-open').disabled);assert(d.getElementById('spin-quick').disabled);return w.eval('(()=>{for(let i=0;i<1000&&shot&&!shot.first;i++)step(1/240);const contact=white.y;for(let i=0;i<90&&shot;i++)step(1/240);return white.y-contact})()')
 }
 // Actual cue rack buttons: select appearance, chalk color and bridge powder.
 click('gear-open');assert(d.getElementById('gear-picker').hasAttribute('open'));
 d.querySelector('[data-cue="ebony"]').click();d.querySelector('[data-chalk="green"]').click();click('powder-hand');
 assert.equal(w.eval('cueStyle'),'ebony');assert.equal(w.eval('chalkStyle'),'green');assert.equal(w.eval('powderShots'),3);
 w.eval('chalk=10');click('gear-chalk');assert.equal(w.eval('chalk'),100);click('gear-close');
 assert.equal(w.eval('shot'),null);assert(w.eval('gearAllowed()'));
 // Gear choices and powder do not change deterministic trajectories.
 function gearShot(style,powder){setup('white.x=180;white.y=500;balls=[white,{n:1,x:180,y:450,vx:0,vy:0,out:false}]');w.eval('cueStyle="'+style+'";powderShots='+powder+';launch(-Math.PI/2,500)');assert(d.getElementById('gear-open').disabled);for(let i=0;i<50;i++)w.eval('step(1/240)');return w.eval('JSON.stringify(balls)');}
 assert.equal(gearShot('maple',0),gearShot('ebony',3));assert.equal(w.eval('powderShots'),2);console.log('PASS cue rack, chalk colors, hand powder and unchanged shot outcomes');
 setup('white.x=180;white.y=500;balls=[white,{n:1,x:180,y:450,vx:0,vy:0,out:false}]');
 click('spin-quick');assert(d.getElementById('spin-picker').hasAttribute('open'));
 d.querySelector('[data-spin="1,-1"]').click();assert.equal(w.eval('spinX'),1);assert.equal(w.eval('spinY'),-1);assert.equal(d.getElementById('spin-mini-dot').parentElement.style.getPropertyValue('--tip-x'),'75%');assert.equal(d.getElementById('spin-mini-dot').parentElement.style.getPropertyValue('--tip-y'),'75%');click('spin-close');assert.equal(w.eval('shot'),null);
 const center=head(0),top=head(1),draw=head(-1);assert(top<center-5,'top must follow forward');assert(draw>center+5,'bottom must draw back');
 function rail(x){
  setup('white.x=300;white.y=280;balls=[white,{n:1,x:50,y:500,vx:0,vy:0,out:false}]');select(x,0);w.eval('launch(0,500)');return w.eval('(()=>{for(let i=0;i<120&&shot&&!shot.struck;i++)step(1/240);for(let i=0;i<1000&&white.vx>0;i++)step(1/240);return white.vy})()')
 }
 const neutral=rail(0),left=rail(-1),right=rail(1);assert(Math.abs(neutral)<1e-6);assert(left*right<0&&Math.abs(left)>10&&Math.abs(right)>10,'left and right need opposite rail rebound');
 w.eval('while(shot)step(1/240)');assert.equal(w.eval('spinX'),0);assert.equal(w.eval('spinY'),0);assert(!errors.length,errors.join(';'));
 console.log('PASS actual spin picker; top/center/draw follow velocities',top,center,draw,'rail neutral/left/right',neutral,left,right,'and automatic reset after shot.');
}finally{dom.window.close()}
