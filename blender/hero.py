import bpy, bmesh, math, random, sys
from mathutils import Vector, Euler
a=sys.argv[sys.argv.index('--')+1:]
OUT,W,H,SPP=a[0],int(a[1]),int(a[2]),int(a[3])
random.seed(7)
bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene; C=S.collection

def mat(name,col,rough=.5,metal=0,coat=0,trans=0,emit=0,var=0,noise=0,nscale=8,bump=0,bscale=30,col2=None,ior=1.5):
    m=bpy.data.materials.new(name); m.use_nodes=True
    n=m.node_tree.nodes; l=m.node_tree.links
    p=next(x for x in n if x.type=='BSDF_PRINCIPLED')
    p.inputs['Base Color'].default_value=(*col,1); p.inputs['Roughness'].default_value=rough
    p.inputs['Metallic'].default_value=metal; p.inputs['Coat Weight'].default_value=coat
    p.inputs['Transmission Weight'].default_value=trans; p.inputs['IOR'].default_value=ior
    if emit:
        p.inputs['Emission Color'].default_value=(*col,1); p.inputs['Emission Strength'].default_value=emit
    tc=n.new('ShaderNodeTexCoord'); oi=n.new('ShaderNodeObjectInfo')
    off=n.new('ShaderNodeVectorMath'); off.operation='ADD'
    sc=n.new('ShaderNodeVectorMath'); sc.operation='SCALE'; sc.inputs['Scale'].default_value=1
    cmb=n.new('ShaderNodeCombineXYZ'); mul=n.new('ShaderNodeMath'); mul.operation='MULTIPLY'; mul.inputs[1].default_value=40
    l.new(oi.outputs['Random'],mul.inputs[0]); l.new(mul.outputs[0],cmb.inputs[0]); l.new(mul.outputs[0],cmb.inputs[1])
    l.new(tc.outputs['Object'],off.inputs[0]); l.new(cmb.outputs[0],off.inputs[1])
    if col2 or var:
        c2=col2 or tuple(c*(1-var) for c in col)
        mix=n.new('ShaderNodeMix'); mix.data_type='RGBA'
        mix.inputs[6].default_value=(*col,1); mix.inputs[7].default_value=(*c2,1)
        nt=n.new('ShaderNodeTexNoise'); nt.inputs['Scale'].default_value=nscale; nt.inputs['Detail'].default_value=8
        l.new(off.outputs[0],nt.inputs['Vector'])
        ad=n.new('ShaderNodeMath'); ad.operation='ADD'
        m1=n.new('ShaderNodeMath'); m1.operation='MULTIPLY'; m1.inputs[1].default_value=.6 if var else 0
        m2=n.new('ShaderNodeMapRange'); m2.inputs[1].default_value=.35; m2.inputs[2].default_value=.65; m2.inputs[4].default_value=.5 if var else 1
        l.new(oi.outputs['Random'],m1.inputs[0]); l.new(nt.outputs[0],m2.inputs[0])
        l.new(m1.outputs[0],ad.inputs[0]); l.new(m2.outputs[0],ad.inputs[1])
        l.new(ad.outputs[0],mix.inputs[0]); l.new(mix.outputs[2],p.inputs['Base Color'])
    if bump:
        b=n.new('ShaderNodeBump'); b.inputs['Strength'].default_value=bump; b.inputs['Distance'].default_value=.01
        nt=n.new('ShaderNodeTexNoise'); nt.inputs['Scale'].default_value=bscale; nt.inputs['Detail'].default_value=4
        l.new(off.outputs[0],nt.inputs['Vector']); l.new(nt.outputs[0],b.inputs['Height']); l.new(b.outputs[0],p.inputs['Normal'])
    return m

GLAZE=mat('glaze',(.012,.075,.058),.12,coat=.6,var=.65,nscale=5,bump=.35,bscale=11)
GROUT=mat('grout',(.05,.06,.055),.9)
STONE=mat('stone',(.50,.43,.34),.32,var=.35,nscale=7,bump=.12,bscale=40)
SLAB=mat('slab',(.16,.14,.12),.9)
PLASTER=mat('plaster',(.30,.27,.23),.85,col2=(.22,.20,.175),nscale=2,bump=.15,bscale=14)
ENAMEL=mat('enamel',(.85,.82,.76),.09,coat=.8)
BRASS=mat('brass',(.78,.50,.20),.2,metal=1,bump=.03,bscale=60)
GLASS=mat('glass',(.93,.98,.96),.0,trans=1,ior=1.45)
WATER=mat('water',(.75,.93,.92),.02,trans=1,ior=1.33,bump=.5,bscale=7)
OAK=mat('oak',(.36,.18,.075),.42,col2=(.20,.085,.032),nscale=6,bump=.12,bscale=50)
LINEN=mat('linen',(.72,.64,.53),.95,bump=.6,bscale=140)
LEAF=mat('leaf',(.07,.14,.075),.5,var=.4)
WARM=mat('warm',(1,.62,.30),emit=9)
GLOBE=mat('globe',(1,.70,.42),emit=6)
FRAME=mat('frame',(.025,.02,.018),.4)

