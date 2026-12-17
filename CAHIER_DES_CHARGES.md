# Cahier des charges — LE PASSEUR Deutsch V3

*Modernisation de l'application de vocabulaire allemand (Général · Technik · Pflege) — usage personnel*
*Date : 17/12/2026*

---

## 1. Analyse de l'existant (V2.1)

| Élément | Constat |
|---|---|
| Architecture | Un seul fichier `index.html` de **3,3 Mo** (HTML + CSS + JS + données), PWA avec service worker basique (cache-first, pas de mise à jour fiable). |
| Données | `VOCAB` : 11 873 entrées → **8 535 mots uniques** ; `EXPR` : 3 121 expressions (10 catégories). Domaines : général (7 354), Pflege (583), Technik (598). |
| Sauvegarde | `localStorage` (clé `lp_deutsch_v2`), import/export JSON manuel, pas de synchronisation entre appareils. |
| Fonctions | Cartes (lots 30/50/100, révision espacée 5 paliers), QCM DE→FR, quiz expressions, test de niveau A1→C2, XP, séries, médailles, thème clair/sombre. |

### Défauts relevés
1. **Doublons** : 3 336 entrées en double (ex. « der Absender » ×4) → le même mot peut sortir 2 fois dans un QCM.
2. **Options identiques dans un QCM** : les distracteurs ne sont pas dédoublonnés (1 580 traductions `fr1` identiques dans un même niveau, ex. « annonce » ×5) → deux boutons portant le même texte, ou un synonyme de la bonne réponse.
3. **Phrases d'exemple faibles** : 1 202 phrases réutilisées pour plusieurs mots (« Die Sonne scheint. » ×7), phrases trop courtes, ou sans le mot ; 60 traductions tronquées (« J »).
4. Données corrompues : 2 trous, 1 id en double, une clé `exDie`, 2 expressions « PLACEHOLDER », « der Schmerzensgeld » (→ *das*).
5. Bug HTML : `</textarea` non fermé dans l'écran Infos.
6. Un seul type d'exercice (QCM DE→FR) ; aucune image ; icônes emoji ; logo chargé (P en dégradé + avion détaillé) peu lisible en petite taille.

## 2. Étude des applications concurrentes

| App | Ce qu'on en retient |
|---|---|
| **Drops** | Apprentissage *par l'image* : mot + image, puis associer le mot allemand à la bonne image ; sessions courtes de 5 min ; épellation. |
| **Memrise** | Révision espacée + variété d'exercices (reconnaissance → rappel → saisie), audio natif. |
| **Babbel** | Parcours structuré type cours, vocabulaire en contexte de phrase. |
| **Anki** | Notation de la difficulté (À revoir / Difficile / Bien / Facile), statistiques détaillées. |
| **Fachwortschatz Pflege (Klett / allango)** | Vocabulaire classé par chapitres métier (hygiène, médicaments, démence…), audio, phrase pratique par mot. |
| **PflegeMate** | ~625 termes de soins, **images** et audio, fonctionne hors ligne. |
| **vhs Pflege** | Exercices variés, documents de soins, gratuit et hors ligne. |
| **Hueber « Fachwortschatztrainer Technik »** | Plus de 900 mots techniques, exercices de **légende d'images** (outils d'atelier). |
| **Goethe Vokabeltrainer** | Vocabulaire A1–B1 classé par thèmes. |

**Conclusions** : (a) l'image est la norme pour le vocabulaire concret ; (b) il faut varier les exercices, du plus facile (reconnaître) au plus difficile (produire) ; (c) les sessions sont courtes et quotidiennes ; (d) en technique et en soins, le classement par **thème métier** aide.

## 3. Objectifs V3

