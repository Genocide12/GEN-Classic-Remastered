import {cp,mkdir,rm} from 'node:fs/promises';
await rm('dist',{recursive:true,force:true});
await mkdir('dist/src',{recursive:true});
await cp('web/rooms/index.html','dist/index.html');
await cp('web','dist/web',{recursive:true});
await cp('src/arena.mjs','dist/src/arena.mjs');
console.log('Static browser build: dist/');