def add(name,me,m,loc=(0,0,0),rot=(0,0,0)):
    o=bpy.data.objects.new(name,me); C.objects.link(o); o.location=loc; o.rotation_euler=rot
    if m and not me.materials: me.materials.append(m)
    return o
def boxmesh(sx,sy,sz,bev=.004,seg=2):
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); bmesh.ops.scale(bm,vec=(sx,sy,sz),verts=bm.verts)
    if bev: bmesh.ops.bevel(bm,geom=bm.edges[:],offset=bev,segments=seg,profile=.5,affect='EDGES')
    me=bpy.data.meshes.new('b'); bm.to_mesh(me); bm.free(); return me
def box(sx,sy,sz,m,loc,rot=(0,0,0),bev=.004): return add('box',boxmesh(sx,sy,sz,bev),m,loc,rot)
def smooth(me):
    for f in me.polygons: f.use_smooth=True
    return me
def lathe(prof,m,loc,sx=1,sy=1,n=96,power=2.0,rot=(0,0,0)):
    bm=bmesh.new(); rings=[]
    for r,z in prof:
        ring=[]
        for i in range(n):
            t=2*math.pi*i/n; c,s=math.cos(t),math.sin(t)
            x=math.copysign(abs(c)**(2/power),c); y=math.copysign(abs(s)**(2/power),s)
            ring.append(bm.verts.new((x*(r+sx-1),y*(r+sy-1),z)) if False else bm.verts.new((x*r*sx,y*r*sy,z)))
        rings.append(ring)
    for A,B in zip(rings,rings[1:]):
        for i in range(n): bm.faces.new((A[i],A[(i+1)%n],B[(i+1)%n],B[i]))
    bm.faces.new(rings[0][::-1]); bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    me=bpy.data.meshes.new('l'); bm.to_mesh(me); bm.free(); return add('lathe',smooth(me),m,loc,rot)
def tube(pts,r,m,cyc=False,handle='AUTO'):
    c=bpy.data.curves.new('t','CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=6; c.use_fill_caps=True
    s=c.splines.new('BEZIER'); s.bezier_points.add(len(pts)-1); s.use_cyclic_u=cyc
    for bp,q in zip(s.bezier_points,pts): bp.co=q; bp.handle_left_type=bp.handle_right_type=handle
    o=bpy.data.objects.new('t',c); C.objects.link(o); c.materials.append(m); return o
def area(loc,target,power,col,sx,sy=None):
    d=bpy.data.lights.new('a','AREA'); d.energy=power; d.color=col; d.shape='RECTANGLE'; d.size=sx; d.size_y=sy or sx
    o=bpy.data.objects.new('a',d); C.objects.link(o); o.location=loc
    o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); o.visible_camera=False; return o

XL,XR,YB,YF,ZC=-2.3,2.1,1.35,-4.4,2.75
# glazed wall tiles
tw,th,g=.074,.296,.003
tile=boxmesh(tw-g,.012,th-g,.003,2)
def wall_tiles(n,origin,axis,rotz,skip=None):
    for i in range(n):
        for k in range(int(ZC/th)+1):
            u=(i+.5)*tw; z=(k+.5)*th
            if skip and skip(u,z): continue
            p=Vector(origin)+Vector(axis)*u; p.z=z
            add('wt',tile,GLAZE,p,(random.gauss(0,.009),random.gauss(0,.006),rotz+random.gauss(0,.011)))
