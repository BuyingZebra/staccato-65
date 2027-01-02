# The light and the shapes for live/, the trial with four keys that are drawn live. For Blender 5 as a Python module:
#   python scene/live.py samples [size]        about 10 minutes; writes live/light.webp, live/ground.webp and live/shapes.bin
# The keys, the colours and the lamps are those of scene.py and layout.py. What is calculated here is only how much light
# reaches each spot, in colour, bounced light included: with all keys up, and with each key at each depth.
import sys,os,struct,numpy as np
HERE=os.path.dirname(os.path.abspath(__file__))+'/';SAMPLES=int(sys.argv[1]);SIZE=int(sys.argv[2]) if len(sys.argv)>2 else 160
sys.path.insert(0,HERE);sys.argv=['scene.py','live','100',str(SAMPLES)];__file__=HERE+'scene.py'
source=open(__file__).read();exec(source[:source.index('\nimport layout\n')])
from layout import P,G,LIGHT,DARK,SPECIAL,CASE
LIVE=HERE+'../live/';os.makedirs(LIVE,exist_ok=True)
DEPTHS=(.3,.6,.9,1.2,1.5);STRONG=1.6   # the light is stored as the root of its strength, STRONG at most
PLACES=[('KeyC',-P/2,P/2,LIGHT,'C'),('KeyV',P/2,P/2,LIGHT,'V'),('AltLeft',-P/2,-P/2,DARK,'alt'),('Space',P/2,-P/2,SPECIAL['Space'],'')]
def plain(name,rgb):
    m=bpy.data.materials.new(name);m.use_nodes=True;N,L=m.node_tree.nodes,m.node_tree.links
    b=N.new('ShaderNodeBsdfDiffuse');b.inputs['Color'].default_value=lin(rgb);L.new(b.outputs[0],N['Material Output'].inputs['Surface']);N.active=N.new('ShaderNodeTexImage');return m
# The place of each spot in the picture of the light: from the middle of the top outwards, as far as it is over the surface. No seams.
def unwrap(o,n,weight=lambda z:1):
    v=np.array([p.co for p in o.data.vertices]);R=v.reshape(-1,n,3);step=np.linalg.norm(np.diff(R,axis=0),axis=2).mean(1)*[weight(z) for z in (R[:-1,0,2]+R[1:,0,2])/2]
    last=np.linalg.norm(R[-1]-R[-1].mean(0),axis=1).mean();way=np.append(np.cumsum(step[::-1])[::-1],0)+last;way/=way[0]
    q=R[0,:,:2]-R[0,:,:2].mean(0);q/=abs(q).max();uv=(.5+.485*q[None]*way[:,None,None]).reshape(-1,2)
    lay=o.data.uv_layers.new(name='light')
    for l in o.data.loops:lay.data[l.index].uv=uv[l.vertex_index]
    return uv
# The direction of each point: that of the faces around it, the large ones most, so that what is flat looks flat right up to its rounded edge.
def even(o):
    m=o.data;m.calc_loop_triangles();v=np.array([p.co for p in m.vertices]);t=np.array([t.vertices for t in m.loop_triangles]);f=np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]]);n=np.zeros_like(v)
    for i in range(3):np.add.at(n,t[:,i],f)
    n/=np.maximum(np.linalg.norm(n,axis=1),1e-12)[:,None];m.normals_split_custom_set_from_vertices(n.tolist());return n
objects=[];shapes={}
for code,x,y,(cap,_),_ in PLACES:
    key(code,0,0,P-G,P-G,cap,(0,0,0),[],HERE+'inter.ttf',0);o=KEYS[code]['parts'][0];o.data.materials.clear();o.data.materials.append(plain(code,cap));uv=unwrap(o,100,lambda z:.35 if z<-.2 else 1);o.location=(x,y,0);objects.append(o)
    shapes['key']=(o,uv,even(o))
