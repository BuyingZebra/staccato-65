'use strict';
// A finger or the mouse on the board: the only keys that this page has to write out by itself.
(()=>{
const {surface}=Board,shifts=['ShiftLeft','ShiftRight'].map(Board.key);
const firstMs=450,nextMs=45;   // held down, a key repeats, as on a real one
const single=/^(Fn|Escape|Caps|Control|Alt|Meta|Insert|Page)/;
const fingers=new Map();

// Shift works while it is held, by a finger or on the real keyboard. Only tapped, it stays down for one letter.
let latched=null;
const shifted=()=>shifts.some(key=>key.holds.size);
function latch(key){
  if(latched)Board.lift(latched,'latch');
  latched=key;
  if(key)Board.hold(key,'latch');
}
function write(key){
  const letter=/^[a-z]$/.test(key.plain),upper=shifted()!==(letter&&Sheet.caps());
  Sheet.put(upper?key.shifted:key.plain);
  if(latched)latch(null);
  for(const finger of fingers.values())finger.used=true;
}
function type(key){
  if(key.code==='Backspace'||key.code==='Delete')Sheet.erase(key.code);
  else if(key.code==='CapsLock')Sheet.setCaps(!Sheet.caps());
  else if(key.plain)write(key);
  else Sheet.move(key.code);
}
function start(e){
  const key=!e.button&&Board.find(e.clientX,e.clientY);
  if(!key)return;
  e.preventDefault();
  surface.setPointerCapture(e.pointerId);
  Board.hold(key,'finger'+e.pointerId);
  const finger={key,used:false};
  fingers.set(e.pointerId,finger);
  if(shifts.includes(key)){
    finger.was=latched;
    if(latched)latch(null);
    return;
  }
  type(key);
  const again=()=>{type(key);finger.timer=setTimeout(again,nextMs)};
  if(!single.test(key.code))finger.timer=setTimeout(again,firstMs);
}
function stop(id,lifted){
  const finger=fingers.get(id);
  if(!finger)return;
  clearTimeout(finger.timer);
  fingers.delete(id);
  if(lifted&&shifts.includes(finger.key)&&!finger.used&&!finger.was)latch(finger.key);
  Board.lift(finger.key,'finger'+id);
}
// Whoever leaves the page may never be seen to let go.
function stopAll(){for(const id of [...fingers.keys()])stop(id,false)}

surface.addEventListener('pointerdown',start);
surface.addEventListener('pointerup',e=>stop(e.pointerId,true));
surface.addEventListener('pointercancel',e=>stop(e.pointerId,false));
surface.addEventListener('mousedown',e=>{e.preventDefault();Sheet.focus()});
surface.addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('blur',stopAll);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopAll()});
})();
