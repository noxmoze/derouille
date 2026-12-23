# Règles de composition des routines

Document pour l'outil de routines renforcement et mobilité. Il explique comment composer une routine selon le sport, les focus, la durée, le niveau et le matériel. Les données exactes sont dans `regles-routines.json`. Les exercices sont dans `exercices.json`.

> **Santé** : Ces exercices sont des conseils généraux, pas un avis médical. Arrête dès qu'une douleur apparaît ou augmente. Si une douleur dure, demande l'avis d'un médecin ou d'un kiné.

## 1. Principes

- Toujours dans l'ordre : activation, principal, retour au calme.
- Une routine simple et courte vaut mieux qu'une routine parfaite jamais faite.
- Un à trois focus par routine. Plus de focus = routine plus longue.
- Le matériel choisi décide des exercices. Sans matériel, utilise les alternatives.
- La douleur arrête l'exercice. Le confort et la technique passent avant la charge.
- L'outil ne modifie pas le plan d'un entraîneur : il s'ajoute à lui.

## 2. Les trois phases

| Phase | Rôle |
|---|---|
| **Activation** | Réveiller : mobilité dynamique, activation musculaire, équilibre léger. Mouvements fluides, pas de maintien long. |
| **Principal** | Le travail : renforcement, gainage, proprioception, mobilité ciblée ou étirements selon l'intention. |
| **Retour calme** | Redescendre : étirements doux, automassage, respiration. Rythme lent. |

Chaque exercice a une liste `phases` qui dit où il peut aller. Par exemple, la planche peut servir en activation ou en principal. Les étirements vont en retour au calme.

## 3. Durées

| Durée | Séries max | Exercices en tout | Activation | Principal | Retour au calme | Conseil |
|---|---|---|---|---|---|---|
| 5 min | 1 | 4–6 | 1–2 | 1–2 | 1–1 | 1 série par exercice, 4 à 6 exercices. Pas de matériel compliqué. |
| 10 min | 2 | 6–8 | 2–3 | 2–4 | 1–2 | 1 à 2 séries. Un à deux focus. |
| 15 min | 2 | 7–10 | 2–3 | 3–5 | 2–3 | 2 séries sur les exercices principaux. Jusqu'à trois focus. |
| 20 min | 3 | 9–12 | 2–4 | 4–6 | 2–3 | 2 à 3 séries sur les exercices principaux. |
| 30 min | 3 | 10–16 | 3–4 | 6–9 | 3–4 | 3 séries sur les exercices de force. Ajoute un bloc de gainage ou d'équilibre. |

**Formule de durée** : Durée d'un exercice (s) = séries × duree_serie_s + repos_s × (séries − 1) × (2 si unilatéral, sinon 1) + 10 (20 si unilatéral). Ces valeurs viennent de `dosage[niveau]` dans exercices.json. Durée de la routine = somme + 10 s de transition par exercice.

## 4. Répartition du temps selon l'intention

| Intention | Activation | Principal | Retour au calme | Types en phase principale | Note |
|---|---|---|---|---|---|
| Réveil | 70 % | 20 % | 10 % | mobilité, activation | Court et léger. Pas de pliométrie, pas d'automassage. |
| Avant l'effort | 65 % | 35 % | 0 % | activation, mobilité, proprioception, pliométrie | Mouvements dynamiques, courts. Étirements statiques de plus de 30 s interdits. |
| Après l'effort | 10 % | 20 % | 70 % | étirement, mobilité, automassage | Doux. Pas de pliométrie ni de renforcement intense. |
| Prévention | 20 % | 60 % | 20 % | renforcement, proprioception, gainage, activation | Charges modérées, 2 à 3 séances par semaine, jamais sur douleur vive. |
| Force | 20 % | 60 % | 20 % | renforcement, gainage, pliométrie | Séance un peu plus exigeante. À placer loin des séances clés. |
| Mobilité | 25 % | 45 % | 30 % | mobilité, étirement | Amplitude et confort. |
| Détente | 10 % | 10 % | 80 % | étirement, mobilité | Respiration d'abord. Rythme lent. |

## 5. Niveaux

| Niveau | Règle |
|---|---|
| débutant | Moins de séries, moins de répétitions, plus de repos. Exercices niveau débutant uniquement. |
| intermédiaire | Exercices débutant et intermédiaire. Séries standards. |
| avancé | Tous les exercices. Une série de plus sur la force, repos plus courts. |

## 6. Sports

| Sport | Zones prioritaires | À équilibrer | Remarque |
|---|---|---|---|
| course | cheville, mollet, genou, hanche, fessiers, ischios, tronc/gainage | Un exercice de cheville ou mollet, un de fessiers ou hanche et un de tronc dans chaque routine d'au moins 15 min. | Renforcement sur une jambe très utile. Pliométrie : 1 fois par semaine maximum. |
| velo | hanche, bas du dos, thorax/dos, cou, quadriceps, fessiers | Ouvrir le devant de la hanche et le haut du dos, renforcer fessiers et dos. | La position penchée raccourcit les fléchisseurs de hanche et enroule le haut du dos. |
| natation | épaules, thorax/dos, tronc/gainage, cou | Un exercice de rotation externe ou de stabilité d'épaule, un de mobilité du thorax et un de gainage. | Pas plus de 2 exercices intenses pour l'épaule dans la même routine courte. |
| triathlon | hanche, fessiers, tronc/gainage, épaules, thorax/dos, mollet, bas du dos | Répartis sur la semaine : une routine épaules et thorax, une routine hanches et fessiers, une routine cheville et mollet. | Les routines polyvalentes passent avant les routines très spécialisées quand le temps est court. |
| general | corps entier, hanche, tronc/gainage, thorax/dos | Un exercice de bas du corps, un de haut du corps et un de tronc. | Pour tout sportif ou débutant. |

