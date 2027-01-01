# Exercise the actual WebGL ES shaders and exported table mesh headlessly, using
# an EGL OpenGL ES 2 pbuffer. This is a model render, not a browser screenshot.
import ctypes as c, os, re, gzip, math, json
from PIL import Image
import numpy as np
os.environ['EGL_PLATFORM']='surfaceless';os.environ['LIBGL_ALWAYS_SOFTWARE']='1'
egl=c.CDLL('libEGL.so.1');gl=c.CDLL('libGLESv2.so.2')
I=c.c_int;U=c.c_uint;P=c.c_void_p;F=c.c_float
def bind(lib,name,ret,args):
 fn=getattr(lib,name);fn.restype=ret;fn.argtypes=args;return fn
get=bind(egl,'eglGetDisplay',P,[P]);init=bind(egl,'eglInitialize',U,[P,c.POINTER(I),c.POINTER(I)])
choose=bind(egl,'eglChooseConfig',U,[P,c.POINTER(I),c.POINTER(P),I,c.POINTER(I)])
api=bind(egl,'eglBindAPI',U,[U]);surface=bind(egl,'eglCreatePbufferSurface',P,[P,P,c.POINTER(I)])
context=bind(egl,'eglCreateContext',P,[P,P,P,c.POINTER(I)]);current=bind(egl,'eglMakeCurrent',U,[P,P,P,P])
d=get(None);a=I();b=I();assert init(d,c.byref(a),c.byref(b));assert api(0x30A0)
attrs=(I*15)(0x3033,1,0x3040,4,0x3024,8,0x3023,8,0x3022,8,0x3025,24,0x3021,8,0x3038)
cfg=P();n=I();assert choose(d,attrs,c.byref(cfg),1,c.byref(n)) and n.value
w,h=780,1150;surf=surface(d,cfg,(I*5)(0x3057,w,0x3056,h,0x3038));ctx=context(d,cfg,None,(I*3)(0x3098,2,0x3038));assert current(d,surf,surf,ctx)
create_shader=bind(gl,'glCreateShader',U,[U]);shader_source=bind(gl,'glShaderSource',None,[U,I,c.POINTER(c.c_char_p),c.POINTER(I)]);compile_shader=bind(gl,'glCompileShader',None,[U]);get_shader=bind(gl,'glGetShaderiv',None,[U,U,c.POINTER(I)]);log_shader=bind(gl,'glGetShaderInfoLog',None,[U,I,c.POINTER(I),P])
code=open('pool-3d.js').read()
def shader(kind,name):
 source=re.search(r'const '+name+r'=`([\s\S]*?)`;',code).group(1).encode();s=create_shader(kind);src=c.c_char_p(source);shader_source(s,1,c.byref(src),None);compile_shader(s);done=I();get_shader(s,0x8B81,c.byref(done));buff=c.create_string_buffer(4096);log_shader(s,4096,None,buff);assert done.value,buff.value.decode();return s
create_program=bind(gl,'glCreateProgram',U,[]);attach=bind(gl,'glAttachShader',None,[U,U]);link=bind(gl,'glLinkProgram',None,[U]);get_program=bind(gl,'glGetProgramiv',None,[U,U,c.POINTER(I)]);use=bind(gl,'glUseProgram',None,[U])
p=create_program();attach(p,shader(0x8B31,'vertex'));attach(p,shader(0x8B30,'fragment'));link(p);ok=I();get_program(p,0x8B82,c.byref(ok));assert ok.value;use(p)
gen=bind(gl,'glGenBuffers',None,[I,c.POINTER(U)]);bb=U();gen(1,c.byref(bb));bind(gl,'glBindBuffer',None,[U,U])(0x8892,bb)
raw=gzip.open('pool-venetian.mesh.gz','rb').read();dynamic=os.environ.get('POOL_DYNAMIC_MESH');
if dynamic:raw+=open(dynamic,'rb').read()
assert len(raw)%30==0
buf=c.create_string_buffer(raw);bind(gl,'glBufferData',None,[U,c.c_ssize_t,P,U])(0x8892,len(raw),buf,0x88E4)
attr=bind(gl,'glGetAttribLocation',I,[U,c.c_char_p]);enable=bind(gl,'glEnableVertexAttribArray',None,[U]);pointer=bind(gl,'glVertexAttribPointer',None,[U,I,U,c.c_ubyte,I,P])
for name,size,typ,norm,offset in [('aPos',3,0x1402,0,0),('aNormal',3,0x1400,1,6),('aMaterial',1,0x1401,0,9)]:
 ix=attr(p,name.encode());assert ix>=0;enable(ix);pointer(ix,size,typ,norm,10,P(offset))
