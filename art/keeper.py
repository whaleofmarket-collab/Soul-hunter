"""Build from repo root with blender -b -t 2 -P art/keeper.py."""
from math import pi, sin, cos, radians
from pathlib import Path
import bpy
from mathutils import Vector

out = Path.cwd() / 'assets'
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.fps = 30
scene.frame_end = 121

def material(name, color, metal, rough, glow=0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes.get('Principled BSDF').inputs
    p['Base Color'].default_value = (*color, 1)
    p['Metallic'].default_value = metal
    p['Roughness'].default_value = rough
    if glow:
        p['Emission Color'].default_value = (*color, 1)
        p['Emission Strength'].default_value = glow
    return m

steel = material('Damascene', (.23,.3,.38), .44,.38)
gold = material('Antique gilt', (.89,.47,.12), .57,.31)
velvet = material('Oxblood', (.26,.011,.021), 0,.85)
dark = material('Blackened mail', (.024,.03,.044), .18,.59)
fire = material('Bound flame', (1,.23,.016), 0,.28, 3)
stone = material('Basalt', (.23,.29,.34), .06,.76)
glass = material('Votive glass', (.02,.67,.9), .1,.18, 1.6)

# Surfaces are swept along local Z, front at -Y. Preserve UV seams.
verts, faces, uv, slots, groups, ids = [], [], [], [], {}, []
def surface(mat, bone, rows, repeat=1):
    if mat not in slots:
        slots.append(mat)
    n = len(rows[0])
    start = len(verts)
    for j,row in enumerate(rows):
        for i,v in enumerate(row):
            groups.setdefault(bone, []).append(len(verts))
            verts.append(v)
            if j:
                a = start + (j-1)*n+i
                b = start + (j-1)*n+(i+1)%n
                faces.append((a,b,b+n,a+n))
                ids.append(slots.index(mat))
                uv.extend([(repeat*u/n, h/(len(rows)-1)) for u,h in
                           ((i,j-1),(i+1,j-1),(i+1,j),(i,j))])

def shell(mat, bone, profile, n=24, folds=0, repeat=1):
    rows = []
    for z,x,y,w,d,*mods in profile:
        dip = mods[0] if mods else 0
        row = []
        for i in range(n):
            a = 2*pi*i/n
            k = 1 + folds*cos(8*a)
            row.append((x+w*sin(a)*k,y-d*cos(a)*k,z-dip*max(0,cos(a))**6))
        rows.append(row)
    surface(mat,bone,rows,repeat)

def link(mat,bone,a,b,r,t=None,n=10):
    a,b = Vector(a),Vector(b)
    axis = (b-a).normalized()
    u = axis.orthogonal().normalized()
    v = axis.cross(u)
    surface(mat,bone,[[p+rad*(u*cos(i*2*pi/n)+v*sin(i*2*pi/n)) for i in range(n)]
                      for p,rad in ((a,.0001),(a,r),(b,r if t is None else t),(b,.0001))])

def finish(name):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts,[],faces)
    obj = bpy.data.objects.new(name,mesh)
    scene.collection.objects.link(obj)
    for m in slots:
        mesh.materials.append(m)
    layer = mesh.uv_layers.new()
    for loop,coord in zip(layer.data,uv):
        loop.uv = coord
    for p,i in zip(mesh.polygons,ids):
        p.material_index = i
        p.use_smooth = slots[i] not in (stone,gold)
    for name,indices in groups.items():
        if name:
            obj.vertex_groups.new(name=name).add(indices,1,'REPLACE')
    for data in (verts,faces,uv,slots,groups,ids):
        data.clear()
    return obj

root,body,head = 'Vestments','Spine','Crown'
def center(m,b,rows,**kw):
    shell(m,b,[(z,0,0,w,d,*tail) for z,w,d,*tail in rows],**kw)

center(velvet,root,[(.06,.87,.62),(.16,.84,.6),(.98,.49,.35),(1.72,.29,.21)],n=64,folds=.115)
center(gold,root,[(.1,.875,.625),(.145,.866,.62)],n=64,folds=.115)
# Overlapping pointed tassets and gorget
for i in range(4):
    z = 1.02+i*.16
    w = .65-i*.052
    center(steel,root,[(z,w,w*.81,.24),(z+.21,w-.092,(w-.092)*.81,.15)])
    center(gold,root,[(z,w+.004,w*.81+.004,.24),(z+.025,w,w*.81,.24)])
center(dark,body,[(1.37,.37,.31),(2.32,.56,.37),(2.67,.24,.21)])
for i in range(3):
    z = 1.67+i*.19
    w = .45+.07*i
    center(steel,body,[(z,w,.36+.045*i,.19),(z+.22,w+.066,.41+.045*i,.14),
                       (z+.31,w+.018,.38+.045*i,.06)])
    center(gold,body,[(z,w+.012,.375+.045*i,.19),(z+.039,w+.02,.385+.045*i,.19)])
