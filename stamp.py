# Run before each release: python stamp.py
# Marks every file with its content: in index.html, so that a browser never puts a new page together
# with an old file it has kept, and in sw.js, which takes a release only if every file is the right one.
import glob,hashlib,json,os,re
os.chdir(os.path.dirname(os.path.abspath(__file__)))
mark=lambda *files:hashlib.sha256(b''.join(open(f,'rb').read() for f in files)).hexdigest()[:8]
pictures=sorted(glob.glob('pictures/*.webp'))
page=open('index.html').read()
page=re.sub(r'(href|src)="([\w-]+\.(?:css|js))(?:\?v=\w+)?"',lambda m:f'{m[1]}="{m[2]}?v={mark(m[2])}"',page)
# The pictures share one mark, which board.js reads from the board: they only fit each other as a set.
page=re.sub(r'data-mark="\w*"',f'data-mark="{mark(*pictures)}"',page)
page=re.sub(r'(src="pictures/[\w-]+\.webp)(?:\?v=\w+)?"',rf'\1?v={mark(*pictures)}"',page)
open('index.html','w').write(page)
files=['index.html','icon.png',*sorted(glob.glob('*.css')),*sorted(set(glob.glob('*.js'))-{'sw.js'}),*pictures]
worker=open('sw.js').read()
worker=re.sub(r'const FILES=\{.*?\};',lambda _:'const FILES='+json.dumps({f:mark(f) for f in files},indent=1)+';',worker,flags=re.S)
open('sw.js','w').write(worker)