NX0,NX1,NZ0,NZ1=.35,1.09,1.18,1.48
wall_tiles(int((XR-XL)/tw)+1,(XL,YB,0),(1,0,0),0,lambda u,z:NX0<XL+u<NX1 and NZ0<z<NZ1)
wall_tiles(int((YB-YF)/tw)+1,(XR,YB,0),(0,-1,0),math.pi/2)
# wall backing with a real recess for the niche
for x0,x1,z0,z1 in((XL,NX0-.02,0,ZC),(NX1+.02,XR+.2,0,ZC),(NX0-.02,NX1+.02,0,NZ0),(NX0-.02,NX1+.02,NZ1,ZC)):
    box(x1-x0,.1,z1-z0,GROUT,((x0+x1)/2,YB+.057,(z0+z1)/2),bev=0)
box(.9,.02,.5,STONE,(.72,YB+.16,1.33),bev=0)
box(.82,.15,.02,STONE,(.72,YB+.075,NZ0+.004),bev=.002)
box(.74,.012,.012,WARM,(.72,YB+.1,NZ1-.012),bev=0)
box(.1,YB-YF+.2,ZC,GROUT,(XR+.057,(YB+YF)/2,ZC/2),bev=0)
box(XR-XL+.4,YB-YF+.4,.1,PLASTER,((XL+XR)/2,(YB+YF)/2,ZC+.05),bev=0)
box(XR-XL+.4,.1,ZC,PLASTER,((XL+XR)/2,YF-.05,ZC/2),bev=0)
# left wall and window
wy0,wy1,wz0,wz1=-1.75,.35,.75,2.35
for y0,y1,z0,z1 in((YF,wy0,0,ZC),(wy1,YB+.1,0,ZC),(wy0,wy1,0,wz0),(wy0,wy1,wz1,ZC)):
    box(.22,y1-y0,z1-z0,PLASTER,(XL-.11,(y0+y1)/2,(z0+z1)/2),bev=0)
for y in(wy0,(wy0+wy1)/2,wy1): box(.05,.045,wz1-wz0,FRAME,(XL-.13,y,(wz0+wz1)/2))
for z in(wz0,wz1): box(.05,wy1-wy0,.045,FRAME,(XL-.13,(wy0+wy1)/2,z))
box(.3,wy1-wy0+.1,.035,STONE,(XL-.06,(wy0+wy1)/2,wz0-.01))
# ceiling cove
box(XR-XL,.02,.02,WARM,((XL+XR)/2,YB-.06,ZC-.015),bev=0)
area(((XL+XR)/2,YB-.16,ZC-.05),((XL+XR)/2,YB-.03,0),55,(1,.62,.33),XR-XL,.08)
# floor: tiles peel up around the opening and stream away
TX,TY=.55,-.15; RX,RY=1.02,.62; f=.2
ft=boxmesh(f-.004,f-.004,.018,.0025,2); gb=boxmesh(f,f,.05,0)
fly=[]
nx,ny=int((XR-XL)/f)+1,int((YB-YF)/f)+1
for i in range(nx):
    for j in range(ny):
        x=XL+(i+.5)*f; y=YB-(j+.5)*f
        dx,dy=(x-TX)/RX,(y-TY)/RY; e=math.hypot(dx,dy)
        if e<1: fly.append((x,y)); continue
        t=max(0,1-(e-1)/.75)
        lift=.20*t*t+.0
        ang=math.atan2(y-TY,x-TX); tilt=.75*t**1.5
        r=Euler((math.sin(ang)*tilt,-math.cos(ang)*tilt,random.gauss(0,.05)*t))
        if lift<.004: r=Euler((random.gauss(0,.0015),random.gauss(0,.0015),0))
        add('ft',ft,STONE,(x,y,lift-.009),r); add('gb',gb,SLAB,(x,y,-.043))
N=len(fly)
for k in range(N+16):
    u=k/(N+15); th0=-2.5+u*7.4; rad=1.04+.16*math.sin(u*5)+random.gauss(0,.025)
    z=.22+u**1.15*2.05+random.gauss(0,.02)
    s=1-.35*u
    o=add('fly',ft,STONE,(TX+rad*math.cos(th0)*1.02,TY+rad*.78*math.sin(th0),z),(.35+u*5.2+random.gauss(0,.13),.35*math.sin(u*9)+random.gauss(0,.12),th0+random.gauss(0,.1)))
    o.scale=(s,s,1)
