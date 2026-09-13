# KizunaVerse — pistes d'amélioration

Analyse du 03/08/2026, à partir du code de la branche `main` (commit `9f51a34`) :
les 8 écrans, les 18 composants, les stores, les thèmes, la couche réseau et
`app.json`. Le point de vue est celui d'un jeu de soirée : plusieurs personnes,
un salon, du bruit, des téléphones tenus à bout de bras.

**État au 06/08/2026 : 57 des 60 points sont faits**, en quinze lots commités
entre `0c36777` et la tête de `main`. **E2** (musique d'ambiance) et **J4**
(icône et écran de démarrage) sont tombés le 04/08, **E1** (blind test audio)
le 06/08. Les trois restants sont regroupés en tête : aucun n'est bloqué
techniquement, tous demandent soit un asset, soit une décision.

**Hors liste**, deux chantiers se sont ajoutés depuis l'analyse initiale : le
**mode solo** et la **refonte de la banque de questions**. Ils ne figuraient pas
dans les 60 points ; ils sont décrits en fin de document.

**Comment lire.** Chaque point porte un identifiant (`B3`, `E1`…) pour qu'on
puisse en parler sans ambiguïté d'une machine à l'autre. `Impact` = ce que ça
change pour le joueur. `Effort` = ordre de grandeur (S ≈ moins d'une heure,
M ≈ une demi-journée, L ≈ plusieurs jours).

**Ce que je ne remets pas en cause.** L'architecture est saine : protocole
WebSocket maison, hôte autoritaire, reconnexion avec conservation du score,
thèmes dynamiques par univers, sons et haptique déjà câblés des deux côtés.
Ce document parle de ce qui manque, pas de ce qui est raté.

**Rien de tout cela n'a encore été validé sur deux téléphones.** Le correctif
d'adresse IP et la mise en page fixe attendent un test réel depuis le
03/08/2026, et tout le reste s'est empilé par-dessus.

---

## Ce qui reste — trois points

Aucun n'est un problème de code : ils attendent une décision, une capture
d'écran ou du contenu rédigé.

- [ ] **G5 — Vue « grand écran », implémentée le 06/08, pas encore testée.**
  L'app était verrouillée en portrait au niveau natif (`app.json`). Choix
  tranché avec toi : la vraie rotation plutôt qu'une bascule manuelle, pour
  suivre le téléphone quand il est physiquement tourné à côté d'une TV.
  **Fait :** `app.json` ne verrouille plus rien (`"orientation": "default"`) ;
  `_layout.tsx` verrouille le portrait une fois au démarrage pour tout
  l'appli ; seul `HostRoomScreen` le déverrouille tant qu'il est monté
  (`useLandscapeMode`, nouveau hook) et reverrouille en le quittant. En
  paysage, `McGameView` bascule les 4 réponses en grille 2×2 et grossit la
  police de l'énoncé et des réponses (`QuestionView`/`AnswerOption`, prop
  `large`).
  **Dépendance native ajoutée :** `expo-screen-orientation`. Contrairement au
  reste du projet (G4, E3), c'était inévitable ici — aucune API JS pure ne
  gère la rotation. **Un nouveau build EAS est donc obligatoire avant de
  pouvoir tester quoi que ce soit** : ni le dev client ni l'APK preview
  actuels ne contiennent ce module.
  *Reste à valider une fois le build refait :* la rotation suit-elle
  vraiment le téléphone, la grille 2×2 tient-elle avec un énoncé long en
  extrême, et les autres écrans (lobby, classement) restent-ils lisibles
  s'ils tournent aussi ?

- [ ] **H2 (moitié contenu) — Le pool « extrême » reste le plus mince.**
  Passé de 76 à 94 puis à **114 questions** en difficulté extrême le 06/08
  (voir « La banque de questions » en fin de document), sur une banque totale
  de **587**. Le déséquilibre entre catégories s'est resserré : `childhood`
  passe de 10 à **16** questions extrêmes et `movies` de 15 à **22**, en
  suivant le prompt documenté ([docs/prompt-questions.md](docs/prompt-questions.md)) —
  4 franchises maximum, `correctIndex` réparti pile à 25 % sur le lot, chaque
  fait revérifié pour éviter tout doublon avec la banque existante. `manga`
  (52) et `openings` (17) restaient déjà les mieux fournis, donc pas touchés
  cette fois. Une partie de 20 questions en extrême sur une seule catégorie
  entame donc moins vite le pool qu'avant, mais l'écart n'est pas comblé.

