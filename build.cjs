const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const {parseArgs}=require('node:util');
const {build}=require('esbuild');
const {chromium}=require('playwright');
const {readCatalog}=require('./mascotte-data.cjs');
const root=__dirname;
const json=value=>JSON.stringify(value).replace(/</g,'\\u003c');
const inline=code=>code.replace(/<\/script/gi,'<\\/script');
(async()=>{
 const {values}=parseArgs({options:{glb:{type:'string',default:'assets/mascotte.glb'},clips:{type:'string',default:'assets/clips.json'},output:{type:'string',default:'Routine.html'}}});
 const data=JSON.parse(fs.readFileSync(path.join(root,'coach/exercices.json'),'utf8'));
 const catalog=readCatalog(path.resolve(values.glb),path.resolve(values.clips),data.exercices);
 catalog.exercises=Object.fromEntries(data.exercices.filter(e=>catalog.clips.some(c=>c.id===e.id)).map(e=>[e.id,{id:e.id,nom:e.nom,unilateral:e.unilateral,execution:e.execution,points_cles:e.points_cles,dosage:e.dosage,pose:{posture_base:e.pose.posture_base,positions:e.pose.positions.map(p=>({nom:p.nom}))}}]));
 const bundled=await build({entryPoints:[path.join(root,'mascotte.mjs')],bundle:true,minify:true,format:'iife',write:false,legalComments:'inline'});
 const bundle=bundled.outputFiles[0].text;
 fs.mkdirSync(path.join(root,'.build'),{recursive:true});
 const digest=crypto.createHash('sha256').update(json(catalog)).update(bundle).update(fs.readFileSync(__filename)).digest('hex');
 const cache=path.join(root,'.build',digest+'.json');
 if(fs.existsSync(cache))catalog.posters=JSON.parse(fs.readFileSync(cache,'utf8'));
 else {
  const browser=await chromium.launch({headless:true,args:['--enable-unsafe-swiftshader']});
  try{
   const context=await browser.newContext({offline:true,viewport:{width:360,height:360}});
   const page=await context.newPage();
   const errors=[];page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
   const harness=path.join(root,'.build','render.html');
   fs.writeFileSync(harness,`<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; connect-src 'none'; base-uri 'none'; form-action 'none'"><style>body{margin:0}canvas{display:block}</style><div id="scene"></div><script id="mascotte-data" type="application/json">${json(catalog)}</script><script>${inline(bundle)}</script>`);
   await page.goto('file://'+harness);
   catalog.posters={};
   for(const key of catalog.animations.filter(key=>catalog.clips.some(c=>catalog.metadata.clips[key]?.exercice===c.id))){
    catalog.posters[key]=await page.evaluate(async key=>{
     const m=window.Mascotte,c=m.clips.get(m.data.metadata.clips[key].exercice),e=m.data.exercises[c.id];
     const p=await m.createScene(document.querySelector('#scene'),key,{width:256,capture:true});
     if(!p)throw new Error('WebGL requis pour construire les affiches');
     const result={};
     for(const theme of ['light','dark']){
      p.setTheme(theme);result[theme]=[];
      for(const time of m.frameTimes(c,e)){
       p.seek(time);const angles=[];
       for(const angle of [-Math.PI/3,0,Math.PI/3]){
        // Keep the central poster crisp. Extra orbit stills are only the no-WebGL fallback.
        p.resize(angle===0?256:128);
        p.rotate(angle);p.render();angles.push(p.poster().toDataURL('image/webp',angle===0?.72:.60));
       }
       result[theme].push(angles);
      }
     }
     p.dispose();return result;
    },key);
    console.log('Affiches fixes :',key);
   }
   if(errors.length)throw new Error(errors.join('\n'));
   fs.writeFileSync(cache,JSON.stringify(catalog.posters));
   fs.unlinkSync(harness);
  }finally{await browser.close();}
 }
 let html=fs.readFileSync(path.join(root,'template.html'),'utf8');
 for(const [key,file] of [['STYLE','style.css'],['CORE','core.js'],['POSES','poses.js'],['APP','app.js']])html=html.replace('/*'+key+'*/',()=>inline(fs.readFileSync(path.join(root,file),'utf8')));
 for(const [key,file] of [['DATA','exercices.json'],['RULES','regles-routines.json']])html=html.replace('/*'+key+'*/',()=>json(JSON.parse(fs.readFileSync(path.join(root,'coach',file),'utf8'))));
 html=html.replace('/*THREE_LICENSE*/',()=>['THREE-LICENSE.txt','FFLATE-LICENSE.txt'].map(file=>file+'\n'+fs.readFileSync(path.join(root,'assets',file),'utf8')).join('\n\n'));
 html=html.replace('/*MASCOTTE_DATA*/',()=>json(catalog)).replace('/*MASCOTTE*/',()=>inline(bundle));
 const bytes=Buffer.byteLength(html);
 if(bytes>=15000000)throw new Error('HTML dépasse le plafond de 15 Mo');
 const output=path.resolve(values.output);fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,html);
 console.log(`${path.basename(output)} : ${bytes} octets. ${catalog.clips.length} exercices 3D, ${catalog.animations.length} clips. CSP inchangée.`);
})().catch(e=>{console.error(e);process.exit(1);});
