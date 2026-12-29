'use strict';
// Where the caret goes and what is taken away. It only works things out, and never touches the page.
const Edit=(()=>{
// A letter can be several characters long, as an emoji is: it is stepped over, and deleted, whole.
const cut=globalThis.Intl?.Segmenter?new Intl.Segmenter():null;
const split=text=>cut?Array.from(cut.segment(text),part=>part.segment):[...text];
const near=64;   // characters looked at, so that a long text costs no more than a short one
const before=(text,at)=>at-(split(text.slice(Math.max(0,at-near),at)).at(-1)?.length??0);
const after=(text,at)=>at+(split(text.slice(at,at+near))[0]?.length??0);

// From where to where the text goes, for backspace and delete.
function erase(code,text,start,end){
  if(start!==end)return [start,end];
  return code==='Backspace'?[before(text,start),start]:[start,after(text,start)];
}
function up(text,at){
  const line=text.lastIndexOf('\n',at-1)+1;
  return line?Math.min(line-1,text.lastIndexOf('\n',line-2)+1+at-line):0;
}
function down(text,at){
  const line=text.lastIndexOf('\n',at-1)+1,next=text.indexOf('\n',at);
  if(next<0)return text.length;
  const stop=text.indexOf('\n',next+1);
  return Math.min(next+1+at-line,stop<0?text.length:stop);
}
const moves={
  ArrowLeft:(text,start)=>before(text,start),
  ArrowRight:(text,start,end)=>after(text,end),
  ArrowUp:up,ArrowDown:down,
  PageUp:()=>0,PageDown:text=>text.length
};
// The new place of the caret, or nothing if the key does not move it.
const move=(code,text,start,end)=>moves[code]?.(text,start,end);
return {erase,move};
})();
