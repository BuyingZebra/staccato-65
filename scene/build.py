# From the scene's pictures (scene/work) to the page's: pictures/, keys.js and icon.png.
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
def pictures():
    up=Image.open(WORK+'up.png').convert('RGBA');up.save(ROOT+'pictures/up.webp',quality=90,method=6);base=up.convert('RGB')
    for n in(1,2,3):
        sheet=base.copy()
        for g in range(l.GROUPS):
            im=Image.open(WORK+f'g{g}-{n}.png').convert('RGB')
            for k in l.KEYS:
                if k['g']==g:x,y,w,h=rect(k);sheet.paste(im.crop((x,y,x+w,y+h)),(x,y))
        sheet.save(ROOT+f'pictures/down-{n}.webp',quality=88,method=6)
def lit(im,letters,level=.79,scale=1):   # a light picture, evenly turned down, with the lettering lit and a little bloom
    import numpy as np
    from PIL import ImageFilter
    a=np.asarray(im.convert('RGB')).astype(float)*level;m=np.clip(np.asarray(letters.convert('L')).astype(float)/255*1.15,0,1)
    a=a*(1-m[...,None])+np.array([255,252,247])*m[...,None];glow=Image.fromarray((m*255).astype('uint8'))
    for r,w in((4,.42),(12,.5),(27,.28)):a=255-(255-a)*(255-np.asarray(glow.filter(ImageFilter.GaussianBlur(r*scale))).astype(float)[...,None]*w)/255
    return Image.fromarray(np.clip(a,0,255).astype('uint8'))
def dark():
    for n,name in enumerate(('up','down-1','down-2','down-3')):
        im=Image.open(ROOT+f'pictures/{name}.webp');o=lit(im,Image.open(WORK+f'letters-{n}.png'))
        if n==0:o.putalpha(im.convert('RGBA').getchannel('A'))
        o.save(ROOT+f'pictures/dark-{name}.webp',quality=89,method=6)
def buttons():
    im=Image.open(WORK+'buttons.png').convert('RGBA')
    o=lit(im,Image.open(WORK+'buttons-lit.png'),scale=im.width/18/(2400/90));o.putalpha(im.getchannel('A'))
    for x,name in((im,'buttons'),(o,'dark-buttons')):x.save(ROOT+f'pictures/{name}.webp',quality=92,method=6)
def icon():   # the esc key, on the page's grey
    x,y,w,h=rect(l.KEYS[0]);s=l.P*sx;cx,cy=(l.KEYS[0]['x']+l.FW/2)*sx,(l.FH/2-l.KEYS[0]['y'])*sy
    im=Image.open(ROOT+'pictures/up.webp').convert('RGB').crop(tuple(round(v) for v in(cx-s*.5,cy-s*.5,cx+s*.5,cy+s*.5)));im.resize((180,180),3).save(ROOT+'icon.png')
def keys():
    rows=json.dumps(data,separators=(',',':')).replace('=[[','=[\n[').replace('],[','],\n[').replace('[[','[\n[',1)
    open(ROOT+'keys.js','w').write('// Made by scene/build.py: code, what it types, what it types with shift, and its place in the picture.\nconst KEYBOARD='+rows+';\n')
if __name__=='__main__':
    if '--keys' not in sys.argv:pictures()
    keys();icon();dark();buttons()