## 7. Focus (ce que l'utilisateur choisit)

| Focus | Zones d'exercices | Note |
|---|---|---|
| 🦶 Cheville | cheville | Mobilité, équilibre et stabilité de la cheville. |
| 🦶 Pied et voûte plantaire | pied | Petits muscles du pied et souplesse du gros orteil. |
| 🦵 Mollet et tendon d'Achille | mollet, cheville | Force et souplesse du mollet. |
| 🦵 Genou | genou, quadriceps, fessiers | Pour guider le genou : cuisses, fessiers, hanche. |
| 🦴 Hanches | hanche | Mobilité et stabilité des hanches. |
| 🍑 Fessiers | fessiers | Activation et force des fessiers. |
| 🦵 Arrière de cuisse | ischios | Force et souplesse des ischios. |
| 🦵 Devant de cuisse | quadriceps | Force et souplesse du quadriceps. |
| 🧍 Bas du dos | bas du dos | Mobilité douce et stabilité des lombaires. |
| 🧱 Tronc et gainage | tronc/gainage | Stabilité du tronc. |
| 🫁 Thorax et haut du dos | thorax/dos | Rotation, extension et ouverture du thorax. |
| 💪 Épaules | épaules | Mobilité et stabilité des épaules. |
| 🧣 Cou et nuque | cou | Détente et force du cou. |
| 🤸 Corps entier | corps entier | Exercices complets. |

L'utilisateur choisit 1 à 3 focus. Au-delà de 3, la routine perd son sens : propose plutôt deux routines.

## 8. Matériel

- Tous les ids de `materiel` doivent être possédés.
- Si un exercice a `alternative_sans_materiel`, il peut être proposé avec cette version, en l'indiquant à l'écran.
- `materiel_optionnel` n'exclut jamais un exercice. Afficher « avec tapis » ou « avec haltère » seulement si l'utilisateur le possède.
- Bandes élastiques : légère pour le débutant, moyenne pour l'intermédiaire, forte pour l'avancé (`resistance_bande_conseillee`).
- Un exercice avec `ancrage_requis` rappelle de tester le point d'ancrage.

| Id | Matériel | Alternatives à la maison |
|---|---|---|
| `aucun` | 🙌 Aucun matériel | — |
| `tapis` | 🧘 Tapis de sol | serviette épaisse, moquette, couverture pliée |
| `coussin` | 🛏️ Coussin ou oreiller | serviette roulée, couverture pliée |
| `mini_bande` | ⭕ Mini-bande élastique (boucle courte) | — |
| `bande_longue` | ➰ Bande élastique longue | chambre à air de vélo coupée, collant de sport solide |
| `halteres` | 🏋️ Haltères | bouteilles d'eau remplies, sac à dos chargé, packs de lait |
| `kettlebell` | 🔔 Kettlebell | haltère tenu à deux mains, sac à dos chargé |
| `swiss_ball` | ⚽ Swiss ball (ballon de gym) | chaise basse, marche d'escalier |
| `rouleau` | 🧻 Rouleau de massage | bouteille d'eau pleine, rouleau à pâtisserie |
| `balle_massage` | 🎾 Balle de massage | balle de tennis, balle de crosse |
| `step` | 🪜 Step ou marche | première marche d'escalier, bord de trottoir stable, livre épais antidérapant |
| `chaise_mur` | 🪑 Chaise ou mur | canapé, table basse stable, montant de porte |
| `barre_traction` | 🔩 Barre de traction | barre de jeux dans un parc, branche solide |
| `sangle_suspension` | 🪢 Sangle de suspension | bande longue ancrée |
| `baton` | 📏 Bâton ou manche | manche à balai, tuyau PVC, serviette |
| `sangle_etirement` | 🎗️ Sangle d'étirement | serviette, ceinture, drap tordu |
| `pistolet_massage` | 🔫 Pistolet de massage | rouleau de massage, massage à la main |
| `corde_a_sauter` | 🪢 Corde à sauter | sauts sur place sans corde |

Ajouts par rapport à la demande : coussin, bâton, sangle d'étirement, pistolet de massage, corde à sauter.

## 9. Équilibre des zones

