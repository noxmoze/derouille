# Poids réel de la bêta « Clair en 5 secondes » — lot cao final

Commande : `node tests/estimate-size.cjs essai/index.html`.

HTML autonome : **11 886 850 octets**. Marge réelle sous le plafond de 15 000 000 octets : **3 113 150 octets**.
Le build refuse un HTML de 15 000 000 octets ou plus.

SHA-256 HTML : `f495a743ee71b9ecf659cf70f686e8f3da3213d679f934dea192f3642feeb2b3`.

| Partie embarquée | Octets |
|---|---:|
| GLB compressé zlib puis base64 | 1 629 312 |
| Affiches centrales, deux thèmes | 4 182 764 |
| Vues de repli, deux angles supplémentaires | 4 158 972 |
| Syntaxe JSON des affiches | 18 993 |
| three.js, GLTFLoader, moteurs de scène et fflate | 650 213 |
| Catalogue JSON hors images et GLB | 725 171 |
| Reste de l’application, CSS, données coach, licences et balises | 521 425 |
| **Total** | **11 886 850** |

Le lot contient **134 exercices, 204 clips, 434 positions avec miroirs et 20 accessoires**.
Le GLB original livré par cao fait **6 859 096 octets**. Il n’est pas retouché.
SHA-256 GLB : `780d853bd84873f98939d586491eeef83278c8847a2fcf8ce947ad44c0a324ef`.
La compression zlib sans perte restitue exactement ces octets.

Les affiches centrales restent en 256 px. Les deux angles de repli restent en 128 px.
three.js et fflate restent embarqués en JavaScript. Aucun wasm, aucun fetch et aucun changement de CSP.
Les surcouches sont calculées dans la page. Les métadonnées cao couvrent tous les clips et les replis restent valides.
Le hip thrust utilise la caméra de profil fixée par ux et son nouveau banc.
Voir `docs/clarte-134.md` pour les contrats et la mesure à l'aveugle.

La mesure est faite en Chromium avec SwiftShader. Elle ne constitue pas un test de fluidité sur téléphone physique.
