"""Cycles assembly plates with the same camera and scale as the final cutaway."""
import sys
from pathlib import Path
setup=Path('blender/walkthrough.py').read_text(encoding='utf8')
exec(setup[:setup.index("for p in model['parts']:")])
out=root/'renders/work/mini'
out.mkdir(parents=True,exist_ok=True)
scene.name=json.loads((root/'content/client.json').read_text()).get('name','Miniature')
r=scene.render
r.film_transparent=True
r.resolution_x=int(sys.argv[-1])
r.resolution_y=round(r.resolution_x*.76)
r.resolution_percentage=100
r.image_settings.file_format='PNG'
r.image_settings.color_mode='RGBA'
scene.cycles.max_bounces=5
scene.cycles.samples=5 if r.resolution_x<900 else 12
scene.view_settings.look='AgX - Medium High Contrast'
scene.world.color=(.42,.43,.42)
layers={}
def part(p,layer):
    obj=add(layer,p['finish'],make_mesh(p),(p['x'],-p['z'],p['base']))
    obj.rotation_euler=(p['tilt'],0,p['angle'])
    offset=Vector((0,0,p['height']/2))
    if p['tilt']: obj.location+=offset-obj.rotation_euler.to_matrix()@offset
    obj.data.materials.append(materials[p['finish']])
    if p['shape']=='box' and min(p['width'],p['height'],p['depth'])>.018:
        bevel=obj.modifiers.new('Soft milled edges','BEVEL')
        bevel.width=min(.014,min(p['width'],p['height'],p['depth'])*.12)
        bevel.segments=2
        bevel.harden_normals=True
    return obj
def block(layer,mat,x,z,y,w,d,h,angle=0,tilt=0,shape='box'):
    return part(dict(x=x,z=z,base=y,width=w,depth=d,height=h,finish=mat,shape=shape,angle=angle,tilt=tilt),layer)
for p in model['parts']:
    if p['base']>1.99 and p['shape'] in ('round','oval') and p['finish'] in ('light','brass') and p['group']!='Bathroom': continue
    if p['group']=='Entrance' and p['z']>7.69 and p['base']>1: p['base']-=.62
    if p['shape']=='lettering' or p['group']=='Ceilings': continue
    layer={'Foundation':'floor','Walls':'walls'}.get(p['group'],'furnished')
    if layer=='walls' and p['finish']=='oak': layer='joinery'
    if p['finish'] in ('window','night','sky') and p['shape']=='box' or p['height']>=1.45 and p['finish'] in ('trim','linen','walnut'): layer='joinery'
    if p['group']=='Walls' and (p['z']==7.6 or p['x']==12.8):
        if p['base']>1 and p['z']==7.6 and p['x']==1.4 and p['height']>.1: continue
        p['height']*=.48
        p['base']*=.48
    if layer=='walls' and p['x']==9.2 and p['z']>5: p['height']*=.7; p['base']*=.7
    if p['group']=='Walls' and p['z']==4 and p['x']<9.2:
        p['height']*=.72; p['base']*=.72
    if p['group']=='Courtyard' and p['shape']=='oval' and p['width']>.39: continue
    if p['group']=='Foundation' and p['finish']=='oak':
        n=round(p['depth']/.2)
        for j in range(n):
            block('floor','oak',p['x'],p['z']-p['depth']/2+(j+.5)*p['depth']/n,-.051,p['width'],p['depth']/n-.005,.051)
        continue
    part(p,'tub' if p['shape']=='tub' or p['group']=='Bathroom' and p['finish']=='sky' else layer)
# Full-height facade modules move away with the roof.
for i in range(47):
    for j in range(9):
        block('walls','pine',9.24+i*.076,4.061,.14+j*.264,.074,.023,.259)
for x in (9.66,10.98):
    block('shower','brass',x,4.125,.87,.69,.044,.046)
block('shower','teak',11.68,4.39,.44,.6,.44,.05)
block('shower','brass',11.21,4.76,2.06,.024,1.33,.036)
block('shower','brass',11.21,5.42,0,.024,.024,2.1)
block('shower','charcoal',11.53,4.35,.01,.78,.055,.012)
for i in range(16):
    block('joinery','teak',2.95+i*.405,5.69,0,.055,.048,2.53)
for x in [3.1,3.8,4.6,5.32,6.05,6.78,7.55,8.36,8.94]:
    block('furnished','clay',x,6.13,.025,.48,.48,.31,shape='round')
    for j in range(24):
        block('furnished',['leaf','sage','forest'][j%3],x,6.13,.16,.22,.083,.92+.35*math.sin(j*x),j*2.4,.27+1.03*(j%4)/4,shape='oval')
