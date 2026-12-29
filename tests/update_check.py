# The offline copy, and how an open page takes the next release. python tests/update_check.py (needs playwright)
import functools,http.server,json,os,re,shutil,subprocess,sys,tempfile,threading,time
from playwright.sync_api import sync_playwright
ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..');T=tempfile.mkdtemp()
def release(n):
    d=f'{T}/{n}';os.mkdir(d)
    for f in os.listdir(ROOT):
        if re.search(r'\.(html|js|json|png)$',f):shutil.copy(f'{ROOT}/{f}',d)
    for f in('app','data','kit','pictures','ui'):shutil.copytree(f'{ROOT}/{f}',f'{d}/{f}')
    a=json.load(open(d+'/kit.json'));a['version']=n;json.dump(a,open(d+'/kit.json','w'))
    open(d+'/ui/style.css','a').write(f'/* {n} */');subprocess.run([sys.executable,d+'/kit/stamp.py'],check=True)
    for w,_,some in os.walk(d):
        for f in some:os.utime(w+'/'+f,(n*1e6,n*1e6))   # the server tells new from old by the time, in whole seconds
for n in(901,902,903,904):release(n)
N={'root':f'{T}/901','bad':None}
class H(http.server.SimpleHTTPRequestHandler):
    def translate_path(s,p):return N['root']+'/'+p.split('?')[0].lstrip('/')
    def do_GET(s):
        if N['bad'] and N['bad'] in s.path:return s.send_error(404)
        super().do_GET()
    def log_message(s,*a):pass
v=http.server.ThreadingHTTPServer(('127.0.0.1',0),H);threading.Thread(target=v.serve_forever,daemon=True).start();u=f'http://127.0.0.1:{v.server_port}/'
now=lambda g:g.inner_text('#version')
def wait(g,ok,ms=9000):
    end=time.time()+ms/1000
    while time.time()<end:
        try:
            if ok(g):return True
        except Exception:pass   # in the middle of its reload
        g.wait_for_timeout(100)
    return False
back=lambda g:g.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
with sync_playwright() as p:
    b=p.chromium.launch();c=b.new_context();F=[]
    c.add_init_script("caches.open('other-app 1');sessionStorage.opened=+(sessionStorage.opened||0)+1")
    def page():g=c.new_page();g.on('pageerror',lambda e:F.append(str(e)));g.goto(u);return g
    g=page();assert wait(g,lambda g:g.evaluate('!!navigator.serviceWorker.controller'));assert g.evaluate('+sessionStorage.opened')==1,'reloaded for the first copy'
    c.set_offline(True);v_=N['root'];N['root']='/nowhere';g.reload();g.wait_for_timeout(600);g.keyboard.type('hello')
    assert now(g)=='Version: 9.0.1' and g.evaluate('Sheet.value()')=='hello';g.click('#dark');assert wait(g,lambda g:g.evaluate("document.documentElement.classList.contains('dark')"));print('opens, types and turns dark offline: pass');g.click('#dark')
    c.set_offline(False);N['root']=f'{T}/902';back(g);g.wait_for_timeout(2500);assert now(g)=='Version: 9.0.1' and g.evaluate('Sheet.value()')=='hello';print('typed text is never lost to a release: pass')
    g.evaluate('Sheet.selectAll(),Sheet.erase(true)');back(g);assert wait(g,lambda g:now(g)=='Version: 9.0.2');g.wait_for_timeout(1500);assert g.evaluate('+sessionStorage.opened')==3;print('then takes it by itself, with one reload: pass')
    # Another page lets the release in while this one is in use: it follows as soon as it is free.
    N['root']=f'{T}/903';g.keyboard.type('busy');h=page();back(h);assert wait(h,lambda h:now(h)=='Version: 9.0.3');h.close();assert now(g)=='Version: 9.0.2' and g.evaluate('Sheet.value()')=='busy'
    g.evaluate('Sheet.selectAll(),Sheet.erase(true)');back(g);assert wait(g,lambda g:now(g)=='Version: 9.0.3');print('a page in use follows later: pass')
    N.update(root=f'{T}/904',bad='down-2');back(g);g.wait_for_timeout(2500);assert now(g)=='Version: 9.0.3';g.reload();assert now(g)=='Version: 9.0.3';print('half a release is not taken: pass')
    N['bad']=None;back(g);assert wait(g,lambda g:now(g)=='Version: 9.0.4')
    k=g.evaluate('caches.keys()');assert len(k)==2 and 'other-app 1' in k,k;print('takes it once whole, clears its own old copies and nobody else\'s: pass')
    assert not F,F;b.close()
shutil.rmtree(T)
