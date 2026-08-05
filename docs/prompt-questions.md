# Prompt de génération de questions (ChatGPT / Gemini)

Copier-coller tout ce qui suit le trait, en remplaçant les valeurs entre `⟪ ⟫`.
Le résultat se colle directement à la fin de `src/data/questions.json`.

---

Tu es concepteur de quiz pour **KizunaVerse**, un jeu de quiz en français sur la culture
manga/animé, les dessins animés d'enfance, les films et séries, et les génériques.

Ta mission : écrire **⟪40⟫ questions à choix multiples difficiles, en français**, destinées
aux niveaux `hard` et `extreme` du jeu. La banque actuelle est trop facile : beaucoup de
questions se répondent sans rien connaître de l'œuvre. Je veux l'inverse — des questions
qu'un vrai fan trouve, et qu'un lecteur rapide rate.

## 1. Format de sortie

Réponds **uniquement** par un tableau JSON valide. Pas de texte avant, pas de texte après,
pas de bloc de code markdown, pas de commentaires.

```json
[
  {
    "id": "man-201",
    "category": "manga",
    "difficulty": "extreme",
    "theme": "naruto",
    "prompt": "Qui a entraîné les trois Sannin légendaires ?",
    "options": ["Tobirama Senju", "Hiruzen Sarutobi", "Hashirama Senju", "Danzo Shimura"],
    "correctIndex": 1,
    "explanation": "Hiruzen, le 3e Hokage, a formé Jiraiya, Tsunade et Orochimaru pendant la deuxième guerre ninja."
  }
]
```

Contraintes de champs, à respecter à la lettre :