uniform=bind(gl,'glGetUniformLocation',I,[U,c.c_char_p]);u3=bind(gl,'glUniform3f',None,[I,F,F,F]);u2=bind(gl,'glUniform2f',None,[I,F,F]);u1=bind(gl,'glUniform1f',None,[I,F])
# Load the same real image crops and field sampling used by the WebGL renderer.
gen_tex=bind(gl,'glGenTextures',None,[I,c.POINTER(U)]);active_tex=bind(gl,'glActiveTexture',None,[U]);bind_tex=bind(gl,'glBindTexture',None,[U,U])
tex_img=bind(gl,'glTexImage2D',None,[U,I,I,I,I,I,U,U,P]);tex_param=bind(gl,'glTexParameteri',None,[U,U,I]);mips=bind(gl,'glGenerateMipmap',None,[U]);u_i=bind(gl,'glUniform1i',None,[I,I])
for i,(file,rect,name) in enumerate([('pool-material-reference.webp',(520,501,670,531),'uWoodTexture'),('pool-photo-portrait.webp',(320,350,540,520),'uFeltTexture')]):
 img=Image.open(file).convert('RGBA').crop(rect).resize((256,256),Image.Resampling.BILINEAR);data=c.create_string_buffer(img.tobytes());tex=U();gen_tex(1,c.byref(tex));active_tex(0x84C0+i);bind_tex(0x0DE1,tex);tex_img(0x0DE1,0,0x1908,256,256,0,0x1908,0x1401,data);tex_param(0x0DE1,0x2801,0x2703);tex_param(0x0DE1,0x2800,0x2601);tex_param(0x0DE1,0x2802,0x2901);tex_param(0x0DE1,0x2803,0x2901);mips(0x0DE1);u_i(uniform(p,name.encode()),i)
u1(uniform(p,b'uHasTextures'),1.0)
shadows=json.loads(os.environ.get('POOL_SHADOW_POSITIONS','[]'));v=[0.0]*48
for b in shadows:v[b['n']*3:b['n']*3+3]=[b['x'],b['y'],1.0]
bind(gl,'glUniform3fv',None,[I,I,c.POINTER(F)])(uniform(p,b'uBallShadows[0]'),16,(F*48)(*v))
vp=bind(gl,'glViewport',None,[I,I,I,I]);vp(0,0,w,h);bind(gl,'glEnable',None,[U])(0x0B71)
bind(gl,'glDepthFunc',None,[U])(0x0203);bind(gl,'glClearColor',None,[F,F,F,F])(.028,.018,.012,1)
clear=bind(gl,'glClear',None,[U]);draw=bind(gl,'glDrawArrays',None,[U,I,I]);read=bind(gl,'glReadPixels',None,[I,I,I,I,U,U,P]);err=bind(gl,'glGetError',U,[])
for yaw,elev,name in ([] if os.environ.get('POOL_FRAME_ONLY') else [(42,28,'standing'),(90,28,'standing-side'),(-138,28,'standing-far'),(0,90,'top'),(0,48,'play')]):
 y,e=map(math.radians,(yaw,elev));co,si,ce,se=math.cos(y),math.sin(y),math.cos(e),math.sin(e)
 R=np.array([co,-si,0]);UP=np.array([-si*se,-co*se,ce]);FW=np.array([-si*ce,-co*ce,-se]);play=name=='play';eye=np.array([180,360,0 if play else -72])-FW*max(650 if play else 810,min(1240,382/max(.01,se)))
 coords=[]
 margin=42 if play else 60
 for x in (-margin,360+margin):
  for y in (-margin,720+margin):
   for z in (-12 if play else -220,14):
    rel=np.array([x,y,z])-eye;coords.append([rel@R/(rel@FW),-rel@UP/(rel@FW)])
 lo=np.min(coords,axis=0);hi=np.max(coords,axis=0);focal=min((w-24)/(hi[0]-lo[0]),(h-20)/(hi[1]-lo[1]));cx=w/2-(lo[0]+hi[0])*focal/2;cy=h/2-(lo[1]+hi[1])*focal/2
 for k,val in [('uEye',eye),('uRight',R),('uUp',UP),('uForward',FW)]:u3(uniform(p,k.encode()),*val)
 u2(uniform(p,b'uSize'),w,h);u2(uniform(p,b'uCenter'),cx,cy);u1(uniform(p,b'uFocal'),focal)
 clear(0x4100);draw(4,0,len(raw)//10);assert err()==0
 img=c.create_string_buffer(w*h*4);read(0,0,w,h,0x1908,0x1401,img);Image.frombytes('RGBA',(w,h),img.raw).transpose(Image.Transpose.FLIP_TOP_BOTTOM).convert('RGB').save('/workspace/scratch/07f78b041c53/venetian-gpu-'+name+'.jpg',quality=90)
 print('PASS real EGL OpenGL ES table render',name,flush=True)
# Render a real gameplay camera captured from the geometry/aim integration test.
if os.environ.get('POOL_CAMERA_JSON'):
 q=json.load(open(os.environ['POOL_CAMERA_JSON']));cam=q['camera'];ratio=w/q['width']
 for k,val in [('uEye',cam['eye']),('uRight',cam['right']),('uUp',cam['up']),('uForward',cam['forward'])]:u3(uniform(p,k.encode()),*val)
 u2(uniform(p,b'uSize'),w,h);u2(uniform(p,b'uCenter'),(cam['cx']*q['zoom']+q['panX'])*ratio,(cam['cy']*q['zoom']+q['panY'])*ratio);u1(uniform(p,b'uFocal'),cam['focal']*q['zoom']*ratio)
 clear(0x4100);draw(4,0,len(raw)//10);assert err()==0
 img=c.create_string_buffer(w*h*4);read(0,0,w,h,0x1908,0x1401,img);Image.frombytes('RGBA',(w,h),img.raw).transpose(Image.Transpose.FLIP_TOP_BOTTOM).convert('RGB').save(os.environ.get('POOL_RENDER_OUTPUT','/workspace/scratch/07f78b041c53/venetian-gpu-autoshot.jpg'),quality=92)
 print('PASS actual far-end auto-shot camera render',flush=True)
