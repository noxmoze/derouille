# Poids réel de la bêta « Clair en 5 secondes »

Commande : `node tests/estimate-size.cjs essai/index.html`.

HTML autonome : **12 358 844 octets**.
Marge réelle sous le plafond de 15 000 000 octets : **2 641 156 octets**.
Le build refuse un HTML de 15 000 000 octets ou plus.
Le test de poids suit ce plafond contractuel. L’ancienne réserve arbitraire de 3 Mo ne s’applique plus aux surcouches.

SHA-256 HTML : `369d2a41e0bcc84001fcac42438e1f86196e6f55a1cf36587d0718d030ceae85`.

| Partie embarquée | Octets |
|---|---:|
| GLB compressé zlib puis base64 | 2 061 456 |
| Affiches centrales, deux thèmes | 4 612 104 |
| Vues de repli, deux angles supplémentaires | 4 029 008 |
| Syntaxe JSON des affiches | 18 993 |
| three.js, GLTFLoader, moteurs de scène et fflate | 649 795 |
| Catalogue JSON hors images et GLB | 467 028 |
| Reste de l’application, CSS, données coach, licences et balises | 520 460 |
| **Total** | **12 358 844** |

Le lot contient **134 exercices, 204 clips, 434 positions avec miroirs et 19 accessoires**.
Le GLB original livré par cao fait **6 353 828 octets**. Il n’est pas retouché.
SHA-256 GLB : `683214ed19ff51370a4ff62a119c94771c95dcc25f37fb289c5dd38e9657246e`.
La compression zlib sans perte restitue exactement ces octets.

Les affiches centrales restent en 256 px. Les deux angles de repli restent en 128 px.
three.js et fflate restent embarqués en JavaScript. Aucun wasm, aucun fetch et aucun changement de CSP.

Les surcouches sont calculées dans la page. Les extras du pilote restent facultatifs pour les autres exercices.
Le hip thrust utilise la caméra de profil fixée par ux. La caméra originale de dos reste disponible dans les images de comparaison du test.
Voir `docs/clarte-pilote.md` pour les contrats et les commandes de vérification.

La mesure est faite en Chromium avec SwiftShader. Elle ne constitue pas un test de fluidité sur téléphone physique.
