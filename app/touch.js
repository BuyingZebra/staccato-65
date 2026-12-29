'use strict';
// A finger or the mouse on the board.
(()=>{
const {surface}=Board,firstMs=450,nextMs=45;   // held down, a key repeats, as on a real one
const single=/^(Fn|Escape|Caps|Shift|Control|Alt|Meta|Insert|Page)/;
const fingers=new Map();
// As on a real keyboard, a key is down for as long as it is held, and no longer. These work while they are
// down, held by another finger or on the real keyboard.
const isDown=(...codes)=>codes.some(code=>Board.key(code).holds.size);

// With fn, the keys that this board does not have.
const withFn={ArrowLeft:'Home',ArrowRight:'End',ArrowUp:'PageUp',ArrowDown:'PageDown',Backspace:'Delete'};
function read(key){
  const {code,plain}=key,shift=isDown('ShiftLeft','ShiftRight'),ctrl=isDown('ControlLeft'),fn=isDown('Fn');
  if(fn&&code==='Escape')return {letter:shift?'~':'`',shift,ctrl};
  const letter=/^[a-z]$/.test(plain),upper=shift!==(letter&&Sheet.caps());
  return {name:fn&&withFn[code]||code,letter:plain&&(upper&&!ctrl?key.shifted:plain),shift,ctrl,word:ctrl};
}
function type(key,finger){
  if(key.code==='CapsLock')return Sheet.setCaps(!Sheet.caps());
  const what=read(key);
  if(Commands.isClipboard(what))finger.later=()=>Commands.run(what);
  else Commands.run(what);
  if(single.test(key.code)||what.ctrl&&what.letter)return;
  const again=()=>{Commands.run(what);finger.timer=setTimeout(again,nextMs)};
  finger.timer=setTimeout(again,firstMs);
}
function start(e){
  const key=!e.button&&Board.find(e.clientX,e.clientY);
  if(!key)return;
  e.preventDefault();
  surface.setPointerCapture(e.pointerId);
  Board.hold(key,'finger'+e.pointerId);
  const finger={key};
  fingers.set(e.pointerId,finger);
  type(key,finger);
}
function stop(id,lifted){
  const finger=fingers.get(id);
  if(!finger)return;
  clearTimeout(finger.timer);
  fingers.delete(id);
  if(lifted)finger.later?.();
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
