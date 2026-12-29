'use strict';
// Which keys of the board stand in for keys of a real keyboard that it does not have.
const Layout=(()=>{
// There is no ` and there are no F keys: those are fn with esc, or fn with a number. Home and end are fn with an arrow.
const layered={Backquote:'Escape',F10:'Digit0',F11:'Minus',F12:'Equal',Home:'ArrowLeft',End:'ArrowRight'};
for(let n=1;n<10;n++)layered['F'+n]='Digit'+n;
const codes=new Set(KEYBOARD.map(([code])=>code));
// The keys on this board for a key of a real one. Empty if there are none.
const forKey=code=>layered[code]?['Fn',layered[code]]:codes.has(code)?[code]:[];
return {forKey};
})();