for x,z in [(1.4,7.6),(1.4,4),(6.4,4),(8.6,4)]:
    h=1.26 if z==7.6 else 1.54
    block('joinery','teak',x-.407,z-.42,0,.06,.84,h)
    block('joinery','brass',x-.36,z-.77,h*.5,.08,.08,.08,shape='oval')
block('roof','plaster',6.4,7.6,0,12.8,.14,2.63)
block('roof','teak',6.1,7.71,0,5.06,.12,2.43)
for i in range(7):
    block('roof','light',4+i*.7,7.79,.22,.63,.015,2.08)
    block('roof','oak',4+i*.7,7.81,1.75,.65,.022,.033)
for x in (1.13,2.74,9.48,11.61):
    block('roof','plaster',x,7.6,1.24,1.35,.12,1.39)
for x in [1.4,10.98]:
    for i in range(3):
        block('roof','walnut',x-.55+i*.55,7.709,.72,.55,.07,1.48)
        block('roof','light',x-.55+i*.55,7.75,.79,.49,.022,1.34)
        block('roof','oak',x-.55+i*.55,7.77,1.54,.51,.025,.035)
block('roof','plaster',12.8,3.8,1.23,.13,7.6,1.39)
block('roof','plaster',6.4,0,2.55,12.8,.12,.16)
# Standing-seam pitched roof, oak fascias and a brick chimney.
for side in [-1,1]:
    tilt=side*.36
    for i in range(32):
        x=-.16+i*.424
        block('roof','pine',x,3.8+side*2.04,3.31,.425,4.39,.13,tilt=tilt)
        block('roof','forest',x-.2,3.8+side*2.04,3.42,.026,4.39,.042,tilt=tilt)
    block('roof','teak',6.4,3.8+side*4.08,2.45,13.52,.12,.22)
    for end in [-.36,13.16]:
        block('roof','walnut',end,3.8+side*2.04,3.24,.11,4.39,.17,tilt=tilt)
block('roof','forest',6.4,3.8,4.13,13.58,.18,.1)
for i in range(28):
    d=3.8-i*.133
    block('roof','plaster',12.81,3.8,2.6+i*.05,.1,2*d,.05)
block('roof','clay',10.68,4.55,3.46,.69,.77,1.6)
block('roof','walnut',10.68,4.55,5.06,.79,.87,.11)
block('roof','charcoal',10.68,4.55,5.17,.6,.69,.015)
cam=bpy.data.cameras.new('Architectural miniature')
cam.type='ORTHO'
cam.ortho_scale=16.6
scene.camera=add('Studio','Overview',cam,(13,-20,19))
scene.camera.rotation_euler=(Vector((6.4,-3.9,1.25))-scene.camera.location).to_track_quat('-Z','Y').to_euler()
for location,power,color,size in [((-3,-5,11),1600,(1,.81,.59),5),((12,1,10),1050,(1,.91,.84),6),((9,-11,9),480,(.76,.85,1),7)]:
    lamp=bpy.data.lights.new('Softbox','AREA')
    lamp.energy=power; lamp.color=color; lamp.size=size
    obj=add('Studio','Light',lamp,location)
    obj.rotation_euler=(Vector((6.4,-3.8,0))-obj.location).to_track_quat('-Z','Y').to_euler()
for x,z,y in [(1.4,5.8,2.1),(2.7,1.7,2.25),(6.4,1.45,2.13),(10,1.5,1.7),(11,4.8,2.1),(5,4.8,1.64),(8,4.8,1.64),(1.4,7.9,1.7),(10.9,7.9,1.7)]:
    lamp=bpy.data.lights.new('Warm light','POINT')
    lamp.energy=39 if z<7 else 16; lamp.color=(1,.53,.23); lamp.shadow_soft_size=.48
    add('lights','Light',lamp,(x,-z,y))
def plate(name,visible,lit=False):
    for key,c in collections.items(): c.hide_render=key not in visible+['Studio']
    node=next(n for n in materials['light'].node_tree.nodes if n.type=='BSDF_PRINCIPLED')
    node.inputs['Emission Strength'].default_value=5 if lit else 0
    node.inputs['Emission Color'].default_value=(1,.51,.19,1)
    r.filepath=str(out/(name+'.png'))
    bpy.ops.render.render(write_still=True)
allparts=['floor','walls','joinery','furnished']
plate('home',allparts+['lights','tub'],True)
plate('roof',['roof'],True)
if r.resolution_x>=900:
    plate('base',allparts[:1])
    plate('walls',allparts[:2])
    plate('windows',allparts[:3])
    plate('furniture',allparts+['tub'])
    plate('closed',allparts+['roof','tub'])
    plate('warm',allparts+['roof','lights','tub'],True)
    plate('shower',allparts+['lights','shower'],True)
    collections['roof'].hide_render=True
    bpy.ops.wm.save_as_mainfile(filepath=str(out/'Miniature.blend'),compress=True)

