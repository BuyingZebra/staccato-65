'use strict';
// A keyboard that follows what is typed. Every key was photographed in the 3D scene at three
// depths with the keys around it up. A press plays through them on one canvas over the picture.
(()=>{
const board=document.getElementById('board'),page=document.getElementById('typed'),caps=document.getElementById('capsOn');
const canvas=board.querySelector('canvas'),ink=canvas.getContext('2d');
const depths=[0,.4,.8,1],downMs=40,upMs=110,still=matchMedia('(prefers-reduced-motion: reduce)');
// Light and dark have a set of pictures each; the dark one is fetched when first wanted.
const sets={},load=set=>sets[set]??=[1,2,3].map(n=>{const image=new Image();image.src=`pictures/${set}down-${n}.webp`;image.decode().catch(()=>{});return image});
let sheets=load('');
// code, what it types, what it types with shift, and its place in the picture
const keys=new Map(KEYBOARD.map(([code,plain,shifted,x,y,w,h])=>[code,{code,plain,shifted,x,y,w,h,at:0,from:0,to:0,began:0,since:0,holds:new Set()}]));

// ---- Moving
const moving=new Set();
let frame=0;
function draw(key){
  const {x,y,w,h,at}=key;
  ink.clearRect(x,y,w,h);
  const n=depths.findLastIndex(d=>d<=at);
  if(n)ink.drawImage(sheets[n-1],x,y,w,h,x,y,w,h);
  if(n<3&&at>depths[n]){
    ink.globalAlpha=(at-depths[n])/(depths[n+1]-depths[n]);
    ink.drawImage(sheets[n],x,y,w,h,x,y,w,h);
    ink.globalAlpha=1;
  }
}
function move(now){
  for(const key of moving){
    const {from,to}=key,down=to>from;
    const t=still.matches?1:Math.min(1,Math.max(0,now-key.began)/((down?downMs:upMs)*Math.abs(to-from)||1));
    // Both ways fastest at the start, and a press has a head start: over half the way down in its first picture.
    key.at=from+(to-from)*(1-(1-t)**(down?1.5:2));
    draw(key);
    if(t===1)moving.delete(key);
  }
  frame=moving.size?requestAnimationFrame(move):0;
}
function go(key,to){
  if(key.to===to)return;
  Object.assign(key,{from:key.at,to,began:performance.now()-(to?18:0)});
  moving.add(key);
  if(!frame)frame=requestAnimationFrame(move);
}
const sound=(key,up)=>Sound.play(key.code==='Space'?'space':key.w>canvas.width/12?'wide':'letter',(key.x+key.w/2)/canvas.width*2-1,Math.min(4,key.y/canvas.height*5|0),up);
// A key stays down while anything holds it: the real key, a finger, or shift waiting for a letter.
function hold(key,by){
  if(!key)return;
  clearTimeout(key.lifting);
  if(!key.holds.size)sound(key,false);
  key.holds.add(by);
  key.since=performance.now();
  go(key,1);
}
function lift(key,by){
  if(!key?.holds.delete(by)||key.holds.size)return;
  // Even the shortest tap gets all the way down.
  key.lifting=setTimeout(()=>{go(key,0);sound(key,true)},Math.max(0,downMs+25-performance.now()+key.since));
}
function tap(key){hold(key,'tap');lift(key,'tap')}

// ---- The real keyboard, while the window is in use. Every key stays down for as long as it is held,
// also when it moves on to another part of the page, as tab does.
// A Mac says nothing when caps lock, or a key pressed with cmd, comes up: there those are only tapped.
const mac=/Mac|iPhone|iPad/.test(navigator.platform);
const shifts=['ShiftLeft','ShiftRight'].map(code=>keys.get(code));
// This board has no ` or F keys of its own: those are fn with esc, or fn with a number.
const layered={Backquote:'Escape',F10:'Digit0',F11:'Minus',F12:'Equal'};
for(let n=1;n<10;n++)layered['F'+n]='Digit'+n;
const pressed=code=>layered[code]?[keys.get('Fn'),keys.get(layered[code])]:[keys.get(code)];
addEventListener('keydown',e=>{
  if(layered[e.code]){if(!e.repeat)for(const key of pressed(e.code))hold(key,'real'+e.code);return}
  const key=keys.get(e.code);
  caps.hidden=!e.getModifierState('CapsLock');
  if(!key)return;
  if(mac&&(e.code==='CapsLock'||e.metaKey&&!e.code.startsWith('Meta'))){if(!e.repeat)tap(key)}
  else if(!e.repeat)hold(key,'real');
});
addEventListener('keyup',e=>{if(layered[e.code])for(const key of pressed(e.code))lift(key,'real'+e.code);else lift(keys.get(e.code),'real');caps.hidden=!e.getModifierState('CapsLock')});
addEventListener('blur',()=>{for(const key of keys.values())for(const by of [...key.holds])if(String(by).startsWith('real'))lift(key,by)});
// A phone's own keyboard gives letters, not keys.
let known=0;
addEventListener('keydown',e=>{if(keys.has(e.code)||layered[e.code])known=performance.now()},true);
const typing=new Map([[' ','Space'],['\n','Enter']]);
for(const {code,plain,shifted} of keys.values())if(plain?.length===1&&plain>' '){typing.set(plain,code);typing.set(shifted,'+'+code)}
page.addEventListener('beforeinput',e=>{
  if(performance.now()-known<60)return;
  if(e.inputType.startsWith('delete'))return tap(keys.get('Backspace'));
  if(e.inputType==='insertLineBreak')return tap(keys.get('Enter'));
  const last=[...(e.data||'')].at(-1);
  if(last==='`'||last==='~'){if(last==='~')tap(shifts[0]);tap(keys.get('Fn'));return tap(keys.get('Escape'))}
  const code=typing.get(last==='’'||last==='‘'?"'":last==='“'||last==='”'?'"':last);
  if(!code)return;
  if(code[0]==='+')tap(shifts[0]);
  tap(keys.get(code.replace('+','')));
});

// ---- A finger or the mouse on the picture
// Shift works while it is held, by a finger or on the real keyboard. Only tapped, it stays down for one letter.
let latched=null,capsOn=false;
const shifted=()=>shifts.some(key=>key.holds.size);
function latch(key){if(latched)lift(latched,'latch');latched=key;if(key)hold(key,'latch')}
function put(text){page.setRangeText(text,page.selectionStart,page.selectionEnd,'end')}
function caret(at){page.setSelectionRange(at,at)}
function type(key){
  const {code,plain}=key,start=page.selectionStart,end=page.selectionEnd,text=page.value;
  if(code==='Backspace'||code==='Delete'){
    if(start!==end)put('');
    else if(code==='Backspace'&&start)page.setRangeText('',start-1,start,'end');
    else if(code==='Delete')page.setRangeText('',start,start+1,'end');
  }else if(code==='ArrowLeft')caret(Math.max(0,start-1));
  else if(code==='ArrowRight')caret(end+1);
  else if(code==='PageUp')caret(0);
  else if(code==='PageDown')caret(text.length);
  else if(code==='ArrowUp'||code==='ArrowDown'){
    const line=text.lastIndexOf('\n',start-1)+1,next=text.indexOf('\n',start);
    if(code==='ArrowUp')caret(line?Math.min(line-1,text.lastIndexOf('\n',line-2)+1+start-line):0);
    else if(next<0)caret(text.length);
    else{const stop=text.indexOf('\n',next+1);caret(Math.min(next+1+start-line,stop<0?text.length:stop))}
  }else if(code==='CapsLock'){capsOn=caps.hidden;caps.hidden=!capsOn}
  else if(plain){
    const letter=/^[a-z]$/.test(plain),upper=shifted()!==(letter&&!caps.hidden);
    put(upper?key.shifted:plain);
    if(latched)latch(null);
    for(const finger of fingers.values())finger.used=true;
  }
  page.scrollTop=start===text.length?page.scrollHeight:page.scrollTop;
}
const fingers=new Map();
// This is the keyboard here: a phone need not bring its own.
if(matchMedia('(pointer:coarse)').matches)page.inputMode='none';
canvas.addEventListener('pointerdown',e=>{
  if(e.button)return;
  // On an upright phone the board lies on its side, its top to the right.
  const box=canvas.getBoundingClientRect(),side=box.height>box.width;
  const x=(side?(e.clientY-box.top)/box.height:(e.clientX-box.left)/box.width)*canvas.width;
  const y=(side?(box.right-e.clientX)/box.width:(e.clientY-box.top)/box.height)*canvas.height;
  const key=[...keys.values()].find(k=>x>=k.x&&x<k.x+k.w&&y>=k.y&&y<k.y+k.h);
  if(!key)return;
  e.preventDefault();
  canvas.setPointerCapture(e.pointerId);
  hold(key,e.pointerId);
  const finger={key,used:false};
  if(shifts.includes(key)){
    finger.was=latched;
    if(latched)latch(null);
    return fingers.set(e.pointerId,finger);
  }
  type(key);
  // Held down, it repeats, as on a real one.
  const again=()=>{type(key);finger.timer=setTimeout(again,45)};
  if(!/^(Fn|Escape|Caps|Control|Alt|Meta|Insert|Page)/.test(key.code))finger.timer=setTimeout(again,450);
  fingers.set(e.pointerId,finger);
});
function done(e){
  const finger=fingers.get(e.pointerId);
  if(!finger)return;
  clearTimeout(finger.timer);
  fingers.delete(e.pointerId);
  if(shifts.includes(finger.key)&&!finger.used&&!finger.was&&e.type==='pointerup')latch(finger.key);
  lift(finger.key,e.pointerId);
}
canvas.addEventListener('pointerup',done);
canvas.addEventListener('pointercancel',done);
canvas.addEventListener('mousedown',e=>{e.preventDefault();page.focus({preventScroll:true})});
canvas.addEventListener('contextmenu',e=>e.preventDefault());

// ---- Light or dark, and the sound: both remembered
const keep=(name,value)=>{try{localStorage.setItem('staccato65.'+name,value)}catch{}},kept=name=>{try{return localStorage.getItem('staccato65.'+name)}catch{}};
const dark=document.getElementById('dark'),night=board.querySelector('.night');
async function light(on){
  dark.setAttribute('aria-pressed',on);
  if(on&&!night.src)night.src='pictures/dark-up.webp';
  const next=load(on?'dark-':'');
  await Promise.allSettled([on&&night.decode(),...next.map(image=>image.decode())]);
  if(dark.getAttribute('aria-pressed')!==String(on))return;
  document.documentElement.classList.toggle('dark',on);
  sheets=next;
  for(const key of keys.values())if(key.at)draw(key);
}
dark.addEventListener('click',()=>{const on=dark.getAttribute('aria-pressed')!=='true';keep('dark',on);light(on);page.focus({preventScroll:true})});
if(kept('dark')==='true')light(true);
const loud=document.getElementById('loud'),noise=on=>{loud.setAttribute('aria-pressed',on);Sound.turn(on)};
if(kept('sound')==='off')noise(false);
loud.addEventListener('click',()=>{const on=loud.getAttribute('aria-pressed')!=='true';noise(on);keep('sound',on?'on':'off');if(on)Sound.play('letter',.6,0,false);page.focus({preventScroll:true})});
// The two buttons are keys too: down at once, up when let go, and heard.
for(const button of[loud,dark]){
  let since=0;
  button.addEventListener('pointerdown',()=>{since=performance.now();button.classList.add('down');Sound.play('letter',.6,0,false)});
  for(const end of['pointerup','pointerleave','pointercancel'])button.addEventListener(end,()=>{
    if(!since)return;
    setTimeout(()=>{button.classList.remove('down');Sound.play('letter',.6,0,true)},Math.max(0,since+65-performance.now()));since=0;
  });
}
})();
