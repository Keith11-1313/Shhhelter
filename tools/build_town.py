"""Build the selectable Philippine town map and its five cutaway interiors."""
import bpy, math, os, random, sys
out=sys.argv[sys.argv.index("--")+1]
os.makedirs(out,exist_ok=True)
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
bpy.context.preferences.filepaths.save_version=0
from scene_geometry import *
rng=random.Random(706)
soil=mat("Earth",(.19,.16,.10))
rock=mat("Cliff rock",(.22,.24,.22))
grass=mat("Dry tropical grass",(.25,.32,.12))
road=mat("Worn asphalt",(.17,.21,.20))
puddle=mat("Standing water",(.13,.28,.28))
paint=mat("Faded turquoise paint",(.13,.32,.30))
ochre=mat("Faded ochre paint",(.49,.32,.13))

def save(name):
    bpy.ops.object.select_all(action="DESELECT")
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out,name+".blend"))
    bpy.ops.export_scene.gltf(filepath=os.path.join(out,name+".glb"),
        export_format="GLB",export_yup=True,export_extras=True)

def banana(g,x,y,z,scale=1):
    g.lathe((x,y,z),[(.12*scale,0),(.16*scale,.2*scale),(.10*scale,1.5*scale)],wood2,7)
    for i in range(6):
        a=i*math.tau/6+.2; dx,dy=math.cos(a),math.sin(a)
        h=(1.45+(i%3)*.18)*scale
        g.beam((x,y,z+h*.65),(x+dx*.32*scale,y+dy*.32*scale,z+h),.045*scale,leaf)
        verts=[]
        for t,w in ((0,.02),(.32,.26),(.72,.22),(1,.005)):
            cx=x+dx*(.25+t*1.05)*scale;cy=y+dy*(.25+t*1.05)*scale
            cz=z+h+math.sin(t*math.pi)*.28*scale-t*.22*scale
            verts += [(cx-dy*w*scale,cy+dx*w*scale,cz-.08*scale),(cx,cy,cz),
                      (cx+dy*w*scale,cy-dx*w*scale,cz-.08*scale)]
        f=[]
        for j in range(3):
            k=j*3;f += [(k,k+3,k+4,k+1),(k+1,k+4,k+5,k+2)]
        g.add(verts,f,leaf if i%2 else leaf2)

def roof(g,x,y,z,w,d):
    # Separate corrugated sheets leave a few gaps along the eaves.
    for j in range(8):
        if j==5: continue
        x0=x-w/2+j*w/8
        for side in (-1,1):
            verts=[]
            for yy in (0,side*d/2):
                for k in range(9):
                    xx=x0+k*w/8/8
                    zz=z+.95*(1-abs(yy)/(d/2))+(.035 if k%2 else 0)
                    verts.append((xx,y+yy,zz))
            g.add(verts,[(k,k+1,k+10,k+9) for k in range(8)],rust if j in (2,6) else tin)
    g.beam((x-w/2,y,z+.96),(x+w/2,y,z+.96),.09,rust)
    for xx in (x-w/2+.2,x,x+w/2-.2):
        for side in (-1,1):
            g.beam((xx,y,z+.88),(xx,y+side*d/2,z-.04),.10,wood2)

def chair(g,x,y,z=0,c=red):
    for dx in (-.22,.22):
        for dy in (-.20,.20):
            g.beam((x+dx*1.1,y+dy*1.1,z),(x+dx,y+dy,z+.45),.065,c)
    g.box((x,y,z+.45),(.55,.52,.10),c,.025)
    for dx in (-.22,.22):g.beam((x+dx,y+.20,z+.45),(x+dx,y+.25,z+.95),.065,c)
    for h in (.65,.81,.94):g.box((x,y+.24,z+h),(.48,.055,.075),c)

def shelf(g,x,y,z,stock=True):
    for dx in (-.65,.65):
        for dy in (-.20,.20):g.box((x+dx,y+dy,z+.85),(.07,.07,1.7),wood2)
    for h in (.18,.67,1.16,1.65):
        g.box((x,y,z+h),(1.43,.50,.08),wood,.015)
    if stock:
        for h in (.23,.72,1.21):
            for j in range(5):
                g.lathe((x-.50+j*.25,y,z+h),[(.075,0),(.075,.18),(.045,.22)], [cream,blue,red,glass][j%4],7)