- Dans une routine de 15 minutes ou plus : au moins 3 zones différentes dans la phase principale, sauf routine dédiée à une seule zone (épaules, cheville, mollet, gainage).
- Pas plus de 2 exercices dont la zone principale est la même, sauf si la routine est dédiée à une seule zone (jusqu'à 5 exercices).
- Chaîne arrière avant chaîne avant : ajoute un exercice fessiers, ischios ou dos pour chaque exercice de quadriceps.
- Épaules : un exercice de tirage (dos, arrière d'épaule) pour chaque exercice de poussée (pompes, pectoraux).
- Jambes : si tu fais une jambe, fais l'autre. Les deux côtés ont la même série.
- Une routine de renforcement de 15 minutes ou plus contient au moins un exercice de tronc, sauf routine dédiée à une seule zone des jambes ou des épaules.
- Termine toujours par un retour au calme de 1 à 3 minutes, sauf routine « avant effort ».

## 10. Ce qu'on évite de cumuler

| Règle | Pourquoi |
|---|---|
| Pas d'étirement statique de plus de 30 s juste avant une séance de vitesse, de force ou de saut. | Un étirement statique long juste avant l'effort peut baisser un peu et brièvement la force et la puissance. Préfère la mobilité dynamique. |
| Pas de pliométrie après du renforcement intense des mêmes jambes, ni sur des jambes fatiguées. | Des sauts sur des muscles fatigués augmentent le risque de blessure et dégradent la technique. |
| Une seule pliométrie en routine de 15 min ou moins. Trois maximum en 20 à 30 min. Seule exception : la routine dédiée « Pliométrie du coureur » (niveau avancé, 4 exercices). | Les tendons s'adaptent lentement. Les sauts se dosent avec prudence. |
| Si le focus est le tendon d'Achille ou le mollet en prévention, pas de pliométrie ni de corde à sauter dans la même routine. | Le tendon a déjà un travail à faire avec les montées de mollet lentes. |
| Pas deux exercices d'intensité élevée sur la même zone dans la même routine. | Éviter la surcharge d'une même zone. |
| Hors routine dédiée aux épaules, pas plus de 2 exercices de renforcement des épaules dans une routine de 15 min ou moins. | Les épaules des nageurs sont déjà très sollicitées. |
| Automassage : 30 à 60 secondes par zone, 3 à 5 zones maximum. Jamais sur une zone blessée, un os ou une articulation. | Les effets sont surtout un confort à court terme. Appuyer fort n'accélère pas la guérison. |
| Pas de pistolet de massage sur un muscle juste avant un effort de vitesse ou de force. | L'effet est mal connu et peut rendre le muscle moins réactif juste après. |
| Pas de séance de force exigeante (30 min, avancé) la veille d'une séance clé ou d'une compétition. Garde une routine douce. | La fatigue musculaire peut gêner la séance importante. |
| Laisse 48 heures entre deux séances de renforcement intense sur les mêmes muscles. | La récupération musculaire demande du temps. |
| Si la zone du focus est douloureuse (plus de 3 sur 10 ou qui augmente), propose mobilité douce, respiration et avis d'un professionnel plutôt que du renforcement. | Mieux vaut ralentir que forcer sur une douleur. |

## 11. Fréquence conseillée

| Type | Fréquence |
|---|---|
| mobilité | Tous les jours, 5 à 10 minutes. |
| étirement | 3 à 5 fois par semaine, après la séance ou le soir. |
| renforcement | 2 à 3 fois par semaine, avec 48 h entre deux séances sur les mêmes muscles. |
| gainage | 3 à 4 fois par semaine, séances courtes. |
| proprioception | 3 à 5 fois par semaine, 5 à 10 minutes. |
| pliométrie | 1 fois par semaine, 2 fois au maximum, sur des jambes fraîches. |
| activation | Avant chaque séance, 3 à 5 minutes. |
| automassage | 2 à 4 fois par semaine, selon le confort. |

Semaine type : mobilité 5 à 10 min presque tous les jours, une routine de force de 20 à 30 min, deux routines de prévention de 10 à 15 min, activation avant les séances.

## 12. Algorithme de composition (pour l'outil)

1. Lis les choix de l'utilisateur : sport, matériel, focus (1 à 3), durée (5, 10, 15, 20 ou 30 min), niveau, intention (avant effort, après effort, prévention, force, mobilité, détente, réveil) et zones douloureuses éventuelles.
2. Filtre les exercices : matériel (tous les ids de `materiel` doivent être possédés, sinon utilise `alternative_sans_materiel` si elle existe), niveau (niveau de l'exercice ≤ niveau choisi), sport (le sport choisi est dans `sports`), zone douloureuse (retire renforcement, pliométrie et étirements longs de cette zone).
3. Calcule le budget : durée × 60 s, répartis selon `repartition_par_intention`. Compte 10 s de transition par exercice.
4. Note chaque exercice : +5 si la première zone est un focus choisi, +3 si une autre zone est un focus, +2 si le sport est exactement celui choisi, +1 si l'exercice figure dans une routine prête pour ce focus, −2 si l'exercice a été fait dans les 2 derniers jours (variété), −3 si une règle `a_eviter_ensemble` est déjà déclenchée.
5. Remplis chaque phase dans l'ordre activation → principal → retour_calme. En activation et en retour au calme, l'exercice doit avoir la phase dans `phases`. En phase principale, accepte seulement les types listés dans `types_principal` de l'intention (même si `phases` de l'exercice ne contient pas « principal »).
6. Respecte l'équilibre des zones et les règles à éviter (`equilibre_zones`, `a_eviter_ensemble`).
7. Ordonne à l'intérieur de chaque phase pour regrouper les postures (`pose.posture_base`) : debout, puis quatre pattes ou à genoux, puis au sol. Ça évite de se lever et de se recoucher.
8. Applique le dosage du niveau : `dosage[niveau]`. Nombre de séries : minimum entre le dosage et `series_max` de la durée. Pour les exercices unilatéraux, fais tous les côtés.
9. Calcule la durée avec la formule de `formule_duree`. Si on dépasse la durée de plus de 10 %, retire d'abord une série du dernier exercice principal, puis un exercice. Si on est en dessous de 85 %, ajoute une série ou un exercice d'un focus choisi.
10. Affiche l'avertissement santé court à chaque routine.

## 13. Ce que dit la recherche, et les zones grises

| Sujet | Résumé | Niveau de preuve |
|---|---|---|
| Renforcement et blessures | Une méta-analyse (Lauersen et al., British Journal of Sports Medicine, 2014) conclut que l'entraînement en force réduit nettement les blessures de sport, bien plus que les étirements seuls. | solide |
| Proprioception | L'entraînement de l'équilibre réduit le risque d'entorse de cheville, surtout après une première entorse. | solide |
| Étirements | Les étirements sont utiles pour l'amplitude et le confort. Ils ne suffisent pas à prévenir les blessures. | solide |
| Étirements avant l'effort | Un étirement statique de plus d'une minute juste avant un effort de force ou de vitesse peut baisser légèrement la performance. En dessous de 30 s, l'effet est faible. | modéré |
| Automassage et rouleau | Effet modeste et de courte durée sur l'amplitude et la sensation de fatigue. Aucune preuve que cela répare un muscle ou un tendon. | modéré |
| Tendon d'Achille | Les montées de mollet lentes et chargées font partie des approches de prévention et de rééducation les plus étudiées. En cas de douleur persistante, elles se font avec un kiné. | solide |
| Ischios et Nordic | Le Nordic hamstring réduit le risque de blessure aux ischios dans plusieurs études. Il est exigeant et provoque des courbatures. | solide |
| Dosages exacts | Les séries et répétitions proposées sont des repères courants. Les dosages optimaux varient selon la personne : zone grise. | zone grise |

## 14. Routines prêtes à l'emploi (20)

| Routine | Durée | Niveau | Intention | Matériel | Fréquence |
|---|---|---|---|---|---|
| **Réveil 5 min** | 5 min | débutant | Réveil | aucun | Tous les jours. |
| **Pause bureau 5 min** | 5 min | débutant | Mobilité | chaise_mur | 2 à 3 fois par jour de travail assis. |
| **Avant la course (10 min)** | 10 min | intermédiaire | Avant l'effort | chaise_mur | Avant chaque sortie course. |
| **Après la course (10 min)** | 10 min | débutant | Après l'effort | chaise_mur | Après les sorties longues ou intenses, 2 à 4 fois par semaine. |
| **Avant le vélo (5 min)** | 5 min | débutant | Avant l'effort | chaise_mur | Avant chaque sortie vélo. |
| **Avant la natation (5 min)** | 5 min | débutant | Avant l'effort | chaise_mur | Avant chaque séance de natation. |
| **Épaules du nageur (15 min)** | 15 min | intermédiaire | Prévention | bande_longue, chaise_mur | 2 à 3 fois par semaine. |
| **Hanches et dos du cycliste (10 min)** | 10 min | débutant | Mobilité | aucun | 3 à 5 fois par semaine. |
| **Cheville et proprioception (10 min)** | 10 min | débutant | Prévention | bande_longue, chaise_mur | 3 à 5 fois par semaine. |
| **Gainage du triathlète (15 min)** | 15 min | intermédiaire | Force | aucun | 2 à 4 fois par semaine, séances courtes. |
| **Détente du soir (10 min)** | 10 min | débutant | Détente | chaise_mur | Tous les jours si tu veux. |
| **Prévention du tendon d'Achille (15 min)** | 15 min | intermédiaire | Prévention | chaise_mur, step | 2 à 3 fois par semaine, jamais sur douleur vive. |
| **Genou du coureur (20 min)** | 20 min | intermédiaire | Prévention | chaise_mur, mini_bande, step | 2 fois par semaine. |
| **Mobilité du thorax (10 min)** | 10 min | débutant | Mobilité | chaise_mur | Tous les jours si possible. |
| **Activation fessiers et hanches (10 min)** | 10 min | débutant | Avant l'effort | chaise_mur, mini_bande | Avant les séances, ou 2 à 3 fois par semaine. |
| **Renfo sans matériel (20 min)** | 20 min | intermédiaire | Force | aucun | 2 fois par semaine. |
| **Force du triathlète (30 min)** | 30 min | intermédiaire | Force | bande_longue, chaise_mur, halteres, kettlebell, mini_bande | 1 à 2 fois par semaine. |
| **Pliométrie du coureur (15 min)** | 15 min | avancé | Force | chaise_mur, step | 1 fois par semaine au maximum. |
| **Récupération au rouleau (15 min)** | 15 min | débutant | Après l'effort | balle_massage, rouleau | 2 à 4 fois par semaine, selon ton confort. |
| **Hanches souples du coureur (10 min)** | 10 min | débutant | Mobilité | chaise_mur | 3 à 4 fois par semaine. |

### Réveil 5 min

*Réveille la colonne, les hanches et les épaules sans fatiguer.*

- **Quand** : Le matin, avant le petit-déjeuner ou avant de partir.
- **Fréquence** : Tous les jours.
- **Focus** : corps entier, hanche, thorax/dos
- **Durée estimée** : environ 5 min au niveau débutant (débutant 5 min, intermédiaire 6 min, avancé 6 min)
- **Sans matériel** : oui, avec les alternatives

| Phase | Exercice | Dosage |
|---|---|---|
| activation | Jumping jacks | 1 × 20 s |
| activation | Chat-vache | 1 × 7 |
| activation | Squat to stand (touche-orteils et squat) | 1 × 6 |
| activation | Rotation du thorax à quatre pattes | 1 × 6 par côté |
| retour calme | Respiration diaphragmatique | 1 × 85 s |

### Pause bureau 5 min

*Détend la nuque et le haut du dos, sans te lever de ta chaise.*

- **Quand** : Toutes les 1 à 2 heures assis, ou après le télétravail.
- **Fréquence** : 2 à 3 fois par jour de travail assis.
- **Focus** : cou, thorax/dos, épaules
- **Durée estimée** : environ 4 min au niveau débutant (débutant 4 min, intermédiaire 5 min, avancé 5 min)
- **Sans matériel** : oui, avec les alternatives

| Phase | Exercice | Dosage |
|---|---|---|
| activation | Rentrer le menton | 1 × 7 |
| activation | Rotation du tronc assis | 1 × 6 par côté |
| principal | Extension thoracique sur chaise | 1 × 6 |
| principal | Mobilité du cou lente | 1 × 4 |
| retour calme | Étirement du trapèze (cou) | 1 × 20 s par côté |

### Avant la course (10 min)

*Chauffe les chevilles, les hanches et les fessiers, puis réveille le pied et les appuis.*

- **Quand** : Juste avant de courir, 5 à 15 minutes avant le départ.
- **Fréquence** : Avant chaque sortie course.
- **Focus** : hanche, mollet, cheville, fessiers
- **Durée estimée** : environ 10 min au niveau intermédiaire (débutant 8 min, intermédiaire 10 min, avancé 11 min)
- **Sans matériel** : oui, avec les alternatives

| Phase | Exercice | Dosage |
|---|---|---|
| activation | Cercles de chevilles | 1 × 10 par côté |
| activation | Balancier de jambe avant-arrière | 1 × 15 par côté |
| activation | Balancier latéral de jambe | 1 × 15 par côté |
| activation | Pont fessier | 1 × 15 |
| activation | Montées de genoux (A-skip) | 1 × 20 |
| principal | Sauts de cheville (pogo) | 1 × 20 |

### Après la course (10 min)

*Étire en douceur les mollets, les cuisses et les hanches, puis respire pour redescendre.*

- **Quand** : Dans l'heure qui suit la séance, ou le soir.
- **Fréquence** : Après les sorties longues ou intenses, 2 à 4 fois par semaine.
- **Focus** : mollet, quadriceps, ischios, hanche
- **Durée estimée** : environ 10 min au niveau débutant (débutant 10 min, intermédiaire 13 min, avancé 13 min)
- **Sans matériel** : oui, avec les alternatives

| Phase | Exercice | Dosage |
|---|---|---|
| principal | Étirement du mollet (jambe tendue) | 1 × 30 s par côté |
| principal | Étirement du mollet (genou fléchi, soléaire) | 1 × 30 s par côté |
| principal | Étirement du quadriceps debout | 1 × 20 s par côté |
| principal | Étirement des fléchisseurs de hanche (genou au sol) | 1 × 30 s par côté |
| retour calme | Fessier en figure 4 | 1 × 30 s par côté |
| retour calme | Chien tête en bas | 2 × 20 s |
| retour calme | Respiration diaphragmatique | 1 × 85 s |

### Avant le vélo (5 min)

*Ouvre les hanches et le dos pour tenir la position sans raideur.*

- **Quand** : Avant de monter sur le vélo.
- **Fréquence** : Avant chaque sortie vélo.
- **Focus** : hanche, bas du dos, thorax/dos
- **Durée estimée** : environ 4 min au niveau débutant (débutant 4 min, intermédiaire 5 min, avancé 5 min)
- **Sans matériel** : oui, avec les alternatives

| Phase | Exercice | Dosage |
|---|---|---|
| activation | Cercles de hanche debout | 1 × 4 par côté |
| activation | Chat-vache | 1 × 7 |
| activation | Squat to stand (touche-orteils et squat) | 1 × 6 |
| activation | Pont fessier | 1 × 10 |
| activation | Rétraction des omoplates | 1 × 8 |

### Avant la natation (5 min)

*Échauffe les épaules, ouvre le haut du dos et active les omoplates avant de nager.*

- **Quand** : Au bord du bassin ou avant de partir à la piscine.
- **Fréquence** : Avant chaque séance de natation.
- **Focus** : épaules, thorax/dos
- **Durée estimée** : environ 5 min au niveau débutant (débutant 5 min, intermédiaire 6 min, avancé 6 min)
- **Sans matériel** : oui, avec les alternatives

| Phase | Exercice | Dosage |
|---|---|---|
| activation | Moulinets de bras | 1 × 7 |
| activation | Cercles d'épaule contrôlés | 1 × 4 par côté |
| activation | Rétraction des omoplates | 1 × 8 |
| activation | Rotation du thorax à quatre pattes | 1 × 6 par côté |
| activation | Position hydrodynamique contre le mur | 1 × 20 s |
| activation | Battements de jambes sur le ventre | 1 × 15 s |

### Épaules du nageur (15 min)

*Renforce les stabilisateurs de l'épaule, ouvre le haut du dos et étire l'avant de l'épaule.*

- **Quand** : Après la natation ou un autre jour calme.
- **Fréquence** : 2 à 3 fois par semaine.
- **Focus** : épaules, thorax/dos
- **Durée estimée** : environ 14 min au niveau intermédiaire (débutant 12 min, intermédiaire 14 min, avancé 16 min)
- **Sans matériel** : oui, avec les alternatives

| Phase | Exercice | Dosage |
|---|---|---|
| activation | Cercles d'épaule contrôlés | 1 × 5 par côté |
| activation | Glissements au mur | 1 × 10 |
| principal | Rotation externe d'épaule, coude au corps | 1 × 15 par côté |
| principal | Y-T-W couché | 2 × 8 |
| principal | Face pull avec bande | 2 × 15 |
| principal | Pompe scapulaire | 2 × 12 |
| retour calme | Pectoraux dans l'encadrement de porte | 1 × 35 s |
| retour calme | Arrière d'épaule, bras croisé | 1 × 30 s par côté |

### Hanches et dos du cycliste (10 min)

*Défait la position penchée du vélo : devant de la hanche, bas du dos, haut du dos et nuque.*

- **Quand** : Après le vélo, le soir ou un jour de repos.
- **Fréquence** : 3 à 5 fois par semaine.
- **Focus** : hanche, bas du dos, thorax/dos, cou
- **Durée estimée** : environ 10 min au niveau débutant (débutant 10 min, intermédiaire 11 min, avancé 11 min)
- **Sans matériel** : oui, avec les alternatives

| Phase | Exercice | Dosage |
|---|---|---|
| activation | Chat-vache | 1 × 7 |
| activation | 90/90 de hanches | 1 × 6 par côté |
| principal | Étirement des fléchisseurs de hanche (genou au sol) | 2 × 30 s par côté |
| principal | Extension du dos allongé (sphinx) | 1 × 7 |
| principal | Livre ouvert | 2 × 6 par côté |
| retour calme | Rentrer le menton | 1 × 7 |
| retour calme | Posture de l'enfant | 1 × 40 s |

### Cheville et proprioception (10 min)

*Rend la cheville stable et mobile. Utile pour prévenir les entorses.*

- **Quand** : Avant ou après une séance, ou à la maison.
- **Fréquence** : 3 à 5 fois par semaine.
- **Focus** : cheville, pied, genou
- **Durée estimée** : environ 11 min au niveau débutant (débutant 11 min, intermédiaire 13 min, avancé 16 min)
- **Sans matériel** : oui, avec les alternatives

| Phase | Exercice | Dosage |
|---|---|---|
| activation | Alphabet avec le pied | 1 × 3 par côté |
| activation | Genou au mur (flexion de cheville) | 1 × 7 par côté |
| principal | Équilibre sur une jambe | 2 × 20 s par côté |
| principal | Marche sur les talons puis sur les pointes | 1 × 14 |
| principal | Étoile (Star Excursion) | 1 × 4 par côté |
| principal | Rotation du pied vers l'extérieur avec bande | 1 × 10 par côté |
| principal | Rotation du pied vers l'intérieur avec bande | 1 × 10 par côté |

### Gainage du triathlète (15 min)

*Un circuit de gainage pour garder un tronc stable à vélo, en course et en natation.*

- **Quand** : Un jour sans séance clé, ou après une séance facile.
- **Fréquence** : 2 à 4 fois par semaine, séances courtes.
- **Focus** : tronc/gainage, bas du dos, fessiers
- **Durée estimée** : environ 16 min au niveau intermédiaire (débutant 14 min, intermédiaire 16 min, avancé 19 min)
- **Sans matériel** : oui, avec les alternatives

| Phase | Exercice | Dosage |
|---|---|---|
| activation | Chat-vache | 1 × 10 |
| activation | Bird dog | 1 × 10 par côté |
| principal | Dead bug | 2 × 10 par côté |
| principal | Planche ventrale | 2 × 35 s |
| principal | Planche latérale | 2 × 30 s par côté |
| principal | Pont fessier sur une jambe | 1 × 10 par côté |
| principal | Position creuse (hollow hold) | 1 × 20 s |
| retour calme | Posture de l'enfant | 1 × 60 s |

### Détente du soir (10 min)

*Respiration, étirements doux et jambes surélevées pour relâcher le corps.*

- **Quand** : Le soir, 30 à 60 minutes avant de dormir.
- **Fréquence** : Tous les jours si tu veux.
- **Focus** : corps entier, bas du dos, hanche
- **Durée estimée** : environ 9 min au niveau débutant (débutant 9 min, intermédiaire 12 min, avancé 12 min)
- **Sans matériel** : oui, avec les alternatives

| Phase | Exercice | Dosage |
|---|---|---|
| activation | Respiration diaphragmatique | 1 × 85 s |
| principal | Livre ouvert | 1 × 6 par côté |
| principal | Essuie-glace couché | 1 × 7 par côté |
| retour calme | Posture de l'enfant | 1 × 40 s |
| retour calme | Fessier en figure 4 | 1 × 30 s par côté |
| retour calme | Jambes au mur | 1 × 125 s |

### Prévention du tendon d'Achille (15 min)

*Renforce lentement mollet et pied. Si le tendon fait mal depuis plusieurs jours, parles-en à un kiné.*

- **Quand** : Un jour sans course intense, ou après une sortie facile.
- **Fréquence** : 2 à 3 fois par semaine, jamais sur douleur vive.
- **Focus** : mollet, cheville, pied
- **Durée estimée** : environ 15 min au niveau intermédiaire (débutant 12 min, intermédiaire 15 min, avancé 17 min)
- **Sans matériel** : oui, avec les alternatives

| Phase | Exercice | Dosage |
|---|---|---|
| activation | Genou au mur (flexion de cheville) | 1 × 10 par côté |
| principal | Montées sur pointes (jambe tendue) | 1 × 15 |
| principal | Montées sur pointes (genou fléchi) | 2 × 15 |
| principal | Descente lente du talon sur marche | 1 × 15 par côté |
| principal | Pied court | 1 × 10 par côté |
| retour calme | Étirement du mollet (jambe tendue) | 1 × 40 s par côté |
| retour calme | Étirement du mollet (genou fléchi, soléaire) | 1 × 40 s par côté |

### Genou du coureur (20 min)

*Renforce les fessiers et les cuisses pour mieux guider le genou. Si le genou fait mal à l'effort, demande un avis.*

- **Quand** : Un jour sans course intense.
- **Fréquence** : 2 fois par semaine.
- **Focus** : genou, fessiers, hanche, quadriceps
- **Durée estimée** : environ 22 min au niveau intermédiaire (débutant 19 min, intermédiaire 22 min, avancé 23 min)
- **Sans matériel** : oui, avec les alternatives

| Phase | Exercice | Dosage |
|---|---|---|
| activation | Coquillage (ouverture du genou) | 1 × 15 par côté |
| activation | Pont fessier avec mini-bande | 1 × 12 |
| principal | Marche latérale avec mini-bande | 2 × 10 par côté |
| principal | Pont fessier sur une jambe | 1 × 10 par côté |
| principal | Descente de marche contrôlée | 2 × 10 par côté |
| principal | Chaise contre le mur | 2 × 40 s |
| principal | Planche latérale | 1 × 30 s par côté |
| retour calme | Étirement du quadriceps debout | 1 × 30 s par côté |
| retour calme | Fessier en figure 4 | 1 × 40 s par côté |

### Mobilité du thorax (10 min)

*Rotations et ouvertures du haut du dos, avec une respiration lente.*

- **Quand** : Après une séance ou le soir.
- **Fréquence** : Tous les jours si possible.
- **Focus** : thorax/dos, épaules
- **Durée estimée** : environ 9 min au niveau débutant (débutant 9 min, intermédiaire 11 min, avancé 11 min)
- **Sans matériel** : oui, avec les alternatives

| Phase | Exercice | Dosage |
|---|---|---|
| activation | Chat-vache | 1 × 7 |
| activation | Rotation du thorax à quatre pattes | 2 × 6 par côté |
| principal | Livre ouvert | 2 × 6 par côté |
| principal | Enfiler l'aiguille | 2 × 6 par côté |
| principal | Glissements au mur | 1 × 7 |
| retour calme | Extension thoracique sur chaise | 1 × 6 |
| retour calme | Respiration diaphragmatique | 1 × 85 s |

### Activation fessiers et hanches (10 min)

*Réveille les fessiers pour mieux stabiliser le bassin.*

- **Quand** : Avant une séance de course ou de vélo.
- **Fréquence** : Avant les séances, ou 2 à 3 fois par semaine.
- **Focus** : fessiers, hanche, genou
- **Durée estimée** : environ 10 min au niveau débutant (débutant 10 min, intermédiaire 12 min, avancé 12 min)
- **Sans matériel** : oui, avec les alternatives

| Phase | Exercice | Dosage |
|---|---|---|
| activation | Cercles de hanche debout | 1 × 4 par côté |
| activation | Pont fessier avec mini-bande | 2 × 8 |
| activation | Coquillage (ouverture du genou) | 1 × 10 par côté |
| activation | Abduction à quatre pattes | 2 × 8 par côté |
| activation | Marche du monstre | 1 × 7 par côté |

### Renfo sans matériel (20 min)

*Un circuit complet avec ton poids du corps : jambes, fessiers, haut du corps, tronc.*

- **Quand** : Un jour calme, pas la veille d'une séance importante.
- **Fréquence** : 2 fois par semaine.
- **Focus** : corps entier, fessiers, tronc/gainage
- **Durée estimée** : environ 21 min au niveau intermédiaire (débutant 18 min, intermédiaire 21 min, avancé 24 min)
- **Sans matériel** : oui, avec les alternatives

| Phase | Exercice | Dosage |
|---|---|---|
| activation | Squat to stand (touche-orteils et squat) | 1 × 8 |
| activation | Pont fessier | 1 × 15 |
| principal | Squat au poids du corps | 2 × 12 |
| principal | Fente arrière | 1 × 10 par côté |
| principal | Pont fessier sur une jambe | 1 × 10 par côté |
| principal | Pompes | 2 × 10 |
| principal | Superman alterné | 1 × 10 par côté |
| principal | Planche ventrale | 2 × 35 s |
| principal | Planche latérale | 2 × 30 s par côté |
| retour calme | Étirement des fléchisseurs de hanche (genou au sol) | 1 × 40 s par côté |
| retour calme | Posture de l'enfant | 1 × 60 s |

### Force du triathlète (30 min)

*Séance de force avec charge légère à moyenne : jambes, dos, poussée et gainage.*

- **Quand** : Un jour sans séance clé, en dehors de la veille d'une compétition.
- **Fréquence** : 1 à 2 fois par semaine.
- **Focus** : corps entier, fessiers, tronc/gainage, thorax/dos
- **Durée estimée** : environ 30 min au niveau intermédiaire (débutant 22 min, intermédiaire 30 min, avancé 33 min)
- **Sans matériel** : oui, avec les alternatives

| Phase | Exercice | Dosage |
|---|---|---|
| activation | Squat to stand (touche-orteils et squat) | 1 × 8 |
| activation | Pont fessier avec mini-bande | 1 × 12 |
| activation | Rétraction des omoplates | 1 × 12 |
| principal | Squat goblet | 3 × 10 |
| principal | Soulevé de terre roumain | 3 × 10 |
| principal | Rowing haltère à un bras | 1 × 10 par côté |
| principal | Pompes | 3 × 10 |
| principal | Pallof press (anti-rotation) | 2 × 10 par côté |
| principal | Planche latérale | 2 × 30 s par côté |
| retour calme | Étirement des fléchisseurs de hanche (genou au sol) | 1 × 40 s par côté |
| retour calme | Pectoraux dans l'encadrement de porte | 1 × 35 s |
| retour calme | Fessier en figure 4 | 1 × 40 s par côté |

### Pliométrie du coureur (15 min)

*Sauts courts pour la réactivité. Pour sportifs déjà solides, sans douleur au tendon ou au genou.*

- **Quand** : Sur des jambes fraîches, jamais après une séance dure.
- **Fréquence** : 1 fois par semaine au maximum.
- **Focus** : mollet, quadriceps, cheville
- **Durée estimée** : environ 15 min au niveau avancé (débutant 12 min, intermédiaire 14 min, avancé 15 min)
- **Sans matériel** : non

| Phase | Exercice | Dosage |
|---|---|---|
| activation | Cercles de chevilles | 1 × 10 par côté |
| activation | Montées de genoux (A-skip) | 1 × 20 |
| activation | Pont fessier | 1 × 20 |
| principal | Sauts de cheville (pogo) | 1 × 23 |
| principal | Sauts latéraux (patineur) | 1 × 12 par côté |
| principal | Squat sauté | 1 × 9 |
| principal | Saut sur step | 2 × 7 |
| retour calme | Étirement du mollet (jambe tendue) | 1 × 40 s par côté |
| retour calme | Étirement du quadriceps debout | 1 × 30 s par côté |

### Récupération au rouleau (15 min)

*Automassage doux pour le confort. Pas de pression forte, pas sur une zone blessée.*

- **Quand** : Le soir d'une grosse séance ou le lendemain.
- **Fréquence** : 2 à 4 fois par semaine, selon ton confort.
- **Focus** : mollet, quadriceps, ischios, fessiers, pied
- **Durée estimée** : environ 15 min au niveau débutant (débutant 15 min, intermédiaire 21 min, avancé 21 min)
- **Sans matériel** : non

| Phase | Exercice | Dosage |
|---|---|---|
| principal | Rouleau sur les mollets | 2 × 40 s par côté |
| principal | Rouleau sur les quadriceps | 2 × 40 s par côté |
| principal | Rouleau sur les ischios | 1 × 40 s par côté |
| principal | Rouleau sur les fessiers | 2 × 40 s par côté |
| retour calme | Balle sous le pied | 1 × 40 s par côté |
| retour calme | Respiration diaphragmatique | 1 × 85 s |

### Hanches souples du coureur (10 min)

*Ouvre les hanches et assouplit les fessiers et l'avant des cuisses.*

- **Quand** : Après une séance ou un jour de repos.
- **Fréquence** : 3 à 4 fois par semaine.
- **Focus** : hanche, fessiers, quadriceps
- **Durée estimée** : environ 10 min au niveau débutant (débutant 10 min, intermédiaire 11 min, avancé 11 min)
- **Sans matériel** : oui, avec les alternatives

| Phase | Exercice | Dosage |
|---|---|---|
| activation | Cercles de hanche debout | 1 × 4 par côté |
| activation | Fente du grimpeur avec rotation | 1 × 4 par côté |
| principal | 90/90 de hanches | 2 × 6 par côté |
| principal | Squat profond tenu | 1 × 30 s |
| retour calme | Étirement des fléchisseurs de hanche (genou au sol) | 2 × 30 s par côté |
| retour calme | Fessier en figure 4 | 1 × 30 s par côté |
| retour calme | Adducteurs en grenouille | 1 × 30 s |

## 15. Choix faits (pour traçabilité)

- Type `automassage` ajouté aux types demandés, car l'ancien fichier contenait 8 exercices d'automassage (rouleau, balle, pistolet).
- Les zones « cuisse », « lombaire » et « tronc » de l'ancien fichier sont devenues quadriceps ou ischios, bas du dos, tronc/gainage.
- Les anciens élastiques « 10/20/30 kg » deviennent des bandes de résistance légère, moyenne et forte. Un kilo ne dit rien sur la vraie tension d'une bande.
- `tapis` et `coussin` sont du confort : ils sont en `materiel_optionnel` et n'excluent jamais un exercice.
- `chaise_mur` est considéré comme disponible dans presque toutes les maisons. Un indicateur `courant_a_la_maison` le dit.
- Les tendons (Achille) : les montées de mollet lentes sont proposées en prévention. Douleur persistante : avis d'un kiné.
- Les durées estimées sont des repères, pas un chronomètre précis.
