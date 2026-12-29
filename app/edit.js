'use strict';
// The text, the caret and the selection, as plain values: {text, anchor, head}. The selection runs from the
// anchor to the head, where the caret is. It only works things out, and never touches the page.
const Edit=(()=>{
// A letter can be several characters long, as an emoji is: it is stepped over, and deleted, whole.
const cut=globalThis.Intl?.Segmenter?new Intl.Segmenter():null;
const split=text=>cut?Array.from(cut.segment(text),part=>part.segment):[...text];
const near=64,far=400;   // characters looked at, so that a long text costs no more than a short one
const empty={text:'',anchor:0,head:0};
const range=({anchor,head})=>[Math.min(anchor,head),Math.max(anchor,head)];
const selected=state=>state.text.slice(...range(state));

// The place one letter, or one word, further on.
function step({text},at,back,word){
  if(word){
    const [found]=back?text.slice(Math.max(0,at-far),at).match(/(?:[\p{L}\p{N}_'’]+|[^\p{L}\p{N}_'’\s]+)?\s*$/u)
      :text.slice(at,at+far).match(/^(?:[\p{L}\p{N}_'’]+|[^\p{L}\p{N}_'’\s]+)?\s*/u);
    return back?at-found.length:at+found.length;
  }
  if(back)return at-(split(text.slice(Math.max(0,at-near),at)).at(-1)?.length??0);
  return at+(split(text.slice(at,at+near))[0]?.length??0);
}
const move=(state,to,extend)=>({...state,anchor:extend?state.anchor:to,head:to});
function replace({text},from,to,letters){
  const at=from+letters.length;
  return {text:text.slice(0,from)+letters+text.slice(to),anchor:at,head:at};
}
// `over` writes over what is there, up to the end of the line, as after insert on a real keyboard.
function type(state,letters,over){
  let [from,to]=range(state);
  if(over&&from===to&&letters!=='\n')for(const _ of split(letters))if(to<state.text.length&&state.text[to]!=='\n')to=step(state,to);
  return replace(state,from,to,letters);
}
function erase(state,back,word){
  const [from,to]=range(state);
  if(from!==to)return replace(state,from,to,'');
  const other=step(state,from,back,word);
  return replace(state,Math.min(from,other),Math.max(from,other),'');
}
// The word at a place, or the space between two.
function wordAt({text},at){
  const kind=letter=>/[\p{L}\p{N}_'’]/u.test(letter)?1:/\s/.test(letter)?2:3;
  if(!text)return [0,0];
  let from=Math.min(at,text.length-1),to=from+1;const of=kind(text[from]);
  while(from>0&&kind(text[from-1])===of)from--;
  while(to<text.length&&kind(text[to])===of)to++;
  return [from,to];
}

// What there was before. Letters typed in one go are undone together.
function history(size=200){
  let past=[],future=[],last='';
  return {
    keep(state,kind){
      if(kind!==last||kind==='other')past=[...past,state].slice(-size);
      last=kind;future=[];
    },
    pause(){last=''},
    undo(state){if(!past.length)return state;future.push(state);last='';return past.pop()},
    redo(state){if(!future.length)return state;past.push(state);last='';return future.pop()}
  };
}
return {empty,range,selected,step,move,type,erase,wordAt,history};
})();