def table(g,x,y,z=0):
    for dx in (-.55,.55):
        for dy in (-.34,.34):g.box((x+dx,y+dy,z+.38),(.09,.09,.76),wood2)
    for i in range(4):g.box((x-.45+i*.30,y,z+.79),(.29,.87,.12),wood,.018)

def lettering(g,text,x,y,z,size,material):
    curve=bpy.data.curves.new("Sign letters","FONT")
    curve.body=text;curve.align_x="CENTER";curve.size=size
    obj=bpy.data.objects.new("Temporary lettering",curve);bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.update()
    evaluated=obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
    mesh=evaluated.to_mesh()
    g.add([(x+v.co.x,y-v.co.z,z+v.co.y) for v in mesh.vertices],
          [tuple(p.vertices) for p in mesh.polygons],material)
    evaluated.to_mesh_clear()
    bpy.data.objects.remove(obj,do_unlink=True);bpy.data.curves.remove(curve)

def hip_roof(g,x,y,z,w,d):
    a,b=w/2,d/2
    verts=[(x-a,y-b,z),(x+a,y-b,z),(x+a,y+b,z),(x-a,y+b,z),
           (x-a*.55,y,z+.85),(x+a*.55,y,z+.85)]
    g.add(verts,[(0,1,5,4),(1,2,5),(2,3,4,5),(3,0,4)],tin)
    for i in range(9):
        xx=x-a+i*w/8
        end=x+(xx-x)*.55
        for s in (-1,1):g.beam((xx,y+s*b,z+.025),(end,y,z+.88),.035,rust if i in (2,6) else tin)
    g.beam(verts[4],verts[5],.09,rust)