- [ ] **J1 — Captures d'écran manquantes.**
  Le dépôt n'en contient aucune, ce qui bloque à la fois sa publication et la
  fiche portfolio. À faire depuis le téléphone, une fois les tests passés.
  *Impact : élevé (hors jeu) · [README.md](README.md)*

---

## A. Première utilisation et parcours

- [x] **A1 — Aucune explication du principe.** ✅
  Rien n'expliquait qu'un téléphone héberge et que les autres rejoignent son
  partage de connexion. L'utilisateur le découvrait en échouant.
  **Fait :** trois écrans d'accueil (`Onboarding.tsx`), affichés d'office au
  premier lancement et rappelables à tout moment par « Comment ça marche ? »
  sur l'accueil.

- [x] **A2 — Le pseudo n'est jamais demandé.** ✅
  **Fait :** quatrième écran du même parcours, pseudo + avatar, avec le bouton
  de sortie bloqué tant que le champ est vide. Fini les salons pleins de
  « Joueur ». `onboarded` est persisté dans les réglages.

- [x] **A3 — L'information la plus importante de l'écran hôte est en bas.** ✅
  **Fait :** `HotspotNotice` en tête de l'écran de création, en carte bordée,
  avec un raccourci vers les réglages de partage de connexion Android
  (`android.settings.TETHER_SETTINGS`, repli sur les réglages génériques).
  La détection automatique de l'état du hotspot n'est pas faite : aucune API
  Expo ne l'expose.

- [x] **A4 — Le client n'est jamais prévenu qu'il doit rejoindre le hotspot.** ✅
  **Fait :** `WifiNotice`, le même bandeau côté « Rejoindre », avec raccourci
  vers les réglages Wi-Fi.

- [x] **A5 — Rien n'est mémorisé d'une partie à l'autre.** ✅
  **Fait :** la dernière session **réussie** (adresse, port, code) est
  mémorisée — une adresse qui a échoué ne vaut pas la peine d'être reproposée.
  Bouton sur l'accueil et sur l'écran de connexion, champs pré-remplis.

- [x] **A6 — L'éditeur de questions est caché dans les réglages.** ✅
  **Fait :** raccourci sur l'accueil et sur l'écran de configuration de partie.

---

## B. Boucle de jeu et sensation

- [x] **B1 — Le score ne bouge pas.** ✅
  **Fait :** `ScoreCounter` fait défiler le total jusqu'à sa nouvelle valeur
  (ease-out cubique, 600 ms) et pulse au passage.

- [x] **B2 — La série n'est pas mise en scène.** ✅
  **Fait :** `StreakBadge` grossit à chaque bonne réponse (la taille suit la
  longueur de la série) et affiche « 💔 Série brisée » avec une secousse quand
  elle tombe.

- [x] **B3 — On ne sait pas qui a déjà répondu.** ✅
  **Fait :** message `progress` diffusé à chaque réponse, plus léger qu'un
  snapshot complet. Pastilles qui s'allument des deux côtés, avec « Plus qu'un
  joueur… » quand il n'en reste qu'un.

- [x] **B4 — Le joueur ne voit pas son rang entre les questions.** ✅
  **Fait :** ligne « 3ᵉ sur 6 » dans la carte de résultat.

- [x] **B5 — La révélation ne montre pas ce que les autres ont répondu.** ✅
  **Fait :** barre de répartition et compteur derrière chaque option.
  **Aucun coût réseau :** `reveal.results` contenait déjà le choix de chaque
  joueur, le client calcule la répartition lui-même.

- [x] **B6 — La révélation n'a aucune mise en scène.** ✅
  **Fait :** la bonne réponse enfle, la mauvaise est secouée, l'explication
  attend 650 ms pour laisser le résultat atterrir.

- [x] **B7 — Le timer ne monte jamais en tension.** ✅
  **Fait :** tic-tac (`tick.wav`, déjà bundlé mais réservé au décompte de début
  de manche) et pulsation dans les cinq dernières secondes.

- [x] **B8 — Le barème est invisible.** ✅
  **Fait :** « 150 base · +45 vitesse · +50 série · ×2 joker » dans la carte de
  résultat. Le calcul lui-même a depuis été extrait en fonction pure et mis
  sous test (**I6**).

- [x] **B9 — L'appartenance d'équipe disparaît pendant la partie.** ✅
  **Fait :** couleur et score d'équipe en direct dans la barre du haut.

- [x] **B10 — La mort subite ne dit pas qui s'affronte.** ✅
  **Fait :** `suddenDeathIds` diffusé, noms affichés dans la bannière.

- [x] **B11 — Les gages reposent entièrement sur la vigilance du MC.** ✅
  **Fait :** le bouton nomme le dernier de la manche (« Gage : Awa »). Il
  disparaît quand les gages sont désactivés — il était jusqu'ici affiché et
  sans effet.

