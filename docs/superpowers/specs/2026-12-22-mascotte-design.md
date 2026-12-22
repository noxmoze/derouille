# Mascotte 3D dans Dérouille

La carte t_3b05b898 et le verdict d’ux t_4073a4d5 constituent la conception approuvée. Aucune publication ni fusion sur main dans cette carte.

## Architecture

Restaurer les sources du prototype, vérifiées identiques au HTML publié sauf renommage Dérouille. Un module `mascotte.js` partage sa scène entre le rendu headless de construction et les joueurs en fiche et séance. Le module est regroupé avec three.js et GLTFLoader dans un script classique embarqué. Un catalogue inline contient le GLB base64, les clips et les affiches. Aucun fetch. La CSP est inchangée.

`art()` délègue seulement les exercices présents au catalogue. Les autres restent intégralement en SVG. Les vignettes sont des WebP fixes. Les joueurs limitent les contextes WebGL aux figures visibles. Ils sont détruits à la navigation et suspendus en pause, hors écran et en arrière-plan.

## Réglages d’ux

Ombres PCFSoftShadowMap, carte 1024, caméra ±2 m, bias −0.0005, normalBias 0.02, radius 4. ShadowMaterial à y=0, opacité 0.28 en clair et 0.45 en sombre. Tapis arrondi 0.75×1.9 m, rayon 0.04, face haute y=0. Clair : tapis #BFD3D8, sol #E4E7E3. Sombre : tapis #2F4048, sol #3A4348. Grille 12 %.

Caméra FOV 38°, union des boîtes de toutes les images du clip, occupation visée 75 %, marge minimale 8 %. Les angles des extras ont priorité sur clips.json. Rotation ±60° et recentrage. Éclairage constant, remplissage intensité 0.8 en (2,2,4), fog couleur du fond de 6 à 14 m. Orange format 2 depuis materiaux_orange et orange.a. Étiquette textuelle du côté actif.

Lecture douce et pause finale 0.4 s, bouton Ralenti ×0,5. Zone carrée plafonnée à 560 px et 60vh. Respect du défilement vertical au toucher.

## Replis et construction

Mouvement réduit : affiche fixe et commandes pas à pas. Rotation manuelle permet une vue 3D statique si WebGL existe. Sans WebGL : poses fixes rendues à la construction et rotation parmi des vues fixes pré-rendues. Aucune animation automatique ni faux rendu SVG d’un clip.

`npm run build -- --glb CHEMIN --clips CHEMIN --output CHEMIN` produit un unique HTML. Les défauts désignent le lot courant versionné. Le même fichier sert à la page en ligne et au téléchargement. Le build vérifie les identifiants, animations, assets autonomes et poids maximal 15 000 000 octets.

## Vérification

TDD ciblé sur catalogue, format 2, caméra, sélection du côté, replis et commandes. Puis npm test et batterie revue complète une fois sur la version finale. Tests file:// hors ligne aux trois dimensions 375×812, 768×1024, 1280×800 en clair et sombre. Captures de séance des trois exercices demandés. Mesures du premier rendu et des images/s en SwiftShader explicitement logiciel. Poids 134 exercices estimé depuis les vrais buffers et affiches, sans prétendre mesurer un téléphone.
