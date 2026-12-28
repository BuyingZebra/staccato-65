# Run before each release: python stamp.py
# Marks each style and script in index.html with a mark of its content, so that a browser never
# puts a new page together with an old file it has kept.
import hashlib,re
page=open('index.html').read()
mark=lambda m:f'{m[1]}="{m[2]}?v={hashlib.sha256(open(m[2],"rb").read()).hexdigest()[:8]}"'
open('index.html','w').write(re.sub(r'(href|src)="([\w-]+\.(?:css|js))(?:\?v=\w+)?"',mark,page))
