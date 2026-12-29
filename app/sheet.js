'use strict';
// The sheet that is written on, and its caps lock mark.
const Sheet=(()=>{
const page=document.getElementById('typed'),mark=document.getElementById('capsOn');
const isEmpty=()=>!page.value;
const focus=()=>page.focus({preventScroll:true});
const caps=()=>!mark.hidden;
const setCaps=on=>{mark.hidden=!on};
// A change is kept in sight if it was made at the end of the text.
function change(work){
  const {selectionStart:start,selectionEnd:end,value:text}=page;
  work(text,start,end);
  if(start===text.length)page.scrollTop=page.scrollHeight;
}
const put=letters=>change((text,start,end)=>page.setRangeText(letters,start,end,'end'));
const erase=code=>change((text,start,end)=>page.setRangeText('',...Edit.erase(code,text,start,end),'end'));
const move=code=>change((text,start,end)=>{const at=Edit.move(code,text,start,end);if(at!==undefined)page.setSelectionRange(at,at)});
// A new release never takes away what has been typed.
Update.waitWhile(()=>page.value);
return {page,focus,caps,setCaps,put,erase,move};
})();
