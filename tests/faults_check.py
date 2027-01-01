# What goes wrong around the page must not stop it. python tests/faults_check.py (needs playwright)
import functools,http.server,json,os,threading
from playwright.sync_api import sync_playwright
ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
v=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=ROOT));threading.Thread(target=v.serve_forever,daemon=True).start();u=f'http://127.0.0.1:{v.server_port}/'
DOWN="()=>{const c=document.querySelector('#board canvas').getContext('2d');return KEYBOARD.filter(k=>c.getImageData(k[3]+(k[5]>>1),k[4]+(k[6]>>1),1,1).data[3]>200).map(k=>k[0]).join()}"
with sync_playwright() as p:
    b=p.chromium.launch();F=[]
    def page(block=None):
        g=b.new_context(service_workers='block').new_page();g.on('pageerror',lambda e:F.append(str(e)));g.lost=True
        if block:g.route(block,lambda r:r.abort() if g.lost else r.continue_())
        g.goto(u);g.wait_for_timeout(700);return g
    def press(g,code,ms=150):g.keyboard.down(code);g.wait_for_timeout(ms);d=g.evaluate(DOWN);g.keyboard.up(code);g.wait_for_timeout(300);assert g.evaluate(DOWN)=='',code;return d
    for lost in('down-1','down-2','down-3'):
        g=page(f'**/{lost}.webp*');assert press(g,'KeyA')=='KeyA' and press(g,'KeyL')=='KeyL',lost
    g=page('**/down-*.webp*');press(g,'KeyA');g.lost=False;g.wait_for_timeout(4100);press(g,'KeyA',400);assert press(g,'KeyA')=='KeyA';print('keys move without a picture, and it is fetched again: pass')
    g=page('**/dark-up.webp*');g.click('#dark');g.wait_for_timeout(500);assert g.get_attribute('#dark','aria-pressed')=='false' and press(g,'KeyA')=='KeyA'
    g.lost=False;g.click('#dark');g.wait_for_timeout(900);assert g.evaluate("document.documentElement.className")=='dark' and press(g,'KeyA')=='KeyA'
    for _ in range(5):g.click('#dark')
    g.wait_for_timeout(1200);assert g.evaluate("document.documentElement.className")=='' and press(g,'KeyA')=='KeyA';print('stays light until dark is there, quick changes end right: pass')
    g=page();q=g.locator('#board canvas').bounding_box();K=g.evaluate('KEYBOARD')
    def at(code):k=next(k for k in K if k[0]==code);f=q['width']/2400;return q['x']+(k[3]+k[5]/2)*f,q['y']+(k[4]+k[6]/2)*f
    g.mouse.move(*at('KeyG'));g.mouse.down();g.wait_for_timeout(700);g.evaluate("dispatchEvent(new Event('blur'))");n=len(g.evaluate('Sheet.value()'));g.wait_for_timeout(500)
    assert n>1 and len(g.evaluate('Sheet.value()'))==n and g.evaluate(DOWN)=='';g.mouse.up();print('a held key stops when the window is left: pass')
    g.evaluate("Sheet.selectAll();Sheet.write('hi\U0001F600')");g.mouse.click(*at('Backspace'));assert g.evaluate('Sheet.value()')=='hi';print('backspace takes a whole emoji: pass')
    # An iPhone turned sideways and back leaves the page scrolled by the height of its clock. Here the page is made taller for that.
    g=page();g.evaluate("const tall=document.createElement('div');tall.style.cssText=`position:absolute;top:0;width:1px;height:${innerHeight+62}px`;document.body.append(tall)")
    moved=g.evaluate("window.scrollTo(0,62),scrollY");g.wait_for_timeout(300);assert moved==62 and g.evaluate('scrollY')==0,(moved,g.evaluate('scrollY'));print('a page moved by a turned phone is put back: pass')
    assert not F,F;b.close()