def building(name,x,y,w,d,color,kind):
    g=Mesh()
    if kind=="tent":
        g.box((x,y,.23),(w+.3,d+.3,.20),wood2,.035)
        z=.35
        verts=[(x-w/2,y-d/2,z),(x+w/2,y-d/2,z),(x,y-d/2,z+2.7),
               (x-w/2,y+d/2,z),(x+w/2,y+d/2,z),(x,y+d/2,z+2.7)]
        g.add(verts,[(0,2,5,3),(2,1,4,5),(3,5,4)],color)
        g.beam((x,y-d/2,z+2.7),(x,y+d/2,z+2.7),.10,wood2)
        for xx in (x-w/2,x+w/2):
            g.beam((xx,y-d/2,z),(x,y-d/2,z+2.7),.09,wood2)
        g.finish("Place_"+name)
        return
    if kind=="tower":
        g.box((x,y,.22),(w,d,.30),cap,.04)
        for dx in (-w*.32,w*.32):
            for dy in (-d*.32,d*.32):
                g.beam((x+dx,y+dy,.38),(x+dx*.7,y+dy*.7,3.3),.17,iron)
        for dy in (-d*.32,d*.32):
            g.beam((x-w*.32,y+dy,.5),(x+w*.22,y+dy*.7,3.1),.09,rust)
            g.beam((x+w*.32,y+dy,.5),(x-w*.22,y+dy*.7,3.1),.09,rust)
        g.lathe((x,y,3.2),[(w*.38,0),(w*.42,.18),(w*.42,1.35),(w*.35,1.55)],blue,14)
        for h in (3.4,4.3):g.lathe((x,y,h),[(w*.425,0),(w*.425,.075)],iron,14)
        g.finish("Place_"+name)
        return
    g.box((x,y,.23),(w+.65,d+.65,.38),mortar,.06)
    g.box((x,y,.43),(w+.35,d+.35,.12),cap,.025)
    h=2.65;z=.48
    g.box((x,y+d/2-.12,z+h/2),(w,.24,h),color,.03)
    for xx in (x-w/2+.12,x+w/2-.12):
        g.box((xx,y,z+h/2),(.24,d,h),color,.03)
    front=y-d/2
    # Door opening and a broad shop or clinic window.
    g.box((x-w*.30,front,z+.47),(w*.39,.23,.94),color,.02)
    g.box((x-w*.30,front,z+2.35),(w*.39,.23,.60),color,.02)
    g.box((x+w*.39,front,z+h/2),(w*.22,.23,h),color,.025)
    g.box((x+w*.04,front,z+2.43),(w*.31,.23,.44),color,.02)
    for xx in (x-w*.49,x-w*.10,x+w*.21,x+w*.49):
        g.box((xx,front-.02,z+1.3),(.12,.32,2.6),wood2,.018)
    for j in range(3):
        g.box((x-w*.30,front-.15,z+1.16+j*.28),(w*.35,.075,.13),wood)
    for xx in (x-w/2+.10,x+w/2-.10):
        g.box((xx,front-.40,z+1.28),(.13,.13,2.55),wood2)
    g.box((x,front-.13,z+2.75),(w+.18,.30,.19),wood)
    if kind=="clinic":
        g.box((x,y,z+h+.10),(w+.45,d+.45,.22),cap,.035)
        for yy in (y-d/2,y+d/2):
            g.box((x,yy,z+h+.32),(w+.3,.16,.35),color,.025)
        for xx in (x-w/2,x+w/2):
            g.box((xx,y,z+h+.32),(.16,d,.35),color,.025)
        g.box((x+w*.25,y+.5,z+h+.44),(.8,.8,.5),tin,.04)
        g.box((x,front-.35,z+2.63),(w+.35,.95,.12),paint,.025)
    elif kind=="shop":
        hip_roof(g,x,y,z+h,w+.7,d+.85)
    elif kind=="chapel":
        # A front-facing gable and a small concrete bell tower.
        a,b=(w+.6)/2,(d+.8)/2
        verts=[(x-a,y-b,z+h),(x+a,y-b,z+h),(x+a,y+b,z+h),(x-a,y+b,z+h),
               (x,y-b,z+h+1.25),(x,y+b,z+h+1.25)]
        g.add(verts,[(0,4,5,3),(4,1,2,5)],tin)
        g.add(verts,[(0,1,4),(3,5,2)],plaster)
        for j in range(9):
            yy=y-b+j*(2*b)/8
            for s in (-1,1):g.beam((x+s*a,yy,z+h+.02),(x,yy,z+h+1.27),.04,rust if j%4==0 else tin)
        tx=x-w*.38;ty=front-.28
        g.box((tx,ty,z+1.9),(.85,.85,3.8),color,.04)
        for dx in (-.34,.34):
            for dy in (-.34,.34):g.box((tx+dx,ty+dy,z+4.15),(.16,.16,.75),cap)
        g.lathe((tx,ty,z+3.9),[(.17,0),(.20,.07),(.10,.29)],ochre,10)
        g.box((tx,ty,z+4.58),(1.05,1.05,.16),cap,.035)
        g.box((tx,ty,z+4.93),(.12,.12,.58),cap)
        g.box((tx,ty,z+5.05),(.45,.12,.12),cap)
    else:
        roof(g,x,y,z+h,w+.7,d+.85)
    if kind=="store":
        g.box((x-w*.29,front-.24,z+.93),(w*.42,.42,.12),edge)
        for j in range(6):
            g.lathe((x-w*.45+j*w*.055,front-.22,z+1),[(.06,0),(.06,.20)], [red,blue,cream][j%3],7)
        chair(g,x+w*.35,front-.55,.48,blue)
        # A patched, striped awning and a hanging goods rack.
        for j in range(9):
            xx=x-w/2+(j+.5)*w/9
            g.box((xx,front-.46,z+2.55),(w/9-.01,.94,.075),paint if j%3 else rust)
        g.box((x-w*.30,front-.40,z+.59),(w*.39,.34,.14),wood2,.02)
    elif kind=="clinic":
        if name=="hospital_wing":
            g.box((x,front-.18,z+2.43),(.72,.09,.33),cream)
            g.box((x,front-.24,z+2.43),(.11,.05,.26),red)
            g.box((x,front-.24,z+2.43),(.33,.05,.09),red)
        else:
            for i in range(5):
                g.box((x-w*.45+i*w*.075,front-.17,z+1.55),(w*.065,.08,.90),tin)
        for xx in (x-w*.37,x+w*.35):
            g.box((xx,front-.20,z+.68),(.42,.08,.70),paint,.025)
        g.box((x-w*.28,front-.35,z+.63),(w*.37,.47,.12),wood,.02)
    elif kind=="shop":
        g.box((x-w*.30,front-.19,z+1.56),(w*.33,.08,.85),glass,.025)
        for j in range(4):
            g.lathe((x-w*.44+j*w*.09,front-.27,z+1.16),[(.07,0),(.07,.20),(.04,.26)],cream,7)
        g.box((x,front-.32,z+2.65),(w+.2,.62,.10),paint,.02)
    elif kind=="home":
        # A raised wooden veranda and three broad steps.
        g.box((x,front-.42,z-.02),(w*.95,.85,.18),wood2,.025)
        for i in range(3):
            g.box((x+w*.12,front-.90-i*.22,.32-i*.08),(1.25,.30,.14),wood,.018)
        for xx in (x-w*.45,x-w*.25):
            g.box((xx,front-.74,z+.47),(.09,.09,.90),wood2)
        g.box((x-w*.35,front-.74,z+.90),(w*.24,.09,.10),wood)
    elif kind=="chapel":
        # Radial concrete trim around the entrance.
        cx=x+w*.04
        for i in range(10):
            a=i*math.pi/10;b=(i+1)*math.pi/10
            v=[(cx+r*math.cos(t),yy,z+1.72+r*math.sin(t))
               for yy in (front-.23,front-.08) for r,t in [(w*.13,a),(w*.13,b),(w*.16,b),(w*.16,a)]]
            g.add(v,[(0,1,2,3),(7,6,5,4),(0,4,5,1),(1,5,6,2),(2,6,7,3)],cap)
        g.box((cx,front-.14,z+.84),(w*.25,.08,1.65),wood2,.025)
    sign_text={"store":"SARI-SARI","clinic":"CLINIC","shop":"BOTIKA","chapel":"CHAPEL"}.get(kind)
    sign_text={"warehouse":"WAREHOUSE","factory_floor":"FACTORY","parking_garage":"PARKING",
        "fuel_depot":"DEPOT","police_station":"STATION","supply_depot":"SUPPLIES"}.get(name,sign_text)
    if sign_text:
        g.box((x,front-.19,z+2.33),(w*.65,.10,.43),wood2,.025)
        lettering(g,sign_text,x,front-.25,z+2.19,.32,cream)
    g.finish("Place_"+name)

