const {JSDOM,VirtualConsole}=require('jsdom'),fs=require('fs'),assert=require('node:assert/strict');
const source=fs.readFileSync('pool.html','utf8').replace(/<script[^>]+src[^>]+><\/script>/g,'').replace('</html>',()=>'<script>'+fs.readFileSync('pool-physics.js','utf8')+'</script><script>'+fs.readFileSync('pool.js','utf8').replace(/<\/script/gi,'<\\/script')+'</script></html>');
const errors=[],vc=new VirtualConsole();vc.on('jsdomError',e=>errors.push(e.message+': '+e.cause));
const noop=()=>{},g=()=>({addColorStop:noop}),ctx=new Proxy({createLinearGradient:g,createRadialGradient:g},{get:(o,k)=>o[k]||noop});
const dom=new JSDOM(source,{url:'https://pool-qa.invalid/',runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:vc,beforeParse(w){w.ResizeObserver=class{observe(){}};w.HTMLCanvasElement.prototype.getContext=()=>ctx;w.requestAnimationFrame=noop;w.setTimeout=noop;w.HTMLDialogElement.prototype.showModal=function(){this.setAttribute("open","")};w.HTMLDialogElement.prototype.close=function(){this.removeAttribute("open")}}});
const w=dom.window,d=w.document;



