"""Render static Dashboard proposals using the existing icons and scene art.
Requires Pillow for the preview tooling only.
"""
from pathlib import Path
import math, re, xml.etree.ElementTree as ET
from PIL import Image, ImageDraw, ImageFont, ImageOps

root = Path(__file__).resolve().parent.parent
out = root / 'design'
out.mkdir(exist_ok=True)
names = ['dashboard', 'house', 'map', 'bag', 'person', 'journal',
         'heart', 'flame', 'droplet', 'eye', 'virus', 'tools', 'moon', 'moonStars']
source = (root / 'js/icons.js').read_text(encoding='utf-8')
icons = dict(re.findall(r'^\s*(\w+):\s*`(<svg.*?</svg>)`', source, re.M))
colors = ['#9cc795', '#d8b576', '#8eb8c7', '#b8a6c6', '#d28877']

def svg_path(data):
    tokens = re.findall(r'[a-zA-Z]|[-+]?(?:\d*\.\d+|\d+\.?\d*)(?:[eE][-+]?\d+)?', data)
    i=0; cmd=None; pos=0j; start=0j; last_control=None; paths=[]; points=[]
    sizes={'M':2,'L':2,'H':1,'V':1,'C':6,'S':4,'Q':4,'T':2,'A':7}
    while i < len(tokens):
        if tokens[i].isalpha():
            cmd=tokens[i]; i+=1
            if cmd.upper()=='Z':
                points.append(start); pos=start; last_control=None; cmd=None
                continue
        if cmd is None: break
        op=cmd.upper(); count=sizes[op]
        values=list(map(float,tokens[i:i+count])); i+=count
        origin=pos if cmd.islower() else 0j
        def pt(k): return complex(values[k],values[k+1])+origin
        if op=='M':
            if points: paths.append(points)
            pos=pt(0);start=pos;points=[pos];cmd='l' if cmd.islower() else 'L'
        elif op in ('L','H','V'):
            if op=='L': pos=pt(0)
            elif op=='H': pos=complex(values[0]+(pos.real if cmd.islower() else 0),pos.imag)
            else: pos=complex(pos.real,values[0]+(pos.imag if cmd.islower() else 0))
            points.append(pos);last_control=None
        elif op in ('C','S','Q','T'):
            a=pos
            if op=='C': b,c,end=pt(0),pt(2),pt(4)
            elif op=='S': b=2*a-last_control if last_control is not None else a;c,end=pt(0),pt(2)
            elif op=='Q': b=pt(0);end=pt(2);c=b
            else: b=2*a-last_control if last_control is not None else a;c=b;end=pt(0)
            for j in range(1,17):
                t=j/16;u=1-t
                points.append(u**3*a+3*u*u*t*b+3*u*t*t*c+t**3*end if op in ('C','S') else u*u*a+2*u*t*b+t*t*end)
            pos=end;last_control=c if op in ('C','S') else b
        elif op=='A':
            rx,ry,rot,large,sweep=values[:5];end=complex(values[5],values[6])+origin
            rx,ry=abs(rx),abs(ry)
            if not rx or not ry or end==pos: points.append(end);pos=end;continue
            phi=math.radians(rot); turn=complex(math.cos(phi),math.sin(phi))
            p=(pos-end)/2/turn
            factor=p.real**2/rx**2+p.imag**2/ry**2
            if factor>1: rx*=math.sqrt(factor);ry*=math.sqrt(factor)
            den=rx**2*p.imag**2+ry**2*p.real**2
            k=math.sqrt(max(0,(rx**2*ry**2-den)/den))*(-1 if large==sweep else 1) if den else 0
            center=complex(k*rx*p.imag/ry,-k*ry*p.real/rx)
            start_angle=math.atan2((p.imag-center.imag)/ry,(p.real-center.real)/rx)
            finish=math.atan2((-p.imag-center.imag)/ry,(-p.real-center.real)/rx)
            delta=(finish-start_angle)%(2*math.pi)
            if not sweep and delta>0: delta-=2*math.pi
            mid=(pos+end)/2
            for j in range(1,25):
                angle=start_angle+delta*j/24
                points.append(mid+(center+complex(rx*math.cos(angle),ry*math.sin(angle)))*turn)
            pos=end;last_control=None
    if points: paths.append(points)
    return paths

