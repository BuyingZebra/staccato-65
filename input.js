'use strict';
// The real keyboard, and a phone's own: the board follows what they do. They write on the sheet themselves.
(()=>{
const press=(codes,by)=>{for(const code of codes)Board.hold(Board.key(code),by)};
const tap=codes=>{for(const code of codes)Board.tap(Board.key(code))};
// A Mac says nothing when caps lock, or a key pressed with cmd, comes up: there those are only tapped.
const mac=/Mac|iPhone|iPad/.test(navigator.platform);
const silent=e=>mac&&(e.code==='CapsLock'||e.metaKey&&!e.code.startsWith('Meta'));
let known=0;

// While the window is in use, every key stays down for as long as it is held, also when it moves on
// to another part of the page, as tab does.
addEventListener('keydown',e=>{
  const codes=Layout.forKey(e.code);
  if(codes.length)known=performance.now();
  Sheet.setCaps(e.getModifierState('CapsLock'));
  if(e.repeat)return;
  if(silent(e))tap(codes);else press(codes,'real'+e.code);
},true);
addEventListener('keyup',e=>{
  for(const code of Layout.forKey(e.code))Board.lift(Board.key(code),'real'+e.code);
  Sheet.setCaps(e.getModifierState('CapsLock'));
});
addEventListener('blur',()=>Board.release('real'));

// A phone's own keyboard gives letters, not keys.
Sheet.page.addEventListener('beforeinput',e=>{
  if(performance.now()-known<60)return;
  if(e.inputType.startsWith('delete'))tap(['Backspace']);
  else if(e.inputType==='insertLineBreak')tap(['Enter']);
  else tap(Layout.forLetter([...(e.data||'')].at(-1)));
});

// On a computer it is ready to type. On a phone this is the keyboard, and it need not bring its own.
if(matchMedia('(pointer:fine)').matches)Sheet.focus();
if(matchMedia('(pointer:coarse)').matches)Sheet.page.inputMode='none';
})();
