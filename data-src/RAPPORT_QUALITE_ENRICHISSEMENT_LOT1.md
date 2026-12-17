# Rapport qualité — enrichissement lexical, lot 1 (Medizin + Pflege)

Date : 17 décembre 2026 · Cahier des charges : `CAHIER_DES_CHARGES_V4.md` (§2, §3.3, §4, §9.1, §14, §15)

## 1. Résultat en bref

| | Avant | Après le lot 1 |
|---|---|---|
| Mots uniques | 8 535 | **9 656** (+1 121) |
| Général | 7 354 | 7 354 |
| Technik | 598 | 598 |
| Pflege | 583 | **781** (+198) |
| Medizin (nouveau domaine) | — | **923** |
| Expressions | 3 085 | 3 085 |

- 1 488 candidats rédigés, **1 121 acceptés**, **367 rejetés** (motifs ci-dessous). Plus aucune entrée en attente de relecture.
- La cible indicative de 1 500 mots n'est **pas** atteinte. C'est volontaire : aucune entrée douteuse n'a été gardée pour faire du nombre (règle du cahier). Le plan pour la suite est dans `data-src/enrich/PLAN_ENRICHISSEMENT.md`.
- `npm test` : 23/23 tests passent, dont le contrôle des doublons. `npm run build` passe aussi, et `words-medizin.json` est bien dans le précache hors ligne.

## 2. Sources et licences

| Source | Licence | Rôle |
|---|---|---|
| Rédaction éditoriale du projet | contenu original | Choix du mot, traduction, phrase d'exemple DE/FR. Toutes les phrases sont écrites pour l'entrée : aucune n'est copiée d'une source. |
| Wiktionary allemand (de.wiktionary.org) | CC BY-SA 4.0 | Vérifie que le lemme existe, et contrôle le genre, la classe de mot et les traductions françaises. La révision consultée (`oldid`) est citée pour chaque entrée. |
| Wikidata, lexèmes allemands et éléments | CC0 1.0 | Vérifie le genre des lexèmes et les libellés français, et donne les identifiants MeSH (P486). |
| Sélection Wikidata/MeSH (`data-src/enrich/raw/wikidata-mesh-de-fr.json`) | CC0 1.0 | Liste brute de concepts médicaux (arbres MeSH A, C, E, F01-03, G04-09, N02), conservée avec la requête et sa date. Elle sert à choisir les concepts des lots `lot1-wikidata-mesh`. Seul l'identifiant MeSH est repris, jamais le texte du thésaurus. |
| Listes Goethe A1–B1 | — | Non utilisées dans ce lot. Elles serviront seulement de repère de fréquence, jamais copiées. |

Registre : `public/data/lexical-register.json` contient une ligne par entrée ajoutée : id, lot, statut, attestation, sources consultées avec URL et licence, correspondance de traduction, note de relecture et MeSH. `media-licenses.json` renvoie vers ce registre. Le service worker ne le met pas en cache, comme `media-licenses.json`.

## 3. Méthode (scripts)

1. **Rédaction** dans `data-src/enrich/candidates/*.txt` : une ligne par entrée (`nature|mot|traductions|niveau|spécialité|phrase DE|phrase FR`), avec domaine, sous-domaine et lot déclarés par directives.
2. **`scripts/08-enrich-verify.mjs`** interroge l'API de Wiktionary DE et le SPARQL de Wikidata, puis met les réponses en cache (`data-src/enrich/cache/`).
3. **`scripts/09-enrich-import.mjs`** applique, dans l'ordre, ces filtres automatiques :
   - **Doublon** : la clé `dom|de` de `02-clean.mjs`, plus une clé normalisée sans article, parenthèses ni trait d'union, et une clé « infinitif substantivé » (das Zittern ↔ zittern). Le contrôle porte sur **tous les domaines** et à l'intérieur du lot.
   - **Attestation du lemme** : page Wiktionary DE avec la bonne classe de mot, ou lexème Wikidata, ou élément Wikidata lié au MeSH, ou, pour un groupe de mots, l'élément Wikidata ou le nom tête attesté.
   - **Genre** : l'article doit correspondre au genre donné par Wiktionary ou Wikidata.
   - **Phrase** : forme correcte ; au moins 5 mots en DE et 4 en FR ; pas de gabarit générique ; le mot apparaît dans la phrase ; phrase pas déjà présente dans la base ; pas de squelette de phrase répété (phrase-modèle).
   - **Traduction** : comparée aux traductions de Wiktionary et aux libellés Wikidata. Si une source la confirme, l'entrée prend le statut `verified-source`. Sinon, elle passe en relecture éditoriale (`data-src/enrich/review.json`) et prend le statut `verified-review`, ou est corrigée, ou est rejetée.
