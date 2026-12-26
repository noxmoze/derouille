const {test}=require('node:test');const assert=require('node:assert/strict');const {readCatalog}=require('../mascotte-data.cjs');const fs=require('node:fs');
test('la livraison cao format 3 accepte le dictionnaire de clips et conserve les 134 exercices',()=>{
 const es=JSON.parse(fs.readFileSync('coach/exercices.json')).exercices,c=readCatalog('assets/mascotte.glb','assets/clips.json',es);
 assert.equal(c.clips.length,134);assert.equal(c.animations.length,204);assert.equal(c.clips.find(x=>x.id==='bird-dog').duree,8.5);
});