def render_icon(svg):
    image=Image.new('L',(96,96));draw=ImageDraw.Draw(image)
    for node in ET.fromstring(svg):
        tag=node.tag.split('}')[-1];a=node.attrib;paths=[]
        if tag=='path': paths=svg_path(a['d'])
        elif tag=='circle':
            x,y,r=map(float,(a['cx'],a['cy'],a['r']))
            draw.ellipse(((x-r)*4,(y-r)*4,(x+r)*4,(y+r)*4),outline=255,width=8);continue
        elif tag=='line': paths=[[complex(float(a['x1']),float(a['y1'])),complex(float(a['x2']),float(a['y2']))]]
        elif tag=='rect':
            x,y,w,h=map(float,(a.get('x',0),a.get('y',0),a['width'],a['height']))
            draw.rounded_rectangle((x*4,y*4,(x+w)*4,(y+h)*4),radius=float(a.get('rx',0))*4,outline=255,width=8);continue
        elif tag in ('polygon','polyline'):
            nums=list(map(float,re.split(r'[ ,]+',a['points'].strip())))
            p=[complex(*nums[i:i+2]) for i in range(0,len(nums),2)]
            paths=[p+([p[0]] if tag=='polygon' else [])]
        for path in paths:
            if len(path)>1: draw.line([(p.real*4,p.imag*4) for p in path],fill=255,width=8,joint='curve')
    return image

glyphs = {n: render_icon(icons[n]) for n in names}

