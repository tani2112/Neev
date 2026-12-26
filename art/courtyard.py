"""Run with blender -b -t 2 --python-exit-code 1 -P art/courtyard.py
Quality render: set FINAL=1. Axes in metres, Z up. Objects grouped by surface.
"""
import bpy,random,math,os,sys
from mathutils import Vector
from math import sin,cos,pi
from pathlib import Path
rand=random.Random(29)
r=rand.uniform
pick=rand.choice
out=Path.cwd()/'public'/'operations'
final=os.getenv('FINAL')
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
mats={}
def material(name,color,rough=.69,metal=0,tex=None):
    mat=bpy.data.materials.new(name)
    mat.use_nodes=True
    bs=mat.node_tree.nodes.get('Principled BSDF')
    for k,v in [('Base Color',(*color,1)),('Roughness',rough),('Metallic',metal)]:
        bs.inputs[k].default_value=v
    if tex:
        for key,slot in [('color','Base Color'),('roughness','Roughness'),('normal','Normal')]:
            t=mat.node_tree.nodes.new('ShaderNodeTexImage')
            t.image=bpy.data.images.load(str(out/(tex+'-'+key+'.jpg')),check_existing=True)
            if key!='color': t.image.colorspace_settings.name='Non-Color'
            val=t.outputs['Color']
            if key=='normal':
                bump=mat.node_tree.nodes.new('ShaderNodeNormalMap')
                bump.inputs['Strength'].default_value=.55
                mat.node_tree.links.new(val,bump.inputs['Color'])
                val=bump.outputs[0]
            mat.node_tree.links.new(val,bs.inputs[slot])
    mats[name]=mat
    return name
oak=material('Oak',(.47,.28,.095),tex='oak')
con=material('Limestone',(.58,.54,.46),tex='limestone')
pale=material('Birch',(.59,.401,.217))
dark=material('Walnut',(.205,.097,.046))
soil=material('Soil',(.072,.047,.028))
steel=material('Blackened steel',(.028,.023,.019),.36,.52)
clay=material('Earthenware',(.51,.427,.33))
linen=material('Ivory linen',(.77,.716,.615))
olive=material('Sage upholstery',(.24,.273,.126))
roads=material('Asphalt',(.26,.238,.209))
base=material('Grout',(.28,.244,.206))
shade=material('Recess',(.10,.09,.073))
glass=material('Smoked glass',(.105,.105,.096),.22,.5)
leaves=[material('Leaf'+str(i),c) for i,c in enumerate([(.057,.096,.019),(.118,.176,.035),(.242,.312,.063),(.093,.151,.04),(.195,.227,.052),(.05,.104,.037),(.29,.32,.086)])]
buffers={}
def add(mat,points,faces,bev=0,uv=None):
    vs,fs,uvs=buffers.setdefault((mat,bev),([],[],[]))
    start=len(vs)
    vs.extend(points)
    fs.extend(tuple(start+j for j in f) for f in faces)
    if mat not in [oak,con]:return
    if uv is None:
        u,v=r(0,1),r(0,1)
        for f in faces:
            a,b,c,d=(Vector(points[i]) for i in f)
            w,h=(b-a).length,(d-a).length
            if w>=h: uvs.extend([(u,v),(u+w/2,v),(u+w/2,v+h/1.6),(u,v+h/1.6)])
            else: uvs.extend([(u,v),(u,v+w/1.6),(u+h/2,v+w/1.6),(u+h/2,v)])
def box(x,y,z,w,d,h,mat=oak,bev=.012,rot=0):
    pts=[(x+a*cos(rot)-b*sin(rot),y+a*sin(rot)+b*cos(rot),z+c) for c in (-h/2,h/2) for a,b in [(-w/2,-d/2),(w/2,-d/2),(w/2,d/2),(-w/2,d/2)]]
    add(mat,pts,[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],bev)
def rod(p,q,width,mat=steel,top=None,n=7):
    p,q=Vector(p),Vector(q)
    w=(q-p).normalized()
    u=w.orthogonal().normalized()
    v=w.cross(u)
    pts=[a+(u*cos(i*2*pi/n)+v*sin(i*2*pi/n))*rad for a,rad in [(p,width),(q,top or width)] for i in range(n)]
    add(mat,pts,[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]+[tuple(reversed(range(n))),tuple(range(n,2*n))])
