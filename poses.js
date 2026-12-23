"use strict";
// Original articulated SVG geometry. Angles are schematic, not clinical measurements.
const families = {};
const poseGroups = {
  ankle:
    "cercles-chevilles genou-au-mur extension-gros-orteil montees-pointes-jambe-tendue montees-pointes-genou-flechi excentrique-talon-marche releves-pointes-dos-au-mur marche-talons-pointes balle-sous-le-pied",
  legCircle:
    "cercles-hanche-debout balancier-jambe-avant-arriere balancier-lateral-jambe montee-genou-elastique etoile-equilibre montees-genoux-a-skip",
  ninety: "90-90-hanches",
  lungeRotate: "fente-grimpeur-rotation",
  cat: "chat-vache",
  quadRotate: "rotation-thoracique-quatre-pattes enfiler-aiguille",
  openBook: "livre-ouvert",
  armCircle: "cercles-epaule moulinets-de-bras",
  overhead: "passage-epaules-baton position-streamline-mur",
  wallSlide: "glissements-au-mur",
  neck: "rentrer-le-menton mobilite-cervicale-lente etirement-trapeze-cou etirement-releveur-omoplate isometrie-cou-main",
  squat: "squat-profond-tenu squat-poids-du-corps squat-goblet squat-to-stand",
  inchworm: "chenille",
  wipers: "essuie-glace-couche",
  kneelLunge: "etirement-flechisseurs-hanche couch-stretch",
  legRaise: "ischios-avec-sangle jambes-au-mur",
  figure4: "figure-4-fessier",
  calfStretch: "mollet-jambe-tendue soleaire-genou-flechi",
  chest: "pectoraux-encadrement-porte",
  child: "grand-dorsal-a-genoux posture-de-l-enfant",
  crossArm: "arriere-epaule-bras-croise",
  frog: "adducteurs-grenouille",
  kneelFoot: "voute-plantaire-orteils-releves etirement-tibial-anterieur",
  cobra: "extension-lombaire-couche",
  toes: "pied-court yoga-des-orteils",
  bridge:
    "pont-fessier hip-thrust pont-fessier-mini-bande pont-fessier-swiss-ball",
  bridgeSingle: "pont-fessier-une-jambe pont-fessier-marche",
  clamshell: "coquillage",
  sideRaise: "abduction-allonge-cote",
  sideStep: "marche-laterale-elastique marche-du-monstre",
  lunge: "squat-bulgare fente-arriere descente-de-marche-controlee",
  hingeSingle: "souleve-de-terre-une-jambe",
  nordic: "nordic-hamstring-assiste",
  wallSit: "chaise-contre-mur",
  sidePlank: "copenhague-genou planche-laterale",
  external: "rotation-externe-epaule-coude-au-corps rotation-externe-90",
  ytw: "y-t-w-couche",
  row: "face-pull-elastique rowing-elastique retraction-scapulaire",
  scapular: "pompe-scapulaire",
  superman: "superman-alterne battements-jambes-ventre",
  neckFloor: "flechisseurs-profonds-cou curl-up-mcgill",
  pulldown: "tirage-bras-tendus-elastique",
  plank: "planche-ventrale planche-swiss-ball",
  deadbug: "dead-bug",
  birdDog: "bird-dog",
  pallof: "pallof-press",
  hollow: "position-creuse",
  shoulderTap: "planche-touche-epaule",
  suitcase: "marche-de-la-valise",
  balance: "equilibre-une-jambe equilibre-coussin equilibre-yeux-fermes",
  jump: "sauts-cheville-pogo saut-une-jambe-stabilise squat-saute corde-a-sauter saut-sur-step",
  rollLeg: "rouleau-mollets rouleau-ischios",
  rollQuad: "rouleau-quadriceps",
  rollGlute: "rouleau-fessiers",
  rollBack: "rouleau-haut-du-dos",
  ballChest: "balle-pectoral-arriere-epaule",
  rollSide: "rouleau-grand-dorsal",
  bandApart: "ecartement-bande-devant",
  hinge: "charniere-hanche-bande souleve-de-terre-roumain swing-kettlebell",
  massage: "pistolet-de-massage",
  footBand:
    "rotation-pied-interieur-bande rotation-pied-exterieur-bande alphabet-cheville",
  lateralLunge: "fente-laterale",
  pushup: "pompes",
  rowBent: "rowing-haltere-un-bras",
  quadAbduct: "abduction-quatre-pattes",
  quadStretch: "etirement-quadriceps-debout",
  hamStretch: "etirement-ischios-debout",
  triceps: "etirement-triceps",
  seatedRotate: "rotation-tronc-assis",
  thoracic: "extension-thoracique-chaise",
  climber: "mountain-climbers",
  skater: "sauts-lateraux-patineur",
  woodchop: "buchero-bande",
  ballCurl: "curl-ischios-swiss-ball",
  hang: "suspension-barre",
  pullup: "tractions-assistees-bande",
  suspensionRow: "rowing-suspension",
  breath: "respiration-diaphragmatique",
  dog: "chien-tete-en-bas",
  jacks: "jumping-jacks",
};
for (const [family, list] of Object.entries(poseGroups))
  for (const id of list.split(" ")) families[id] = family;
// Accessoires dictés par les données (materiel / materiel_optionnel) :
// tracés dans le repère projeté, avec le corps.
// Indices de pts : 5/7 = mains G/D, 9/13 = chevilles G/D.
function buildProps(exercise, family, pts) {
  const req = exercise.materiel || [];
  const opt = exercise.materiel_optionnel || [];
  const out = [];
  const seg = (i, j) =>
    Math.hypot(pts[j][0] - pts[i][0], pts[j][1] - pts[i][1]);
  // Kettlebell : tenue à deux mains (goblet, swing, valise, fente latérale).
  if (
    req.includes("kettlebell") ||
    (opt.includes("kettlebell") &&
      ["suitcase", "lateralLunge"].includes(family))
  )
    out.push({
      type: "kettlebell",
      x: (pts[5][0] + pts[7][0]) / 2,
      y: (pts[5][1] + pts[7][1]) / 2,
    });
  // Ballon (Swiss ball) : sous les appuis (chevilles), posé au sol.
  if (req.includes("swiss_ball"))
    out.push({
      type: "ballon",
      x:
        family === "plank"
          ? (pts[4][0] + pts[6][0]) / 2
          : (pts[9][0] + pts[13][0]) / 2,
      y:
        family === "plank"
          ? (pts[4][1] + pts[6][1]) / 2 + 18
          : (pts[9][1] + pts[13][1]) / 2 + 18,
      r: 16,
    });
  // Bande élastique : entre les mains (tirages) ou entre les chevilles
  // (déplacements latéraux) ; jamais tracée si les appuis sont confondus.
  if (req.includes("bande_longue") && seg(5, 7) >= 8)
    out.push({
      type: "bande",
      x1: pts[5][0],
      y1: pts[5][1],
      x2: pts[7][0],
      y2: pts[7][1],
    });
  if (req.includes("mini_bande") && seg(9, 13) >= 8)
    out.push({
      type: "bande",
      x1: pts[9][0],
      y1: pts[9][1],
      x2: pts[13][0],
      y2: pts[13][1],
    });
  if (req.includes("halteres"))
    for (const i of family === "rowBent" || family === "suitcase"
      ? [5]
      : [5, 7])
      out.push({ type: "haltere", x: pts[i][0], y: pts[i][1] });
  if (req.includes("bande_longue") && !out.some((p) => p.type === "bande"))
    out.push({
      type: "bande",
      x1: Math.max(12, pts[5][0] - 60),
      y1: pts[5][1],
      x2: pts[5][0],
      y2: pts[5][1],
    });
  if (req.includes("mini_bande") && !out.some((p) => p.type === "bande"))
    out.push({
      type: "bande",
      x1: pts[8][0] - 9,
      y1: pts[8][1],
      x2: pts[12][0] + 9,
      y2: pts[12][1],
    });
  if (exercise.id === "equilibre-coussin")
    out.push({ type: "coussin", x: pts[10][0], y: 268 });
  if (req.includes("step") || exercise.id === "excentrique-talon-marche")
    out.push({ type: "step", x: pts[10][0] - 28, y: 270 });
  if (req.includes("baton"))
    out.push({
      type: "baton",
      x1: pts[5][0] - 18,
      y1: pts[5][1],
      x2: pts[7][0] + 18,
      y2: pts[7][1],
    });
  if (req.includes("rouleau")) {
    const ids =
      family === "rollLeg"
        ? exercise.id === "rouleau-mollets"
          ? [9, 13]
          : [8, 12]
        : family === "rollBack"
          ? [2, 2]
          : [3, 3];
    out.push({
      type: "rouleau",
      x: (pts[ids[0]][0] + pts[ids[1]][0]) / 2,
      y: 263,
    });
  }
  if (exercise.id === "balle-sous-le-pied")
    out.push({ type: "ballon", x: pts[10][0], y: 266, r: 8 });
  if (exercise.id === "equilibre-yeux-fermes")
    out.push({ type: "yeux-fermes", x: pts[0][0], y: pts[0][1] });
  return out;
}

