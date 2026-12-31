# Le tour de main

Jeu original en français pour navigateur, jouable à la souris, au clavier ou au toucher. Aucun compte, aucun service distant, aucune télémétrie.

La partie reste dans ce navigateur. Utiliser **Sauvegardes** pour changer d’appareil ou de navigateur. Attendre la mention « hors ligne disponible » avant de fermer la page pour la première fois. L’effacement des données du site supprime les sauvegardes locales.

Le dossier `docs` est directement publiable avec GitHub Pages depuis `main`. Les fichiers du jeu et les tests contiennent des révélations. Pour préserver la découverte, jouer avant de les lire.

## Vérification locale

Avec Node 24, depuis la racine du dépôt, exécuter `node build.cjs` puis `node tests/core.cjs`. La compilation vérifie les scripts et produit une copie autonome dans le dossier parent. Le site utilise les mêmes modules, sans compilation supplémentaire.

Les instructions de simulation et de vérification du navigateur figurent dans `tests/README.md`.