def leaf(x,y,z,l,a,dip,width,col):
    # folded lanceolate blades with arched spine
    pts=[(x,y,z)]
    for t in (.32,.68):
        s=l*t; h=z+l*(dip*t+.19*sin(t*pi))
        for k in (-1,0,1):
            t2=width*k
            pts.append((x+s*cos(a)-t2*sin(a),y+s*sin(a)+t2*cos(a),h+(.035*l if k==0 else 0)))
    pts.append((x+l*cos(a),y+l*sin(a),z+l*dip))
    add(col,pts,[(0,2,1),(0,3,2),(1,2,5,4),(2,3,6,5),(4,5,7),(5,6,7)])
def plant(x,y,z,s,count=15):
    seed=r(0,2*pi)
    for k in range(count):
        t=k/count
        leaf(x+r(-.05,.05)*s,y+r(-.05,.05)*s,z,s*r(.32,.53)*(1-t*.7),seed+k*2.39, .12+t*t*3.5+r(-.28,.28),s*r(.037,.091),pick(leaves))
def pot(x,y,z,s,green=True):
    rod((x,y,z),(x,y,z+.67*s),.31*s,clay,.4*s,24)
    rod((x,y,z+.61*s),(x,y,z+.69*s),.41*s,linen,n=24)
    rod((x,y,z+.69*s),(x,y,z+.7*s),.36*s,soil,n=24)
    if green: plant(x,y,z+.7*s,1.24*s,24)
def tree(x,y,z,h):
    stem=Vector((x,y,z+h*.46))
    rod((x,y,z),stem,.03*h,dark,.017*h,10)
    for j in range(13):
        a=j*2.4
        p=stem+Vector((cos(a)*.13,sin(a)*.13,r(.04,.25)))*h
        rod(stem,p,h*.011,dark,h*.006)
        for k in range(5):
            b=a+r(-1.4,1.4)
            q=p+Vector((cos(b)*r(.01,.14),sin(b)*r(.03,.14),r(.04,.27)))*h
            rod(p,q,.006*h,dark,.002*h,5)
            for t in range(19):
                v=q.lerp(p,r(-.17,.8))
                leaf(*v,h*r(.055,.113),r(0,6.28),r(-.78,1.23),h*r(.012,.025),pick(leaves))
def planter(x,y,z,l,alongY=False,size=.56,h=.59,mat=oak):
    def part(dx,dy,dz,w,d,t,m):
        if alongY:box(x+dy,y+dx,z+dz,d,w,t,m)
        else:box(x+dx,y+dy,z+dz,w,d,t,m)
    part(0,0,h*.46,l,size,h*.92,mat)
    part(0,0,h*.92,l-.07,size-.08,.02,soil)
    for a in [-1,1]:part(0,a*(size/2-.017),h*.93,l,.035,h*.14,mat)
    for i in range(round(l/.23)):
        dx=(i+.5)*l/round(l/.23)-l/2
        dy=r(-size/4,size/4)
        plant(x+(dy if alongY else dx),y+(dx if alongY else dy),z+h*.92,size*r(1.2,2.05))
def vine(x,y,z,l):
    prev=Vector((x,y,z))
    for i in range(int(l/.065)):
        q=prev+Vector((r(-.04,.04),r(-.018,.018),-.065))
        rod(prev,q,.007,leaves[0],n=4)
        leaf(*q,r(.08,.16),i*2.4,r(-1,.05),.045,pick(leaves))
        prev=q
def wall(x,y,l,vert=False,h=2.78,mat=oak):
    runs=round(l/.74)
    step=l/runs
    for i in range(runs):
        t=step*(i+.5)-l/2
        box(x+(0 if vert else t),y+(t if vert else 0),h/2,.23 if vert else step-.008,step-.008 if vert else .23,h,mat,.007)
    box(x,y,h,.25 if vert else l,l if vert else .25,.055,mat)
