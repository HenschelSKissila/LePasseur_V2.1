# CAHIER DES CHARGES — LE PASSEUR Deutsch V4

**Enrichissement lexical · Ingénierie · Médecine · Images et médias · Évaluation du vocabulaire**  
**Date : 17 décembre 2026**  
**Document de spécification fonctionnelle et technique — base : `CAHIER_DES_CHARGES.md` (V3) et analyse complémentaire des ressources publiques.**

---

## 0. Décisions de cadrage

Cette V4 conserve la philosophie de la V3 : une application d'apprentissage du vocabulaire allemand, centrée sur la mémorisation, la compréhension, la reconnaissance visuelle et l'emploi de mots et d'expressions en contexte.

Les décisions suivantes sont obligatoires :

1. **Conserver les 11 formats d'exercices existants dans la V3.** Aucun format n'est supprimé ou remplacé par une version à sept exercices.
2. **Conserver les domaines et les données déjà validés** : Général, Technik et Pflege. Ajouter un domaine médical plus large, sans supprimer Pflege.
3. **Remplacer le test de niveau actuel trop court par un test lexical approfondi par palier A1, A2, B1, B2, C1 et C2.**
4. Le test évalue uniquement la connaissance du vocabulaire allemand de l'application : mot, sens, article, orthographe, reconnaissance d'image, compréhension audio et expressions.
5. **Ne pas intégrer d'épreuves Goethe, TestDaF ou d'examen officiel** : pas de Lesen, Schreiben, Sprechen ou rédaction libre. La saisie d'un mot ou d'une expression courte reste autorisée comme exercice lexical.
6. L'objectif de contenu est d'atteindre **15 000 unités lexicales validées**, puis idéalement **20 000**, en comptant séparément les mots/entrées lexicales et les expressions.
7. Les nouveaux contenus doivent être dédoublonnés par rapport à la base actuelle avant intégration. Les listes de cette spécification sont des pistes de travail, pas des ajouts déjà validés contre les fichiers JSON complets.
8. Les images, fichiers audio et vidéos doivent posséder une provenance et une licence enregistrées. « Gratuit à consulter » ne veut pas dire « libre à copier ou redistribuer ».

### Hors périmètre

- Préparation ou simulation des examens Goethe-Zertifikat, TestDaF, telc ou ECL.
- Rédaction de lettres, dissertations, textes libres ou rapports.
- Évaluation de la grammaire générale comme compétence autonome.
- Évaluation de l'expression orale libre.
- Diagnostic médical, conseil de santé ou formation à la décision clinique. Le contenu médical sert à apprendre la langue et la terminologie, pas à remplacer une formation professionnelle.

---

## 1. Analyse de l'existant — base de départ V3

Les chiffres ci-dessous sont ceux du cahier V3 fourni avec la demande. Ils doivent être recalculés automatiquement à partir des fichiers JSON avant toute nouvelle importation.

| Élément | État indiqué dans V3 |
|---|---:|
| Entrées `VOCAB` avant fusion | 11 873 |
| Mots uniques après fusion | 8 535 |
| Entrées `EXPR` avant fusion | 3 121 |
| Expressions après fusion | 3 085 |
| Domaine Général | 7 354 mots |
| Domaine Pflege | 583 mots |
| Domaine Technik | 598 mots |
| Mots associés à un pictogramme ARASAAC validé | 2 619 |
| Phrases d'exemple révisées | 898 |
| Traductions d'expressions révisées | 59 |

**Total lexical de référence : 8 535 mots + 3 085 expressions = 11 620 unités lexicales.** Il faut afficher ces deux totaux séparément dans l'application : une expression de plusieurs mots ne doit jamais être comptée comme un mot simple.

### 1.1 Ce qu'il faut conserver

- Les identifiants historiques et la possibilité de retrouver la progression de la V1/V2.
- Les articles allemands et leur code couleur existant.
- Les niveaux A1 à C2 et les catégories actuelles d'expressions.
- Les systèmes de répétition espacée, XP, séries, badges, statistiques, thèmes et fonctionnement hors ligne.
- Les 11 formats d'exercices de la section 5 de ce document.
- Les 2 619 associations pictographiques déjà validées, sous réserve de respecter leur licence.

### 1.2 Priorités de correction V3

Les défauts déjà signalés dans la V3 restent des critères de qualité : doublons, réponses identiques dans les QCM, synonymes utilisés comme distracteurs, phrases génériques ou sans le mot étudié, traductions tronquées, données mal formées et bug HTML.

L'enrichissement ne doit pas augmenter le volume au détriment de la qualité. Une entrée correcte et documentée vaut mieux que dix traductions approximatives.

---

## 2. Objectif lexical : 15 000 puis 20 000 mots uniques

### 2.1 Cibles chiffrées

| Étape | Mots uniques | Expressions (comptées séparément) |
|---|---:|---:|
| Base V3 annoncée | 8 535 | 3 085 |
| Première cible V4 | **15 000** | viser 4 000 environ |
| Cible complète | **20 000** | viser 4 000 à 4 600 |

Pour passer de 8 535 à 15 000 mots, il faut obtenir au minimum **6 465 ajouts nets** après dédoublonnage. Pour atteindre 20 000 mots, il faut environ **11 465 ajouts nets**. Les expressions ne sont pas incluses dans ces deux objectifs : elles constituent un compteur séparé. À titre indicatif, viser 1 000 à 1 500 nouvelles expressions nettes permettrait de passer d'environ 3 085 à 4 085–4 585 expressions. Ce sont des objectifs de planification, pas des volumes déjà collectés.

### 2.2 Répartition indicative des nouveaux mots pour la cible de 20 000

La répartition suivante est une cible éditoriale. Elle sera adaptée après comparaison avec les fichiers existants.

| Domaine de collecte | Sous-domaines | Objectif indicatif de nouveaux mots pour viser 20 000 |
|---|---|---:|
| Ingénierie | Électricité (1 400), mécanique (1 200), électronique (1 200), informatique (1 000), physique (800), automatisation (1 200), production/maintenance (200) | **7 000** |
| Médecine | Anatomie/physiologie (600), symptômes/pathologies (800), diagnostic/laboratoire (800), radiologie (450), pharmacologie (550), procédures/chirurgie (550), urgences/soins intensifs (550), dossier patient/communication clinique (165) | **4 465** |
| **Total indicatif de nouveaux mots** |  | **11 465** |

Ces volumes sont des quotas de collecte nets après dédoublonnage, et non des résultats déjà obtenus. Pour les expressions, viser séparément **1 000 à 1 500 nouvelles expressions validées** au-delà des 3 085 actuelles.

### 2.3 Principe de classement : deux axes distincts

Un terme spécialisé ne doit pas être automatiquement classé C1 ou C2 simplement parce qu'il est technique ou médical. La difficulté linguistique et la spécialité professionnelle sont deux informations différentes.

Chaque entrée doit pouvoir porter :

- `niv` : niveau linguistique estimé A1–C2, en fonction de l'usage, de la fréquence et de la difficulté de compréhension ;
- `domain` : `general`, `engineering`, `medicine` ;
- `subdomain` : par exemple `electrical`, `mechanical`, `electronics`, `computer_science`, `physics`, `automation`, `anatomy`, `cardiology`, `laboratory`, `radiology`, `surgery`, `emergency`, `pharmacology`, `pflege` ;
- `specialty_level` : `basic`, `professional`, `advanced`, pour indiquer la technicité du concept sans la confondre avec le CECR.

Les mots professionnels rares seront généralement proposés à partir de B2, mais leur niveau devra être décidé entrée par entrée. Le vocabulaire courant des soins, des outils ou du matériel peut apparaître plus tôt.

---

## 3. Structure des domaines et des spécialités

