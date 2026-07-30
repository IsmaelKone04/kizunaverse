# KizunaVerse 🎮

**Quiz geek/anime multijoueur, en réseau Wi-Fi local (LAN), 100 % hors ligne.**

Un joueur devient **MC (Hôte)** : son téléphone lance un véritable serveur WebSocket
local. Les autres joueurs rejoignent son **hotspot Wi-Fi**, scannent un QR Code (ou
saisissent l'IP), et tout le monde joue en temps réel — même en forêt, sans aucune
connexion Internet. Inspiré du fonctionnement réseau de jeux comme *Mini Militia*.

> ⚡ React Native · Expo SDK 52 · TypeScript strict · Zustand · WebSocket over TCP

---

## ✨ Fonctionnalités

- **Vrai LAN offline** : serveur WebSocket (RFC 6455) implémenté sur TCP, embarqué dans
  l'app de l'hôte. Aucun backend, aucun cloud, aucune dépendance Internet.
- **Découverte simple** : QR Code + code de session mémorisable (`OTAKU-7281`) + IP/port.
- **Temps réel robuste** : heartbeat ping/pong, mesure du ping, **reconnexion
  automatique** avec backoff, resynchronisation d'état, correction d'horloge, et
  **anti-duplication** des messages.
- **216 questions** offline réparties sur **5 catégories** (Mangas/Animés, Séries
  d'enfance, Films & Séries, Openings/Génériques, Mode Mix) et **4 difficultés**
  (Facile → Extrême), extensible à 500+.
- **UI/UX premium gaming** : **thèmes dynamiques** qui changent selon le manga/série
  (Naruto orange/noir, SNK rouge sombre, One Piece bleu pirate, Harry Potter doré,
  Horreur rouge/noir…), animations fluides (Reanimated/Moti), néon, vibrations.
- **Rôles** : écran **MC** (voit question + réponse + contrôles) et écran **Joueur**
  (ne voit jamais la réponse ni les contrôles MC).
- **Gameplay** : timer par difficulté, bonus de vitesse, **combos / séries**, scoring,
  **classement temps réel**, **MVP**, **gages (défis)**, mode **spectateur**, **chat
  local**, expulsion, verrouillage du salon.
- **Profil persistant** : statistiques de carrière + historique des parties (AsyncStorage).

---

## 🧱 Architecture du projet

```
src/
├── app/          # Routes Expo Router (écrans = wrappers fins)
├── screens/      # Composants d'écran (Home, Host, Join, Play, Settings, Profile)
├── components/   # Bibliothèque UI réutilisable (boutons, cartes, timer, QR…)
├── network/      # Couche LAN : serveur WS/TCP, host, client, protocole, discovery
├── store/        # Zustand : settings, profile, host, client, theme
├── hooks/        # useTheme, useNow, useInterval…
├── services/     # storage (AsyncStorage), audio (Expo AV), haptics
├── animations/   # Presets Moti partagés
├── assets/       # Images + sons (sons locaux, voir plus bas)
├── themes/       # Thèmes dynamiques par catégorie / franchise
├── constants/    # Réseau, avatars, gages, app
├── types/        # Types TypeScript (quiz, player, game, network)
├── utils/        # id, session/QR, formatage
└── data/         # questions.json (216 questions)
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
- `theme` *(optionnel)* : clé de thème dynamique (`naruto`, `onepiece`, `snk`, `harrypotter`, `horror`…) — voir `src/themes/themes.ts`.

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
