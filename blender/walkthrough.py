"""Build the editable, metre-scale walkthrough model from the website's part list.

From the project root, export the list with Node 24:
node --experimental-strip-types -e "const m=require('./lib/home/model.ts');require('node:fs').writeFileSync('renders/work/parts.json',JSON.stringify(m))"
Then run Blender in background with -P blender/walkthrough.py.
"""
from pathlib import Path
import bpy, bmesh, json, math
from mathutils import Vector

root=Path.cwd()
model=json.loads((root/'renders/work/parts.json').read_text())
profile=json.loads((root/'public/scene/profile.json').read_text())
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.name=json.loads((root/'content/client.json').read_text())['name']
scene.unit_settings.system='METRIC'
scene.render.engine='CYCLES'
scene.cycles.samples=12
scene.cycles.use_denoising=True
scene.render.resolution_x=1920
scene.render.resolution_y=1080
scene.world=bpy.data.worlds.new("Daylight")
scene.world.color=(.27,.33,.4)
materials={}
collections={}
def linear(c):
    return (c/255/12.92) if c<=10 else ((c/255+.055)/1.055)**2.4
for key,value in model['palette'].items():
    mat=bpy.data.materials.new(key.title())
    mat.use_nodes=True
    color=[linear(int(value[i:i+2],16)) for i in (1,3,5)]+[1]
    mat.diffuse_color=color
    shader=next(n for n in mat.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
    shader.inputs['Base Color'].default_value=color
    shader.inputs['Roughness'].default_value=.25 if key in ('brass','porcelain') else .64
    if key=='brass': shader.inputs['Metallic'].default_value=.8
    if key in ('light','window','sky'):
        shader.inputs['Emission Color'].default_value=color
        shader.inputs['Emission Strength'].default_value=3
    materials[key]=mat

def add(group,name,data,xyz):
    if group not in collections:
        collections[group]=bpy.data.collections.new(group)
        scene.collection.children.link(collections[group])
    obj=bpy.data.objects.new(name,data)
    collections[group].objects.link(obj)
    obj.location=xyz
    return obj

def make_mesh(p):
    shape=p['shape']
    w,d,h=p['width'],p['depth'],p['height']
    mesh=bpy.data.meshes.new(p['finish'])
    bm=bmesh.new()
    if shape=='tub':
        rings=[]
        for r,level in profile:
            rings.append([bm.verts.new((math.cos(i*math.tau/72)*w*.5*r,math.sin(i*math.tau/72)*d*.5*r,level)) for i in range(72)])
        for bottom,top in zip(rings,rings[1:]):
            for i in range(72): bm.faces.new((bottom[i-1],bottom[i],top[i],top[i-1]))
        bm.faces.new(rings[-1])
        bm.faces.new(rings[0][::-1])
    else:
        if shape=='round':
            bmesh.ops.create_cone(bm,cap_ends=True,segments=24,radius1=.5,radius2=.5,depth=1)
        elif shape=='oval':
            bmesh.ops.create_uvsphere(bm,u_segments=20,v_segments=12,radius=.5)
        else:
            bmesh.ops.create_cube(bm,size=1)
        if shape=='soft':
            bmesh.ops.bevel(bm,geom=bm.edges[:],offset=.105,segments=3,profile=.5,affect='EDGES')
        bmesh.ops.scale(bm,vec=(w,d,h),verts=bm.verts)
        bmesh.ops.translate(bm,vec=(0,0,h/2),verts=bm.verts)
    if shape in ('oval','tub','soft'):
        for face in bm.faces: face.smooth=True
    bm.to_mesh(mesh)
    bm.free()
    return mesh

for p in model['parts']:
    x,y,z=p['x'],-p['z'],p['base']
    group,finish=p['group'],p['finish']
    if p['shape']=='lettering':
        continue
    mesh=make_mesh(p)
    mesh.materials.append(materials[finish])
    label='Bathtub' if p['shape']=='tub' else group+' - '+finish
    tilt=p['tilt']
    offset=Vector((0,0,p['height']/2))
    obj=add(group,label,mesh,(x,y,z))
    obj.rotation_euler=(tilt,0,p['angle'])
    if tilt:
        obj.location+=offset-obj.rotation_euler.to_matrix()@offset

collections['Ceilings'].hide_viewport=True
collections['Ceilings'].hide_render=True
for name,location,power,color,size in [
    ('Sunlit window',(-2,-1,9),1600,(1,.81,.59),6),
    ('Fill',(12,-6,8),700,(.85,.91,1),7)
]:
    lamp=bpy.data.lights.new(name,'AREA')
    lamp.energy=power
    lamp.color=color
    lamp.size=size
    obj=add('Camera and lighting',name,lamp,location)
    obj.rotation_euler=(Vector((6.4,-3.8,0))-obj.location).to_track_quat('-Z','Y').to_euler()
cam=bpy.data.cameras.new('Overview')
cam.type='ORTHO'
cam.ortho_scale=16.8
scene.camera=add('Camera and lighting','Overview',cam,(10,-17,17))
scene.camera.rotation_euler=(Vector((6.4,-3.9,1))-scene.camera.location).to_track_quat('-Z','Y').to_euler()
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        view=area.spaces.active
        view.region_3d.view_location=(6.4,-3.8,.65)
        view.region_3d.view_distance=14.7
        view.region_3d.view_rotation=scene.camera.rotation_euler.to_quaternion()
        view.region_3d.view_perspective='ORTHO'
        view.overlay.show_overlays=False
        view.shading.type='SOLID'
        view.shading.color_type='MATERIAL'
        view.shading.show_cavity=True
        view.shading.show_shadows=True
scene.render.filepath='//../renders/walkthrough/overview.png'
bpy.ops.wm.save_as_mainfile(filepath=str(root/'blender'/'Walkable Home.blend'),compress=True)
