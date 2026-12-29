'use strict';
// What the board can type: which keys make a letter, and which stand in for keys it does not have.
const Layout=(()=>{
// There is no ` and there are no F keys: those are fn with esc, or fn with a number.
const layered={Backquote:'Escape',F10:'Digit0',F11:'Minus',F12:'Equal'};
for(let n=1;n<10;n++)layered['F'+n]='Digit'+n;
const curly={'‘':"'",'’':"'",'“':'"','”':'"'};
const letters=new Map([[' ',['Space']],['\n',['Enter']],['`',['Fn','Escape']],['~',['ShiftLeft','Fn','Escape']]]);
for(const [code,plain,shifted] of KEYBOARD)if(plain?.length===1&&plain>' '){
  letters.set(plain,[code]);
  letters.set(shifted,['ShiftLeft',code]);
}
const codes=new Set(KEYBOARD.map(([code])=>code));
// The keys on this board for a key of a real one, and for a letter. Empty if there are none.
const forKey=code=>layered[code]?['Fn',layered[code]]:codes.has(code)?[code]:[];
const forLetter=letter=>letters.get(curly[letter]??letter)??[];
return {forKey,forLetter};
})();
