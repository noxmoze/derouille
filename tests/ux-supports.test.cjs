'use strict';
const {test}=require('node:test');
const a=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const D=require('../coach/exercices.json');
const ctx={C:{byId:Object.fromEntries(D.exercices.map(e=>[e.id,e]))},esc:s=>String(s??''),matchMedia:()=>({matches:true})};vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname,'../poses.js'),'utf8'),ctx);
const app=fs.readFileSync(path.join(__dirname,'../app.js'),'utf8');
vm.runInContext(app.slice(app.indexOf('  function propArt('),app.indexOf('  function nav()'))+'\nthis.api={interpolateFrame,projectedFrame,propsLayer,art};',ctx);
const dist=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);
const near=(x,y,msg,eps=.12)=>a.ok(Math.abs(x-y)<eps,`${msg}: ${x} / ${y}`);
function samples(id){const e=D.exercices.find(e=>e.id===id);ctx.e=e;const fr=vm.runInContext('poseFrames(e)',ctx);return Array.from({length:21},(_,i)=>ctx.api.interpolateFrame(fr[0],fr[1],i/20));}
for(const id of ['pont-fessier','planche-laterale','pont-fessier-swiss-ball','curl-ischios-swiss-ball','planche-swiss-ball']){
 test(id+' : appuis réels et segments constants pendant tout le mouvement et les miroirs',()=>{
 const frames=samples(id),first=frames[0],s=first.scene.s;
 for(const f of frames){
  a.equal(f.scene.s,s);
  for(const [i,j,len] of [[2,3,58],[1,2,12],[0,1,16],[2,4,34],[4,5,31],[2,6,34],[6,7,31],[3,8,46],[8,9,45],[3,12,46],[12,13,45],[9,10,15],[10,11,7]])near(dist(f.points[i],f.points[j])/s,len,id+' segment '+i+'-'+j);
  for(const mirror of [false,true]){
   const P=ctx.api.projectedFrame(f,mirror),mat=f.props.find(p=>p.type==='tapis'),floor=mat?.y1??256;
   if(id==='pont-fessier'||id.includes('fessier-swiss')||id.includes('curl-ischios')){
    near(P[0][1]+11*s,floor,'arrière tête');near(P[2][1]+10.5*s,floor,'haut du dos');
   }
   if(id==='pont-fessier'||id==='planche-laterale')near(P[9][1]+4.9*s,floor,'bord du pied');
   if(id==='planche-laterale'){
    near(P[4][1]+4.4*1.1*s,floor,'avant-bras actif');
    a.ok(P[3][1]<floor-15*s,'hanche relevée');
   }
   if(id.includes('swiss-ball')){
    const ball=f.props.find(p=>p.type==='ballon');
    near(ball.r/s,28,'rayon modèle');near(ball.y+ball.r,256,'bas du ballon au sol');
    const svg=ctx.api.propsLayer([ball],s,mirror),r=Number(svg.match(/ r="([^"]+)"/)[1]),sw=Number(svg.match(/stroke-width="([^"]+)"/)[1]);
    near(ball.y+r+sw/2,256,'contour SVG extérieur du ballon');
    near(ball.y,first.props.find(p=>p.type==='ballon').y,'hauteur stable');
    if(!id.startsWith('curl'))near(ball.x,first.props.find(p=>p.type==='ballon').x,'centre fixe');
    if(id.startsWith('planche')){
     near((P[4][1]+P[5][1])/2+4.4*s,ball.y-ball.r,'avant-bras sur ballon');
     near(P[9][1]+4.9*s,floor,'pieds au sol');
    }else near(P[9][1]+4.9*s,ball.y-ball.r,'talons sur ballon');
   }
  }
 }
 });
 }
 test('les trois ballons restent entiers dans les vignettes de bibliothèque',()=>{
 for(const id of ['pont-fessier-swiss-ball','curl-ischios-swiss-ball','planche-swiss-ball']){
 const html=ctx.api.art(id),vb=html.match(/viewBox="([^"]+)"/)[1].split(' ').map(Number);
 const e=D.exercices.find(e=>e.id===id);ctx.e=e;const fr=vm.runInContext('poseFrames(e)',ctx);
 for(const f of fr){const b=f.props.find(p=>p.type==='ballon');for(const x of [b.x,400-b.x])a.ok(x-b.r>=vb[0]&&x+b.r<=vb[0]+vb[2],id+' ballon non coupé');}
 }
 });
