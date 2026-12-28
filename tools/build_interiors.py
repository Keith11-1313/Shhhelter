"""Build cutaway ruins with curved walls and exposed rooms in Blender."""
import bpy, math, random, os, sys
from mathutils import Vector, Matrix

out=sys.argv[sys.argv.index('--')+1]
os.makedirs(out,exist_ok=True)
bpy.context.preferences.filepaths.save_version=0
palette={
 'soil':(.18,.14,.09),'slab':(.29,.27,.22),'plaster':(.54,.48,.34),
 'cement':(.37,.36,.30),'brick':(.38,.16,.09),'steel':(.13,.19,.18),
 'wood':(.30,.18,.085),'tile':(.26,.37,.33),'shade':(.075,.09,.078),
 'leaf':(.22,.32,.10),'dry':(.47,.36,.16),'paint':(.52,.28,.13),
 'linen':(.49,.45,.32),'teal':(.12,.31,.30)}

def mesh(name,verts,faces,mat):
 m=bpy.data.meshes.new(name);m.from_pydata(verts,[],faces);m.update()
 o=bpy.data.objects.new(name,m);bpy.context.collection.objects.link(o);o.data.materials.append(mats[mat]);return o

def prism(name,poly,bottom,top,mat):
 n=len(poly);v=[(x,y,z) for z in (bottom,top) for x,y in poly]
 f=[tuple(range(n-1,-1,-1)),tuple(range(n,2*n))]
 f += [(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
 return mesh(name,v,f,mat)

def rounded(name,x,y,z,w,d,h,r,mat,angle=0):
 r=min(r,w/2-.001,d/2-.001);p=[]
 for cx,cy,start in [(w/2-r,d/2-r,0),(-w/2+r,d/2-r,90),(-w/2+r,-d/2+r,180),(w/2-r,-d/2+r,270)]:
  for j in range(4):
   a=math.radians(start+j*30);u=cx+r*math.cos(a);v=cy+r*math.sin(a)
   p.append((x+u*math.cos(angle)-v*math.sin(angle),y+u*math.sin(angle)+v*math.cos(angle)))
 return prism(name,p,z,z+h,mat)

def bar(name,a,b,width,mat):
 a,b=Vector(a),Vector(b);o=rounded(name,0,0,0,width,width,(b-a).length,width*.15,mat)
 o.rotation_mode='QUATERNION';o.rotation_quaternion=(b-a).to_track_quat('Z','Y');o.location=a
 return o

def rock(x,y,z,s,mat):
 bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1,radius=1,location=(x,y,z))
 o=bpy.context.object;o.name='Fallen plaster';o.scale=(s*random.uniform(.7,1.4),s*random.uniform(.5,1.2),s*.6);o.data.materials.append(mats[mat])

def wall(name,points,thick,heights,mat,base=.22):
 # A continuous wall with irregular broken upper edge.
 v=[]
 for i,(x,y) in enumerate(points):
  a=Vector(points[max(0,i-1)]);b=Vector(points[min(len(points)-1,i+1)])
  t=(b-a).normalized();nx,ny=-t.y*thick/2,t.x*thick/2
  v.extend([(x+nx,y+ny,base),(x-nx,y-ny,base),(x+nx,y+ny,heights[i]),(x-nx,y-ny,heights[i])])
 f=[(0,2,3,1)]
 for i in range(len(points)-1):
  k=i*4;l=k+4
  f.extend([(k,l,l+2,k+2),(k+1,k+3,l+3,l+1),(k+2,l+2,l+3,k+3)])
 k=(len(points)-1)*4;f.append((k,k+1,k+3,k+2))
 ob=mesh(name,v,f,mat)
 # Slightly worn edges catch light along the curved masonry.
 bevel=ob.modifiers.new('Worn edges','BEVEL');bevel.width=.035;bevel.segments=2
 deps=bpy.context.evaluated_depsgraph_get()
 evaluated=ob.evaluated_get(deps)
 softened=bpy.data.meshes.new_from_object(evaluated,depsgraph=deps)
 ob.modifiers.remove(bevel);ob.data=softened
 return ob

def scar(x,y,z,scale):
 # Thin branching cracks and exposed plaster on the inward-facing wall.
 for j in range(3):
  xx=x;zz=z
  for k in range(3):
   nx=xx+random.uniform(-.25,.25)*scale;nz=zz-random.uniform(.12,.28)*scale
   mesh('Plaster fissure',[(xx-.018,y,zz),(xx+.018,y,zz),(nx+.012,y,nz),(nx-.012,y,nz)],[(0,1,2,3)],'shade')
   xx,zz=nx,nz
   if j==0:break

def stairs(cx,cy):
 for j in range(9):
  a=-1.3+j*.19;b=a+.18
  p=[(cx+r*math.cos(t),cy+r*math.sin(t)) for r,t in [(1.05,a),(2.02,a),(2.02,b),(1.05,b)]]
  prism('Curved stair tread',p,.24,.30+j*.15,'cement')

def arch(cx,y,base,r,thickness,height):
 # Door jambs and radial voussoirs leave the opening genuinely empty.
 for side in [-1,1]:
  rounded('Arch pier',cx+side*(r+.20),y,base,.40,thickness,height,.08,'plaster')
 for j in range(12):
  if j in (3,):continue
  a=j*math.pi/12;b=(j+1)*math.pi/12
  p=[(cx+q*math.cos(t),base+height+q*math.sin(t)) for q,t in [(r,a),(r,b),(r+.42,b),(r+.42,a)]]
  v=[(x,yy,z) for yy in (y-thickness/2,y+thickness/2) for x,z in p]
  mesh('Broken arch',v,[(0,1,2,3),(7,6,5,4),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)],'plaster' if j%4 else 'brick')

