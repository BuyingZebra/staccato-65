# An open page brings in the next release by itself. python tests/update_check.py (needs playwright)
import http.server,os,re,threading
from playwright.sync_api import sync_playwright
os.chdir(os.path.dirname(os.path.abspath(__file__))+'/..')
old=open('index.html').read();new=re.sub(r'(id="version">)V\d+',r'\1V999',old);N=dict(page=old,looks=0,stuck=False)
class H(http.server.SimpleHTTPRequestHandler):
    def do_GET(s):
        if s.path!='/':return super().do_GET()
        look=s.headers.get('Sec-Fetch-Dest')!='document';N['looks']+=look
        b=(new if look and N['stuck'] else N['page']).encode();s.send_response(200);s.send_header('Content-Type','text/html');s.send_header('Cache-Control','max-age=600');s.end_headers();s.wfile.write(b)
    def log_message(s,*a):pass
v=http.server.ThreadingHTTPServer(('127.0.0.1',0),H);threading.Thread(target=v.serve_forever,daemon=True).start()
with sync_playwright() as p:
    b=p.chromium.launch();u=f'http://127.0.0.1:{v.server_port}/'
    def page():
        g=b.new_context().new_page();g.F=[];g.L=[];g.on('pageerror',lambda e:g.F.append(str(e)));g.on('load',lambda _:g.L.append(1));g.goto(u);g.wait_for_timeout(500);return g
    back=lambda g:(g.evaluate("document.dispatchEvent(new Event('visibilitychange'))"),g.wait_for_timeout(900))
    now=lambda g:g.inner_text('#version')
    g=page();first=now(g);back(g);assert now(g)==first and len(g.L)==1
    h=page();h.fill('#typed','hello');N['page']=new;back(g);assert now(g)=='V999' and len(g.L)==2,(now(g),g.L)
    back(h);assert now(h)==first and h.input_value('#typed')=='hello';h.fill('#typed','');back(h);assert now(h)=='V999'
    N.update(page=old,stuck=True);k=page()
    for _ in range(3):back(k)
    assert len(k.L)==2,k.L   # the page stays old although a new one is announced: tried once, no more
    assert not g.F+h.F+k.F;print('updates by itself, keeps typed text, never goes round in circles: pass')
