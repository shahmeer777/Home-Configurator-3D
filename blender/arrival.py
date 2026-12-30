"""Arrival scenes, using proof.py's shared Cycles setup. All measurements in metres."""
world=bpy.data.worlds.new('sky')
S.world=world
world.color=(.12,.16,.24)
ivory=mat('paint',(.77,.67,.50),.6,bump=.08,bscale=70)
trim=mat('trim',(.84,.73,.54))
pine=mat('pine',(.023,.074,.049),.47,var=.5)
slate=mat('slate',(.042,.059,.065),.39,metal=.24,var=.32)
gold=mat('lamp',(1,.47,.14),emit=4)
walnut=mat('walnut',(.19,.076,.027),.29,col2=(.05,.016,.008),nscale=4,bump=.09,bscale=45)

def ball(x,y,z,r,m,sz=1,detail=3,rough=0):
    bm=bmesh.new()
    bmesh.ops.create_icosphere(bm,subdivisions=detail,radius=r)
    for v in bm.verts:
        if rough: v.co*=1+random.uniform(-rough,rough)
        v.co.z*=sz
    mesh=bpy.data.meshes.new('ball')
    bm.to_mesh(mesh)
    bm.free()
    return add('ball',mesh,m,(x,y,z))

def picture(y,z,w,h):
    box(.043,w,h,walnut,(.77,y,z))
    box(.008,w-.04,h-.04,LINEN,(.746,y,z))
    box(.005,w*.73,h*.76,STONE,(.74,y,z))
    for i,m in enumerate([OAK,PLASTER,pine]):
        box(.004,w*.72,h*.13,m,(.736-i*.004,y,z-h*.07*(i+1)),(random.uniform(-.08,.08),0,0))
    ball(.732,y+.08,z+.1,.041,ivory).scale.x=.06

if scene_name=='hall':
    # Oak floor, panelled plaster, a linen runner and late sun across the passage.
    box(1.9,7,.08,ivory,(0,3,2.64))
    for i in range(10):
        for j in range(5):
            box(.159,1.798,.025,OAK,(-.72+i*.16,j*1.8-i%2*.87,-.013),bev=.001)
    runner=mat('rug',(.37,.16,.07),.99,bump=.7,bscale=200)
    box(.88,4.8,.008,runner,(0,2.9,.006))
    for x in [-.4,-.36,.36,.4]:
        box(.012,4.79,.002,LINEN,(x,2.9,.011),bev=0)
    for side in [-1,1]:
        x=side*.8
        if side>0:
            box(.12,7,2.6,ivory,(x+.06,3,1.3))
        else:
            for y,h in [(.25,1.5),(2.6,.7),(4.95,2.5)]:
                box(.12,h,2.6,ivory,(x-.06,y,1.3))
            for y in [1.625,3.15]:
                for z in [.365,2.47]:
                    box(.12,1.26,.73 if z<1 else .26,ivory,(x-.06,y,z))
                box(.22,1.36,.045,trim,(x,y,.73))
                for k in [-.6,0,.6]:
                    box(.05,.035,1.62,trim,(x-.06,y+k,1.53))
        box(.026,7,.72,pine,(x-side*.014,3,.36))
        for z,h in [(.095,.17),(.72,.05),(.77,.024),(2.55,.095)]:
            box(.062,7,h,pine if z<1 else trim,(x-side*.026,3,z))
        for i in range(14):
            box(.043,.06,.53,pine,(x-side*.016,i*.48,.436))
    sky=mat('sunset',(1,.76,.52),emit=3)
    box(.04,10,4,sky,(-2.2,3,1.62)).visible_shadow=False
    box(.09,7,.27,ivory,(-.85,3,2.47))
    for y in [1.8,2.67,3.54,4.41]:
        picture(y,1.55,.59,.78)
    for y in [1.15,3.49,5.73]:
        # The web renderer adds the pendants so they retain their shape during travel.
        area((0,y,2.11),(0,y,0),18,(1,.55,.26),.24)
        area((0,y,2.4),(0,y,2.6),6,(1,.55,.26),.3)
    for x in [-.635,.635]:
        box(.37,.11,2.6,ivory,(x,6.4,1.3))
        box(.09,.17,2.2,trim,(x*.78,6.37,1.1))
    box(.95,.14,.5,trim,(0,6.4,2.35))
    box(3,.04,3,pine,(0,7.3,1.5))
    box(2,.02,1.9,GLAZE,(0,7.25,.96))
    box(.9,.005,1.99,pine,(.39,6.78,1.01),(0,0,1.42))
    box(3,2,.03,STONE,(0,7,-.015))
    area((-.18,6.61,2),(-.1,5,0),62,(1,.68,.32),.85)
    area((-1.9,2,2.1),(.6,3,1),145,(1,.73,.44),2.6,1.5)
    sun=bpy.data.lights.new('evening','SUN')
    sun.energy=5
    sun.color=(1,.69,.34)
    sun.angle=.04
    add('sun',sun,None,rot=Vector((1,.76,-.68)).to_track_quat('-Z','Y').to_euler())
    camera((0,0,1.6),(0,6.4,1.36),21)
    render('hall',-.25)
