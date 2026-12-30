// When an open page takes a release, at moments that a real browser cannot be brought to on purpose.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {read} from './load.mjs';

const flush=()=>new Promise(done=>setTimeout(done,5));
class Release extends EventTarget{
  state='installing';told=[];
  postMessage(words){this.told.push(words)}
  arrive(copy){this.state='installed';copy.installing=null;copy.waiting=this;this.dispatchEvent(new Event('statechange'))}
}
async function open(prepare=()=>{}){
  const copy=Object.assign(new EventTarget(),{installing:null,waiting:null,update:async()=>{}});prepare(copy);
  const worker=Object.assign(new EventTarget(),{controller:{},register:async()=>copy}),page=new EventTarget(),seen={reloads:0,busy:false};
  const world={document:Object.assign(new EventTarget(),{hidden:false}),navigator:{serviceWorker:worker},isSecureContext:true,location:{reload(){seen.reloads++}},addEventListener:page.addEventListener.bind(page)};
  world.self=world.top=world;
  vm.runInNewContext(read('kit/update.js')+';Update.waitWhile(()=>seen.busy)',Object.assign(world,{seen}));
  page.dispatchEvent(new Event('load'));await flush();
  return {copy,worker,seen,back:()=>world.document.dispatchEvent(new Event('visibilitychange'))};
}
test('a release that was already on its way when the page opened is taken',async()=>{
  const next=new Release(),{copy}=await open(copy=>{copy.installing=next});
  assert.deepEqual(next.told,[]);next.arrive(copy);assert.deepEqual(next.told,['take over']);
});
test('a release found later is taken too, but not while the page is busy',async()=>{
  const {copy,seen,back}=await open(),next=new Release();
  seen.busy=true;copy.installing=next;copy.dispatchEvent(new Event('updatefound'));next.arrive(copy);assert.deepEqual(next.told,[]);
  seen.busy=false;back();assert.deepEqual(next.told,['take over']);
});
test('busy just as it takes over: the page reloads once it is free',async()=>{
  const {worker,seen,back}=await open();
  seen.busy=true;worker.dispatchEvent(new Event('controllerchange'));assert.equal(seen.reloads,0);
  seen.busy=false;back();back();assert.equal(seen.reloads,1);
});