- Conserver **intégralement** la liste des mots, les niveaux et les catégories (domaines + 10 catégories d'expressions). Les doublons sont fusionnés sans perte : sens et phrases regroupés, anciens ids gardés pour réimporter la progression V1/V2.
- Associer des **images** aux mots concrets, aux verbes d'action et aux adjectifs.
- Réviser les phrases d'exemple faibles.
- Des QCM **sans doublon** et **variés**.
- Une app moderne, installable (iPhone/Android), hors ligne, **mise à jour automatique**, hébergée gratuitement sur **Netlify**, avec synchronisation de la progression.

## 4. Architecture technique

| Couche | Choix |
|---|---|
| Front-end | **React 19 + TypeScript + Vite**, **Tailwind CSS v4**, icônes **Lucide** (SVG, à la place des emoji) |
| PWA | **vite-plugin-pwa (Workbox)** : précache de l'app et des données, cache des images à l'exécution |
| Base locale | **IndexedDB via Dexie** (tables `progress`, `settings`, `sessions`, `badges` ; schéma versionné et migrations) |
| Back-end | **Netlify Functions (TypeScript)** : `/api/sync` (GET/PUT de la progression, horodatage, fusion « dernier gagnant par mot »), `/api/health` |
| BDD serveur | **Netlify Blobs** (gratuit, inclus, jamais mis en pause). Clé de synchro personnelle (code secret) ; pas de compte ni de mot de passe à gérer. |
| Option | Supabase (Postgres) si un vrai SQL devient nécessaire. Dans ce cas, un workflow **GitHub Actions** fourni (`.github/workflows/keepalive.yml`, cron tous les 3 jours) envoie une requête pour empêcher la mise en pause après 7 jours d'inactivité. Le même workflow pinge `/api/health`. |
| Données de contenu | JSON statiques versionnés (`public/data/words-<domaine>.json`, `expressions.json`, `version.json`), générés par les scripts `scripts/01…05`. |
| Tests | **Vitest** (générateur de QCM, révision espacée, migration V2), vérification dans le navigateur (mobile et ordinateur). |

### Mise à jour automatique
1. Au lancement, le service worker vérifie s'il existe une nouvelle version (`registerType: 'autoUpdate'` et vérification périodique toutes les heures quand l'app est ouverte).
2. La nouvelle version se télécharge en arrière-plan, puis s'active seule. Un message « Application mise à jour ✓ » s'affiche, sans perte de progression (IndexedDB n'est pas touchée).
3. Hors ligne, l'app démarre normalement sur la version en cache.
4. `version.json` permet de recharger les données de vocabulaire quand elles changent.

## 5. Données (réalisé)

| Étape | Script | Résultat |
|---|---|---|
| Extraction | `01-extract.mjs` | 11 873 mots, 3 121 expressions |
| Nettoyage et fusion | `02-clean.mjs` | **8 535 mots uniques**, 3 085 expressions ; nature grammaticale normalisée (nom, verbe, adjectif, adverbe, préposition…) |
| Pictogrammes | `03-images-arasaac.mjs` + 4 agents de validation sémantique | **2 619 mots illustrés** (pictogrammes ARASAAC, choisis parmi les candidats, homonymes rejetés) |
| Images techniques et de soins | `04-images-wikidata.mjs` | candidats Wikimedia Commons pour les noms Technik et Pflege (à valider) |
| Phrases | 6 agents IA | **898 phrases de mots** et 59 traductions d'expressions révisées, adaptées au niveau et au domaine |
| Fusion | `05-build-data.mjs` | `public/data/*.json` |

**Sources d'images (licences)** :
- **ARASAAC** (CC BY-NC-SA 4.0, auteur Sergio Palao, Gouvernement d'Aragon) : verbes, objets du quotidien, soins. Usage personnel non commercial autorisé, avec attribution.
- **Health Icons** (CC0, GitHub `resolvetosavelives/healthicons`) : icônes médicales pour la catégorie Pflege et les thèmes.
- **Servier Medical Art** (CC BY 4.0) : anatomie et matériel médical (option).
- **Wikimedia Commons** via Wikidata : outils et objets techniques (crédit et lien vers le fichier).

## 6. Fonctionnalités

### 6.1 Navigation (barre du bas, 5 onglets, icônes Lucide)
Accueil · Apprendre · Exercices · Test · Progrès (Réglages dans l'en-tête).

### 6.2 Accueil
Objectif du jour (anneau de progression), série 🔥, bouton principal « Continuer » (révisions dues puis mots nouveaux), choix du domaine (Général / Technik / Pflege) et du niveau (A1–C2), mot du jour avec image.

### 6.3 Apprendre — cartes
- Recto : **image** (si disponible), mot avec article coloré (der bleu / die rouge / das vert), audio.
- Verso : traductions, **phrase d'exemple** (mot surligné) et traduction, bouton pour voir une autre phrase.
- 4 boutons de notation (À revoir / Difficile / Bien / Facile), balayage à gauche ou à droite.
- Filtres : domaine, niveau, nature (noms / verbes / adjectifs), « avec image seulement ».
- Mode **liste / lexique** avec recherche (DE ou FR).

### 6.4 Exercices variés (le moteur choisit et alterne)
| # | Exercice | Format |
|---|---|---|
| 1 | Image → mot allemand | 4 choix |
| 2 | Mot allemand → image | grille de 4 images |
| 3 | DE → FR / FR → DE | 4 choix |
| 4 | **Article** der/die/das | 3 boutons colorés |
| 5 | Phrase à trous | 4 choix, puis saisie libre aux niveaux élevés |
| 6 | Écoute → mot | audio, puis 4 choix |
| 7 | Saisie / épellation | clavier avec ä ö ü ß, tolérance aux fautes de frappe |
| 8 | Paires à associer | 5 paires DE ↔ FR ou mot ↔ image, chronométré |
| 9 | Vrai / Faux rapide | traduction ou image proposée, juste ou non |
| 10 | Expressions | compléter la préposition (« warten **auf** »), Nomen-Verb-Verbindungen |
| 11 | Verbes irréguliers | compléter le prétérit et le participe passé |

Modes : **Mixte** (par défaut), **Rapide 2 min**, **Mes erreurs**, **Examen** (sans aide, chronométré).

### 6.5 Règles anti-doublon des QCM (exigence stricte)
1. Une session ne contient **jamais deux fois le même mot** (dédoublonnage sur l'id fusionné et sur la forme `de`).
2. Les 4 options sont **toutes différentes** (comparaison normalisée : minuscules, sans accents ni articles).
3. Aucun distracteur n'est **synonyme** de la bonne réponse : aucun sens commun dans la liste `fr`.
4. Les distracteurs sont **de même nature** (nom avec nom, verbe avec verbe) et, si possible, de même niveau et domaine. Pour l'exercice article, on n'utilise que des noms.
5. Les questions exigeant une image n'utilisent que des mots illustrés, avec des images distractrices toutes différentes.
6. Tests unitaires automatiques sur 10 000 sessions générées.

### 6.6 Test de niveau
Adaptatif par domaine : 20 questions par palier, passage au palier suivant à 70 %. Résultat : niveau CECR estimé et conseils. Les questions mélangent les types d'exercices.

### 6.7 Progrès
Mots vus / maîtrisés par niveau et domaine, calendrier d'activité, précision par type d'exercice, médailles (Bronze → Diamant), séries, rang XP.

### 6.8 Réglages
Thème (auto / clair / sombre), taille de lot, vitesse de la voix, objectif quotidien, **synchronisation** (code secret), import V1/V2 (conversion automatique des ids), export, crédits des images.

## 7. Design et logo

- Interface épurée : fond clair `#F8FAFC` / sombre `#0B1220`, couleur principale **bleu passeur `#1F4E79`**, accent **orange `#F59E0B`**, coins arrondis 16 px, police système (Inter si disponible).
- **Nouveau logo, allégé** : on garde l'idée du « P » mais en **aplat** (un seul bleu, sans dégradé ni reflets). L'avion détaillé devient une **flèche ou un trait de trajectoire stylisé** qui sort de la boucle du P (le passeur fait traverser). Format SVG vectoriel.
- **Icône d'écran d'accueil (iPhone / Android)** : P blanc sur carré bleu `#1F4E79`, sans texte. Zone de sécurité de 20 % pour l'icône Android adaptative (maskable). Fichiers : `apple-touch-icon` 180×180 sans transparence, 192, 512, maskable 512, favicon SVG + 32. Nom court sous l'icône : « Passeur DE ».
- Manifest : `display: standalone`, `theme_color`, `id`, raccourcis (« Réviser », « Quiz rapide ») par appui long sur l'icône Android.

## 8. Déploiement Netlify (gratuit)

1. Dépôt GitHub `lepasseur-deutsch` (privé).
2. Netlify → « Import from Git » : build `npm run build`, dossier publié `dist`, fonctions dans `netlify/functions`.
3. Variable d'environnement `SYNC_SALT` (secret).
4. Chaque `git push` redéploie, et les appareils se mettent à jour seuls (§ 4).
5. Workflow `keepalive.yml` (ping `/api/health` et Supabase si configuré).

## 9. Critères d'acceptation

- [ ] `npm run build` et `npm test` réussis, sans erreur TypeScript.
- [ ] Aucun mot en double dans 10 000 sessions de QCM simulées ; 4 options distinctes et non synonymes.
- [ ] Fonctionne hors ligne après la première visite ; installable sur iPhone (Safari → Partager → Sur l'écran d'accueil) et Android.
- [ ] La mise à jour est appliquée automatiquement au lancement suivant un déploiement.
- [ ] La progression V2 importée est retrouvée.
- [ ] Lighthouse PWA / Accessibilité ≥ 90.

## 10. État d'avancement

| Lot | État |
|---|---|
| Analyse, étude concurrentielle, sources d'images | ✅ fait |
| Nettoyage et fusion des données | ✅ fait (`public/data/`) |
| Phrases révisées | ✅ fait (898 + 59) |
| Pictogrammes ARASAAC validés | ✅ fait (2 619) |
| Images Wikimedia Technik/Pflege | ⏸ 68 candidats récupérés, non intégrés : à valider un par un (aucune image douteuse publiée) |
| Logo et icônes (iPhone, Android, favicon, maskable) | ✅ fait |
| Application React : 6 écrans, 11 formats, test 100 / mini 20, rapport, pause-reprise | ✅ fait |
| Fonctions Netlify `/api/sync` (Blobs) et `/api/health`, ping GitHub keepalive | ✅ fait |
| Mise à jour automatique (service worker, contrôle au lancement + toutes les heures) | ✅ fait |
| Registre des licences médias + écran « Crédits et licences » | ✅ fait |
| Tests automatiques | ✅ 20/20 (moteur, 10 000 sessions sans doublon, tests de niveau, synchro, fonctions) |
| Vérification navigateur (mobile, clair/sombre, tous formats, test, reprise) | ✅ fait, aucune erreur console |
| Enrichissement à 15–20 k mots (MeSH, Wiktionary…) — cahier V4 | 🔜 projet séparé |
| Mots douteux signalés (« floriere », « Lohnung ») | 🔜 à vérifier |
