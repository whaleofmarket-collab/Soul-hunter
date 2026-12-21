"""Regenerate the editable Warden and runtime mesh from the repository root."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent))
from atelier import *

silk = material('Thistle brocade',(.32,.012,.02),0,.8)
leather = material('Oiled leather',(.12,.046,.017),0,.68)
edge = material('Moon silver',(.63,.83,.94),.34,.23)
soul = material('Soul crystal',(.035,.83,.91),.22,.21,1.9)
hip,spine,neck,head = 'Hips','Spine','Neck','Helm'
bones = [(hip,None,(0,0,.92)),(spine,hip,(0,0,1.02)),
         (neck,spine,(0,0,1.49)),(head,neck,(0,0,1.56))]
center(dark,hip,[(.79,.16,.122),(.93,.21,.154),(1.087,.162,.13)])
center(dark,spine,[(.96,.156,.121),(1.37,.251,.161),(1.5,.148,.115)])
for i in range(4):
    z,w = 1.075+i*.075,.174+.019*i
    center(steel,spine,[(z,w,.153+i*.01,.055),(z+.086,w+.029,.17+i*.01,.047),
                        (z+.18,w*.85,.15,.02)])
    center(gold,spine,[(z,w+.005,.159+i*.01,.055),(z+.014,w+.009,.162+i*.01,.055)])
center(leather,hip,[(.916,.22,.165,.04),(1.02,.198,.155,.04)])
for z in [.922,1.008]:
    center(gold,hip,[(z,.221,.17,.04),(z+.012,.219,.17,.04)])
for m,r,y in [(gold,.073,-.17),(dark,.054,-.193),(soul,.029,-.201)]:
    link(m,hip,(0,y,.93),(0,y-.014,.93),r,n=4)
# Scarf, sallet, split eye slit and gilt nasal ridge.
center(dark,neck,[(1.4,.109,.108),(1.64,.098,.1)])
for i in range(3):
    z = 1.44+i*.037
    center(silk,neck,[(z,.235-i*.023,.214-i*.02,.09-i*.023),
                      (z+.047,.22-i*.024,.211-i*.022,.062-i*.022)],n=48,folds=.038)
center(dark,head,[(1.51,.1,.1),(1.66,.15,.166),(1.78,.121,.137)])
center(steel,head,[(1.53,.129,.135,.043),(1.616,.158,.185,.021)])
center(soul,head,[(1.626,.148,.173,.018),(1.647,.151,.176,.02)])
center(steel,head,[(1.65,.161,.191,.018),(1.739,.151,.16),
                   (1.806,.099,.108),(1.848,.012,.014)])
center(gold,head,[(1.647,.166,.196,.018),(1.664,.165,.194,.019)])
shell(gold,head,[(1.503,0,-.146,.004,.005),(1.62,0,-.196,.021,.014),
                 (1.7,0,-.182,.016,.018),(1.817,0,-.091,.011,.014),
                 (1.863,0,.047,.005,.006)],10)
for k in [-1,1]:
    def x(v):
        return k*v
    tag = '.R' if k<0 else '.L'
    thigh,shin,foot,arm,fore,hand = [b+tag for b in ('Thigh','Shin','Boot','Upper arm','Forearm','Hand')]
    bones.extend([(thigh,hip,(x(.112),0,.904)),(shin,thigh,(x(.124),-.035,.494)),
                  (foot,shin,(x(.126),0,.108)),(arm,spine,(x(.261),0,1.406)),
                  (fore,arm,(x(.308),0,1.107)),(hand,fore,(x(.335),0,.851))])
    # Swept temple wings.
    for j in range(3):
        shell(gold if j!=1 else steel,head,[(1.571+j*.024,x(.14),-.04,.022,.03),
              (1.693+j*.026,x(.168),.022,.03,.066),
              (1.74+j*.072,x(.2),.225-j*.05,.001,.002)],10)
    for i in range(3):
        a=.31+i*.25
        link(dark,head,(x(.144*sin(a)),-.154*cos(a),1.523),(x(.16*sin(a)),-.187*cos(a),1.585),.006,n=6)
    # Padded trousers and overlapping lames.
    link(dark,thigh,(x(.111),0,.929),(x(.124),-.035,.5),.115,.082,14)
    for i in range(3):
        z=.672+.078*i
        shell(steel,thigh,[(z,x(.129),-.023,.12,.143,.045),
                           (z+.112,x(.12),-.008,.11,.128,.03)],14)
        shell(gold,thigh,[(z,x(.129),-.023,.123,.147,.045),
                          (z+.013,x(.129),-.023,.122,.145,.045)],14)
    link(leather,shin,(x(.124),-.035,.52),(x(.126),0,.1),.093,.069)
    shell(steel,shin,[(.129,x(.126),0,.075,.079),(.361,x(.126),-.02,.103,.119),
                      (.46,x(.124),-.03,.101,.109)],14)
    for z,r in [(.15,.083),(.335,.111),(.438,.111)]:
        link(gold,shin,(x(.125),-.06*z,z),(x(.125),-.06*z,z+.015),r,n=14)
    link(steel,shin,(x(.124),-.081,.49),(x(.124),-.152,.49),.116,.075,8)
    link(gold,shin,(x(.124),-.151,.49),(x(.124),-.171,.49),.06,.027,4)
    for m,z,r in [(dark,.008,.102),(steel,.045,.099)]:
        shell(m,foot,[(z,x(.126),-.073,r,.175),(z+.043,x(.126),-.073,r,.174),
                      (z+.103,x(.126),-.021,.079,.114)],16)
    link(dark,arm,(x(.26),0,1.41),(x(.308),0,1.086),.097,.071)
    for i in range(3):
        z,c,r=1.255+i*.07,x(.312-.014*i),.134+.012*i
        shell(steel,arm,[(z,c,0,r,r),(z+.085,c,0,r*.91,r*.95),(z+.142,c*.94,0,.055,.061)],16)
        shell(gold,arm,[(z,c,0,r+.007,r+.007),(z+.018,c,0,r+.006,r+.006)],16)
    link(gold,arm,(x(.36),0,1.47),(x(.457),.105,1.623),.048,.002,6)
    link(steel,fore,(x(.308),0,1.129),(x(.335),0,.846),.098,.061,14)
    for z,r in [(1.076,.103),(.927,.082),(.862,.076)]:
        link(gold,fore,(x(.325),0,z),(x(.325),0,z+.022),r,n=14)
    link(leather,hand,(x(.335),0,.877),(x(.335),0,.755),.068,.064)
    for j in range(4):
        y=-.052+.034*j
        link(steel,hand,(x(.371),y,.798),(x(.351),y,.72),.023,.019,7)
        link(gold,hand,(x(.351),y,.72),(x(.303),y,.723),.019,.011,7)
    link(steel,hand,(x(.292),-.034,.829),(x(.29),-.068,.762),.027,.023)
# Double-edged sword with inset fuller.
def blade(m,a,b,r,t=None,n=8):
    link(m,'Hand.R',(-.335,a,.758),(-.335,b,.758),r,t,n)
blade(leather,.197,-.178,.026)
blade(gold,.218,.153,.045,.029)
blade(gold,-.125,-.205,.056,.046)
link(gold,'Hand.R',(-.335,-.163,.58),(-.335,-.163,.942),.025,n=8)
blade(edge,-.193,-1.286,.065,.037,4)
blade(edge,-1.286,-1.492,.037,.001,4)
for k in [-1,1]:
    link(soul,'Hand.R',(-.335+k*.05,-.193,.758),(-.335+k*.029,-1.286,.758),.012,.006,6)
# A continuous pleated mantle. Share rows between adjacent joints to prevent gaps.
cape = ['Mantle','Train','Hem']
for i,name in enumerate(cape):
    bones.append((name,spine if not i else cape[i-1],(0,.172+i*.068,1.475-i*.325)))
def cloth(u,t):
    return (u*(.21+.136*t),.211+.207*t+(.021+.018*t)*cos(5*pi*u),
            1.475-.975*t+.17*t*t*abs(u))
rows=[]
for j in range(13):
    front = [cloth(i/20,j/12) for i in range(-20,21)]
    rows.append(front+[(x,y-.012,z) for x,y,z in reversed(front)])
surface(silk,'cloth',rows)
for i in [-1,1]:
    for j in range(12):
        link(gold,'cloth',cloth(i,j/12),cloth(i,(j+1)/12),.012,n=6)
for i in range(-20,20):
    link(gold,'cloth',cloth(i/20,1),cloth((i+1)/20,1),.012,n=6)
# Gilt diamond motif on the back.
for side in [-1,1]:
    for j in range(16):
        def crest(t):
            u=side*.51*sin(t*pi)
            x,y,z=cloth(u,.147+t*.46)
            return (x,y+.015,z)
        link(gold,'cloth',crest(j/16),crest((j+1)/16),.012,n=6)
link(soul,'cloth',cloth(0,.23),cloth(0,.39),.006,.032,6)
link(soul,'cloth',cloth(0,.39),cloth(0,.52),.032,.002,6)
cloth_indices = groups.pop('cloth')
hunter = finish('Warden')
weights=[hunter.vertex_groups.new(name=n) for n in cape]
for i in cloth_indices:
    p=hunter.data.vertices[i].co
    t=max(0,min(2,(1.475-p.z)/.325-.5))
    for j,g in enumerate(weights):
        if abs(t-j)<1:
            g.add([i],1-abs(t-j),'REPLACE')
rig = bpy.data.objects.new('Hunter rig',bpy.data.armatures.new('Warden bones'))
scene.collection.objects.link(rig)
bpy.context.view_layer.objects.active = rig
bpy.ops.object.mode_set(mode='EDIT')
for name,parent,p in bones:
    b=rig.data.edit_bones.new(name)
    b.head=p
    b.tail=Vector(p)+Vector((0,0,.1))
    if parent:
        b.parent=rig.data.edit_bones[parent]
bpy.ops.object.mode_set(mode='OBJECT')
hunter.modifiers.new('Bind','ARMATURE').object=rig
hunter.parent=rig
scene.frame_end=241
for name,frame in [('Breath',1),('Run',61),('Cut',85),('Return',115),('Guard',145),
                   ('Dash',157),('Vault',177),('Recoil',201),('Cleave',217)]:
    scene.timeline_markers.new(name,frame=frame)

def key(frame,lean=0,turn=0,reach=0,bend=28,angle=-12,off=0,guard=0,
        legs=(0,0,0,0),drop=0,wind=0,wave=0,sweep=0):
    pose=rig.pose.bones
    def rotate(name,x=0,y=0,z=0):
        b=pose[name]
        b.rotation_mode='XYZ'
        b.rotation_euler=tuple(map(radians,(x,y,z)))
        b.keyframe_insert('rotation_euler',frame=frame)
    pose[hip].location=(0,-drop,0)
    pose[hip].keyframe_insert('location',frame=frame)
    rotate(hip)
    rotate(spine,lean,turn)
    rotate(neck,-lean*.4,-turn*.28)
    rotate(head,-lean*.28,-turn*.31)
    for k,tag in enumerate(['.R','.L']):
        a,b=legs[2*k:2*k+2]
        rotate('Thigh'+tag,a)
        rotate('Shin'+tag,b)
        rotate('Boot'+tag,-(a+b)*.79)
    rotate('Upper arm.R',-reach,sweep,-10)
    rotate('Forearm.R',-bend)
    rotate('Hand.R',reach+bend-angle-lean)
    rotate('Upper arm.L',-off,-guard*.32,11)
    rotate('Forearm.L',-28-guard)
    rotate('Hand.L',8)
    for j,name in enumerate(cape):
        rotate(name,(wind if j==0 else .13*wind)+wave*cos(j*1.6)-lean*(j==0),0,wave*.36)
for f in [1,59,85,115,145,177,201,217,241]:
    key(f)
key(31,-2,2,2,30,-10,2,wave=4)
# Contact, compression, push-off, flight and knee drive in a 22-frame stride.
stride=[(-37,31),(-21,37),(1,23),(17,26),(15,60),(-7,100),
        (-39,109),(-61,90),(-57,53)]
for i in range(9):
    phase=i*pi/4
    key(61+round(2.75*i),11,7*cos(phase),-14-19*cos(phase),35,-13,
        -8+32*cos(phase),legs=(*stride[i],*stride[(i+4)%8]),
        wind=34,wave=7*sin(phase*2))
for start,d in [(85,1),(115,-1)]:
    key(start+6,-5,-34*d,23,55,33*d,23,12,wind=8,wave=5,sweep=-32*d)
    key(start+12,9,6,57,20,0,-12,10,(-24,30,7,10),.047,15,7,4)
    key(start+18,13,46*d,38,31,-16*d,-24,24,(-29,42,0,15),.067,19,-9,36*d)
    key(start+24,6,25*d,10,34,-15,2,wind=11,wave=-4)
key(151,6,-14,8,66,56,41,48,(-20,31,-8,12),.045,9)
key(157)
key(167,38,6,-59,18,-16,44,26,(-67,81,18,42),.174,53,6)
key(189,25,11,18,19,4,-33,0,(-76,95,-15,76),.08,42,-7)
key(207,-19,-13,-10,12,-16,-11,0,(-15,27,0,17),.058,4,-8)
key(227,11,10,58,16,-2,-16,12,(-21,32,-15,23),.063,27,6)
key(233,15,30,49,15,-9,-18,25,(-27,43,-20,31),.094,36,-8)
# Bake vertical root corrections from both boot soles at export sample times.
soles = []
for tag in ['.L','.R']:
    name='Boot'+tag
    group=hunter.vertex_groups[name].index
    for v in hunter.data.vertices:
        if v.co.z<.009 and any(g.group==group for g in v.groups):
            soles.append((rig.pose.bones[name],v.co.copy()))
samples=[]
for f in range(1,242,2):
    if 177<f<201:
        continue
    scene.frame_set(f)
    floor=min((b.matrix@b.bone.matrix_local.inverted()@p).z for b,p in soles)
    air=0
    if 61<=f<=83:
        air=.055*max(0,-cos(4*pi*(f-61)/22))**2
    samples.append((f,rig.pose.bones[hip].location.y-floor+.004+air))
for f,h in samples:
    b=rig.pose.bones[hip]
    b.location.y=h
    b.keyframe_insert('location',frame=f)
rig.animation_data.action.name='Hunt'
scene.frame_set(1)
export('hunter',[rig,hunter])
for m,filename in [(steel,'damask.jpg'),(silk,'thistle.jpg')]:
    tree=m.node_tree
    tex=tree.nodes.new('ShaderNodeTexImage')
    tex.image=bpy.data.images.load(str(out/'textures'/filename))
    tex.image.filepath='//../assets/textures/'+filename
    tex.location=(-520,280)
    tree.links.new(tex.outputs['Color'],tree.nodes.get('Principled BSDF').inputs['Base Color'])
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(out.parent/'art'/'hunter.blend'),compress=True,relative_remap=False)
