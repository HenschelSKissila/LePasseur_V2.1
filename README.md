# LE PASSEUR Deutsch — V3

Application web installable (PWA) pour apprendre le vocabulaire allemand, côté francophone :
8 535 mots uniques (Général, Technik, Pflege, A1 → C2), 3 085 expressions, 2 619 images,
11 formats d'exercices, test de 100 mots par palier, révision espacée, fonctionnement hors ligne.

## Démarrer en local

Prérequis : Node.js 22 ou plus récent.

```powershell
npm install
```

```powershell
npm run dev
```

Puis ouvrir http://localhost:5173.

| Commande | Rôle |
|---|---|
| `npm test` | Tests automatiques (moteur, tests de niveau, synchro, fonctions serveur) |
| `npm run build` | Vérification TypeScript + version de production dans `dist/` |
| `npm run preview` | Sert la version de production sur http://localhost:4173 |
| `npm run data` | Régénère `public/data/*.json` et le registre des licences depuis `data-src/` |
| `npm run icons` | Régénère le logo et les icônes d'écran d'accueil |

## Mise en ligne gratuite sur Netlify

1. Créer un dépôt GitHub et y pousser ce dossier `LePasseur_V3`.
2. Sur Netlify : **Add new project → Import an existing project → GitHub**, puis choisir le dépôt.
   Les réglages sont lus depuis `netlify.toml` : build `npm run build`, dossier `dist`, fonctions `netlify/functions`.
3. Dans **Project configuration → Environment variables**, ajouter `SYNC_SALT` avec une longue chaîne aléatoire.
   Elle sert à hacher les codes de synchronisation.
4. Déployer. L'adresse ressemble à `https://<nom>.netlify.app`.

**Base de données.** La progression est d'abord stockée sur l'appareil (IndexedDB), ce qui permet de tout faire hors ligne.
La synchronisation entre appareils passe par **Netlify Blobs**, inclus dans l'offre gratuite et jamais mis en pause.
Le code secret de synchronisation n'est jamais stocké en clair : il est haché en SHA-256 avec `SYNC_SALT`.

## Mise à jour automatique

- Au lancement, puis toutes les heures et à chaque retour sur l'application, le service worker vérifie s'il existe une nouvelle version.
- S'il en trouve une, il la télécharge en arrière-plan et l'active seule. Un message « Application mise à jour » s'affiche ensuite.
- Hors ligne, l'application fonctionne avec la dernière version téléchargée.
- Le bouton **Réglages → Vérifier les mises à jour** force une vérification.

## Ping « keepalive » (GitHub Actions)

`.github/workflows/keepalive.yml` appelle `/api/health` tous les 3 jours.
Si une base **Supabase** est ajoutée un jour, il la réveille aussi, ce qui évite la pause automatique de 7 jours.

Secrets à créer dans le dépôt GitHub (**Settings → Secrets and variables → Actions**) :

- `SITE_URL` : l'adresse Netlify, par exemple `https://lepasseur-deutsch.netlify.app` ;
- `SUPABASE_URL` et `SUPABASE_ANON_KEY` : uniquement si Supabase est utilisé.

GitHub suspend les tâches planifiées d'un dépôt sans activité pendant 60 jours. Pensez à faire un commit de temps en temps, ou à relancer le workflow à la main (**Actions → keepalive → Run workflow**).

## Reprendre la progression V1 / V2

Dans l'ancienne application : **Infos → Sauvegarde → Copier**.
Dans la V3 : **Réglages → Sauvegarde → coller → Importer**.

Les anciens identifiants sont convertis automatiquement, y compris pour les doublons fusionnés. En cas de conflit, la meilleure maîtrise est conservée.

## Arborescence

```
src/engine/     moteur : questions, distracteurs, sessions, tests de niveau, révision espacée (+ tests)
src/screens/    écrans : Accueil, Apprendre, Exercices (Quiz), Test, Progrès, Réglages
public/data/    vocabulaire nettoyé, expressions, registre des licences médias
netlify/functions/  /api/sync (progression) et /api/health
scripts/        chaîne de préparation des données (extraction V2, nettoyage, images, icônes)
data-src/       fichiers intermédiaires (phrases réécrites, images validées)
```

## Licences

Les pictogrammes viennent d'ARASAAC (auteur : Sergio Palao, propriété du Gouvernement d'Aragon).
Ils sont sous licence CC BY-NC-SA 4.0, donc **réservés à un usage non commercial**.
Pour une version payante, il faudrait les remplacer : voir le cahier des charges, section images.
