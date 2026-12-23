# Poids du lot d’essai

## Mesure réelle

`node tests/estimate-size.cjs essai/index.html`

HTML autonome : **2 514 703 octets**. Avant compression sans perte du GLB : 3 590 234 octets (avant ajout des notices de licence et du correctif grand texte). Les images et les animations n’ont pas été retouchées.

| Partie embarquée | Octets |
|---|---:|
| GLB compressé zlib, puis base64 | 368 180 |
| Affiches centrales, deux thèmes | 504 160 |
| Vues de repli, deux angles supplémentaires | 437 604 |
| Syntaxe JSON des affiches | 2 483 |
| three.js, GLTFLoader, moteur et fflate | 628 974 |
| Catalogue JSON hors images et GLB | 54 979 |
| Reste de l’application, CSS, données coach, licences et balises | 518 323 |
| **Total** | **2 514 703** |

Attribution esbuild du moteur : three.js et loaders **611 307 o**, fflate **4 194 o**, moteur **13 461 o**, enveloppe **12 o**. Cela ne change pas la somme du tableau.

Le GLB original fait **1 086 940 o**. Il est identique octet pour octet au fichier de cao. Après zlib niveau 9 : **276 133 o**. Son rapport compressé/original est **25,405 %**. Le gain net dans l’HTML est d’environ **1,077 Mo**, décodeur de 4,2 Ko déduit.

Attribution brute avant compression : animations binaires **232 652 o**, animations et métadonnées JSON associées **437 993 o**, géométrie partagée et reste du conteneur **416 295 o**. La partie JSON est une attribution via sérialisation des animations, accessors, bufferViews et métadonnées clips. Ce n’est pas une ventilation du flux zlib, qui compresse toutes ces parties ensemble.

## Projection 134 exercices

- 204 clips avec les miroirs.
- 434 positions avec variantes contre 56 dans le lot réel.
- 16 accessoires déjà partagés dans le GLB. Réserve supplémentaire de 400 Ko conservée par prudence, sans prétendre qu’il manque 16 accessoires.
- JSON catalogue hors GLB croissant : réserve **356 092 o**.
- GLB brut projeté : **6 078 279 o**.
- Compression calculée avec un rapport **35 %**, moins favorable que les 25,405 % mesurés. GLB compressé projeté : **2 127 398 o** avant base64.
- Affiches et vues projetées : **7 317 915 o**.
- **HTML estimé : 11 712 814 o. Marge sous 15 Mo : 3 287 186 o.**

Sans la compression, la même méthode prudente donnerait **16 980 655 o**. L’ancien calcul depuis les 6 exercices ne doit plus servir. L’extrapolation est fondée sur le lot 18 réel, pas une mesure de 134 animations produites. Le build bloque toujours à 15 000 000 o. D’autres densités de clés ou des images plus complexes peuvent réduire la marge. Recalculer à chaque lot.

## Économies possibles sans wasm et sans changement de CSP

Seule la première ligne est appliquée. Les autres gains sont des ordres de grandeur non cumulables, à vérifier sur l’HTML final après compression. Ils ne sont pas inclus dans les 3,287 Mo de marge.

| Piste | Gain estimé | Décision |
|---|---|---|
| Zlib sans perte du GLB, décodeur JavaScript intégré | 1,077 Mo sur ce lot. Environ 5,27 Mo sur la projection prudente | **Appliqué**, test égalité exacte des octets décompressés et parcours navigateur |
| Réencoder les affiches et vues à qualité WebP plus basse | Si −15 à −25 % d’images : 1,10 à 1,83 Mo à 134 | Non appliqué : nécessite un jugement de netteté ux sur téléphone |
| Réduire les vues de repli 128 → 96 px | Si −20 à −35 % du poste repli : environ 0,68 à 1,19 Mo à 134 | Non appliqué : le repli serait moins net |
| `KHR_mesh_quantization` sur positions/normales (entiers), sans Draco ni meshopt | Sur la géométrie constante : au plus une partie des 416 Ko bruts, ordre de 0,10–0,20 Mo brut avant zlib. Gain final probablement quelques dizaines de Ko | Pour cao. Vérifier supports, contacts sous 1 cm, normales et lecture GLTFLoader |
| Élaguer les clés constantes ou rééchantillonner les animations | Si −25 à −50 % des 232 652 o binaires : 0,46 à 0,91 Mo bruts à 204 clips. Après zlib : gain final inconnu et inférieur | Pour cao. Élagage exact préférable. Rééchantillonnage seulement après mesure d’erreur et contrôle des contacts et pics |
| Accessoires partagés entre clips | Déjà appliqué dans ce GLB, **gain additionnel 0** sur le pilote. Évite une croissance répétée avec les 116 suivants | Pour cao : conserver les mêmes nœuds/maillages, visibilité par extras |

## Points pour cao et ux

Le bird dog est capturé à 4,0 s des deux côtés avec les caméras exportées. Sur la capture, la casquette vue de dessus masque encore fortement le visage. Ne pas corriger l’animation dans dev. Jugement du lot demandé à ux. La couleur orange, le côté de travail, les accessoires et la conversion de caméra sont vérifiés séparément sur les 26 clips.

Les huit accessoires sans exercice restent cachés par les extras dans tous les clips. Aucune compression avec perte ou modification des contacts n’a été appliquée.
