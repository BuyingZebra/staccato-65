'use strict';
// How much of the screen lies above the page, behind the clock. An iPhone does not tell a page on the home screen,
// and without it the board would be in the middle of the page, but not of the phone. Runs before anything is drawn.
(()=>{
const {style}=document.documentElement;
function measure(){
  const above=navigator.standalone&&innerHeight>innerWidth?screen.height-innerHeight:0;
  style.setProperty('--clock',Math.max(0,Math.min(above,80))+'px');
}
measure();
addEventListener('resize',measure);
})();
