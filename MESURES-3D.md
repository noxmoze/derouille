# Dérouille — mesures et livraison de la mascotte 3D

## Périmètre

Six exercices 3D et dix clips avec miroirs. Les 128 autres exercices gardent leur SVG. Un seul HTML autonome. Aucun fetch. CSP du fichier publié inchangée. Aucun changement de main ni publication dans cette carte.

## Mesures réelles

Chromium headless, file://, hors ligne, 375×812, DPR 1. ANGLE/Vulkan SwiftShader Device (Subzero). **Rendu logiciel, sans GPU. Ces chiffres ne prédisent pas les performances d’un téléphone.**

Une ouverture froide par exercice et thème dans un contexte vierge. Délai du clic d’ouverture de la fiche au premier rendu WebGL, affiche fixe visible pendant la préparation. Puis échantillon de 5 secondes de rendu dans une vraie séance. Le temps de première image fixe n’a pas été instrumenté séparément.

| Exercice | Thème | Premier rendu 3D froid | Images/s en séance |
|---|---|---:|---:|
| squat-poids-du-corps | light | 2604 ms | 10.7 |
| etirement-flechisseurs-hanche | light | 1811 ms | 11.9 |
| nordic-hamstring-assiste | light | 1527 ms | 12.3 |
| bird-dog | light | 1527 ms | 11.5 |
| planche-laterale | light | 1446 ms | 7.6 |
| rotation-thoracique-quatre-pattes | light | 2382 ms | 8.9 |
| squat-poids-du-corps | dark | 2016 ms | 11.2 |
| etirement-flechisseurs-hanche | dark | 1565 ms | 11.2 |
| nordic-hamstring-assiste | dark | 1605 ms | 7.5 |
| bird-dog | dark | 1726 ms | 8.4 |
| planche-laterale | dark | 3118 ms | 7.1 |
| rotation-thoracique-quatre-pattes | dark | 3285 ms | 7.4 |

Premier rendu 3D : 1.45 à 3.28 s, médiane 1.77 s. Fluidité moyenne des douze échantillons : 9.6 images/s. Le seuil indicatif d’ux de 1,5 s n’est pas atteint partout en rendu logiciel. Ne pas présenter ces mesures comme une validation sur téléphone.

Le modèle conserve environ 8 142 triangles, avec des appels supplémentaires pour les ombres et le sol. Les nombres exacts par exercice sont dans `measurements.json`.

## Poids et estimation des 134 exercices

HTML courant : **2,166,285 octets**, soit 2.17 Mo décimaux. Modèle : 460 908 octets. Les affiches centrales font 256 px en WebP fixe q72. Les angles supplémentaires sans WebGL font 128 px en WebP fixe q60. Deux thèmes et chaque position sont disponibles. Aucune boucle WebP.

Estimation extrapolée : **environ 14,87 Mo pour les 134 exercices**, sous le plafond de 15 Mo mais avec une marge limitée. Elle extrapole les 204 clips avec miroirs, les 434 positions déclarées dans les données du coach et seize accessoires de 25 Ko et 1 Ko de métadonnées chacun. Elle compte le base64, les buffers d’animation, leur JSON et la croissance du catalogue embarqué hors du GLB. La marge estimée n’est que de 134 Ko. Elle suppose une complexité et une compressibilité proches du pilote. Ce n’est pas la mesure d’un lot qui n’existe pas encore. Le build bloque tout HTML de 15 000 000 octets ou plus. Si les futurs accessoires ou clips grossissent, refaire l’estimation avant de lancer le gros lot.

`node tests/estimate-size.cjs` produit le détail en octets dans `evidence/3d/size-estimate.json`. Le test de poids a d’abord échoué à 18,65 Mo avec tous les angles en 256 px. Les seuls angles de repli ont été allégés. La scène 3D et les affiches centrales n’ont pas perdu en définition.

## Conformité et décisions