### 3.1 Domaine Général

Conserver le contenu actuel. Compléter uniquement les lacunes constatées : vie quotidienne, travail, administration, logement, santé courante, mobilité, environnement, études, communication et expressions fréquentes.

### 3.2 Domaine Technik — ingénierie

Créer les filtres spécialisés suivants :

1. **Elektrotechnik** : électrotechnique, circuits, courant alternatif et continu, tension, puissance, réseaux, transformateurs, machines électriques, protection, mise à la terre, mesures.
2. **Elektronik** : composants, semi-conducteurs, diodes, transistors, amplificateurs, convertisseurs, circuits imprimés, soudure, microcontrôleurs, traitement du signal.
3. **Maschinenbau / Mechanik** : mécanique, matériaux, résistance des matériaux, engrenages, roulements, arbres, accouplements, tolérances, ajustements, vibrations, maintenance, fabrication.
4. **Informatik** : programmation, algorithmes, structures de données, systèmes, réseaux, bases de données, cybersécurité, logiciels embarqués, cloud et gestion de versions.
5. **Physik** : mécanique, thermodynamique, optique, électromagnétisme, physique des matériaux, mesures, incertitudes et grandeurs physiques.
6. **Automatisierungstechnik** : SPS/PLC, capteurs, actionneurs, régulation, commande, asservissement, robotique, variateurs, bus de terrain, HMI, sécurité machine et diagnostic de défauts.
7. **Produktion und Instandhaltung** : production, fabrication, montage, contrôle qualité, maintenance et sécurité industrielle.

### 3.3 Domaine Medizin — médecine et santé

Ajouter le domaine `medicine`, tout en gardant `Pflege` comme spécialité accessible séparément.

Sous-domaines recommandés :

1. Anatomie et topographie du corps humain.
2. Physiologie et fonctions des organes.
3. Symptômes, signes cliniques et douleur.
4. Maladies et pathologies par spécialité.
5. Anamnèse, examen clinique et diagnostic.
6. Laboratoire, analyses et paramètres biologiques.
7. Radiologie et imagerie médicale.
8. Cardiologie et médecine vasculaire.
9. Pneumologie et soins respiratoires.
10. Neurologie et psychiatrie.
11. Gastroentérologie, néphrologie et endocrinologie.
12. Chirurgie, anesthésie et soins intensifs.
13. Urgences, traumatologie et médecine de premier recours.
14. Pharmacologie, médicaments et administration thérapeutique.
15. Matériel, dispositifs médicaux et actes techniques.
16. Dossier patient, consentement, transmission et sortie d'hôpital.
17. Pflege : hygiène, mobilisation, alimentation, surveillance, soins quotidiens et documentation.

---

## 4. Sources de données lexicales à exploiter

### 4.1 Sources prioritaires réellement intéressantes

