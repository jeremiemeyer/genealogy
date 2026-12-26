# Genealogy

[English](README.md)

Un arbre généalogique où chaque lien a sa preuve, construit par toi et ton agent IA.

La plupart des arbres en ligne sont des copies de copies, et un seul homonyme confondu rend faux tout ce qui est au-dessus. Un agent IA peut chercher et lire de vieux registres à ta place, mais il peut aussi inventer un ancêtre avec beaucoup d'assurance. Ce dépôt propose une façon de travailler qui évite les deux :

- **On prouve des liens, pas des personnes.** « X est l'enfant de Y » est une affirmation, avec sa source, son score sur 6 et ce qu'il manque encore.
- **Pas d'acte lu, pas de fait.** Chaque acte garde son image, sa cote, son lien et les mots exacts qu'on y a lus. Un contrôle refuse le reste.
- **Les doutes restent visibles.** Quand deux sources se contredisent, on garde les deux, avec l'acte qui trancherait.
- **Tes données sont à toi.** Des fichiers JSON et des images dans un dossier de ton ordinateur. Pas de compte, pas de serveur, pas d'abonnement.

## À quoi s'attendre

Ce dépôt a des partis pris. Il vient d'une vraie recherche, et il a des idées arrêtées sur ce qui compte comme une preuve.

**Il parle surtout des archives françaises.** C'est là que les règles ont été testées, et c'est de là que viennent les fiches des sites. Les skills sont mis à jour au fil des recherches : lance `git pull` de temps en temps. La méthode et l'interface marchent pour tous les pays, mais rien ici ne dit encore comment marchent les archives d'Italie, d'Espagne, d'Allemagne, d'Angleterre ou de Suisse. Si tu cherches là-bas, [tes notes sont les bienvenues](#contribuer).

## Commencer

