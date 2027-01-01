# Generate the exact rotatable table mesh used by the phone game, with a
# photographic-model-style render for visual review. All dimensions follow
# pool.js's 360 x 720 playing area, six pocket centers and 8.1 ball radius.
import bpy, math, struct, gzip, os
from mathutils import Vector
from math import sin,cos,pi
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
W,H=360,720
def xyz(x,y,z):return ((x-180)/100,(y-360)/100,z/100)
mats=[]
def mat(name,color,metal=0,rough=.5):
 m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);m.use_nodes=True;b=m.node_tree.nodes.get('Principled BSDF');b.inputs['Base Color'].default_value=(*color,1);b.inputs['Roughness'].default_value=rough;b.inputs['Metallic'].default_value=metal;mats.append(m);return m
wood=mat('Dark hand-polished walnut',(.095,.046,.023),0,.3)
wood2=mat('Satin walnut inset',(.155,.069,.032),0,.4)
gold=mat('Aged brass',(.62,.38,.115),.75,.28)
felt=mat('Deep royal emerald cloth',(.013,.105,.047),0,.88)
leather=mat('Dark burgundy leather',(.045,.013,.009),0,.58)
inside=mat('Pocket interior',(.006,.004,.002),0,.9)
rug=mat('Faded brown rug',(.043,.021,.015),0,.95)
floor=mat('Dark plank oak',(.085,.038,.017),0,.68)
ivory=mat('Ivory diamond sights',(.80,.59,.32),.15,.35)
trim=mat('Black lacquered molding',(.027,.012,.006),0,.35)
burgundy=mat('Burgundy cushion cap cloth',(.23,.022,.025),0,.82)
wall=mat('Smoky room walnut',(.032,.018,.012),0,.7)
walltrim=mat('Dim wall paneling',(.054,.031,.019),0,.7)
fringe=mat('Woven old-gold pocket cord',(.62,.37,.09),0,.88)
# Fine procedural material grain for the model proof render; the browser
# shader uses the same material identifiers and directional grain.
for m in (wood,wood2,floor):
 n=m.node_tree.nodes;l=m.node_tree.links;b=n.get('Principled BSDF')
 tex=n.new('ShaderNodeTexNoise');tex.inputs['Scale'].default_value=8;tex.inputs['Detail'].default_value=3;tex.inputs['Roughness'].default_value=.7
 tc=n.new('ShaderNodeTexCoord');mp=n.new('ShaderNodeVectorMath');mp.operation='MULTIPLY';mp.inputs[1].default_value=(3,35,10);l.new(tc.outputs['Generated'],mp.inputs[0]);l.new(mp.outputs[0],tex.inputs['Vector'])
 ramp=n.new('ShaderNodeValToRGB');c=m.diffuse_color[:3];ramp.color_ramp.elements[0].color=tuple(x*.45 for x in c)+(1,);ramp.color_ramp.elements[1].color=tuple(x*1.6 for x in c)+(1,);l.new(tex.outputs['Fac'],ramp.inputs[0]);l.new(ramp.outputs[0],b.inputs['Base Color'])
 n2=n.new('ShaderNodeBump');n2.inputs['Strength'].default_value=.11;n2.inputs['Distance'].default_value=.018;l.new(tex.outputs['Fac'],n2.inputs['Height']);l.new(n2.outputs['Normal'],b.inputs['Normal'])
def mesh(name,pts,faces,m,smooth=False):
 me=bpy.data.meshes.new(name);me.from_pydata([xyz(*p) for p in pts],[],faces);me.update();o=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(o);o.data.materials.append(m)
 if smooth:
  for p in me.polygons:p.use_smooth=True
 return o
def bevel(o,width,segments=2):
 mod=o.modifiers.new('Rounded edges','BEVEL');mod.width=width/100;mod.segments=segments
 mod=o.modifiers.new('Weighted surface normals','WEIGHTED_NORMAL');mod.keep_sharp=True
 return o
def box(name,x,y,z,dx,dy,dz,m,b=0):
 bpy.ops.mesh.primitive_cube_add(size=2,location=xyz(x,y,z));o=bpy.context.object;o.name=name;o.scale=(dx/200,dy/200,dz/200);bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(m)
 if b:bevel(o,b)
 return o