g=Mesh()
outline=[(-12,-9),(-10,-11),(10,-11),(13,-8),(13,8),(10,11),(-10,11),(-13,8),(-13,-7)]
g.prism(outline,-1.7,-.22,rock)
g.prism(outline,-.22,0,soil)
g.prism([(x*.995,y*.995) for x,y in outline],0,.12,grass)
drygrass=mat("Dry grass patches",(.32,.34,.15))
darkgrass=mat("Damp grass patches",(.19,.27,.10))
for i in range(80):
    x=rng.uniform(-11.5,11.5);y=rng.uniform(-9.5,9.5)
    if abs(y+2.1)<1.7:continue
    r=rng.uniform(.18,.65)
    poly=[(x+math.cos(a)*r*rng.uniform(.8,1.3),y+math.sin(a)*r*.62)
          for a in [j*math.tau/7 for j in range(7)]]
    g.prism(poly,.121,.125,rng.choice([drygrass,darkgrass]))
# Faceted rock along the exposed island edge.
for a,b in zip(outline,outline[1:]+outline[:1]):
    length=math.hypot(b[0]-a[0],b[1]-a[1])
    for j in range(max(1,int(length/.7))):
        t=(j+.5)/max(1,int(length/.7))
        x=a[0]+(b[0]-a[0])*t;y=a[1]+(b[1]-a[1])*t
        g.lathe((x,y,-1.55),[(.28,0),(.42,.30),(.31,.78),(.18,1.10)],rng.choice([rock,blocks[2]]),6)
        g.lathe((x*.988,y*.988,-.06),[(.21,0),(.26,.12),(.12,.21)],rng.choice([grass,darkgrass]),6)
# A winding road, gutters, broken paving and standing water.
roadline=[(-12,-2.8),(-7,-2.3),(-2,-1.9),(3,-2.6),(8,-1.9),(12,-.5)]
for i in range(len(roadline)-1):
    x,y=roadline[i];xx,yy=roadline[i+1]
    g.prism([(x,y-1.15),(xx,yy-1.15),(xx,yy+1.15),(x,y+1.15)],.12,.16,road)
    for k in range(5):
        t=(k+.5)/5;cx=x+(xx-x)*t;cy=y+(yy-y)*t
        for dy in (-1.35,1.35):
            g.box((cx,cy+dy,.19),(.78,.30,.13),cap,.02)
