'use strict';
// The real keyboard: the board follows it, and what it does on the sheet goes through the same commands.
(()=>{
const mac=/Mac|iPhone|iPad/.test(navigator.platform);

// ---- On the board
const press=(codes,by)=>{for(const code of codes)Board.hold(Board.key(code),by)};
const tap=codes=>{for(const code of codes)Board.tap(Board.key(code))};
// A Mac says nothing when caps lock, or a key pressed with cmd, comes up: there those are only tapped.
const silent=e=>mac&&(e.code==='CapsLock'||e.metaKey&&!e.code.startsWith('Meta'));

// ---- On the sheet
const onButton=()=>document.activeElement?.tagName==='BUTTON';
function write(e){
  if(e.isComposing||onButton()&&/^( |Enter)$/.test(e.key))return;
  const typing=e.getModifierState('AltGraph'),ctrl=mac?e.metaKey:e.ctrlKey&&!typing;
  // Alt, the windows key, and ctrl on a Mac belong to the computer. So does pasting: it comes as an event, below.
  if(mac?e.ctrlKey:e.metaKey||e.altKey&&!typing)return;
  if(ctrl&&e.key.toLowerCase()==='v'||e.shiftKey&&e.key==='Insert')return;
  const letter=[...e.key].length===1?e.key:e.key==='Enter'?'\n':undefined;
  const name=mac&&ctrl?{ArrowLeft:'Home',ArrowRight:'End',ArrowUp:'PageUp',ArrowDown:'PageDown'}[e.key]??e.key:e.key;
  if(Commands.run({name,letter,ctrl:mac&&name!==e.key?false:ctrl,shift:e.shiftKey,word:mac?e.altKey:ctrl}))e.preventDefault();
}
addEventListener('paste',e=>{const words=e.clipboardData?.getData('text/plain');if(words){e.preventDefault();Commands.insert(words)}});

// While the window is in use, every key stays down for as long as it is held, also when it moves on
// to another part of the page, as tab does.
addEventListener('keydown',e=>{
  const codes=Layout.forKey(e.code);
  Sheet.setCaps(e.getModifierState('CapsLock'));
  if(!e.repeat){if(silent(e))tap(codes);else press(codes,'real'+e.code)}
  write(e);
});
addEventListener('keyup',e=>{
  for(const code of Layout.forKey(e.code))Board.lift(Board.key(code),'real'+e.code);
  Sheet.setCaps(e.getModifierState('CapsLock'));
});
addEventListener('blur',()=>Board.release('real'));

// On a computer it is ready to type.
if(matchMedia('(pointer:fine)').matches)Sheet.focus();
})();
