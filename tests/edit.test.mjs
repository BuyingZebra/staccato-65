import test from 'node:test';
import assert from 'node:assert/strict';
import {load,plain} from './load.mjs';
const Edit=load('app/edit.js','Edit');
const erase=(...a)=>plain(Edit.erase(...a));

test('backspace and delete take one letter, or what is selected',()=>{
  assert.deepEqual(erase('Backspace','abc',2,2),[1,2]);
  assert.deepEqual(erase('Delete','abc',1,1),[1,2]);
  assert.deepEqual(erase('Backspace','abc',0,2),[0,2]);
  assert.deepEqual(erase('Delete','abc',0,2),[0,2]);
});
test('nothing is taken at either end',()=>{
  assert.deepEqual(erase('Backspace','abc',0,0),[0,0]);
  assert.deepEqual(erase('Delete','abc',3,3),[3,3]);
});
test('an emoji goes whole, also one made of several',()=>{
  for(const one of ['😀','👩‍👩‍👧','🇳🇱','é']){
    const text='hi'+one,end=text.length;
    assert.deepEqual(erase('Backspace',text,end,end),[2,end]);
    assert.deepEqual(erase('Delete',text,2,2),[2,end]);
    assert.equal(Edit.move('ArrowLeft',text,end,end),2);
    assert.equal(Edit.move('ArrowRight',text,2,2),end);
  }
});
test('also in a long text',()=>{
  const text='a'.repeat(5000)+'😀';
  assert.deepEqual(erase('Backspace',text,text.length,text.length),[5000,5002]);
});
test('up and down keep the place in the line, or go to its end',()=>{
  const text='hello\nhi\nworld';
  assert.equal(Edit.move('ArrowUp',text,8,8),2);
  assert.equal(Edit.move('ArrowUp',text,13,13),8);
  assert.equal(Edit.move('ArrowUp',text,3,3),0);
  assert.equal(Edit.move('ArrowDown',text,1,1),7);
  assert.equal(Edit.move('ArrowDown',text,4,4),8);
  assert.equal(Edit.move('ArrowDown',text,10,10),text.length);
});
test('page up and page down go to the ends, other keys do not move it',()=>{
  assert.equal(Edit.move('PageUp','abc',2,2),0);
  assert.equal(Edit.move('PageDown','abc',1,1),3);
  assert.equal(Edit.move('Escape','abc',1,1),undefined);
});