// Appuis contraints (retour UX) : repère commun aux trois poses, sans
// recentrage par frame. Le trait de 14 touche le sol y=275 depuis y=268.
// Les supports restent immobiles et les accessoires suivent leur contact.
// Multi-contact poses are solved from fixed support contours, not translated
// after drawing. The same solver is used between keyframes to preserve lengths.
const MULTI_CONTACT_IDS = new Set(['pont-fessier','planche-laterale','pont-fessier-swiss-ball','curl-ischios-swiss-ball','planche-swiss-ball']);
function multiContactPose(exercise, t) {
  const id=exercise.id, ball=id.includes('swiss-ball');
  const mat=[...(exercise.materiel||[]),...(exercise.materiel_optionnel||[])].includes('tapis');
  const floor=mat?268:275;
  const along=(p,q,n)=>{const d=Math.hypot(q[0]-p[0],q[1]-p[1]);return [p[0]+(q[0]-p[0])*n/d,p[1]+(q[1]-p[1])*n/d];};
  const knee=(h,a)=>{
    const dx=a[0]-h[0],dy=a[1]-h[1],d=Math.hypot(dx,dy);
    const l=(46*46-45*45+d*d)/(2*d),v=Math.sqrt(Math.max(0,46*46-l*l));
    return [h[0]+dx*l/d+dy*v/d,h[1]+dy*l/d-dx*v/d];
  };
  let head,neck,shoulder,hip,arms,legs,ballX;
  if(id==='planche-laterale'||id==='planche-swiss-ball') {
    const lateral=id==='planche-laterale',ey=lateral?floor-4.4*1.1:219-4.4;
    const elbow=[lateral?65:80,ey],hand=[elbow[0]+31,ey];
    const sy=lateral?ey-33:ey-30;
    shoulder=[elbow[0]+Math.sqrt(34*34-(ey-sy)**2),sy];
    const ay=floor-4.9,dy=ay-sy;
    const ankle=[shoulder[0]+Math.sqrt(149*149-dy*dy),ay];
    hip=along(shoulder,ankle,58);
    const kn=along(hip,ankle,46);
    legs=[0,1].map(()=>[kn,ankle,[ankle[0]+15,ay],[ankle[0]+22,ay]]);
    neck=along(shoulder,hip,-12);head=along(neck,hip,-16);
    arms=[[elbow,hand],lateral?[[shoulder[0],sy-34],[shoulder[0],sy-65]]:[elbow,hand]];
    if(ball)ballX=(elbow[0]+hand[0])/2;
  } else {
    shoulder=[65,floor-10.5];neck=[53,shoulder[1]];
    head=[53-Math.sqrt(16*16-.5*.5),floor-11];
    const curl=id==='curl-ischios-swiss-ball';
    const hy=curl?floor-43:floor-11.2-33*t;
    hip=[65+Math.sqrt(58*58-(hy-shoulder[1])**2),hy];
    ballX=curl?195-27*t:190;
    const ankle=[ball?ballX:177,ball?219-4.9:floor-4.9],kn=knee(hip,ankle);
    legs=[0,1].map(()=>[kn,ankle,[ankle[0]+15,ankle[1]],[ankle[0]+22,ankle[1]]]);
    const ey=floor-4.4,el=[65+Math.sqrt(34*34-(ey-shoulder[1])**2),ey];
    arms=[0,1].map(()=>[el,[el[0]+31,ey]]);
  }
  const points=[head,neck,shoulder,hip,...arms.flat(),...legs.flat(),along(hip,shoulder,28)];
  const props=[];
  if(mat)props.push({type:'tapis',x1:ball&&id==='planche-swiss-ball'?145:12,y1:268,x2:ball&&id!=='planche-swiss-ball'?145:310,y2:275});
  if(ball)props.push({type:'ballon',x:ballX,y:247,r:28});
  const i=t<.5?0:1,position=exercise.pose.positions[Math.min(i,exercise.pose.positions.length-1)];
  return {points,props,anchors:null,eyes:'open',groundY:275,label:position.nom,description:position.description,multiContact:{exercise,t}};
}
function interpolateContactFrame(a,b,t) {
  const m=a.multiContact;if(!m||!b.multiContact)return null;
  const f=multiContactPose(m.exercise,m.t+(b.multiContact.t-m.t)*t),{s,cx}=a.scene;
  const point=([x,y])=>[200+(x-cx)*s,256+(y-275)*s];
  f.points=f.points.map(point);
  f.props=f.props.map(p=>{const out={...p};for(const key of ['x','x1','x2'])if(Number.isFinite(p[key]))out[key]=point([p[key],275])[0];for(const key of ['y','y1','y2'])if(Number.isFinite(p[key]))out[key]=point([cx,p[key]])[1];if(p.r)out.r=p.r*s;return out;});
  f.scene=a.scene;return f;
}
function contactFrames(exercise) {
  const id = exercise.id;
  if(MULTI_CONTACT_IDS.has(id))return [0,1].map(t=>multiContactPose(exercise,t));
  const supported = [
    "nordic-hamstring-assiste",
    "rouleau-fessiers",
    "rouleau-quadriceps",
    "rouleau-haut-du-dos",
    "rouleau-grand-dorsal",
    "couch-stretch",
    "squat-bulgare",
    "mountain-climbers",
    "rowing-haltere-un-bras",
  ];
  if (!supported.includes(id)) return null;
  const mix = (p, q, t) => p.map((v, k) => v + (q[k] - v) * t);
  const frame = (m, i, label) => {
    const { head, neck, shoulder: s, hip: h, arms, legs, props = [] } = m;
    return {
      points: [
        head,
        neck,
        s,
        h,
        ...arms.flat(),
        ...legs.flat(),
        mix(s, h, 0.55),
      ],
      anchors: null,
      eyes: "open",
      groundY: 275,
      props,
      label:
        label ||
        exercise.pose.positions[Math.min(i, exercise.pose.positions.length - 1)]
          .nom,
      description:
        exercise.pose.positions[Math.min(i, exercise.pose.positions.length - 1)]
          .description,
    };
  };
  if (id === "nordic-hamstring-assiste") {
    return [0, 35, 60].map((deg, i) => {
      const a = (deg * Math.PI) / 180,
        k = [215, 268];
      const up = (p, n) => [p[0] - Math.sin(a) * n, p[1] - Math.cos(a) * n];
      const h = up(k, 48),
        s = up(h, 60),
        n = up(s, 12),
        head = up(n, 18);
      return frame(
        {
          head,
          neck: n,
          shoulder: s,
          hip: h,
          arms:
            i === 2
              ? [
                  [
                    [s[0] - 24, 232],
                    [s[0] - 37, 268],
                  ],
                  [
                    [s[0] - 10, 232],
                    [s[0] - 22, 268],
                  ],
                ]
              : [
                  [
                    [s[0] - 25, s[1] + 13],
                    [s[0] - 38, s[1] + 35],
                  ],
                  [
                    [s[0] - 12, s[1] + 16],
                    [s[0] - 25, s[1] + 38],
                  ],
                ],
          legs: [
            [k, [270, 268], [284, 263], [290, 261]],
            [k, [270, 268], [284, 263], [290, 261]],
          ],
          props: [
            { type: "cale-chevilles", x: 275, y: 258 },
            { type: "tapis", x1: 195, y1: 274, x2: 237, y2: 280 },
          ],
        },
        i,
        ["À genoux", "Bascule contrôlée", "Réception avec les mains"][i],
      );
    });
  }
  if (id.startsWith("rouleau-")) {
    return [0, 6, 0].map((dx, i) => {
      let m, contact;
      if (id === "rouleau-fessiers") {
        m = {
          head: [128 + dx, 166],
          neck: [132 + dx, 183],
          shoulder: [135 + dx, 197],
          hip: [155 + dx, 254],
          arms: [
            [
              [109 + dx, 229],
              [93 + dx, 268],
            ],
            [
              [121 + dx, 230],
              [110 + dx, 268],
            ],
          ],
          legs: [
            [
              [188 + dx, 217],
              [208 + dx, 236],
              [221 + dx, 232],
              [227 + dx, 229],
            ],
            [
              [208 + dx, 236],
              [239 + dx, 268],
              [253 + dx, 268],
              [260 + dx, 268],
            ],
          ],
        };
        contact = 155 + dx;
      } else if (id === "rouleau-quadriceps") {
        m = {
          head: [48 + dx, 218],
          neck: [66 + dx, 225],
          shoulder: [81 + dx, 232],
          hip: [164 + dx, 254],
          arms: [
            [
              [78 + dx, 268],
              [42 + dx, 268],
            ],
            [
              [92 + dx, 268],
              [58 + dx, 268],
            ],
          ],
          legs: [
            [
              [220 + dx, 254],
              [267 + dx, 253],
              [282 + dx, 258],
              [289 + dx, 258],
            ],
            [
              [218 + dx, 254],
              [263 + dx, 253],
              [278 + dx, 258],
              [285 + dx, 258],
            ],
          ],
        };
        contact = 196 + dx;
      } else if (id === "rouleau-haut-du-dos") {
        m = {
          head: [73 + dx, 242],
          neck: [91 + dx, 250],
          shoulder: [106 + dx, 254],
          hip: [180 + dx, 254],
          arms: [
            [
              [118 + dx, 224],
              [88 + dx, 225],
            ],
            [
              [128 + dx, 230],
              [94 + dx, 233],
            ],
          ],
          legs: [
            [
              [215 + dx, 213],
              [241 + dx, 268],
              [257 + dx, 268],
              [264 + dx, 268],
            ],
            [
              [222 + dx, 219],
              [250 + dx, 268],
              [266 + dx, 268],
              [273 + dx, 268],
            ],
          ],
        };
        contact = 123 + dx;
      } else {
        m = {
          head: [73 + dx, 242],
          neck: [91 + dx, 250],
          shoulder: [106 + dx, 254],
          hip: [180 + dx, 254],
          arms: [
            [
              [66 + dx, 254],
              [30 + dx, 254],
            ],
            [
              [115 + dx, 235],
              [139 + dx, 268],
            ],
          ],
          legs: [
            [
              [222 + dx, 254],
              [268 + dx, 254],
              [283 + dx, 259],
              [289 + dx, 259],
            ],
            [
              [210 + dx, 228],
              [244 + dx, 268],
              [260 + dx, 268],
              [267 + dx, 268],
            ],
          ],
        };
        contact = 126 + dx;
      }
      m.props = [{ type: "rouleau", x: contact, y: 269 }];
      return frame(m, i, ["Installation", "Rouler doucement", "Retour"][i]);
    });
  }
  if (id === "couch-stretch") {
    return [0, -5, 0].map((dx, i) =>
      frame(
        {
          head: [198 + dx, 116],
          neck: [201 + dx, 133],
          shoulder: [204 + dx, 147],
          hip: [211 + dx, 212],
          arms: [
            [
              [177 + dx, 176],
              [163, 213],
            ],
            [
              [207 + dx, 182],
              [209 + dx, 210],
            ],
          ],
          legs: [
            [
              [153, 222],
              [151, 268],
              [137, 268],
              [130, 268],
            ],
            [
              [235, 268],
              [272, 218],
              [279, 205],
              [279, 198],
            ],
          ],
          props: [{ type: "mur", x: 286, y: 120, y2: 275 }],
        },
        i,
      ),
    );
  }
  if (id === "squat-bulgare") {
    return [0, 1, 0].map((t, i) =>
      frame(
        {
          head: mix([145, 78], [145, 110], t),
          neck: mix([150, 96], [150, 128], t),
          shoulder: mix([153, 111], [153, 143], t),
          hip: mix([162, 173], [157, 205], t),
          arms: [
            [mix([134, 144], [134, 176], t), mix([131, 174], [131, 206], t)],
            [mix([174, 146], [174, 178], t), mix([181, 176], [181, 208], t)],
          ],
          legs: [
            [mix([125, 218], [107, 230], t), [112, 268], [97, 268], [90, 268]],
            [
              mix([203, 211], [209, 247], t),
              [239, 216],
              [250, 220],
              [258, 220],
            ],
          ],
          props: [{ type: "banc", x: 232, y: 227, w: 52, y2: 275 }],
        },
        i,
      ),
    );
  }
  if (id === "mountain-climbers") {
    const straight = [
      [229, 241],
      [274, 264],
      [287, 268],
      [294, 268],
    ];
    const bent = [
      [133, 241],
      [184, 247],
      [193, 252],
      [199, 252],
    ];
    return [0, 1, 2].map((n, i) =>
      frame(
        {
          head: [62, 171],
          neck: [77, 184],
          shoulder: [90, 193],
          hip: [183, 214],
          arms: [
            [
              [88, 232],
              [82, 268],
            ],
            [
              [100, 232],
              [98, 268],
            ],
          ],
          legs: [n === 1 ? bent : straight, n === 2 ? bent : straight],
          props: [{ type: "tapis", x1: 58, y1: 274, x2: 313, y2: 280 }],
        },
        i,
        [
          "Appui mains",
          "Genou gauche vers la poitrine",
          "Genou droit vers la poitrine",
        ][i],
      ),
    );
  }
  // Rowing : côté arrière en appui sur banc. Le côté avant porte l'haltère.
  return [0, 1, 0].map((t, i) => {
    const hand = mix([128, 230], [169, 178], t);
    return frame(
      {
        head: [103, 132],
        neck: [119, 145],
        shoulder: [133, 155],
        hip: [204, 169],
        arms: [
          [mix([130, 194], [182, 148], t), hand],
          [
            [113, 184],
            [107, 213],
          ],
        ],
        legs: [
          [
            [231, 218],
            [233, 268],
            [250, 268],
            [257, 268],
          ],
          [
            [207, 213],
            [251, 212],
            [266, 213],
            [273, 213],
          ],
        ],
        props: [
          { type: "banc", x: 91, y: 220, w: 189, y2: 275 },
          { type: "haltere", x: hand[0], y: hand[1] },
        ],
      },
      i,
    );
  });
}

