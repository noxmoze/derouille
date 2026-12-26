# Pilote « Clair en 5 secondes »

Conception déjà validée par la carte et la spec ux t_f0a99882. Aucun redesign.

## Contrat
- Même player autonome pour les affiches et la séance. Badges G/D, trajet et flèche, fantôme, appuis et rayons X dans ce player.
- Extras facultatifs du GLB cao. Replis calculés pour les 134 exercices. Axes des cibles caméra Blender convertis en glTF.
- Anneaux devant le corps. Remplissage avec test de profondeur. Boîtes des accessoires limitées au personnage + 30 cm.
- Bird dog conservé. Décision ux t_a91ba2a9 : hip thrust −90°/22°, alternative 90°/22°. Le GLB n'est pas retouché.
- CSP identique, aucune dépendance réseau, aucun wasm, fichier sous 15 000 000 octets.
- Publication de `essai/index.html` seulement. `index.html` principal inchangé.

## Mise en œuvre
| Spec ux | Page |
|---|---|
| A1 | Badges anatomiques G/D et traits de rappel projetés. Paires et diagonales conservées. Deux badges pour la zone bilatérale du hip thrust. Légende avec le nom du membre ou de la zone. |
| A2 | Échantillonnage de 32 poses, suivi explicite prioritaire, repli par longueur de trajet, trace magenta bordée de blanc, flèche, mannequin fantôme au départ. Pause de départ de 0,5 s et pause au pic de 0,8 s dans l'horloge de lecture. |
| A3 | Contacts explicites du pilote avec plages et détection automatique ailleurs. Anneaux devant le corps et remplissage avec profondeur. Fondu désactivé pour les affiches et le mouvement réduit. |
| A4 | Reprise des membres orange en GreaterDepth. Mur à 38 % avec arêtes et chaise à 55 %, sans écriture de profondeur. |
| A5 | Étapes et consignes de cao si disponibles. Repli à quatre étapes ou deux pour les tenues. Boutons de 44 px et aria-current synchronisé au temps du clip. |
| A6 | Cadrage projeté sur les sommets visibles et toutes les images. Les accessoires sont limités à la boîte du personnage + 30 cm. Zoom explicite du pilote ou zoom calculé sur les petits trajets. |
| A7 | Caméras du GLB et repli alternatif calculé. Bascule en 250 ms, sans transition en mouvement réduit. Rotation manuelle et recentrage conservés. Hip thrust forcé au profil selon la décision d'ux. |
| A8 | Orange issu des matériaux du clip et halo à la zone fournie. Le GLB de cao est conservé sans retouche d'animation. |

Le pilote comporte **15 clips** dans le lot livré et dans les données du coach : sept exercices unilatéraux et le hip thrust bilatéral. Le protocole historique indique 14 images. La capture garde les 15 clips pour ne perdre aucun côté.

## Plan et vérification
1. Tests ciblés rouges puis verts pour métadonnées, scènes et contrôles.
2. Intégrer le GLB livré et construire les affiches et le HTML final.
3. Une batterie finale `npm test`, compatibilité cao exhaustive, puis revue.
4. Captures avant/après à 375 px et bandes anonymisables du pilote et des 12 témoins.
5. PR puis publication essai. Contrôle HTTP 200 et identité SHA-256 local/servi.
6. Revue unique ux avec test aveugle. Défauts d'animation seulement notés pour cao.

## Corrections issues des contrôles
- Le repli à deux étapes montre la dernière affiche pour « Tiens ». Il ne reste plus sur l’affiche de départ.
- Le fond et le texte de l’étape active changent ensemble. Seule la bordure conserve la transition de 150 ms. Interpoler le fond seul rendait le texte blanc illisible pendant le changement.
- Une sauvegarde relit et fusionne uniquement les séances append-only par identifiant avant d’écrire. Un onglet resté ouvert ne perd plus la séance déjà enregistrée par un autre onglet lorsqu’il ajoute un favori. Les favoris et routines ne sont pas fusionnés. Cela ne constitue pas une transaction entre deux écritures strictement simultanées.
- Le test de poids vérifie le plafond demandé de 15 Mo. Son ancienne réserve de 3 Mo était plus stricte que le contrat et rejetait le nouveau lot de 12,36 Mo.

Les tests sur téléphone physique ne peuvent pas être remplacés par des mesures SwiftShader. Ils seront signalés comme non effectués.
