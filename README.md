# Yahia Karam | Portfolio QA

Refonte en français du portfolio Yahia Karam, dans une copie séparée. Le dépôt GitHub et la version publiée n’ont pas été modifiés. La photo et le CV d’origine sont conservés sans modification.

## Ouvrir le portfolio

Décompressez le ZIP puis ouvrez `index.html` dans un navigateur. Rien à installer pour voir le site. La section **Projets** donne accès à l’étude de cas avec une démonstration interactive, aux scénarios de l’agent de recherche d’emploi et aux cinq fiches projets issues du portfolio d’origine.

## Lancer les tests

Dans le dossier extrait, avec Node.js 20 ou plus récent :

```sh
npm ci
npx playwright install chromium
npm test
npm run report
```

Playwright démarre le serveur local et génère un rapport HTML. Le journal de vérification est accessible depuis l’étude de cas. Sur un nouvel hôte Linux, utilisez `npx playwright install --with-deps chromium`.

## Préparer la publication

Après relecture, ajoutez les fichiers à la racine d’une nouvelle branche de votre dépôt portfolio. Incluez les fichiers cachés `.github` et `.gitignore`. Le site est statique et ne nécessite pas de compilation. Vérifiez la branche et les résultats des tests avant de la fusionner dans la branche de publication GitHub Pages.
