// Loads parts of the page by themselves, with no page. The last one is returned.
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
export const read=file=>readFileSync(new URL('../'+file,import.meta.url),'utf8');
export const load=(files,name)=>vm.runInNewContext([files].flat().map(read).join('\n')+';'+name,{});
// Objects made in another context compare by value only as plain text.
export const plain=value=>JSON.parse(JSON.stringify(value));
