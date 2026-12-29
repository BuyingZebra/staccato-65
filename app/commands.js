'use strict';
// What each key does on the sheet. The keys of the board and those of a real keyboard both come here:
// {name, letter, ctrl, shift, word}. True if there was something to do.
const Commands=(()=>{
// ---- Copy and paste. If the browser keeps its clipboard to itself, the sheet remembers its own.
let own=null;
async function copy(){
  const words=Sheet.selected();
  if(!words)return;
  try{await navigator.clipboard.writeText(words);own=null}catch{own=words}
}
function cut(){if(Sheet.selected()){copy();Sheet.erase(true)}}
const insert=words=>{if(words)Sheet.write(words.replace(/\r\n?/g,'\n'))};
async function paste(){
  if(own!==null)return insert(own);
  try{insert(await navigator.clipboard.readText())}catch{}   // refused, or waved away
}
const toggleOver=()=>Sheet.setOver(!Sheet.isOver());

const withCtrl={
  a:()=>Sheet.selectAll(),c:copy,x:cut,v:paste,y:()=>Sheet.redo(),
  z:({shift})=>shift?Sheet.redo():Sheet.undo()
};
const byName={
  Backspace:({word})=>Sheet.erase(true,word),
  Delete:({word,shift})=>shift&&Sheet.selected()?cut():Sheet.erase(false,word),
  ArrowLeft:({shift,word})=>Sheet.step(true,shift,word),
  ArrowRight:({shift,word})=>Sheet.step(false,shift,word),
  ArrowUp:({shift})=>Sheet.row(true,shift),
  ArrowDown:({shift})=>Sheet.row(false,shift),
  Home:({shift,ctrl})=>ctrl?Sheet.end(true,shift):Sheet.rowEnd(true,shift),
  End:({shift,ctrl})=>ctrl?Sheet.end(false,shift):Sheet.rowEnd(false,shift),
  PageUp:({shift})=>Sheet.end(true,shift),
  PageDown:({shift})=>Sheet.end(false,shift),
  Insert:({ctrl,shift})=>ctrl?copy():shift?paste():toggleOver(),
  Escape:()=>Sheet.deselect()
};
const isMove=name=>/^(Arrow|Home|End|Page)/.test(name);
// A browser lets a page at the clipboard only as the finger comes up.
const isClipboard=({name,letter,ctrl,shift})=>ctrl&&/^[cxv]$/i.test(letter??'')||name==='Insert'&&(ctrl||shift)||name==='Delete'&&shift;
function run(key){
  const work=byName[key.name]??(key.ctrl?withCtrl[key.letter?.toLowerCase()]:key.letter&&(()=>Sheet.write(key.letter)));
  if(!work)return false;
  work(key);
  return true;
}
return {run,insert,isMove,isClipboard};
})();
