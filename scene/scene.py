# The keyboard in 3D, for Blender 5 as a Python module. Run by hand, see README.md:
#   python scene.py look|all|letters|buttons|buttons-lit width samples      python scene.py crop width samples x0,x1,y0,y1 file.png
import bpy,math,sys,os,numpy as np
from PIL import Image,ImageDraw,ImageFont
state,W,SPP=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]);KEYS={};LIT=state in('letters','buttons-lit');BUTTONS=state.startswith('buttons');SSS=float(os.environ.get('SSS','.7'));SC=float(os.environ.get('SC','.25'))
HERE=os.path.dirname(os.path.abspath(__file__))+'/';OUT=HERE+'work/';os.makedirs(OUT,exist_ok=True);LAMP=(-.488,.573,.658)
bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene
lin=lambda c:tuple((v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4) for v in (x/255 for x in c))+(1,)
def ring(cx,cy,w,h,r,z,n=24):
    r=min(r,w/2-1e-4,h/2-1e-4);p=[]
    for (sx,sy,a0) in((1,1,0),(-1,1,90),(-1,-1,180),(1,-1,270)):
        for i in range(n+1):
            a=math.radians(a0+90*i/n);p.append((cx+sx*(w/2-r)+r*math.cos(a),cy+sy*(h/2-r)+r*math.sin(a),z))
    return p
def loft(name,rings,mat,cap=True,flip=False):
    n=len(rings[0]);v=[q for r in rings for q in r];f=[]
    for k in range(len(rings)-1):
        for i in range(n):
            j=(i+1)%n;q=(k*n+i,k*n+j,(k+1)*n+j,(k+1)*n+i);f.append(q[::-1] if flip else q)
    if cap:
        b=(len(rings)-1)*n;f.append(tuple(range(b,b+n)))
    m=bpy.data.meshes.new(name);m.from_pydata(v,[],f);m.validate();o=bpy.data.objects.new(name,m);sc.collection.objects.link(o);o.data.materials.append(mat)
    for p in m.polygons:p.use_smooth=True
    return o
def material(name,rgb,rough=.42,sss=0,label=None,ink=None,box=None,grain=.012,spec=.5,glow=None):
    m=bpy.data.materials.new(name);m.use_nodes=True;t=m.node_tree;N,L=t.nodes,t.links;b=N['Principled BSDF']
    b.inputs['Base Color'].default_value=lin(rgb);b.inputs['Roughness'].default_value=rough;b.inputs['Specular IOR Level'].default_value=spec
    if rgb[0]>rgb[2]*3:b.inputs['Specular Tint'].default_value=(1,.5,.2,1);b.inputs['Specular IOR Level'].default_value=1
    if sss:
        b.inputs['Subsurface Weight'].default_value=min(1,sss*SSS*5);b.inputs['Subsurface Radius'].default_value=(1,.32,.12) if rgb[0]>rgb[2]*2 else (1,.88,.76);b.inputs['Subsurface Scale'].default_value=SC
    g=N.new('ShaderNodeNewGeometry')
    if grain:
        n=N.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=14;n.inputs['Detail'].default_value=3;L.new(g.outputs['Position'],n.inputs['Vector'])
        u=N.new('ShaderNodeBump');u.inputs['Strength'].default_value=.12;u.inputs['Distance'].default_value=grain;L.new(n.outputs['Fac'],u.inputs['Height']);L.new(u.outputs['Normal'],b.inputs['Normal'])
    if label:
        cx,cy,w,h=box;im=bpy.data.images.load(label);im.colorspace_settings.name='Non-Color'
        mp=N.new('ShaderNodeMapping');mp.vector_type='POINT';mp.inputs['Location'].default_value=(.5-cx/w,.5-cy/h,0);mp.inputs['Scale'].default_value=(1/w,1/h,1);L.new(g.outputs['Position'],mp.inputs['Vector'])
        ti=N.new('ShaderNodeTexImage');ti.image=im;ti.extension='CLIP';L.new(mp.outputs['Vector'],ti.inputs['Vector'])
        mx=N.new('ShaderNodeMix');mx.data_type='RGBA';mx.inputs['A'].default_value=lin(rgb);mx.inputs['B'].default_value=lin(ink);L.new(ti.outputs['Color'],mx.inputs['Factor']);L.new(mx.outputs['Result'],b.inputs['Base Color'])
        mr=N.new('ShaderNodeMix');mr.data_type='FLOAT';mr.inputs['A'].default_value=rough;mr.inputs['B'].default_value=.6;L.new(ti.outputs['Color'],mr.inputs['Factor']);L.new(mr.outputs['Result'],b.inputs['Roughness'])
        if LIT:
            b.inputs['Emission Color'].default_value=(1,1,1,1);L.new(ti.outputs['Color'],b.inputs['Emission Strength'])
    # Drawn touch, not physics: edges turned towards the lamp lean to a second colour.
    if glow:
        src=b.inputs['Base Color'].links;d=N.new('ShaderNodeVectorMath');d.operation='DOT_PRODUCT';d.inputs[1].default_value=LAMP;L.new(g.outputs['Normal'],d.inputs[0])
        ra=N.new('ShaderNodeMapRange');ra.interpolation_type='SMOOTHSTEP';ra.inputs['From Min'].default_value=.70;ra.inputs['From Max'].default_value=.99;ra.inputs['To Max'].default_value=glow[1];L.new(d.outputs['Value'],ra.inputs['Value'])
        q=N.new('ShaderNodeMix');q.data_type='RGBA';q.inputs['B'].default_value=lin(glow[0]);L.new(ra.outputs['Result'],q.inputs['Factor'])
        if src:L.new(src[0].from_socket,q.inputs['A'])
        else:q.inputs['A'].default_value=lin(rgb)
        L.new(q.outputs['Result'],b.inputs['Base Color'])
    return m
