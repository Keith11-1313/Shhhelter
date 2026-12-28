"""Build the detailed Philippine shelter in Blender. Units are metres."""
import bpy
import math
import os
import random
import sys
from mathutils import Vector

out = sys.argv[sys.argv.index("--") + 1]
os.makedirs(out, exist_ok=True)
bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
bpy.context.preferences.filepaths.save_version = 0
rng = random.Random(417)
palette = {}

def mat(name, rgb, emission=0):
    m = bpy.data.materials.new(name)
    m.diffuse_color = (*rgb, 1)
    m.use_nodes = True
    p = m.node_tree.nodes.get("Principled BSDF")
    p.inputs["Base Color"].default_value = (*rgb, 1)
    p.inputs["Roughness"].default_value = .84
    if emission:
        p.inputs["Emission Color"].default_value = (*rgb, 1)
        p.inputs["Emission Strength"].default_value = emission
    palette[name] = m
    return name

mortar = mat("Mortar", (.18,.22,.23))
blocks = [mat("Concrete "+str(i), c) for i,c in enumerate([
    (.34,.39,.39),(.39,.43,.42),(.29,.34,.35),(.43,.45,.41)])]
cap = mat("Weathered coping", (.48,.49,.43))
tiles = [mat("Floor tile "+str(i),c) for i,c in enumerate([
    (.31,.34,.30),(.36,.38,.32),(.27,.31,.29),(.40,.40,.33)])]
wood = mat("Sunlit hardwood", (.43,.22,.095))
wood2 = mat("Old hardwood", (.25,.115,.048))
edge = mat("Pale worn wood", (.53,.31,.15))
iron = mat("Dark iron", (.075,.10,.105))
tin = mat("Galvanized yero", (.32,.40,.42))
rust = mat("Oxidized metal", (.30,.12,.056))
blue = mat("Water drum blue", (.045,.23,.31))
red = mat("Faded coral plastic", (.52,.16,.08))
cream = mat("Enamel cream", (.70,.63,.43))
cloth = mat("Indigo blanket", (.075,.16,.23))
cloth2 = mat("Faded woven stripe", (.53,.38,.20))
leaf = mat("Olive leaf", (.20,.32,.075))
leaf2 = mat("Young leaf", (.34,.43,.105))
glass = mat("Bottle green", (.08,.25,.13))
amber = mat("Lamp flame", (1,.48,.12), 2.5)
paper = mat("Paper labels", (.69,.57,.37))
plaster = mat("Remaining lime plaster", (.48,.46,.36))
crack = mat("Exposed cracks", (.12,.15,.15))

