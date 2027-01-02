# The four live keys: pressing, turning, coming closer. python tests/live_check.py (needs playwright). SHOTS=folder also saves pictures.
import functools,http.server,io,os,threading
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright
ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..');O=os.environ.get('SHOTS')
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
v=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=ROOT));threading.Thread(target=v.serve_forever,daemon=True).start()
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader']);c=b.new_context(viewport={'width':402,'height':700},has_touch=True,is_mobile=True,reduced_motion='reduce');g=c.new_page();bad=[]
    g.on('pageerror',lambda e:bad.append(str(e)));g.goto(f'http://127.0.0.1:{v.server_port}/');g.tap('#live');g.wait_for_url('**/live/')
    g.wait_for_function("document.getElementById('problem').hidden&&document.getElementById('view').width>300");g.wait_for_timeout(2500)
    n=0
    def see(name):
        global n
        g.wait_for_timeout(900);d=g.screenshot();n+=1
        if O:open(f'{O}/live-{n}-{name}.png','wb').write(d)
        return np.asarray(Image.open(io.BytesIO(d)).convert('RGB')).astype(int)[60:640]
    touch=c.new_cdp_session(g);send=lambda kind,*at:touch.send('Input.dispatchTouchEvent',{'type':'touch'+kind,'touchPoints':[{'x':x,'y':y,'id':i} for i,(x,y) in enumerate(at)]})
    far=lambda a,b:abs(a-b).max(2)>12
    rest=see('rest');assert np.ptp(rest,(0,1)).min()>100,'nothing is drawn'
    send('Start',(125,302));down=see('down');send('End');up=see('up');assert far(rest,down).sum()>3000 and far(rest,up).sum()<20,('a key goes down and comes up',far(rest,down).sum(),far(rest,up).sum())
    send('Start',(125,302));send('Move',(165,302));send('Move',(205,302));send('End');turned=see('turned');assert far(rest,turned).sum()>20000,'a finger that slides turns it'
    g.tap('#front');above=see('above')
    send('Start',(60,120),(340,560));send('Move',(50,110),(350,570));send('Move',(10,60),(390,640));send('End');close=see('close');assert far(above,close).sum()>20000,'two fingers come closer'
    g.evaluate("for(let i=0;i<9;i++)document.getElementById('view').dispatchEvent(new WheelEvent('wheel',{deltaY:-300,clientX:140,clientY:280,cancelable:true}))");close=see('very close');assert close.mean()>120,('very close one sees a key',close.mean())
    # nothing is drawn while nothing moves
    idle=g.evaluate("new Promise(r=>{let n=0;const f=requestAnimationFrame;window.requestAnimationFrame=x=>{n++;return f(x)};setTimeout(()=>r(n),800)})");assert idle==0,('it draws at rest',idle)
    assert not bad,bad;b.close()
print('four live keys: pass')
