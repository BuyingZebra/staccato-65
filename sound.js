'use strict';
// The sound of the keys, made here from nothing: no recordings. A key that lands is a short burst
// of noise and a few low tones that die away at once; how low and how long makes the character.
const Sound=(()=>{
const FEELS={ // tones: pitch, loudness, length in ms. noise: brightness, loudness, length in ms
  creamy:{tones:[[420,.5,11],[790,.4,8],[1380,.2,5],[2300,.07,3]],noise:[3600,1.5,9]},
  thocky:{tones:[[245,.72,15],[440,.55,12],[830,.26,7]],noise:[2000,1.7,11]},
  clicky:{tones:[[520,.34,8],[1250,.28,6],[2450,.18,4]],noise:[7000,.9,5],click:true}
};
const SIZES={letter:[1,1,1],wide:[.87,1.12,1.05],space:[.68,1.3,1.2]}; // pitch, length, loudness
let feel='creamy',out=null,context=null,takes=new Map();
function make(name,size,up){
  const {tones,noise,click}=FEELS[name],[pitch,length,loud]=SIZES[size],rate=context.sampleRate;
  const buffer=context.createBuffer(1,Math.ceil(rate*.26),rate),wave=buffer.getChannelData(0);
  const land=(at,gain,bend)=>{ // one landing, `at` seconds in
    const from=Math.round(at*rate),wobble=()=>1+(Math.random()-.5)*.08;
    for(const [f,g,ms] of tones){
      const w=2*Math.PI*f*pitch*bend*wobble()/rate,decay=1/(ms*length*(up?.6:1)*wobble()*rate/1000),level=g*gain*wobble();
      for(let i=from;i<wave.length;i++){const t=i-from;wave[i]+=level*Math.sin(w*t)*Math.exp(-t*decay)}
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
  if(up){land(.002,.36,1.35);if(click)snap(0,.12)}
  else{
    if(click)snap(0,.22);
    land(.007,.1,1.8);land(.016,loud,1);
    if(size==='space')land(.031,.22,1.5); // its wire settles a moment later
  }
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
function play(size,side,up){
  if(feel==='off')return;
  start();if(context.state!=='running')context.resume();
  const id=feel+size+up;
  if(!takes.has(id))takes.set(id,Array.from({length:4},()=>make(feel,size,up)));
  const take=takes.get(id),source=context.createBufferSource(),gain=context.createGain(),pan=context.createStereoPanner();
  source.buffer=take[Math.random()*take.length|0];
  source.playbackRate.value=.96+Math.random()*.08;
  gain.gain.value=.8+Math.random()*.3;
  pan.pan.value=side*.55;
  source.connect(gain).connect(pan).connect(out);source.start();
}
return {play,choose(name){feel=name},feels:['off',...Object.keys(FEELS)]};
})();
