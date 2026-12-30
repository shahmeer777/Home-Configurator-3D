"""Run from the project root with Blender -b -P blender/panorama.py -- bath 4096 10."""
from pathlib import Path
import sys, json
scene_name, width, samples = sys.argv[sys.argv.index('--')+1:]
out = Path('public/panorama' if int(width)>=3000 else 'renders/work/small').resolve()
out.mkdir(exist_ok=True, parents=True)
# Share the reference's constructors and material node graphs.
source = Path('blender/hero.py').read_text(encoding='utf8')
sys.argv = ['proof','--',str(out / 'bath.webp'),width,str(int(width)//2),samples]
exec(source[:source.index('XL,XR,YB')])

def section(start, stop):
    return source[source.index(start):source.index(stop)]

def camera(eye, focus, lens, aperture=0):
    cd=bpy.data.cameras.new('camera')
    cam=bpy.data.objects.new('camera',cd)
    C.objects.link(cam)
    S.camera=cam
    cam.location=eye
    cam.rotation_euler=(Vector(focus)-Vector(eye)).to_track_quat('-Z','Y').to_euler()
    cd.type='PANO'
    cd.panorama_type='EQUIRECTANGULAR'
    cd.lens=lens
    cd.dof.use_dof=bool(aperture)
    if aperture:
        cd.dof.focus_distance=(Vector(focus)-Vector(eye)).length
        cd.dof.aperture_fstop=aperture

def render(name, exposure=.48):
    exec(section("R=S.render;", "if '--save'"),globals())
    S.view_settings.exposure=exposure
    R.image_settings.file_format='WEBP'
    R.image_settings.quality=94
    R.filepath=str(out / (name+'.webp'))
    if scene_name=='wall':
        R.use_border=R.use_crop_to_border=True
        R.border_min_x,R.border_max_x=1728/4096,2176/4096
        R.border_min_y,R.border_max_y=1-1104/2048,1-848/2048
        R.image_settings.file_format='PNG'
        R.filepath=str(Path('renders/work/mini').resolve()/(name+'-wall.png'))
    bpy.ops.render.render(write_still=True)

if scene_name in ('bath','wall'):
    XL,XR,YB,YF,ZC=-1.8,1.8,1.8,-1.8,2.6
    exec(section('# glazed wall', '# floor:').replace('=.35,1.09,1.18,1.48','=.05,.79,1.18,1.48')
        .replace('(.72,YB','(.42,YB').replace('=-1.75,.35,.75,2.35','=-1.5,.86,.74,2.29'))
    # A closed oak door and a wall-hung vanity complete the reverse view.
    box(.96,.048,2.18,OAK,(-.59,-1.765,1.09))
    for x in (-1.10,-.08): box(.065,.08,2.23,FRAME,(x,-1.74,1.115))
    box(1.08,.08,.062,FRAME,(-.59,-1.74,2.21))
    tube([(-.24,-1.736,1),(-.24,-1.66,1),(-.4,-1.66,1)],.018,BRASS)
    box(1.24,.46,.56,OAK,(.92,-1.54,.54))
    box(1.31,.51,.056,STONE,(.92,-1.52,.85))
    box(1.12,.04,.94,BRASS,(.92,-1.767,1.64))
    box(1.09,.036,.91,mat('silver',(.78,.82,.82),.09,metal=1),(.92,-1.747,1.64))
    box(1.02,.035,.023,WARM,(.92,-1.71,2.17))
    area((.92,-1.62,2.14),(.92,-1.39,.8),23,(1,.73,.5),1,.12)
    lathe([(.01,0),(.16,0),(.23,.10),(.231,.126),(.212,.126),(.15,.03),(.01,.03)],ENAMEL,(.92,-1.48,.88))
    tube([(.92,-1.76,1.1),(.92,-1.53,1.1),(.92,-1.53,1.07)],.017,BRASS)
    for x in (.61,1.23): box(.21,.03,.02,BRASS,(x,-1.295,.72))
    box(3.6,3.6,.04,SLAB,(0,0,-.04))
    ft=boxmesh(.196,.196,.018,.002,2)
    for i in range(18):
        for j in range(18):
            add('bath_floor_tile',ft,STONE,(-1.7+i*.2,1.7-j*.2,-.009))
    TX,TY=.4,.8
    exec(section('# rain shower','# grab bars').replace('YB-.6','YB-.29').replace('YB-.52','YB-.24'))
    exec(section('# niche:','# headline').replace('(.48,.58', '(.18,.28')
        .replace('((.48,1,AMB),(.58,.82,ENAMEL),(.67,1.08,AMB))','((.18,1,AMB),(.28,.82,ENAMEL),(.37,1.08,AMB))')
        .replace('(.93,YB','(.63,YB').replace('-1.62,.62','-1.21,.92').replace('-1.9,1.0','-1.54,1.41'))
    exec(section('# dusk','# camera').replace('260,','155,').replace('-.3,-3.9,2.6','-.3,-1.65,2.4'))
    box(18,32,5,DARK,(-13,8,-3.4),bev=0)
    for i in range(55):
        box(.2,.2,5,DARK,(-6-random.random()*3,random.uniform(-3,16),-2.2),bev=0)
    area((1.4,1.42,2.4),(.3,1.72,.4),12,(1,.62,.38),.6,.35)
    camera((-.38,-1.19,1.6),(-.38,.8,1.6),23.6)
    print('Rendering empty',flush=True)
    render('bath')
    # Project the enamel and water onto the same profile in the browser.
    exec(section('prof=[(.02,0),(.60', '# rain shower').replace('TY,-.17','TY,0').replace('(.045,-.085,.03)','(0,0,0)').replace('(.01,-.02,.03)','(0,0,0)'))
    (out/'profile.json').write_text(json.dumps(prof))
    render('before')
    tub.hide_render=w.hide_render=True
    exec(section('# grab bars','# glass panel').replace('-.22,YB','-.42,YB').replace('(.22,YB','(.28,YB')
        .replace(',.55,.92',',1.44,.92').replace(',-.45,.92',',.44,.92')
        .replace('1.62,YB','1.37,YB').replace('1.36,1.88','1.11,1.63'))
    box(.75,.055,.006,FRAME,(.74,1.59,.002))
    for i in range(35):
        box(.013,.05,.004,BRASS,(.40+.02*i,1.59,.006),bev=.001)
    render('after')
else:
    exec(Path('blender/arrival.py').read_text(encoding='utf8'))

