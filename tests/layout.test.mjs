import test from 'node:test';
import assert from 'node:assert/strict';
import {load,plain} from './load.mjs';
const Layout=load(['data/keys.js','app/layout.js'],'Layout'),keys=plain(load('data/keys.js','KEYBOARD'));

test('67 keys, each there once, none over another, all inside the picture',()=>{
  assert.equal(keys.length,67);
  assert.equal(new Set(keys.map(key=>key[0])).size,67);
  keys.forEach(([a,,,x,y,w,h],i)=>{
    assert.ok(x>=0&&y>=0&&x+w<=2400&&y+h<=853,a);
    for(const [b,,,X,Y,W,H] of keys.slice(i+1))assert.ok(Math.min(x+w,X+W)-Math.max(x,X)<=2||Math.min(y+h,Y+H)-Math.max(y,Y)<=2,a+' over '+b);
  });
});
test('every letter and sign can be typed',()=>{
  for(let n=32;n<127;n++)assert.ok(Layout.forLetter(String.fromCharCode(n)).length,String.fromCharCode(n));
});
test('capitals and signs take shift, curly quotes are the straight ones',()=>{
  assert.deepEqual(plain(Layout.forLetter('a')),['KeyA']);
  assert.deepEqual(plain(Layout.forLetter('A')),['ShiftLeft','KeyA']);
  assert.deepEqual(plain(Layout.forLetter('’')),['Quote']);
  assert.deepEqual(plain(Layout.forLetter('“')),['ShiftLeft','Quote']);
  assert.deepEqual(plain(Layout.forLetter('é')),[]);
});
test('keys that are not on the board are fn with another, or nothing',()=>{
  assert.deepEqual(plain(Layout.forKey('F5')),['Fn','Digit5']);
  assert.deepEqual(plain(Layout.forKey('Backquote')),['Fn','Escape']);
  assert.deepEqual(plain(Layout.forKey('KeyA')),['KeyA']);
  assert.deepEqual(plain(Layout.forKey('NumpadAdd')),[]);
});