4. **`scripts/05-build-data.mjs`** fusionne `accepted.json` dans `words-<domaine>.json`. Il échoue si un doublon `dom|de` ou un id en double apparaît. **`07-media-licenses.mjs`** écrit le registre.

Chaque entrée nouvelle porte : `dom`, `subdomain`, `specialty_level` (basic / professional / advanced), `niv`, `reviewStatus` et, si elle existe, la valeur `mesh`. Les ids restent stables grâce à `data-src/enrich/ids.json` : Medizin à partir de 50000, Pflege nouveau à partir de 35000.

## 4. Statistiques (`data-src/enrich/stats.json`)

- **Statut** : 816 traductions confirmées par une source ouverte (`verified-source`) ; 305 relues éditorialement (`verified-review`), dont une trentaine avec sens précisé ou variante de la source ajoutée.
- **Attestation du lemme** : 922 par Wiktionary, 138 par un lexème Wikidata, 45 par un élément Wikidata lié au MeSH, 12 par composition (nom tête attesté), 4 par un élément Wikidata (groupe de mots).
- **Niveau** : A2 35, B1 175, B2 368, C1 543.
- **Spécialité** : basic 420, professional 576, advanced 125.
- **Sous-domaines Medizin** : les 23 sont représentés. Les plus fournis sont pathology (181) et anatomy (153) ; le moins fourni est pediatrics (9).
- **Sous-domaines Pflege** : les 13 sont représentés, de documentation (7) à daily_care (28).

## 5. Rejets (367) — motifs et exemples

Toutes les lignes sont conservées dans `data-src/enrich/rejected.json`, avec le fichier et le numéro de ligne d'origine.

