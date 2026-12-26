// Optional format-3 metadata and deterministic fallbacks shared by UI and scene.
export function workingBones(meta){
 if(meta.zone)return [meta.zone.os];
 return (meta.travail||[]).map(x=>(x.startsWith('bras_')?'Hand_':'Foot_')+(x.endsWith('_G')?'L':'R'));
}
export function badgeBones(meta){
 if(meta.zone&&meta.travail_zone?.length)return workingBones({travail:meta.travail_zone});
 if(meta.zone){const os=meta.zone.os;return meta.cote_travaille==='les deux'&&/_[LR]$/.test(os)?[os,os.replace(/_[LR]$/,os.endsWith('_L')?'_R':'_L')]:[os];}
 const bones=workingBones(meta);
 return bones.length===1&&meta.suivi?.os?[meta.suivi.os]:bones;
}
export function sideLabel(meta){
 if(meta.zone&&meta.exercice==='hip-thrust')return 'Les deux fessiers';
 if(meta.zone&&meta.libelle_cote)return meta.libelle_cote;
 const work=meta.travail||[];
 if(work.length===2&&work.every(x=>x.startsWith('bras_')))return 'Les deux bras';
 if(work.length===2&&work.every(x=>x.startsWith('jambe_')))return 'Les deux jambes';
 const text=work.map(x=>(x.startsWith('bras_')?'bras ':'jambe ')+(x.endsWith('_G')?'gauche':x.startsWith('bras_')?'droit':'droite')).join(' + ');
 return text?text[0].toUpperCase()+text.slice(1):meta.libelle_cote||'Les deux côtés';
}
export function stepsFor(meta,e){
 if(meta.etapes?.length)return meta.etapes;
 const held=(e.dosage?.débutant?.duree_serie_s>=20&&!e.dosage?.débutant?.repetitions)||meta.tempo?.pauses_u?.length===1;
 const names=held?['Prends la position','Tiens']:['Départ','Va','Tiens','Reviens'];
 const limits=held?[0,.15,1]:[0,.12,.5,.62,1];
 const texts=held?[e.execution?.[0],e.points_cles?.[0]]:[e.execution?.[0],e.execution?.[1],e.points_cles?.[0],'Reviens doucement.'];
 return names.map((nom,i)=>({nom,u0:limits[i],u1:limits[i+1],consigne:texts[i]||nom}));
}
export function posterFrameFor(steps,index,count){return steps.length===2?(index===0?0:count-1):Math.min(count-1,Math.round(steps[index].u0/.55*(count-1)));}
export function stepAt(steps,u){return Math.max(0,steps.findIndex((s,i)=>u>=s.u0&&(u<s.u1||i===steps.length-1)));}
export function alternativeCamera(cam){return {...cam,azim:Math.abs(cam.azim||0)<15?90:-Math.sign(cam.azim)*(90-Math.abs(cam.azim))};}
export function cameraFor(meta,alt=false){
 const cam=meta.camera_conseillee||{};
 if(meta.exercice==='hip-thrust')return {...cam,azim:alt?90:-90,elev:22};
 return alt?(meta.camera_alternative||alternativeCamera(cam)):cam;
}
