'use strict';
// Plays the keys: real presses from takes.js, never the same one twice in a row.
const Sound=(()=>{
const SIZES={letter:[1,1],wide:[.9,1.1],space:[.76,1.3]}; // pitch, loudness
const ROWS=[1.05,1.02,1,.98,.96];                         // keys further back sound a little higher
const ready=list=>list.map(text=>{
  const bytes=Uint8Array.from(atob(text),c=>c.charCodeAt(0)),wave=new Int16Array(bytes.buffer);
  const buffer=new AudioBuffer({length:wave.length,numberOfChannels:1,sampleRate:TAKES.rate});
  buffer.getChannelData(0).set(Float32Array.from(wave,v=>v/32768));
  return buffer;
});
const down=ready(TAKES.down),up=ready(TAKES.up),touch=matchMedia('(pointer:coarse)').matches;
let on=true,out=null,context=null,last,missed=null,clock=-1,seen=0,made=0,madeAt=0,trouble='';
const running=()=>context?.state==='running';
function make(){
  context?.close().catch(()=>{});
  const mine=context=new (window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'});
  out=context.createGain();out.connect(context.destination);
  made++;madeAt=performance.now();clock=-1;
  // The one key that was pressed before there was sound is heard as soon as there is.
  context.addEventListener('statechange',()=>{if(mine!==context||!running()||!missed)return;const {key,at}=missed;missed=null;if(performance.now()-at<700)play(...key)});
}
// A computer has its sound made while the page loads, so that the first key is as quick as the rest.
// A phone allows it only from within a touch, as the finger comes up, and an iPhone may stay silent
// for good if it was made any earlier. So there it is made in the touch, and made anew if it is ever
// found asleep (a call, another app) or standing still.
function wakeUp(event){
  if(!on)return;
  const now=performance.now();
  if(running()){
    if(context.currentTime!==clock||now-seen<200){if(now-seen>=200){clock=context.currentTime;seen=now}return}
  }
  try{
    // Without this an iPhone set to silent mutes the page, as if it were a ringtone.
    // Inside another page it may be refused, and then the keys must still sound.
    try{if(navigator.audioSession&&navigator.audioSession.type!=='playback')navigator.audioSession.type='playback'}catch(e){trouble='session: '+e}
    // It needs a moment to start: quick taps must not throw it away and begin again each time.
    if(!context||touch&&event?.type==='touchend'&&now-madeAt>1500)make();
    if(!running())context.resume().catch(e=>{trouble=String(e)});
  }catch(e){trouble=String(e)}
}
if(!touch)make();
for(const type of touch?['touchend','click','keydown']:['pointerdown','keydown'])addEventListener(type,wakeUp,true);
function play(size,side,row,lifted){
  if(!on)return;
  if(!running()){if(!lifted)missed={key:[size,side,row,lifted],at:performance.now()};if(context)wakeUp();return}
  const list=lifted?up:down,[pitch,loud]=SIZES[size];
  let take;do take=list[Math.random()*list.length|0];while(take===last);
  last=take;
  const source=context.createBufferSource(),gain=context.createGain(),pan=context.createStereoPanner();
  source.buffer=take;
  source.playbackRate.value=pitch*ROWS[row]*(.98+Math.random()*.04);
  gain.gain.value=loud*(lifted?.24:.74)*(.85+Math.random()*.25);
  pan.pan.value=side*.3;
  source.connect(gain).connect(pan).connect(out);
  source.start(lifted?0:context.currentTime+.012); // the key moves first, then it lands
}
function turn(value){
  on=value;
  if(!on)context?.suspend().catch(()=>{});
  else if(context)wakeUp();
}
// With ?sound at the end of the address, or after five taps on the speaker, the page says how the sound is doing.
let report=()=>{
  report=()=>{};
  const line=document.createElement('pre');
  line.style.cssText='position:fixed;left:8px;bottom:8px;right:8px;margin:0;padding:8px;font:12px/1.4 monospace;white-space:pre-wrap;background:#000c;color:#fff;border-radius:8px;pointer-events:none;z-index:9';
  document.body.append(line);
  setInterval(()=>{line.textContent=`${document.getElementById('version').textContent}${self!==top?' (inside a page)':''} · sound ${on?'on':'off'} · ${context?.state??'not made yet'} · made ${made} · clock ${context?.currentTime.toFixed(1)??'-'} · ${context?.sampleRate??'-'} Hz · session ${navigator.audioSession?.type??'none'} · ${trouble||'no trouble'}\n${(navigator.userAgent.match(/(iPhone OS|Android) [\d_.]+|Version\/[\d.]+|CriOS\/\d+|GSA\/\d+/g)||[]).join(' ')}`},300);
};
if(new URLSearchParams(location.search).has('sound'))report();
let taps=[];
document.getElementById('loud').addEventListener('click',()=>{taps=[...taps,performance.now()].slice(-5);if(taps.length===5&&taps[4]-taps[0]<3000)report()});
return {play,turn};
})();
