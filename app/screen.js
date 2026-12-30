'use strict';
// On which side the camera is when a phone lies on its side. CSS cannot tell: an iPhone keeps both sides equally
// free. Runs before anything is drawn.
(()=>{
function look(){
  const angle=window.orientation??screen.orientation?.angle;
  document.documentElement.classList.toggle('camera-right',angle===-90||angle===270);
}
look();
for(const type of ['orientationchange','resize'])addEventListener(type,look);
})();
