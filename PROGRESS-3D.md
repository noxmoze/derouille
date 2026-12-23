# SDD ledger — plan: docs/superpowers/plans/2026-12-22-mascotte.md

Conception déjà tranchée par la carte et ux. Exécution native sans nouvelle question conformément au brief.

Pre-flight: art() consomme le catalogue de build et les affiches. Identifiants identiques à coach/exercices.json. `sync()` partage les garde-fous du lecteur SVG existant.

Task 1: complete. Tests catalogue 0/4 puis 4/4. Sources restaurées depuis le prototype. Comparaison exacte avec index.html publié : seulement quatre lignes de renommage, reportées dans les sources. Aucune source plus récente ni AGENTS.md dans le dépôt initial.
Task 2: complete. Test moteur absent RED, puis smoke 2 cas GREEN. Repli sans WebGL : RED sur destruction d’un joueur fixe sans méthode dispose, cause confirmée par pageerror, puis GREEN. Tapis : RED sur classification par hauteur de l’union qui excluait le genou au sol, corrigé par posture_base. Cadrage : RED 65,4 % avec AABB puis GREEN par support projeté de tous les sommets sur tous les frames et recentrage perspective. Tempo dosage RED puis GREEN.

Ruling: Les angles sans WebGL sont trois vues fixes pré-rendues (−60°, 0°, +60°). Le mouvement réduit montre l’affiche et peut activer une 3D statique à la première rotation volontaire. Pas de lecture automatique.
Ruling: Les affiches centrales font 256 px et les deux angles supplémentaires 128 px. Ce sont des WebP fixes, deux thèmes, chaque position et trois angles. Cela maintient la lecture pas à pas et la rotation sans WebGL tout en gardant la projection de poids sous 15 Mo. Les séances WebGL restent à résolution native plafonnée DPR 1,5.
Ruling: Le test historique review-visual exigeait du SVG pour le nordic. Il teste désormais ses affiches et son animation 3D réelle avec tapis. La géométrie des accessoires du lot actuel n’est pas modifiée. Le lot avec matériel relève de la carte suivante.

Final review: deux findings importants. Les tests de conservation de l’auto au changement de côté et de visibilité du poster après resynchronisation du mode réduit ont échoué avant correction puis passé après correction. Aucun mineur reporté.

Task 3: mesures et six captures de séance livrées dans evidence/3d. Premier rendu logiciel 1,45–3,28 s, moyenne 9,6 images/s sur douze échantillons de 5 s. Estimation de poids testée RED à 18,65 Mo puis GREEN sous 15 Mo après réduction des seuls angles de repli. npm test final : 43 tests unitaires, 24 cas SVG et 36 cas 3D, console 0. Le lot format 3 est vérifié sur 26 clips. Le cadrage des accessoires cachés a été corrigé après un test RED (mur invisible encore compté à 2,4 m). La batterie de revue finale est terminée sur le HTML définitif : 180 PASS, 0 FAIL.

Ruling: les anciennes assertions exigeant du SVG sur un exercice désormais 3D vérifient son affiche ou son vrai modèle. Le budget historique de 1,5 Mo est remplacé par le budget approuvé de 15 Mo. Les autres contrôles sont conservés.

Construction avec paramètres absolus et un chemin de sortie contenant un espace : résultat identique au défaut, SHA-256 a1292c25fc542beab1374812bfb9dcc619e17e3833d985ff54b2a49a3b8bbc25.

Aucune modification de index.html, aucun merge, aucune publication. La branche de travail seule sera poussée.