- Ombres PCFSoftShadowMap et paramètres d’ux. Tapis arrondi avec face supérieure exactement y=0 pour les postures au sol. Grille 12 %.
- Caméra calculée sur tous les frames à 12 Hz et les temps de clés. Les sommets projetés sont utilisés, pas les coins d’une boîte monde trop large. Occupation réelle vérifiée entre 70 et 80 % sur les six clips. Rotation ±60° et recentrage.
- Repères de caméra et membres orange lus dans les extras format 2. Le miroir ne ré-inverse pas une caméra déjà inversée dans les données.
- Éclairage identique dans les deux thèmes. Remplissage intensité 0,8 en (2,2,4). Brouillard couleur du fond de 6 à 14 m. Label textuel du côté actif.
- Tempo tiré du dosage pour les répétitions. Pause douce de 0,4 s au pic du mouvement. Ralenti ×0,5 indépendant du minuteur.
- Sans WebGL, les gestes horizontaux choisissent trois vues fixes pré-rendues. Le pas à pas change réellement de pose. En mouvement réduit, une rotation volontaire permet une 3D statique, sans lancer l’auto. Les gestes verticaux gardent le défilement.
- La relecture indépendante a signalé deux défauts, reproduits avant correction : changement de côté qui coupait l’auto et affiche cachée après resynchronisation du mode réduit. Les deux tests de régression sont présents et passent.

## Tests et sorties réelles

`npm test` inclut les tests unitaires, les parcours existants, les cas SVG et 36 cas 3D (6 exercices × 3 tailles × 2 thèmes), file:// hors ligne, avec contrôle de la console, du réseau, des côtés, des ombres, du tapis, de la caméra, du pas à pas, du ralenti, du recentrage, des replis et de la copie autonome. La batterie historique `revue/lancer-tout.sh` complète les sondes de données, l’accessibilité et les parcours.

Résultats finaux réels : npm test, 43 tests unitaires / 0 échec, 24 cas SVG et 36 cas 3D. Batterie revue : 180 PASS / 0 FAIL. Console 0 et réseau 0. Sonde du lot suivant : 26 clips PASS.

Les assertions historiques de géométrie SVG ont été remplacées par une vérification d’image fixe ou de vraie scène 3D pour les exercices migrés. Aucun faux SVG caché n’a été ajouté pour faire passer les tests. L’ancien seuil de 1,5 Mo du test de revue est remplacé par le budget de 15 Mo validé pour la 3D. La batterie finale est archivée dans `npm-test-final.log` et `revue-final.log` avec les résultats bruts. Firefox et WebKit sont absents de cet environnement et ne sont pas déclarés testés.

## Reconstruire un autre lot

```sh
npm ci
npx playwright install chromium
npm run build -- --glb /chemin/mascotte.glb --clips /chemin/clips.json --output /chemin/Derouille.html
```

Cette commande lit les chemins en paramètres et fabrique un seul fichier, pour le téléchargement comme pour la page en ligne. Elle ne modifie pas `index.html`. Les affiches sont régénérées depuis la même scène headless et sont mises en cache par contenu. `python3 build.py` reste une entrée compatible qui transmet les mêmes paramètres.

## Compatibilité du lot suivant (format 3)

Le lot livré ensuite par cao contient en réalité 18 exercices, 26 clips et 16 accessoires. GLTFLoader.parse charge son GLB de 1 086 940 octets. La sonde `tests/cao-compatibility.cjs` a rendu les 26 clips avec console 0 et réseau 0. Le moteur accepte les formats 2 et 3, lit `cao_meta` même si c’est une chaîne JSON, filtre les accessoires par clip, réinitialise les membres non orange et convertit la cible caméra Blender en `(x,z,-y)`. Les miroirs ne sont pas retournés une seconde fois. Le tapis importé remplace le tapis synthétique. Le cadrage exclut aussi les descendants des accessoires cachés (Group glTF), avec un test sur toute l’union des images. Ce défaut a été reproduit avant correction puis corrigé par traverseVisible. Le champ `libelle_cote` est utilisé pour les diagonales. Le cadrage automatique affine la cible projetée à partir du repère converti pour conserver 75 % d’occupation.

Cette vérification de compatibilité ne branche pas le nouveau lot dans le HTML livré. L’intégration du lot et sa publication d’essai restent dans la carte suivante. Pour refaire la sonde :

```sh
node tests/cao-compatibility.cjs /chemin/mascotte.glb /chemin/clips.json
```

## Captures et limites

Six captures de vraies séances à 375 px : squat, étirement des fléchisseurs de hanche et bird dog, clair et sombre. Fichiers `seance-375-*.png`. Captures de repli réductions de mouvement et sans WebGL jointes dans l’archive de preuves.

Les caméras fournies par ce lot montrent encore le visage du bird dog derrière le bras au pic du mouvement, défaut déjà noté par ux. Les repères livrés par cao sont respectés sans redessiner son clip. La carte suivante branche le lot pilote corrigé et son matériel. Les couleurs, les appuis et les performances réelles sur iPhone et Android restent à éprouver sur les téléphones. Aucune promesse de validation sur appareil physique.
