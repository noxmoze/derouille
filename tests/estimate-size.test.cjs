const {test}=require('node:test');
const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
test('le lot final mesure ses 134 exercices et compte ses 20 accessoires',()=>{
 const result=JSON.parse(execFileSync(process.execPath,['tests/estimate-size.cjs'],{encoding:'utf8'}));
 assert.equal(result.measuredCompleteLot,true);
 assert.equal(result.estimated134Bytes,result.htmlBytes);
 assert.equal(result.projectedAccessoryCount,20);
 assert.ok(result.estimated134Bytes<15000000,'plafond contractuel de 15 Mo, surcouches comprises');
 assert.equal(Object.values(result.breakdown).reduce((a,b)=>a+b,0),result.htmlBytes,'répartition exacte');
 assert.ok(result.compressionRatio>=.35,'projection prudente par rapport au lot');
});
