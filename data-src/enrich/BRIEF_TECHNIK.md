# Consigne de rédaction — lots 2 et 3 Technik (cahier V4 § 2, § 3.2, § 5)

L'application LE PASSEUR Deutsch apprend du vocabulaire allemand à des francophones.
Ce lot ajoute du vocabulaire d'ingénierie, sous-domaine par sous-domaine.
Toute entrée est ensuite vérifiée automatiquement contre Wiktionary DE et Wikidata
(`scripts/08-enrich-verify.mjs` et `09-enrich-import.mjs`). Une entrée non attestée,
en doublon ou avec une phrase fautive est rejetée. **La qualité prime sur le volume.**

## Format (une entrée par ligne, 7 champs séparés par `|`)

```
kind|de|fr|niv|spec|exDe|exFr
```

| Champ | Contenu |
|---|---|
| kind | `n` nom · `v` verbe · `a` adjectif · `adv` adverbe |
| de | nom **avec article** au singulier (`der Frequenzumrichter`) ; verbe à l'infinitif (`parametrieren`, `sich erwärmen`) ; adjectif à la forme de base (`leitfähig`) |
| fr | traduction(s) française(s) séparées par `;`, la principale d'abord ; terme technique français **exact et usuel** (Frequenzumrichter = variateur de fréquence, pas « convertisseur de fréquence » si ce n'est pas l'usage) ; sans article |
| niv | niveau linguistique CECR A1…C2, **indépendant de la technicité** : un mot courant d'atelier (die Schraube) peut être A2/B1 ; un terme d'expert rare est C1/C2. Répartition visée : A2 ≈5 %, B1 ≈20 %, B2 ≈45 %, C1 ≈25 %, C2 ≈5 % |
| spec | `b` basic (connu de tout technicien) · `p` professional (métier) · `a` advanced (spécialiste) |
| exDe | phrase allemande **originale**, naturelle, réaliste en atelier, labo, bureau d'études ou cours ; 6 à 16 mots ; majuscule au début, point final ; **contient le mot** (forme fléchie permise) |
| exFr | traduction française fidèle et naturelle de la phrase |

En-tête obligatoire de chaque fichier :

```
# Lot 2 — Technik · <sous-domaine>
@src lot<N>-technik-2026-12
@dom technik
@sub <clé du sous-domaine>
```

Exemple :

```
n|der Frequenzumrichter|variateur de fréquence|B2|p|Der Frequenzumrichter regelt die Drehzahl des Lüftermotors stufenlos.|Le variateur de fréquence règle en continu la vitesse du moteur du ventilateur.
v|parametrieren|paramétrer|C1|p|Vor der Inbetriebnahme muss der Antrieb sorgfältig parametriert werden.|Avant la mise en service, l'entraînement doit être soigneusement paramétré.
a|leitfähig|conducteur|B2|b|Kupfer ist gut leitfähig und wird deshalb für Kabel verwendet.|Le cuivre est bon conducteur et c'est pourquoi on l'utilise pour les câbles.
```

## Règles

1. **Uniquement des termes allemands réels et courants** dans la formation et l'industrie
   (Ausbildung, Studium, Betrieb, notices). Ce qu'on trouve dans Wiktionary DE ou un dictionnaire technique.
   Pas de composé inventé, pas de nom de marque, pas d'anglicisme si l'allemand usuel est différent.
   Un groupe nominal (« die speicherprogrammierbare Steuerung ») est permis s'il est un terme établi.
2. **Pas de doublon** : avant d'écrire, vérifie avec `grep -i` dans `data-src/enrich/existing-words.txt`
   (9 656 mots déjà présents, tous domaines) que le mot n'existe pas. Ne propose pas non plus le même mot
   qu'un autre sous-domaine (les mots-frontières : choisis le sous-domaine le plus naturel).
3. **Traductions sûres** : si tu n'es pas certain du terme français exact, n'écris pas l'entrée.
   Ne jamais inventer. Pas de faux ami.
4. **Phrases** : chaque phrase est unique, concrète, avec un contexte technique réel. Varie les structures
   (pas 30 fois « Der Techniker prüft den … »). Interdits : « Das ist ein … », « Ich brauche ein … »,
   « … ist wichtig. », le mot « Wort ». Pour un verbe à particule, une forme qui garde le verbe entier aide
   le contrôle automatique (infinitif avec modal ou « zu », participe : « wird eingestellt », « muss eingestellt werden »).
5. Mélange visé : ≈ 65 % noms, 20 % verbes, 15 % adjectifs/adverbes. Couvre l'ensemble des thèmes du sous-domaine,
   du vocabulaire de base au vocabulaire spécialisé.
6. Fichiers : `data-src/enrich/candidates/<NN>-technik-<sous-domaine>-<a|b|c>.txt`, **150 entrées maximum par fichier**.
7. Après écriture, lance `node scripts/enrich-check.mjs <tes fichiers>` depuis `LePasseur_V3` et corrige
   **toutes** les lignes signalées (doublon → supprime la ligne ; mot absent de la phrase → reformule).
   Relance jusqu'à ce qu'il n'y ait plus aucun signalement.
8. Ne modifie aucun autre fichier du projet.
