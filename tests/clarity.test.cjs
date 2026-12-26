const {test}=require('node:test');
const assert=require('node:assert/strict');
const load=()=>import('../clarity.mjs');
test('les badges suivent le suivi explicite et les zones bilatérales montrent G et D',async()=>{
 const {badgeBones}=await load();
 assert.deepEqual(badgeBones({travail:['jambe_D'],suivi:{os:'Toe_R'}}),['Toe_R']);
 assert.deepEqual(badgeBones({zone:{os:'UpperLeg_L'},cote_travaille:'les deux'}),['UpperLeg_L','UpperLeg_R']);
});
test('les zones centrales utilisent travail_zone pour leurs badges anatomiques',async()=>{
 const {badgeBones}=await load();
 assert.deepEqual(badgeBones({zone:{os:'Chest'},travail_zone:['bras_G','bras_D'],travail:[]}),['Hand_L','Hand_R']);
 assert.deepEqual(badgeBones({zone:{os:'Hips'},travail_zone:['jambe_D'],travail:[]}),['Foot_R']);
});
test('une zone bilatérale garde un libellé de zone plutôt qu’un membre fictif',async()=>{
 const {sideLabel}=await load();assert.equal(sideLabel({exercice:'hip-thrust',zone:{os:'UpperLeg_L'},cote_travaille:'les deux',libelle_cote:'Côté qui travaille : les deux'}),'Les deux fessiers');
});
test('le repli affiche la pose tenue plutôt que le départ à la deuxième étape',async()=>{
 const {posterFrameFor}=await load();const held=[{u0:0},{u0:.15}];
 assert.equal(posterFrameFor(held,0,2),0);assert.equal(posterFrameFor(held,1,2),1);
 assert.equal(posterFrameFor([{u0:0},{u0:.12},{u0:.5},{u0:.62}],2,2),1);
});
test('la diagonale et les paires gardent leurs os anatomiques',async()=>{
 const {workingBones}=await load();
 assert.deepEqual(workingBones({travail:['bras_D','jambe_G']}),['Hand_R','Foot_L']);
 assert.deepEqual(workingBones({zone:{os:'Hips'},travail:[]}),['Hips']);
});
test('les étapes couvrent le cycle et les tenues ont deux étapes',async()=>{
 const {stepsFor,stepAt}=await load();
 const steps=stepsFor({tempo:{}},{execution:['Place-toi.','Monte.'],points_cles:['Dos droit.']});
 assert.equal(steps.length,4);assert.equal(stepAt(steps,.55),2);assert.equal(stepAt(steps,1),3);
 assert.equal(stepsFor({tempo:{}},{dosage:{débutant:{duree_serie_s:30}}}).length,2);
 const supplied=[{nom:'Tire',u0:0,u1:1,consigne:'Tire.'}];assert.deepEqual(stepsFor({etapes:supplied},{}),supplied);
});
test('le repli caméra respecte A7 et le hip thrust suit la décision ux',async()=>{
 const {alternativeCamera,cameraFor}=await load();
 assert.equal(alternativeCamera({azim:-60,elev:14}).azim,30);
 assert.equal(alternativeCamera({azim:0}).azim,90);
 assert.equal(cameraFor({exercice:'hip-thrust',camera_conseillee:{azim:-135,elev:35}}).azim,-90);
});
test('le libellé nomme le membre et respecte la zone du pilote',async()=>{
 const {sideLabel}=await load();
 assert.equal(sideLabel({travail:['bras_G','jambe_D']}),'Bras gauche + jambe droite');
 assert.equal(sideLabel({travail:['bras_G','bras_D']}),'Les deux bras');
 assert.equal(sideLabel({zone:{os:'Hips'},libelle_cote:'Côté massé : fesse gauche'}),'Côté massé : fesse gauche');
});
