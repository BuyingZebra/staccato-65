'use strict';
// Brings in a new release by itself: looks for one when the page is opened and each time it is returned to.
(()=>{
const shown=document.getElementById('version').textContent,page=document.getElementById('typed');
async function look(){
  if(document.hidden)return;
  try{
    const answer=await fetch('./',{cache:'no-store'});if(!answer.ok)return;
    const newest=(await answer.text()).match(/id="version">(V\d+)</)?.[1];
    // Never while there is text in the box, and once for each release, so that it cannot go round in circles.
    if(!newest||newest===shown||page.value||sessionStorage.getItem('staccato.update')===newest)return;
    sessionStorage.setItem('staccato.update',newest);location.reload();
  }catch{}
}
if(location.protocol.startsWith('http')){look();document.addEventListener('visibilitychange',look);addEventListener('pageshow',e=>{if(e.persisted)look()})}
})();
