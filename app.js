"use strict";
(() => {
  if (!window.structuredClone || !window.HTMLDialogElement || !HTMLDialogElement.prototype.showModal) {
    document.querySelector('#main').textContent = 'Ce navigateur est trop ancien. Ouvre le fichier avec un navigateur récent.';
    return;
  }
  const typeNames = {renforcement:'Renfo', mobilité:'Mobilité', étirement:'Étirement', proprioception:'Équilibre', pliométrie:'Sauts', gainage:'Gainage', activation:'Échauffement', automassage:'Massage'};
  const typeName = t => typeNames[t] || t;
  const capital = t => t.charAt(0).toUpperCase()+t.slice(1);
  let libraryLimit = 24;
  const pristine = document.documentElement.cloneNode(true);
  const DATA = JSON.parse(document.getElementById("coach-data").textContent),
    RULES = JSON.parse(document.getElementById("coach-rules").textContent),
    C = createCore(DATA, RULES);
  const $ = (s) => document.querySelector(s),
    KEY = "routine:v2",
    esc = (v) =>
      String(v ?? "").replace(
        /[&<>"']/g,
        (c) =>
          ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;",
          })[c],
      );
  const dateKey = (d = new Date()) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const clock = (s) =>
    `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s)) % 60).padStart(2, "0")}`;
  const fmt = (s) =>
    s < 60
      ? `${Math.round(s)} s`
      : `${Math.floor(s / 60)} min${s % 60 ? " " + Math.round(s % 60) + " s" : ""}`;
  const fold = (s) =>
    String(s ?? "")
      .toLocaleLowerCase("fr")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
  const uid = () =>
    globalThis.crypto?.randomUUID?.() ||
    `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  let storageOK = true,
    loadMessage = "",
    recovery = null,
    state = C.defaults();
  try {
    recovery = localStorage.getItem("routine:recovery");
    let raw = localStorage.getItem(KEY) || localStorage.getItem("routine:v1");
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        state = C.sanitize(parsed, true);
        const lost =
          (parsed.history?.length || 0) -
          state.history.length +
          ((parsed.routines?.length || 0) - state.routines.length);
        if (lost > 0) {
          loadMessage = `${lost} élément(s) illisible(s) ont été ignorés. Une copie de secours est disponible dans les réglages.`;
          recovery = raw;
          try {
            localStorage.setItem("routine:recovery", raw);
          } catch {}
        }
      } catch (e) {
        loadMessage =
          "Les données enregistrées sont illisibles. Elles n’ont pas été effacées. Une copie de secours est disponible dans les réglages.";
        recovery = raw;
        try {
          localStorage.setItem("routine:recovery", raw);
        } catch {}
      }
    }
  } catch {
    storageOK = false;
  }
  try {
    const embedded = JSON.parse($("#routine-state").textContent);
    if (
      embedded.version &&
      (!embedded.snapshotId || !state.snapshots.includes(embedded.snapshotId))
    ) {
      state = C.merge(state, embedded);
      if (typeof embedded.snapshotId === "string") {
        state.snapshots.push(embedded.snapshotId);
        try {
          localStorage.setItem(KEY, JSON.stringify(state));
        } catch {
          storageOK = false;
        }
      }
    }
  } catch {
    loadMessage =
      "Les données embarquées dans cette copie sont illisibles. Le fichier fonctionne sans elles.";
  }
  const main = $("#main"),
    modal = $("#modal");
  let page = "home",
    onboard = state.onboarded ? null : 0,
    draft = structuredClone(state.profile),
    session = null,
    finish = null,
    rating = null,
    editor = null,
    toastTimer,
    poseRAF = null,
    sessionTimer = null,
    wakeLock = null,
    audio = null;
  let options = {
    minutes: 10,
    intention: "mobilite",
    focus: [],
    equipment: state.profile.equipment.some((m) => m !== "tapis"),
    seed: new Date().getDate(),
    pain: false,
  };
  let proposal = C.generate(state.profile, options, state.history);
  let filters = {
      query: "",
      zone: "",
      type: "",
      sport: "",
      equipment: "",
      level: "",
      favorites: false,
    },
    month = new Date(new Date().getFullYear(), new Date().getMonth(), 1),
    selectedDay = dateKey();
  function save() {
    state.updated = Date.now();
    try {
      // Sessions are append-only. A stale tab must not discard sessions saved
      // by another tab while changing an unrelated preference or favourite.
      const raw = localStorage.getItem(KEY);
      if (raw) {
        try {
          const stored = C.sanitize(JSON.parse(raw), true);
          state.history = [...new Map([...stored.history, ...state.history].map(h => [h.id, h])).values()];
        } catch { /* Corrupt storage already has its recovery copy. */ }
      }
      localStorage.setItem(KEY, JSON.stringify(state));
      storageOK = true;
    } catch {
      storageOK = false;
    }
    storageNotice();
  }
  function storageNotice() {
    const el = $("#storageAlert");
    let msg = !storageOK
      ? "La mémoire de ce navigateur est indisponible. Tes données restent dans cette page jusqu’à sa fermeture. Exporte-les ou enregistre une copie avec tes données."
      : loadMessage;
    el.textContent = msg;
    el.hidden = !msg;
  }
  function toast(s) {
    clearTimeout(toastTimer);
    $("#toast").textContent = s;
    $("#toast").hidden = false;
    toastTimer = setTimeout(() => ($("#toast").hidden = true), 4200);
  }
  function applySettings() {
    document.documentElement.dataset.theme = state.settings.theme;
    document.documentElement.dataset.text = state.settings.text;
  }
  const paths = {
    home: "M3 11 12 3l9 8M5 10v11h5v-6h4v6h5V10",
    library: "M4 4h6v16H4zM14 4h6v16h-6zM7 8v7M17 8v7",
    routines: "M8 5h12M8 12h12M8 19h12M3 5h.1M3 12h.1M3 19h.1",
    history: "M4 6h16v15H4zM7 3v6M17 3v6M4 11h16M8 15h1M14 15h1",
    settings: "M4 7h16M4 17h16M9 4v6M15 14v6",
    arrow: "M5 12h14M13 6l6 6-6 6",
    back: "M19 12H5M11 6l-6 6 6 6",
    play: "m9 5 10 7-10 7z",
    pause: "M8 5v14M16 5v14",
    close: "m6 6 12 12M18 6 6 18",
    check: "m5 12 4 4L19 6",
    star: "m12 3 2.8 5.7L21 9.6l-4.5 4.4 1.1 6.2-5.6-3-5.6 3L7.5 14 3 9.6l6.2-.9z",
    plus: "M12 5v14M5 12h14",
    up: "m6 15 6-6 6 6",
    down: "m6 9 6 6 6-6",
    info: "M12 11v6M12 7h.01",
    sun: "M12 3v2M12 19v2M3 12h2M19 12h2M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2",
    sport: "m12 5-2 5 5 3 2 7M10 10 6 14H3M12 5l5 4h4M10 14l-2 6",
    bike: "M5 20a4 4 0 1 0 0-8 4 4 0 0 0 0 8M19 20a4 4 0 1 0 0-8 4 4 0 0 0 0 8M5 16l5-9 5 9H5M9 4h4M15 4h3l1 12",
    swim: "m2 19 4-2 4 2 4-2 4 2 4-2M5 13l6-5 5 5M11 8l-1-4 5-2",
    body: "M12 7v7M6 9l6 2 6-2M12 14l-4 7M12 14l4 7",
    gear: "M4 8v8M7 5v14M17 5v14M20 8v8M7 12h10",
    heart: "M12 20S3 14 3 8a5 5 0 0 1 9-3 5 5 0 0 1 9 3c0 6-9 12-9 12",
    download: "M12 3v12M7 10l5 5 5-5M4 17v4h16v-4",
    repeat: "M5 7h14l-3-3M19 17H5l3 3M19 7v5M5 17v-5",
    chevron: "m9 6 6 6-6 6",
    volume: "M3 10h4l5-5v14l-5-5H3zM16 8q6 4 0 8",
    moon: "M20 14A9 9 0 0 1 10 3 9 9 0 1 0 20 14",
  };
  function icon(name, extra = "") {
    return `<svg class="icon ${extra}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${name === "body" ? '<circle cx="12" cy="4" r="2"/>' : ""}${name === "sport" ? '<circle cx="14" cy="3" r="1.8"/>' : ""}${name === "swim" ? '<circle cx="18" cy="8" r="2"/>' : ""}${name === "info" ? '<circle cx="12" cy="12" r="9"/>' : ""}<path d="${paths[name] || paths.body}"/></svg>`;
  }
  const btn = (text, action, cls = "", attrs = "") =>
    `<button class="${cls}" data-action="${action}" ${attrs}>${text}</button>`;
  const sportIcon = (id) =>
    ({
      course: "sport",
      velo: "bike",
      natation: "swim",
      triathlon: "heart",
      general: "body",
    })[id] || "body";
  const selected = (a, b) => (a === b ? " selected" : "");
  function select(label, field, items, value) {
    return `<label>${esc(label)}<select data-field="${field}" aria-label="${esc(label)}">${items.map(([v, n]) => `<option value="${esc(v)}"${selected(value, v)}>${esc(n)}</option>`).join("")}</select></label>`;
  }
  const list = (arr) =>
    `<ul>${arr.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`;
  const phaseName = (p) =>
    ({
      activation: "Réveiller",
      principal: "Bouger",
      retour_calme: "Redescendre",
    })[p] || p;
  function propArt(props = [], k = 1, mirror = false) { return propsLayer(props,k,mirror); }
  const figNum=n=>Number(n.toFixed(2));
  const R={head:11,neck:4.4,torso:[10.5,9.2,10.5],th:[8.8,6.4],sh:[6.4,4.6],shoe:[4.9,3.6],ua:[5.2,4.4],fa:[4.4,3.5],hand:4.3};
function circ(c,r){return `M${figNum(c[0]-r)} ${figNum(c[1])}a${figNum(r)} ${figNum(r)} 0 1 0 ${figNum(2*r)} 0a${figNum(r)} ${figNum(r)} 0 1 0 ${figNum(-2*r)} 0z`}
function cap(p,q,r1,r2){
  const dx=q[0]-p[0],dy=q[1]-p[1],d=Math.hypot(dx,dy);
  if(d<=Math.abs(r1-r2)+.01) return circ(r1>=r2?p:q,Math.max(r1,r2));
  const a=Math.atan2(dy,dx), b=Math.acos((r1-r2)/d);
  const T=(c,r,t)=>[c[0]+r*Math.cos(t),c[1]+r*Math.sin(t)];
  const a1=T(p,r1,a+b),a2=T(q,r2,a+b),b2=T(q,r2,a-b),b1=T(p,r1,a-b);
  const L2=(2*b>Math.PI)?1:0, L1=(2*Math.PI-2*b>Math.PI)?1:0;
  return `M${figNum(a1[0])} ${figNum(a1[1])}L${figNum(a2[0])} ${figNum(a2[1])}A${figNum(r2)} ${figNum(r2)} 0 ${L2} 0 ${figNum(b2[0])} ${figNum(b2[1])}L${figNum(b1[0])} ${figNum(b1[1])}A${figNum(r1)} ${figNum(r1)} 0 ${L1} 0 ${figNum(a1[0])} ${figNum(a1[1])}Z`;
}
const mid=(a,b,t=.5)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
const POSTURE_SIGN={allonge_dos:-1};
/* vecteur « devant le visage » : perpendiculaire à l'axe cou→tête, du côté ventral */
function faceVec(Wp,posture,mir){
  const u=[Wp[0][0]-Wp[1][0],Wp[0][1]-Wp[1][1]],n=Math.hypot(u[0],u[1])||1;
  const sg=POSTURE_SIGN[posture]||1; let f=[sg*u[1]/n,-sg*u[0]/n];
  return [mir?-f[0]:f[0],f[1]];
}
const SEP='stroke="var(--fig-bg)" stroke-width="2.6" stroke-linejoin="round" paint-order="stroke"';

