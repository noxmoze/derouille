const fs = require('node:fs');
const {deflateSync} = require('node:zlib');

function validateDocument(document) {
  for (const asset of [...(document.buffers || []), ...(document.images || [])]) {
    if (asset.uri) throw new Error('URI externe interdite : GLB autonome requis');
  }
}
function validateCatalog(catalog, exercises) {
  if (![2, 3].includes(catalog.metadata.format)) throw new Error('format extras non supporté (2 ou 3 requis)');
  const ids = new Set(exercises.map(e => e.id));
  const names = new Set(catalog.animations);
  for (const clip of catalog.clips) {
    if (!ids.has(clip.id)) throw new Error(`exercice inconnu : ${clip.id}`);
    for (const key of [clip.id, ...(clip.unilateral ? [clip.id + '--miroir'] : [])]) {
      if (!names.has(key) || !catalog.metadata.clips[key]) throw new Error(`animation manquante : ${key}`);
    }
  }
}
function readCatalog(glbPath, clipsPath, exercises) {
  const bytes = fs.readFileSync(glbPath);
  if (bytes.toString('ascii', 0, 4) !== 'glTF' || bytes.readUInt32LE(4) !== 2 || bytes.readUInt32LE(8) !== bytes.length) throw new Error('GLB 2 invalide');
  const document = JSON.parse(bytes.toString('utf8', 20, 20 + bytes.readUInt32LE(12)));
  validateDocument(document);
  const extras = (document.nodes || []).find(n => n.extras?.cao_meta)?.extras.cao_meta;
  if (!extras) throw new Error('extras cao_meta manquants');
  const catalog = {
    glb: deflateSync(bytes,{level:9}).toString('base64'),
    glbEncoding: 'zlib',
    metadata: typeof extras === 'string' ? JSON.parse(extras) : extras,
    clips: JSON.parse(fs.readFileSync(clipsPath, 'utf8')).clips,
    animations: document.animations.map(a => a.name),
  };
  if(!Array.isArray(catalog.clips))catalog.clips=Object.entries(catalog.clips).filter(([key,m])=>key===m.exercice).map(([id,m])=>({id,nom:m.nom,unilateral:!!catalog.clips[id+'--miroir'],duree:m.duree_s,cam:m.camera_conseillee}));
  validateCatalog(catalog, exercises);
  return catalog;
}
module.exports = {readCatalog, validateDocument, validateCatalog};
