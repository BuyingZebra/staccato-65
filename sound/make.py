# Makes ../data/takes.js, the sounds of the keys: python make.py "folder with the recordings"
# The recordings are the "Single Keys" of Keyboard Soundpack #1 by Unicae Games (CC0, free for any use):
# https://opengameart.org/content/keyboard-soundpack-1-typing-and-single-keystrokes
# Each take is the hit of a real key, made darker, on a dense low body. What follows a hit in a recording is
# mostly the room and the empty case around it, so that is damped away: it sounds hollow.
import base64,glob,os,sys,wave
import numpy as np
R=44100;OUT=32000
HERE=os.path.dirname(os.path.abspath(__file__));rng=np.random.default_rng(65)
# How the loudness is spread, in parts: from, to (Hz), the real key, the body
EDGES=[60,150,300,600,1200,2400,4800,9600,16000]
WANT=[.2,1.5,6,16,36,26,6,.5]
def read(p):
    w=wave.open(p);n=w.getsampwidth();raw=np.frombuffer(w.readframes(w.getnframes()),np.uint8).reshape(-1,n)
    v=sum(raw[:,i].astype(np.int64)<<8*i for i in range(n));v=np.where(v>=1<<8*n-1,v-(1<<8*n),v)/2**(8*n-1)
    assert w.getframerate()==R,p
    return v.reshape(-1,w.getnchannels()).mean(1)
def level(x):n=R//1000;m=len(x)//n;return np.sqrt((x[:m*n].reshape(m,n)**2).mean(1))
def cut(x,start,ms):
    a=max(0,int(start*R/1000));y=x[a:a+int(ms*R/1000)].copy();y=np.pad(y,(0,int(ms*R/1000)-len(y)))
    y[:16]*=np.linspace(0,1,16);n=int(R*.03);y[-n:]*=np.linspace(1,0,n)**2;return y
def pair(x):   # the press and the letting go, each from its first real hit, at most 4 ms before the hardest, so that it answers at once
    e=level(x);k=int(e.argmax());far=[i for i in range(len(e)) if abs(i-k)>=45]
    if not far:return
    o=max(far,key=lambda i:e[i])
    if e[o]<e.max()*.12:return
    a,b=sorted((k,o));return [cut(x,next(i for i in range(max(0,q-4),q+1) if e[i]>e[q]*.2),ms) for q,ms in((a,80),(b,60))]
def spread(x):
    f=np.abs(np.fft.rfft(x,8192))**2;fr=np.fft.rfftfreq(8192,1/R);return np.array([f[(fr>=a)&(fr<b)].sum() for a,b in zip(EDGES,EDGES[1:])])
def shape(x,gain):
    f=np.fft.rfft(x,16384);fr=np.maximum(np.fft.rfftfreq(16384,1/R),1);mid=np.sqrt(np.array(EDGES[:-1])*np.array(EDGES[1:]))
    return np.fft.irfft(f*10**np.interp(np.log(fr),np.log(mid),np.log10(gain),left=np.log10(gain[0]),right=-3))[:len(x)]
def dry(x,hit,ms):   # left alone up to the hit, then damped fast
    t=np.arange(len(x))/R*1000-hit-1.5;return x*np.exp(-np.maximum(t,0)/ms)
def body(ms,up):   # many low tones, close together, all starting as one push and damped at once
    t=np.arange(int(ms*R/1000))/R;y=0*t
    for n in range(40):
        p=(n+rng.random()*.9)/40;f=(190 if up else 145)*(950/145)**p
        y+=(.6+1.5*p*(1-.45*p))*rng.uniform(.8,1.2)*np.sin(2*np.pi*f*t+rng.uniform(-1.3,1.3))*np.exp(-t/((10 if up else 15)-6*p)*1000)*(1-np.exp(-t/.0009))
    return y
unit=lambda x:x/np.sqrt((x**2).sum())
pairs=[p for p in(pair(read(f)) for f in sorted(glob.glob(os.path.join(sys.argv[1],'*.wav')))) if p]
print(len(pairs),'usable of',len(glob.glob(os.path.join(sys.argv[1],'*.wav'))))
takes=[]
for side,under in((0,1.15),(1,.75)):
    real=[unit(p[side]) for p in pairs];mean=sum(spread(x) for x in real);gain=np.sqrt(np.array(WANT)/mean);gain=gain/gain.max();out=[]
    for x in real:
        x=shape(x,gain);hit=int(level(x).argmax());x=unit(dry(x,hit,8));low=body(len(x)/R*1000,side)
        low=np.concatenate([np.zeros(max(0,hit-1)*R//1000),low])[:len(x)]   # the body answers the hardest hit
        y=x+unit(low)*under;y[-960:]*=np.linspace(1,0,960)
        n=int(len(y)*OUT/R);f=np.fft.rfft(y);y=np.fft.irfft(f[:n//2+1],n)*n/len(y)
        out.append(unit(y))
    out.sort(key=lambda y:np.abs(y).max());takes.append(out[:14])   # the spikiest are left out
top=max(np.abs(y).max() for s in takes for y in s)
data=[[base64.b64encode((y/top*32000).astype('<i2').tobytes()).decode() for y in s] for s in takes]
open(HERE+'/../data/takes.js','w').write("'use strict';\n// Made by sound/make.py, not by hand. Real keys (CC0) with a low body: going down, coming up.\nconst TAKES={rate:%d,down:%s,up:%s};\n"%(OUT,*(str(d).replace(' ','') for d in data)))
print('takes.js',os.path.getsize(HERE+'/../data/takes.js')//1024,'KB')
