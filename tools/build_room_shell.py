"""Build cutaway shells from the individual room plans."""
import json, math, os
from scene_geometry import *

wall_colors={
    "convenience_store":((.20,.38,.34),(.52,.46,.31)),
    "hospital_wing":((.17,.37,.36),(.58,.58,.46)),
    "pharmacy":((.32,.40,.24),(.57,.49,.32)),
    "church":((.38,.33,.25),(.58,.53,.40)),
    "police_station":((.24,.32,.38),(.48,.49,.43)),
    "warehouse":((.24,.28,.29),(.36,.38,.35)),
    "factory_floor":((.37,.29,.17),(.42,.42,.36)),
    "parking_garage":((.30,.33,.32),(.40,.40,.36)),
    "fuel_depot":((.34,.25,.17),(.41,.37,.28)),
    "supply_depot":((.22,.33,.32),(.42,.43,.35)),
    "water_tower":((.16,.34,.39),(.35,.42,.42))
}
wall_mats={name:(mat(name+" lower plaster",low),mat(name+" upper plaster",high))
           for name,(low,high) in wall_colors.items()}

with open(os.path.join(os.path.dirname(__file__),"room-plans.json"),encoding="utf-8-sig") as f:
    PLANS=json.load(f)

def clip_axis(poly,axis,limit,keep_less):
    if not poly:return []
    result=[]
    for a,b in zip(poly,poly[1:]+poly[:1]):
        da=(a[axis]-limit)*(1 if keep_less else -1)
        db=(b[axis]-limit)*(1 if keep_less else -1)
        if da<=0:result.append(a)
        if (da<=0)!=(db<=0):
            t=da/(da-db)
            result.append((a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])))
    return result

def tile_clip(poly,x0,y0,x1,y1):
    for axis,limit,less in [(0,x0,False),(0,x1,True),(1,y0,False),(1,y1,True)]:
        poly=clip_axis(poly,axis,limit,less)
    return poly

