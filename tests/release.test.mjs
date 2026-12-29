// A release is only taken if every file is the one that was stamped.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,readdirSync} from 'node:fs';
import {read} from './load.mjs';
const at=file=>new URL('../'+file,import.meta.url),mark=file=>createHash('sha256').update(readFileSync(at(file))).digest('hex').slice(0,8);
const page=read('index.html'),files=JSON.parse(read('sw.js').match(/const FILES=(\{[^]*?\});/)[1]);

test('every mark is up to date (if not: python stamp.py)',()=>{
  for(const [file,given] of Object.entries(files))assert.equal(given,mark(file),file);
  for(const [,file,given] of page.matchAll(/"([\w-]+\.(?:css|js))(?:\?v=(\w+))?"/g))assert.equal(given,mark(file),file);
});
test('every file of the page is in the offline copy',()=>{
  const there=[...readdirSync(at('.')).filter(file=>/\.(css|js|png)$/.test(file)&&file!=='sw.js'),...readdirSync(at('pictures')).map(file=>'pictures/'+file),'index.html'];
  assert.deepEqual(Object.keys(files).sort(),there.sort());
});