center(velvet,body,[(2.35,.67,.48,.21),(2.48,.61,.45,.16),(2.61,.3,.29)],n=48,folds=.05)
for m,y,r in [(gold,-.49,.14),(fire,-.516,.085)]:
    link(m,body,(0,y,2.24),(0,y-.046,2.24),r,r,8)
center(dark,head,[(2.45,.22,.21),(2.81,.29,.289),(3.04,.21,.23)])
center(steel,head,[(2.57,.266,.29,.17),(2.797,.31,.324,.05)])
center(fire,head,[(2.806,.302,.317,.05),(2.85,.3,.32,.055)])
center(steel,head,[(2.86,.34,.36,.065),(3.02,.29,.31),(3.15,.18,.21),(3.24,.002,.001)])
center(gold,head,[(2.852,.348,.362,.065),(2.89,.349,.365,.065)])
link(gold,head,(0,-.294,2.4),(0,-.362,2.87),.008,.052,6)
link(gold,head,(0,-.362,2.87),(0,-.14,3.39),.057,.002,6)
bones = [(root,None,(0,0,0)),(body,root,(0,0,1.56)),(head,body,(0,0,2.51))]
for side in [-1,1]:
    def x(v):
        return side*v
    arm,hand = 'Arm'+str(side),'Gauntlet'+str(side)
    bones.extend([(arm,body,(x(.65),0,2.34)),(hand,arm,(x(.88),0,1.79))])
    # Crown horns and chased mask vents
    shell(gold,head,[(2.84,x(.265),0,.085,.12),(3.08,x(.38),.05,.091,.088),
                     (3.23,x(.43),.11,.056,.053),(3.55,x(.37),.2,.001,.001)],12)
    for i in range(3):
        a = .32+i*.22
        link(dark,head,(x(.28*sin(a)),-.302*cos(a),2.56),(x(.316*sin(a)),-.33*cos(a),2.706),.014)
    link(dark,arm,(x(.63),0,2.35),(x(.88),0,1.76),.2,.143)
    for i in range(3):
        z,c,r = 2.04+i*.133,x(.815-i*.042),.264+.025*i
        shell(steel,arm,[(z,c,0,r,r),(z+.152,c,0,r*.86,r*.87),(z+.28,c*.89,0,.03,.06)])
        shell(gold,arm,[(z,c,0,r+.01,r+.01),(z+.034,c,0,r,r)])
    for i in range(3):
        link(gold,arm,(x(.66+.12*i),0,2.51-.045*i),(x(.77+.21*i),.08,2.92-.13*i),.088,.002,7)
    link(steel,hand,(x(.88),0,1.85),(x(.87),-.23,1.33),.2,.128,16)
    link(gold,hand,(x(.87),-.21,1.39),(x(.87),-.24,1.32),.153,.157)
    link(dark,hand,(x(.87),-.24,1.34),(x(.87),-.29,1.14),.12,.124)
    for i in range(4):
        y = -.39+i*.066
        link(steel,hand,(x(.89),y,1.19),(x(.86),y-.036,1.02+.016*i),.039,.032)
        link(gold,hand,(x(.86),y-.036,1.02+.016*i),(x(.78),y-.05,.99+.016*i),.032,.009)
    link(steel,hand,(x(.83),-.34,1.27),(x(.74),-.43,1.14),.055,.03)
# Two embroidered orphreys follow the folded hem. Hanging seal at the belt.
for side in [-1,1]:
    def ribbon(z,x,w,d):
        return (z,side*x,-d,w,.026)
    shell(dark,root,[ribbon(.12,.27,.112,.595),ribbon(.96,.155,.091,.35),
                     ribbon(1.37,.136,.07,.29)],10)
    for k in [-1,1]:
        link(gold,root,(side*(.27+k*.09),-.606,.12),(side*(.155+k*.068),-.367,.96),.01,n=6)
    for i in range(3):
        t = i*.19
        link(gold,root,(side*(.25-t*.13),-.604+t*.29,.21+t),
             (side*(.25-t*.13),-.63+t*.29,.21+t),.041,.033,4)
    for i in range(8):
        t = (i+1)/9
        link(gold,body,(side*(.105+t*.42),-.54+t*.21,2.24+.19*t*t),
             (side*(.105+t*.42),-.57+t*.21,2.24+.19*t*t),.03,.026,8)
center(dark,root,[(1.36,.53,.452,.05),(1.52,.535,.455,.05)])
for z in [1.36,1.5]:
    center(gold,root,[(z,.54,.46,.05),(z+.018,.54,.46,.05)])
for m,r,y in [(gold,.154,-.46),(dark,.115,-.496),(fire,.066,-.53)]:
    link(m,root,(0,y,1.37),(0,y-.042,1.37),r,r,4)
keeper = finish('The Bell Keeper')
rig = bpy.data.objects.new('Keeper rig',bpy.data.armatures.new('Keeper'))
scene.collection.objects.link(rig)
bpy.context.view_layer.objects.active = rig
bpy.ops.object.mode_set(mode='EDIT')
for name,parent,p in bones:
    b = rig.data.edit_bones.new(name)
    b.head = p
    b.tail = Vector(p)+Vector((0,0,.2))
    if parent:
        b.parent = rig.data.edit_bones[parent]
