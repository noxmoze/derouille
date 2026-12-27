# Correctifs de la revue ux — bêta des 134 exercices

## Périmètre validé

Appliquer seulement les trois corrections d'application demandées sur t_67ed7a30.
Publier dans `essai/` seulement. Ne pas modifier `index.html`.
Ne pas refaire la mesure ux ni les batteries complètes.

## Causes et corrections

- Le badge `.figure-pose` était initialisé une seule fois. La consigne et les boutons étaient mis à jour séparément. `updateStep` synchronise maintenant le badge, la consigne, `aria-current` et `aria-pressed`. Il fonctionne en lecture automatique, en pas à pas et dans le repli sans WebGL.
- Les commandes de séance restaient dans le flux normal. À largeur mobile elles sont maintenant fixes en bas. Un `ResizeObserver` mesure leur hauteur réelle. Le contenu réserve cette hauteur plus 16 px. Les marges intègrent les zones sûres. Les cibles font au moins 44 px.
- Les deux badges du Hip thrust recevaient le même décalage. Le placement évite maintenant les rectangles déjà placés avec 4 px libres. Les lignes restent ancrées aux projections des mêmes os. Aucune animation ou caméra n'est modifiée.

## Vérification ciblée

```sh
node tests/ux-corrections.cjs /chemin/Derouille.html
node tests/clarity-scene.cjs
node tests/session-large-browser.cjs /chemin/Derouille.html
```

Sans argument, le premier outil construit une fixture rapide depuis les sources avec les anciennes affiches. Pour la livraison, utiliser explicitement le HTML reconstruit. Les affiches de livraison sont régénérées par le build normal.

Le test reproduit le parcours Bibliothèque → Hip thrust → quatre étapes → Essayer maintenant à 375×812. Il vérifie le badge et une seule étape active, les badges séparés, les ancrages, les replis statiques et sans WebGL, la hauteur réservée, les cibles et Pause sans défilement. Les captures sont enregistrées dans le dossier parent du dépôt.

## Mesure ux conservée

Passage unique sur les images, sans nouvelle notation après ces correctifs.

| Point | Résultat arbitré | Mesure de départ |
|---|---:|---:|
| Départ | 116/134 | 128/134 |
| Appuis | 104/134 | 125/134 |
| Mouvement | 108/134 | 98/134 |
| Côté | 118/134 | 104/134 |
| Quatre points | 73/134 (54,5 %) | 71/134 (53,0 %) |

**Objectif non atteint.** Il faudrait au moins 121/134 avec les quatre points et zéro erreur de départ ou d'appuis. Il reste 61 exercices ratés dont 37 sur départ/appuis. La liste exacte est conservée dans `exercices-rates.md` joint à la carte.

La comparaison vidéo est abandonnée par décision d'orchestration. Aucun score vidéo n'est annoncé. Pas de nouvelle revue ux ni de passe cao immédiate. Louka teste la bêta sur son téléphone avant une éventuelle passe cao ciblée. La principale reste inchangée.

Les anciens résultats des batteries complètes restent historiques. Ils ne certifient pas les octets reconstruits après ces trois corrections. Seuls les contrôles ciblés sont rejoués ici.
