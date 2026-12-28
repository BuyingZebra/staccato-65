'use strict';
// The sound of the keys, made here from nothing: no recordings. A key that lands is a crowd of low
// tones, packed close together and damped at once, under a short, muted burst of noise. The crowd is
// what makes it dense: a few clear tones with gaps between them sound like tapping an empty box.
const Sound=(()=>{
const TONES=26,LOW=135,HIGH=1500;        // how many, and from where to where, in Hz
const SIZES={letter:[1,1,1],wide:[.9,1.1,1.05],space:[.8,1.2,1.2]}; // pitch, length, loudness
const ROWS=[1.06,1.03,1,.97,.95];        // keys further back sound a little higher
let on=true,out=null,context=null;
const takes=new Map();
function make(size,up){
  const [pitch,length,loud]=SIZES[size],rate=context.sampleRate;
  const buffer=context.createBuffer(1,Math.ceil(rate*.15),rate),wave=buffer.getChannelData(0);
  for(let n=0;n<TONES;n++){
    const place=(n+Math.random()*.9)/TONES,f=LOW*(HIGH/LOW)**place*pitch*(up?1.25:1);
    const level=(1-.62*place)*(.75+Math.random()*.5),turn=Math.random()*2*Math.PI;
    const w=2*Math.PI*f/rate,decay=1000/(rate*(13-8*place)*length*(up?.65:1)),swell=1000/(rate*(1.6-1.3*place));
    for(let i=0;i<wave.length;i++)wave[i]+=level*Math.sin(w*i+turn)*Math.exp(-i*decay)*(1-Math.exp(-i*swell));
  }
  // The touch itself: noise with its top taken off
  const soft=1-Math.exp(-2*Math.PI*2700/rate),decay=1000/(rate*7);
  let a=0,b=0;
  for(let i=0;i<wave.length;i++){a+=soft*(Math.random()*2-1-a);b+=soft*(a-b);wave[i]+=9*b*Math.min(1,i*1000/rate/.4)*Math.exp(-i*decay)}
  // Every take equally strong. The way up is half as loud: any louder and it sounds like another key.
  let power=0;for(const v of wave)power+=v*v;
  const level=15*loud*(up?.5:1)*Math.sqrt(rate/48000/power);
  for(let i=0;i<wave.length;i++)wave[i]*=level;
  return buffer;
}
function start(){
  context=new (window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'});
  out=context.createDynamicsCompressor();out.connect(context.destination);
}
function play(size,side,row,up){
  if(!on)return;
  if(!context)start();
  if(context.state!=='running')context.resume();
  const id=size+up;
  if(!takes.has(id))takes.set(id,Array.from({length:6},()=>make(size,up)));
  const take=takes.get(id),source=context.createBufferSource(),gain=context.createGain(),pan=context.createStereoPanner();
  source.buffer=take[Math.random()*take.length|0];
  source.playbackRate.value=ROWS[row]*(.98+Math.random()*.04);
  gain.gain.value=.9+Math.random()*.2;
  pan.pan.value=side*.55;
  source.connect(gain).connect(pan).connect(out);source.start();
}
return {play,turn(value){on=value}};
})();
