'use strict';
// The sheet that is written on. To the phone or the computer it is a picture, not a text field, so they bring no
// keyboard, menus or suggestions of their own: the letters, the caret and the selection are all drawn here.
const Sheet=(()=>{
const page=document.getElementById('typed'),text=page.querySelector('.text'),marks=page.querySelector('.marks'),caret=page.querySelector('.caret');
const capsMark=document.getElementById('capsOn'),overMark=document.getElementById('overOn');
const past=Edit.history();
let state=Edit.empty,wish=null;   // wish: how far along the line up and down would like to be

// ---- Where things are, measured from the corner of the sheet, whichever way the phone is held
const lineHeight=()=>parseFloat(getComputedStyle(page).lineHeight);
function local({left,top,right,width,height}){
  const box=page.getBoundingClientRect(),turned=box.height>box.width;
  return turned?{x:top-box.top,y:box.right-right+page.scrollTop,w:height,h:width}
    :{x:left-box.left,y:top-box.top+page.scrollTop,w:width,h:height};
}
const rects=(node,from,to)=>{const range=document.createRange();range.setStart(node,from);range.setEnd(node,to);return Array.from(range.getClientRects(),local)};
// Every letter of a line: its number, and its place.
const letters=line=>{const node=line.firstChild;return node?.data?Array.from(node.data,(_,i)=>({i,...(rects(node,i,i+1).at(-1)??{x:0,y:0,w:0,h:0})})):[]};
function lineOf(at){
  for(const line of text.children){
    const length=line.textContent.length;
    if(at<=length)return {line,column:at};
    at-=length+1;
  }
}
const startOf=line=>{let at=0;for(let l=line.previousSibling;l;l=l.previousSibling)at+=l.textContent.length+1;return at};
// The place on the sheet of a place in the text: the middle of its row, and how far along.
function spot(at){
  const {line,column}=lineOf(at),node=line.firstChild,length=line.textContent.length;
  if(!length){const {x,y,h}=local(line.getBoundingClientRect());return {x,y:y+h/2}}
  const box=column<length?rects(node,column,column+1).at(-1):rects(node,length-1,length).at(-1);
  return {x:column<length?box.x:box.x+box.w,y:box.y+box.h/2};
}
// And the other way round: the place in the text nearest to a place on the sheet.
function nearest(x,y){
  const lines=[...text.children],boxes=lines.map(line=>local(line.getBoundingClientRect()));
  let n=boxes.findIndex(({y:top,h})=>y<top+h);if(n<0)n=lines.length-1;
  const all=letters(lines[n]),half=lineHeight()/2;
  if(!all.length)return startOf(lines[n]);
  const off=letter=>Math.abs(letter.y+letter.h/2-y),row=Math.min(...all.map(off)),here=all.filter(letter=>off(letter)<row+half/2);
  const next=here.find(letter=>x<letter.x+letter.w/2);
  // Past the end of a row that goes on below, the caret stays before the space where it was broken.
  const at=next?next.i:here.at(-1).i===all.at(-1).i?all.length:here.at(-1).i;
  return startOf(lines[n])+at;
}

// ---- Drawing
function draw(){
  const lines=state.text.split('\n');
  while(text.children.length>lines.length)text.lastChild.remove();
  lines.forEach((words,i)=>{
    const line=text.children[i]??text.appendChild(document.createElement('div'));
    if(line.textContent!==words)line.textContent=words;
  });
  page.classList.toggle('empty',!state.text);
  place();
}
function place(){
  const [from,to]=Edit.range(state),high=lineHeight(),half=high/2,limit=page.clientWidth;
  const at=spot(state.head);
  // In sight first: what is measured after it stands still.
  const room=parseFloat(getComputedStyle(page).paddingTop);
  if(at.y-half-room<page.scrollTop)page.scrollTop=at.y-half-room;
  else if(at.y+half>page.scrollTop+page.clientHeight)page.scrollTop=at.y+half-page.clientHeight;
  const boxes=[];
  if(from!==to){
    let start=0;
    for(const line of text.children){
      const length=line.textContent.length,a=Math.max(0,from-start),b=Math.min(length,to-start);
      if(a<b)for(const {x,y,w,h} of rects(line.firstChild,a,b))boxes.push([x,y+h/2-half,Math.min(w,limit-x)]);
      else if(!length&&from<=start&&to>start){const {x,y}=spot(start);boxes.push([x,y-half,6])}
      start+=length+1;
    }
  }
  while(marks.children.length>boxes.length)marks.lastChild.remove();
  boxes.forEach(([x,y,w],i)=>{(marks.children[i]??marks.appendChild(document.createElement('i'))).style.cssText=`left:${x}px;top:${y}px;width:${w}px;height:${high}px`});
  // While writing over, the caret covers the letter that will go.
  const under=isOver()&&from===to&&state.text[from]&&state.text[from]!=='\n'?spot(Edit.step(state,from)):null;
  const wide=isOver()?under&&under.x>at.x?under.x-at.x:9:2;
  caret.style.cssText=`left:${Math.min(at.x,limit-2)}px;top:${at.y-half+2}px;width:${wide}px;height:${high-4}px`;
  caret.classList.toggle('over',isOver());
  caret.hidden=from!==to;
  caret.getAnimations?.().forEach(blink=>{blink.currentTime=0});   // steady while something happens
}
new ResizeObserver(()=>place()).observe(page);

// ---- What can be done
function change(next,kind='other'){
  if(next.text===state.text){moveTo(next);return}
  past.keep(state,kind);state=next;wish=null;
  draw();
}
function moveTo(next){state=next;past.pause();wish=null;place()}
const write=words=>change(Edit.type(state,words,isOver()),words.length===1&&/\S/.test(words)?'typing':'other');
const erase=(back,word)=>change(Edit.erase(state,back,word),Edit.selected(state)||word?'other':'erasing');
function step(back,extend,word){
  const [from,to]=Edit.range(state);
  moveTo(Edit.move(state,!extend&&!word&&from!==to?back?from:to:Edit.step(state,state.head,back,word),extend));
}
function row(up,extend){
  const {x,y}=spot(state.head),along=wish??x,high=lineHeight(),last=text.lastChild.getBoundingClientRect(),next=y+(up?-high:high);
  const end=local(last),top=spot(0).y-high/2;
  moveTo(Edit.move(state,next<top?0:next>end.y+end.h?state.text.length:nearest(along,next),extend));
  wish=along;
}
const rowEnd=(back,extend)=>moveTo(Edit.move(state,nearest(back?-1:1e6,spot(state.head).y),extend));
const end=(back,extend)=>moveTo(Edit.move(state,back?0:state.text.length,extend));
const select=(anchor,head)=>moveTo({...state,anchor,head});
const selectAll=()=>select(0,state.text.length);
const deselect=()=>select(state.head,state.head);
const selected=()=>Edit.selected(state);
const undo=()=>{state=past.undo(state);draw()},redo=()=>{state=past.redo(state);draw()};
const value=()=>state.text,isEmpty=()=>!state.text;
const focus=()=>page.focus({preventScroll:true});
const caps=()=>!capsMark.hidden,setCaps=on=>{capsMark.hidden=!on};
const isOver=()=>!overMark.hidden,setOver=on=>{overMark.hidden=!on;place()};

// ---- A finger or the mouse on the sheet: a tap puts the caret there, a drag selects, two taps take the word, three the lot.
let holding=null,taps=0,tapped=0;
function placeOf(e){const {x,y}=local({left:e.clientX,right:e.clientX,top:e.clientY,width:0,height:0});return nearest(x,y)}
page.addEventListener('pointerdown',e=>{
  if(e.button)return;
  const at=placeOf(e);
  taps=performance.now()-tapped<350?taps+1:1;tapped=performance.now();
  if(taps===2)select(...Edit.wordAt(state,at));
  else if(taps>2)selectAll();
  else{moveTo(Edit.move(state,at,e.shiftKey));holding=e.pointerId;page.setPointerCapture(e.pointerId)}
});
page.addEventListener('pointermove',e=>{if(e.pointerId===holding){const at=placeOf(e);if(at!==state.head)moveTo(Edit.move(state,at,true))}});
for(const type of['pointerup','pointercancel'])page.addEventListener(type,e=>{if(e.pointerId===holding)holding=null});
page.addEventListener('mousedown',e=>{e.preventDefault();focus()});
page.addEventListener('contextmenu',e=>e.preventDefault());

draw();
// A new release never takes away what has been typed.
Update.waitWhile(()=>!isEmpty());
return {value,isEmpty,focus,caps,setCaps,isOver,setOver,write,erase,step,row,rowEnd,end,selectAll,deselect,selected,undo,redo};
})();
