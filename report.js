'use strict';
// How the sound is doing, in a strip at the bottom. Loaded by settings.js, and only when asked for.
(()=>{
const line=document.createElement('pre');
line.style.cssText='position:fixed;left:8px;bottom:8px;right:8px;margin:0;padding:8px;font:12px/1.4 monospace;white-space:pre-wrap;background:#000c;color:#fff;border-radius:8px;pointer-events:none;z-index:9';
document.body.append(line);
const device=(navigator.userAgent.match(/(iPhone OS|Android) [\d_.]+|Version\/[\d.]+|CriOS\/\d+|GSA\/\d+/g)||[]).join(' ');
setInterval(()=>{
  const {on,state,made,clock,rate,trouble}=Sound.status();
  line.textContent=`${document.getElementById('version').textContent}${self!==top?' (inside a page)':''} · sound ${on?'on':'off'} · ${state??'not made yet'} · made ${made} · clock ${clock?.toFixed(1)??'-'} · ${rate??'-'} Hz · session ${navigator.audioSession?.type??'none'} · ${trouble||'no trouble'}\n${device}`;
},300);
})();