function rawPoseFrames(exercise) {
  const contacts = contactFrames(exercise);
  if (contacts) return contacts;
  const family = families[exercise.id];
  if (!family) throw Error("Pose non couverte : " + exercise.id);
  const standing = {
    hip: [155, 152],
    torso: 180,
    thigh: [-6, 6],
    shin: [0, 0],
    arm: [-12, 12],
    fore: [-5, 5],
    foot: exercise.pose.vue === "face" ? [-60,60] : [-85,-85],
    head: 0,
  };
  const seated = {
    hip: [128, 182],
    torso: 180,
    thigh: [90, 82],
    shin: [5, 5],
    arm: [12, -12],
    fore: [30, -30],
  };
  const floor = {
    hip: [170, 233],
    torso: -90,
    thigh: [90, 90],
    shin: [90, 90],
    arm: [-90, -80],
    fore: [-90, -80],
    foot: [0, 0],
  };
  const quad = {
    hip: [205, 177],
    torso: -90,
    thigh: [-15, -10],
    shin: [90, 90],
    arm: [0, 5],
    fore: [0, 0],
  };
  const plank = {
    hip: [193, 209],
    torso: -102,
    thigh: [100, 100],
    shin: [100, 100],
    arm: [-5, 5],
    fore: [20, 20],
  };
  const side = {
    ...floor,
    hip: [166, 232],
    torso: -90,
    arm: [0, -95],
    fore: [-90, -90],
  };
  // Spec B1 (revue UX) : les données décrivent la vue réelle du mouvement
  // (coach/exercices.json → pose.vue). Un exercice « face » debout, suspendu
  // ou accroupi est dessiné de face : appuis évasés, épaules ±20°, hanches
  // ±12°, au lieu de la stance de profil. Les familles qui redéfinissent
  // explicitement bras ou cuisses conservent leur geste propre.
  if (
    exercise.pose &&
    exercise.pose.vue === "face" &&
    ["debout", "suspendu", "accroupi"].includes(exercise.pose.posture_base)
  ) {
    standing.arm = [-20, 20];
    standing.thigh = [-12, 12];
  }
  let a = {},
    b = {},
    c = null;
  switch (family) {
    case "ankle":
      a = standing;
      b = { foot: [-115, 65] };
      if (/genou-au-mur/.test(exercise.id)) {
        b = {
          hip: [150, 167],
          thigh: [-35, 40],
          shin: [30, -10],
          arm: [-75, -75],
          fore: [-75, -75],
        };
      } else if (/montees|excentrique|talons-pointes/.test(exercise.id)) {
        b = { hip: [155, 137], foot: [-60, 60] };
        if (exercise.id.includes("flechi")) {
          a = {
            ...standing,
            hip: [155, 162],
            thigh: [-25, 25],
            shin: [20, -20],
          };
          b = { hip: [155, 150], foot: [-55, 55] };
        }
      } else if (/cercles/.test(exercise.id)) {
        a = { ...standing, thigh: [0, 35], shin: [0, 30] };
        b = { foot: [-85, 120] };
        c = { foot: [-85, 60] };
      } else if (/gros-orteil/.test(exercise.id))
        b = { foot: [-45, 85], toe: [-70, 90] };
      break;
    case "legCircle":
      a = standing;
      b = { thigh: [0, -75], shin: [0, 5] };
      c = { thigh: [0, 25], shin: [0, 70] };
      if (/montee/.test(exercise.id)) {
        b = { thigh: [0, -90], shin: [0, 0] };
        c = null;
      }
      if (/lateral/.test(exercise.id)) {
        a = { ...standing, thigh: [-12, 30] };
        b = { thigh: [0, 50], shin: [0, 45] };
        c = { thigh: [0, -25], shin: [0, -25] };
      }
      break;
    case "ninety":
      a = { ...seated, thigh: [-80, 80], shin: [10, 150] };
      b = { thigh: [-50, 50], shin: [-130, -10], torso: 170 };
      break;
    case "lungeRotate":
      a = { ...quad, hip: [190, 190], thigh: [-90, 45], shin: [0, 90] };
      b = { arm: [0, 175], fore: [0, 175], torso: -105 };
      break;
    case "cat":
      a = { ...quad, hip: [205, 182], torso: -85, head: 15 };
      b = { hip: [205, 172], torso: -100, head: -25 };
      break;
    case "quadRotate":
      a = { ...quad, arm: [0, -90], fore: [0, 130] };
      b = { arm: [0, 170], fore: [0, 140], head: 20 };
      break;
    case "openBook":
      a = { ...side, thigh: [-40, -45], shin: [90, 90], arm: [-90, -90] };
      b = { arm: [-90, 170], fore: [-90, 150] };
      break;
    case "armCircle":
      a = standing;
      b = { arm: [-175, 175], fore: [-175, 175] };
      c = { arm: [120, -120], fore: [120, -120] };
      break;
    case "overhead":
      a = { ...standing, arm: [-90, 90], fore: [-90, 90] };
      b = { arm: [-165, 165], fore: [-175, 175] };
      c = exercise.id.includes("baton")
        ? { arm: [145, -145], fore: [145, -145] }
        : null;
      break;
    case "wallSlide":
      a = { ...standing, arm: [-90, 90], fore: [180, 180] };
      b = { arm: [-150, 150], fore: [-170, 170] };
      break;
    case "neck":
      a = seated;
      b = { head: exercise.id.includes("menton") ? 8 : 28 };
      if (exercise.id.includes("isometrie")) {
        a = { ...seated, arm: [-80, 5], fore: [170, 0] };
        b = { head: 0 };
      }
      break;
    case "squat":
      a = standing;
      b = {
        hip: [175, 197],
        torso: -145,
        thigh: [-75, -70],
        shin: [15, 20],
        arm: [-80, -80],
        fore: [-80, -80],
      };
      break;
    case "inchworm":
      a = {
        ...standing,
        torso: -100,
        hip: [192, 162],
        arm: [-10, -5],
        fore: [-10, -5],
      };
      b = plank;
      break;
    case "wipers":
      a = { ...floor, thigh: [-55, -50], shin: [30, 30], arm: [-90, 90] };
      b = { thigh: [-25, 20], shin: [55, 70] };
      break;
    case "kneelLunge":
      a = { ...standing, hip: [165, 194], thigh: [-85, 45], shin: [0, 100] };
      b = { hip: [153, 194], torso: 170, arm: [-160, 5], fore: [-170, 5] };
      break;
    case "legRaise":
      a = floor;
      b = { thigh: [90, -170], shin: [90, -170] };
      if (exercise.id === "jambes-au-mur") {
        a = { ...floor, thigh: [180, 180], shin: [180, 180] };
        b = { head: 0 };
      }
      break;
    case "figure4":
      a = { ...floor, thigh: [-70, -50], shin: [10, 80] };
      b = {
        thigh: [-95, -80],
        shin: [0, 60],
        arm: [-35, -40],
        fore: [110, 110],
      };
      break;
    case "calfStretch":
      a = {
        ...standing,
        hip: [162, 152],
        thigh: [-30, 30],
        shin: [-10, 20],
        arm: [-75, -75],
        fore: [-75, -75],
      };
      b = { hip: [148, 159], thigh: [-40, 25], shin: [15, 20] };
      break;
    case "chest":
      a = { ...standing, torso: 174, arm: [-90, 90], fore: [180, 180] };
      b = { torso: 170, arm: [-105, 105] };
      break;
    case "child":
      a = quad;
      b = {
        hip: [206, 212],
        torso: -110,
        thigh: [-70, -70],
        shin: [90, 90],
        arm: [-95, -95],
        fore: [-95, -95],
      };
      break;
    case "crossArm":
      a = { ...standing, arm: [-75, -85], fore: [70, 60] };
      b = { arm: [-90, -100], fore: [90, 110] };
      break;
    case "frog":
      a = { ...quad, thigh: [-40, 40], shin: [90, -90] };
      b = { hip: [205, 190], thigh: [-65, 65] };
      break;
    case "kneelFoot":
      a = {
        ...standing,
        hip: [145, 190],
        thigh: [0, 0],
        shin: [90, 90],
        foot: [180, 180],
      };
      b = { hip: [170, 210], thigh: [-50, -50], foot: [150, 150] };
      break;
    case "cobra":
      a = { ...floor, hip: [180, 235], arm: [0, 0], fore: [-60, -60] };
      b = { torso: -125, arm: [-10, -10], fore: [-10, -10], head: 15 };
      break;
    case "toes":
      a = seated;
      b = { foot: [-110, 100], toe: [-140, 90] };
      break;
    case "bridge":
      if (exercise.id === "pont-fessier-swiss-ball") {
        // Spec B1 : pont fessier, talons posés sur le ballon.
        a = {
          ...floor,
          hip: [170, 214],
          thigh: [75, 75],
          shin: [48, 48],
          foot: [90, 90],
        };
      } else {
        a = { ...floor, thigh: [75, 75], shin: [0, 0] };
      }
      b = { hip: [172, 205], torso: -60, thigh: [100, 100], shin: [0, 0] };
      break;
    case "bridgeSingle":
      a = {
        ...floor,
        hip: [172, 209],
        torso: -60,
        thigh: [90, 80],
        shin: [0, 85],
      };
      b = { thigh: [90, -160], shin: [0, -90] };
      break;
    case "clamshell":
      a = { ...side, thigh: [-45, -45], shin: [90, 90] };
      b = { thigh: [-45, -95], shin: [90, 60] };
      break;
    case "sideRaise":
      a = side;
      b = { thigh: [90, 140], shin: [90, 140] };
      break;
    case "sideStep":
      a =
        exercise.id === "marche-du-monstre"
          ? { ...standing, hip: [155, 168], thigh: [-25, 25], shin: [18, -18] }
          : { ...standing, hip: [155, 160], thigh: [-15, 15], shin: [10, -10] };
      b = { thigh: [-25, 40], shin: [-10, 20] };
      break;
    case "lunge":
      a = { ...standing, thigh: [-30, 30], shin: [0, 40] };
      b = { hip: [170, 193], thigh: [-90, 35], shin: [0, 100], arm: [-20, 20] };
      break;
    case "hingeSingle":
      a = { ...standing, thigh: [0, 20], shin: [0, 0] };
      b = {
        hip: [170, 150],
        torso: -100,
        thigh: [0, 100],
        shin: [0, 100],
        arm: [0, 0],
        fore: [0, 0],
      };
      break;
    case "nordic":
      a = { ...standing, hip: [150, 182], thigh: [0, 0], shin: [90, 90] };
      b = {
        hip: [110, 205],
        torso: -100,
        thigh: [75, 75],
        arm: [-20, -20],
        fore: [0, 0],
      };
      break;
    case "wallSit":
      a = {
        ...standing,
        hip: [160, 194],
        thigh: [-90, -90],
        shin: [0, 0],
        arm: [-40, -40],
        fore: [-90, -90],
      };
      b = { head: 0 };
      break;
    case "sidePlank":
      if (exercise.id === "copenhague-genou") {
        a = {
          ...side,
          hip: [172, 207],
          torso: -110,
          thigh: [110, 110],
          shin: [110, 110],
          arm: [10, 170],
          fore: [80, 170],
        };
        b = { torso: -115, thigh: [110, 35], shin: [110, 100] };
      } else {
        // Spec B1 : planche latérale — appui sur l'avant-bras au sol, corps
        // de niveau, l'autre bras levé vers le plafond.
        a = {
          hip: [170, 215],
          torso: -90,
          thigh: [82, 82],
          shin: [82, 82],
          arm: [0, 172],
          fore: [90, 176],
          foot: [90, 90],
        };
        b = { hip: [170, 211] };
      }
      break;
    case "external":
      a = { ...standing, arm: [-5, 5], fore: [-80, -80] };
      b = { fore: [-110, 70] };
      if (exercise.id.includes("90")) {
        a = { ...standing, arm: [-90, 90], fore: [-90, 90] };
        b = { fore: [180, 180] };
      }
      break;
    case "ytw":
      a = { ...floor, hip: [190, 235], arm: [-150, -40], fore: [-150, -40] };
      b = { arm: [180, 0], fore: [180, 0] };
      c = { arm: [150, 30], fore: [-90, -90] };
      break;
    case "row":
      a = { ...standing, arm: [-80, -80], fore: [-80, -80] };
      b = { arm: [20, 20], fore: [-90, -90] };
      if (exercise.id.includes("face")) {
        // Spec B1 : face pull — prise décalée devant le visage, la bande
        // reste tendue et visible entre les deux mains (tracé : buildProps).
        a = { ...standing, arm: [-90, -90], fore: [-45, -135] };
        b = { arm: [-90, 90], fore: [170, -170] };
      }
      break;
    case "scapular":
      a = plank;
      b = { torso: -108, hip: [193, 205] };
      break;
    case "superman":
      a = floor;
      b = {
        arm: [-115, -80],
        fore: [-115, -80],
        thigh: [105, 90],
        shin: [105, 90],
      };
      break;
    case "neckFloor":
      a = { ...floor, thigh: [-30, 90], shin: [30, 90] };
      b = { torso: -100, head: 10 };
      break;
    case "pulldown":
      a = { ...standing, arm: [-150, -150], fore: [-150, -150] };
      b = { arm: [-5, -5], fore: [-5, -5] };
      break;
    case "plank":
      // Coach : avant-bras sur le ballon, jambes tendues. Pas de tibias sur ballon.
      a =
        exercise.id === "planche-swiss-ball"
          ? { ...plank, hip: [193, 180], arm: [0, 0], fore: [-90, -90] }
          : { ...plank, arm: [0, 0], fore: [-90, -90] };
      b = { head: 0 };
      break;
    case "deadbug":
      // Spec B1 : dead bug lisible — bras vers le plafond, genoux au-dessus
      // des hanches (tabletop), tibias horizontaux.
      a = {
        ...floor,
        thigh: [180, 180],
        shin: [90, 90],
        arm: [-170, -170],
        fore: [-170, -170],
      };
      b = {
        arm: [-140, -170],
        fore: [-140, -170],
        thigh: [110, -90],
        shin: [110, 0],
      };
      break;
    case "birdDog":
      a = quad;
      b = { arm: [-100, 0], fore: [-100, 0], thigh: [90, -10], shin: [90, 90] };
      break;
    case "pallof":
      a = { ...standing, arm: [-20, -20], fore: [-150, -150] };
      b = { arm: [-90, -90], fore: [-90, -90] };
      break;
    case "hollow":
      a = {
        ...floor,
        torso: -110,
        thigh: [110, 110],
        shin: [110, 110],
        arm: [-110, -110],
        fore: [-110, -110],
      };
      b = { head: 0 };
      break;
    case "shoulderTap":
      a = plank;
      b = { arm: [0, -100], fore: [20, 100] };
      break;
    case "suitcase":
      a = standing;
      b = { thigh: [-15, 15], shin: [-10, 20], arm: [0, 0] };
      break;
    case "balance":
      a = { ...standing, thigh: [0, 50], shin: [0, 0], arm: [-40, 40] };
      b = { foot: [-88, 85], head: 0 };
      break;
    case "jump":
      if (exercise.id === "corde-a-sauter") {
        // Spec B1 : corde à sauter — debout, jambes tendues, appui sur la
        // pointe des pieds (le pied descend sous la cheville).
        a = {
          ...standing,
          hip: [155, 150],
          thigh: [-4, 4],
          shin: [0, 0],
          foot: [0, 0],
          toe: [0, 0],
          arm: [-18, 18],
          fore: [-35, 35],
        };
        b = { ...a, hip: [155, 146], arm: [-32, 32], fore: [-55, 55] };
        c = null;
      } else {
        a = {
          ...standing,
          hip: [165, 177],
          torso: -160,
          thigh: [-45, 45],
          shin: [30, -30],
        };
        b = { ...standing, hip: [155, 125], foot: [-55, 55], arm: [-70, 70] };
        c = { ...a, hip: [165, 180] };
      }
      break;
    case "rollLeg":
      a = {
        ...seated,
        hip: [125, 213],
        thigh: [90, 90],
        shin: [90, 90],
        arm: [-20, -20],
        fore: [0, 0],
      };
      b = { hip: [137, 211], arm: [-35, -35], fore: [5, 5] };
      break;
    case "rollQuad":
      a = { ...plank, hip: [193, 220] };
      b = { hip: [202, 220], arm: [-15, -15], fore: [35, 35] };
      break;
    case "rollGlute":
      a = { ...seated, hip: [145, 213], thigh: [-60, 80], shin: [80, 0] };
      b = { torso: 160 };
      break;
    case "rollBack":
      a = {
        ...floor,
        hip: [180, 223],
        thigh: [75, 75],
        shin: [0, 0],
        arm: [-160, -160],
        fore: [80, 80],
      };
      b = { torso: -80, hip: [172, 221] };
      break;
    case "ballChest":
      a = { ...standing, arm: [-80, 80], fore: [170, 170] };
      b = { arm: [-110, 110], fore: [160, 160] };
      break;
    case "rollSide":
      a = { ...side, hip: [175, 218] };
      b = { hip: [184, 218], arm: [-110, -95] };
      break;
    case "bandApart":
      a = { ...standing, arm: [-75, 75], fore: [-75, 75] };
      b = { arm: [-90, 90], fore: [-90, 90] };
      break;
    case "hinge":
      // Swing : le départ est une charnière (ce qui distingue sa carte du
      // squat goblet) ; les autres charnières démarrent debout.
      a = exercise.id.includes("swing")
        ? {
            hip: [185, 170],
            torso: -60,
            thigh: [-10, -10],
            shin: [0, 0],
            arm: [0, 0],
            fore: [0, 0],
          }
        : standing;
      b = {
        hip: [185, 157],
        torso: -110,
        thigh: [-20, -20],
        shin: [10, 10],
        arm: [0, 0],
        fore: [0, 0],
      };
      if (exercise.id.includes("swing"))
        c = { ...standing, arm: [-90, -90], fore: [-90, -90] };
      break;
    case "massage":
      a = { ...seated, arm: [-30, -5], fore: [110, 100] };
      b = { fore: [90, 100] };
      break;
    case "footBand":
      a = { ...seated, thigh: [90, 90], shin: [90, 90], foot: [0, 0] };
      b = { foot: [-30, 25], toe: [-45, 40] };
      break;
    case "lateralLunge":
      a = { ...standing, thigh: [-35, 35], shin: [-15, 15] };
      b = { hip: [175, 180], thigh: [-70, 40], shin: [5, 35], torso: -165 };
      break;
    case "pushup":
      a = plank;
      b = { hip: [193, 229], torso: -95, arm: [-70, -70], fore: [30, 30] };
      break;
    case "rowBent":
      a = {
        ...standing,
        hip: [185, 156],
        torso: -110,
        thigh: [-20, -20],
        shin: [10, 10],
        arm: [0, 0],
        fore: [0, 0],
      };
      b = { arm: [100, 0], fore: [-90, 0] };
      break;
    case "quadAbduct":
      a = quad;
      b = { thigh: [-10, 90], shin: [90, 0] };
      break;
    case "quadStretch":
      a = { ...standing, thigh: [0, 10], shin: [0, 150] };
      b = { thigh: [0, 15], shin: [0, 165], arm: [0, 40], fore: [0, 0] };
      break;
    case "hamStretch":
      a = { ...standing, hip: [165, 152], thigh: [-40, 10], shin: [-40, 0] };
      b = { torso: -135, arm: [-45, -45], fore: [-45, -45] };
      break;
    case "triceps":
      a = { ...standing, arm: [-170, 90], fore: [0, -100] };
      b = { arm: [-178, 100], fore: [10, -110] };
      break;
    case "seatedRotate":
      a = seated;
      b = { torso: 165, arm: [-60, 60], fore: [100, -100], head: 20 };
      break;
    case "thoracic":
      a = { ...seated, arm: [-165, -165], fore: [20, 20] };
      b = { torso: 160, head: 15 };
      break;
    case "climber":
      a = plank;
      b = { thigh: [-90, 100], shin: [90, 100] };
      break;
    case "skater":
      a = {
        ...standing,
        hip: [150, 169],
        thigh: [-40, 20],
        shin: [20, 65],
        arm: [-70, 30],
      };
      b = {
        hip: [180, 169],
        thigh: [-20, 40],
        shin: [-65, -20],
        arm: [-30, 70],
      };
      break;
    case "woodchop":
      a = { ...standing, arm: [-145, -145], fore: [-145, -145] };
      b = { arm: [55, 55], fore: [55, 55], torso: 170 };
      break;
    case "ballCurl":
      a = { ...floor, hip: [172, 222], torso: -70, shin: [80, 80] };
      b = { thigh: [80, 80], shin: [-10, -10], hip: [172, 200] };
      break;
    case "hang":
      a = { ...standing, hip: [155, 155], arm: [-170, 170], fore: [-175, 175] };
      b = { head: 0 };
      break;
    case "pullup":
      a = { ...standing, hip: [155, 170], arm: [-170, 170], fore: [-175, 175] };
      b = { hip: [155, 127], arm: [-90, 90], fore: [180, 180] };
      break;
    case "suspensionRow":
      a = {
        ...standing,
        hip: [174, 179],
        torso: -140,
        thigh: [35, 35],
        shin: [35, 35],
        arm: [-140, -140],
        fore: [-140, -140],
      };
      b = { hip: [165, 160], torso: -155, arm: [-30, -30], fore: [-140, -140] };
      break;
    case "breath":
      a = {
        ...floor,
        thigh: [70, 70],
        shin: [0, 0],
        arm: [90, 90],
        fore: [90, 90],
      };
      b = { hip: [170, 230], torso: -92, arm: [88, 88] };
      break;
    case "dog":
      // Spec B1 : chien tête en bas — V inversé, hanches au sommet,
      // bras tendus vers le sol, pieds à plat.
      a = {
        hip: [160, 169],
        torso: -55,
        thigh: [30, 30],
        shin: [10, 10],
        arm: [-35, -35],
        fore: [-15, -15],
        foot: [90, 90],
      };
      b = { hip: [160, 173], shin: [15, 5] };
      break;
    case "jacks":
      a = standing;
      b = {
        thigh: [-30, 30],
        shin: [-30, 30],
        arm: [-165, 165],
        fore: [-165, 165],
      };
      break;
  }
  const variants = {
    "cercles-hanche-debout": {
      thigh: [-90, 0],
      shin: [0, 0],
      arm: [-70, 0],
      fore: [-85, 0],
    },
    "balancier-jambe-avant-arriere": { thigh: [-65, 0], shin: [-65, 0] },
    "etoile-equilibre": {
      hip: [155, 167],
      torso: 170,
      thigh: [-55, 15],
      shin: [-65, -15],
      arm: [-35, 35],
    },
    "enfiler-aiguille": { torso: -80, arm: [60, 0], fore: [85, 0], head: 25 },
    "moulinets-de-bras": { arm: [-90, 90], fore: [-90, 90] },
    "position-streamline-mur": {
      arm: [-175, -175],
      fore: [-175, -175],
      thigh: [0, 0],
    },
    "mobilite-cervicale-lente": { head: 0, arm: [5, -5], fore: [5, -5] },
    "etirement-trapeze-cou": { head: 30, arm: [0, 0], fore: [0, 0] },
    "etirement-releveur-omoplate": { head: -40, arm: [15, -20], fore: [0, 50] },
    "squat-profond-tenu": {
      hip: [148, 200],
      torso: 150,
      thigh: [-75, 65],
      shin: [30, -30],
      arm: [-15, 15],
      fore: [-55, 55],
    },
    "squat-goblet": { arm: [-10, -10], fore: [-170, -170] },
    "squat-poids-du-corps": {
      hip: [150, 185],
      torso: 220,
      head: -26,
      thigh: [-75, -75],
      shin: [30, 30],
      arm: [-90, -90],
      fore: [-90, -90],
    },
    "squat-to-stand": {
      hip: [148, 192],
      torso: 200,
      thigh: [-80, 55],
      shin: [30, -30],
      arm: [-20, 20],
      fore: [0, 0],
    },
    "soleaire-genou-flechi": {
      hip: [158, 170],
      thigh: [-35, 35],
      shin: [20, -10],
      torso: 180,
    },
    "etirement-tibial-anterieur": { foot: [90, 90], toe: [90, 90], torso: 175 },
    "voute-plantaire-orteils-releves": { foot: [-90, -90], toe: [-145, -145] },
    "excentrique-talon-marche": {
      thigh: [0, 0],
      shin: [0, 0],
      foot: [-105, 75],
      toe: [-90, 90],
    },
    "marche-talons-pointes": {
      thigh: [-12, 12],
      shin: [0, 0],
      foot: [-60, 60],
      arm: [-15, 20],
    },
    "pied-court": { foot: [90, 90], toe: [60, 60] },
    "yoga-des-orteils": { foot: [90, 90], toe: [135, 135] },
    "marche-du-monstre": {
      hip: [160, 180],
      torso: 170,
      thigh: [-40, 40],
      shin: [-10, 15],
      arm: [-30, 30],
      fore: [-95, 95],
    },
    "squat-bulgare": {
      hip: [160, 185],
      torso: 170,
      thigh: [-80, 40],
      shin: [5, 110],
    },
    "descente-de-marche-controlee": {
      hip: [165, 170],
      torso: 160,
      thigh: [-50, 10],
      shin: [20, 10],
    },
    "fente-arriere": {
      hip: [160, 185],
      torso: 180,
      thigh: [-80, 45],
      shin: [5, 100],
      arm: [0, 0],
    },
    "hip-thrust": {
      hip: [150, 195],
      torso: -110,
      thigh: [70, 70],
      shin: [0, 0],
      arm: [10, 10],
    },
    "pont-fessier-mini-bande": { thigh: [55, 75], shin: [5, 5] },
    "retraction-scapulaire": { arm: [5, -5], fore: [0, 0], torso: 180 },
    "battements-jambes-ventre": {
      thigh: [100, 80],
      shin: [110, 85],
      arm: [-90, -90],
      fore: [-90, -90],
    },
    "balle-sous-le-pied": {
      thigh: [-8, 8],
      shin: [0, 0],
      foot: [-90, 90],
      arm: [0, 0],
    },
    "equilibre-coussin": { thigh: [-15, 40], shin: [5, 110], arm: [-45, 45] },
    "sauts-cheville-pogo": {
      hip: [155, 135],
      torso: 180,
      thigh: [-3, 3],
      shin: [0, 0],
      foot: [-40, 40],
      arm: [-15, 15],
    },
    "saut-une-jambe-stabilise": {
      hip: [155, 168],
      torso: 165,
      thigh: [-40, 65],
      shin: [20, 95],
      arm: [-55, 30],
    },
    "squat-saute": {
      hip: [155, 130],
      torso: 180,
      thigh: [0, 0],
      shin: [0, 0],
      arm: [-80, -80],
      fore: [-80, -80],
    },
    "saut-sur-step": {
      hip: [170, 135],
      torso: 180,
      thigh: [-5, 10],
      shin: [0, 5],
      arm: [-100, -100],
      fore: [-100, -100],
    },
    "rouleau-ischios": {
      hip: [145, 220],
      thigh: [80, 80],
      shin: [90, 90],
      arm: [35, 35],
      fore: [30, 30],
    },
    "souleve-de-terre-roumain": {
      hip: [175, 165],
      torso: -115,
      thigh: [-20, -20],
      shin: [15, 15],
      arm: [0, 0],
      fore: [0, 0],
    },
    "rotation-pied-interieur-bande": { foot: [55, 90], toe: [40, 90] },
    "rotation-pied-exterieur-bande": { foot: [115, 90], toe: [130, 90] },
  };
  if (variants[exercise.id]) b = { ...b, ...variants[exercise.id] };
  const start = { ...standing, ...a },
    end = { ...start, ...b },
    models = c ? [start, { ...start, ...b }, { ...start, ...c }] : [start, end];
  const delta = (p, len, angle) => [
    p[0] + Math.sin((angle * Math.PI) / 180) * len,
    p[1] + Math.cos((angle * Math.PI) / 180) * len,
  ];
  let firstLow;
  return models.map((m, i) => {
    const hip = m.hip,
      shoulder = delta(hip, 58, m.torso),
      neck = delta(shoulder, 12, m.torso),
      head = delta(neck, 16, m.torso + (m.head || 0));
    const face =
      exercise.pose.vue === "face" &&
      ["debout", "suspendu", "accroupi", "assis"].includes(
        exercise.pose.posture_base,
      );
    const shoulderL = [shoulder[0] - (face ? 20 : 0), shoulder[1]],
      shoulderR = [shoulder[0] + (face ? 20 : 0), shoulder[1]],
      hipL = [hip[0] - (face ? 12 : 0), hip[1]],
      hipR = [hip[0] + (face ? 12 : 0), hip[1]];
    const pts = [head, neck, shoulder, hip];
    for (let side = 0; side < 2; side++) {
      const elbow = delta(side === 0 ? shoulderL : shoulderR, 34, m.arm[side]),
        hand = delta(elbow, 31, m.fore[side]);
      pts.push(elbow, hand);
    }
    for (let side = 0; side < 2; side++) {
      const knee = delta(side === 0 ? hipL : hipR, 46, m.thigh[side]),
        ankle = delta(knee, 45, m.shin[side]),
        foot = delta(ankle, 15, m.foot?.[side] ?? 90),
        toe = delta(foot, 7, m.toe?.[side] ?? m.foot?.[side] ?? 90);
      pts.push(knee, ankle, foot, toe);
    }
    pts.push(delta(hip, 28, m.torso));
    const low=Math.max(...pts.map((p,j)=>p[1]+(j===0?11:j===3?11.2: j===8||j===12?6.4:5)));
    if(i===0)firstLow=low;
    const mat=(exercise.materiel||[]).includes('tapis')||(exercise.materiel_optionnel||[]).includes('tapis');
    const dy=(mat?268:275)-(exercise.type==='pliométrie'?firstLow:low);
    const project=([x,y])=>[x,y+dy];
    const projPts=pts.map(project);
    // Accessoires (spec B1) : tracés dans le repère projeté, avec le corps.
    const props = buildProps(exercise, family, projPts);
    if (
      (exercise.materiel || []).includes("tapis") ||
      (exercise.materiel_optionnel || []).includes("tapis")
    ) {
      const px = projPts.map((p) => p[0]);
      props.push({
        type: "tapis",
        x1: Math.max(2, Math.min(...px) - 25),
        y1: 268,
        x2: Math.min(318, Math.max(...px) + 25),
        y2: 275,
      });
    }
    return {
      points: projPts,
      anchors: face
        ? {
            shoulderL: project(shoulderL),
            shoulderR: project(shoulderR),
            hipL: project(hipL),
            hipR: project(hipR),
          }
        : null,
      eyes: exercise.id === "equilibre-yeux-fermes" ? "closed" : "open",
      props,
      label:
        exercise.pose.positions[Math.min(i, exercise.pose.positions.length - 1)]
          .nom,
      description:
        exercise.pose.positions[Math.min(i, exercise.pose.positions.length - 1)]
          .description,
    };
  });
}
// All frames, including contact-constrained poses, use one projection.
function poseFrames(exercise) {
  const frames=rawPoseFrames(exercise);
  const radii=[11,4.4,10.5,11.2,4.4,4.3,4.4,4.3,6.4,4.9,4.9,3.6,6.4,4.9,4.9,3.6,9.2];
  const hasContact=!!contactFrames(exercise);
  let anchor=exercise.pose.ancrage;
  if(!Number.isInteger(anchor)) {
    anchor=[9,5,7,13].reduce((best,i)=>{
      const travel=j=>frames.reduce((n,f)=>n+Math.hypot(f.points[j][0]-frames[0].points[j][0],f.points[j][1]-frames[0].points[j][1]),0);
      return travel(i)<travel(best)-.001?i:best;
    },9);
  }
  // Already constrained contact frames must never be translated independently.
  const ax=frames[0].points[anchor][0];
  if(!hasContact) frames.forEach(f=>{
    const dx=f.points[anchor][0]-ax;
    f.points.forEach(p=>p[0]-=dx);
    if(f.anchors) Object.values(f.anchors).forEach(p=>p[0]-=dx);
    f.props.forEach(pr=>{for(const key of ['x','x1','x2'])if(Number.isFinite(pr[key]))pr[key]-=dx;});
  });
  let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=275;
  frames.forEach(f=>{
    f.points.forEach((p,i)=>{minX=Math.min(minX,p[0]-radii[i]);maxX=Math.max(maxX,p[0]+radii[i]);minY=Math.min(minY,p[1]-radii[i]);maxY=Math.max(maxY,p[1]+radii[i]);});
    f.props.forEach(p=>{for(const key of ['x','x1','x2'])if(Number.isFinite(p[key])){minX=Math.min(minX,p[key]-26);maxX=Math.max(maxX,p[key]+(p.w||26));}if(Number.isFinite(p.y))minY=Math.min(minY,p.y-30);});
  });
  const s=Math.min(1.55,340/(maxX-minX),196/(maxY-minY)),cx=(minX+maxX)/2;
  const scene={s,cx,minX,maxX,minY,bw:maxX-minX,bh:maxY-minY,anchor,family:families[exercise.id]};
  const point=([x,y])=>[200+(x-cx)*s,256+(y-275)*s];
  // Floor props keep the same coordinates throughout the cycle.
  const fixed=new Set(['tapis','banc','mur','step','coussin','cale-chevilles']);
  frames.forEach(f=>{
    f.points=f.points.map(point);
    if(f.anchors) f.anchors=Object.fromEntries(Object.entries(f.anchors).map(([k,p])=>[k,point(p)]));
    f.props=f.props.map(p=>{const out={...p};for(const key of ['x','x1','x2'])if(Number.isFinite(p[key]))out[key]=point([p[key],275])[0];for(const key of ['y','y1','y2'])if(Number.isFinite(p[key]))out[key]=point([cx,p[key]])[1];for(const key of ['w','r'])if(Number.isFinite(p[key]))out[key]=p[key]*s;return out;});
    f.scene=scene;
  });
  frames.forEach(f=>{f.props=f.props.map(p=>fixed.has(p.type)?frames[0].props.find(q=>q.type===p.type)||p:p)});
  return frames;
}
if (typeof module !== "undefined") module.exports = { families, poseFrames };