# KizunaVerse 🎮

**Quiz geek/anime multijoueur, en réseau Wi-Fi local (LAN), 100 % hors ligne.**

Un joueur devient **MC (Hôte)** : son téléphone lance un véritable serveur WebSocket
local. Les autres joueurs rejoignent son **hotspot Wi-Fi**, scannent un QR Code (ou
saisissent l'IP), et tout le monde joue en temps réel — même en forêt, sans aucune
connexion Internet. Inspiré du fonctionnement réseau de jeux comme *Mini Militia*.

Et quand on est seul : un **mode solo sans fin**, 3 vies, la même banque de questions
et le même barème — sans réseau et sans deuxième téléphone.

> ⚡ React Native · Expo SDK 52 · TypeScript strict · Zustand · WebSocket over TCP

---

## ✨ Fonctionnalités

- **Vrai LAN offline** : serveur WebSocket (RFC 6455) implémenté sur TCP, embarqué dans
  l'app de l'hôte. Aucun backend, aucun cloud, aucune dépendance Internet.
- **Découverte simple** : QR Code + code de session mémorisable (`OTAKU-7281`) + IP/port.
- **Temps réel robuste** : heartbeat ping/pong, mesure du ping, **reconnexion
  automatique** avec backoff, resynchronisation d'état, correction d'horloge, et
  **anti-duplication** des messages.
- **567 questions** offline réparties sur **5 catégories** (Mangas/Animés, Séries
  d'enfance, Films & Séries, Openings/Génériques, Mode Mix) et **4 difficultés**
  (Facile → Extrême), extensible sans limite via l'éditeur intégré.
- **Mode solo sans fin** : 3 vies, les questions s'enchaînent jusqu'à la troisième
  erreur. Aucun réseau, aucun autre joueur — voir plus bas.
- **UI/UX premium gaming** : **thèmes dynamiques** qui changent selon le manga/série
  (Naruto orange/noir, SNK rouge sombre, One Piece bleu pirate, Harry Potter doré,
  Horreur rouge/noir…), animations fluides (Reanimated/Moti), néon, vibrations.
- **Rôles** : écran **MC** (voit question + réponse + contrôles) et écran **Joueur**
  (ne voit jamais la réponse ni les contrôles MC).
- **Gameplay** : timer propre à chaque difficulté, bonus de vitesse, **combos / séries**, scoring,
  **classement temps réel**, **MVP**, **gages (défis)**, mode **spectateur**, **chat
  local**, expulsion, verrouillage du salon.
- **Profil persistant** : statistiques de carrière + historique des parties (AsyncStorage).

---

## 🧱 Architecture du projet

```
src/
├── app/          # Routes Expo Router (écrans = wrappers fins)
├── screens/      # Composants d'écran (Home, Host, Join, Play, Solo, Settings, Profile)
├── components/   # Bibliothèque UI réutilisable (boutons, cartes, timer, QR…)
├── network/      # Couche LAN : serveur WS/TCP, host, client, protocole, discovery
├── store/        # Zustand : settings, profile, host, client, solo, theme
├── hooks/        # useTheme, useNow, useInterval…
├── services/     # storage (AsyncStorage), audio (Expo AV), haptics
├── animations/   # Presets Moti partagés
├── assets/       # Images + sons (sons locaux, voir plus bas)
├── themes/       # Thèmes dynamiques par catégorie / franchise
├── constants/    # Réseau, avatars, gages, app
├── types/        # Types TypeScript (quiz, player, game, network)
├── utils/        # id, session/QR, formatage
└── data/         # questions.json (567 questions)
```

### Architecture réseau (comment ça marche)

1. **Côté hôte (MC)** — `src/network/host.ts` + `src/network/ws-server.ts`
   - Détecte l'IP locale (`expo-network`) et choisit un port libre.
   - Démarre un **serveur TCP** (`react-native-tcp-socket`) et implémente lui-même la
     poignée de main **WebSocket (RFC 6455)** : parsing de la requête HTTP `Upgrade`,
     calcul du `Sec-WebSocket-Accept` via un **SHA-1 pur JS** (`sha1.ts`), puis
     encodage/décodage des **trames** (masquage, fragmentation, ping/pong/close).
   - `GameHost` est **autoritatif** : il possède l'état du jeu, score les réponses
     (1ʳᵉ réponse seulement), pilote la machine à états (lobby → countdown → question
     → reveal → scoreboard → finished) et diffuse les messages.
   - **Heartbeat** : ping toutes les 3 s ; un joueur sans message depuis 10 s est marqué
     hors-ligne mais **conservé** pour permettre la reprise.

2. **Côté joueur** — `src/network/client.ts`
   - Utilise le **WebSocket natif** de React Native (`ws://ip:port`).
   - Envoie `join`, gère le handshake, répond aux `ping`, corrige le décalage
     d'horloge (`serverNow`), et **se reconnecte automatiquement** (backoff
     exponentiel jusqu'à 20 tentatives). À la reconnexion, l'hôte **réassocie** le
     joueur à son score précédent (même pseudo).

3. **Protocole** — `src/network/protocol.ts` + `src/types/network.ts`
   - Chaque message est encapsulé : `{ v, mid, ts, payload }`. Le `mid` permet de
     **rejeter les doublons** (`DedupTracker`) après un retry/reconnexion.
   - `payload` est une **union discriminée** entièrement typée (`ClientMessage` /
     `ServerMessage`).

4. **Mode offline strict** : tout est local — questions (JSON embarqué), polices
   système, sons locaux, avatars en emoji. Aucune requête réseau sortante.

---

## 🚀 Installation

Prérequis : **Node 18+**, **npm**, et l'app **Expo Go** *uniquement pour le menu* (le
réseau LAN nécessite un Dev Client, voir plus bas).

```bash
git clone https://github.com/IsmaelKone04/kizunaverse.git
cd kizunaverse
npm install        # (ou: npm install --legacy-peer-deps)
npm run typecheck  # vérifie le TypeScript strict
```

## ▶️ Lancement (Dev Client recommandé)

> ⚠️ **`react-native-tcp-socket` est un module natif : il ne fonctionne PAS dans Expo
> Go.** Le menu et l'UI s'affichent dans Expo Go, mais **héberger/rejoindre une partie
> nécessite un build de développement** (Dev Client) ou un APK/IPA.

```bash
# 1. Générer les dossiers natifs
npx expo prebuild

# 2. Lancer sur un appareil/émulateur (compile le Dev Client)
npm run android      # ou: npm run ios

# 3. Ensuite, le serveur Metro :
npm run start        # démarre en mode --dev-client
```

Pour un démarrage rapide de l'interface seule (sans réseau) : `npm run start:go`.

## 🎯 Mode solo (sans réseau, sans deuxième téléphone)

*Accueil → **Mode Solo***. Aucune connexion, aucun salon : la partie se joue
entièrement sur l'appareil.

**Règle : partie sans fin, 3 vies.** Les questions s'enchaînent tant qu'il reste un
cœur. Une mauvaise réponse **ou** un temps écoulé coûte un cœur — laisser filer la
minuterie n'est jamais plus sûr que tenter sa chance. À zéro, la partie s'arrête.

- **Catégorie et difficulté** se choisissent avant de commencer, comme pour un salon.
  L'écran annonce combien de questions existent à ce niveau.
- La file sert d'abord **toutes** les questions de la difficulté demandée, mélangées,
  puis dérive vers les niveaux voisins quand elle est épuisée — la partie ne s'arrête
  donc jamais faute de matière, elle monte en difficulté.
- **La minuterie suit la question, pas le réglage de la partie.** En mode Mix les
  questions viennent de tous les niveaux : chacune apporte son propre chrono, et le
  bonus de vitesse est calculé sur ce même chrono.
- **Score** : barème identique au multijoueur (base par difficulté + bonus de vitesse
  + bonus de série).
- **Fin de partie** : score final, questions jouées, taux de réussite, meilleure série,
  et une médaille selon le nombre de bonnes réponses (🥉 10, 🥈 20, 🥇 30).
- La partie est **enregistrée dans les statistiques de carrière** (profil), avec les
  badges de série et de sans-faute. Les badges liés au classement (👑 champion,
  🥈 finaliste) sont exclus : en solo on est toujours premier. Une partie compte comme
  gagnée à partir de **10 bonnes réponses**.
- Abandonner en cours de partie **n'enregistre rien**.

> Le mode solo n'utilise pas le module natif réseau : il fonctionne aussi dans
> **Expo Go** (`npm run start:go`), sans build de développement.

### Minuterie et barème par difficulté

| Difficulté | Chrono | Points de base |
|---|---|---|
| Facile | 30 s | 100 |
| Moyen | 26 s | 150 |
| Difficile | 23 s | 220 |
| Extrême | 20 s | 320 |

Le chrono se resserre avec la difficulté — c'est l'intérêt — mais chaque niveau laisse
le temps de **lire** : un énoncé extrême plus ses quatre options font environ
140 caractères, soit près de huit secondes de lecture attentive. Ces valeurs sont
définies une seule fois dans `DIFFICULTY_CONFIG` ([src/types/quiz.ts](src/types/quiz.ts))
et servent à la fois au solo, à l'hôte et au calcul du bonus de vitesse.

## 📶 Tester en LAN (configuration hotspot)

1. Sur le téléphone **hôte** : activez le **point d'accès Wi-Fi (hotspot)**.
2. Sur les téléphones **joueurs** : connectez-vous à ce hotspot (pas besoin d'Internet).
3. Hôte → *Créer une partie* → choisissez catégorie/difficulté → *Lancer le salon*.
4. Joueurs → *Rejoindre une partie* → *Scanner le QR Code* (ou saisir l'IP affichée,
   ex. `192.168.43.1:8080`).
5. L'hôte lance la partie ; tout est synchronisé en temps réel.

> Astuce : certains réseaux Wi-Fi publics isolent les clients (« AP isolation »). Le
> **hotspot d'un téléphone** ne le fait pas, c'est le mode recommandé.

## 📦 Build de production

### Android (APK / AAB via EAS)

```bash
npm install -g eas-cli
eas build -p android --profile preview     # APK installable
# ou un build local :
npx expo prebuild && cd android && ./gradlew assembleRelease
```

### iOS (IPA via EAS)

```bash
eas build -p ios --profile preview
```

> iOS ajoute automatiquement la permission **réseau local** (`NSLocalNetworkUsageDescription`)
> déclarée dans `app.json`. Au premier hébergement, iOS demande l'autorisation
> « Réseau local » — elle est **obligatoire** pour que le serveur soit joignable.

## 🔐 Permissions natives

| Permission | Plateforme | Usage |
|-----------|-----------|-------|
| Réseau local | iOS | Serveur/clients WebSocket sur le LAN |
| Caméra | iOS/Android | Scanner le QR Code de session |
| `ACCESS_WIFI_STATE`, `INTERNET` | Android | Sockets TCP locaux + IP locale |
| Vibrations | Android | Retour haptique |

## ⚠️ Limitations connues

- **Expo Go** : pas de serveur LAN (module natif). Utilisez un **Dev Client / APK / IPA**.
  Le **mode solo**, lui, y fonctionne normalement.
- **Openings (blind test)** : les questions sont fournies en **reconnaissance textuelle**
  (« quel anime pour cet opening ? ») car aucun extrait audio sous copyright n'est
  embarqué. Pour un vrai blind test, voir « Ajouter de l'audio » ci-dessous.
- **iOS** : l'autorisation « Réseau local » doit être acceptée par l'hôte.

## 🧩 Étendre le contenu

### Ajouter des questions

Éditez `src/data/questions.json` (rechargé automatiquement) :

```json
{
  "id": "man-200",
  "category": "manga",
  "difficulty": "hard",
  "theme": "naruto",
  "prompt": "Question ?",
  "options": ["A", "B", "C", "D"],
  "correctIndex": 0,
  "explanation": "Optionnel, affiché au reveal."
}
```

- `category` : `manga` | `childhood` | `movies` | `openings` | `mix`
- `difficulty` : `easy` | `medium` | `hard` | `extreme`
- `theme` *(optionnel)* : clé de thème dynamique (`naruto`, `onepiece`, `snk`, `harrypotter`, `horror`…) — voir `src/themes/themes.ts`. Une clé inconnue retombe silencieusement sur le thème par défaut.
- `explanation` : facultatif dans le type, mais **à écrire systématiquement** pour les
  nouvelles questions — c'est le seul moment où le jeu apprend quelque chose au joueur.

Deux règles qui ne se voient pas dans le type :

- **Les options ne sont pas remélangées à l'exécution.** L'ordre du JSON est celui qui
  s'affiche : si `correctIndex` vaut souvent `0`, les joueurs le remarquent en trois
  parties. Répartissez-le à peu près également sur 0, 1, 2 et 3.
- **La réponse ne doit pas figurer dans l'énoncé.** « À quelle guilde appartient Natsu,
  dans Fairy Tail ? » se répond sans connaître l'œuvre.

Pour faire générer des questions par un LLM (ChatGPT, Gemini…), le prompt complet — format
de sortie, interdits, franchises déjà couvertes — est dans
[docs/prompt-questions.md](docs/prompt-questions.md).

### Ajouter de l'audio (sons UI + blind test)

1. Déposez vos fichiers `.mp3`/`.wav` dans `src/assets/sounds/`.
2. Décommentez les `require(...)` dans `src/assets/sounds/index.ts`.
3. Pour le blind test, ajoutez la clé du son dans le champ `audio` d'une question.

---

## 🛠️ Stack technique

| Domaine | Choix |
|--------|-------|
| Framework | React Native + Expo SDK 52 |
| Langage | TypeScript (mode strict) |
| Navigation | Expo Router (typed routes) |
| State | Zustand |
| Réseau | `react-native-tcp-socket` + WebSocket natif |
| Animations | Reanimated + Moti |
| Audio | Expo AV |
| Stockage | AsyncStorage |
| QR | `react-native-qrcode-svg`, `expo-camera` |

---

## 👤 Auteur

**Cheick Ismaël Koné** — étudiant en génie logiciel, Abidjan.
Projet personnel, développé de bout en bout : conception du protocole réseau,
implémentation du serveur WebSocket, gameplay et interface.

- GitHub : [@IsmaelKone04](https://github.com/IsmaelKone04)

## 📄 Licence

[MIT](LICENSE) — libre d'utilisation, de modification et de redistribution.

Les noms de franchises cités dans les questions et les thèmes appartiennent à leurs
ayants droit respectifs ; ils ne sont utilisés qu'à titre de référence culturelle, et
aucun contenu sous copyright (audio, image) n'est embarqué dans l'application.

---

Bon jeu entre amis ! 🔥
