import re
# What the keys do on the sheet: with a real keyboard, the mouse and a thumb. python tests/sheet_check.py (needs playwright)
import functools,http.server,os,threading
from playwright.sync_api import sync_playwright
ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..');O=os.environ.get('SHOTS')
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
v=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=ROOT));threading.Thread(target=v.serve_forever,daemon=True).start();u=f'http://127.0.0.1:{v.server_port}/'
with sync_playwright() as p:
    b=p.chromium.launch();F=[]
    def page(w,h,t):
        c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=2 if O else 1,has_touch=t,is_mobile=t,service_workers='block');c.grant_permissions(['clipboard-read','clipboard-write'],origin=u)
        g=c.new_page();g.on('pageerror',lambda e:F.append(str(e)));g.goto(u);g.wait_for_timeout(500);return g
    def lined_up(g):   # the version with the text, the debug icon with the moon: both drawings end 4/24 before their edge
        x=g.evaluate("""(()=>{const up=innerHeight>innerWidth&&innerWidth<=600,at=s=>{const r=document.querySelector(s).getBoundingClientRect();return up?[r.top,r.bottom]:[r.left,r.right]},end=s=>{const [a,b]=at(s);return b-(b-a)/6};
        return [at('#version')[0]-at('.text')[0],end('#debug svg')-end('#dark svg')]})()""");assert max(map(abs,x))<.7,('footer',x)
    val=lambda g:g.evaluate('Sheet.value()');sel=lambda g:g.evaluate('Sheet.selected()')
    def put(g,s):g.evaluate("s=>{Sheet.setOver(false);Sheet.selectAll();Sheet.erase(true);if(s)Sheet.write(s)}",s)
    def eq(a,b,what):assert a==b,(what,a,b)
    # ---- the ground: from edge to edge, and nothing on it is cut off
    import io,numpy as np;from PIL import Image
    shot=lambda g:np.asarray(Image.open(io.BytesIO(g.screenshot())).convert('RGB')).astype(int)
    for w,h,t,safe in((1300,850,False,{}),(1920,1200,False,{}),(393,793,True,{'bottom':34}),(393,852,True,{'top':59,'bottom':34}),(852,393,True,{'left':59,'right':59,'bottom':21}),(393,660,True,{})):
        g=page(w,h,t);g.context.new_cdp_session(g).send('Emulation.setSafeAreaInsetsOverride',{'insets':safe});g.add_style_tag(content='#instrument>*>*,#sheet,#footer{visibility:hidden}#board::before{visibility:visible}');g.wait_for_timeout(150)
        for dark in(False,True):
            if dark:g.evaluate("document.documentElement.classList.add('dark')");g.wait_for_timeout(700)
            a=shot(g);box=g.locator('#board').bounding_box();x,y,q,r=(round(box[k]*(2 if O else 1)) for k in('x','y','width','height'))
            m=np.ones(a.shape[:2],bool);m[max(0,y):y+r,max(0,x):x+q]=False   # under the board nobody sees it
            # A line is a sudden break that runs on. A shadow may be steep, but bends slowly, and steps of 1 are rounding.
            def line(a,m):
                breaks=(a[2:]-2*a[1:-1]+a[:-2]).mean(2)*(m[2:]&m[:-2]);run=np.cumsum(np.pad(breaks,((0,0),(1,0))),1)
                return abs(run[:,40:]-run[:,:-40]).max()/40
            down,across=line(a,m),line(a.swapaxes(0,1),m.T)
            assert max(down,across)<4,('a line on the ground',w,h,dark,down,across)
            if O:print(w,h,dark,round(down,2),round(across,2))
            if t and h>w and not safe.get('top'):assert np.ptp(a[0],0).max()<=1,('a line below the clock',np.ptp(a[0],0))
        g.close()
    print('the ground: pass')
    # ---- on a phone the sheet and the case stand in the middle of the area, which is the screen without the strip of the
    # camera. `strip`: what of it lies outside the page. Held any way, the case is at the same place on the glass.
    glass={}
    for name,w,h,strip,safe,angle in(('home',393,793,59,{'bottom':34},0),('home',393,852,0,{'top':59,'bottom':34},0),('home',852,393,0,{'left':59,'right':59,'bottom':21},90),('home',852,393,0,{'left':59,'right':59,'bottom':21},-90),
        ('max',440,894,62,{'bottom':34},0),('max',956,440,0,{'left':62,'right':62,'bottom':21},90),('safari',393,660,0,{},0),('short',734,340,0,{},90),('se',667,375,0,{},90),('se up',375,647,0,{},0)):
        g=page(w,h,True);g.context.new_cdp_session(g).send('Emulation.setSafeAreaInsetsOverride',{'insets':safe})
        g.add_init_script(f"Object.defineProperty(window,'orientation',{{value:{angle}}})");g.reload();g.wait_for_timeout(300);lined_up(g)
        x=g.evaluate("""strip=>{const up=innerHeight>innerWidth,at=s=>{const r=document.querySelector(s).getBoundingClientRect();return up?{x:r.top+strip,y:innerWidth-r.right,w:r.height,h:r.width}:{x:r.left,y:r.top,w:r.width,h:r.height}};
        const b=at('#board'),t=at('#sheet'),f=at('#footer'),a=at('#area'),k=b.w/2400,H=up?innerWidth:innerHeight,end=b.y+816*k;
        return {area:a.x,wide:a.w,left:b.x+54*k-a.x,right:a.x+a.w-b.x-2346*k,above:t.y,between:b.y+51*k-t.y-t.h,below:H-end,overFooter:f.y-end,underFooter:H-f.y-f.h,case:b.w*.955}}""",strip)
        if O:print(name,w,h,angle,{k:round(v,1) for k,v in x.items()})
        assert abs(x['left']-x['right'])<1.1 and abs(x['above']-x['below'])<1.1 and x['left']>9 and min(x['overFooter'],x['underFooter'])>2,('not in the middle',name,w,h,x)
        here=(x['area'] if angle!=-90 else w-x['area']-x['wide'],x['wide'],x['left'],x['above'],x['between'],x['case'])
        long=max(w,h)+strip;cam=strip or max(safe.get('top',0),safe.get('left',0));assert abs(here[0]-cam)<.6 and abs(here[1]-(long-cam))<.6,('the area is not the rest of the screen',name,here)
        was=glass.setdefault(name,here);assert max(abs(p-q) for p,q in zip(was,here))<1.1,('another place on the glass',name,was,here)
        g.close()
    print('in the middle: pass')
    # ---- an iPhone that runs the page on under the clock, but leaves 62 of its 874 px at the bottom out of reach: all of it is
    # seen, in the middle of what is left, and the ground ends in the colour that the phone has in that strip
    g=page(402,812,True);g.context.new_cdp_session(g).send('Emulation.setSafeAreaInsetsOverride',{'insets':{'top':62,'bottom':34}});g.add_style_tag(content=':root{--tall:874px!important}')
    for dark in(False,True):
        if dark:g.evaluate("document.documentElement.classList.add('dark')")
        g.wait_for_timeout(700);x=g.evaluate("['#board','#sheet','#footer','#debug','#area'].map(s=>{const r=document.querySelector(s).getBoundingClientRect();return [r.top,r.bottom]})");k=(x[0][1]-x[0][0])/2400
        assert all(p>=0 and q<=812.5 for p,q in x[1:]) and abs((x[0][0]+54*k-62)-(812-x[0][0]-2346*k))<1.1,('cut off at the bottom',x)
        a=shot(g);want=[int(v) for v in re.findall(r'\d+',g.evaluate("getComputedStyle(document.documentElement).backgroundColor"))[:3]];assert abs(a[-1]-want).max()<=2,('an edge above the strip at the bottom',abs(a[-1]-want).max())
    O and g.screenshot(path=f'{O}/strip.png');g.close();print('a strip at the bottom that no page can reach: pass')
    # ---- a real keyboard
    g=page(1300,850,False);lined_up(g);k=g.keyboard.press
    def do(start,keys,want,picked=''):
        put(g,start)
        for x in keys.split():k(x);g.wait_for_timeout(15)
        eq(val(g),want,(start,keys));eq(sel(g),picked,(start,keys,'selected'))
    g.keyboard.type('Hi there! 100% "ok" (yes)\nnext',delay=5);eq(val(g),'Hi there! 100% "ok" (yes)\nnext','typing')
    do('one two','Control+a','one two','one two');do('one two','Control+a x','x');do('one two','Control+Backspace','one ')
    do('one two','Shift+ArrowLeft Shift+ArrowLeft Shift+ArrowLeft','one two','two');do('one two','Control+Shift+ArrowLeft Delete','one ')
    do('one two','Control+Shift+ArrowLeft Control+c End Control+v','one twotwo');do('one two','Control+Shift+ArrowLeft Control+x Home Control+v','twoone ')
    do('one two','Home Insert X Y Insert Z','XYZe two');do('one two','Control+a Escape a','one twoa')
    do('ab\ncd','ArrowUp x','abx\ncd');do('ab\ncd','Home ArrowUp ArrowUp x','xab\ncd');do('ab\ncd','PageUp ArrowDown x','ab\nxcd');do('ab\ncd','Control+Home Shift+End','ab\ncd','ab')
    do('ab\n','x','ab\nx');do('ab\n\n','ArrowUp x','ab\nx\n');do('abc','ArrowLeft Enter','ab\nc')
    do('','a b c Control+z','');do('','a b c Control+z Control+y','abc');do('ab','Backspace Control+z','ab');do('one two','Control+a Delete Control+z Control+Shift+z','')
    put(g,'x');g.evaluate("navigator.clipboard.writeText('a\\r\\nb')");k('Control+v');g.wait_for_timeout(60);eq(val(g),'xa\nb','paste from elsewhere')
    # up and down go by the rows as they are seen, and keep their place over a short one
    put(g,'w'*30+' '+'i'*200+' '+'m'*60);k('ArrowUp');k('ArrowDown');k('x');assert val(g).endswith('mx');put(g,'a long line here\nab\nanother long line');k('ArrowUp');k('ArrowUp');k('x');eq(val(g).split('\n')[1],'ab','kept its place');assert 'x' in val(g).split('\n')[0]
    print('a real keyboard: pass')
    # ---- the mouse on the sheet
    put(g,'one two three');X=lambda s,at:g.evaluate("([s,at])=>{const n=document.querySelector('.text div').firstChild,i=n.data.indexOf(s)+at,r=document.createRange();r.setStart(n,i);r.setEnd(n,i+1);const b=r.getBoundingClientRect();return [b.left+1,b.top+b.height/2]}",[s,at])
    g.mouse.click(*X('two',0));k('x');eq(val(g),'one xtwo three','click');put(g,'one two three');g.wait_for_timeout(400)
    g.mouse.move(*X('two',0));g.mouse.down();g.mouse.move(*X('three',2),steps=4);g.mouse.up();eq(sel(g),'two th','drag');g.wait_for_timeout(400)
    g.mouse.dblclick(*X('two',1));eq(sel(g),'two','two clicks');O and g.screenshot(path=O+'/sheet-computer.png');g.wait_for_timeout(400)
    put(g,'\n'.join(str(n) for n in range(30)));assert g.evaluate('typed.scrollTop')>300;k('PageUp');eq(g.evaluate('typed.scrollTop'),0,'in sight');print('the mouse on the sheet: pass')
    # ---- a thumb on the board, the phone upright and on its side
    for name,w,h in(('upright',393,793),('on its side',852,393)):
        g=page(w,h,True);lined_up(g);K={c[0]:c for c in g.evaluate('KEYBOARD')}
        s=g.context.new_cdp_session(g)
        def at(code,n):
            q=g.locator('#board canvas').bounding_box();c=K[code];x=(c[3]+c[5]/2)/2400;y=(c[4]+c[6]/2)/853
            return {'id':n,'x':q['x']+q['width']*(1-y if q['height']>q['width'] else x),'y':q['y']+q['height']*(x if q['height']>q['width'] else y)}
        def touch(kind,*some):s.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':list(some)});g.wait_for_timeout(35)
        down=lambda:g.evaluate("KEYBOARD.map(k=>k[0]).filter(c=>Board.key(c).holds.size).join()")
        def tap(*groups):   # 'ShiftLeft+ControlLeft+KeyZ': the first ones held, the last one pressed
            for group in groups:
                held=[]
                for n,code in enumerate(group.split('+')):held.append(at(code,n));touch('touchStart',*held)
                assert set(down().split(','))==set(group.split('+')),(group,down())
                while held:touch('touchEnd',held.pop())
                eq(down(),'','nothing stays down by itself')
        def do(start,codes,want,picked=''):
            put(g,start);tap(*codes.split());g.wait_for_timeout(120);eq(val(g),want,(name,start,codes));eq(sel(g),picked,(name,start,codes,'selected'))
        do('one two','ControlLeft+KeyA','one two','one two');do('one two','ControlLeft+KeyA KeyX','x');do('one two','ControlLeft+KeyA ControlLeft+KeyC ArrowRight ControlLeft+KeyV','one twoone two')
        do('one two','ControlLeft+KeyA ControlLeft+KeyX','');do('one two','ControlLeft+KeyV','one twoone two');do('one two','ControlLeft+Backspace','one ')
        do('one','Fn+ArrowLeft Insert KeyA KeyB','abe');do('one','Insert ArrowLeft KeyA Insert KeyB','onab');do('ab','KeyC ControlLeft+KeyZ','ab');do('ab','KeyC ControlLeft+KeyZ ControlLeft+KeyY','abc')
        do('ab','ShiftLeft KeyC','abc');do('ab','ShiftLeft+KeyC KeyD','abCd');do('ab','ShiftLeft+ArrowLeft ShiftLeft+ArrowLeft Backspace','');do('ab','Fn+Escape','ab`');do('ab','KeyC ControlLeft+KeyZ ShiftLeft+ControlLeft+KeyZ','abc')
        put(g,'one two');A,B=at('ShiftLeft',0),at('ArrowLeft',1);touch('touchStart',A)
        for _ in range(3):touch('touchStart',A,B);touch('touchEnd',B);eq(down(),'ShiftLeft','held on')
        touch('touchEnd');eq(sel(g),'two','shift held for three arrows');eq(down(),'','let go')
        A=at('ControlLeft',0);touch('touchStart',A);g.wait_for_timeout(700);eq(down(),'ControlLeft','held for long');touch('touchEnd');eq(down(),'','let go')
        put(g,'Select all of this\nwith ctrl and A');g.wait_for_timeout(100);tap('ControlLeft+KeyA');O and g.screenshot(path=O+f'/sheet-{name.replace(" ","-")}.png')
        # nothing here that a phone would take for a place to write
        assert g.evaluate("!document.querySelector('input,textarea,[contenteditable]')&&getComputedStyle(typed).webkitUserSelect==='none'")
        put(g,'one two three');n=g.evaluate("(()=>{const n=document.querySelector('.text div').firstChild,r=document.createRange();r.setStart(n,4);r.setEnd(n,5);const b=r.getBoundingClientRect();return innerHeight>innerWidth?[b.left+b.width/2,b.top+1]:[b.left+1,b.top+b.height/2]})()")
        g.touchscreen.tap(*n);g.wait_for_timeout(60);tap('KeyX');eq(val(g),'one xtwo three',name+' tap in the text')
        print('a thumb,',name+': pass')
    assert not F,F;b.close()
