'use strict';
// A finger or the mouse on the board.
(()=>{
const {surface}=Board,firstMs=450,nextMs=45,tapMs=400;   // held down, a key repeats, as on a real one
const single=/^(Fn|Escape|Caps|Control|Alt|Meta|Insert|Page)/;
const fingers=new Map();

// Shift, ctrl and fn work while they are held, by a finger or on the real keyboard. Only tapped, they stay
// down for the next key, so that one thumb can do ctrl and A. Moving the caret does not use them up.
const groups={shift:['ShiftLeft','ShiftRight'],ctrl:['ControlLeft'],fn:['Fn']};
const members=name=>groups[name].map(Board.key);
const groupOf=key=>Object.keys(groups).find(name=>groups[name].includes(key.code));
const isDown=name=>members(name).some(key=>key.holds.size);
const latched=new Map();
function latch(name,key){latched.set(name,key);Board.hold(key,'latch')}
function unlatch(name){const key=latched.get(name);latched.delete(name);if(key)Board.lift(key,'latch');return !!key}

// With fn, the keys that this board does not have.
const withFn={ArrowLeft:'Home',ArrowRight:'End',ArrowUp:'PageUp',ArrowDown:'PageDown',Backspace:'Delete'};
function read(key){
  const [shift,ctrl,fn]=['shift','ctrl','fn'].map(isDown),{code,plain}=key;
  if(fn&&code==='Escape')return {letter:shift?'~':'`',shift,ctrl};
  const letter=/^[a-z]$/.test(plain),upper=shift!==(letter&&Sheet.caps());
  return {name:fn&&withFn[code]||code,letter:plain&&(upper&&!ctrl?key.shifted:plain),shift,ctrl,word:ctrl};
}
function type(key,finger){
  if(key.code==='CapsLock')return Sheet.setCaps(!Sheet.caps());
  const what=read(key);
  if(Commands.isClipboard(what))finger.later=()=>Commands.run(what);
  else Commands.run(what);
  for(const other of fingers.values())other.used=true;
  if(!Commands.isMove(what.name))for(const name of [...latched.keys()])unlatch(name);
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
  const finger={key,used:false,began:performance.now()},name=groupOf(key);
  if(name)finger.was=unlatch(name);
  else type(key,finger);
  fingers.set(e.pointerId,finger);
}
function stop(id,lifted){
  const finger=fingers.get(id);
  if(!finger)return;
  clearTimeout(finger.timer);
  fingers.delete(id);
  const name=groupOf(finger.key);
  if(lifted){
    finger.later?.();
    if(name&&!finger.used&&!finger.was&&performance.now()-finger.began<tapMs)latch(name,finger.key);
  }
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