Il te faut [Node 22](https://nodejs.org) ou plus récent, [pnpm](https://pnpm.io/fr/installation), git, et de préférence un agent IA qui travaille dans un terminal, comme [Claude Code](https://claude.com/claude-code).

```sh
git clone https://github.com/jeremiemeyer/genealogy.git
cd genealogy
pnpm install
pnpm tree:init    # quatre questions ; crée tree/
pnpm dev          # ton arbre, sur http://127.0.0.1:5199
```

Dans un autre terminal, dans le même dossier :

```sh
claude            # et dis-lui : « On commence mon arbre »
```

L'agent te demande ce que ta famille sait déjà, le note comme des souvenirs à prouver, et te dit quel acte chercher en premier.

## Où vont tes données

```
genealogy/
├── app/, tools/, docs/…   le moteur, public
└── tree/                  TA famille, privée : ne fait jamais partie de ce dépôt
```

- **`tree/` n'existe pas quand tu clones.** `pnpm tree:init` le crée, et tout ce qui concerne ta famille va dedans : personnes, actes, images, courriers.
- **Git ignore `tree/` ici**, donc un commit ou un push de ce dépôt ne l'emporte pas. Un contrôle avant chaque commit refuse aussi les noms, lieux et cotes de ton arbre qui se retrouveraient dans un autre fichier.
- **Pense à le sauvegarder.** Comme il ne part pas avec le reste, `tree/` n'existe que sur ton ordinateur. C'est un dépôt git à part : tu peux le mettre sur GitHub, mais dans un dépôt **privé**, parce qu'il parle de vraies personnes.

Pour avoir la dernière version du moteur, lance `git pull && pnpm install` à la racine. Ton arbre ne bouge pas.

## D'un nom à un ancêtre prouvé

Voici toute la boucle. Un agent la suit tout seul, et tu peux faire chaque étape à la main.

1. **Note ce que la famille sait**, et cherche des papiers : livrets de famille, extraits d'actes, dos de photos. Ce qu'on te raconte entre comme un souvenir, pas comme un fait.
2. **Choisis l'acte suivant** : `pnpm tree:next`. Ceux dont dépendent le plus d'ancêtres viennent en premier. C'est souvent un acte de mariage, parce qu'il nomme les quatre parents.
3. **Trouve-le.** En France :
   - _Moins de 75 ans_ : demande la copie intégrale à la mairie. C'est gratuit pour un descendant.
   - _Plus ancien_ : ouvre le site des archives du département, cherche la table décennale de la commune, note la date, puis ouvre le registre à cette date.
   - _Avant 1793_ : les registres paroissiaux, sur le même site.
4. **Télécharge l'image d'origine** de la page entière, dans la plus grande taille que propose le site. Pas de capture d'écran. Copie le lien et la cote.
5. **Range-la.** Cette commande déplace l'image dans ton arbre et garde sa cote et son lien :
   ```sh
   python3 -I tools/images/file-image.py ~/Downloads/page.jpg lyon/naissances-1898-duvernois-vue012 \
     "Archives municipales · Lyon · naissances 1898 · 2E 1234 · vue 12" "https://…"
   ```
6. **Transcris-la mot à mot**, puis fais-la relire par quelqu'un qui ne sait pas quel nom tu espères.
7. **Écarte les homonymes.** Deux éléments en plus du nom doivent concorder, venant d'actes différents.
8. **Entre-la** dans `tree/database/` : l'acte, puis le lien et les faits qui reposent dessus. [docs/data.md](docs/data.md) (en anglais) donne une fiche de chaque sorte à copier.
9. **Contrôle et garde** : `pnpm tree:check`, puis un commit dans `tree/`. Rien trouvé ? Note-le aussi, dans `searches.json`, pour que personne ne refasse la recherche.

Les règles derrière chaque étape sont dans [METHOD.md](METHOD.md) (en anglais). C'est court, et ça vaut la peine d'être lu avant de commencer.

## Où chercher

| Pour savoir                                                | Lire (en anglais)                                                                 |
| ---------------------------------------------------------- | --------------------------------------------------------------------------------- |
| Quels actes existent en France, depuis quand, et qui les a | [Les actes français](.claude/skills/french-records/SKILL.md), Alsace comprise     |
| Comment marche un site d'archives, et ce qui bloque        | [Les fiches des sites](.claude/skills/archive-agent-prompt/sites)                 |
| Comment faire télécharger des pages par un agent Chrome    | [Le prompt pour un site d'archives](.claude/skills/archive-agent-prompt/SKILL.md) |

**Beaucoup de sites d'archives refusent les outils automatiques.** La règle est de ne jamais contourner : tu ouvres la page et tu télécharges l'image, et l'agent la lit.

## Ce que tu vois

| Vue       | Ce qu'elle montre                                                                                  |
| --------- | -------------------------------------------------------------------------------------------------- |
| Arbre     | Un éventail. « Preuves » colore chaque lien selon son score ; les branches non prouvées sont pâles |
| Documents | Tous les actes, avec les lignes importantes repérées sur l'image                                   |
| Frise     | Naissances, mariages et décès, dans l'ordre                                                        |
| Lieux     | La carte des endroits où ça s'est passé                                                            |
| Stats     | Ce qui est établi, génération par génération                                                       |
| À faire   | Les tâches et les doutes. Seulement sur ton ordinateur, jamais sur le site en ligne                |

En français et en anglais.

## Commandes

| Commande                  | Ce qu'elle fait                                                               |
| ------------------------- | ----------------------------------------------------------------------------- |
| `pnpm dev`                | Affiche l'arbre                                                               |
| `pnpm tree:init`          | Crée ton arbre. `--link <dossier>` en utilise un rangé ailleurs               |
| `pnpm tree:next`          | Quoi chercher ensuite                                                         |
| `pnpm tree:check`         | Contrôle tout. Lancé aussi avant chaque commit de ton arbre                   |
| `pnpm tree:audit`         | Les points faibles, du pire au moins grave                                    |
| `pnpm tree:uses <source>` | Tout ce qui repose sur une source, quand elle se révèle fausse                |
| `pnpm tree:gedcom`        | Exporte un fichier GEDCOM, lisible par les autres logiciels de généalogie     |
| `pnpm tree:deploy`        | Met ton arbre en ligne sur Vercel, [derrière un mot de passe](docs/online.md) |

## Limites

- Un acte prouve une filiation **légale**, pas biologique.
- C'est un arbre d'ascendance. Les frères et sœurs sont notés, mais n'ont pas leur propre branche.
- Il n'y a pas d'import GEDCOM. Un arbre existant est une liste de pistes à prouver, pas une source à charger telle quelle.
- Les outils qui rangent les images demandent Python 3 et Pillow (`pip install Pillow`).

## Contribuer

Le plus utile, c'est ce que tu as appris sur des archives :

- **Un site** : une fiche dans [`sites/`](.claude/skills/archive-agent-prompt/sites), qui porte son adresse. Ce qui marche, ce qui ne marche pas, quand s'arrêter.
- **Un pays** : un skill à côté de [`french-records`](.claude/skills/french-records/SKILL.md), par exemple `italian-records`. Quels actes existent, depuis quand, dans quelle langue, qui les garde.

Écris-les en anglais. Dis ce que tu as constaté et quand, et ce que tu supposes seulement. **Jamais de vraie famille dans ce dépôt.** [AGENTS.md](AGENTS.md) donne le plan et les conventions, pour les humains comme pour les agents. Avant une pull request : `pnpm check` et `pnpm test`.

[MIT](LICENSE)
