const fs=require('node:fs');
const html=fs.readFileSync('Routine.html','utf8');
const data=JSON.parse(html.match(/id="mascotte-data">(.*?)<\/script>/s)[1]);
const bytes=fs.readFileSync('assets/mascotte.glb');
const gltf=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)));
const views=new Set();
for(const animation of gltf.animations)for(const sampler of animation.samplers)for(const i of [sampler.input,sampler.output])views.add(gltf.accessors[i].bufferView);
const animationBinaryBytes=[...views].reduce((n,i)=>n+gltf.bufferViews[i].byteLength,0);
const animationJSONBytes=Buffer.byteLength(JSON.stringify(gltf.animations))+Buffer.byteLength(JSON.stringify(data.metadata.clips));
const animationBytes=animationBinaryBytes+animationJSONBytes;
const posterBytes=Buffer.byteLength(JSON.stringify(data.posters));
const clipCount=data.animations.length;
const fixedBytes=Buffer.byteLength(html)-posterBytes-Buffer.byteLength(data.glb);
const exercises=JSON.parse(fs.readFileSync('coach/exercices.json')).exercices;
const totalPoses=exercises.reduce((n,e)=>n+e.pose.positions.length*(1+Number(!!e.unilateral)),0);
const pilotPoses=data.clips.reduce((n,c)=>n+data.exercises[c.id].pose.positions.length*(1+Number(!!c.unilateral)),0);
const posterRatio=totalPoses/pilotPoses;
const jsonBytes=v=>Buffer.byteLength(JSON.stringify(v));
const projectedAccessoryCount=16;
// The embedded JSON is duplicated outside the GLB and grows with the lot too.
const projectedCatalogGrowthBytes=Math.ceil(
 (jsonBytes(data.clips)+jsonBytes(data.exercises))*(134/data.clips.length-1)+
 (jsonBytes(data.metadata.clips)+jsonBytes(data.animations))*(204/clipCount-1)+
 projectedAccessoryCount*1000);
const projectedGLB=bytes.length-animationBytes+204*animationBytes/clipCount+projectedAccessoryCount*25000;
const estimate={htmlBytes:Buffer.byteLength(html),glbBytes:bytes.length,posterBytes,clipCount,animationBinaryBytes,animationJSONBytes,fixedBytes,totalPoses,pilotPoses,projectedGLBBytes:Math.ceil(projectedGLB),projectedPosterBytes:Math.ceil(posterBytes*posterRatio),projectedCatalogGrowthBytes,projectedAccessoryCount,estimated134Bytes:Math.ceil(fixedBytes+projectedCatalogGrowthBytes+4/3*projectedGLB+posterBytes*posterRatio),assumptions:'134 exercices / 204 clips avec miroirs, 434 positions avec variantes (21 dans le pilote), deux thèmes et trois angles par position. 16 accessoires de 25 Ko et 1 Ko de métadonnées chacun. Catalogue JSON extrapolé séparément. Estimation, pas mesure du lot futur.'};
fs.mkdirSync('evidence/3d',{recursive:true});fs.writeFileSync('evidence/3d/size-estimate.json',JSON.stringify(estimate,null,2));console.log(JSON.stringify(estimate,null,2));