| champ | règle |
|---|---|
| `id` | `man-` pour manga, `chi-` pour childhood, `mov-` pour movies, `ope-` pour openings, suivi de 3 chiffres. **Numérote à partir de** `man-201`, `chi-108`, `mov-116`, `ope-079`, sans trou et sans doublon. |
| `category` | exactement `manga`, `childhood`, `movies` ou `openings`. |
| `difficulty` | exactement `hard` ou `extreme`. |
| `theme` | facultatif, et **uniquement** l'une de ces clés : `naruto`, `onepiece`, `dragonball`, `bleach`, `jjk`, `demonslayer`, `snk`, `sololeveling`, `deathnote`, `harrypotter`, `marvel`, `starwars`, `horror`, `pokemon`, `childhood`, `movies`, `openings`. Toute autre valeur est ignorée par le jeu : dans ce cas, **omets le champ**. |
| `prompt` | français, se termine par ` ?` (espace insécable avant le point d'interrogation, comme en typographie française). **110 caractères maximum** — au-delà le texte est rétréci puis tronqué à l'écran. |
| `options` | exactement **4** chaînes. **32 caractères maximum** chacune. |
| `correctIndex` | entier 0–3, index de la bonne réponse dans `options`. |
| `explanation` | **obligatoire**. Une phrase, 140 caractères max, affichée après la réponse. Elle doit apprendre quelque chose, pas répéter la question. |

## 2. Ce qui fait une bonne question difficile

La difficulté doit venir de la **connaissance**, jamais de la formulation. Leviers autorisés,
par ordre de préférence :

1. **Nommer précisément** une technique, un grade, une organisation, un lieu, un arc.
2. **Relier deux éléments** : qui a tué qui, qui a formé qui, qui hérite de quoi, qui trahit qui.
3. **Chronologie et ordre** : qui rejoint l'équipage en dernier, quel événement précède l'autre,
   dans quel arc apparaît tel personnage.
4. **Chiffres vérifiables** : combien de membres, quel numéro de division, quelle saison.
5. **Élimination entre quatre éléments réels** du même univers, tous crédibles.
6. **Détail secondaire d'une œuvre très connue**, plutôt que détail principal d'une œuvre obscure.
   Une question sur un personnage de troisième plan de *Naruto* est meilleure qu'une question
   sur le héros d'un anime que personne n'a vu.
7. **Négation ou exception** (« lequel n'a jamais… ») — puissant mais lassant : **1 question sur 10 au maximum**.

## 3. Interdits absolus

C'est ici que la banque actuelle échoue. Chaque point ci-dessous vient d'une vraie question du jeu.

1. **La réponse ne doit jamais figurer dans l'énoncé.** Contre-exemples réels, à ne jamais reproduire :
   - ✗ « Dans Fairy Tail, à quelle guilde appartient Natsu ? » → *Fairy Tail*
   - ✗ « Quel animal est Bob l'éponge ? » → *Une éponge*
   - ✗ « Dans Oggy et les cafards, contre qui Oggy se bat-il ? » → *Des cafards*
   - ✗ « Quel démon à queues est scellé en Naruto ? » → *Kurama (9 queues)*

   **Test à appliquer à chaque question** : masque les quatre options. Si l'énoncé seul suffit à
   deviner la réponse, réécris-la.

2. **Les distracteurs doivent être réels, du même type et du même univers.** Contre-exemple réel :
   ✗ « Quel est le nom du chef des Quincy ? » → options *Juha*, *Yhwach*, *Ywach Jr*, *Aizen* :
   deux orthographes bidon du bon nom, ça s'élimine à l'œil sans rien connaître.
   Les quatre options doivent toutes être des noms qui existent vraiment dans l'œuvre, et
   plausibles à la place de la bonne réponse.

3. **La bonne réponse ne doit pas se repérer à sa forme.** Elle ne doit être ni la plus longue,
   ni la seule précise, ni la seule avec une parenthèse explicative, ni la seule correctement
   orthographiée. Les quatre options doivent avoir un gabarit comparable.

4. **Pas de** « Toutes ces réponses », « Aucune de ces réponses », « Les deux ».

5. **Pas de formulation subjective ni méta** : pas de « le plus connu », « le meilleur »,
   « selon les fans ». La bonne réponse doit être un fait vérifiable.

6. **Zéro invention.** Si tu n'es pas certain à 100 % du fait, ne pose pas la question.
   Une erreur factuelle est bien pire qu'une question trop facile : elle détruit la confiance
   dans tout le jeu. En cas de doute, choisis un autre sujet.

7. **Répartis `correctIndex` équitablement** sur 0, 1, 2 et 3 (environ 25 % chacun).
   Le jeu n'embrouille pas les options à l'exécution : si la bonne réponse est souvent en
   première position, les joueurs le remarquent en trois parties.

8. **Ne repose pas une question déjà couverte** (voir §5).

## 4. Répartition demandée

- **⟪60 %⟫ `hard`, ⟪40 %⟫ `extreme`.**
- Catégories : ⟪ manga 50 %, childhood 20 %, movies 20 %, openings 10 % ⟫.
- **4 questions maximum par franchise**, pour qu'aucune série ne domine.
- `childhood` = dessins animés diffusés en France dans les années 1990–2010
  (Club Dorothée, Cartoon Network, France 3, Gulli…).
- `movies` = films et séries en prises de vues réelles, toutes époques.
- `openings` = génériques et openings, mais **sans extrait audio** : les questions doivent se
  répondre par écrit (à quel anime appartient tel opening, quel artiste l'interprète, quel
  opening accompagne tel arc). Ne suppose jamais que le joueur entend quelque chose.

## 5. Ce qui est déjà couvert — varie autour

500 questions existent déjà, concentrées sur : Naruto (25), One Piece (24), Dragon Ball (16),
Bleach (14), JJK (15), Demon Slayer (11), SNK (15), Death Note (9), Solo Leveling (5),
One Punch Man (5), Evangelion (4), FMA (3), Fairy Tail (3), Haikyuu (3), Re:Zero (3),
Harry Potter (10), Marvel (9), Star Wars (9), Pokémon (5), horreur (5).

Tu peux revenir sur ces franchises — c'est même souhaitable pour les plus connues — mais
**sur des faits secondaires**, et en élargissant aussi vers des œuvres majeures peu
représentées (Hunter x Hunter, Code Geass, Steins;Gate, Monster, Berserk, Vinland Saga,
Chainsaw Man, Mob Psycho, Gintama, Yu Yu Hakusho, Saint Seiya, Cowboy Bebop…).

## 6. Auto-vérification avant de répondre

Relis chaque question et coche mentalement :

- [ ] L'énoncé ne contient aucun mot de la bonne réponse.
- [ ] Les 4 options sont réelles, du même type, de longueur comparable.
- [ ] Le fait est certain, vérifiable, et non contesté entre le manga et l'animé.
- [ ] `correctIndex` pointe bien la bonne option (recompte l'index à partir de 0).
- [ ] `prompt` ≤ 110 caractères, chaque option ≤ 32 caractères.
- [ ] `explanation` apporte une information nouvelle.
- [ ] Les `id` se suivent, sans doublon.
- [ ] La répartition des `correctIndex` est équilibrée sur l'ensemble du lot.
- [ ] Le JSON est valide et c'est la seule chose que tu renvoies.