for x,y in [(-10,-1.9),(-4,-2.8),(2,-1.8),(8,-2.3)]:
    g.prism([(x-.7,y),(x-.3,y-.22),(x+.7,y-.12),(x+.5,y+.17),(x-.5,y+.20)],.165,.172,puddle)
places=[("convenience_store",-8,5.1,4.5,3.5,paint,"store"),
        ("hospital_wing",0,6.0,5.1,3.5,blocks[1],"clinic"),
        ("pharmacy",8,5.1,4.3,3.3,ochre,"shop"),
        ("residential",-7,-6.2,4.6,3.5,plaster,"home"),
        ("church",6.2,-6.5,5.0,3.7,blocks[1],"chapel")]
for _,x,y,w,d,_,_ in places:
    g.box((x,y-d/2-.85,.17),(w*.72,1.10,.10),tiles[1],.03)
    for j in range(3):
        yy=y-d/2-1.65-j*.48
        if yy>-.5 or yy< -4:
            g.box((x+(.08 if j%2 else -.08),yy,.16),(.85,.39,.075),cap,.025)
for x,y in [(-11,7),(-11,3),(-4,8.8),(4,9),(11,7.5),(11,3.2),
            (-11,-7.5),(-3,-8.8),(2,-9),(11,-8),(11,-4.5)]:
    banana(g,x,y,.14,rng.uniform(.70,1.02))
for x,y in [(-11,-4.7),(-9.8,1.2),(-5.2,2),(3.8,2),(9.9,1.5),(-4.2,-7.4),(3,-7.8),(10,-6.2)]:
    for j in range(4):
        xx=x+rng.uniform(-.38,.38);yy=y+rng.uniform(-.38,.38)
        g.lathe((xx,yy,.14),[(.12,0),(.25,.18),(.18,.38),(.04,.48)],rng.choice([leaf,leaf2,darkgrass]),6)
    for j in range(6):
        xx=x+rng.uniform(-.5,.5);yy=y+rng.uniform(-.5,.5)
        g.beam((xx,yy,.14),(xx+rng.uniform(-.12,.12),yy,.36),.025,leaf)
for i in range(100):
    x=rng.uniform(-11,11);y=rng.uniform(-9,9)
    if abs(y+2.1)<1.6:continue
    g.box((x,y,.15),(rng.uniform(.06,.22),rng.uniform(.06,.18),rng.uniform(.04,.12)),
          rng.choice([rock,blocks[0],soil]),0,rng.random()*3)
for x,y in [(-10.7,0),(-3.8,.3),(4,.5),(11,1.3)]:
    g.beam((x,y,.15),(x,y,3.9),.14,wood2)
    g.beam((x-.50,y,3.65),(x+.50,y,3.65),.09,wood)
for a,b in zip([(-10.7,0),(-3.8,.3),(4,.5)],[(-3.8,.3),(4,.5),(11,1.3)]):
    mid=((a[0]+b[0])/2,(a[1]+b[1])/2,3.35)
    g.beam((*a,3.72),mid,.025,iron);g.beam(mid,(*b,3.72),.025,iron)
g.finish("Town_Ground")
for args in places:building(*args)
save("town-map")

