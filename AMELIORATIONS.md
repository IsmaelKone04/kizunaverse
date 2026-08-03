# KizunaVerse — pistes d'amélioration

Analyse du 03/08/2026, à partir du code de la branche `main` (commit `9f51a34`) :
les 8 écrans, les 18 composants, les stores, les thèmes, la couche réseau et
`app.json`. Le point de vue est celui d'un jeu de soirée : plusieurs personnes,
un salon, du bruit, des téléphones tenus à bout de bras.

**Comment lire.** Chaque point porte un identifiant (`B3`, `E1`…) pour qu'on
puisse en parler sans ambiguïté d'une machine à l'autre. `Impact` = ce que ça
change pour le joueur. `Effort` = ordre de grandeur (S ≈ moins d'une heure,
M ≈ une demi-journée, L ≈ plusieurs jours). Les cases se cochent au fur et à
mesure.

**Ce que je ne remets pas en cause.** L'architecture est saine : protocole
WebSocket maison, hôte autoritaire, reconnexion avec conservation du score,
thèmes dynamiques par univers, sons et haptique déjà câblés des deux côtés.
Ce document parle de ce qui manque, pas de ce qui est raté.

---

## Si on ne devait faire que dix choses

Dans cet ordre. Ce sont celles qui se voient dès la première soirée.

1. ~~**C3** — répondre sans scroller pendant une question chronométrée.~~ ✅
2. **E1** — le blind test annoncé mais jamais joué.
3. **B1** — le score qui ne bouge pas quand on marque des points.
4. **B3** — voir qui a déjà répondu.
5. **B5** — la répartition des réponses au moment du reveal.
6. **A2** — demander le pseudo au premier lancement.
7. **G1** — le mode auto-MC, pour que l'hôte joue aussi.
8. **A4** — dire au joueur de rejoindre le hotspot *avant* de scanner.
9. **F2** — les icônes cliquables trop petites.
10. **I9** — la permission micro demandée sans raison.

---

## A. Première utilisation et parcours

- [ ] **A1 — Aucune explication du principe.**
  Rien, nulle part, n'explique qu'un téléphone héberge et que les autres
  rejoignent son partage de connexion. L'utilisateur le découvre en échouant.
  → Trois écrans d'accueil au premier lancement, ou un bouton « Comment ça
  marche ? » sur l'accueil menant à un schéma en trois étapes.
  *Impact : élevé · Effort : M · [HomeScreen.tsx](src/screens/HomeScreen.tsx)*

- [ ] **A2 — Le pseudo n'est jamais demandé.**
  L'accueil affiche « Anonyme », et le joueur arrive dans le salon sous le nom
  « Joueur ». Dans un jeu où le classement est tout, c'est la première chose à
  demander.
  → Au premier lancement : pseudo + avatar, en plein écran, avant l'accueil.
  *Impact : élevé · Effort : S · [settingsStore.ts](src/store/settingsStore.ts)*