function limbPaths(P,k,leg,i,boost){ // i = 0 proche, 1 éloigné
  const sc=k*boost;
  if(leg){const o=8+4*i, hip=P.anchors?.[i?'hipR':'hipL']||P[3],kn=P[o],an=P[o+1],ft=P[o+2],to=P[o+3];
    return {limb:cap(hip,kn,R.th[0]*sc,R.th[1]*sc)+cap(kn,an,R.sh[0]*sc,R.sh[1]*sc),
            shoe:cap(an,ft,R.shoe[0]*k,R.shoe[0]*k)+cap(ft,to,R.shoe[0]*k,R.shoe[1]*k)}}
  const o=4+2*i, sh=P.anchors?.[i?'shoulderR':'shoulderL']||P[2],el=P[o],ha=P[o+1];
  return {limb:cap(sh,el,R.ua[0]*sc,R.ua[1]*sc)+cap(el,ha,R.fa[0]*sc,R.fa[1]*sc)+circ(ha,R.hand*sc)}
}
function headShapes(P,f,k,closed,frontal){
  const c=P[0],r=R.head*k,u=[P[0][0]-P[1][0],P[0][1]-P[1][1]],n=Math.hypot(u[0],u[1])||1;u[0]/=n;u[1]/=n;
  const pt=(a,b)=>[c[0]+r*(a*f[0]+b*u[0]), c[1]+r*(a*f[1]+b*u[1])];
  // casquette : calotte au-dessus d'une corde légèrement sous le centre + visière devant
  const pts=[];for(let t=-8;t<=188;t+=14){const a=t*Math.PI/180;pts.push(pt(Math.cos(a),Math.sin(a)))}
  const cp='M'+pts.map(p=>figNum(p[0])+' '+figNum(p[1])).join('L')+'Z';
  const b0=pt(.9,.1),b1=pt(1.42,.02);
  const brim=(frontal||Math.abs(f[0])<.3)?'':cap(b0,b1,2.6*k,2*k);
  const e=pt(frontal?.42:.5,.02);
  const e2=pt(-.42,.02);
  const eye=(frontal?[e,e2]:[e]).map(v=>closed?`<path class="face-eyes" d="M${figNum(v[0]-2.6*k)} ${figNum(v[1])}q${figNum(2.6*k)} ${figNum(2.4*k)} ${figNum(5.2*k)} 0" fill="none" stroke="var(--fig-eye)" stroke-width="${figNum(1.5*k)}" stroke-linecap="round"/>`:`<circle cx="${figNum(v[0])}" cy="${figNum(v[1])}" r="${figNum(1.9*k)}" fill="var(--fig-eye)"/>`).join('');
  return {head:circ(c,r),cap:cp+brim,eye};
}
const ZONE_R={'quadriceps':17,'ischios':17,'fessiers':18,'genou':14,'mollet':14,'cheville':12,'pied':12,'hanche':17,'tronc/gainage':21,'bas du dos':15,'thorax/dos':17,'épaules':16,'cou':13};
function zoneHalos(P,zones,k,f,act,uni,vue){
  const out=[];const idxs=(uni&&act)?[act.idx]:(vue==='face'?[0,1]:[0]);
  zones.slice(0,2).forEach(z=>{
    const r=(ZONE_R[z]||15)*k;let cs=[];
    const legs=[...idxs].map(i=>8+4*i), arms=[...idxs].map(i=>4+2*i);
    if(z==='quadriceps'||z==='ischios') cs=legs.map(o=>mid(P.anchors?.[o===8?'hipL':'hipR']||P[3],P[o]));
    else if(z==='genou') cs=legs.map(o=>P[o]);
    else if(z==='mollet') cs=legs.map(o=>mid(P[o],P[o+1]));
    else if(z==='cheville') cs=legs.map(o=>P[o+1]);
    else if(z==='pied') cs=legs.map(o=>mid(P[o+1],P[o+3]));
    else if(z==='fessiers') cs=[[P[3][0]-f[0]*5*k,P[3][1]-f[1]*5*k]];
    else if(z==='hanche') cs=[P[3]];
    else if(z==='tronc/gainage') cs=[mid(P[3],P[2],.5)];
    else if(z==='bas du dos') cs=[mid(P[3],P[2],.25)];
    else if(z==='thorax/dos') cs=[mid(P[3],P[2],.72)];
    else if(z==='épaules') cs=P.anchors?idxs.map(i=>P.anchors[i?'shoulderR':'shoulderL']):[P[2]];
    else if(z==='cou') cs=[P[1]];
    cs.forEach(c=>out.push(`<circle class="halo" cx="${figNum(c[0])}" cy="${figNum(c[1])}" r="${figNum(r)}" fill="var(--fig-zone)" stroke="var(--fig-zone-line)" stroke-width="1.6"/>`));
  });
  return out.join('');
}
/* La figure complète. P = 17 points en coordonnées de tuile. */
function figure(P,o){
  const k=o.s, act=o.active, near=act?act.idx:0, far=1-near;
  const fill=(i,leg)=>(act&&act.idx===i&&act.limb===(leg?'leg':'arm'))?'var(--fig-work)':(i===near?'var(--fig-near)':'var(--fig-far)');
  const boost=(i,leg)=>(act&&act.idx===i&&act.limb===(leg?'leg':'arm'))?1.1:1;
  const arm=i=>limbPaths(P,k,false,i,boost(i,false)), leg=i=>limbPaths(P,k,true,i,boost(i,true));
  const hd=headShapes(P,o.f,k,o.closed,o.frontal);
  let s='';
  // ordre : membres éloignés, tronc, aura de zone, tête, membres proches
  s+=`<path d="${arm(far).limb}" fill="${fill(far,false)}"/>`;
  s+=`<path d="${leg(far).limb}" fill="${fill(far,true)}"/><path d="${leg(far).shoe}" fill="var(--fig-dark)" opacity=".8"/>`;
  const mid16=P[16];
  let torso=cap(P[3],mid16,R.torso[0]*k,R.torso[1]*k)+cap(mid16,P[2],R.torso[1]*k,R.torso[2]*k)+cap(P[2],P[1],R.neck*k,R.neck*k);
  if(P.anchors){const A=P.anchors,L=A.shoulderL,U=A.shoulderR,H=A.hipL,J=A.hipR;
    torso=`M${L.join(' ')}L${U.join(' ')}L${J.join(' ')}L${H.join(' ')}Z`+cap(L,U,7.2*k,7.2*k)+cap(H,J,8*k,8*k)+cap(P[2],P[1],R.neck*k,R.neck*k);}
  s+=`<path d="${torso}" fill="var(--fig-near)" ${SEP}/>`;
  s+=`<path d="${cap(P[3],mid(P[3],mid16,.75),11.2*k,10*k)}" fill="var(--fig-dark)"/>`;
  s+=zoneHalos(P,o.zones,k,o.f,act,o.uni,o.vue);
  s+=`<path d="${hd.head}" fill="var(--fig-near)" ${SEP}/><path d="${hd.cap}" fill="var(--fig-dark)"/>${hd.eye}`;
  s+=`<path d="${leg(near).limb}" fill="${fill(near,true)}" ${SEP}/><path d="${leg(near).shoe}" fill="var(--fig-dark)"/>`;
  s+=`<path d="${arm(near).limb}" fill="${fill(near,false)}" ${SEP}/>`;
  return s;
}
function ghost(P,o){
  const k=o.s,hd=headShapes(P,o.f,k,false);
  const L=(leg,i)=>{const q=limbPaths(P,k,leg,i,1);return q.limb+(q.shoe||'')};
  return `<path fill="var(--fig-ghost)" d="${L(false,1)+L(true,1)+cap(P[3],P[16],R.torso[0]*k,R.torso[1]*k)+cap(P[16],P[2],R.torso[1]*k,R.torso[2]*k)+cap(P[2],P[1],R.neck*k,R.neck*k)+hd.head+L(true,0)+L(false,0)}"/>`;
}
/* flèche de mouvement : point qui se déplace le plus entre le premier et le dernier cadre */
const ARROW_CAND=[5,7,9,13,8,12,3,0];
function pickArrow(W){
  const A=W[0],B=W[W.length-1];let best=-1,bd=0;
  ARROW_CAND.forEach(i=>{const d=Math.hypot(B[i][0]-A[i][0],B[i][1]-A[i][1]);if(d>bd+1e-6){bd=d;best=i}});
  return bd<18?-1:best;
}
function arrow(a,b,k){
  const dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy),n=[-dy/d,dx/d];
  const c=[(a[0]+b[0])/2+n[0]*d*.22,(a[1]+b[1])/2+n[1]*d*.22];
  const t=[b[0]-c[0],b[1]-c[1]],tl=Math.hypot(t[0],t[1]);t[0]/=tl;t[1]/=tl;
  const h=10*k,w=5.6*k,base=[b[0]-t[0]*h,b[1]-t[1]*h],pn=[-t[1],t[0]];
  const path=`M${figNum(a[0])} ${figNum(a[1])}Q${figNum(c[0])} ${figNum(c[1])} ${figNum(base[0])} ${figNum(base[1])}`;
  const head=`M${figNum(b[0])} ${figNum(b[1])}L${figNum(base[0]+pn[0]*w)} ${figNum(base[1]+pn[1]*w)}L${figNum(base[0]-pn[0]*w)} ${figNum(base[1]-pn[1]*w)}Z`;
  return `<path d="${path}" fill="none" stroke="var(--fig-bg)" stroke-width="${figNum(2.8*k+3)}" stroke-linecap="round"/><path d="${head}" fill="var(--fig-bg)" stroke="var(--fig-bg)" stroke-width="3" stroke-linejoin="round"/>`+
         `<path d="${path}" fill="none" stroke="var(--fig-work)" stroke-width="${figNum(2.8*k)}" stroke-linecap="round" stroke-dasharray="${figNum(6*k)} ${figNum(5*k)}"/><path d="${head}" fill="var(--fig-work)"/>`;
}
function dumbbell(c,k){ // haltère vu de profil, tenu par la main c ; poignée parallèle au tronc
  const h=12*k,w=4.6*k,pw=9*k,ph=24*k;
  return `<rect x="${figNum(c[0]-h)}" y="${figNum(c[1]-w/2)}" width="${figNum(2*h)}" height="${figNum(w)}" rx="${figNum(w/2)}" fill="var(--fig-steel-2)"/>`+
   `<rect x="${figNum(c[0]-h-pw+2*k)}" y="${figNum(c[1]-ph/2)}" width="${figNum(pw)}" height="${figNum(ph)}" rx="${figNum(3*k)}" fill="var(--fig-steel)" stroke="var(--fig-bg)" stroke-width="1.6"/>`+
   `<rect x="${figNum(c[0]+h-2*k)}" y="${figNum(c[1]-ph/2)}" width="${figNum(pw)}" height="${figNum(ph)}" rx="${figNum(3*k)}" fill="var(--fig-steel)" stroke="var(--fig-bg)" stroke-width="1.6"/>`;
}

  function propsLayer(props,k,mir){
    const X=x=>mir?400-x:x, rect=(x,y,w,h,fill,rx=3*k)=>`<rect x="${figNum(x)}" y="${figNum(y)}" width="${figNum(Math.max(0,w))}" height="${figNum(Math.max(0,h))}" rx="${rx}" fill="var(--fig-${fill})"/>`;
    return (props||[]).map(p=>{const x=X(p.x||0),y=p.y||0;
      if(p.type==='tapis'){const x1=Math.min(X(p.x1),X(p.x2)),w=Math.abs(p.x2-p.x1);return rect(x1,p.y1,w,p.y2-p.y1,'mat')+rect(x1+3*k,p.y1+1.2*k,w-6*k,1.6*k,'mat-top');}
      if(p.type==='haltere')return dumbbell([x,y],k);
      if(p.type==='kettlebell')return `<circle cx="${x}" cy="${y-5*k}" r="${8*k}" fill="none" stroke="var(--fig-steel)" stroke-width="${4*k}"/><circle cx="${x}" cy="${y+9*k}" r="${12*k}" fill="var(--fig-steel)"/>`;
      if(p.type==='banc'){const left=mir?x-p.w:x;return rect(left+9*k,y,5*k,p.y2-y,'steel')+rect(left+p.w-14*k,y,5*k,p.y2-y,'steel')+rect(left,y,p.w,9*k,'wood');}
      if(p.type==='step')return rect(mir?x-56*k:x,y-8*k,56*k,14*k,'wood');
      if(p.type==='coussin')return rect(x-22*k,y-8*k,44*k,14*k,'mat',7*k);
      if(p.type==='rouleau')return `<circle cx="${x}" cy="${y}" r="${11*k}" fill="var(--fig-roller)"/><path d="M${x-4*k} ${y-8*k}v${16*k}m${8*k} 0v${-16*k}" stroke="var(--fig-steel-2)" stroke-width="${3*k}"/>`;
      if(p.type==='baton'||p.type==='bande')return `<path d="M${X(p.x1)} ${p.y1}L${X(p.x2)} ${p.y2}" stroke="var(--fig-${p.type==='bande'?'band':'steel-2'})" stroke-width="${(p.type==='bande'?4.5:6)*k}" stroke-linecap="round"/>`;
      if(p.type==='ballon')return `<circle cx="${x}" cy="${y}" r="${p.r>=28*k-.001?p.r-2*k:(p.r||28*k)}" fill="var(--fig-bg)" stroke="var(--fig-steel-2)" stroke-width="${4*k}"/>`;
      if(p.type==='mur'){let h='';for(let yy=y;yy<(p.y2||256);yy+=14*k)h+=`M${x} ${yy}l${(mir?-1:1)*10*k} ${-10*k}`;return rect(mir?x-10*k:x,y,10*k,(p.y2||256)-y,'wall',0)+`<path d="${h}" stroke="var(--fig-bg)" stroke-width="${1.5*k}"/>`;}
      if(p.type==='cale-chevilles')return `<path d="M${x-10*k} ${y+17*k}V${y-k}h${20*k}v${18*k}" fill="none" stroke="var(--fig-wood)" stroke-width="${8*k}"/>`;
      return '';
    }).join('');
  }
  const figureChoices=new Map();
  const sideValue=s=>/gauch/i.test(s||'')?'gauche':/droi/i.test(s||'')?'droit':null;
  const shortPose=n=>({'Mise en place':'Début','Position tenue':'Tenue','Position yeux ouverts':'Yeux ouverts','Position yeux fermés':'Yeux fermés',Inspiration:'Inspire',Expiration:'Expire'})[n]||n;
  function activeLimb(e,frames){
    if(!e.unilateral)return null;
    // Stable working supports need explicit display metadata, not travel detection.
    if(['equilibre-une-jambe','equilibre-coussin','equilibre-yeux-fermes'].includes(e.id))return {idx:0,limb:'leg'};
    if(['planche-laterale','copenhague-genou','rowing-haltere-un-bras','marche-de-la-valise'].includes(e.id))return {idx:0,limb:'arm'};
    if(e.pose.membre_actif)return {idx:e.pose.membre_actif.cote,limb:e.pose.membre_actif.membre==='jambe'?'leg':'arm'};
    const legFamilies=['ankle','footBand','rollLeg','legCircle','kneelLunge','calfStretch','bridgeSingle','clamshell','sideRaise','sideStep','lunge','hingeSingle','kneelFoot','figure4','legRaise','toes','rollQuad','rollGlute','lateralLunge','quadAbduct','quadStretch','hamStretch','skater'];
    const candidates=legFamilies.includes(frames[0].scene?.family)?[9,13]:[5,7,9,13];
    let best=candidates[0],d=-1;for(const i of candidates){const a=frames[0].points[i],b=frames.at(-1).points[i],v=Math.hypot(a[0]-b[0],a[1]-b[1]);if(v>d){d=v;best=i;}}
    return {idx:[7,13].includes(best)?1:0,limb:best>7?'leg':'arm'};
  }
  function projectedFrame(f,mir){const P=f.points.map(p=>[mir?400-p[0]:p[0],p[1]]);if(f.anchors)P.anchors=Object.fromEntries(Object.entries(f.anchors).map(([key,p])=>[key,[mir?400-p[0]:p[0],p[1]]]));return P;}
  const nextFrameIndex=(i,n)=>i===n-1?Math.max(0,i-1):i+1;
  function figureScene(e,frames,f,next,opts){
    const k=frames[0].scene?.s||1,side=sideValue(opts.side),posture=e.pose.posture_base||e.pose.posture||e.pose.position,active=activeLimb(e,frames),frontal=e.pose.vue!=='profil'||posture==='allonge_cote',mir=posture==='allonge_cote'?side==='droit':e.pose.vue==='profil'?side!=='droit':!!side&&!!active&&((side==='droit')!==(active.idx===1));
    const P=projectedFrame(f,mir),N=projectedFrame(next,mir),fv=faceVec(f.points,posture,mir),o={s:k,f:fv,active,zones:e.zones,uni:e.unilateral,vue:e.pose.vue,frontal,closed:f.eyes==='closed'||e.id==='equilibre-yeux-fermes'};
    const ground=e.pose.vue==='dessus'?'':`<rect x="-200" y="257.2" width="800" height="300" fill="var(--fig-ground)"/><path d="M-200 256H600" stroke="var(--fig-floor)" stroke-width="2.6"/><ellipse cx="200" cy="261" rx="${Math.min(170,(frames[0].scene?.bw||240)*k*.5+10)}" ry="5" fill="var(--fig-shadow)"/>`;
    const held=['haltere','kettlebell','baton','bande','ballon'];
    let g=ground+propsLayer((frames[0].props||[]).filter(p=>!held.includes(p.type)),k,mir)+ghost(N,{s:k,f:fv})+figure(P,o)+propsLayer((f.props||[]).filter(p=>held.includes(p.type)),k,mir);
    const ai=pickArrow(frames.map(f=>f.points.map(p=>p.map(n=>n/k))));if(ai>=0){const A=projectedFrame(frames[0],mir),B=projectedFrame(frames.at(-1),mir);g+=arrow(A[ai],B[ai],k);}
    if(active&&side&&opts.mode!=='vignette'){const a=active,origin=P.anchors?.[a.limb==='leg'?(a.idx?'hipR':'hipL'):(a.idx?'shoulderR':'shoulderL')]||P[a.limb==='leg'?3:2],c=mid(origin,P[a.limb==='leg'?8+4*a.idx:4+2*a.idx],a.limb==='leg'?.52:.5);g+=`<text aria-hidden="true" x="${figNum(c[0])}" y="${figNum(c[1]+4.2*k)}" text-anchor="middle" font-size="${12.5*k}" font-weight="800" fill="var(--fig-on-work)">${side==='gauche'?'G':'D'}</text>`;}
    return g;
  }
  function figureControls(e,opts,index){
    const rm=matchMedia('(prefers-reduced-motion: reduce)').matches,auto=opts.animate!==false&&opts.frame==null&&!rm;
    const buttons=(!rm?`<button data-action="figure-frame" data-frame="auto" aria-pressed="${auto}">▶ Auto</button>`:'')+e.pose.positions.map((p,i)=>`<button data-action="figure-frame" data-frame="${i}" aria-pressed="${!auto&&i===index}">${i+1} · ${esc(shortPose(p.nom))}</button>`).join('');
    const controls=`<div class="figure-controls"><div class="figure-steps" role="group" aria-label="Positions">${buttons}</div>${e.unilateral&&opts.mode==='fiche'?`<div class="figure-sides" role="group" aria-label="Côté">${['gauche','droit'].map(s=>`<button data-action="figure-side" data-side="${s}" aria-pressed="${s===opts.side}">Côté ${s}</button>`).join('')}</div>`:''}</div>`;
    return opts.mode==='seance'&&matchMedia('(max-height: 699px)').matches?`<details class="figure-step-fold"><summary>Pas à pas</summary>${controls}</details>`:controls;
  }
  function art(id, opts = {}, frameIndex) {
    const e=C.byId[id];if(!e)return '';
    if(typeof opts==='boolean')opts={mode:opts?'fiche':'vignette',animate:opts,frame:frameIndex};
    opts={mode:'vignette',...opts};
    if(e.unilateral&&opts.mode!=='vignette')opts.side=sideValue(opts.side)||'gauche';
    if(opts.mode!=='vignette')opts={...opts,...figureChoices.get(opts.mode+':'+id)};
    const frames=poseFrames(e),rm=matchMedia('(prefers-reduced-motion: reduce)').matches,thumb=opts.mode==='vignette',auto=!thumb&&!rm&&opts.animate!==false&&opts.frame==null;
    const i=Math.max(0,Math.min(frames.length-1,opts.frame??(thumb?frames.length-1:0))),next=frames[nextFrameIndex(i,frames.length)],side=sideValue(opts.side),view=`Vue de ${e.pose.vue==='dessus'?'dessus':e.pose.vue==='face'?'face':'profil'}`;
    let vb='0 0 400 300';if(thumb&&!e.id.includes('swiss-ball')){const k=frames[0].scene?.s||1,all=frames.flatMap(f=>f.points),xs=all.map(p=>p[0]),ys=all.map(p=>p[1]),w0=Math.max(...xs)-Math.min(...xs)+40*k,h0=270-Math.min(...ys)+16*k,w=Math.max(w0,h0*4/3),h=w*3/4;vb=`${figNum(200-w/2)} ${figNum(270-h)} ${figNum(w)} ${figNum(h)}`;}
    const label=`${e.nom}. ${e.pose.positions.map(p=>p.nom).join(', puis ')}.${side?' '+(activeLimb(e,frames)?.limb==='leg'?'Jambe':'Bras')+' '+(side==='gauche'?'gauche':'droit')+' qui travaille.':''} ${view}.`;
    const mascot=globalThis.Mascotte?.art(e,{...opts,level:state.profile.level},i,thumb?'':figureControls(e,opts,i));
    if(mascot!=null)return mascot;
    const svg=`<svg class="figure-svg" viewBox="${vb}" preserveAspectRatio="xMidYMax meet" role="img" aria-label="${esc(label)}" data-pose="${esc(id)}" data-mode="${opts.mode}" data-side="${side||''}"${auto?' data-animate="true"':''}><g class="figure-scene">${figureScene(e,frames,frames[i],next,opts)}</g></svg>`;
    if(thumb)return svg;
    return `<div class="figure-player" data-auto="${opts.animate!==false&&opts.frame==null}" data-figure="${esc(id)}" data-mode="${opts.mode}" data-side="${side||''}"><div class="figure-tile">${svg}<span class="figure-pose"><b>${i+1}</b> <span>${esc(e.pose.positions[i].nom)}</span></span>${side?`<span class="figure-side">● Côté ${side}</span>`:''}<span class="figure-view">${view}</span></div>${figureControls(e,opts,i)}</div>`;
  }
  const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
  function buildSeq(e,frames){
    const n=frames.length,idx=Array.from({length:n},(_,i)=>i),jump=e.type==='pliométrie',tenu=!!e.dosage?.débutant?.duree_s;
    for(let i=n-2;i>=1;i--)idx.push(i);
    const segs=[];idx.forEach((i,j)=>{segs.push({type:'hold',i,d:jump?300:tenu&&i===n-1?2400:1000});segs.push({type:'move',a:i,b:idx[(j+1)%idx.length],d:jump?500:1800});});
    return {segs,total:segs.reduce((s,x)=>s+x.d,0)};
  }
  function stateAt(seq,t){t=((t%seq.total)+seq.total)%seq.total;for(const s of seq.segs){if(t<s.d)return s.type==='hold'?{a:s.i,b:s.i,t:0,at:s.i}:{a:s.a,b:s.b,t:ease(t/s.d),at:t/s.d<.5?s.a:s.b};t-=s.d;}}
  function interpolateFrame(a,b,t){
    if(a.multiContact&&b.multiContact)return interpolateContactFrame(a,b,t);
    const f={...a,points:a.points.map((p,i)=>mid(p,b.points[i],t))};
    if(a.anchors&&b.anchors)f.anchors=Object.fromEntries(Object.entries(a.anchors).map(([k,p])=>[k,mid(p,b.anchors[k],t)]));
    f.props=(a.props||[]).map((p,i)=>{const q=b.props?.[i];return !q||q.type!==p.type?p:Object.fromEntries(Object.entries(p).map(([k,v])=>[k,typeof v==='number'&&typeof q[k]==='number'?v+(q[k]-v)*t:v]));});return f;
  }
  let figureObserver=null;
  function refreshFigures() {
    for(const player of document.querySelectorAll('.figure-player')){
      const svg=player.querySelector('svg'),key=player.dataset.mode+':'+player.dataset.figure,choice=figureChoices.get(key)||{};
      player.outerHTML=art(player.dataset.figure,{mode:player.dataset.mode,side:player.dataset.side,animate:player.dataset.auto==='true',...choice});
    }
    animate();
  }
  function animate() {
    cancelAnimationFrame(poseRAF);figureObserver?.disconnect();
    globalThis.Mascotte?.sync({paused:!!session?.paused});
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    if(reduced||document.hidden||session?.paused)return;
    const svgs=[...document.querySelectorAll('svg[data-animate]')].filter(s=>s.getClientRects().length&&(!modal.open||modal.contains(s)));
    if(!svgs.length)return;
    const visible=new Set(),cache=svgs.map(svg=>{const e=C.byId[svg.dataset.pose],frames=poseFrames(e);return {svg,e,frames,seq:buildSeq(e,frames),elapsed:0,last:0};});
    if(typeof IntersectionObserver!=='undefined'){figureObserver=new IntersectionObserver(entries=>entries.forEach(x=>{if(x.isIntersecting)visible.add(x.target);else visible.delete(x.target);}));svgs.forEach(s=>figureObserver.observe(s));}else svgs.forEach(s=>visible.add(s));
    let last=0;
    const loop=now=>{
      if(document.hidden||session?.paused)return;
      if(now-last>=33){last=now;for(const c of cache){const {svg,e,frames}=c;if(!svg.isConnected||!visible.has(svg)){c.last=0;continue;}if(c.last)c.elapsed+=now-c.last;c.last=now;
        const st=stateAt(c.seq,c.elapsed),f=interpolateFrame(frames[st.a],frames[st.b],st.t),target=frames[st.a===st.b?nextFrameIndex(st.a,frames.length):st.b];
        svg.querySelector('.figure-scene').innerHTML=figureScene(e,frames,f,target,{mode:svg.dataset.mode,side:svg.dataset.side});
        const badge=svg.closest('.figure-player')?.querySelector('.figure-pose');if(badge&&badge.dataset.at!==String(st.at)){badge.dataset.at=st.at;badge.innerHTML=`<b>${st.at+1}</b> <span>${esc(e.pose.positions[st.at].nom)}</span>`;}
      }}poseRAF=requestAnimationFrame(loop);
    };poseRAF=requestAnimationFrame(loop);
  }
  function nav() {
    const nav = $("#navigation");
    nav.hidden = onboard !== null || !!session || !!finish;
    nav.innerHTML =
      `<div class="brand sidebar-brand"><span class="brand-mark" aria-hidden="true">d.</span>Dérouille</div>` +
      [
        ["home", "Aujourd’hui"],
        ["library", "Bibliothèque"],
        ["routines", "Routines"],
        ["history", "Historique"],
        ["settings", "Réglages"],
      ]
        .map(([id, name]) =>
          btn(
            icon(id) + `<span>${name}</span>`,
            "nav",
            "",
            `data-page="${id}"${page === id ? ' aria-current="page"' : ""}`,
          ),
        )
        .join("");
  }
  let sessionControlsObserver;
  function render(focus = false) {
    const active = document.activeElement,
      identity = active?.dataset?.action ? { ...active.dataset } : null;
    applySettings();
    storageNotice();
    nav();
    document.body.classList.toggle("in-session", !!session);
    if (onboard !== null) main.innerHTML = welcome();
    else if (session) main.innerHTML = sessionView();
    else if (finish) main.innerHTML = finishView();
    else
      main.innerHTML = (
        {
          home: homeView,
          library: libraryView,
          routines: routinesView,
          history: historyView,
          settings: settingsView,
        }[page] || homeView
      )();
    sessionControlsObserver?.disconnect();
    const controls=main.querySelector('.session-controls');
    if(controls){
      const reserve=()=>controls.closest('.session-wrap').style.setProperty('--session-controls-height',controls.getBoundingClientRect().height+'px');
      reserve();sessionControlsObserver=new ResizeObserver(reserve);sessionControlsObserver.observe(controls);
    }
    animate();
    if (focus) {
      main.focus();
      window.scrollTo(0, 0);
    } else if (identity) {
      const replacement = [...document.querySelectorAll("[data-action]")].find(
        (el) => Object.entries(identity).every(([k, v]) => el.dataset[k] === v),
      );
      replacement?.focus({ preventScroll: true });
    }
  }
  function welcome() {
    return `<section class="welcome"><div class="row between"><span class="eyebrow">Bienvenue dans Dérouille</span>${btn("Plus tard", "skip-onboard", "ghost")}</div><div class="step-track" aria-label="Étape ${onboard + 1} sur 3">${[0, 1, 2].map((n) => `<span class="${n <= onboard ? "active" : ""}"></span>`).join("")}</div>${onboard === 0 ? `<h1>Ton sport.<br>Ton rythme.</h1><p>Des routines de renfo et de mobilité, en 5 à 30 minutes. Tu peux choisir plusieurs sports.</p><div class="choices">${DATA.sports.map((s) => btn(icon(sportIcon(s.id)) + esc(s.nom), "sport", "choice", `data-id="${s.id}" aria-pressed="${draft.sports.includes(s.id)}"`)).join("")}</div>` : onboard === 1 ? `<h1>On fait avec<br>ce que tu as.</h1><p>Sans matériel, ça marche aussi. Sélectionne seulement ce qui est disponible ici.</p>${equipmentForm(draft)}` : `<h1>Où en es-tu ?</h1><p>Le confort passe avant la difficulté. Débutant est un très bon point de départ.</p><div class="stack" style="margin:24px 0">${DATA.niveaux.map((l, i) => btn(icon("body") + " " + esc(l), "level", "choice", `data-id="${l}" aria-pressed="${draft.level === l}"`)).join("")}</div><p class="health">${esc(DATA.avertissement_sante.court)}</p>`}<div class="row">${onboard > 0 ? btn(icon("back"), "onboard-back", "outline", 'aria-label="Étape précédente"') : ""}${btn(onboard === 2 ? "C’est parti " + icon("arrow") : "Continuer " + icon("arrow"), "onboard-next", "primary cta", 'style="flex:1"')}</div><p class="small muted" style="margin-top:20px">Sans compte. Sans serveur. Tes données restent sur cet appareil et dans ce navigateur.</p></section>`;
  }
  function equipmentForm(p) {
    return `<div class="choices">${DATA.materiel.filter(m=>m.id!=='aucun').map(m=>`<div class="equipment-choice">${btn(esc(m.nom),'equipment','choice full',`data-id="${m.id}" aria-pressed="${p.equipment.includes(m.id)}"`)}${p.equipment.includes(m.id) && ['mini_bande','bande_longue'].includes(m.id) ? select('Résistance — '+m.nom, 'band:'+m.id, ['légère','moyenne','forte'].map(x=>[x,x]), p.bands[m.id]) : ''}${p.equipment.includes(m.id) && m.id==='halteres' ? `<label>Poids d’un haltère en kg<input type="number" min="0.5" max="100" step="0.5" value="${p.dumbbell}" data-field="dumbbell"></label>` : ''}</div>`).join('')}</div>`;
  }
  function weeklyStrip() {
    let today = new Date(),
      start = new Date(today);
    start.setDate(today.getDate() - ((today.getDay() + 6) % 7));
    const done = new Set(
      state.history.filter((h) => h.complete).map((h) => h.date),
    );
    return `<div class="week-strip">${Array.from({ length: 7 }, (_, i) => {
      let d = new Date(start);
      d.setDate(start.getDate() + i);
      let key = dateKey(d);
      return `<div class="week-day">${["L", "M", "M", "J", "V", "S", "D"][i]}<span class="week-dot${done.has(key) ? " done" : ""}${key === dateKey() ? " today" : ""}">${done.has(key) ? icon("check") : d.getDate()}</span></div>`;
    }).join("")}</div>`;
  }
  function homeView() {
    let sport = state.profile.sports
        .map((id) => DATA.sports.find((s) => s.id === id)?.nom)
        .join(" · "),
      preview = proposal.blocks[0]?.exerciseId || "bird-dog";
    return `<header class="heading"><p class="eyebrow">À ton rythme</p><h1 style="margin-top:10px">Un peu<br>chaque jour.</h1><p class="muted">Un moment pour bouger. Rien qu’à toi.</p></header><div class="home-grid home-layout"><section class="hero" data-pain="${options.pain}" aria-labelledby="dailyTitle"><div class="hero-info">${options.pain ? `<p class="note">On s’arrête là. Si la douleur dure, demande l’avis d’un médecin ou d’un kiné.</p>${btn("Ça va mieux, reprendre", "clear-pain", "secondary")}` : ""}<span class="eyebrow">Ma routine du jour</span><h2 id="dailyTitle">${options.pain ? "On fait une pause" : `${esc(RULES.intentions[options.intention].nom)} · ${esc(options.focus.length ? options.focus.map(id => RULES.focus.find(f => f.id === id)?.nom).join(" et ") : "Un peu de tout")}`}</h2><p class="small muted">${Math.round(proposal.seconds / 60)} min estimées · ${proposal.blocks.length} exercices</p><p class="small muted">${options.equipment ? "Ton matériel disponible" : "Sans matériel"}</p></div><div class="art">${art(preview, {mode:'vignette'})}</div><div class="hero-bottom"${options.pain ? " hidden" : ""}>${btn("Commencer", "start", "primary cta", `aria-label="Commencer ma routine"${!proposal.blocks.length ? " disabled" : ""}`)}${btn(icon("repeat") + " Autre", "regenerate", "outline", 'aria-label="Autre proposition" title="Autre proposition"')}</div><label class="check"><input type="checkbox" role="switch" data-field="pain"${options.pain ? " checked" : ""}>J’ai mal à cet endroit</label></section><section class="preferences"><div class="section-title"><h2>À quoi on pense ?</h2><span class="small muted">1 à 3 focus</span></div><div class="option-section"><div class="chips">${RULES.focus.map((f) => btn(esc(f.nom), "focus", "chip", `data-id="${f.id}" aria-pressed="${options.focus.includes(f.id)}"`)).join("")}</div></div><div class="card stack"><div class="option-section"><h3>Le temps pour toi</h3><div class="duration">${[5, 10, 15, 20, 30].map((m) => btn(`${m}<span class="sr-only"> minutes</span>`, "duration", "", `data-value="${m}" aria-pressed="${options.minutes === m}"`)).join("")}</div><p class="small muted" style="margin-top:8px">Minutes · transitions et repos inclus dans l’estimation.</p></div>${select(
      "Mon intention",
      "intention",
      Object.entries(RULES.intentions).map(([k, v]) => [k, v.nom]),
      options.intention,
    )}<label class="check"><input type="checkbox" role="switch" data-field="useEquipment"${options.equipment ? " checked" : ""}>Utiliser mon matériel</label><p class="small muted">${esc(sport)} · ${esc(state.profile.level)}${options.equipment && !state.profile.equipment.length ? " · Aucun matériel choisi dans le profil." : ""}</p><p class="small muted">En cas de douleur, on s’arrête. L’outil ne propose pas de rééducation.</p>${btn("Modifier mon profil", "edit-profile", "secondary")}</div><p class="health">${esc(RULES.intentions[options.intention].note)}<br>Illustrations schématiques. La fiche du coach guide le mouvement.</p></section><section class="card week-panel"><div class="section-title"><h2>Cette semaine</h2><span class="small muted">Chaque geste compte</span></div>${weeklyStrip()}</section><div class="card program"><div class="section-title"><h2>Au programme</h2><span class="pill">${esc(RULES.intentions[options.intention].nom)}</span></div>${blocksList(proposal.blocks)}${proposal.notes.map((n) => `<p class="note">${esc(n)}</p>`).join("")}<p class="health">${esc(DATA.avertissement_sante.court)}</p></div></div>`;
  }
  function blocksList(blocks) {
    let last = "";
    return `<ol class="routine-list">${blocks
      .map((b, i) => {
        let e = C.byId[b.exerciseId],
          label =
            b.phase !== last
              ? `<div class="phase-label">${phaseName(b.phase)}</div>`
              : "";
        last = b.phase;
        return `<li>${label}<div class="routine-item"><span class="exercise-num">${String(i + 1).padStart(2, "0")}</span><div class="grow"><h3>${esc(e.nom)}</h3><p>${doseLabel(b)} · ${fmt(C.estimate(b))}</p></div>${btn(icon("info"), "detail", "", 'data-id="' + e.id + '" aria-label="Ouvrir ' + esc(e.nom) + '"')}</div></li>`;
      })
      .join("")}</ol>`;
  }
  function doseLabel(b) {
    return `${b.series} série${b.series > 1 ? "s" : ""} × ${b.repetitions ? b.repetitions + " répétitions" : b.duration + " s"}${b.unilateral ? " par côté" : ""}`;
  }
  function matchedExercises() {
    let q = fold(filters.query.trim());
    return DATA.exercices.filter(
      (e) =>
        (!q ||
          fold(`${e.nom} ${e.zones.join(" ")} ${e.type}`).includes(q)) &&
        (!filters.zone || e.zones.includes(filters.zone)) &&
        (!filters.type || e.type === filters.type) &&
        (!filters.sport || e.sports.includes(filters.sport)) &&
        (!filters.level || e.niveau === filters.level) &&
        (!filters.equipment ||
          (filters.equipment === "none"
            ? e.materiel.length === 0
            : e.materiel.includes(filters.equipment))) &&
        (!filters.favorites || state.favorites.includes(e.id)),
    );
  }
  function libraryView() {
    return `<header class="page-head"><div><p class="eyebrow">Le bon mouvement</p><h1>Bibliothèque</h1><p class="muted" style="margin-top:12px">${DATA.exercices.length} exercices expliqués par le coach.</p></div></header><section class="card"><div class="search-wrap"><label class="sr-only" for="exerciseSearch">Rechercher un exercice</label><input id="exerciseSearch" type="search" placeholder="Une zone, un mouvement…" value="${esc(filters.query)}" data-field="search" aria-label="Rechercher un exercice"></div><details class="library-filters"><summary>Filtres</summary><div class="filters">${select("Zone", "filter:zone", [["", "Toutes les zones"], ...DATA.zones.map((z) => [z.id, z.nom])], filters.zone)}${select("Type", "filter:type", [["", "Tous les types"], ...DATA.types.map((t) => [t.id, typeName(t.id)])], filters.type)}${select("Sport", "filter:sport", [["", "Tous les sports"], ...DATA.sports.map((s) => [s.id, s.nom])], filters.sport)}${select("Matériel", "filter:equipment", [["", "Tout le matériel"], ["none", "Sans matériel"], ...DATA.materiel.filter((m) => m.id !== "aucun").map((m) => [m.id, m.nom])], filters.equipment)}${select("Niveau", "filter:level", [["", "Tous les niveaux"], ...DATA.niveaux.map((l) => [l, capital(l)])], filters.level)}<div style="align-self:end">${btn(icon("star") + " Mes favoris", "filter-favorites", "chip", `aria-pressed="${filters.favorites}"`)}</div></div></details></section><div id="libraryResults">${libraryResults()}</div>`;
  }
  function libraryResults() {
    const es = matchedExercises();
    return `${Object.values(filters).some(Boolean) ? btn("Réinitialiser les filtres", "clear-filters", "ghost") : ""}<p class="results-label" role="status">${es.length} exercice${es.length > 1 ? "s" : ""}${filters.favorites ? " favori" + (es.length > 1 ? "s" : "") : ""}</p><div class="library-grid">${es.slice(0, libraryLimit).map((e) => `<button class="exercise-card" data-action="detail" data-id="${e.id}" aria-label="Ouvrir ${esc(e.nom)}"><div class="mini-art">${art(e.id)}</div><div class="type-line"><span>${esc(typeName(e.type))}</span><span>${state.favorites.includes(e.id) ? "★ " : ""}${esc(capital(e.niveau))}</span></div><h3>${esc(e.nom)}</h3><p class="small muted">${esc(e.zones.slice(0, 2).join(" · "))}</p></button>`).join("")}</div>${es.length > libraryLimit ? btn(`Voir les suivants (${es.length-libraryLimit})`, "more-exercises", "secondary full") : ""}${!es.length ? `<div class="empty">${icon("library")}<h2>Aucun résultat</h2><p>Essaie une autre recherche ou retire un filtre.</p></div>` : ""}`;
  }
  function routinesView() {
    return `<header class="page-head"><div><p class="eyebrow">Des repères simples</p><h1>Routines</h1></div>${btn(icon("plus"), "create-routine", "primary", 'aria-label="Créer une routine"')}</header><section><div class="section-title"><h2>Mes routines</h2></div>${state.routines.length ? `<div class="routine-grid">${state.routines.map((r) => `<article class="card routine-card"><span class="eyebrow">À ta façon</span><h3>${esc(r.name)}</h3><p class="small muted">${r.exerciseIds.length} exercices</p><div class="row">${btn("Modifier", "edit-routine", "secondary", `data-id="${esc(r.id)}"`)}${btn("Lancer", "start-personal", "primary", `data-id="${esc(r.id)}" aria-label="Lancer ${esc(r.name)}"`)}</div></article>`).join("")}</div>` : `<div class="card empty"><p>Garde tes mouvements préférés au même endroit.</p><p class="small">Crée une routine et change l’ordre avec les flèches.</p></div>`}</section><div class="section-title" style="margin-top:32px"><h2>Préparées par le coach</h2><span class="small muted">${RULES.routines.length} routines</span></div><div class="routine-grid">${RULES.routines.map((r) => `<article class="card routine-card"><div class="row between"><span class="pill">${esc(RULES.intentions[r.intention]?.nom || r.intention)}</span><span class="small muted">${fmt(r.duree_estimee_s)}</span></div><h3>${esc(r.nom)}</h3><p class="small muted">${esc(r.description)}</p><div class="tags"><span>${esc(capital(r.blocs.map(b=>C.byId[b.exercice_id].niveau).reduce((a,b)=>DATA.niveaux.indexOf(a)>DATA.niveaux.indexOf(b)?a:b,r.niveau)))}</span><span>${r.blocs.length} exercices</span><span>${(() => {
        const m = new Set(r.blocs.flatMap((b) => C.byId[b.exercice_id].materiel).filter((x) => x !== "tapis"));
        return !m.size ? "Sans matériel" : [...m].every((x) => x === "chaise_mur") ? "Chaise ou mur" : "Avec matériel";
      })()}</span></div>${btn("Découvrir la routine " + icon("arrow"), "ready-detail", "secondary", `data-id="${r.id}"`)}</article>`).join("")}</div>`;
  }
  function readyBlocks(r) {
    return r.blocs.map((x) => {
      const e = C.byId[x.exercice_id],
        b = C.block(e, r.niveau_dosage || r.niveau, x.phase, x.series);
      b.repetitions = x.repetitions;
      b.duration = x.duree_s;
      b.rest = x.repos_s;
      b.unilateral = x.unilateral;
      if (x.duree_s) b.workSeconds = x.duree_s * (b.unilateral ? 2 : 1);
      return b;
    });
  }
  function gaps(blocks) {
    const own = new Set(state.profile.equipment),
      mine = DATA.niveaux.indexOf(state.profile.level),
      harder = blocks.filter(
        (b) => DATA.niveaux.indexOf(C.byId[b.exerciseId].niveau) > mine,
      ),
      lacking = blocks.filter((b) =>
        C.byId[b.exerciseId].materiel.some((m) => m !== "tapis" && !own.has(m)),
      );
    for (const b of lacking)
      if (C.byId[b.exerciseId].alternative_sans_materiel)
        b.alt = C.byId[b.exerciseId].alternative_sans_materiel;
    const missing = [
      ...new Set(
        lacking.flatMap((b) =>
          C.byId[b.exerciseId].materiel.filter(
            (m) => m !== "tapis" && !own.has(m),
          ),
        ),
      ),
    ].map((m) => DATA.materiel.find((x) => x.id === m)?.nom || m);
    return {
      harder,
      lacking,
      missing,
      blocked: lacking.filter((b) => !b.alt),
    };
  }
  function gapNotes(g) {
    return (
      (g.harder.length
        ? `<p class="note">${g.harder.length} exercice(s) dépassent ton niveau : ${g.harder.map((b) => esc(C.byId[b.exerciseId].nom)).join(", ")}. Le coach les a prévus dans cette routine. Va à ton rythme, la fiche donne la version plus facile.</p>`
        : "") +
      (g.lacking.length
        ? `<p class="note">Il te manque : ${esc(g.missing.join(", "))}.${g.blocked.length ? " Sans ce matériel, " + g.blocked.length + " exercice(s) ne sont pas faisables : retire-les d’une routine perso ou complète ton profil." : " La séance affichera la version sans matériel du coach."}</p>`
        : "")
    );
  }
  function showReady(id) {
    const r = RULES.routines.find((r) => r.id === id);
    if (!r) return;
    const blocks = readyBlocks(r),
      g = gaps(blocks),
      bad = g.blocked;
    showDialog(
      r.nom,
      `<p>${esc(r.description)}</p><p class="small muted" style="margin-top:10px">${esc(r.quand)} ${esc(r.frequence_conseillee)}</p><p style="margin-top:12px">${fmt(blocks.reduce((s, b) => s + C.estimate(b), 0))} estimées · dosage d’origine ${esc(r.niveau_dosage || r.niveau)}</p>${gapNotes(g)}${blocksList(blocks)}<p class="health">${esc(DATA.avertissement_sante.court)}</p>${btn("Commencer cette routine", "start-ready", "primary full cta", `data-id="${r.id}"${bad.length ? " disabled" : ""}`)}`,
    );
  }
  function editorView() {
    return `<label>Nom de la routine<input aria-label="Nom de la routine" data-field="routineName" maxlength="80" value="${esc(editor.name)}"></label><ol class="editor-list">${editor.exerciseIds.map((id, i) => `<li><span class="grow">${esc(C.byId[id].nom)}</span>${btn(icon("up"), "move-exercise", "ghost", `data-index="${i}" data-direction="-1" aria-label="Monter ${esc(C.byId[id].nom)}"${i === 0 ? " disabled" : ""}`)}${btn(icon("down"), "move-exercise", "ghost", `data-index="${i}" data-direction="1" aria-label="Descendre ${esc(C.byId[id].nom)}"${i === editor.exerciseIds.length - 1 ? " disabled" : ""}`)}${btn(icon("close"), "remove-exercise", "ghost", `data-index="${i}" aria-label="Retirer ${esc(C.byId[id].nom)}"`)}</li>`).join("")}</ol><label>Chercher dans les exercices<input type="search" aria-label="Chercher dans les exercices" data-field="editorSearch" value="${esc(editor.query || "")}" placeholder="Ajouter un mouvement…"></label><div class="editor-search" id="editorSearchResults">${editorResults()}</div><div class="editor-actions">${editor.id ? btn(editor.confirmDelete ? "Oui, supprimer cette routine" : "Supprimer cette routine", "delete-routine", "outline") : ""}${btn("Annuler", "close", "outline")}${btn("Enregistrer la routine", "save-routine", "primary")}</div><p class="health">Une routine perso suit l’ordre que tu choisis. Prévois activation et retour au calme. Le dosage vient du coach et ne s’ajuste pas à une durée cible.</p>`;
  }
  function editorResults() {
    return DATA.exercices
      .filter(
        (e) =>
          !editor.exerciseIds.includes(e.id) &&
          fold(e.nom).includes(fold(editor.query || "")),
      )
      .slice(0, 30)
      .map((e) =>
        btn(
          icon("plus") + " " + esc(e.nom),
          "add-exercise",
          "secondary",
          `data-id="${e.id}" aria-label="Ajouter ${esc(e.nom)}"`,
        ),
      )
      .join("");
  }
  function backupReminder() {
    const due = state.history.length >= 3 && Date.now() - Math.max(state.lastBackup || 0, state.backupDismissed || 0) >= 864000000;
    return due ? `<aside class="note">Tu as ${state.history.length} séances. Sauvegarde-les pour ne rien perdre.<div class="row">${btn('Sauvegarder', 'export', 'secondary')}${btn('Plus tard', 'dismiss-backup', 'ghost')}</div></aside>` : '';
  }
  function historyView() {
    const all = state.history.filter((h) => h.complete),
      today = new Date(),
      week = new Date(
        today.getFullYear(),
        today.getMonth(),
        today.getDate() - ((today.getDay() + 6) % 7),
      ),
      wk = all.filter((h) => h.date >= dateKey(week) && h.date <= dateKey()),
      days = new Set(all.map((h) => h.date));
    let streak = 0,
      d = new Date(today);
    if (!days.has(dateKey(d))) d.setDate(d.getDate() - 1);
    while (days.has(dateKey(d))) {
      streak++;
      d.setDate(d.getDate() - 1);
    }
    const startOffset =
        (new Date(month.getFullYear(), month.getMonth(), 1).getDay() + 6) % 7,
      count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate(),
      sessions = all.filter((h) => h.date === selectedDay),
      zones = [
        ...new Set(
          wk.flatMap((h) =>
            h.exerciseIds.flatMap((id) => C.byId[id]?.zones || []),
          ),
        ),
      ];
    return `<header class="page-head"><div><p class="eyebrow">Les petits pas s’additionnent</p><h1>Historique</h1></div></header>${backupReminder()}<div class="stack"><div class="stats"><div class="stat"><strong>${streak}</strong><span>${streak > 1 ? "jours" : "jour"} d’affilée</span></div><div class="stat"><strong>${wk.length}</strong><span>${wk.length > 1 ? "séances" : "séance"} cette semaine</span></div><div class="stat"><strong>${Math.round(wk.reduce((s, h) => s + h.seconds, 0) / 60)}</strong><span>${Math.round(wk.reduce((s,h)=>s+h.seconds,0)/60) > 1 ? "minutes" : "minute"} cette semaine</span></div></div><div class="home-grid"><section class="card calendar-card"><div class="calendar-head">${btn(icon("back"), "month", "ghost", 'data-delta="-1" aria-label="Mois précédent"')}<h2 style="font-size:1.1rem">${esc(month.toLocaleDateString("fr-FR", { month: "long", year: "numeric" }))}</h2>${btn(icon("arrow"), "month", "ghost", 'data-delta="1" aria-label="Mois suivant"')}</div><div class="calendar">${["L", "M", "M", "J", "V", "S", "D"].map((x) => `<span class="weekday">${x}</span>`).join("")}${"<span></span>".repeat(startOffset)}${Array.from(
      { length: count },
      (_, i) => {
        let d = new Date(month.getFullYear(), month.getMonth(), i + 1),
          key = dateKey(d);
        return btn(
          String(i + 1),
          "day",
          `${days.has(key) ? "done " : ""}${key === selectedDay ? "selected " : ""}${key === dateKey() ? "today" : ""}`,
          `data-date="${key}" aria-label="${esc(d.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }))}${days.has(key) ? ", séance enregistrée" : ""}" aria-pressed="${key === selectedDay}"`,
        );
      },
    ).join(
      "",
    )}</div><p class="small muted" style="margin-top:16px">Les jours remplis contiennent une séance enregistrée.</p></section><section><h2>${esc(new Date(selectedDay + "T12:00:00").toLocaleDateString("fr-FR", { day: "numeric", month: "long" }))}</h2>${sessions.length ? `<ul class="history-list">${sessions.map((h) => `<li><div class="row between"><strong>${esc(h.name)}</strong><span class="small muted">${fmt(h.seconds)}</span></div><p class="small muted">${h.exerciseIds.length} exercices${h.rating ? " · Ressenti " + h.rating + "/5" : ""}</p></li>`).join("")}</ul>` : `<div class="empty">${icon("sun")}<p>Pas de séance enregistrée ce jour-là.<br>Il n’y a rien à rattraper.</p></div>`}<h3>Zones travaillées cette semaine</h3>${zones.length ? `<div class="zones-list">${zones.map((z) => `<span>${esc(z)}</span>`).join("")}</div>` : '<p class="small muted" style="margin-top:12px">Elles apparaîtront après ta première séance.</p>'}</section></div><p class="health">Les minutes correspondent au temps actif dans la séance, hors pause. Seules les séances enregistrées sont comptées.</p></div>`;
  }
  function settingsView() {
    const s = state.settings;
    return `<header class="page-head"><div><p class="eyebrow">Comme tu préfères</p><h1>Réglages</h1></div></header><div class="settings-grid"><section class="card"><h2>Mon profil</h2><div class="setting-row"><p>${esc(state.profile.sports.map((id) => DATA.sports.find((s) => s.id === id)?.nom).join(" · "))}</p><p>${esc(state.profile.level)} · ${state.profile.equipment.length === 0 ? "aucun matériel" : state.profile.equipment.length + (state.profile.equipment.length > 1 ? " matériels" : " matériel")}</p>${btn("Modifier mon profil", "edit-profile", "secondary", 'style="margin-top:12px"')}</div><div class="setting-row"><label class="check"><input type="checkbox" role="switch" data-field="setting:sound"${s.sound ? " checked" : ""}>Son de fin d’étape</label><p>Un signal discret. Le son reste facultatif.</p></div><div class="setting-row"><label class="check"><input type="checkbox" role="switch" data-field="setting:vibration"${s.vibration ? " checked" : ""}>Vibration de fin d’étape</label><p>Si le navigateur le permet. Non disponible sur certains appareils.</p></div></section><section class="card"><h2>À l’écran</h2><div class="setting-row">${select(
      "Apparence",
      "setting:theme",
      [
        ["auto", "Comme l’appareil"],
        ["light", "Clair"],
        ["dark", "Sombre"],
      ],
      s.theme,
    )}</div><div class="setting-row">${select(
      "Taille du texte",
      "setting:text",
      [
        ["normal", "Standard"],
        ["large", "Grande"],
        ["larger", "Très grande"],
      ],
      s.text,
    )}</div><p class="small muted" style="margin-top:16px">Les animations suivent le réglage « Réduire les animations » de ton appareil. Pendant une séance, l’écran reste allumé si le navigateur l’autorise.</p></section><section class="card"><h2>Mes données, chez moi</h2><p class="muted" style="margin:12px 0 20px">Les données restent sur cet appareil et dans ce navigateur. Aucun compte, aucun serveur, aucun pistage dans ce fichier. Déplacer ou renommer le HTML peut changer sa mémoire. Fais une copie pour l’emporter.</p><div class="settings-actions">${btn("Sauvegarder mes données", "export", "primary")}<p class="small muted">Dernière sauvegarde : ${state.lastBackup ? new Date(state.lastBackup).toLocaleDateString("fr-FR") : "jamais"}</p><details><summary>Autres options</summary>${btn(icon("download") + " Enregistrer une copie avec mes données", "copy", "secondary", 'aria-label="Enregistrer une copie avec mes données"')}</details><label class="button outline" style="padding:12px 16px;border-radius:14px;cursor:pointer;min-height:48px" tabindex="0" id="importLabel" for="importFile">Restaurer une sauvegarde<input type="file" accept=".json,application/json" id="importFile" data-field="import" class="sr-only" aria-label="Restaurer une sauvegarde"></label>${recovery ? btn("Télécharger les données illisibles originales", "recovery", "outline") : ""}</div><p class="small muted" style="margin-top:16px">L’import fusionne les séances sans doublon. Le fichier exporté et la copie HTML contiennent tes données personnelles. Partage une copie vierge pour distribuer l’outil.</p><details><summary>Ouvrir Dérouille</summary><p>PC / Mac : enregistre ce fichier puis ouvre-le dans un navigateur récent.</p><p>Android : enregistre le fichier puis ouvre-le dans un navigateur qui autorise les fichiers HTML.</p><p>iPhone : l’aperçu Fichiers peut bloquer les boutons. L’ouverture sur iPhone n’a pas été vérifiée.</p></details><details><summary>À propos et santé</summary><p>Mascotte 3D : three.js, licence MIT.</p><details><summary>Licence three.js (MIT)</summary><pre class="license-text">${esc(document.getElementById("three-license").textContent)}</pre></details><p class="small">Dérouille · version 1.0 · Contenu préparé avec le coach de l’équipe. ${DATA.exercices.length} exercices et ${RULES.routines.length} routines.</p><p class="small">Textes : ${esc(DATA.licence_contenu)}</p><p class="small">Icônes et silhouettes SVG originales dessinées pour cet outil. Aucune police ni ressource Apple copiée. Police système uniquement.</p>${list(DATA.avertissement_sante.long)}<p class="small muted">Les silhouettes sont des schémas de poses et non une démonstration biomécanique validée. Les rotations hors du plan sont simplifiées. Lis la fiche. Le lien vidéo ouvre une recherche YouTube en ligne, uniquement à ta demande.</p><p class="small muted">Le stockage des fichiers locaux varie selon le navigateur. Les modes privés et les nettoyages du navigateur peuvent effacer la mémoire. L’outil ne remplace pas le plan de ton entraîneur.</p></details></section></div>`;
  }
  function showDialog(title, html, closeLabel = "Fermer") {
    modal.innerHTML = `<div class="dialog-head"><h2 id="dialogTitle" style="font-size:1.1rem">${esc(title)}</h2>${btn(icon("close"), "close", "ghost", `aria-label="${esc(closeLabel)}"`)}</div><div class="dialog-content">${html}</div>`;
    if (!modal.open) modal.showModal();
    modal.scrollTop = 0;
    animate();
  }
  function detail(id) {
    const e = C.byId[id];
    if (!e) return;
    const fav = state.favorites.includes(id),
      d = e.dosage[state.profile.level];
    showDialog(
      e.nom,
      `<div class="art">${art(e.id, {mode:'fiche',animate:true})}</div><p class="pose-note">Schéma indicatif. Lis les points clés avant de bouger.</p><div class="row between"><span class="pill">${esc(typeName(e.type))}</span>${btn(icon("star") + (fav ? " Favori" : " Favoris"), "favorite", "secondary", `data-id="${e.id}" aria-label="${fav ? "Retirer des favoris" : "Ajouter aux favoris"}" aria-pressed="${fav}"`)}</div><h3>À quoi ça sert</h3><p>${esc(e.objectif)}</p><h3>Comment faire</h3><ol>${e.execution.map(x=>`<li>${esc(x)}</li>`).join('')}</ol><h3>Points clés</h3>${list(e.points_cles)}<div class="pose-thumbnails">${e.pose.positions.map((p,i)=>`<figure>${art(e.id,{mode:'vignette',frame:i})}<figcaption>${esc(p.nom)}</figcaption></figure>`).join('')}</div><h3>Combien en faire ?</h3><p>${esc(d.texte)}</p><p class="small muted">${d.repos_s > 0 ? `Repos : ${d.repos_s} s · ` : ''}${esc(capital(state.profile.level))}. La routine peut réduire les séries pour tenir dans ton temps.</p><details><summary>Erreurs et précautions</summary><h3>Erreurs à éviter</h3>${list(e.erreurs_frequentes)}<p class="note">${esc(e.precautions)}</p></details><details><summary>Matériel et variantes</summary><p>${esc(e.materiel.map(id=>DATA.materiel.find(m=>m.id===id)?.nom||id).join(', ') || 'Aucun matériel obligatoire.')}</p>${e.ancrage_requis ? '<p class="note">Teste la solidité de l’ancrage avant l’exercice.</p>' : ''}${e.resistance_bande_conseillee ? `<p>Bande conseillée : ${esc(e.resistance_bande_conseillee[state.profile.level] || 'selon ton confort')}. Ta résistance : ${esc(state.profile.bands[e.materiel.includes('mini_bande')?'mini_bande':'bande_longue'])}.</p>` : ''}${e.materiel.includes('halteres') ? `<p>Ton haltère : ${state.profile.dumbbell} kg.</p>` : ''}<h3>Plus facile</h3><p>${esc(e.regression)}</p><h3>Plus difficile</h3><p>${esc(e.progression)}</p>${e.alternative_sans_materiel ? `<h3>Alternative sans matériel</h3><p>${esc(e.alternative_sans_materiel)}</p>` : ''}</details><a class="button" href="https://www.youtube.com/results?search_query=${encodeURIComponent(e.recherche_video)}" target="_blank" rel="noopener noreferrer">Voir une vidéo</a><div class="dialog-actions">${btn('Essayer maintenant','try-exercise','primary',`data-id="${e.id}"`)}${btn('Ajouter à une routine','choose-routine','secondary',`data-id="${e.id}"`)}</div>`,
      "Fermer la fiche",
    );
  }
  async function keepAwake() {
    if (!session || session.paused || document.visibilityState !== "visible")
      return;
    try {
      if ("wakeLock" in navigator)
        wakeLock = await navigator.wakeLock.request("screen");
    } catch {
      /* Optional API is not guaranteed in local files. */
    }
  }
  function releaseWake() {
    try {
      wakeLock?.release()?.catch(() => {});
    } catch {}
    wakeLock = null;
  }
  function signal() {
    if (state.settings.vibration && navigator.vibrate)
      try {
        navigator.vibrate(120);
      } catch {}
    if (state.settings.sound && audio)
      try {
        const osc = audio.createOscillator(),
          gain = audio.createGain();
        osc.connect(gain);
        gain.connect(audio.destination);
        gain.gain.setValueAtTime(0.06, audio.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.18);
        osc.frequency.value = 660;
        osc.start();
        osc.stop(audio.currentTime + 0.2);
      } catch {}
  }
  function start(blocks, name) {
    if (!blocks.length) return toast("Aucun mouvement compatible.");
    if (modal.open) modal.close();
    finish = null;
    session = {
      id: uid(),
      name,
      blocks,
      timeline: C.timeline(blocks),
      index: 0,
      remaining: 10,
      paused: false,
      seconds: 0,
      last: performance.now(),
      active: {},
    };
    page = "home";
    if (state.settings.sound)
      try {
        audio =
          audio || new (window.AudioContext || window.webkitAudioContext)();
        audio.resume()?.catch(() => {});
      } catch {}
    keepAwake();
    clearInterval(sessionTimer);
    sessionTimer = setInterval(tick, 200);
    render(true);
  }
  function tick() {
    if (!session) return;
    let now = performance.now(),
      delta = (now - session.last) / 1000;
    session.last = now;
    if (session.paused || document.visibilityState !== "visible") return;
    session.seconds += delta;
    const item = session.timeline[session.index];
    if (item.kind === "effort")
      session.active[item.index] = (session.active[item.index] || 0) + delta;
    if (!item.repetitions) {
      session.remaining = Math.max(0, session.remaining - delta);
      const digits = $("#sessionDigits");
      if (digits) digits.textContent = clock(Math.ceil(session.remaining));
      if (session.remaining <= 0) nextStep(1);
    }
  }
  function nextStep(delta) {
    if (!session) return;
    const next = session.index + delta;
    if (next >= session.timeline.length) {
      finishSession();
      return;
    }
    figureChoices.clear();
    session.index = Math.max(0, next);
    session.remaining = session.timeline[session.index].seconds;
    session.last = performance.now();
    signal();
    render();
    $("#sessionTitle")?.focus();
  }
  function sessionView() {
    let item = session.timeline[session.index],
      b = session.blocks[item.index],
      upcoming = ['rest','transition','switch'].includes(item.kind) ? session.timeline.slice(session.index+1).find(x=>x.kind==='effort') : null,
      displayBlock = upcoming ? session.blocks[upcoming.index] : b,
      e = C.byId[displayBlock.exerciseId],
      kind = {
        prepare: "On se prépare",
        effort:
          item.side === "Ensemble"
            ? "À toi de jouer"
            : item.side === "Droite"
              ? "Côté droit" + (item.series > 1 ? " · on change de côté" : "")
              : "Côté gauche",
        rest: upcoming?.index === item.index ? `Série ${upcoming.series} sur ${b.series} après le repos` : "Ensuite",
        switch: "On change de côté",
        transition:
          item.index === session.blocks.length - 1
            ? "Mouvement terminé. Bien joué."
            : "Ensuite · Respire. Le suivant arrive.",
      }[item.kind],
      progress = Math.round((session.index / session.timeline.length) * 100);
    return `<section class="session-wrap" id="session"><header class="session-head">${btn(icon("close"), "quit-session", "ghost", 'aria-label="Quitter la séance"')}<span class="small muted">Exercice ${item.index + 1} sur ${session.blocks.length}</span><span class="pill">${phaseName(b.phase)}</span></header><div class="progress" role="progressbar" aria-label="Avancement de la séance" aria-valuenow="${progress}" aria-valuemin="0" aria-valuemax="100"><span style="width:${progress}%"></span></div><div class="session-title"><p class="eyebrow">${kind}${session.paused ? " · En pause" : ""}</p><h1 id="sessionTitle" tabindex="-1">${esc(e.nom)}</h1><p class="small muted">${item.kind === "effort" ? `Série ${item.series} sur ${b.series}${b.unilateral ? " · " + item.side : ""}` : doseLabel(b)}</p></div><p class="small muted">${e.materiel.includes("halteres") ? `Ton haltère : ${state.profile.dumbbell} kg · ` : ""}${e.materiel.some(m=>["mini_bande","bande_longue"].includes(m)) ? `Ta bande : ${esc(state.profile.bands[e.materiel.includes("mini_bande") ? "mini_bande" : "bande_longue"])}` : ""}</p><div class="session-art">${art(e.id, {mode:'seance',side:upcoming?.side||item.side,animate:item.kind==='effort',frame:item.kind==='effort'?undefined:0})}</div><p class="pose-note" style="text-align:center">Schéma indicatif. Lis les points clés avant de bouger.</p><div class="session-timer"><div class="digits" id="sessionDigits">${item.kind === "effort" && item.repetitions ? item.repetitions : clock(Math.ceil(session.remaining))}</div><p class="small muted">${item.kind === "effort" && item.repetitions ? "répétitions · à ton rythme, puis Suivant" : item.kind === "rest" ? "secondes de récupération" : ""}</p></div><div class="session-controls">${btn(icon("back"), "previous-step", "outline icon-only", `aria-label="Précédent"${session.index === 0 ? " disabled" : ""}`)}${btn(session.paused ? icon("play") + " Reprendre" : icon("pause") + " Pause", "pause", "secondary", `aria-label="${session.paused ? "Reprendre" : "Pause"}"`)}${btn("Suivant " + icon("arrow"), "next-step", "primary", 'aria-label="Suivant"')}</div><div class="session-bottom">${btn(icon("info") + " Comment faire", "detail", "ghost", `data-id="${e.id}" aria-label="Comment faire"`)}${btn(icon("volume"), "toggle-sound", "ghost", `aria-label="Son" aria-pressed="${state.settings.sound}"`)}</div>${b.alt ? `<p class="note">Sans ton matériel : ${esc(b.alt)}</p>` : ""}${e.ancrage_requis ? '<p class="note">Teste l’ancrage avant de commencer.</p>' : ""}<p class="health" style="text-align:center">Si une douleur apparaît ou augmente, arrête.</p></section>`;
  }
  function finishSession() {
    clearInterval(sessionTimer);
    releaseWake();
    const done = session.blocks.filter(
      (_, i) => (session.active[i] || 0) >= 5,
    );
    finish = {
      id: session.id,
      name: session.name,
      seconds: Math.round(session.seconds),
      date: dateKey(),
      exerciseIds: done.map((b) => b.exerciseId),
      complete: done.length >= Math.ceil(session.blocks.length / 2),
    };
    session = null;
    rating = null;
    render(true);
  }
  function finishView() {
    return `<section class="finish"><div class="finish-icon">${icon("check")}</div><p class="eyebrow">Un moment bien à toi</p><h1>Bien joué.</h1>${!finish.complete ? `<p class="note">Tu as passé plusieurs étapes. Cette séance est trop courte pour être comptée.</p>` : ""}<p class="muted">${esc(finish.name)}<br>${finish.exerciseIds.length} exercices parcourus · ${fmt(finish.seconds)} actives</p><div class="card" style="margin:28px 0"><h2>Comment tu te sens ?</h2><p class="small muted" style="margin-top:8px">Facultatif · 1 : Dur · 5 : Top</p><div class="rating">${[1, 2, 3, 4, 5].map((n) => btn(String(n), "rating", "", `data-value="${n}" aria-label="Ressenti ${n} sur 5" aria-pressed="${rating === n}"`)).join("")}</div><p class="small muted">On garde une trace seulement si tu l’enregistres.</p></div>${btn("Enregistrer ma séance", "save-session", "primary cta full")}${btn("Terminer sans enregistrer", "discard-finish", "ghost full", 'style="margin-top:12px"')}</section>`;
  }
  function download(content, name, type) {
    const blob = new Blob([content], { type }),
      url = URL.createObjectURL(blob),
      a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
  function portableHTML() {
    const doc = pristine.cloneNode(true);
    doc.querySelector("#routine-state").textContent = JSON.stringify({
      ...state,
      snapshotId: uid(),
    }).replace(/</g, "\\u003c");
    return "<!doctype html>\n" + doc.outerHTML;
  }
  function updateProposal() {
    proposal = C.generate(state.profile, options, state.history);
  }
  function editorDialog() {
    showDialog(
      editor.id ? "Modifier ma routine" : "Créer une routine",
      editorView(),
    );
  }
  async function handleAction(event) {
    const el = event.target.closest("[data-action]");
    if (!el || el.disabled) return;
    const action = el.dataset.action,
      id = el.dataset.id;
    switch (action) {
      case "figure-frame":
      case "figure-side": {
        const player=el.closest('.figure-player');if(!player)break;
        const key=player.dataset.mode+':'+player.dataset.figure,choice={...(figureChoices.get(key)||{})};
        if(action==='figure-side')choice.side=el.dataset.side;
        else {choice.frame=el.dataset.frame==='auto'?undefined:+el.dataset.frame;choice.animate=el.dataset.frame==='auto';}
        figureChoices.set(key,choice);
        const opts={mode:player.dataset.mode,side:player.dataset.side,animate:player.dataset.auto==='true',...choice};
        const host=player.parentElement;player.outerHTML=art(player.dataset.figure,opts);animate();
        host.querySelector(`[data-action="${action}"][${action==='figure-side'?'data-side':'data-frame'}="${action==='figure-side'?el.dataset.side:el.dataset.frame}"]`)?.focus({preventScroll:true});
        break;
      }

      case "clear-pain": options.pain = false; updateProposal(); render(); break;
      case "more-exercises": libraryLimit += 24; $("#libraryResults").innerHTML = libraryResults(); break;
      case "dismiss-backup": state.backupDismissed = Date.now(); save(); render(); break;
      case "try-exercise": {
        if (session) return toast('Termine ou quitte la séance avant d’en essayer une autre.');
        const b = C.block(C.byId[id], state.profile.level, 'principal');
        const gap = gaps([b]);
        if (gap.blocked.length) return toast('Il te manque : ' + gap.missing.join(', '));
        start([b], C.byId[id].nom); break;
      }
      case "choose-routine":
        if (session) return toast('Termine ou quitte la séance avant de créer une routine.');
        showDialog('Ajouter à une routine', `${state.routines.filter(r=>!r.exerciseIds.includes(id)).map(r=>btn(esc(r.name),'append-detail','secondary full',`data-id="${id}" data-routine="${esc(r.id)}"`)).join('')}${btn('Créer une routine','create-from-detail','primary full',`data-id="${id}"`)}`); break;
      case "append-detail": {
        const r = state.routines.find(r=>r.id===el.dataset.routine);
        if (!r || r.exerciseIds.length>=50) return toast('50 exercices maximum par routine.');
        if (!r.exerciseIds.includes(id)) r.exerciseIds.push(id);
        save(); modal.close(); toast('Exercice ajouté à la routine.'); break;
      }
      case "create-from-detail":
        editor={id:null,name:'Ma routine',exerciseIds:[id],query:''}; editorDialog(); break;
      case "nav":
        page = el.dataset.page;
        render(true);
        break;
      case "skip-onboard":
        state.onboarded = true;
        onboard = null;
        save();
        render(true);
        break;
      case "onboard-back":
        onboard = Math.max(0, onboard - 1);
        render(true);
        break;
      case "onboard-next":
        if (onboard < 2) {
          onboard++;
          render(true);
        } else {
          state.profile = structuredClone(draft);
          if (!state.profile.sports.length) state.profile.sports = ["general"];
          state.onboarded = true;
          onboard = null;
          options.equipment = state.profile.equipment.some((m) => m !== "tapis");
          save();
          updateProposal();
          render(true);
        }
        break;
      case "sport":
        draft.sports =
          id === "general"
            ? ["general"]
            : draft.sports.includes(id)
              ? draft.sports.filter((x) => x !== id)
              : [...draft.sports.filter((x) => x !== "general"), id];
        render();
        break;
      case "equipment":
        draft.equipment = draft.equipment.includes(id)
          ? draft.equipment.filter((x) => x !== id)
          : [...draft.equipment, id];
        render();
        break;
      case "level":
        draft.level = id;
        render();
        break;
      case "edit-profile":
        draft = structuredClone(state.profile);
        onboard = 0;
        render(true);
        break;
      case "focus":
        if (options.focus.includes(id))
          options.focus = options.focus.filter((x) => x !== id);
        else if (options.focus.length < 3) options.focus.push(id);
        else return toast("Trois focus maximum. Garde une routine simple.");
        updateProposal();
        render();
        break;
      case "duration":
        options.minutes = +el.dataset.value;
        updateProposal();
        render();
        break;
      case "regenerate":
        options.seed++;
        updateProposal();
        render();
        toast("Une autre proposition, au même rythme.");
        break;
      case "start":
        start(proposal.blocks, "Ma routine du jour");
        break;
      case "detail":
        if (session && !session.paused) {
          session.paused = true;
          session.last = performance.now();
          releaseWake();
          render();
        }
        detail(id);
        break;
      case "favorite":
        if (state.favorites.includes(id))
          state.favorites = state.favorites.filter((x) => x !== id);
        else state.favorites.push(id);
        save();
        detail(id);
        break;
      case "close":
        modal.close();
        animate();
        break;
      case "filter-favorites":
        filters.favorites = !filters.favorites;
        render();
        break;
      case "clear-filters":
        filters = {
          query: "",
          zone: "",
          type: "",
          sport: "",
          equipment: "",
          level: "",
          favorites: false,
        };
        render();
        break;
      case "ready-detail":
        showReady(id);
        break;
      case "start-ready": {
        const r = RULES.routines.find((r) => r.id === id);
        if (r) {
          const blocks = readyBlocks(r);
          if (!gaps(blocks).blocked.length) start(blocks, r.nom);
        }
        break;
      }
      case "create-routine":
        editor = { id: null, name: "Ma routine", exerciseIds: [], query: "" };
        editorDialog();
        break;
      case "edit-routine":
        editor = {
          ...structuredClone(state.routines.find((r) => r.id === id)),
          query: "",
        };
        editorDialog();
        break;
      case "add-exercise":
        if (editor.exerciseIds.length >= 50)
          return toast("50 exercices maximum par routine.");
        if (!editor.exerciseIds.includes(id)) editor.exerciseIds.push(id);
        editorDialog();
        modal.querySelector('[data-field="editorSearch"]')?.focus();
        break;
      case "remove-exercise":
        editor.exerciseIds.splice(+el.dataset.index, 1);
        editorDialog();
        modal.querySelector('[data-field="routineName"]')?.focus();
        break;
      case "move-exercise": {
        const i = +el.dataset.index,
          j = i + +el.dataset.direction;
        if (j >= 0 && j < editor.exerciseIds.length)
          [editor.exerciseIds[i], editor.exerciseIds[j]] = [
            editor.exerciseIds[j],
            editor.exerciseIds[i],
          ];
        editorDialog();
        (
          modal.querySelector(
            `[data-action="move-exercise"][data-index="${j}"][data-direction="${el.dataset.direction}"]:not([disabled])`,
          ) || modal.querySelector('[data-field="routineName"]')
        )?.focus();
        break;
      }
      case "delete-routine":
        if (!editor.confirmDelete) {
          editor.confirmDelete = true;
          editorDialog();
          break;
        }
        state.routines = state.routines.filter((x) => x.id !== editor.id);
        save();
        modal.close();
        render();
        toast("Routine supprimée.");
        break;
      case "save-routine":
        if (!editor.name.trim() || !editor.exerciseIds.length)
          return toast("Ajoute un nom et au moins un exercice.");
        if (!editor.id && state.routines.length >= 200)
          return toast("200 routines maximum.");
        {
          let r = {
              id: editor.id || uid(),
              name: editor.name.trim().slice(0, 80),
              exerciseIds: [...editor.exerciseIds],
            },
            index = state.routines.findIndex((x) => x.id === r.id);
          if (index >= 0) state.routines[index] = r;
          else state.routines.push(r);
          save();
          modal.close();
          render();
          toast("Routine enregistrée.");
        }
        break;
      case "start-personal": {
        let r = state.routines.find((r) => r.id === id);
        if (!r) return;
        let es = r.exerciseIds.map((id) => C.byId[id]);
        const pb = es.map((e, i) =>
          C.block(
            e,
            state.profile.level,
            i === 0 && e.phases.includes("activation")
              ? "activation"
              : i === es.length - 1 && e.phases.includes("retour_calme")
                ? "retour_calme"
                : "principal",
          ),
        );
        const pg = gaps(pb);
        if (pg.blocked.length)
          return showDialog(
            "Il manque du matériel",
            `${gapNotes(pg)}<p>Modifie la routine ou ton profil avant de commencer.</p>${btn("Fermer", "close", "primary full", 'style="margin-top:20px"')}`,
          );
        start(pb, r.name);
        break;
      }
      case "month":
        month = new Date(
          month.getFullYear(),
          month.getMonth() + +el.dataset.delta,
          1,
        );
        render();
        break;
      case "day":
        selectedDay = el.dataset.date;
        render();
        break;
      case "pause":
        session.paused = !session.paused;
        session.last = performance.now();
        if (session.paused) releaseWake();
        else keepAwake();
        render();
        break;
      case "previous-step":
        nextStep(-1);
        break;
      case "next-step":
        nextStep(1);
        break;
      case "toggle-sound":
        state.settings.sound = !state.settings.sound;
        save();
        if (state.settings.sound)
          try {
            audio =
              audio || new (window.AudioContext || window.webkitAudioContext)();
            audio.resume()?.catch(() => {});
          } catch {}
        render();
        break;
      case "quit-session":
        session.paused = true;
        releaseWake();
        render();
        showDialog(
          "On s’arrête ici ?",
          `<p>Cette séance n’est pas terminée. Elle ne sera pas ajoutée à ton historique.</p><div class="stack" style="margin-top:20px">${btn("Revenir à la séance", "resume-dialog", "primary")}${btn("Arrêter sans enregistrer", "stop-session", "outline")}</div>`,
        );
        break;
      case "resume-dialog":
        modal.close();
        session.paused = false;
        session.last = performance.now();
        keepAwake();
        render();
        break;
      case "stop-session":
        clearInterval(sessionTimer);
        session = null;
        releaseWake();
        modal.close();
        render(true);
        break;
      case "rating":
        rating = rating === +el.dataset.value ? null : +el.dataset.value;
        render();
        break;
      case "save-session":
        if (!finish.complete) {
          finish = null;
          page = "home";
          render(true);
          toast("Séance trop courte pour être comptée.");
          break;
        }
        if (!state.history.some((h) => h.id === finish.id))
          state.history.push({ ...finish, rating });
        save();
        finish = null;
        page = "history";
        selectedDay = dateKey();
        month = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
        render(true);
        toast("Séance enregistrée.");
        break;
      case "discard-finish":
        finish = null;
        page = "home";
        render(true);
        break;
      case "export":
        state.lastBackup = Date.now(); save();
        download(
          JSON.stringify(state, null, 2),
          "routine-donnees-" + dateKey() + ".json",
          "application/json",
        );
        render(); toast("Sauvegarde téléchargée. Cherche « routine-donnees » dans tes Téléchargements.");
        break;
      case "copy":
        download(
          portableHTML(),
          "Routine-avec-mes-donnees.html",
          "text/html;charset=utf-8",
        );
        toast("Copie téléchargée : Routine-avec-mes-donnees.html");
        break;
      case "recovery":
        if (recovery)
          download(recovery, "routine-donnees-a-recuperer.txt", "text/plain");
        break;
    }
  }
  async function change(event) {
    const e = event.target,
      key = e.dataset.field;
    if (!key) return;
    if (key === "search") {
      libraryLimit = 24; filters.query = e.value;
      $("#libraryResults").innerHTML = libraryResults();
      return;
    }
    if (key === "editorSearch") {
      editor.query = e.value;
      $("#editorSearchResults").innerHTML = editorResults();
      return;
    }
    if (key === "routineName") {
      editor.name = e.value;
      return;
    }
    if (key === "dumbbell") {
      draft.dumbbell = Math.max(0.5, Math.min(100, +e.value || 2));
      return;
    }
    if (key.startsWith("band:")) {
      draft.bands[key.slice(5)] = e.value;
      return;
    }
    if (key.startsWith("filter:")) {
      libraryLimit = 24; filters[key.slice(7)] = e.value;
      $("#libraryResults").innerHTML = libraryResults();
      return;
    }
    if (key.startsWith("setting:")) {
      state.settings[key.slice(8)] =
        e.type === "checkbox" ? e.checked : e.value;
      save();
      applySettings();
      return;
    }
    if (key === "intention") {
      options.intention = e.value;
      updateProposal();
      render();
      return;
    }
    if (key === "useEquipment" || key === "pain") {
      options[key === "pain" ? "pain" : "equipment"] = e.checked;
      updateProposal();
      render();
      return;
    }
    if (key === "import") {
      let file = e.files[0];
      if (!file) return;
      if (file.size > 5000000) {
        toast("Ce fichier est trop gros pour une sauvegarde Routine (maximum 5 Mo).");
        e.value = "";
        return;
      }
      try {
        let raw = JSON.parse(await file.text());
        if (!raw.version) throw Error("Ce n’est pas un export Routine.");
        let incoming = C.sanitize(raw);
        state = C.merge(state, incoming);
        save();
        updateProposal();
        render();
        toast("Données importées et fusionnées.");
      } catch (err) {
        toast(err instanceof SyntaxError ? "Import refusé. Ce fichier est abîmé. Choisis la sauvegarde routine-donnees téléchargée plus tôt." : "Import refusé. Ce n’est pas une sauvegarde Routine.");
      }
      e.value = "";
    }
  }
  window.addEventListener("storage", (e) => {
    if (e.key !== KEY || !e.newValue) return;
    try {
      state = C.merge(state, C.sanitize(JSON.parse(e.newValue), true));
      if (!session && !finish && !modal.open && onboard === null) render();
    } catch {}
  });
  document.addEventListener("click", (event) => {
    handleAction(event).catch((err) => {
      console.error(err);
      toast("Cette action n’a pas abouti. Réessaie ou sauvegarde tes données avant de rouvrir le fichier.");
    });
  });
  document.addEventListener("input", (event) => {
    if (
      ["search", "editorSearch", "routineName"].includes(
        event.target.dataset.field,
      )
    )
      change(event);
  });
  document.addEventListener("change", (event) => {
    if (
      !["search", "editorSearch", "routineName"].includes(
        event.target.dataset.field,
      )
    )
      change(event);
  });
  modal.addEventListener("close", () => animate());
  document.addEventListener("visibilitychange", () => {
    if (session) {
      if (document.hidden) {
        session.paused = true;
        releaseWake();
        render();
      } else {
        session.last = performance.now();
        render();
      }
    } else animate();
  });
  matchMedia("(prefers-reduced-motion: reduce)").addEventListener?.(
    "change",
    refreshFigures,
  );
  $("#todayLabel").textContent = new Date().toLocaleDateString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  // Interface en lecture utilisée par les tests de non-régression.
  window.RoutineApp = {
    get state() {
      return structuredClone(state);
    },
    core: C,
    data: DATA,
    rules: RULES,
    get proposal() {
      return structuredClone(proposal);
    },
    portableHTML,
  };
  applySettings();
  storageNotice();
  render();
})();