class Mesh:
    def __init__(self):
        self.v, self.f, self.mi = [], [], []
        self.mats = []
    def add(self, verts, faces, material):
        if material not in self.mats: self.mats.append(material)
        idx = self.mats.index(material)
        start = len(self.v)
        self.v.extend(tuple(v) for v in verts)
        self.f.extend(tuple(start+i for i in f) for f in faces)
        self.mi.extend([idx]*len(faces))
    def box(self, p, size, material, bevel=0, angle=0):
        x,y,z=p; a,b,c=(s/2 for s in size)
        if min(a,b,c)<=0: return
        co,si=math.cos(angle),math.sin(angle)
        def pt(u,v,w): return (x+u*co-v*si,y+u*si+v*co,z+w)
        if bevel:
            d=min(bevel,a*.45,b*.45,c*.65)
            def ring(aa,bb,k,h):
                return [pt(u,v,h) for u,v in [(-aa+k,-bb),(aa-k,-bb),(aa,-bb+k),
                    (aa,bb-k),(aa-k,bb),(-aa+k,bb),(-aa,bb-k),(-aa,-bb+k)]]
            verts=ring(a-d,b-d,d*.4,-c)+ring(a,b,d,-c+d)+ring(a,b,d,c-d)+ring(a-d,b-d,d*.4,c)
            faces=[tuple(reversed(range(8))),tuple(range(24,32))]
            for k in range(3):
                faces += [(k*8+i,k*8+(i+1)%8,(k+1)*8+(i+1)%8,(k+1)*8+i) for i in range(8)]
        else:
            verts=[pt(u,v,w) for w in (-c,c) for v in (-b,b) for u in (-a,a)]
            faces=[(0,2,3,1),(4,5,7,6),(0,1,5,4),(2,6,7,3),(0,4,6,2),(1,3,7,5)]
        self.add(verts,faces,material)
    def lathe(self,p,profile,material,n=10):
        x,y,z=p
        verts=[(x+r*math.cos(2*math.pi*i/n),y+r*math.sin(2*math.pi*i/n),z+h)
               for r,h in profile for i in range(n)]
        faces=[tuple(reversed(range(n))),tuple(range((len(profile)-1)*n,len(profile)*n))]
        for j in range(len(profile)-1):
            faces += [(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for i in range(n)]
        self.add(verts,faces,material)
    def beam(self,a,b,width,material):
        a,b=Vector(a),Vector(b)
        d=b-a
        if d.length<.001: return
        q=Vector((0,0,1)).rotation_difference(d.normalized())
        mid=(a+b)/2
        verts=[mid+q@Vector((u,v,w)) for w in (-d.length/2,d.length/2)
               for v in (-width/2,width/2) for u in (-width/2,width/2)]
        self.add(verts,[(0,2,3,1),(4,5,7,6),(0,1,5,4),(2,6,7,3),(0,4,6,2),(1,3,7,5)],material)
    def prism(self,outline,bottom,top,material):
        n=len(outline)
        verts=[(x,y,z) for z in (bottom,top) for x,y in outline]
        faces=[tuple(reversed(range(n))),tuple(range(n,2*n))]
        faces += [(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
        self.add(verts,faces,material)
    def finish(self,name,side=None,collider=False):
        me=bpy.data.meshes.new(name)
        me.from_pydata(self.v,[],self.f); me.update()
        for m in self.mats: me.materials.append(palette[m])
        for p,i in zip(me.polygons,self.mi): p.material_index=i
        obj=bpy.data.objects.new(name,me)
        bpy.context.collection.objects.link(obj)
        if side: obj["wall_side"]=side
        if collider: obj["collider"]=True
        return obj

# Chamfer the foundation and tile edges at the four corners.
def clipped(poly,limit):
    for sx,sy in ((1,1),(1,-1),(-1,1),(-1,-1)):
        result=[]
        for a,b in zip(poly,poly[1:]+poly[:1]):
            da=sx*a[0]+sy*a[1]-limit; db=sx*b[0]+sy*b[1]-limit
            if da<=0: result.append(a)
            if (da<=0)!=(db<=0):
                t=da/(da-db)
                result.append((a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])))
        poly=result
    return poly

# Layered foundation and irregular tile joints.
g=Mesh()
g.prism(clipped([(-4.28,-4.28),(4.28,-4.28),(4.28,4.28),(-4.28,4.28)],7.45),-.44,-.02,mortar)
for i in range(14):
    for j in range(14):
        x=-4.2+(i+.5)*.6; y=-4.2+(j+.5)*.6
        outline=clipped([(x+dx,y+dy) for dx,dy in
                         ((-.293,-.293),(.293,-.293),(.293,.293),(-.293,.293))],7.30)
        if len(outline)>2:
            g.prism(outline,-.02,.027,rng.choices(tiles,[4,3,2,1])[0])
# A handful of broken tile fragments and small rubble at the perimeter.
for i in range(44):
    side=rng.choice((-1,1)); x=rng.uniform(-3.9,3.9); y=side*rng.uniform(3.65,3.96)
    g.box((x,y,.065),(rng.uniform(.04,.16),rng.uniform(.05,.14),rng.uniform(.025,.08)),
          rng.choice(blocks),.015,rng.uniform(-1,1))
g.finish("Floor")

# Each cutaway side is a single mesh with shared palette materials.
# Openings are subtracted from courses, with a broken upper silhouette.
for side in ("north","south","east","west"):
    g=Mesh()
    along_x=side in ("north","south")
    sign=1 if side in ("north","east") else -1
    fixed=sign*4.1
    def wp(u,z,depth=0):
        return (u,fixed+depth,z) if along_x else (fixed+depth,u,z)
    def wb(u,z,length,height,depth,material,offset=0,bevel=.018):
        size=(length,depth,height) if along_x else (depth,length,height)
        g.box(wp(u,z,offset),size,material,bevel)
    openings=[]
    if side=="north": openings=[(-1.15,.45,1.15,2.25)]
    if side=="west": openings=[(-2.6,-1.1,1.1,2.2)]
    if side=="east": openings=[(.3,1.8,1.1,2.2)]
    if side=="south": openings=[(-.85,.35,0,2.35)]
    for row in range(9):
        z0=row*.34
        start=-3.2-(.43 if row%2 else 0)
        while start<3.2:
            end=min(3.2,start+.86)
            lo=max(-3.2,start); hi=end
            intervals=[(lo,hi)]
            for left,right,bottom,top in openings:
                if z0<top and z0+.34>bottom:
                    intervals=[seg for a,b in intervals for seg in [(a,min(b,left)),(max(a,right),b)] if seg[1]-seg[0]>.055]
            for a,b in intervals:
                u=(a+b)/2
                if row==8 and ((side=="east" and u<-.8) or (side=="south" and u>1.6) or rng.random()<.20):
                    continue
                wb(u,z0+.16,b-a-.012,.32,.30,rng.choice(blocks))
                # Recessed hollow-block faces, inset dark cavities on the interior.
                if row in (1,3,5,7) and b-a>.55 and rng.random()<.45:
                    for du in (-.18,.18):
                        wb(u+du,z0+.17,.12,.075,.012,mortar,-sign*.154,.009)
            start+=.86
    # Coping follows the broken walls.
    for k in range(8):
        u=-2.94+k*.84
        if side in ("east","south") and k in (1,2,7): continue
        wb(u,3.08,.81,.13,.40,cap,0,.035)
    for left,right,bottom,top in openings:
        mid=(left+right)/2
        for u in (left,right): wb(u,(bottom+top)/2,.10,top-bottom+.12,.39,wood2,0,.018)
        wb(mid,top,right-left+.2,.13,.40,wood,0,.025)
        if bottom:
            wb(mid,bottom,right-left+.25,.14,.46,cap,0,.03)
            boards=Mesh()
            for j in range(3):
                size=(right-left-.10,.08,.14) if along_x else (.08,right-left-.10,.14)
                boards.box(wp(mid,bottom+.23+j*.32,-sign*.18),size,wood,.012)
            boards.finish("Window_Boards_"+str({"north":1,"west":2,"east":3}[side]))
        else:
            for j in range(5):
                wb(left+.12+j*(right-left-.2)/5,1.15,.17,2.2,.10,wood2,-sign*.12,.012)
            for z in (.55,1.72): wb(mid,z,right-left,.17,.12,wood,-sign*.22,.015)
    # Broken plaster pilasters and timber roof supports.
    for u in (-3.15,3.15):
        wb(u,1.48,.25,2.96,.42,cap,0,.035)
    if side in ("north","west"):
        for u in (-3.05,-1.9,1.5,3.05):
            wb(u,2.72,.12,.62,.43,wood2,-sign*.07,.015)
        wb(0,2.88,6.4,.13,.42,wood2,-sign*.08,.02)
        # Islands of old plaster with chipped, uneven edges.
        patches=[(1.65,2.38,.78,.40),(-2.65,.42,.62,.52)]
        if side=="west": patches=[(.22,2.30,.77,.48),(2.20,.44,.73,.58)]
        for u,z,w,h in patches:
            outline=[(-.5,-.34),(-.31,-.5),(.16,-.42),(.47,-.5),
                     (.5,.04),(.31,.22),(.36,.47),(-.10,.5),(-.47,.30)]
            verts=[wp(u+a*w,z+b*h,-sign*.174) for a,b in outline]
            g.add(verts,[tuple(range(len(verts))),tuple(reversed(range(len(verts))))],plaster)
        u=2.55 if side=="north" else 1.45
        points=[(u,2.75),(u-.16,2.50),(u-.04,2.34),(u-.27,2.04),(u-.22,1.83)]
        for (a,b),(c,d) in zip(points,points[1:]):
            g.beam(wp(a,b,-sign*.175),wp(c,d,-sign*.175),.018,crack)
    if side in ("north","south"):
        for sx in (-1,1):
            angle=math.atan2(sign* .9,-sx* .9)
            for row in range(9):
                g.box((sx*3.65,sign*3.65,row*.34+.16),(1.27,.30,.32),
                      rng.choice(blocks),.018,angle)
            g.box((sx*3.65,sign*3.65,3.08),(1.32,.40,.13),cap,.03,angle)
    g.finish("Wall_"+side.title(),side)

# Angled masonry return separates the sleeping alcove from the living area.
g=Mesh()
for row in range(6):
    for col in range(3):
        if row==5 and col==2: continue
        x=-3.75+col*.65; y=1.12-col*.19
        g.box((x,y,row*.30+.16),(.69,.26,.285),rng.choice(blocks),.024,math.radians(-16))
for col in range(3):
    g.box((-3.75+col*.65,1.12-col*.19,1.65 if col==2 else 1.82),
          (.71,.35,.11),cap,.025,math.radians(-16))
g.finish("Alcove_Return",collider=True)

# Roof framing and a small torn strip of corrugated galvanized sheet.
g=Mesh()
for x in (-3.5,-2.1,-.7,.7,2.1,3.5):
    g.beam((x,4.0,2.96),(x,3.15,3.10),.11,wood2)
g.beam((-3.8,3.2,3.1),(3.8,3.2,3.1),.11,wood)
for strip in range(4):
    x0=-3.8+strip*1.05
    verts=[]
    for y in (3.14,4.22):
        for i in range(17):
            x=x0+i*1.05/16
            z=3.17+(y-3.14)*.08+(.038 if i%2 else 0)
            verts.append((x,y,z))
    g.add(verts,[(i,i+1,18+i,17+i) for i in range(16)],tin if strip!=2 else rust)
# A broken eave runs along the other side of the room.
for y in (-3.5,-2.1,-.7,.7,2.1):
    g.beam((-4.08,y,2.98),(-3.35,y,3.08),.10,wood2)
g.beam((-3.35,-3.7,3.08),(-3.35,2.4,3.08),.10,wood)
for strip in range(4):
    y0=-3.75+strip*1.48
    verts=[]
    for x in (-4.25,-3.36):
        for i in range(17):
            y=y0+i*1.48/16
            verts.append((x,y,3.17+(x+4.25)*.09+(.035 if i%2 else 0)))
    g.add(verts,[(i,i+1,18+i,17+i) for i in range(16)],rust if strip==1 else tin)
g.finish("Roof_Remains")

# Reusable household prop builders.
def legs(g,x,y,w,d,h,material=wood2):
    for dx in (-w/2,w/2):
        for dy in (-d/2,d/2):
            g.box((x+dx,y+dy,h/2),(.10,.10,h),material,.018)
    for dy in (-d/2,d/2):
        g.box((x,y+dy,h*.35),(w,.065,.065),wood,.012)
def pot(g,x,y,z,r=.22):
    g.lathe((x,y,z),[(r*.72,0),(r,.06),(r,.25),(r*1.06,.27)],tin,12)
    g.lathe((x,y,z+.27),[(r*1.03,0),(r*.85,.035),(.055,.06)],iron,12)
    for dx in (-1,1):
        g.box((x+dx*r*1.2,y,z+.17),(r*.42,.08,.07),iron,.018)
def bottle(g,x,y,z,c):
    g.lathe((x,y,z),[(.06,0),(.07,.03),(.07,.21),(.035,.26),(.032,.33)],c,8)
    g.lathe((x,y,z+.10),[(.071,0),(.071,.07)],paper,8)
    g.lathe((x,y,z+.33),[(.036,0),(.036,.035)],wood2,8)
def can(g,x,y,z,c):
    g.lathe((x,y,z),[(.085,0),(.09,.02),(.09,.22),(.085,.24)],c,10)
    g.lathe((x,y,z+.07),[(.091,0),(.091,.10)],paper,10)

# Bed and woven mat.
g=Mesh()
x,y=-2.8,2.32
legs(g,x,y,1.18,1.88,.32)
g.box((x,y,.36),(1.4,2.15,.18),wood,.035)
g.box((x,y,.48),(1.28,2.0,.10),cloth2,.035)
for i in range(12):
    g.box((x-.58+i*.105,y,.538),(.018,1.94,.009),edge)
g.box((x,y+.72,.59),(1.04,.40,.18),cream,.07)
g.box((x,y-.26,.58),(1.27,1.36,.13),cloth,.06)
for i in range(4):
    g.box((x,y-.76+i*.105,.65),(1.15,.026,.012),cloth2,.005)
g.finish("Bed",collider=True)

g=Mesh()
g.box((-2.8,2.05,.71),(1.18,1.35,.13),cloth2,.06)
for i in range(8):
    g.box((-3.31+i*.145,2.05,.785),(.035,1.25,.018),edge,.005)
g.finish("Upgrade_bed_roll")

# Cooking counter, stove, pots.
g=Mesh()
x,y=2.75,2.8
legs(g,x,y,1.55,.95,.83)
for i in range(5):
    g.box((x-.72+i*.36,y,.90),(.35,1.28,.14),wood,.025)
pot(g,x+.48,y+.16,.98,.19)
g.finish("Cooking_Counter",collider=True)

g=Mesh()
x,y=2.75,2.8
g.box((x-.33,y,1.06),(.72,.80,.15),iron,.035)
for dx in (-.19,.19):
    g.lathe((x-.33+dx,y,1.14),[(.13,0),(.13,.035)],rust,12)
pot(g,x-.50,y,1.18,.17)
g.finish("Upgrade_alcohol_stove")

# Workbench with tools, drawer, vice and hanging tool rack.
g=Mesh()
x,y=0,3.23
legs(g,x,y,1.65,.72,.82)
for i in range(4):
    g.box((x,y-.42+i*.28,.90),(1.88,.27,.15),wood if i%2 else edge,.025)
g.box((x,y-.44,.68),(1.25,.19,.22),wood2,.025)
g.box((x,y-.55,.68),(.25,.06,.055),iron,.015)
g.finish("Workbench",collider=True)

g=Mesh()
x,y=0,3.23
g.box((x-.65,y-.42,1.02),(.22,.22,.17),iron,.025)
g.beam((x-.18,y-.22,1.01),(x+.33,y+.13,1.01),.045,wood2)
g.box((x+.30,y+.13,1.04),(.22,.10,.10),iron,.018)
g.beam((x+.20,y-.30,1.01),(x+.65,y-.16,1.01),.035,tin)
g.finish("Upgrade_improvised_bench")

# Shelving with bottles and tins.
g=Mesh()
x,y=-3.57,-.50
for dx in (-.25,.25):
    for dy in (-.82,.82):
        g.box((x+dx,y+dy,.94),(.085,.085,1.88),wood2,.014)
for z in (.23,.76,1.28,1.83):
    g.box((x,y,z),(.70,1.84,.10),wood,.02)
for k,z in enumerate((.29,.82,1.34)):
    for i in range(5):
        yy=y-.65+i*.32
        if (i+k)%3==0: can(g,x+.06,yy,z,[red,blue,cream][k])
        else: bottle(g,x+.06,yy,z,[glass,blue,rust][k])
g.finish("Shelves",collider=True)

# Dining table and lamp.
g=Mesh()
x,y=.35,-.35
legs(g,x,y,1.2,.78,.76)
for i in range(4):
    g.box((x-.57+i*.38,y,.81),(.37,1.05,.14),wood if i%2 else edge,.025)
g.lathe((x-.32,y,.89),[(.17,0),(.17,.04),(.10,.08),(.08,.23)],iron,12)
g.lathe((x-.32,y,1.08),[(.11,0),(.15,.08),(.12,.28),(.08,.32)],amber,10)
g.lathe((x-.32,y,1.37),[(.17,0),(.14,.05),(.07,.10)],iron,10)
g.lathe((x+.33,y+.08,.89),[(.14,0),(.18,.06),(.18,.09)],cream,12)
g.finish("Table",collider=True)

def stool(name,x,y,c):
    g=Mesh()
    for dx in (-.16,.16):
        for dy in (-.16,.16):
            g.beam((x+dx*1.2,y+dy*1.2,.04),(x+dx,y+dy,.43),.075,c)
    g.lathe((x,y,.41),[(.27,0),(.27,.07),(.23,.10)],c,12)
    g.finish(name,collider=True)
stool("Stool_One",-.80,-.65,red)
stool("Stool_Two",1.45,-.65,blue)

g=Mesh()
g.lathe((3.25,.95,.03),[(.34,0),(.39,.08),(.41,.3),(.41,.85),(.36,1.03)],blue,14)
for h in (.17,.78):
    g.lathe((3.25,.95,h),[(.418,0),(.418,.055)],iron,14)
g.lathe((3.25,.95,1.06),[(.37,0),(.37,.06),(.12,.09)],blue,14)
g.finish("Water_Drum",collider=True)

# Structures appear only after their matching upgrades are built.
g=Mesh()
for z in (.38,1.16,1.94):
    g.box((-.25,-3.87,z),(1.55,.15,.18),wood,.025)
g.beam((-.94,-3.76,.26),(.46,-3.76,2.14),.14,wood2)
g.finish("Upgrade_barricade")

g=Mesh()
g.box((1.90,-3.55,.12),(1.05,.60,.18),wood2,.025)
for dx in (-.40,.40):
    g.beam((1.90+dx,-3.55,.2),(1.90+dx,-3.55,1.65),.08,wood)
g.lathe((1.90,-3.55,.22),[(.28,0),(.34,.08),(.34,.80),(.30,.87)],blue,12)
g.box((1.90,-3.55,1.56),(1.15,.76,.10),tin,.025)
g.finish("Upgrade_rain_collector")

g=Mesh()
g.lathe((3.25,.95,1.15),[(.12,0),(.18,.08),(.18,.39),(.09,.46)],cream,10)
g.lathe((3.25,.95,1.34),[(.185,0),(.185,.12)],cloth2,10)
g.finish("Upgrade_water_filter")

g=Mesh()
g.box((3.45,-1.25,.19),(.64,1.28,.33),wood,.035)
g.box((3.45,-1.25,.37),(.54,1.15,.05),mortar)
for j in range(5):
    y=-1.70+j*.23
    for dx in (-.13,.13):
        g.beam((3.45,y,.39),(3.45+dx,y,.70),.035,leaf)
        g.lathe((3.45+dx,y,.66),[(.035,0),(.10,.07),(.025,.14)],leaf2,6)
g.finish("Upgrade_herb_garden")

g=Mesh()
for x in (-2.7,-1.7):
    g.beam((x,-3.86,1.8),(x,-3.86,3.55),.10,wood2)
g.box((-2.2,-3.86,3.15),(1.18,.40,.15),wood,.025)
g.box((-2.2,-3.86,3.55),(1.22,.48,.10),tin,.025)
g.finish("Upgrade_lookout_post")

# Plastic chair and a few loose floor details.
g=Mesh()
x,y=2.47,-2.38
for dx in (-.25,.25):
    for dy in (-.22,.22):
        g.beam((x+dx*1.16,y+dy*1.16,.04),(x+dx,y+dy,.48),.075,cream)
g.box((x,y,.48),(.62,.59,.10),cream,.045)
for dx in (-.25,.25):
    g.beam((x+dx,y+.24,.48),(x+dx,y+.31,1.04),.075,cream)
for z in (.72,.87,1.02):
    g.box((x,y+.30,z),(.56,.07,.08),cream,.025)
g.finish("Plastic_Chair",collider=True)

# A woven floor mat and stored supplies soften the open floor.
g=Mesh()
g.box((.20,-.40,.045),(2.55,1.95,.035),cloth2,.025,math.radians(4))
for i in range(21):
    g.box((-.99+i*.12,-.40,.066),(.035,1.86,.008),wood if i%4 else cloth,.003,math.radians(4))
g.finish("Woven_Mat")

g=Mesh()
x,y=-3.05,-2.75
g.lathe((x,y,.04),[(.22,0),(.30,.10),(.34,.40),(.36,.43)],rust,12)
g.lathe((x,y,.46),[(.30,0),(.30,.015)],mortar,12)
# Broad, folded leaves with a raised midrib.
for i in range(7):
    a=2*math.pi*i/7
    dx,dy=math.cos(a),math.sin(a)
    h=.72+(i%3)*.19
    g.beam((x,y,.46),(x+dx*.25,y+dy*.25,.46+h*.65),.035,leaf)
    verts=[]
    for t,w in ((0,.02),(.32,.19),(.70,.15),(1,.005)):
        cx=x+dx*(.14+t*.57); cy=y+dy*(.14+t*.57)
        cz=.46+h*.5+math.sin(t*math.pi*.73)*h*.55
        verts += [(cx-dy*w,cy+dx*w,cz-.055),(cx,cy,cz),(cx+dy*w,cy-dx*w,cz-.055)]
    faces=[]
    for j in range(3):
        k=j*3
        faces += [(k,k+3,k+4,k+1),(k+1,k+4,k+5,k+2)]
    g.add(verts,faces,leaf if i%2 else leaf2)
g.finish("Potted_Plant",collider=True)

g=Mesh()
x,y=3.42,-3.32
g.box((x,y,.29),(.70,.72,.52),wood2,.025)
for i in range(4):
    g.box((x-.27+i*.18,y,.57),(.17,.74,.08),wood,.012)
for z in (.14,.45):
    g.box((x,y-.37,z),(.72,.05,.10),edge,.012)
    g.box((x+.37,y,z),(.05,.72,.10),edge,.012)
g.beam((x-.29,y-.40,.12),(x+.29,y-.40,.47),.065,wood)
g.finish("Supply_Crate",collider=True)

g=Mesh()
# Hanging woven baskets and wall-mounted hooks near the cooking corner.
for x in (2.25,3.15):
    g.lathe((x,3.87,1.68),[(.16,0),(.24,.24),(.25,.28)],cloth2,10)
    g.beam((x-.20,3.87,1.94),(x,3.87,2.18),.027,wood2)
    g.beam((x,3.87,2.18),(x+.20,3.87,1.94),.027,wood2)
for i in range(8):
    g.box((rng.uniform(-3.5,-2.2),rng.uniform(1.25,1.6),.055),
          (rng.uniform(.07,.15),.06,.035),rng.choice(blocks),.01,rng.random()*3)
g.finish("Household_Details")

g=Mesh()
for i in range(23):
    x=rng.uniform(-2.15,-1.0); y=rng.uniform(-3.55,-3.05)
    g.box((x,y,.06+rng.uniform(0,.07)),(rng.uniform(.08,.23),rng.uniform(.06,.17),
          rng.uniform(.05,.12)),rng.choice(blocks),.012,rng.uniform(-2,2))
g.beam((-2.25,-3.25,.09),(-1.45,-2.95,.10),.075,wood2)
g.finish("Fallen_Masonry")

bpy.ops.object.select_all(action="DESELECT")
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out,"shelter.blend"))
bpy.ops.export_scene.gltf(filepath=os.path.join(out,"shelter.glb"),
    export_format="GLB",export_yup=True,export_extras=True)
