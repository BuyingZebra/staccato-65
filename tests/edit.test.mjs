import test from 'node:test';
import assert from 'node:assert/strict';
import {load,plain} from './load.mjs';
const Edit=load('app/edit.js','Edit');
// 'he|llo' is a caret, 'h[ell>o' a selection with the caret at its end, 'h<ell]o' one with it at its start.
const read=s=>{const a=s.search(/[[\]|]/),clean=s.replace(/[[\]|<>]/g,'');if(s.includes('|'))return {text:clean,anchor:a,head:a};
  const from=s.search(/[[<]/),to=s.replace(/[[<]/,'').search(/[\]>]/);return {text:clean,...(s.includes('[')?{anchor:from,head:to}:{anchor:to,head:from})}};
const show=({text,anchor:a,head:h})=>a===h?text.slice(0,a)+'|'+text.slice(a):a<h?text.slice(0,a)+'['+text.slice(a,h)+'>'+text.slice(h):text.slice(0,h)+'<'+text.slice(h,a)+']'+text.slice(a);
const is=(state,wanted)=>assert.equal(show(plain(state)),wanted);

test('typing goes in at the caret, or in place of the selection',()=>{
  is(Edit.type(read('he|o'),'ll'),'hell|o');
  is(Edit.type(read('h[ell>o'),'a'),'ha|o');
  is(Edit.type(read('h<ell]o'),'a'),'ha|o');
});
test('writing over takes the next letter, never the end of the line',()=>{
  is(Edit.type(read('h|ello'),'a',true),'ha|llo');
  is(Edit.type(read('h|😀lo'),'a',true),'ha|lo');
  is(Edit.type(read('hi|\nyou'),'a',true),'hia|\nyou');
  is(Edit.type(read('h|i'),'\n',true),'h\n|i');
});
test('backspace and delete take one letter, or what is selected, and nothing at the ends',()=>{
  is(Edit.erase(read('ab|c'),true),'a|c');
  is(Edit.erase(read('a|bc'),false),'a|c');
  is(Edit.erase(read('a[b>c'),true),'a|c');
  is(Edit.erase(read('|abc'),true),'|abc');
  is(Edit.erase(read('abc|'),false),'abc|');
});
test('an emoji goes whole, also one made of several',()=>{
  for(const one of ['😀','👩‍👩‍👧','🇳🇱','é']){
    is(Edit.erase(read(`hi${one}|`),true),'hi|');
    is(Edit.erase(read(`hi|${one}`),false),'hi|');
    assert.equal(Edit.step(read(`hi|${one}`),2,false),2+one.length);
  }
});
test('by the word',()=>{
  is(Edit.erase(read('one two  |'),true,true),'one |');
  is(Edit.erase(read("say don't|"),true,true),'say |');
  is(Edit.erase(read('|one two'),false,true),'|two');
  is(Edit.erase(read('wait...|'),true,true),'wait|');
  assert.deepEqual(plain(Edit.wordAt(read('one| two'),5)),[4,7]);
  assert.deepEqual(plain(Edit.wordAt(read('one two|'),7)),[4,7]);
  assert.deepEqual(plain(Edit.wordAt(Edit.empty,0)),[0,0]);
});
test('also in a long text',()=>is(Edit.erase(read('a'.repeat(5000)+'😀|'),true),'a'.repeat(5000)+'|'));
test('undo takes back what was typed in one go, redo brings it again',()=>{
  const past=Edit.history();let state=Edit.empty;
  const type=(letters,kind)=>{past.keep(state,kind);state=Edit.type(state,letters)};
  for(const letter of 'hey')type(letter,'typing');
  type(' ','other');for(const letter of 'you')type(letter,'typing');
  is(state,'hey you|');state=past.undo(state);is(state,'hey |');state=past.undo(state);is(state,'hey|');state=past.undo(state);is(state,'|');state=past.undo(state);is(state,'|');
  state=past.redo(state);state=past.redo(state);is(state,'hey |');type('x','typing');state=past.redo(state);is(state,'hey x|');
});
