const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {unzlibSync}=require('fflate');
const {readCatalog}=require('../mascotte-data.cjs');
test('GLB embarqué compressé sans perte et sans modifier la source cao',()=>{
 const raw=fs.readFileSync('assets/mascotte.glb');
 const c=readCatalog('assets/mascotte.glb','assets/clips.json',JSON.parse(fs.readFileSync('coach/exercices.json')).exercices);
 assert.equal(c.glbEncoding,'zlib');
 const compressed=Buffer.from(c.glb,'base64');
 assert.ok(compressed.length<raw.length*.4);
 assert.deepEqual(Buffer.from(unzlibSync(compressed)),raw);
 assert.deepEqual(fs.readFileSync('assets/mascotte.glb'),raw);
});