- [ ] **A3 — L'information la plus importante de l'écran hôte est en bas.**
  « Activez votre point d'accès Wi-Fi avant de lancer le salon » est en petit,
  en gris, **après** le bouton de lancement. C'est le prérequis du jeu entier.
  → Le remonter en tête d'écran, en carte, avec l'état détecté du partage de
  connexion si l'API le permet.
  *Impact : élevé · Effort : S · [HostSetupScreen.tsx:161](src/screens/HostSetupScreen.tsx#L161)*

- [ ] **A4 — Le client n'est jamais prévenu qu'il doit rejoindre le hotspot.**
  L'écran « Rejoindre » propose scanner, chercher, saisir — sans jamais dire de
  se connecter d'abord au Wi-Fi de l'hôte. Le rappel existe, mais dans
  `SessionShare`, c'est-à-dire sur l'écran de celui qui n'en a pas besoin.
  → Bandeau en haut de l'écran « Rejoindre », avec un raccourci vers les
  réglages Wi-Fi Android (`Linking.sendIntent`).
  *Impact : élevé · Effort : S · [JoinScreen.tsx](src/screens/JoinScreen.tsx)*

- [ ] **A5 — Rien n'est mémorisé d'une partie à l'autre.**
  La dernière adresse qui a fonctionné, le dernier salon rejoint, la dernière
  configuration hôte : tout est à ressaisir.
  → Mémoriser la dernière session réussie et proposer « Rejoindre le dernier
  salon » sur l'accueil.
  *Impact : moyen · Effort : S*

- [ ] **A6 — L'éditeur de questions est caché dans les réglages.**
  C'est une fonctionnalité vendeuse, invisible depuis l'accueil.
  → L'exposer sur l'accueil, et depuis l'écran de configuration de partie.
  *Impact : faible · Effort : S · [SettingsScreen.tsx](src/screens/SettingsScreen.tsx)*

---

## B. Boucle de jeu et sensation

- [ ] **B1 — Le score ne bouge pas.**
  Le joueur voit « Correct ! +150 » dans une carte, mais son total, en haut de
  l'écran, se contente de changer de valeur sans animation. Le moment le plus
  gratifiant du jeu passe inaperçu.
  → Compteur qui défile jusqu'au nouveau total, halo bref, et le « +150 » qui
  s'envole depuis la réponse vers le compteur.
  *Impact : élevé · Effort : M · [PlayRoomScreen.tsx:98](src/screens/PlayRoomScreen.tsx#L98)*

- [ ] **B2 — La série n'est pas mise en scène.**
  `série x3` s'affiche en texte gris dans la barre du haut. Or la série est le
  moteur de tension du jeu : elle vaut jusqu'à 125 points de bonus.
  → Badge animé qui grossit à chaque bonne réponse, se brise visiblement quand
  la série casse.
  *Impact : élevé · Effort : M*

- [ ] **B3 — On ne sait pas qui a déjà répondu.**
  Pendant une question, chacun est seul face à son écran. Le suspense collectif
  — « il ne reste que toi ! » — n'existe pas. L'hôte le sait pourtant, il
  déclenche même la révélation anticipée quand tout le monde a répondu.
  → Ajouter un compteur `answered/total` au `GameSnapshot` et l'afficher des
  deux côtés, sous forme de pastilles d'avatars qui s'allument.
  *Impact : élevé · Effort : M · [host.ts:844](src/network/host.ts#L844)*

- [ ] **B4 — Le joueur ne voit pas son rang entre les questions.**
  Le classement n'apparaît que si le MC ouvre l'écran dédié. Entre deux
  questions, le joueur ne sait pas s'il remonte ou s'il décroche.
  → Ligne « 3ᵉ sur 6 · +2 places » dans la carte de résultat.
  *Impact : élevé · Effort : S · [PlayRoomScreen.tsx:275](src/screens/PlayRoomScreen.tsx#L275)*

- [ ] **B5 — La révélation ne montre pas ce que les autres ont répondu.**
  C'est le moment le plus social d'un quiz : découvrir que quatre personnes sur
  six sont tombées dans le piège. L'hôte possède déjà l'information complète
  dans `results`.
  → Barres de répartition sous chaque option au moment du reveal, avec les
  avatars de ceux qui ont choisi cette réponse.
  *Impact : élevé · Effort : M · [host.ts:453](src/network/host.ts#L453)*

- [ ] **B6 — La révélation n'a aucune mise en scène.**
  Les options changent de couleur, c'est tout. Pas de suspense, pas de
  temporisation, pas de mouvement.
  → Bonne réponse qui pulse et s'agrandit ; mauvaise réponse qui tremble ;
  courte pause avant l'affichage de l'explication.
  *Impact : moyen · Effort : M · [AnswerOption.tsx](src/components/AnswerOption.tsx)*

- [ ] **B7 — Le timer ne monte jamais en tension.**
  La barre change de couleur à 50 % et 25 %, sans pulsation ni son. `tick.wav`
  n'est utilisé que pour le décompte de début de manche.
  → Tic-tac et pulsation dans les cinq dernières secondes, coupables depuis les
  réglages.
  *Impact : moyen · Effort : S · [Timer.tsx](src/components/Timer.tsx)*

- [ ] **B8 — Le barème est invisible.**
  Répondre vite rapporte jusqu'à 50 % de bonus, une série jusqu'à 125 points.
  Personne ne le sait, donc personne n'en joue.
  → Détail du calcul dans la carte de résultat : « 100 base · +45 vitesse ·
  +50 série ». Et un rappel du barème sur l'écran de configuration.
  *Impact : élevé · Effort : S · [host.ts:426](src/network/host.ts#L426)*

- [ ] **B9 — L'appartenance d'équipe disparaît pendant la partie.**
  Le mode équipes assigne les joueurs, mais pendant les questions rien ne
  rappelle qui joue avec qui : `PlayerList` et sa pastille de couleur ne sont
  affichés que dans le salon.
  → Couleur d'équipe dans la barre du haut, et score d'équipe en direct.
  *Impact : moyen · Effort : S · [PlayerList.tsx:36](src/components/PlayerList.tsx#L36)*

- [ ] **B10 — La mort subite ne dit pas qui s'affronte.**
  Le client voit « ⚔️ MORT SUBITE » sans savoir s'il est concerné. L'hôte connaît
  pourtant `suddenDeathIds`.
  → Diffuser les joueurs en duel et l'annoncer nommément côté client.
  *Impact : moyen · Effort : S · [host.ts:600](src/network/host.ts#L600)*

- [ ] **B11 — Les gages reposent entièrement sur la vigilance du MC.**
  Le dernier de la manche est calculé automatiquement, mais rien ne le rappelle
  au MC, qui doit y penser seul au milieu de tout le reste.
  → Suggestion automatique après chaque révélation : « Gage pour Awa ? »
  *Impact : moyen · Effort : S · [host.ts:514](src/network/host.ts#L514)*

- [ ] **B12 — On peut lancer une partie seul.**
  `MIN_PLAYERS_TO_START = 1`, et le bouton affiche « Min. 1 joueur », ce qui ne
  veut rien dire. Utile pour tester, déroutant en usage réel.
  → Soit passer à 2 et garder un mode test caché, soit renommer le bouton.
  *Impact : faible · Effort : S · [network.ts:13](src/constants/network.ts#L13)*

---

## C. Lisibilité et hiérarchie

- [x] **C3 — Il faut scroller pour voir la dernière réponse.** ✅ *fait le 03/08/2026*
  Le problème d'ergonomie le plus coûteux du jeu. Pendant une question on
  empile : bannière mort subite, barre de temps, carte de question (3 chips +
  énoncé), barre de jokers, ligne « ×2 activé », quatre options de 60 px
  minimum, barre de réactions, carte de statut. Sur un écran de 5,5 pouces, la
  réponse D passe sous la ligne de flottaison — et chaque seconde de scroll
  coûte des points de bonus de vitesse.
  → Passer la phase de question en mise en page fixe, sans scroll : énoncé
  compressible, options réparties sur la hauteur restante, jokers et réactions
  repliés en barre compacte. C'est le chantier le plus rentable du document.
  *Impact : très élevé · Effort : L · [PlayRoomScreen.tsx:218](src/screens/PlayRoomScreen.tsx#L218)*
  **Fait.** Mise en page fixe pendant la question, défilement rendu à la
  révélation. Options en `fill` (plancher 48 px), énoncé `compact`, carte de
  statut et ligne « ×2 » fusionnées en une ligne. Dans la foulée, les commandes
  du MC ont été ancrées en bas de son écran — « Révéler » passait sous la ligne
  de flottaison pendant la question. **Reste à valider sur téléphone**, deux cas
  en particulier : énoncé long en difficulté extrême, et spectateur en mort
  subite (le pied de page se vide de ses deux barres).

- [x] **C1 — L'énoncé n'a pas de taille adaptative.** ✅ *fait le 03/08/2026*
  24 px fixes : une question courte flotte au milieu du vide, une question
  longue déborde et pousse les réponses encore plus bas.
  → Taille calculée sur la longueur de l'énoncé, entre 18 et 30 px.
  *Impact : moyen · Effort : S · [QuestionView.tsx:34](src/components/QuestionView.tsx#L34)*
  **Fait** en même temps que C3, mais uniquement en mode `compact` : 24 / 20 /
  18 px selon la longueur. À la révélation l'énoncé reste à 24 px fixes,
  l'écran défilant s'en accommode.

- [ ] **C2 — La pastille de lettre ne suit pas l'état de la réponse.**
  Quand une option est sélectionnée, le fond passe en violet et le texte en
  blanc, mais la pastille A/B/C/D garde son fond `surfaceAlt` sombre et son
  texte clair : contraste faible et incohérence visuelle. Même chose sur fond
  vert et rouge.
  → Faire varier la pastille avec l'état.
  *Impact : moyen · Effort : S · [AnswerOption.tsx:60](src/components/AnswerOption.tsx#L60)*

- [ ] **C4 — Trois chips de même poids au-dessus de chaque question.**
  Catégorie, difficulté et « Q3/10 » ont le même traitement visuel. En jeu, seul
  le numéro de question sert vraiment.
  → Numéro de question mis en avant (ou déplacé dans la barre de temps),
  catégorie et difficulté réduits à des icônes.
  *Impact : faible · Effort : S · [QuestionView.tsx:24](src/components/QuestionView.tsx#L24)*

- [ ] **C5 — Le motif décoratif passe derrière le texte.**
  Un emoji de 220 px à 5 % d'opacité, positionné en haut à droite sans tenir
  compte du contenu. Sur les thèmes clairs de bordure il devient visible
  derrière les titres.
  → Le repositionner hors des zones de texte, ou le passer sous un dégradé.
  *Impact : faible · Effort : S · [Background.tsx:46](src/components/Background.tsx#L46)*

- [ ] **C6 — La légende de 12 px est utilisée pour des informations utiles.**
  `caption` = 12 px, et sert aussi bien à de la décoration qu'au message
  « Réponse envoyée » ou aux avertissements. À bout de bras, dans une pièce
  animée, c'est trop petit.
  → Réserver 12 px au décoratif ; tout ce qui informe passe à 14 px minimum.
  *Impact : moyen · Effort : S · [types.ts:50](src/themes/types.ts#L50)*

---

## D. États et retours

- [ ] **D1 — Le MC n'a aucun indicateur de santé de son serveur.**
  `ConnectionPill` n'existe que côté client. L'hôte ne voit ni le nombre de
  connexions actives, ni un joueur en train de décrocher.
  → Pastille d'état dans la barre du salon MC, alimentée par `status`.
  *Impact : moyen · Effort : S · [HostRoomScreen.tsx:72](src/screens/HostRoomScreen.tsx#L72)*

- [ ] **D2 — « Reconnexion… » sans rassurer.**
  Le mécanisme conserve pourtant le score et rebranche le joueur sur son
  identité. Il faut le dire, sinon le joueur quitte l'application.
  → « Reconnexion… votre score de 340 points est conservé. »
  *Impact : moyen · Effort : S · [Badges.tsx:52](src/components/Badges.tsx#L52)*

- [ ] **D3 — Le salon d'attente ne dit pas ce qu'on va jouer.**
  Le joueur voit un sablier et « L'hôte démarrera bientôt la partie ». Ni la
  catégorie, ni la difficulté, ni le nombre de questions, ni combien de joueurs
  sont prêts.
  → Récapitulatif de la configuration et compteur « 3/5 prêts ».
  *Impact : élevé · Effort : S · [PlayRoomScreen.tsx:137](src/screens/PlayRoomScreen.tsx#L137)*

- [ ] **D4 — Fin de partie : le joueur ne peut rien faire.**
  « En attente de l'hôte pour rejouer… », et c'est tout. Aucun moyen de
  signaler qu'on est partant.
  → Bouton « Prêt à rejouer », dont le décompte s'affiche chez le MC.
  *Impact : moyen · Effort : S · [PlayRoomScreen.tsx:397](src/screens/PlayRoomScreen.tsx#L397)*

- [ ] **D5 — L'expulsion renvoie à l'accueil au bout de 2,5 secondes.**
  Trop court pour lire le motif, et sans possibilité de revenir.
  → Écran persistant avec bouton « Retour à l'accueil ».
  *Impact : faible · Effort : S · [PlayRoomScreen.tsx:55](src/screens/PlayRoomScreen.tsx#L55)*

- [ ] **D6 — Le chat ne défile pas vers le bas.**
  Les nouveaux messages arrivent hors champ ; il faut faire défiler à la main.
  → `scrollToEnd` à l'arrivée d'un message.
  *Impact : moyen · Effort : S · [Chat.tsx:31](src/components/Chat.tsx#L31)*

- [ ] **D7 — Les états vides sont de simples phrases.**
  Chat vide, historique vide, aucune question personnalisée : trois fois du
  texte gris centré.
  → Illustration ou icône, et une action directe (« Créer ma première
  question »).
  *Impact : faible · Effort : S*

---

## E. Son et musique

- [ ] **E1 — Le blind test est annoncé mais jamais joué.**
  `PublicQuestion` porte un champ `audio`, transmis par le protocole, et
  `QuestionView` affiche « ♪ Blind test — écoutez l'extrait ». **Aucun code de
  l'application ne lit ce fichier.** La catégorie « Openings & Génériques »,
  78 questions, est entièrement textuelle. C'est la promesse la plus visible du
  jeu, et elle n'est pas tenue.
  → Soit implémenter la lecture de l'extrait (en tenant compte des droits sur
  les bandes originales), soit retirer la mention. En l'état, c'est une
  déception garantie.
  *Impact : très élevé · Effort : M · [QuestionView.tsx:30](src/components/QuestionView.tsx#L30)*

- [ ] **E2 — Aucune musique.**
  Douze effets sonores, pas une nappe. Un salon silencieux entre deux questions
  fait retomber l'énergie de la soirée.
  → Boucle discrète dans le salon et pendant les questions, coupée pendant les
  révélations.
  *Impact : moyen · Effort : M · [audio.ts](src/services/audio.ts)*

- [ ] **E3 — Volume figé à 0,9, sans réglage.**
  Les réglages proposent un interrupteur tout ou rien.
  → Curseur de volume, et catégories séparées (effets / musique).
  *Impact : faible · Effort : S · [audio.ts:36](src/services/audio.ts#L36)*

- [ ] **E4 — Le son du clic est joué avant l'action.**
  `AnswerOption` déclenche `select` puis `onPress`, y compris quand la réponse
  est ignorée. Léger, mais ça donne un retour sonore à une action sans effet.
  → Ne jouer le son que si l'action aboutit.
  *Impact : faible · Effort : S · [AnswerOption.tsx:50](src/components/AnswerOption.tsx#L50)*

---

## F. Accessibilité

- [ ] **F2 — Les icônes cliquables sont trop petites.**
  Statistiques et réglages sur l'accueil, expulsion d'un joueur, modification et
  suppression dans l'éditeur : ce sont des `Ionicons` avec un `onPress`, sans
  `hitSlop`, soit des cibles de 22 à 24 px là où 44 px sont recommandés. Ce
  n'est pas qu'un défaut d'accessibilité : on rate la cible, et pour la
  suppression d'une question on la rate dangereusement.
  → Les remplacer par `IconButton`, qui fait déjà 44 × 44 px.
  *Impact : élevé · Effort : S · [HomeScreen.tsx:46](src/screens/HomeScreen.tsx#L46), [PlayerList.tsx:73](src/components/PlayerList.tsx#L73), [EditorScreen.tsx:180](src/screens/EditorScreen.tsx#L180)*

- [ ] **F1 — Aucun libellé d'accessibilité.**
  `accessibilityRole="button"` est présent, mais jamais `accessibilityLabel`,
  `accessibilityState` (sélectionné, désactivé) ni `accessibilityHint`. Un
  lecteur d'écran annonce « A » pour une réponse.
  → Libellés explicites : « Réponse A : Luffy, sélectionnée ».
  *Impact : moyen · Effort : M*

- [ ] **F3 — Suppression d'une question sans confirmation.**
  L'icône poubelle de l'éditeur supprime immédiatement, sans dialogue ni
  annulation.
  → Confirmation, ou suppression annulable pendant quelques secondes.
  *Impact : moyen · Effort : S · [EditorScreen.tsx:181](src/screens/EditorScreen.tsx#L181)*

- [ ] **F4 — Les tailles de police ignorent les réglages système.**
  Toutes les tailles sont en dur et `allowFontScaling` n'est jamais contrôlé :
  soit le texte casse la mise en page chez un utilisateur qui a agrandi la
  police, soit il l'ignore.
  → Choisir explicitement, avec un plafond de mise à l'échelle.
  *Impact : moyen · Effort : M · [Txt.tsx](src/components/Txt.tsx)*

- [ ] **F5 — Les animations ne respectent pas « réduire les animations ».**
  Confettis, décompte, entrées échelonnées, emojis flottants : rien n'écoute le
  réglage système.
  → `AccessibilityInfo.isReduceMotionEnabled` en interrupteur global.
  *Impact : faible · Effort : S · [animations/index.ts](src/animations/index.ts)*

- [ ] **F6 — La barre de temps ne code l'urgence que par la couleur.**
  Vert, jaune, rouge — invisible pour un daltonien deutéranope.
  → Le nombre de secondes est déjà affiché ; ajouter une pulsation ou un
  changement de motif.
  *Impact : faible · Effort : S · [Timer.tsx:19](src/components/Timer.tsx#L19)*

---

## G. Le rôle d'hôte

- [ ] **G1 — Le MC ne joue pas.**
  Il doit révéler, enchaîner, penser aux gages, ouvrir le classement. Une
  personne entière est mobilisée pour animer, ce qui coûte un joueur à chaque
  soirée.
  → Mode « auto-MC » : révélation automatique à la fin du temps, enchaînement
  après N secondes, classement toutes les cinq questions, avec reprise en main
  possible à tout moment. C'est la fonctionnalité qui changerait le plus la
  nature du jeu.
  *Impact : très élevé · Effort : L · [hostStore.ts](src/store/hostStore.ts)*

- [ ] **G2 — Le MC ne voit pas les réponses arriver.**
  Il voit la bonne réponse mise en évidence, mais pas qui a répondu, ni quoi. Il
  anime à l'aveugle.
  → Compteur en direct et, après révélation, la répartition (voir **B5**).
  *Impact : élevé · Effort : M · [HostRoomScreen.tsx:171](src/screens/HostRoomScreen.tsx#L171)*

- [ ] **G3 — Pas de moyen d'écarter une question.**
  Si une question est fausse ou déjà tombée, le MC ne peut que la révéler.
  → « Passer cette question », sans compter les points.
  *Impact : moyen · Effort : S*

- [ ] **G4 — Le code de session ne se partage pas.**
  Il est affiché, mais on ne peut ni le copier ni l'envoyer.
  → Bouton de partage natif Android, et copie au appui long.
  *Impact : moyen · Effort : S · [SessionShare.tsx:21](src/components/SessionShare.tsx#L21)*

- [ ] **G5 — Pas de vue « grand écran ».**
  Le téléphone de l'hôte branché sur une télévision est le cas d'usage naturel
  d'un quiz de soirée, mais l'application est verrouillée en portrait.
  → Mode paysage sur l'écran MC, typographie agrandie, réponses en grille.
  *Impact : moyen · Effort : L · [app.json:6](app.json#L6)*

- [ ] **G6 — Les questions personnalisées ne servent qu'à l'hôte.**
  Elles sont stockées localement et injectées dans le pool côté hôte : celui qui
  les a écrites doit héberger pour les voir jouées.
  → Export/import par QR code ou fichier, ou transmission au lancement.
  *Impact : moyen · Effort : M · [customQuestionsStore.ts](src/store/customQuestionsStore.ts)*

---

## H. Contenu et rejouabilité

- [ ] **H1 — Les mêmes questions peuvent retomber dans la soirée.**
  `usedQuestionIds` est réinitialisé à chaque nouvelle manche : rien ne mémorise
  ce qui a déjà été posé entre deux parties.
  → Historique des questions vues, persistant côté hôte, avec réinitialisation
  manuelle.
  *Impact : élevé · Effort : S · [host.ts:369](src/network/host.ts#L369)*

- [ ] **H2 — Le pool « extrême » est mince.**
  76 questions en difficulté extrême, réparties sur quatre catégories : une
  partie de 20 questions en extrême sur une seule catégorie épuise presque tout
  le pool disponible.
  → Soit enrichir, soit avertir sur l'écran de configuration quand le pool est
  trop court pour le nombre demandé.
  *Impact : moyen · Effort : M — S pour l'avertissement*

- [ ] **H3 — L'éditeur ne permet ni recherche ni filtre.**
  Toutes les questions personnalisées sont listées à la suite. Passé une
  vingtaine, c'est inutilisable.
  → Recherche, filtre par catégorie, tri.
  *Impact : faible · Effort : S · [EditorScreen.tsx:167](src/screens/EditorScreen.tsx#L167)*

- [ ] **H4 — Aucun moyen de signaler une question fausse.**
  En soirée, une réponse contestée arrive forcément. Rien ne permet de la
  marquer.
  → Signalement depuis l'écran MC, exportable ensuite.
  *Impact : faible · Effort : S*

- [ ] **H5 — Les jokers sont peu lisibles.**
  `½`, `×2`, `＋` avec les libellés « 50/50 », « Double », « +5s ». Le troisième
  applique en réalité +5 secondes **à tout le monde**, ce que rien n'indique —
  et le code l'appelle `freeze`, ce qui suggère l'inverse.
  → Icônes explicites, libellés clairs, et une phrase d'explication au premier
  usage.
  *Impact : moyen · Effort : S · [GameExtras.tsx:92](src/components/GameExtras.tsx#L92), [host.ts:491](src/network/host.ts#L491)*

- [ ] **H6 — Les récompenses de fin ne sont pas conservées.**
  `computeAwards` fabrique les badges à l'écran de fin, mais rien ne les
  enregistre : le profil ne montre que des compteurs bruts.
  → Vitrine des badges obtenus dans le profil.
  *Impact : moyen · Effort : S · [badges.ts](src/utils/badges.ts), [profileStore.ts](src/store/profileStore.ts)*

---

## I. Technique, performance, robustesse

- [ ] **I1 — Tout l'écran de question se redessine sept fois par seconde.**
  `useNow(150)` est appelé au niveau de `QuestionFlow` : chaque tic redessine
  l'énoncé, les quatre options animées, la barre de jokers et la barre de
  réactions, alors que seule la barre de temps change.
  → Isoler le tic dans le composant `TimerBar`.
  *Impact : élevé (batterie, fluidité) · Effort : S · [PlayRoomScreen.tsx:195](src/screens/PlayRoomScreen.tsx#L195)*

- [ ] **I2 — Idem pour les réactions.**
  `ReactionsOverlay` tourne à `useNow(400)` en permanence, y compris quand
  aucune réaction n'est à l'écran.
  → Ne faire tourner l'horloge que si la liste n'est pas vide.
  *Impact : moyen · Effort : S · [GameExtras.tsx:69](src/components/GameExtras.tsx#L69)*

- [ ] **I3 — Les listes rejouent leurs animations d'entrée.**
  `Leaderboard` et `PlayerList` appliquent `fadeInUp` avec un décalage par
  position. À chaque snapshot — donc à chaque joueur qui répond — la liste
  entière peut se rejouer, ce qui scintille.
  → Animer les changements de position plutôt que l'apparition.
  *Impact : moyen · Effort : M · [Leaderboard.tsx:28](src/components/Leaderboard.tsx#L28)*

- [ ] **I9 — L'application demande le micro sans l'utiliser.**
  `RECORD_AUDIO` est déclaré dans les permissions Android, et `UIBackgroundModes:
  audio` côté iOS, alors que rien n'enregistre ni ne joue en arrière-plan. C'est
  un motif de refus en revue Play Store, et une alerte inutile pour
  l'utilisateur.
  → Retirer les deux, sauf si le blind test (**E1**) en a besoin.
  *Impact : élevé · Effort : S · [app.json:56](app.json#L56)*

- [ ] **I4 — La recherche automatique balaie 80 adresses.**
  40 hôtes × 2 ports, par lots de 24, avec 450 ms de délai : jusqu'à une
  vingtaine de secondes sans aucune barre de progression visible côté écran
  (`onProgress` existe mais n'est pas branché dans `JoinScreen`).
  → Brancher la progression, et sonder d'abord les adresses les plus probables.
  *Impact : moyen · Effort : S · [discovery.ts:107](src/network/discovery.ts#L107)*

- [ ] **I5 — Le bouton retour d'Android quitte la partie sans confirmation.**
  Aucun garde-fou : un appui distrait sort du salon en pleine manche.
  → Confirmation pendant une partie en cours.
  *Impact : moyen · Effort : S*

- [ ] **I6 — Aucun test automatisé.**
  Le calcul de score, le protocole de trames et l'implémentation SHA-1 sont
  exactement le genre de code qui se teste bien et casse en silence.
  → Quelques tests unitaires sur `protocol.ts`, `sha1.ts` et le barème de
  points.
  *Impact : moyen · Effort : M*

- [ ] **I7 — La reconnexion se fait sur le pseudo.**
  Un joueur déconnecté est réassocié à son ancienne fiche par comparaison de
  nom, insensible à la casse. Deux joueurs de même nom, ou quelqu'un qui prend
  le nom d'un absent, récupèrent son score.
  → Jeton de reprise transmis à la connexion.
  *Impact : moyen · Effort : M · [host.ts:240](src/network/host.ts#L240)*

- [ ] **I8 — Rien ne vérifie que 12 joueurs tiennent.**
  `MAX_PLAYERS = 12`, jamais éprouvé. Le serveur, l'encodage des trames et les
  diffusions n'ont pas été mesurés sous charge.
  → Client de charge en script, ou test réel à six téléphones minimum.
  *Impact : moyen · Effort : M*

---

## J. Finitions

- [ ] **J1 — Captures d'écran manquantes.**
  Le dépôt n'en contient aucune, ce qui bloque à la fois sa publication et la
  fiche portfolio.
  *Impact : élevé (hors jeu) · Effort : S · [README.md](README.md)*

- [ ] **J2 — Version figée à 1.0.0.**
  Pas de `versionCode` Android, pas d'historique de versions.
  *Impact : faible · Effort : S · [app.json:4](app.json#L4)*

- [ ] **J3 — Le fichier `prompt_kizuna-fix.txt` traîne à la racine.**
  Note de travail non suivie par git, à supprimer ou à ignorer avant de rendre
  le dépôt public.
  *Impact : faible · Effort : S*

- [ ] **J4 — Icône et écran de démarrage à vérifier.**
  Les fichiers sont en place ; reste à confirmer qu'ils ne sont pas les
  ressources par défaut d'Expo.
  *Impact : moyen · Effort : S · [src/assets/images/](src/assets/images/)*

---

## Ordre de travail proposé

**Première passe — ce qui se voit en soirée.**
C3, B1, B3, B5, B4, D3, B8. Le jeu devient lisible et gratifiant.

**Deuxième passe — l'entrée dans le jeu.**
A2, A4, A1, A3, F2, I9. Une personne qui n'a jamais vu l'application arrive à
jouer sans qu'on lui explique.

**Troisième passe — l'hôte redevient joueur.**
G1, G2, B11, H1. La soirée tourne sans animateur dédié.

**Quatrième passe — la promesse tenue.**
E1, E2, G5. Le blind test existe vraiment et le jeu s'affiche sur la télévision.

Le reste se glisse entre deux, la plupart des points en S se règlent en une
séance.
