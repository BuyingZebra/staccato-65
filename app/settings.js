'use strict';
// Light or dark, and the sound: two buttons, both remembered.
(()=>{
const keep=(name,value)=>{try{localStorage.setItem('staccato65.'+name,value)}catch{}};
const kept=name=>{try{return localStorage.getItem('staccato65.'+name)}catch{}};
const dark=document.getElementById('dark'),loud=document.getElementById('loud');
const isOn=button=>button.getAttribute('aria-pressed')==='true';
const show=(button,on)=>button.setAttribute('aria-pressed',on);

async function light(on){
  show(dark,on);
  const done=await Board.theme(on);
  if(done===undefined)return;
  if(!done)show(dark,false);   // its pictures could not be had: it stays light
  document.documentElement.classList.toggle('dark',on&&done);
  document.querySelector('meta[name=theme-color]').content=getComputedStyle(document.documentElement).backgroundColor;
}
function noise(on){show(loud,on);Sound.turn(on)}

dark.addEventListener('click',()=>{const on=!isOn(dark);keep('dark',on);light(on);Sheet.focus()});
loud.addEventListener('click',()=>{
  const on=!isOn(loud);
  noise(on);
  keep('sound',on?'on':'off');
  if(on)Board.tap(Board.key('Space'));
  Sheet.focus();
});
if(kept('dark')==='true')light(true);
if(kept('sound')==='off')noise(false);

// With ?sound at the end of the address, or after five taps on the speaker, the page says how the sound is doing.
function report(){
  if(document.getElementById('report'))return;
  const script=document.createElement('script');
  script.id='report';script.src='app/report.js';
  document.head.append(script);
}
let taps=[];
loud.addEventListener('click',()=>{taps=[...taps,performance.now()].slice(-5);if(taps.length===5&&taps[4]-taps[0]<3000)report()});
if(new URLSearchParams(location.search).has('sound'))report();
})();
