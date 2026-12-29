# From the scene's pictures (scene/work) to the page's: pictures/, data/keys.js and icon.png.
import json,os,sys
from PIL import Image
import layout as l
HERE=os.path.dirname(os.path.abspath(__file__))+'/';WORK=HERE+'work/';ROOT=HERE+'../'
sx,sy=l.W/l.FW,l.H/l.FH
def rect(k):   # the key and half the gap around it, in whole pixels
    g=l.G/2;L=k['x']-k['w']/2-g;R=k['x']+k['w']/2+g;T=k['y']+k['h']/2+g;D=k['y']-k['h']/2-g;e=.6
    # beside the case, its lip too: a key that goes down changes its light
    if L<l.X(0)+.01:L-=e
    if R>l.X(l.UW)-.01:R+=e
    if T>l.Y(0)-.01:T+=e
    if D<l.Y(l.UH)+.01:D-=e
    if k['code']=='Fn':R+=e
    if k['code']=='ArrowLeft':L-=e
    x0,x1,y0,y1=(L+l.FW/2)*sx,(R+l.FW/2)*sx,(l.FH/2-T)*sy,(l.FH/2-D)*sy
    return [round(x0),round(y0),round(x1)-round(x0),round(y1)-round(y0)]
data=[]
for k in l.KEYS:
    c=k['code'];a,_,b=k['leg'].partition('|')
    if c=='Backslash':a,b='\\','|'
    p,q=(a.lower(),a) if c.startswith('Key') else (a,b) if len(a)==1 else {'Space':(' ',' '),'Enter':('\n','\n'),'Tab':('\t','\t')}.get(c,(None,None))
    data.append([c,p,q]+rect(k))
def sheet(up,name):   # one picture with every key down, put together from the pictures of the groups
    out=up.convert('RGB')
    for g in range(l.GROUPS):
        im=Image.open(WORK+name.format(g)).convert('RGB')
        for k in l.KEYS:
            if k['g']==g:x,y,w,h=rect(k);out.paste(im.crop((x,y,x+w,y+h)),(x,y))
    return out
def pictures():   # as rendered, before the ambient occlusion
    up=Image.open(WORK+'up.png').convert('RGBA');up.save(WORK+'plain-up.png')
    for n in(1,2,3):sheet(up,f'g{{}}-{n}.png').save(WORK+f'plain-down-{n}.png')
def shade(strength=.45):   # the ambient occlusion, multiplied in; its strength can be changed without rendering
    import numpy as np
    rest=Image.open(WORK+'ao-up.png').convert('RGBA');clear=np.asarray(rest.getchannel('A'))==0
    for n,name in enumerate(('up','down-1','down-2','down-3')):
        ao=np.asarray((sheet(rest,f'ao-g{{}}-{n}.png') if n else rest).convert('L')).astype(float)/255;ao[clear]=1
        im=Image.open(WORK+f'plain-{name}.png');a=np.asarray(im.convert('RGB')).astype(float)*(1-strength*(1-ao))[...,None]
        o=Image.fromarray(np.clip(a+.5,0,255).astype('uint8'))
        if n==0:o.putalpha(im.getchannel('A'))
        o.save(ROOT+f'pictures/{name}.webp',quality=91,method=6)
def dark(level=.79):   # the light pictures, evenly turned down, with the lettering lit and a little bloom
    import numpy as np
    from PIL import ImageFilter
    for n,name in enumerate(('up','down-1','down-2','down-3')):
        im=Image.open(ROOT+f'pictures/{name}.webp');a=np.asarray(im.convert('RGB')).astype(float)*level
        m=np.clip(np.asarray(Image.open(WORK+f'letters-{n}.png').convert('L')).astype(float)/255*1.15,0,1)
        a=a*(1-m[...,None])+np.array([255,252,247])*m[...,None];glow=Image.fromarray((m*255).astype('uint8'))
        for r,w in((4,.42),(12,.5),(27,.28)):a=255-(255-a)*(255-np.asarray(glow.filter(ImageFilter.GaussianBlur(r))).astype(float)[...,None]*w)/255
        o=Image.fromarray(np.clip(a,0,255).astype('uint8'))
        if n==0:o.putalpha(im.convert('RGBA').getchannel('A'))
        o.save(ROOT+f'pictures/dark-{name}.webp',quality=89,method=6)
def icon():   # the esc key, on the page's grey
    x,y,w,h=rect(l.KEYS[0]);s=l.P*sx;cx,cy=(l.KEYS[0]['x']+l.FW/2)*sx,(l.FH/2-l.KEYS[0]['y'])*sy
    im=Image.open(ROOT+'pictures/up.webp').convert('RGB').crop(tuple(round(v) for v in(cx-s*.5,cy-s*.5,cx+s*.5,cy+s*.5)));im.resize((180,180),3).save(ROOT+'icon.png')
def keys():
    rows=json.dumps(data,separators=(',',':')).replace('=[[','=[\n[').replace('],[','],\n[').replace('[[','[\n[',1)
    open(ROOT+'data/keys.js','w').write('// Made by scene/build.py: code, what it types, what it types with shift, and its place in the picture.\nconst KEYBOARD='+rows+';\n')
if __name__=='__main__':
    if '--keys' not in sys.argv:pictures()
    shade();keys();icon();dark()