try{
 const cv=d.querySelector('canvas');Object.defineProperty(cv,'clientWidth',{value:390});Object.defineProperty(cv,'clientHeight',{value:575});cv.getBoundingClientRect=()=>({left:12,top:50,width:390,height:575});cv.setPointerCapture=()=>{};
 d.getElementById('start').click();w.eval('resize()');assert.equal(w.eval('camera.name'),'play');assert.equal(d.getElementById('play').hidden,false);assert.match(d.getElementById('shoot').textContent,/Break/);for(let i=0;i<6;i++){const [x,y]=w.eval('pt(...holes['+i+'])');assert(x>=0&&x<=390&&y>=0&&y<=575,'play view clips pocket '+i)}; d.getElementById('full-table').click();
 const baseline=w.eval('JSON.stringify(balls)'),aim=w.eval('angle'),contact=w.eval('aimContact().distance');
 assert(Math.abs(w.eval('orbitCamera.eye[2]')-310)<5,'standing view must match approximate human eye level above the cloth');
 const bank=w.eval('bankDiamond({x:180,y:270,X:8.1,Y:360,kind:"rail"})');assert.equal(bank.rail,'Left');assert.equal(bank.diamond,4);assert(bank.angle>=27&&bank.angle<=29);
 const end=w.eval('bankDiamond({x:100,y:600,X:180,Y:711.9,kind:"rail"})');assert.equal(end.rail,'Near');assert.equal(end.diamond,2);

 function checkProjection(x,y,z=0){const p=w.eval('pt('+x+','+y+','+z+')'),v=w.eval('[viewZoom,viewX,viewY]');const a=w.eval('world({clientX:'+ (12+v[1]+p[0]*v[0])+',clientY:'+(50+v[2]+p[1]*v[0])+'},'+z+')');assert(Math.abs(a[0]-x)<.001&&Math.abs(a[1]-y)<.001,'camera inverse mismatch '+a);}
 for(const view of ['play','walk','photo','wide-photo','classic','top','near','far','left','right','corner','near-left','far-right','far-left','cue']){
  d.getElementById('camera-open').click();assert(d.getElementById('camera-picker').hasAttribute('open'));d.querySelector('[data-camera="'+view+'"]').click();assert.equal(w.eval('camera.name'),view);assert.equal(w.eval('JSON.stringify(balls)'),baseline);assert.equal(w.eval('angle'),aim);assert.equal(w.eval('aimContact().distance'),contact);
  checkProjection(185,460,0);checkProjection(210,260,8.1);w.eval('draw()');
  if(view==='cue')assert(w.eval('viewZoom')>1);else if(!view.includes('photo')){assert.equal(w.eval('viewZoom'),1);for(let i=0;i<6;i++){const [x,y]=w.eval('pt(...holes['+i+'])');assert(x>=0&&x<=390&&y>=0&&y<=575,'full view clips pocket '+view+': '+i)}}
 }
 for(let yaw=-180;yaw<=180;yaw+=15)for(const elev of [15,25,45,65,90]){w.eval('changeCamera("custom",'+yaw+','+elev+')');checkProjection(180,540,8.1);checkProjection(200,300,0);assert.equal(w.eval('aimContact().distance'),contact);}
 w.eval('cameraPreset("cue")');let a=w.eval('angle');d.getElementById('left').click();assert(Math.abs(w.eval('angle')-a+.0025)<1e-8);
 // Close-up projection point for aim through the cue/target centers.
 const p=w.eval('pt(180,180,R)'),v=w.eval('[viewZoom,viewX,viewY]');const e={pointerId:1,clientX:12+v[1]+p[0]*v[0],clientY:50+v[2]+p[1]*v[0]};cv.onpointerdown(e);cv.onpointerup(e);assert(Math.abs(w.eval('angle')+Math.PI/2)<.001);assert.equal(w.eval('shot'),null);
 // Same exact shot trajectory from every camera.
 function shootFrom(view){w.eval('rack();live=true;cameraPreset("'+view+'");launch(-Math.PI/2,950);for(let i=0;i<240;i++)if(shot)step(1/240)');return w.eval('JSON.stringify(balls)')}
 d.getElementById('close-shot').click();assert(w.eval('viewZoom')>1);d.getElementById('full-table').click();assert.equal(w.eval('viewZoom'),1);assert.equal(w.eval('camera.name'),'walk');
 const original=shootFrom('classic');assert.equal(shootFrom('left'),original);assert.equal(shootFrom('cue'),original);for(const name of ['near-left','far-left','far-right'])assert.equal(shootFrom(name),original);
 w.eval('rack();live=true;cameraPreset("right");centerZoom(2);launch(-Math.PI/2,950);for(let i=0;i<160&&shot&&!shot.zoomReleased;i++)step(1/240)');assert.equal(w.eval('viewZoom'),1);assert.equal(w.eval('camera.name'),'right');
 // Direct finger orbit, not menu clicks; the table rotates continuously and does not fire.
 w.eval('rack();live=true;shot=null;turn=0;cameraPreset("walk");');const state=w.eval('JSON.stringify(balls)'),angle0=w.eval('angle'),yaw0=w.eval('camera.yaw');d.getElementById('walk-table').click();
 cv.onpointerdown({pointerId:7,clientX:150,clientY:220});cv.onpointermove({pointerId:7,clientX:370,clientY:270});cv.onpointerup({pointerId:7,clientX:370,clientY:270});
 assert.notEqual(w.eval('camera.yaw'),yaw0);assert.equal(w.eval('JSON.stringify(balls)'),state);assert.equal(w.eval('angle'),angle0);assert.equal(w.eval('shot'),null);
 w.eval('launch(angle,500)');assert.equal(w.eval('shot'),null);w.eval('turn=1;launch(angle,500)');assert(w.eval('shot'),'opponent must still be able to shoot while player orbits');d.getElementById('walk-table').click();assert(!w.eval('walking'));
 // Walk-around must support zoom/pan before and after rack-up, all six corners,
 // with the same preserved ball geometry and no accidental shot.
 w.eval('rack();live=false;shot=null;turn=0;cameraPreset("walk")');const originalState=w.eval('JSON.stringify(balls)'),a0=w.eval('angle');
 for(let i=0;i<6;i++){
  d.getElementById('full-table').click();d.getElementById('walk-table').click();
  const [x,y]=w.eval('pt(...holes['+i+'])');cv.onpointerdown({pointerId:1,clientX:x+12,clientY:y+50});cv.onpointerup({pointerId:1,clientX:x+12,clientY:y+50});
  const z=w.eval('viewZoom');assert(z>=2.2,'tap pocket zoom '+i);
  cv.onpointerdown({pointerId:2,clientX:160,clientY:220});cv.onpointermove({pointerId:2,clientX:260,clientY:240});cv.onpointerup({pointerId:2,clientX:260,clientY:240});
  assert.equal(w.eval('viewZoom'),z);const q=w.eval('pt(...holes['+i+'])'),v=w.eval('[viewZoom,viewX,viewY]');assert(q[0]*v[0]+v[1]>=-1&&q[0]*v[0]+v[1]<=391&&q[1]*v[0]+v[2]>=-1&&q[1]*v[0]+v[2]<=576,'focused pocket leaves view '+i);
 }
 // A point of interest on the cloth is just as useful as a pocket.
 d.getElementById('full-table').click();d.getElementById('walk-table').click();
 const fp=w.eval('pt(130,290,0)');cv.onpointerdown({pointerId:17,clientX:fp[0]+12,clientY:fp[1]+50});cv.onpointerup({pointerId:17,clientX:fp[0]+12,clientY:fp[1]+50});assert(w.eval('viewZoom')>=2.2);const f=w.eval('walkFocus');assert(Math.abs(f[0]-130)<.001&&Math.abs(f[1]-290)<.001);
 cv.onpointerdown({pointerId:18,clientX:160,clientY:220});cv.onpointermove({pointerId:18,clientX:260,clientY:240});cv.onpointerup({pointerId:18,clientX:260,clientY:240});assert(w.eval('viewZoom')>=2.2);assert.equal(w.eval('shot'),null);
 d.getElementById('camera-open').click();d.querySelector('[data-camera="right"]').click();assert(w.eval('walking'));assert.equal(w.eval('camera.name'),'right');
 d.getElementById('full-table').click();d.getElementById('walk-table').click();
 cv.onpointerdown({pointerId:4,clientX:145,clientY:240});cv.onpointerdown({pointerId:5,clientX:245,clientY:240});cv.onpointermove({pointerId:5,clientX:320,clientY:240});assert(w.eval('viewZoom')>1.5);cv.onpointerup({pointerId:5,clientX:320,clientY:240});cv.onpointerup({pointerId:4,clientX:145,clientY:240});
 assert.equal(w.eval('JSON.stringify(balls)'),originalState);assert.equal(w.eval('angle'),a0);assert.equal(w.eval('shot'),null);
 assert(!errors.length,errors.join(';'));console.log('PASS immediate mobile play view, camera presets and 125 rotation/elevation combinations, exact aim conversion, 3× close-up, fine aim, identical shot physics in classic/side/cue views.');
}finally{dom.window.close()}
