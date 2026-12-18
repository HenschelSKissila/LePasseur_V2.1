# Relecture des traductions — lot 2 (cahier V4 § 4.4 point 6 : « validation humaine ou source bilingue contrôlée »)

Tu relis des entrées de vocabulaire allemand → français, pour une application qui enseigne l'allemand à des francophones.
Ces entrées ont passé les contrôles automatiques : le mot existe, il n'est pas en doublon et la phrase contient le mot.
Mais aucune source ouverte n'a confirmé leur traduction française mot pour mot.

Chaque entrée du fichier `todo-N.json` contient :
- `key` ;
- `de` : le terme allemand, avec son article pour un nom ;
- `kind` : n, v, a ou adv ;
- `fr` : les traductions, séparées par `;`, la principale en premier ;
- `niv` ;
- `exDe` / `exFr` : la phrase d'exemple et sa traduction ;
- `sourcesFr` : les traductions trouvées dans Wiktionary/Wikidata, souvent vides ou approximatives.

## Ce que tu vérifies, pour CHAQUE entrée, une par une

1. **Le terme allemand est un vrai terme usuel**, bien orthographié. Pour un nom, l'**article** est correct.
2. **La traduction française principale** est le terme exact et usuel en français, dans le contexte technique ou médical.
   Ce n'est pas un faux ami, ni un sens trop large ou trop étroit.
3. **La phrase allemande** est grammaticalement correcte et naturelle. Elle emploie le mot dans le bon sens.
4. **La traduction française de la phrase** est fidèle et correcte.

## Ta décision, à écrire dans `review-N.json`

Un objet JSON indexé par `key` :

```json
{
  "technik|der Neutralleiter": { "decision": "ok" },
  "technik|die Halbwelle": { "decision": "fix", "fr": "demi-onde;alternance", "note": "« demi-période » inexact" },
  "technik|der Xyz": { "decision": "reject", "note": "terme inexistant / article faux (das) / phrase fautive : …" }
}
```

- `ok` : tout est juste.
- `fix` : seule la traduction du mot est à corriger. Tu écris la liste complète corrigée dans `fr`, séparée par `;`, la principale en premier.
- `reject` : le terme n'existe pas ou n'est pas usuel, l'**article est faux**, la **phrase allemande est fautive** ou ne correspond pas au sens, ou la traduction de la phrase est fausse. Ces défauts ne se corrigent pas ici : l'entrée est rejetée et pourra être réécrite plus tard. Le motif est obligatoire dans `note`.

Sois exigeant : une entrée douteuse est rejetée. **Ne rien inventer.**
Chaque `key` du fichier `todo-N.json` doit recevoir exactement une décision.
Vérifie à la fin que ton fichier se lit sans erreur avec `node -e "require('./data-src/enrich/review-parts/review-N.json')"`
et qu'il contient autant de clés que `todo-N.json`.
Ne modifie aucun autre fichier.
