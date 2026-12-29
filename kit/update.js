'use strict';
// Automatic updating. A new release waits, whole, until the app is opened or returned to and has nothing
// going on, and then takes over with one reload. An app says when it is busy: Update.waitWhile(()=>...).
const Update=(()=>{
const reasons=[];
let copy=null,first=false;
const waitWhile=busy=>{reasons.push(busy)};
const canReload=()=>!document.hidden&&!reasons.some(busy=>busy());
function apply(){if(copy?.waiting&&canReload())copy.waiting.postMessage('take over')}
function look(){
  if(document.hidden)return;
  apply();
  copy?.update().catch(()=>{});   // no connection: next time
}
async function start(){
  try{
    const worker=navigator.serviceWorker;
    first=!worker.controller;
    worker.addEventListener('controllerchange',()=>{
      // The first copy ever kept is the page already on the screen.
      if(first)first=false;else if(canReload())location.reload();
    });
    copy=await worker.register('sw.js',{updateViaCache:'none'});
    copy.addEventListener('updatefound',()=>{const next=copy.installing;next?.addEventListener('statechange',()=>{if(next.state==='installed')apply()})});
    apply();
    document.addEventListener('visibilitychange',look);
    addEventListener('pageshow',e=>{if(e.persisted)look()});
    addEventListener('online',look);
  }catch{}   // the app works without it
}
// Not inside another page, and not where the browser has no place for it.
if(isSecureContext&&self===top&&'serviceWorker' in navigator)addEventListener('load',start,{once:true});
return {waitWhile};
})();
