"""Shared low-poly Blender geometry and material palette."""
import bpy
import math
from mathutils import Vector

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