bpy.ops.object.mode_set(mode='OBJECT')
keeper.modifiers.new('Bind','ARMATURE').object = rig
keeper.parent = rig
# 0-60 idle breath, 60-90 invocation, 90-120 follow-through
for frame,lean,nod,spread,reach,curl in [
    (1,0,3,5,0,8),(31,-2,0,7,3,11),(61,0,3,5,0,8),
    (71,7,10,19,-9,25),(84,-9,-18,56,28,58),
    (88,-6,-10,49,47,45),(91,12,4,8,79,6),
    (97,14,9,7,72,5),(107,6,6,12,34,19),(121,0,3,5,0,8)]:
    for name,b in rig.pose.bones.items():
        side = -1 if '-' in name else 1
        angles = (0,0,0)
        if name == body:
            angles = (lean,0,0)
        elif name == head:
            angles = (nod,0,0)
        elif name.startswith('Arm'):
            angles = (-reach,0,side*spread)
        elif name.startswith('Gauntlet'):
            angles = (-curl,0,-side*curl*.32)
        b.rotation_mode = 'XYZ'
        b.rotation_euler = tuple(map(radians,angles))
        b.keyframe_insert('rotation_euler',frame=frame)
rig.animation_data.action.name = 'Invocation'
scene.frame_set(1)

def export(name,objects):
    bpy.ops.object.select_all(action='DESELECT')
    for obj in objects:
        obj.select_set(True)
    bpy.ops.export_scene.gltf(filepath=str(out/(name+'.glb')),use_selection=True,
                              export_format='GLB',export_frame_step=2,export_yup=True)

export('keeper',[rig,keeper])
# A gothic bay repeated around the court. Stone archivolts with gilt ribs.
bay = 18*sin(pi/24)
for z,h,r,t,m in [(0,.45,.87,.82,stone),(.45,.22,.71,.64,gold),
                    (.67,5.23,.56,.45,stone),(5.9,.18,.55,.62,gold),
                    (6.08,.56,.62,.86,stone),(6.64,.18,.87,.88,gold),
                    (6.82,1.33,.68,.44,stone),(8.15,2.1,.44,.014,steel)]:
    link(m,None,(-bay,0,z),(-bay,0,z+h),r,t,12)
for i in range(10):
    a = 2*pi*i/10
    x,y = -bay+.5*sin(a),.5*cos(a)
    link(stone,None,(x,y,.6),(x,y,5.94),.116,.098,7)
    link(gold,None,(x,y,6.7),(x+.46*sin(a),y+.46*cos(a),8.09),.13,.002,6)
for s in [-1,1]:
    for m,y,r in [(stone,0,.395),(gold,-.34,.073),(gold,.34,.073),(glass,0,.041)]:
        def point(i):
            t = i*pi/32
            return (s*(bay-3.39*(1-cos(t))),y,6.76+(2.67 if m==glass else 3.35)*sin(t))
        for i in range(13):
            link(m,None,point(i),point(i+1),r,n=6)
link(gold,None,(0,0,9.85),(0,0,8.85),.17,.08)
link(glass,None,(0,0,8.85),(0,0,8.48),.01,.22)
link(glass,None,(0,0,8.48),(0,0,7.77),.22,.002)
# Buttressed belfry six metres beyond the inside gallery.
for z,h,r,t,m in [(-1,7,2.25,1.58,stone),(6,.36,1.83,1.83,gold),
                    (6.36,3.8,1.44,1.44,stone),(10.16,.5,1.75,1.9,stone),
                    (10.66,.14,1.91,1.91,gold),(10.8,4.7,1.89,.02,steel)]:
    link(m,None,(0,7,z),(0,7,z+h),r,t,12)
for i in range(8):
    a = pi*i/4
    x,y = 1.46*sin(a),7+1.46*cos(a)
    link(glass,None,(x,y,7.15),(x,y,9.7),.12,.048,5)
    x,y = 1.65*sin(a+.39),7+1.65*cos(a+.39)
    link(stone,None,(x,y,5.8),(x,y,10.6),.25,.18,6)
    link(gold,None,(x,y,10.6),(x,y,12),.16,.002,6)
arch = finish('Reliquary')
export('reliquary',[arch])

# Editable source scene. The runtime shares these maps across both GLBs.
for m,filename in [(steel,'damask.jpg'),(stone,'mountain_rock.jpg')]:
    tree = m.node_tree
    tex = tree.nodes.new('ShaderNodeTexImage')
    tex.image = bpy.data.images.load(str(out/'textures'/filename))
    tex.image.filepath = '//../assets/textures/'+filename
    tex.location = (-520,280)
    tree.links.new(tex.outputs['Color'],tree.nodes.get('Principled BSDF').inputs['Base Color'])
arch.location.y = 5
bpy.ops.object.select_all(action='DESELECT')
rig.select_set(True)
bpy.context.view_layer.objects.active = rig
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(out.parent/'art'/'keeper.blend'),
                            compress=True, relative_remap=False)
