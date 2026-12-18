# Plan d'enrichissement lexical — de 8 535 vers 15 000–20 000 mots

Cahier des charges V4, §2. État au 18/12/2026 : **14 278 mots** (lot 3 : +2 372 Technik), après le lot 1 (+1 121 mots Medizin/Pflege) et le lot 2 (+2 168 mots Technik dans 7 sous-domaines, +89 Medizin/Pflege repris après relecture, −7 noms de marque retirés).
Pour atteindre 15 000 mots, il manque environ **720 ajouts nets** ; pour 20 000, environ 5 720.

## Principes, valables pour tous les lots

- Chaque entrée a : domaine, sous-domaine, `specialty_level`, niveau CECR, au moins une phrase d'exemple originale DE/FR, une traduction vérifiée par une source ouverte ou relue, et une ligne dans `public/data/lexical-register.json`.
- On n'invente rien : ni source, ni licence, ni image, ni API. Une entrée invérifiable est rejetée avec son motif ; on ne la garde pas pour faire du nombre.
- Doublons : clé `dom|de` (02-clean), plus une clé normalisée contrôlée sur **tous** les domaines (09-enrich-import et test vitest).
- Pour lancer un lot :
  1. écrire un fichier `candidates/NN-*.txt` ;
  2. lancer `node scripts/08-enrich-verify.mjs` puis `node scripts/09-enrich-import.mjs` ;
  3. relire `review-todo.json` et inscrire les décisions dans `review.json` ;
  4. lancer `npm run data` puis `npm test`.

## Phases

| Phase | Contenu | Cible nette | Sources |
|---|---|---|---|
| **1 — fait** | Medizin (23 sous-domaines) + compléments Pflege | +1 121 | Rédaction + Wiktionary DE / Wikidata (vérification), sélection MeSH via Wikidata |
| 2 | Medizin/Pflege, suite : environ 1 800 concepts MeSH C/E/F encore absents ; spécialités peu fournies (pédiatrie, dermatologie, gynécologie, ORL) ; verbes et adjectifs du soin | +900 à 1 200 | Liste allemande MeSH de **ZB MED** (à télécharger et conserver dans `raw/` avec ses conditions d'utilisation) ; Wikidata MeSH |
| **3 — fait** | Rattrapage qualité : `subdomain` et `specialty_level` pour les 583 mots Pflege existants et les 598 mots Technik ; filtres par sous-domaine dans l'interface | 0 (qualité) | — |
| 4 | Général B1–C1 : vocabulaire courant absent, choisi par fréquence | +2 000 à 2 500 | Lexèmes allemands Wikidata (CC0) ; Wiktionary DE ; listes Goethe A1–B1 **comme repère seulement** (jamais copiées) |
| **5 — lot 2 fait** | Technik : 7 sous-domaines du cahier § 3.2 + mathématiques ; 2 287 candidats, 2 168 retenus (relecture de 1 134 traductions : 15 corrigées, 8 rejetées). Suite : ≈ 4 800 mots pour viser les 7 000 du cahier | +2 168 | Wikidata (CC0), Wiktionary DE |
| 6 | Vers 20 000 : C1–C2 général et professionnel (administration, droit du travail, économie) | +3 000 à 5 000 | Mêmes sources ; phrases d'exemple Tatoeba (CC BY 2.0 FR) si les paires DE/FR sont vérifiées |

## Améliorations d'outillage prévues

- ✓ Composés transparents attestés par leurs parties, et termes attestés par un élément Wikidata au libellé allemand exact (lot 2). Restent rejetés : 108 termes Technik sans aucune attestation (souvent des groupes verbaux, à traiter plutôt comme expressions).
- Faire reconnaître les verbes à particule séparée dans les phrases (einreiben → « eingerieben »).
- Prévoir une relecture par une personne du métier pour les entrées `verified-review` de niveau C1/advanced.
- Plus tard : un registre par lot (date, version des caches) dans `lexical-register.json`.
