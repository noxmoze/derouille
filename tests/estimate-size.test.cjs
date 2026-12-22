const {test}=require('node:test');
const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
test('la projection compte le JSON embarqué croissant et les 16 accessoires',()=>{
 const result=JSON.parse(execFileSync(process.execPath,['tests/estimate-size.cjs'],{encoding:'utf8'}));
 assert.ok(result.projectedCatalogGrowthBytes>200000,'catalogue non constant');
 assert.equal(result.projectedAccessoryCount,16);
 assert.ok(result.estimated134Bytes<15000000);
});