else:
    # The maquette has a 1:20 scale and a recessed, open doorway.
    for i in range(18):
        box(4,.1495,.06,walnut,(0,i*.15-1,-.03),bev=.0007)
    box(.89,.61,.032,OAK,(0,0,.016),bev=.006)
    box(.87,.59,.012,STONE,(0,0,.037),bev=.003)
    box(.67,.39,.034,ivory,(0,.02,.059),bev=.002)
    for k in range(3):
        box(.175-.012*k,.038,.012,ivory,(0,-.251+.031*k,.049+.012*k),bev=.001)
    # Horizontal weatherboards and gable ends.
    for side in [-1,1]:
        for i in range(15):
            box(.274,.39,.012,ivory,(side*.183,.02,.082+.0117*i),bev=.0006)
        for i in range(12):
            box(.005,.38-i*.031,.012,ivory,(side*.317,.02,.249+.0117*i),bev=.0004)
        for y in [-.173,.213]:
            box(.012,.012,.18,trim,(side*.317,y,.164),bev=.001)
        for i in range(2):
            x=side*(.127+.119*i)
            box(.08,.008,.12,trim,(x,-.179,.167),bev=.001)
            box(.067,.007,.108,gold,(x,-.185,.167),bev=.001)
            for dx in [-.033,0,.033]:
                box(.004,.005,.11,FRAME,(x+dx,-.19,.167),bev=.0004)
            for z in [.114,.148,.183,.221]:
                box(.07,.005,.004,FRAME,(x,-.19,z),bev=.0004)
            box(.088,.022,.006,trim,(x,-.19,.108),bev=.001)
        for y in [-.104,.02,.144]:
            box(.011,.076,.117,trim,(side*.323,y,.166),bev=.001)
            box(.008,.064,.105,gold,(side*.327,y,.166),bev=.001)
            box(.006,.004,.108,FRAME,(side*.332,y,.166),bev=.0004)
            box(.006,.07,.004,FRAME,(side*.332,y,.166),bev=.0004)
        pitch=-side*.62
        box(.71,.277,.013,slate,(0,.02+side*.111,.319),(pitch,0,0),.001)
        for i in range(35):
            box(.002,.277,.004,slate,(-.34+i*.02,.02+side*.111,.327),(pitch,0,0),.0004)
        box(.71,.01,.014,trim,(0,.02+side*.223,.234),bev=.001)
        box(.009,.27,.018,trim,(side*.081,-.156,.163),bev=.001)
        box(.011,.011,.153,trim,(side*.076,-.219,.152),bev=.001)
        box(.123,.103,.009,slate,(side*.046,-.181,.264),(0,side*.59,0),.001)
        box(.008,.05,.157,trim,(side*.048,-.157,.153),bev=.001)
        ball(side*.062,-.183,.188,.009,WARM)
        for k in range(4):
            ball(side*(.107+k*.066),-.21,.071,.031,pine,1,4,.13)
    for i in range(7):
        box(.166-i*.021,.015,.009,trim,(0,-.216,.235+.008*i),bev=.0006)
    box(.088,.01,.163,FRAME,(0,-.062,.158),bev=.001)
    box(.08,.007,.145,pine,(.036,-.136,.151),(0,0,1.37),.001)
    box(.056,.054,.18,PLASTER,(.219,.081,.36),bev=.001)
    box(.065,.064,.014,STONE,(.219,.081,.454),bev=.001)
    for x,y,h in [(-.368,.099,.225),(-.39,-.11,.155),(.378,.16,.203),(.39,-.05,.127)]:
        tube([(x,y,.04),(x,y,h)],.006,walnut)
        for i in range(35):
            t=random.random()*6.28
            d=random.random()*.045
            ball(x+math.sin(t)*d,y+math.cos(t)*d,h+random.uniform(-.018,.066),random.uniform(.017,.039),pine,1.14,2,.21)
    # Out-of-focus studio beyond the table.
    box(5,.1,3,PLASTER,(0,1.98,1))
    for x in [.44,.84,1.24]:
        box(.357,.02,1.35,GLOBE,(x,1.91,.81))
    for x in [-1.1,-.82,-.54,-.26,.02]:
        box(.25,.09,1.3,walnut,(x,1.18,.64))
    area((1,.28,1.03),(0,0,.05),62,(1,.60,.27),.63,.92)
    area((-.55,-.82,.65),(0,0,.15),13,(.58,.76,1),.95,.82)
    area((0,-.216,.22),(0,-.26,.05),.14,(1,.49,.16),.08)
    camera((.45,-1.41,.64),(-.234,0,.16),35,3.4)
    render('home',.05)