def build_shell(name,rng):
    plan=PLANS[name]
    outline=[tuple(p) for p in plan["outline"]]
    g=Mesh()
    g.prism(outline,-.43,-.035,mortar)
    timber=name in ("residential","farmhouse","barn","army_tent","church")
    for i in range(15):
        for j in range(15):
            x=-4.2+i*.58;y=-4.2+j*.58
            poly=tile_clip(outline,x+.006,y+.006,x+.574,y+.574)
            if len(poly)>2:
                g.prism(poly,-.035,.025,rng.choice([wood,wood2,edge]) if timber else rng.choice(tiles))
    for a,b in zip(outline,outline[1:]+outline[:1]):
        g.beam((*a,.04),(*b,.04),.085,wood2 if timber else cap)
    g.finish("Floor")

    segments=[]
    for a,b in zip(outline,outline[1:]+outline[:1]):
        dx,dy=b[0]-a[0],b[1]-a[1];length=math.hypot(dx,dy)
        nx,ny=dy/length,-dx/length
        side=("east" if nx>0 else "west") if abs(nx)>abs(ny) else ("north" if ny>0 else "south")
        segments.append((a,b,length,nx,ny,side))
    door=max((i for i,s in enumerate(segments) if s[5]=="south"),key=lambda i:segments[i][2])
    windows=set()
    for side in ("north","west","east"):
        candidates=[i for i,s in enumerate(segments) if s[5]==side and s[2]>2.25]
        if candidates:windows.add(max(candidates,key=lambda i:segments[i][2]))

    def wall(g,a,b,height,opening=None,interior=False):
        dx,dy=b[0]-a[0],b[1]-a[1];length=math.hypot(dx,dy)
        tx,ty=dx/length,dy/length;nx,ny=ty,-tx
        angle=math.atan2(ty,tx)
        def pt(u,depth,z):return (a[0]+tx*u+nx*depth,a[1]+ty*u+ny*depth,z)
        def box(u,z,w,h,material,depth=0,thick=.25,bevel=.012):
            g.box(pt(u,depth,z),(w,thick,h),material,bevel,angle)
        # Courses are cut around the curved head of the opening.
        plastered=name in wall_mats and not interior
        rows=max(1,round(height/(.50 if plastered else .34)));step=height/rows
        for row in range(rows):
            z0=row*step;zc=z0+step/2
            holes=[]
            if opening:
                center,width,bottom,spring=opening
                radius=width/2
                if z0+step>bottom and z0<spring+radius:
                    half=radius if zc<=spring else math.sqrt(max(0,radius**2-(zc-spring)**2))
                    if half>.03:holes=[(center-half,center+half)]
            start=-.39 if row%2 else 0
            while start<length:
                lo=max(0,start);hi=min(length,start+.78)
                spans=[(lo,hi)]
                for left,right in holes:
                    spans=[seg for l,r in spans for seg in [(l,min(r,left)),(max(l,right),r)] if seg[1]-seg[0]>.045]
                for l,r in spans:
                    if r-l>.045:
                        if plastered:
                            material=wall_mats[name][0 if zc<1.15 else 1]
                        else:
                            material=rng.choice([wood,wood2,edge]) if timber and not interior else rng.choice(blocks)
                        box((l+r)/2,zc,r-l-(.003 if plastered else .009),
                            step-(.004 if plastered else .012),material,thick=.29 if interior else .26,
                            bevel=0 if plastered else .012)
                start+=.78
        if plastered:
            # A continuous dado and skirting distinguish plastered rooms from masonry stores.
            box(length/2,.12,length,.16,wood2,depth=-.14,thick=.08)
            if not opening or opening[2]>.9:
                box(length/2,1.10,length,.075,cap,depth=-.15,thick=.07)
            # Exposed masonry patches and branching cracks.
            if length>2.1:
                u=length*.20
                for j in range(3):
                    box(u+(j%2)*.12,.37+j*.20,.34-j*.035,.17,blocks[j],
                        depth=-.145,thick=.045,bevel=.009)
                points=[pt(length*.79,-.15,height-.08),pt(length*.76,-.15,height-.32),
                        pt(length*.79,-.15,height-.48),pt(length*.73,-.15,height-.76)]
                for a1,b1 in zip(points,points[1:]):g.beam(a1,b1,.019,mortar)
        if not opening:
            box(length/2,height+.035,length+.025,.10,cap,thick=.35,bevel=.025)
        else:
            center,width,bottom,spring=opening;r=width/2
            for u in (center-r-.065,center+r+.065):
                box(u,(bottom+spring)/2,.13,spring-bottom+.04,wood2 if not interior else cap,thick=.34)
            if bottom>.1:box(center,bottom,width+.28,.13,cap,thick=.39)
            # True radial voussoirs form the arch, with a hollow opening below.
            for j in range(11):
                t0=j*math.pi/11;t1=(j+1)*math.pi/11
                coords=[(center+rr*math.cos(t),dep,spring+rr*math.sin(t))
                        for dep in (-.18,.18)
                        for rr,t in [(r,t0),(r,t1),(r+.15,t1),(r+.15,t0)]]
                verts=[pt(u,d,z) for u,d,z in coords]
                g.add(verts,[(0,1,2,3),(7,6,5,4),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)],cap if j%4 else wood)
            if bottom<=.1 and not interior:
                # Recessed timber door and cross-bracing remain part of the cutaway wall.
                for j in range(6):
                    box(center-r+(j+.5)*width/6,(bottom+spring)/2,width/6-.012,
                        spring-bottom,wood2 if j%3 else wood,depth=-.015,thick=.10)
                for z in (.40,1.35):
                    box(center,z,width-.09,.12,wood,depth=-.08,thick=.07)
                g.beam(pt(center-r+.08,-.09,.46),pt(center+r-.08,-.09,1.30),.09,wood)
            if bottom>.1:
                for z in (bottom+.25,bottom+.61):
                    box(center,z,width-.04,.11,wood,depth=-.17,thick=.07,bevel=.008)
            box(length/2,height+.035,length+.025,.10,cap,thick=.35,bevel=.025)

    for side in ("north","south","east","west"):
        g=Mesh()
        for i,(a,b,length,nx,ny,s) in enumerate(segments):
            if s!=side:continue
            height=3.05+(0.18 if (i+len(name))%3==0 else 0)
            if name in ("church","barn","warehouse","factory_floor"):height+=.22
            opening=None
            if i==door:
                opening=(length*.52,1.28,.025,1.63)
            elif i in windows:
                opening=(length*.52,min(1.5,length*.52),1.06,1.86)
            wall(g,a,b,height,opening)
            if side in ("north","west") and length>2.4:
                # Narrow, broken roof remnants follow the actual wall direction.
                tx,ty=(b[0]-a[0])/length,(b[1]-a[1])/length
                for u in (.2,length*.5,length-.2):
                    x,y=a[0]+tx*u,a[1]+ty*u
                    g.beam((x,y,height-.12),(x-nx*.72,y-ny*.72,height+.02),.09,wood2)
                for j in range(max(1,int(length/1.25))):
                    if (j+len(name))%3==0:continue
                    u0=j*1.25;u1=min(length,u0+1.25)
                    v=[]
                    for d in (0,-.76):
                        for k in range(13):
                            u=u0+(u1-u0)*k/12
                            v.append((a[0]+tx*u+nx*d,a[1]+ty*u+ny*d,height+.09+(.03 if k%2 else 0)))
                    g.add(v,[(k,k+1,k+14,k+13) for k in range(12)],rust if j%3==1 else tin)
        g.finish("Wall_"+side.title(),side)
    g=Mesh()
    for a,b,width in plan["partitions"]:
        length=math.dist(a,b)
        wall(g,a,b,2.35,(length/2,min(width,length*.57),.025,1.50),True)
    if g.v:g.finish("Interior_Partitions")
