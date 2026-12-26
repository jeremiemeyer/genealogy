# Genealogy

[English](README.md)

Un arbre généalogique où chaque lien a sa preuve, construit par toi et ton agent IA.

![L'arbre, une couleur par branche](docs/images/tree.jpg)

La plupart des arbres en ligne sont des copies de copies, et un seul homonyme confondu rend faux tout ce qui est au-dessus. Un agent IA peut chercher et lire de vieux registres à ta place, mais il peut aussi inventer un ancêtre avec beaucoup d'assurance. Ce dépôt propose une façon de travailler qui évite les deux :

- **On prouve des liens, pas des personnes.** « X est l'enfant de Y » est une affirmation, avec sa source, son score sur 6 et ce qu'il manque encore.
- **Pas d'acte lu, pas de fait.** Chaque acte garde son image, sa cote, son lien et les mots exacts qu'on y a lus. Un contrôle refuse le reste.
- **Les doutes restent visibles.** Quand deux sources se contredisent, on garde les deux, avec l'acte qui trancherait.
- **Tes données sont à toi.** Des fichiers JSON et des images dans un dossier de ton ordinateur. Pas de compte, pas de serveur, pas d'abonnement.

## Commencer

Il te faut [Node 22](https://nodejs.org) ou plus récent, [pnpm](https://pnpm.io/fr/installation), git, et un agent IA qui travaille dans un terminal, comme [Claude Code](https://claude.com/claude-code).

```sh
git clone https://github.com/jeremiemeyer/genealogy.git
cd genealogy
pnpm install
pnpm dev          # http://127.0.0.1:5199, avec un exemple inventé
```

Puis ton arbre à toi :

```sh
pnpm tree:init    # quatre questions ; crée tree/
claude            # et dis-lui : « On commence mon arbre »
```

L'agent te demande ce que ta famille sait déjà, le note comme des souvenirs à prouver, et te dit quel acte chercher en premier. Tu n'écris pas de JSON à la main.

## Où vont tes données

```
genealogy/
├── app/, tools/, docs/…   le moteur, public
├── example/               une famille inventée, publique : juste pour montrer comment ça marche
└── tree/                  TA famille, privée : ne fait jamais partie de ce dépôt
```

- **`tree/` n'existe pas quand tu clones.** `pnpm tree:init` le crée, et tout ce qui concerne ta famille va dedans : personnes, actes, images, courriers.
- **Git ignore `tree/` ici**, donc un commit ou un push de ce dépôt ne l'emporte pas. Un contrôle avant chaque commit refuse aussi les noms, lieux et cotes de ton arbre qui se retrouveraient dans un autre fichier.
- **`example/` s'affiche tant que tu n'as pas de `tree/`.** Ensuite, c'est le tien qui s'affiche. Ne mets pas ta famille dans `example/` : ce dossier est public.
- **Pense à le sauvegarder.** Comme il ne part pas avec le reste, `tree/` n'existe que sur ton ordinateur. C'est un dépôt git à part : tu peux le mettre sur GitHub, mais dans un dépôt **privé**, parce qu'il parle de vraies personnes.

Pour avoir la dernière version du moteur, lance `git pull && pnpm install` à la racine. Ton arbre ne bouge pas.

## Comment ça marche

### Une session de recherche

1. `pnpm tree:next` liste les actes à trouver, en commençant par ceux dont dépendent le plus d'ancêtres.
2. L'agent cherche l'acte, ou prépare ce que toi seul peux faire : un courrier à une mairie, une page à télécharger.
3. Il transcrit l'acte mot à mot, puis un second agent le relit **sans savoir quel nom on espère trouver**.
4. L'acte entre dans l'arbre avec son image et sa cote. Les recherches vides sont notées aussi, pour que personne ne les refasse.

Les règles sont dans [METHOD.md](METHOD.md) (en anglais). C'est court, et ça vaut la peine d'être lu avant de commencer.

### Ce que tu vois

| Vue       | Ce qu'elle montre                                                                                   |
| --------- | --------------------------------------------------------------------------------------------------- |
| Arbre     | Un éventail. « Preuves » colore chaque lien selon son score ; les branches non prouvées sont pâles. |
| Documents | Tous les actes, avec les lignes importantes repérées sur l'image                                    |
| Frise     | Naissances, mariages et décès, dans l'ordre                                                         |
| Lieux     | La carte des endroits où ça s'est passé                                                             |
| Stats     | Ce qui est établi, génération par génération                                                        |
| À faire   | Les tâches et les doutes. Seulement sur ton ordinateur, jamais sur le site en ligne                 |

En français et en anglais.

## Commandes

| Commande            | Ce qu'elle fait                                                               |
| ------------------- | ----------------------------------------------------------------------------- |
| `pnpm dev`          | Affiche l'arbre                                                               |
| `pnpm tree:init`    | Crée ton arbre. `--link <dossier>` en utilise un rangé ailleurs               |
| `pnpm tree:next`    | Quoi chercher ensuite                                                         |
| `pnpm tree:check`   | Contrôle tout. Lancé aussi avant chaque commit de ton arbre                   |
| `pnpm tree:audit`   | Les points faibles, du pire au moins grave                                    |
| `pnpm tree:uses id` | Tout ce qui repose sur une source, quand elle se révèle fausse                |
| `pnpm tree:gedcom`  | Exporte un fichier GEDCOM, lisible par les autres logiciels de généalogie     |
| `pnpm tree:deploy`  | Met ton arbre en ligne sur Vercel, [derrière un mot de passe](docs/online.md) |

`TREE=example pnpm dev` réaffiche l'exemple une fois que tu as ton arbre.

## Où chercher

La méthode marche partout. Ce qui est écrit sur les archives vient de recherches en France : [comment marchent les actes français](docs/france.md), et une [fiche par site d'archives](.claude/skills/archive-agent-prompt/sites) avec ce qui marche, ce qui ne marche pas et quand s'arrêter.

Certains sites refusent les outils automatiques. La règle est de ne jamais contourner : tu ouvres la page, et l'agent lit ce que tu télécharges.

## Limites

- Un acte prouve une filiation **légale**, pas biologique.
- C'est un arbre d'ascendance. Les frères et sœurs sont notés, mais n'ont pas leur propre branche.
- Il n'y a pas d'import GEDCOM. Un arbre existant est une liste de pistes à prouver, pas une source à charger telle quelle.
- Les outils qui rangent les images demandent Python 3 et Pillow (`pip install Pillow`). Retrouver le lien d'une page dans le fichier téléchargé ne marche que sur macOS ; ailleurs, il faut donner le lien.

## Contribuer

[AGENTS.md](AGENTS.md) donne le plan et les conventions, pour les humains comme pour les agents. Avant une pull request : `pnpm check` et `pnpm test`. **Jamais de vraie famille dans ce dépôt** : un contrôle refuse tout ce qui vient de ton arbre.

[MIT](LICENSE)
