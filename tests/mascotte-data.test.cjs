const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const paths=[path.resolve('assets/mascotte.glb'),path.resolve('assets/clips.json')];
const exercises=JSON.parse(fs.readFileSync('coach/exercices.json')).exercices;
function read(...args){return require('../mascotte-data.cjs').readCatalog(...args);}
test('catalogue final : les 134 exercices et leurs 204 clips format 3',()=>{
 const c=read(...paths,exercises); assert.equal(c.metadata.format,3);assert.equal(c.clips.length,134);assert.equal(c.animations.length,204);
 assert.deepEqual(c.clips.map(c=>c.id).sort(),exercises.map(e=>e.id).sort());
 assert.equal(c.metadata.clips['bird-dog--miroir'].cote,'miroir');
});
test('estimation conservatrice du lot 134 exercices sous 15 Mo',()=>{
 const {execFileSync}=require('node:child_process');
 const size=JSON.parse(execFileSync(process.execPath,['tests/estimate-size.cjs'],{encoding:'utf8'}));
 assert.ok(size.estimated134Bytes<15000000,`projection mesurée : ${size.estimated134Bytes} octets`);
});
test('refuse un identifiant sans exercice',()=>assert.throws(()=>read(...paths,[]),/exercice inconnu/));
test('refuse un GLB avec URI externe',()=>{
 const {validateDocument}=require('../mascotte-data.cjs');
 assert.throws(()=>validateDocument({buffers:[{uri:'https://example.org/a.bin'}]}),/URI externe/);
 assert.throws(()=>validateDocument({images:[{uri:'texture.png'}]}),/URI externe/);
});
test('refuse un clip sans animation et un format non supporté',()=>{
 const {validateCatalog}=require('../mascotte-data.cjs');
 const c=read(...paths,exercises);
 assert.throws(()=>validateCatalog({...c,animations:[]},exercises),/animation manquante/);
 assert.throws(()=>validateCatalog({...c,metadata:{...c.metadata,format:99}},exercises),/format/);
});
