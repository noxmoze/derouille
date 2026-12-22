# SDD ledger — plan: docs/superpowers/plans/2026-12-22-mascotte.md

Conception déjà tranchée par la carte et ux. Exécution native sans nouvelle question conformément au brief.

Pre-flight: art() consomme le catalogue de build et les affiches. Identifiants identiques à coach/exercices.json. `sync()` partage les garde-fous du lecteur SVG existant.

Task 1: complete. Tests catalogue 0/4 puis 4/4. Sources restaurées depuis le prototype. Comparaison exacte avec index.html publié : seulement quatre lignes de renommage, reportées dans les sources. Aucune source plus récente ni AGENTS.md dans le dépôt initial.
Task 2: in progress. Test moteur absent RED, puis smoke 2 cas GREEN. Repli sans WebGL : RED sur destruction d’un joueur fixe sans méthode dispose, cause confirmée par pageerror, puis GREEN. Tapis : RED sur classification par hauteur de l’union qui excluait le genou au sol, corrigé par posture_base. Cadrage : RED 65,4 % avec AABB puis GREEN par support projeté de tous les sommets sur tous les frames et recentrage perspective. Tempo dosage RED puis GREEN.

Ruling: Les angles sans WebGL sont trois vues fixes pré-rendues (−60°, 0°, +60°). Le mouvement réduit montre l’affiche et peut activer une 3D statique à la première rotation volontaire. Pas de lecture automatique.
Ruling: Les affiches font 256 px et sont WebP fixes, deux thèmes, chaque position et trois angles. Cela maintient la lecture pas à pas et la rotation sans WebGL tout en gardant la projection de poids sous 15 Mo. Les séances WebGL restent à résolution native plafonnée DPR 1,5.
Ruling: Le test historique review-visual exigeait du SVG pour le nordic. Il teste désormais ses affiches et son animation 3D réelle avec tapis. La géométrie des accessoires du lot actuel n’est pas modifiée. Le lot avec matériel relève de la carte suivante.

Aucune modification de index.html, aucun merge, aucune publication. La branche de travail seule sera poussée.
