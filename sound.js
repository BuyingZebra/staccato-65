'use strict';
// Plays the keys: real presses from takes.js, never the same one twice in a row.
const Sound=(()=>{
const SIZES={letter:[1,1],wide:[.9,1.1],space:[.76,1.3]}; // pitch, loudness
const ROWS=[1.05,1.02,1,.98,.96];                         // keys further back sound a little higher
let on=true,out=null,context=null,waiting=false,down,up,last;
const wake=list=>list.map(text=>{
  const bytes=Uint8Array.from(atob(text),c=>c.charCodeAt(0)),wave=new Int16Array(bytes.buffer),buffer=context.createBuffer(1,wave.length,TAKES.rate);
  buffer.getChannelData(0).set(Float32Array.from(wave,v=>v/32768));
  return buffer;
});
// Made ready while the page loads, and woken by the first touch, so that the first key is as quick as the rest.
function start(){
  context=new (window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'});
  out=context.createGain();out.connect(context.destination);
  down=wake(TAKES.down);up=wake(TAKES.up);
}
function play(size,side,row,lifted){
  if(!on)return;
  if(context.state!=='running'){wakeUp();if(waiting)return;waiting=true} // one key may wait for it, not a pile
  const list=lifted?up:down,[pitch,loud]=SIZES[size];
  let take;do take=list[Math.random()*list.length|0];while(take===last);
  last=take;
  const source=context.createBufferSource(),gain=context.createGain(),pan=context.createStereoPanner();
  source.buffer=take;
  source.playbackRate.value=pitch*ROWS[row]*(.98+Math.random()*.04);
  gain.gain.value=loud*(lifted?.36:.72)*(.85+Math.random()*.25);
  pan.pan.value=side*.5;
  source.connect(gain).connect(pan).connect(out);
  source.start(lifted?0:context.currentTime+.012); // the key moves first, then it lands
}
// Phones allow sound only once a finger comes up, computers as soon as a key goes down. A phone may also
// put it to sleep again after a call or another app, so every touch checks.
function wakeUp(){
  if(!on||context.state==='running')return;
  // Without this an iPhone set to silent mutes the page, as if it were a ringtone.
  if(navigator.audioSession)navigator.audioSession.type='playback';
  context.resume().catch(()=>{});
}
start();
context.addEventListener('statechange',()=>{if(context.state==='running')waiting=false});
for(const touch of['pointerdown','pointerup','touchend','click','keydown'])addEventListener(touch,wakeUp,true);
return {play,turn(value){on=value;if(!on&&navigator.audioSession)navigator.audioSession.type='auto'}};
})();
