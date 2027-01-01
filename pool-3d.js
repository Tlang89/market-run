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
 if(mat<.5||mat>8.5){
  base=mat>8.5?vec3(.072,.034,.019):vec3(.21,.121,.068);
  float g=sin(p.z*.40+noise(p*vec3(.012,.013,.051))*7.0+sin(p.y*.027)*2.0)+.35*sin(p.x*.93+p.z*.79);
  base*=.85+.10*g+.16*noise(p*.13);rough=.31;
 }else if(mat<1.5){base=vec3(.24,.126,.052)*(.72+.35*noise(p*vec3(.12,.015,.24)));rough=.38;}
 else if(mat<2.5){base=vec3(.48,.31,.13);metal=.62;rough=.37;}
 else if(mat<3.5){base=vec3(.025,.147,.065)*(.83+.24*noise(p*1.4));rough=.95;}
 else if(mat<4.5){base=vec3(.20,.057,.042)*(.85+.2*noise(p*.4));rough=.6;}
 else if(mat<5.5){base=vec3(.014,.010,.008);rough=.9;}
 else if(mat<6.5){float pat=.6+.18*sin(.13*p.x)*sin(.13*p.y)+.22*noise(p*.45);base=vec3(.17,.085,.059)*pat;rough=.95;}
 else if(mat<7.5){float plank=step(.975,fract((p.x+18.0*floor(p.y/240.0))/77.0));base=vec3(.14,.079,.043)*(.65+.37*noise(vec3(p.x*.27,p.y*.023,p.z))) * (1.0-plank*.65);rough=.73;}
 else {base=vec3(.75,.55,.27);metal=.18;rough=.36;}
 vec3 lamp=vec3(180,360,570),l=normalize(lamp-p),halfv=normalize(l+v);
 float diffuse=max(0.0,dot(n,l));
 float bounce=max(0.0,dot(n,normalize(vec3(-.6,.45,.7))));
 float spec=pow(max(0.0,dot(n,halfv)),mix(70.0,7.0,rough))*(.10+metal*.52);
 float edge=pow(1.0-max(0.0,dot(n,v)),3.0)*(.035+metal*.12);
 float att=1.0/(1.0+dot((lamp-p)/720.0,(lamp-p)/720.0)*.48);
 vec3 lightColor=vec3(1.0,.83,.61);
 float occlusion=(mat>5.5&&mat<7.5)?1.0-.45*exp(-pow((p.x-180.0)/210.0,4.0)-pow((p.y-360.0)/390.0,4.0)):1.0;
 vec3 col=base*(.53+diffuse*1.25*att+bounce*.20)*occlusion*vec3(1.07,.92,.79)+lightColor*(spec*att+edge);
 float fog=clamp((vDepth-1600.0)/1800.0,0.0,.86);
 col=mix(col,vec3(.038,.022,.016),fog);
 gl_FragColor=vec4(clamp(col,0.0,1.0),1.0);
}
`;
let gl=null,program=null,buffer=null,count=0,ready=false,failed=false,last='';
function shader(type,code){const s=gl.createShader(type);gl.shaderSource(s,code);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;}
async function init(canvas){
 try{
  gl=canvas.getContext('webgl',{alpha:false,antialias:true,depth:true,powerPreference:'high-performance'});
  if(!gl)throw Error('WebGL unavailable');
  program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vertex));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  const res=await fetch('pool-venetian.mesh.gz');if(!res.ok)throw Error('table mesh '+res.status);
  let bytes=await res.arrayBuffer();
  const head=new Uint8Array(bytes,0,2);
  if(head[0]===31&&head[1]===139){
   if(typeof DecompressionStream!=='function')throw Error('Table decompression unsupported');
   bytes=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  }
  if(bytes.byteLength%30!==0||bytes.byteLength<300)throw Error('Invalid mesh geometry');
  count=bytes.byteLength/10;
  buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,bytes,gl.STATIC_DRAW);
  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.clearColor(.028,.018,.012,1);ready=true;
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();ready=false;failed=true;});
 }catch(e){failed=true;console.warn('3D table:',e.message);}
}
function draw(canvas,c,w,h,panX,panY,zoom){
 if(!ready)return false;
 const ratio=Math.min(2,window.devicePixelRatio||1),pw=Math.max(1,Math.round(w*ratio)),ph=Math.max(1,Math.round(h*ratio));
 const key=[pw,ph,...c.eye,...c.right,...c.up,...c.forward,c.focal,c.cx,c.cy,panX,panY,zoom].join(',');
 if(last===key)return true;
 last=key;if(canvas.width!==pw||canvas.height!==ph){canvas.width=pw;canvas.height=ph;}
 gl.viewport(0,0,pw,ph);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(program);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
 for(const [name,size,type,norm,off] of [['aPos',3,gl.SHORT,false,0],['aNormal',3,gl.BYTE,true,6],['aMaterial',1,gl.UNSIGNED_BYTE,false,9]]){
  const ix=gl.getAttribLocation(program,name);if(ix>=0){gl.enableVertexAttribArray(ix);gl.vertexAttribPointer(ix,size,type,norm,10,off);}
 }
 const u=n=>gl.getUniformLocation(program,n);
 gl.uniform3fv(u('uEye'),c.eye);gl.uniform3fv(u('uRight'),c.right);gl.uniform3fv(u('uUp'),c.up);gl.uniform3fv(u('uForward'),c.forward);
 gl.uniform2f(u('uSize'),w,h);gl.uniform2f(u('uCenter'),c.cx*zoom+panX,c.cy*zoom+panY);gl.uniform1f(u('uFocal'),c.focal*zoom);
 gl.drawArrays(gl.TRIANGLES,0,count);return true;
}
window.Pool3D={init,draw,isReady:()=>ready,hasFailed:()=>failed};
})();