def shelf(x,y,w,h,rot=0):
    def piece(a,b,c,d,e,f,mat):
        box(x+a*cos(rot)-b*sin(rot),y+a*sin(rot)+b*cos(rot),c,d,e,f,mat,.009,rot)
    for dx in [-1,1]:piece(dx*(w-.055)/2,0,h/2,.055,.455,h,oak)
    piece(0,.21,h/2,w-.09,.03,h,dark)
    for i in range(6):
        z=.08+i*(h-.11)/5
        piece(0,0,z,w,.48,.062,oak)
        if i==5:continue
        for k in range(3):
            a=w*((k+.5)/3-.5)
            if r(0,1)>.42:pot(x+a*cos(rot),y+a*sin(rot),z+.03,.24)
            else:
                for j in range(4):
                    piece(a+j*.06,-.05,z+.16,.055,.18,r(.23,.28),pick([olive,clay,pale,shade]))
def chair(x,y,a,mat):
    def pos(dx,dy,z):
        return (x+dx*cos(a)-dy*sin(a),y+dx*sin(a)+dy*cos(a),z)
    for dx in [-.2,.2]:
        for dy in [-.195,.195]:
            rod(pos(dx*1.19,dy*1.2,.015),pos(dx,dy,.46),.016,steel)
        rod(pos(dx,.185,.4),pos(dx,.285,.91),.014,steel)
    box(x,y,.475,.495,.49,.09,mat,.04,a)
    # curved wraparound backrest
    for i in range(-4,5):
        t=i*.114
        box(*pos(.515*sin(t),.29-.515*(1-cos(t)),.798),.062,.047,.317-.06*abs(t),mat,.012,a-t)
def table(x,y,count,alongY,mat):
    length=count*.855+.22
    def pos(a,b,z):
        return (x+b,y+a,z) if alongY else (x+a,y+b,z)
    def slab(a,b,z,w,d,h,m):
        box(*pos(a,b,z),d if alongY else w,w if alongY else d,h,m)
    for k in range(5):
        slab(0,(k-2)*.264,.816,length,.261,.075,oak)
    for dx in [-1,1]:
        for dy in [-1,1]:
            rod(pos(dx*(length/2-.22),dy*.568,0),pos(dx*(length/2-.34),dy*.476,.8),.032,steel)
        slab(dx*(length/2-.34),0,.753,.06,1.1,.077,steel)
    for i in range(count):
        u=(i-(count-1)*.5)*.855
        for side in [-1,1]:
            chair(*pos(u,r(.935,1.07)*side,0)[:2],(-side*pi/2 if alongY else (0 if side>0 else pi))+r(-.09,.09),mat)
        if i%3==1:
            slab(u,0,.94,1.27,.31,.18,dark)
            for j in range(6):plant(*pos(u-.51+j*.203,0,1.03),r(.42,.57))
        elif i%3==0:pot(*pos(u,.075,.856),.26)
        else:
            slab(u,.29,.863,.245,.32,.018,pick([linen,olive,dark]))
            rod(pos(u-.22,.27,.856),pos(u-.22,.27,.968),.044,linen,n=12)
# Green courtyard and the adjacent work bays
wall(3.76,5.27,9.26)
wall(-.75,2.35,5.9,True)
planter(3.84,5.26,2.79,9.4,size=.42,h=.168)
planter(-.75,2.3,2.79,5.95,True,size=.4,h=.16)
for i in range(6):
    shelf(.37+i*1.36,4.898,1.345,2.4)
for x in [-.72,4.25,8.35]:
    for y in (5.08,-.62):
        if x>7 and y<0:continue
        box(x,y,1.427,.102,.102,2.854,steel)
        box(x+.061,y,1.425,.075,.136,2.85,oak)
    if x>7:continue
    box(x,2.26,2.73,.11,6,.14,steel)
    planter(x,2.26,2.79,6,True,.29,.158)
    for i in range(9):vine(x+.14,r(-.65,4.8),2.97,r(.5,1.85))
    for z in [.67,1.35,2.,2.67]:
        box(x,.11,z,.047,1.59,.045,steel)
    for a in range(4):
        box(x,a*.51-.61,1.4,.045,.037,2.78,steel)
        vine(x+.077,a*.51-.61,2.85,r(.8,2.92))
