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
def icon():   # the esc key, on the page's grey
    x,y,w,h=rect(l.KEYS[0]);s=l.P*sx;cx,cy=(l.KEYS[0]['x']+l.FW/2)*sx,(l.FH/2-l.KEYS[0]['y'])*sy
    im=Image.open(ROOT+'pictures/up.webp').convert('RGB').crop(tuple(round(v) for v in(cx-s*.5,cy-s*.5,cx+s*.5,cy+s*.5)));im.resize((180,180),3).save(ROOT+'icon.png')
def keys():
    rows=json.dumps(data,separators=(',',':')).replace('=[[','=[\n[').replace('],[','],\n[').replace('[[','[\n[',1)
    open(ROOT+'keys.js','w').write('// Made by scene/build.py: code, what it types, what it types with shift, and its place in the picture.\nconst KEYBOARD='+rows+';\n')
if __name__=='__main__':
    if '--keys' not in sys.argv:pictures()
    keys();icon()