# The case: rounded well at its outer edge, less at the opening, and a gap around the keys.
half=P-G/2+.225;out=half+1.55;T=.12;q=[math.pi/2*i/12 for i in range(13)];E,F,B=.55,.8,.2
R=[ring(0,0,2*out,2*out,2.1,-2.55)]+[ring(0,0,2*(out-E*(1-math.cos(a))),2*(out-E*(1-math.cos(a))),2.1-E*(1-math.cos(a)),T-F+F*math.sin(a)) for a in q]
R+=[ring(0,0,2*(half+B*(1-math.sin(a))),2*(half+B*(1-math.sin(a))),.6+B*(1-math.sin(a)),T-B+B*math.cos(a)) for a in q]+[ring(0,0,2*half,2*half,.6,z) for z in(-.6,-1.2,-2.5)]
case=loft('case',R,plain('case',CASE),cap=False);shapes['case']=(case,unwrap(case,100,lambda z:.5 if z<-1 else 1),even(case));objects.append(case)
loft('well',[ring(0,0,2*half+.4,2*half+.4,.6,-2.5),ring(0,0,.1,.1,.02,-2.5)],plain('well',(20,19,18)))
ground=loft('ground',[ring(0,0,400,400,1,-2.6),ring(0,0,.1,.1,.02,-2.6)],plain('ground',(186,187,186)))
spot=bpy.data.meshes.new('spot');S=40;spot.from_pydata([(-S/2,-S/2,-2.59),(S/2,-S/2,-2.59),(S/2,S/2,-2.59),(-S/2,S/2,-2.59)],[],[(0,1,2,3)]);spot=bpy.data.objects.new('spot',spot);sc.collection.objects.link(spot);spot.data.materials.append(plain('spot',(186,187,186)))
l=spot.data.uv_layers.new(name='light')
for i,p in enumerate(((0,0),(1,0),(1,1),(0,1))):l.data[i].uv=p
f=4;EX=.64;area(tuple(94*f*v for v in LAMP),52*f,205000*f*f*EX,(0,0,0),(1,.988,.97));area((60*f,-40*f,60*f),60*f,14000*f*f*EX,(0,0,0),(.95,.97,1))
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(1,1,1,1);w.node_tree.nodes['Background'].inputs[1].default_value=.10
sc.render.engine='CYCLES';sc.cycles.samples=SAMPLES;sc.cycles.max_bounces=6;sc.cycles.seed=7;b=sc.render.bake;b.use_pass_color=False;b.margin=8;b.margin_type='EXTEND'
def light(o,size):
    im=bpy.data.images.new('l',size,size,float_buffer=True);im.colorspace_settings.name='Non-Color';N=o.data.materials[0].node_tree.nodes;N.active.image=im
    for p in sc.objects:p.select_set(p==o)
    bpy.context.view_layer.objects.active=o;bpy.ops.object.bake(type='DIFFUSE');a=np.array(im.pixels[:],dtype=np.float32).reshape(size,size,4)[...,:3];bpy.data.images.remove(im);return a
def soft(a,s=.8):
    k=np.exp(-.5*(np.arange(-3,4)/s)**2);k/=k.sum()
    for ax in(0,1):a=sum(w*np.take(a,np.clip(np.arange(a.shape[ax])+i-3,0,a.shape[ax]-1),ax) for i,w in enumerate(k))
    return a
def stored(a):return (np.sqrt(np.clip(a/STRONG,0,1))*255+.5).astype('uint8')
# One row for each part: at rest, then the first key at each depth, the second key, and so on. The top row of a picture is y=1 in Blender.
rest=[light(o,SIZE) for o in objects];rows=[[a] for a in rest]
for i in range(4):
    for d in DEPTHS:
        objects[i].location.z=-d
        for o,row in zip(objects,rows):row.append(light(o,SIZE))
        print('LIGHT',i,d,flush=True)
    objects[i].location.z=0
sheet=np.concatenate([np.concatenate([stored(soft(a)) for a in row],1) for row in rows],0)
Image.fromarray(sheet).save(LIVE+'light.webp',quality=96,method=6);np.save(OUT+'live.npy',np.array(rows,dtype=np.float16))
a=soft(light(spot,256),1.2);open_=np.median(np.concatenate([a[:6].reshape(-1,3),a[-6:].reshape(-1,3)]),0);print('OPEN',open_,'TOP',[r[SIZE//2,SIZE//2].round(3).tolist() for r in rest])
Image.fromarray((np.clip(a/open_,0,1).mean(2)*255+.5).astype('uint8')).save(LIVE+'ground.webp',quality=95,method=6)
# The shapes: for each the number of points and of corners, then place, direction and place in the light, then the corners by threes.
with open(LIVE+'shapes.bin','wb') as file:
    for name in('key','case'):
        o,uv,n=shapes[name];n=n.astype('<f4');o.data.calc_loop_triangles();v=np.array([p.co for p in o.data.vertices],'<f4');t=np.array([t.vertices for t in o.data.loop_triangles],'<u2')
        file.write(struct.pack('<II',len(v),t.size)+v.tobytes()+n.tobytes()+uv.astype('<f4').tobytes()+t.tobytes()+(b'\0\0' if t.size%2 else b''))
print('DONE',sheet.shape)
# The lettering, as the distance to its edge (white inside), so that it stays sharp however near one comes: C, V and alt side by side, each 2.6 units wide.
import numpy as np
def distance(inside):   # to the nearest spot of the other kind, in pixels, worked out line by line
    big=1e6;h,w=inside.shape;f=np.where(inside,big,0.);x=np.arange(w)
    for ax in(0,1):
        f=np.moveaxis(f,ax,0);n=len(f);o=np.full_like(f,big)
        for k in range(-64,65):
            a,b=max(0,-k),min(n,n-k);o[a:b]=np.minimum(o[a:b],f[a+k:b+k]+k*k)
        f=np.moveaxis(o,0,ax)
    return np.sqrt(f)
cells=[]
for t,size in(('C',1.3),('V',1.3),('alt',.84)):
    k=640;im=Image.new('L',(k,k),0);d=ImageDraw.Draw(im);u=k/2.6;font=ImageFont.truetype(HERE+'inter.ttf',size*u);d.text((k/2-font.getlength(t)/2,k/2-font.getbbox('H',anchor='ls')[1]/2),t,font=font,fill=255,anchor='ls')
    a=np.asarray(im)>127;s=distance(a)-distance(~a);s=s[::-1].reshape(160,4,160,4).mean((1,3));cells.append((np.clip(.5+s/64,0,1)*255+.5).astype('uint8'))
Image.fromarray(np.concatenate(cells,1)).save(LIVE+'letters.png')
