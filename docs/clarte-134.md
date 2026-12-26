# Lot final « Clair en 5 secondes » — 134 exercices

## Contrat et plan

La conception vient de la spec ux t_f0a99882 et de l'amendement A6. Aucun redesign. La page principale reste inchangée. Seule `essai/index.html` sera publiée.

1. Intégrer sans retouche le GLB et clips.json finaux de cao t_83d3522a.
2. Garder les surcouches génériques des 134 exercices et brancher les contacts, étapes, suivi, zones et caméras livrés pour les 204 clips.
3. Faire suivre les badges anatomiques par `travail_zone` quand le halo porte sur un os central. Le halo continue de suivre `zone.os`. Le banc `acc_banc` est découvert par le mécanisme générique d'accessoires.
4. Conserver le cadrage A6 sur le cycle entier. La proposition cao de limiter la boîte du mur à 0,06 m n'est pas appliquée car elle contredit la garantie A6 du corps et des accessoires entiers. Mur et chaise restent transparents. Le banc reste le matériau fourni.
5. Lancer une seule batterie complète finale : npm test, compatibilité cao sur 204 clips, batterie revue. Archiver les sorties réelles.
6. Publier l'essai par PR. Contrôler HTTP 200, SHA servi identique, CSP et principale inchangées. Parcours 375 px et file:// hors ligne.
7. Transmettre à ux pour son contrôle unique sur les 134 exercices et la comparaison à la mesure initiale. Ne pas déclarer l'objectif atteint avant sa mesure.

## Matériel et données du coach

Aucune modification du texte du coach ni de sa taxonomie matériel. Le hip thrust utilise bien le nouveau banc dans la scène. Les libellés de matériel déjà présents restent disponibles en dehors de la tuile. Ils ne doivent pas fournir les réponses au test à l'aveugle.

## Extension vidéo demandée pendant l'exécution

Capturer 27 MP4 anonymisés de 5 secondes à 375 px : les 15 clips du pilote et les mêmes 12 témoins de la re-mesure A6, graine 24122026. Ne montrer que la tuile 3D, sans nom ni étiquette du côté, avec les surcouches G/D autorisées. Les images fixes gardent les 6 instants répartis sur le cycle pour permettre la comparaison initiale.

Les vidéos sont des rendus déterministes de 100 images à 20 images/s. Le temps est calculé avec `Mascotte.clipTime` et le tempo débutant du coach, comme la lecture normale de l'application. Elles montrent les cinq premières secondes depuis le départ, sans accélérer un cycle entier pour le faire tenir dans la vidéo. La capture n'est pas une mesure de performances du téléphone. Les fondus des anneaux sont stabilisés par le mode capture. La clé privée ne doit jamais être communiquée aux relecteurs aveugles.

Ux compare images et vidéos point par point avec des lecteurs capables d'observer le mouvement. Ux détermine si les images sous-estiment le geste et amende le protocole si les vidéos font nettement mieux.

## Limites connues de l'entrée cao

Le pré-test cao donne 22/46 clips avec les quatre points justes, dont 29/46 pour le geste. Il ne valide pas le seuil demandé. Le rendu final de la page, avec ses surcouches, est l'objet du contrôle ux. Une mauvaise animation ne se corrige pas en annonçant un test technique vert.
