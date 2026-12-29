# Types on the page in a real browser and prints what the keys did. Needs Playwright.
import functools,http.server,threading,os
ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..');O=os.environ.get('SHOTS')
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=ROOT));threading.Thread(target=sv.serve_forever,daemon=True).start();u=f'http://127.0.0.1:{sv.server_port}/'

# which keys are not at rest: any ink inside their place on the canvas
DOWN="""()=>{const c=document.querySelector('#board canvas').getContext('2d');return KEYBOARD.filter(k=>c.getImageData(k[3]+(k[5]>>1),k[4]+(k[6]>>1),1,1).data[3]>200).map(k=>k[0]).join()}"""
import hashlib,re
for f,v in re.findall(r'"([\w-]+\.(?:css|js))(?:\?v=(\w+))?"',open(ROOT+'/index.html').read()):
    assert v==hashlib.sha256(open(ROOT+'/'+f,'rb').read()).hexdigest()[:8],f+' changed: run python stamp.py'
with sync_playwright() as p:
    b=p.chromium.launch();g=b.new_context(viewport={'width':1366,'height':850},device_scale_factor=1.5).new_page();F=[];g.on('pageerror',lambda e:F.append(str(e)));g.on('response',lambda r:r.status>=400 and F.append(r.url));g.goto(u);g.wait_for_timeout(900)
    print('ready to type',g.evaluate('document.activeElement.id'),'| scroll',g.evaluate('[document.documentElement.scrollHeight,innerHeight,document.documentElement.scrollWidth]'),'| key pitch px',g.evaluate("(KEYBOARD.find(k=>k[0]=='KeyS')[3]-KEYBOARD.find(k=>k[0]=='KeyA')[3])*document.querySelector('#board').clientWidth/2400"));down=lambda:g.evaluate(DOWN);val=lambda:g.evaluate("typed.value");codes=g.evaluate("KEYBOARD")
    g.click('#typed');bad=[]
    for c in codes:
        if c[0] in('Fn',):continue
        g.keyboard.down(c[0]);g.wait_for_timeout(95);d=down();g.keyboard.up(c[0]);g.wait_for_timeout(5)
        if c[0] not in d.split(','):bad.append((c[0],d))
        if c[0]=='Tab':g.focus('#typed')
    for c in('Backquote','F5'):g.keyboard.down(c);g.wait_for_timeout(120);print(c,'->',down());g.keyboard.up(c);g.wait_for_timeout(250)
    g.wait_for_timeout(400);print('every key follows, except',bad,'| left down:',repr(down()))
    g.fill('#typed','');g.click('#typed');g.keyboard.type('Hi there, it works! 100% (ok)',delay=30);g.wait_for_timeout(350);print(repr(val()),'left down:',repr(down()))
    g.keyboard.down('ShiftLeft');g.keyboard.down('KeyA');g.keyboard.down('KeyL');g.wait_for_timeout(150);print('three at once:',down())
    g.evaluate("dispatchEvent(new Event('blur'))");g.wait_for_timeout(300);print('after leaving the window:',repr(down()));[g.keyboard.up(k) for k in('ShiftLeft','KeyA','KeyL')]
    # mouse on the picture
    g.fill('#typed','')
    def at(code):
        c=next(c for c in codes if c[0]==code);q=g.locator('#board canvas').bounding_box();s=q['width']/2400;return q['x']+(c[3]+c[5]/2)*s,q['y']+(c[4]+c[6]/2)*s
    g.locator('#board').scroll_into_view_if_needed()
    def click(code,ms=0):g.mouse.move(*at(code));g.mouse.down();g.wait_for_timeout(ms);g.mouse.up()
    for k in('ShiftLeft','KeyH','KeyE','KeyY','ShiftRight','Digit1','Enter','KeyO','KeyK','ArrowLeft','KeyX','ArrowUp','CapsLock','KeyB','CapsLock','KeyB','ArrowDown','Backspace'):click(k)
    print('by mouse',repr(val()),'focus',g.evaluate("document.activeElement.id"));click('KeyZ',700);print('held',repr(val()))
    click('ShiftLeft');g.wait_for_timeout(300);print('shift waits:',down());click('KeyQ');g.wait_for_timeout(300);print('then:',repr(down()))
    # held for a second, every key stays down: the real one, then with the mouse on the picture
    short=[]
    for i in range(0,len(codes),6):
        some=[c[0] for c in codes[i:i+6] if c[0]!='Fn']
        for c in some:g.keyboard.down(c)
        g.wait_for_timeout(500);d=down().split(',');short+=[c for c in some if c not in d]
        for c in some:g.keyboard.up(c)
        g.focus('#typed')
    if g.evaluate("!capsOn.hidden"):g.keyboard.press('CapsLock')
    for c in('CapsLock','ShiftLeft','ShiftRight','Tab','Fn','ControlLeft','Escape','Insert','PageUp','Enter'):
        g.mouse.move(*at(c));g.mouse.down();g.wait_for_timeout(500);d=down()
        if c not in d.split(','):short.append('mouse '+c)
        g.mouse.up()
    click('CapsLock');click('KeyA');g.wait_for_timeout(300);print('do not stay down while held:',short,'| still down after:',repr(down()))
    g.evaluate("()=>{window.n=0;const r=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>{window.n++;return r(f)}}");g.wait_for_timeout(500);print('frames while idle',g.evaluate('n'))
    g.click('#typed');g.keyboard.down('ShiftLeft');g.keyboard.down('KeyG');g.keyboard.down('Space');g.keyboard.down('Escape');g.wait_for_timeout(200);O and g.screenshot(path=O+'/wide.png');g.keyboard.up('KeyG');g.keyboard.up('ShiftLeft');print('faults',F)
    # light and dark, and the sound
    look=lambda:g.evaluate("[document.documentElement.classList.contains('dark'),getComputedStyle(document.querySelector('.night')).opacity,document.querySelector('.night').naturalWidth,document.activeElement.id]")
    g.click('#dark');g.wait_for_timeout(1500);print('dark',look());g.keyboard.down('KeyG');g.keyboard.down('Enter');g.wait_for_timeout(200);O and g.screenshot(path=O+'/dark.png');g.keyboard.up('KeyG');g.keyboard.up('Enter')
    size=g.evaluate("(()=>{const w=document.querySelector('#board').clientWidth/2400,b=loud.getBoundingClientRect();return [b.width,b.height,KEYBOARD.find(k=>k[0]=='KeyG')[5]*w].map(v=>+v.toFixed(1))})()")
    q=g.locator('#loud').bounding_box();g.mouse.move(q['x']+20,q['y']+20);g.mouse.down();g.wait_for_timeout(80);d1=g.get_attribute('#loud','class');g.mouse.up();g.wait_for_timeout(200);print('buttons, and a key with its margin:',size,'| pressed',d1,'then',repr(g.get_attribute('#loud','class')),'sound',g.get_attribute('#loud','aria-pressed'));g.click('#loud')
    g.click('#loud');g.reload();g.wait_for_timeout(1500);print('after a reload',look(),"sound on:",g.get_attribute("#loud","aria-pressed"))
    g.click('#dark');g.wait_for_timeout(900);print('light again',look());print('faults',F)
    # phone: letters without keys, as phone keyboards send them
    g=b.new_context(viewport={'width':393,'height':759},device_scale_factor=3,has_touch=True,is_mobile=True).new_page();g.on('pageerror',lambda e:F.append(str(e)));g.goto(u);g.wait_for_timeout(900);g.tap('#typed')
    s=g.context.new_cdp_session(g);out=[]
    for ch in 'aG!\u2019 ':s.send('Input.insertText',{'text':ch});g.wait_for_timeout(85);out.append(g.evaluate(DOWN));g.wait_for_timeout(260)
    print('phone keyboard',out,repr(g.evaluate('typed.value')))
    def finger(code):   # on an upright phone the board lies on its side
        q=g.locator('#board canvas').bounding_box();c=next(c for c in codes if c[0]==code);x=(c[3]+c[5]/2)/2400;y=(c[4]+c[6]/2)/853
        if q['height']>q['width']:g.touchscreen.tap(q['x']+q['width']*(1-y),q['y']+q['height']*x)
        else:g.touchscreen.tap(q['x']+q['width']*x,q['y']+q['height']*y)
        return round(c[5]*max(q['width'],q['height'])/2400)
    fits=lambda:g.evaluate("[...document.querySelectorAll('#typed,#loud,#dark,#board')].map(e=>{const r=e.getBoundingClientRect();return r.left>=-1&&r.top>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1})")
    for name,w,h in(('upright',393,659),('on its side',759,343),('small',320,454),('small on its side',568,232)):
        g.set_viewport_size({'width':w,'height':h});g.wait_for_timeout(250);g.evaluate("typed.value=''")
        size=[finger(c) for c in('KeyT','Digit1','ArrowLeft','Slash','KeyQ')][0];g.wait_for_timeout(120)
        print(name,repr(g.evaluate('typed.value')),'key',size,'px, all on screen',fits(),'own keyboard',g.evaluate('typed.inputMode'),'| past the edges of the board by',g.evaluate("(()=>{const q=s=>document.querySelector(s).getBoundingClientRect(),b=q('#board'),t=q('.top'),up=b.height>b.width,[p,l]=up?['top','height']:['left','width'],k=b[l]/2400;return [b[p]+54*k-t[p],t[p]+t[l]-b[p]-2346*k].map(v=>+v.toFixed(1))})()"));O and g.screenshot(path=O+'/phone-'+name.replace(' ','-')+'.png')
    g.set_viewport_size({'width':759,'height':343});g.wait_for_timeout(250);g.evaluate("typed.value=''");q=g.locator('#board canvas').bounding_box()
    def spot(code,n):c=next(c for c in codes if c[0]==code);return {'x':q['x']+q['width']*(c[3]+c[5]/2)/2400,'y':q['y']+q['height']*(c[4]+c[6]/2)/853,'id':n}
    touch=lambda kind,*a:(s.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':list(a)}),g.wait_for_timeout(120))
    S,A,B=spot('ShiftLeft',1),spot('KeyA',2),spot('KeyB',2)
    touch('touchStart',S);touch('touchStart',S,A);both=g.evaluate(DOWN);touch('touchEnd');touch('touchStart',B);touch('touchEnd');touch('touchStart',S);touch('touchEnd');touch('touchStart',B);touch('touchEnd');touch('touchStart',B);touch('touchEnd');g.wait_for_timeout(250)
    print('shift held with a letter, a letter, shift tapped, two letters (AbBb):',both,repr(g.evaluate('typed.value')),'left down',repr(g.evaluate(DOWN)))
    print(F);b.close()
