'use strict';
// The offline copy and new releases. sw.js keeps the files. A new release waits, whole, until the page
// is opened or returned to with nothing on the sheet, and then takes over with one reload.
(()=>{
let copy=null,first=false;
const canReload=()=>Sheet.isEmpty()&&!document.hidden;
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
  }catch{}   // the page works without it
}
// Not inside another page, and not where the browser has no place for it.
if(isSecureContext&&self===top&&'serviceWorker' in navigator)addEventListener('load',start,{once:true});
})();