box(9,9,.05,SLAB,(TX,TY,-1.15),bev=0)
for q in(-1,1): box(.05,9,1.2,SLAB,(TX+q*4.4,TY,-.6),bev=0); box(9,.05,1.2,SLAB,(TX,TY+q*4.4,-.6),bev=0)
area((TX,TY,-.85),(TX,TY,2),150,(1,.50,.20),1.5,.8)
# tub, sinking and tilted
prof=[(.02,0),(.60,0),(.70,.02),(.78,.10),(.86,.30),(.93,.50),(.965,.575),(.985,.592),(1.0,.60),(1.0,.612),(.985,.622),(.95,.622),(.925,.612),(.905,.58),(.86,.42),(.79,.22),(.70,.12),(.55,.095),(.02,.09)]
tub=lathe(prof,ENAMEL,(TX,TY,-.17),.84,.42,128,2.25,(.045,-.085,.03))
w=lathe([(.02,.40),(.868,.40),(.868,.402),(.02,.402)],WATER,(TX,TY,-.17),.835,.415,96,2.25,(.01,-.02,.03))
# rain shower
tube([(1.2,YB,2.25),(1.2,YB-.2,2.27),(1.2,YB-.52,2.27),(1.2,YB-.6,2.24),(1.2,YB-.6,2.18)],.012,BRASS)
lathe([(.02,.03),(.03,.03),(.035,.012),(.145,.01),(.15,.004),(.148,0),(.02,0)],BRASS,(1.2,YB-.6,2.155))
lathe([(.02,0),(.04,0),(.04,.012),(.02,.014)],BRASS,(1.2,YB-.005,2.25),rot=(math.pi/2,0,0))
for x in(1.12,1.28):
    lathe([(.01,0),(.033,0),(.033,.02),(.024,.025),(.022,.06),(.01,.062)],BRASS,(x,YB-.006,1.12),rot=(math.pi/2,0,0)); box(.012,.05,.075,BRASS,(x,YB-.07,1.14))
# grab bars
def grab(p,q,n):
    p,q,n=map(Vector,(p,q,n)); d=(q-p).normalized()
    tube([p,p+n*.05,p+n*.062+d*.015,q+n*.062-d*.015,q+n*.05,q],.0165,BRASS)
    for v in(p,q):
        o=lathe([(.01,0),(.038,0),(.038,.007),(.02,.01)],BRASS,v); o.rotation_euler=n.to_track_quat('Z','Y').to_euler()
grab((-.22,YB-.008,.92),(.22,YB-.008,.92),(0,-1,0))
grab((XR-.008,.55,.92),(XR-.008,-.45,.92),(-1,0,0))
# teak seat unfolding from the wall
for i in range(6): box(.62,.05,.024,OAK,(1.62,YB-.07-.058*i,.50),bev=.005)
for x in(1.36,1.88): tube([(x,YB-.01,.34),(x,YB-.18,.43),(x,YB-.36,.48)],.011,BRASS)
# glass panel sliding in
box(.012,1.05,2.1,GLASS,(-.38,.78,1.13),bev=.002)
box(.022,1.07,.022,BRASS,(-.38,.78,2.19)); box(.022,.022,2.12,BRASS,(-.38,.255,1.13))
# niche: bottles, folded cloth
AMB=mat('amber',(.55,.19,.04),.05,trans=.9)
for x,s,m in((.48,1,AMB),(.58,.82,ENAMEL),(.67,1.08,AMB)):
    lathe([(.01,0),(.032,0),(.034,.004),(.034,.115*s),(.028,.13*s),(.012,.137*s),(.012,.155*s),(.016,.157*s),(.016,.178*s),(.003,.18*s)],m,(x,YB+.06,NZ0+.014))
for i in range(3): box(.17,.11,.024,LINEN,(.93,YB+.065,NZ0+.028+.025*i),(0,0,random.gauss(0,.05)),.01)
# stool, towels, vase with branches near the window
SX,SY=-1.62,.62
lathe([(.02,.44),(.17,.44),(.18,.447),(.18,.468),(.17,.475),(.02,.475)],OAK,(SX,SY,0))
for t in(.5,2.6,4.7): tube([(SX+.12*math.cos(t),SY+.12*math.sin(t),.45),(SX+.18*math.cos(t),SY+.18*math.sin(t),0)],.014,OAK)
for i in range(3): box(.25,.2,.045,LINEN,(SX,SY,.50+.047*i),(0,0,random.gauss(0,.08)),.02)
VX,VY=-1.9,1.0
lathe([(.02,0),(.10,0),(.15,.06),(.17,.18),(.13,.32),(.06,.40),(.055,.46),(.07,.48),(.06,.48),(.045,.45),(.02,.40)],mat('clay',(.30,.20,.13),.8,bump=.4,bscale=25),(VX,VY,0))
bm=bmesh.new(); vs=[bm.verts.new(v) for v in((0,0,0),(.022,.03,.004),(.026,.06,.004),(0,.105,-.006),(-.026,.06,.004),(-.022,.03,.004))]; bm.faces.new(vs); lm=bpy.data.meshes.new('leaf'); bm.to_mesh(lm); bm.free()
for b in range(9):
    t=random.uniform(0,6.28); L=random.uniform(.5,.85); sp=random.uniform(.12,.34)
    P=[Vector((VX,VY,.42)),Vector((VX+sp*.4*math.cos(t),VY+sp*.4*math.sin(t),.42+L*.5)),Vector((VX+sp*math.cos(t),VY+sp*math.sin(t),.42+L))]
    P=[Vector((min(max(p.x,XL+.05),9),min(p.y,YB-.05),p.z)) for p in P]
    tube(P,.0028,OAK)
    for i in range(26):
        u=.25+.75*i/25; p=(P[0]*(1-u)**2+P[1]*2*u*(1-u)+P[2]*u*u)
        add('lf',lm,LEAF,p,(random.uniform(-.5,.9),random.uniform(-.5,.5),i*2.4+random.uniform(-.4,.4)))
