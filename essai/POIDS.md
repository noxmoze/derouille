# Poids réel des 134 exercices en essai

## Mesure du lot final

Commande : `node tests/estimate-size.cjs essai/index.html`.

HTML autonome : **11 068 052 octets**, soit **11,068 Mo** (Mo décimaux).
Projection historique depuis le lot de 18 : **11 712 814 octets**.
Le fichier final est **644 762 octets plus petit** que la projection.
Marge réelle sous le plafond de 15 000 000 octets : **3 931 948 octets**.
Le build refuse toujours un HTML de 15 000 000 octets ou plus.

| Partie embarquée | Octets |
|---|---:|
| GLB compressé zlib puis base64 | 2 054 180 |
| Affiches centrales, deux thèmes | 3 915 392 |
| Vues de repli, deux angles supplémentaires | 3 417 852 |
| Syntaxe JSON des affiches | 18 993 |
| three.js, GLTFLoader, moteur et fflate | 629 309 |
| Catalogue JSON hors images et GLB | 513 425 |
| Reste de l’application, CSS, données coach, licences et balises | 518 901 |
| **Total** | **11 068 052** |

Le lot contient **134 exercices, 204 clips, 434 positions avec miroirs et 19 accessoires**.
Le GLB original fait **6 294 424 octets**.
Le flux zlib réellement embarqué fait **1 540 633 octets** avant base64.
La décompression restitue exactement les octets du GLB de cao.
SHA-256 GLB : `8dbde25be9c02126989633259fc210814f497a086851d0795d2258bb3c227868`.

Attribution esbuild : three.js et loaders **611 307 octets**, fflate **4 194**, moteur **13 796**, enveloppe **12**.
Attribution brute du GLB avant compression : animations binaires **1 937 572 octets**, animations et métadonnées JSON associées **3 832 345**, géométrie partagée et reste **524 507**.
Ce dernier découpage est une attribution via sérialisation des tables. Ce n’est pas une ventilation du flux zlib.

## Économies et fidélité

La compression zlib sans perte déjà en place suffit. Aucun nouvel abaissement de qualité n’est nécessaire.
Les affiches centrales restent en 256 px. Les deux angles de repli restent en 128 px.
three.js et fflate restent embarqués en JavaScript. Aucun wasm, aucun fetch et aucun changement de CSP.
Les accessoires restent partagés entre les clips. Aucun GLB d’animation n’est retouché.

Les pistes de la projection restent non appliquées :
- WebP plus agressif ou angles de repli en 96 px : gain possible sur les images, mais perte de netteté.
- `KHR_mesh_quantization` : gain limité sur la géométrie, contrôle des contacts et normales nécessaire côté cao.
- Élagage ou rééchantillonnage des clés : réservé à cao après contrôle de la fidélité des mouvements.

## Notes d’intégration

`visage_visible` est désormais la plus faible part vue de l’œil et de la bouche aux pics. Ce n’est plus l’ancienne mesure sur sept points.
Les champs `repere_camera.visibilite` s’ajoutent au format 3 sans supprimer les anciens champs.
La conversion des cibles de caméra Blender reste `(x,z,-y)`. Les miroirs portent déjà caméra et orange.

Le tapis importé est agrandi uniquement pour superman et son miroir et pour les adducteurs en grenouille. La géométrie est clonée par scène, sans modifier les os ni le GLB. Les trois clips sont vérifiés sur les sommets réels de toutes leurs images. La corde à sauter reste animée uniquement par le GLB.

Pour le contrôle UX : bouche à 10–12 px sur quelques vues, orange à 51 % au balancier latéral et main libre du grimpeur avec rotation hors cible sans contact. Les captures dans la vraie page servent au jugement. Aucun défaut d’animation n’est corrigé côté dev.