for width, height in [(360, 780), (1366, 768)]:
    scale = 2
    im = Image.new('RGB', (width*scale, height*scale), '#171c18')
    d = ImageDraw.Draw(im)
    def rect(box, color, outline=None, radius=0):
        box = tuple(round(v*scale) for v in box)
        if radius: d.rounded_rectangle(box, radius*scale, fill=color, outline=outline, width=scale)
        else: d.rectangle(box, fill=color, outline=outline, width=scale)
    def line(x1, y1, x2, y2, color='#3b4638'):
        d.line((x1*scale,y1*scale,x2*scale,y2*scale), fill=color, width=scale)
    def text(x, y, value, size=14, color='#eae5d3', face='segoeui.ttf'):
        font = ImageFont.truetype('C:/Windows/Fonts/' + face, round(size*scale))
        d.text((x*scale,y*scale), value, font=font, fill=color, anchor='lt')
    def icon(name, x, y, size, color):
        mask = glyphs[name].resize((size*scale,size*scale), Image.Resampling.LANCZOS)
        im.paste(color, (x*scale,y*scale), mask)
    def scene(y, h):
        art = Image.open(root / 'assets/worlds/town-hero.webp').convert('RGB')
        art = ImageOps.fit(art, (width*scale,h*scale), centering=(.5,.54))
        im.paste(art, (0,y*scale))
        overlay = Image.new('RGBA', art.size)
        od = ImageDraw.Draw(overlay)
        for row in range(art.height):
            alpha = int(205 * max(0, (row/art.height-.48)/.52))
            od.line((0,row,art.width,row), fill=(18,25,19,alpha))
        im.paste(overlay, (0,y*scale), overlay)
    mobile = width == 360
    if mobile:
        rect((0,0,width,80),'#222b23')
        text(12,8,'Day 3',17,face='georgia.ttf')
        text(70,9,'12/24 AP',13,'#dfb56e','segoeuib.ttf')
        text(290,10,'Night',12,'#b8c0ab')
        for i,(name,value,glyph) in enumerate(zip(
                ['Health','Hunger','Thirst','Sanity','Infection'], ['86','63','55','78','12'],
                ['heart','flame','droplet','eye','virus'])):
            x=8+i*69
            icon(glyph,x,36,16,colors[i]);text(x+19,35,value,12)
            text(x,56,name,10,'#c2c7b6')
            rect((x,73,x+56,75),'#40483b')
            rect((x,73,x+56*int(value)/100,75),colors[i])
        scene(80,210)
        rect((263,89,350,133),'#263127','#77816b',3)
        icon('tools',270,99,15,'#eae5d3');text(289,100,'Settings',11)
        text(12,242,'Desolate Town',25,face='georgia.ttf')
        text(13,272,'Night',11,'#ead6ac')
        text(14,307,'Dashboard',23,face='georgia.ttf')
        text(14,340,'Actions',12,'#c4c6b4')
        for y,label,cost,glyph in [(361,'Rest','8 AP','moon'),(413,'Clean debris','4 AP','tools')]:
            rect((12,y,348,y+46),'#273127','#485443',3)
            icon(glyph,24,y+12,22,'#d9b376');text(57,y+14,label,15)
            if cost: text(293,y+15,cost,12,'#d9b376')
        rect((12,465,348,523),'#202720','#394336',3)
        icon('house',24,480,22,'#87917d');text(57,474,'Board up window',15,'#a2ab98')
        text(57,496,'Needs 2 wood',11,'#c29e81');text(293,475,'6 AP',12,'#a2ab98')
        rect((12,529,348,575),'#273127','#485443',3)
        icon('moonStars',24,541,22,'#d9b376');text(57,543,'End Day',15)
        line(14,592,346,592)
        text(14,607,'Shelter',18,face='georgia.ttf')
        text(14,634,'Windows boarded',13,'#c4c6b4');text(307,634,'0/3',13)
        text(14,660,'Raid risk',13,'#c4c6b4');text(307,660,'60%',13,'#d8b576')
        rect((0,720,360,780),'#202922')
        for i,(name,glyph) in enumerate(zip(['Dashboard','Shelter','Scavenge','Inventory','Character','Journal'],names[:6])):
            x=i*60
            if i==0: rect((x,720,x+60,722),'#dfb56e')
            icon(glyph,x+19,728,22,'#dfb56e' if i==0 else '#b8c0ab')
            text(x+(60-len(name)*5.0)/2,756,name,9,'#dfb56e' if i==0 else '#b8c0ab')
    else:
        rect((0,0,width,58),'#222b23')
        text(28,18,'Day 3',23,face='georgia.ttf')
        text(105,22,'12/24 AP',15,'#dfb56e','segoeuib.ttf')
        for i,(name,value,glyph) in enumerate(zip(
                ['Health','Hunger','Thirst','Sanity','Infection'], [86,63,55,78,12],
                ['heart','flame','droplet','eye','virus'])):
            x=430+i*182
            icon(glyph,x,17,24,colors[i]);text(x+31,9,name,12,'#c4c6b4')
            text(x+117,10,str(value),12)
            rect((x+31,34,x+151,38),'#414a3c')
            rect((x+31,34,x+31+120*value/100,38),colors[i])
        rect((0,58,width,110),'#1b241d')
        text(28,68,'Project Resurgence',19,'#ead7ad','georgia.ttf')
        for i,(name,glyph) in enumerate(zip(['Dashboard','Shelter','Scavenge','Inventory','Character','Journal'],names[:6])):
            x=272+i*140
            if i==0: rect((x,107,x+134,110),'#dfb56e')
            icon(glyph,x+8,72,22,'#dfb56e' if i==0 else '#b8c0ab')
            text(x+37,76,name,14,'#dfb56e' if i==0 else '#b8c0ab')
        scene(110,265)
        rect((1230,122,1350,164),'#263127','#77816b',3)
        icon('tools',1240,132,20,'#eae5d3');text(1267,134,'Settings',14)
        text(34,318,'Desolate Town',38,face='georgia.ttf')
        text(36,357,'Night',13,'#ead6ac')
        text(36,401,'Dashboard',31,face='georgia.ttf')
        text(36,444,'Actions',14,'#c4c6b4')
        for y,label,cost,glyph in [(470,'Rest','8 AP','moon'),(525,'Clean debris','4 AP','tools')]:
            rect((36,y,650,y+47),'#273127','#485443',3)
            icon(glyph,50,y+12,23,'#d9b376');text(87,y+13,label,16)
            if cost: text(580,y+15,cost,14,'#d9b376')
        rect((36,580,650,635),'#202720','#394336',3)
        icon('house',50,595,23,'#87917d');text(87,587,'Board up window',16,'#a2ab98')
        text(87,610,'Needs 2 wood',12,'#c29e81');text(580,592,'6 AP',14,'#a2ab98')
        rect((36,642,650,689),'#273127','#485443',3)
        icon('moonStars',50,654,23,'#d9b376');text(87,655,'End Day',16)
        line(690,440,690,646)
        text(725,444,'Shelter',20,face='georgia.ttf')
        text(725,480,'Windows boarded',15,'#c4c6b4');text(1040,480,'0/3',15)
        text(725,510,'Raid risk',15,'#c4c6b4');text(1040,510,'60%',15,'#d8b576')
        text(725,552,'Recent journal',20,face='georgia.ttf')
        text(725,585,'Day 3: Rested for a while.',15,'#b7beab')
    im.resize((width,height),Image.Resampling.LANCZOS).save(out / f'dashboard-{width}.png')
    print(f'Created {width} x {height}')