box(1.76,-.62,2.69,5.24,.115,.15,steel)
planter(1.76,-.62,2.75,5.24,size=.39,h=.21)
for i in range(12):vine(r(-.74,4.27),-.83,2.95,r(.18,.95))
planter(-.77,.84,0,3.56,True)
planter(4.27,-.33,0,5.69,True)
planter(1.65,-3.93,0,2.14)
table(1.8,-.87,4,True,olive)
table(9.52,2.59,7,False,linen)
table(9.52,-.98,7,False,linen)
planter(11.01,5.14,0,5.22,h=.84)
for y in (-1.02,2.5):
    planter(13.53,y,0,2.8,True)
for a in range(10):
    box(14.01,-3.35+a*.93,1.13,.057,.057,2.27,steel)
for z in (.22,2.25):
    box(14.01,.84,z,.052,8.42,.068,steel)
pot(5.47,-3.96,.005,.93,False)
tree(5.47,-3.96,.52,2.92)
pot(6.52,-3.96,0,.86)
pot(4.6,-3.94,0,1.22)
planter(10.38,-4.12,0,6.01)
# Entrance, slatted gates & the western wing under construction
wall(-2.94,-1.95,3.15,h=2.5)
wall(-4.42,-1.27,1.3,True,2.5)
shelf(-3.79,-2.29,1.29,2.52)
planter(-2.05,-2.29,0,2.04)
for i in range(9):
    plant(-2.83+i*.19,-2.2,r(.7,1.4),1.04)
    vine(-2.83+i*.19,-2.22,2.45,r(1.45,2.12))
wall(-5.55,-1,1.64,True,2.6)
shelf(-5.24,-1.01,1.6,2.61,pi/2)
wall(-8.75,-2,1.52,h=2.61)
box(-7.35,-2,2.56,4.02,.53,.18)
box(-5.51,-2,1.26,.32,.482,2.52)
for dx in [0,1.04]:
    for y in [-2,-3.05]:
        box(-7.84+dx,y,1.36,.06,.06,2.72,steel)
    for z in [.03,.78,1.64,2.72]:
        box(-7.84+dx,-2.53,z,.05,1.09,.05,steel)
    box(-7.84+dx,-2.53,1.36,.03,.035,2.72,steel)
box(-7.32,-3.05,2.72,1.09,.063,.05,steel)
pot(-9.04,-2.89,0,1,False)
tree(-9.04,-2.89,.56,2.97)
wall(-11.44,-3.38,3.52,h=2.39)
wall(-13.15,-1.91,3.18,True,h=2.39)
wall(-13.15,2.74,5.05,True,.63,con)
wall(-9.1,5.27,8.22,False,.69,con)
wall(-5.48,3.7,3.32,True,1.46,con)
wall(-5.07,5.27,1.65,False,1.45,con)
for i in range(2):
    box(-8.31+i*.16,2.11,.009,.032,5.31,.021,base)
for x in [-8.33,-4.4]:
    for y in [1.48,4.78]:
        for a in [-.16,.16]:
            rod((x+a,y,0),(x+a,y,.81),.012,steel)
        rod((x-.16,y,.81),(x+.16,y,.81),.012,steel)
mini=os.getenv("MINI")
if mini:siteBuffers=buffers;buffers={}
# Sidewalk, kerbs, street and neighbouring shopfronts
box(0,0,-.275,90,80,.19,roads)
box(0,0,-.145,34,14.4,.245,base)
for i in range(-10,10):
    for j in range(-5,5):
        box((i+.5)*1.68,(j+.5)*1.42,-.058,1.671,1.413,.113,con,.004)
for i in range(-12,12):
    box((i+.5)*1.42,7.18,-.095,1.416,.158,.195,con)
    box((i+.5)*1.42,10.48,-.095,1.416,.158,.195,con)
for x in [-14.25,14.25]:
    box(x,0,.048,.22,10.84,.11,con)
for y in [-5.28,5.51]:
    box(0,y,.05,28.59,.18,.12,con)
for y in [7.57,10.12]:
    box(0,y,-.175,42,.042,.012,con)