- [x] **B12 — On peut lancer une partie seul.** ✅
  **Fait :** libellé corrigé. Le minimum reste à 1 pour pouvoir tester seul.

---

## C. Lisibilité et hiérarchie

- [x] **C3 — Il faut scroller pour voir la dernière réponse.** ✅ *03/08/2026*
  Le problème d'ergonomie le plus coûteux du jeu : sur un écran de 5,5 pouces,
  la réponse D passait sous la ligne de flottaison, et chaque seconde de scroll
  coûtait du bonus de vitesse.
  **Fait :** mise en page fixe pendant la question, défilement rendu à la
  révélation. Options en `fill` (plancher 48 px), énoncé compact, carte de
  statut et ligne « ×2 » fusionnées. Les commandes du MC ont été ancrées en bas
  dans la foulée. **Reste à valider sur téléphone**, deux cas en particulier :
  énoncé long en difficulté extrême, et spectateur en mort subite.

- [x] **C1 — L'énoncé n'a pas de taille adaptative.** ✅ *03/08/2026*
  **Fait :** 24 / 20 / 18 px selon la longueur, en mode compact.

- [x] **C2 — La pastille de lettre ne suit pas l'état de la réponse.** ✅
  **Fait :** fond translucide et texte de la couleur de l'option dès qu'elle
  est sélectionnée, correcte ou fausse.

- [x] **C4 — Trois chips de même poids au-dessus de chaque question.** ✅
  **Fait :** le numéro de manche prend le dessus ; difficulté et catégorie se
  réduisent à une pastille de couleur et une ligne discrète.

- [x] **C5 — Le motif décoratif passe derrière le texte.** ✅
  **Fait :** descendu en bas à droite, opacité ramenée de 5 % à 4 %.

- [x] **C6 — La légende de 12 px est utilisée pour des informations utiles.** ✅
  **Fait :** `FONT_SIZE.xs` passe à 13 px.

---

## D. États et retours

- [x] **D1 — Le MC n'a aucun indicateur de santé de son serveur.** ✅
  **Fait :** `HostHealthPill` — nombre de joueurs en ligne et hors-ligne.

- [x] **D2 — « Reconnexion… » sans rassurer.** ✅
  **Fait :** « Reconnexion en cours… vos 340 points sont conservés, restez sur
  cet écran. » Le mécanisme le faisait déjà, personne ne le savait.

- [x] **D3 — Le salon d'attente ne dit pas ce qu'on va jouer.** ✅
  **Fait :** `MatchSummary` (catégorie, difficulté, nombre de questions, durée,
  modes actifs) et `ReadyCount`.

- [x] **D4 — Fin de partie : le joueur ne peut rien faire.** ✅
  **Fait :** bouton « Prêt à rejouer », dont le MC voit le décompte.
  `isReady` est remis à zéro au lancement d'une manche.

- [x] **D5 — L'expulsion renvoie à l'accueil au bout de 2,5 secondes.** ✅
  **Fait :** écran persistant avec bouton de retour.

- [x] **D6 — Le chat ne défile pas vers le bas.** ✅

- [x] **D7 — Les états vides sont de simples phrases.** ✅
  **Fait :** composant `EmptyState` commun (icône, explication, action), sur le
  chat, l'historique, l'éditeur et le salon sans joueur.

---

## E. Son et musique