def arrow(a):
    def draw(d,X,Y,r,w):
        c,s=math.cos(math.radians(a)),-math.sin(math.radians(a));p=lambda u,v:(X+u*c-v*s,Y+u*s+v*c);w=w*1.15
        for q in((p(-r*.62,0),p(r*.6,0)),(p(r*.05,-r*.55),p(r*.62,0)),(p(r*.05,r*.55),p(r*.62,0))):
            d.line(q,fill=255,width=round(w))
            for e in q:d.ellipse((e[0]-w/2,e[1]-w/2,e[0]+w/2,e[1]+w/2),fill=255)
    return draw
def speaker(on):
    def draw(d,X,Y,r,w):
        X-=r*.06;p=lambda u,v:(X+u*r,Y+v*r);w=round(w*1.15)
        def line(*q):
            d.line(q,fill=255,width=w)
            for e in q:d.ellipse((e[0]-w/2,e[1]-w/2,e[0]+w/2,e[1]+w/2),fill=255)
        d.polygon([p(-1,-.34),p(-.58,-.34),p(-.04,-.8),p(-.04,.8),p(-.58,.34),p(-1,.34)],fill=255)
        if on:
            for q in(.5,.95):line(*[p(-.02+q*math.cos(a/20),q*math.sin(a/20)) for a in range(-15,16)])
        else:line(p(.32,-.32),p(.96,.32));line(p(.32,.32),p(.96,-.32))
    return draw
def moon(d,X,Y,r,w):
    p=lambda x,y,q,f:d.ellipse((X+(x-q)*r,Y+(y-q)*r,X+(x+q)*r,Y+(y+q)*r),fill=f);p(-.02,.02,.9,255);p(.4,-.38,.78,0)
ICONS=dict(LOUD=speaker(True),QUIET=speaker(False),MOON=moon,UP=arrow(90),DOWN=arrow(270),LEFT=arrow(180),RIGHT=arrow(0))
def label(name,w,h,items,font):
    k=90;im=Image.new('L',(int(w*k),int(h*k)),0);d=ImageDraw.Draw(im)
    for t,x,y,size,track in items:
        X,Y=(.5+x/w)*w*k,(.5-y/h)*h*k
        if t in ICONS:ICONS[t](d,X,Y,size*k,max(2,.085*k));continue
        f=ImageFont.truetype(font,int(size*k));ws=[f.getlength(c)+track*size*k for c in t];x0=X-(sum(ws)-track*size*k)/2;asc=f.getbbox('H',anchor='ls');mid=-(asc[1])/2
        for c,a in zip(t,ws):d.text((x0,Y+mid),c,font=f,fill=255,anchor='ls');x0+=a
    p=f'{OUT}label-{name}.png';im.save(p);return p
