# Openings — fichiers sources

Dépose ici les openings **entiers**, tels que téléchargés. Ils ne partent pas dans
l'APK : `scripts/cut-openings.mjs` en extrait un passage de 12 s et écrit le résultat
dans `src/assets/sounds/openings/`, qui est le seul dossier embarqué.

Tout ce qui se trouve ici est ignoré par git (poids + droits d'auteur), sauf ce fichier.

## Nommage

`<clé-du-thème>-<slug>.mp3` — minuscules, sans accent ni espace.

Le préfixe doit être **exactement** une des 18 clés de `src/themes/themes.ts` :

```
default      naruto      onepiece    dragonball  bleach      jjk
demonslayer  snk         sololeveling deathnote  harrypotter marvel
starwars     horror      pokemon     childhood   movies      openings
```

Exemples : `naruto-blue-bird.mp3`, `snk-guren-no-yumiya.mp3`, `childhood-olive-et-tom.mp3`.

Le nom suffit : le thème vient du préfixe, le titre et l'artiste sont associés au slug
dans le script. Rien d'autre à saisir.

## Format

- **MP3.** 96 ou 128 kbps mono si le téléchargeur laisse le choix.
- Version « TV size » (~90 s) plutôt que la version album de 4 minutes quand elle existe.
- Un opening entier pèse ~1,5 Mo ici ; l'extrait généré fera ~150 Ko.

## Découpage

Par défaut : début à **2 s**, durée **12 s**. L'intro des openings d'anime est presque
toujours la partie reconnaissable. Un décalage par piste est possible si un extrait
tombe mal — un seul nombre à changer.

La coupe se fait au niveau des trames MPEG, sans décoder ni ré-encoder : pas de perte
de qualité et aucune dépendance externe (pas de ffmpeg).