def prism(name,poly,z0,z1,m,b=0):
 if sum(poly[i][0]*poly[(i+1)%len(poly)][1]-poly[(i+1)%len(poly)][0]*poly[i][1] for i in range(len(poly)))<0:poly=list(reversed(poly))
 n=len(poly);p=[(*xy,z0) for xy in poly]+[(*xy,z1) for xy in poly];f=[tuple(range(n-1,-1,-1)),tuple(range(n,2*n))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
 o=mesh(name,p,f,m)
 if b:bevel(o,b)
 return o
def lathe(name,x,y,rings,m,segments=18,closed=True):
 pts=[];faces=[]
 for z,r,dx,dy in rings:
  for j in range(segments):
   a=2*pi*j/segments;pts.append((x+dx+r*cos(a),y+dy+r*sin(a),z))
 for i in range(len(rings)-1):
  for j in range(segments):k=(j+1)%segments;faces.append((i*segments+j,i*segments+k,(i+1)*segments+k,(i+1)*segments+j))
 if closed:faces.extend([tuple(range(segments-1,-1,-1)),tuple(range((len(rings)-1)*segments,len(rings)*segments))])
 return mesh(name,pts,faces,m,True)
def tube(name,points,r,m,segments=6):
 # Small tubular trim and basket strands with real depth.
 p=[];f=[]
 for i,pos in enumerate(points):
  v=Vector(pos);t=Vector(points[min(i+1,len(points)-1)])-Vector(points[max(0,i-1)]);t.normalize();a=t.cross(Vector((0,0,1)))
  if a.length<.01:a=t.cross(Vector((0,1,0)))
  a.normalize();b=t.cross(a).normalized()
  for j in range(segments):
   q=v+r*(cos(2*pi*j/segments)*a+sin(2*pi*j/segments)*b);p.append(tuple(q))
 for i in range(len(points)-1):
  for j in range(segments):k=(j+1)%segments;f.append((i*segments+j,i*segments+k,(i+1)*segments+k,(i+1)*segments+j))
 return mesh(name,p,f,m,True)
# Genuine curved cuts in the cloth perimeter; no painted holes.
def arc(cx,cy,r,a0,a1,n=10):
 return [(cx+r*cos(a0+(a1-a0)*i/n),cy+r*sin(a0+(a1-a0)*i/n)) for i in range(n+1)]
p=arc(0,0,17,0,pi/2)+arc(0,H/2,19,-pi/2,pi/2)+arc(0,H,17,-pi/2,0)+arc(W,H,17,pi,3*pi/2)+arc(W,H/2,19,pi/2,3*pi/2)+arc(W,0,17,pi/2,pi)
# The first quarter arc must end along the left long rail, start on top.
# This perimeter visits the six pockets clockwise along the table.
prism('Cloth over slate, six cut pockets',p,-3,0,felt)
# frame perimeter built in six sections with separated pocket openings.
def rail(a,b,side):
 dx,dy=(b[0]-a[0],b[1]-a[1]);L=math.hypot(dx,dy);tx,ty=dx/L,dy/L
 nx,ny={'left':(-1,0),'right':(1,0),'top':(0,-1),'bottom':(0,1)}[side]
 def local(t,n,z):return (a[0]+t*tx+n*nx,a[1]+t*ty+n*ny,z)
 def strip(name,n0,n1,z0,z1,m,bv=1,start=0,end=None):
  if end is None:end=L
  q=[local(start,n0,0)[:2],local(end,n0,0)[:2],local(end,n1,0)[:2],local(start,n1,0)[:2]]
  return prism(name,q,z0,z1,m,bv)
 # Sculpted Venetian apron: lower edge descends at middle, rises toward legs.
 # Visual body stays outside the cushion collision geometry.
 N=36;ts=[i*L/N for i in range(N+1)];bottom=lambda t:-55-17*sin(pi*t/L)**.68
 outer=[local(t,37,bottom(t)) for t in ts]+[local(t,37,-5) for t in reversed(ts)]
 inner=[local(t,15,bottom(t)) for t in ts]+[local(t,15,-5) for t in reversed(ts)]
 n=len(outer);faces=[tuple(range(n)),tuple(range(2*n-1,n-1,-1))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
 bevel(mesh('Sculpted Venetian walnut apron',outer+inner,faces,wood),2.0)
 tube('Curved lower molding',[local(t,37.7,bottom(t)+2.0) for t in ts],2.1,trim,8)
 tube('Raised apron highlight',[local(t,38,bottom(t)+5.2) for t in ts],1.15,gold,8)
 strip('Brunswick heavy apron shoulder',25,39,-48,-40,wood2,1.1,4,L-4)
 strip('Heavy lower oak rail',26,40,-54,-50,wood,1.1,4,L-4)
 # Recessed panels shaped within the apron. No fake ball return on a drop-pocket table.
 for t0,t1 in [(L*.07,L*.47),(L*.53,L*.93)]:
  panel=[local(t,37.55,bottom(t)+10) for t in [t0+(t1-t0)*j/12 for j in range(13)]]+[local(t,37.55,-21) for t in [t1,t0]]
  mesh('Raised walnut panel',panel,[tuple(range(len(panel)))],wood2)
  tube('Carved panel outline',panel+[panel[0]],1.1,trim,7)
  t=(t0+t1)/2;z=-30
  disc=[local(t+4.6*cos(2*pi*j/30),38.7,z+4.6*sin(2*pi*j/30)) for j in range(30)];mesh('Round brass apron rosette',disc,[tuple(range(30))],gold)
  tube('Embossed round rosette rim',disc+[disc[0]],.55,ivory,5)
 strip('Upper dark sculpted molding',31,40,-12,-7,trim,1)
 strip('Polished rail',12,38,-8,12,wood,3)
 strip('Brass rail cap edge',35,39,6,10,gold,1.4)
 strip('Inner narrow inlay',14,16,11,12.8,gold,.4)
 # rubber nose, cloth covering and slanted cap. Cushion nose is exactly
 # on the same world coordinate as the simulation's rail.
 ps=[local(t,n,z) for t in [0,L] for n,z in [(0,0),(0,8),(4,11),(13,12),(14,2)]]
 fs=[(0,1,2,3,4),(9,8,7,6,5)]+[(i,(i+1)%5,(i+1)%5+5,i+5) for i in range(5)]
 bevel(mesh('Raised tapered cushion',ps,fs,felt),.9)
 strip('Burgundy rail cloth accent',7.8,12.5,11.5,12.65,burgundy,.25,2,L-2)
 # Carved dentil frieze along the apron under the polished rail.
 for i in range(1,max(2,int(L/8))):
  t=i*L/max(2,int(L/8));q=local(t,38.5,-15)
  if side in ('left','right'):box('Carved walnut dentil',*q,2.7,4.1,5.2,wood2,.6)
  else:box('Carved walnut dentil',*q,4.1,2.7,5.2,wood2,.6)

for x in (0,W):
 rail((x,20),(x,338),'left' if x==0 else 'right');rail((x,382),(x,H-20),'left' if x==0 else 'right')
for y in (0,H):rail((20,y),(W-20,y),'top' if y==0 else 'bottom')
# Brass diamond sights remain on the physical geometry landmarks.
for x in (-24,W+24):
 for y in range(90,H,90):
  if y==H/2:continue
  prism('Brass diamond',[(x,y-3.5),(x+3,y),(x,y+3.5),(x-3,y)],12.05,12.8,ivory,.15)
for y in (-24,H+24):
 for x in (90,180,270):
  prism('Brass diamond',[(x,y-3),(x+3.5,y),(x,y+3),(x-3.5,y)],12.05,12.8,ivory,.15)
# Sculpted cabriole legs, curved knee and foot with slim proportions.
for x,y in ((2,2),(W-2,2),(2,H-2),(W-2,H-2)):
 sx=-1 if x<W/2 else 1;sy=-1 if y<H/2 else 1
 cX=x+16*sx;cY=y+16*sy
 rings=[(-217,11,-3*sx,-3*sy),(-212,13,-2*sx,-2*sy),(-203,12,-2*sx,-2*sy),(-193,10,-7*sx,-7*sy),(-181,9,-19*sx,-19*sy),(-163,10,-16*sx,-16*sy),(-145,12,-3*sx,-3*sy),(-126,16,4*sx,4*sy),(-105,23,14*sx,14*sy),(-88,24,10*sx,10*sy),(-68,18,0,0),(-52,19,0,0)]
 lathe('Carved cabriole leg',cX,cY,rings,wood,24)
 # Brunswick's stepped plinth and substantial oak shoulder blend into the carved leg.
 box('Brunswick stepped foot plinth',cX-3*sx,cY-3*sy,-216,29,29,8,wood2,1.6)
 box('Brunswick carved foot base',cX-3*sx,cY-3*sy,-209,25,25,7,wood,1.4)
 box('Heavy oak shoulder under apron',cX,cY,-61,43,43,19,wood,2)
 lathe('Brass toe band',cX,cY,[(-218,11,-3*sx,-3*sy),(-214,13,-2*sx,-2*sy),(-211,13,-2*sx,-2*sy)],gold,24)
 lathe('Carved knee collar',cX,cY,[(-74,18,1*sx,1*sy),(-70,20,1*sx,1*sy),(-66,20,0,0),(-62,19,0,0)],wood2,24)
 # Raised carved scrolls curl against the outer face instead of flat gilded lines.
 for side in (-1,1):
  xx=cX+sx*14;yy=cY+sy*14; points=[]
  for j in range(30):
   t=j/29;ang=t*2*pi*1.27;r=13*(1-t)+1
   points.append((xx+side*r*cos(ang)*.72,yy+sx*side*r*cos(ang)*.72,-196+r*sin(ang)))
  tube('Cabriole curled foot carving',points,1.9,wood2,8)
  knee=[(cX+sx*(30+3*sin(j*pi/9)),cY+sy*(30+3*sin(j*pi/9)),-112+j*3.2) for j in range(10)]
  tube('Raised knee carving',knee,1.8,wood2,8)

# Six recessed burgundy leather drop pockets with actual open top.
for x,y in ((0,0),(W,0),(0,H/2),(W,H/2),(0,H),(W,H)):
 r=19 if y==H/2 else 17.5
 # Moulded outer pocket casing joins the rails to the cabinet without
 # obstructing the open throat. The inner radius is always outside the lip.
 if y==H/2:lo,hi=(pi/2,3*pi/2) if x==0 else (-pi/2,pi/2)
 else:
  if x==0 and y==0:lo,hi=pi/2,2*pi
  elif x==W and y==0:lo,hi=pi,5*pi/2
  elif x==0 and y==H:lo,hi=0,3*pi/2
  else:lo,hi=-pi/2,pi
 outer=r+19;inner=r+3
 ring=arc(x,y,outer,lo,hi,18)+arc(x,y,inner,hi,lo,18)
 prism('Continuous curved walnut pocket casing',ring,-18,8,wood,1.8)
 tube('Pocket casing brass edge',[(x+outer*cos(lo+(hi-lo)*j/24),y+outer*sin(lo+(hi-lo)*j/24),7) for j in range(25)],1.2,gold,8)
 lathe('Pocket liner',x,y,[(-47,r*.55,0,0),(-25,r*.79,0,0),(2,r,0,0),(8,r+2,0,0),(12,r+2,0,0)],inside,24,False)
 lathe('Leather pocket collar',x,y,[(5,r+1,0,0),(8,r+2,0,0),(12,r+2,0,0)],leather,24,False)
 lathe('Recessed dark pocket',x,y,[(-52,r*.54,0,0),(-49,r*.54,0,0)],inside,24)
 # curved lip and trailing basket. Outer lip is thin leather, with brass casing outside.
 tube('Pocket brass lip',[(x+(r+3)*cos(2*pi*j/30),y+(r+3)*sin(2*pi*j/30),10) for j in range(31)],1.1,wood2,8)
 for k in range(10):
  a=2*pi*k/10
  for d in (-1,1):
   pts=[(x+(r+1-(r*.48)*i/5)*cos(a+d*.8*i/5),y+(r+1-(r*.48)*i/5)*sin(a+d*.8*i/5),-3-48*i/5) for i in range(6)]
   tube('Woven pocket net',pts,.8,gold,5)
 # Dense hand-knotted golden pocket tassels, entirely outside the cloth.
 # A braided band joins the hanging cords; no change to pocket collision mouths.
 ncord=22 if y!=H/2 else 16;rr=outer-2.2
 tube('Woven tassel head band',[(x+rr*cos(lo+(hi-lo)*j/30),y+rr*sin(lo+(hi-lo)*j/30),-9) for j in range(31)],2.6,fringe,8)
 for j in range(ncord):
  a=lo+(hi-lo)*(j+.5)/ncord;rr=outer-2
  ox,oy=x+rr*cos(a),y+rr*sin(a);end=-48-(j%4)*2
  pts=[]
  for k in range(6):
   t=k/5;w=.55*sin(j*1.7+k*2.7);q=(rr+5*t*t);pts.append((x+q*cos(a)+w*sin(a),y+q*sin(a)-w*cos(a),-9+(end+9)*t))
  tube('Individual gold woven cord',pts,1.35,fringe,6)
  tube('Tassel knotted end',[(pts[-1][0],pts[-1][1],end+3),(pts[-1][0],pts[-1][1],end-1)],1.85,fringe,6)

# Room floor and dark rug give the table a grounded shadow; no second table.
box('Floor',180,360,-225,4000,4000,8,floor,0)
# Dark far wall paneling sits outside the entire walk-around camera orbit.
for x in (-1550,1910):
 box('Paneled room wall',x,360,135,28,3460,720,wall,0)
 for y in range(-1100,1900,360):
  box('Wall moulding',x+(-1 if x>0 else 1)*17,y,35,10,325,285,walltrim,2)
for y in (-1390,2110):
 box('Paneled room wall',180,y,135,3460,28,720,wall,0)
 for x in range(-1280,1570,360):
  box('Wall moulding',x,y+(-1 if y>0 else 1)*17,35,325,10,285,walltrim,2)

box('Smoky Persian runner',180,360,-220,555,915,3,rug,1)
for offset in (0,8,16):
 x0=-80+offset;x1=W+80-offset;y0=-80+offset;y1=H+80-offset
 for a,b in [((x0,y0,-217.9),(x1,y0,-217.9)),((x1,y0,-217.9),(x1,y1,-217.9)),((x1,y1,-217.9),(x0,y1,-217.9)),((x0,y1,-217.9),(x0,y0,-217.9))]:
  tube('Rug border',[a,b],.6,wood2,4)
# Export real triangle geometry, normals and material ID; quantized 10 bytes/vertex.
dg=bpy.context.evaluated_depsgraph_get();out=bytearray();tri=0
for obj in list(bpy.context.scene.objects):
 if obj.type!='MESH':continue
 eo=obj.evaluated_get(dg);me=eo.to_mesh();me.calc_loop_triangles();M=eo.matrix_world;N=M.to_3x3().inverted().transposed()
 mi=24 if obj.data.materials[0]==burgundy else 30 if obj.data.materials[0]==wall else 31 if obj.data.materials[0]==walltrim else 32 if obj.data.materials[0]==fringe else mats.index(obj.data.materials[0])
 for t in me.loop_triangles:
  tri+=1
  for li in t.loops:
   v=me.vertices[me.loops[li].vertex_index];q=M@v.co
   nor=(N@me.corner_normals[li].vector).normalized()
   x,y,z=q.x*100+180,q.y*100+360,q.z*100
   out.extend(struct.pack('<hhhbbbB',round(x*10),round(y*10),round(z*10),round(nor.x*127),round(nor.y*127),round(nor.z*127),mi))
 eo.to_mesh_clear()
with gzip.open('pool-venetian.mesh.gz','wb',compresslevel=9) as f:f.write(out)
print('VENETIAN MESH triangles',tri,'bytes',len(out),flush=True)
# Visual proof rendered from the exact same table geometry, not a generated photo.
scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=20;scene.cycles.use_denoising=False
scene.world.color=(.035,.025,.018)
def light(name,loc,power,size,color):
 bpy.ops.object.light_add(type='AREA',location=loc);l=bpy.context.object;l.name=name;l.data.energy=power;l.data.shape='DISK';l.data.size=size;l.data.color=color;l.rotation_euler=(Vector((0,0,0))-l.location).to_track_quat('-Z','Y').to_euler()
light('Warm main lamp',(0,0,5),1400,4,(1,.82,.58));light('Soft side fill',(-5,3,4),500,4,(.72,.83,1));light('Soft edge',(4,-3,3),700,3,(1,.64,.36))
bpy.ops.object.camera_add(location=(6,10,7));cam=bpy.context.object;cam.rotation_euler=(Vector((0,0,-.6))-cam.location).to_track_quat('-Z','Y').to_euler();scene.camera=cam;cam.data.lens=42
scene.render.resolution_x=800;scene.render.resolution_y=1000;scene.render.resolution_percentage=100;scene.render.image_settings.file_format='JPEG';scene.render.filepath='/workspace/scratch/07f78b041c53/venetian-mesh-preview.jpg'
bpy.ops.wm.save_as_mainfile(filepath='/workspace/scratch/07f78b041c53/venetian-table-model.blend')

if os.environ.get('POOL_RENDER','1')=='1':bpy.ops.render.render(write_still=True)
