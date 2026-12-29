// A release is only taken if every file is the one that was stamped.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,readdirSync} from 'node:fs';
import {read} from './load.mjs';
const at=file=>new URL('../'+file,import.meta.url),mark=file=>createHash('sha256').update(readFileSync(at(file))).digest('hex').slice(0,8);
const page=read('index.html'),app=JSON.parse(read('kit.json')),files=JSON.parse(read('sw.js').match(/,(\{[^]*?\})\);/)[1]);

test('every mark is up to date (if not: python kit/stamp.py)',()=>{
  for(const [file,given] of Object.entries(files))assert.equal(given,mark(file),file);
  for(const [,file,given] of page.matchAll(/"([\w./-]+\.(?:css|js))(?:\?v=(\w+))?"/g))assert.equal(given,mark(file),file);
});
test('the version is the one in kit.json',()=>{
  assert.ok(Number.isInteger(app.version));
  const shown=page.match(/id="version">Version: (\d+\.\d\.\d)</)[1];   // 14 is 0.1.4
  assert.equal(Number(shown.replaceAll('.','')),app.version);
});
test('every file of the page is in the offline copy',()=>{
  const inside=folder=>readdirSync(at(folder)).filter(file=>/\.(css|js|webp)$/.test(file)).map(file=>folder+'/'+file);
  assert.deepEqual(Object.keys(files).sort(),['index.html','icon.png',...['app','data','kit','pictures','ui'].flatMap(inside)].sort());
});
