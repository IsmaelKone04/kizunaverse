# KizunaVerse — pistes d'amélioration

Analyse du 03/08/2026, à partir du code de la branche `main` (commit `9f51a34`) :
les 8 écrans, les 18 composants, les stores, les thèmes, la couche réseau et
`app.json`. Le point de vue est celui d'un jeu de soirée : plusieurs personnes,
un salon, du bruit, des téléphones tenus à bout de bras.

**État au 04/08/2026 : 54 des 60 points sont faits**, en onze lots commités
entre `0c36777` et `74e6cf0`. Les six restants sont regroupés en tête : aucun
n'est bloqué techniquement, tous demandent soit un asset, soit une décision.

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

## Ce qui reste — six points, à arbitrer

Aucun n'est un problème de code : ils attendent une décision, un fichier audio,
une image ou du contenu rédigé.

- [ ] **E1 — Le blind test : code mort ou promesse à tenir ?**
  Correction de ma première analyse : j'avais écrit que la promesse « n'est pas
  tenue ». En réalité **aucune question ne porte de champ `audio`**
  (`grep "audio:" src/data/` → 0 résultat), donc la mention « ♪ Blind test »
  ne s'affiche jamais. Ce n'est pas une déception pour le joueur, c'est du code
  mort : le champ existe dans le type, dans le protocole et dans `QuestionView`,
  sans rien derrière. Les 78 questions « Openings & Génériques » sont
  textuelles et fonctionnent très bien comme telles.
  → **Deux options :** retirer le champ `audio` et sa mention (30 minutes,
  propre) ; ou enregistrer des extraits et implémenter la lecture — en tenant
  compte des droits sur les bandes originales, ce qui est le vrai obstacle.
  *Décision attendue.*

- [ ] **E2 — Aucune musique.**
  Douze effets sonores, pas une nappe. Un salon silencieux entre deux questions
  fait retomber l'énergie. Le lecteur est prêt (`audioManager`, clé `ambient`
  déjà déclarée dans `SoundKey`) : il manque le fichier.
  → Boucle discrète, libre de droits, dans le salon et pendant les questions.
  *Impact : moyen · Effort : S une fois l'asset trouvé · [audio.ts](src/services/audio.ts)*

- [ ] **G5 — Pas de vue « grand écran ».**
  Le téléphone de l'hôte branché sur une télévision est le cas d'usage naturel
  d'un quiz de soirée, mais l'application est verrouillée en portrait.
  → Mode paysage sur l'écran MC, typographie agrandie, réponses en grille.
  *Impact : moyen · Effort : L · [app.json:6](app.json#L6)*
  **À arbitrer :** c'est le seul chantier restant qui se compte en jours. Il
  vaut la peine si tu comptes jouer sur une télé ; sinon il ne sert à rien.

- [ ] **H2 (moitié contenu) — Le pool « extrême » est mince.**
  76 questions en difficulté extrême sur quatre catégories : une partie de 20
  questions en extrême sur une seule catégorie épuise presque tout.
  L'avertissement est fait (voir plus bas) ; **écrire les questions reste à ta
  main.** Le format est documenté par l'éditeur, et l'import JSON (**G6**)
  permet désormais de les rédiger sur ordinateur puis de les transférer.

- [ ] **J1 — Captures d'écran manquantes.**
  Le dépôt n'en contient aucune, ce qui bloque à la fois sa publication et la
  fiche portfolio. À faire depuis le téléphone, une fois les tests passés.
  *Impact : élevé (hors jeu) · [README.md](README.md)*

- [ ] **J4 — L'icône et l'écran de démarrage sont vides.**
  Vérifié le 04/08/2026 : ce ne sont **pas** les ressources par défaut d'Expo,
  mais c'est pire — `icon.png`, `adaptive-icon.png` et `splash.png` sont des
  carrés unis de la couleur de fond (`#0B0B14`), sans le moindre motif. Sur
  l'écran d'accueil Android, l'application n'a donc aucun signe distinctif.
  → Un logo, même simple (le mot-symbole « KV », ou le motif déjà utilisé en
  filigrane par les thèmes).
  *Impact : élevé pour la publication · Effort : S · [src/assets/images/](src/assets/images/)*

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

- [ ] **E1 — Le blind test.** → voir « Ce qui reste » en tête de document.
- [ ] **E2 — Aucune musique.** → voir « Ce qui reste ».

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

- [ ] **J4 — Icône et écran de démarrage.** → voir « Ce qui reste ». Vérifié :
  ce sont des carrés unis, sans motif.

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
protocole : ce sont des commandes locales de l'hôte.

---

## Prochaine étape

**Tester sur deux téléphones avant d'écrire une ligne de plus.** Onze lots se
sont empilés sur un correctif réseau qui n'a jamais tourné en vrai. Dans
l'ordre :

1. Le QR code annonce-t-il l'adresse du hotspot (`192.168.43.1` ou voisine) ?
2. Un deuxième téléphone rejoint-il par scan, puis par recherche automatique ?
3. La question tient-elle sans défilement — énoncé long, difficulté extrême ?
4. Le mode auto-MC enchaîne-t-il correctement, et la reprise en main coupe-t-elle
   bien la minuterie ?
5. `node scripts/loadtest.mjs <ip> --players 11` pendant qu'un vrai téléphone
   joue : le salon tient-il à douze ?
