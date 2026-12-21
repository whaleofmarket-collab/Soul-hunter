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

def center(m,b,rows,**kw):
    shell(m,b,[(z,0,0,w,d,*tail) for z,w,d,*tail in rows],**kw)

def occlusion(mesh,radius):
    """Cosine-weighted short rays in rest space. Encoded as linear vertex tint."""
    from mathutils.bvhtree import BVHTree
    from math import sqrt
    mesh.update()
    tree=BVHTree.FromPolygons([v.co for v in mesh.vertices],
                              [list(p.vertices) for p in mesh.polygons])
    layer=mesh.color_attributes.new(name='Cavity',type='BYTE_COLOR',domain='POINT')
    rays=[]
    for i in range(48):
        t=(i+.5)/48
        a=i*2.39996323
        rays.append((sqrt(t)*cos(a),sqrt(t)*sin(a),sqrt(1-t)))
    for v in mesh.vertices:
        normal=v.normal.copy()
        if normal.length_squared<.5:
            layer.data[v.index].color=(1,1,1,1)
            continue
        origin=v.co+normal*(radius*.018)
        u=normal.orthogonal().normalized()
        w=normal.cross(u)
        blocked=0
        for x,y,z in rays:
            distance=tree.ray_cast(origin,u*x+w*y+normal*z,radius)[3]
            if distance is not None:
                blocked+=(1-distance/radius)**2
        tint=1-.76*blocked/len(rays)
        layer.data[v.index].color=(tint,tint,tint,1)
    return layer

def export(name,objects):
    bpy.ops.object.select_all(action='DESELECT')
    for obj in objects:
        obj.select_set(True)
    radius={'hunter':.126,'keeper':.22,'reliquary':1.32}[name]
    layers=[(o.data,occlusion(o.data,radius)) for o in objects if o.type=='MESH']
    bpy.ops.export_scene.gltf(export_vertex_color='ACTIVE',filepath=str(out/(name+'.glb')),use_selection=True,
                              export_format='GLB',export_frame_step=2,export_yup=True)
    for mesh,layer in layers:
        mesh.color_attributes.remove(layer)