def furniture(x,y,variant):
 if variant%3==0:
  rounded('Bed frame',x,y,.25,1.5,2.45,.24,.22,'steel')
  rounded('Torn mattress',x,y,.49,1.37,2.22,.22,.22,'linen')
  rounded('Pillow',x,y+.75,.72,1.05,.44,.17,.18,'plaster')
  rounded('Folded blanket',x,y-.40,.73,1.38,1.0,.08,.16,'teal')
 elif variant%3==1:
  rounded('Table top',x,y,1.10,1.7,1.0,.16,.28,'wood')
  for dx in [-.62,.62]:
   for dy in [-.32,.32]:bar('Table leg',(x+dx,y+dy,.25),(x+dx,y+dy,1.1),.10,'steel')
  rounded('Basin',x+.35,y,1.27,.40,.40,.15,.19,'tile')
 else:
  rounded('Shelf back',x,y,.25,1.8,.34,2.15,.13,'wood')
  for z in [.5,1.15,1.8]:
   rounded('Shelf',x,y-.24,z,1.8,.72,.10,.12,'steel')
   for dx in [-.52,.12,.55]:rounded('Stored vessel',x+dx,y-.25,z+.1,.25,.3,.35,.10,'tile')

def plant(x,y,z):
 bar('Stem',(x,y,z),(x+.10,y,z+1.1),.075,'wood')
 for j in range(7):
  a=j*math.tau/7;u,v=math.cos(a),math.sin(a)
  mesh('Leaf',[(x,y,z+.75),(x+u*.48-v*.18,y+v*.48+u*.18,z+1.18),
   (x+u*.95,y+v*.95,z+.92),(x+u*.48+v*.18,y+v*.48-u*.18,z+1.18)],
   [(0,1,2),(0,2,3)],'leaf')

