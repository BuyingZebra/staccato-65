# The footer and the debug view. python tests/kit_check.py (needs playwright). SHOTS=folder also saves pictures.
import functools,http.server,json,os,threading
from playwright.sync_api import sync_playwright
ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..');O=os.environ.get('SHOTS')
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
v=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=ROOT));threading.Thread(target=v.serve_forever,daemon=True).start();u=f'http://127.0.0.1:{v.server_port}/'
n=json.load(open(ROOT+'/kit.json'))['version'];want=f'Version: {n//100}.{n//10%10}.{n%10}'
LOOK="""()=>{const parts=[...document.querySelectorAll('[data-debug-label]')],boxes=[...document.querySelectorAll('.kitBox')],r=e=>{const b=e.getBoundingClientRect();return [b.left,b.top,b.right,b.bottom]};
return {names:boxes.map(b=>b.textContent),fit:parts.length===boxes.length&&parts.every((p,i)=>r(p).every((n,k)=>Math.abs(n-r(boxes[i])[k])<.6)),
clear:(l=>l.every((a,i)=>l.every((b,k)=>i===k||a[2]<=b[0]+.5||b[2]<=a[0]+.5||a[3]<=b[1]+.5||b[3]<=a[1]+.5)))([...document.querySelectorAll('.kitLabel')].map(r)),
seen:[...document.querySelectorAll('.kitLabel')].every(l=>{const [a,b,c,d]=r(l);return a>=-1&&b>=-1&&c<=innerWidth+1&&d<=innerHeight+1})}}"""
with sync_playwright() as p:
    b=p.chromium.launch();F=[]
    for name,w,h,t in(('computer',1440,900,0),('upright',393,793,1),('on-its-side',852,393,1),('small',320,568,1)):
        g=b.new_context(viewport={'width':w,'height':h},device_scale_factor=2 if O else 1,has_touch=bool(t),is_mobile=bool(t),service_workers='block').new_page();g.on('pageerror',lambda e:F.append(str(e)));g.goto(u);g.wait_for_timeout(600)
        assert g.inner_text('#version')==want
        out=g.evaluate("['#version','#debug'].every(s=>{const r=document.querySelector(s).getBoundingClientRect();return r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight})");assert out,name
        press=(lambda:g.tap('#debug')) if t else (lambda:g.click('#debug'))
        O and g.screenshot(path=f'{O}/kit-{name}-off.png');press();g.wait_for_timeout(200);d=g.evaluate(LOOK);O and g.screenshot(path=f'{O}/kit-{name}.png');assert g.evaluate("getComputedStyle(debug).color===getComputedStyle(version).color"),'the button has a colour of its own';assert d['fit'] and d['seen'] and d['clear'],(name,d)
        if not t:
            assert g.evaluate('document.activeElement.id')=='typed';g.keyboard.type('hi');assert g.input_value('#typed')=='hi'
            g.set_viewport_size({'width':1100,'height':700});g.wait_for_timeout(300);assert g.evaluate(LOOK)['fit'],'does not follow'
        press();g.wait_for_timeout(100);assert g.locator('.kitBox').count()==0
        g.evaluate("()=>{window.n=0;const r=requestAnimationFrame;window.requestAnimationFrame=f=>{n++;return r(f)}}");g.wait_for_timeout(300);assert g.evaluate('n')==0,'still at work when off'
        print(name,'pass',d['names'])
    assert not F,F;b.close()
