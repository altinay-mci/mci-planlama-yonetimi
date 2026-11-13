import assert from 'node:assert/strict';import {accents,validAccent} from '../apps/web/src/appearance-palette.ts';
assert.equal(accents.length,11);assert.equal(new Set(accents.map(a=>a.id)).size,11);assert.equal(validAccent('invalid'),'original');
const luminance=hex=>{const values=hex.slice(1).match(/../g).map(x=>parseInt(x,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return values[0]*.2126+values[1]*.7152+values[2]*.0722};
for(const a of accents){assert.equal(validAccent(a.id),a.id);assert.ok(1.05/(luminance(a.color)+.05)>=4.5,a.id+' white text contrast');}
console.log('PASS: original plus ten accent colors, unique IDs, invalid fallback and readable button text contrast.');