# sconces
for x in():
    lathe([(.002,-.075)]+[(.075*math.cos(q),.075*math.sin(q)) for q in[ -1.3+.13*i for i in range(21)]]+[(.002,.075)],GLOBE,(x,YB-.13,1.75)); tube([(x,YB,1.62),(x,YB-.1,1.62),(x,YB-.13,1.68)],.009,BRASS)
# headline removed for the unlettered wall
# dusk outside
DARK=mat('dark',(.012,.02,.03),1)
for i in range(46):
    x=-6.5-random.random()*9; y=1+random.random()*17; q=random.uniform(.8,2.1)
    bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=3,radius=q)
    for v in bm.verts: v.co*=random.uniform(.82,1.14)
    me=bpy.data.meshes.new('tr'); bm.to_mesh(me); bm.free(); add('tr',me,DARK,(x,y,random.uniform(-.6,.7)))
# light
w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True
bg=next(n for n in w.node_tree.nodes if n.type=='BACKGROUND'); bg.inputs[0].default_value=(.05,.11,.24,1); bg.inputs[1].default_value=1.0
nt=w.node_tree; tc=nt.nodes.new('ShaderNodeTexCoord'); sp=nt.nodes.new('ShaderNodeSeparateXYZ'); cr=nt.nodes.new('ShaderNodeValToRGB')
nt.links.new(tc.outputs['Generated'],sp.inputs[0]); nt.links.new(sp.outputs[2],cr.inputs[0]); nt.links.new(cr.outputs[0],bg.inputs[0])
e=cr.color_ramp.elements; e[0].position=.0; e[0].color=(.55,.26,.20,1); e[1].position=.42; e[1].color=(.022,.06,.17,1); m=e.new(.14); m.color=(.20,.17,.30,1)
area((XL-.9,-.7,2.1),(.6,-.3,.2),260,(.36,.56,1),2.0,1.6)
area((-.3,-3.9,2.6),(.5,.2,.6),16,(1,.78,.58),2.2,1)
# camera
cd=bpy.data.cameras.new('c'); cam=bpy.data.objects.new('c',cd); C.objects.link(cam); S.camera=cam
cam.location=(-.62,-4.1,1.42); cam.rotation_euler=(Vector((.02,.4,1.06))-cam.location).to_track_quat('-Z','Y').to_euler()
cd.lens=27; cd.dof.use_dof=True; cd.dof.focus_distance=3.9; cd.dof.aperture_fstop=3.2
R=S.render; R.engine='CYCLES'; cy=S.cycles; cy.samples=SPP; cy.use_denoising=True; cy.use_adaptive_sampling=True; cy.adaptive_threshold=.03
cy.max_bounces=10; cy.transmission_bounces=8; cy.caustics_reflective=False; cy.caustics_refractive=False; cy.sample_clamp_indirect=6
R.resolution_x,R.resolution_y=W,H; R.resolution_percentage=100; R.image_settings.file_format='PNG'; R.filepath=OUT
S.view_settings.view_transform='AgX'
try: S.view_settings.look='AgX - Medium High Contrast'
except Exception as ex: print('look',ex)
S.view_settings.exposure=.6
if '--save' in a: bpy.ops.wm.save_as_mainfile(filepath=OUT.replace('.png','.blend'))
bpy.ops.render.render(write_still=True)