# One key: a plate with rounded edges, a slope rising from it, a rounded top with a slight dish.
def key(name,x,y,w,h,rgb,inkc,items,font,sss,inset=(.72,.72,.68),r0=.42,r1=1.05,H=1.2):
    ix,it,ib=inset;cy=y+(ib-it)/2;tw,th=w-2*ix,h-it-ib;dz=0;KEYS[name]=dict(box=(x,y,w,h),parts=[])
    m=material(name,rgb,.27,sss,label(name,w,h,items,font),inkc,(x,y,w,h),glow=((255,208,96),.6) if rgb[1]>120 and rgb[0]>rgb[2]*3 else ((255,140,62),.75) if rgb[0]>rgb[2]*3 else ((168,240,228),.5) if rgb[1]>rgb[0]*2 else ((120,117,112),.35) if rgb[0]<90 else None)
    R=[ring(x,y,w-.02,h-.02,r0,-1.6+dz),ring(x,y,w,h,r0,-.16+dz)]
    for i in range(1,9):
        a=math.pi/2*i/8;e=.14*(1-math.cos(a));R.append(ring(x,y,w-2*e,h-2*e,r0-e*.6,-.16+.16*math.sin(a)+dz))
    # from the plate up the slope: an S curve, plate outline turning into the top outline
    s0=min(.5,min(inset)-.17)
    for i in range(0,29):
        t=i/28;out=1-t;zz=H*(t*t*t*(t*(6*t-15)+10))
        ex=ix-s0+(s0)*0
        ax,at,ab=ix+.0-s0*out,it-s0*out,ib-s0*out
        ww,hh=w-2*ax,h-at-ab;R.append(ring(x,y+(ab-at)/2,ww,hh,r1+s0*out*.75,zz+dz))
    for i in range(1,15):  # gentle dish
        t=i/15;q=1-t;R.append(ring(x,cy,tw*q,th*q,r1*q,H-.075*(1-q*q)*1.0+dz))
    KEYS[name]['parts'].append(loft(name,R,m))
def area(loc,size,power,target=(0,0,0),col=(1,1,1)):
    from mathutils import Vector
    l=bpy.data.lights.new('a','AREA');l.shape='DISK';l.size=size;l.energy=power;l.color=col;o=bpy.data.objects.new('a',l);sc.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
import layout
if BUTTONS:   # the page's own two: loose keys of the same set, side by side in a strip
    layout.FW,layout.FH,layout.W,layout.H=18,6,3,1
    layout.KEYS=[dict(code='Key'+c,leg=c,x=x,y=0,w=layout.P-layout.G,h=layout.P-layout.G) for c,x in(('LOUD',-6),('QUIET',0),('MOON',6))]
from layout import FW,FH,P
x0,x1,y0,y1=layout.X(0)+.155,layout.X(layout.UW)-.155,layout.Y(layout.UH)+.155,layout.Y(0)-.155
for k in layout.KEYS:
    a,_,b=k['leg'].partition('|');b=b or ('|' if k['code']=='Backslash' else '');word=len(a)>1 and a not in ICONS
    if a in ICONS:it=[(a,0,-.02,.7,0)]
    elif word and b:it=[(a,0,.52,.84,0),(b,0,-.52,.84,0)]
    elif b:it=[(a,0,.66,1.08,0),(b,0,-.8,1.0,0)]
    else:it=[(a,0,0,.84 if word and k['w']<5.5 else .92 if word else 1.3,0)] if a else []
    cap,inkc=layout.COLOR(k['code']);key(k['code'],k['x'],k['y'],k['w'],k['h'],cap,inkc,it,HERE+'inter.ttf',.22 if k['code'] in layout.SPECIAL else .1)
# The case: one plate with an opening for each group, corners rounded, edges eased.
# r2: for corners that turn the other way, where the case stands out into an opening
def rounded(pts,r0,n=10,r2=None):
    out=[];N=len(pts);turn=lambda i:(pts[i][0]-pts[i-1][0])*(pts[(i+1)%N][1]-pts[i][1])-(pts[i][1]-pts[i-1][1])*(pts[(i+1)%N][0]-pts[i][0])
    way=sum(1 if turn(i)>0 else -1 for i in range(N))
    for i in range(N):
        r=r2 if r2 and turn(i)*way<0 else r0
        p,q,s=pts[i-1],pts[i],pts[(i+1)%N];u=[(p[0]-q[0]),(p[1]-q[1])];v=[(s[0]-q[0]),(s[1]-q[1])];lu,lv=math.hypot(*u),math.hypot(*v);u=[c/lu for c in u];v=[c/lv for c in v]
        c=(q[0]+(u[0]+v[0])*r,q[1]+(u[1]+v[1])*r)
        for j in range(n+1):
            a=math.pi/2*j/n;out.append((c[0]-v[0]*r*math.cos(a)-u[0]*r*math.sin(a),c[1]-v[1]*r*math.cos(a)-u[1]*r*math.sin(a)))
    return out
def grown(pts,m):   # square corners, moved outward by m (inward corners move the same way)
    q=[(layout.X(a),layout.Y(b)) for a,b in pts];N=len(q);area_=sum(q[i-1][0]*q[i][1]-q[i][0]*q[i-1][1] for i in range(N));s=1 if area_>0 else -1;out=[]
    for i in range(N):
        d=[0,0]
        for p,r in((q[i-1],q[i]),(q[i],q[(i+1)%N])):
            l=math.hypot(r[0]-p[0],r[1]-p[1]);d[0]+=s*(r[1]-p[1])/l*m;d[1]-=s*(r[0]-p[0])/l*m
        out.append((q[i][0]+d[0],q[i][1]+d[1]))
    return out