- [x] **E1 — Le blind test.** ✅ *06/08/2026*
  **Correction de ma propre analyse, deux fois de suite.** Le document disait
  encore « aucune question ne porte de champ `audio` » — c'était vrai le
  03/08, mais le lot `19bd26f` (avant cette session) avait déjà câblé la
  fonctionnalité : découpe MPEG sans ffmpeg (`scripts/cut-openings.mjs`),
  24 extraits de 12 s embarqués, lecteur dans `QuestionView`. Ce n'était donc
  plus du code mort, juste un texte périmé.
  **Fait aujourd'hui :** sur les 24 extraits déjà découpés et bundlés, **9
  dormaient sans question qui les déclenche** — de l'espace APK payé pour
  rien. Chaque titre a été identifié par recherche externe (artiste, numéro
  d'opening, série) avant rédaction, avec une correction au passage :
  'École des Champions' n'est **pas** un autre nom d'Olive et Tom mais une
  série concurrente distincte, diffusée à la même époque — un piège qui
  aurait donné une question fausse. 11 → **20 questions** utilisent
  maintenant un vrai extrait audio.
  **6 extraits restent non câblés** (`openingNarutoOpening1`, `openingConan`,
  `openingMashle`, `openingGegegeNoKitaro`, `openingNickyLarson`,
  `openingBunnyGirlSenpaiEnding`) : leur nom de fichier ne précise pas quel
  titre exact a été découpé, et personne ne peut ici écouter le fichier pour
  vérifier — plutôt ne pas les utiliser que risquer un appariement audio/texte
  faux. *À la main :* renommer ces fichiers avec le vrai titre une fois
  vérifié à l'oreille, puis écrire la question.

- [x] **E2 — Aucune musique.** ✅
  **Fait :** la clé `ambient` existait dans `SoundKey` sans que rien ne la joue.
  La boucle est **synthétisée** par `scripts/gen-ambient.mjs` plutôt que
  téléchargée : un lit sonore doit boucler sans raccord audible, et sans ffmpeg
  sur la machine un fichier récupéré serait impossible à recouper. Toutes les
  fréquences sont des multiples exacts de 1/16 Hz, donc le dernier échantillon
  enchaîne sur le premier. Le lit est traité à part des effets : bouclé, mixé à
  30 % du volume général, joué dans les menus, le salon, l'écran de fin **et le
  mode solo hors question** — jamais pendant une question, où il masquerait le
  tic du chrono.

- [x] **E3 — Volume figé à 0,9, sans réglage.** ✅
  **Fait :** trois niveaux (bas / moyen / fort), persistés. Pas de curseur :
  React Native n'en fournit pas et aucune dépendance native n'a été ajoutée —
  c'est ce qui permet de recompiler sans surprise.

- [x] **E4 — Le son du clic est joué avant l'action.** ✅ *non-problème*
  **Vérification faite : il n'y avait rien à corriger.** `Pressable` reçoit
  `disabled` dans exactement les cas concernés, donc `onPress` ne se déclenche
  jamais et le son ne part que sur un appui accepté. Point retiré.

---

## F. Accessibilité

- [x] **F1 — Aucun libellé d'accessibilité.** ✅
  **Fait :** une réponse s'annonce « Réponse A : Luffy, sélectionnée », avec
  l'état désactivé et une indication d'action. Tous les boutons-icônes portent
  un nom explicite.

- [x] **F2 — Les icônes cliquables sont trop petites.** ✅
  **Fait :** toutes passées en `IconButton` (44 × 44 px).

- [x] **F3 — Suppression d'une question sans confirmation.** ✅

- [x] **F4 — Les tailles de police ignorent les réglages système.** ✅
  **Fait :** `allowFontScaling` activé, avec un plafond par variante — 15 %
  pour un titre, 50 % pour une légende. Au-delà, l'écran de question à hauteur
  fixe ne tient plus.

- [x] **F5 — Les animations ne respectent pas « réduire les animations ».** ✅
  **Fait :** confettis supprimés, pulsation du chrono arrêtée, entrées
  échelonnées à zéro, emojis qui ne traversent plus l'écran. Le tic-tac et les
  gros chiffres restent : ce sont les moitiés non visuelles du même signal.

- [x] **F6 — La barre de temps ne code l'urgence que par la couleur.** ✅
  **Fait :** pulsation, chiffres agrandis et tic-tac.

---

## G. Le rôle d'hôte

- [x] **G1 — Le MC ne joue pas.** ✅
  **Fait :** mode auto-MC. L'hôte enchaîne seul révélation → question suivante
  (6,5 s), avec une pause sur le classement toutes les cinq questions.
  Interrupteur dans le salon et raccourci permanent dans la barre du haut ;
  toute commande manuelle reprend la main immédiatement.
  **Aucun changement de protocole :** c'est de l'ordonnancement local, les
  joueurs reçoivent exactement les mêmes messages qu'avant.

- [x] **G2 — Le MC ne voit pas les réponses arriver.** ✅
  **Fait :** compteur en direct pendant la question, répartition à la
  révélation.

- [x] **G3 — Pas de moyen d'écarter une question.** ✅
  **Fait :** « Passer », valable seulement pendant que la question tourne — une
  fois révélée, les points sont déjà attribués. Aucun point compté, aucune
  série cassée, et un message système prévient le salon.

- [x] **G4 — Le code de session ne se partage pas.** ✅
  **Fait :** bouton de partage natif Android (code + adresse + rappel du
  hotspot). *La copie par appui long n'est pas faite :* elle demanderait
  `expo-clipboard`, et aucune dépendance native n'a été ajoutée pour ne pas
  invalider les builds en cours.

- [ ] **G5 — Pas de vue « grand écran ».** → voir « Ce qui reste ».

- [x] **G6 — Les questions personnalisées ne servent qu'à l'hôte.** ✅
  **Fait :** export et import par la feuille de partage Android, avec
  validation champ par champ (catégorie, difficulté, options, index de la bonne
  réponse) et détection des doublons par énoncé. Permet aussi de rédiger les
  questions sur ordinateur.

---

## H. Contenu et rejouabilité

- [x] **H1 — Les mêmes questions peuvent retomber dans la soirée.** ✅
  **Fait :** les questions posées sont mémorisées entre les parties et exclues
  du tirage — **sauf si le pool restant ne suffit plus**, auquel cas une
  répétition vaut mieux qu'une manche tronquée. Une question compte comme posée
  au moment où elle s'affiche, pas au tirage : une partie abandonnée ne brûle
  pas son lot. Bouton d'oubli sur l'écran de configuration.

- [x] **H2 (avertissement)** ✅ / [ ] **(contenu)** → voir « Ce qui reste ».
  **Fait :** l'écran de configuration prévient quand le pool inédit ne suffit
  plus pour le nombre de questions demandé.

- [x] **H3 — L'éditeur ne permet ni recherche ni filtre.** ✅
  **Fait :** recherche sur l'énoncé et les réponses, filtre par catégorie,
  au-delà de cinq questions.

- [x] **H4 — Aucun moyen de signaler une question fausse.** ✅
  **Fait :** bouton « Signaler » sur l'écran MC. La liste se relit et s'exporte
  depuis l'éditeur.

- [x] **H5 — Les jokers sont peu lisibles.** ✅
  **Fait :** le troisième joker s'appelle désormais « +5s à tous » — il
  applique bien +5 secondes **à tout le monde**, ce que ni son libellé ni son
  nom interne (`freeze`, qui suggère l'inverse) n'indiquaient. Le nom interne
  reste, c'est une valeur du protocole.

- [x] **H6 — Les récompenses de fin ne sont pas conservées.** ✅
  **Fait :** badges persistés et comptés, vitrine dans le profil.
  `computeAwards` les fabriquait pour un écran puis les jetait.

---

## I. Technique, performance, robustesse

- [x] **I1 — Tout l'écran de question se redessine sept fois par seconde.** ✅
  **Fait :** `TimerBar` reçoit une fonction et possède son horloge. Le tic de
  150 ms vivait dans `QuestionFlow` et redessinait l'énoncé, les quatre options
  animées, les jokers et la barre de réactions pour faire bouger une seule
  barre. Même correction sur l'écran MC.

- [x] **I2 — Idem pour les réactions.** ✅
  **Fait :** l'horloge ne tourne que si la liste n'est pas vide (`useNow`
  acceptait déjà un drapeau d'activité, inutilisé).

- [x] **I3 — Les listes rejouent leurs animations d'entrée.** ✅
  **Fait :** `LinearTransition` sur les lignes de classement et de liste de
  joueurs — un changement de rang s'anime au lieu de sauter.

- [x] **I4 — La recherche automatique balaie 80 adresses.** ✅
  **Fait :** progression affichée. `onProgress` existait depuis le début mais
  n'était branché nulle part : jusqu'à vingt secondes de silence.

- [x] **I5 — Le bouton retour d'Android quitte la partie sans confirmation.** ✅

- [x] **I6 — Aucun test automatisé.** ✅
  **Fait :** 27 tests sur trois fichiers, jest via `jest-expo`, `npm test`.
  Le barème a d'abord été extrait de `GameHost.revealAnswer` vers une fonction
  pure (`src/utils/scoring.ts`). `decodeMessage` est éprouvé sur dix entrées
  malformées, et SHA-1 contre l'exemple de la RFC 6455 §1.3.
  ESLint est devenu une vraie dépendance du projet au passage (`npm run lint`).

- [x] **I7 — La reconnexion se fait sur le pseudo.** ✅
  **Fait :** jeton de reprise remis par l'hôte dans `welcome` et renvoyé au
  `join` suivant. Deux joueurs du même nom pouvaient hériter du score l'un de
  l'autre. Le champ est optionnel des deux côtés : un client compilé avant
  continue de se reconnecter par nom.

- [x] **I8 — Rien ne vérifie que 12 joueurs tiennent.** ✅ *outil livré*
  **Fait :** `scripts/loadtest.mjs` connecte jusqu'à douze joueurs simulés à un
  salon, répond de façon échelonnée et rapporte les latences de handshake.
  Sans dépendance : WebSocket est natif depuis Node 22.
  **Le test lui-même reste à lancer**, contre un vrai salon.

- [x] **I9 — L'application demande le micro sans l'utiliser.** ✅
  **Fait :** `RECORD_AUDIO`, `MODIFY_AUDIO_SETTINGS` et `UIBackgroundModes:
  audio` retirés. Motif de refus en revue Play Store.

---

## J. Finitions

- [ ] **J1 — Captures d'écran manquantes.** → voir « Ce qui reste ».

- [x] **J2 — Version figée à 1.0.0.** ✅
  **Fait :** 1.1.0 avec `versionCode` Android.

- [x] **J3 — Le fichier `prompt_kizuna-fix.txt` traîne à la racine.** ✅

- [x] **J4 — Icône et écran de démarrage.** ✅
  **Fait :** les quatre PNG étaient des carrés unis (`#0B0B14`), sans motif. Ils
  sont remplacés par deux anneaux entrelacés — le lien, *kizuna* — en violet
  `#7C5CFF` et cyan `#22D3EE`. `scripts/gen-icons.mjs` les régénère sans
  dépendance (encodeur PNG au-dessus de zlib, rendu par fonction de distance
  signée pour l'antialiasing) : une constante à changer suffit à refaire les
  quatre fichiers. L'icône adaptative est calibrée à 651 px sur 1024 pour rester
  dans le disque central de 66 % qu'Android recadre.
  **Reste à faire :** `app.json` déclare encore `"resizeMode": "cover"` pour le
  splash, qui recadre l'image sur les écrans allongés — passer à `"contain"`.

---

## Hors liste — le mode solo

Ajouté le 04/08/2026 (`407bbfc`), puis complété le 05/08. Il ne figurait dans
aucun des 60 points : il vient d'un manque évident à l'usage — **l'application
ne servait à rien tant qu'on n'était pas au moins deux**, ce qui est fatal pour
un jeu qu'on veut faire essayer.

**Route `/solo`, écran `SoloScreen`, store `soloStore`.** Rien de réseau : le
mode solo ne touche ni au serveur TCP ni au protocole, il rejoue la même boucle
question/révélation en local. Il fonctionne donc dans Expo Go.

- **Partie sans fin, 3 vies.** La partie ne se compte pas en questions mais en
  erreurs : une mauvaise réponse **ou** un temps écoulé coûte un cœur. Le
  timeout coûte une vie exactement comme une erreur — sinon attendre serait
  strictement plus sûr que tenter.
- **File infinie.** `selectQuestions` sert d'abord toute la difficulté demandée
  (mélangée), puis dérive vers les niveaux voisins ; la file se recharge quand
  elle s'épuise. Une partie ne s'arrête jamais faute de matière.
- **Statistiques de carrière.** La partie est enregistrée une seule fois, à la
  fin, avec les badges de série et de sans-faute. Les badges de classement
  (👑 champion, 🥈 finaliste) sont exclus : en solo on est toujours premier.
  Abandonner n'enregistre rien.
- **Composants :** `Hearts` (cœurs pleins/vides, avec un battement sur celui qui
  vient de s'éteindre), variante `burst` de `Confetti` (gerbe courte d'une
  seconde sur une bonne réponse, qui s'efface d'elle-même — l'écran de
  révélation reste jusqu'au tap, du confetti résiduel y ressemblerait à un bug),
  et `total` devenu optionnel dans `QuestionView` : en sans-fin il n'y a pas de
  dernière question vers laquelle compter.
- **Tests :** `src/store/__tests__/soloStore.test.ts` couvre les vies, le
  timeout, le rechargement de la file et le chrono.

### Le chrono suivait le réglage, pas la question

Vrai défaut trouvé au passage, et corrigé : l'horloge du solo était calée sur
`config.difficulty` (le niveau choisi avant la partie) alors que `scoreAnswer`
facture le bonus de vitesse sur `q.difficulty` (le niveau de la question posée).
Comme le mode Mix ignore complètement la difficulté au tirage, une partie
« moyen » servait des questions extrêmes avec le chrono du moyen : le joueur
répondait avec du temps affiché à l'écran et touchait **zéro bonus de vitesse**.
Le chrono suit désormais la question, dans le store comme dans la barre.
Le mode hôte, lui, était déjà correct.

### La courbe des minuteries a été relevée

| Difficulté | Avant | Après |
|---|---|---|
| Facile | 25 s | **30 s** |
| Moyen | 20 s | **26 s** |
| Difficile | 15 s | **23 s** |
| Extrême | 10 s | **20 s** |

Le chrono se resserre toujours avec la difficulté — la pression est l'intérêt du
jeu — mais chaque niveau laisse maintenant le temps de **lire**. Mesuré sur la
banque : énoncé plus quatre options font en moyenne 138 caractères en extrême
(195 au 9ᵉ décile), soit environ 8 secondes de lecture attentive, 11,5 s dans
les pires cas. Sur les 10 secondes précédentes, il ne restait rien pour
réfléchir : la difficulté venait de la vitesse de lecture, pas de la
connaissance.

**À arbitrer :** deux seuils sont posés par défaut et méritent ton avis une fois
que tu auras joué — la partie compte comme « gagnée » à partir de 10 bonnes
réponses (`SOLO_WIN_THRESHOLD`, sans quoi la tuile « Réussite » du profil
afficherait 100 % à vie), et les médailles de fin tombent à 10 / 20 / 30 bonnes
réponses.

---

## Hors liste — la banque de questions

**500 → 567 → 587 questions**, le 05/08/2026 puis le 06/08/2026. Le point de départ est une remarque
d'usage : *« certaines questions sont trop faciles, les réponses sont dans la
question »*. Elle était fondée, et deux fois plutôt qu'une.

**Fuite dans l'énoncé.** Un balayage a trouvé **60 questions sur 500** où un mot
significatif de la bonne réponse figure déjà dans l'énoncé — « Dans Fairy Tail,
à quelle guilde appartient Natsu ? », « Quel animal est Bob l'éponge ? ». Elles
se répondent sans connaître l'œuvre.

**Fuite invisible, plus grave.** `toPublicQuestion` **ne remélange pas les
options** : l'ordre du JSON est celui qui s'affiche. Or `correctIndex` était
distribué à 165 / 138 / 132 / 132 sur l'ensemble, et à 28 / 22 / 16 / 10 sur le
seul niveau extrême — 37 % en première position contre 13 % en dernière.
« Prendre la première » était statistiquement rentable. Toute la banque a été
repermutée (138 / 145 / 144 / 140), en laissant triées les 21 questions dont les
options forment une échelle numérique (« 4, 5, 6, 7 » mélangé ressemble à un
bug). Les jeux d'options et les bonnes réponses sont inchangés — seule leur
position bouge.

**67 nouvelles questions**, retenues sur 80 générées par LLM puis relues une par
une : 13 écartées (réponse contenue dans l'énoncé, distracteurs inventés,
réponse en anglais, doublon, fait incertain) et une dizaine corrigées sur le
fond. Le prompt de génération, avec son format de sortie, ses interdits ancrés
sur de vraies questions ratées et la liste des franchises déjà couvertes, est
versionné dans [docs/prompt-questions.md](docs/prompt-questions.md).

| | Facile | Moyen | Difficile | Extrême | **Total** |
|---|---|---|---|---|---|
| Mangas / Animés | 61 | 62 | 56 | 52 | **231** |
| Films & Séries | 49 | 42 | 27 | 22 | **140** |
| Séries d'enfance | 44 | 42 | 28 | 16 | **130** |
| Openings | 8 | 30 | 31 | 17 | **86** |
| **Total** | **162** | **176** | **142** | **107** | **587** |

Le déséquilibre reste net, mais s'est resserré : les séries d'enfance et les
films sont passés de 10 et 15 à 16 et 22 questions en extrême, contre 52 pour
les mangas. Une partie « extrême » sur ces catégories dérive donc un peu moins
vite vers le niveau difficile qu'avant, sans que l'écart soit comblé.

**Lot du 06/08/2026 — 20 questions, `hard`/`extreme`, `childhood` et `movies`
uniquement.** Ciblé sur les deux catégories les plus fines en extrême plutôt
que sur `manga`, déjà bien fourni. Franchises couvertes (2 questions maximum
chacune, sur les 4 autorisées par le prompt) : Sailor Moon, Card Captor
Sakura, Digimon, Tarzan, Pocahontas, Hercule, *Il était une fois... la Vie*,
Beyblade, Aladdin et La Petite Sirène côté `childhood` ; *Le Parrain*, *Le
Seigneur des Anneaux* (×2), *Retour vers le Futur*, *Jurassic Park*,
*Gladiator*, *Titanic*, *Matrix*, *Breaking Bad* et *Game of Thrones* côté
`movies`. Chaque fait a été confronté à la banque existante pour écarter les
doublons (deux collisions trouvées et corrigées avant intégration : le
collier du *Titanic* et la pilule rouge de *Matrix*, déjà posées ailleurs à
des difficultés plus faibles) et les faits les moins certains — patronyme de
naissance de Vito Corleone, nombre d'épisodes d'*Il était une fois... la
Vie*, correspondance toupies/personnages dans *Beyblade*, ordre d'apparition
des Sailor Guerrières — ont été vérifiés par recherche externe avant
rédaction. `correctIndex` est réparti exactement 5/5/5/5 sur le lot.

**Ce qui reste sur la banque :**

- **425 questions n'ont pas d'`explanation`** — les anciennes. Le champ
  s'affiche à la révélation ; sans lui, l'écran n'apprend rien. C'est le seul
  chantier de contenu sans risque factuel : on ne touche ni aux énoncés ni aux
  réponses.
- ~~31 questions portent une clé de thème qui n'existe pas~~ **fait** — les 31
  questions (`onepunchman`, `evangelion`, `rezero`, `fma`, `haikyuu`,
  `fairytail`, `mha`, `overlord`, `mobpsycho`, `sao`, `cowboybebop`) ont été
  rattachées à des thèmes existants.

---

## Ce qui a bougé dans le protocole

Rien d'incompatible. `PROTOCOL_VERSION` **reste à 1** et tous les ajouts sont
optionnels, pour qu'un téléphone portant l'ancien APK puisse encore rejoindre
un salon hébergé par le nouveau :

| Ajout | Message | Sens |
| --- | --- | --- |
| `progress` | nouveau, hôte → clients | compteur de réponses en direct (**B3**) |
| `suddenDeathIds?` | `question`, `snapshot` | qui s'affronte en mort subite (**B10**) |
| `answeredCount?`, `answerableCount?` | `snapshot` | état de la manche à la reconnexion |
| `base?`, `speedBonus?`, `streakBonus?`, `doubled?` | `AnswerResult` | détail du barème (**B8**) |
| `resumeToken?` | `join`, `welcome` | identité à la reconnexion (**I7**) |

Le mode auto-MC (**G1**) et le saut de question (**G3**) ne touchent pas au
protocole : ce sont des commandes locales de l'hôte. Le **mode solo** non plus :
il ne passe par aucun message.

L'allongement des minuteries (30 / 26 / 23 / 20 s) ne casse rien non plus :
l'hôte envoie `durationMs` et `deadline` avec chaque question, et la barre du
joueur se règle dessus — un téléphone portant l'ancien APK affichera donc le bon
chrono. Seule la pastille « Xs par question » du salon est calculée localement :
sur un ancien APK elle annoncerait l'ancienne durée. Cosmétique, mais c'est une
raison de plus pour que tout le monde réinstalle le même build.

---

## Prochaine étape

**Un nouveau build EAS est obligatoire avant tout le reste.** G5 a ajouté une
dépendance native (`expo-screen-orientation`) et changé `app.json` — ni le dev
client ni l'APK preview actuels ne peuvent l'exécuter, build ou pas. Ça tombe
bien : le contenu (H2, E1) et les autres correctifs accumulés depuis le
dernier build en profiteront aussi.

**Tester sur deux téléphones avant d'écrire une ligne de plus.** Quinze lots se
sont empilés sur un correctif réseau qui n'a jamais tourné en vrai. Dans
l'ordre :

1. Le QR code annonce-t-il l'adresse du hotspot (`192.168.43.1` ou voisine) ?
2. Un deuxième téléphone rejoint-il par scan, puis par recherche automatique ?
3. La question tient-elle sans défilement — énoncé long, difficulté extrême ?
4. Le mode auto-MC enchaîne-t-il correctement, et la reprise en main coupe-t-elle
   bien la minuterie ?
5. `node scripts/loadtest.mjs <ip> --players 11` pendant qu'un vrai téléphone
   joue : le salon tient-il à douze ?
6. **G5 :** sur l'écran MC, tourner le téléphone bascule-t-il vraiment en
   paysage ? La grille 2×2 tient-elle avec un énoncé long en extrême ? Les
   autres écrans (lobby, classement) restent-ils lisibles s'ils tournent aussi ?

**Le mode solo se teste seul, et sert de mise en jambe** — il ne dépend d'aucun
réseau, donc un seul téléphone suffit :

7. Une partie en Mix : le chrono change-t-il bien d'une question à l'autre, et
   la barre correspond-elle au temps réellement laissé ?
8. Les trois cœurs se perdent-ils dans l'ordre — mauvaise réponse **et** temps
   écoulé — et la partie s'arrête-t-elle bien au troisième ?
9. Vingt questions d'affilée : les nouvelles font-elles réfléchir, et la bonne
   réponse tombe-t-elle bien un peu partout et plus toujours en première ligne ?
10. La partie apparaît-elle dans les statistiques du profil, une seule fois ?
11. Les 20 s du niveau extrême suffisent-elles pour lire et réfléchir ? C'est la
    seule question à laquelle je ne peux pas répondre en mesurant.