def region_map(name,places,ground,planting):
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    g=Mesh()
    g.prism(outline,-1.35,-.15,rock)
    g.prism(outline,-.15,.12,ground)
    for a,b in zip(outline,outline[1:]+outline[:1]):
        count=max(1,int(math.hypot(a[0]-b[0],a[1]-b[1])/.9))
        for j in range(count):
            t=(j+.5)/count;x=a[0]+(b[0]-a[0])*t;y=a[1]+(b[1]-a[1])*t
            g.lathe((x,y,-1.25),[(.29,0),(.43,.3),(.28,.85)],rock,6)
    g.box((0,-1.8,.14),(23,2.3,.055),road,.025)
    for x in range(-11,12):
        for y in (-3.05,-.55):
            g.box((x,y,.19),(.82,.25,.12),cap,.015)
    for _,x,y,w,d,_,_ in places:
        g.box((x,y-d/2-.65,.17),(w*.70,.95,.10),tiles[1],.025)
    if planting:
        for x,y in [(-11,7),(-11,1),(-4,8.5),(4,9),(11,7),(11,1),(-11,-7),(-3,-8),(2,-9),(11,-7)]:
            banana(g,x,y,.14,rng.uniform(.75,1.05))
    else:
        for x,y in [(-11,6),(-5,8),(4,9),(11,6),(-11,-7),(-2,-8),(10,-8)]:
            g.box((x,y,.35),(.7,.7,.45),wood2,.025)
            g.box((x,y,.60),(.73,.73,.10),wood)
    for i in range(85):
        x=rng.uniform(-11,11);y=rng.uniform(-9,9)
        if abs(y+1.8)<1.4:continue
        g.box((x,y,.16),(rng.uniform(.08,.25),rng.uniform(.07,.20),.08),
              rng.choice([rock,blocks[0],soil]),0,rng.random()*3)
    g.finish("Region_Ground")
    for args in places:building(*args)
    save(name+"-map")

regional=[
    ("industrial",[
        ("warehouse",-7,5.5,6,4,blocks[2],"clinic"),
        ("factory_floor",5.5,5.5,6,4.5,ochre,"clinic"),
        ("parking_garage",-6,-6.4,5,3.6,blocks[1],"shop"),
        ("fuel_depot",6,-6.2,4.7,3.5,rust,"shop")],road,False),
    ("rural",[
        ("farmhouse",-7,5.4,4.8,3.8,plaster,"home"),
        ("barn",1,6,5.2,4.0,red,"home"),
        ("roadside_store",7.5,-6,4.5,3.5,paint,"store"),
        ("water_tower",-6.5,-6.5,3.6,3.6,blue,"tower")],grass,True),
    ("checkpoint",[
        ("police_station",-7,5.5,5.3,3.8,blocks[1],"clinic"),
        ("army_tent",1,5.7,4.7,3.7,ochre,"tent"),
        ("supply_depot",6.5,-6.1,5.4,3.8,paint,"shop")],soil,False)]
for region,buildings,ground,planting in regional:region_map(region,buildings,ground,planting)