if not BUTTONS:
    BEV=.13;TOPZ=.12;cv=bpy.data.curves.new('case','CURVE');cv.dimensions='2D';cv.fill_mode='BOTH';cv.extrude=(TOPZ+2.55)/2-BEV;cv.bevel_depth=BEV;cv.bevel_resolution=6
    def cut(pts):
        s=cv.splines.new('POLY');s.points.add(len(pts)-1);s.use_cyclic_u=True
        for q,k in zip(s.points,pts):q.co=(k[0],k[1],0,1)
    cut(rounded([(x0-1.5+BEV,y0-1.5+BEV),(x1+1.5-BEV,y0-1.5+BEV),(x1+1.5-BEV,y1+1.5-BEV),(x0-1.5+BEV,y1+1.5-BEV)],1.9,24))
    for q in layout.HOLES:cut(rounded(grown(q,.225+BEV),.72+BEV,10,.42-BEV))
    co=bpy.data.objects.new('case',cv);sc.collection.objects.link(co);co.location.z=(TOPZ-2.55)/2;cv.materials.append(material('case',layout.CASE,.24,0,grain=.004,spec=.9,glow=((255,255,255),.9)))
    loft('well',[ring((x0+x1)/2,(y0+y1)/2,x1-x0+2,y1-y0+2,1,-2.5),ring(0,0,.1,.1,.02,-2.5)],material('well',(20,19,18),.7,grain=0))
    cx=x0+4.45;loft('pin',[ring(cx,y1+1.59,1.24,.5,.12,-2.5),ring(cx,y1+1.59,1.24,.5,.12,-.5),ring(cx,y1+1.59,1.1,.4,.1,-.4)],material('pin',layout.PIN,.4,.2))
table=loft('table',[ring(0,0,400,400,1,-2.6),ring(0,0,.1,.1,.02,-2.6)],material('table',(186,187,186),.8,grain=.02))
table.visible_camera=False;sc.render.film_transparent=True   # its light stays, the page makes the ground
# The same lamp as for the four keys, further off so that a whole board is lit evenly.
f=4;EX=0 if LIT else .64;area(tuple(94*f*v for v in LAMP),52*f,205000*f*f*EX,(0,0,0),(1,.988,.97));area((60*f,-40*f,60*f),60*f,14000*f*f*EX,(0,0,0),(.95,.97,1))
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(1,1,1,1);w.node_tree.nodes['Background'].inputs[1].default_value=0 if LIT else .10
D=400;c=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',c);sc.collection.objects.link(co);sc.camera=co;co.location=(0,0,D);c.sensor_width=36;c.sensor_fit='HORIZONTAL';c.lens=36*(D-.6)/FW;c.clip_end=900
sc.render.engine='CYCLES';cy_=sc.cycles;cy_.samples=SPP;cy_.use_denoising=True;cy_.denoiser='OPENIMAGEDENOISE';cy_.max_bounces=6
sc.render.resolution_x=W;sc.render.resolution_y=round(W*layout.H/layout.W);sc.view_settings.view_transform='Standard';sc.render.image_settings.file_format='PNG';sc.render.image_settings.color_mode='RGBA';sc.render.use_persistent_data=True
def shoot(file,crop=None):
    sc.render.filepath=OUT+file;sc.render.use_border=sc.render.use_crop_to_border=bool(crop)
    if crop:sc.render.border_min_x,sc.render.border_max_x,sc.render.border_min_y,sc.render.border_max_y=crop
    bpy.ops.render.render(write_still=True);print('SHOT',file,flush=True)
if BUTTONS:shoot(state+'.png')
elif state=='look':shoot('look.png')
elif state=='letters':   # they light nothing around them, so all keys can go down in one picture
    for n,d in enumerate((0,.6,1.2,1.5)):
        for k in layout.KEYS:
            for o in KEYS[k['code']]['parts']:o.location.z=-d
        shoot(f'letters-{n}.png')
elif state=='crop':shoot(sys.argv[5],tuple(map(float,sys.argv[4].split(','))))
else:
    cy_.samples=64;shoot('up.png');cy_.samples=SPP   # its outline shows, so it gets more
    for g in range(layout.GROUPS):
        for n,d in enumerate((.6,1.2,1.5),1):
            for k in layout.KEYS:
                for o in KEYS[k['code']]['parts']:o.location.z=-d if k['g']==g else 0
            shoot(f'g{g}-{n}.png')
    print('ALL',flush=True)
