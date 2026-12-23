# Dérouille

Des routines de mobilité et de renforcement pour bouger un peu chaque jour.
Choisis ton sport, ton matériel et ton niveau. Lance une routine du jour ou compose ta séance.

**Ouvrir l’outil : https://noxmoze.github.io/derouille/**

## Utilisation

- **PC / Mac** : ouvre le lien dans un navigateur récent.
- **Android** : ouvre le lien dans Chrome. Dans le menu, choisis « Ajouter à l’écran d’accueil ».
- **iPhone / iPad** : ouvre le lien dans Safari. Touche Partager puis « Sur l’écran d’accueil » (ou « Ajouter à l’écran d’accueil » selon la version).

Le raccourci ouvre la page. Ce n’est pas une application native et le fonctionnement hors connexion du raccourci n’est pas garanti.
Tu peux aussi enregistrer `index.html` sur ton ordinateur et l’ouvrir dans un navigateur qui exécute les fichiers HTML locaux.

## Tes données

Aucun compte. Le profil, les routines et l’historique restent dans ton navigateur.
L’outil ne les envoie à aucun serveur. GitHub héberge la page et reçoit les requêtes nécessaires à son ouverture.
Les recherches vidéo ouvrent YouTube seulement si tu choisis ce lien.

Utilise « Sauvegarder mes données » dans les réglages pour garder une copie.
Le nettoyage du navigateur ou le mode privé peuvent effacer les données.
Les sauvegardes et les copies HTML avec données sont personnelles. Ne les publie pas.

## Santé

Cet outil ne remplace ni un professionnel de santé ni ton entraîneur.
Arrête en cas de douleur. Adapte les mouvements à tes capacités.
Les silhouettes sont des schémas et non une démonstration biomécanique validée.
L’outil ne propose pas de rééducation.

## Icônes et licences

Les icônes et les silhouettes SVG sont des créations originales pour cet outil.
Aucune bibliothèque d’icônes tierce n’est embarquée. La police est celle du système.
Il n’y a donc pas de licence d’icônes tierces à joindre.

Aucune licence générale de réutilisation n’est accordée pour le moment.
Le choix de cette licence reste à décider par le propriétaire du projet.
Le dépôt est public pour permettre l’accès à l’outil. Cela ne vaut pas attribution d’une licence open source.

## Essai mascotte 3D

Le lot pilote de 18 exercices est proposé séparément sur https://noxmoze.github.io/derouille/essai/. La page principale reste sur la version actuelle. Voir `essai/TEST-TELEPHONE.md` et `essai/POIDS.md`.

`index.html` reste la page publiée actuelle. La construction de cette branche produit `Routine.html`, sans remplacer la page publiée.

```sh
npm ci
npx playwright install chromium
npm run build
npm test
bash revue/lancer-tout.sh "$PWD/Routine.html" "$PWD/coach"
```

Construire avec un autre lot de cao, sans changer les sources :

```sh
npm run build -- --glb /chemin/mascotte.glb --clips /chemin/clips.json --output /chemin/Derouille.html
```

Le lot courant est versionné dans `assets/`. Le GLB doit être autonome, sans URI externe, et porter les extras `cao_meta` format 2 ou 3. Les identifiants doivent exister dans `coach/exercices.json`. Le build refuse une animation manquante ou un HTML de 15 Mo ou plus. Les affiches sont calculées dans Chromium headless avec la même scène que l’application. Le cache `.build/` est invalidé par le GLB, les données, le moteur ou le code du build.

Les 18 exercices du lot utilisent la mascotte en séance et en fiche. Les autres restent en SVG. Les vignettes sont des WebP fixes. Les affiches centrales sont en 256 px. Les angles supplémentaires du repli sans WebGL sont en 128 px pour ne pas payer le poids de douze grandes images par clip. Sans WebGL, le glissement parcourt trois angles fixes. Avec mouvement réduit, une rotation volontaire ouvre une scène 3D statique, sans démarrer la lecture. Le défilement vertical reste autorisé.

three.js 0.180.0, GLTFLoader et fflate 0.8.4 sont embarqués. Licence MIT conservée dans `assets/THREE-LICENSE.txt` et dans « À propos ». Le GLB est compressé sans perte en zlib au build. Il est décodé du base64 puis décompressé en JavaScript et lu par `GLTFLoader.parse`. Les octets de cao sont restaurés à l’identique. Pas de wasm. Aucun fetch et CSP inchangée. Le HTML est le même pour la page et le téléchargement. Il ne contient pas les dépendances de construction.

Mesures reproductibles, en rendu logiciel SwiftShader et non sur téléphone :

```sh
node tests/measure-mascotte.cjs
node tests/estimate-size.cjs
```

Voir `MESURES-3D.md` pour les mesures du premier lot de 6. Pour le lot actuel et la projection à 134 exercices, la référence est `essai/POIDS.md` (11,713 Mo estimés et 3,287 Mo de marge). La publication d’essai ajoute `essai/index.html` sans modifier le contenu de `index.html` principal.