def room(name,kind):
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    g=Mesh()
    g.box((0,0,-.20),(7.6,7.6,.38),mortar,.05)
    for i in range(12):
        for j in range(12):
            x=-3.6+(i+.5)*.6;y=-3.6+(j+.5)*.6
            g.box((x,y,.005),(.589,.589,.05),rng.choice(tiles))
    g.finish("Floor")
    for side in ("north","south","east","west"):
        g=Mesh();horizontal=side in ("north","south")
        sign=1 if side in ("north","east") else -1
        def wallbox(u,z,w,h,mat,depth=.23,offset=0):
            p=(u,sign*3.7+offset,z) if horizontal else (sign*3.7+offset,u,z)
            sz=(w,depth,h) if horizontal else (depth,w,h)
            g.box(p,sz,mat,.012)
        if name=="army_tent":
            wallbox(0,.48,7.2,.90,ochre,.08)
            wallbox(0,2.45,7.2,.55,ochre,.08)
            for u in (-3.5,-1.8,0,1.8,3.5):
                wallbox(u,1.48,.07,2.9,wood2,.12)
            g.finish("Wall_"+side.title(),side)
            continue
        for row in range(8):
            for col in range(9):
                u=-3.2+col*.8
                if row in (3,4,5) and col in (2,3):continue
                if row==7 and col in (1,6) and side in ("east","south"):continue
                wallbox(u,row*.36+.18,.79,.35,rng.choice(blocks))
        wallbox(0,2.91,7.2,.12,cap,.32)
        for u in (-2,-.4):
            wallbox(u,1.65,.10,1.2,wood2,.30)
        for h in (1.24,1.62,2.0):
            wallbox(-1.2,h,1.55,.12,wood,.08,-sign*.15)
        if side in ("north","west"):wallbox(0,2.73,7.1,.12,wood2,.31,-sign*.05)
        if side=="north":
            # Exposed rafters and a torn strip of yero above the cutaway.
            for x in (-3,-1.5,0,1.5,3):
                g.beam((x,3.7,2.90),(x,3.08,3.02),.09,wood2)
            for j in range(5):
                x0=-3.5+j*1.4
                if j==3:continue
                verts=[(x0+k*1.4/12,y,3.04+(.03 if k%2 else 0))
                       for y in (3.08,3.86) for k in range(13)]
                g.add(verts,[(k,k+1,k+14,k+13) for k in range(12)],rust if j==1 else tin)
        g.finish("Wall_"+side.title(),side)
    g=Mesh()
    if kind=="store":
        for x in (-2.4,-.8,.8,2.4):shelf(g,x,3.05,.04)
        table(g,-1.5,.6,.04);chair(g,1.1,.4,.04,blue)
        g.lathe((2.6,-2.5,.04),[(.35,0),(.4,.2),(.4,1),(.34,1.05)],blue,12)
        g.box((-.1,3.40,2.38),(2.5,.12,.46),wood2,.025)
        lettering(g,"SARI-SARI",-.1,3.32,2.23,.34,cream)
        for i in range(12):
            x=-3+i*.21
            g.box((x,3.40,2.08),(.15,.055,.23),[red,blue,ochre,cream][i%4])
    elif kind=="clinic":
        for x in (-2.3,1.6):
            g.box((x,1.9,.38),(1.32,2.25,.55),iron,.07)
            g.box((x,1.9,.70),(1.22,2.12,.18),cream,.06)
            g.box((x,2.6,.85),(.96,.42,.18),cloth,.06)
        table(g,.2,-1.2,.04);shelf(g,-2.8,-1.3,.04)
        g.box((2.9,-2,.32),(.62,.62,.56),paint,.05)
        for y in (.5,2.8):
            g.beam((-.55,y,.05),(-.55,y,2.1),.055,iron)
        g.box((-.55,1.65,1.30),(.045,2.3,1.5),cloth,.018)
        g.box((0,3.46,2.30),(1.1,.09,.46),cream)
        g.box((0,3.39,2.30),(.10,.05,.35),red)
        g.box((0,3.39,2.30),(.35,.05,.10),red)
    elif kind=="pharmacy":
        for x in (-2.3,0,2.3):shelf(g,x,3.05,.04)
        table(g,0,.2,.04)
        for x in (-.3,.1,.45):g.lathe((x,.2,.90),[(.09,0),(.09,.25)],cream,8)
        chair(g,-1.4,-1.1,.04,red)
        g.box((0,3.43,2.38),(1.9,.10,.43),paint,.025)
        lettering(g,"BOTIKA",0,3.36,2.22,.32,cream)
    elif kind=="home":
        g.box((-2.3,1.7,.30),(1.45,2.20,.50),wood2,.04)
        g.box((-2.3,1.7,.60),(1.35,2.05,.16),cloth,.06)
        g.box((-2.3,2.4,.75),(1.0,.42,.16),cream,.06)
        table(g,.5,.0,.04);chair(g,-.7,-.7,.04,red);chair(g,1.6,-.7,.04,blue)
        shelf(g,2.9,2.5,.04)
        g.box((.5,0,.055),(2.5,1.8,.03),cloth2,.025)
        for i in range(14):g.box((-.68+i*.18,0,.075),(.035,1.70,.01),wood)
    elif kind=="chapel":
        for y in (-1.6,-.25,1.1):
            for x in (-1.9,1.9):
                g.box((x,y,.48),(2,.40,.18),wood,.025)
                for dx in (-.75,.75):g.box((x+dx,y,.24),(.12,.34,.45),wood2)
                g.box((x,y+.18,.76),(2,.10,.48),wood,.025)
        g.box((0,2.8,.25),(2.5,1.0,.42),cap,.06)
        table(g,0,2.8,.45)
        # Rounded sanctuary arch, made of separate concrete segments.
        for x in (-1.15,1.15):g.box((x,3.40,1.13),(.25,.30,2.2),cap,.025)
        for i in range(12):
            a=i*math.pi/12;b=(i+1)*math.pi/12
            v=[(r*math.cos(t),y,2.18+r*math.sin(t))
               for y in (3.25,3.55) for r,t in [(1.05,a),(1.05,b),(1.30,b),(1.30,a)]]
            g.add(v,[(0,1,2,3),(7,6,5,4),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)],cap)
        g.box((0,3.39,2.48),(.12,.12,.67),wood2)
        g.box((0,3.39,2.60),(.46,.12,.12),wood2)
    elif name=="parking_garage":
        for x in (-2.8,2.8):
            for y in (-2.7,2.7):g.box((x,y,1.3),(.28,.28,2.5),cap,.025)
        for x in (-1.8,1.8):
            for dx in (-.70,.70):g.box((x+dx,0,.045),(.065,3.4,.012),ochre)
        g.box((0,2.6,.18),(3,.5,.28),cap,.025)
    elif name=="fuel_depot":
        for x in (-2.4,-1.1,.2,1.5):
            g.lathe((x,2.5,.04),[(.34,0),(.39,.12),(.39,.90),(.34,1.04)],rust,12)
            for h in (.22,.78):g.lathe((x,2.5,h),[(.395,0),(.395,.055)],iron,12)
        table(g,1,-1,.04)
    elif name=="water_tower":
        g.lathe((0,1,.04),[(1.15,0),(1.15,.18),(1.05,.25),(1.05,1.7),(.9,1.9)],blue,16)
        for h in (.4,1.5):g.lathe((0,1,h),[(1.07,0),(1.07,.10)],iron,16)
        shelf(g,-2.8,-1,.04,False)
    elif name=="police_station":
        for x in (-2,1.7):
            table(g,x,1.8,.04);chair(g,x,.8,.04,blue)
        shelf(g,-2.7,-1.8,.04,False)
        g.box((1.8,-2.5,.45),(2,.55,.80),wood2,.03)
    elif name=="army_tent":
        for x in (-2.2,1.9):
            g.box((x,1.6,.26),(1.25,2.4,.42),wood2,.035)
            g.box((x,1.6,.50),(1.18,2.25,.12),cloth,.04)
        table(g,0,-1,.04)
    elif name=="barn":
        for x in (-2.3,-1.1,.1,1.3):
            g.box((x,2.5,.42),(1.05,.85,.75),cloth2,.05)
            g.box((x,2.5,.80),(.06,.87,.035),wood2)
        shelf(g,-2.8,-1.4,.04,False)
    elif kind=="storage":
        for x in (-2.2,0,2.2):shelf(g,x,3.05,.04,False)
        for x,y in [(-2,-1),(0,-1),(2,0)]:
            g.box((x,y,.42),(1.05,.95,.78),wood2,.04)
            for h in (.18,.55):g.box((x,y-.49,h),(1.1,.06,.12),wood)
        table(g,0,1.2,.04)
    elif kind=="workshop":
        for x in (-2.2,1.8):
            table(g,x,2.6,.04)
            g.box((x,2.6,1.12),(.75,.60,.45),iron,.04)
        shelf(g,-2.9,-.7,.04,False)
        for x in (0,1.1):g.lathe((x,-2,.04),[(.34,0),(.38,.1),(.38,1),(.33,1.05)],rust,12)
    elif kind=="farm":
        g.box((-2.1,1.9,.25),(1.55,2.15,.4),wood2,.035)
        g.box((-2.1,1.9,.50),(1.45,2.0,.14),cloth2,.04)
        table(g,.8,0,.04);chair(g,.1,-.9,.04,blue)
        shelf(g,2.6,2.8,.04,False)
        for x in (-2.4,-1.5):g.lathe((x,-2,.04),[(.25,0),(.30,.55),(.25,.63)],rust,10)
    for i in range(18):
        x=rng.uniform(-3.3,-2.2);y=rng.uniform(-3.25,-2.8)
        g.box((x,y,.06+rng.uniform(0,.05)),(rng.uniform(.05,.16),.09,.055),
              rng.choice(blocks),0,rng.random()*3)
    g.finish("Furnishings",collider=True)
    save("room-"+name)

for name,kind in [("convenience_store","store"),("hospital_wing","clinic"),
                  ("pharmacy","pharmacy"),("residential","home"),("church","chapel"),
                  ("warehouse","storage"),("factory_floor","workshop"),("parking_garage","storage"),
                  ("fuel_depot","workshop"),("farmhouse","farm"),("barn","storage"),
                  ("roadside_store","store"),("water_tower","storage"),("police_station","clinic"),
                  ("army_tent","farm"),("supply_depot","storage")]:
    room(name,kind)