box(0,16.64,-.112,60,12.2,.2,con)
for sy in [14.64]:
    for i in range(-4,4):
        x=i*8+.6
        h=r(3.5,4.85)
        box(x,sy,h/2,7.92,6,h,con)
        box(x,sy,h,7.97,6.05,.18,clay)
        for delta in [-3.92,3.92]:
            box(x+delta,sy,h+.12,.106,6,.23,con)
        for delta in [-2.96,2.96]:
            box(x,sy+delta,h+.12,7.92,.106,.23,con)
        box(x-1,sy-3.03,1.38,4.3,.08,2.79,shade)
        for j in range(22):box(x-1,sy-3.079,.066+j*.124,4.16,.032,.116,base,0)
        box(x+2.1,sy-3.06,1.32,1.18,.16,2.65,glass)
        box(x+2.1,sy-3.16,1.25,1.06,.08,2.5,shade)
        box(x+2.44,sy-3.23,1.14,.029,.078,.46,steel)
for x,y,h in [(-15,2,5.45),(-15,4,4.51),(-15.1,-4.1,3.46),(15.3,4.47,3.93),(15.36,-4.34,3.46),(-11.52,11.05,3.67),(-3.47,11.05,3.86),(4.61,11.05,3.28),(12.6,11.05,3.88),(-14.8,-.98,3.85)]:
    planter(x,y,0,1.82,False,1.06,.35,con)
    tree(x,y,.3,h)
# Mesh assembly
if mini:
    buffers=siteBuffers
    box(0,0,-.114,28.61,11.06,.22,linen)
if os.getenv("MODEL"):
    sys.path.insert(0,str(Path.cwd()/"art"))
    from export_glb import glb
    glb(out/"palm-heights.glb",buffers,mats)
    sys.exit(0)
for (name,bev),(verts,faces,uvs) in buffers.items():
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(verts,[],faces)
    mesh.materials.append(mats[name])
    if uvs:
        uv=mesh.uv_layers.new(name='Grain')
        uv.data.foreach_set('uv',[n for p in uvs for n in p])
    mesh.update()
    ob=bpy.data.objects.new(name,mesh)
    sc.collection.objects.link(ob)
    if bev:
        mod=ob.modifiers.new('Edge breaks','BEVEL')
        mod.width=bev
        mod.segments=2
        mod.harden_normals=True
        mod.use_clamp_overlap=False
# Camera and key
bpy.ops.object.camera_add()
cam=sc.camera=bpy.context.object
cam.data.type='ORTHO'
cam.data.ortho_scale=36
cam.location=(.544*45,-.839*45,31.5)
cam.rotation_euler=(-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.dof.use_dof=True
cam.data.dof.focus_distance=cam.location.length-1
cam.data.dof.aperture_fstop=2.9
bpy.ops.object.light_add(type='SUN',location=(-10,-3,9))
sun=bpy.context.object
sun.rotation_euler=(-sun.location).to_track_quat('-Z','Y').to_euler()
sun.data.energy=4.15
sun.data.color=(1,.82,.63)
sun.data.angle=.135
world=sc.world=bpy.data.worlds.new('Warm sky')
world.use_nodes=True
world.node_tree.nodes['Background'].inputs[0].default_value=(.64,.67,.72,1)
world.node_tree.nodes['Background'].inputs[1].default_value=1.04
sc.render.engine='CYCLES'
sc.cycles.samples=6 if final else 2
sc.cycles.max_bounces=3 if final else 2
sc.cycles.use_denoising=False
sc.render.resolution_x=2520 if final else 1440
sc.render.resolution_y=1680 if final else 960
sc.render.resolution_percentage=100
sc.view_settings.view_transform='AgX'
sc.view_settings.look='AgX - Medium High Contrast'
sc.view_settings.exposure=-.22
sc.render.image_settings.file_format='PNG'
sc.render.image_settings.quality=94
sc.render.filepath=str(Path.cwd().parent/'scratch'/('lighting.png' if final else 'draft.png'))
if mini:
    cam.data.ortho_scale=30
    cam.data.dof.use_dof=False
    sc.cycles.samples=3
    sc.render.resolution_x=640
    sc.render.resolution_y=418
    sc.render.film_transparent=True
    sc.render.filepath=str(out/"map.png")
bpy.ops.render.render(write_still=True)