def town_layout():
 # Three staggered street buildings with open fronts for the game camera.
 outline=[(-10,-6.8),(-8.8,-8.1),(-3,-8.4),(2,-8),(8.5,-7.5),(10.5,-5.5),(10.2,5.5),(8.6,7.6),(2,8.1),(-7.8,7.5),(-10.5,5.5)]
 prism('Town earth',outline,-.85,-.25,'soil')
 prism('Street foundation',outline,-.25,.08,'slab')
 buildings=[(-6.4,1.1,-.12,3.6),(0,2.1,.06,3.1),(6.3,.7,.16,3.9)]
 for index,(cx,cy,turn,height) in enumerate(buildings):
  before=set(bpy.context.scene.objects)
  rounded('Building floor',cx,cy,.08,5.5,5.9,.16,.45,'tile' if index==1 else 'cement')
  # A curved corner flows into the rear wall.
  points=[(cx-2.65,cy+.3),(cx-2.65,cy+1.5)]
  points += [(cx-1.45+1.2*math.cos(math.pi-j*math.pi/8),
              cy+1.5+1.2*math.sin(math.pi-j*math.pi/8)) for j in range(1,5)]
  points += [(cx-.4,cy+2.7),(cx+.5,cy+2.7)]
  wall('Curved house corner',points,.28,[height-.7,height,height-.15,height,height-.2,height,height-.5,height-.8],'plaster')
  rear_mat='brick' if index==2 else 'plaster'
  for left,right in [(cx+.65,cx+.98),(cx+2.05,cx+2.6)]:
   wall('Window pier',[(left,cy+2.7),(right,cy+2.7)],.28,[height-.65,height-.9],rear_mat)
  wall('Window sill',[(cx+.98,cy+2.7),(cx+2.05,cy+2.7)],.28,[1.0,.88],rear_mat)
  if index!=2:
   wall('Window lintel',[(cx+.98,cy+2.7),(cx+2.05,cy+2.7)],.28,[height-.6,height-.8],rear_mat,height-.95)
  for dx in [.99,2.04]:
   bar('Window frame',(cx+dx,cy+2.53,.98),(cx+dx,cy+2.53,height-.9),.07,'wood')
  wall('Side wall',[(cx+2.6,cy+2.7),(cx+2.6,cy+1.3),(cx+2.6,cy)],.27,[height-.9,1.8,.65],'cement')
  # Low broken street walls expose the rooms and leave doorways clear.
  wall('Street wall remnant',[(cx-2.6,cy-2.5),(cx-1.8,cy-2.5),(cx-1.25,cy-2.5)],.25,[1.5,.85,.48],'brick')
  if index==1:
   arch(cx+.45,cy-.3,.24,.82,.26,1.45)
   for dx in [-2,-1.3,-.6,.1,.8,1.5]:
    rounded('Shop awning slat',cx+dx,cy-1.9,2.55,.63,1.1,.09,.08,'teal' if int((dx+2)*10)%2 else 'paint')
   rounded('Shop sign',cx-.2,cy-1.4,2.75,3.7,.20,.45,.12,'wood')
   bpy.ops.object.text_add(location=(cx-.2,cy-1.515,2.81),rotation=(math.pi/2,0,0))
   sign=bpy.context.object;sign.data.body='SARI-SARI';sign.data.align_x='CENTER';sign.data.size=.36
   bpy.ops.object.convert(target='MESH');sign=bpy.context.object;sign.data.materials.append(mats['plaster'])
   rounded('Shop counter',cx+.6,cy+.35,.25,1.9,.65,1.05,.20,'wood')
   rounded('Counter top',cx+.6,cy+.35,1.30,2.0,.76,.12,.22,'tile')
   for dx in [-1.8,1.5]:bar('Awning support',(cx+dx,cy-2.35,.25),(cx+dx,cy-2.35,2.55),.10,'steel')
   furniture(cx-1.1,cy+1.2,2)
  elif index==0:
   furniture(cx-.3,cy+1.1,0)
   wall('Interior partition',[(cx-2.4,cy+.2),(cx-1.4,cy+.2)],.23,[2.1,.6],'plaster')
   stairs(cx+.4,cy-1.6)
   arc=[(cx-1.8+1.6*math.cos(a),cy-1.5+1.6*math.sin(a)) for a in [0,.3,.6,.9,1.2,1.5]]
   wall('Curved veranda edge',arc,.18,[.42,.55,.8,.65,1.15,1.4],'plaster')
  else:
   furniture(cx+.4,cy+1.1,1)
   arc=[(cx-1.5+1.25*math.cos(a),cy-.2+1.25*math.sin(a)) for a in [0,.3,.6,.9,1.2,1.5]]
   wall('Collapsed curved partition',arc,.26,[.5,.9,1.7,1.4,2.2,2.6],'brick')
   wall('Upper wall remnant',[(cx-2.5,cy+1.6),(cx-2.4,cy+2.1),(cx-1.7,cy+2.6)],.25,
        [height+.3,height+1.3,height+.6],'brick',height-.3)
  for dx in [-1.8,-.5,.8,1.9]:
   if random.random()<.23:continue
   bar('Exposed joist',(cx+dx,cy+1.2,height-.12),(cx+dx,cy+2.7,height-.12),.14,'wood')
  prism('Broken roof section',[(cx-2.4,cy+1.6),(cx-.9,cy+1.5),(cx-.6,cy+2.6),(cx-2.3,cy+2.6)],height-.05,height+.12,'slab')
  for dx in [-1.8,-.6,.9,1.8]:scar(cx+dx,cy+2.53,height-.55,.85)
  for n in range(12):
   x=cx+random.uniform(-2.4,2.4);y=cy+random.uniform(-2.6,2.4)
   rock(x,y,.28,random.uniform(.10,.32),random.choice(['brick','cement','slab']))
  for n in range(3):plant(cx+random.uniform(-2.3,2.3),cy+2.8,.24)
  bpy.context.view_layer.update()
  pivot=Vector((cx,cy,0))
  transform=Matrix.Translation(pivot) @ Matrix.Rotation(turn,4,'Z') @ Matrix.Translation(-pivot)
  for ob in set(bpy.context.scene.objects)-before:ob.matrix_world=transform @ ob.matrix_world
 # Broken pavement and overgrowth connect the street.
 for j in range(22):
  x=-9.2+j*.87;y=-4.6+math.sin(j*.28)*.45
  rounded('Pavement',x,y,.09,.79,.76,.07,.14,'slab',random.uniform(-.15,.15))
 for n in range(42):
  rock(random.uniform(-9.5,9.5),random.uniform(-7,-3.4),.14,random.uniform(.08,.32),random.choice(['brick','cement','soil']))
 for x,y in [(-8,-5.4),(-4,-6.4),(3,-5.7),(8,-5.8),(-9,4),(9,4)]:
  plant(x,y,.12);plant(x+.4,y+.2,.12)

