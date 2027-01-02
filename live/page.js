// What fingers, the mouse and a real keyboard do. Nothing is drawn while nothing moves.
import {make} from './keys.js';

const canvas=document.getElementById('view'),speed=document.getElementById('speed'),hint=document.getElementById('hint');
// The same times as on the board of the app.
const downMs=40,upMs=110,still=matchMedia('(prefers-reduced-motion: reduce)');
const START={turn:-.42,tilt:.62,near:1,x:0,y:0},ABOVE={turn:0,tilt:.001,near:1,x:0,y:0};
const view={...START},aim={...START},fingers=new Map();
let board,keys,frame=0,last=0,times=[];

function wake(){if(board&&!frame)frame=requestAnimationFrame(move)}
function look(){
  const tall=innerHeight/innerWidth,half=Math.tan(11*Math.PI/180),room=Math.max(18.5/tall,18.5*1.0)/(2*half);
  const far=(tall>1?18/(2*half)*tall:room)/view.near,{camera}=board,s=Math.sin(view.tilt);
  // Close by, it is the top of the keys that one looks at.
  const height=1-1.6/view.near;
  camera.position.set(view.x+Math.sin(view.turn)*s*far,view.y-Math.cos(view.turn)*s*far,Math.cos(view.tilt)*far+height);
  camera.lookAt(view.x,view.y,height);
}
function move(now){
  frame=0;
  let busy=false;
  const passed=last?Math.min(50,now-last):16;
  for(const [n,key] of keys.entries()){
    if(key.at===key.to)continue;
    const going=key.to>key.from,t=still.matches?1:Math.min(1,Math.max(0,now-key.began)/((going?downMs:upMs)*Math.abs(key.to-key.from)||1));
    key.at=t===1?key.to:key.from+(key.to-key.from)*(1-(1-t)**(going?1.5:2));
    board.press(n,key.at);
    busy=true;
  }
  const part=still.matches?1:1-Math.exp(-passed/55);
  for(const k in aim){
    const d=aim[k]-view[k];
    if(Math.abs(d)<.0004)view[k]=aim[k];
    else{view[k]+=d*part;busy=true}
  }
  look();
  board.draw();
  // How many pictures a second, over the last ones in a row.
  if(last&&now-last<100){times.push(now-last);if(times.length>40)times.shift()}
  if(times.length>9){const middle=[...times].sort((a,b)=>a-b)[times.length>>1];speed.textContent=`${Math.round(1000/middle)} per second`}
  last=busy?now:0;
  if(busy)frame=requestAnimationFrame(move);
}
function go(key,to){
  if(key.to===to)return;
  Object.assign(key,{from:key.at,to,began:performance.now()-(to?8:0)});
  wake();
}
const sound=(key,up)=>{try{Sound.play('letter',key.n%2?.3:-.3,key.n<2?3:4,up)}catch{}};
function hold(n,by){
  const key=keys?.[n];
  if(!key)return;
  clearTimeout(key.lifting);
  if(!key.holds.size)sound(key,false);
  key.holds.add(by);key.since=performance.now();
  go(key,1);
}
function lift(n,by){
  const key=keys?.[n];
  if(!key?.holds.delete(by)||key.holds.size)return;
  key.lifting=setTimeout(()=>{go(key,0);sound(key,true)},Math.max(0,downMs+25-performance.now()+key.since));
}