| Motif | Nombre | Exemples |
|---|---|---|
| `doublon-existant` | 231 | der Daumen, die Lippe, das Hormon (déjà dans Général) ; der Dickdarm, die Bettpfanne (déjà dans Pflege) |
| `lemme-non-atteste` | 128 | die Halsschmerzen, die Bauchschmerzen, das Taubheitsgefühl, die Tablettenbox, der Wochendosierer, die Retardtablette : ni page Wiktionary DE ni lexème/élément Wikidata. Le rejet ne veut pas dire que le mot est faux ; il signale qu'aucune source ouverte ne permettait de le vérifier. |
| `doublon-lot` | 3 | zittern ↔ das Zittern, röntgen ↔ das Röntgen, stillen ↔ das Stillen |
| `rejet-relecture` | 2 | schwer verletzt, leicht verletzt (groupes adjectivaux, pas des lemmes) |
| `phrase-trop-courte` | 1 | die Mundtrockenheit (« Viele Medikamente verursachen Mundtrockenheit. ») |
| `phrase-modele` | 1 | die Lebererkrankung (même squelette de phrase qu'une autre entrée) |
| `mot-absent` | 1 | einreiben (seule la forme « eingerieben » figure dans la phrase) |

Les erreurs que les contrôles ont attrapées pendant la rédaction ont été corrigées dans les fichiers candidats avant l'import final, notamment :
- **genres faux** : der → die Plazenta, der → das Stoma, die → das Pflegebett, das → die Beatmungsmaske, die → das Missverständnis, die → das Rutschbrett ;
- **phrases trop courtes ou sans le mot**, réécrites : une vingtaine (jucken, Masern, Blutvergiftung, krankschreiben…) ;
- **groupes non lexicalisés retirés** : « das Zäpfchen gegen Fieber », « Spritze gegen Thrombose », « nüchtern bleiben ».

## 6. Échantillon contrôlé (50 entrées tirées au hasard, graine 20261217)

Méthode : tirage pseudo-aléatoire reproductible parmi les 1 121 entrées acceptées, puis relecture humaine du mot, du genre, de la traduction, de la phrase DE/FR et du niveau. 33 des 50 entrées sont confirmées par une source (`verified-source`), 17 ont été relues.

**Erreur trouvée et corrigée** : *die Gebrechlichkeit* avait une traduction anglaise (« frailty ») à côté de « fragilité ». Elle est remplacée par « fragilité ; syndrome de fragilité ». Une recherche de mots anglais dans toutes les traductions n'a trouvé aucun autre cas. Les 49 autres entrées de l'échantillon sont jugées correctes. Deux points restent à surveiller : « die Lotion … eingecremt » est un peu familier ; *die Krätze* est en C1 et pourrait descendre en B2.

| id | Domaine / sous-domaine | Mot | Traduction | Niv. / spéc. | Statut | Attestation | Contrôle de la traduction | Phrase (DE) |
|---|---|---|---|---|---|---|---|---|
| 35011 | pflege / hygiene | sterilisieren | stériliser | C1 / professional | verified-source | wiktionary | source : « stériliser » | Die Scheren werden nach dem Verbandwechsel sterilisiert. |
| 35036 | pflege / daily_care | die Lotion | lotion | B2 / basic | verified-source | wiktionary | source : « lotion » | Nach dem Waschen wird die trockene Haut mit Lotion eingecremt. |
| 35063 | pflege / nutrition | die passierte Kost | alimentation mixée | C1 / professional | verified-review | composition | relue — traduction relue (lot 1, 2026-12) ; aucune source ouverte ne la confirmait mot pour mot | Wegen der Schluckstörung bekommt der Bewohner passierte Kost. |
| 35069 | pflege / nutrition | ballaststoffreich | riche en fibres | C1 / basic | verified-review | wikidata-lexeme | relue — traduction relue (lot 1, 2026-12) ; aucune source ouverte ne la confirmait mot pour mot | Ballaststoffreiche Kost beugt Verstopfung vor. |
| 35077 | pflege / elimination | inkontinent | incontinent | C1 / professional | verified-review | wiktionary | relue — traduction relue (lot 1, 2026-12) ; aucune source ouverte ne la confirmait mot pour mot | Seit dem Schlaganfall ist der Patient inkontinent. |
| 35085 | pflege / monitoring | die Blutzuckermessung | contrôle de la glycémie ; mesure de la glycémie | B1 / professional | verified-review | wiktionary | relue — traduction relue (lot 1, 2026-12) ; aucune source ouverte ne la confirmait mot pour mot | Vor jeder Mahlzeit steht eine Blutzuckermessung an. |
| 35109 | pflege / communication | der Dolmetscher | interprète | B1 / basic | verified-source | wiktionary | source : « interprète » | Für das Aufklärungsgespräch wird ein Dolmetscher bestellt. |
| 35125 | pflege / palliative | der Totenschein | certificat de décès | C1 / professional | verified-source | wiktionary | source : « certificat de décès » | Der Arzt stellt den Totenschein aus. |
| 35130 | pflege / geriatrics | die Gebrechlichkeit | fragilité ; syndrome de fragilité | C1 / advanced | verified-source | wiktionary | source : « syndrome de fragilité » | Gebrechlichkeit erhöht das Risiko für Stürze. |
| 35150 | pflege / organisation | stationär | hospitalier ; en hospitalisation | B2 / professional | verified-review | wiktionary | relue — traduction relue (lot 1, 2026-12) ; aucune source ouverte ne la confirmait mot pour mot | Die Patientin muss stationär aufgenommen werden. |
| 35178 | pflege / mobilisation | der Treppenlift | monte-escalier | B2 / basic | verified-source | wiktionary | source : « monte-escalier » | Damit sie zu Hause bleiben kann, wurde ein Treppenlift eingebaut. |
| 35184 | pflege / daily_care | die Hautfalte | pli de la peau ; pli cutané | B2 / professional | verified-review | wiktionary | relue — libellé de la source ajouté comme variante après relecture | Die Hautfalten unter der Brust werden gut abgetrocknet. |
| 35197 | pflege / medication | eintropfen | instiller | C1 / professional | verified-review | wikidata-lexeme | relue — traduction relue (lot 1, 2026-12) ; aucune source ouverte ne la confirmait mot pour mot | Die Augentropfen werden morgens und abends eingetropft. |
| 50016 | medizin / anatomy | die Handfläche | paume de la main | B1 / basic | verified-source | wiktionary | source : « paume » | Der Ausschlag zeigt sich vor allem auf den Handflächen. |
| 50045 | medizin / anatomy | die Pupille | pupille | B2 / professional | verified-source | wiktionary | source : « pupille » | Bei der Kontrolle leuchtet die Pflegekraft in beide Pupillen. |
| 50068 | medizin / anatomy | die Pfortader | veine porte | C1 / advanced | verified-source | wikidata-lexeme | source : « veine porte » | Die Pfortader bringt das Blut aus dem Darm zur Leber. |
| 50116 | medizin / physiology | die Herzfrequenz | fréquence cardiaque | B2 / professional | verified-source | wiktionary | source : « fréquence cardiaque » | Beim Sport steigt die Herzfrequenz deutlich an. |
| 50117 | medizin / physiology | die Atemfrequenz | fréquence respiratoire | B2 / professional | verified-source | wiktionary | source : « fréquence respiratoire » | Die Atemfrequenz liegt bei zwanzig Zügen pro Minute. |
| 50119 | medizin / physiology | die Wundheilung | cicatrisation | B2 / professional | verified-source | wikidata-lexeme | source : « cicatrisation » | Bei Rauchern ist die Wundheilung oft verzögert. |
| 50120 | medizin / physiology | die Blutgerinnung | coagulation sanguine ; coagulation | B2 / professional | verified-source | wiktionary | source : « coagulation sanguine » | Das Medikament hemmt die Blutgerinnung. |
| 50157 | medizin / symptoms | fiebrig | fiévreux | B2 / basic | verified-source | wiktionary | source : « fiévreux » | Das Kind wirkt fiebrig und will nichts essen. |
| 50167 | medizin / cardiology | der Bluthochdruck | hypertension artérielle ; hypertension | B1 / basic | verified-source | wiktionary | source : « hypertension » | Viele Menschen wissen nicht, dass sie Bluthochdruck haben. |
| 50220 | medizin / psychiatry | die posttraumatische Belastungsstörung | trouble de stress post-traumatique | C1 / advanced | verified-source | wiktionary | source : « trouble de stress post-traumatique » | Viele Geflüchtete leiden an einer posttraumatischen Belastungsstörung. |
| 50279 | medizin / laboratory | das Cholesterin | cholestérol | B2 / basic | verified-source | wiktionary | source : « cholestérol » | Fettes Fleisch enthält viel Cholesterin. |
| 50352 | medizin / emergency | die Unterkühlung | hypothermie | C1 / professional | verified-source | wiktionary | source : « hypothermie » | Der Mann wurde mit starker Unterkühlung aus dem See gerettet. |
| 50382 | medizin / pharmacology | das Ibuprofen | ibuprofène | B1 / basic | verified-source | wiktionary | source : « ibuprofène » | Gegen die Rückenschmerzen nimmt er Ibuprofen. |
| 50388 | medizin / devices | der Rollator | déambulateur à roues ; rollator | B2 / basic | verified-source | wiktionary | source : « déambulateur » | Mit dem Rollator geht die Patientin allein über den Flur. |
| 50390 | medizin / devices | das Inhaliergerät | inhalateur ; nébuliseur | C1 / professional | verified-source | wiktionary | source : « inhalateur » | Das Inhaliergerät wird nach jedem Gebrauch gereinigt. |
| 50453 | medizin / pathology | die Lymphknotenschwellung | adénopathie ; ganglion gonflé | C1 / professional | verified-source | wikidata-lexeme | source : « adénopathie » | Eine schmerzlose Lymphknotenschwellung muss abgeklärt werden. |
| 50471 | medizin / symptoms | die Ohnmacht | évanouissement | B2 / basic | verified-review | wiktionary | relue — traduction relue (lot 1, 2026-12) ; aucune source ouverte ne la confirmait mot pour mot | In der Hitze ist sie in Ohnmacht gefallen. |
| 50476 | medizin / symptoms | die Abgeschlagenheit | abattement ; épuisement | C1 / professional | verified-review | wiktionary | relue — traduction relue (lot 1, 2026-12) ; aucune source ouverte ne la confirmait mot pour mot | Neben dem Fieber klagt die Patientin über starke Abgeschlagenheit. |
| 50512 | medizin / neurology | ansprechbar | réactif ; capable de répondre | C1 / professional | verified-review | wiktionary | relue — traduction relue (lot 1, 2026-12) ; aucune source ouverte ne la confirmait mot pour mot | Der Patient ist wach und ansprechbar. |
| 50547 | medizin / radiology | der Ultraschall | échographie ; ultrasons | B1 / basic | verified-review | wiktionary | relue — traduction relue (lot 1, 2026-12) ; aucune source ouverte ne la confirmait mot pour mot | Beim Ultraschall sieht man das Baby schon gut. |
| 50572 | medizin / pharmacology | das Beruhigungsmittel | calmant ; tranquillisant | B2 / basic | verified-review | wiktionary | relue — traduction relue (lot 1, 2026-12) ; aucune source ouverte ne la confirmait mot pour mot | Vor der Untersuchung bekam der Patient ein Beruhigungsmittel. |
| 50651 | medizin / pharmacology | rezeptpflichtig | soumis à ordonnance | C1 / professional | verified-review | wiktionary | relue — traduction relue (lot 1, 2026-12) ; aucune source ouverte ne la confirmait mot pour mot | Dieses starke Schlafmittel ist in Deutschland rezeptpflichtig. |
| 50652 | medizin / patient_record | krankschreiben | mettre en arrêt maladie | B1 / basic | verified-review | wiktionary | relue — traduction relue (lot 1, 2026-12) ; aucune source ouverte ne la confirmait mot pour mot | Kann die Ärztin ihn für eine Woche krankschreiben? |
| 50679 | medizin / patient_record | die Fallbesprechung | réunion de synthèse ; discussion de cas | C1 / professional | verified-review | wiktionary | relue — traduction relue (lot 1, 2026-12) ; aucune source ouverte ne la confirmait mot pour mot | In der Fallbesprechung entscheidet das Team über die Therapie. |
| 50711 | medizin / anatomy | das Milchgebiss | dents de lait | B2 / basic | verified-source | wiktionary | source : « dents de lait » | Mit sechs Jahren beginnt das Milchgebiss zu wackeln. |
| 50719 | medizin / pathology | die Gehörlosigkeit | surdité | C1 / professional | verified-source | wiktionary | source : « surdité » | Wegen ihrer Gehörlosigkeit kommuniziert sie in Gebärdensprache. |
| 50720 | medizin / pathology | die Lepra | lèpre | C1 / professional | verified-source | wiktionary | source : « lèpre » | Lepra ist heute mit Antibiotika heilbar. |
| 50726 | medizin / pathology | die Krätze | gale | C1 / basic | verified-source | wiktionary | source : « gale » | Im Pflegeheim ist die Krätze ausgebrochen. |
| 50736 | medizin / pathology | die Unfruchtbarkeit | infertilité ; stérilité | C1 / professional | verified-source | wiktionary | source : « infertilité » | Wegen Unfruchtbarkeit lässt sich das Paar beraten. |
| 50754 | medizin / pathology | das Karpaltunnelsyndrom | syndrome du canal carpien | C1 / professional | verified-source | wikidata-lexeme | source : « syndrome du canal carpien » | Wegen des Karpaltunnelsyndroms schlafen ihr nachts die Finger ein. |
| 50764 | medizin / pathology | die Totgeburt | mort-né ; mortinaissance | C1 / professional | verified-source | wiktionary | source : « enfant mort-né » | Nach der Totgeburt wird das Paar psychologisch begleitet. |
| 50807 | medizin / surgery | das Kunstherz | cœur artificiel | C1 / professional | verified-source | wiktionary | source : « cœur artificiel » | Bis zur Transplantation lebt er mit einem Kunstherz. |
| 50829 | medizin / pneumology | der Pleuraerguss | épanchement pleural | C1 / advanced | verified-source | wikidata-item-mesh | source : « épanchement pleural » | Der Pleuraerguss wurde unter Ultraschall punktiert. |
| 50881 | medizin / pathology | die Lippenspalte | fente labiale ; bec-de-lièvre | C1 / professional | verified-source | wiktionary | source : « fente labiale » | Eine Lippenspalte lässt sich heute gut korrigieren. |
| 50896 | medizin / diagnostics | die Überlebensrate | taux de survie | C1 / professional | verified-source | wiktionary | source : « taux de survie » | Die Überlebensrate nach fünf Jahren liegt bei achtzig Prozent. |
| 50916 | medizin / pathology | die Trennungsangst | angoisse de séparation ; anxiété de séparation | C1 / professional | verified-review | wikidata-lexeme | relue — libellé de la source ajouté comme variante après relecture | Das Kleinkind hat bei der Aufnahme starke Trennungsangst. |
| 50924 | medizin / pharmacology | die Eizellspende | don d'ovocytes ; don d'ovule | C1 / professional | verified-review | wikidata-item-mesh | relue — libellé de la source ajouté comme variante après relecture | In Deutschland ist die Eizellspende verboten. |

## 7. Les deux mots signalés : « floriere » et « Lohnung »

- **floriere** (Général) : c'est une forme fléchie (1re personne du singulier). Le Wiktionary DE ne la présente que comme forme de **florieren** (révision 10289285). Le lemme est corrigé en « florieren » ; la traduction « prospérer » et la phrase restent inchangées.
- **Lohnung** (Général) : la forme n'est pas attestée (pas de page Wiktionary DE, 0 résultat de recherche, pas de lexème Wikidata). L'entrée est corrigée en **die Entlohnung** (Wiktionary DE révision 10501417 ; Wikidata L839214, féminin). La phrase d'exemple employait déjà « Entlohnung » ; les traductions sont « rémunération ; salaire ».
- Les deux corrections se trouvent dans `FIX_WORD` (`scripts/enrich-lib.mjs`). Elles sont appliquées par `05-build-data.mjs` et listées dans `lexical-register.json` (`corrections`). Contrôlé dans `words-general.json` : id 7630 « florieren », id 7996 « die Entlohnung ».

## 8. Limites connues

- **305 traductions** n'ont été confirmées mot pour mot par aucune source ouverte. Elles ont été relues une par une ; la note de relecture se trouve dans `review.json` et dans le registre. Une seconde relecture par une personne du métier (soignant·e francophone) reste souhaitable, surtout pour les termes C1/advanced.
- Le contrôle d'attestation est strict et rejette des mots corrects : composés courants sans page Wiktionary, pluriels seuls (Halsschmerzen) et verbes à particule séparée dans la phrase (einreiben).
- Les **583 mots Pflege existants** n'ont toujours ni `subdomain` ni `specialty_level` ; seuls les ajouts en ont.
- Les phrases d'exemple sont de la rédaction originale. Les corpus Tatoeba et la liste allemande du MeSH de ZB MED ne sont pas encore importés (voir le plan).
- L'interface affiche le domaine Medizin partout où elle liste les domaines. Elle n'offre pas encore de filtre par sous-domaine ni par `specialty_level`.
- Hors périmètre, remarqué en passant : Général contient à la fois « die Wohnung » (id 663) et « Wohnung » sans article (id 9519).