| Source | Domaine / contenu | Format et licence connue | Utilisation recommandée |
|---|---|---|---|
| [German MeSH 2026 — ZB MED](https://www.zbmed.de/en/about/press/latest-news/article/for-research-libraries-and-ai-zb-med-publishes-the-german-mesh-2026) | Médecine, anatomie, maladies, médicaments, techniques, phénomènes biologiques ; 107 299 termes et synonymes annoncés | XML et CSV ; CC BY 4.0 | **Source prioritaire.** Importer les libellés allemands, synonymes et hiérarchie. Les traductions françaises doivent être validées séparément. |
| [PseudonyMed — liste médicale allemande construite depuis Wikidata](https://github.com/fre-ms/PseudonyMed) | Environ 40 000 termes allemands médicaux : libellés et alias liés à ICD-10, ATC, INN et MeSH ; liste anatomique supplémentaire | Fichiers texte ; la description du dépôt indique que la liste médicale est issue de Wikidata sous CC0 | Source très intéressante pour générer des candidats et retrouver des synonymes. Vérifier la provenance du fichier et le contenu avant import. |
| [wordlist-medicalterms-de](https://github.com/glutanimate/wordlist-medicalterms-de) | 6 532 termes médicaux allemands | TXT UTF-8 ; GPL-3.0 indiquée par le dépôt | Source de comparaison et de repérage de lacunes. Ne pas intégrer sans respecter les obligations GPL et vérifier la compatibilité avec la distribution de l'application. |
| [MeSpEn Medical Glossaries](https://github.com/PlanTL-GOB-ES/MeSpEn_Glossaries) | Glossaires médicaux bilingues ; 169 entrées français–allemand annoncées, autres combinaisons linguistiques disponibles | TSV ; CC BY 4.0 | Petite source d'appoint utile pour les traductions français–allemand et les contrôles de terminologie. |
| [LOINC](https://loinc.org/) | Observations cliniques, analyses, mesures, examens et panels de laboratoire | Téléchargement/API ; licence ouverte avec conditions propres, usage commercial et non commercial autorisé | Source complémentaire pour le laboratoire et les examens. Respecter l'association identifiant–libellé, l'avis de licence et les règles de contenu tiers. Éviter de créer une traduction dérivée de LOINC sans suivre les conditions spécifiques. |
| [ICD-10-GM — BfArM](https://www.bfarm.de/DE/Kodiersysteme/Klassifikationen/ICD/ICD-10-GM/_node.html) | Nomenclature officielle des diagnostics et maladies en Allemagne | Téléchargements gratuits ; conditions d'utilisation spécifiques BfArM | Référence de validation et de découverte. Vérifier le contrat de téléchargement et les conditions de réutilisation avant d'intégrer des données. |
| [OPS — BfArM](https://www.bfarm.de/EN/Code-systems/Classifications/OPS-ICHI/OPS/_node.html) | Actes, interventions, procédures et mesures médicales | XML/ClaML, HTML, CSV/TXT et PDF ; conditions BfArM | Référence pour les verbes d'actes médicaux et le vocabulaire procédural ; ne pas supposer que le contenu est sous licence ouverte standard. |
| [Wiktionary via Wiktextract / Kaikki](https://kaikki.org/dewiktionary/rawdata.html) | Lemmes allemands, catégories grammaticales, sens, formes flexionnelles, étymologies, parfois IPA et audio | JSONL ; données Wiktionary sous CC BY-SA et GFDL | Très grande source de couverture lexicale et de métadonnées grammaticales. Filtrer par POS et domaine. Respecter l'attribution et les obligations ShareAlike. Ce n'est pas une liste CECR certifiée. |
| [OpenThesaurus](https://www.openthesaurus.de/about/download) | Synonymes, variantes et relations lexicales allemandes | Téléchargements texte/MySQL ; CC BY-SA 4.0 ou LGPL selon le choix de téléchargement | Très utile pour compléter synonymes, variantes et contrôles anti-doublons. Respecter la licence choisie et citer OpenThesaurus. |
| [Tatoeba](https://tatoeba.org/en/downloads) | Phrases allemandes avec traductions, dont français | Téléchargements ; CC BY 2.0 FR et sous-ensemble CC0. La licence audio est indiquée par contributeur | Source d'exemples contextualisés. Contrôler la qualité grammaticale et la pertinence métier. Ne réutiliser l'audio que lorsque sa licence individuelle le permet. |

### 4.2 Sources techniques de consultation et validation

| Source | Ce qu'elle apporte | Limite / règle |
|---|---|---|
| [THWS LanguageBase](https://languagebase.thws.de/en/) | Environ 3 764 termes techniques allemands–anglais visibles, issus de supports de cours universitaires ; filtres par faculté et cours | Très bonne base pour repérer les lacunes en génie électrique, automatisation et ingénierie. Aucune licence de réutilisation explicite n'est affichée sur la page consultée : utiliser pour vérifier un terme, pas pour aspirer et redistribuer toute la base sans autorisation. |
| [DIN-TERMinology](https://www.din.de/en/services/terminology) | Plus d'un million de termes et définitions, dont 210 000 termes définis dans des normes avec équivalents allemand/anglais/français | Consultation publique gratuite, mais cela ne constitue pas une licence ouverte de réutilisation massive. Utiliser comme référence humaine et demander les autorisations nécessaires pour toute extraction. |
| Documentation et glossaires Siemens | Terminologie industrielle, automatismes, entraînements, réseaux, sécurité, instrumentation | Utiliser pour vérifier le sens technique et les collocations ; respecter les droits des documents et ne pas recopier des listes propriétaires sans autorisation. |
| Documentation des fabricants d'équipements | Termes réellement employés dans les notices et interfaces industrielles | Source de validation contextuelle, pas une autorisation automatique de redistribution de la documentation. |

### 4.3 Correction d'une piste DeepSeek

Le dépôt actuellement accessible [mitcad/Mitcad](https://github.com/mitcad/Mitcad) est un logiciel de CAO paramétrique open source sous licence MIT. La page du dépôt consultée ne contient pas le fichier `translations.md` décrit dans le texte DeepSeek et ne constitue pas le glossaire technique annoncé. **Ne pas l'utiliser comme source lexicale sans retrouver un autre dépôt exact et vérifier son contenu.**

### 4.4 Règles d'importation des sources

1. Télécharger uniquement les données dont la licence et la provenance sont vérifiables.
2. Conserver les fichiers bruts dans `data/imports/raw/`, sans les modifier.
3. Convertir les données dans une zone temporaire `data/imports/staging/`.
4. Dédupliquer contre les 8 535 mots et 3 085 expressions actuels, puis contre les imports déjà validés.
5. Ne pas importer automatiquement une liste de 100 000 concepts : commencer par les domaines prioritaires et sélectionner les termes réellement utiles à un apprenant.
6. Traduire en français avec une validation humaine ou une source bilingue contrôlée. Les traductions automatiques peuvent créer des faux amis, des sens trop larges ou des termes impropres au contexte allemand.
7. Attribuer une source, une version et une licence à chaque lot d'import.
8. Garder les termes rejetés et les motifs de rejet dans un rapport pour éviter de les reproposer lors des prochains imports.

---

## 5. Lots lexicaux à ajouter en priorité

Les exemples ci-dessous sont des **candidats de collecte**. Ils doivent être comparés à la base existante, normalisés et validés avant leur insertion. Les articles et traductions sont proposés comme point de départ.

### 5.1 Électricité, réseaux et machines électriques

| Allemand | Français | Remarque de contexte |
|---|---|---|
| die Netzspannung | la tension du réseau | Électricité / alimentation |
| der Wechselrichter | l'onduleur | Conversion DC/AC |
| der Frequenzumrichter | le variateur de fréquence | Commande des moteurs |
| der Leistungsschalter | le disjoncteur de puissance | Protection électrique |
| der Fehlerstrom-Schutzschalter | l'interrupteur différentiel | Protection des personnes |
| die Schutzerdung | la mise à la terre de protection | Sécurité électrique |
| die Isolationsmessung | la mesure d'isolement | Maintenance / contrôle |
| der Kurzschluss | le court-circuit | Défaut électrique |
| der Leerlauf | le fonctionnement à vide | Machines électriques |
| der Wirkungsgrad | le rendement | Conversion énergétique |
| die Blindleistung | la puissance réactive | Réseaux électriques |
| der Leistungsfaktor | le facteur de puissance | Réseaux / convertisseurs |
| die Oberschwingung | l'harmonique | Qualité de l'énergie |
| der Überspannungsschutz | la protection contre les surtensions | Protection |
| die Stromschiene | le jeu de barres | Distribution électrique |

### 5.2 Mécanique, matériaux et production

| Allemand | Français | Remarque de contexte |
|---|---|---|
| das Drehmoment | le couple | Machines et transmission |
| das Wälzlager | le roulement | Mécanique |
| die Passung | l'ajustement | Tolérancement |
| der Rundlauf | le faux-rond / la concentricité | Métrologie / usinage |
| die Fluchtung | l'alignement | Arbres et accouplements |
| die Zugfestigkeit | la résistance à la traction | Matériaux |
| die Wärmeleitfähigkeit | la conductivité thermique | Thermique |
| die Schwingungsdämpfung | l'amortissement des vibrations | Dynamique |
| die Oberflächenrauheit | la rugosité de surface | Fabrication / contrôle |
| die Maßtoleranz | la tolérance dimensionnelle | Conception mécanique |
| die Welle | l'arbre | Transmission mécanique |
| die Kupplung | l'accouplement | Transmission |
| das Zahnrad | l'engrenage / la roue dentée | Mécanique |
| die Schmierung | la lubrification | Maintenance |
| der Werkstoff | le matériau | Science des matériaux |

### 5.3 Électronique, informatique et automatisation

| Allemand | Français | Remarque de contexte |
|---|---|---|
| die Leiterplatte | le circuit imprimé | Électronique |
| die Leiterbahn | la piste conductrice | PCB |
| die Lötstelle | le joint de soudure | Assemblage électronique |
| der Mikrocontroller | le microcontrôleur | Embarqué |
| der Halbleiter | le semi-conducteur | Électronique |
| der Näherungssensor | le capteur de proximité | Instrumentation |
| der Feldbus | le bus de terrain | Automatisation |
| der Regelkreis | la boucle de régulation | Automatique |
| die Stellgröße | la grandeur de commande | Régulation |
| die Regelabweichung | l'écart de régulation | Régulation |
| die speicherprogrammierbare Steuerung (SPS) | l'automate programmable industriel | Automatisation |
| die Prozessvisualisierung | la visualisation du procédé | Supervision / HMI |
| die Messunsicherheit | l'incertitude de mesure | Métrologie |
| die Fehlerbehandlung | la gestion des erreurs | Informatique / contrôle |
| die Versionsverwaltung | la gestion des versions | Développement logiciel |
| die Laufzeit | le temps d'exécution | Informatique |
| der Quellcode | le code source | Informatique |
| die Datenbankabfrage | la requête de base de données | Informatique |
| die Schnittstelle | l'interface | Informatique / électronique |
| die Inbetriebnahme | la mise en service | Industrie |

### 5.4 Médecine — anatomie, clinique et pathologies

| Allemand | Français | Sous-domaine |
|---|---|---|
| die Blutgasanalyse | l'analyse des gaz du sang | Laboratoire / urgences |
| das Blutbild | la numération formule sanguine / hémogramme | Laboratoire |
| der Entzündungsparameter | le marqueur inflammatoire | Laboratoire |
| die Niereninsuffizienz | l'insuffisance rénale | Néphrologie |
| die Herzinsuffizienz | l'insuffisance cardiaque | Cardiologie |
| die Atemnot | la dyspnée / difficulté respiratoire | Pneumologie / urgences |
| der Brustschmerz | la douleur thoracique | Clinique |
| der Schlaganfall | l'accident vasculaire cérébral | Neurologie |
| der Krampfanfall | la crise convulsive | Neurologie / urgences |
| die Sepsis | le sepsis | Médecine intensive |
| die Thrombose | la thrombose | Vasculaire |
| die Embolie | l'embolie | Vasculaire / urgences |
| die Hypoglykämie | l'hypoglycémie | Endocrinologie |
| die Hyperglykämie | l'hyperglycémie | Endocrinologie |
| die Sonographie | l'échographie | Imagerie |
| die Computertomographie (CT) | la tomodensitométrie / scanner | Imagerie |
| die Magnetresonanztomographie (MRT) | l'imagerie par résonance magnétique | Imagerie |
| die Lumbalpunktion | la ponction lombaire | Neurologie |
| die Biopsie | la biopsie | Diagnostic |
| die Intubation | l'intubation | Anesthésie / urgences |
| die Wundversorgung | les soins de plaie | Chirurgie / soins |
| die Differentialdiagnose | le diagnostic différentiel | Diagnostic |
| der Befund | le résultat / constat clinique | Dossier médical |
| die Anamnese | l'anamnèse / interrogatoire médical | Consultation |
| die Verlaufskontrolle | le contrôle évolutif / suivi | Suivi clinique |
| die Einwilligung | le consentement | Droit / éthique clinique |
| die Nebenwirkung | l'effet indésirable | Pharmacologie |
| die Dosierung | la posologie / le dosage | Pharmacologie |
| die Blutentnahme | le prélèvement sanguin | Acte médical |
| die Infusion | la perfusion | Thérapeutique |

### 5.5 Expressions professionnelles à intégrer

Les expressions ne doivent pas être limitées à une traduction mot à mot. Il faut enregistrer la construction, le cas, la préposition éventuelle et un exemple réaliste.

**Ingénierie :**

- eine Spannung messen — mesurer une tension ;
- einen Stromkreis schließen / unterbrechen — fermer / interrompre un circuit ;
- einen Kurzschluss verursachen — provoquer un court-circuit ;
- einen Frequenzumrichter parametrieren — paramétrer un variateur de fréquence ;
- eine SPS programmieren — programmer un automate ;
- einen Regelkreis einstellen — régler une boucle de régulation ;
- ein Bauteil montieren — monter un composant ;
- eine Welle ausrichten — aligner un arbre ;
- ein Lager schmieren — lubrifier un roulement ;
- ein Drehmoment übertragen — transmettre un couple ;
- eine Anlage in Betrieb nehmen — mettre une installation en service ;
- eine Störung beheben — supprimer / corriger un défaut ;
- eine Messreihe aufnehmen — réaliser une série de mesures ;
- die Messunsicherheit bestimmen — déterminer l'incertitude de mesure.

**Médecine :**

- eine Anamnese erheben — recueillir l'anamnèse ;
- einen Befund erheben — effectuer un examen / relever des constatations ;
- Blut abnehmen — effectuer un prélèvement sanguin ;
- eine Blutprobe entnehmen — prélever un échantillon de sang ;
- ein EKG schreiben — réaliser un ECG ;
- eine Diagnose stellen — poser un diagnostic ;
- eine Infusion legen — poser / mettre en place une perfusion ;
- eine Wunde versorgen — soigner une plaie ;
- einen Patienten aufnehmen / entlassen — admettre / faire sortir un patient ;
- eine Einwilligung einholen — recueillir un consentement ;
- eine Differentialdiagnose stellen — établir un diagnostic différentiel ;
- eine Verlaufskontrolle durchführen — effectuer un contrôle de suivi.

### 5.6 Types de contenus lexicaux à enrichir

L'import doit couvrir plus que des noms isolés :

- verbes techniques avec compléments et prépositions ;
- noms composés allemands et leur décomposition utile ;
- adjectifs de mesure, de matière, de risque et d'état ;
- abréviations courantes avec leur forme développée ;
- unités, grandeurs et symboles, lorsqu'ils sont utiles à la compréhension lexicale ;
- collocations et `Nomen-Verb-Verbindungen` ;
- expressions utilisées dans les consignes, procédures et transmissions professionnelles ;
- variantes terminologiques allemandes réellement attestées, sans multiplier les doublons.

---

## 6. Images, illustrations, schémas, audio et vidéos

### 6.1 Objectif visuel

Faire de l'image un véritable support de mémorisation, particulièrement pour les objets, outils, organes, parties du corps, équipements, composants, instruments et gestes professionnels.

Ne pas forcer une image pour chaque mot abstrait. Pour `die Verantwortung`, `die Zuverlässigkeit` ou `die Regelabweichung`, une phrase contextualisée ou un schéma peut être plus utile qu'une photo générique.

### 6.2 Banques d'images et d'illustrations

| Ressource | Contenu | Licence / limites | Usage conseillé |
|---|---|---|---|
| [Wikimedia Commons](https://commons.wikimedia.org/) | Photos, schémas, anatomie, équipements, machines, instruments, vidéos et sons | Licence propre à chaque fichier : domaine public, CC0, CC BY, CC BY-SA ou autres | **Source générale prioritaire.** Utiliser l'API Commons et lire les métadonnées de chaque média. Conserver auteur, source et licence exacte. |
| [Openverse](https://openverse.org/) | Moteur agrégateur de médias sous licences ouvertes | Filtres de licence (`CC0`, `PDM`, `CC BY`, etc.) ; toujours vérifier la page d'origine | Très bon outil de recherche multi-banques. Filtrer par licence compatible avec le mode de diffusion envisagé. |
| [Health Icons](https://healthicons.org/) | Icônes de santé : corps, organes, sang, diagnostics, dispositifs, médicaments, spécialités ; environ 775 icônes affichées | CC0 pour les icônes | **À intégrer en priorité** pour les pictogrammes médicaux et les catégories. |
| [Bioicons](https://bioicons.com/) | Illustrations scientifiques, cellules, physiologie, matériel de laboratoire, microbiologie, imagerie ; environ 2 829 icônes | Mélange de CC0, CC BY-SA, MIT et autres licences selon l'élément | Excellente source de schémas scientifiques. Enregistrer la licence de chaque icône, ne pas considérer toute la banque comme CC0. |
| [Servier Medical Art](https://smart.servier.com/) | Anatomie, organes, physiologie, procédures et illustrations médicales | CC BY 4.0 selon les conditions officielles du site ; attribution obligatoire | Source prioritaire pour les illustrations anatomiques et médicales, avec crédits affichés dans les détails de l'image. |
| [CDC Public Health Image Library (PHIL)](https://wwwn.cdc.gov/PHIL/) | Photos et vidéos de santé publique, microbiologie, maladies et équipements | Chaque fichier est marqué Public Domain ou Copyright Protected ; la plupart, mais pas tous, sont dans le domaine public | Utiliser uniquement les fichiers explicitement indiqués comme domaine public ou ceux pour lesquels une autorisation est obtenue. Crédit CDC et photographe si indiqué. |
| [ElectricalSymbolLibrary](https://github.com/basverdoes/ElectricalSymbolLibrary) | Symboles SVG de circuits électriques | Les symboles dans `src/symbols/` sont CC0 ; les autres fichiers du dépôt sont CC BY-NC-SA 4.0 | Très utile pour les QCM de symboles électriques. Limiter l'import aux SVG dont la licence CC0 est bien indiquée. |
| [ARASAAC](https://arasaac.org/) | Pictogrammes déjà présents dans la V3, objets, actions, soins et vie quotidienne | CC BY-NC-SA 4.0 : attribution, partage dans les mêmes conditions et restriction non commerciale | Conserver pour un usage non commercial conforme. Pour toute version commerciale, vérifier la compatibilité et ne pas réutiliser les pictogrammes sous cette licence sans autorisation appropriée. |
| [Pexels](https://www.pexels.com/) | Photos et vidéos, avec API de recherche | Licence Pexels ; contenu gratuit dans les limites des conditions d'utilisation. L'API demande un lien visible vers Pexels et recommande le crédit photographe | Utile pour photos d'objets, environnements professionnels et courtes séquences. Ne pas transformer l'application en banque d'images concurrente. Vérifier les conditions avant mise en cache hors ligne. |
| [Pixabay](https://pixabay.com/service/license-summary/) | Photos, illustrations, vidéos, audio et modèles | Licence Pixabay ; usage gratuit, attribution non obligatoire, mais interdiction de redistribuer le contenu tel quel en élément autonome | Bon appoint pour illustrations générales et vidéos. Ne pas proposer les médias comme fichiers indépendants à télécharger ou revendre. |
| [Mixkit](https://mixkit.co/license/) | Vidéos, sons et éléments créatifs | Deux licences vidéo distinctes : Free et Restricted. La Restricted est limitée aux usages personnels/non commerciaux | Utiliser seulement les clips portant explicitement la Free License si l'application peut être diffusée commercialement. Conserver la licence de chaque clip. |

### 6.3 Recherche d'images : méthode obligatoire

Pour chaque nouveau mot visuel :

1. Construire une requête à partir du lemme allemand, de son équivalent anglais, de son équivalent français et du sous-domaine.
2. Ajouter un mot de désambiguïsation. Exemple : `Lager bearing mechanical component`, et non simplement `Lager` ; `Leistungsschalter electrical circuit breaker`, et non `Schalter` seul.
3. Chercher plusieurs variantes : photo réelle, schéma technique, coupe transversale, pictogramme, anatomie ou équipement clinique.
4. Obtenir plusieurs candidats, puis éliminer ceux qui représentent un autre sens, une autre pièce ou un équipement ressemblant mais différent.
5. Contrôler l'image sur la page source, l'auteur, la licence, les conditions commerciales éventuelles et la qualité de l'image.
6. Valider le choix avec un humain. Pour les équipements électriques, les schémas et les organes, demander si nécessaire une validation technique ou médicale.
7. Enregistrer l'original, la miniature optimisée, les crédits et les informations de licence.

**Règle essentielle :** une image ne doit pas être attachée à un mot uniquement parce que son nom de fichier ou sa légende contient une traduction proche. Les homonymes et les sens spécialisés doivent être vérifiés.

### 6.4 Objectifs de couverture visuelle

- Priorité 1 : illustrer tous les mots concrets utilisés dans les quiz `Image → mot` et `Mot → image`.
- Objectif de progression : viser au moins 60 % des mots concrets avec un visuel validé au fur et à mesure des lots d'enrichissement.
- Chaque terme abstrait peut utiliser un schéma, un exemple contextualisé ou aucun visuel.
- Pour les termes ambigus, préférer deux visuels légendés par sens plutôt qu'une illustration trompeuse.
- Pour les tests, ne sélectionner que des mots dont les images sont disponibles et vérifiées.

### 6.5 Vidéos courtes

La vidéo doit rester complémentaire : elle est plus lourde qu'une image et ne doit pas ralentir la PWA.

Cas d'usage pertinents :

- fonctionnement d'un moteur, d'un engrenage, d'un vérin ou d'un actionneur ;
- mouvement d'un robot, d'un convoyeur ou d'un bras articulé ;
- processus de soudure ou montage d'un composant ;
- mesure avec un multimètre ou un oscilloscope ;
- gestes de soins non sensibles et démonstrations pédagogiques autorisées ;
- animation de flux sanguin, respiration ou mouvement articulaire.

Spécifications : clips de 3 à 15 secondes, lecture à la demande, miniature locale, compression web, sous-titres ou courte légende allemande et traduction française. Ne pas imposer la vidéo à chaque carte. Le mode hors ligne doit rester utilisable sans vidéo ; le téléchargement des médias lourds doit être un choix de l'utilisateur.

### 6.6 Audio et prononciation

- Afficher un bouton d'écoute pour les mots et expressions importants.
- Privilégier les enregistrements prononcés par des locuteurs natifs et les fichiers dont les licences sont vérifiées.
- Wiktionary/Commons et Tatoeba peuvent fournir des audios, mais la licence doit être contrôlée pour chaque fichier ; Tatoeba indique la licence choisie par son contributeur.
- Une synthèse vocale locale peut servir de solution de secours, mais le rendu et la disponibilité hors ligne dépendent du navigateur et des voix installées sur l'appareil.
- Ne pas considérer une voix synthétique comme un enregistrement natif.

### 6.7 Registre des médias et licences

Créer `public/data/media_licenses.json` ou une table IndexedDB équivalente.

Champs minimaux :

```json
{
  "mediaId": "media_000123",
  "lexicalId": "tech_000123",
  "mediaType": "image",
  "localPath": "/assets/technik/leistungsschalter.webp",
  "sourcePageUrl": "https://commons.wikimedia.org/wiki/File:Example.svg",
  "originalMediaUrl": "https://upload.wikimedia.org/...",
  "title": "Circuit breaker",
  "creator": "Author name",
  "sourceName": "Wikimedia Commons",
  "licenseId": "CC-BY-4.0",
  "licenseUrl": "https://creativecommons.org/licenses/by/4.0/",
  "attributionText": "Author, CC BY 4.0, source link",
  "modified": true,
  "retrievedAt": "2026-12-17",
  "reviewStatus": "approved"
}
```

Ne jamais laisser une image entrer dans le build final si son `licenseId`, son URL source et son statut de validation sont absents. Prévoir un écran « Crédits et licences » dans les réglages.

---

## 7. Les 11 formats d'exercices à conserver

La V4 maintient les onze formats de la V3. Le moteur alterne les formats en fonction des mots étudiés, des médias disponibles et du niveau.

| # | Format | Fonctionnement attendu | Prérequis |
|---|---|---|---|
| 1 | Image → mot allemand | Afficher une image et proposer quatre mots allemands. Une seule réponse correcte. | Image sémantiquement validée. |
| 2 | Mot allemand → image | Afficher un mot allemand et une grille de quatre images. | Quatre médias différents, de sens identifiable. |
| 3 | DE → FR / FR → DE | Choisir le sens ou le mot correct parmi quatre propositions. | Traductions sans doublons ni synonymes trompeurs. |
| 4 | Article der / die / das | Choisir l'article correct pour un nom. | Entrée de type nom avec article confirmé. |
| 5 | Phrase à trous | Compléter une phrase professionnelle ou générale avec le terme manquant ; saisie courte possible aux niveaux élevés. | Phrase naturelle contenant le terme attendu. |
| 6 | Écoute → mot | Écouter un mot ou une expression et sélectionner la bonne réponse. | Audio vérifié ou synthèse vocale identifiée comme telle. |
| 7 | Saisie / épellation | Taper le mot allemand ou l'expression courte. Clavier `ä ö ü ß`, tolérance aux variations explicitement permises. | Forme orthographique de référence et règles de correction. |
| 8 | Paires à associer | Relier plusieurs termes allemands à leur traduction ou à leur image. Mode chronométré facultatif. | Paires sans ambiguïté. |
| 9 | Vrai / Faux rapide | Vérifier une traduction, une relation mot-image ou une affirmation lexicale. | Affirmation sans ambiguïté, explication après réponse. |
| 10 | Expressions | Compléter une préposition, une collocation ou une `Nomen-Verb-Verbindung` ; ex. `warten auf`, `eine Diagnose stellen`. | Construction et cas grammatical vérifiés. |
| 11 | Verbes irréguliers | Retrouver les formes importantes d'un verbe irrégulier en lien avec son apprentissage lexical. | Verbe, prétérit, participe passé et auxiliaire vérifiés. |

### 7.1 Règles du moteur d'exercices

- Une session quotidienne ne répète pas deux fois le même mot, sauf dans un mode de révision volontairement ciblé.
- Les quatre propositions d'un QCM sont distinctes après normalisation.
- Aucun distracteur ne doit être un synonyme accepté de la bonne réponse.
- Les distracteurs sont si possible de même nature grammaticale, même domaine et niveau comparable.
- Pour les articles, ne proposer que des noms.
- Pour les images, toutes les images doivent représenter quatre concepts distincts et avoir été validées.
- Pour la saisie, accepter les variantes orthographiques explicitement documentées ; ne pas accepter une réponse différente uniquement parce qu'elle partage des lettres.
- Montrer une explication après la réponse : sens principal, article, exemple ou distinction entre deux termes proches.
- Les exercices et les tests doivent fonctionner hors ligne une fois les données et médias nécessaires téléchargés.

---

## 8. Nouveau système de tests lexicaux A1–C2

### 8.1 Nature du test

Le test de palier est une **évaluation interne de connaissance du vocabulaire de LE PASSEUR Deutsch**. Il ne s'agit pas d'un examen Goethe, TestDaF ou d'une certification CECR officielle.

Il mesure :

- la reconnaissance du mot allemand ;
- la compréhension de sa traduction française ;
- la capacité à retrouver le mot à partir du français ;
- la connaissance de l'article ;
- la reconnaissance visuelle ;
- la compréhension du mot prononcé ;
- l'orthographe du lemme ;
- la connaissance de collocations et d'expressions courantes.

Le résultat doit être formulé comme **« vocabulaire A2 maîtrisé dans la base de l'application »** ou **« connaissances lexicales estimées autour de B1 »**, et non comme « certificat B1 ».

### 8.2 Format recommandé par palier

Le test complet doit examiner environ **100 unités lexicales distinctes par palier** (mots et expressions), avec une forme aléatoire renouvelée à chaque tentative.

| Test | Nombre de cibles lexicales distinctes | Durée indicative |
|---|---:|---:|
| A1 | 100 | 25–30 min |
| A2 | 100 | 25–30 min |
| B1 | 100 | 30–35 min |
| B2 | 100 | 30–35 min |
| C1 | 100 | 35–40 min |
| C2 | 100 | 35–40 min |

Ces durées sont des paramètres de conception à valider avec des utilisateurs, et non des durées d'examens officiels. Prévoir une sauvegarde automatique de la tentative et une pause possible sans perdre les réponses.

Un **mini-test facultatif de 20 questions** peut rester disponible pour une vérification rapide quotidienne, mais il ne remplace jamais le test complet de palier.

### 8.3 Répartition indicative des 100 cibles entre les 11 formats

La répartition ci-dessous permet de conserver les onze exercices tout en couvrant environ cent unités lexicales uniques. Pour les exercices de paires, cinq paires correspondent à dix unités lexicales.

| Format | Cibles par test complet |
|---|---:|
| 1. Image → mot | 9 |
| 2. Mot → image | 9 |
| 3. DE → FR / FR → DE | 10 |
| 4. Article | 9 |
| 5. Phrase à trous | 10 |
| 6. Écoute → mot | 9 |
| 7. Saisie / épellation | 10 |
| 8. Paires à associer | 10 unités lexicales, soit 5 paires |
| 9. Vrai / Faux | 8 |
| 10. Expressions | 9 |
| 11. Verbes irréguliers | 7 |
| **Total** | **100** |

La répartition peut être ajustée selon la structure d'un niveau, sans supprimer de format. Si une cible n'a pas d'image ou d'audio fiable, sélectionner un autre mot admissible pour le même format. Ne jamais présenter une image ou un audio douteux pour atteindre un quota.

### 8.4 Banque de questions et renouvellement des tests

- Constituer, par niveau et domaine, un réservoir d'au moins 300 cibles admissibles avant de considérer le test comme suffisamment renouvelable.
- À terme, viser 500 à 1 000 cibles par palier général, et des réservoirs spécialisés séparés pour Technik et Medizin.
- Une tentative utilise 100 cibles distinctes ; la sélection est aléatoire, équilibrée et reproductible grâce à un identifiant de tentative.
- Ne pas représenter un mot dans deux formats au cours du même test, sauf décision explicite de conception ; l'objectif est de mesurer une couverture lexicale large.
- Les formes de test ne doivent pas réutiliser trop fréquemment les mêmes mots dans les tentatives successives.
- Mélanger des noms, verbes, adjectifs, adverbes, expressions et termes de spécialité selon la composition réelle de la banque.
- Ne pas surreprésenter les mots faciles ou les mots possédant déjà une image.

### 8.5 Tests par domaine et spécialité

Proposer trois entrées principales :

1. **Test général** : vocabulaire général A1–C2.
2. **Test Technik** : vocabulaire d'ingénierie, avec choix possible électricité, mécanique, électronique, informatique, physique ou automatisation.
3. **Test Medizin** : vocabulaire médical, avec choix possible anatomie, diagnostic, laboratoire, clinique, urgences, pharmacologie ou Pflege.

Un utilisateur peut donc vérifier son vocabulaire général, puis évaluer son vocabulaire de métier sans que les mots médicaux ou techniques faussent le résultat général.

### 8.6 Progression et seuils

Seuil provisoire recommandé :

- **moins de 60 %** : palier non maîtrisé ; reprise conseillée ;
- **60 à 74 %** : connaissances partielles ; révision ciblée ;
- **75 à 84 %** : palier validé dans l'application ;
- **85 % et plus** : palier bien maîtrisé.

Ces seuils sont des valeurs initiales. Ils doivent être calibrés après des essais avec des apprenants réels et une analyse de la difficulté des items. Afficher aussi le score par format, le score par sous-domaine et les erreurs récurrentes.

Le parcours adaptatif peut proposer A1 puis A2, etc., mais il doit aussi permettre de choisir directement un palier. Le résultat ne doit pas être utilisé pour certifier un niveau officiel CECR.

### 8.7 Rapport de fin de test

Afficher :

- palier testé et domaine choisi ;
- nombre de réponses correctes, incorrectes et non répondues ;
- score global et durée ;
- maîtrise des 11 formats ;
- maîtrise des catégories lexicales ;
- mots connus, mots à revoir et expressions à renforcer ;
- recommandations de révision générées à partir des erreurs ;
- comparaison avec la tentative précédente.

Bouton final : **« Réviser mes erreurs »**, qui crée automatiquement une session limitée aux erreurs du test.

---

## 9. Modèle de données V4

### 9.1 Champs supplémentaires recommandés

Conserver les champs historiques `id`, `niv`, `de`, `art`, `base`, `pos`, `kind`, `fr`, `fr1`, `exDe`, `exFr`, puis ajouter progressivement :

```json
{
  "id": "tech_electrical_000123",
  "legacyIds": [1234],
  "niv": "B2",
  "de": "der Frequenzumrichter",
  "lemma": "Frequenzumrichter",
  "art": "der",
  "plural": "die Frequenzumrichter",
  "base": "Frequenzumrichter",
  "pos": "Nomen",
  "kind": "noun",
  "fr": ["variateur de fréquence"],
  "fr1": "variateur de fréquence",
  "en": ["variable-frequency drive", "VFD"],
  "ipa": "",
  "domain": "engineering",
  "subdomain": "electrical",
  "specialty_level": "professional",
  "tags": ["motor_control", "power_electronics"],
  "synonyms": [],
  "abbreviations": ["FU", "VFD"],
  "collocations": ["einen Frequenzumrichter parametrieren"],
  "exDe": "Der Frequenzumrichter regelt die Drehzahl des Motors.",
  "exFr": "Le variateur de fréquence régule la vitesse du moteur.",
  "source": {
    "name": "validated_editorial_entry",
    "url": "",
    "license": "",
    "version": ""
  },
  "media": [],
  "reviewStatus": "pending"
}
```

Le schéma est illustratif : les champs non disponibles restent vides ou absents. Ne jamais inventer une IPA, une licence ou une source.

### 9.2 Schéma des expressions

Créer ou étendre `EXPR` pour contenir :

- expression allemande ;
- traduction française ;
- traduction alternative validée ;
- domaine et sous-domaine ;
- niveau CECR estimé ;
- construction grammaticale (cas, préposition, auxiliaire, régime verbal) ;
- phrase d'exemple allemande et française ;
- mots liés et identifiants associés ;
- source et statut de validation.

### 9.3 Dédoublonnage

Faire la normalisation en plusieurs passes :

1. minuscules, espaces, tirets, apostrophes et ponctuation ;
2. comparaison sans article pour identifier les variantes de forme ;
3. comparaison des variantes orthographiques et pluriels ;
4. rapprochement des traductions françaises et anglaises ;
5. comparaison par lemme + POS + domaine + sens.

**Attention :** ne pas fusionner automatiquement deux homonymes qui ont des sens différents. Un même mot peut avoir des fiches différentes par domaine ou sens, mais il doit être présenté sans doublon accidentel dans une session de quiz.

---

## 10. Architecture et intégration à la V3

Conserver la cible technique de la V3 : React 19 + TypeScript + Vite, Tailwind CSS, PWA Workbox, IndexedDB/Dexie, Netlify Functions et Netlify Blobs selon les choix déjà documentés.

### 10.1 Organisation recommandée

```text
public/
  data/
    words-general.json
    words-engineering.json
    words-medicine.json
    expressions.json
    test-banks/
      general-a1.json
      general-a2.json
      engineering-b2.json
      medicine-b2.json
    media-index.json
    media-licenses.json
    version.json
  assets/
    general/
    engineering/
      electrical/
      mechanical/
      electronics/
      computer-science/
      physics/
      automation/
    medicine/
      anatomy/
      clinical/
      laboratory/
      radiology/
      surgery/
      emergency/
      devices/

scripts/
  imports/
    import-mesh.mjs
    import-wiktextract.mjs
    import-medicalterms.mjs
    import-engineering.mjs
    import-tatoeba.mjs
  01-extract.mjs
  02-clean.mjs
  03-media-candidates.mjs
  04-validate-media.mjs
  05-build-data.mjs
```

Adapter les noms à l'architecture réelle, sans créer inutilement une seconde base concurrente.

### 10.2 Importation continue

- Chaque source reçoit un adaptateur distinct.
- Les scripts d'import doivent pouvoir être relancés sans créer de doublons.
- Chaque import produit un rapport : total lu, total ajouté, doublons, éléments rejetés, traductions manquantes, médias à vérifier, licences incompatibles.
- Les nouveaux médias ne doivent pas être intégrés au cache PWA avant contrôle de licence et d'intégrité.
- Les données sont versionnées indépendamment du code de l'application.

### 10.3 Hors ligne et performance

- Garder le noyau de l'application et les données de base accessibles hors ligne.
- Mettre en cache par priorité les médias du lot étudié et les médias déjà consultés.
- Proposer des packs de téléchargement par domaine et niveau plutôt que de télécharger 20 000 images ou vidéos en une fois.
- Ne pas précharger les vidéos par défaut.
- Optimiser les photos en WebP/AVIF et limiter les résolutions adaptées à l'écran.
- Prévoir un mode sans image/audio lorsque la connexion ou le stockage est limité.
- Afficher la taille estimée des packs et permettre leur suppression sans supprimer la progression.

---

## 11. Expérience utilisateur

### 11.1 Accueil

Conserver la structure de la V3 et ajouter un choix clair du domaine :

- Général ;
- Technik ;
- Medizin ;
- Pflege, accessible comme spécialité du domaine médical et conservable comme filtre historique.

Afficher le mot du jour avec image si disponible, le niveau, la spécialité et une phrase d'exemple.

### 11.2 Apprendre

La carte doit proposer :

- image ou schéma ;
- mot allemand et article coloré ;
- bouton audio ;
- traduction française ;
- équivalent anglais facultatif pour les domaines professionnels ;
- pluriel ou formes verbales ;
- phrase contextualisée ;
- expression associée ;
- source et crédits dans une vue secondaire.

### 11.3 Filtres

Ajouter : domaine, spécialité, niveau, nature grammaticale, avec image, avec audio, expressions uniquement, favoris, erreurs et mots non maîtrisés.

### 11.4 Recherche

Permettre la recherche à partir du mot allemand, du français, de l'anglais, d'une abréviation et d'un tag. Les résultats doivent indiquer le domaine pour distinguer par exemple un sens général d'un sens technique.

---

## 12. Indicateurs de progression

Afficher séparément :

- mots uniques dans la base ;
- expressions uniques dans la base ;
- mots appris et mots maîtrisés ;
- mots maîtrisés par niveau ;
- couverture de chaque domaine et sous-domaine ;
- pourcentage de mots ayant une image validée ;
- pourcentage de mots ayant un audio validé ;
- nombre d'images et vidéos sous licence validée ;
- précision par format d'exercice ;
- erreurs fréquentes et dates de révision.

Les termes importés mais pas encore validés ne doivent pas être inclus dans le compteur public des mots disponibles.

---

## 13. Plan d'exécution recommandé

### Phase 1 — Audit et sécurité des données

- Recalculer les volumes réels depuis les JSON V3.
- Exporter un inventaire de tous les mots, expressions, sens, niveaux et médias actuels.
- Vérifier les licences des 2 619 pictogrammes ARASAAC et les conditions de la future diffusion.
- Corriger les erreurs et stabiliser le dédoublonnage.

**Livrable :** rapport V3 nettoyé, inventaire de couverture et liste de lacunes.

### Phase 2 — Premier enrichissement médical

- Importer le German MeSH 2026 XML/CSV.
- Comparer la liste de 6 532 termes GitHub et la liste PseudonyMed issue de Wikidata.
- Exploiter les glossaires MeSpEn français–allemand.
- Utiliser LOINC et BfArM comme sources complémentaires après validation de leurs conditions d'utilisation.
- Prioriser 1 000 à 1 500 nouveaux termes médicaux vraiment utiles.

**Livrable :** `words-medicine.json` avec les termes validés et leur hiérarchie.

### Phase 3 — Premier enrichissement technique

- Utiliser THWS LanguageBase et DIN-TERM pour identifier les manques.
- Extraire uniquement les sources dont la licence autorise clairement la réutilisation.
- Compléter par des listes techniques libres vérifiées, de la documentation ouverte et des entrées éditoriales originales.
- Prioriser électricité, électronique, mécanique et automatisation avant les sous-domaines plus rares.

**Livrable :** `words-engineering.json`.

### Phase 4 — Expressions et exemples

- Ajouter les collocations professionnelles et les `Nomen-Verb-Verbindungen`.
- Générer des phrases uniques et contextualisées, puis les faire relire.
- Utiliser Tatoeba comme ressource complémentaire pour les phrases générales, en contrôlant les licences individuelles et la qualité des traductions.

**Livrable :** `expressions.json` enrichi et vérifié.

### Phase 5 — Médias

- Constituer une banque candidate avec Commons, Openverse, Health Icons, Bioicons, Servier et les sources techniques/médicales retenues.
- Ajouter les médias aux mots concrets, aux instruments et aux schémas.
- Créer le registre des licences.
- Valider les images avant de les utiliser dans le QCM.

**Livrable :** index des médias, crédits et rapports de validation.

### Phase 6 — Tests lexicaux

- Transformer les tests de palier actuels en tests d'environ 100 cibles par niveau.
- Garder les 11 formats et équilibrer la représentation.
- Ajouter le mini-test facultatif de 20 questions.
- Créer les tests par domaine et spécialité.
- Ajouter les résultats détaillés et le bouton de révision des erreurs.

**Livrable :** moteur de test A1–C2 et banques de questions par domaine.

### Phase 7 — Contrôle qualité et déploiement

- Tests unitaires et tests de non-régression V2/V3.
- Simuler au moins 10 000 sessions de QCM.
- Vérifier les 11 formats sur mobile et ordinateur.
- Vérifier l'installation PWA, le mode hors ligne, l'actualisation et la persistance de la progression.
- Mesurer la taille des packs de médias et le temps de chargement.

**Livrable :** V4 prête au déploiement.

---

## 14. Critères d'acceptation V4

### Données lexicales

- [ ] Les 8 535 mots uniques et 3 085 expressions de la V3 sont conservés ou fusionnés sans perte de progression.
- [ ] Chaque nouvelle entrée possède un identifiant stable, une source et un statut de validation.
- [ ] Aucun doublon exact n'est présent dans les banques de test.
- [ ] Les homonymes et les sens spécialisés ne sont pas fusionnés à tort.
- [ ] Les niveaux A1–C2 sont attribués séparément de la difficulté technique ou médicale.
- [ ] Les traductions allemand–français sont relues et les termes ambigus sont contextualisés.

### Médias

- [ ] Chaque image possède une source, un auteur si disponible, une licence et une date de récupération.
- [ ] Les médias sous licence non commerciale sont exclus de toute version commerciale tant que les autorisations nécessaires ne sont pas obtenues.
- [ ] Les images de quiz sont visuellement distinctes et correspondent au sens exact du mot.
- [ ] Les médias manquants n'entraînent pas d'exercice visuel trompeur.
- [ ] Les crédits sont accessibles dans l'application.

### Exercices et tests

- [ ] Les **11 formats** de la V3 fonctionnent toujours.
- [ ] Le test complet contient environ 100 cibles lexicales distinctes par palier A1–C2.
- [ ] Le mini-test de 20 questions est clairement identifié comme entraînement rapide.
- [ ] Aucun test ne contient d'épreuve de rédaction libre, de prise de parole libre ou de module Goethe/TestDaF.
- [ ] Le test affiche un score par format, domaine et sous-domaine.
- [ ] Les erreurs peuvent être révisées dans une session dédiée.
- [ ] Les tests sont renouvelés sans répéter systématiquement les mêmes mots.

### Application et performances

- [ ] `npm run build` et `npm test` passent.
- [ ] Les tests anti-doublons et anti-synonymes sont automatisés.
- [ ] La progression V2/V3 est importée sans perte.
- [ ] L'application fonctionne hors ligne avec les données essentielles.
- [ ] Les médias lourds sont facultatifs et téléchargeables par packs.
- [ ] La mise à jour des données ne supprime pas la progression utilisateur.

---

## 15. Points de vigilance et décisions juridiques

1. **MeSH allemand** : CC BY 4.0 ; conserver l'attribution, la version et le lien de licence.
2. **LOINC** : licence ouverte et intégration possible dans des logiciels, mais avec avis de copyright obligatoire, association des éléments extraits à leurs identifiants et restrictions spécifiques pour les traductions et contenus tiers. Ne pas traiter comme une simple liste libre à remodeler.
3. **Wiktionary/Kaikki** : CC BY-SA et GFDL ; les obligations de partage à l'identique et d'attribution doivent être examinées avant redistribution des données transformées.
4. **OpenThesaurus** : choisir consciemment CC BY-SA ou LGPL et conserver la référence à la source.
5. **ARASAAC** : CC BY-NC-SA ; la mention « gratuit » ne donne pas le droit à un usage commercial.
6. **Servier Medical Art** : CC BY 4.0 avec attribution.
7. **Health Icons** : icônes CC0 ; licence du code du site distincte de celle des icônes.
8. **Bioicons** : licence différente selon l'élément ; ne pas appliquer une licence globale à toute la banque.
9. **Wikimedia Commons** : contrôler le fichier un par un ; les licences multi-licenciées peuvent nécessiter une lecture manuelle.
10. **CDC PHIL** : vérifier le statut Copyright de chaque photo ou vidéo ; certaines ressources sont protégées.
11. **Pexels, Pixabay et Mixkit** : licences de plateformes et restrictions particulières ; conserver les conditions applicables à l'élément téléchargé et ne pas redistribuer les médias comme banque autonome.
12. Pour une diffusion commerciale future, faire vérifier le jeu de données et les médias par une personne compétente en droit d'auteur avant publication.

---

## 16. Références et liens de recherche

### Lexique et terminologie

- German MeSH 2026, ZB MED : https://www.zbmed.de/en/about/press/latest-news/article/for-research-libraries-and-ai-zb-med-publishes-the-german-mesh-2026
- PseudonyMed : https://github.com/fre-ms/PseudonyMed
- German medical wordlist : https://github.com/glutanimate/wordlist-medicalterms-de
- MeSpEn medical glossaries : https://github.com/PlanTL-GOB-ES/MeSpEn_Glossaries
- LOINC licence : https://loinc.org/license
- ICD-10-GM BfArM : https://www.bfarm.de/DE/Kodiersysteme/Klassifikationen/ICD/ICD-10-GM/_node.html
- OPS BfArM : https://www.bfarm.de/EN/Code-systems/Classifications/OPS-ICHI/OPS/_node.html
- Kaikki / Wiktextract German : https://kaikki.org/dewiktionary/rawdata.html
- OpenThesaurus downloads : https://www.openthesaurus.de/about/download
- Tatoeba downloads : https://tatoeba.org/en/downloads
- THWS LanguageBase : https://languagebase.thws.de/en/
- DIN-TERMinology : https://www.din.de/en/services/terminology
- MitCad (vérification de la piste erronée) : https://github.com/mitcad/Mitcad

### Images, schémas, audio et vidéo

- Wikimedia Commons : https://commons.wikimedia.org/
- Commons metadata/API : https://commons.wikimedia.org/wiki/Commons:Machine-readable_data
- Openverse : https://openverse.org/
- Health Icons : https://healthicons.org/licenses
- Bioicons : https://bioicons.com/
- Servier Medical Art — conditions : https://smart.servier.com/terms-of-use/
- CDC Public Health Image Library : https://wwwn.cdc.gov/PHIL/FAQ.aspx
- ElectricalSymbolLibrary : https://github.com/basverdoes/ElectricalSymbolLibrary
- ARASAAC : https://arasaac.org/
- Pexels API : https://www.pexels.com/api/documentation/
- Pexels licence : https://www.pexels.com/license/
- Pixabay licence : https://pixabay.com/service/license-summary/
- Mixkit licence : https://mixkit.co/license/

---

## 17. Conclusion opérationnelle

La V4 doit faire évoluer LE PASSEUR Deutsch d'un vocabulaire général enrichi de quelques entrées techniques et Pflege vers une **bibliothèque lexicale structurée, illustrée et contextualisée**, adaptée aussi bien à un ingénieur qu'à un médecin francophone qui apprend l'allemand.

L'ordre de priorité recommandé est :

1. sécuriser la base actuelle et le dédoublonnage ;
2. enrichir Médecine avec German MeSH, Wikidata/PseudonyMed et les listes médicales libres compatibles ;
3. enrichir Technik avec THWS et DIN comme références de validation, puis des données réellement redistribuables ;
4. développer les expressions et les phrases contextualisées ;
5. généraliser les images, schémas et audios avec registre de licences ;
6. déployer les tests lexicaux de 100 cibles par palier en conservant les 11 exercices ;
7. mesurer la qualité et atteindre progressivement 15 000 puis 20 000 mots uniques validés, en comptant les expressions séparément.

**Important :** ce document constitue une spécification de travail fondée sur les deux fichiers fournis et les sources publiques vérifiées. Les fichiers sources de l'application (code, JSON de vocabulaire, médias et dépôt GitHub du projet) n'étaient pas joints. La base lexicale n'a donc pas été modifiée dans cette livraison et aucun volume d'ajout n'est présenté comme déjà importé ou dédoublonné.