// A finger on a key holds it down. Once it slides, it turns the view instead. Two that slide come closer or go away.
const apart=()=>{const [a,b]=[...fingers.values()];return Math.hypot(a.x-b.x,a.y-b.y)};
const middle=()=>{const [a,b]=[...fingers.values()];return [(a.x+b.x)/2,(a.y+b.y)/2]};
const inside=v=>Math.min(6,Math.max(-6,v));
// Closer by so much, towards this spot of the screen, which stays where it is.
function closer(times,x,y){
  const was=aim.near,[px,py]=board.under(x,y);
  aim.near=Math.min(7,Math.max(.6,was*times));
  const part=1-was/aim.near;
  aim.x=inside(aim.x+(px-aim.x)*part);aim.y=inside(aim.y+(py-aim.y)*part);
}
canvas.addEventListener('pointerdown',e=>{
  if(!board||e.button)return;
  e.preventDefault();
  try{canvas.setPointerCapture(e.pointerId)}catch{}
  const n=board.find(e.clientX,e.clientY);
  fingers.set(e.pointerId,{x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY,n,slides:n<0});
  hold(n,e.pointerId);
});
canvas.addEventListener('pointermove',e=>{
  const finger=fingers.get(e.pointerId);
  if(!finger)return;
  if(!finger.slides&&Math.hypot(e.clientX-finger.x0,e.clientY-finger.y0)>14){
    finger.slides=true;lift(finger.n,e.pointerId);
    Object.assign(finger,{x:e.clientX,y:e.clientY});
    return;
  }
  if(!finger.slides)return;
  const was=fingers.size===2?apart():0,from=was&&middle(),dx=e.clientX-finger.x,dy=e.clientY-finger.y;
  Object.assign(finger,{x:e.clientX,y:e.clientY});
  if(was){   // together they also move it along
    const to=middle(),[ax,ay]=board.under(...from),[bx,by]=board.under(...to);
    aim.x=inside(aim.x+ax-bx);aim.y=inside(aim.y+ay-by);
    closer(apart()/Math.max(was,1),...to);
  }
  else{
    aim.turn-=dx*.0075/Math.sqrt(aim.near);
    aim.tilt=Math.min(1.2,Math.max(.001,aim.tilt-dy*.0075/Math.sqrt(aim.near)));
  }
  hint.classList.add('seen');
  wake();
});
for(const type of ['pointerup','pointercancel'])canvas.addEventListener(type,e=>{const finger=fingers.get(e.pointerId);if(finger){fingers.delete(e.pointerId);lift(finger.n,e.pointerId)}});
canvas.addEventListener('wheel',e=>{e.preventDefault();closer(Math.exp(-e.deltaY*(e.ctrlKey?.01:.0015)),e.clientX,e.clientY);hint.classList.add('seen');wake()},{passive:false});
canvas.addEventListener('contextmenu',e=>e.preventDefault());
for(const type of ['gesturestart','touchmove'])document.addEventListener(type,e=>e.preventDefault(),{passive:false});
const letting=()=>{for(const key of keys??[])for(const by of [...key.holds])lift(key.n,by);fingers.clear()};
addEventListener('blur',letting);
addEventListener('keydown',e=>{
  const n=keys?.findIndex(key=>key.code===e.code)??-1;
  if(n<0||e.ctrlKey||e.metaKey||e.target.closest?.('a,button'))return;
  e.preventDefault();
  if(!e.repeat)hold(n,'key');
});
addEventListener('keyup',e=>lift(keys?.findIndex(key=>key.code===e.code)??-1,'key'));

const front=document.getElementById('front');
front.addEventListener('click',()=>{
  const above=front.textContent==='From above';
  // The short way round.
  aim.turn-=Math.round(aim.turn/2/Math.PI)*2*Math.PI;view.turn-=Math.round(view.turn/2/Math.PI)*2*Math.PI;
  Object.assign(aim,above?ABOVE:START);
  front.textContent=above?'At an angle':'From above';
  wake();
});
try{
  board=await make(canvas);
  keys=board.codes.map((code,n)=>({code,n,at:0,from:0,to:0,began:0,since:0,holds:new Set()}));
  const fit=()=>{board.size();wake()};
  addEventListener('resize',fit);
  canvas.addEventListener('webglcontextrestored',wake);
  fit();
}catch(error){
  console.error(error);
  const problem=document.getElementById('problem');
  problem.textContent='The live keys could not be shown here. Is the phone online?';
  problem.hidden=false;hint.hidden=true;
}
