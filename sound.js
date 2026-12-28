'use strict';
// The sound of the keys, made here from nothing: no recordings. A key that lands is a short burst
// of noise and a few low tones that die away at once; how low and how long makes the character.
const Sound=(()=>{
const FEELS={ // tones: pitch, loudness, length in ms. noise: brightness, loudness, length in ms
  // A low, round body under a smooth, muted landing: creamy and thocky in one. The creamy lows
  // (tones with a fourth number, their swell in ms) come in just after the landing: warm, not boomy.
  creamy:{tones:[[156,.46,18,5],[222,.58,17,3.5],[318,.56,15],[420,.4,13,2],[560,.42,10],[1020,.17,6]],noise:[2300,1.25,11],soft:.0012},
  clicky:{tones:[[520,.34,8],[1250,.28,6],[2450,.18,4]],noise:[7000,.9,5],soft:.0002,click:true}
};
const SIZES={letter:[1,1,1],wide:[.87,1.12,1.05],space:[.78,1.2,1.2]}; // pitch, length, loudness
let feel='creamy',out=null,context=null,takes=new Map();
function make(name,size,up){
  const {tones,noise,click,soft:ease}=FEELS[name],[pitch,length,loud]=SIZES[size],rate=context.sampleRate;
  const buffer=context.createBuffer(1,Math.ceil(rate*.26),rate),wave=buffer.getChannelData(0);
  const land=(at,gain,bend)=>{ // one landing, `at` seconds in
    const from=Math.round(at*rate),wobble=()=>1+(Math.random()-.5)*.08;
    for(const [f,g,ms,swell] of tones){
      const w=2*Math.PI*f*pitch*bend*wobble()/rate,decay=1/(ms*length*(up?.6:1)*wobble()*rate/1000),level=g*gain*wobble();
      for(let i=from;i<wave.length;i++){const t=i-from;wave[i]+=level*Math.sin(w*t)*Math.exp(-t*decay)*(1-Math.exp(-t/rate/(swell?swell/1000:ease)))}
    }
    const soft=1-Math.exp(-2*Math.PI*noise[0]*(up?1.3:1)/rate),decay=1/(noise[2]*rate/1000);
    let low=0,lower=0;
    for(let i=from;i<wave.length;i++){
      const t=i-from;
      low+=soft*(Math.random()*2-1-low);lower+=soft*(low-lower);
      wave[i]+=noise[1]*gain*lower*Math.min(1,t/20)*Math.exp(-t*decay)*2;
    }
  };
  const snap=(at,gain)=>{ // the click of a clicky switch
    const from=Math.round(at*rate);
    for(let i=from;i<wave.length;i++){const t=(i-from)/rate;wave[i]+=gain*(Math.sin(2*Math.PI*3300*t)+.6*Math.sin(2*Math.PI*5200*t))*Math.exp(-t/.0022)}
  };
  if(up){land(.002,1,1.3);if(click)snap(0,.12)}
  else{
    if(click)snap(0,.22);
    land(.007,.1,1.8);land(.016,loud,1);
    if(size==='space')land(.031,.22,1.5); // its wire settles a moment later
  }
  // Every take equally strong, so that a choice changes the character and not the volume.
  // The way up is half as loud as the way down: any louder and it sounds like another key.
  let power=0;for(const v of wave)power+=v*v;
  const level=13*loud*(up?.5:1)*Math.sqrt(rate/48000)/Math.sqrt(power);
  for(let i=0;i<wave.length;i++)wave[i]*=level;
  return buffer;
}
function start(){
  if(context)return;
  context=new (window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'});
  out=context.createGain();out.gain.value=.85;
  const top=context.createDynamicsCompressor();out.connect(top).connect(context.destination);
  // A little of a small, soft room
  const room=context.createConvolver(),size=context.createBuffer(2,context.sampleRate*.16|0,context.sampleRate),wet=context.createGain();
  for(const side of[0,1]){const w=size.getChannelData(side);let low=0;for(let i=0;i<w.length;i++){low+=.25*(Math.random()*2-1-low);w[i]=low*Math.exp(-i/w.length*6)}}
  room.buffer=size;wet.gain.value=.16;out.connect(room).connect(wet).connect(top);
}
const ROWS=[1.09,1.04,1,.955,.92]; // keys further back ring a little higher
function play(size,side,row,up){
  if(feel==='off')return;
  start();if(context.state!=='running')context.resume();
  const id=feel+size+up;
  if(!takes.has(id))takes.set(id,Array.from({length:4},()=>make(feel,size,up)));
  const take=takes.get(id),source=context.createBufferSource(),gain=context.createGain(),pan=context.createStereoPanner();
  source.buffer=take[Math.random()*take.length|0];
  source.playbackRate.value=ROWS[row]*(.98+Math.random()*.04);
  gain.gain.value=.88+Math.random()*.2;
  pan.pan.value=side*.55;
  source.connect(gain).connect(pan).connect(out);source.start();
}
return {play,choose(name){feel=name},feels:['off',...Object.keys(FEELS)]};
})();