def finish_region(region):
 # Consolidate by material for a small draw-call budget.
 for mat in mats.values():
  obs=[o for o in bpy.context.scene.objects if o.type=='MESH' and o.data.materials and o.data.materials[0]==mat]
  if not obs:continue
  bpy.ops.object.select_all(action='DESELECT')
  for o in obs:o.select_set(True)
  bpy.context.view_layer.objects.active=obs[0];bpy.ops.object.join()
  bpy.ops.object.transform_apply(location=False,rotation=True,scale=True)
  obs[0].name=region+'_'+mat.name
 bpy.ops.object.select_all(action='DESELECT')
 bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out,region+'.blend'))
 bpy.ops.export_scene.gltf(filepath=os.path.join(out,region+'.glb'),export_format='GLB',export_yup=True)

for idx,region in enumerate(['town','industrial','rural','checkpoint']):
 if os.environ.get('RESURGENCE_REGION') and region!=os.environ['RESURGENCE_REGION']:continue
 random.seed(180+idx)
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
 for m in list(bpy.data.materials):bpy.data.materials.remove(m)
 mats={}
 for name,col in palette.items():
  m=bpy.data.materials.new(name);m.diffuse_color=(*col,1);m.use_nodes=True
  p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*col,1);p.inputs['Roughness'].default_value=.94;mats[name]=m
 if region=='town':
  town_layout()
  finish_region(region)
  continue
 outline=[(-10,-6.8),(-8.8,-8.1),(-3,-8.4),(2,-8.0),(8.5,-7.5),(10.5,-5.5),(10.2,5.5),(8.6,7.6),(2,8.1),(-7.8,7.5),(-10.5,5.5)]
 prism('Earth edge',outline,-.85,-.25,'soil');prism('Exposed foundation',outline,-.25,.08,'slab')
 # Three connected rooms, with a curved rear corner and open foreground.
 for room,cx in enumerate([-6,0,6]):
  before=set(bpy.context.scene.objects)
  rounded('Room floor',cx,1,.08,5.75,7,.14,.55,'tile' if (room+idx)%2 else 'cement')
  for ix in range(5):
   for iy in range(6):
    if random.random()<.25:continue
    x=cx-2.25+ix*.9;y=-1.8+iy*.9
    rounded('Worn floor tile',x,y,.22,.84,.84,.018,.06,'tile' if (ix+iy+idx)%3 else 'plaster')
  pts=[(cx-2.7,2.5),(cx-2.7,3.7)]
  pts += [(cx-1.5+1.2*math.cos(math.pi-j*math.pi/8),3.7+1.2*math.sin(math.pi-j*math.pi/8)) for j in range(1,5)]
  pts += [(cx-.5,4.9),(cx+.4,4.9),(cx+1.4,4.9),(cx+2.7,4.9)]
  wall('Curved rear masonry',pts[:6],.3,[3.5,3.7,3.6,3.8,3.7,3.3],'plaster' if idx!=1 else 'cement')
  # Open window bays in the rear wall.
  for left,right in [(cx-1.5,cx-.7),(cx+.65,cx+1.3),(cx+2.25,cx+2.7)]:
   wall('Window pier',[(left,4.9),(right,4.9)],.3,[3.3,random.uniform(2.8,3.5)],'plaster')
  for left,right in [(cx-.7,cx+.65),(cx+1.3,cx+2.25)]:
   wall('Window sill',[(left,4.9),(right,4.9)],.3,[1.05,.94],'cement')
   if room!=1:wall('Broken lintel',[(left,4.9),(right,4.9)],.3,[3.35,3.05],'plaster',2.65)
  for dx in [-1.3,.9,2.45]:scar(cx+dx,4.735,2.85,.85)
  # Patches of exposed brick and fractured plaster at the foot of the wall.
  for n in range(14):
   x=cx+random.uniform(-1.4,2.5);z=random.uniform(.35,.88)
   rounded('Exposed brick',x,4.72,z,.23,.07,.085,.018,'brick' if n%3 else 'slab')
  wall('Broken side wall',[(cx-2.7,-2.1),(cx-2.7,-1.3),(cx-2.7,-.3),(cx-2.7,.6),(cx-2.7,2.5)],.28,
       [.52,1.1,.85,2.5,3.5],'cement')
  if room==0:
   arch(cx+.55,.45,.24,.92,.30,1.65)
   wall('Partition remnant',[(cx-2.5,.45),(cx-1.0,.45)],.28,[1.6,.45],'brick')
  elif room==1:
   arc=[(cx-1.8+1.7*math.cos(a),.2+1.7*math.sin(a)) for a in [0,.3,.6,.9,1.2,1.5]]
   wall('Curved collapsed partition',arc,.28,[.65,1.3,1.5,2.1,1.4,2.5],'brick')
   stairs(cx+.1,-.6)
  else:
   wall('Collapsed partition',[(cx-2.4,.8),(cx-1.6,.7),(cx-.8,.6),(cx,.4)],.3,[2.8,2.2,1.0,.5],'cement')
   bar('Fallen lintel',(cx-.6,-.2,.4),(cx+2.1,1.0,.7),.32,'cement')
  furniture(cx-.55,2.8,room+idx)
  # Exposed ceiling joists and remnants of roof.
  for dx in [-2,-.7,.6,1.9]:
   if random.random()<.22:continue
   bar('Exposed beam',(cx+dx,3.5,3.52),(cx+dx,5.0,3.52),.15,'wood')
  for n in range(9):
   x=cx+random.uniform(-2.5,2.5);y=random.uniform(-3.6,.1)
   rock(x,y,.26,random.uniform(.12,.44),random.choice(['cement','brick','slab']))
  for n in range(3):
   x=cx+random.uniform(-2.4,2.4)
   bar('Fallen timber',(x,-2.7,.31),(x+random.uniform(-1,1),-1.8,.40),.13,'wood')
  for n in range(3):plant(cx+random.uniform(-2.3,2.3),random.uniform(4.5,5.3),.24)
  # Broken roof panels, exposed joists and fallen masonry.
  for dx in [-1.8,.4]:
   poly=[(cx+dx,3.7),(cx+dx+.85,3.6),(cx+dx+1.0,4.8),(cx+dx-.1,4.9)]
   prism('Roof fragment',poly,3.53,3.68,'slab')
  # Floor fractures run across tiles and expose their dark substrate.
  for j in range(3):
   x=cx+random.uniform(-2,1);y=random.uniform(-2.1,2.8)
   for k in range(3):
    xx=x+random.uniform(.15,.45);yy=y+random.uniform(-.25,.25)
    mesh('Floor crack',[(x,y-.016,.244),(x,y+.016,.244),(xx,yy+.012,.244),(xx,yy-.012,.244)],[(0,1,2,3)],'shade')
    x,y=xx,yy
  # Loose cable hangs from the exposed roof.
  for j in range(5):
   t=j/5;u=(j+1)/5
   bar('Hanging cable',(cx-1.6+t*1.3,3.6,3.5-math.sin(t*math.pi)*.9),
       (cx-1.6+u*1.3,3.6,3.5-math.sin(u*math.pi)*.9),.035,'shade')
  if region=='industrial':
   for z in [2.3,2.65]:
    bar('Service pipe',(cx-2.45,4.55,z),(cx+2.45,4.55,z),.14,'steel')
  elif region=='rural':
   for j in range(6):
    sheet=rounded('Corrugated roof remnant',cx-1.6+j*.55,4.25,3.6,.5,1.8,.075,.06,'brick')
    sheet.rotation_euler.x=.12
  elif region=='checkpoint':
   for dx in [-1.8,1.8]:
    bar('Canopy support',(cx+dx,-2.0,.25),(cx+dx,-2.0,2.6),.12,'steel')
   prism('Canopy remnant',[(cx-2,-2.4),(cx+.5,-2.4),(cx+1.6,-1.5),(cx-2,-1.5)],2.55,2.67,'teal')
  for n in range(5):
   rock(cx+random.uniform(-2,2),random.uniform(3.7,4.6),.34,random.uniform(.2,.5),'cement')
  # Offset each wing slightly to break the regular alignment.
  bpy.context.view_layer.update()
  turn=[-.055,.075,-.11][room]
  pivot=Vector((cx,1,0))
  transform=Matrix.Translation(pivot+Vector((0,[.2,-.35,.5][room],0))) @ Matrix.Rotation(turn,4,'Z') @ Matrix.Translation(-pivot)
  for ob in set(bpy.context.scene.objects)-before:ob.matrix_world=transform @ ob.matrix_world
 # Curving exterior walkway and collapsed foreground walls.
 for j in range(17):
  a=math.pi*1.10+j*.055;x=8.8*math.cos(a);y=5.7*math.sin(a)-.7
  rounded('Curved paving',x,y,.09+j*.003,1.0,.8,.06,.22,'slab',a+math.pi/2)
 for n in range(45):
  x=random.uniform(-9.5,9.5);y=random.uniform(-6.8,-3.3)
  rock(x,y,.13,random.uniform(.09,.34),random.choice(['brick','cement','slab','soil']))
 for x,y in [(-8,-5),(-3,-6),(3,-5.5),(8,-4.5),(-9,3),(9,4)]:
  plant(x,y,.12);plant(x+.45,y+.2,.12)
 # Region-specific objects and colors.
 if region=='industrial':
  for x in [-8,-7.1,6.8,7.7]:
   rounded('Storage drum',x,-4,.14,.7,.7,1.05,.34,'teal')
 elif region=='rural':
  for x in [-8,-7,-6,5,6,7]:plant(x,-4.8,.14)
 elif region=='checkpoint':
  for x in [-7,-4,0,4,7]:
   rounded('Sandbag',x,-4.4,.13,1.2,.55,.38,.24,'dry',random.uniform(-.3,.3))
 else:
  for x in [-7,-6.2,6,6.8]:
   rounded('Clay pot',x,-3.7,.13,.58,.58,.55,.26,'brick');plant(x,-3.7,.68)
 finish_region(region)
