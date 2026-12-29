'use strict';
// Keeps a whole release on the device, so that the page opens at once and without a connection.
// The list and its marks are written by stamp.py, not by hand.
const FILES={
 "index.html": "7c192a70",
 "icon.png": "968afcb9",
 "phone.css": "11fcc3eb",
 "style.css": "1e7378f6",
 "board.js": "d7a54bb4",
 "edit.js": "61a4caff",
 "input.js": "66d2c200",
 "keys.js": "2220a29e",
 "layout.js": "3d8837c5",
 "report.js": "7711d323",
 "settings.js": "4b901a5d",
 "sheet.js": "cd08c440",
 "sound.js": "94cdd0e6",
 "takes.js": "728f56f6",
 "touch.js": "9cbae813",
 "update.js": "6948e685",
 "pictures/dark-down-1.webp": "860a4cee",
 "pictures/dark-down-2.webp": "b477496e",
 "pictures/dark-down-3.webp": "fa20881a",
 "pictures/dark-up.webp": "d6066e53",
 "pictures/down-1.webp": "edec0418",
 "pictures/down-2.webp": "9459d657",
 "pictures/down-3.webp": "3ffd9e4b",
 "pictures/up.webp": "8b2e6505"
};
const prefix='staccato-65 ',name=prefix+FILES['index.html'],root=self.registration.scope;
const markOf=async body=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',body)).slice(0,4),byte=>byte.toString(16).padStart(2,'0')).join('');

// All of a release or none of it: a file that is missing, or not yet the new one, and the last release stays.
async function fetchAll(){
  const cache=await caches.open(name);
  try{
    await Promise.all(Object.entries(FILES).map(async([file,mark])=>{
      const answer=await fetch(new Request(new URL(file,root),{cache:'no-cache'}));
      if(!answer.ok||await markOf(await answer.clone().arrayBuffer())!==mark)throw new Error(file);
      await cache.put(new URL(file,root),answer);
    }));
  }catch(error){await caches.delete(name);throw error}
}
async function takeOver(){
  // Other pages live at this address too: only its own old copies go.
  for(const old of await caches.keys())if(old.startsWith(prefix)&&old!==name)await caches.delete(old);
  await self.clients.claim();
}
self.addEventListener('install',event=>event.waitUntil(fetchAll()));
self.addEventListener('activate',event=>event.waitUntil(takeOver()));
self.addEventListener('message',event=>{if(event.data==='take over')self.skipWaiting()});
self.addEventListener('fetch',event=>{
  const {url,method}=event.request;
  if(method!=='GET'||!url.startsWith(root))return;
  const file=new URL(url).pathname.slice(new URL(root).pathname.length)||'index.html';
  if(!Object.hasOwn(FILES,file))return;
  event.respondWith(caches.open(name).then(cache=>cache.match(new URL(file,root))).then(kept=>kept||fetch(event.request)));
});
