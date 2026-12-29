# Run before each release: python stamp.py
# Marks each style and script in index.html with a mark of its content, so that a browser never
# puts a new page together with an old file it has kept.
import hashlib,re
page=open('index.html').read()
mark=lambda m:f'{m[1]}="{m[2]}?v={hashlib.sha256(open(m[2],"rb").read()).hexdigest()[:8]}"'
page=re.sub(r'(href|src)="([\w-]+\.(?:css|js))(?:\?v=\w+)?"',mark,page)
# The pictures share one mark, which keyboard.js reads from the board: they only fit each other as a set.
import glob
every=hashlib.sha256(b''.join(open(f,'rb').read() for f in sorted(glob.glob('pictures/*.webp')))).hexdigest()[:8]
page=re.sub(r'data-mark="\w*"',f'data-mark="{every}"',page)
page=re.sub(r'(src="pictures/[\w-]+\.webp)(?:\?v=\w+)?"',rf'\1?v={every}"',page)
open('index.html','w').write(page)
