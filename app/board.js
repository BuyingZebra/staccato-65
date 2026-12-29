'use strict';
// The picture of the board, and how its keys move. Every key was photographed in the 3D scene at
// three depths with the keys around it up. A press plays through them on one canvas over the picture.
const Board=(()=>{
const board=document.getElementById('board'),night=board.querySelector('.night');
const surface=board.querySelector('canvas'),ink=surface.getContext('2d');
const depths=[0,.4,.8,1],downMs=40,upMs=110,still=matchMedia('(prefers-reduced-motion: reduce)');
const keys=new Map(KEYBOARD.map(([code,plain,shifted,x,y,w,h])=>[code,{code,plain,shifted,x,y,w,h,at:0,from:0,to:0,began:0,since:0,holds:new Set()}]));
const key=code=>keys.get(code);

// ---- The pictures. Only the set on show, light or dark, is held on to: each takes 8 MB.
let sheets=[],set='',turn=0,tried=0;
const address=name=>`pictures/${name}.webp?v=${board.dataset.mark}`;
async function open(name){
  try{
    const image=new Image();
    image.src=address(name);
    await image.decode();
    return image;
  }catch{return null}
}
const sheetsOf=name=>Promise.all([1,2,3].map(n=>open(`${name}down-${n}`)));
function use(next,name){
  sheets=next;set=name;
  for(const key of keys.values())if(key.at)draw(key);
}
// True once it is on show, false if it could not be had, nothing if another choice came after it.
async function theme(dark){
  const mine=++turn,name=dark?'dark-':'';
  if(dark&&!night.getAttribute('src'))night.src=address('dark-up');
  const [next,rest]=await Promise.all([sheetsOf(name),!dark||night.decode().then(()=>true,()=>false)]);
  if(mine!==turn)return;
  if(!rest){night.removeAttribute('src');return false}
  use(next,name);
  return true;
}
// A picture that did not arrive is asked for again as the keys are used, every few seconds at most.
async function refill(){
  const now=performance.now();
  if(sheets.length<3||!sheets.includes(null)||now-tried<4000)return;
  tried=now;
  const mine=turn,next=await sheetsOf(set);
  if(mine===turn)use(next,set);
}

// ---- Moving
const moving=new Set();
let frame=0;
// Until a missing picture arrives, the one nearest to it stands in.
const sheet=n=>sheets[n]??sheets[n+1]??sheets[n-1]??sheets[n+2]??sheets[n-2];
function layer({x,y,w,h},n){const image=sheet(n);if(image)ink.drawImage(image,x,y,w,h,x,y,w,h)}
function draw(key){
  const {x,y,w,h,at}=key;
  ink.clearRect(x,y,w,h);
  const n=depths.findLastIndex(d=>d<=at);
  if(n)layer(key,n-1);
  if(n<3&&at>depths[n]){
    ink.globalAlpha=(at-depths[n])/(depths[n+1]-depths[n]);
    layer(key,n);
    ink.globalAlpha=1;
  }
}
function move(now){
  frame=0;   // first, so that a fault in here can never stop the keys for good
  for(const key of moving){
    const {from,to}=key,down=to>from;
    const t=still.matches?1:Math.min(1,Math.max(0,now-key.began)/((down?downMs:upMs)*Math.abs(to-from)||1));
    // Both ways fastest at the start, and a press has a head start: over half the way down in its first picture.
    key.at=from+(to-from)*(1-(1-t)**(down?1.5:2));
    if(t===1)moving.delete(key);
    draw(key);
  }
  if(moving.size)frame=requestAnimationFrame(move);
}
function go(key,to){
  if(key.to===to)return;
  Object.assign(key,{from:key.at,to,began:performance.now()-(to?18:0)});
  moving.add(key);
  if(!frame)frame=requestAnimationFrame(move);
}

// ---- Held and let go
const sound=(key,up)=>Sound.play(key.code==='Space'?'space':key.w>surface.width/12?'wide':'letter',(key.x+key.w/2)/surface.width*2-1,Math.min(4,key.y/surface.height*5|0),up);
// A key stays down while anything holds it: the real key, a finger, or shift waiting for a letter.
function hold(key,by){
  if(!key)return;
  clearTimeout(key.lifting);
  if(!key.holds.size)sound(key,false);
  key.holds.add(by);
  key.since=performance.now();
  go(key,1);
  refill();
}
function lift(key,by){
  if(!key?.holds.delete(by)||key.holds.size)return;
  // Even the shortest tap gets all the way down.
  key.lifting=setTimeout(()=>{go(key,0);sound(key,true)},Math.max(0,downMs+25-performance.now()+key.since));
}
function tap(key){hold(key,'tap');lift(key,'tap')}
// Lets go of everything that is held by something of this kind.
function release(kind){for(const key of keys.values())for(const by of [...key.holds])if(String(by).startsWith(kind))lift(key,by)}
// The key at a point on the screen. On an upright phone the board lies on its side, its top to the right.
function find(left,top){
  const box=surface.getBoundingClientRect(),side=box.height>box.width;
  const x=(side?(top-box.top)/box.height:(left-box.left)/box.width)*surface.width;
  const y=(side?(box.right-left)/box.width:(top-box.top)/box.height)*surface.height;
  return [...keys.values()].find(k=>x>=k.x&&x<k.x+k.w&&y>=k.y&&y<k.y+k.h);
}
theme(false);
// The browser gets the canvas ready the first time it is used. Not during the first press, but now, when all is quiet.
addEventListener('load',()=>setTimeout(()=>{if(!moving.size)ink.clearRect(0,0,1,1)},50),{once:true});
return {surface,key,find,hold,lift,tap,release,theme};
})();
