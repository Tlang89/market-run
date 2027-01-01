/* One real mesh, one depth-buffered renderer, continuous camera orbit.
   Ball physics remains in pool.js; this renderer only presents the furniture. */
(function(){
'use strict';
const vertex=`
attribute vec3 aPos;
attribute vec3 aNormal;
attribute float aMaterial;
uniform vec3 uEye,uRight,uUp,uForward;
uniform vec2 uSize,uCenter;
uniform float uFocal;
varying vec3 vPos,vNormal;
varying float vMaterial,vDepth;
void main(){
 vec3 p=aPos*.1;
 vec3 rel=p-uEye;
 float z=dot(rel,uForward);
 float sx=uCenter.x*z+uFocal*dot(rel,uRight);
 float sy=uCenter.y*z-uFocal*dot(rel,uUp);
 float near=7.0,far=5000.0;
 gl_Position=vec4(2.0*sx/uSize.x-z,z-2.0*sy/uSize.y,(far+near)/(far-near)*z-2.0*far*near/(far-near),z);
 vPos=p;vNormal=aNormal;vMaterial=aMaterial;vDepth=z;
}
`;
const fragment=`
precision highp float;
varying vec3 vPos,vNormal;
varying float vMaterial,vDepth;
uniform vec3 uEye;
uniform vec2 uSize;
uniform sampler2D uWoodTexture,uFeltTexture;
uniform float uHasTextures;
uniform float uLampTime;
uniform vec3 uBallShadows[16];
float hash(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float noise(vec3 p){
 vec3 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);
 return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);
}
void main(){
 vec3 n=normalize(vNormal),p=vPos,v=normalize(uEye-p);
 float mat=floor(vMaterial+.5);
 vec3 base=vec3(.15,.075,.035);float rough=.4,metal=0.0;
 if(mat<.5||(mat>8.5&&mat<9.5)){
  base=mat>8.5?vec3(.072,.034,.019):vec3(.36,.205,.105);
  float g=sin(p.z*.40+noise(p*vec3(.012,.013,.051))*7.0+sin(p.y*.027)*2.0)+.35*sin(p.x*.93+p.z*.79);
  base*=.85+.10*g+.16*noise(p*.13);rough=.31;
  vec2 uv=abs(n.z)>.65?vec2(p.x/260.0,p.y/76.0):(abs(n.x)>abs(n.y)?vec2(p.y/260.0,p.z/90.0):vec2(p.x/260.0,p.z/90.0));
  base=mix(base,texture2D(uWoodTexture,1.0-abs(mod(uv,2.0)-1.0)).rgb*1.52+vec3(.055,.026,.010),uHasTextures*.43);
 }else if(mat<1.5){base=vec3(.39,.225,.125)*(.72+.35*noise(p*vec3(.12,.015,.24)));rough=.38;}
 else if(mat<2.5){base=vec3(.48,.31,.13);metal=.62;rough=.37;}
 else if(mat<3.5){base=vec3(.025,.147,.065)*(.83+.24*noise(p*1.4));base=mix(base,texture2D(uFeltTexture,1.0-abs(mod(p.xy/155.0,2.0)-1.0)).rgb*.93,uHasTextures*.55);rough=.95;}
 else if(mat<4.5){base=vec3(.20,.057,.042)*(.85+.2*noise(p*.4));rough=.6;}
 else if(mat<5.5){base=vec3(.014,.010,.008);rough=.9;}
 else if(mat<6.5){
  vec2 q=fract((p.xy+vec2(38.0,24.0))/73.0)-.5;float rad=length(q),a=atan(q.y,q.x);
  float petal=.21+.065*cos(a*8.0);float flower=1.0-smoothstep(.009,.020,abs(rad-petal));
  float ring=1.0-smoothstep(.010,.021,abs(rad-.34));float small=1.0-smoothstep(.045,.071,rad);
  float edgeDist=min(277.5-abs(p.x-180.0),457.5-abs(p.y-360.0));
  float border=1.0-smoothstep(1.3,2.5,abs(edgeDist-14.0));float band=(1.0-smoothstep(6.0,8.0,abs(edgeDist-29.0)))*(.48+.42*sin((p.x+p.y)*.23));
  float cream=clamp(flower*.65+ring*.18+small*.64+border*.9+band*.65,0.0,1.0);base=mix(vec3(.055,.028,.021),vec3(.39,.28,.14),cream)*(.85+.19*noise(p*.48));rough=.96;
 }
 else if(mat<7.5){float plank=step(.975,fract((p.x+18.0*floor(p.y/240.0))/77.0));base=vec3(.14,.079,.043)*(.65+.37*noise(vec3(p.x*.27,p.y*.023,p.z))) * (1.0-plank*.65);rough=.73;}
 else if(mat<9.5){base=vec3(.75,.55,.27);metal=.18;rough=.36;}
 else if(mat<18.5){
  if(mat<10.5)base=vec3(.94,.90,.79);
  else if(mat<11.5)base=vec3(.98,.65,.035);
  else if(mat<12.5)base=vec3(.06,.30,.76);
  else if(mat<13.5)base=vec3(.82,.065,.045);
  else if(mat<14.5)base=vec3(.42,.15,.67);
  else if(mat<15.5)base=vec3(.94,.34,.035);
  else if(mat<16.5)base=vec3(.035,.54,.25);
  else if(mat<17.5)base=vec3(.47,.055,.10);
  else base=vec3(.025,.023,.027);
  rough=.085;
 }else if(mat<20.5){base=vec3(.75,.49,.26);rough=.24;}
 else if(mat<21.5){base=vec3(.15,.055,.025);rough=.24;}
 else if(mat<22.5){base=vec3(.95,.91,.73);rough=.37;}
 else if(mat<23.5){base=vec3(.15,.36,.65);rough=.7;}
 else if(mat<24.5){base=vec3(.30,.035,.052)*(.82+.2*noise(p*.8));rough=.88;}
 else if(mat<25.5){base=vec3(.035,.031,.039);rough=.22;}
 else if(mat<26.5){base=vec3(.54,.30,.13);rough=.29;}
 else if(mat<28.5){base=vec3(.18,.42,.24);rough=.78;}
 else if(mat<29.5){base=vec3(.48,.13,.09);rough=.78;}
 else if(mat<31.5){base=(mat<30.5?vec3(.07,.035,.02):vec3(.115,.057,.03))*(.8+.22*noise(p*.07));rough=.82;}
 else if(mat<32.5){base=vec3(.68,.45,.16)*(.84+.19*sin(p.z*2.8)+.09*noise(p*1.7));rough=.85;}
 else if(mat<33.5){base=vec3(.47,.33,.26);rough=.58;}
 else if(mat<34.5){base=vec3(.35,.15,.09);rough=.64;}
 else if(mat<35.5){base=vec3(.075,.078,.077)*(.9+.1*noise(p*.3));rough=.87;}
 else if(mat<36.5){base=vec3(.78,.72,.61);rough=.75;}
 else if(mat<37.5){base=vec3(.045,.026,.018);rough=.55;}
 else if(mat<38.5){base=vec3(.16,.04,.048)*(.9+.1*noise(p*.3));rough=.82;}
 else if(mat<40.5){base=vec3(.038,.035,.031);rough=.6;}
 else {base=vec3(.60,.47,.39);rough=.74;}

 vec3 lamp=vec3(55,250,460),l=normalize(lamp-p),halfv=normalize(l+v);
 float diffuse=max(0.0,dot(n,l));
 float bounce=max(0.0,dot(n,normalize(vec3(-.6,.45,.7))));
 float spec=pow(max(0.0,dot(n,halfv)),mix(90.0,7.0,rough))*(.12+metal*.55+(mat>=9.5&&mat<18.5?.85:0.0));
 float edge=pow(1.0-max(0.0,dot(n,v)),3.0)*(.035+metal*.12);
 float att=1.0/(1.0+dot((lamp-p)/720.0,(lamp-p)/720.0)*.48);
 vec3 lightColor=vec3(1.0,.83,.61);float lampLife=.985+.015*sin(uLampTime*.65);
 float occlusion=(mat>5.5&&mat<7.5)?1.0-.45*exp(-pow((p.x-180.0)/210.0,4.0)-pow((p.y-360.0)/390.0,4.0)):1.0;
 // Contact shadows on cloth make the balls sit on the bed, rather than float.
 if(mat>2.5&&mat<3.5){for(int i=0;i<16;i++){vec3 b=uBallShadows[i];vec2 d=(p.xy-b.xy)/vec2(9.5,10.5);occlusion*=1.0-b.z*.62*exp(-dot(d,d)*1.6);}float rail=min(min(p.x,360.0-p.x),min(p.y,720.0-p.y));occlusion*=.72+.28*smoothstep(0.0,23.0,rail);}
 float ambient=(mat<1.5||(mat>8.5&&mat<9.5))?.66:.38;
 vec3 col=base*(ambient+diffuse*1.48*att*lampLife+bounce*.30)*occlusion*vec3(1.07,.95,.85)+lightColor*(spec*att+edge);
 float fog=clamp((vDepth-1600.0)/1800.0,0.0,.86);
 col=mix(col,vec3(.038,.022,.016),fog);
 gl_FragColor=vec4(clamp(col,0.0,1.0),1.0);
}
`;
let gl=null,program=null,buffer=null,dynamicBuffer=null,dynamicCount=0,dynamicKey='',count=0,ready=false,failed=false,last='',woodTexture=null,feltTexture=null,hasTextures=0;
function texDefaults(){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([30,24,18,255]));gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);return t;}
function loadMaterial(t,src,rect){return new Promise(resolve=>{const img=new Image();img.onload=()=>{try{const c=document.createElement('canvas');c.width=c.height=256;c.getContext('2d').drawImage(img,...rect,0,0,256,256);gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.generateMipmap(gl.TEXTURE_2D);resolve(true)}catch(e){resolve(false)}};img.onerror=()=>resolve(false);img.src=src;});}
function shader(type,code){const s=gl.createShader(type);gl.shaderSource(s,code);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;}
async function init(canvas){
 try{
  gl=canvas.getContext('webgl',{alpha:false,antialias:true,depth:true,powerPreference:'high-performance'});
  if(!gl)throw Error('WebGL unavailable');
  program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vertex));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  const res=await fetch('pool-venetian.mesh.gz?v=release-18-brunswick-blend');if(!res.ok)throw Error('table mesh '+res.status);
  let bytes=await res.arrayBuffer();
  const head=new Uint8Array(bytes,0,2);
  if(head[0]===31&&head[1]===139){
   if(typeof DecompressionStream!=='function')throw Error('Table decompression unsupported');
   bytes=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  }
  if(bytes.byteLength%30!==0||bytes.byteLength<300)throw Error('Invalid mesh geometry');
  count=bytes.byteLength/10;
  buffer=gl.createBuffer();dynamicBuffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,bytes,gl.STATIC_DRAW);
  woodTexture=texDefaults();feltTexture=texDefaults();Promise.all([loadMaterial(woodTexture,'pool-material-reference.webp',[520,501,150,30]),loadMaterial(feltTexture,'pool-photo-portrait.webp',[320,350,220,170])]).then(ok=>{hasTextures=ok.every(Boolean)?1:0;last=''});
  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.clearColor(.028,.018,.012,1);ready=true;
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();ready=false;failed=true;});
 }catch(e){failed=true;console.warn('3D table:',e.message);}
}
const sphereCache=[];
(function(){const m=12,n=20;const v=(j,k)=>{const a=Math.PI*j/m,b=2*Math.PI*k/n;return [Math.sin(a)*Math.cos(b),Math.sin(a)*Math.sin(b),Math.cos(a)]};for(let j=0;j<m;j++)for(let k=0;k<n;k++){const p=v(j,k),q=v(j+1,k),r=v(j+1,k+1),t=v(j,k+1);sphereCache.push([p,q,r],[p,r,t]);}})();
const detailSphere=[];
(function(){const m=8,n=12;const v=(j,k)=>{const a=Math.PI*j/m,b=2*Math.PI*k/n;return [Math.sin(a)*Math.cos(b),Math.sin(a)*Math.sin(b),Math.cos(a)]};for(let j=0;j<m;j++)for(let k=0;k<n;k++){const p=v(j,k),q=v(j+1,k),r=v(j+1,k+1),t=v(j,k+1);detailSphere.push([p,q,r],[p,r,t]);}})();
function meshForScene(scene){
 const data=[];
 function vert(p,n,mat){data.push([p[0],p[1],p[2],n[0],n[1],n[2],mat]);}
 function qRotate(v,q){if(!q)return v;const [a,b,c,d]=q,[x,y,z]=v;const tx=2*(b*z-c*y),ty=2*(c*x-a*z),tz=2*(a*y-b*x);return [x+d*tx+b*tz-c*ty,y+d*ty+c*tx-a*tz,z+d*tz+a*ty-b*tx]}
 function sphere(b){const base=10+(b.n>8?b.n-8:b.n);for(const tri of sphereCache){const band=tri.reduce((s,n)=>s+n[2],0)/3;const mat=b.n>8&&Math.abs(band)>.57?10:base;for(const n of tri){const nr=qRotate(n,b.roll);vert([b.x+nr[0]*8.1,b.y+nr[1]*8.1,(b.z??8.1)+nr[2]*8.1],nr,mat);}}}
 function ellipsoid(center,radii,dx,dy,mat){const detail=Math.max(...radii)>10?sphereCache:detailSphere;for(const tri of detail){for(const n of tri){const p=[center[0]+dx*n[0]*radii[0]-dy*n[1]*radii[1],center[1]+dy*n[0]*radii[0]+dx*n[1]*radii[1],center[2]+n[2]*radii[2]];const norm=[dx*n[0]/radii[0]-dy*n[1]/radii[1],dy*n[0]/radii[0]+dx*n[1]/radii[1],n[2]/radii[2]],len=Math.hypot(...norm)||1;vert(p,norm.map(x=>x/len),mat);}}}
 function actorHands(q,actor,rear,slope){
  const dx=Math.cos(q.angle),dy=Math.sin(q.angle),side=-1,skin=33,shirt=36,suit=actor.house?38:35;
  const at=(d,l,z)=>[q.x-dx*d-dy*l,q.y-dy*d+dx*l,z],height=d=>8.1+Math.max(0,d-8)*slope;
  // Bridge palm rests alongside the shaft, fingers form a stable open bridge.
  const bridge=Math.min(63,Math.max(22,rear-12)),palm=at(bridge+7,side*17,Math.max(4.5,height(bridge)-6));
  ellipsoid(palm,[16,13,4.5],dx,dy,skin);
  for(let j=0;j<4;j++){const lateral=side*(7+j*6),baseZ=Math.max(4.7,height(bridge)-6);const start=at(bridge-1,lateral,baseZ),joint=at(bridge-11,side*(6+j*7),bridge<rear-7?3.5:14.5),end=at(bridge-23+(j===3?6:0),side*(5+j*8),bridge<rear-7?2.6:14);ellipsoid(start,[4,3.1,2.6],dx,dy,skin);tube(start,joint,3.0,2.65,skin);ellipsoid(joint,[2.9,2.65,2.5],dx,dy,skin);tube(joint,end,2.55,1.9,skin);ellipsoid(end,[3,2.05,1.9],dx,dy,skin);ellipsoid([end[0]+dx,end[1]+dy,end[2]+1.3],[2.1,1.38,.65],dx,dy,41);}
  // Thumb reaches toward the index without covering the cue path or target.
  const t0=at(bridge+8,side*8,Math.max(5,height(bridge)-4)),tMid=at(bridge+1,side*4.6,Math.max(6,height(bridge)-1)),t1=at(bridge-7,side*3.6,height(bridge)+.1);ellipsoid(t0,[5,4,3.4],dx,dy,skin);tube(t0,tMid,3.3,2.9,skin);ellipsoid(tMid,[3,2.8,2.5],dx,dy,skin);tube(tMid,t1,2.8,2.4,skin);ellipsoid(t1,[2.9,2.4,2.0],dx,dy,skin);
  const wrist=at(bridge+25,side*17,Math.max(7,height(bridge)-1));ellipsoid(wrist,[9,7,4.8],dx,dy,skin);tube(palm,wrist,7,6,skin);const cuff=at(bridge+39,side*17,Math.max(13,height(bridge)+8));tube(wrist,cuff,6,8,shirt);
  // Take the visible forearm to an actual rail, so the sleeve never ends on the felt.
  // Prefer the bridge-hand side/behind the shot; the rest of the arm stays outside play.
  const edges=[[-45,cuff[1]],[405,cuff[1]],[cuff[0],-45],[cuff[0],765]];
  const score=e=>{const x=e[0]-cuff[0],y=e[1]-cuff[1],ahead=x*dx+y*dy,lateral=side*(-dy*x+dx*y);return Math.hypot(x,y)+(ahead>8?ahead*4:0)+(lateral<0?-lateral*3:0)};
  const edge=edges.reduce((a,b)=>score(a)<score(b)?a:b),length=Math.hypot(edge[0]-cuff[0],edge[1]-cuff[1]);
  const elbow=[edge[0],edge[1],Math.max(24,cuff[2]+length*.1)],mid=[cuff[0]+(elbow[0]-cuff[0])*.48,cuff[1]+(elbow[1]-cuff[1])*.48,cuff[2]+(elbow[2]-cuff[2])*.42];
  tube(cuff,mid,8,10,suit);ellipsoid(mid,[10,10,9],dx,dy,suit);tube(mid,elbow,10,12,suit);const out=length>1?[(edge[0]-cuff[0])/length,(edge[1]-cuff[1])/length]:[0,1];const sleeve=[elbow[0]+out[0]*44,elbow[1]+out[1]*44,elbow[2]+10];tube(elbow,sleeve,12,14,suit);
  // Grip palm follows the moving cue precisely. Fingers curl below the shaft.
  const gd=q.pull+13+286,gz=height(gd),grip=at(gd,7,gz+3);ellipsoid(grip,[15,8,6],dx,dy,skin);
  for(let j=0;j<4;j++){const d=gd-10+j*6,top=at(d,5,gz+7),bottom=at(d,-2,gz-5);tube(top,bottom,2.7,2.4,skin);ellipsoid(bottom,[3,2.4,2.3],dx,dy,skin);}
  const gw=at(gd+19,12,gz+6),gc=at(gd+33,16,gz+10);tube(grip,gw,7,6,skin);tube(gw,gc,6,9,shirt);
  // Only show the full person when the camera is looking from another side;
  // in the player's first-person view only the practical hands and cue appear.
  if(actor.showBody){const body=Math.max(rear+103,gd-q.pull-55),hip=at(body,26,-82),chest=at(body-36,20,15),head=at(body-58,15,77);ellipsoid(hip,[31,35,28],dx,dy,suit);ellipsoid(chest,[42,38,48],dx,dy,suit);ellipsoid(head,[18,19,23],dx,dy,skin);ellipsoid([head[0]+dx*16,head[1]+dy*16,head[2]-3],[5,4.5,5],dx,dy,skin);for(const l of [-1,1])ellipsoid([head[0]-dy*18*l,head[1]+dx*18*l,head[2]-1],[4,3,6],dx,dy,skin);ellipsoid([head[0]-dx*3,head[1]-dy*3,head[2]+11],[18,20,13],dx,dy,37);const neck=at(body-51,16,48);tube(chest,neck,14,12,suit);tube(neck,head,10,10,skin);const shoulder=at(body-39,39,29);const elbow=at(body-20,51,gz+17);tube(shoulder,elbow,11,10,suit);tube(elbow,gc,10,9,suit);const shoulder2=at(body-40,-19,17);tube(shoulder2,sleeve,11,10,suit);for(const l of [11,42]){const upper=at(body,l,-95),knee=at(body+9,l,-153),foot=at(body+4,l,-207);tube(upper,knee,15,12,39);tube(knee,foot,12,7,39);ellipsoid(at(body-8,l,-213),[22,11,6],dx,dy,39);}}
 }

 function tube(a,b,r0,r1,mat){
  const dv=b.map((v,i)=>v-a[i]),length=Math.hypot(...dv);if(length<.001)return;
  const d=dv.map(x=>x/length),u0=[-d[1],d[0],0],ul=Math.hypot(...u0)||1,u=u0.map(x=>x/ul),v=[d[1]*u[2]-d[2]*u[1],d[2]*u[0]-d[0]*u[2],d[0]*u[1]-d[1]*u[0]];
  for(let k=0;k<12;k++){const ns=[k,k+1].map(i=>u.map((x,j)=>x*Math.cos(i*Math.PI/6)+v[j]*Math.sin(i*Math.PI/6)));const [x,y]=ns,A=a.map((q,i)=>q+x[i]*r0),B=a.map((q,i)=>q+y[i]*r0),C=b.map((q,i)=>q+y[i]*r1),D=b.map((q,i)=>q+x[i]*r1);for(const [p,n] of [[A,x],[B,y],[C,y],[A,x],[C,y],[D,x]])vert(p,n,mat);}
 }
 for(const b of scene?.balls||[])if(!b.out&&Number.isFinite(b.x)&&Number.isFinite(b.y))sphere(b);
 if(scene?.cue){const q=scene.cue,dx=Math.cos(q.angle),dy=Math.sin(q.angle),rearX=dx>0?q.x/Math.max(.001,dx):(360-q.x)/Math.max(.001,-dx),rearY=dy>0?q.y/Math.max(.001,dy):(720-q.y)/Math.max(.001,-dy),rear=Math.min(rearX,rearY),slope=Math.min(.85,Math.max(.035,9.6/Math.max(11,rear-8))),at=d=>[q.x-dx*(q.pull+13+d),q.y-dy*(q.pull+13+d),8.1+Math.max(0,q.pull+5+d)*slope];const tip={blue:23,green:28,red:29}[q.tip]||23,butt={maple:26,walnut:21,ebony:25}[q.style]||21;tube(at(0),at(3),2.2,2.2,tip);tube(at(3),at(14),2.2,2.25,22);tube(at(14),at(255),2.25,4,20);tube(at(255),at(400),4,5.1,butt);tube(at(400),at(415),5.1,5.1,q.style==='ebony'?25:22);if(q.style==='ebony'){tube(at(256),at(261),4.08,4.08,2);tube(at(393),at(398),5.14,5.14,2);}if(scene.actor)actorHands(q,scene.actor,rear,slope);}
 for(const b of scene?.drops||[])if(Number.isFinite(b.z)){sphere(b);const r=b.pocket===2||b.pocket===3?19:17.5,v=Math.sin(b.phase*6.283*1.4)*(1-b.phase)*6;for(let j=0;j<7;j++){const a=j*Math.PI*2/7;const top=[b.x+(r+1)*Math.cos(a),b.y+(r+1)*Math.sin(a),-7],middle=[b.x+(r*.78+v)*Math.cos(a),b.y+(r*.78+v)*Math.sin(a),-29],end=[b.x+(r*.5+v*.5)*Math.cos(a),b.y+(r*.5+v*.5)*Math.sin(a),-49];tube(top,middle,.65,.65,32);tube(middle,end,.65,.65,32);}}
 if(scene?.rack){const z=scene.rack.z,shift=scene.rack.shift,a=[180,199+shift,z],b=[131,114+shift,z],c=[229,114+shift,z];tube(a,b,2.7,2.7,2);tube(b,c,2.7,2.7,2);tube(c,a,2.7,2.7,2);}
 const out=new ArrayBuffer(data.length*10),v=new DataView(out);let i=0;
 for(const p of data){v.setInt16(i,Math.round(p[0]*10),true);v.setInt16(i+2,Math.round(p[1]*10),true);v.setInt16(i+4,Math.round(p[2]*10),true);v.setInt8(i+6,Math.round(p[3]*127));v.setInt8(i+7,Math.round(p[4]*127));v.setInt8(i+8,Math.round(p[5]*127));v.setUint8(i+9,p[6]);i+=10;}return out;
}
function draw(canvas,c,w,h,panX,panY,zoom,scene){
 if(!ready)return false;
 const ratio=Math.min(2,window.devicePixelRatio||1),pw=Math.max(1,Math.round(w*ratio)),ph=Math.max(1,Math.round(h*ratio));
 const {ambientTick=0,...geometry}=scene||{};const dk=JSON.stringify(geometry);const key=[dk,ambientTick,pw,ph,...c.eye,...c.right,...c.up,...c.forward,c.focal,c.cx,c.cy,panX,panY,zoom].join(',');
 if(last===key)return true;
 last=key;if(canvas.width!==pw||canvas.height!==ph){canvas.width=pw;canvas.height=ph;}
 if(dk!==dynamicKey){dynamicKey=dk;const bytes=meshForScene(scene);dynamicCount=bytes.byteLength/10;gl.bindBuffer(gl.ARRAY_BUFFER,dynamicBuffer);gl.bufferData(gl.ARRAY_BUFFER,bytes,gl.DYNAMIC_DRAW);}
 gl.viewport(0,0,pw,ph);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(program);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
 function layout(){for(const [name,size,type,norm,off] of [['aPos',3,gl.SHORT,false,0],['aNormal',3,gl.BYTE,true,6],['aMaterial',1,gl.UNSIGNED_BYTE,false,9]]){
  const ix=gl.getAttribLocation(program,name);if(ix>=0){gl.enableVertexAttribArray(ix);gl.vertexAttribPointer(ix,size,type,norm,10,off);}}}
 layout();
 const u=n=>gl.getUniformLocation(program,n);
 gl.uniform3fv(u('uEye'),c.eye);gl.uniform3fv(u('uRight'),c.right);gl.uniform3fv(u('uUp'),c.up);gl.uniform3fv(u('uForward'),c.forward);
 gl.uniform2f(u('uSize'),w,h);gl.uniform2f(u('uCenter'),c.cx*zoom+panX,c.cy*zoom+panY);gl.uniform1f(u('uFocal'),c.focal*zoom);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,woodTexture);gl.uniform1i(u('uWoodTexture'),0);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,feltTexture);gl.uniform1i(u('uFeltTexture'),1);gl.uniform1f(u('uHasTextures'),hasTextures);gl.uniform1f(u('uLampTime'),ambientTick*.2);const shadow=new Float32Array(48);for(const b of scene?.balls||[])if(!b.out&&b.n>=0&&b.n<16){shadow[b.n*3]=b.x;shadow[b.n*3+1]=b.y;shadow[b.n*3+2]=1;}gl.uniform3fv(u('uBallShadows[0]'),shadow);
 gl.drawArrays(gl.TRIANGLES,0,count);if(dynamicCount){gl.bindBuffer(gl.ARRAY_BUFFER,dynamicBuffer);layout();gl.drawArrays(gl.TRIANGLES,0,dynamicCount);}return true;
}
window.Pool3D={init,draw,meshForScene,isReady:()=>ready,hasFailed:()=>failed};
})();
