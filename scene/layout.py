# The keyboard: 65%, US, as on the NuPhy Halo65. One opening, with a tongue of the case left of the arrows.
L=lambda s:[('Key'+c,c,1) for c in s]
ROWS=[(0,0,[('Escape','esc',1)]+[(f'Digit{d}',f'{d}|{s}',1) for d,s in zip('1234567890','!@#$%^&*()')]+[('Minus','-|_',1),('Equal','=|+',1),('Backspace','backspace',2),('Insert','ins',1)]),
(0,1,[('Tab','tab',1.5)]+L('QWERTYUIOP')+[('BracketLeft','[|{',1),('BracketRight',']|}',1),('Backslash','\\||',1.5),('Delete','del',1)]),
(0,2,[('CapsLock','caps lock',1.75)]+L('ASDFGHJKL')+[('Semicolon',';|:',1),('Quote',"'|\"",1),('Enter','enter',2.25),('PageUp','page|up',1)]),
(0,3,[('ShiftLeft','shift',2.25)]+L('ZXCVBNM')+[('Comma',',|<',1),('Period','.|>',1),('Slash','/|?',1),('ShiftRight','shift',1.75),('ArrowUp','UP',1),('PageDown','page|down',1)]),
(0,4,[('ControlLeft','ctrl',1.25),('MetaLeft','win',1.25),('AltLeft','alt',1.25),('Space','',6.25),('AltRight','alt',1.25),('Fn','fn',1.25)]),
(13,4,[('ArrowLeft','LEFT',1),('ArrowDown','DOWN',1),('ArrowRight','RIGHT',1)])]
# Colours, taken by eye and sample from the owner's photo of the grey Halo65: keycap, then lettering.
LIGHT=((203,203,204),(92,91,97));DARK=((139,136,143),(226,225,228))
SPECIAL={'Escape':((66,176,164),(224,243,240)),'Enter':((206,44,20),(246,214,206)),'Space':((240,157,24),(80,50,0))}
CASE=(158,156,161);PIN=(250,110,40)
TYPES=lambda c:c.startswith(('Key','Digit')) or c in('Minus','Equal','BracketLeft','BracketRight','Backslash','Semicolon','Quote','Comma','Period','Slash')
COLOR=lambda c:SPECIAL.get(c) or (LIGHT if TYPES(c) else DARK)
P,G=5.21,.31                    # one key and its gap, measured from the picture, in its units
UW,UH=16,5
FW,FH=90,32;W,H=2400,853        # what the picture shows, and its size
X=lambda u:(u-UW/2)*P
Y=lambda u:(UH/2-u)*P-.25       # a little low, for the switch on top
KEYS=[]
for x,y,row in ROWS:
    for code,leg,w in row:KEYS.append(dict(code=code,leg=leg,x=X(x+w/2),y=Y(y+.5),w=w*P-G,h=P-G));x+=w
HOLES=[[(0,0),(16,0),(16,5),(13,5),(13,4),(12.5,4),(12.5,5),(0,5)]]
near=lambda a,b:abs(a['x']-b['x'])<(a['w']+b['w'])/2+1 and abs(a['y']-b['y'])<(a['h']+b['h'])/2+1
for k in KEYS:
    used={o.get('g') for o in KEYS if o is not k and near(k,o)};k['g']=next(i for i in range(9) if i not in used)
GROUPS=max(k['g'] for k in KEYS)+1
if __name__=='__main__':print(len(KEYS),'keys',GROUPS,'groups')
